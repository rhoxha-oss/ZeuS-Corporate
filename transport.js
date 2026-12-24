// Staff transport: rides between home and work. A coordinator plans them, staff drivers drive them.
const { pool, tx } = require('./db');
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const dayOk = s => { const d = new Date(`${s}T00:00:00Z`); return typeof s === 'string' && !isNaN(d) && d.toISOString().slice(0, 10) === s; };

module.exports = (app, { need, unitOf, Fail, log, text, id }) => {
  const hub = (req, db, lock) => unitOf(req, 'transport', db, lock);
  // The transport team at a person's location, whatever business they work in.
  const hubFor = async me => {
    const u = (await pool.query(`select u.id from units u where u.kind='transport' and u.live and ($1::int is null or u.location_id=$1) order by u.id limit 1`, [me.location_id])).rows[0];
    if (!u) throw new Fail(404, 'Not found.');
    return u;
  };
  const boss = req => req.me.perms.includes('transport.manage');

  // ---------- for everyone: my pickup place and my rides ----------
  app.get('/api/transport/mine', async (req, res) => {
    const u = await hubFor(req.me);
    const [me, rides] = await Promise.all([
      pool.query('select needs_ride,pickup,pickup_lat is not null as pin from staff where id=$1', [req.me.id]),
      pool.query(`select r.direction,r.starts_at,to_char(r.starts_at at time zone l.timezone,'HH24:MI') as at,r.vehicle,x.pickup_time,d.name as driver,d.phone as driver_phone
        from ride_seats x join rides r on r.id=x.ride_id join units u on u.id=r.unit_id join locations l on l.id=u.location_id left join staff d on d.id=r.driver_id
        where x.staff_id=$1 and r.unit_id=$2 and r.status in ('planned','driving') and r.starts_at > now() - interval '6 hours' order by r.starts_at limit 14`, [req.me.id, u.id])]);
    res.json({ ...me.rows[0], rides: rides.rows });
  });
  // A new pickup text makes an old map position wrong, so the position is removed with it.
  const savePlace = async (db, staff, b) => {
    const pickup = text(b?.pickup, 120), pin = b?.pin && typeof b.pin === 'object' ? b.pin : null;
    if (b?.needs_ride && pickup.length < 3) throw new Fail(400, 'Write where the driver should stop.');
    if (pin && !(typeof pin.lat === 'number' && typeof pin.lng === 'number' && Math.abs(pin.lat) <= 90 && Math.abs(pin.lng) <= 180)) throw new Fail(400, 'The map position could not be read. Try again.');
    await db.query(`update staff set needs_ride=$2,pickup_lat=case when $4::float8 is not null then $4 when pickup=$3 then pickup_lat end,
      pickup_lng=case when $4::float8 is not null then $5::float8 when pickup=$3 then pickup_lng end,pickup=$3 where id=$1`, [staff, !!b?.needs_ride, pickup, pin?.lat ?? null, pin?.lng ?? null]);
  };
  app.put('/api/transport/mine', async (req, res) => { await savePlace(pool, req.me.id, req.body); res.json({ ok: true }); });

  // ---------- for the transport team ----------
  app.get('/api/transport', need('transport.view'), async (req, res) => {
    const u = await hub(req), day = dayOk(req.query.day) ? req.query.day : null;
    const D = (await pool.query(`select coalesce($1::date,(now() at time zone $2)::date)::text as day,(now() at time zone $2)::date::text as today`, [day, u.timezone])).rows[0];
    // Drivers get only their own rides, so they see only their own passengers' phones and pickup places.
    const rides = (await pool.query(`select r.id,r.direction,r.starts_at,to_char(r.starts_at at time zone $3,'HH24:MI') as at,r.vehicle,r.seats,r.status,r.driver_id,d.name as driver,
        coalesce((select json_agg(json_build_object('id',s.id,'name',s.name,'phone',s.phone,'pickup',s.pickup,'lat',s.pickup_lat,'lng',s.pickup_lng,'time',x.pickup_time,'status',x.status) order by x.position)
          from ride_seats x join staff s on s.id=x.staff_id where x.ride_id=r.id),'[]') as people
      from rides r left join staff d on d.id=r.driver_id
      where r.unit_id=$1 and (r.starts_at at time zone $3)::date=$2::date and ($4 or r.driver_id=$5) order by r.starts_at,r.id`, [u.id, D.day, u.timezone, boss(req), req.me.id])).rows;
    const out = { ...D, me: req.me.id, rides };
    if (boss(req)) {
      const [people, drivers, vehicles] = await Promise.all([
        pool.query(`select s.id,s.name,s.needs_ride,s.pickup,w.name as unit from staff s left join units w on w.id=s.unit_id where s.active and s.location_id=$1 order by lower(s.name)`, [u.location_id]),
        pool.query('select id,name from staff where unit_id=$1 and active order by lower(name)', [u.id]),
        pool.query('select vehicle,max(seats) as seats from rides where unit_id=$1 group by vehicle order by max(id) desc limit 20', [u.id])]);
      Object.assign(out, { people: people.rows, drivers: drivers.rows, vehicles: vehicles.rows });
    }
    res.json(out);
  });
  app.put('/api/transport/people/:id', need('transport.manage'), async (req, res) => {
    await tx(async db => {
      const u = await hub(req, db);
      if (!(await db.query('select 1 from staff where id=$1 and location_id=$2 and active', [id(req.params.id), u.location_id])).rowCount) throw new Fail(404, 'Not found.');
      await savePlace(db, id(req.params.id), { needs_ride: req.body?.needs_ride, pickup: req.body?.pickup });
      await log(db, req.me.id, 'transport.person', { staff: id(req.params.id), needs_ride: !!req.body?.needs_ride });
    });
    res.json({ ok: true });
  });

  // One ride: checks everything, then writes it. "old" is the ride being changed, if any.
  const save = async (db, req, u, b, old) => {
    if (!dayOk(b?.day)) throw new Fail(400, 'Check the date.');
    if (!HHMM.test(b.time || '')) throw new Fail(400, 'Check the time.');
    if (!['to_work', 'to_home'].includes(b.direction)) throw new Fail(400, 'Choose to work or back home.');
    const vehicle = text(b.vehicle, 40), list = b.passengers, driver = b.driver ?? null;
    if (!vehicle) throw new Fail(400, 'Enter the vehicle.');
    if (!Number.isInteger(b.seats) || b.seats < 1 || b.seats > 80) throw new Fail(400, 'Check the number of seats.');
    if (!Array.isArray(list) || !list.every(p => Number.isInteger(p?.id) && (!p.time || HHMM.test(p.time))) || new Set(list.map(p => p.id)).size !== list.length) throw new Fail(400, 'Check the passengers.');
    if (list.length > b.seats) throw new Fail(400, 'There are more passengers than seats.');
    if (driver !== null && !(Number.isInteger(driver) && (await db.query('select 1 from staff where id=$1 and unit_id=$2 and active', [driver, u.id])).rowCount)) throw new Fail(400, 'Choose a driver from the transport team.');
    const ids = list.map(p => p.id);
    if ((await db.query('select 1 from staff where id=any($1) and active and location_id=$2', [ids, u.location_id])).rowCount !== ids.length) throw new Fail(400, 'Check the passengers.');
    const busy = (await db.query(`select s.name from ride_seats x join rides r on r.id=x.ride_id join staff s on s.id=x.staff_id
      where r.unit_id=$1 and r.status<>'cancelled' and r.direction=$2 and (r.starts_at at time zone $3)::date=$4::date and x.staff_id=any($5) and r.id<>$6 limit 1`, [u.id, b.direction, u.timezone, b.day, ids, old?.id || 0])).rows[0];
    if (busy) throw new Fail(409, `${busy.name} is already on another ride that day.`);
    const args = [b.direction, b.day, b.time, u.timezone, vehicle, b.seats, driver];
    const ride = old ? old.id : (await db.query(`insert into rides(direction,starts_at,vehicle,seats,driver_id,unit_id,created_by) values($1,($2::date+$3::time) at time zone $4,$5,$6,$7,$8,$9) returning id`, [...args, u.id, req.me.id])).rows[0].id;
    if (old) { await db.query(`update rides set direction=$1,starts_at=($2::date+$3::time) at time zone $4,vehicle=$5,seats=$6,driver_id=$7 where id=$8`, [...args, ride]); await db.query('delete from ride_seats where ride_id=$1', [ride]); }
    // The earliest pickup comes first; people without a time keep the order they were sent in.
    const order = list.map((p, i) => ({ ...p, i })).sort((a, z) => (a.time || '99').localeCompare(z.time || '99') || a.i - z.i);
    for (const [i, p] of order.entries()) await db.query('insert into ride_seats(ride_id,staff_id,position,pickup_time) values($1,$2,$3,$4)', [ride, p.id, i, p.time || '']);
    await log(db, req.me.id, old ? 'ride.edit' : 'ride.plan', { ride, day: b.day, time: b.time, passengers: ids.length });
    return ride;
  };
  // Locks the transport team, so two people planning at once cannot put one person on two rides.
  const locked = (req, want, fn) => tx(async db => {
    const u = await hub(req, db, 'for update of u');
    if (!want) return fn(db, u);
    const r = (await db.query('select * from rides where id=$1 and unit_id=$2 for update', [id(req.params.id), u.id])).rows[0];
    if (!r) throw new Fail(404, 'Not found.');
    if (!boss(req) && r.driver_id !== req.me.id) throw new Fail(403, 'This is not your ride.');
    if (!want.includes(r.status)) throw new Fail(409, 'This ride was just changed. Close this and look again.');
    return fn(db, u, r);
  });

  app.post('/api/rides', need('transport.manage'), async (req, res) => res.status(201).json({ id: await locked(req, null, (db, u) => save(db, req, u, req.body)) }));
  app.put('/api/rides/:id', need('transport.manage'), async (req, res) => { await locked(req, ['planned'], (db, u, r) => save(db, req, u, req.body, r)); res.json({ ok: true }); });
  app.post('/api/rides/:id/copy', need('transport.manage'), async (req, res) => {
    res.status(201).json({ id: await locked(req, ['planned', 'driving', 'done'], async (db, u, r) => {
      const time = (await db.query(`select to_char($1::timestamptz at time zone $2,'HH24:MI') t`, [r.starts_at, u.timezone])).rows[0].t;
      const passengers = (await db.query('select x.staff_id as id,x.pickup_time as time from ride_seats x join staff s on s.id=x.staff_id where x.ride_id=$1 and s.active order by x.position', [r.id])).rows;
      const driver = r.driver_id && (await db.query('select 1 from staff where id=$1 and unit_id=$2 and active', [r.driver_id, u.id])).rowCount ? r.driver_id : null;
      return save(db, req, u, { day: req.body?.day, time, direction: r.direction, vehicle: r.vehicle, seats: r.seats, driver, passengers });
    }) });
  });
  const step = (perm, want, fn) => [need(perm), async (req, res) => { await locked(req, want, (db, u, r) => fn(db, req, r)); res.json({ ok: true }); }];
  app.post('/api/rides/:id/cancel', ...step('transport.manage', ['planned', 'driving'], async (db, req, r) => {
    await db.query(`update rides set status='cancelled' where id=$1`, [r.id]);
    await log(db, req.me.id, 'ride.cancel', { ride: r.id });
  }));
  app.post('/api/rides/:id/start', ...step('transport.drive', ['planned'], async (db, req, r) => {
    await db.query(`update rides set status='driving',driver_id=coalesce(driver_id,$2) where id=$1`, [r.id, req.me.id]);
    await log(db, req.me.id, 'ride.start', { ride: r.id });
  }));
  app.post('/api/rides/:id/seat', ...step('transport.drive', ['driving'], async (db, req, r) => {
    if (!['booked', 'in', 'absent'].includes(req.body?.status)) throw new Fail(400, 'Check the passengers.');
    if (!(await db.query('update ride_seats set status=$3 where ride_id=$1 and staff_id=$2', [r.id, id(req.body.staff), req.body.status])).rowCount) throw new Fail(404, 'Not found.');
  }));
  app.post('/api/rides/:id/finish', ...step('transport.drive', ['driving'], async (db, req, r) => {
    if ((await db.query(`select 1 from ride_seats where ride_id=$1 and status='booked'`, [r.id])).rowCount) throw new Fail(409, 'Mark every passenger first: on board or not here.');
    await db.query(`update rides set status='done' where id=$1`, [r.id]);
    await log(db, req.me.id, 'ride.finish', { ride: r.id });
  }));
};
