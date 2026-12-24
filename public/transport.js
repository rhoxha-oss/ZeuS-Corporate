// Staff transport screens. app.js passes in the shared helpers.
window.Transport = ({ api, can, when, local, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, toast }) => {
  const $ = s => document.querySelector(s);
  const DIR = { to_work: 'To work', to_home: 'Back home' };
  const STATUS = { planned: 'Planned', driving: 'On the road', done: 'Completed', cancelled: 'Cancelled' };
  const SEAT = { booked: 'Waiting', in: 'On board', absent: 'Not here' };
  let d, day = '';
  const label = s => I18n.date(new Date(s + 'T12:00'), { weekday: 'short', day: 'numeric', month: 'short' });
  const move = n => { const x = new Date(d.day + 'T12:00'); x.setDate(x.getDate() + n); return local(x).slice(0, 10); };
  // Opens the phone's map app with directions. No maps account is needed for this.
  const map = p => `https://www.google.com/maps/dir/?api=1&destination=${p.lat != null ? `${Number(p.lat)},${Number(p.lng)}` : encodeURIComponent(p.pickup)}`;
  const buttons = go => `<p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">${go}</button><button type="button" class="close">Close</button></div>`;
  const live = () => d.rides.filter(r => r.status !== 'cancelled'), on = (p, dir) => live().some(r => r.direction === dir && r.people.some(x => x.id === p.id));

  async function view() {
    d = await api('GET', '/transport' + (day ? '?day=' + day : '')); day = d.day;
    return () => {
      const boss = can('transport.manage'), need = boss ? d.people.filter(p => p.needs_ride) : [], others = boss ? d.people.filter(p => !p.needs_ride) : [];
      const gap = p => !on(p, 'to_work') && !on(p, 'to_home') ? 'No rides' : !on(p, 'to_work') ? 'No ride to work' : !on(p, 'to_home') ? 'No ride home' : '';
      frame(`<div class="daynav"><button id="prev" aria-label="Day before">‹</button><h1>${d.day === d.today ? 'Today' : esc(label(d.day))}</h1><button id="next" aria-label="Day after">›</button></div>
        ${live().length ? `<div class="doors">${live().map(r => `<button data-ride="${Number(r.id)}" class="${!r.driver ? 'bad' : r.status === 'planned' ? '' : 'let'}"><b>${esc(r.at)}</b><small>${r.people.length}/${Number(r.seats)} ${esc(r.vehicle)}</small></button>`).join('')}</div>` : ''}
        <div class="key"><span>${live().length} ${live().length === 1 ? 'ride' : 'rides'}</span><span>${live().reduce((n, r) => n + r.people.length, 0)} passengers</span>${boss ? `<span>${need.filter(gap).length} still need a ride</span>` : ''}</div>`,
        `${boss ? '<button class="go" id="newride" style="width:100%;margin-bottom:28px">Plan a ride</button>' : ''}
        <section><h2>Rides</h2>${d.rides.map(r => `<button class="row" data-ride="${Number(r.id)}"><span><b><span>${esc(r.at)}</span> <span>${DIR[r.direction]}</span></b><small>${esc(r.vehicle)}, ${esc(r.driver || 'No driver yet')}</small></span><em class="${!r.driver && r.status === 'planned' ? 'late' : ''}">${STATUS[r.status]}<small>${r.people.length} of ${Number(r.seats)} seats</small></em></button>`).join('') || `<p class="empty">${boss ? 'No rides are planned for this day.' : 'You have no rides on this day.'}</p>`}</section>
        ${boss ? `<section><h2>Staff who need transport (${need.length})</h2>${need.map(p => `<button class="row" data-person="${Number(p.id)}"><span><b>${esc(p.name)}</b><small>${esc([p.unit, p.pickup].filter(Boolean).join(', '))}</small></span><em class="late">${gap(p)}</em></button>`).join('') || '<p class="empty">Nobody has asked for transport yet. Each person switches it on under More.</p>'}
          ${others.length ? `<label style="margin-top:16px">Add a person<select id="addp"><option value="">Choose a person</option>${others.map(p => `<option value="${Number(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}</section>` : ''}`);
      $('#prev').onclick = () => { day = move(-1); show('transport'); }; $('#next').onclick = () => { day = move(1); show('transport'); };
      root.querySelectorAll('[data-ride]').forEach(b => b.onclick = () => openRide(d.rides.find(r => r.id === Number(b.dataset.ride))));
      root.querySelectorAll('[data-person]').forEach(b => b.onclick = () => person(d.people.find(p => p.id === Number(b.dataset.person))));
      if ($('#newride')) $('#newride').onclick = () => rideForm();
      if ($('#addp')) $('#addp').onchange = e => { const p = d.people.find(x => x.id === Number(e.target.value)); if (p) person({ ...p, needs_ride: true }); };
    };
  }
  function openRide(r) {
    const boss = can('transport.manage'), drive = can('transport.drive') && (boss || r.driver_id === d.me), open = r.status === 'planned' || r.status === 'driving';
    openSheet(`<h2 id="sheet-title" tabindex="-1" autofocus style="outline:0"><span>${esc(r.at)}</span> <span>${DIR[r.direction]}</span></h2>
      <dl><dt>Vehicle</dt><dd>${esc(r.vehicle)}</dd><dt>Driver</dt><dd>${esc(r.driver || 'No driver yet')}</dd><dt>Status</dt><dd>${STATUS[r.status]}</dd></dl>
      <h3>Passengers (${r.people.length})</h3>${r.people.map(p => `<div class="row"><span><b>${esc(p.name)}</b><small>${esc([p.time, p.pickup].filter(Boolean).join(', '))}</small></span><em class="${p.status === 'absent' ? 'late' : ''}">${r.status === 'planned' ? '' : SEAT[p.status]}</em></div>
        <div class="ract"><a class="btn" href="tel:${esc(p.phone)}">Call</a>${p.pickup || p.lat != null ? `<a class="btn" target="_blank" rel="noopener noreferrer" href="${esc(map(p))}">Map</a>` : ''}${drive && r.status === 'driving' ? `<button data-seat="in" data-who="${Number(p.id)}" aria-pressed="${p.status === 'in'}">On board</button><button data-seat="absent" data-who="${Number(p.id)}" aria-pressed="${p.status === 'absent'}">Not here</button>` : ''}</div>`).join('') || '<p class="empty">No passengers yet.</p>'}
      <p class="err" role="alert"></p><div class="acts">${drive && r.status === 'planned' ? '<button class="go" id="rstart">Start this ride</button>' : ''}${drive && r.status === 'driving' ? '<button class="go" id="rend">Ride is finished</button>' : ''}
      ${boss && r.status === 'planned' ? '<button id="redit">Change this ride</button>' : ''}${boss && r.status !== 'cancelled' ? '<button id="rcopy">Copy to another day</button>' : ''}${boss && open ? '<button class="no" id="rcancel">Cancel this ride</button>' : ''}<button class="close">Close</button></div>`);
    const send = (what, body) => api('POST', `/rides/${r.id}/${what}`, body);
    // After each tap the ride is read again, so the driver always sees what is saved.
    const again = async () => { await show('transport'); const now = d.rides.find(x => x.id === r.id); if (now) openRide(now); };
    sheet.querySelectorAll('[data-seat]').forEach(b => b.onclick = () => run(sheet, async () => { await send('seat', { staff: Number(b.dataset.who), status: b.getAttribute('aria-pressed') === 'true' ? 'booked' : b.dataset.seat }); await again(); }));
    if ($('#rstart')) $('#rstart').onclick = () => run(sheet, async () => { await send('start'); await again(); });
    if ($('#rend')) $('#rend').onclick = () => run(sheet, async () => { await send('finish'); await done('Ride finished'); });
    if ($('#redit')) $('#redit').onclick = () => rideForm(r);
    if ($('#rcopy')) $('#rcopy').onclick = () => copy(r);
    if ($('#rcancel')) $('#rcancel').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to cancel it'; return; } run(sheet, async () => { await send('cancel'); await done('Ride cancelled'); }); };
  }
  function rideForm(r) {
    const picked = new Map((r?.people || []).map(p => [p.id, p.time || ''])), list = d.people.filter(p => p.needs_ride || picked.has(p.id));
    openSheet(`<form id="rf"><h2 id="sheet-title">${r ? 'Change this ride' : 'Plan a ride'}</h2>
      <div class="two"><label>Day<input id="rday" name="day" type="date" value="${esc(d.day)}" required></label>
      <label>Direction<select id="rdir" name="direction"><option value="to_work">To work</option><option value="to_home" ${r?.direction === 'to_home' ? 'selected' : ''}>Back home</option></select></label>
      <label>The driver starts at<input id="rtime" name="time" type="time" value="${esc(r?.at)}" required></label>
      <label>Seats for passengers<input id="rseats" name="seats" type="number" inputmode="numeric" min="1" max="80" value="${r ? Number(r.seats) : 8}" required></label></div>
      <label>Vehicle<input id="rveh" name="vehicle" list="vehs" maxlength="40" autocomplete="off" value="${esc(r?.vehicle)}" placeholder="Van 1" required></label><datalist id="vehs">${d.vehicles.map(v => `<option value="${esc(v.vehicle)}">`).join('')}</datalist>
      <label>Driver<select id="rdrv" name="driver"><option value="">No driver yet</option>${d.drivers.map(w => `<option value="${Number(w.id)}" ${w.id === r?.driver_id ? 'selected' : ''}>${esc(w.name)}</option>`).join('')}</select></label>
      <h3>Passengers and pickup times</h3>${list.map(p => `<div class="pick"><label class="tick"><input type="checkbox" data-p="${Number(p.id)}" ${picked.has(p.id) ? 'checked' : ''}><span><b>${esc(p.name)}</b><small>${esc(p.pickup || p.unit || '')}</small></span></label><input type="time" data-t="${Number(p.id)}" aria-label="Pickup time" value="${esc(picked.get(p.id) || '')}"></div>`).join('') || '<p class="empty">Nobody has asked for transport yet.</p>'}
      ${buttons(r ? 'Save ride' : 'Plan ride')}</form>`);
    $('#rveh').onchange = e => { const v = d.vehicles.find(x => x.vehicle === e.target.value); if (v) $('#rseats').value = v.seats; };
    onSubmit($('#rf'), async f => {
      const passengers = [...sheet.querySelectorAll('[data-p]:checked')].map(c => ({ id: Number(c.dataset.p), time: sheet.querySelector(`[data-t="${c.dataset.p}"]`).value }));
      await api(r ? 'PUT' : 'POST', r ? '/rides/' + r.id : '/rides', { day: f.day, time: f.time, direction: f.direction, vehicle: f.vehicle, seats: Number(f.seats), driver: f.driver ? Number(f.driver) : null, passengers });
      day = f.day; await done(r ? 'Ride saved' : 'Ride planned');
    });
  }
  function copy(r) {
    openSheet(`<form id="cf"><h2 id="sheet-title">Copy to another day</h2><p>The same vehicle, driver, passengers and times.</p><label>Day<input id="cday" name="day" type="date" value="${move(1)}" required></label>${buttons('Copy ride')}</form>`);
    onSubmit($('#cf'), async f => { await api('POST', `/rides/${r.id}/copy`, { day: f.day }); day = f.day; await done('Ride copied'); });
  }
  function person(p) {
    openSheet(`<form id="pf"><h2 id="sheet-title">${esc(p.name)}</h2><label class="tick"><input id="pneed" name="needs" type="checkbox" ${p.needs_ride ? 'checked' : ''}>Needs transport</label>
      <label>Where the driver should stop<input id="ppick" name="pickup" maxlength="120" autocomplete="off" value="${esc(p.pickup)}"></label>${buttons('Save')}</form>`);
    onSubmit($('#pf'), async f => { await api('PUT', `/transport/people/${p.id}`, { needs_ride: !!f.needs, pickup: f.pickup }); await done(`${p.name} saved`); });
  }
  // Everyone has this on their More page.
  const mine = m => `<section><h2>My transport</h2>${m.rides.map(r => `<div class="row"><span><b><span>${esc(when(r.starts_at).replace(/\s*\d{1,2}:\d{2}.*$/, ''))}</span> <span>${esc(r.at)}</span></b><small>${esc(r.vehicle)}${r.driver ? `, ${esc(r.driver)}, <a href="tel:${esc(r.driver_phone)}">${esc(r.driver_phone)}</a>` : ''}</small></span><em>${DIR[r.direction]}<small>${r.pickup_time ? `Pickup ${esc(r.pickup_time)}` : ''}</small></em></div>`).join('')}
    <form id="tmine"><label class="tick"><input id="tneed" name="needs" type="checkbox" ${m.needs_ride ? 'checked' : ''}>I need transport to work</label>
    <label>Where the driver should stop<input id="tpick" name="pickup" maxlength="120" autocomplete="off" value="${esc(m.pickup)}" placeholder="Street, village or a place everyone knows"></label>
    <button type="button" id="tpin">${m.pin ? 'Map position is saved. Tap to take it again' : 'Add my map position, when I am at that place'}</button><p class="err" role="alert"></p><button>Save my transport</button></form></section>`;
  function bindMine() {
    if (!$('#tmine')) return;
    let pin = 'keep';
    $('#tpin').onclick = () => {
      if (!navigator.geolocation) return toast('This phone cannot give its position.');
      navigator.geolocation.getCurrentPosition(g => { pin = { lat: g.coords.latitude, lng: g.coords.longitude }; $('#tpin').textContent = 'Position taken. Now tap Save my transport'; },
        () => toast('The position could not be read. Allow it in the phone settings.'), { enableHighAccuracy: true, timeout: 15000 });
    };
    onSubmit($('#tmine'), async f => { await api('PUT', '/transport/mine', { needs_ride: !!f.needs, pickup: f.pickup, pin }); toast('Your transport is saved'); });
  }
  return Object.assign(view, { mine, bindMine });
};
