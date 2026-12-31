/* ZeroAngler UI */
(function () {
  'use strict';
  const Z = window.ZA, VERSION = '1.2.3';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- storage ---------- */
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem('za.' + k); return v ? JSON.parse(v) : (mem[k] ?? d); } catch { return mem[k] ?? d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem('za.' + k, JSON.stringify(v)); } catch { /* storage blocked or full: keep in memory */ } }
  };
  let themeMode = store.get('theme', 'system');
  const themeLabel = () => themeMode === 'system' ? '◐' : themeMode === 'light' ? '☀' : '☾';
  function applyTheme() {
    if (themeMode === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = themeMode;
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.textContent = themeLabel();
      toggle.setAttribute('aria-label', 'Color theme: ' + themeMode + '. Tap to change.');
    }
  }
  applyTheme();
  function animateThemeWave() {
    const wave = $('#themeWave');
    if (!wave) return;
    wave.classList.remove('run');
    void wave.offsetWidth;
    wave.classList.add('run');
    wave.addEventListener('animationend', () => wave.classList.remove('run'), { once: true });
  }
  let db = null, memTrips = [];
  const openDb = () => new Promise(res => {
    try {
      const r = indexedDB.open('zeroangler', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('trips', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch { res(null); }
  });
  const tx = (mode, fn) => new Promise((res, rej) => {
    const t = db.transaction('trips', mode), q = fn(t.objectStore('trips'));
    t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
  const allTrips = async () => (db ? await tx('readonly', s => s.getAll()) : memTrips).slice().sort((a, b) => b.t - a.t);
  const putTrip = async x => { if (db) await tx('readwrite', s => s.put(x)); else memTrips = [...memTrips.filter(t => t.id !== x.id), x]; };
  const delTrip = async id => { if (db) await tx('readwrite', s => s.delete(id)); else memTrips = memTrips.filter(t => t.id !== id); };

  /* ---------- state ---------- */
  let place = store.get('place', { name: 'Iloilo City', lat: 10.6969, lon: 122.5644 });
  let spots = store.get('spots', []);
  let gear = store.get('gear', { rod: 'ML', rodMax: 18, reel: '3000', line: 'PE 0.8', leader: '20 lb fluoro', lureG: 3 });
  let depth = store.get('depth', 'shallow');
  let data = null, dayIx = 0, loadSeq = 0, msg = '', loadingForecast = false;

  const spotNear = p => spots.find(s => Z.km(s, p) <= 1);
  const obs = () => (spotNear(place) || {}).obs || [];
  const offset = () => Z.offsetOf(obs());

  /* ---------- time ---------- */
  const fmt = (t, o) => new Intl.DateTimeFormat('en-PH', { timeZone: data ? data.tz : undefined, ...o }).format(t);
  const clock = t => fmt(t, { hour: 'numeric', minute: '2-digit' });
  const dayKey = t => fmt(t, { year: 'numeric', month: '2-digit', day: '2-digit' });

  /* ---------- data ---------- */
  async function getJson(url) {
    const c = new AbortController(), timer = setTimeout(() => c.abort(), 12000);
    try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }
    finally { clearTimeout(timer); }
  }
  async function load() {
    const seq = ++loadSeq, at = { ...place };
    const q = `latitude=${at.lat}&longitude=${at.lon}&timezone=auto&timeformat=unixtime&past_days=7`;
    const key = `cache.${at.lat.toFixed(3)},${at.lon.toFixed(3)}`;
    msg = 'Loading forecast…'; data = null; loadingForecast = true; render();
    try {
      const [w, m] = await Promise.all([
        getJson(`https://api.open-meteo.com/v1/forecast?${q}&forecast_days=7&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m`),
        getJson(`https://marine-api.open-meteo.com/v1/marine?${q}&forecast_days=8&hourly=sea_level_height_msl,wave_height`).catch(() => null)
      ]);
      const fresh = { fetched: Date.now(), tz: w.timezone, weather: w.hourly, marine: m && m.hourly, model: m && { lat: m.latitude, lon: m.longitude } };
      if (seq !== loadSeq) return;
      data = fresh; msg = ''; loadingForecast = false;
      store.set(key, fresh);
    } catch {
      if (seq !== loadSeq) return;
      data = store.get(key, null); loadingForecast = false;
      msg = data ? 'No connection. Showing the forecast saved on ' + fmt(data.fetched, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '.'
                 : 'Could not load the forecast. Check your connection, then tap Retry.';
    }
    render();
  }

  function model() {
    const w = data.weather, m = data.marine;
    const times = m ? m.time.map(t => t * 1000) : [], heights = m ? m.sea_level_height_msl : [];
    const hasTide = heights.some(h => h != null);
    const hours = w.time.map((t, i) => ({
      t: t * 1000, temp: w.temperature_2m[i], rain: w.precipitation_probability[i], code: w.weather_code[i],
      wind: w.wind_speed_10m[i], dir: w.wind_direction_10m[i], gust: w.wind_gusts_10m[i],
      wave: m ? m.wave_height[m.time.indexOf(t)] : null
    }));
    return { times, heights, hasTide, hours, exts: hasTide ? Z.extremes(times, heights) : [] };
  }

  function dayData(md, key) {
    const hours = md.hours.filter(h => dayKey(h.t) === key);
    if (!hours.length) return null;
    const start = hours[0].t, end = hours[hours.length - 1].t + Z.HOUR, off = offset();
    const periods = Z.solunar(start, end, place.lat, place.lon);
    const s = window.SunCalc.getTimes(new Date(start + 12 * Z.HOUR), place.lat, place.lon);
    const sun = [s.sunrise.getTime(), s.sunset.getTime()].filter(Number.isFinite);
    const height = t => md.hasTide ? Z.heightAt(md.times, md.heights, t, off) : null;
    const scored = Z.scoreHours(hours, { periods, sun, height });
    const windows = Z.bestWindows(scored);
    const exts = md.exts.map(e => ({ ...e, t: e.t + off * 60e3 })).filter(e => e.t >= start && e.t < end);
    return { start, end, hours: scored, periods, sun, windows, exts, height, score: Z.dayScore(windows) };
  }

  /* ---------- forecast view ---------- */
  const compass = d => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(d / 45) % 8];
  const sky = c => c >= 95 ? 'Storm' : c >= 80 ? 'Showers' : c >= 61 ? 'Rain' : c >= 51 ? 'Drizzle' : c >= 45 ? 'Fog' : c >= 2 ? 'Cloudy' : 'Clear';

  function tideSvg(d) {
    const W = 360, H = 220, pts = [];
    for (let t = d.start; t <= d.end; t += Z.HOUR / 4) { const h = d.height(t); if (h != null) pts.push([t, h]); }
    if (pts.length < 2) return '';
    const min = Math.min(...pts.map(p => p[1])), max = Math.max(...pts.map(p => p[1])), span = max - min || 1;
    const x = t => (t - d.start) / (d.end - d.start) * W, y = h => 40 + (max - h) / span * 130;
    const line = pts.map((p, i) => (i ? 'L' : 'M') + x(p[0]).toFixed(1) + ' ' + y(p[1]).toFixed(1)).join('');
    const now = Date.now(), nh = d.height(now);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Tide height through the day. Times are listed below.">`;
    for (const w of d.windows) s += `<rect x="${x(w.start)}" y="14" width="${x(w.end) - x(w.start)}" height="180" fill="var(--sun)" opacity=".22"/>`;
    s += `<path d="${line}L${x(pts[pts.length - 1][0])} 194L${x(pts[0][0])} 194Z" fill="var(--wash)" opacity=".85"/><path d="${line}" fill="none" stroke="var(--water)" stroke-width="3"/>`;
    for (const e of d.exts) {
      const px = x(e.t), tx = Math.max(34, Math.min(W - 34, px));
      s += `<circle cx="${px}" cy="${y(e.h)}" r="4" fill="var(--water)"/><text x="${tx}" y="${e.type === 'high' ? y(e.h) - 11 : y(e.h) + 20}" text-anchor="middle">${clock(e.t)}</text>`;
    }
    if (now >= d.start && now < d.end && nh != null) s += `<line x1="${x(now)}" x2="${x(now)}" y1="14" y2="194" stroke="var(--buoy)" stroke-width="2"/><circle cx="${x(now)}" cy="${y(nh)}" r="7" fill="var(--buoy)" stroke="var(--raise)" stroke-width="2"/>`;
    for (let i = 0; i <= 4; i++) s += `<text x="${Math.max(2, Math.min(W - 2, i * W / 4))}" y="214" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${['12 am', '6 am', '12 pm', '6 pm', '12 am'][i]}</text>`;
    return s + '</svg>';
  }

  function skeletonCard(title, type = "lines") {
    const body = type === "score" ? '<div class="sk-score"><i></i><div><i></i><i></i></div></div><div class="sk-line w70"></div><div class="sk-line w45"></div>' : type === "chart" ? '<div class="sk-chart"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="sk-line w85"></div>' : type === "map" ? '<div class="sk-map"><i></i></div><div class="sk-line w55"></div>' : '<div class="sk-line w90"></div><div class="sk-line w70"></div><div class="sk-line w45"></div>';
    return '<section class="sk-card ' + (type === "chart" ? "sk-wide" : "") + '" aria-hidden="true"><div class="sk-heading">' + title + '</div>' + body + '</section>';
  }
  function forecastSkeleton() {
    return '<div class="sk-days" aria-hidden="true">' + Array.from({length:6},()=>"<i></i>").join("") + '</div><p class="sr-only" role="status">Loading forecast, tide, fishing windows, and weather.</p>' + skeletonCard("Fishing outlook","score") + skeletonCard("Tide forecast","chart") + skeletonCard("Suggested setup") + skeletonCard("Hourly activity","chart") + skeletonCard("Fishing spot map","map") + skeletonCard("Hourly weather") + skeletonCard("Next days");
  }
  function tripsSkeleton() { return '<p class="sr-only" role="status">Loading your fishing journal and personal insights.</p>' + skeletonCard("Trip log") + skeletonCard("Your fishing intelligence","chart") + skeletonCard("Recent trips"); }
  function forecastView() {
    if (!data) return loadingForecast ? forecastSkeleton() : `<section><p role="status">${esc(msg)}</p>${msg.startsWith('Could') ? '<button class="primary" data-act="retry">Retry</button>' : ''}</section>`;
    const md = model(), today = dayKey(Date.now());
    const keys = [...new Set(md.hours.map(h => dayKey(h.t)))].filter(k => {
      const t = md.hours.find(h => dayKey(h.t) === k).t; return k === today || t > Date.now();
    }).slice(0, 7);
    if (!keys.length) return '<section><p>The saved forecast is out of date. Connect to the internet and tap Retry.</p><button class="primary" data-act="retry">Retry</button></section>';
    dayIx = Math.min(dayIx, keys.length - 1);
    const d = dayData(md, keys[dayIx]), off = offset(), moon = Z.moonInfo(d.start + 12 * Z.HOUR);
    const isToday = keys[dayIx] === today;
    const ref = isToday ? d.hours.filter(h => h.t <= Date.now()).pop() || d.hours[0]
                        : d.hours.find(h => h.t === (d.windows[0] || {}).start) || d.hours[12] || d.hours[0];
    const stg = md.hasTide ? Z.stage(md.exts, ref.t + Z.HOUR / 2, off) : null;
    const tip = Z.rigTip({ depth, wind: ref.wind, gust: ref.gust, moving: stg === 'rising' || stg === 'falling', rodMax: +gear.rodMax, lureG: +gear.lureG });
    const far = data.model && md.hasTide ? Z.km(place, data.model) : 0;
    let out = msg ? `<p class="warn" role="status">${esc(msg)}</p>` : '';
    out += `<div class="days">${keys.map((k, i) => { const t = md.hours.find(h => dayKey(h.t) === k).t; return `<button data-day="${i}" aria-pressed="${i === dayIx}">${k === today ? 'Today' : fmt(t, { weekday: 'short' })}<span>${fmt(t, { month: 'short', day: 'numeric' })}</span></button>`; }).join('')}</div>`;
    if (d.hours.some(h => h.storm || h.gust >= 40)) out += '<p class="warn"><b>Rough conditions this day.</b> Storms or gusts of 40 km/h and up are forecast. Check PAGASA before you go.</p>';
    out += `<section class="panel-score"><div class="score"><span class="num">${d.score}</span><div><strong>${Z.verdict(d.score)}</strong><div class="muted">Planning score out of 100, not a chance of catching</div></div></div>
      <ul class="windows">${d.windows.map(w => `<li><span>${clock(w.start)} to ${clock(w.end)}</span><span>${w.score}</span></li>`).join('') || '<li>No safe window this day.</li>'}</ul></section>`;
    out += '<section class="panel-tide"><h2>Tide</h2>';
    if (md.hasTide) {
      out += tideSvg(d) + `<div class="tides">${d.exts.map(e => `<div><b>${e.type === 'high' ? 'High' : 'Low'} ${clock(e.t)}</b><span class="muted">${e.h.toFixed(2)} m</span></div>`).join('')}</div>
        <p class="muted">${off ? `Adjusted ${Math.abs(off)} min ${off > 0 ? 'later' : 'earlier'} from your ${obs().length} observation${obs().length > 1 ? 's' : ''}.` : 'Model estimate, not yet checked at this spot.'} Model point is ${far.toFixed(1)} km away. Heights are relative to average sea level. Yellow marks the best windows.</p>
        <h3>Check it where you stand</h3><p class="muted">When the water stops rising or falling, record it here.</p>
        <div class="row"><label>Time it turned<input type="datetime-local" id="obsTime" value="${localInput(Date.now())}"></label></div>
        <div class="row"><button data-obs="high">It was high tide</button><button data-obs="low">It was low tide</button></div>
        ${obs().length ? '<button data-act="undoObs">Remove last observation</button>' : ''}<p id="obsMsg" class="muted" role="status"></p>`;
    } else out += '<p>No tide data here. This looks inland or the tide service did not answer. Weather and moon times still work.</p>';
    out += `</section><section class="panel-rig"><h2>What to tie on</h2><label>Water depth where you cast<select id="depth">${[['shallow', 'Under 2 m'], ['mid', '2 to 5 m'], ['deep', 'Over 5 m']].map(([v, n]) => `<option value="${v}"${v === depth ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <p class="tip">Start with a <b>${tip.jig} g jig head</b> and a paddle tail (about ${tip.total} g total).</p>
      <p class="muted">For ${isToday ? 'now' : clock(ref.t)}: ${tip.why.join(', ')}, wind ${Math.round(ref.wind)} km/h. Your rod: ${esc(gear.rod)}, up to ${esc(gear.rodMax)} g.${tip.capped ? ' Reduced to stay within your rod rating.' : ''}</p>
      ${tip.over ? '<p class="warn">Even the lightest jig head with this lure is over your rod rating.</p>' : ''}${tip.windy ? '<p class="warn">Very windy. Casting will be hard and rocks or boats may be unsafe.</p>' : ''}</section>`;
    out += `<section class="panel-activity"><h2>Activity by hour</h2><div class="bars">${d.hours.map(h => `<i class="${h.rough ? 'bad' : h.score >= 55 ? 'hi' : ''}" style="height:${h.score}%" title="${clock(h.t)}: ${h.score}"></i>`).join('')}</div><div class="axis"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>
      <h3>Moon and sun</h3><p>${moon.name}, ${moon.lit}% lit. Sunrise ${d.sun[0] ? clock(d.sun[0]) : 'none'}, sunset ${d.sun[1] ? clock(d.sun[1]) : 'none'}.</p>
      <table>${d.periods.map(p => `<tr><th>${p.kind === 'major' ? 'Major' : 'Minor'}</th><td>${clock(p.start)} to ${clock(p.end)}</td><td>${p.why}</td></tr>`).join('')}</table></section>`;
    out += '<section class="panel-map"><h2>Fishing spot map</h2><p class="muted">Explore the selected area, then tap the map to choose a more precise fishing location. Your exact spot stays saved on this device.</p><div class="map-actions"><button class="primary" data-act="map">Open interactive map</button><button data-act="loc">Change area</button></div><div id="map" hidden></div><button class="primary" id="usePin" hidden>Use this pin</button></section>';
    out += `<section class="panel-weather"><h2>Hourly weather</h2><div class="scroll"><table><tr><th>Time</th><th>Sky</th><th>Temp</th><th>Rain</th><th>Wind km/h</th><th>Gust</th><th>Wave</th></tr>${d.hours.filter(h => !isToday || h.t + Z.HOUR > Date.now()).map(h => `<tr><td>${fmt(h.t, { hour: 'numeric' })}</td><td>${sky(h.code)}</td><td>${Math.round(h.temp)}°</td><td>${h.rain ?? '–'}%</td><td>${Math.round(h.wind)} ${compass(h.dir)}</td><td>${Math.round(h.gust)}</td><td>${h.wave == null ? '–' : h.wave.toFixed(1) + ' m'}</td></tr>`).join('')}</table></div></section>`;
    out += `<section class="panel-outlook"><h2>Next days</h2><table>${keys.map((k, i) => { const x = dayData(md, k); return `<tr><th>${i === 0 && k === today ? 'Today' : fmt(x.start, { weekday: 'short', day: 'numeric' })}</th><td>${x.score} ${Z.verdict(x.score)}</td><td>${x.windows[0] ? 'Best ' + clock(x.windows[0].start) : 'No safe window'}</td></tr>`; }).join('')}</table></section>`;
    return out;
  }
  function localInput(t) { const d = new Date(t - new Date(t).getTimezoneOffset() * 60e3); return d.toISOString().slice(0, 16); }

  /* ---------- trips ---------- */
  function conditions(t) {
    if (!data) return null;
    const md = model(), h = md.hours.find(h => t >= h.t && t < h.t + Z.HOUR);
    if (!h) return null;
    const day = dayData(md, dayKey(t));
    const scored = day && day.hours.find(x => x.t === h.t);
    return {
      stage: md.hasTide ? Z.stage(md.exts, t, offset()) : null,
      depth,
      wind: Number.isFinite(h.wind) ? h.wind : null,
      gust: Number.isFinite(h.gust) ? h.gust : null,
      temp: Number.isFinite(h.temp) ? h.temp : null,
      rain: Number.isFinite(h.rain) ? h.rain : null,
      wave: Number.isFinite(h.wave) ? h.wave : null,
      weather: sky(h.code),
      moon: Z.moonInfo(t).name,
      planningScore: scored ? scored.score : null,
      capturedAt: data.fetched
    };
  }
  async function tripsView() {
    const trips = await allTrips(), p = Z.patterns(trips);
    const insight = (title, items) => {
      const useful = items.filter(x => x.trips >= 2).slice(0, 4);
      if (!useful.length) return `<div class="insight"><h3>${esc(title)}</h3><p class="muted">Need at least two comparable trips in a group.</p></div>`;
      return `<div class="insight"><h3>${esc(title)}</h3>${useful.map(x => `<div class="insight-row"><div class="insight-label"><b>${esc(x.key)}</b><span>${x.rate}% trips with fish · ${x.trips} trips</span></div><div class="insight-track"><i style="width:${x.rate}%"></i></div><small>${x.fish} fish total · ${x.average} average per trip · ${x.zero} zero-catch · ${esc(x.evidence)}</small></div>`).join('')}</div>`;
    };
    const conditionsNote = p.n
      ? `<p class="muted">${p.n} trip${p.n === 1 ? '' : 's'} with saved conditions · ${p.withFish} with fish · ${p.zero} zero-catch · ${p.fish} fish recorded.</p>`
      : '<p class="muted">Condition comparisons appear as you save trips while forecast data is available. Trips without conditions are still kept in your journal.</p>';
    return `<section><h2>Log a trip at ${esc(place.name)}</h2><p class="muted">Zero-catch sessions matter just as much. Record what you tried so your own history can become useful.</p>
      <form id="tripForm"><div class="row"><label>When<input type="datetime-local" name="when" required value="${localInput(Date.now())}"></label><label>Fish caught<input type="number" name="count" min="0" max="999" step="1" value="0" required></label></div>
      <div class="row"><label>Fishing method<select name="method"><option value="spinning">Spinning</option><option value="baitcasting">Baitcasting</option><option value="other">Other</option></select></label><label>Approach<select name="approach"><option value="lure">Lure fishing</option><option value="bait-and-wait">Bait and wait</option><option value="other">Other</option></select></label></div>
      <div class="row"><label>Species<input name="species" maxlength="60" placeholder="e.g. snapper"></label><label>Lure or bait<input name="lure" maxlength="60" placeholder="Name or type"></label></div>
      <label>Notes<textarea name="notes" rows="2" maxlength="500" placeholder="Retrieve, rig, depth, structure, what changed…"></textarea></label><label>Photo (optional)<input type="file" name="photo" accept="image/*"></label>
      <button class="primary">Save trip</button><p id="tripMsg" class="muted" role="status"></p></form></section>
      <section class="intelligence"><h2>Your fishing intelligence</h2>${conditionsNote}${p.n ? '<div class="intel-summary"><div><b>' + p.successRate + '%</b><span>sessions with fish</span></div><div><b>' + p.zero + '</b><span>zero-catch sessions</span></div><div><b>' + p.averageFish + '</b><span>fish per session</span></div></div>' : ''}<p class="muted">These are patterns in your own logged sessions, not proof that a condition or lure caused a catch. Groups with fewer than two trips are hidden; small samples can be misleading.</p>
      ${p.n < 3 ? `<p>Log ${3 - p.n} more trips with saved forecast conditions to build your first comparisons.</p>` : `<div class="insight-grid">${insight('Tide stage', p.tide)}${insight('Water depth', p.depth)}${insight('Wind', p.wind)}${insight('Moon phase', p.moon)}${insight('Weather', p.weather)}${insight('Fishing approach', p.approach)}${insight('Method', p.method)}${insight('Lure or bait', p.lure)}${insight('Saved spot', p.spot)}</div><h3>Worth comparing</h3>${p.comparisons.length ? '<ul class="compare-list">' + p.comparisons.map(x => '<li><b>' + esc(x.dimension) + ' · ' + esc(x.key) + '</b><span>' + x.rate + '% sessions with fish from ' + x.trips + ' trips · ' + esc(x.evidence) + '</span></li>').join('') + '</ul>' : '<p class="muted">Comparisons with both catch and zero-catch sessions appear as your journal grows. Each group needs at least three trips.</p>'}`}</section>>
      <section><h2>Trips</h2>${trips.length ? `<ul class="list">${trips.map(t => `<li>${/^data:image\/jpeg;base64,/.test(t.photo || '') ? `<img src="${esc(t.photo)}" alt="Catch photo">` : ''}<div><b>${t.count} fish${t.species ? ', ' + esc(t.species) : ''}</b><div class="muted">${esc(t.spot)}, ${new Date(t.t).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</div><div class="muted">${[t.method, t.approach, t.lure, t.cond && t.cond.stage && t.cond.stage + ' tide', !t.cond && 'no conditions saved', t.notes].filter(Boolean).map(esc).join(', ')}</div></div><button data-del="${esc(t.id)}">Delete</button></li>`).join('')}</ul>` : '<p>No trips yet. Save your first one above.</p>'}</section>`;
  }
  const shrink = file => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { const k = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.75)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('image')); };
    img.src = url;
  });

  /* ---------- gear and about ---------- */
  const gearView = () => `<section><h2>Your setup</h2><p class="muted">Spinning gear. Used for the tie-on advice.</p><form id="gearForm">
    <div class="row"><label>Rod power<select name="rod">${['UL', 'L', 'ML', 'M', 'MH'].map(v => `<option${v === gear.rod ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label>Max lure weight on rod (g)<input type="number" name="rodMax" min="3" max="100" step="0.5" required value="${esc(gear.rodMax)}"></label></div>
    <div class="row"><label>Reel size<input name="reel" maxlength="20" value="${esc(gear.reel)}"></label><label>Soft bait weight (g)<input type="number" name="lureG" min="0" max="30" step="0.5" required value="${esc(gear.lureG)}"></label></div>
    <div class="row"><label>Main line<input name="line" maxlength="30" value="${esc(gear.line)}"></label><label>Leader<input name="leader" maxlength="30" value="${esc(gear.leader)}"></label></div>
    <button class="primary">Save setup</button><p id="gearMsg" class="muted" role="status"></p></form></section>
    <section><h2>Weight converter</h2><div class="row"><label>Grams<input type="number" id="g" min="0" step="any"></label><label>Ounces<input type="number" id="oz" min="0" step="any"></label></div></section>`;
  const aboutView = () => `<section><h2>Safety</h2><p>Forecasts, wind, waves and tides are estimates for planning a fishing trip. They are not nautical charts or marine warnings. Follow PAGASA advisories and your LGU and BFAR rules.</p></section>
    <section><h2>Privacy</h2><p>No account, ads or tracking. Saved spots, trips and photos stay in this browser. To get a forecast, the location you choose is sent to Open-Meteo. Place search is also sent to Open-Meteo. Opening the map loads tiles from OpenStreetMap and map code from cdnjs, and fonts come from Google Fonts. Those services can see your IP address.</p></section>
    <section><h2>Your data</h2><div class="row"><button data-act="export">Download backup</button><label>Restore from backup<input type="file" id="import" accept="application/json"></label></div><p id="dataMsg" class="muted" role="status"></p><button data-act="reset">Delete all my data</button></section>
    <section><h2>Credits</h2><p class="muted">Weather and marine data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), free for non-commercial use. Map © OpenStreetMap contributors. Sun and moon math: SunCalc by Vladimir Agafonkin (BSD-2-Clause).</p><p class="muted">ZeroAngler v${VERSION}. © 2026 Jolan Clark Sorillo (xLarck). All rights reserved.</p></section>`;

  /* ---------- render ---------- */
  let tab = 'forecast', renderSeq = 0;
  async function render() {
    const seq = ++renderSeq, t = tab;
    if (t === 'forecast' && loadingForecast) $('#view').innerHTML = forecastSkeleton();
    else if (t === 'trips') $('#view').innerHTML = tripsSkeleton();
    const html = t === 'forecast' ? forecastView() : t === 'trips' ? await tripsView() : t === 'gear' ? gearView() : aboutView();
    if (seq !== renderSeq) return;
    $('#view').innerHTML = html;
    $('#placeName').textContent = place.name;
    $('#placeSub').textContent = place.lat.toFixed(3) + ', ' + place.lon.toFixed(3) + (spotNear(place) ? ' · saved' : '');
    document.querySelectorAll('nav button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  }

  /* ---------- location ---------- */
  const dlg = () => $('#locDlg');
  function setPlace(p) {
    place = { name: p.name.slice(0, 60), lat: +(+p.lat).toFixed(5), lon: +(+p.lon).toFixed(5) };
    store.set('place', place); dayIx = 0; dlg().close(); load();
  }
  function drawSpots() {
    $('#spots').innerHTML = spots.map((s, i) => `<li><button class="pick" data-spot="${i}">${esc(s.name)}</button><button data-rm="${i}">Remove</button></li>`).join('') || '<li class="muted">No saved spots yet.</li>';
    $('#spotName').value = place.name;
  }
  function detect() {
    const out = $('#locMsg');
    if (!navigator.geolocation) { out.textContent = 'This browser cannot detect location. Search or pin it instead.'; return; }
    out.textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition(
      p => setPlace({ name: 'My location', lat: p.coords.latitude, lon: p.coords.longitude }),
      () => { out.textContent = 'Location was not shared or is unavailable. Search or pin it instead.'; },
      { enableHighAccuracy: true, timeout: 10000 });
  }
  async function search(q) {
    const list = $('#results'); list.innerHTML = '<li class="muted">Searching…</li>';
    try {
      const r = await getJson(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&name=${encodeURIComponent(q)}`);
      const found = r.results || [];
      list.innerHTML = found.map(x => `<li><button class="pick" data-lat="${+x.latitude}" data-lon="${+x.longitude}" data-name="${esc(x.name)}">${esc([x.name, x.admin2, x.admin1, x.country].filter(Boolean).join(', '))}</button></li>`).join('') || '<li>Nothing found. Try the town name, or pin it on the map.</li>';
    } catch { list.innerHTML = '<li>Search failed. Check your connection and try again.</li>'; }
  }
  let map = null, pin = null;
  const addTag = (tag, attrs) => new Promise((res, rej) => { const e = Object.assign(document.createElement(tag), attrs, { onload: res, onerror: () => { e.remove(); rej(); } }); document.head.appendChild(e); });
  async function showMap() {
    $('#map').hidden = false;
    try {
      if (!window.L) {
        const base = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
        await addTag('link', { rel: 'stylesheet', href: base + 'leaflet.min.css' });
        await addTag('script', { src: base + 'leaflet.min.js' });
      }
      if (!map) {
        map = L.map('map');
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map);
        map.on('click', e => {
          const p = e.latlng.wrap();
          if (pin) pin.remove();
          pin = L.circleMarker(p, { radius: 9, color: '#e46b36', fillColor: '#f6bf4b', fillOpacity: .9 }).addTo(map);
          $('#usePin').hidden = false; $('#usePin').onclick = () => setPlace({ name: 'Pinned spot', lat: p.lat, lon: p.lng });
        });
      }
      map.setView([place.lat, place.lon], 12); setTimeout(() => map.invalidateSize(), 50);
    } catch { $('#map').hidden = true; $('#locMsg').textContent = 'The map needs a connection. Try again when online.'; }
  }

  /* ---------- installable app ---------- */
  let installPrompt = null;
  const installButton = () => $('#installApp');
  const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  function syncInstallButton() {
    const b = installButton();
    if (b) b.hidden = isInstalled();
  }
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installPrompt = e;
    syncInstallButton();
  });
  window.addEventListener('appinstalled', () => {
    installPrompt = null;
    syncInstallButton();
  });
  if (window.matchMedia) {
    const display = window.matchMedia('(display-mode: standalone)');
    display.addEventListener?.('change', syncInstallButton);
  }
  syncInstallButton();

  /* ---------- events ---------- */
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (b.id === 'themeToggle') {
      themeMode = themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
      store.set('theme', themeMode); applyTheme(); animateThemeWave(); return;
    }
    if (d.tab) { tab = d.tab; render(); scrollTo(0, 0); }
    else if (d.day !== undefined) { dayIx = +d.day; render(); }
    else if (d.obs) {
      const t = new Date($('#obsTime').value).getTime(), md = model();
      const o = Number.isFinite(t) && t <= Date.now() + 60e3 && Z.observe(md.exts, d.obs, t);
      if (!o) { $('#obsMsg').textContent = `No predicted ${d.obs} tide within 4 hours of that time, or the time is in the future. Check the date and time.`; return; }
      let s = spotNear(place);
      if (!s) { s = { ...place, obs: [] }; spots.push(s); }
      s.obs = [...(s.obs || []), o].slice(-20); store.set('spots', spots); render();
    }
    else if (d.act === 'undoObs') { const s = spotNear(place); s.obs.pop(); store.set('spots', spots); render(); }
    else if (d.act === 'retry') load();\n    else if (d.act === 'install') {\n      if (isInstalled()) { syncInstallButton(); return; }\n      if (installPrompt) {\n        installPrompt.prompt();\n        const choice = await installPrompt.userChoice;\n        installPrompt = null;\n        if (choice && choice.outcome === 'accepted') syncInstallButton();\n      } else $('#installDlg').showModal();\n    }\n    else if (d.act === 'closeInstall') $('#installDlg').close();
    else if (d.act === 'loc') { drawSpots(); $('#results').innerHTML = ''; $('#locMsg').textContent = ''; $('#map').hidden = true; $('#usePin').hidden = true; dlg().showModal(); }
    else if (d.act === 'close') dlg().close();
    else if (d.act === 'detect') detect();
    else if (d.act === 'map') showMap();
    else if (d.act === 'save') {
      const name = $('#spotName').value.trim(); if (!name) return;
      const s = spotNear(place); if (s) s.name = name.slice(0, 60); else spots.push({ ...place, name: name.slice(0, 60), obs: [] });
      place.name = name.slice(0, 60); store.set('spots', spots); store.set('place', place); drawSpots(); render(); $('#locMsg').textContent = 'Spot saved.';
    }
    else if (d.spot !== undefined) setPlace(spots[+d.spot]);
    else if (d.rm !== undefined) { if (confirm('Remove this spot and its tide observations?')) { spots.splice(+d.rm, 1); store.set('spots', spots); drawSpots(); render(); } }
    else if (d.lat !== undefined) setPlace({ name: d.name, lat: d.lat, lon: d.lon });
    else if (d.del) { if (confirm('Delete this trip?')) { await delTrip(d.del); render(); } }
    else if (d.act === 'export') {
      const blob = new Blob([JSON.stringify({ app: 'ZeroAngler', version: VERSION, spots, gear, trips: await allTrips() })], { type: 'application/json' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'zeroangler-backup.json' });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    else if (d.act === 'reset') {
      if (!confirm('Delete all spots, trips, photos and settings from this browser? This cannot be undone.')) return;
      try { Object.keys(localStorage).filter(k => k.startsWith('za.')).forEach(k => localStorage.removeItem(k)); } catch {}
      for (const t of await allTrips()) await delTrip(t.id);
      location.reload();
    }
  });
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, v = Object.fromEntries(new FormData(f));
    if (f.id === 'searchForm') { if (v.q.trim().length > 1) search(v.q.trim()); }
    else if (f.id === 'gearForm') { gear = v; store.set('gear', gear); $('#gearMsg').textContent = 'Setup saved.'; }
    else if (f.id === 'tripForm') {
      const t = new Date(v.when).getTime(), count = Number(v.count), say = s => { $('#tripMsg').textContent = s; };
      if (!Number.isFinite(t) || t > Date.now() + 60e3) return say('Pick a time that has already happened.');
      if (!Number.isInteger(count) || count < 0) return say('Fish caught must be 0 or more.');
      const btn = f.querySelector('button'); btn.disabled = true;
      try {
        const photo = v.photo && v.photo.size ? await shrink(v.photo) : '';
        await putTrip({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t, count, species: v.species.trim(), lure: v.lure.trim(), method: v.method || 'spinning', approach: v.approach || 'lure', notes: v.notes.trim(), photo, spot: place.name, lat: place.lat, lon: place.lon, cond: conditions(t) });
        render();
      } catch { say('Could not save. Try a different photo or free up storage.'); btn.disabled = false; }
    }
  });
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.id === 'depth') { depth = el.value; store.set('depth', depth); render(); }
    if (el.id === 'import' && el.files[0]) {
      try {
        const j = JSON.parse(await el.files[0].text());
        if (j.app !== 'ZeroAngler' || !Array.isArray(j.trips) || !Array.isArray(j.spots)) throw 0;
        const good = j.spots.filter(s => s && typeof s.name === 'string' && Number.isFinite(s.lat) && Number.isFinite(s.lon))
          .map(s => ({ name: s.name.slice(0, 60), lat: s.lat, lon: s.lon, obs: (Array.isArray(s.obs) ? s.obs : []).filter(o => o && Number.isFinite(o.diffMin)) }));
        for (const s of good) if (!spotNear(s)) spots.push(s);
        for (const t of j.trips) if (t && typeof t.id === 'string' && Number.isFinite(t.t) && Number.isInteger(t.count)) await putTrip(t);
        if (j.gear && Number.isFinite(+j.gear.rodMax)) { gear = { ...gear, ...j.gear }; store.set('gear', gear); }
        store.set('spots', spots); $('#dataMsg').textContent = 'Backup restored.';
      } catch { $('#dataMsg').textContent = 'That file is not a ZeroAngler backup.'; }
    }
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'g') $('#oz').value = el.value === '' ? '' : (el.value / 28.3495).toFixed(3);
    if (el.id === 'oz') $('#g').value = el.value === '' ? '' : (el.value * 28.3495).toFixed(1);
  });

  openDb().then(x => { db = x; load(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
