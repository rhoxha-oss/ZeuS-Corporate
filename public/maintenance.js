// Maintenance screens. app.js passes in the shared helpers.
window.Maintenance = ({ api, can, money, when, esc, frame, openSheet, onSubmit, run, done, root, setCur, toast }) => {
  const $ = s => document.querySelector(s);
  const WHO = { other: 'Not sure', mechanic: 'Mechanic', electric: 'Electrician', cleaning: 'Cleaner' };
  const STATUS = { open: 'Waiting', doing: 'Being fixed', done: 'Fixed', cancelled: 'Cancelled' };
  let d, tab = 'todo';
  const cents = v => Math.round(Number(v || 0) * 100), active = j => j.status === 'open' || j.status === 'doing';
  const where = j => [j.place_unit, j.place].filter(Boolean).join(', ');
  const age = j => { const m = Math.max(1, Math.round((Date.now() - new Date(j.created_at)) / 6e4)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} days`; };
  const line = j => `<span><b>${esc(j.title)}</b><small>${esc([where(j), when(j.created_at)].filter(Boolean).join(', '))}</small></span>`;
  const row = j => `<button class="row" data-job="${Number(j.id)}">${line(j)}<em class="${j.urgent && active(j) ? 'late' : ''}">${STATUS[j.status]}<small>${esc(j.worker || 'Nobody yet')}</small></em></button>`;
  // The same list is on everyone's More page.
  const mine = m => `<section><h2>Problems you reported</h2><button id="report" style="width:100%">Report a problem</button>${m.jobs.map(j => `<div class="row">${line(j)}<em>${STATUS[j.status]}<small>${esc(j.done_note || j.worker || '')}</small></em></div>`).join('')}</section>`;

  async function view() {
    d = await api('GET', '/maintenance'); setCur(d.currency);
    return () => {
      const my = d.jobs.filter(j => j.assigned_to === d.me), lists = { todo: d.jobs, mine: my, done: d.done };
      if (!can('maintenance.work') && tab === 'mine') tab = 'todo';
      frame(`<h1>${d.jobs.length} ${d.jobs.length === 1 ? 'open job' : 'open jobs'}</h1>
        ${d.jobs.length ? `<div class="doors">${d.jobs.slice(0, 12).map(j => `<button data-job="${Number(j.id)}" class="${j.urgent ? 'bad' : j.status === 'doing' ? 'let' : ''}"><b>${age(j)}</b><small>${esc(j.place_unit || j.place || j.title)}</small></button>`).join('')}</div>` : ''}
        <div class="key"><span>${d.jobs.filter(j => j.urgent).length} urgent, in red</span><span>${d.jobs.filter(j => j.status === 'doing').length} being fixed, in white</span><span>${money(d.month_cost)} spent this month</span></div>`,
        `<button class="go" id="report" style="width:100%">Report a problem</button>
        <div class="seg">${[['todo', `To do (${d.jobs.length})`], ['mine', `My jobs (${my.length})`], ['done', 'Finished']].filter(t => t[0] !== 'mine' || can('maintenance.work')).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join('')}</div><div id="jobs"></div>`);
      const list = () => {
        $('#jobs').innerHTML = lists[tab].map(row).join('') || `<p class="empty">${tab === 'done' ? 'No finished jobs yet.' : 'Nothing to do here.'}</p>`;
        root.querySelectorAll('[data-job]').forEach(b => b.onclick = () => openJob([...d.jobs, ...d.done].find(j => j.id === Number(b.dataset.job))));
      };
      list();
      root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; root.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
      $('#report').onclick = report;
    };
  }
  function openJob(j) {
    const boss = can('maintenance.manage'), ok = can('maintenance.work') && active(j) && (!j.assigned_to || j.assigned_to === d.me || boss), over = j.status === 'cancelled';
    const facts = [['Where', where(j)], ['Who should fix it', WHO[j.kind]], ['Reported by', `${j.reporter}, ${when(j.created_at)}`], ['Worker', j.worker], ['Started', j.started_at && when(j.started_at)],
      [over ? 'Cancelled' : 'Finished', j.done_at && when(j.done_at)], [over ? 'Reason' : 'What was done', j.done_note], ['Cost', j.status === 'done' && money(j.cost_cents)]].filter(x => x[1]);
    const costIn = (id, label) => `<label>${label}<input id="${id}" name="cost" type="number" inputmode="decimal" min="0" step="0.01" value="${j.cost_cents ? j.cost_cents / 100 : ''}"></label>`;
    openSheet(`<h2 id="sheet-title" tabindex="-1" autofocus style="outline:0">${esc(j.title)}</h2>${j.urgent && active(j) ? '<p class="late"><b>Urgent</b></p>' : ''}<dl>${facts.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${ok && j.status === 'open' ? '<div class="acts" id="go"><p class="err" role="alert"></p><button class="go" id="start">Start this job</button></div>' : ''}
      ${ok ? `<form id="fin"><h3>Job is finished</h3><label>What did you do<input id="jnote" name="note" maxlength="200" autocomplete="off" required></label>${costIn('jcost', 'Cost of parts and outside work (optional)')}<p class="err" role="alert"></p><button class="${j.status === 'open' ? '' : 'go'}">Job is finished</button></form>` : ''}
      ${boss && active(j) ? `<form id="give"><h3>Give this job to</h3><label>Worker<select id="jwho" name="worker"><option value="">Nobody yet</option>${d.workers.map(w => `<option value="${Number(w.id)}" ${w.id === j.assigned_to ? 'selected' : ''}>${esc(w.name)}, ${esc(w.role)}</option>`).join('')}</select></label><p class="err" role="alert"></p><button>Save worker</button></form>
        <form id="stop"><h3>Cancel this job</h3><label>Reason<input id="jwhy" name="reason" maxlength="200" autocomplete="off" required></label><p class="err" role="alert"></p><button class="no">Cancel this job</button></form>` : ''}
      ${boss && j.status === 'done' ? `<form id="fix"><h3>Correct the cost</h3>${costIn('jfix', 'Cost')}<p class="err" role="alert"></p><button>Save cost</button></form>
        <div class="acts" id="re"><p class="err" role="alert"></p><button class="no" id="again">Open this job again</button></div>` : ''}
      <div class="acts"><button class="close">Close</button></div>`);
    const send = (what, body, msg) => async () => { await api('POST', `/jobs/${j.id}/${what}`, body); await done(msg); };
    if ($('#start')) $('#start').onclick = () => run($('#go'), send('start', undefined, 'Job started'));
    if ($('#fin')) onSubmit($('#fin'), f => send('finish', { note: f.note, cost_cents: cents(f.cost) }, 'Job finished')());
    if ($('#give')) {
      onSubmit($('#give'), f => send('assign', { worker: f.worker ? Number(f.worker) : null }, 'Worker saved')());
      onSubmit($('#stop'), f => send('cancel', { note: f.reason }, 'Job cancelled')());
    }
    if ($('#fix')) {
      onSubmit($('#fix'), f => send('cost', { cost_cents: cents(f.cost) }, 'Cost saved')());
      $('#again').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to open it'; return; } run($('#re'), send('reopen', undefined, 'Job is open again')); };
    }
  }
  async function report() {
    let m; try { m = await api('GET', '/jobs/mine'); } catch (e) { return toast(e.message); }
    openSheet(`<form id="rep"><h2 id="sheet-title">Report a problem</h2><label>What is the problem<input id="ptitle" name="title" maxlength="200" autocomplete="off" required></label>
      <div class="two"><label>Where<select id="pwhere" name="where">${m.places.map(p => `<option value="${Number(p.id)}" ${p.id === m.my_place ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
      <label>Exact place (optional)<input id="pplace" name="place" maxlength="60" autocomplete="off" placeholder="Charger 7, office 3"></label></div>
      <label>Who should fix it<select id="pkind" name="kind">${Object.entries(WHO).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>
      <label class="tick"><input id="purgent" name="urgent" type="checkbox">Urgent: it is dangerous or stops the work</label>
      <p class="err" role="alert"></p><div class="acts pair" style="margin:0"><button class="go">Send report</button><button type="button" class="close">Close</button></div></form>`);
    onSubmit($('#rep'), async f => { await api('POST', '/jobs', { title: f.title, where: Number(f.where), place: f.place, kind: f.kind, urgent: !!f.urgent }); await done('Reported. The maintenance team can see it.'); });
  }
  return Object.assign(view, { report, mine });
};
