(function () {
  'use strict';
  const KEY = 'bloody_brilliant_demo_v1';
  const app = document.getElementById('app');
  const sheet = document.getElementById('sheet');
  const toastBox = document.getElementById('toast');
  const today = () => Cycle.toISO(new Date());
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const dateOf = (iso) => new Date(`${iso}T12:00:00`);
  const nice = (iso, opts = { day: 'numeric', month: 'short' }) => dateOf(iso).toLocaleDateString('en-GB', opts);

  // --- Words ---
  const PHASES = {
    period: { name: 'Period', about: 'Day 1 is the first day of bleeding' },
    after: { name: 'Follicular phase', about: 'The run-up to ovulation' },
    mid: { name: 'Ovulation', about: 'Roughly mid-cycle, always an estimate' },
    before: { name: 'Luteal phase', about: 'From ovulation to the next period' },
  };
  const LATE = { name: 'Period expected' };
  const FLOWS = { none: 'None', spotting: 'Spotting', light: 'Light', medium: 'Medium', heavy: 'Heavy' };
  const MOODS = { great: 'Great', okay: 'Okay', tired: 'Tired', low: 'Low', irritable: 'Irritable', sensitive: 'Sensitive' };
  const SYMPTOMS = ['Cramps', 'Headache', 'Bloating', 'Sore breasts', 'Back pain', 'Skin', 'Cravings', 'Poor sleep'];
  const REACTIONS = { chocolate: 'Chocolate', hug: 'Hug', bottle: 'Hot water bottle', crown: 'You’ve got this' };
  const LEVELS = { phase: 'Phase only', day: 'Phase + day', mood: 'Phase + day + mood' };

  // --- Invented friends. `day` is where they were when the demo began. ---
  const FRIENDS = [
    { id: 'lena', name: 'Lena', day: 2, length: 28, period: 5, shares: 'mood', mood: 'tired' },
    { id: 'priya', name: 'Priya', day: 26, length: 27, period: 4, shares: 'day' },
    { id: 'zoe', name: 'Zoe', day: 14, length: 29, period: 5, shares: 'mood', mood: 'great' },
    { id: 'amara', name: 'Amara', day: 21, length: 34, period: 6, shares: 'day', irregular: true },
    { id: 'sofie', name: 'Sofie', day: 8, length: 28, period: 5, shares: 'phase' },
    { id: 'noor', name: 'Noor', none: true, shares: 'phase' },
    { id: 'jo', name: 'Jo', quiet: true, shares: 'phase' },
  ];
  const SAMPLE_GROUPS = () => [
    { id: 'flatmates', name: 'Flatmates', members: ['lena', 'priya', 'noor'] },
    { id: 'poetry', name: 'Poetry', members: ['priya', 'zoe', 'amara'] },
    { id: 'old', name: 'Old friends', members: ['amara', 'sofie', 'jo'] },
  ];

  // --- Saved on this device only ---
  const freshState = () => ({
    ready: false, created: today(), name: '', cycleLength: 28, periodLength: 5, noPeriod: false, quiet: false,
    logs: {}, sharing: Object.fromEntries(FRIENDS.map((f) => [f.id, 'phase'])), sent: {}, giftSeen: false, groups: SAMPLE_GROUPS(),
  });
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      if (saved && typeof saved === 'object') return { ...freshState(), ...saved };
    } catch (e) { /* unreadable or blocked storage: start fresh */ }
    return freshState();
  }
  let state = load();
  let view = 'circle';
  let group = 'all';
  let month = today().slice(0, 7);
  let welcomeStep = 'hello';
  let animateRing = true;

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { toast('This browser won’t let me save. Your changes will be lost when you close it.'); return false; }
  }
  function toast(text) {
    // An open sheet sits above everything else on the page, so the message moves into it.
    (sheet.open ? sheet : document.body).append(toastBox);
    toastBox.textContent = text; toastBox.classList.add('on');
    clearTimeout(toast.timer); toast.timer = setTimeout(() => toastBox.classList.remove('on'), 2800);
  }

  function sampleState() {
    const s = { ...freshState(), ready: true, name: 'You' };
    s.sharing.lena = 'mood'; s.sharing.priya = 'day';
    const start = Cycle.addDays(today(), -22);
    const flows = ['medium', 'heavy', 'medium', 'light', 'light'];
    [0, 28, 55, 84].forEach((back) => flows.forEach((flow, i) => {
      s.logs[Cycle.addDays(start, i - back)] = { flow, mood: '', symptoms: i === 1 ? ['Cramps'] : [], note: '' };
    }));
    [[-1, 'okay', ['Cravings']], [-6, 'great', []], [-11, 'great', []]].forEach(([d, mood, symptoms]) => {
      s.logs[Cycle.addDays(today(), d)] = { flow: 'none', mood, symptoms, note: '' };
    });
    return s;
  }

  // --- Where everyone is ---
  const bled = (log) => Boolean(log) && ['light', 'medium', 'heavy'].includes(log.flow);
  const myStatus = () => (state.noPeriod ? null : Cycle.status({
    periodDays: Object.keys(state.logs).filter((d) => bled(state.logs[d])),
    cycleLength: state.cycleLength, periodLength: state.periodLength, today: today(),
  }));
  function me() {
    const s = myStatus();
    const log = state.logs[today()] || {};
    if (state.noPeriod) return { none: true, mood: log.mood };
    if (!s) return { unknown: true, mood: log.mood };
    return { day: s.day, length: s.length, period: state.periodLength, phase: s.phase, daysUntil: s.daysUntil, late: s.late, mood: log.mood };
  }
  function friendNow(f) {
    if (f.quiet || f.none) return { quiet: f.quiet, none: f.none };
    const day = (f.day - 1 + Math.max(0, Cycle.diff(state.created, today()))) % f.length + 1;
    return { day, length: f.length, period: f.period, phase: Cycle.phaseFor(day, f.length, f.period), daysUntil: f.length - day + 1, late: 0, irregular: f.irregular, mood: f.mood };
  }
  // The only route by which cycle information reaches another person's screen.
  // Notes and symptoms are never included, and "quiet" gives no reason.
  function visibleTo(person, level, quiet) {
    if (quiet) return { quiet: true };
    const out = {};
    if (person.none) out.none = true;
    else if (person.unknown) out.unknown = true;
    else out.phase = person.phase;
    if (level !== 'phase' && person.phase) {
      out.day = person.day; out.daysUntil = person.daysUntil; out.irregular = person.irregular; out.late = person.late;
    }
    if (level === 'mood' && person.mood) out.mood = person.mood;
    return out;
  }
  const groupsOf = (f) => state.groups.filter((g) => g.members.includes(f.id)).map((g) => esc(g.name)).join(', ') || 'Not in a group';
  const seenOf = (f) => visibleTo(friendNow(f), f.shares, f.quiet);

  const until = (v) => {
    if (v.irregular) return 'Irregular, so only a rough guess';
    if (v.late) return 'Period expected any day';
    if (v.daysUntil === 0) return 'Period expected today';
    return `Period in about ${plural(v.daysUntil, 'day')}`;
  };
  function describe(v) {
    if (v.quiet) return 'Not sharing right now';
    if (v.none) return 'No periods at the moment';
    if (v.unknown) return 'Nothing logged yet';
    const parts = [PHASES[v.phase].name];
    if (v.day) parts.push(`day ${v.day}`);
    return parts.join(', ');
  }
  function comingUp(v) {
    if (!v.day) return '';
    if (v.phase === 'period') return v.mood ? `Feeling ${MOODS[v.mood].toLowerCase()}` : '';
    if (v.irregular || v.daysUntil <= 7) return until(v);
    return v.mood ? `Feeling ${MOODS[v.mood].toLowerCase()}` : until(v);
  }
  const toneOf = (v) => v.phase || 'quiet';

  // One or two facts about the friends on screen, using only what they share.
  const names = (list) => (list.length < 3 ? list.join(' and ') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
  function circleLine(friends, m) {
    if (!friends.length) return 'No one in this group yet.';
    const seen = friends.map((f) => ({ name: f.name, v: seenOf(f) }));
    const on = seen.filter((x) => x.v.phase === 'period');
    const soon = seen.filter((x) => x.v.day && x.v.phase !== 'period' && !x.v.irregular && x.v.daysUntil <= 7).sort((a, b) => a.v.daysUntil - b.v.daysUntil);
    const parts = [];
    if (on.length && m.phase === 'period') parts.push(`${names(['You', ...on.map((x) => x.name)])} have your periods.`);
    else if (on.length === 1) parts.push(on[0].v.day ? `${on[0].name} is on day ${on[0].v.day}.` : `${on[0].name} has a period.`);
    else if (on.length) parts.push(`${names(on.map((x) => x.name))} have their periods.`);
    if (soon.length) parts.push(`${soon[0].name} is due in about ${plural(soon[0].v.daysUntil, 'day')}.`);
    return parts.join(' ') || 'None of the friends sharing here has a period right now.';
  }
  const myPhase = (m) => (m.late && m.phase !== 'period' ? LATE : PHASES[m.phase]);

  // --- Small drawings for buttons ---
  const lineIcon = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
  const I = {
    gear: lineIcon('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><path d="M16 4l3 3-3 3-3-3zM8 14l3 3-3 3-3-3z"/>'),
    close: lineIcon('<path d="M4 4l16 16M20 4L4 20"/>'),
    tick: lineIcon('<path d="M4 13l5 5L20 6"/>'),
    left: lineIcon('<path d="M15 4l-8 8 8 8"/>'), right: lineIcon('<path d="M9 4l8 8-8 8"/>'),
    circle: lineIcon('<path d="M8.5 3h7L21 8.500v7L15.500 21h-7L3 15.500v-7zM10 8h4l2 2v4l-2 2h-4l-2-2v-4z"/>'),
    me: lineIcon('<path d="M12 2l5 8 2 5-3 5-4 2-4-2-3-5 2-5zM7 10l5 3 5-3M12 13v9"/>'),
    sharing: lineIcon('<path d="M12 3l9 9-9 9-9-9zM12 8.500l3.500 3.500-3.500 3.500L8.500 12z"/>'),
  };
  const closeBtn = '<button class="close" data-act="close" aria-label="Close">' + I.close + '</button>';

  const header = () => `<div class="bar">${Art.drop('period', { shine: true })}<span class="wordmark">Bloody Brilliant</span>
    <span class="demo">Demo</span><button class="gear" data-act="settings" aria-label="Settings">${I.gear}</button></div>`;

  // --- Circle ---
  function ring(friends) {
    const m = me();
    const length = m.length || state.cycleLength;
    const now = m.day ? Math.min(m.day, length) : 0;
    const step = Math.PI * 2 / length;
    let facets = '';
    for (let d = 1; d <= length; d++) if (d !== now) facets += Art.ringFacet(d, length, Cycle.phaseFor(d, length, state.periodLength), false);
    if (now) facets += Art.ringFacet(now, length, m.phase === 'period' ? 'period' : Cycle.phaseFor(now, length, state.periodLength), true);

    const pins = friends.map((f) => ({ f, v: seenOf(f), p: friendNow(f) })).filter((x) => x.v.phase).map((x) => ({
      ...x, a: (Cycle.ringDay(x.p.day, x.p.length, x.p.period, length, state.periodLength, !x.v.day) - .5) * step,
    }));
    if (now) pins.push({ me: true, a: (now - .5) * step });
    spread(pins);
    const drawn = pins.map((x) => (x.me
      ? `<g role="button" tabindex="0" data-act="log" aria-label="You, day ${m.day}. Log today">${Art.pin(x.a, m.phase, 'You', { big: true })}</g>`
      : `<g role="button" tabindex="0" data-act="friend" data-id="${x.f.id}" aria-label="${x.f.name}: ${describe(x.v)}">${Art.pin(x.a, toneOf(x.v), x.f.name[0])}</g>`)).join('');

    const middle = m.day ? `<span class="label">Your day</span><span class="num">${m.day}</span><span class="label">${myPhase(m).name}</span>`
      : `<span class="word">${m.none ? 'Your<br>circle' : 'Where<br>are you?'}</span>`;
    return `<div class="ring-wrap${animateRing ? ' assemble' : ''}"><svg class="ring" viewBox="-216 -216 432 432" role="group" aria-label="Cycle ring">
      <g>${facets}</g><g class="pins">${drawn}</g></svg><div class="ring-mid">${middle}</div></div>`;
  }
  // Nudge drops apart when several people are on similar days. Mine stays put.
  function spread(pins) {
    const full = Math.PI * 2;
    for (let round = 0; round < 120; round++) {
      let moved = false;
      for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
        const A = pins[i]; const B = pins[j];
        const need = A.me || B.me ? .285 : .245;
        let gap = (B.a - A.a) % full;
        if (gap > Math.PI) gap -= full; if (gap < -Math.PI) gap += full;
        if (Math.abs(gap) >= need - .001) continue;
        const push = (need - Math.abs(gap)) * (gap < 0 ? -1 : 1);
        if (A.me) B.a += push; else if (B.me) A.a -= push; else { A.a -= push / 2; B.a += push / 2; }
        moved = true;
      }
      if (!moved) break;
    }
  }

  function circleView() {
    const current = state.groups.find((g) => g.id === group);
    const friends = FRIENDS.filter((f) => !current || current.members.includes(f.id));
    const m = me();
    const order = { period: 0, before: 1, mid: 2, after: 3 };
    const sorted = [...friends].sort((a, b) => (order[seenOf(a).phase] ?? 9) - (order[seenOf(b).phase] ?? 9));
    return `<header class="hero">${header()}<h1 class="sr">Your circle</h1>
      <div class="chips" role="group" aria-label="Show">${[{ id: 'all', name: 'Everyone' }, ...state.groups].map((g) => `<button class="chip cut" data-act="group" data-id="${g.id}" aria-pressed="${g.id === group}">${esc(g.name)}</button>`).join('')}<button class="chip cut" data-act="edit-group">+ New group</button></div>
      ${ring(friends)}<p class="hero-line">${circleLine(friends, m)}</p>
      ${state.quiet ? '<p class="quiet-note muted small">You’ve gone quiet. Friends can’t see where you are.</p>' : ''}
      <div class="hero-foot"><button class="btn cut" data-act="log">Log today</button></div></header>
    <main>
      ${state.giftSeen ? '' : `<div class="gift cut">${Art.reaction('hug')}<p><b>Lena sent you a hug.</b><br><span class="muted small">Just now</span></p><button class="close" data-act="gift" aria-label="Dismiss">${I.close}</button></div>`}
      <section><div class="head"><h2>${current ? esc(current.name) : 'Your friends'}</h2>${current ? `<button class="btn soft cut" data-act="edit-group" data-id="${current.id}">Edit group</button>` : '<button class="btn soft cut" data-act="groups">Edit groups</button>'}</div><ul class="rows">${sorted.map((f) => {
        const v = seenOf(f); const more = comingUp(v);
        return `<li><button class="row" data-act="friend" data-id="${f.id}">${Art.avatar(toneOf(v), f.name[0])}
          <span class="grow"><span class="name">${f.name}</span><br>${describe(v)}${more ? `<br><span class="muted small">${more}</span>` : ''}</span>
          ${v.phase ? Art.phaseIcon(v.phase) : ''}</button></li>`;
      }).join('')}</ul></section>
      <section><h2>The four phases</h2><div class="legend">${Object.entries(PHASES).map(([id, p]) => `<div>${Art.phaseIcon(id)}<span><b>${p.name}</b><br><span class="muted small">${p.about}</span></span></div>`).join('')}</div></section>
    </main>`;
  }

  // --- Me ---
  function calendar(s) {
    const t = today();
    const first = `${month}-01`;
    const lead = (dateOf(first).getDay() + 6) % 7;
    const [y, mo] = month.split('-').map(Number);
    const count = new Date(y, mo, 0).getDate();
    const guesses = new Set(s ? Cycle.predictedDays(s, state.periodLength, t, Math.ceil(125 / s.length) + 1) : []);
    let cells = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<span class="dow" aria-hidden="true">${d}</span>`).join('') + '<span></span>'.repeat(lead);
    for (let i = 0; i < count; i++) {
      const iso = Cycle.addDays(first, i); const log = state.logs[iso];
      const isBled = bled(log); const guess = guesses.has(iso) && !isBled;
      const spot = log && log.flow === 'spotting';
      const has = log && (log.mood || log.note || (log.symptoms || []).length);
      const words = [nice(iso, { weekday: 'long', day: 'numeric', month: 'long' }), iso === t && 'today', isBled && `period, ${FLOWS[log.flow].toLowerCase()}`, spot && 'spotting', guess && 'period expected', has && 'has other entries'].filter(Boolean).join(', ');
      cells += `<button class="day cut${isBled ? ' bled' : ''}${guess ? ' guess' : ''}${spot ? ' spot' : ''}${has ? ' has' : ''}${iso === t ? ' now' : ''}" data-act="log" data-id="${iso}" aria-label="${words}" ${iso > t ? 'disabled' : ''}>${i + 1}</button>`;
    }
    const limit = Cycle.addDays(t, 92).slice(0, 7);
    return `<section><div class="cal-head"><button data-act="month" data-id="-1" aria-label="Previous month">${I.left}</button>
      <h2 aria-live="polite">${nice(first, { month: 'long', year: 'numeric' })}</h2><button data-act="month" data-id="1" aria-label="Next month" ${month >= limit ? 'disabled' : ''}>${I.right}</button></div>
      <div class="cal">${cells}</div>
      <div class="keys"><span><i class="key bled"></i>Period</span><span><i class="key guess"></i>Expected</span><span><i class="key spotkey"></i>Spotting</span><span><i class="key dot"></i>Mood, symptoms or note</span></div>
      <p class="muted small" style="margin-top:12px">Tap any past day to add or change it.</p></section>`;
  }
  function meView() {
    const s = myStatus(); const m = me();
    const title = m.none ? 'No periods at the moment' : !s ? 'Nothing logged yet' : myPhase(m).name;
    const next = !s ? '' : s.late ? 'Any day' : s.daysUntil === 0 ? 'Today' : nice(s.next);
    const facts = s ? `<div class="facts"><div class="fact cut"><span class="small muted">Next period, roughly</span><b>${next}</b><span class="small">${s.late ? `estimated ${nice(s.next)}` : s.daysUntil ? `in ${plural(s.daysUntil, 'day')}` : 'give or take'}</span></div>
      <div class="fact cut"><span class="small muted">Usual cycle</span><b>${plural(s.length, 'day')}</b><span class="small">${s.min === null ? 'from your settings' : s.min === s.max ? 'from your entries' : `ranging ${s.min} to ${s.max}`}</span></div></div>` : '';
    const lengths = s ? s.lengths.map((n, i) => ({ n, start: s.starts[i] })).slice(-4).reverse() : [];
    const longest = Math.max(1, ...lengths.map((x) => x.n));
    const bleed = (x) => { let n = 1; while (bled(state.logs[Cycle.addDays(x.start, n)])) n++; return n; };
    return `<header class="hero">${header()}<h1>${title}</h1>${m.day ? `<p class="muted" style="margin-top:6px">Day ${m.day}${m.late ? '. Cycles can vary, and so can estimates.' : ` of about ${m.length}`}</p>` : ''}${facts}
      <div class="hero-foot"><button class="btn cut wide" data-act="log">Log today</button></div></header>
    <main>${calendar(s)}
      ${lengths.length ? `<section><h2>Past cycles</h2><div class="past">${lengths.map((x) => `<span class="small">${nice(x.start)}</span><div class="track cut" style="width:${x.n / longest * 100}%"><i style="width:${bleed(x) / x.n * 100}%"></i><b>${plural(x.n, 'day')}</b></div>`).join('')}</div></section>` : ''}
      <section class="muted small"><p>Dates ahead are estimates. Don’t use them for contraception or medical decisions.</p></section></main>`;
  }

  // --- Sharing ---
  function sharingView() {
    return `<header class="hero">${header()}<h1>You decide who sees what</h1><p class="muted" style="margin-top:10px">Symptoms and notes are never shared with anyone.</p></header>
    <main><label class="switch cut"><span><b>Go quiet</b><br><span class="muted small">Friends see “Not sharing right now”. They aren’t notified or given a reason.</span></span><input type="checkbox" role="switch" data-change="quiet" ${state.quiet ? 'checked' : ''}></label>
      <section style="margin-top:30px"><h2>What each friend sees</h2><ul class="rows">${FRIENDS.map((f) => `<li class="share"><div class="top">${Art.avatar(toneOf(seenOf(f)), f.name[0])}
        <div class="grow"><b class="display" style="font-size:18px">${f.name}</b><br><span class="muted small">${state.quiet ? 'Paused while you’re quiet' : groupsOf(f)}</span></div></div>
        <div class="controls"><span class="pick"><select data-change="level" data-id="${f.id}" aria-label="What ${f.name} can see">${Object.entries(LEVELS).map(([id, l]) => `<option value="${id}" ${state.sharing[f.id] === id ? 'selected' : ''}>${l}</option>`).join('')}</select>${I.right}</span>
        <button class="btn soft cut" data-act="preview" data-id="${f.id}" aria-label="Preview what ${f.name} sees">Preview</button></div></li>`).join('')}</ul></section>
      <section><button class="btn cut wide" data-act="invite">Invite a friend</button></section></main>`;
  }

  // --- Welcome ---
  function welcomeView() {
    if (welcomeStep === 'hello') return `<div class="welcome"><h1>Bloody<br>Brilliant</h1>${Art.burst()}
      <p class="lead">See where your friends are in their cycles, and send chocolate at the right moment.</p>
      <button class="btn cut wide" data-act="tour">Just show me around</button><button class="btn cut wide night" data-act="setup">Start with my own dates</button>
      <p class="note">This is a demo. The friends are invented, and anything you enter stays on this device.</p></div>`;
    const t = today();
    return `<div class="welcome"><form data-form="setup" novalidate><button type="button" class="back" data-act="hello">Back</button><h1>First, you</h1><p class="muted" style="color:var(--night-muted)">A rough guess is fine. You can change it later.</p>
      <label class="field"><span>Your name</span><input name="name" maxlength="24" autocomplete="given-name"></label>
      <label class="field"><span>First day of your last period</span><input name="start" type="date" max="${t}" min="${Cycle.addDays(t, -60)}"></label>
      <label class="field"><span>Usual cycle length, in days</span><input name="cycle" type="number" inputmode="numeric" min="18" max="60" value="28"></label>
      <p class="error" role="alert"></p><button type="submit" class="btn cut wide">Show me my circle</button></form></div>`;
  }

  // --- Sheets ---
  function openSheet(html) {
    sheet.innerHTML = `<div class="sheet">${html}</div>`;
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
  }
  const seesList = (v) => {
    if (v.quiet) return `${Art.quietDrop()}<p style="text-align:center"><b class="display" style="font-size:20px">Not sharing right now</b></p>`;
    const rows = [`<div>${v.phase ? Art.phaseIcon(v.phase) : Art.drop('quiet')}<span><b>${v.phase ? PHASES[v.phase].name : describe(v)}</b>${v.day ? `Day ${v.day}` : ''}</span></div>`];
    if (v.day && v.phase !== 'period') rows.push(`<div>${Art.phaseIcon('period')}<span>${until(v)}</span></div>`);
    if (v.mood) rows.push(`<div>${Art.mood(v.mood)}<span>Feeling ${MOODS[v.mood].toLowerCase()}</span></div>`);
    return `<div class="sees cut">${rows.join('')}</div>`;
  };
  function friendSheet(id) {
    const f = FRIENDS.find((x) => x.id === id); const v = seenOf(f);
    const sent = state.sent[id] && state.sent[id].date === today() ? state.sent[id].type : '';
    openSheet(`<div class="sheet-head">${Art.avatar(toneOf(v), f.name[0])}<div><h2 id="sheet-title">${f.name}</h2><p class="muted">Tap a group to add or remove ${f.name}</p></div>${closeBtn}</div>
      <div class="opts member" role="group" aria-label="Groups ${f.name} is in">${state.groups.map((g) => { const on = g.members.includes(id); return `<button class="chip cut" data-act="member" data-id="${id}" data-group="${g.id}" aria-pressed="${on}">${on ? I.tick : ''}${esc(g.name)}</button>`; }).join('')}<button class="chip cut" data-act="edit-group" data-friend="${id}">+ New group</button></div>
      ${seesList(v)}<h3>Send a little something</h3>
      <div class="send">${Object.entries(REACTIONS).map(([r, label]) => `<button class="cut${sent === r ? ' sent' : ''}" data-act="react" data-id="${id}" data-type="${r}">${Art.reaction(r)}<span>${sent === r ? 'Sent today' : label}</span></button>`).join('')}</div>`);
  }
  function groupsSheet() {
    openSheet(`<div class="sheet-head"><div><h2 id="sheet-title">Your groups</h2><p class="muted">Only you can see these.</p></div>${closeBtn}</div>
      <ul class="rows">${state.groups.map((g) => `<li><button class="row" data-act="edit-group" data-id="${g.id}"><span class="grow"><span class="name">${esc(g.name)}</span><br><span class="muted small">${names(FRIENDS.filter((f) => g.members.includes(f.id)).map((f) => f.name)) || 'No one yet'}</span></span><span class="go">${I.right}</span></button></li>`).join('')}</ul>
      <div class="actions"><button class="btn cut wide" data-act="edit-group">New group</button></div>`);
  }
  function groupSheet(id, friend) {
    const g = state.groups.find((x) => x.id === id) || { name: '', members: friend ? [friend] : [] };
    openSheet(`<form data-form="group" data-id="${id || ''}" novalidate><div class="sheet-head"><div><h2 id="sheet-title">${id ? 'Edit group' : 'New group'}</h2><p class="muted">Only you can see your groups.</p></div>${closeBtn.replace('<button', '<button type="button"')}</div>
      <label class="field"><span>Name</span><input name="name" maxlength="20" autocomplete="off" value="${esc(g.name)}"></label>
      <fieldset><legend>Who’s in it?</legend><div class="opts moods">${FRIENDS.map((f) => `<label><input type="checkbox" name="members" value="${f.id}" ${g.members.includes(f.id) ? 'checked' : ''}><span class="face cut">${Art.avatar(toneOf(seenOf(f)), f.name[0])}${f.name}</span></label>`).join('')}</div></fieldset>
      <p class="error" role="alert"></p><div class="actions"><button class="btn cut wide" type="submit">Save</button>${id ? `<button type="button" class="btn soft cut wide" data-act="delete-group" data-id="${id}">Delete group</button>` : ''}</div></form>`);
  }
  function deleteGroupSheet(id) {
    const g = state.groups.find((x) => x.id === id);
    openSheet(`<div class="sheet-head"><div><h2 id="sheet-title">Delete “${esc(g.name)}”?</h2></div>${closeBtn}</div><p>Your friends stay in your circle. Only the group goes.</p>
      <div class="actions"><button class="btn cut wide" data-act="delete-group-yes" data-id="${id}">Delete group</button><button class="btn soft cut wide" data-act="edit-group" data-id="${id}">Keep it</button></div>`);
  }
  function previewSheet(id) {
    const f = FRIENDS.find((x) => x.id === id);
    const v = visibleTo(me(), state.sharing[id], state.quiet); const name = state.name || 'You';
    openSheet(`<div class="sheet-head"><div><h2 id="sheet-title">What ${f.name} sees</h2><p class="muted">${state.quiet ? 'You’ve gone quiet' : LEVELS[state.sharing[id]]}</p></div>${closeBtn}</div>
      <div class="row">${Art.avatar(toneOf(v), esc([...name][0].toUpperCase()))}<span class="name">${esc(name)}</span></div>${seesList(v)}<p class="muted small" style="margin-top:14px">Nothing else about you reaches ${f.name}.</p>`);
  }
  function inviteSheet() {
    openSheet(`<div class="sheet-head"><div><h2 id="sheet-title">Invite a friend</h2></div>${closeBtn}</div>
      <div style="width:120px;margin:6px auto 20px">${Art.reaction('hug')}</div>
      <div class="prose"><p>In the real app, you’d send a private link. Your friend joins only if they accept, and starts out seeing just your phase.</p><p><b>Invites don’t work in this demo yet.</b></p></div>
      <div class="actions"><button class="btn cut wide" data-act="close">Got it</button></div>`);
  }
  function logSheet(iso) {
    const log = { flow: 'none', mood: '', symptoms: [], note: '', ...state.logs[iso] };
    const isToday = iso === today();
    const chips = (type, name, entries, on) => entries.map(([v, l]) => `<label><input type="${type}" name="${name}" value="${v}" ${on(v) ? 'checked' : ''}><span class="chip cut">${l}</span></label>`).join('');
    openSheet(`<form data-form="log" data-id="${iso}"><div class="sheet-head"><div><h2 id="sheet-title">${isToday ? 'How’s today?' : nice(iso, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>${isToday ? `<p class="muted">${nice(iso, { weekday: 'long', day: 'numeric', month: 'long' })}</p>` : ''}</div>${closeBtn.replace('<button', '<button type="button"')}</div>
      <fieldset style="margin-top:0"><legend>Bleeding</legend><div class="opts flows">${chips('radio', 'flow', Object.entries(FLOWS), (v) => log.flow === v)}</div></fieldset>
      <fieldset><legend>Mood</legend><div class="opts moods">${Object.entries(MOODS).map(([v, l]) => `<label><input type="checkbox" name="mood" value="${v}" ${log.mood === v ? 'checked' : ''}><span class="face cut">${Art.mood(v)}${l}</span></label>`).join('')}</div></fieldset>
      <fieldset><legend>Symptoms</legend><div class="opts">${chips('checkbox', 'symptoms', SYMPTOMS.map((s) => [s, s]), (v) => log.symptoms.includes(v))}</div></fieldset>
      <label class="field"><span>Private note</span><textarea name="note" maxlength="500">${esc(log.note)}</textarea></label>
      <p class="muted small" style="margin-top:8px">Symptoms and notes are never shared.</p>
      <div class="actions"><button class="btn cut wide" type="submit">Save</button></div></form>`);
  }
  function settingsSheet() {
    openSheet(`<form data-form="settings" novalidate><div class="sheet-head"><div><h2 id="sheet-title">Settings</h2></div>${closeBtn.replace('<button', '<button type="button"')}</div>
      <label class="field"><span>Your name</span><input name="name" maxlength="24" value="${esc(state.name)}"></label>
      <label class="field"><span>Usual cycle length, in days</span><input name="cycle" type="number" inputmode="numeric" min="18" max="60" value="${state.cycleLength}"></label>
      <p class="muted small" style="margin-top:6px">Used until you’ve logged two periods. After that, your own average takes over.</p>
      <label class="field"><span>Usual period length, in days</span><input name="period" type="number" inputmode="numeric" min="1" max="10" value="${state.periodLength}"></label>
      <label class="switch cut" style="margin-top:20px"><span><b>I don’t have periods right now</b><br><span class="muted small">Hides predictions. You keep your circle and your entries.</span></span><input type="checkbox" role="switch" name="none" ${state.noPeriod ? 'checked' : ''}></label>
      <p class="error" role="alert"></p><div class="actions"><button class="btn cut wide" type="submit">Save</button></div></form>
      <h3>Your privacy in this demo</h3><div class="prose"><p>Everything you enter stays in this browser. It isn’t sent anywhere, there are no accounts, and nobody is counting visits.</p><p>Clearing your browser data deletes it, and there’s no backup yet.</p></div>
      <div class="actions"><button class="btn soft cut wide" data-act="reset">Reset the demo</button></div>`);
  }
  function resetSheet() {
    openSheet(`<div class="sheet-head"><div><h2 id="sheet-title">Reset the demo?</h2></div>${closeBtn}</div><p>This deletes everything you’ve entered on this device. It can’t be undone.</p>
      <div class="actions"><button class="btn cut wide" data-act="reset-yes">Delete and start over</button><button class="btn soft cut wide" data-act="close">Keep my entries</button></div>`);
  }

  // --- Drawing the page ---
  function render() {
    if (!state.ready) { app.innerHTML = welcomeView(); return; }
    const body = { circle: circleView, me: meView, sharing: sharingView }[view]();
    app.innerHTML = `${body}<nav class="tabs" aria-label="Main">${[['circle', 'Circle'], ['me', 'Me'], ['sharing', 'Sharing']].map(([id, l]) => `<button data-act="tab" data-id="${id}" ${view === id ? 'aria-current="page"' : ''}>${I[id]}${l}</button>`).join('')}</nav>`;
    animateRing = false;
  }
  const refocus = (selector) => { const el = app.querySelector(selector); if (el) el.focus({ preventScroll: true }); };
  function enter() { state.ready = true; view = 'circle'; group = 'all'; month = today().slice(0, 7); animateRing = true; save(); render(); scrollTo(0, 0); }

  function sparkle(button) {
    const colours = ['#f5485a', '#fcbc38', '#fd8568', '#b878c1'];
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i'); const a = i / 12 * Math.PI * 2;
      s.className = 'spark'; s.style.cssText = `background:${colours[i % 4]};--x:${Math.cos(a) * 74}px;--y:${Math.sin(a) * 60}px`;
      button.append(s); setTimeout(() => s.remove(), 650);
    }
  }

  const actions = {
    tour() { state = sampleState(); enter(); },
    setup() { welcomeStep = 'setup'; render(); scrollTo(0, 0); },
    hello() { welcomeStep = 'hello'; render(); },
    tab(d) { view = d.id; render(); scrollTo(0, 0); refocus(`.tabs [data-id=${d.id}]`); },
    group(d) {
      const x = app.querySelector('.chips').scrollLeft; group = d.id; render();
      app.querySelector('.chips').scrollLeft = x; refocus(`.chip[data-id="${d.id}"]`);
    },
    month(d) { const [y, m] = month.split('-').map(Number); month = Cycle.toISO(new Date(y, m - 1 + Number(d.id), 1)).slice(0, 7); render(); refocus(`[data-act=month][data-id="${d.id}"]`); },
    gift() { state.giftSeen = true; save(); render(); },
    log(d) { logSheet(d.id || today()); },
    friend(d) { friendSheet(d.id); },
    preview(d) { previewSheet(d.id); },
    invite: inviteSheet, settings: settingsSheet, reset: resetSheet,
    groups: groupsSheet,
    'edit-group'(d) { groupSheet(d.id, d.friend); },
    'delete-group'(d) { deleteGroupSheet(d.id); },
    'delete-group-yes'(d) {
      state.groups = state.groups.filter((g) => g.id !== d.id); if (group === d.id) group = 'all';
      const ok = save(); sheet.close(); render(); if (ok) toast('Group deleted');
    },
    member(d) {
      const g = state.groups.find((x) => x.id === d.group);
      g.members = g.members.includes(d.id) ? g.members.filter((x) => x !== d.id) : [...g.members, d.id];
      save(); render(); friendSheet(d.id); sheet.querySelector(`[data-group="${d.group}"]`).focus({ preventScroll: true });
    },
    close() { sheet.close(); },
    react(d) {
      state.sent[d.id] = { type: d.type, date: today() }; const ok = save();
      friendSheet(d.id);
      const button = sheet.querySelector(`[data-type=${d.type}]`); button.focus({ preventScroll: true }); sparkle(button);
      if (ok) toast(`Sent to ${FRIENDS.find((f) => f.id === d.id).name} (just pretend, for now)`);
    },
    'reset-yes'() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing saved */ } state = freshState(); welcomeStep = 'hello'; sheet.close(); render(); scrollTo(0, 0); },
  };
  document.addEventListener('click', (e) => {
    if (e.target === sheet) { sheet.close(); return; }
    const el = e.target.closest('[data-act]'); if (el) actions[el.dataset.act](el.dataset);
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('g[data-act]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); actions[el.dataset.act](el.dataset); }
  });
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.change === 'quiet') { state.quiet = el.checked; if (save()) toast(el.checked ? 'You’ve gone quiet' : 'You’re sharing again'); render(); refocus('[data-change=quiet]'); }
    if (el.dataset.change === 'level') { state.sharing[el.dataset.id] = el.value; if (save()) toast(`${FRIENDS.find((f) => f.id === el.dataset.id).name} now sees: ${LEVELS[el.value].toLowerCase()}`); }
    // One mood at a time, and tapping it again clears it.
    if (el.name === 'mood' && el.checked) sheet.querySelectorAll('[name=mood]').forEach((x) => { if (x !== el) x.checked = false; });
  });

  const whole = (value, min, max) => { const n = Number(value); return value !== '' && Number.isInteger(n) && n >= min && n <= max ? n : null; };
  const forms = {
    setup(form, data, fail) {
      const cycle = whole(data.get('cycle'), 18, 60); const start = data.get('start');
      if (!start || start > today() || start < Cycle.addDays(today(), -60)) return fail('Pick a start date in the last 60 days.');
      if (cycle === null) return fail('Cycle length should be between 18 and 60 days.');
      state = { ...freshState(), name: data.get('name').trim(), cycleLength: cycle };
      state.logs[start] = { flow: 'medium', mood: '', symptoms: [], note: '' };
      enter();
    },
    log(form, data) {
      const entry = { flow: data.get('flow') || 'none', mood: data.get('mood') || '', symptoms: data.getAll('symptoms'), note: data.get('note').trim() };
      const empty = entry.flow === 'none' && !entry.mood && !entry.symptoms.length && !entry.note;
      if (empty) delete state.logs[form.dataset.id]; else state.logs[form.dataset.id] = entry;
      const ok = save(); sheet.close(); render();
      const logo = app.querySelector('.bar .drop'); if (logo) logo.classList.add('glinting');
      if (ok) toast(empty ? 'Entry cleared' : 'Saved');
    },
    group(form, data, fail) {
      const name = data.get('name').trim(); const id = form.dataset.id;
      if (!name) return fail('Give the group a name.');
      if ([{ id: 'all', name: 'Everyone' }, ...state.groups].some((g) => g.id !== id && g.name.toLowerCase() === name.toLowerCase())) return fail('You already have a group with that name.');
      const members = data.getAll('members');
      if (id) Object.assign(state.groups.find((g) => g.id === id), { name, members });
      else { group = `g${Date.now()}`; state.groups.push({ id: group, name, members }); }
      const ok = save(); sheet.close(); render(); if (ok) toast('Group saved');
      const chip = app.querySelector('.chip[aria-pressed=true]'); if (chip) chip.scrollIntoView({ inline: 'center', block: 'nearest' });
    },
    settings(form, data, fail) {
      const cycle = whole(data.get('cycle'), 18, 60); const period = whole(data.get('period'), 1, 10);
      if (cycle === null) return fail('Cycle length should be between 18 and 60 days.');
      if (period === null) return fail('Period length should be between 1 and 10 days.');
      Object.assign(state, { name: data.get('name').trim(), cycleLength: cycle, periodLength: period, noPeriod: data.has('none') });
      const ok = save(); sheet.close(); render(); if (ok) toast('Settings saved');
    },
  };
  document.addEventListener('submit', (e) => {
    e.preventDefault(); const form = e.target;
    forms[form.dataset.form](form, new FormData(form), (text) => { form.querySelector('.error').textContent = text; });
  });

  // Catch up if the app was left open overnight.
  let shownDay = today();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && today() !== shownDay && !sheet.open && state.ready) { shownDay = today(); month = shownDay.slice(0, 7); render(); }
  });

  render();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('./sw.js').catch(() => {});
})();
