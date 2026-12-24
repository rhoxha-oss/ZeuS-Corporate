// Solar and EV charging screens. app.js passes in the shared helpers.
window.Energy = ({ api, can, money, when, local, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, setCur }) => {
  const $ = s => document.querySelector(s);
  const KIND = { AC: 'Normal', DC: 'Fast' };
  let d;
  const kwh = wh => `${(wh / 1000).toLocaleString('en-GB', { maximumFractionDigits: 1 })} kWh`;
  const per = m => `${money(m / 10).replace(/[\d.,]+/, (m / 1000).toFixed(m % 10 ? 3 : 2))} per kWh`;
  const long = s => { const m = Math.max(0, Math.round((Date.now() - new Date(s)) / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
  const buttons = go => `<p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">${go}</button><button type="button" class="close">Close</button></div>`;
  const state = c => c.session ? 'on' : c.fault ? 'bad' : 'let';
  const kinds = v => Object.entries(KIND).map(([k, n]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${n} (${k})</option>`).join('');

  async function view() {
    d = await api('GET', '/energy'); setCur(d.currency);
    return () => {
      const on = d.chargers.filter(c => c.session), bad = d.chargers.filter(c => c.fault), free = d.chargers.filter(c => !c.session && !c.fault), t = d.week.at(-1);
      const max = Math.max(1, ...d.week.flatMap(x => [x.solar_kwh || 0, x.sold_wh / 1000])), sun = d.week.reduce((a, x) => a + (x.solar_kwh || 0), 0), sold = d.week.reduce((a, x) => a + x.sold_wh, 0), grid = d.week.reduce((a, x) => a + (x.grid_kwh || 0), 0);
      const label = s => new Date(s + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      frame(`<h1>${free.length} ${free.length === 1 ? 'charger' : 'chargers'} free</h1><div class="doors plugs">${d.chargers.map(c => `<button data-c="${Number(c.id)}" class="${state(c)}"><b>${Number(c.number)}</b><small>${c.session ? esc(c.plate) : c.fault ? 'Broken' : `${KIND[c.kind]}`}</small></button>`).join('')}</div>
        <div class="key"><span>${on.length} charging, in blue</span><span>${bad.length} broken, in red</span><span>${kwh(t.sold_wh)} sold today</span></div>`,
        `${bad.length ? `<section><h2>Broken (${bad.length})</h2>${bad.map(c => `<button class="row" data-c="${Number(c.id)}"><span><b>Charger ${Number(c.number)}</b><small>${esc(c.fault)}</small></span><em class="late">For ${long(c.reported_at)}</em></button>`).join('')}</section>` : ''}
        <section><h2>Charging now (${on.length})</h2>${on.map(c => `<button class="row" data-c="${Number(c.id)}"><span class="plate" style="flex:none">${esc(c.plate)}</span><span><b>Charger ${Number(c.number)}</b><small>${KIND[c.kind]}, ${Number(c.kw)} kW</small></span><em>${long(c.started_at)}</em></button>`).join('') || '<p class="empty">No cars are charging.</p>'}</section>
        ${d.unpaid.length ? `<section><h2>Finished, not paid (${d.unpaid.length})</h2>${d.unpaid.map(x => `<button class="row" data-u="${Number(x.id)}"><span class="plate" style="flex:none">${esc(x.plate)}</span><span><b>${kwh(x.wh)}</b><small>Charger ${Number(x.number)}, ${esc(when(x.ended_at))}</small></span><em class="late">Owes ${money(x.amount_cents)}</em></button>`).join('')}</section>` : ''}
        <section><h2>Solar and sales, 7 days</h2>${d.week.map(x => `<button class="sunday" data-day="${esc(x.day)}" ${can('energy.fix') || can('energy.manage') ? '' : 'disabled'}><span>${esc(label(x.day))}</span><span class="bars"><i style="width:${(x.solar_kwh || 0) / max * 100}%"></i><i style="width:${x.sold_wh / 10 / max}%"></i></span><small>${x.solar_kwh === null ? 'Solar not entered' : `${Number(x.solar_kwh).toLocaleString('en-GB')} solar`}<br>${Math.round(x.sold_wh / 1000).toLocaleString('en-GB')} sold</small></button>`).join('')}
          <div class="key"><span class="swatch">Solar, kWh</span><span class="swatch card">Sold to cars, kWh</span></div>
          <p class="dim" style="margin-top:10px">In 7 days: ${sun.toLocaleString('en-GB')} kWh from solar, ${grid.toLocaleString('en-GB')} kWh bought, ${kwh(sold)} sold.${can('energy.fix') || can('energy.manage') ? ' Tap a day to enter its numbers.' : ''}</p></section>
        ${can('energy.manage') ? `<section><h2>Prices and chargers</h2><form id="eprice"><div class="two"><label>Normal charger, ${esc(d.currency)} per kWh<input id="eac" name="ac" type="number" inputmode="decimal" min="0.001" step="0.001" value="${d.prices.ac_mills / 1000}" required></label><label>Fast charger, ${esc(d.currency)} per kWh<input id="edc" name="dc" type="number" inputmode="decimal" min="0.001" step="0.001" value="${d.prices.dc_mills / 1000}" required></label></div><p class="err" role="alert"></p><button class="go">Save prices</button></form><button id="addc" style="width:100%;margin-top:12px">Add a charger</button></section>` : ''}`);
      root.querySelectorAll('[data-c]').forEach(b => b.onclick = () => charger(d.chargers.find(c => c.id === Number(b.dataset.c))));
      root.querySelectorAll('[data-u]').forEach(b => b.onclick = () => unpaid(d.unpaid.find(x => x.id === Number(b.dataset.u))));
      root.querySelectorAll('[data-day]').forEach(b => b.onclick = () => day(d.week.find(x => x.day === b.dataset.day)));
      if ($('#eprice')) { onSubmit($('#eprice'), async f => { await api('PUT', '/energy/prices', { ac_mills: Math.round(f.ac * 1000), dc_mills: Math.round(f.dc * 1000) }); await done('Prices saved. They apply to the next cars.'); }); $('#addc').onclick = () => edit(); }
    };
  }
  async function charger(c) {
    let h; try { h = await api('GET', `/chargers/${c.id}/history`); } catch (e) { return openSheet(`<p class="err">${esc(e.message)}</p><div class="acts"><button class="close">Close</button></div>`); }
    const fault = can('energy.serve') || can('energy.fix') || can('energy.manage');
    openSheet(`<h2 id="sheet-title" tabindex="-1" autofocus style="outline:0">Charger ${Number(c.number)}</h2><p class="dim">${KIND[c.kind]}, ${Number(c.kw)} kW</p>
      ${c.fault ? `<p class="late" style="margin-top:12px"><b>Broken: ${esc(c.fault)}</b></p>` : ''}
      ${c.session ? `<dl><dt>Car</dt><dd>${esc(c.plate)}</dd><dt>Started</dt><dd>${esc(when(c.started_at))}</dd><dt>Price</dt><dd>${per(c.price_mills)}</dd></dl>
        ${can('energy.serve') ? `<form id="stop" style="margin-top:20px"><label>Energy shown on the charger, in kWh<input id="kwh" name="kwh" type="number" inputmode="decimal" min="0" max="300" step="0.001" required></label><p class="big" id="due">${money(0)}</p><label>Payment<select id="emethod" name="method"><option value="card">Paid now, card</option><option value="cash">Paid now, cash</option><option value="">Pays later</option></select></label><p class="err" role="alert"></p><button class="go">Finish charging</button></form>` : ''}`
      : !c.fault && can('energy.serve') ? `<form id="start" style="margin-top:20px"><label>Plate number<input id="eplate" name="plate" autocapitalize="characters" autocomplete="off" required></label><p>${per(c.kind === 'DC' ? d.prices.dc_mills : d.prices.ac_mills)}</p><p class="err" role="alert"></p><button class="go">Start charging</button></form>` : ''}
      ${c.fault && can('energy.fix') ? '<form id="fixed" style="margin-top:20px"><label>What did you do? (optional)<input id="fnote" name="note" autocomplete="off"></label><p class="err" role="alert"></p><button class="go">Charger works again</button></form>' : ''}
      ${!c.fault && fault ? '<details><summary>Report a problem</summary><form id="fault"><label>What is wrong<input id="fnote" name="note" autocomplete="off" required></label><p class="err" role="alert"></p><button class="no">Mark as broken</button></form></details>' : ''}
      ${h.sessions.length ? `<h3>Last cars</h3>${h.sessions.map(x => `<div class="row"><span><b>${esc(x.plate)}</b><small>${esc(when(x.ended_at))}</small></span><em>${x.status === 'cancelled' ? 'Cancelled' : money(x.amount_cents)}<small>${x.status === 'cancelled' ? '' : `${kwh(x.wh)}${x.paid_cents < x.amount_cents ? ', not paid' : ''}`}</small></em>${x.status !== 'cancelled' && can('energy.manage') ? `<button type="button" class="x" data-x="${Number(x.id)}" aria-label="Cancel this charge">×</button>` : ''}</div>`).join('')}` : ''}
      ${h.faults.some(f => f.fixed_at) ? `<h3>Repairs</h3>${h.faults.filter(f => f.fixed_at).map(f => `<div class="row"><span><b>${esc(f.note)}</b><small>Fixed ${esc(when(f.fixed_at))} by ${esc(f.fixed_by)}${f.fix_note ? `: ${esc(f.fix_note)}` : ''}</small></span></div>`).join('')}` : ''}
      <div class="acts" id="cacts"><p class="err" role="alert"></p>${c.session && can('energy.manage') ? '<button class="no" id="void">Cancel this charge, started by mistake</button>' : ''}${!c.session && can('energy.manage') ? '<button id="cedit">Change this charger</button>' : ''}<button class="close">Close</button></div>`);
    if ($('#stop')) {
      $('#kwh').oninput = e => $('#due').textContent = money(Rules.chargeCents(Math.round(e.target.value * 1000), c.price_mills));
      onSubmit($('#stop'), async f => { const r = await api('POST', `/charges/${c.session}/stop`, { wh: Math.round(f.kwh * 1000), method: f.method || undefined }); await done(`${c.plate} ${f.method || !r.amount_cents ? 'paid' : 'owes'} ${money(r.amount_cents)}`); });
    }
    if ($('#start')) onSubmit($('#start'), async f => { await api('POST', `/chargers/${c.id}/start`, f); await done(`Charger ${c.number} has started`); });
    if ($('#fixed')) onSubmit($('#fixed'), async f => { await api('POST', `/chargers/${c.id}/fixed`, f); await done(`Charger ${c.number} works again`); });
    if ($('#fault')) onSubmit($('#fault'), async f => { await api('POST', `/chargers/${c.id}/fault`, f); await done(`Charger ${c.number} is marked as broken`); });
    if ($('#cedit')) $('#cedit').onclick = () => edit(c);
    const cancel = (b, x) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = b.id ? 'Tap again to cancel it' : 'Cancel and refund?'; return; } run($('#cacts'), async () => { await api('POST', `/charges/${x}/cancel`); await done('Charge cancelled'); }); };
    if ($('#void')) $('#void').onclick = e => cancel(e.currentTarget, c.session);
    sheet.querySelectorAll('[data-x]').forEach(b => b.onclick = () => cancel(b, b.dataset.x));
  }
  function unpaid(x) {
    openSheet(`<h2 id="sheet-title"><span class="plate">${esc(x.plate)}</span></h2><p style="margin-top:14px">${kwh(x.wh)} at charger ${Number(x.number)}</p><p class="big">${money(x.amount_cents)}</p><p class="err" role="alert"></p>${can('energy.serve') ? '<div class="acts pair"><button class="go" data-p="cash">Paid cash</button><button class="go" data-p="card">Paid card</button></div>' : ''}<div class="acts"><button class="close">Close</button></div>`);
    sheet.querySelectorAll('[data-p]').forEach(b => b.onclick = () => run(sheet, async () => { await api('POST', `/charges/${x.id}/pay`, { method: b.dataset.p }); await done(`${x.plate} paid ${money(x.amount_cents)}`); }));
  }
  function day(x) {
    openSheet(`<form id="eday"><h2 id="sheet-title">Energy, ${esc(new Date(x.day + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }))}</h2><div class="two"><label>Made by the solar panels, kWh<input id="esolar" name="solar" type="number" inputmode="numeric" min="0" step="1" value="${x.solar_kwh ?? ''}" required></label><label>Bought from the grid, kWh<input id="egrid" name="grid" type="number" inputmode="numeric" min="0" step="1" value="${x.grid_kwh ?? ''}" required></label></div>${buttons('Save')}</form>`);
    onSubmit($('#eday'), async f => { await api('PUT', '/energy/day', { day: x.day, solar_kwh: Number(f.solar), grid_kwh: Number(f.grid) }); await done('Energy saved'); });
  }
  function edit(c) {
    openSheet(`<form id="cform"><h2 id="sheet-title">${c ? `Change charger ${Number(c.number)}` : 'Add a charger'}</h2><div class="two"><label>Type<select id="ckind" name="kind">${kinds(c?.kind)}</select></label><label>Power, kW<input id="ckw" name="kw" type="number" inputmode="numeric" min="1" max="1000" step="1" value="${c ? Number(c.kw) : ''}" required></label></div>
      ${c ? '<label>Use<select id="cuse" name="use"><option value="1">In use</option><option value="">Removed for good</option></select></label>' : ''}${buttons(c ? 'Save charger' : 'Add charger')}</form>`);
    onSubmit($('#cform'), async f => { const r = await api(c ? 'PUT' : 'POST', c ? `/chargers/${c.id}` : '/chargers', { kind: f.kind, kw: Number(f.kw), active: c ? !!f.use : undefined }); await done(c ? `Charger ${c.number} saved` : `Charger ${r.number} added`); });
  }
  return view;
};
