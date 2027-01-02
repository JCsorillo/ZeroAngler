require('../src/suncalc.js'); if (!globalThis.SunCalc) globalThis.SunCalc = require('../src/suncalc.js');
require('../src/core.js');
const Z = globalThis.ZA, assert = require('assert');
const t0 = Date.UTC(2026, 11, 30, 16), H = Z.HOUR;               // 00:00 Manila, Dec 31
const times = Array.from({ length: 72 }, (_, i) => t0 + i * H);
const hs = times.map((_, i) => Math.cos(2 * Math.PI * (i - 3) / 12.4));
const ex = Z.extremes(times, hs);
assert(Math.abs(ex[0].t - (t0 + 3 * H)) < 10 * 60e3 && ex[0].type === 'high');
const o = Z.observe(ex, 'high', ex[0].t + 50 * 60e3); assert.strictEqual(o.diffMin, 50);
assert.strictEqual(Z.observe(ex, 'high', ex[0].t + 5 * H), null);
assert.strictEqual(Z.offsetOf([{ diffMin: 40 }, { diffMin: 50 }, { diffMin: 200 }]), 50);
assert.strictEqual(Z.offsetOf([]), 0);
assert(Math.abs(Z.heightAt(times, hs, t0 + 4 * H, 60) - hs[3]) < 1e-9);
assert.strictEqual(Z.heightAt(times, hs, t0 - H), null);
assert.strictEqual(Z.stage(ex, ex[0].t), 'turning');
assert.strictEqual(Z.stage(ex, ex[0].t + 2 * H), 'falling');
const p = Z.solunar(t0, t0 + 24 * H, 10.7, 122.56);
assert(p.length >= 3 && p.length <= 5, 'periods ' + p.length);
assert(p.every(x => x.t >= t0 && x.t <= t0 + 24 * H));
const hours = times.slice(0, 24).map((t, i) => ({ t, wind: 8, gust: 12, code: i === 6 ? 95 : 1 }));
const sc = Z.scoreHours(hours, { periods: p, sun: [t0 + 6 * H], height: t => Z.heightAt(times, hs, t) });
assert(sc.every(h => h.score >= 0 && h.score <= 100) && sc[6].score <= 10);
const calmSea = Z.scoreHours(hours.map(h => ({ ...h, wave: 0.4 })), { periods: p, sun: [t0 + 6 * H], height: t => Z.heightAt(times, hs, t) });
const roughSea = Z.scoreHours(hours.map(h => ({ ...h, wave: 4 })), { periods: p, sun: [t0 + 6 * H], height: t => Z.heightAt(times, hs, t) });
assert(roughSea.every(h => h.rough), '4 m waves must mark every hour rough');
assert(roughSea.some((h, i) => h.score < calmSea[i].score), '4 m waves must reduce at least one hourly score');
assert.strictEqual(Z.bestWindows(roughSea).length, 0, 'rough sea must not produce recommended windows');
const afterNow = Z.bestWindows(sc, 3, t0 + 7 * H);
assert(afterNow.every(w => w.start > t0 + 7 * H), 'windows that have already started must be excluded');
const severeWaveHours = hours.map(h => ({ ...h, wave: 4 }));
assert(Z.dayScore([{ score: 90 }], severeWaveHours) <= 25, '4 m waves must cap the daily score at Slow');
const highWaveHours = hours.map(h => ({ ...h, wave: 3.2 }));
assert(Z.dayScore([{ score: 90 }], highWaveHours) <= 35, '3 m waves must prevent a Good daily score');
const moderateWaveHours = hours.map(h => ({ ...h, wave: 2.6 }));
assert(Z.dayScore([{ score: 90 }], moderateWaveHours) <= 45, '2.5 m waves must prevent a Very good daily score');
const r = Z.rigTip({ depth: 'deep', wind: 30, gust: 45, moving: true, rodMax: 12, lureG: 3 });
assert(r.total <= 12 && r.capped && r.windy);
assert(Z.rigTip({ depth: 'shallow', wind: 0, gust: 0, rodMax: 3, lureG: 5 }).over);
assert.strictEqual(Z.patterns([{ count: 0, cond: { stage: 'rising', wind: 5, moon: 'Full moon' } }, { count: 2 }]).n, 1);
{
  const Z = (typeof ZA !== 'undefined' ? ZA : globalThis.ZA);
  const base = { depth: 'mid', wind: 22, gust: 28, moving: false, rodMax: Infinity, lureG: 0, wave: 0.4, waterType: 'saltwater' };
  if (Z.lureGuide({ ...base, spot: 'shore' }).rough) throw new Error('22 km/h must be fine from the beach');
  if (!Z.lureGuide({ ...base, spot: 'kayak' }).rough) throw new Error('22 km/h must stop a kayak');
  if (Z.spotFor('kayak', 'freshwater') !== 'river') throw new Error('spot must match water type');
  if (!Z.lureGuide({ ...base, wind: 5, gust: 8, depth: 'vdeep', spot: 'boat' }).heavy) throw new Error('deep boat guidance missing');
}
{
  const Z = (typeof ZA !== 'undefined' ? ZA : globalThis.ZA);
  const p = Z.patterns([{ count: 3, hours: 2, cond: {} }, { count: 0, hours: 4, cond: {} }, { count: 5, cond: {} }]);
  if (p.perHour !== 0.5 || p.timedTrips !== 2) throw new Error('fish per hour must use timed trips only');
}
console.log('core tests passed');

const sessions = [
  { count: 2, cond: { stage: 'rising', depth: 'shallow', wind: 7, moon: 'Full moon', weather: 'Clear' }, approach: 'lure', method: 'spinning', lure: 'Paddle tail', spot: 'Carles' },
  { count: 0, cond: { stage: 'rising', depth: 'shallow', wind: 8, moon: 'Full moon', weather: 'Clear' }, approach: 'lure', method: 'spinning', lure: 'Paddle tail', spot: 'Carles' },
  { count: 1, cond: { stage: 'rising', depth: 'shallow', wind: 6, moon: 'Full moon', weather: 'Clear' }, approach: 'lure', method: 'spinning', lure: 'Paddle tail', spot: 'Carles' },
  { count: 0, cond: { stage: 'falling', depth: 'deep', wind: 26, moon: 'New moon', weather: 'Rain' }, approach: 'bait-and-wait', method: 'other', lure: 'Shrimp', spot: 'Iloilo' }
];
const intel = Z.patterns(sessions);
assert.strictEqual(intel.n, 4);
assert.strictEqual(intel.withFish, 2);
assert.strictEqual(intel.zero, 2);
assert.strictEqual(intel.successRate, 50);
assert.strictEqual(intel.averageFish, .8);
assert(intel.tide.some(x => x.key === 'rising' && x.trips === 3 && x.evidence === 'Small sample'));
assert(intel.comparisons.some(x => x.dimension === 'tide' && x.key === 'rising'));
assert(intel.depth.some(x => x.key === 'shallow' && x.trips === 3));
assert.strictEqual(Z.patterns([{ count: 5 }]).n, 0, 'sessions without saved conditions are excluded from condition comparisons');
console.log('personal intelligence tests passed');
