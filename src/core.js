/* ZeroAngler core: pure logic, no DOM. */
(function (root) {
  'use strict';
  const HOUR = 3600e3, DAY = 864e5;
  const SC = () => root.SunCalc;

  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  function km(a, b) {
    const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(h));
  }

  /* High and low points of an hourly series, refined with a parabola through 3 samples. */
  function extremes(times, heights) {
    const out = [];
    for (let i = 1; i < heights.length - 1; i++) {
      const a = heights[i - 1], b = heights[i], c = heights[i + 1];
      if (a == null || b == null || c == null) continue;
      const hi = b > a && b >= c, lo = b < a && b <= c;
      if (!hi && !lo) continue;
      const d = a - 2 * b + c, x = d ? Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / d)) : 0;
      out.push({ type: hi ? 'high' : 'low', t: times[i] + x * (times[i + 1] - times[i]), h: b - 0.25 * (a - c) * x });
    }
    return out;
  }

  /* Height at time t. offsetMin > 0 means this spot turns later than the model. */
  function heightAt(times, heights, t, offsetMin = 0) {
    const m = t - offsetMin * 60e3;
    for (let i = 0; i < times.length - 1; i++) {
      if (m >= times[i] && m <= times[i + 1]) {
        if (heights[i] == null || heights[i + 1] == null) return null;
        return heights[i] + (heights[i + 1] - heights[i]) * (m - times[i]) / (times[i + 1] - times[i]);
      }
    }
    return null;
  }

  /* One observation: the user says the tide turned (type) at time t. */
  function observe(exts, type, t) {
    let best = null;
    for (const e of exts) if (e.type === type && (!best || Math.abs(t - e.t) < Math.abs(t - best.t))) best = e;
    if (!best || Math.abs(t - best.t) > 4 * HOUR) return null;
    return { type, t, diffMin: Math.round((t - best.t) / 60e3) };
  }
  const offsetOf = obs => obs && obs.length ? Math.round(median(obs.slice(-10).map(o => o.diffMin))) : 0;

  /* Stage of tide: rising, falling, or turning (within 45 min of a high/low). */
  function stage(exts, t, offsetMin = 0) {
    const m = t - offsetMin * 60e3;
    if (exts.some(e => Math.abs(e.t - m) <= 45 * 60e3)) return 'turning';
    const next = exts.find(e => e.t > m);
    return next ? (next.type === 'high' ? 'rising' : 'falling') : null;
  }

  /* Solunar periods for one local day. Major: moon highest / lowest (+-1h). Minor: moonrise / moonset (+-30m). */
  function solunar(dayStart, dayEnd, lat, lon) {
    const step = 5 * 60e3, H0 = 0.133 * Math.PI / 180;
    const alt = t => SC().getMoonPosition(new Date(t), lat, lon).altitude;
    const out = [];
    let a = alt(dayStart - step), b = alt(dayStart);
    for (let t = dayStart; t < dayEnd; t += step) {
      const c = alt(t + step);
      if (b > a && b >= c) out.push({ kind: 'major', why: 'Moon overhead', t });
      if (b < a && b <= c) out.push({ kind: 'major', why: 'Moon underfoot', t });
      if (b < H0 && c >= H0) out.push({ kind: 'minor', why: 'Moonrise', t: t + step });
      if (b >= H0 && c < H0) out.push({ kind: 'minor', why: 'Moonset', t: t + step });
      a = b; b = c;
    }
    return out.map(p => { const half = (p.kind === 'major' ? 60 : 30) * 60e3; return { ...p, start: p.t - half, end: p.t + half }; });
  }

  function moonInfo(t) {
    const m = SC().getMoonIllumination(new Date(t));
    const names = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
    return { name: names[Math.round(m.phase * 8) % 8], lit: Math.round(m.fraction * 100), phase: m.phase };
  }

  /* Planning score 0-100 per hour. Not a catch probability. */
  function scoreHours(hours, ctx) {
    const rates = hours.map(h => {
      const a = ctx.height(h.t - HOUR / 2), b = ctx.height(h.t + HOUR / 2);
      return a == null || b == null ? null : Math.abs(b - a);
    });
    const known = rates.filter(r => r != null), max = known.length ? Math.max(...known) : 0;
    return hours.map((h, i) => {
      const mid = h.t + HOUR / 2;
      let s = 20;
      const p = ctx.periods.filter(p => mid >= p.start && mid <= p.end);
      if (p.some(p => p.kind === 'major')) s += 30; else if (p.length) s += 18;
      s += rates[i] != null && max ? 35 * rates[i] / max : 15;
      if (ctx.sun.some(t => Math.abs(mid - t) <= HOUR)) s += 15;
      if (h.wind > 35) s -= 25; else if (h.wind > 25) s -= 12;
      const storm = h.code >= 95;
      const wave = Number.isFinite(h.wave) ? h.wave : null;
      if (wave != null) {
        if (wave >= 4) s -= 60;
        else if (wave >= 3) s -= 45;
        else if (wave >= 2.5) s -= 35;
        else if (wave >= 2) s -= 25;
        else if (wave >= 1.5) s -= 15;
      }
      const rough = storm || h.gust >= 40 || (wave != null && wave >= 2.5);
      if (storm) s = Math.min(s, 10);
      return { ...h, score: Math.round(Math.max(0, Math.min(100, s))), storm, rough };
    });
  }

  /* Best non-overlapping 2-hour windows; never recommends rough or storm hours. */
  function bestWindows(scored, n = 3, now = -Infinity) {
    const c = [];
    for (let i = 0; i < scored.length - 1; i++) {
      const a = scored[i], b = scored[i + 1];
      // Recommend only windows that have not started yet; an in-progress window is not a future recommendation.
      if (a.rough || b.rough || a.t <= now || b.t + HOUR <= now) continue;
      c.push({ i, start: a.t, end: b.t + HOUR, score: Math.round((a.score + b.score) / 2) });
    }
    c.sort((x, y) => y.score - x.score);
    const out = [];
    for (const w of c) { if (out.every(o => Math.abs(o.i - w.i) >= 2)) out.push(w); if (out.length === n) break; }
    return out;
  }
  function dayScore(w, hours = []) {
    const average = w.length ? Math.round(w.reduce((s, x) => s + x.score, 0) / w.length) : 0;
    const waves = hours.map(h => h.wave).filter(Number.isFinite);
    if (!waves.length) return average;
    const peak = Math.max(...waves);
    // A calm-looking solunar/tide window must not mask a hazardous marine forecast.
    if (peak >= 4) return Math.min(average, 25);
    if (peak >= 3) return Math.min(average, 35);
    if (peak >= 2.5) return Math.min(average, 45);
    return average;
  }
  const verdict = s => s >= 70 ? 'Very good' : s >= 55 ? 'Good' : s >= 40 ? 'Fair' : 'Slow';

  /* Where you fish from. Limits are deliberately cautious rules of thumb, not official marine advice. */
  const FISHING_SPOTS = {
    shore:    { water: 'saltwater', name: 'Beach or shoreline', limit: { wind: 35, gust: 40, wave: 2.5 }, methods: ['Cast and retrieve along drop-offs and channel edges', 'Bottom fishing with a sinker rig and natural bait', 'Float fishing on calm days'], note: 'Fish the rising tide and keep an eye on the way back.' },
    island:   { water: 'saltwater', name: 'Island beach or reef flat', limit: { wind: 30, gust: 40, wave: 1.5 }, methods: ['Light casting with small soft plastics or minnows over sandy gaps', 'Topwater popper at dawn and dusk', 'Egi (squid jig) over seagrass and reef edges'], note: 'Wear reef shoes, do not walk on live coral, and plan your return before the tide cuts you off. Check for marine protected areas.' },
    rocks:    { water: 'saltwater', name: 'Rocks or breakwater', limit: { wind: 25, gust: 35, wave: 1.0 }, methods: ['Cast metal jigs or minnows into white water edges', 'Drop a jig head close to the rocks', 'Bottom rig with a sinker you can afford to snag'], note: 'Wear grippy shoes and never turn your back on the sea.' },
    pier:     { water: 'saltwater', name: 'Pier, port or wharf', limit: { wind: 35, gust: 45, wave: 2.0 }, methods: ['Drop small jigs or sabiki rigs beside the pilings', 'Bottom fishing with cut bait', 'Cast soft plastics parallel to the wall'], note: 'Check that fishing is allowed and stay clear of boat traffic.' },
    kayak:    { water: 'saltwater', name: 'Kayak or paddle boat', craft: true, limit: { wind: 20, gust: 30, wave: 0.6 }, methods: ['Slow trolling a minnow along reef and drop-off edges', 'Vertical jigging while you drift', 'Casting toward structure from the water side'], note: 'Wear a life vest, tell someone your return time, carry a phone in a dry bag and watch for offshore wind.' },
    boat:     { water: 'saltwater', name: 'Boat near shore or island hopping', craft: true, limit: { wind: 28, gust: 40, wave: 1.25 }, methods: ['Trolling minnows or skirted lures between spots', 'Vertical jigging over reefs and structure', 'Handline or bottom rig while anchored or drifting'], note: 'Bring life vests for everyone and check the PAGASA marine forecast and any Coast Guard travel suspension.' },
    offshore: { water: 'saltwater', name: 'Open sea or deep water', craft: true, limit: { wind: 25, gust: 35, wave: 1.0 }, methods: ['Slow-pitch or vertical jigging with heavier metal jigs', 'Deep handline or bottom rig', 'Trolling for pelagic fish'], note: 'Only go with an experienced boat operator, life vests, spare fuel and a way to call for help. Drop the map pin where you will actually fish, because conditions there can differ from shore.' },
    river:    { water: 'freshwater', name: 'Riverbank', limit: { wind: 35, gust: 45 }, methods: ['Cast upstream and let the lure swing down', 'Float or bottom fishing in slower pools', 'Small spinner along undercut banks'], note: 'Heavy rain upstream can raise a river fast. Leave if the water turns muddy or rises.' },
    lake:     { water: 'freshwater', name: 'Lake, pond or reservoir', limit: { wind: 35, gust: 45 }, methods: ['Cast along weed lines and fallen timber', 'Float fishing with worms or insects', 'Slow-rolled spinner or soft plastic'], note: 'Ask permission on private ponds and avoid open banks during lightning.' },
    freshboat:{ water: 'freshwater', name: 'Boat or kayak on a lake or river', craft: true, limit: { wind: 20, gust: 30 }, methods: ['Drift and cast toward the bank', 'Slow trolling a small minnow', 'Vertical jigging in deeper pools'], note: 'Wear a life vest and stay away from dams, weirs and fast current.' }
  };
  const spotFor = (key, water) => FISHING_SPOTS[key] && FISHING_SPOTS[key].water === water ? key : water === 'freshwater' ? 'river' : 'shore';

  /* Condition-aware lure guidance: practical starting suggestions, never a catch guarantee. */
  function lureGuide({ depth, wind, gust, moving, rodMax, lureG, night, lowLight, rain, wave, waterType, code, spot }) {
    const water = waterType === 'freshwater' ? 'freshwater' : 'saltwater';
    const place = FISHING_SPOTS[spotFor(spot, water)];
    if (depth === 'vdeep' && !place.craft) depth = 'deep';
    const heavy = depth === 'vdeep';
    const sizes = [2, 3, 5, 7, 10, 14, 18, 21];
    let i = heavy || depth === 'deep' ? 4 : depth === 'mid' ? 2 : 1;
    const why = [heavy ? 'water over 20 m' : depth === 'deep' ? 'deeper water' : depth === 'mid' ? 'mid-depth water' : depth === 'shallow' ? 'shallow water' : 'depth not selected'];
    if (wind >= 25) { i += 2; why.push('wind needs a heavier, more castable profile'); }
    else if (wind >= 14) { i += 1; why.push('moderate wind'); }
    if (moving && (depth === 'mid' || depth === 'deep')) { i += 1; why.push('moving tide/current'); }
    i = Math.min(i, sizes.length - 1);
    const wanted = sizes[i];
    while (i > 0 && sizes[i] + lureG > rodMax) i--;
    const jig = sizes[i], total = jig + lureG;
    const over = [];
    if (wind >= place.limit.wind) over.push('wind ' + Math.round(wind) + ' km/h');
    if (gust >= place.limit.gust) over.push('gusts ' + Math.round(gust) + ' km/h');
    if (place.limit.wave && Number.isFinite(wave) && wave >= place.limit.wave) over.push('waves ' + wave.toFixed(1) + ' m');
    const rough = over.length > 0;
    let title, rig, reason, alternatives;
    if (rough) {
      title = place.craft ? 'Stay ashore for now' : 'Wait or move somewhere sheltered';
      rig = over.join(', ') + (over.length > 1 ? ' are' : ' is') + ' above the cautious limit for ' + place.name.toLowerCase() + '.';
      reason = 'Wait for conditions to ease before fishing here.';
      alternatives = [];
    } else if (heavy) {
      title = 'Vertical metal jig or bottom rig';
      rig = 'Drop a metal jig heavy enough to reach bottom (often 60 g or more), or use a handline or bottom rig with natural bait. Match the weight to your rod and line.';
      reason = 'In deep water the main job is reaching and holding the bottom.';
      alternatives = ['Slow-pitch jig', 'Sabiki rig for baitfish', 'Trolling lure between spots'];
    } else if (wind >= 25 || depth === 'deep') {
      title = 'Metal jig or weighted soft plastic';
      rig = 'Try a compact metal jig, or a paddle-tail soft plastic on a suitable jig head.';
      reason = 'A compact/heavier profile is easier to cast in wind and reach deeper water.';
      alternatives = ['Sinking minnow', 'Paddle-tail soft plastic'];
      why.push(wind >= 25 ? 'windy casting conditions' : 'deeper water');
    } else if (night || lowLight) {
      title = 'Minnow or paddle-tail soft plastic';
      rig = 'Try a slow-retrieved minnow or a paddle-tail soft bait. A floating lure can work near the surface if fish are visibly feeding there.';
      reason = 'Low light can make a clear silhouette and a steady, controlled retrieve useful. Let fish activity and water depth guide the choice.';
      alternatives = ['Floating minnow', 'Paddle-tail soft plastic', 'Topwater popper only when surface activity is present'];
      why.push(night ? 'night conditions' : 'low-light period');
    } else if (rain) {
      title = 'Paddle-tail soft plastic or minnow';
      rig = 'Start with a paddle-tail soft bait or a minnow; adjust colour and retrieve to water clarity.';
      reason = 'Cloud, rain and changing visibility can affect how fish see a lure. This is a starting option, not a rule.';
      alternatives = ['Minnow', 'Paddle-tail soft plastic', 'Small spinner where suitable'];
      why.push('rain or reduced visibility');
    } else {
      title = 'Paddle-tail soft plastic or minnow';
      rig = 'Start with a paddle-tail soft bait on a jig head, or a natural-profile minnow.';
      reason = 'A versatile search presentation for ordinary daylight conditions; vary retrieve speed and depth.';
      alternatives = ['Minnow', 'Small metal jig', 'Topwater popper if fish are feeding at the surface'];
    }
    const bait = waterType === 'freshwater'
      ? [{ name: 'Worms', tip: 'Thread lightly through the thicker end; leave a little movement.' }, { name: 'Small baitfish', tip: 'Use a suitable small hook through the upper lip for a moving presentation, where legal.' }, { name: 'Insects or larvae', tip: 'Use a small hook and keep the bait natural.' }]
      : [{ name: 'Market-bought shrimp', tip: 'Hook lightly through the tail section or a firm shell section; avoid repeatedly piercing the soft body.' }, { name: 'Small shore crab', tip: 'Only use legal, non-protected bait. A small hook can pass through a rear swimmer-leg joint; avoid crushing the body.' }, { name: 'Small baitfish', tip: 'A small hook through the upper lip can suit a moving presentation; avoid the eyes and gills.' }];
    return { title, rig, reason, alternatives, why, jig, total, capped: jig < wanted, over: total > rodMax, windy: wind >= 30 || gust >= 40, rough, bait, heavy, place };
  }

  /* Backward-compatible alias retained for existing tests and older app callers. */
  function rigTip(args) {
    return lureGuide({ ...args, night: false, lowLight: false, rain: false, wave: NaN, waterType: 'saltwater' });
  }

  /* Personal fishing intelligence: descriptive associations, never causal claims. */
  function patterns(trips) {
    const usable = trips.filter(t => t && Number.isFinite(t.count) && t.count >= 0 && t.cond);
    const group = key => {
      const g = {};
      for (const t of usable) { const k = key(t); if (!k) continue;
        g[k] = g[k] || { key: k, trips: 0, withFish: 0, fish: 0, zero: 0 };
        g[k].trips++; g[k].fish += t.count; if (t.count > 0) g[k].withFish++; else g[k].zero++;
      }
      return Object.values(g).map(x => ({ ...x, rate: Math.round(100*x.withFish/x.trips), average: Math.round(10*x.fish/x.trips)/10, evidence: x.trips >= 10 ? 'Larger sample' : x.trips >= 5 ? 'Early pattern' : 'Small sample' })).sort((a,b) => b.rate-a.rate || b.trips-a.trips);
    };
    const windBand = c => c == null ? null : c < 10 ? 'Calm (<10 km/h)' : c < 20 ? 'Light (10–19 km/h)' : c < 30 ? 'Moderate (20–29 km/h)' : 'Strong (30+ km/h)';
    const groups = { tide:group(t=>t.cond.stage), depth:group(t=>t.cond.depth), wind:group(t=>windBand(t.cond.wind)), moon:group(t=>t.cond.moon), weather:group(t=>t.cond.weather), approach:group(t=>t.approach||t.cond.approach), method:group(t=>t.method||t.cond.method), clarity:group(t=>t.clarity), lure:group(t=>t.lure&&t.lure.trim()), spot:group(t=>t.spot) };
    const timed = usable.filter(t => +t.hours > 0), timedHours = timed.reduce((a, t) => a + +t.hours, 0);
    const timedTrips = timed.length, perHour = timedHours ? Math.round(100 * timed.reduce((a, t) => a + t.count, 0) / timedHours) / 100 : null;
    const comparisons = Object.entries(groups).flatMap(([dimension,rows]) => rows.filter(x=>x.trips>=3&&x.withFish>0&&x.zero>0).map(x=>({dimension,...x}))).sort((a,b)=>b.rate-a.rate||b.trips-a.trips).slice(0,6);
    const fish = usable.reduce((n,t)=>n+t.count,0), withFish = usable.filter(t=>t.count>0).length;
    return { timedTrips, perHour, n:usable.length, fish, zero:usable.filter(t=>t.count===0).length, withFish, successRate:usable.length?Math.round(100*withFish/usable.length):0, averageFish:usable.length?Math.round(10*fish/usable.length)/10:0, ...groups, comparisons };
  }

  root.ZA = { HOUR, DAY, km, extremes, heightAt, observe, offsetOf, stage, solunar, moonInfo, scoreHours, bestWindows, dayScore, verdict, lureGuide, rigTip, patterns, FISHING_SPOTS, spotFor };
})(typeof window !== 'undefined' ? window : globalThis);
