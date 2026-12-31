// Real Open-Meteo check, using the same fields the app asks for. Needs internet.
require('../src/suncalc.js'); if (!globalThis.SunCalc) globalThis.SunCalc = require('../src/suncalc.js');
require('../src/core.js');
const assert = require('assert'), Z = globalThis.ZA;
const spots = [['Iloilo City', 10.6969, 122.5644], ['Carles', 11.57, 123.13]];
const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(20000) }); assert(r.ok, r.status + ' ' + u); return r.json(); };
const when = t => new Date(t).toLocaleString('en-PH', { timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short' });
(async () => {
  for (const [name, lat, lon] of spots) {
    const q = `latitude=${lat}&longitude=${lon}&timezone=auto&timeformat=unixtime&past_days=7`;
    const w = await get(`https://api.open-meteo.com/v1/forecast?${q}&forecast_days=7&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m`);
    const m = await get(`https://marine-api.open-meteo.com/v1/marine?${q}&forecast_days=8&hourly=sea_level_height_msl,wave_height`);
    for (const k of ['temperature_2m', 'precipitation_probability', 'weather_code', 'wind_speed_10m', 'wind_direction_10m', 'wind_gusts_10m'])
      assert(w.hourly[k].some(v => v != null), 'no weather data: ' + k);
    const times = m.hourly.time.map(t => t * 1000), h = m.hourly.sea_level_height_msl;
    console.log(`\n${name}: ${w.timezone}, tide model point ${Z.km({ lat, lon }, { lat: m.latitude, lon: m.longitude }).toFixed(1)} km away`);
    assert(h.some(v => v != null), 'no tide data at ' + name);
    for (const e of Z.extremes(times, h).filter(e => e.t > Date.now()).slice(0, 4)) console.log(`  ${e.type.padEnd(4)} ${when(e.t)}  ${e.h.toFixed(2)} m`);
  }
  const g = await get('https://geocoding-api.open-meteo.com/v1/search?count=3&language=en&name=Carles');
  console.log('\nSearch "Carles":', (g.results || []).map(r => `${r.name}, ${r.country} (${r.latitude}, ${r.longitude})`).join(' | '));
  console.log('live check passed');
})().catch(e => { console.error(e.message); process.exit(1); });
