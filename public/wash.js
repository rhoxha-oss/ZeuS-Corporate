// Car wash screens. app.js passes in the shared helpers.
window.Wash = ({ api, can, money, when, esc, frame, openSheet, onSubmit, run, done, show, sheet, root, setCur }) => {
  const $ = s => document.querySelector(s);
  let d;
  const cents = v => Math.round(Number(v) * 100);
  const owes = w => !w.company && w.paid_cents < w.price_cents;
  const row = w => `<button class="row" data-w="${Number(w.id)}"><span class="plate" style="flex:none">${esc(w.plate)}</span><span><b>${esc(w.type_name)}</b><small>${esc(w.company || 'Private customer')}${w.washer ? `, ${esc(w.washer)}` : ''}</small></span><em class="${owes(w) ? 'late' : ''}">${w.company ? 'On invoice' : owes(w) ? `Owes ${money(w.price_cents)}` : 'Paid'}</em></button>`;
  const arch = `<svg class="arch" viewBox="0 0 360 104" aria-hidden="true"><path d="M20 101V22Q20 8 34 8H326Q340 8 340 22V101H318V30H42V101Z" fill="#17191b"/><g stroke="#0050b5" stroke-width="7" stroke-linecap="round"><path d="M70 34v14M104 34v22M138 34v14M172 34v22M206 34v14M240 34v22M274 34v14"/></g><g transform="translate(112 46) scale(1.35)"><path d="M3 33V25Q4 21 10 20L22 19 34 9Q37 7 41 7H54Q58 7 61 9L74 19 90 22Q95 24 95 29V33Z" fill="#fff" stroke="#17191b" stroke-width="1.5"/><path d="M32 18 40 12H47V18Z M51 18V12H56L66 18Z" fill="#c9dcea" stroke="#17191b"/><circle cx="23" cy="33" r="7.5" fill="#17191b"/><circle cx="74" cy="33" r="7.5" fill="#17191b"/></g></svg>`;

  async function view() {
    d = await api('GET', '/wash'); setCur(d.currency);
    return () => {
      const by = s => d.washes.filter(w => w.status === s), wait = by('waiting'), on = by('washing'), fin = by('done'), debt = fin.filter(owes);
      const part = (h, l, none) => `<section><h2>${h} (${l.length})</h2>${l.map(row).join('') || `<p class="empty">${none}</p>`}</section>`;
      frame(`<h1>${wait.length} ${wait.length === 1 ? 'car' : 'cars'} waiting</h1>${arch}<div class="key"><span>${on.length} being washed</span><span>${fin.length} finished</span></div>`,
        `${can('wash.pay') ? '<button class="go" id="addw" style="width:100%;margin-bottom:28px">Add a car</button>' : ''}
        ${part('Being washed', on, 'No car is being washed.')}${part('Waiting', wait, 'No cars are waiting.')}${debt.length ? part('Finished, not paid', debt) : ''}${part('Finished today', fin.filter(w => !owes(w)), 'No finished cars yet today.')}
        ${can('wash.manage') ? `<section><h2>Finished today, by person</h2>${d.people.map(p => `<div class="row"><span><b>${esc(p.name)}</b></span><em>${Number(p.n)} ${p.n === 1 ? 'car' : 'cars'}</em></div>`).join('') || '<p class="empty">Nobody has finished a car yet today.</p>'}</section>
        <section><h2>Wash types and prices</h2><form id="types"><div><div id="tlist">${d.types.map(type).join('')}</div><button type="button" id="tplus">Add a wash type</button></div><p class="err" role="alert"></p><button class="go">Save prices</button></form></section>` : ''}`);
      root.querySelectorAll('[data-w]').forEach(b => b.onclick = () => open(d.washes.find(w => w.id === Number(b.dataset.w))));
      if ($('#addw')) $('#addw').onclick = add;
      if ($('#types')) {
        $('#tplus').onclick = () => $('#tlist').insertAdjacentHTML('beforeend', type());
        $('#tlist').onclick = e => { if (e.target.closest('button')) e.target.closest('.wtype').remove(); };
        onSubmit($('#types'), async () => { await api('PUT', '/wash/types', { types: [...document.querySelectorAll('.wtype')].map(t => { const [n, a, b] = [...t.querySelectorAll('input')].map(i => i.value); return { name: n, price_cents: cents(a), fleet_cents: cents(b) }; }) }); await done('Wash prices saved'); });
      }
    };
  }
  const type = t => `<div class="wtype"><label>Name<input value="${esc(t?.name || '')}" required></label><div class="tier"><label>Normal price<input type="number" inputmode="decimal" min="0.01" step="0.01" value="${t ? t.price_cents / 100 : ''}" required></label><label>Rental company<input type="number" inputmode="decimal" min="0.01" step="0.01" value="${t ? t.fleet_cents / 100 : ''}" required></label><button type="button" aria-label="Remove this wash type">×</button></div></div>`;
  function add() {
    openSheet(`<form id="wadd"><h2 id="sheet-title">Add a car</h2><label>Plate number<input id="wplate" name="plate" autocapitalize="characters" autocomplete="off" required></label>
      <label>Customer<select id="wcomp" name="company"><option value="">Private customer</option>${d.companies.map(c => `<option value="${Number(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
      <label>Wash<select id="wtype" name="type"></select></label><label id="wpay">Payment<select id="wmethod" name="method"><option value="cash">Paid now, cash</option><option value="card">Paid now, card</option><option value="">Pays later</option></select></label>
      <p id="winv" hidden>This wash goes on the company's invoice.</p><p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">Add to queue</button><button type="button" class="close">Close</button></div></form>`);
    const prices = () => { const c = $('#wcomp').value, was = $('#wtype').value; $('#wtype').innerHTML = d.types.map(t => `<option value="${Number(t.id)}">${esc(t.name)}, ${money(c ? t.fleet_cents : t.price_cents)}</option>`).join(''); if (was) $('#wtype').value = was; $('#wpay').hidden = !!c; $('#winv').hidden = !c; };
    $('#wcomp').onchange = prices; prices();
    onSubmit($('#wadd'), async f => { const w = await api('POST', '/washes', { plate: f.plate, type: Number(f.type), company: f.company ? Number(f.company) : null, method: f.company ? undefined : f.method || undefined }); await done(`${w.plate} is in the queue`); });
  }
  function open(w) {
    openSheet(`<h2 id="sheet-title"><span class="plate">${esc(w.plate)}</span></h2><dl><dt>Wash</dt><dd>${esc(w.type_name)}</dd><dt>Customer</dt><dd>${esc(w.company || 'Private')}</dd><dt>Price</dt><dd>${money(w.price_cents)}</dd><dt>Payment</dt><dd>${w.company ? 'On the company invoice' : owes(w) ? 'Not paid' : 'Paid'}</dd><dt>Arrived</dt><dd>${esc(when(w.created_at))}</dd>${w.washer ? `<dt>Washer</dt><dd>${esc(w.washer)}</dd>` : ''}</dl><p class="err" role="alert"></p>
      <div class="acts">${w.status === 'waiting' && can('wash.work') ? '<button class="go" data-a="start">Start washing</button>' : ''}${w.status === 'washing' && can('wash.work') ? '<button class="go" data-a="finish">Car is finished</button>' : ''}
      ${owes(w) && can('wash.pay') ? '<button class="go" data-a="cash">Paid cash</button><button class="go" data-a="card">Paid card</button>' : ''}
      ${can('wash.manage') ? `<button class="no" data-a="cancel">${w.paid_cents ? 'Cancel and give the money back' : 'Cancel this wash'}</button>` : ''}<button class="close">Close</button></div>`);
    const go = (path, msg, body) => run(sheet, async () => { await api('POST', `/washes/${w.id}/${path}`, body); await done(msg); });
    const act = { start: () => go('start', `${w.plate} is being washed`), finish: () => go('finish', `${w.plate} is finished`), cash: () => go('pay', `${w.plate} paid cash`, { method: 'cash' }), card: () => go('pay', `${w.plate} paid by card`, { method: 'card' }),
      cancel: b => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to cancel it'; return; } go('cancel', `${w.plate} cancelled`); } };
    sheet.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act[b.dataset.a](b));
  }
  return view;
};
