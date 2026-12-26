/* Date and cycle calculations. Dates are plain 'YYYY-MM-DD' text, so time zones
   and clock changes can't shift a day. */
(function (root) {
  const DAY = 86400000;
  const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const pad = (n) => String(n).padStart(2, '0');

  const toISO = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const addDays = (iso, n) => new Date(utc(iso) + n * DAY).toISOString().slice(0, 10);
  const diff = (from, to) => Math.round((utc(to) - utc(from)) / DAY);

  // A bleeding day this long after the previous one counts as a new period.
  const NEW_PERIOD_GAP = 12;

  function periodStarts(days) {
    const starts = [];
    let previous = null;
    [...days].sort().forEach((day) => {
      if (!previous || diff(previous, day) >= NEW_PERIOD_GAP) starts.push(day);
      previous = day;
    });
    return starts;
  }

  // Average of up to six recent cycles. Long gaps are probably missed entries.
  function cycleStats(starts, fallback) {
    const lengths = starts.slice(1).map((s, i) => diff(starts[i], s)).filter((n) => n >= 15 && n <= 60);
    const recent = lengths.slice(-6);
    if (!recent.length) return { length: fallback, lengths, min: null, max: null };
    return {
      length: Math.round(recent.reduce((a, b) => a + b, 0) / recent.length),
      lengths, min: Math.min(...recent), max: Math.max(...recent),
    };
  }

  // First and last day of each phase, always in order and covering the cycle once.
  function phaseRanges(length, periodLength) {
    const period = Math.min(periodLength, length - 3);
    const middle = length - 14;
    const midStart = Math.max(period + 2, middle - 2);
    const midEnd = Math.min(length - 1, Math.max(midStart, middle + 2));
    return {
      period: [1, period],
      after: [period + 1, midStart - 1],
      mid: [midStart, midEnd],
      before: [midEnd + 1, length],
    };
  }

  function phaseFor(day, length, periodLength) {
    const ranges = phaseRanges(length, periodLength);
    return Object.keys(ranges).find((p) => day >= ranges[p][0] && day <= ranges[p][1]) || 'before';
  }

  function status({ periodDays, cycleLength, periodLength, today }) {
    const days = periodDays.filter((d) => d <= today);
    const starts = periodStarts(days);
    if (!starts.length) return null;
    const stats = cycleStats(starts, cycleLength);
    const start = starts[starts.length - 1];
    const day = diff(start, today) + 1;
    const next = addDays(start, stats.length);
    return {
      ...stats, start, starts, day, next,
      daysUntil: diff(today, next),
      late: Math.max(0, diff(next, today)),
      phase: days.includes(today) ? 'period' : phaseFor(day, stats.length, periodLength),
    };
  }

  // Estimated period days still to come. An overdue one is shown from today.
  function predictedDays(s, periodLength, today, cycles = 3) {
    if (!s) return [];
    const out = [];
    for (let i = 0; i < periodLength; i++) out.push(addDays(s.start, i));
    const first = s.next < today ? today : s.next;
    for (let c = 0; c < cycles; c++) {
      for (let i = 0; i < periodLength; i++) out.push(addDays(first, c * s.length + i));
    }
    return out.filter((d) => d >= today);
  }

  // Places someone on a ring drawn for another cycle length, matching by phase.
  function ringDay(day, length, periodLength, ringLength, ringPeriod, phaseOnly) {
    const phase = phaseFor(day, length, periodLength);
    const [a, b] = phaseRanges(length, periodLength)[phase];
    const [c, d] = phaseRanges(ringLength, ringPeriod)[phase];
    const share = phaseOnly ? 0.5 : (Math.min(day, b) - a + 0.5) / (b - a + 1);
    return c + share * (d - c + 1) - 0.5;
  }

  const api = { toISO, addDays, diff, periodStarts, cycleStats, phaseRanges, phaseFor, status, predictedDays, ringDay };
  if (typeof module !== 'undefined') module.exports = api; else root.Cycle = api;
})(this);
