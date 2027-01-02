/* ZeroAngler UI */
(function () {
  'use strict';
  const Z = window.ZA, VERSION = '1.9.8';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- storage ---------- */
  const mem = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem('za.' + k); return v ? JSON.parse(v) : (mem[k] ?? d); } catch { return mem[k] ?? d; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem('za.' + k, JSON.stringify(v)); } catch { /* storage blocked or full: keep in memory */ } }
  };
  let themeMode = store.get('theme', 'system');
  const themeIcon = () => themeMode === 'light'
    ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"/></svg>'
    : themeMode === 'dark'
      ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 15.2A8.5 8.5 0 0 1 8.8 3.8 8.8 8.8 0 1 0 20.2 15.2Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16Z" fill="currentColor" stroke="none"/></svg>';
  function applyTheme() {
    if (themeMode === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = themeMode;
    const toggle = document.getElementById('themeToggle');
    if (toggle) {
      toggle.innerHTML = themeIcon();
      toggle.setAttribute('aria-label', 'Color theme: ' + themeMode + '. Tap to change.');
    }
  }
  applyTheme();
  // Some mobile browsers keep a wide desktop layout viewport when "Request desktop site" is enabled.
  // Restore the physical-device viewport for touch devices so the responsive layout remains usable.
  const coarseTouch = navigator.maxTouchPoints > 0 && (window.matchMedia?.('(pointer: coarse)').matches || window.matchMedia?.('(hover: none)').matches);
  const layoutScreenWidth = window.screen?.width || window.innerWidth;
  // Android desktop-site mode can report a wide 980px screen even on a phone.
  const compactTouchDevice = coarseTouch && layoutScreenWidth <= 1100;
  if (compactTouchDevice) {
    document.documentElement.classList.add('touch-compact');
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    if (viewportMeta) viewportMeta.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
  }
  function animateThemeWave() {
    const wave = $('#themeWave');
    if (!wave) return;
    wave.classList.remove('run');
    void wave.offsetWidth;
    wave.classList.add('run');
    wave.addEventListener('animationend', () => wave.classList.remove('run'), { once: true });
  }
  /* ---------- optional browser installation ---------- */
  let deferredInstallPrompt = null;
  const INSTALL_PROMPT_COOLDOWN = 14 * 24 * 60 * 60 * 1000;
  function installHelpText() {
    const ua = navigator.userAgent || '';
    if (/iphone|ipad|ipod/i.test(ua)) return 'On iPhone or iPad: open this page in Safari, tap Share, then choose Add to Home Screen.';
    if (/android/i.test(ua)) return 'On Android: use your browser menu and choose Install app or Add to Home screen if the install prompt is unavailable.';
    return 'On desktop: use your browser menu or address-bar install control and choose Install ZeroAngler.';
  }
  function isInstalled() {
    return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  }
  function openInstallDialog() {
    const dlg = $('#installDlg'), title = $('#installTitle'), help = $('#installHelp'), confirm = $('#installConfirm');
    if (!dlg || !title || !help || !confirm) return;
    if (isInstalled()) {
      title.textContent = 'ZeroAngler is already installed';
      help.textContent = 'Open ZeroAngler from your home screen or app list.';
      confirm.hidden = true;
    } else {
      title.textContent = 'Install ZeroAngler';
      confirm.hidden = false;
      confirm.textContent = deferredInstallPrompt ? 'Install ZeroAngler' : 'How to install';
      help.textContent = deferredInstallPrompt ? 'Add the ZeroAngler website to your device for a focused, app-like experience.' : installHelpText();
    }
    if (!dlg.open) dlg.showModal();
  }
  function maybeShowFirstVisitInstall() {
    if (isInstalled()) return;
    const last = Number(store.get('installPromptLastShown', 0));
    if (Date.now() - last < INSTALL_PROMPT_COOLDOWN) return;
    store.set('installPromptLastShown', Date.now());
    openInstallDialog();
  }
  async function requestInstall() {
    const help = $('#installHelp');
    if (isInstalled()) { help.textContent = 'ZeroAngler is already installed on this device.'; return; }
    if (!deferredInstallPrompt) { help.textContent = installHelpText(); return; }
    const promptEvent = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      help.textContent = choice?.outcome === 'accepted' ? 'Installation accepted. Follow your browser to finish adding ZeroAngler.' : 'No problem. You can install ZeroAngler later from the footer.';
    } catch { help.textContent = installHelpText(); }
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredInstallPrompt = event;
    if ($('#installDlg')?.open) {
      const confirm = $('#installConfirm'), help = $('#installHelp');
      if (confirm) confirm.textContent = 'Install ZeroAngler';
      if (help) help.textContent = 'Your browser supports a direct ZeroAngler installation prompt.';
    }
  });
  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    store.set('installPromptLastShown', Date.now());
    const link = $('#footerInstall');
    if (link) { link.textContent = 'ZeroAngler installed'; link.disabled = true; }
    const help = $('#installHelp');
    if (help) help.textContent = 'ZeroAngler is installed on this device.';
  });
  setTimeout(maybeShowFirstVisitInstall, 8500);

  let db = null, memTrips = [];
  // ZeroAngler is a browser website, not an installable PWA.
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
  let gear = { rod: '', rodMax: '', reelType: '', reel: '', line: '', leader: '', lureG: '', ...store.get('gear', {}) };
  // One early demo profile shipped with example values saved as real inputs.
  // Clear only that exact known sample so examples remain placeholders, not user data.
  const gearDemo = { reelType: 'baitcasting', rod: 'ML', rodMax: '18', lureG: '3', line: '22lb', leader: '20 lb fluoro' };
  const legacyGearDemo = { reelType: 'spinning', reel: '3000', rod: 'ML', rodMax: '18', lureG: '3', line: 'PE 0.8', leader: '20 lb fluoro' };
  if (Object.entries(gearDemo).every(([key, value]) => String(gear[key] ?? '') === value) ||
      Object.entries(legacyGearDemo).every(([key, value]) => String(gear[key] ?? '') === value)) {
    gear = { ...gear, reel: '', rod: '', rodMax: '', lureG: '', line: '', leader: '' };
    store.set('gear', gear);
  }
  let depth = store.get('depth', '');
  let waterType = store.get('waterType', 'saltwater');
  let fishingSpot = store.get('fishingSpot', 'shore');
  let clarity = store.get('clarity', '');
  const CLARITY = { clear: 'Clear water: natural, silvery or see-through colours, a lighter leader and a smoother retrieve.', stained: 'Slightly murky: brighter or two-tone colours with a little more vibration.', muddy: 'Muddy after rain: dark or very bright lures that push water, fished slowly. Cleaner patches and creek mouth edges are worth a try.' };
  const tideTip = stage => /ris/i.test(stage) ? 'Rising tide: work edges and shallows as the water covers them, and watch your way back.' : /fall/i.test(stage) ? 'Falling tide: fish channel mouths and drain points where food is pulled out.' : 'Slack water: slow down, pause longer and try the deeper edges.';
  let gearTab = 'setup';
  /* Rig layouts read from your reel (top) to the fish (bottom). */
  const RIGS = [
    ['Jig head and soft plastic', 'The everyday casting setup.', ['Main line (braid or mono)', 'Double uni knot', 'Leader, about 1 m', 'Non-slip loop or improved clinch', 'Jig head with soft plastic']],
    ['Metal jig', 'Long casts and deep water.', ['Main line', 'Double uni knot', 'Heavier leader', 'Solid ring and split ring', 'Metal jig with assist hook']],
    ['Running sinker', 'Bait on the bottom; the fish can take line freely.', ['Main line', 'Sliding sinker', 'Bead to protect the knot', 'Swivel', 'Leader, 30 to 60 cm', 'Hook and bait']],
    ['Dropper rig', 'Two baits held just off the bottom.', ['Main line', 'Swivel', 'Dropper loop with hook', 'Dropper loop with hook', 'Sinker at the very bottom']],
    ['Float rig', 'Bait held at a set depth.', ['Main line', 'Stopper (sets the depth)', 'Float', 'Small split shot', 'Swivel and leader', 'Hook and bait']],
    ['Drop shot', 'Soft bait hovering above a snaggy bottom.', ['Main line and leader', 'Hook tied with a Palomar, leaving a long tail', 'Tail, 20 to 45 cm', 'Drop-shot sinker']]
  ];
  const KNOTS = [
    ['Palomar knot', 'Hook, swivel or jig to line. Strong and easy, good with braid.', ['Double about 15 cm of line and pass the loop through the eye.', 'Tie a loose overhand knot with the doubled line.', 'Pass the hook all the way through the end of the loop.', 'Wet it, pull both the main line and tag end evenly, then trim.']],
    ['Improved clinch knot', 'Hook or swivel to mono or fluorocarbon.', ['Pass the line through the eye.', 'Wrap the tag end 5 or 6 times around the main line.', 'Pass the tag through the small loop next to the eye.', 'Then pass it through the big loop you just made.', 'Wet, pull tight slowly and trim.']],
    ['Double uni knot', 'Joins braid to leader.', ['Overlap the two lines by about 30 cm, ends facing opposite ways.', 'With one end, make a loop beside both lines and wrap 4 to 6 times through it around both. Pull snug.', 'Do the same with the other end (3 or 4 wraps is enough for a thick leader).', 'Wet, pull the two main lines apart until the knots meet, then trim.']],
    ['Non-slip loop knot', 'Lets a lure or jig head swing freely.', ['Tie a loose overhand knot, leaving a tail of about 15 cm.', 'Pass the tail through the eye, then back through the overhand knot.', 'Wrap the tail around the main line 4 or 5 times (3 for heavy line).', 'Pass the tail back through the overhand knot.', 'Wet, tighten slowly and trim.']],
    ['Dropper loop', 'Makes the side loops on a dropper rig.', ['Form a loop in the line where you want the hook.', 'Twist one side of the loop around the other 5 or 6 times.', 'Open a gap in the middle of the twists and push the loop through it.', 'Hold the loop, wet the knot and pull both ends of the line.']]
  ];

  /* Original, inline SVG teaching diagrams. They are schematic, not to scale. */
  const GUIDE_DIAGRAMS = {
    overview: `<svg viewBox="0 0 720 190" role="img" aria-label="Complete spinning setup: reel, main line, braid to leader knot, leader, terminal knot and lure">
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24 92H190" stroke="#1786bd" stroke-width="5"/><path d="M190 92H355" stroke="#d69a27" stroke-width="5"/><path d="M355 92H540" stroke="#d69a27" stroke-width="5"/>
        <path d="M540 92q20 0 22 18l-7 28q-2 9 8 9h23q11 0 9-10l-5-28q-2-13 12-17" stroke="#172b3b" stroke-width="5"/>
        <path d="M25 92v-28q0-20 18-20h42q18 0 18 20v28" stroke="#1786bd" stroke-width="5"/><path d="M45 92v28q0 16 18 16h24q18 0 18-16" stroke="#1786bd" stroke-width="5"/>
        <path d="M185 82q-13 10 0 20q13 10 0 20q-13 10 0 20" stroke="#f3bd52" stroke-width="3"/>
        <path d="M535 82q-13 10 0 20q13 10 0 20q-13 10 0 20" stroke="#f3bd52" stroke-width="3"/>
      </g>
      <g fill="currentColor" font-size="15" font-weight="650" text-anchor="middle"><text x="67" y="27">Reel + main line</text><text x="270" y="27">Braid-to-leader knot</text><text x="450" y="27">Leader</text><text x="590" y="27">Lure</text></g>
      <g fill="#1786bd"><circle cx="190" cy="92" r="6"/><circle cx="540" cy="92" r="6"/></g>
      <g fill="currentColor" font-size="12" text-anchor="middle"><text x="190" y="174">Double uni / FG</text><text x="540" y="174">Palomar / loop knot</text><text x="360" y="151" opacity=".72">Line path →</text></g>
    </svg>`,
    'rig-jig': `<svg viewBox="0 0 360 220" role="img" aria-label="Jig head rig diagram">
      <path d="M180 12V95" stroke="#1686bd" stroke-width="4" stroke-linecap="round"/><path d="M180 95V143" stroke="#d69a27" stroke-width="4"/>
      <path d="M180 93q-20 0-20 16q0 13 20 13q20 0 20-13q0-16-20-16" fill="none" stroke="#d69a27" stroke-width="3"/>
      <path d="M180 120q0 17 14 17q13 0 13-12q0-11-10-11" fill="none" stroke="#1e3444" stroke-width="4"/>
      <path d="M180 137q-2 17 10 24q-5 19 8 30q10-12 5-24q13-9 4-23" fill="#78b7a5" stroke="#247f79" stroke-width="3"/>
      <g fill="currentColor" font-size="12"><text x="195" y="34">Main line</text><text x="195" y="105">Leader</text><text x="225" y="151">Jig head</text><text x="225" y="188">Soft plastic</text></g>
      <path d="M188 28h22M188 104h22M202 147h16M203 180h17" stroke="currentColor" opacity=".55"/>
    </svg>`,
    'rig-running': `<svg viewBox="0 0 360 230" role="img" aria-label="Running sinker bait rig diagram">
      <path d="M180 10V73" stroke="#1686bd" stroke-width="4"/><path d="M180 73V142" stroke="#d69a27" stroke-width="4"/><path d="M180 158V193" stroke="#d69a27" stroke-width="4"/>
      <path d="M168 72q12-12 24 0l-3 24q-9 9-18 0z" fill="#9ca9b2" stroke="#596b78" stroke-width="2"/>
      <circle cx="180" cy="107" r="5" fill="#f0c65b" stroke="#8a6b22" stroke-width="2"/>
      <path d="M180 142q-10-8-10 0q0 8 10 8q10 0 10-8" fill="none" stroke="#243847" stroke-width="3"/>
      <path d="M180 193q0 12 13 12q11 0 11-11q0-10-10-10" fill="none" stroke="#243847" stroke-width="4"/>
      <g fill="currentColor" font-size="12"><text x="205" y="34">Main line</text><text x="205" y="83">Sliding sinker</text><text x="205" y="111">Bead</text><text x="205" y="148">Swivel</text><text x="205" y="183">Leader + hook</text></g>
      <g stroke="currentColor" opacity=".5"><path d="M184 30h18M193 83h9M186 110h16M190 145h12M200 181h8"/></g>
    </svg>`,
    'rig-dropper': `<svg viewBox="0 0 360 230" role="img" aria-label="Paternoster dropper rig with two hook branches and bottom sinker">
      <path d="M180 10V190" stroke="#1686bd" stroke-width="4"/>
      <path d="M180 72H110q-17 0-17 17v8q0 14 14 14h8q12 0 12-12" fill="none" stroke="#d69a27" stroke-width="3"/>
      <path d="M180 126H250q17 0 17 17v8q0 14-14 14h-8q-12 0-12-12" fill="none" stroke="#d69a27" stroke-width="3"/>
      <path d="M127 99q0 14 12 14q11 0 11-11q0-10-9-10" fill="none" stroke="#243847" stroke-width="3"/>
      <path d="M233 153q0 14 12 14q11 0 11-11q0-10-9-10" fill="none" stroke="#243847" stroke-width="3"/>
      <path d="M168 190q12-9 24 0l-3 23h-18z" fill="#9ca9b2" stroke="#596b78" stroke-width="2"/>
      <g fill="currentColor" font-size="12"><text x="195" y="29">Main line</text><text x="16" y="75">Dropper branch</text><text x="16" y="91">+ hook</text><text x="278" y="129">Second</text><text x="278" y="145">hook</text><text x="205" y="211">Sinker</text></g>
    </svg>`,
    'rig-float': `<svg viewBox="0 0 360 230" role="img" aria-label="Float fishing rig with stopper, float, shot, swivel, leader and hook">
      <path d="M180 8V64" stroke="#1686bd" stroke-width="4"/><path d="M180 95V180" stroke="#d69a27" stroke-width="4"/>
      <path d="M165 64h30M168 70h24" stroke="#243847" stroke-width="4" stroke-linecap="round"/>
      <path d="M180 76q-20 0-20 15q0 16 20 24q20-8 20-24q0-15-20-15" fill="#e87537" stroke="#9d4d27" stroke-width="2"/>
      <circle cx="180" cy="128" r="5" fill="#9ca9b2" stroke="#596b78" stroke-width="2"/>
      <path d="M180 180q-10-8-10 0q0 8 10 8q10 0 10-8" fill="none" stroke="#243847" stroke-width="3"/>
      <path d="M180 188q0 14 12 14q11 0 11-11q0-10-9-10" fill="none" stroke="#243847" stroke-width="3"/>
      <g fill="currentColor" font-size="12"><text x="207" y="34">Main line</text><text x="207" y="66">Stopper</text><text x="207" y="96">Float</text><text x="207" y="130">Split shot</text><text x="207" y="176">Swivel + leader</text><text x="207" y="205">Hook + bait</text></g>
    </svg>`,
    'rig-dropshot': `<svg viewBox="0 0 360 230" role="img" aria-label="Drop shot rig with hook above a bottom sinker">
      <path d="M180 10V78" stroke="#1686bd" stroke-width="4"/><path d="M180 78V192" stroke="#d69a27" stroke-width="4"/>
      <path d="M180 78q-17-17-28 0q-8 14 8 21q12 5 20-5" fill="none" stroke="#243847" stroke-width="4"/>
      <path d="M180 82q20 0 25 12q-10 10-25 4" fill="#78b7a5" stroke="#247f79" stroke-width="3"/>
      <path d="M180 192q-12-12 0-20q12 8 0 20l0 17" fill="#9ca9b2" stroke="#596b78" stroke-width="2"/>
      <g fill="currentColor" font-size="12"><text x="207" y="32">Main line</text><text x="207" y="80">Hook tied on line</text><text x="207" y="105">Soft bait</text><text x="207" y="167">Long tag end</text><text x="207" y="208">Drop-shot weight</text></g>
    </svg>`,
    'knot-palomar': `<svg viewBox="0 0 720 180" role="img" aria-label="Palomar knot sequence: double line through eye, loose overhand knot, pass hook through loop, wet and tighten">
      <g fill="none" stroke="#1686bd" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M24 52H135q30 0 30 28v44q0 24-30 24H24M24 52q18 18 0 36"/>
        <path d="M205 52H290q30 0 30 28v44q0 24-30 24H205M205 52q40 18 0 36"/>
        <path d="M385 52H470q30 0 30 28v44q0 24-30 24H385M385 52q40 18 0 36"/>
        <path d="M565 52H690"/>
      </g>
      <g fill="none" stroke="#253b4b" stroke-width="3"><circle cx="165" cy="105" r="10"/><path d="M320 95q20-18 30 0v26q-10 15-30 0z"/><path d="M500 95q20-18 30 0v26q-10 15-30 0z"/><path d="M690 52v62q0 20-18 20h-14"/></g>
      <g fill="currentColor" font-size="14" text-anchor="middle"><text x="90" y="20">1 · Double line through eye</text><text x="270" y="20">2 · Loose overhand knot</text><text x="450" y="20">3 · Pass hook through loop</text><text x="630" y="20">4 · Wet and tighten</text></g>
      <g fill="currentColor" font-size="12" text-anchor="middle"><text x="90" y="170">Keep the loop long</text><text x="270" y="170">Do not cinch yet</text><text x="450" y="170">Pass the whole hook</text><text x="630" y="170">Pull evenly</text></g>
    </svg>`,
    'knot-clinch': `<svg viewBox="0 0 720 180" role="img" aria-label="Improved clinch knot sequence: pass through eye, wrap five turns, pass through loops, wet and tighten">
      <g fill="none" stroke="#1686bd" stroke-width="4" stroke-linecap="round"><path d="M22 90H150"/><path d="M200 90H330"/><path d="M380 90H510"/><path d="M560 90H690"/></g>
      <g fill="none" stroke="#d69a27" stroke-width="4"><path d="M95 90q-35-52 0-52q35 0 0 52"/><path d="M230 90q-18-55 0-55q18 0 0 55q18-55 36-55q18 0 0 55q18-55 36-55q18 0 0 55"/><path d="M405 90q-20-45 0-45q20 0 0 45q20-45 40-45q20 0 0 45"/><path d="M585 90q20-38 40-38q20 0 0 38"/></g>
      <g fill="none" stroke="#253b4b" stroke-width="3"><circle cx="150" cy="90" r="9"/><circle cx="330" cy="90" r="9"/><circle cx="510" cy="90" r="9"/><path d="M690 90v42q0 12-12 12"/></g>
      <g fill="currentColor" font-size="14" text-anchor="middle"><text x="90" y="20">1 · Pass line through eye</text><text x="270" y="20">2 · Wrap 5–6 turns</text><text x="450" y="20">3 · Through both loops</text><text x="630" y="20">4 · Wet and snug down</text></g>
      <g fill="currentColor" font-size="12" text-anchor="middle"><text x="90" y="170">Leave a tag end</text><text x="270" y="170">Neat, side-by-side wraps</text><text x="450" y="170">Follow the step text</text><text x="630" y="170">Trim after testing</text></g>
    </svg>`,
    'knot-doubleuni': `<svg viewBox="0 0 720 180" role="img" aria-label="Double uni knot sequence: overlap lines, form first uni, form second uni, pull main lines to join">
      <g fill="none" stroke="#1686bd" stroke-width="4" stroke-linecap="round"><path d="M20 62H170M20 112H170"/><path d="M200 62H350M200 112H350"/><path d="M380 62H530M380 112H530"/><path d="M560 62H700M560 112H700"/></g>
      <g fill="none" stroke="#d69a27" stroke-width="4"><path d="M115 62q-45 0-45 25q0 25 45 25q-18-25 0-50"/><path d="M295 112q45 0 45-25q0-25-45-25q18 25 0 50"/><path d="M475 62q-45 0-45 25q0 25 45 25q-18-25 0-50"/><path d="M655 112q45 0 45-25q0-25-45-25q18 25 0 50"/></g>
      <g fill="none" stroke="#253b4b" stroke-width="3"><path d="M95 62v50m180-50v50m180-50v50m180-50v50"/></g>
      <g fill="currentColor" font-size="14" text-anchor="middle"><text x="90" y="20">1 · Overlap both lines</text><text x="270" y="20">2 · Tie first uni knot</text><text x="450" y="20">3 · Tie second uni knot</text><text x="630" y="20">4 · Pull main lines</text></g>
      <g fill="currentColor" font-size="12" text-anchor="middle"><text x="90" y="160">Tag ends face away</text><text x="270" y="160">4–6 wraps (thin line)</text><text x="450" y="160">Wrap other line too</text><text x="630" y="160">Knots slide together</text></g>
    </svg>`,
    'knot-loop': `<svg viewBox="0 0 720 180" role="img" aria-label="Non-slip loop knot sequence: tie loose overhand, pass tag through lure eye and knot, wrap, return through loop and tighten">
      <g fill="none" stroke="#1686bd" stroke-width="4" stroke-linecap="round"><path d="M20 92H160q40 0 40-35q0-25-30-25q-30 0-30 25v35"/><path d="M200 92H340q40 0 40-35q0-25-30-25q-30 0-30 25v35"/><path d="M380 92H520q40 0 40-35q0-25-30-25q-30 0-30 25v35"/><path d="M560 92H700"/></g>
      <g fill="none" stroke="#d69a27" stroke-width="4"><path d="M80 92q20-50 40 0"/><path d="M255 92q-20-45 0-45q20 0 0 45"/><path d="M435 92q-20-45 0-45q20 0 0 45q20-45 40-45"/><path d="M615 92q-20-45 0-45q20 0 0 45"/></g>
      <g fill="none" stroke="#253b4b" stroke-width="3"><circle cx="160" cy="92" r="8"/><circle cx="340" cy="92" r="8"/><circle cx="520" cy="92" r="8"/><path d="M700 92q-15 30-35 30"/></g>
      <g fill="currentColor" font-size="14" text-anchor="middle"><text x="90" y="20">1 · Loose overhand knot</text><text x="270" y="20">2 · Pass through lure eye</text><text x="450" y="20">3 · Wrap 4–5 times</text><text x="630" y="20">4 · Return and tighten</text></g>
      <g fill="currentColor" font-size="12" text-anchor="middle"><text x="90" y="160">Leave a long tag</text><text x="270" y="160">Then back through knot</text><text x="450" y="160">Keep wraps tidy</text><text x="630" y="160">Leave a small loop</text></g>
    </svg>`,
    'knot-dropper': `<svg viewBox="0 0 720 180" role="img" aria-label="Dropper loop sequence: form loop, twist the sides, pass the loop through the middle, pull tight">
      <g fill="none" stroke="#1686bd" stroke-width="4" stroke-linecap="round"><path d="M20 92H160q40-95 80 0q-40 95-80 0"/><path d="M200 92H340q40-95 80 0q-40 95-80 0"/><path d="M380 92H520q40-95 80 0q-40 95-80 0"/><path d="M560 92H700"/></g>
      <g fill="none" stroke="#d69a27" stroke-width="4"><path d="M90 92q-35-40 0-40q35 0 0 40"/><path d="M270 92q-25-40 0-40q25 0 0 40q25-40 50 0"/><path d="M450 92q-25-40 0-40q25 0 0 40q25-40 50 0"/><path d="M630 92q-25-40 0-40q25 0 0 40"/></g>
      <g fill="currentColor" font-size="14" text-anchor="middle"><text x="90" y="20">1 · Form a loop</text><text x="270" y="20">2 · Twist 5–6 times</text><text x="450" y="20">3 · Pass loop through</text><text x="630" y="20">4 · Pull both sides</text></g>
      <g fill="currentColor" font-size="12" text-anchor="middle"><text x="90" y="160">Choose branch length</text><text x="270" y="160">Keep twists even</text><text x="450" y="160">Find the centre opening</text><text x="630" y="160">Wet and test carefully</text></g>
    </svg>`
  };
  const guideDiagram = key => `<figure class="guide-diagram">${GUIDE_DIAGRAMS[key] || ''}<figcaption>Illustrative line path · not to scale</figcaption><div class="diagram-legend"><span><i class="legend-main"></i>Main line</span><span><i class="legend-leader"></i>Leader / tag end</span><span><i class="legend-tackle"></i>Hook / swivel / tackle</span></div></figure>`;

  const rigsAndKnotsHtml = () => `<section class="rigs"><h2>Rig layouts</h2><p class="muted">Start with the complete connection, then open a rig to see its parts and how they fit together.</p>
      <div class="rig-overview">${guideDiagram('overview')}<p><b>Remember:</b> reel → main line → leader connection → leader → terminal knot → lure or bait.</p></div>
      ${RIGS.map(([n, why, parts],i) => `<details><summary><b>${n}</b><small>${why}</small></summary>${guideDiagram(['rig-jig','rig-jig','rig-running','rig-dropper','rig-float','rig-dropshot'][i])}<ol class="rig-line">${parts.map(x => `<li>${x}</li>`).join('')}</ol><p class="guide-tip"><b>Beginner check:</b> Before casting, make sure the sinker can move where the design requires it, the hook point is clear, and every connection is pulled tight.</p></details>`).join('')}</section>
    <section class="knots"><h2>Fishing knots</h2><p class="muted">Practise with thick cord first. Wet knots that need lubrication, tighten slowly and pull-test before fishing.</p>${KNOTS.map(([n, why, steps_],i) => `<details><summary><b>${n}</b><small>${why}</small></summary>${i===0 ? '<figure class="guide-photo"><img src="https://upload.wikimedia.org/wikipedia/commons/6/65/PalomarKnotSequence.jpg" alt="Photographic sequence showing a Palomar knot being tied" loading="lazy"><figcaption>Real tying sequence by Vaughan Pratt · <a href="https://commons.wikimedia.org/wiki/File:PalomarKnotSequence.jpg" target="_blank" rel="noopener noreferrer">Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 3.0</a></figcaption></figure>' : ''}${guideDiagram(['knot-palomar','knot-clinch','knot-doubleuni','knot-loop','knot-dropper'][i])}${steps(steps_)}<p class="guide-tip"><b>Check:</b> Look for crossed wraps, loose coils or a damaged tag end. Retie if anything looks uneven or slips under a firm pull.</p></details>`).join('')}</section>`;
  const icon = d => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const ICON = { down: 'M12 4v12m-5-5 5 5 5-5M5 20h14', up: 'M12 16V4M7 9l5-5 5 5M5 20h14', trash: 'M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13', reply: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6', flag: 'M5 21V4h13l-3 4 3 4H5', target: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-6v4m0 12v4M2 12h4m12 0h4' };
  let maintReel = '', maintLub = 'none';
  const steps = a => `<ol>${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const MAINT = {
    spinning: {
      name: 'Spinning reel',
      clean: ['Tighten the drag fully so water stays out of the drag washers.', 'Brush off sand, then mist lightly with fresh water. Do not soak, dunk or pressure-spray the reel.', 'Shake off the water, wipe dry, then back the drag off completely.', 'Air dry in the shade. Check that the bail snaps cleanly, the line roller turns and the handle feels smooth.'],
      oil: ['Start with a clean, fully dry reel.', 'Handle knob: remove the cap if there is one and put one drop on the bearing.', 'Line roller: one drop where the roller turns, then spin it with your finger.', 'Bail arm: one drop on each of the two pivot points.', 'Turn the handle for a few seconds and wipe off any extra.'],
      oilNever: 'Keep oil off the main shaft, the drag washers and the inside of the body. Oil on the shaft is a common cause of a slipping anti-reverse.',
      grease: ['Start with a clean, fully dry reel.', 'Unscrew the drag knob and lift off the spool. Note the order of any small washers.', 'Wipe the spool shaft and apply a very thin film of grease to it with a toothpick or small brush.', 'Main and pinion gears: only if your manual shows how to open the side cover. Photograph each step, then brush a thin coat on the gear teeth.', 'Reassemble, turn the handle to spread the grease and wipe off any extra.'],
      greaseNever: 'Keep grease off the line roller, ball bearings and drag washers.'
    },
    baitcasting: {
      name: 'Baitcasting reel',
      clean: ['Tighten the star drag so water stays out of the drag washers.', 'Brush off sand, then mist lightly with fresh water. Do not soak, dunk or pressure-spray the reel.', 'Shake off the water, wipe dry, then back the drag off completely.', 'Air dry in the shade. Check the spool, level-wind and handle for grit or rough movement.'],
      oil: ['Start with a clean, fully dry reel.', 'Open the side plate the way your manual shows (often a latch or a screw) and take out the spool.', 'Spool bearings: one drop on each. Do not let oil reach the brake parts.', 'Level-wind worm shaft: one small drop in the grooves.', 'Handle knobs: one drop on each knob bearing. Reassemble and wipe off any extra.'],
      oilNever: 'Keep oil off the casting brakes, the drag washers and the main gears.',
      grease: ['Start with a clean, fully dry reel.', 'Open only what your manual shows. Some reels have a small plate under the handle that gives access to the main gear.', 'Brush a thin coat of grease on the gear teeth. Do not pull the gears out, because they are hard to realign.', 'Turn the handle to spread it, close up without overtightening and wipe off any extra.'],
      greaseNever: 'Keep grease off the spool bearings, casting brakes and drag washers.'
    },
    conventional: {
      name: 'Conventional / overhead reel',
      clean: ['If the reel has a lever drag, return it to the free-spool position after fishing; do not force the lever past its stops.', 'Brush away salt and sand. Lightly mist the outside with fresh water; never dunk or pressure-spray it.', 'Wipe the frame, spool, handle and level-wind dry, then air-dry in the shade.', 'Check the level-wind, handle and drag control for smooth movement. Have a reel technician inspect rough or slipping parts.'],
      oil: ['Use only the reel maker’s recommended oil and only at marked service points.', 'If the manual identifies accessible handle-knob or level-wind points, apply a tiny drop there.', 'Wipe away excess and keep oil away from drag surfaces.'],
      oilNever: 'Do not oil drag washers, brake surfaces or sealed areas. Many conventional reels need model-specific service.',
      grease: ['Gear grease is mainly for internal gears and specified sliding parts.', 'Do not open the reel unless the maker’s service guide shows the procedure.', 'For a routine home clean, leave internal greasing to a reel technician.'],
      greaseNever: 'Do not pack grease into the spool, drag or level-wind without model-specific instructions.'
    },
    spincast: {
      name: 'Spincast reel',
      clean: ['Brush dirt from the nose cone, line opening, handle and reel body.', 'Wipe the outside with a lightly damp cloth; do not soak the reel.', 'Remove the nose cone only if your manual explains how, then clear visible debris without disturbing the line pickup.', 'Dry fully and check that the push button, pickup pin and handle move normally.'],
      oil: ['Use only the service points shown in the model manual.', 'If the manual identifies an accessible handle or bearing point, use one small drop of reel oil.', 'Wipe off excess before reinstalling the nose cone.'],
      oilNever: 'Do not spray oil into the nose cone or onto the line. Too much oil can attract grit and affect the pickup mechanism.',
      grease: ['Internal gears are usually best left to a service technician unless your model has a clear user-service procedure.', 'Do not add grease through the line opening or nose cone.'],
      greaseNever: 'Keep grease off the line pickup pin, spool and drag surfaces.'
    },
    fly: {
      name: 'Fly fishing reel', lubeMode: false,
      clean: ['Remove the reel from the rod if practical and wipe away grit with a soft cloth.', 'For a sealed-drag reel, follow its manual; do not open or rinse it unless the maker permits it.', 'For a simple click-and-pawl reel, remove visible dirt gently and dry it completely.', 'Check the spool, handle and drag adjustment. Inspect backing and fly line for cracks, grit or damage.'],
      careNote: 'Fly reels vary widely: many have sealed drag units that should not be lubricated by the owner. Use only the maker’s service instructions.'
    },
    centerpin: {
      name: 'Centerpin / float reel', lubeMode: false,
      clean: ['Wipe the frame and spool with a soft, clean cloth after use.', 'If exposed to salt or spray, follow the maker’s rinse instructions; do not flood bearings or the centre hub.', 'Dry carefully and let the reel air-dry before storing.', 'Check that the spool spins freely and listen for grit or scraping.'],
      careNote: 'Many centerpin reels rely on free-spinning bearings. Do not add oil or grease unless the maker specifies the exact lubricant and location.'
    },
    handline: {
      name: 'Handline / hand spool', lubeMode: false,
      clean: ['Remove hooks, sinkers and any bait before storage.', 'Wipe the spool and line with fresh water if exposed to salt, then dry fully.', 'Check the line along its length for cuts, rough spots or sun damage. Replace damaged line.', 'Store the spool out of direct sunlight and keep hooks covered.'],
      careNote: 'A handline has no reel gears or bearings, so it does not need reel oil or grease. Replace worn line and damaged hand spools.'
    },
    other: { name: 'Other / unlisted reel', lubeMode: false, clean: ['Remove visible sand and dirt with a soft brush.', 'Use a damp cloth or gentle fresh-water rinse only if the manufacturer allows it.', 'Wipe dry and inspect the handle, spool, line path and drag for damage or rough movement.'], careNote: 'Find the exact reel model and follow its manual. Do not guess where to apply oil or grease; ask a qualified reel technician if the maintenance method is unclear.' }
  };
  const maintenanceHtml = () => {
    const r = MAINT[maintReel];
    if (!r) return '<h3>Why it matters</h3><p>Salt, sand and old lubricant slowly wear a reel out. A few minutes of care keeps it casting and retrieving smoothly.</p><h3>If you maintain it</h3><ul><li>Smoother retrieve and longer casts</li><li>Less corrosion and wear</li><li>Small problems get noticed early</li></ul><p>The trade-off is some time, the cost of oil and grease, and the risk of losing a small part if you open the reel without its diagram.</p><h3>If you skip it</h3><ul><li>Noisy or rusted bearings</li><li>Sticky drag that can cost you a fish</li><li>Seized parts and costlier repairs</li></ul><h3>How often</h3><ul><li><b>Every trip, any use:</b> rinse and dry.</li><li><b>Lubrication:</b> only at the exact points and intervals specified by your reel maker. Some sealed or specially treated reels need no owner-applied oil.</li><li><b>Internal service:</b> follow the model schedule and usage conditions. If the reel was submerged, feels rough, grinds or has a slipping drag, arrange inspection rather than adding more lubricant.</li></ul><p class="muted">These intervals are a general guide. Follow your reel manual if it says otherwise, and service the reel right away if it was submerged.</p><p><b>Choose your reel above to see its care steps.</b> Guides are available for spinning, baitcasting, conventional / overhead, spincast, fly, centerpin and handline setups. Choose “Other / not listed” if yours is different. A handline needs line and spool care, not reel lubrication.</p>';
    if (r.lubeMode === false) return `<h3>${r.name} care</h3><h4>After every trip</h4>${steps(r.clean)}<p class="guide-tip"><b>Important:</b> ${r.careNote}</p><p class="muted">If movement becomes rough, parts corrode or the reel has been submerged, stop using it and ask a qualified tackle shop or the manufacturer for service advice.</p>`;
    const oil = `<h4>Oil (thin liquid, for specified bearings and pivots)</h4>${steps(r.oil)}<p class="warn">${r.oilNever}</p>`;
    const grease = `<h4>Grease (thick paste, for specified gears)</h4>${steps(r.grease)}<p class="warn">${r.greaseNever}</p>`;
    const lube = {
      none: '<h4>No lubricant yet</h4><p>Cleaning and drying are worthwhile. Never use cooking oil, automotive grease, household machine oil or general-purpose spray as a reel lubricant.</p>',
      oil: oil + '<p class="muted">Oil does not replace gear grease. Follow the manual for internal service.</p>',
      grease: grease + '<p class="muted">Do not put grease where the manual specifies oil.</p>',
      both: '<p>Use separate clean applicators and follow the reel manual.</p>' + grease + oil,
      drag: '<h4>Drag-washer grease</h4><p>Only use specialist drag grease if the maker specifies it for your exact washer material. Some drag systems must stay dry. Never substitute ordinary gear grease.</p><p class="warn">If the manual does not describe drag service, leave the drag stack closed and ask a reel technician.</p>',
      protectant: '<h4>External corrosion protectant</h4><p>Use a fishing-tackle-safe protectant only on exterior surfaces where the product label and reel manual permit. Apply to a cloth first. Keep it off line, drag washers, spool brakes, grips and water.</p><p class="warn">Protectant is not bearing oil or gear grease and does not make a reel waterproof.</p>',
      maker: '<h4>Manufacturer-specified or sealed system</h4><p>Some reels use sealed bearings, sealed drags, proprietary lubricant or factory-applied lubrication. Use only the exact product and service points in the model manual. If it says no user lubrication, add none.</p>',
      service: '<h4>Professional service</h4><p>Choose this when the reel grinds, has water inside, the drag sticks, the handle binds or you are unsure how to open it. Ask the technician to identify the correct bearing oil, gear grease and drag treatment for your model.</p>'
    }[maintLub];
    return `<h3>${r.name} maintenance</h3><h4>Clean after every trip</h4>${steps(r.clean)}${lube}<p class="muted">Reels differ. Check your exact model’s manual before opening it. If it grinds, slips or has been submerged, take it to a repair shop.</p>`;
  };

  /* Condition-led line-life estimate: intervals are review prompts, not expiry guarantees. */
  function lineCareEstimate(type,sessions,water,condition) {
    const count=Math.max(0,Math.min(31,Number(sessions)||0));
    const band=count>=6?'frequent':count>=3?'regular':'occasional';
    const line={
      braid:['Braided PE','Braided line can last several seasons when it is sound. There is no dependable month-based expiry. Check the working section for fuzz, separated fibres, flat spots, cuts and abrasion; colour fade alone is not a reason to respool.'],
      mono:['Nylon / monofilament','Nylon is more affected by UV, heat, storage and line memory. Review it before a new season and sooner if it coils badly, feels brittle, turns cloudy or develops weak spots.'],
      fluoro:['Fluorocarbon','Fluorocarbon resists water absorption but is not damage-proof. Inspect for nicks, abrasion, kinks and heat damage. Replace leader sections whenever they are damaged; bulk spool replacement is condition-led.'],
      copoly:['Copolymer','Copolymer blends vary by manufacturer. Review memory, roughness, flattening, UV exposure and unexplained break-offs; follow the spool maker’s storage and replacement advice.'],
      fly:['Fly line','There is no reliable session-count expiry. Inspect coating for cracks, peeling, splits or exposed core; use only cleaners and dressings approved for that exact fly line.'],
      other:['Other / unknown line','Identify the material and follow its maker’s guidance. Inspect before every trip until you know its care requirements.']
    }[type]||['Other / unknown line','Identify the material and follow its maker’s guidance. Inspect before every trip until you know its care requirements.'];
    const cadence=band==='frequent'?'Inspect before and after every trip, plus a detailed spool check monthly.':band==='regular'?'Inspect before and after every trip, plus a detailed check every 1–2 months.':'Inspect before and after every trip, plus a detailed check every 2–3 months and before a new season.';
    let advice=condition==='bad'?'Do not fish with this line as-is. Cut back to sound line if damage is limited and enough line remains; respool if damage is deep, widespread, inside the spool or followed by unexplained break-offs.':condition==='worn'?'Inspect the full working length now. Cut away a locally damaged leader or section and retie; respool if the wear is widespread or the remaining spool is too low.':'No immediate replacement is indicated by the selected condition. Run the working section gently between your fingers and inspect the first several metres and all contact points before each trip.';
    if(condition==='good'&&water!=='fresh')advice+=' After saltwater use, clean and dry the line/spool as the manufacturer allows.';
    if(type==='braid'&&condition!=='bad')advice+=' If only the outer casting section is worn, you may be able to reverse the braid or remove the damaged length, provided enough sound line remains.';
    if(type==='fluoro')advice+=' Replace leader material whenever nicked, abraded, kinked or stressed by a fish or snag; do not wait for a calendar reminder.';
    return '<h3>'+line[0]+'</h3><p><b>Usage:</b> '+band+' ('+count+' fishing sessions/month).</p><p><b>Suggested inspection cadence:</b> '+cadence+'</p><p>'+line[1]+'</p><p class="guide-tip"><b>Condition result:</b> '+advice+'</p><p class="muted">This calculator schedules inspections, not an automatic replacement date. Session count cannot measure line strength. Condition, storage, UV, heat, abrasion, knots and manufacturer advice take priority.</p>';
  }
  function updateLineCareEstimate(){
    const f=$('#lineCareCalculator'),o=$('#lineCareResult');if(!f||!o)return;
    o.innerHTML=lineCareEstimate(f.querySelector('[name="lineType"]').value,f.querySelector('[name="sessions"]').value,f.querySelector('[name="water"]').value,f.querySelector('[name="condition"]').value);
  }
  const lineRodCareHtml=()=>'<section class="care-library"><h2>Fishing-line care and replacement</h2><p class="muted">Four sessions a month does not automatically mean braid must be replaced every two months. Use this as a review reminder, then judge the actual line.</p><div class="care-calculator" id="lineCareCalculator"><h3>Line-life check</h3><div class="care-form-grid"><label>Line material<select name="lineType"><option value="braid">Braided PE</option><option value="mono">Nylon / monofilament</option><option value="fluoro">Fluorocarbon</option><option value="copoly">Copolymer</option><option value="fly">Fly line</option><option value="other">Other / not sure</option></select></label><label>Fishing sessions per month<input name="sessions" type="number" min="0" max="31" value="4"></label><label>Water exposure<select name="water"><option value="mixed">Mixed fresh and salt</option><option value="salt">Mostly saltwater</option><option value="fresh">Freshwater</option></select></label><label>Current condition<select name="condition"><option value="good">Looks smooth and intact</option><option value="worn">Some fuzz, roughness or abrasion</option><option value="bad">Deep nicks, cracks, flat spots or repeated break-offs</option></select></label></div><div class="line-care-result" id="lineCareResult" aria-live="polite">'+lineCareEstimate('braid',4,'mixed','good')+'</div></div><div class="care-card-grid"><article class="care-card"><h3>Braid / PE</h3><ul><li>Check separated fibres, fuzz, flat spots, cuts and abrasion near the working end.</li><li>Colour fading alone is not a reliable reason to replace braid.</li><li>Retie after contact with rocks, shells, coral, concrete or hard snags.</li><li>Reverse or replace when the working section is worn or too little sound line remains.</li></ul></article><article class="care-card"><h3>Nylon / mono</h3><ul><li>Check severe coils, cloudy or brittle patches, nicks and weak spots.</li><li>UV, heat and long storage can age nylon even when unused.</li><li>Replace after repeated unexplained break-offs or poor handling.</li></ul></article><article class="care-card"><h3>Fluorocarbon</h3><ul><li>Feel leader material gently for roughness; replace any nicked or kinked section.</li><li>Retie leaders regularly around rocky or abrasive structure.</li><li>Do not keep damaged leader simply because fluorocarbon absorbs less water.</li></ul></article><article class="care-card"><h3>Copolymer and fly line</h3><ul><li>Check the label because blends differ in stretch, memory and UV resistance.</li><li>Inspect guides and knots as well as the spool.</li><li>For fly lines, look for coating cracks, peeling or exposed core.</li></ul></article></div><p class="guide-tip"><b>Replace before fishing:</b> deep cuts, crushed or flat sections, widespread fraying, cracked fly-line coating or repeated break-offs.</p></section><section class="care-library"><h2>Rod care and when to replace parts</h2><p class="muted">Rods have no universal replacement schedule. A well-cared-for rod can last for years; structural condition matters more than age.</p><div class="care-card-grid"><article class="care-card"><h3>After every trip</h3><ol><li>Wipe salt, sand and dirt from blank, guides, reel seat and handle with a soft damp cloth; rinse gently when appropriate.</li><li>Dry fully before storing in a sleeve or case.</li><li>Check guide inserts for chips. Gently pass cotton wool through each ring; snagged fibres can reveal a sharp crack.</li><li>Check reel-seat threads, locking rings, ferrules and handle for looseness.</li></ol></article><article class="care-card"><h3>Warning signs</h3><ul><li><b>Crack, split or exposed fibres in the blank:</b> stop using it and have it assessed.</li><li><b>Chipped or grooved guide insert:</b> replace the guide or tip-top; it can cut line.</li><li><b>Loose guide frame or lifting wrap:</b> repair before fishing if it moves or has sharp edges.</li><li><b>Cracked or distorted ferrule:</b> stop and get it checked; do not force sections together.</li><li><b>Slipping reel seat or separating handle:</b> repair before casting.</li></ul></article><article class="care-card"><h3>Storage and transport</h3><ul><li>Store dry, away from direct sun and hot vehicles.</li><li>Support rods without a tight bend; do not lean heavy tackle on the blank.</li><li>Use a rod sleeve or tube and protect the tip and guides.</li><li>Do not lift fish with a rod unless it is specifically rated for that use.</li></ul></article><article class="care-card"><h3>Repair or replace?</h3><ul><li>A damaged tip-top or guide can often be replaced without replacing the whole rod.</li><li>Minor handle or reel-seat problems may be repairable by a rod builder.</li><li>A cracked blank, crushed section or major structural split usually means retire the rod.</li><li>After a hard impact or unexplained failure, inspect closely before casting again.</li></ul></article></div><p class="guide-tip"><b>Safety rule:</b> Never fish with a visibly cracked blank, sharp broken guide or loose reel seat. A damaged rod can fail suddenly.</p></section>';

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
    // For today, only score hours that have not started yet. Do not advertise a partly elapsed session as a future best time.
    const scoreable = key === dayKey(Date.now()) ? hours.filter(h => h.t > Date.now()) : hours;
    const allHours = Z.scoreHours(hours, { periods, sun, height });
    const scored = allHours.filter(h => scoreable.some(x => x.t === h.t));
    const windows = Z.bestWindows(scored, 3, Date.now());
    const exts = md.exts.map(e => ({ ...e, t: e.t + off * 60e3 })).filter(e => e.t >= start && e.t < end);
    return { start, end, hours: scored, allHours, periods, sun, windows, exts, height, score: Z.dayScore(windows, scored) };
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
      const px = x(e.t), nowX = x(now);
      const nearNow = now >= d.start && now < d.end && Math.abs(px - nowX) < 48;
      const preferredX = nearNow ? (px > W / 2 ? px - 42 : px + 42) : px;
      const tx = Math.max(36, Math.min(W - 36, preferredX));
      const ty = e.type === 'high' ? y(e.h) - 11 : y(e.h) + 20;
      const label = clock(e.t);
      s += `<circle cx="${px}" cy="${y(e.h)}" r="4" fill="var(--water)"/><rect x="${tx - 34}" y="${ty - 14}" width="68" height="19" rx="8" fill="var(--raise)" stroke="var(--line)" stroke-width=".7"/><text x="${tx}" y="${ty}" text-anchor="middle">${label}</text>`;
    }
    if (now >= d.start && now < d.end && nh != null) s += `<line x1="${x(now)}" x2="${x(now)}" y1="14" y2="194" stroke="var(--buoy)" stroke-width="2"/><circle cx="${x(now)}" cy="${y(nh)}" r="7" fill="var(--buoy)" stroke="var(--raise)" stroke-width="2"/>`;
    for (let i = 0; i <= 4; i++) s += `<text x="${Math.max(2, Math.min(W - 2, i * W / 4))}" y="214" text-anchor="${i === 0 ? 'start' : i === 4 ? 'end' : 'middle'}">${['12 am', '6 am', '12 pm', '6 pm', '12 am'][i]}</text>`;
    return s + '</svg>';
  }

  function skeletonCard(title, type = "lines", layout = "", extra = "") {
    const body = type === "score" ? '<div class="sk-score"><i></i><div><i></i><i></i></div></div><div class="sk-line w70"></div><div class="sk-line w45"></div>' :
      type === "chart" ? '<div class="sk-chart"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="sk-line w85"></div>' :
      type === "map" ? '<div class="sk-line w90"></div><div class="sk-line w70"></div><div class="sk-map-actions"><i></i><i></i></div><div class="sk-map-note"></div>' :
      type === "form" ? '<div class="sk-rig-fields"><i></i><b></b><i></i><b></b><i></i><b></b><i></i><b></b></div><div class="sk-line w90"></div><div class="sk-line w65"></div>' :
      type === "weather" ? '<div class="sk-table sk-weather-table">' + Array.from({length:5},()=>'<div class="sk-table-row">' + Array.from({length:7},()=>'<i></i>').join('') + '</div>').join('') + '</div>' :
      type === "outlook" ? '<div class="sk-table sk-outlook-table">' + Array.from({length:6},()=>'<div class="sk-table-row"><i></i><i></i><i></i></div>').join('') + '</div>' :
      '<div class="sk-line w90"></div><div class="sk-line w70"></div><div class="sk-line w45"></div>';
    const chartLayout = type === "chart" ? (layout === "compact" ? "sk-chart-compact" : "sk-wide") : "";
    return '<section class="sk-card ' + chartLayout + ' ' + layout + '" aria-hidden="true"><div class="sk-heading">' + title + '</div>' + body + extra + '</section>';
  }
  function forecastSkeleton() {
    const note = '<section class="sk-note" aria-hidden="true"><span class="sk-note-label">ANGLER’S NOTE</span><i class="sk-note-line"></i><i class="sk-note-line short"></i></section>';
    const warning = '<div class="sk-warning" aria-hidden="true"><i></i><i></i></div>';
    const emergency = '<section class="sk-emergency" aria-hidden="true"><div class="sk-emergency-label"></div><div class="sk-emergency-title"></div><div class="sk-emergency-copy"></div><div class="sk-emergency-copy short"></div><div class="sk-emergency-button"></div><div class="sk-emergency-copy short"></div></section>';
    return note + '<p class="sr-only" role="status">Loading Angler’s Note, fishing dates, forecast, tide, fishing windows, weather, map and emergency information.</p><div class="sk-days" aria-hidden="true">' + Array.from({length:6},()=>"<i></i>").join("") + '</div>' + warning + skeletonCard("Fishing outlook","score") + skeletonCard("Tide","chart","",'<div class="sk-intelligence"><div class="sk-intel-heading"></div><i></i><i></i><i></i></div>') + skeletonCard("What to tie on","form") + skeletonCard("Activity by hour","chart","compact") + skeletonCard("Fishing spot map","map","sk-half") + skeletonCard("Hourly weather","weather","sk-half") + skeletonCard("Next days","outlook","sk-full") + emergency;
  }
  function tripsSkeleton() { return '<p class="sr-only" role="status">Loading your fishing journal and personal insights.</p>' + skeletonCard("Trip log") + skeletonCard("Patterns from your trips","chart") + skeletonCard("Recent trips"); }
  function forecastView() {
    const emergencyHelp = '<section class="emergency-panel" aria-label="Emergency help"><div><span class="emergency-eyebrow">PHILIPPINES · EMERGENCY HOTLINE</span><h2>Need urgent help on the water?</h2><p>If someone is in immediate danger, call the nationwide emergency hotline. Give your location, nearest landmark and what happened.</p></div><a class="emergency-call" href="tel:911" aria-label="Call Philippine emergency hotline 911">Call 911</a><small>Use 911 for genuine emergencies only. Mobile signal and responder availability may vary. Do not put yourself in danger attempting a rescue.</small></section>';
    if (!data) return loadingForecast ? forecastSkeleton() : `<section><p role="status">${esc(msg)}</p>${msg.startsWith('Could') ? '<button class="primary" data-act="retry">Retry</button>' : ''}</section>${emergencyHelp}`;
    const md = model(), today = dayKey(Date.now());
    const keys = [...new Set(md.hours.map(h => dayKey(h.t)))].filter(k => {
      const t = md.hours.find(h => dayKey(h.t) === k).t; return k === today || t > Date.now();
    }).slice(0, 7);
    if (!keys.length) return '<section><p>The saved forecast is out of date. Connect to the internet and tap Retry.</p><button class="primary" data-act="retry">Retry</button></section>'+emergencyHelp;
    dayIx = Math.min(dayIx, keys.length - 1);
    const d = dayData(md, keys[dayIx]), off = offset(), moon = Z.moonInfo(d.start + 12 * Z.HOUR);
    const isToday = keys[dayIx] === today;
    const allDayHours = md.hours.filter(h => dayKey(h.t) === keys[dayIx]);
    const ref = isToday ? allDayHours.filter(h => h.t <= Date.now()).pop() || allDayHours[0]
                        : d.hours.find(h => h.t === (d.windows[0] || {}).start) || allDayHours[12] || allDayHours[0];
    const stg = md.hasTide ? Z.stage(md.exts, ref.t + Z.HOUR / 2, off) : null;
    const gearCheckReady = Number.isFinite(+gear.rodMax) && +gear.rodMax > 0 && gear.lureG !== '' && Number.isFinite(+gear.lureG) && +gear.lureG >= 0;
    const sunrise = d.sun[0], sunset = d.sun[1];
    const night = !sunrise || !sunset || ref.t < sunrise || ref.t > sunset;
    const lowLight = night || (sunrise && ref.t < sunrise + 60 * 60e3) || (sunset && ref.t > sunset - 60 * 60e3);
    const tip = Z.lureGuide({ depth, wind: ref.wind, gust: ref.gust, moving: stg === 'rising' || stg === 'falling', rodMax: gearCheckReady ? +gear.rodMax : Infinity, lureG: gearCheckReady ? +gear.lureG : 0, night, lowLight, rain: ref.rain >= 45, wave: ref.wave, waterType, code: ref.code, spot: fishingSpot });
    const spotKey = Z.spotFor(fishingSpot, waterType);
    const depthNow = depth === 'vdeep' && !tip.place.craft ? 'deep' : depth;
    const far = data.model && md.hasTide ? Z.km(place, data.model) : 0;
    let out = msg ? `<p class="warn" role="status">${esc(msg)}</p>` : '';
    const encouragements = [
      'No catch today? You still learned something about the water. The next cast is a fresh chance.',
      'A quiet session is not a wasted session. Notice the wind, current and structure — that knowledge stays with you.',
      'Every angler loses a lure sometimes. Learn from the snag, retie carefully and keep fishing safely.',
      'Small improvements add up. Today, aim for one better cast, one better knot or one new thing learned.',
      'The fish do not owe us a bite. Respect the water, enjoy the session and celebrate the little wins.'
    ];
    const now = new Date(), encouragementIndex = (now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate()) % encouragements.length;
    out += '<section class="angler-encouragement"><span>ANGLER’S NOTE</span><p>“' + encouragements[encouragementIndex] + '”</p></section>';
    out += `<div class="days">${keys.map((k, i) => { const t = md.hours.find(h => dayKey(h.t) === k).t; return `<button data-day="${i}" aria-pressed="${i === dayIx}">${k === today ? 'Today' : fmt(t, { weekday: 'short' })}<span>${fmt(t, { month: 'short', day: 'numeric' })}</span></button>`; }).join('')}</div>`;
    const warningHours = d.hours.filter(h => h.storm || h.gust >= 40 || (Number.isFinite(h.wave) && h.wave >= 2.5));
    if (warningHours.length) {
      const peak = d.hours.reduce((best, h) => !best || h.gust > best.gust ? h : best, null);
      const wavePeak = d.hours.filter(h => Number.isFinite(h.wave)).reduce((best, h) => !best || h.wave > best.wave ? h : best, null);
      const times = warningHours.slice(0, 4).map(h => clock(h.t)).join(', ');
      const waveText = wavePeak && wavePeak.wave >= 2.5 ? ` Significant waves: up to ${wavePeak.wave.toFixed(1)} m around ${clock(wavePeak.t)}.` : '';
      out += `<p class="warn"><b>Rough conditions this day.</b> Forecast warning hours include ${times}${warningHours.length > 4 ? ' and more' : ''}. Peak wind gusts are around ${clock(peak.t)} (${Math.round(peak.gust)} km/h).${waveText} Check PAGASA marine forecasts before you go.</p>`;
    }
    out += `<section class="panel-score"><div class="score"><span class="num">${d.score}</span><div><strong>${Z.verdict(d.score)}</strong><div class="muted">Planning score out of 100, not a chance of catching</div></div></div>
      <ul class="windows">${d.windows.map(w => `<li data-window-start="${w.start}" data-window-end="${w.end}"><span>${clock(w.start)} to ${clock(w.end)}</span><span>${w.score}</span></li>`).join('') || '<li>No safe window this day.</li>'}</ul></section>`;
    out += '<section class="panel-tide"><h2>Tide</h2>';
    if (md.hasTide) {
      out += tideSvg(d) + `<div class="tides">${d.exts.map(e => `<div><b>${e.type === 'high' ? 'High' : 'Low'} ${clock(e.t)}</b><span class="muted">${e.h.toFixed(2)} m</span></div>`).join('')}</div>
        <p class="muted">${off ? `Adjusted ${Math.abs(off)} min ${off > 0 ? 'later' : 'earlier'} from your ${obs().length} observation${obs().length > 1 ? 's' : ''}.` : 'Model estimate, not yet checked at this spot.'} Model point is ${far.toFixed(1)} km away. Heights are relative to average sea level. Yellow marks the best windows.</p>
        <h3>Check it where you stand</h3><p class="muted">When the water stops rising or falling, record it here.</p>
        <div class="row"><label>Time it turned<input type="datetime-local" id="obsTime" value="${localInput(Date.now())}"></label></div>
        <div class="row"><button data-obs="high">It was high tide</button><button data-obs="low">It was low tide</button></div>
        ${obs().length ? '<button data-act="undoObs">Remove last observation</button>' : ''}<p id="obsMsg" class="muted" role="status"></p>`;
    } else out += '<p>No tide data here. This looks inland or the tide service did not answer. Weather and moon times still work.</p>';

    const hourLocal = new Date(ref.t).getHours();
    const dawn = sunrise && Math.abs(ref.t - sunrise) <= 90 * 60e3;
    const dusk = sunset && Math.abs(ref.t - sunset) <= 90 * 60e3;
    const midday = hourLocal >= 10 && hourLocal <= 15 && !dawn && !dusk;
    const lowLightNow = night || dawn || dusk || (ref.code >= 2 && ref.code <= 3);
    const habitatAdvice = [];
    if (midday) habitatAdvice.push('Bright overhead sun: start with shade and cover rather than repeatedly casting into open, sunlit shallows. Check rock ledges, overhangs, mangrove edges, pier or dock shadows, deeper drop-offs and the shaded side of structure. Fish may still move out to feed, so watch for bait activity.');
    else if (dawn || dusk) habitatAdvice.push('Low-light feeding window: search shallow edges, points, reef or weed edges and the mouths of channels. Watch for baitfish dimpling, birds working or surface disturbances before choosing a topwater lure.');
    else if (night) habitatAdvice.push('After dark: focus on safe, familiar shorelines, lit edges where small bait gathers, current seams and structure. Use a controlled retrieve and a lure fish can locate by silhouette or vibration. Avoid unfamiliar slippery rocks and boat channels.');
    else habitatAdvice.push('Daylight search: work transitions rather than featureless water — the edge of a weed or reef line, a channel, a drop-off, a point, a current seam or the boundary between clear and discoloured water.');
    const spotAdvice = {
      rocks:'Rocky shore: target the edge of white water, pockets between rocks and the downstream/current-sheltered side of a boulder. Keep casts parallel to the edge as well as outward. Do not stand on wet or wave-washed rock.',
      shore:'Open shore: look for troughs, sandbar cuts, channel edges, darker depth changes and small points. Fan-cast different distances; retrieve parallel to the shoreline to keep the lure in the strike zone longer.',
      island:'Island or reef flat: work sandy gaps, reef edges and channels where water moves across the flat. Do not cast or walk over live coral, and leave before the tide cuts off your safe return.',
      pier:'Pier or wharf: try beside pilings, shadow lines, current-facing corners and the drop-off at the end. Check access rules and keep clear of boats, ropes and working areas.',
      river:'River: look behind rocks, below riffles, in eddies, deep bends and along undercut banks. Fish often hold where they can rest out of the strongest flow and intercept food drifting past. Never enter fast or rising water.',
      lake:'Lake or pond: search weed edges, fallen timber, points, drop-offs and shaded banks. If a gentle wind pushes toward a safe bank, check that windward edge for drifting food and baitfish.',
      kayak:'Kayak or paddle boat: look for drop-offs, current seams and reef edges, but only launch in conditions within your craft and skill limits. Wear a properly fitted life vest.',
      boat:'Boat: check reef edges, drop-offs, current lines and bait marks where available. Drift or troll only when conditions, vessel and operator are suitable; keep life jackets accessible.',
      offshore:'Open water: fish structure, drop-offs and visible bait schools only with an experienced operator, suitable safety equipment and a safe marine forecast.'
    };
    if (spotAdvice[spotKey]) habitatAdvice.push(spotAdvice[spotKey]);
    if (stg === 'rising') habitatAdvice.push('Tide is rising: check flooded edges, shallow channels, creek or river mouths and points where incoming water carries small prey. Start on the edge of the current, not in the fastest flow.');
    else if (stg === 'falling') habitatAdvice.push('Tide is falling: inspect drains, creek mouths, channel edges and drop-offs where water leaves a flat. Fish the safe side of the flow and watch for stronger currents as water drains.');
    else if (stg === 'turning') habitatAdvice.push('Tide is near a turning point: current may ease around the predicted high or low. Fish nearby structure and bait-holding edges, then watch for the next movement rather than assuming the slack period guarantees a bite.');
    else if (!md.hasTide) habitatAdvice.push('No reliable local tide stage is available for this selected area. Use visible current, water movement and safe shoreline observations instead of guessing the tide.');
    if (ref.wind >= 10 && ref.wind < 25) habitatAdvice.push('Moderate wind: observe which safe shoreline the wind is pushing toward. A manageable breeze can concentrate drifting food and bait near that edge; try a slightly heavier lure only if it remains inside your rod rating.');
    if (ref.wind >= 25 || ref.gust >= 40) habitatAdvice.push('Wind is strong or gusty: casting accuracy and line control may suffer. Choose a genuinely sheltered, safe location or postpone. Do not fish exposed rocks or launch a small craft just to reach a spot.');
    if (ref.rain >= 50 || ref.code >= 51 && ref.code <= 82) habitatAdvice.push('Rain or showers are forecast: cloud cover can reduce light and make fish roam, but rain alone does not mean fish will bite. If water turns muddy, try the clearer edge of the plume and a lure with a visible profile or vibration. Leave immediately for thunder, lightning, flash-flood risk or rapidly rising water.');
    if (ref.code >= 95) habitatAdvice.push('Thunderstorm signal: stop fishing and move to a substantial safe shelter. Do not remain on an exposed shore, pier, boat or under an isolated tree.');
    if (Number.isFinite(ref.wave) && ref.wave >= 1.5) habitatAdvice.push('Waves are elevated: avoid wave-washed rocks, reef flats and exposed edges. Follow official marine warnings; the app cannot determine whether a particular ledge is safe.');
    const actionOrder = tip.rough || ref.code >= 95 ? 'Safety first — do not fish this exposed location in these conditions.' : stg === 'rising' ? 'First move: test the edge of a channel or point as the water rises.' : stg === 'falling' ? 'First move: test a drain, channel edge or drop-off as water falls.' : midday ? 'First move: target a shaded edge or deeper transition, then change depth if you get no response.' : dawn || dusk ? 'First move: search a shallow edge or point and watch for visible bait activity.' : 'First move: fan-cast around the nearest cover, depth change or current seam.';
    const intelligenceCard = '<section class="panel-intel"><div class="intel-heading"><div><span class="intel-eyebrow">LIVE FISHING INTELLIGENCE</span><h2>Where to look & what to try</h2><p class="muted">Based on '+(isToday?'the current forecast hour':'the selected day’s suggested hour')+' · '+esc(clock(ref.t))+'</p></div><span class="intel-context">'+(stg ? stg[0].toUpperCase()+stg.slice(1)+' tide' : 'Weather & light')+'</span></div><p class="tip"><b>'+esc(actionOrder)+'</b></p><ul class="intel-advice">'+habitatAdvice.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p class="intel-disclaimer">These are habitat and presentation clues, not a prediction that fish are present. Species, season, water temperature, salinity, oxygen, local regulations and actual underwater structure matter. The forecast does not measure fish or current speed.</p></section>';
    out += intelligenceCard;
    out += `</section><section class="panel-rig"><h2>What to tie on</h2>
      <label>Fishing water<select id="waterType"><option value="saltwater"${waterType === 'saltwater' ? ' selected' : ''}>Saltwater / coast</option><option value="freshwater"${waterType === 'freshwater' ? ' selected' : ''}>Freshwater / river</option></select></label>
      <label>Where you fish from<select id="fishingSpot">${Object.entries(Z.FISHING_SPOTS).filter(([, v]) => v.water === waterType).map(([k, v]) => `<option value="${k}"${k === spotKey ? ' selected' : ''}>${v.name}</option>`).join('')}</select></label>
      <label>Water depth<select id="depth"><option value=""${depthNow ? '' : ' selected'} disabled>Choose depth</option>${[['shallow', 'Under 2 m'], ['mid', '2 to 5 m'], ['deep', tip.place.craft ? '5 to 20 m' : 'Over 5 m'], ...(tip.place.craft ? [['vdeep', 'Over 20 m']] : [])].map(([v, n]) => `<option value="${v}"${v === depthNow ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Water clarity<select id="clarity"><option value="">Not sure</option>${[['clear', 'Clear'], ['stained', 'Slightly murky'], ['muddy', 'Muddy']].map(([v, n]) => `<option value="${v}"${v === clarity ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <p class="tip"><b>${esc(tip.title)}</b><br>${esc(tip.rig)}</p>
      <p>${esc(tip.reason)}</p>
      <p class="muted">For ${isToday ? 'now' : clock(ref.t)}: ${tip.why.join(', ')}, wind ${Math.round(ref.wind)} km/h, gusts ${Math.round(ref.gust)} km/h${ref.rain >= 45 ? ', rain likely' : ''}${waterType !== 'freshwater' && Number.isFinite(ref.wave) ? ', waves ' + ref.wave.toFixed(1) + ' m' : ''}.</p>
      ${tip.rough ? '' : `<p class="muted"><b>Other options:</b> ${tip.alternatives.map(esc).join(' · ')}</p>
      <h3>Ways to fish here</h3><ul class="spot-methods">${tip.place.methods.map(m => `<li>${esc(m)}</li>`).join('')}</ul>`}
      ${!tip.rough && CLARITY[clarity] ? `<p>${CLARITY[clarity]}</p>` : ''}
      ${!tip.rough && waterType !== 'freshwater' && stg ? `<p>${tideTip(stg)}</p>` : ''}
      <p class="muted">${esc(tip.place.note)}</p>
      ${tip.jig && !tip.rough && !tip.heavy ? `<p class="muted">If using a paddle-tail soft bait: try a ${tip.jig} g jig head; estimated combined weight with your typical soft bait is ${tip.total} g.</p>` : ''}
      ${tip.rough || tip.heavy ? '' : gearCheckReady ? `<p class="muted">Your rod: ${esc(gear.rod || 'Not specified')}, rated up to ${esc(gear.rodMax)} g. ${tip.capped ? 'Suggested jig weight reduced to stay within your rod rating.' : ''}</p>` : '<p class="muted">Add your rod maximum lure weight and typical lure weight in Gear to enable setup compatibility checks.</p>'}
      ${gearCheckReady && tip.over && !tip.rough && !tip.heavy ? '<p class="warn">The estimated jig and soft bait weight is above your rod rating. Choose a lighter setup or review your rod rating.</p>' : ''}
      ${tip.rough ? '<p class="warn">These limits are a cautious guide. Check official marine advisories, and when in doubt do not go.</p>' : tip.windy ? '<p class="warn">Strong wind can make casting difficult. Reassess your position and avoid exposed rocks or boats.</p>' : ''}
      <details class="live-bait"><summary>Optional live-bait ideas for this water type</summary><ul>${tip.bait.map(b => `<li><b>${esc(b.name)}</b><span>${esc(b.tip)}</span></li>`).join('')}</ul><p class="muted">Use only legal bait species and locally permitted collection methods. Keep bait alive in suitable water and handle hooks carefully.</p></details>
      <details class="live-bait prepared-bait"><summary>Other bait-and-wait options (no live bait needed)</summary><p>Try a small piece on a suitable hook and keep the rig simple. What works depends on the fish species, water and local rules.</p>${waterType === 'freshwater' ? `<ul><li><b>Bread or dough:</b> pinch a firm pea-sized piece around the hook; useful to test where fish feed near the surface or bottom.</li><li><b>Sweet corn:</b> try one or two kernels on a small hook where permitted.</li><li><b>Hot dog:</b> cut a small cube and secure it firmly; it can soften or slide off during a cast.</li><li><b>Chicken:</b> use a small plain piece of raw or cooked chicken, secured well. Avoid seasoned, salted or spoiled meat.</li></ul>` : `<ul><li><b>Squid:</b> cut a narrow strip and hook it through the firmer end so it stays on during the cast.</li><li><b>Shrimp:</b> use a small piece of fresh or thawed market-bought shrimp; hook through a firm section.</li><li><b>Fish strips:</b> use a fresh, legal bait fish piece and secure the skin or firmer flesh to the hook.</li><li><b>Chicken:</b> a small plain piece of raw or cooked chicken can be tested; keep it cold before use and secure it well.</li><li><b>Hot dog:</b> a small cube may work as an experiment, but it is soft and can fall off on a hard cast.</li></ul>`}<p class="muted">Begin with small portions, avoid marinades and strong seasonings, keep raw meat chilled and separate from food, wash hands and tools after handling, and take unused bait and packaging home. Never assume a bait is legal for every location or species.</p></details>
      <p class="muted">These are condition-based starting suggestions, not guaranteed catches. Fish activity, local species and water clarity can change the best choice.</p>
    </section>`;
    out += `<section class="panel-activity"><h2>Activity by hour</h2><div class="bars">${d.allHours.map(h => `<i class="${h.rough ? 'bad' : h.score >= 55 ? 'hi' : ''}${isToday && h.t + Z.HOUR <= Date.now() ? ' past' : ''}" style="height:${h.score}%" title="${clock(h.t)}: ${h.score}"></i>`).join('')}</div><div class="axis"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>
      <h3>Moon and sun</h3><p>${moon.name}, ${moon.lit}% lit. Sunrise ${d.sun[0] ? clock(d.sun[0]) : 'none'}, sunset ${d.sun[1] ? clock(d.sun[1]) : 'none'}.</p>
      <table>${d.periods.map(p => `<tr><th>${p.kind === 'major' ? 'Major' : 'Minor'}</th><td>${clock(p.start)} to ${clock(p.end)}</td><td>${p.why}</td></tr>`).join('')}</table></section>`;
    out += '<section class="panel-map"><h2>Fishing spot map</h2><p class="muted">Explore the selected area, then tap the map to choose a more precise fishing location. Your exact spot stays saved on this device.</p><div class="map-actions"><button class="primary" data-act="map">Open interactive map</button><button data-act="loc">Change area</button></div><div class="map-preview-note"><span>Map centered on ' + esc(place.name) + '</span></div></section>';
    out += `<section class="panel-weather"><h2>Hourly weather</h2><div class="scroll"><table><tr><th>Time</th><th>Sky</th><th>Temp</th><th>Rain</th><th>Wind km/h</th><th>Gust</th><th>Wave</th></tr>${d.hours.filter(h => !isToday || h.t + Z.HOUR > Date.now()).map(h => `<tr><td>${fmt(h.t, { hour: 'numeric' })}</td><td>${sky(h.code)}</td><td>${Math.round(h.temp)}°</td><td>${h.rain ?? '–'}%</td><td>${Math.round(h.wind)} ${compass(h.dir)}</td><td>${Math.round(h.gust)}</td><td>${h.wave == null ? '–' : h.wave.toFixed(1) + ' m'}</td></tr>`).join('')}</table></div></section>`;
    out += `<section class="panel-outlook"><h2>Next days</h2><table>${keys.map((k, i) => { const x = dayData(md, k); return `<tr><th>${i === 0 && k === today ? 'Today' : fmt(x.start, { weekday: 'short', day: 'numeric' })}</th><td>${x.score} ${Z.verdict(x.score)}</td><td>${x.windows[0] ? 'Best ' + clock(x.windows[0].start) : 'No safe window'}</td></tr>`; }).join('')}</table></section>`;
    out += emergencyHelp;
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
      <form id="tripForm"><div class="row"><label>When<input type="datetime-local" name="when" required value="${localInput(Date.now())}"></label><label>Fish caught<input type="number" name="count" min="0" max="999" step="1" placeholder="e.g. 0" required></label></div>
      <div class="row"><label>Fishing method<select name="method" required><option value="" selected disabled>Choose method</option><option value="spinning">Spinning</option><option value="baitcasting">Baitcasting</option><option value="other">Other</option></select></label><label>Approach<select name="approach" required><option value="" selected disabled>Choose approach</option><option value="lure">Lure fishing</option><option value="bait-and-wait">Bait and wait</option><option value="other">Other</option></select></label></div>
      <p class="muted trip-species-note">Not sure of the species? Enter “Unknown” and attach a catch photo. You can update the identification later. Photos stay in your trip journal unless you choose to share them.</p>
      <div class="row"><label>Species<input name="species" maxlength="60" placeholder="e.g. Unknown, tilapia, or trevally"></label><label>Lure or bait<input name="lure" maxlength="60" placeholder="Name or type"></label></div>
      <label>Notes<textarea name="notes" rows="2" maxlength="500" placeholder="Retrieve, rig, depth, structure, what changed…"></textarea></label>
      <details class="trip-more"><summary>More details (optional)</summary><div class="row"><label>Hours fished<input type="number" name="hours" min="0.25" max="72" step="0.25" inputmode="decimal"></label><label>Kept or released<select name="kept"><option value="">Not set</option><option value="released">Released</option><option value="kept">Kept</option><option value="both">Some of each</option></select></label></div>
      <div class="row"><label>Biggest fish length (cm)<input type="number" name="lengthCm" min="1" max="500" step="0.5" inputmode="decimal"></label><label>Biggest fish weight (kg)<input type="number" name="weightKg" min="0.01" max="1000" step="0.01" inputmode="decimal"></label></div>
      <div class="row"><label>Lure colour<input name="color" maxlength="40"></label><label>Water clarity<select name="clarity"><option value="">Not set</option><option value="clear">Clear</option><option value="stained">Slightly murky</option><option value="muddy">Muddy</option></select></label></div></details><label>Photo (optional)<input type="file" name="photo" accept="image/*"></label>
      <button class="primary" type="submit">Save trip</button><p id="tripMsg" class="muted" role="status"></p></form></section>
      <section class="intelligence"><h2>Patterns from your trips</h2>${conditionsNote}${p.n ? '<div class="intel-summary"><div><b>' + p.successRate + '%</b><span>sessions with fish</span></div><div><b>' + p.zero + '</b><span>zero-catch sessions</span></div><div><b>' + p.averageFish + '</b><span>fish per session</span></div>' + (p.perHour != null ? '<div><b>' + p.perHour + '</b><span>fish per hour (' + p.timedTrips + ' timed)</span></div>' : '') + '</div>' : ''}<p class="muted">These are patterns in your own logged sessions, not proof that a condition or lure caused a catch. Groups with fewer than two trips are hidden; small samples can be misleading.</p>
      ${p.n < 3 ? `<p>Log ${3 - p.n} more trips with saved forecast conditions to build your first comparisons.</p>` : `<div class="insight-grid">${insight('Tide stage', p.tide)}${insight('Water depth', p.depth)}${insight('Wind', p.wind)}${insight('Moon phase', p.moon)}${insight('Weather', p.weather)}${insight('Water clarity', p.clarity)}${insight('Fishing approach', p.approach)}${insight('Method', p.method)}${insight('Lure or bait', p.lure)}${insight('Saved spot', p.spot)}</div><h3>Worth comparing</h3>${p.comparisons.length ? '<ul class="compare-list">' + p.comparisons.map(x => '<li><b>' + esc(x.dimension) + ' · ' + esc(x.key) + '</b><span>' + x.rate + '% sessions with fish from ' + x.trips + ' trips · ' + esc(x.evidence) + '</span></li>').join('') + '</ul>' : '<p class="muted">Comparisons with both catch and zero-catch sessions appear as your journal grows. Each group needs at least three trips.</p>'}`}</section>
      <section><h2>Trips</h2>${trips.length ? `<ul class="list">${trips.map(t => `<li>${/^data:image\/jpeg;base64,/.test(t.photo || '') ? `<img src="${esc(t.photo)}" alt="Catch photo">` : ''}<div><b>${t.count} fish${t.species ? ', ' + esc(t.species) : ''}</b><div class="muted">${esc(t.spot)}, ${new Date(t.t).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</div><div class="muted">${[t.method, t.approach, t.lure, t.color, +t.hours > 0 && t.hours + ' h', +t.lengthCm > 0 && t.lengthCm + ' cm', +t.weightKg > 0 && t.weightKg + ' kg', t.kept && (t.kept === 'both' ? 'some released' : t.kept), t.clarity && t.clarity + ' water', t.cond && t.cond.stage && t.cond.stage + ' tide', !t.cond && 'no conditions saved', t.notes].filter(Boolean).map(esc).join(', ')}</div></div><button data-del="${esc(t.id)}">Delete</button></li>`).join('')}</ul>` : '<p>No trips yet. Save your first one above.</p>'}</section>`;
  }
  const shrink = file => new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    const fail = message => { URL.revokeObjectURL(url); rej(new Error(message)); };
    img.onload = () => {
      // Reject pathological dimensions before allocating a canvas; this also protects community uploads.
      if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth > 12000 || img.naturalHeight > 12000 || img.naturalWidth * img.naturalHeight > 40000000) return fail('image dimensions');
      const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const context = c.getContext('2d', { alpha: false });
      if (!context) return fail('image processing');
      context.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.75)); // Canvas re-encoding strips EXIF/GPS metadata.
    };
    img.onerror = () => fail('image');
    img.src = url;
  });

  /* ---------- gear and about ---------- */
  const gearView = () => {
    const reelTypes = [
      ['spinning','Spinning reel'],['baitcasting','Baitcasting reel'],
      ['conventional','Conventional / overhead reel'],['spincast','Spincast reel'],
      ['fly','Fly fishing reel'],['centerpin','Centerpin / float reel'],
      ['handline','Handline / hand spool (no rod)'],['other','Other']
    ];
    const selected = gear.reelType || 'spinning';
    const profiles = {
      spinning: { title:'Spinning reel specifications', intro:'Open-face reel mounted below the rod. Add the reel, rod and line details you know.', fields:[
        {name:'reel',label:'Reel size',placeholder:'e.g. 2500, 3000, 4000'},
        {name:'gearRatio',label:'Gear ratio',placeholder:'e.g. 5.2:1'},
        {name:'maxDrag',label:'Maximum drag (kg)',type:'number',placeholder:'e.g. 10'},
        {name:'retrieve',label:'Retrieve hand',options:['Right','Left','Interchangeable']},
        {name:'rod',label:'Rod power',options:['UL','L','ML','M','MH','H','XH']},
        {name:'rodLength',label:'Rod length',placeholder:'e.g. 7 ft / 2.1 m'},
        {name:'rodMax',label:'Rod lure rating',unit:'(g)',help:'The maximum total lure weight printed on your rod, in grams (g).',type:'number',placeholder:'e.g. 18'},
        {name:'lureG',label:'Soft-bait weight',unit:'(g)',help:'Typical soft-bait weight in grams (g). Add the jig-head weight too when checking the full casting weight.',type:'number',placeholder:'e.g. 3'},
        {name:'line',label:'Main line',placeholder:'e.g. PE 0.8'},
        {name:'leader',label:'Leader',placeholder:'e.g. 20 lb fluorocarbon'}
      ]},
      baitcasting: { title:'Baitcasting reel specifications', intro:'Low-profile or round casting reel mounted above the rod. Casting rod and reel details are shown below.', fields:[
        {name:'reelProfile',label:'Baitcaster style',options:['Low-profile','Round']},
        {name:'gearRatio',label:'Gear ratio',placeholder:'e.g. 7.2:1'},
        {name:'maxDrag',label:'Maximum drag (kg)',type:'number',placeholder:'e.g. 8'},
        {name:'retrieve',label:'Retrieve hand',options:['Right','Left']},
        {name:'rod',label:'Casting rod power',options:['UL','L','ML','M','MH','H','XH']},
        {name:'rodLength',label:'Casting rod length',placeholder:'e.g. 6 ft 6 in / 1.98 m'},
        {name:'rodMax',label:'Max rod lure weight',unit:'(g)',type:'number',placeholder:'e.g. 30'},
        {name:'lureG',label:'Typical lure weight',unit:'(g)',type:'number',placeholder:'e.g. 10'},
        {name:'line',label:'Main line',placeholder:'e.g. 20 lb braid'},
        {name:'leader',label:'Leader',placeholder:'e.g. 16 lb fluorocarbon'}
      ]},
      conventional: { title:'Conventional / overhead reel specifications', intro:'For boat, trolling and heavier-duty overhead setups.', fields:[
        {name:'reel',label:'Reel size / model',placeholder:'e.g. 20, 30 or model name'},
        {name:'gearRatio',label:'Gear ratio',placeholder:'e.g. 4.8:1'},
        {name:'maxDrag',label:'Maximum drag (kg)',type:'number',placeholder:'e.g. 15'},
        {name:'lineCapacity',label:'Line capacity',placeholder:'e.g. 300 m of 30 lb'},
        {name:'retrieve',label:'Retrieve hand',options:['Right','Left']},
        {name:'rod',label:'Rod power / class',options:['L','ML','M','MH','H','XH','XXH']},
        {name:'rodLength',label:'Rod length',placeholder:'e.g. 6 ft / 1.8 m'},
        {name:'rodMax',label:'Rod rating / sinker weight (g)',type:'number',placeholder:'e.g. 150'},
        {name:'line',label:'Main line',placeholder:'e.g. 30 lb braid'},
        {name:'leader',label:'Leader',placeholder:'e.g. 50 lb mono'}
      ]},
      spincast: { title:'Spincast reel specifications', intro:'Closed-face push-button reel, usually paired with a light or general-purpose rod.', fields:[
        {name:'reel',label:'Reel size / model',placeholder:'e.g. model name'},
        {name:'gearRatio',label:'Gear ratio',placeholder:'e.g. 3.6:1'},
        {name:'lineCapacity',label:'Line capacity',placeholder:'e.g. 100 m of 10 lb'},
        {name:'rod',label:'Rod power',options:['UL','L','ML','M','MH','H']},
        {name:'rodLength',label:'Rod length',placeholder:'e.g. 6 ft / 1.8 m'},
        {name:'rodMax',label:'Max rod lure weight',unit:'(g)',type:'number',placeholder:'e.g. 20'},
        {name:'line',label:'Main line',placeholder:'e.g. 10 lb mono'},
        {name:'leader',label:'Leader (optional)',placeholder:'e.g. 12 lb mono'}
      ]},
      fly: { title:'Fly fishing reel specifications', intro:'Fly reels are matched by line weight, not the spinning-reel 1000/2000/3000 size system.', fields:[
        {name:'flyReelSize',label:'Fly reel / weight class',options:['#3–4',' #5–6','#7–8','#9–10','#11–12','Other']},
        {name:'flyLineWeight',label:'Fly line weight',placeholder:'e.g. WF-6-F'},
        {name:'backing',label:'Backing',placeholder:'e.g. 20 lb Dacron'},
        {name:'rod',label:'Fly rod weight',options:['#3','#4','#5','#6','#7','#8','#9','#10','#11','#12']},
        {name:'rodLength',label:'Fly rod length',placeholder:'e.g. 9 ft / 2.7 m'},
        {name:'leader',label:'Leader',placeholder:'e.g. 9 ft 3X'},
        {name:'tippet',label:'Tippet',placeholder:'e.g. 4X fluorocarbon'},
        {name:'line',label:'Line / notes',placeholder:'e.g. floating line'}
      ]},
      centerpin: { title:'Centerpin / float reel specifications', intro:'Large-diameter free-spooling reel for float fishing; pair it with a suitable float rod.', fields:[
        {name:'spoolDiameter',label:'Spool diameter',placeholder:'e.g. 4.5 in / 115 mm'},
        {name:'lineCapacity',label:'Line capacity',placeholder:'e.g. 150 m of 8 lb'},
        {name:'retrieve',label:'Retrieve hand',options:['Right','Left','Either']},
        {name:'rod',label:'Float rod power',options:['L','ML','M','MH']},
        {name:'rodLength',label:'Rod length',placeholder:'e.g. 13 ft / 4 m'},
        {name:'line',label:'Main line',placeholder:'e.g. 8 lb mono'},
        {name:'leader',label:'Leader',placeholder:'e.g. 6 lb fluorocarbon'}
      ]},
      handline: { title:'Handline / hand spool specifications', intro:'For line held directly or wound on a hand spool. No rod or reel is required.', fields:[
        {name:'spoolType',label:'Hand spool type',options:['Plastic hand spool','Wooden hand spool','Handline coil','Direct handline','Other']},
        {name:'lineCapacity',label:'Line length / capacity',placeholder:'e.g. 100 m'},
        {name:'line',label:'Main line / strength',placeholder:'e.g. 20 lb mono'},
        {name:'leader',label:'Leader (optional)',placeholder:'e.g. 30 lb mono'},
        {name:'sinkerG',label:'Typical sinker weight (g)',type:'number',placeholder:'e.g. 30'},
        {name:'hookSize',label:'Hook size / type',placeholder:'e.g. 1/0 circle hook'},
        {name:'notes',label:'Notes',type:'textarea',placeholder:'e.g. target species, rig or handline method'}
      ]},
      other: { title:'Other reel / setup specifications', intro:'Use this option for a reel type not listed above, or for a non-standard setup.', fields:[
        {name:'customType',label:'Reel type / model',placeholder:'Describe your reel'},
        {name:'reel',label:'Size / capacity',placeholder:'e.g. model, size or line capacity'},
        {name:'gearRatio',label:'Gear ratio (optional)',placeholder:'e.g. 5.2:1'},
        {name:'rod',label:'Rod power (optional)',placeholder:'e.g. Medium'},
        {name:'rodLength',label:'Rod length (optional)',placeholder:'e.g. 7 ft'},
        {name:'line',label:'Main line',placeholder:'e.g. PE 1.0'},
        {name:'leader',label:'Leader',placeholder:'e.g. 20 lb fluorocarbon'},
        {name:'notes',label:'Notes',type:'textarea',placeholder:'Any other useful specifications'}
      ]}
    };
    const profile = profiles[selected] || profiles.spinning;
    const fieldHtml = f => {
      const value = esc(gear[f.name] ?? '');
      const fieldLabel = `<span class="gear-field-title">${f.label}${f.unit ? ` <span class="gear-field-unit">${f.unit}</span>` : ''}</span>`;
      const help = f.help ? `<small class="gear-field-help">${f.help}</small>` : '';
      if (f.options) return `<label>${fieldLabel}${help}<select name="${f.name}"><option value="">Choose / not set</option>${f.options.map(o => `<option value="${o.trim()}"${gear[f.name] === o.trim() ? ' selected' : ''}>${o.trim()}</option>`).join('')}</select></label>`;
      if (f.type === 'textarea') return `<label class="gear-notes">${fieldLabel}${help}<textarea name="${f.name}" rows="2" maxlength="300" placeholder="${f.placeholder || ''}">${value}</textarea></label>`;
      return `<label>${fieldLabel}${help}<input name="${f.name}" type="${f.type || 'text'}"${f.type === 'number' ? ' min="0" step="0.1"' : ' maxlength="60"'} value="${value}" placeholder="${f.placeholder || ''}"></label>`;
    };
        const techniqueItems = [
      {id:'steady',category:'lure',name:'Steady retrieve',summary:'A consistent retrieve for searching a depth and covering water.',setup:'Minnow, paddle-tail soft plastic, spinner or other swimming lure; match lure weight to rod rating.',when:'Start here when fish are spread out or you are learning how a lure swims.',steps:['Cast beyond or alongside the area you want to cover.','Let the lure reach the intended depth; count it down if needed.','Retrieve smoothly at a speed that keeps the lure working correctly.','Vary speed slightly and note where bites or follows occur.'],caution:'Do not assume faster is better. Keep the lure within its designed swimming range.'},
      {id:'stopgo',category:'lure',name:'Stop-and-go retrieve',summary:'Alternate a short retrieve with controlled pauses.',setup:'Suspending or floating minnow, soft plastic, or a lure designed to pause.',when:'Useful when a straight retrieve gets follows but no commitment, or when fish are tracking a slower presentation.',steps:['Cast and bring the lure to its working depth.','Retrieve for a few turns of the handle.','Pause briefly while keeping contact with the line.','Repeat, changing pause length until you find a response.'],caution:'Some floating lures rise during the pause and sinking lures fall. Account for that near snags.'},
      {id:'twitch',category:'lure',name:'Twitch and pause',summary:'Add short rod-tip movements to make a minnow dart or change direction.',setup:'Jerkbait or minnow with suitable rod action and enough casting space.',when:'Try around baitfish, edges, points and structure where a more erratic action may help.',steps:['Point the rod toward the lure with a little slack controlled.','Make one or two short, gentle wrist twitches.','Recover slack without dragging the lure forward too far.','Pause, then repeat with varied rhythm.'],caution:'Avoid violent snaps and keep hooks clear of people, rocks and nearby lines.'},
      {id:'liftdrop',category:'lure',name:'Lift-and-drop soft plastic',summary:'Work a soft bait up and let it fall on a controlled line.',setup:'Soft plastic on a jig head or suitable weedless weighted hook; weight must suit depth, current and rod rating.',when:'Useful for probing bottom edges, drop-offs and structure when fish are holding below the surface.',steps:['Cast and let the lure descend while watching the line.','Lift the rod smoothly to raise the lure.','Lower the rod while recovering slack so you can detect a bite.','Repeat and adjust the lift height and sink time.'],caution:'Stay alert for snags and bites on the fall. Do not exceed the rod’s printed lure-weight rating.'},
      {id:'topwater',category:'lure',name:'Topwater: pop and walk',summary:'Make a surface lure splash or zig-zag across the top.',setup:'Popper or walking bait with hooks secured and a rod suitable for its weight.',when:'Best tested when fish are visibly feeding near the surface or in suitable low-light periods; not a guaranteed dawn/dusk rule.',steps:['Cast beyond the visible activity where safe.','For a popper, make a short pull to create a surface pop, then pause.','For a walking bait, use small alternating rod-tip twitches with controlled slack.','Watch for follows and strikes; pause briefly before setting the hook.'],caution:'Surface activity is the strongest clue. Keep trebles covered and never cast near swimmers or other anglers.'},
      {id:'shorejig',category:'jigging',name:'Shore jigging',summary:'Cast a metal jig from shore and retrieve it through the water column.',setup:'Metal jig within the rod rating, suitable leader and hooks; choose weight for safe casting and conditions.',when:'Rocky shorelines, points and open beaches with reachable depth or baitfish activity.',steps:['Check footing, wave run-up and the space behind you before casting.','Cast toward a safe open lane and let the jig sink to the chosen depth.','Retrieve with a steady wind, lift-and-fall or short jerks.','Change depth and cadence before changing several tackle variables at once.'],caution:'Do not stand on wet exposed rocks in unsafe swell. A heavier jig does not make unsafe conditions fishable.'},
      {id:'vertical',category:'jigging',name:'Vertical jigging',summary:'Work a jig mostly below the boat or platform rather than casting far.',setup:'Boat or stable platform, suitable vertical jig, rod and line matched to depth and current.',when:'Over known depth changes or structure when a boat operator can safely hold position.',steps:['Drop the jig under control and keep track of line angle.','Reach the target depth without allowing uncontrolled slack.','Lift the rod smoothly, then lower while recovering line.','Repeat with a cadence that keeps the jig near the target zone.'],caution:'Only from a safe, permitted vessel or platform with required flotation. Never lean overboard to free a snag.'},
      {id:'slowpitch',category:'jigging',name:'Slow-pitch jigging',summary:'Use measured rod lifts and controlled falls to let a purpose-built jig flutter.',setup:'Slow-pitch jig and a rod designed for its weight and action; a regular heavy rod may not load correctly.',when:'A boat-based option when fish are holding at a known depth and the sea state allows safe positioning.',steps:['Lower the jig while controlling the spool and line.','Use a measured half or full rod lift, not a violent strike.','Recover line as the rod returns to its starting position.','Allow a controlled fall and repeat while monitoring line angle.'],caution:'This technique depends on matching the jig and rod. Follow the rod maker’s jig-weight range.'},
      {id:'running',category:'bait',name:'Running-sinker bottom rig',summary:'A sliding sinker lets line move through the weight before reaching the hook trace.',setup:'Main line, sliding sinker, bead if appropriate, swivel, leader and hook matched to bait and target.',when:'Bottom presentations where a sliding weight is suitable and the bottom is not too snaggy.',steps:['Slide the sinker onto the main line, using a bead if the rig design calls for one.','Tie the main line to a swivel using a trusted knot.','Attach a leader and suitable hook to the other end.','Bait the hook and lower or cast gently; keep enough contact to detect bites.'],caution:'Use only enough sinker to hold position. Check local rules and avoid leaving lost tackle or excessive lead in the water.'},
      {id:'paternoster',category:'bait',name:'Paternoster / dropper rig',summary:'One or more short hook branches sit above a sinker at the bottom of the rig.',setup:'Main leader, dropper branches, hooks and a sinker matched to current, depth and rod rating.',when:'Bottom fishing from shore, pier or boat when keeping bait above the bottom is useful.',steps:['Prepare a leader with one or more properly spaced dropper loops or branch connections.','Attach hooks to the branches and a sinker to the bottom connection.','Lower or cast without tangling the branches.','Keep light contact and check bait condition regularly.'],caution:'More hooks are not always better. Follow local hook limits and avoid fishing restricted piers, ports or protected areas.'},
      {id:'float',category:'bait',name:'Float fishing',summary:'A float suspends bait at a chosen depth and signals movement.',setup:'Float, line stops or shot as appropriate, leader and hook matched to bait and conditions.',when:'Calm margins, sheltered water, structure edges and situations where bait should stay off the bottom.',steps:['Choose a float that can carry the required bait and small weights.','Set the stop or shot so the bait fishes at the intended depth.','Cast gently and allow the float to settle.','Watch for dips or sideways movement and respond without striking blindly.'],caution:'Keep the float and line away from boat lanes, swimmers, power lines and snag hazards.'},
      {id:'freeline',category:'bait',name:'Free-line natural bait',summary:'Present natural bait with little or no added weight.',setup:'Hook, leader and bait; use a rod and line suited to the target and current.',when:'Sheltered water or gentle current where bait can drift naturally.',steps:['Choose a bait that stays on the hook and is legal to use.','Hook it securely without making it spin unnaturally.','Cast or lower gently and allow a controlled drift.','Maintain enough line contact to detect a take and avoid loose line around obstacles.'],caution:'Free-lining is difficult in strong current or wind. Do not use it where the bait cannot be controlled.'},
      {id:'sabiki',category:'special',name:'Sabiki baitfish rig',summary:'A multi-branch rig with small hooks or imitation flies for baitfish.',setup:'Sabiki rig, sinker or small jig weight specified for the rig, and a rod with suitable rating.',when:'Where baitfish are visibly schooling and the method is legal and permitted.',steps:['Check every small hook and branch for tangles before use.','Attach the rig and a suitable weight according to its label.','Lower or cast carefully near the baitfish school.','Use short lifts and drops, then retrieve slowly while keeping hooks controlled.'],caution:'Multiple small hooks snag easily. Keep the rig away from people, clothing and the boat; observe local restrictions.'},
      {id:'trolling',category:'special',name:'Trolling',summary:'Move a lure or bait behind a boat at a controlled speed.',setup:'Boat rod, reel, line and lure suited to trolling; secure rod holder and boat operator.',when:'Only from a permitted boat in safe conditions, along known routes and away from swimmers or restricted areas.',steps:['Confirm the route, depth, speed and clearance with the boat operator.','Use a lure designed for the intended trolling speed and depth.','Let line out under control and secure the rod in a proper holder.','Monitor line tension and retrieve safely when a fish strikes or the boat changes course.'],caution:'Never wrap line around a hand or body. Keep clear of propellers, other boats and fishing exclusion zones.'},
      {id:'egi',category:'special',name:'Eging (squid jigging)',summary:'Work a squid jig with controlled upward jerks and a settling fall.',setup:'Egi squid jig matched to water depth and conditions, suitable rod and leader.',when:'Over suitable seagrass, sandy patches and reef edges where squid are present and fishing is permitted.',steps:['Cast or lower the jig into a clear, snag-aware lane.','Allow it to sink while tracking the line.','Make one or two controlled upward jerks.','Let it settle again and maintain contact during the fall.'],caution:'Avoid dragging jigs through coral or seagrass beds. Use a safe landing method and handle squid hooks carefully.'}
    ];
    const techniqueCategory = store.get('techniqueCategory','all');
    const techniqueSearch = store.get('techniqueSearch','');
    const techniqueHtml = techniqueItems.filter(x => techniqueCategory === 'all' || x.category === techniqueCategory).filter(x => !techniqueSearch || (x.name+' '+x.summary+' '+x.setup+' '+x.when).toLowerCase().includes(techniqueSearch.toLowerCase())).map(x => `<details class="technique-card" data-technique-card data-category="${x.category}"><summary><span><b>${x.name}</b><small>${x.summary}</small></span><span class="technique-kind">${({lure:'Lure',jigging:'Jigging',bait:'Natural bait',special:'Specialized'})[x.category]}</span></summary><div class="technique-detail"><p><b>Setup:</b> ${x.setup}</p><p><b>When to try it:</b> ${x.when}</p><h4>How to do it</h4><ol>${x.steps.map(step=>'<li>'+step+'</li>').join('')}</ol><p class="technique-caution"><b>Safety and care:</b> ${x.caution}</p></div></details>`).join('');
    const tabs = [['setup','My setup'],['reelguide','Reel guide'],['techniques','Techniques'],['rigs','Rigs and knots'],['care','Reel care'],['baits','Lures & bait']];
    const bar = `<div class="gear-tabs" role="group" aria-label="Gear sections">${tabs.map(([k,n]) => `<button type="button" data-geartab="${k}" aria-pressed="${gearTab===k}">${n}</button>`).join('')}</div>`;
    if (gearTab === 'reelguide') return bar + `
      <section class="reel-guide">
        <div class="reel-guide-intro"><h2>Reel setup, controls & fishing skills</h2><p class="muted">A practical beginner guide to what each adjustment does, how to set it before casting, how to avoid tangles and what to do when a fish is hooked. Reel layouts vary: always check your model’s manual and labels.</p></div>
        <div class="reel-guide-callout"><b>Remember these three jobs:</b><span><strong>Drag</strong> controls how hard a fish must pull before line slips.</span><span><strong>Spool tension</strong> controls free-spool resistance on many baitcasters.</span><span><strong>Casting brake</strong> slows the baitcaster spool during a cast to reduce overruns.</span></div>
        <details class="reel-guide-card" open><summary><span><b>1. Spinning reel — identify the controls</b><small>Front/rear drag, bail, anti-reverse and line roller</small></span></summary><div class="reel-guide-body">
          <h3>Drag knob: the fish-fighting adjustment</h3><p>Most spinning reels have a drag knob on top of the spool; some models have rear drag. Turning it clockwise usually increases resistance and counter-clockwise reduces it. This is not the bail switch.</p>
          <ol><li>Thread line through every guide and close the bail.</li><li>Pull line steadily above the reel. Never wrap braid around bare fingers. Line should come off smoothly with firm pressure, not be locked solid.</li><li>A measured starting point is around 20–25% of the weakest line’s rated breaking strength. Use a spring scale if possible, and account for knots, leader, rod and hook. Maximum drag printed on the reel is not the target.</li><li>Make small adjustments and test again. A little line should slip under a strong, steady pull.</li></ol>
          <h3>Anti-reverse switch (if fitted)</h3><p>This lever usually allows or prevents the handle from turning backwards. It is not the drag control. For normal beginner fishing, leave anti-reverse ON. Some reels omit the switch or use a different design.</p>
          <h3>Bail arm and line roller</h3><p>Open the bail to cast while holding the line with your index finger. Close it after the lure lands, preferably by hand. Check that line sits in the roller and wind up slack before retrieving.</p>
          <h3>When a fish pulls</h3><p>Keep the rod at a moderate angle and maintain steady pressure. Let the drag release line during a strong run. Do not lock the drag or crank against a slipping drag. Ideally set drag before casting; make only small corrections if needed and safe.</p>
        </div></details>
        <details class="reel-guide-card"><summary><span><b>2. Baitcasting reel — the three main adjustments</b><small>Star drag, spool-tension knob and magnetic/centrifugal brake</small></span></summary><div class="reel-guide-body">
          <h3>A. Star drag — fish-fighting resistance</h3><p>The star-shaped wheel beside the handle controls drag. It does not prevent backlash. Set it before fishing so line can slip under a strong pull without being locked.</p>
          <h3>B. Spool-tension knob — free-spool resistance</h3><p>This knob is usually beside the handle or spool. It adds mechanical resistance to the spool. It is not the fish-fighting drag.</p><ol><li>Tie on the lure you will cast and point the rod at a safe clear area.</li><li>Hold the spool with your thumb, press the thumb bar and let the lure descend under control.</li><li>Adjust the tension knob gradually. Aim for a controlled fall and a spool that stops when the lure touches down. Some modern reels use different tension systems; follow the manual.</li><li>Do not crank the knob down hard to cure every backlash. Excessive tension shortens casts and does not replace brake or thumb control.</li></ol>
          <h3>C. Casting brake — controls spool overrun</h3><p>Magnetic brakes often use an external numbered dial. Centrifugal brakes may use pins or blocks inside the side plate. Higher settings generally add braking, but scales differ by model.</p><ol><li>For the first practice session, start with a high brake setting (near the high end of a 0–10 dial only if your reel uses that scale), not a universal “10”.</li><li>Set spool tension as above, then make smooth short casts with a lure inside the rod’s printed rating.</li><li>If casts are controlled, reduce braking one small step at a time. If the spool overruns, increase braking and practise thumb control.</li><li>Do not open a centrifugal-brake side plate unless the manual explains the latch and pin settings.</li></ol>
          <h3>Thumb control</h3><p>Rest your thumb lightly on the spool during the cast. Feather it as the lure slows, then stop the spool as the lure reaches the water. Do not let the spool keep spinning after the lure stops.</p>
          <h3>When a fish pulls</h3><p>Use the star drag for fish-fighting pressure. Do not use the spool-tension knob or casting-brake dial to fight a fish. Keep steady pressure and let the drag slip if the fish runs.</p>
        </div></details>
        <details class="reel-guide-card"><summary><span><b>3. Prevent and clear baitcaster backlash</b><small>Bird’s nest prevention, safe clearing and practice</small></span></summary><div class="reel-guide-body">
          <p>Backlash happens when the spool releases line faster than the lure pulls it away. Wind, an abrupt cast, a lure that is too light, an overfilled spool or failing to stop the spool at landing can all cause it.</p>
          <h3>Prevent it</h3><ul><li>Start with a lure that is within the rod rating and not too light for the reel.</li><li>Fill the spool correctly; do not exceed the maker’s recommended fill level.</li><li>Begin with a high brake setting and controlled spool tension.</li><li>Use a smooth casting motion instead of forcing distance.</li><li>Keep your thumb near the spool and feather it as the lure slows or lands.</li><li>Practise in an open area away from people, vehicles, overhead wires and obstacles.</li></ul>
          <h3>Clear a small bird’s nest</h3><ol><li>Stop casting and point the rod safely away from people.</li><li>Gently pick at loose loops with your fingers or a blunt line pick. Do not yank hard.</li><li>On many reels, lightly press the spool and pull line out a little at a time to expose the loop trapping it. Designs vary, so follow the manufacturer’s clearing method.</li><li>Work out the crossed loop, then pull line free gently. Repeat until it runs smoothly.</li><li>Rewind slack line under light, even tension. Check for kinks or damage; cut out badly damaged sections and retie if needed.</li><li>Increase the brake, shorten the cast and try again. If the nest is deeply buried or line is kinked, remove the affected line rather than forcing it.</li></ol>
          <p class="guide-tip"><b>Patience tip:</b> the first few sessions can involve plenty of untangling. That is normal. Practise accuracy and smooth spool control before chasing distance. A few short, clean casts beat one long bird’s nest.</p>
        </div></details>
        <details class="reel-guide-card"><summary><span><b>4. Casting basics for both reel types</b><small>Grip, lure hang, overhead and sidearm casts</small></span></summary><div class="reel-guide-body">
          <ol><li>Check the rod’s lure-weight rating and use a lure in range. Inspect the knot, hook point and line.</li><li>Leave a manageable lure hang of roughly 20–30 cm (8–12 in) below the rod tip as a beginner starting point. Adjust for the lure and technique; a full metre is usually too much for a basic overhead cast.</li><li>Check behind, above and beside you. Keep people well clear of the casting arc and never cast near power lines.</li><li>For an overhead cast, bring the rod back smoothly, then accelerate forward and release line during the forward stroke. Let the rod load; do not muscle it.</li><li>For a sidearm cast, sweep the rod sideways through a controlled arc. It can help keep the lure lower under branches if the area is clear.</li><li>For spinning tackle, hold the line with your index finger, open the bail, cast, feather near landing and close the bail by hand. For a baitcaster, release the spool and use your thumb to feather and stop it.</li><li>Point the rod toward the lure as it lands, remove excess slack and begin the retrieve.</li></ol>
          <p class="muted">There is no single best casting motion for every rod, lure, wind or location. Start with short, smooth casts and progress gradually.</p>
        </div></details>
        <details class="reel-guide-card"><summary><span><b>5. Fighting and landing a fish</b><small>Drag, rod angle, hook set and landing safely</small></span></summary><div class="reel-guide-body">
          <ol><li>Before casting, check drag with a steady pull. It should release line before the line, knot or hook is overloaded.</li><li>When you feel a bite, keep contact. Set the hook with a controlled movement appropriate to the hook and technique; circle hooks usually need steady pressure rather than a hard sweeping strike.</li><li>Keep the rod at a moderate angle (roughly 30–45° is a useful starting position). Avoid pointing it straight up or lifting a fish high over your head.</li><li>When the fish runs, stop cranking and let the drag work. When it slows, recover line smoothly while lowering the rod slightly, then repeat.</li><li>Spinning front/rear drag and baitcaster star drag perform the same basic job. Adjust only if needed and safely.</li><li>Bring the fish within reach and use a landing net or suitable tool where possible. Wet hands before handling a fish intended for release, support it and return it promptly.</li></ol>
          <p class="guide-tip"><b>Never lock the drag by default.</b> A locked drag can break line, straighten hooks or damage tackle. Set it for the weakest part of your setup and the target fish.</p>
        </div></details>
        <details class="reel-guide-card"><summary><span><b>6. Other reel types — quick controls</b><small>Spincast, conventional, fly and centerpin</small></span></summary><div class="reel-guide-body">
          <ul><li><b>Spincast:</b> the push button releases line for casting. Many have a separate drag dial; use that drag to control a fish, not the button.</li><li><b>Conventional / overhead:</b> may have star drag or lever drag, free-spool control and sometimes cast control. Lever-drag strike settings are model-specific; never force a lever past its stops.</li><li><b>Fly reel:</b> drag may be click-and-pawl or sealed disc. Fly casting uses line weight and rod loading, not baitcaster spool-release technique. Follow the reel and fly-line maker’s setup guide.</li><li><b>Centerpin:</b> the spool is designed to run freely for float presentations. Avoid adding resistance or lubricant without model-specific advice; control line with your fingers and the reel design.</li></ul>
        </div></details>

        <details class="reel-guide-card"><summary><span><b>7. Beginner line and leader setups</b><small>Braid main line, fluorocarbon leader and practical knots</small></span></summary><div class="reel-guide-body">
          <h3>A practical all-round spinning setup</h3><p>For many lure anglers, braided main line paired with a fluorocarbon leader is a useful starting combination: braid offers a thin diameter and sensitivity, while the leader adds a section with useful abrasion resistance and can be less visible in clear water. It is not mandatory for every situation.</p>
          <ul><li><b>Main line:</b> choose braid strength and PE size to match the reel, rod rating, target fish and local structure. Do not fill a reel based on PE number alone; check the spool’s line-capacity markings.</li><li><b>Leader:</b> use fluorocarbon or mono suited to the fish and cover. Around sharp rocks, shells or rough structure, inspect it frequently and consider a more abrasion-resistant/heavier leader appropriate to the tackle.</li><li><b>Length:</b> start with a leader long enough to protect the final section of line and suit the water clarity and structure. Keep the joining knot compact if it must pass through the rod guides.</li><li><b>Knots:</b> Double Uni is a practical beginner braid-to-leader knot. FG is slimmer but takes more practice. A well-tied Palomar is a useful braid-to-lure knot. Wet suitable knots, tighten slowly and test them before casting.</li></ul>
          <h3>A simple baitcaster starting point</h3><p>Use line that the reel handles reliably and that matches the rod’s lure rating and target fish. Many anglers choose braid for sensitivity and capacity, but mono or fluorocarbon main line can also be easier for some beginners to manage. If using braid, a mono backing layer can help prevent braid slipping around a bare spool when the reel maker recommends it.</p>
          <h3>Before every session</h3><ul><li>Check the first few metres of line for frays, flat spots, wind knots or abrasion.</li><li>Retie after a snag, a hard fight or any visible line damage.</li><li>Check the leader knot and lure knot by pulling firmly with a safe tool or protected hands; never wrap braid around bare fingers.</li><li>Match the full casting weight — lure, jig head, sinker and accessories — to the rod’s printed range.</li></ul>
          <p class="muted">There is no single PE, pound-test or leader length that fits every species and spot. Follow the rod/reel maker’s ratings and choose for the strongest likely fish and the cover you are fishing.</p>
        </div></details>
        <details class="reel-guide-card"><summary><span><b>8. If your lure gets snagged</b><small>Tree branches, rocks, weeds and underwater obstacles</small></span></summary><div class="reel-guide-body">
          <div class="reel-guide-safety"><b>First: protect yourself.</b> A tight line can spring back and send a hook toward your face or body. Keep everyone out of the line’s recoil path. Never pull a highly tensioned line toward yourself, wrap it around your hand, or point the rod at a person.</div>
          <h3>Try these steps in order</h3><ol><li><b>Stop reeling.</b> Do not keep winding against a fixed snag. Lower the rod and carefully release some tension.</li><li><b>Identify the snag.</b> A branch may flex; rock or coral feels solid; weeds may feel heavy and soft. Do not assume a heavy snag is a fish.</li><li><b>Change your angle safely.</b> If the bank or shore is stable and clear, move to another safe position and gently take up slack from a different direction. Do not climb, lean over a drop or enter moving water.</li><li><b>Try gentle slack.</b> Point the rod toward the snag, give a little slack, then take it up gently. A small change in angle may free a lure caught on a branch or weed. Avoid repeated hard jerks.</li><li><b>Use a lure retriever if appropriate.</b> Use a purpose-made retriever only from stable ground or a properly positioned boat, following its instructions. Do not reach into water, dive, or approach submerged hazards.</li><li><b>If it will not come free, sacrifice the lure safely.</b> Keep people clear, point the rod away from your body, and use a proper line cutter to cut the line with as little tension as possible. Retrieve and dispose of loose line if it can be done safely.</li><li><b>Inspect and retie.</b> Check the main line, leader and knots for abrasion or damage before casting again.</li></ol>
          <h3>If the lure is caught in a tree</h3><p>Do not climb the tree or pull hard from directly underneath it. Try a safe change of angle from the ground. If the hook is high, near power lines, or cannot be reached without climbing, leave it and cut the line safely.</p>
          <h3>If the lure is caught underwater</h3><p>Do not wade or swim out just to save a lure, especially with current, waves, slippery rocks, deep water or changing tides. Try a safe bank-side angle or retriever. If conditions are not safe, cut the line and move on.</p>
          <h3>If a hook catches a person</h3><p>Stop fishing and keep the rod and other hooks controlled. Do not yank a barbed hook out, especially from the eye, face, hand joint or a deep wound. Seek urgent medical help; call 911 if it is a serious emergency.</p>
          <p class="guide-tip"><b>Good angler rule:</b> a lure is replaceable. Your safety, your fishing partner’s safety and the environment are worth much more. Never leave loose fishing line, hooks or broken tackle behind.</p>
        </div></details>
        <div class="reel-guide-safety"><b>Match the whole setup:</b> target fish, line strength, leader, knot, hook, rod power and lure weight must work together. There is no universal drag or brake setting for every species. Check local rules and conditions before fishing.</div>
      </section>`
    if (gearTab === 'care') return bar + `
      <section class="maintenance-guide">
        <div class="maintenance-intro"><h2>Reel and handline care</h2>
          <p>Choose the type you own. This guide covers spinning, baitcasting, conventional / overhead, spincast, fly, centerpin and handline setups. A handline has no reel gears, so its care steps are different. After every trip, remove salt and dirt gently and dry everything fully. Only add reel oil or grease where your exact model's manual says; some reels need very little or none.</p>
        </div>
        <div class="maintenance-controls">
          <label>Reel to maintain<select id="maintenanceReel">${[['','Choose a reel type'],['spinning','Spinning reel'],['baitcasting','Baitcasting reel'],['conventional','Conventional / overhead reel'],['spincast','Spincast reel'],['fly','Fly fishing reel'],['centerpin','Centerpin / float reel'],['handline','Handline / hand spool'],['other','Other / not listed']].map(([v,n])=>`<option value="${v}"${v===maintReel?' selected':''}>${n}</option>`).join('')}</select></label>
          ${maintReel && MAINT[maintReel]?.lubeMode === false ? '' : `<label>Lubricant you have<select id="maintenanceLubricant">${[['none','Neither yet'],['oil','Reel oil'],['grease','Reel gear grease'],['both','Reel oil + gear grease'],['drag','Drag-washer grease (model-specific)'],['protectant','External corrosion protectant'],['maker','Manufacturer-specified / sealed system'],['service','Professional service / unsure']].map(([v,n])=>`<option value="${v}"${v===maintLub?' selected':''}>${n}</option>`).join('')}</select></label>`}
        </div>
        <div class="maintenance-output" aria-live="polite">${maintenanceHtml()}</div>
       ${lineRodCareHtml()}
      </section>
      <section class="attractant-guide">
        <h2>Lure scent & attractant gel</h2>
        <p>Fish can detect chemical cues in water, so a suitable water-dispersing scent may help some species locate or hold onto a lure. However, that does not mean every gel works, or that it will make fish bite.</p>
        <ul><li><b>What it may do:</b> add a scent/taste cue and possibly encourage a fish to keep the lure in its mouth a little longer.</li><li><b>What the research shows:</b> in a <a href="https://www3.carleton.ca/fecpl/pdfs/Scented%20Bait%20MS.pdf" target="_blank" rel="noopener noreferrer">2001 smallmouth bass study</a>, anglers landed 148 fish on three scented grubs (about 49 each) and 47 on an unscented grub, which is barely any difference. The study measured hooking injury, not catch rate, and used one freshwater species, so it cannot settle the question.</li><li><b>What it cannot promise:</b> a higher catch rate, a specific percentage improvement, or attraction of every species in every condition.</li><li><b>Use carefully:</b> follow the product label, apply a small amount, check that it is compatible with the lure material, and keep it off hooks and line where it could affect handling.</li><li><b>About the pictured Fishing Hunter gel:</b> the advert claims UV scent and repeated use, but the image does not show ingredients, independent test results or a verified catch-rate study. Treat those claims as marketing until substantiated.</li></ul>
        <p class="muted">If you try it, compare similar sessions with and without gel using the same lure, spot, time window and retrieve. Record casts, bites and landed fish in Trips. That gives you a more honest personal result than an advertised percentage.</p>
      </section>`;
    if (gearTab === 'techniques') return bar + `
      <section class="techniques-guide">
        <div class="techniques-heading"><h2>Fishing techniques</h2><p class="muted">Beginner-friendly starting methods for shore, river, lake and boat fishing. Choose a category or search for a technique.</p></div>
        <div class="technique-filters">
          <label>Technique category<select id="techniqueCategory"><option value="all"${techniqueCategory==='all'?' selected':''}>All techniques</option><option value="lure"${techniqueCategory==='lure'?' selected':''}>Lure fishing</option><option value="jigging"${techniqueCategory==='jigging'?' selected':''}>Jigging</option><option value="bait"${techniqueCategory==='bait'?' selected':''}>Natural bait</option><option value="special"${techniqueCategory==='special'?' selected':''}>Specialized methods</option></select></label>
          <label>Search techniques<input id="techniqueSearch" type="search" value="${esc(techniqueSearch)}" placeholder="e.g. popper, bottom rig, squid"></label>
        </div>
        <div class="technique-list">${techniqueHtml || '<p class="muted" id="techniqueEmpty">No techniques match that search. Try another word or category.</p>'}</div>
        <p class="muted technique-disclaimer">These are general learning guides, not a substitute for local knowledge, manufacturer tackle ratings or official regulations. Adjust hooks, weights and line to the target species and your equipment. Never fish in unsafe weather or restricted areas.</p>
      </section>
      <section class="responsible"><h2>Fish responsibly</h2><ul>
        <li>Release fish that are too small to use or carrying eggs. Wet your hands and use pliers so the release is quick.</li>
        <li>Take old line, hooks and bait packs home with you.</li>
        <li>Do not fish inside marine sanctuaries. Whale sharks, manta rays, sea turtles and giant clams are protected.</li>
        <li>Size limits and closed seasons differ by place. Ask the municipal agriculture or fisheries office, or BFAR, before keeping your catch.</li></ul></section>`;
    if (gearTab === 'baits') return bar + `
      <section class="techniques-guide lure-bait-guide">
        <div class="techniques-heading"><h2>Artificial lures & natural bait</h2><p class="muted">What each option is, where to try it, when it can help and how to fish it. Start simple: choose one lure or bait, learn how it behaves, then change one thing at a time.</p></div>
        <section class="lure-type-guide" aria-labelledby="lureTypesTitle">
          <h2 id="lureTypesTitle">Artificial lures: choose by water and fish behaviour</h2>
          <p>Artificial lures imitate a fish, shrimp, squid or moving food. They work by movement, flash, vibration, sound or silhouette. No lure guarantees a catch; match its size and weight to the target fish, depth, current and your rod rating.</p>
          <div class="lure-guide-grid">
            <article><h3>Soft plastics</h3><p><b>What:</b> Flexible rubber-like worms, grubs, paddle tails and shrimp imitations.</p><p><b>Where / when:</b> Around rocks, mangrove edges, drop-offs, channels and structure; useful when fish are feeding close to the bottom or on small prey.</p><p><b>How:</b> Rig on a jig head or suitable weedless hook. Let it sink, then use a slow steady swim or gentle lift-and-drop. Keep contact as it falls.</p></article>
            <article><h3>Minnow / jerkbait</h3><p><b>What:</b> A hard-bodied fish imitation, often with a diving lip.</p><p><b>Where / when:</b> Along shorelines, points, current edges and around baitfish. Choose a shallow or deeper-running model to match the water.</p><p><b>How:</b> Cast past the area, retrieve steadily, or add two short twitches followed by a pause. Check the lure's diving depth to avoid rocks.</p></article>
            <article><h3>Popper / pencil (topwater)</h3><p><b>What:</b> Floating surface lures that splash, pop or zigzag.</p><p><b>Where / when:</b> Calm-to-moderate surface conditions, shallow flats and visible baitfish activity. Low light can be worth trying; avoid rough water where you cannot work it safely.</p><p><b>How:</b> Pop with short rod-tip taps and pauses, or walk a pencil side to side with gentle rhythmic twitches. Keep hooks clear of people.</p></article>
            <article><h3>Metal jig / spoon</h3><p><b>What:</b> Dense metal lures that cast far and flash or flutter.</p><p><b>Where / when:</b> Open shore, deeper water, current lanes and when fish are chasing small baitfish farther away.</p><p><b>How:</b> Cast, count down to the chosen depth, then retrieve steadily or use controlled lift-and-fall. Start lighter in shallow or slow water; use only enough weight to reach the zone.</p></article>
            <article><h3>Spinner / bladed lure</h3><p><b>What:</b> A rotating or vibrating blade that creates flash and water movement.</p><p><b>Where / when:</b> Search water when visibility is reduced or fish respond to vibration. Check that the hooks and blade are suitable for the target species.</p><p><b>How:</b> Retrieve slowly enough for the blade to work, but fast enough to avoid dragging it into snags. Vary speed and depth.</p></article>
            <article><h3>Vibration bait / lipless crankbait</h3><p><b>What:</b> A hard lure that vibrates strongly during retrieve or lift.</p><p><b>Where / when:</b> Deeper edges, channels and open water; try when fish are not responding to a subtle presentation.</p><p><b>How:</b> Use a steady retrieve or lift-and-drop. Watch the line on the fall and avoid treble hooks near weeds and rocks.</p></article>
            <article><h3>Squid jig (egi)</h3><p><b>What:</b> A prawn-shaped lure with a crown of barbless or small hooks for squid.</p><p><b>Where / when:</b> Over suitable sandy or mixed bottom near seagrass, harbour lights or other squid habitat, where fishing is permitted.</p><p><b>How:</b> Let it sink to a safe depth, make a few controlled upward jerks, then pause and let it sink on a slack-but-watched line. Do not swing it toward people.</p></article>
          </div>
          <div class="bait-howto"><h3>Quick lure selection</h3><ul>
            <li><b>Clear, calm water:</b> try a natural colour and a quieter retrieve.</li>
            <li><b>Muddy water or low light:</b> try a visible silhouette, contrast or vibration, and slow down so fish can find it.</li>
            <li><b>Fish feeding near the surface:</b> try a popper, pencil or shallow-running minnow.</li>
            <li><b>Fish holding deeper:</b> try a soft plastic on a jig head, metal jig or vibration lure.</li>
            <li><b>Strong current or deeper water:</b> use only enough extra weight to maintain control; stay within your rod's lure rating.</li>
            <li><b>Snaggy rocks or weeds:</b> consider a weedless soft plastic and retrieve slowly through safer lanes.</li>
          </ul></div>
        </section>
                <section class="bait-alternatives" aria-labelledby="baitAlternativesTitle">
          <h2 id="baitAlternativesTitle">No live bait? You still have options.</h2>
          <p>“Bait and wait” means presenting bait and waiting for a fish to take it. The bait does not have to be alive: fresh dead bait, cut bait and some ordinary foods can be tested. There is no single bait that works everywhere, so start with a small piece and choose one suited to the fish and water.</p>
          <div class="bait-choice-grid">
            <article><h3>Saltwater and coastal fishing</h3><ul>
              <li><b>Small shrimp pieces:</b> fresh or thawed shrimp, peeled if needed. A versatile starting bait for many small coastal fish.</li>
              <li><b>Squid strips:</b> cut into narrow strips; the tougher texture can stay on a hook well.</li>
              <li><b>Fish pieces:</b> small strips or cubes of locally bought fish. Keep them fresh and secure them firmly.</li>
              <li><b>Canned sardine or mackerel:</b> a small piece can be tested as bait, but it is soft and oily. Use bait elastic and avoid heavily seasoned or spoiled leftovers.</li>
              <li><b>Mussel or clam meat:</b> use only legally sourced shellfish and check local restrictions.</li>
            </ul></article>
            <article><h3>Freshwater and simple pantry baits</h3><ul>
              <li><b>Bread or dough:</b> pinch a small piece around the hook for species that feed on soft food.</li>
              <li><b>Sweet corn:</b> a few kernels can work for some carp-like and omnivorous fish; check local rules.</li>
              <li><b>Plain cheese:</b> try a small firm cube where local fish are known to take it.</li>
              <li><b>Fish paste or dough bait:</b> mould a small firm ball around the hook; use bait elastic if it will not stay on during a cast.</li>
              <li><b>Worms or insects:</b> dead or prepared natural bait can be an option when live bait is unavailable, if collection and use are allowed.</li>
            </ul></article>
          </div>
          <h3>Can I use hot dogs or chicken?</h3>
          <ul>
            <li><b>Hot dog:</b> yes, anglers sometimes try a small cube or short strip. It is soft, so it may fall off during a hard cast. Use bait elastic or a gentle underhand cast.</li>
            <li><b>Raw chicken:</b> a small, plain, boneless piece can be tried as bait. Keep it chilled until use, handle it hygienically, and wash your hands and tools afterward.</li>
            <li><b>Cooked chicken:</b> plain, unseasoned, boneless pieces can also be tried, but they may break apart more easily. Avoid bones, sauces, spices and oily leftovers.</li>
          </ul>
          <div class="bait-howto"><h3>Simple cast-and-wait setup</h3><ol>
            <li>Choose a running-sinker rig for a bottom presentation, or a float rig if you want the bait suspended.</li>
            <li>Use a hook size that suits the bait and likely fish. Keep the hook point able to catch.</li>
            <li>Attach a small, firm piece of bait. Use bait elastic for soft foods such as hot dog or cooked chicken.</li>
            <li>Cast gently to a safe, clear area, place the rod securely, and keep the line slightly controlled so you can notice a bite.</li>
            <li>Check the bait regularly. Replace it if it has fallen off, softened too much or been picked clean.</li>
          </ol></div>
          <p class="muted">Food baits are not universal. Results depend on the fish species, water, season and local rules. Do not use spoiled food, dump leftovers into the water, or use protected / prohibited bait species. Keep raw chicken separate from food and clean hands, hooks and tools after handling it.</p>
        </section>

        <p class="muted technique-disclaimer">No lure or bait guarantees a catch. Species, season, tide, water clarity, local regulations and fish behaviour all matter. Use only legal bait and fishing areas, and never collect protected wildlife or bait from restricted zones.</p>
      </section>`;
    if (gearTab === 'rigs') return bar + rigsAndKnotsHtml();
    return bar + `<section><h2>Your setup</h2><p class="muted">Choose your reel type first. The specifications below change to match the gear you use. Examples are placeholders only.</p><form id="gearForm">
      <label class="gear-type-select">Reel type<select name="reelType" aria-label="Reel type">${reelTypes.map(([v,n]) => `<option value="${v}"${v === selected ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <div class="gear-profile-heading"><h3>${profile.title}</h3><p class="muted">${profile.intro}</p></div>
      <details class="gear-basics"><summary>New to reel specifications? Quick guide</summary><ul><li><b>Gear ratio:</b> the reel’s internal ratio. For example, 5.2:1 means the rotor on a spinning reel or the spool on a baitcaster makes about 5.2 turns for one handle turn.</li><li><b>Maximum drag:</b> the reel's stated resistance when line is pulled. It is not a target setting; set drag safely below your line's breaking strength.</li><li><b>Rod power:</b> how much force is needed to bend the rod (UL is very light; H is heavy).</li><li><b>Rod lure rating:</b> the lure-weight range printed on the rod. Stay within it.</li><li><b>Line and leader:</b> the main line is your running line; the leader is the shorter section closest to the hook or lure.</li></ul><p class="muted">You can leave unknown details blank and add them later. Check the labels printed on your gear or its manual rather than guessing.</p></details>
      <div class="gear-fields">${profile.fields.map(fieldHtml).join('')}</div>
      <button class="primary">Save setup</button><p id="gearMsg" class="muted" role="status"></p></form></section>
      <section class="gear-glossary"><h2>Gear specifications, explained</h2>
        <details><summary><b>What do these numbers and terms mean?</b></summary>
          <ul>
            <li><b>Gear ratio (for example 5.2:1):</b> how many times the rotor or spool turns for one handle turn. A higher ratio generally retrieves line faster, but reel design and spool size also matter.</li>
            <li><b>Maximum drag:</b> the reel maker’s stated upper drag rating, not a setting you should automatically use. Start with a controlled, lighter drag and follow the line and rod maker’s guidance.</li>
            <li><b>Rod power (UL, L, ML, M, MH, H):</b> how light or stiff the rod is. These letters are broad categories; check the actual lure-weight rating printed on your rod.</li>
            <li><b>Max rod lure weight:</b> the upper lure-weight limit printed by the rod maker. Do not exceed it when casting.</li>
            <li><b>Soft-bait weight:</b> the weight of the soft plastic by itself. Add the jig head or other weight to estimate the total casting weight.</li>
            <li><b>Main line:</b> the line on your reel. <b>Leader:</b> the shorter section between the main line and hook or lure, chosen for abrasion resistance and the fishing situation.</li>
          </ul>
        </details>
      </section>
      <section class="gear-guide"><h2>Reel types</h2><p class="muted">Pick the closest match to your equipment. You can change it any time without losing the other saved specifications.</p><ul class="list"><li><div><b>Spinning</b><div class="muted">Open-face reel mounted below the rod.</div></div></li><li><div><b>Baitcasting</b><div class="muted">Low-profile or round reel mounted above the rod.</div></div></li><li><div><b>Conventional / overhead</b><div class="muted">A stronger overhead reel for boat and trolling setups.</div></div></li><li><div><b>Spincast</b><div class="muted">Closed-face reel with a push-button release.</div></div></li><li><div><b>Fly / centerpin</b><div class="muted">Specialist reels for fly and float presentations.</div></div></li><li><div><b>Handline</b><div class="muted">A hand spool or line held directly, without a rod.</div></div></li></ul></section>
      <section class="weight-converter"><h2>Weight converter</h2><p class="muted">Convert lure, sinker and catch weights between grams and ounces.</p><div class="row"><label>Grams (g)<input id="g" type="number" min="0" step="any" inputmode="decimal" placeholder="e.g. 28.35"></label><label>Ounces (oz)<input id="oz" type="number" min="0" step="any" inputmode="decimal" placeholder="e.g. 1"></label></div></section>`;
  };
  const aboutView = () => `<section><h2>Safety</h2><p>Forecasts, wind, waves and tides are estimates for planning a fishing trip. They are not nautical charts or marine warnings. Follow PAGASA advisories and your LGU and BFAR rules.</p></section>
    <section><h2>Privacy</h2><p>ZeroAngler does not use advertising trackers. Your saved fishing spots, trip journal, setup and local trip photos are stored in this browser. Community is optional and uses Supabase for account authentication, public angler profiles, posts, comments, moderation reports and uploaded community photos. Community data is sent to and stored by the Supabase project that operates this feature. AI fish scanning is disabled in this free-only release. Species are entered manually; catch photos remain in the local trip journal unless you explicitly share them through Community. Your chosen forecast location is sent to Open-Meteo for weather and marine data; place searches are sent to Open-Meteo geocoding. Opening the map loads Leaflet code from cdnjs and map tiles from OpenStreetMap. Google Fonts may also load. These external services can receive your IP address and the requests needed to provide their services. Do not post private fishing coordinates or identifying details in public Community content.</p></section>
    <section class="data-management-section"><div class="data-section-heading"><div><h2>Your data</h2></div><p class="muted">Keep a copy of your fishing records or restore a previous backup.</p></div><div class="data-management-grid"><button class="data-action-card" type="button" data-act="export"><span class="data-action-icon" aria-hidden="true">${icon(ICON.down)}</span><span class="data-action-copy"><strong>Download backup</strong><small>Save your spots, trips and settings as a file.</small></span></button><label class="data-action-card data-restore-card"><span class="data-action-icon" aria-hidden="true">${icon(ICON.up)}</span><span class="data-action-copy"><strong>Restore from backup</strong><small>Choose a ZeroAngler backup file to restore.</small></span><input type="file" id="import" accept="application/json"></label><button class="data-action-card data-delete-card" type="button" data-act="reset"><span class="data-action-icon" aria-hidden="true">${icon(ICON.trash)}</span><span class="data-action-copy"><strong>Delete all my data</strong><small>Permanently clear locally saved fishing data from this browser.</small></span></button></div><p id="dataMsg" class="data-management-status muted" role="status" aria-live="polite"></p></section>
    <section><h2>Credits</h2><p class="muted">Weather and marine data by <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0), free for non-commercial use. Map © OpenStreetMap contributors. Sun and moon math: SunCalc by Vladimir Agafonkin (BSD-2-Clause).</p><p class="muted">ZeroAngler v${VERSION}. © 2027 <a class="creator-credit" href="https://jolanclarksorillo.site/" target="_blank" rel="noopener noreferrer">Jolan Clark Sorillo</a>. All rights reserved.</p><h3>Community testers</h3><ul class="tester-credits"><li><a href="https://www.instagram.com/chrisdanvillaco/" target="_blank" rel="noopener noreferrer">Dan Christian Villaco</a><span>Testing, feedback and quality assurance</span></li><li><a href="https://johnpaulbantillo.site/" target="_blank" rel="noopener noreferrer">John Paul Ferrer Bantillo</a><span>Testing, feedback and quality assurance</span></li></ul></section>`;


  const COMMUNITY_URL='https://nvtlofdxzqrhzhvuetlr.supabase.co', COMMUNITY_KEY='sb_publishable_gQ8ZzEEWsqwLYCDz8DHhkg_vNDFJn7j';
  let communityClient=null,communityUser=null,communityProfile=null,passwordRecovery=false;
  function communityDb(){if(!communityClient&&window.supabase?.createClient){communityClient=window.supabase.createClient(COMMUNITY_URL,COMMUNITY_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});communityClient.auth.onAuthStateChange((event,s)=>{communityUser=s?.user||null;if(event==='PASSWORD_RECOVERY'){passwordRecovery=true;if(tab==='community')render();}if(event==='SIGNED_OUT')passwordRecovery=false;});}return communityClient;}
  async function ensureCommunityDb(){
    if(!window.supabase?.createClient) await addTag('script',{src:'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/dist/umd/supabase.min.js'});
    return communityDb();
  }
  function setCommunityAuthMode(mode){const signup=mode==='signup';for(const id of ['communityUsername','communityDisplay']){const input=document.getElementById(id);if(input&&input.closest('label'))input.closest('label').hidden=!signup;}}
  async function communityAuth(mode){const c=await ensureCommunityDb(),email=($('#communityEmail')?.value||'').trim(),password=$('#communityPassword')?.value||'';if(!c){$('#communityMsg').textContent='Community service is loading. Refresh and try again.';return;}if(mode==='reset'){if(!email){$('#communityMsg').textContent='Enter your email address first.';return;}$('#communityMsg').textContent='Sending password reset email…';try{const reset=await c.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});$('#communityMsg').textContent=reset.error?reset.error.message:'If an account exists for that email, a password reset link has been sent.';}catch(error){$('#communityMsg').textContent=error?.message||'Could not send the reset email. Check your connection and try again.';}return;}if(!email||password.length<8){$('#communityMsg').textContent='Enter an email and a password of at least 8 characters.';return;}$('#communityMsg').textContent='Please wait…';const r=mode==='signup'?await c.auth.signUp({email,password}):await c.auth.signInWithPassword({email,password});if(r.error){$('#communityMsg').textContent=r.error.message;return;}communityUser=r.data.user||r.data.session?.user||null;if(mode==='signup'&&r.data.session&&communityUser){const username=($('#communityUsername').value||'').trim(),display=($('#communityDisplay').value||'').trim();if(username.length>=3&&display.length){const p=await c.from('community_profiles').insert({user_id:communityUser.id,username,display_name:display});if(p.error){$('#communityMsg').textContent=p.error.message;return;}}}if(mode==='signup'&&!r.data.session){$('#communityMsg').textContent='Check your email to confirm your account, then sign in.';return;}render();}
  async function communityView(){const c=await ensureCommunityDb();if(!c)return '<section class="community-error"><h2>Community could not load</h2><p class="muted">The Community service script did not load. Check your connection and retry. Your local fishing data is unaffected.</p><button class="primary" type="button" data-community="retry">Retry Community</button></section>';const s=await c.auth.getSession();communityUser=s.data.session?.user||null;if(passwordRecovery)return '<section class="community-auth-panel"><h2>Set a new password</h2><p class="muted">Choose a new password for your ZeroAngler Community account.</p><form id="passwordRecoveryForm"><label>New password<input name="password" type="password" minlength="8" autocomplete="new-password" required></label><label>Confirm new password<input name="confirm" type="password" minlength="8" autocomplete="new-password" required></label><button class="primary">Update password</button><p id="passwordRecoveryMsg" class="muted" role="status"></p></form></section>';if(!communityUser)return '<section class="community-hero community-auth-panel"><div class="community-intro"><h2>Good catches. Better company.</h2><p class="muted">Share catches, compare gear and learn from anglers. New posts and comments stay private until approved.</p></div><div class="community-auth"><label>Email<input id="communityEmail" type="email" autocomplete="email"></label><label>Password<input id="communityPassword" type="password" minlength="8" autocomplete="current-password"></label><label hidden>Username for new accounts<input id="communityUsername" maxlength="24" placeholder="e.g. LarckAngler"></label><label hidden>Display name for new accounts<input id="communityDisplay" maxlength="48" placeholder="How other anglers will see you"></label><div class="community-actions"><button class="primary" type="button" data-auth="signin">Sign in</button><button type="button" data-auth="signup">Create account</button></div><button type="button" class="auth-reset" data-auth="reset">Forgot password?</button><p id="communityMsg" class="muted" role="status">Browsing is public. Sign in to post, comment or report.</p></div></section>'+await communityFeed(c,null);const pr=await c.from('community_profiles').select('*').eq('user_id',communityUser.id).maybeSingle();communityProfile=pr.data||null;if(!communityProfile)return '<section class="community-profile-setup"><h2>Finish your angler profile</h2><p class="muted">Choose a public username and the name other anglers will see. Your email address is not your username.</p><form id="communityProfileForm" novalidate><label>Username<input name="username" type="text" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" autocomplete="nickname" autocapitalize="none" spellcheck="false" placeholder="e.g. LarckAngler" required><small>3–24 characters: letters, numbers and underscores.</small></label><label>Display name<input name="display_name" type="text" minlength="1" maxlength="48" autocomplete="name" placeholder="How other anglers will see you" required></label><button class="primary" type="submit">Save profile</button><p id="communityMsg" class="muted" role="status" aria-live="polite"></p></form><button class="community-profile-signout" type="button" data-community="signout">Sign out</button></section>'+await communityFeed(c,communityUser);return '<section class="community-hero"><div class="community-top"><div><h2>Share the water.</h2><p class="muted">Catch reports, tackle setups, techniques and questions.</p></div><button data-community="signout">Sign out</button></div><div class="community-userline">Signed in as <b>'+esc(communityProfile.display_name)+'</b> · @'+esc(communityProfile.username)+'</div></section><section class="community-compose"><h2>Share an update</h2><form id="communityPostForm"><label>Post type<select name="category"><option value="catch">Catch report</option><option value="gear">Gear & equipment</option><option value="technique">Technique</option><option value="spot">Fishing spot</option><option value="question">Question</option></select></label><label>Title<input name="title" maxlength="120" minlength="4" required></label><label>Your story<textarea name="body" maxlength="4000" rows="4" required></textarea></label><label>Photo (optional, JPG/PNG/WebP, max 5 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><button class="primary">Submit for review</button><p id="communityMsg" class="muted" role="status">Posts are held for human review before publication.</p></form></section>'+await communityFeed(c,communityUser);}
  async function saveCommunityProfile(form){
    const c=communityDb(),status=$('#communityMsg'),button=form.querySelector('button[type="submit"]');
    if(!c||!communityUser){if(status)status.textContent='Your session is not ready. Sign in again and retry.';return;}
    const fd=new FormData(form),username=String(fd.get('username')||'').trim(),display=String(fd.get('display_name')||'').trim();
    if(!/^[A-Za-z0-9_]{3,24}$/.test(username)){status.textContent='Username must be 3–24 characters using only letters, numbers or underscores.';form.elements.username.focus();return;}
    if(display.length<1||display.length>48){status.textContent='Display name must be between 1 and 48 characters.';form.elements.display_name.focus();return;}
    button.disabled=true;button.textContent='Saving profile…';status.textContent='Saving your angler profile…';
    try{
      const result=await c.from('community_profiles').insert({user_id:communityUser.id,username,display_name:display});
      if(result.error){
        if(result.error.code==='23505')throw new Error('That username is already taken. Please choose another one.');
        if(result.error.code==='42501'||result.error.code==='PGRST301')throw new Error('Your account is not authorized to save this profile. Sign out, sign in again, then retry.');
        throw new Error(result.error.message||'The profile could not be saved. Please try again.');
      }
      const check=await c.from('community_profiles').select('*').eq('user_id',communityUser.id).maybeSingle();
      if(check.error||!check.data)throw new Error('The save request was sent, but the profile could not be confirmed. Refresh Community to check before trying again.');
      communityProfile=check.data;await render();
    }catch(error){
      status.textContent=error?.message||'Something went wrong while saving. Please try again.';
      button.disabled=false;button.textContent='Save profile';
    }
  }

  async function communityFeed(c,user){
    let q=c.from('community_posts').select('*').order('created_at',{ascending:false}).limit(30);
    q=user?q.or('status.eq.approved,author_id.eq.'+user.id):q.eq('status','approved');
    const r=await q;
    if(r.error)return '<section class="community-feed community-empty"><h2>Community feed unavailable</h2><p class="muted">'+esc(r.error.message)+'</p></section>';
    if(!r.data?.length)return '<section class="community-feed community-empty"><div class="community-feed-heading"><h2>Latest from anglers</h2><span>Latest</span></div><div class="community-empty-state"><h2>First cast, first story.</h2><p class="muted">No approved posts yet. Be the first to share a catch, gear setup or question.</p></div></section>';
    const ids=[...new Set(r.data.map(p=>p.author_id))];
    const pr=await c.from('community_profiles').select('user_id,username,display_name').in('user_id',ids);
    const profiles=Object.fromEntries((pr.data||[]).map(p=>[p.user_id,p]));
    let html='<section class="community-feed"><div class="community-feed-heading"><h2>Latest from anglers</h2><span>Latest</span></div><div class="community-post-list">';
    for(const p of r.data){
      const who=profiles[p.author_id]||{display_name:'Angler',username:'angler'};
      const stamp=new Date(p.created_at);
      const dateLabel=Number.isNaN(stamp.getTime())?'':stamp.toLocaleString('en-PH',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
      let img='';
      if(p.image_path){
        const s=await c.storage.from('community-media').createSignedUrl(p.image_path,600);
        if(s.data?.signedUrl)img='<img class="community-photo" src="'+esc(s.data.signedUrl)+'" alt="Community catch or gear photo" loading="lazy">';
      }
      const cr=await c.from('community_comments').select('*').eq('post_id',p.id).order('created_at').limit(25);
      const comments=(cr.data||[]).filter(x=>x.status==='approved'||(user&&x.author_id===user.id));
      const cp=comments.length?await c.from('community_profiles').select('user_id,display_name').in('user_id',[...new Set(comments.map(x=>x.author_id))]):{data:[]};
      const cn=Object.fromEntries((cp.data||[]).map(x=>[x.user_id,x.display_name]));
      html+='<article class="community-post"><div class="community-post-meta"><div class="avatar-dot" aria-hidden="true">'+esc(who.display_name.slice(0,1).toUpperCase())+'</div><div class="community-author"><b>'+esc(who.display_name)+'</b><small>@'+esc(who.username)+' <span aria-hidden="true">·</span> <time datetime="'+esc(p.created_at)+'">'+esc(dateLabel)+'</time></small></div><span class="community-category">'+esc(p.category)+'</span></div><h3>'+esc(p.title)+'</h3><p class="community-body">'+esc(p.body).replace(/\n/g,'<br>')+'</p>'+img+(p.status==='pending'?'<span class="community-pending">Awaiting review</span>':'');
      html+='<div class="community-post-actions"><details class="community-replies"><summary><span class="community-action-symbol" aria-hidden="true">'+icon(ICON.reply)+'</span><span>Reply</span><b>'+comments.length+'</b></summary><div class="community-replies-content"><div class="community-comments">';
      for(const x of comments)html+='<p><strong>'+esc(cn[x.author_id]||'Angler')+':</strong> '+esc(x.body)+(x.status==='pending'?' <small>· awaiting review</small>':'')+'</p>';
      if(!comments.length)html+='<p class="muted">No replies yet. Start a constructive conversation.</p>';
      html+='</div>';
      if(user&&p.status==='approved')html+='<form class="community-comment-form" data-post="'+p.id+'"><input name="body" maxlength="1500" placeholder="Write a reply…" required><button>Reply</button></form>';
      html+='</div></details>';
      if(user&&p.status==='approved')html+='<details class="community-report"><summary><span class="community-action-symbol" aria-hidden="true">'+icon(ICON.flag)+'</span>Report</summary><form class="community-report-form" data-post="'+p.id+'"><select name="reason"><option value="nudity">Nudity / sexual content</option><option value="violence">Violence</option><option value="harassment">Harassment</option><option value="spam">Spam</option><option value="dangerous_content">Dangerous content</option><option value="other">Other</option></select><input name="details" maxlength="1000" placeholder="Optional details"><button>Send report</button></form></details>';
      html+='</div></article>';
    }
    return html+'</div></section>';
  }
  function communityShell(content){
    return '<div class="community-x-layout"><main class="community-x-main">'+content+'</main><aside class="community-x-aside"><section><h2>Respect the water.</h2><p class="muted">A good community starts with useful, honest and respectful fishing reports.</p><ul><li>Keep conversations constructive.</li><li>Share gear details that help other anglers.</li><li>Protect private spots. Avoid exact GPS pins in public posts.</li><li>Only upload photos you have permission to share.</li></ul></section><section class="community-aside-note"><b>Posts are reviewed</b><p class="muted">New posts and replies are held for moderation before they appear publicly.</p></section></aside></div>';
  }
  async function communityView(){
    const c=await ensureCommunityDb();
    if(!c)return '<section class="community-error"><h2>Community could not load</h2><p class="muted">The Community service script did not load. Check your connection and retry. Your local fishing data is unaffected.</p><button class="primary" type="button" data-community="retry">Retry Community</button></section>';
    const s=await c.auth.getSession();
    communityUser=s.data.session?.user||null;
    if(passwordRecovery)return '<section class="community-auth-panel"><h2>Set a new password</h2><p class="muted">Choose a new password for your ZeroAngler Community account.</p><form id="passwordRecoveryForm"><label>New password<input name="password" type="password" minlength="8" autocomplete="new-password" required></label><label>Confirm new password<input name="confirm" type="password" minlength="8" autocomplete="new-password" required></label><button class="primary">Update password</button><p id="passwordRecoveryMsg" class="muted" role="status"></p></form></section>';
    if(!communityUser){
      const auth='<section class="community-hero community-auth-panel"><div class="community-intro"><h2>Good catches. Better company.</h2><p class="muted">Share catches, compare gear and learn from anglers. New posts and comments stay private until approved.</p></div><div class="community-auth"><label>Email<input id="communityEmail" type="email" autocomplete="email"></label><label>Password<input id="communityPassword" type="password" minlength="8" autocomplete="current-password"></label><label hidden>Username for new accounts<input id="communityUsername" maxlength="24" placeholder="e.g. LarckAngler"></label><label hidden>Display name for new accounts<input id="communityDisplay" maxlength="48" placeholder="How other anglers will see you"></label><div class="community-actions"><button class="primary" type="button" data-auth="signin">Sign in</button><button type="button" data-auth="signup">Create account</button></div><button type="button" class="auth-reset" data-auth="reset">Forgot password?</button><p id="communityMsg" class="muted" role="status">Browsing is public. Sign in to post, comment or report.</p></div></section>';
      return communityShell(auth+await communityFeed(c,null));
    }
    const pr=await c.from('community_profiles').select('*').eq('user_id',communityUser.id).maybeSingle();
    communityProfile=pr.data||null;
    if(!communityProfile){
      const setup='<section class="community-profile-setup"><h2>Finish your angler profile</h2><p class="muted">Choose a public username and the name other anglers will see. Your email address is not your username.</p><form id="communityProfileForm" novalidate><label>Username<input name="username" type="text" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]+" autocomplete="nickname" autocapitalize="none" spellcheck="false" placeholder="e.g. LarckAngler" required><small>3–24 characters: letters, numbers and underscores.</small></label><label>Display name<input name="display_name" type="text" minlength="1" maxlength="48" autocomplete="name" placeholder="How other anglers will see you" required></label><button class="primary" type="submit">Save profile</button><p id="communityMsg" class="muted" role="status" aria-live="polite"></p></form><button class="community-profile-signout" type="button" data-community="signout">Sign out</button></section>';
      return communityShell(setup+await communityFeed(c,communityUser));
    }
    const hero='<section class="community-hero"><div class="community-top"><div><h2>Share the water.</h2><p class="muted">Catch reports, tackle setups, techniques and questions.</p></div><button data-community="signout">Sign out</button></div><div class="community-userline">Signed in as <b>'+esc(communityProfile.display_name)+'</b> · @'+esc(communityProfile.username)+'</div></section>';
    const compose='<section class="community-compose community-compose-drawer"><button class="community-compose-trigger" type="button" data-community="compose" aria-expanded="false"><span class="avatar-dot community-compose-avatar" aria-hidden="true">'+esc(communityProfile.display_name.slice(0,1).toUpperCase())+'</span><span class="community-compose-prompt">Share a catch, spot or tip…</span></button><div class="community-compose-expanded" hidden><div class="community-compose-heading"><div><h2>New community post</h2><p class="muted">Share a catch, photo, gear setup, technique or question.</p></div></div><form id="communityPostForm"><label>Post type<select name="category"><option value="catch">Catch report</option><option value="gear">Gear & equipment</option><option value="technique">Technique</option><option value="spot">Fishing spot</option><option value="question">Question</option></select></label><label>Title<input name="title" maxlength="120" minlength="4" placeholder="Give your update a clear title" required></label><label>Your story<textarea name="body" maxlength="4000" rows="4" placeholder="What happened on the water?" required></textarea></label><label class="community-photo-field">Add a photo (optional, JPG/PNG/WebP, max 5 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label><div class="community-compose-actions"><small>Posts are reviewed before appearing publicly.</small><button class="primary" type="submit">Post</button></div><p id="communityMsg" class="muted" role="status" aria-live="polite"></p></form></div></section>';
    return communityShell(hero+compose+await communityFeed(c,communityUser));
  }
  async function communityModerationView(c){
    const [p,cm,r]=await Promise.all([
      c.from('community_posts').select('*').eq('status','pending').order('created_at'),
      c.from('community_comments').select('*').eq('status','pending').order('created_at'),
      c.from('community_reports').select('*').eq('status','open').order('created_at')
    ]);
    const reportRows=r.data||[],postIds=[...new Set(reportRows.map(x=>x.post_id).filter(Boolean))],commentIds=[...new Set(reportRows.map(x=>x.comment_id).filter(Boolean))];
    const [reportedPosts,reportedComments]=await Promise.all([
      postIds.length?c.from('community_posts').select('*').in('id',postIds):Promise.resolve({data:[]}),
      commentIds.length?c.from('community_comments').select('*').in('id',commentIds):Promise.resolve({data:[]})
    ]);
    const postsById=Object.fromEntries((reportedPosts.data||[]).map(x=>[x.id,x]));
    const commentsById=Object.fromEntries((reportedComments.data||[]).map(x=>[x.id,x]));
    let h='<section class="community-hero"><p class="eyebrow">PRIVATE MODERATION</p><h2>Community review desk</h2><p class="muted">Review posts, comments and user reports before publication.</p></section><section><h2>Pending posts ('+(p.data||[]).length+')</h2>';
    for(const x of p.data||[]){
      const profile=await c.from('community_profiles').select('display_name,username').eq('user_id',x.author_id).maybeSingle();
      let photo='';if(x.image_path){const signed=await c.storage.from('community-media').createSignedUrl(x.image_path,600);if(signed.data?.signedUrl)photo='<img class="community-photo" src="'+esc(signed.data.signedUrl)+'" alt="Pending community photo">';}
      h+='<article class="admin-item"><b>'+esc(x.title)+'</b><small class="muted">by '+esc(profile.data?.display_name||'Angler')+' · @'+esc(profile.data?.username||'angler')+'</small><p>'+esc(x.body)+'</p>'+photo+'<div class="community-actions"><button class="primary" data-moderate="post" data-id="'+x.id+'" data-status="approved">Approve</button><button data-moderate="post" data-id="'+x.id+'" data-status="rejected">Reject</button></div></article>';
    }
    h+='</section><section><h2>Pending comments ('+(cm.data||[]).length+')</h2>';
    for(const x of cm.data||[])h+='<article class="admin-item"><p>'+esc(x.body)+'</p><div class="community-actions"><button class="primary" data-moderate="comment" data-id="'+x.id+'" data-status="approved">Approve</button><button data-moderate="comment" data-id="'+x.id+'" data-status="rejected">Reject</button></div></article>';
    h+='</section><section><h2>Open reports ('+reportRows.length+')</h2>';
    for(const x of reportRows){
      const post=x.post_id?postsById[x.post_id]:null,comment=x.comment_id?commentsById[x.comment_id]:null;
      h+='<article class="admin-item"><b>Report: '+esc(x.reason)+'</b><p>'+esc(x.details||'No extra details')+'</p>';
      if(post)h+='<div class="reported-content"><small>Reported post</small><h3>'+esc(post.title)+'</h3><p>'+esc(post.body)+'</p><small class="muted">Post status: '+esc(post.status)+'</small><div class="community-actions"><button class="danger" data-moderate="post" data-id="'+post.id+'" data-status="hidden">Hide reported post</button></div></div>';
      else if(comment)h+='<div class="reported-content"><small>Reported comment</small><p>'+esc(comment.body)+'</p><div class="community-actions"><button class="danger" data-moderate="comment" data-id="'+comment.id+'" data-status="hidden">Hide reported comment</button></div></div>';
      else h+='<p class="muted">The reported content is no longer available.</p>';
      h+='<button data-moderate="report" data-id="'+x.id+'" data-status="dismissed">Dismiss report</button></article>';
    }
    return h+'</section>';
  }
  const ADMIN_SECURITY_URL = COMMUNITY_URL + '/functions/v1/zeroangler-admin';
  let adminSessionToken = '';
  try { adminSessionToken = sessionStorage.getItem('za.admin.session') || ''; } catch {}
  let adminGateVerified = false;
  async function adminSecurityRequest(action, passphrase) {
    const headers = { 'Content-Type': 'application/json', apikey: COMMUNITY_KEY };
    if (adminSessionToken) headers['x-admin-session'] = adminSessionToken;
    const response = await fetch(ADMIN_SECURITY_URL, { method: 'POST', headers, cache: 'no-store', body: JSON.stringify({ action, ...(passphrase ? { passphrase } : {}) }) });
    let result = {};
    try { result = await response.json(); } catch {}
    if (!response.ok) throw new Error(result.error || 'Admin security service is unavailable.');
    return result;
  }
  async function lockAdminWorkspace() {
    try { if (adminSessionToken) await adminSecurityRequest('logout'); } catch {}
    adminSessionToken = ''; adminGateVerified = false;
    try { sessionStorage.removeItem('za.admin.session'); } catch {}
    adminSection = 'overview'; editingProductId = null; adminNotice = '';
    await render();
  }
  let adminSection='overview', editingProductId=null, adminNotice='';
  const slugifyProduct = value => String(value||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,140) || ('product-'+Date.now());
  function productImageUrl(c,path){
    if(!path)return '';
    const result=c.storage.from('shop-products').getPublicUrl(path);
    return result.data?.publicUrl||'';
  }
  async function affiliateProductManager(c){
    const result=await c.from('affiliate_products').select('*').order('is_featured',{ascending:false}).order('sort_order').order('updated_at',{ascending:false});
    if(result.error)return '<section class="admin-card"><h2>Product catalog unavailable</h2><p class="muted">'+esc(result.error.message)+'</p><p class="muted">Check the affiliate catalog migration and table permissions.</p></section>';
    const products=result.data||[],editing=products.find(x=>x.id===editingProductId)||null;
    if(editingProductId&&!editing)editingProductId=null;
    const value=(key)=>esc(editing?.[key]??'');
    const image=editing?.image_path?'<img class="admin-product-preview" src="'+esc(productImageUrl(c,editing.image_path))+'" alt="'+esc(editing.image_alt||editing.name)+'">':'<div class="admin-product-placeholder"><span>＋</span><small>Product image preview</small></div>';
    let h='<section class="admin-card admin-product-editor"><div class="admin-card-heading"><div><p class="eyebrow">CATALOG EDITOR</p><h2>'+(editing?'Edit product':'Add a product')+'</h2><p class="muted">Create a clean listing for the public ZeroAngler Shop.</p></div>'+(editing?'<button type="button" data-product-new>＋ New product</button>':'')+'</div>';
    if(adminNotice)h+='<p class="admin-notice" role="status">'+esc(adminNotice)+'</p>';
    h+='<form id="affiliateProductForm" class="admin-product-form" novalidate>'+
      '<div class="admin-form-main"><label>Product name<input name="name" maxlength="120" required value="'+value('name')+'" placeholder="e.g. Shimano Sedona 3000"></label>'+
      '<label>URL slug<input name="slug" maxlength="140" value="'+value('slug')+'" placeholder="auto-generated-from-name"></label>'+
      '<label class="admin-wide">Description<textarea name="description" rows="4" maxlength="2000" placeholder="What makes this product useful for anglers?">'+value('description')+'</textarea></label>'+
      '<div class="admin-field-grid"><label>Category<input name="category" list="affiliateCategories" maxlength="60" required value="'+value('category')+'" placeholder="Rods & reels"></label><label>Brand<input name="brand" maxlength="80" value="'+value('brand')+'" placeholder="e.g. Shimano"></label>'+
      '<label>Merchant / store<input name="merchant_name" maxlength="80" required value="'+value('merchant_name')+'" placeholder="e.g. Shopee Mall"></label><label>Price (₱)<input name="price_php" type="number" min="0" step="0.01" value="'+value('price_php')+'" placeholder="Optional"></label>'+
      '<label>Price note<input name="price_note" maxlength="80" value="'+value('price_note')+'" placeholder="e.g. Check current listing"></label><label>Sort order<input name="sort_order" type="number" min="-100000" max="100000" step="1" value="'+(editing?.sort_order??0)+'"></label></div>'+
      '<label class="admin-wide">Affiliate product URL<input name="affiliate_url" type="url" inputmode="url" value="'+value('affiliate_url')+'" placeholder="https://..." required></label>'+
      '<div class="admin-field-grid"><label>Publication status<select name="status"><option value="draft"'+(editing?.status==='draft'?' selected':'')+'>Draft</option><option value="published"'+(editing?.status==='published'?' selected':'')+'>Published</option><option value="archived"'+(editing?.status==='archived'?' selected':'')+'>Archived</option></select></label>'+
      '<label class="admin-check"><input type="checkbox" name="is_featured"'+(editing?.is_featured?' checked':'')+'> Feature this product</label></div></div>'+
      '<aside class="admin-image-panel">'+image+'<label>Product image<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label><small class="muted">JPG, PNG or WebP · max 5 MB. Images are public when the product is published.</small>'+
      '<label>Image description<input name="image_alt" maxlength="180" value="'+value('image_alt')+'" placeholder="Describe the product image"></label>'+
      (editing?.image_path?'<small class="muted">Current image is retained unless you upload a replacement.</small>':'')+
      '</aside><div class="admin-form-actions"><button type="submit" class="primary">'+(editing?'Save changes':'Save product')+'</button>'+(editing?'<button type="button" data-product-new>Cancel edit</button>':'')+'<small id="affiliateProductMsg" class="muted" role="status"></small></div></form></section>';
    h+='<section class="admin-card admin-product-list"><div class="admin-card-heading"><div><p class="eyebrow">PRODUCT LIBRARY</p><h2>All products <span class="admin-count">'+products.length+'</span></h2><p class="muted">Only published products appear in the public Shop.</p></div><div class="admin-product-totals"><span><b>'+products.filter(x=>x.status==='published').length+'</b> Published</span><span><b>'+products.filter(x=>x.status==='draft').length+'</b> Drafts</span><span><b>'+products.filter(x=>x.status==='archived').length+'</b> Archived</span></div></div>';
    if(!products.length)h+='<div class="admin-empty"><b>Your catalog starts here.</b><p class="muted">Add a fishing product, attach its image and affiliate link, then publish it when it is ready.</p></div>';
    else{
      h+='<div class="admin-product-table-wrap"><table class="admin-product-table"><thead><tr><th>Product</th><th>Status</th><th>Merchant</th><th>Price</th><th>Actions</th></tr></thead><tbody>';
      for(const x of products){
        const img=x.image_path?'<img src="'+esc(productImageUrl(c,x.image_path))+'" alt="" loading="lazy">':'<span class="admin-thumb-empty">—</span>';
        const price=x.price_php!==null&&x.price_php!==''?'₱'+Number(x.price_php).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2}):(x.price_note||'Not set');
        h+='<tr><td><div class="admin-product-cell">'+img+'<div><b>'+esc(x.name)+'</b><small>'+esc(x.category)+(x.is_featured?' · Featured':'')+'</small></div></div></td><td><span class="admin-status status-'+esc(x.status)+'">'+esc(x.status)+'</span></td><td>'+esc(x.merchant_name)+'</td><td>'+esc(price)+'</td><td><div class="admin-row-actions"><button type="button" data-product-edit="'+x.id+'">Edit</button><button type="button" data-product-status="'+(x.status==='published'?'draft':'published')+'" data-id="'+x.id+'">'+(x.status==='published'?'Unpublish':'Publish')+'</button><button type="button" class="danger" data-product-delete="'+x.id+'">Delete</button></div></td></tr>';
      }
      h+='</tbody></table></div>';
    }
    return h+'</section>';
  }
  async function adminOverviewView(c){
    const count = async (table, column, value) => {
      let q=c.from(table).select('id',{count:'exact',head:true});
      if(column)q=q.eq(column,value);
      const r=await q;
      return {value:r.count||0,error:r.error?.message||''};
    };
    const requests=[
      count('community_profiles'),
      count('community_posts'),count('community_posts','status','approved'),count('community_posts','status','pending'),count('community_posts','status','rejected'),count('community_posts','status','hidden'),
      count('community_comments'),count('community_comments','status','approved'),count('community_comments','status','pending'),
      count('community_reports'),count('community_reports','status','open'),
      count('affiliate_products'),count('affiliate_products','status','published'),count('affiliate_products','status','draft'),count('affiliate_products','status','archived'),count('affiliate_products','is_featured',true)
    ];
    const values=await Promise.all(requests),v=values.map(x=>x.value);
    const [members,totalPosts,approvedPosts,pendingPosts,rejectedPosts,hiddenPosts,totalComments,approvedComments,pendingComments,totalReports,openReports,totalProducts,published,drafts,archived,featured]=v;
    const [recentPosts,recentProducts,activity]=await Promise.all([
      c.from('community_posts').select('id,title,category,status,created_at').order('created_at',{ascending:false}).limit(5),
      c.from('affiliate_products').select('id,name,category,status,updated_at,is_featured').order('updated_at',{ascending:false}).limit(5),
      c.from('community_moderation_log').select('id,target_type,action,reason,created_at').order('created_at',{ascending:false}).limit(6)
    ]);
    const pct=(n,total)=>total?Math.round(n/total*100):0;
    const bar=(label,n,total,cls)=>'<div class="admin-bar-row"><div><span>'+label+'</span><b>'+n+'</b></div><div class="admin-bar-track"><i class="'+cls+'" style="width:'+pct(n,total)+'%"></i></div></div>';
    const metric=(label,note,sub,icon)=>'<article class="admin-metric"><small>'+icon+' '+sub+'</small><b>'+note+'</b><span>'+label+'</span></article>';
    let h='<section class="admin-overview-intro"><div><p class="eyebrow">AT A GLANCE</p><h2>Operations overview</h2><p class="muted">A live snapshot of your community health and affiliate catalogue.</p></div><div class="admin-overview-actions"><button type="button" data-admin-section="community" class="primary">Review community</button><button type="button" data-admin-section="products">Manage products</button></div></section>';
    h+='<section class="admin-metrics admin-metrics-six">'+metric('Registered anglers',members,'COMMUNITY','♙')+metric('Total posts',totalPosts,'COMMUNITY','▤')+metric('Awaiting review',pendingPosts+pendingComments,'MODERATION','◷')+metric('Open reports',openReports,'SAFETY','⚑')+metric('Published products',published,'SHOP','▧')+metric('Draft products',drafts,'SHOP','✎')+'</section>';
    h+='<div class="admin-overview-grid">';
    h+='<section class="admin-card admin-overview-card admin-community-pulse"><div class="admin-card-heading"><div><p class="eyebrow">COMMUNITY</p><h2>Community pulse</h2><p class="muted">Content and member activity at a glance.</p></div><button type="button" data-admin-section="community">Open moderation →</button></div><div class="admin-stat-pair"><div><b>'+members+'</b><span>Members</span></div><div><b>'+totalPosts+'</b><span>Posts</span></div><div><b>'+totalComments+'</b><span>Comments</span></div><div><b>'+totalReports+'</b><span>Reports submitted</span></div></div><h3 class="admin-mini-heading">Post status</h3>'+bar('Approved',approvedPosts,totalPosts,'bar-approved')+bar('Pending',pendingPosts,totalPosts,'bar-pending')+bar('Rejected',rejectedPosts,totalPosts,'bar-rejected')+bar('Hidden',hiddenPosts,totalPosts,'bar-hidden')+'</section>';
    h+='<section class="admin-card admin-overview-card admin-moderation-pulse"><div class="admin-card-heading"><div><p class="eyebrow">MODERATION</p><h2>Needs attention</h2><p class="muted">Items waiting for an administrator.</p></div><span class="admin-attention-count">'+(pendingPosts+pendingComments+openReports)+'</span></div><div class="admin-attention-list"><button type="button" data-admin-section="community"><span class="admin-attention-icon">▤</span><span><b>'+pendingPosts+' posts</b><small>Waiting for approval</small></span><span>→</span></button><button type="button" data-admin-section="community"><span class="admin-attention-icon">☷</span><span><b>'+pendingComments+' comments</b><small>Waiting for approval</small></span><span>→</span></button><button type="button" data-admin-section="community"><span class="admin-attention-icon">⚑</span><span><b>'+openReports+' reports</b><small>Open safety reports</small></span><span>→</span></button></div><p class="admin-overview-footnote">Approved comments: <b>'+approvedComments+'</b> · Approved posts: <b>'+approvedPosts+'</b></p></section>';
    h+='<section class="admin-card admin-overview-card admin-shop-pulse"><div class="admin-card-heading"><div><p class="eyebrow">AFFILIATE SHOP</p><h2>Product catalogue</h2><p class="muted">Publication status of your affiliate listings.</p></div><button type="button" data-admin-section="products">Open catalogue →</button></div><div class="admin-shop-total"><b>'+totalProducts+'</b><span>Total products</span></div><div class="admin-stacked-track"><i class="bar-approved" style="width:'+pct(published,totalProducts)+'%"></i><i class="bar-pending" style="width:'+pct(drafts,totalProducts)+'%"></i><i class="bar-hidden" style="width:'+pct(archived,totalProducts)+'%"></i></div><div class="admin-shop-legend"><span><i class="bar-approved"></i> Published <b>'+published+'</b></span><span><i class="bar-pending"></i> Drafts <b>'+drafts+'</b></span><span><i class="bar-hidden"></i> Archived <b>'+archived+'</b></span></div><div class="admin-featured-note"><b>'+featured+'</b> featured product'+(featured===1?'':'s')+' · only published listings appear in the public Shop.</div></section>';
    h+='<section class="admin-card admin-overview-card admin-recent-products"><div class="admin-card-heading"><div><p class="eyebrow">CATALOG ACTIVITY</p><h2>Recently updated products</h2></div><button type="button" data-admin-section="products">View all →</button></div>';
    if(recentProducts.error)h+='<p class="muted">Product activity could not be loaded.</p>';
    else if(!recentProducts.data?.length)h+='<div class="admin-overview-empty">No products yet. Add your first affiliate listing to start the catalogue.</div>';
    else for(const x of recentProducts.data)h+='<div class="admin-recent-row"><span class="admin-recent-symbol">▧</span><div><b>'+esc(x.name)+'</b><small>'+esc(x.category)+(x.is_featured?' · Featured':'')+'</small></div><span class="admin-status status-'+esc(x.status)+'">'+esc(x.status)+'</span></div>';
    h+='</section>';
    h+='<section class="admin-card admin-overview-card admin-recent-community"><div class="admin-card-heading"><div><p class="eyebrow">COMMUNITY ACTIVITY</p><h2>Latest posts</h2></div><button type="button" data-admin-section="community">Review queue →</button></div>';
    if(recentPosts.error)h+='<p class="muted">Community activity could not be loaded.</p>';
    else if(!recentPosts.data?.length)h+='<div class="admin-overview-empty">No community posts have been submitted yet.</div>';
    else for(const x of recentPosts.data)h+='<div class="admin-recent-row"><span class="admin-recent-symbol">▤</span><div><b>'+esc(x.title)+'</b><small>'+esc(x.category)+' · '+new Date(x.created_at).toLocaleDateString('en-PH')+'</small></div><span class="admin-status status-'+esc(x.status)+'">'+esc(x.status)+'</span></div>';
    h+='</section>';
    h+='<section class="admin-card admin-overview-card admin-activity-card"><div class="admin-card-heading"><div><p class="eyebrow">AUDIT TRAIL</p><h2>Recent moderation activity</h2><p class="muted">Latest recorded administrator actions.</p></div></div>';
    if(activity.error)h+='<p class="muted">Moderation history could not be loaded.</p>';
    else if(!activity.data?.length)h+='<div class="admin-overview-empty">No moderation actions recorded yet.</div>';
    else for(const x of activity.data)h+='<div class="admin-timeline-row"><i></i><div><b>'+esc(String(x.action).replace(/_/g,' '))+'</b><small>'+esc(x.target_type)+' · '+new Date(x.created_at).toLocaleString('en-PH')+(x.reason?' · '+esc(x.reason):'')+'</small></div></div>';
    h+='</section></div>';
    return h;
  }
  async function communityAdminView(){
    const c=await ensureCommunityDb(),s=c?await c.auth.getSession():{data:{session:null}};
    communityUser=s.data.session?.user||null;
    if(!communityUser)return '<section class="admin-access-denied admin-login"><p class="eyebrow">PRIVATE ADMIN PORTAL</p><h1>Administrator sign in</h1><p class="muted">This workspace is restricted to authorized ZeroAngler administrators.</p><form class="community-auth" id="adminLoginForm"><label>Email<input id="communityEmail" type="email" autocomplete="username" required></label><label>Password<input id="communityPassword" type="password" autocomplete="current-password" required></label><button class="primary" type="button" data-auth="signin">Sign in securely</button><p id="communityMsg" class="muted" role="status"></p></form></section>';
    if(communityUser.app_metadata?.role!=='admin')return '<section class="admin-access-denied"><p class="eyebrow">RESTRICTED AREA</p><h2>Administrator access required</h2><p class="muted">This account is signed in but does not have the server-managed admin role.</p><button type="button" data-community="signout">Sign out</button></section>';
    if(!adminGateVerified){
      if(adminSessionToken){try{await adminSecurityRequest('verify');adminGateVerified=true;}catch{adminSessionToken='';try{sessionStorage.removeItem('za.admin.session');}catch{}}}
      if(!adminGateVerified)return '<section class="admin-access-denied admin-login admin-passphrase-card"><div class="admin-lock-mark" aria-hidden="true">⌑</div><p class="eyebrow">ZEROANGLER · PRIVATE CONTROL ROOM</p><h1>Welcome back.</h1><p class="muted">Enter your private admin passphrase to unlock the workspace. This is separate from your Community account session.</p><form id="adminPassphraseForm" class="community-auth" novalidate><label>Admin passphrase<input name="passphrase" type="password" minlength="20" maxlength="256" autocomplete="current-password" required placeholder="Enter your private passphrase"></label><button class="primary" type="submit">Unlock admin workspace <span aria-hidden="true">→</span></button><p id="adminPassphraseMsg" class="muted" role="status" aria-live="polite"></p></form><p class="admin-security-note">Protected session · Expires after 8 hours · Failed attempts are rate-limited</p></section>';
    }
    const [posts,comments,reports,products]=await Promise.all([
      c.from('community_posts').select('id',{count:'exact',head:true}).eq('status','pending'),
      c.from('community_comments').select('id',{count:'exact',head:true}).eq('status','pending'),
      c.from('community_reports').select('id',{count:'exact',head:true}).eq('status','open'),
      c.from('affiliate_products').select('id',{count:'exact',head:true}).eq('status','published')
    ]);
    const metrics=[['Pending posts',posts.count||0,'Community'],['Pending comments',comments.count||0,'Community'],['Open reports',reports.count||0,'Safety'],['Published products',products.count||0,'Shop']];
    let h='<section class="admin-hero"><div><p class="eyebrow">ZEROANGLER CONTROL ROOM</p><h1>Admin workspace</h1><p>One place to monitor community health, moderate content and manage the affiliate shop.</p></div><div class="admin-hero-actions"><span class="admin-secure-pill">● Passphrase verified</span><button type="button" data-admin-lock>Lock workspace</button></div></section>'+
      '<section class="admin-metrics">'+metrics.map(([label,note,sub])=>'<article class="admin-metric"><small>'+esc(sub)+'</small><b>'+note+'</b><span>'+esc(label)+'</span></article>').join('')+'</section>'+
      '<section class="admin-workspace" id="adminWorkspace"><div class="admin-workspace-nav"><p class="eyebrow">WORKSPACE</p><button type="button" data-admin-section="overview" class="'+(adminSection==='overview'?'active':'')+'"><span>▦</span> Overview</button><button type="button" data-admin-section="community" class="'+(adminSection==='community'?'active':'')+'"><span>◫</span> Community moderation</button><button type="button" data-admin-section="products" class="'+(adminSection==='products'?'active':'')+'"><span>▧</span> Affiliate products</button><p class="admin-workspace-note">Changes are protected by Supabase row-level security.</p></div><div class="admin-resize-handle" id="adminResize" role="separator" aria-label="Resize admin sidebar" aria-orientation="vertical" aria-valuemin="190" aria-valuemax="380" tabindex="0"></div><div class="admin-workspace-content '+(adminSection==='overview'?'admin-overview-content':'')+'">'+(adminSection==='products'?await affiliateProductManager(c):adminSection==='community'?await communityModerationView(c):await adminOverviewView(c))+'</div></section>';
    return h;
  }
  async function saveAffiliateProduct(form){
    const c=communityDb(),fd=new FormData(form),status=$('#affiliateProductMsg'),button=form.querySelector('button[type="submit"]');
    if(!communityUser||communityUser.app_metadata?.role!=='admin')throw new Error('Admin authorization is required.');
    const name=String(fd.get('name')||'').trim(),category=String(fd.get('category')||'').trim(),merchant=String(fd.get('merchant_name')||'').trim(),url=String(fd.get('affiliate_url')||'').trim();
    if(name.length<2||!category||!merchant)throw new Error('Enter a product name, category and merchant.');
    let safeUrl='';if(url){try{const parsed=new URL(url);if(parsed.protocol!=='https:')throw 0;safeUrl=parsed.href;}catch{throw new Error('Use a valid HTTPS affiliate URL.');}}
    if(fd.get('status')==='published'&&!safeUrl)throw new Error('Add a valid HTTPS affiliate URL before publishing.');
    const id=editingProductId||crypto.randomUUID(),old=(await c.from('affiliate_products').select('image_path').eq('id',id).maybeSingle()).data?.image_path||'';
    let imagePath=old,uploadedPath='';
    const file=fd.get('image');
    if(file&&file.size){
      if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Choose a JPG, PNG or WebP image up to 5 MB.');
      const safeDataUrl=await shrink(file),blob=await (await fetch(safeDataUrl)).blob(),path='products/'+id+'/'+crypto.randomUUID()+'.jpg';
      const upload=await c.storage.from('shop-products').upload(path,blob,{contentType:'image/jpeg',upsert:false});
      if(upload.error)throw upload.error;
      imagePath=path;uploadedPath=path;
    }
    const payload={
      name,slug:slugifyProduct(String(fd.get('slug')||'').trim()||name),description:String(fd.get('description')||'').trim(),
      category,brand:String(fd.get('brand')||'').trim(),merchant_name:merchant,
      price_php:fd.get('price_php')===''?null:Number(fd.get('price_php')),price_note:String(fd.get('price_note')||'').trim(),
      affiliate_url:safeUrl,image_path:imagePath,image_alt:String(fd.get('image_alt')||'').trim(),
      status:String(fd.get('status')||'draft'),is_featured:fd.get('is_featured')==='on',
      sort_order:Number(fd.get('sort_order')||0),updated_at:new Date().toISOString()
    };
    if(!Number.isFinite(payload.sort_order)||!Number.isFinite(payload.price_php??0))throw new Error('Check the price and sort order fields.');
    if(!old)payload.created_by=communityUser.id;
    button.disabled=true;button.textContent='Saving…';if(status)status.textContent='Saving product securely…';
    try{
      const result=editingProductId?await c.from('affiliate_products').update(payload).eq('id',id).select().single():await c.from('affiliate_products').insert(payload).select().single();
      if(result.error)throw result.error;
      if(uploadedPath&&old&&old!==uploadedPath)await c.storage.from('shop-products').remove([old]);
      editingProductId=null;adminNotice='Product saved successfully.';await render();
    }catch(error){if(uploadedPath)await c.storage.from('shop-products').remove([uploadedPath]);throw error;}
  }
  async function changeAffiliateProductStatus(id,status){
    if(!communityUser||communityUser.app_metadata?.role!=='admin')return;
    const c=communityDb(),row=await c.from('affiliate_products').select('affiliate_url').eq('id',id).maybeSingle();
    if(status==='published'&&!/^https:\/\//i.test(row.data?.affiliate_url||'')){alert('Add a valid HTTPS affiliate URL before publishing.');return;}
    const r=await c.from('affiliate_products').update({status,updated_at:new Date().toISOString()}).eq('id',id);
    if(r.error){alert(r.error.message);return;}adminNotice='Product status updated.';render();
  }
  async function deleteAffiliateProduct(id){
    if(!communityUser||communityUser.app_metadata?.role!=='admin'||!confirm('Delete this product from the catalog? This cannot be undone.'))return;
    const c=communityDb(),row=await c.from('affiliate_products').select('image_path').eq('id',id).maybeSingle();
    const r=await c.from('affiliate_products').delete().eq('id',id);
    if(r.error){alert(r.error.message);return;}
    if(row.data?.image_path)await c.storage.from('shop-products').remove([row.data.image_path]);
    adminNotice='Product deleted.';render();
  }
  async function moderateCommunity(type,id,status){if(!communityUser||communityUser.app_metadata?.role!=='admin')return;const c=communityDb(),table=type==='post'?'community_posts':type==='comment'?'community_comments':'community_reports',r=await c.from(table).update({status,reviewed_at:new Date().toISOString(),reviewed_by:communityUser.id}).eq('id',id);if(r.error){alert(r.error.message);return;}await c.from('community_moderation_log').insert({moderator_id:communityUser.id,target_type:type,target_id:id,action:type==='report'?'dismiss_report':status==='hidden'?'hide':status==='approved'?'approve':'reject'});render();}
  async function createCommunityPost(form){const c=communityDb(),fd=new FormData(form),file=fd.get('photo'),title=String(fd.get('title')||'').trim(),body=String(fd.get('body')||'').trim();if(title.length<4||title.length>120||!body||body.length>4000)throw new Error('Check the title and post text.');let image_path=null;if(file&&file.size){if(file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('Choose JPG, PNG or WebP up to 5 MB.');const safeDataUrl=await shrink(file),safeBlob=await (await fetch(safeDataUrl)).blob();image_path=communityUser.id+'/'+crypto.randomUUID()+'.jpg';const u=await c.storage.from('community-media').upload(image_path,safeBlob,{contentType:'image/jpeg',upsert:false});if(u.error)throw u.error;}const r=await c.from('community_posts').insert({author_id:communityUser.id,title,body,category:fd.get('category'),image_path,status:'pending'});if(r.error)throw r.error;render();}

  // Static affiliate catalogue: no database, API, account, or paid integration.
  // Add your own products here. Only HTTPS merchant and image URLs are accepted.
  const SHOP_PRODUCTS = [
    // Example:
    // { name: 'Example lure', category: 'Lures', brand: 'Brand', description: 'Short description', merchant_name: 'Shopee', price_note: 'Check store price', affiliate_url: 'https://shopee.ph/your-affiliate-link', image_url: 'https://example.com/product.jpg', featured: false }
  ];

  async function shopView() {
    const products = SHOP_PRODUCTS.filter(p => p && p.name && /^https:\/\//i.test(String(p.affiliate_url || '')));
    const categories = [...new Set(products.map(p => String(p.category || 'Other')).filter(Boolean))];
    let h = '<section class="shop-hero"><div><h1>Gear up for your next cast.</h1><p>Tackle picked by ZeroAngler, with links to the stores that sell it.</p></div><div class="shop-hero-aside"><button type="button" class="primary" data-tab="gear">Build my gear setup</button></div></section>';
    if (!products.length) {
      h += '<section class="shop-empty"><h2>No picks yet</h2><p class="muted">We have not added any products yet. Check back soon.</p></section>';
    } else {
      h += '<section class="shop-catalog"><div class="shop-section-head"><div><h2>Fishing gear worth a closer look</h2><p class="muted">' + products.length + ' curated ' + (products.length === 1 ? 'pick' : 'picks') + '</p></div></div><div class="shop-filter-row"><label>Category <select id="shopCategory"><option value="">All categories</option>' + categories.map(x => '<option value="' + esc(x) + '">' + esc(x) + '</option>').join('') + '</select></label><label class="shop-search-label">Search <input id="shopSearch" type="search" placeholder="Search products, brands or stores"></label></div><div class="shop-product-grid">';
      for (const p of products) {
        const merchant = String(p.merchant_name || 'View store'), category = String(p.category || 'Other'), url = String(p.affiliate_url);
        const imageUrl = /^https:\/\//i.test(String(p.image_url || '')) ? String(p.image_url) : '';
        const searchable = [p.name, p.brand, merchant, p.description, category].join(' ').toLowerCase();
        h += '<article class="shop-product-card" data-category="' + esc(category.toLowerCase()) + '" data-search="' + esc(searchable) + '">' +
          '<div class="shop-product-image">' + (imageUrl ? '<img src="' + esc(imageUrl) + '" alt="' + esc(p.image_alt || p.name) + '" loading="lazy" referrerpolicy="no-referrer">' : '<div class="shop-product-image-empty">ZEROANGLER</div>') + (p.featured ? '<span class="shop-featured">Featured</span>' : '') + '</div>' +
          '<div class="shop-product-copy"><small class="shop-product-category">' + esc(category) + '</small><h3>' + esc(p.name) + '</h3>' + (p.brand ? '<p class="shop-product-brand">' + esc(p.brand) + '</p>' : '') + '<p class="shop-product-description">' + esc(p.description || '') + '</p><div class="shop-product-bottom">' + (p.price_note ? '<b class="shop-price">' + esc(p.price_note) + '</b>' : '<b class="shop-price">See store price</b>') + '<span>' + esc(merchant) + '</span></div><a class="shop-product-link" href="' + esc(url) + '" target="_blank" rel="sponsored noopener noreferrer">View at ' + esc(merchant) + ' <span aria-hidden="true">↗</span></a></div></article>';
      }
      h += '</div><p id="shopNoResults" class="muted" hidden>No products match that search. Try another keyword or category.</p></section>';
    }
    h += '<section class="shop-disclosure"><b>Affiliate disclosure</b><p class="muted">Some links may be affiliate links. ZeroAngler may earn a commission if you make a qualifying purchase, at no additional cost to you. Product details and prices can change; confirm them with the seller before buying.</p></section>';
    if (products.length) h += '<section class="shop-note"><div><h2>Not sure what fits your setup?</h2><p class="muted">Save your reel type, rod ratings and line details in Gear to make product choices more relevant.</p></div><button type="button" data-tab="gear">Open Gear setup</button></section>';
    return h;
  }

  /* ---------- render ---------- */
  const isAdminRoute = /(?:^|\/)admin\.html$/i.test(location.pathname);
  if (isAdminRoute) document.body.classList.add('admin-route');
  let tab = isAdminRoute ? 'admin' : 'forecast', renderSeq = 0, splashDismissed = false;
    function hideLaunchSplash() {
    if (splashDismissed) return; splashDismissed = true;
    const splash = $('#launchSplash'); if (!splash) return;
    splash.classList.add('is-leaving');
    setTimeout(() => splash.remove(), 520);
  }
  setTimeout(hideLaunchSplash, 7000);
  function initAdminResize() {
    const workspace = $('#adminWorkspace'), handle = $('#adminResize');
    if (!workspace || !handle) return;
    const clamp = value => Math.max(190, Math.min(380, value));
    let width = Number(store.get('adminSidebarWidth', 236));
    if (!Number.isFinite(width)) width = 236;
    width = clamp(width);
    workspace.style.setProperty('--admin-sidebar-width', width + 'px');
    handle.setAttribute('aria-valuenow', String(Math.round(width)));
    let dragging = false;
    handle.addEventListener('pointerdown', event => {
      if (window.matchMedia('(max-width:760px)').matches) return;
      dragging = true; handle.setPointerCapture(event.pointerId);
      workspace.classList.add('is-resizing'); event.preventDefault();
    });
    handle.addEventListener('pointermove', event => {
      if (!dragging) return;
      const rect = workspace.getBoundingClientRect();
      width = clamp(event.clientX - rect.left);
      workspace.style.setProperty('--admin-sidebar-width', width + 'px');
      handle.setAttribute('aria-valuenow', String(Math.round(width)));
    });
    const finish = () => {
      if (!dragging) return;
      dragging = false; workspace.classList.remove('is-resizing');
      store.set('adminSidebarWidth', Math.round(width));
    };
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
    handle.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      width = event.key === 'Home' ? 190 : event.key === 'End' ? 380 : clamp(width + (event.key === 'ArrowRight' ? 12 : -12));
      workspace.style.setProperty('--admin-sidebar-width', width + 'px');
      handle.setAttribute('aria-valuenow', String(Math.round(width)));
      store.set('adminSidebarWidth', Math.round(width));
    });
  }
  async function render() {
    const seq = ++renderSeq, t = tab;
    if (t === 'forecast' && loadingForecast) $('#view').innerHTML = forecastSkeleton();
    else if (t === 'trips') $('#view').innerHTML = tripsSkeleton();
    let html;
    try { html = t === 'forecast' ? forecastView() : t === 'shop' ? await shopView() : t === 'trips' ? await tripsView() : t === 'community' ? await communityView() : t === 'admin' ? await communityAdminView() : t === 'gear' ? gearView() : aboutView(); }
    catch (error) {
      if (t !== 'community' && t !== 'admin' && t !== 'shop') throw error;
      html = '<section class="community-error"><h2>Community could not load</h2><p class="muted">'+esc(error?.message||'The Community service did not respond.')+'</p><button class="primary" type="button" data-community="retry">Retry Community</button></section>';
    }
    if (seq !== renderSeq) return;
    $('#view').className = 'wrap view-grid view-' + t;
    $('#view').innerHTML = html;
    $('#placeName').textContent = place.name;
    $('#placeSub').textContent = place.lat.toFixed(3) + ', ' + place.lon.toFixed(3) + (spotNear(place) ? ' · saved' : '');
    document.querySelectorAll('nav button').forEach(b => (b.hasAttribute('data-home') ? (t === 'forecast' || t === 'about') : b.dataset.tab === t) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    if (t === 'admin') initAdminResize();
    hideLaunchSplash();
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
  let map = null, pin = null, userLocationMarker = null;
  const addTag = (tag, attrs) => new Promise((res, rej) => {
    const e = document.createElement(tag); let settled = false;
    const finish = (error) => { if (settled) return; settled = true; clearTimeout(timer); e.onload = e.onerror = null; if (error) { e.remove(); rej(error); } else res(e); };
    const timer = setTimeout(() => finish(new Error('External resource timed out. Check your connection or content blocker.')), 12000);
    Object.assign(e, attrs, { onload: () => finish(), onerror: () => finish(new Error('External resource could not be loaded. Check your connection or content blocker.')) });
    document.head.appendChild(e);
  });
  async function showMap() {
    $('#map').hidden = false;
    $('#mapDlg').classList.remove('is-expanded'); const expand=$('#mapExpand'); if(expand){expand.textContent='Full screen';expand.setAttribute('aria-pressed','false');}
    $('#mapDlg').showModal(); $('#mapStatus').textContent='Loading detailed map…';
    try {
      if(!window.L){const base='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';await addTag('link',{rel:'stylesheet',href:base+'leaflet.min.css'});await addTag('script',{src:base+'leaflet.min.js'});}
      if(!map){map=L.map('map',{zoomControl:true,preferCanvas:true});L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap contributors'}).addTo(map);map.on('click',e=>{const p=e.latlng.wrap();if(pin)pin.remove();pin=L.circleMarker(p,{radius:9,color:'#e46b36',weight:3,fillColor:'#f6bf4b',fillOpacity:.95}).addTo(map);$('#usePin').hidden=false;$('#usePin').onclick=()=>{$('#mapDlg').close();setPlace({name:'Pinned spot',lat:p.lat,lon:p.lng});};});}
      map.setView([place.lat,place.lon],12);setTimeout(()=>map.invalidateSize(),120);$('#mapStatus').textContent=place.name+' · Zoom and tap to drop a pin';
    }catch{$('#mapStatus').textContent='The map needs a connection. Try again when online.';}
  }
  function centerMapOnUser(){const status=$('#mapStatus');if(!navigator.geolocation){status.textContent='Location is not available in this browser.';return;}status.textContent='Finding your location…';navigator.geolocation.getCurrentPosition(p=>{const ll=[p.coords.latitude,p.coords.longitude];map.setView(ll,15,{animate:true});if(userLocationMarker)userLocationMarker.remove();userLocationMarker=L.circleMarker(ll,{radius:8,color:'#fff',weight:3,fillColor:'#168b9a',fillOpacity:1}).addTo(map).bindPopup('Your current location');status.textContent='Centered on your current location.';},()=>{status.textContent='Location not shared. Showing the selected area instead.';},{enableHighAccuracy:true,timeout:12000,maximumAge:30000});}

  /* ---------- events ---------- */
  document.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (b.id === 'themeToggle') {
      themeMode = themeMode === 'system' ? 'light' : themeMode === 'light' ? 'dark' : 'system';
      store.set('theme', themeMode); const header = document.querySelector('header'); if (header) header.scrollLeft = 0; applyTheme(); animateThemeWave(); return;
    }
    if (d.community === 'compose') { const panel=b.closest('.community-compose')?.querySelector('.community-compose-expanded'); if(panel){panel.hidden=!panel.hidden;b.setAttribute('aria-expanded',String(!panel.hidden)); } }
    else if (d.community === 'retry') { try { await ensureCommunityDb(); await render(); } catch { const status=$('#view .community-error'); if(status)status.querySelector('p').textContent='Still unable to load Community. Check your connection or content blocker, then retry.'; } }
    else if (b.hasAttribute('data-home')) { tab = 'forecast'; render(); scrollTo(0, 0); }
    else if (d.geartab) { gearTab = d.geartab; render(); }
    else if (d.tab) { tab = d.tab; render(); scrollTo(0, 0); }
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
    else if (d.act === 'retry') load();

    else if (d.act === 'install') openInstallDialog();
    else if (d.act === 'installClose') { $('#installDlg').close(); store.set('installPromptLastShown', Date.now()); }
    else if (d.act === 'installConfirm') await requestInstall();
    else if (d.act === 'loc') { drawSpots(); $('#results').innerHTML = ''; $('#locMsg').textContent = ''; $('#map').hidden = true; $('#usePin').hidden = true; dlg().showModal(); }
    else if (d.act === 'close') dlg().close();
    else if (d.act === 'detect') detect();
    else if (d.act === 'map') showMap();
    else if (d.act === 'mapCenter') centerMapOnUser();
    else if (d.act === 'mapExpand') { const dlg=$('#mapDlg'), expanded=dlg.classList.toggle('is-expanded'), control=$('#mapExpand'); control.textContent=expanded?'Exit full screen':'Full screen'; control.setAttribute('aria-pressed',String(expanded)); setTimeout(()=>{if(map)map.invalidateSize();},180); }
    else if (d.act === 'mapClose') { $('#mapDlg').classList.remove('is-expanded'); $('#mapDlg').close(); }
    else if (d.auth === 'signin' || d.auth === 'signup' || d.auth === 'reset') { setCommunityAuthMode(d.auth); communityAuth(d.auth); }
    else if (d.community === 'signout') {await lockAdminWorkspace();if(communityClient)await communityClient.auth.signOut();communityUser=null;communityProfile=null;render();}
    else if (b.hasAttribute('data-admin-lock')) await lockAdminWorkspace();
    else if (d.adminSection) { adminSection=d.adminSection; editingProductId=null; adminNotice=''; render(); }
    else if (b.hasAttribute('data-product-new')) { editingProductId=null; render(); }
    else if (d.productEdit) { editingProductId=d.productEdit; adminNotice=''; render(); }
    else if (d.productStatus) await changeAffiliateProductStatus(d.id,d.productStatus);
    else if (d.productDelete) await deleteAffiliateProduct(d.productDelete);
    else if (d.moderate) moderateCommunity(d.moderate,d.id,d.status);
    else if (d.act === 'save') {
      const name = $('#spotName').value.trim(); if (!name) return;
      const s = spotNear(place); if (s) s.name = name.slice(0, 60); else spots.push({ ...place, name: name.slice(0, 60), obs: [] });
      place.name = name.slice(0, 60); store.set('spots', spots); store.set('place', place); drawSpots();
      $('#placeName').textContent = place.name;
      $('#placeSub').textContent = place.lat.toFixed(3) + ', ' + place.lon.toFixed(3) + ' · saved';
      $('#locMsg').textContent = 'Spot saved. Your current form entries were kept.';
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
    else if (f.id === 'communityProfileForm') { await saveCommunityProfile(f); }
    else if (f.id === 'passwordRecoveryForm') {
      const password=String(v.password||''),confirmPassword=String(v.confirm||''),c=await ensureCommunityDb(),status=$('#passwordRecoveryMsg');
      if(password.length<8||password!==confirmPassword){status.textContent=password.length<8?'Use at least 8 characters.':'The passwords do not match.';return;}
      try {
        const result=await c.auth.updateUser({password});
        if(result.error){status.textContent=result.error.message;return;}
        passwordRecovery=false;status.textContent='Password updated successfully. Your new password is ready to use.';f.querySelector('button').disabled=true;
      } catch(error) { status.textContent=error?.message||'Could not update your password. Check your connection and try again.'; }
    }
    else if (f.id === 'adminPassphraseForm') {
      const button=f.querySelector('button[type="submit"]'),status=$('#adminPassphraseMsg'),passphrase=String(v.passphrase||'');
      if(passphrase.length<20){status.textContent='Use your full passphrase (at least 20 characters).';return;}
      button.disabled=true;button.textContent='Verifying…';status.textContent='Checking your private admin credential…';
      try{
        const result=await adminSecurityRequest('login',passphrase);
        adminSessionToken=result.token;adminGateVerified=true;
        try{sessionStorage.setItem('za.admin.session',adminSessionToken);}catch{}
        f.reset();await render();
      }catch(error){status.textContent=error?.message||'Could not verify your passphrase.';button.disabled=false;button.textContent='Unlock admin workspace →';}
    }
    else if (f.id === 'affiliateProductForm') {
      const button=f.querySelector('button[type=\"submit\"]'),status=$('#affiliateProductMsg');button.disabled=true;
      try{await saveAffiliateProduct(f);}catch(error){if(status)status.textContent=error?.message||'Could not save this product. Please try again.';button.disabled=false;button.textContent=editingProductId?'Save changes':'Save product';}
    }
    else if (f.id === 'communityPostForm') {
      const button=f.querySelector('button[type="submit"]'),status=$('#communityMsg');
      button.disabled=true;button.textContent='Submitting…';
      try { await createCommunityPost(f); }
      catch(error) { status.textContent=error?.message||'The post could not be submitted. Please retry.';button.disabled=false;button.textContent='Submit for review'; }
    }
    else if (f.classList.contains('community-report-form')) {
      const c=await ensureCommunityDb(),postId=f.dataset.post,reason=String(v.reason||'other'),details=String(v.details||'').trim();
      const result=await c.from('community_reports').insert({reporter_id:communityUser.id,post_id:postId,reason,details:details||null,status:'open'});
      if(result.error){const button=f.querySelector('button');button.disabled=false;button.textContent=result.error.code==='23505'?'Already reported':'Try report again';return;}
      f.innerHTML='<p class="muted" role="status">Report sent to the moderation team. Thank you.</p>';
    }
    else if (f.classList.contains('community-comment-form')) {
      const c=await ensureCommunityDb(),result=await c.from('community_comments').insert({post_id:f.dataset.post,author_id:communityUser.id,body:String(v.body||'').trim(),status:'pending'});
      if(result.error){f.querySelector('button').disabled=false;f.querySelector('button').textContent='Try again';return;}
      await render();
    }
    else if (f.id === 'gearForm') { gear = { ...gear, ...v, reelType: v.reelType || 'spinning' }; store.set('gear', gear); $('#gearMsg').textContent = 'Setup saved.'; }
    else if (f.id === 'tripForm') {
      const t = new Date(v.when).getTime(), count = Number(v.count), say = s => { $('#tripMsg').textContent = s; };
      if (!Number.isFinite(t) || t > Date.now() + 60e3) return say('Pick a time that has already happened.');
      if (!Number.isInteger(count) || count < 0) return say('Fish caught must be 0 or more.');
      const btn = f.querySelector('button'); btn.disabled = true;
      try {
        const photo = v.photo && v.photo.size ? await shrink(v.photo) : '';
        await putTrip({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), t, count, species: v.species.trim(), lure: v.lure.trim(), hours: +v.hours > 0 ? +v.hours : null, kept: v.kept, lengthCm: +v.lengthCm > 0 ? +v.lengthCm : null, weightKg: +v.weightKg > 0 ? +v.weightKg : null, color: v.color.trim(), clarity: v.clarity, method: v.method, approach: v.approach, notes: v.notes.trim(), photo, spot: place.name, lat: place.lat, lon: place.lon, cond: conditions(t) });
        render();
      } catch { say('Could not save. Try a different photo or free up storage.'); btn.disabled = false; }
    }
  });
  document.addEventListener('input', e => { if (e.target.closest('#lineCareCalculator')) updateLineCareEstimate(); });
  document.addEventListener('change', async e => {
    const el = e.target;
    if(el.id==='shopSearch'||el.id==='shopCategory')filterShopProducts();
    if (el.id === 'techniqueSearch') { store.set('techniqueSearch', el.value); filterTechniqueCards(); }
    if (el.id === 'depth') { depth = el.value; store.set('depth', depth); render(); }
    if (el.id === 'clarity') { clarity = el.value; store.set('clarity', clarity); render(); }
    if (el.id === 'fishingSpot') { fishingSpot = el.value; store.set('fishingSpot', fishingSpot); render(); }
    if (el.id === 'waterType') { waterType = el.value; store.set('waterType', waterType); render(); }
    if (el.id === 'maintenanceReel') { maintReel = el.value; render(); }
    if (el.id === 'maintenanceLubricant') { maintLub = el.value; render(); }
    if (el.id === 'techniqueCategory') { store.set('techniqueCategory', el.value); render(); }
    if (el.name === 'reelType' && el.form?.id === 'gearForm') { gear = { ...gear, ...Object.fromEntries(new FormData(el.form)), reelType: el.value }; render(); }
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
    if(el.id==='shopSearch'||el.id==='shopCategory')filterShopProducts();
    if (el.id === 'g') $('#oz').value = el.value === '' ? '' : (el.value / 28.3495).toFixed(3);
    if (el.id === 'oz') $('#g').value = el.value === '' ? '' : (el.value * 28.3495).toFixed(1);
  });

  function filterTechniqueCards(){const q=($('#techniqueSearch')?.value||'').trim().toLowerCase(),cat=$('#techniqueCategory')?.value||'all';let shown=0;document.querySelectorAll('[data-technique-card]').forEach(card=>{const ok=(cat==='all'||card.dataset.category===cat)&&(!q||card.textContent.toLowerCase().includes(q));card.hidden=!ok;if(ok)shown++;});let empty=$('#techniqueEmpty');if(!empty&&shown===0){const list=document.querySelector('.technique-list');if(list){empty=document.createElement('p');empty.id='techniqueEmpty';empty.className='muted';empty.textContent='No techniques match that search. Try another word or category.';list.append(empty);}}else if(empty)empty.hidden=shown>0;}
    function filterShopProducts(){const q=($('#shopSearch')?.value||'').trim().toLowerCase(),cat=($('#shopCategory')?.value||'').toLowerCase();let shown=0;document.querySelectorAll('.shop-product-card').forEach(card=>{const ok=(!q||card.dataset.search.includes(q))&&(!cat||card.dataset.category===cat);card.hidden=!ok;if(ok)shown++;});const empty=$('#shopNoResults');if(empty)empty.hidden=shown>0;}
  openDb().then(x => { db = x; load(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
