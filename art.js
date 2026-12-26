/* All drawings. Everything is built from flat facets in six tones, light to dark,
   as if lit from the upper left. */
(function (root) {
  const TONES = {
    period: ['#ff9a94', '#f5485a', '#d9182f', '#b00d28', '#870820', '#5f0519'],
    after:  ['#ffd9c8', '#ffab91', '#fd8568', '#ea654b', '#c94a36', '#a13626'],
    mid:    ['#fff0bd', '#ffd970', '#fcbc38', '#e99f18', '#c98109', '#9c6006'],
    before: ['#e2b8e6', '#b878c1', '#9450a1', '#743682', '#572565', '#3f194b'],
    quiet:  ['#eadadc', '#d2babe', '#b99ea4', '#a0838b', '#866a73', '#6c535d'],
    cocoa:  ['#d9a27e', '#b87550', '#96573a', '#77412b', '#5a2f20', '#402016'],
  };
  const pts = (list) => list.map((p) => p.map((n) => +n.toFixed(2)).join(',')).join(' ');
  const poly = (list, fill, extra = '') =>
    `<polygon points="${pts(list)}" fill="${fill}" stroke="${fill}" stroke-width=".6" stroke-linejoin="round" ${extra}/>`;

  // --- The drop: outline (O) and flat top (T), in a 100 x 126 box ---
  const O = [[50, 1], [70, 34], [89, 64], [91, 90], [75, 114], [50, 124], [25, 114], [9, 90], [11, 64], [30, 34]];
  const T = [[50, 37], [69, 66], [66, 90], [50, 101], [34, 90], [31, 66]];
  const FACETS = [
    [O[0], O[9], T[0], 1], [O[9], T[5], T[0], 0], [O[9], O[8], T[5], 2], [O[8], O[7], T[5], 1],
    [O[7], T[4], T[5], 2], [O[7], O[6], T[4], 3], [O[6], T[3], T[4], 4], [O[6], O[5], T[3], 3],
    [O[0], O[1], T[0], 3], [O[1], T[1], T[0], 2], [O[1], O[2], T[1], 4], [O[2], O[3], T[1], 3],
    [O[3], T[2], T[1], 4], [O[3], O[4], T[2], 5], [O[4], T[3], T[2], 4], [O[4], O[5], T[3], 5],
  ];
  const glint = (x, y, r, fill = '#fff') =>
    poly([[x, y - r], [x + r * .2, y - r * .2], [x + r, y], [x + r * .2, y + r * .2], [x, y + r], [x - r * .2, y + r * .2], [x - r, y], [x - r * .2, y - r * .2]], fill, 'class="glint"');

  function dropShapes(tone, { shine = false, flat = false } = {}) {
    const c = TONES[tone];
    const table = flat ? poly(T, c[2]) :
      poly([T[0], T[1], T[5]], c[1]) + poly([T[1], T[2], T[4], T[5]], c[2]) + poly([T[2], T[3], T[4]], c[3]);
    return FACETS.map(([a, b, d, i]) => poly([a, b, d], c[i])).join('') + table + (shine ? glint(33, 50, 15) : '');
  }
  const svg = (box, inner, cls = '') => `<svg class="${cls}" viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
  const drop = (tone, opts, cls = 'drop') => svg('0 0 100 126', dropShapes(tone, opts), cls);

  // Dark initials on the pale tones, white on the deep ones.
  const inkOn = (tone) => (tone === 'after' || tone === 'mid' || tone === 'quiet' ? '#3a0612' : '#fff');
  const avatar = (tone, initial) => svg('0 0 100 126',
    `${dropShapes(tone, { flat: true })}<text x="50" y="91" text-anchor="middle" class="initial" fill="${inkOn(tone)}">${initial}</text>`, 'drop');

  // --- Phase icons, 48 x 48 ---
  const ICONS = {
    period: (c) => `<g transform="translate(6.5 2) scale(.35)">${dropShapes('period')}</g>`,
    after: (c) => poly([[23, 45], [22, 24], [26, 24], [26, 45]], c[4])
      + poly([[24, 27], [5, 21], [4, 7]], c[2]) + poly([[24, 27], [4, 7], [18, 10]], c[1])
      + poly([[24, 33], [43, 25], [45, 12]], c[4]) + poly([[24, 33], [45, 12], [31, 16]], c[3]),
    mid: (c) => Array.from({ length: 8 }, (_, i) => {
      const at = (a, r) => [24 + Math.cos(a) * r, 24 + Math.sin(a) * r];
      const a = i * Math.PI / 4; const w = Math.PI / 8;
      const lit = [4, 3, 3, 2, 1, 0, 1, 3][i];
      return poly([at(a - w, 13), at(a, 23), at(a + w, 13)], c[Math.min(5, lit + 1)]) + poly([[24, 24], at(a - w, 13), at(a + w, 13)], c[lit]);
    }).join(''),
    before: (c) => poly([[29, 3], [13, 8], [21, 16]], c[0]) + poly([[13, 8], [4, 22], [18, 25], [21, 16]], c[1])
      + poly([[4, 22], [9, 37], [23, 34], [18, 25]], c[2]) + poly([[9, 37], [24, 45], [32, 38], [23, 34]], c[3])
      + poly([[24, 45], [42, 37], [32, 38]], c[4]) + glint(36, 16, 7, c[1]),
    quiet: (c) => poly([[8, 21], [40, 21], [40, 27], [8, 27]], c[2]),
  };
  const phaseShapes = (phase) => ICONS[phase](TONES[phase]);
  const phaseIcon = (phase) => svg('0 0 48 48', phaseShapes(phase), 'icon');

  // --- Reactions, 80 x 80 ---
  const mini = (tone, x, y, s, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${dropShapes(tone)}</g>`;
  const choc = () => {
    const c = TONES.cocoa; let out = '';
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      if (x === 2 && y === 0) continue;
      const a = 13 + x * 18; const b = 7 + y * 18; const e = 17; const i = 5;
      out += poly([[a, b], [a + e, b], [a + e - i, b + i], [a + i, b + i]], c[0]) + poly([[a, b], [a + i, b + i], [a + i, b + e - i], [a, b + e]], c[1])
        + poly([[a + e, b], [a + e, b + e], [a + e - i, b + e - i], [a + e - i, b + i]], c[4]) + poly([[a, b + e], [a + i, b + e - i], [a + e - i, b + e - i], [a + e, b + e]], c[5])
        + poly([[a + i, b + i], [a + e - i, b + i], [a + e - i, b + e - i], [a + i, b + e - i]], c[2]);
    }
    const r = TONES.period;
    return `<g transform="rotate(-8 40 40)">${out}${poly([[9, 45], [24, 50], [40, 44], [40, 75], [9, 75]], r[2])}${poly([[40, 44], [55, 50], [71, 45], [71, 75], [40, 75]], r[3])}${poly([[9, 45], [24, 50], [9, 62]], r[1])}${poly([[71, 45], [55, 50], [71, 62]], r[4])}</g>`;
  };
  const face = (x, y, r, ink) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(.5)"><path d="M33 74l5-6 5 6M57 74l5-6 5 6M41 86l9 6 9-6" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const hug = () => mini('after', -1, 17, .5, -9) + face(-1, 17, -9, '#3a0612') + mini('period', 32, 9, .5, 9) + face(32, 9, 9, '#fff')
    + poly([[1, 58], [8, 55], [48, 64], [47, 71]], TONES.after[1]) + poly([[48, 64], [54, 61], [53, 69], [47, 71]], TONES.after[0]);
  const bottle = () => {
    const c = TONES.after; const p = TONES.period;
    return poly([[31, 4], [49, 4], [46, 13], [34, 13]], p[4]) + poly([[34, 13], [46, 13], [48, 22], [32, 22]], c[3])
      + poly([[32, 22], [48, 22], [40, 34]], c[1]) + poly([[32, 22], [40, 34], [14, 32]], c[0]) + poly([[48, 22], [66, 32], [40, 34]], c[2])
      + poly([[14, 32], [40, 34], [28, 54], [13, 62]], c[1]) + poly([[66, 32], [67, 62], [52, 54], [40, 34]], c[3])
      + poly([[40, 34], [52, 54], [40, 64], [28, 54]], c[2]) + poly([[13, 62], [28, 54], [40, 64], [40, 76], [20, 76]], c[2])
      + poly([[67, 62], [52, 54], [40, 64], [40, 76], [60, 76]], c[4])
      + poly([[40, 60], [30, 49], [31, 43], [36, 42], [40, 46]], p[1]) + poly([[40, 60], [50, 49], [49, 43], [44, 42], [40, 46]], p[3]);
  };
  const crown = () => {
    const c = TONES.mid; const r = TONES.period;
    return poly([[8, 22], [26, 40], [14, 60]], c[1]) + poly([[72, 22], [54, 40], [66, 60]], c[4])
      + poly([[40, 9], [26, 40], [40, 60]], c[0]) + poly([[40, 9], [54, 40], [40, 60]], c[3])
      + poly([[26, 40], [40, 60], [14, 60]], c[2]) + poly([[54, 40], [40, 60], [66, 60]], c[3])
      + poly([[14, 63], [40, 63], [40, 72], [16, 72]], c[2]) + poly([[40, 63], [66, 63], [64, 72], [40, 72]], c[4])
      + poly([[40, 42], [34, 50], [40, 58]], r[1]) + poly([[40, 42], [46, 50], [40, 58]], r[3])
      + [[8, 19], [40, 7], [72, 19]].map(([x, y]) => poly([[x, y - 5], [x - 4, y], [x, y + 5]], r[1]) + poly([[x, y - 5], [x + 4, y], [x, y + 5]], r[3])).join('');
  };
  const REACTIONS = { chocolate: choc, hug, bottle, crown };
  const reaction = (id) => svg('0 0 80 80', REACTIONS[id](), 'reaction-art');

  // --- Moods: a drop with a face ---
  const line = (d, ink) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  const eye = (x, y, ink) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${ink}"/>`;
  const FACES = {
    great:     ['mid',    (k) => line('M34 72l5-6 5 6M56 72l5-6 5 6', k) + poly([[36, 82], [64, 82], [57, 94], [43, 94]], k)],
    okay:      ['after',  (k) => eye(39, 71, k) + eye(61, 71, k) + line('M40 85l10 5 10-5', k)],
    tired:     ['before', (k) => line('M34 72h10M56 72h10M44 88h12', k)],
    low:       ['quiet',  (k) => eye(39, 73, k) + eye(61, 73, k) + line('M40 91l10-6 10 6', k)],
    irritable: ['period', (k) => line('M33 65l11 6M67 65l-11 6M39 89l6-4 5 4 5-4 6 4', k)],
    sensitive: ['after',  (k) => eye(39, 70, k) + eye(61, 70, k) + line('M43 88h14', k) + poly([[66, 76], [61, 86], [66, 91], [71, 86]], TONES.quiet[0])],
  };
  const mood = (id) => { const [tone, face] = FACES[id]; return svg('0 0 100 126', dropShapes(tone, { flat: true }) + face(inkOn(tone)), 'drop'); };
  const quietDrop = () => svg('0 0 150 126',
    `${dropShapes('quiet', { flat: true })}${line('M33 70l5 4 6-4M56 70l6 4 5-4M46 87h8', '#3a0612')}<g transform="translate(98 4)">${ICONS.before(TONES.before)}</g>`, 'quiet-art');

  // Welcome picture: the drop throwing off shards of every phase colour.
  function burst() {
    const shards = [[-62, 20, 'mid'], [-84, 62, 'after'], [-66, 104, 'before'], [62, 14, 'after'], [88, 58, 'mid'], [68, 106, 'period'], [-36, -14, 'before'], [34, -20, 'period']];
    return svg('-60 -34 220 176', shards.map(([x, y, t], i) => {
      const c = TONES[t]; const r = 7 + (i % 3) * 3; const X = 50 + x; const Y = y + 4;
      return `<g class="shard" style="--i:${i}">${poly([[X, Y - r * 1.5], [X - r, Y], [X, Y + r]], c[1])}${poly([[X, Y - r * 1.5], [X + r, Y], [X, Y + r]], c[3])}</g>`;
    }).join('') + dropShapes('period', { shine: true }), 'burst-art');
  }

  // --- The ring ---
  const polar = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
  const LIGHT = [-0.55, -0.83];
  function ringFacet(day, length, phase, current) {
    const step = Math.PI * 2 / length; const gap = Math.min(.018, step * .1);
    const a0 = (day - 1) * step + gap; const a1 = day * step - gap; const mid = (a0 + a1) / 2;
    const inner = current ? 98 : 104; const outer = current ? 143 : 136;
    const p = [polar(a0, inner), polar(a0, outer), polar(a1, outer), polar(a1, inner)];
    const c = polar(mid + (day % 2 ? 1 : -1) * step * .12, (inner + outer) / 2 + (day % 3 - 1) * 4);
    const faces = [[p[1], p[2], mid], [p[2], p[3], mid + Math.PI / 2], [p[3], p[0], mid + Math.PI], [p[0], p[1], mid - Math.PI / 2]];
    const shapes = faces.map(([a, b, n]) => {
      const [x, y] = polar(n, 1);
      const tone = Math.max(0, Math.min(5, Math.round((1 - (x * LIGHT[0] + y * LIGHT[1])) / 2 * 4 + (day % 2 ? .35 : -.15))));
      return poly([a, b, c], TONES[phase][tone]);
    }).join('');
    return `<g class="facet" style="--i:${day}">${shapes}${current ? poly(p, 'none', 'class="facet-now"') : ''}</g>`;
  }

  // A drop outside the ring with its tip pointing at a day.
  function pin(angle, tone, initial, { big = false } = {}) {
    const s = big ? .56 : .45; const [x, y] = polar(angle, (big ? 146 : 140) + 77 * s);
    return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})"><circle class="pin-hit" r="25" fill="transparent"/>
      <g transform="rotate(${(angle * 180 / Math.PI + 180).toFixed(1)}) scale(${s}) translate(-50 -78)">${dropShapes(tone, { flat: true })}</g>
      <text y="${big ? 5 : 6}" text-anchor="middle" class="pin-text${big ? ' big' : ''}" fill="${inkOn(tone)}">${initial}</text></g>`;
  }

  const api = { TONES, drop, dropShapes, avatar, phaseIcon, phaseShapes, reaction, mood, quietDrop, burst, ringFacet, pin, polar, svg };
  if (typeof module !== 'undefined') module.exports = api; else root.Art = api;
})(this);
