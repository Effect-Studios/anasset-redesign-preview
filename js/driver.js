/* Anasset Driver: simple design (19 Dec 2026). Sample data only.
   Rules: one job per screen, one big value at most, rows not cards, one button at the bottom. */
(function () {
  'use strict';
  const ic = U.ic;

  // ---------- sample data ----------
  const TRIP = {
    id: 'DOSZF1626', type: 'Bulk cylinders', truck: 'Isuzu NQR · GT 4821-21',
    driver: 'Kojo Asante', assistant: 'Yaw Boateng',
    pickup: { name: 'Anasset Depot', addr: 'Spintex Road, Accra' },
    station: { name: 'Awudome Loading Station', addr: 'Awudome Estates, Accra', loaded: '14.5 kg × 30 · 6 kg × 10 · 50 kg × 4' },
    stops: [
      { name: 'Mawuli Gas Retail', addr: 'Kpone Junction, Kpone', ref: 'ORD-2218', lines: '14.5 kg × 10 · 6 kg × 4', done: 'Delivered 14 · Collected 6' },
      { name: 'Adjoa Mensah Enterprises', addr: 'Plot 14 Ashaiman Road, Tema', ref: 'ORD-2231', lines: '14.5 kg × 12 · 6 kg × 6', done: 'Delivered 18 · Collected 5' },
      { name: 'Grace Chop Bar', addr: 'Community 11, Tema', ref: 'ORD-2240', lines: '14.5 kg × 8', done: 'Delivered 8' },
      { name: 'Tema General Hospital Kitchen', addr: 'Hospital Road, Tema', ref: 'ORD-2244', lines: '50 kg × 4', done: 'Delivered 4 · Collected 4' }
    ]
  };
  const cylCount = lines => lines.split(' · ').reduce((a, x) => a + (parseInt(x.split('×')[1], 10) || 0), 0);

  function fresh() {
    return {
      sizes: [
        { size: '14.5', ordered: 12, count: 12, codes: ['ANS-145-00921', 'ANS-145-00918', 'ANS-145-00977', 'ANS-145-00909', 'ANS-145-01033', 'ANS-145-01046', 'ANS-145-01052'], pend: ['ANS-145-01052'] },
        { size: '6', ordered: 6, count: 6, codes: [], pend: [] }
      ],
      si: 0, mode: 'scan', typed: '', err: '',
      empties: [{ size: '14.5', own: 3, codes: ['ANS-145-01877', 'ANS-145-01902'] }, { size: '6', own: 0, codes: [] }],
      ei: 0, waybill: true, extra: false, comment: '', stopReason: 'Vehicle check', cancelReason: 'Faulty vehicle', parkName: ''
    };
  }
  P.st = P.st || {};
  P.st.drv = fresh();
  const D = () => P.st.drv;

  // ---------- actions ----------
  P.act('toast', (msg) => { P.st.toast = msg; setTimeout(() => { if (P.st.toast === msg) { P.st.toast = null; P.render(); } }, 2600); });
  P.act('drvCount', (d) => { const s = D().sizes[D().si]; s.count = Math.max(s.codes.length, Math.min(s.ordered, s.count + Number(d))); D().err = ''; });
  P.act('drvMode', (m) => { D().mode = m; D().err = ''; });
  P.act('drvAddCode', () => {
    const s = D().sizes[D().si];
    const n = 'ANS-145-0' + (1060 + s.codes.length);
    if (s.codes.length >= s.count) { D().err = 'Codes cannot be more than the count.'; return; }
    s.codes.push(n); s.pend.push(n); D().err = '';
  });
  P.act('drvDupCode', () => { D().err = 'This code is already recorded.'; });
  P.act('drvRemoveCode', (code) => { const s = D().sizes[D().si]; s.codes = s.codes.filter(c => c !== code); s.pend = s.pend.filter(c => c !== code); });
  P.act('drvRemoveECode', (code) => { const e = D().empties[D().ei]; e.codes = e.codes.filter(c => c !== code); });
  P.act('drvSize', (d) => { D().si = Math.max(0, Math.min(D().sizes.length - 1, D().si + Number(d))); D().err = ''; });
  P.act('drvSetSize', (i) => { D().si = Math.max(0, Math.min(D().sizes.length - 1, Number(i))); D().err = ''; });
  P.act('drvShort', () => { D().sizes[0].count = 10; });
  P.act('drvFull', () => { D().sizes[0].count = 12; });
  P.act('drvOwn', (d) => { const e = D().empties[D().ei]; e.own = Math.max(0, e.own + Number(d)); });
  P.act('drvESize', (d) => { D().ei = Math.max(0, Math.min(1, D().ei + Number(d))); });
  P.act('drvSetESize', (i) => { D().ei = Math.max(0, Math.min(1, Number(i))); });
  P.act('drvWaybill', () => { D().waybill = !D().waybill; });
  P.act('drvReset', () => { P.st.drv = fresh(); });

  const toastHtml = () => P.st.toast ? U.snack(P.st.toast) : '';
  const withToast = fn => c => fn(c) + toastHtml();

  // Row with a coloured or custom lead (U.row only takes a plain icon).
  function lead(html, o) {
    const h = U.row(o);
    const i = h.indexOf('>') + 1;
    return h.slice(0, i) + html + h.slice(i);
  }
  const iconTone = (name, tone) => ic(name, (tone === 'ok' || tone === 'now' ? 'fill ' : '') + (tone ? 'drv-' + tone : ''));

  // ---------- trip phases ----------
  // done: stops delivered; cur: stop being served (-1 none); truck: where the truck is on the map.
  const PH = {
    none: { bare: true, done: 0, cur: -1, truck: 'station' },
    'upnext-early': { done: 0, cur: -1, truck: 'depot' },
    'upnext-due': { done: 0, cur: -1, truck: 'depot' },
    transit: { done: 0, cur: -1, truck: 'toStation', drive: true },
    station: { done: 0, cur: -1, truck: 'station' },
    loading: { done: 0, cur: -1, truck: 'station' },
    proceed: { done: 1, cur: 1, truck: 'prev', drive: true },
    enroute: { done: 1, cur: 1, truck: 'between', drive: true },
    arrived: { done: 1, cur: 1, truck: 'at' },
    unloading: { done: 1, cur: 1, truck: 'at' },
    assistant: { done: 1, cur: 1, truck: 'at' },
    refill: { done: 1, cur: 1, truck: 'station', drive: true },
    checkin: { done: 1, cur: 1, truck: 'between' },
    stop: { done: 1, cur: 1, truck: 'between' },
    'return': { done: 4, cur: -1, truck: 'toPark', drive: true },
    complete: { done: 4, cur: -1, truck: 'park' }
  };
  const where = (phase, k) => {
    const ph = PH[phase] || PH.unloading;
    const own = k !== undefined && ph.cur >= 0;
    return { ph, cur: own ? k : ph.cur, done: own ? k : ph.done };
  };

  // ---------- map: light and quiet ----------
  function mapSvg(phase, k, aspect) {
    const { ph, cur, done } = where(phase, k);
    const vbH = Math.max(360, Math.round(600 / Math.max(0.4, aspect || 1)));
    const vbY = 205 - Math.round(vbH / 2);
    const yb = vbY + vbH;
    const ST = [80, 125], PK = [545, 300], S = [[165, 220], [300, 150], [425, 220], [520, 125]];
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const c0 = Math.max(0, cur);
    const truck = { depot: [44, 205], toStation: [56, 180], station: ST, prev: S[Math.max(0, c0 - 1)], between: mid(S[Math.max(0, c0 - 1)], S[c0]), at: S[c0], toPark: mid(S[3], PK), park: PK }[ph.truck] || ST;
    const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    let s = '<svg viewBox="0 ' + vbY + ' 600 ' + vbH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Route map">' +
      '<rect class="drv-m-bg" x="-20" y="' + (vbY - 20) + '" width="640" height="' + (vbH + 40) + '"/>' +
      '<path class="drv-m-water" d="M-20 365 C110 325 230 405 360 375 S560 330 640 365 L640 ' + (yb + 40) + ' L-20 ' + (yb + 40) + 'Z"/>' +
      '<rect class="drv-m-park" x="330" y="20" width="110" height="70" rx="12"/><rect class="drv-m-park" x="70" y="250" width="70" height="52" rx="12"/><rect class="drv-m-park" x="470" y="-80" width="90" height="80" rx="12"/><rect class="drv-m-park" x="200" y="-110" width="80" height="60" rx="12"/>' +
      '<g class="drv-m-road" stroke-width="7"><path d="M-20 170 L620 150"/><path d="M250 -600 L270 900"/><path d="M480 -600 L460 900"/><path d="M-20 -40 L620 -10"/><path d="M0 120 L260 40"/><path d="M340 330 L620 280"/><path d="M60 -600 L40 900"/></g>' +
      '<g class="drv-m-road" stroke-width="15"><path d="M-20 70 L620 95"/><path d="M-20 255 L620 230"/><path d="M130 -600 L200 900"/><path d="M380 -600 L345 900"/></g>';
    if (!ph.bare) {
      const full = [ST].concat(S).concat([PK]);
      const dp = [ST].concat(S.slice(0, done));
      if (ph.truck === 'between' || ph.truck === 'toPark') dp.push(truck);
      if (ph.truck === 'at') dp.push(S[c0]);
      if (ph.truck === 'park') dp.push(PK);
      s += '<path class="drv-m-rest" d="' + path(full) + '" stroke-width="4" stroke-dasharray="0.5 9"/>' +
        (dp.length > 1 ? '<path class="drv-m-done" d="' + path(dp) + '" stroke-width="5"/>' : '') +
        '<rect class="drv-m-station" x="' + (ST[0] - 10) + '" y="' + (ST[1] - 10) + '" width="20" height="20" rx="6"/><text class="drv-m-label" x="' + (ST[0] + 16) + '" y="' + (ST[1] - 10) + '">Station</text>' +
        '<rect class="drv-m-park-mark" x="' + (PK[0] - 10) + '" y="' + (PK[1] - 10) + '" width="20" height="20" rx="6" stroke-width="2"/><text class="drv-m-p" x="' + PK[0] + '" y="' + (PK[1] + 4.5) + '" text-anchor="middle">P</text>' +
        S.map((p, i) => i === cur
          ? '<circle class="drv-m-halo" cx="' + p[0] + '" cy="' + p[1] + '" r="22"/><circle class="drv-m-scur" cx="' + p[0] + '" cy="' + p[1] + '" r="11" stroke-width="3"/>'
          : '<circle class="' + (i < done ? 'drv-m-sdone' : 'drv-m-snext') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="7" stroke-width="2.5"/>').join('');
      if (ph.truck !== 'at') s += '<circle class="drv-m-thalo" cx="' + truck[0] + '" cy="' + truck[1] + '" r="17"/><circle class="drv-m-truck" cx="' + truck[0] + '" cy="' + truck[1] + '" r="8" stroke-width="3"/>';
    }
    return s + '</svg>';
  }

  function mapBox(phase, c, k, aspect, o) {
    const ph = PH[phase] || {};
    return '<div class="drv-map">' + mapSvg(phase, k, aspect) +
      (o.menu ? '<button class="drv-fab menu" data-go="drv-drawer" aria-label="Menu">' + ic('menu') + '</button>' : '') +
      (o.net && c.off ? '<span class="drv-mapnet">' + U.net(1) + '</span>' : '') +
      (ph.drive ? '<button class="drv-fab nav" data-act="toast" data-arg="Opens Google Maps navigation." aria-label="Open navigation">' + ic('navigation', 'fill') + '</button>' : '') + '</div>';
  }

  // ---------- sheet pieces ----------
  const head = (title, line, o) => '<div class="drv-head"><div class="grow"><h1>' + title + '</h1>' + (line ? '<p' + (o && o.err ? ' class="err"' : '') + '>' + line + '</p>' : '') + '</div>' +
    (o && o.call ? '<button class="drv-call" data-act="toast" data-arg="Calls the customer." aria-label="Call customer">' + ic('call') + '</button>' : '') + '</div>';
  // Trip tracker: station, 4 stops, parking. Done = green check, now = navy, next = grey.
  const prog = (done, total, at) => {
    const cur = at === 'station' ? 0 : at === 'end' ? 99 : done >= total ? total + 1 : done + 1;
    const nodes = ['warehouse'].concat(Array.from({ length: total }, (_, i) => String(i + 1))).concat(['local_parking']);
    const label = cur === 0 ? 'At the loading station' : cur > total ? 'All stops done' : 'Stop ' + cur + ' of ' + total;
    return '<div class="drv-track" role="img" aria-label="' + label + '">' + nodes.map((n, i) => {
      const st = i < cur ? 'done' : i === cur ? 'now' : 'next';
      const inner = st === 'done' ? ic('check') : /^\d+$/.test(n) ? n : ic(n);
      return (i ? '<i class="ln' + (i <= cur ? ' done' : '') + '"></i>' : '') + '<span class="nd ' + st + '">' + inner + '</span>';
    }).join('') + '</div>';
  };
  const why = t => '<div class="why">' + t + '</div>';
  const skeleton = () => '<div class="rows">' + [60, 48, 54].map(w => '<div class="r"><span class="skel" style="width:24px;height:24px;border-radius:12px;flex:none"></span><span class="l"><span class="skel" style="display:block;height:14px;width:' + w + '%"></span><span class="skel" style="display:block;height:12px;width:' + (w - 20) + '%;margin-top:8px"></span></span></div>').join('') + '</div>';

  function sheetFor(phase, c, k, o) {
    const { cur, done } = where(phase, k);
    const st = TRIP.stops[cur >= 0 ? cur : 1];
    const nextP = k !== undefined ? { stop: k } : undefined;
    const go = id => ({ go: id, replace: true, p: nextP });
    const details = U.row({ icon: 'route', label: 'Trip details', go: 'drv-trip', p: { ph: phase } });
    const deliver = U.row({ icon: 'propane_tank', label: 'Deliver ' + cylCount(st.lines) + ' cylinders', sub: st.lines });
    const load = U.row({ icon: 'propane_tank', label: 'Load 44 cylinders', sub: TRIP.station.loaded });
    const addStop = U.btn('Add a stop', { kind: 'text', go: 'drv-stop' });
    const stopOf = 'Stop ' + (cur + 1) + ' of 4';
    let h = '', rows = '', btn = '';
    switch (phase) {
      case 'loading-trips':
        return { body: head('Loading trips…') + '<div style="margin-top:8px">' + skeleton() + '</div>', foot: '' };
      case 'empty':
        return { body: head('No trips yet', 'New trips appear here.'), foot: U.foot(U.btn('Refresh', { kind: 'outline', icon: 'refresh', act: 'toast', arg: 'Still no trips.' }), '', { clean: true }) };
      case 'error':
        return { body: U.notice('err', 'wifi_off', 'No connection.') + head('Couldn’t load trips', 'Check your connection.'), foot: U.foot(U.btn('Try again', { icon: 'refresh', go: 'drv-home-active', replace: true }), '', { clean: true }) };
      case 'upnext-early':
        h = head('Next trip at 11:30', 'Today · 4 stops');
        rows = U.row({ icon: 'warehouse', label: TRIP.station.name, sub: 'Load 44 cylinders' }) + details;
        btn = U.btn('Begin trip', { disabled: true }) + why('Opens at 11:15') + U.btn('Cancel trip', { kind: 'danger-text', go: 'drv-cancel' });
        break;
      case 'upnext-due':
        h = head('Trip starts at 10:46', 'Starts in 4 min', { err: true });
        rows = U.row({ icon: 'warehouse', label: TRIP.station.name, sub: 'Load 44 cylinders' }) + details;
        btn = U.btn('Begin trip', { icon: 'play_arrow', go: 'drv-begin' }) + U.btn('Cancel trip', { kind: 'danger-text', go: 'drv-cancel' });
        break;
      case 'transit':
        h = head('Drive to the station', TRIP.station.name) + prog(0, 4, 'station');
        rows = load + details;
        btn = U.btn('Arrived at station', go('drv-home-station')) + addStop;
        break;
      case 'station':
        h = head('At the loading station', TRIP.station.addr) + prog(0, 4, 'station');
        rows = load + details;
        btn = U.btn('Begin loading', go('drv-home-loading'));
        break;
      case 'loading':
        h = head('Loading the truck', '44 cylinders') + prog(0, 4, 'station');
        rows = load + details;
        btn = U.btn('Loading done', go('drv-home-proceed'));
        break;
      case 'proceed':
        h = head('Next: ' + st.name, stopOf + ' · ' + st.addr.split(', ').pop()) + prog(done, 4);
        rows = deliver + details;
        btn = U.btn('Navigate', Object.assign(go('drv-home-enroute'), { icon: 'navigation' }));
        break;
      case 'enroute':
        h = head('Drive to ' + st.name, st.addr, { call: true }) + prog(done, 4);
        rows = deliver + details;
        btn = U.btn('Arrived', go('drv-home-arrived')) + addStop;
        break;
      case 'arrived':
        h = head('At ' + st.name, stopOf, { call: true }) + prog(done, 4);
        rows = deliver + details;
        btn = U.btn('Begin unloading', go('drv-home-active'));
        break;
      case 'unloading':
      case 'assistant':
        h = head('Unload at ' + st.name, st.addr, { call: true }) + prog(done, 4);
        rows = deliver + details;
        btn = U.btn('Unloading done', { go: 'drv-unload-handover', act: 'drvSetSize', arg: 0 });
        break;
      case 'refill':
        h = head('Refill the empties', TRIP.station.name) + prog(done, 4);
        rows = U.row({ icon: 'autorenew', label: '5 empties to refill', sub: st.name + ' stays open' }) + details;
        btn = U.btn('Back to the customer', { act: 'toast', arg: 'Next: Arrived back at ' + st.name + '.' }) + U.btn('Next stop instead', { kind: 'text', act: 'toast', arg: 'Opens Google Maps to Grace Chop Bar.' });
        break;
      case 'checkin':
        h = head('Check in to continue', 'Last location is over 30 min old') + prog(done, 4);
        rows = deliver + details;
        btn = U.btn('Check in', { icon: 'my_location', act: 'toast', arg: 'Location sent. Continue the trip.' });
        break;
      case 'stop':
        h = head('Trip stopped', 'Vehicle check · since 11:52') + prog(done, 4);
        rows = details;
        btn = U.btn('Continue trip', { icon: 'play_arrow', go: 'drv-continue' });
        break;
      case 'return':
        h = head('Return the truck', 'All 4 deliveries done') + prog(4, 4);
        rows = U.row({ icon: 'local_parking', label: 'Park the truck', sub: 'Then confirm where you parked' }) + details;
        btn = c.off
          ? U.btn('Parking saved', { disabled: true }) + why('Sends when you are online.') + U.btn('Retry', { kind: 'text', act: 'toast', arg: 'Still offline. It sends later.' })
          : U.btn('Confirm drop-off', { icon: 'local_parking', go: 'drv-dropoff' }) + addStop;
        break;
      case 'complete':
        h = head('Trip complete', 'Truck parked at Yard B') + prog(4, 4, 'end');
        rows = U.kv('Delivered', '62') + U.kv('Empties collected', '19') + U.kv('Next trip', 'None');
        btn = U.btn('Trip history', { kind: 'outline', icon: 'history', go: 'drv-history' });
        break;
    }
    const offline = c.off && phase !== 'return' ? U.notice('warn', 'cloud_off', 'Saved on phone. 1 to send.', U.btn('Retry', { kind: 'text', act: 'toast', arg: 'Still offline. It sends later.' })) : '';
    const view = (c.drole === 'assistant' || phase === 'assistant') && phase !== 'complete';
    const foot = view ? '<div class="foot clean"><div class="why">' + ic('visibility', 'sm') + ' View only. The driver makes changes.</div></div>' : U.foot(btn, '', { clean: true });
    return { body: (o.notice || '') + offline + h + '<div class="rows" style="margin-top:8px">' + rows + '</div>', foot };
  }

  // Home = map + one sheet. Phone: map top, sheet below. Tablet portrait: map 45%. Tablet landscape: sheet left, map right.
  function layout(c, phase, k, sh, mapPhase) {
    const H = c.h - 48;
    if (c.wide) {
      return '<div class="drv-home wide"><div class="drv-pane">' + U.bar({ menu: { go: 'drv-drawer' }, logo: true, off: c.off, pending: c.off ? 1 : 0 }) + U.body(sh.body, { top: true }) + sh.foot + '</div>' +
        mapBox(mapPhase, c, k, (c.w - 400) / H * 0.95, {}) + '</div>';
    }
    const cls = c.medium ? 'drv-home portrait' : 'drv-home';
    const aspect = c.medium ? c.w / (H - 360) * 0.95 : c.w / (H * 0.5) * 0.9;
    return '<div class="' + cls + '">' + mapBox(mapPhase, c, k, aspect, { menu: true, net: true }) +
      '<div class="drv-sheet"><div class="grab"></div>' + U.body(sh.body) + sh.foot + '</div></div>';
  }
  function home(phase, overlay, o) {
    return function (c) {
      const k = c.p && c.p.stop !== undefined ? Number(c.p.stop) : undefined;
      const sh = sheetFor(phase, c, k, o || {});
      const mp = ['loading-trips', 'empty', 'error'].includes(phase) ? 'none' : phase;
      return layout(c, phase, k, sh, mp) + (overlay ? overlay(c) : '');
    };
  }

  // ---------- task pages ----------
  const steps = (i, n) => '<div class="drv-steps" aria-label="Step ' + (i + 1) + ' of ' + (n || 4) + '">' + Array.from({ length: n || 4 }, (_, x) => '<i class="' + (x <= i ? 'on' : '') + '"></i>').join('') + '</div>';
  function task(c, o) {
    return U.bar({ close: !!o.close, back: !o.close, title: o.title, off: c.off, pending: c.off ? 1 : 0 }) + (o.step !== undefined ? steps(o.step, o.of) : '') + U.body(o.body, { top: true }) + (o.foot || '') + (o.overlay || '');
  }
  const offlineNote = c => c.off ? U.notice('warn', 'cloud_off', 'Offline. Saved on this phone.') : '';
  function codeRow(code, o) {
    o = o || {};
    return U.row({
      label: '<span class="num">' + code + '</span>',
      value: o.refused ? 'Refused' : o.pend ? 'Waiting' : undefined,
      tone: o.refused ? 'err' : 'warn',
      right: o.remove ? '<button class="ib" data-act="' + o.remove + '" data-arg="' + code + '" aria-label="Remove ' + code + '">' + ic('close', 'sm') + '</button>' : ''
    });
  }
  const sizeChips = (list, on, act) => U.chips(list.map((z, i) => ({ label: z.size + ' kg', on: i === on, act, arg: i })), 'two', 'Cylinder size');

  // ---------- screens ----------
  const G1 = 'Sign in', G2 = 'Trip sheet (home)', G3 = 'Bulk delivery', G4 = 'Tank delivery', G5 = 'Stops and checks', G6 = 'Return and finish', G7 = 'Menu screens', G8 = 'System and recovery';

  // Sign in
  const mark = '<div class="mark"><img class="flame" src="assets/flame.png" alt=""><img class="wm" src="assets/wordmark-navy.png" alt="anasset"></div>';
  const auth = (inner, back) => (back ? U.bar({ back: true }) : '') + '<div class="scroll"><div class="auth">' + mark + inner + '</div></div>';
  const eye = '<button class="ib" style="width:40px;height:40px;margin-right:-8px" aria-label="Show password">' + ic('visibility') + '</button>';

  P.def('drv-splash', { app: 'driver', group: G1, title: 'Opening the app', render: c => '<div class="drv-splash"><img class="flame" src="assets/flame.png" alt=""><img class="wm" src="assets/wordmark-navy.png" alt="anasset"><span class="spinner" style="color:var(--primary);margin-top:24px"></span></div>', notes: { what: 'Moves on as soon as the saved sign-in is checked.', try: ['Pick “Sign in” in the list to continue.'] } });

  const loginForm = (err, busy) => '<div><h1>Sign in</h1></div>' +
    (err === 'net' ? U.notice('warn', 'wifi_off', 'No connection. Try again.') : '') +
    (err === 'access' ? U.notice('err', 'block', 'This account can’t use Driver.') : '') +
    U.fields(U.field({ label: 'Staff ID or email', value: 'kojo.asante@anasset.co', mode: 'email', readonly: busy }) +
      U.field({ label: 'Password', value: '••••••••••', trail: eye, readonly: busy, err: err === 'cred' ? 'Staff ID or password is wrong.' : '' })) +
    '<div class="vstack" style="gap:8px">' + U.btn(busy ? 'Signing in…' : 'Sign in', { go: 'drv-home-active', spin: busy, disabled: busy }) + U.btn('Forgot password?', { kind: 'text', go: 'drv-forgot' }) + '</div>';

  P.def('drv-login', { app: 'driver', group: G1, title: 'Sign in', render: withToast(c => auth(loginForm())), notes: { what: 'Two fields and one button.', changed: ['Each problem has its own short message.'], try: ['Tap Sign in to open the trip sheet.', 'Switch Device to Tablet ⟷.'] } });
  P.def('drv-login-error', { app: 'driver', group: G1, title: 'Sign in', state: 'wrong details', render: withToast(c => auth(loginForm('cred'))), notes: { what: 'The message sits under the field.' } });
  P.def('drv-login-offline', { app: 'driver', group: G1, title: 'Sign in', state: 'no connection', render: withToast(c => auth(loginForm('net'))), notes: { what: 'Names the real problem: no connection.' } });
  P.def('drv-login-access', { app: 'driver', group: G1, title: 'Sign in', state: 'no access', render: withToast(c => auth(loginForm('access'))) });
  P.def('drv-login-busy', { app: 'driver', group: G1, title: 'Sign in', state: 'signing in', render: withToast(c => auth(loginForm('', true))), notes: { what: 'Fields lock while signing in. A time-out returns the form.' } });

  P.def('drv-forgot', { app: 'driver', group: G1, title: 'Forgot password', render: withToast(c => auth('<div><h1>Reset password</h1><p>We email you a 6-digit code.</p></div>' + U.field({ label: 'Staff ID or email', value: 'DRV-0142', focus: true }) + U.btn('Send code', { go: 'drv-verify' }), true)) });
  P.def('drv-verify', { app: 'driver', group: G1, title: 'Enter the code', render: withToast(c => auth('<div><h1>Enter the code</h1><p>Sent to k•••@anasset.co</p></div><div class="otp"><span>4</span><span>8</span><span>2</span><span>9</span><span class="on"></span><span></span></div><div class="vstack" style="gap:8px">' + U.btn('Continue', { go: 'drv-newpass' }) + U.btn('Send a new code', { kind: 'text', act: 'toast', arg: 'A new code is on its way.' }) + '</div>', true)) });
  P.def('drv-newpass', { app: 'driver', group: G1, title: 'Set a new password', render: withToast(c => auth('<div><h1>New password</h1><p>At least 8 characters.</p></div>' + U.fields(U.field({ label: 'New password', value: '••••••••••', trail: eye }) + U.field({ label: 'Confirm password', value: '•••••••••', trail: eye, err: 'Passwords do not match.' })) + U.btn('Save password', { go: 'drv-newpass-done' }), true)), notes: { what: 'The match check is exact, including letter case.' } });
  P.def('drv-newpass-done', { app: 'driver', group: G1, title: 'Password saved', state: 'success', render: withToast(c => U.result({ icon: 'check_circle', tone: 'ok', title: 'Password saved', line: 'Sign in with your new password.', actions: U.btn('Sign in', { go: 'drv-login' }) })) });

  // Trip sheet phases
  const phases = [
    ['drv-home-loadingtrips', 'Loading trips', 'loading-trips'],
    ['drv-home-empty', 'No trips', 'empty'],
    ['drv-home-error', 'Could not load', 'error'],
    ['drv-home-upnext', 'Up next', 'upnext-early'],
    ['drv-home-due', 'Up next', 'upnext-due'],
    ['drv-home-transit', 'To the station', 'transit'],
    ['drv-home-station', 'At the station', 'station'],
    ['drv-home-loading', 'Loading', 'loading'],
    ['drv-home-proceed', 'Loaded', 'proceed'],
    ['drv-home-enroute', 'To the customer', 'enroute'],
    ['drv-home-arrived', 'At the customer', 'arrived'],
    ['drv-home-active', 'Unloading', 'unloading'],
    ['drv-home-refill', 'Refill run', 'refill']
  ];
  const noteFor = {
    'upnext-early': { what: 'The next trip, before it can start.', keep: ['Begin trip appears 15 minutes before the start time, or when overdue.'] },
    'upnext-due': { what: 'The start window is open. The time turns red at 5 minutes or less.', try: ['Tap Begin trip.'] },
    transit: { what: 'Trip started. Drive to the loading station.', try: ['Tap Arrived at station.'], keep: ['Begin, arrive and loading steps queue offline on bulk trips and send in order.'] },
    station: { what: 'At the station. Bulk trips have no tank readings.', try: ['Tap Begin loading.'] },
    loading: { what: 'Loading in progress.', try: ['Tap Loading done.'] },
    proceed: { what: 'Loaded. Navigate opens Google Maps to the next stop.', try: ['Tap Navigate.'] },
    enroute: { what: 'Driving to the customer.', try: ['Tap Arrived.', 'Or tap Add a stop.'] },
    arrived: { what: 'At the customer.', try: ['Tap Begin unloading.'] },
    unloading: { what: 'The main Driver screen: map, what to do now, one button.', changed: ['One sentence says the job. Details sit behind Trip details.'], try: ['Tap Unloading done.', 'Tap Trip details.', 'Switch Network to Offline.', 'Switch Crew to Assistant.'], keep: ['Same steps, same order, same server calls.', 'No separate trip page: the map and one sheet stay.'] },
    refill: { what: 'The empties go to the station. The stop stays open meanwhile.' }
  };
  phases.forEach(([id, title, ph]) => {
    const special = ['loading-trips', 'empty', 'error'].includes(ph);
    P.def(id, Object.assign({ app: 'driver', group: G2, title, render: withToast(home(ph)), notes: noteFor[ph] || {} }, special ? { state: ph === 'loading-trips' ? 'loading' : ph } : { roleHome: true }));
  });

  // Full route and crew, behind "Trip details".
  P.def('drv-trip', {
    app: 'driver', group: G2, title: 'Trip details', render: withToast(c => {
      const phase = (c.p && c.p.ph) || 'unloading';
      const { cur, done } = where(phase, undefined);
      const started = !['upnext-early', 'upnext-due'].includes(phase);
      const loaded = started && !['transit', 'station', 'loading'].includes(phase);
      const t = (isDone, isNow) => isDone ? 'ok' : isNow ? 'now' : '';
      const ico = (isDone, isNow) => isDone ? 'check_circle' : isNow ? 'radio_button_checked' : 'radio_button_unchecked';
      const route = [
        lead(iconTone(ico(started, false), t(started, false)), { label: TRIP.pickup.name, sub: 'Truck pick-up' }),
        lead(iconTone(ico(loaded, started && !loaded), t(loaded, started && !loaded)), { label: TRIP.station.name, sub: loaded ? 'Loaded 44 cylinders' : 'Load 44 cylinders' })
      ].concat(TRIP.stops.map((s, i) => {
        const d = i < done, n = i === cur;
        return lead(iconTone(ico(d, n), t(d, n)), { label: s.name, sub: d ? s.done : s.lines });
      })).concat([
        lead(iconTone(ico(phase === 'complete', phase === 'return'), t(phase === 'complete', phase === 'return')), { label: 'Truck parking', sub: phase === 'complete' ? 'Yard B, Spintex Road' : 'Record where you park' })
      ]).join('');
      return U.bar({ back: true, title: 'Trip details', off: c.off }) + U.body(U.sec('Route', U.rows(route)) + U.sec('Truck and crew', U.rows(U.kv('Vehicle', 'GT 4821-21') + U.kv('Driver', TRIP.driver) + U.kv('Assistant', TRIP.assistant) + U.kv('Trip', TRIP.id) + U.kv('Type', TRIP.type))), { top: true });
    }), notes: { what: 'The full route and crew, one tap from the trip sheet.' }
  });

  P.def('drv-begin', { app: 'driver', group: G2, title: 'Begin trip?', state: 'dialog', render: withToast(home('upnext-due', c => U.dialog({ title: 'Begin trip?', body: 'You can’t cancel after this. Tracking starts now.', actions: U.dbtn('Not yet', { back: true }) + U.btn('Begin trip', { block: false, go: 'drv-home-transit', replace: true }) }))), notes: { what: 'Confirms the one step that cannot be undone.' } });
  P.def('drv-cancel', { app: 'driver', group: G2, title: 'Cancel trip', state: 'dialog', render: withToast(home('upnext-early', c => U.sheet('Cancel this trip?', '<div class="vstack">' + U.chips([{ label: 'Faulty vehicle' }, { label: 'Other reason', on: true }], 'two', 'Reason') + U.field({ label: 'Reason', textarea: true, value: 'Tyre puncture at the depot.' }) + '<div class="vstack" style="gap:4px">' + U.btn('Cancel trip', { kind: 'danger', back: true }) + U.btn('Keep trip', { kind: 'text', back: true }) + '</div></div>'))), notes: { keep: ['Other reason needs text before Cancel trip works.'] } });

  // Bulk delivery flow
  function handover(c, o) {
    o = o || {};
    const d = D(), s = d.sizes[d.si];
    const last = d.si === d.sizes.length - 1;
    const typing = d.mode === 'type';
    const tools = '<div class="drv-pair">' + U.btn('Scan', { kind: 'tonal', icon: 'qr_code_scanner', act: 'drvMode', arg: 'scan', go: 'drv-unload-scan', block: false }) +
      U.btn('Type', { kind: typing ? 'tonal' : 'outline', icon: 'keyboard', act: 'drvMode', arg: typing ? 'scan' : 'type', block: false }) + '</div>';
    const typeBox = typing ? '<div class="drv-type">' + U.field({ label: 'Cylinder code', value: 'ANS-145-0', focus: true, err: d.err }) + U.btn('Add', { kind: 'primary', act: 'drvAddCode', block: false }) + '</div>' : '';
    const codes = s.codes.length ? U.rows(s.codes.slice().reverse().map(code => codeRow(code, { pend: s.pend.includes(code), refused: o.refused === code, remove: 'drvRemoveCode' })).join('')) : '<p class="drv-none">No codes yet.</p>';
    const body = offlineNote(c) +
      (o.refused ? U.notice('err', 'error', 'Server refused ' + o.refused + '.', U.btn('Remove', { kind: 'text', act: 'drvRemoveCode', arg: o.refused, go: 'drv-unload-handover', replace: true })) : '') +
      (d.err && !typing ? U.notice('err', 'error', d.err) : '') +
      sizeChips(d.sizes, d.si, 'drvSetSize') +
      U.rows(U.row({ label: 'Handed over', sub: s.ordered + ' ordered', right: U.stepper(s.count, { act: 'drvCount', arg: -1 }, { act: 'drvCount', arg: 1 }, 'Handed over') })) +
      U.sec('Codes · ' + s.codes.length + ' of ' + s.count, tools + typeBox + codes);
    return task(c, {
      title: 'Cylinders handed over', close: true, step: 0, body,
      foot: U.foot(last ? U.btn('Review', { go: 'drv-unload-review' }) : U.btn('Next: ' + d.sizes[d.si + 1].size + ' kg', { act: 'drvSize', arg: 1 }))
    });
  }
  P.def('drv-unload-handover', {
    app: 'driver', group: G3, title: 'Cylinders handed over', render: withToast(c => handover(c)),
    notes: { what: 'Count the cylinders handed over, one size at a time.', changed: ['Count first. Codes below, newest on top.'], try: ['Use − and + to change the count.', 'Tap Type, then Add.', 'Tap ✕ on a code to remove it.', 'Tap 6 kg, then Review.'], keep: ['Count must be between the codes recorded and the ordered amount.', 'Codes cannot exceed the handed-over count and must be unique.', 'Each change queues and sends in order.'] }
  });

  P.def('drv-unload-scan', {
    app: 'driver', group: G3, title: 'Scan cylinder codes', state: 'camera', render: withToast(c => {
      const s = D().sizes[D().si];
      return U.bar({ back: true, title: 'Scan codes', off: c.off }) +
        '<div class="drv-cam" role="img" aria-label="Camera"><div class="frame"></div><span class="added">' + ic('check_circle', 'fill') + 'ANS-145-01052 added</span><div class="tip">Point at a code</div></div>' +
        '<div class="drv-scan-info">' + U.big(s.codes.length + ' of ' + s.count, s.size + ' kg codes scanned') + '</div>' +
        U.foot(U.btn('Done', { back: true }) + U.btn('Type instead', { kind: 'text', act: 'drvMode', arg: 'type', back: true }), '', { clean: true });
    }), notes: { what: 'Scans add themselves. One count, one button.', keep: ['QR scan only. Type is always available.', 'If camera access is denied, the app returns to Type with a short message.'] }
  });

  P.def('drv-unload-review', {
    app: 'driver', group: G3, title: 'Review handover', render: withToast(c => {
      const d = D();
      const short = d.sizes.reduce((a, s) => a + s.ordered - s.count, 0);
      const rows = d.sizes.map((s, i) => U.row({ icon: 'propane_tank', label: s.size + ' kg', sub: s.codes.length + ' with codes', value: s.count + ' of ' + s.ordered, tone: s.count < s.ordered ? 'warn' : undefined, act: 'drvSetSize', arg: i, go: 'drv-unload-handover' })).join('');
      return task(c, {
        title: 'Check handover', step: 0,
        body: offlineNote(c) + (short ? U.notice('warn', 'warning', short + ' fewer than ordered.') : '') + U.rows(rows) +
          '<div style="margin-top:16px">' + U.btn(short ? 'Preview: full delivery' : 'Preview: short by 2', { kind: 'text', act: short ? 'drvFull' : 'drvShort' }) + '</div>',
        foot: U.foot(U.btn('Next: empties', { go: 'drv-unload-empties' }))
      });
    }), notes: { what: 'Each size in one row. Tap a row to change it.' }
  });

  P.def('drv-unload-empties', {
    app: 'driver', group: G3, title: 'Empties collected', render: withToast(c => {
      const d = D(), e = d.empties[d.ei];
      const none = e.own + e.codes.length === 0;
      const codes = e.codes.length ? U.rows(e.codes.map(code => codeRow(code, { remove: 'drvRemoveECode' })).join('')) : '<p class="drv-none">No codes yet.</p>';
      return task(c, {
        title: 'Empties collected', step: 1,
        body: offlineNote(c) + sizeChips(d.empties, d.ei, 'drvSetESize') +
          U.rows(U.row({ label: 'Customer’s own', right: U.stepper(e.own, { act: 'drvOwn', arg: -1 }, { act: 'drvOwn', arg: 1 }, 'Customer’s own empties') })) +
          U.sec('Anasset empties · ' + e.codes.length, '<div class="drv-pair">' + U.btn('Scan', { kind: 'tonal', icon: 'qr_code_scanner', go: 'drv-unload-scan', block: false }) + U.btn('Type', { kind: 'outline', icon: 'keyboard', act: 'toast', arg: 'The code field opens here.', block: false }) + '</div>' + codes) +
          (none ? '<div style="margin-top:16px">' + U.btn('No empties collected', { kind: 'text', go: 'drv-unload-review-empties' }) + '</div>' : ''),
        foot: U.foot(d.ei ? U.btn('Review empties', { go: 'drv-unload-review-empties' }) : U.btn('Next: ' + d.empties[1].size + ' kg', { act: 'drvESize', arg: 1 }))
      });
    }), notes: { keep: ['Empties are optional.', 'Counts are whole numbers of zero or more.'] }
  });

  P.def('drv-unload-review-empties', {
    app: 'driver', group: G3, title: 'Review empties', render: withToast(c => {
      const d = D();
      const rows = d.empties.map((e, i) => U.row({ icon: 'recycling', label: e.size + ' kg', sub: e.own + ' own · ' + e.codes.length + ' with codes', value: String(e.own + e.codes.length), act: 'drvSetESize', arg: i, go: 'drv-unload-empties' })).join('');
      return task(c, {
        title: 'Check empties', step: 1,
        body: offlineNote(c) + U.rows(rows) + U.sec('Refill', U.rows(U.row({ icon: 'autorenew', label: 'Take empties for refill', sub: 'Optional', go: 'drv-refill-confirm' }))),
        foot: U.foot(U.btn('Next: way bill', { go: 'drv-unload-waybill' }))
      });
    })
  });

  P.def('drv-refill-confirm', { app: 'driver', group: G3, title: 'Take empties for refill?', state: 'dialog', render: withToast(c => P.screens['drv-unload-review-empties'].render(c) + U.dialog({ title: 'Take empties for refill?', body: 'The delivery stays open until you return.', actions: U.dbtn('Go back', { back: true }) + U.btn('Take empties', { block: false, go: 'drv-home-refill' }) })) });

  P.def('drv-unload-waybill', {
    app: 'driver', group: G3, title: 'Way bill', render: withToast(c => {
      const d = D();
      const bill = d.waybill
        ? U.rows(U.row({ icon: 'description', label: 'waybill-ORD-2231.jpg', sub: '2.4 MB', right: U.btn('Change', { kind: 'text', act: 'drvWaybill' }) }))
        : '<button class="drv-add err" data-act="drvWaybill">' + ic('add_a_photo') + 'Add way bill</button><div class="drv-msg" role="alert">' + ic('error') + '<span>Attach the way bill.</span></div>';
      return task(c, {
        title: 'Way bill', step: 2,
        body: offlineNote(c) + bill + U.rows(U.row({ icon: 'add_photo_alternate', label: 'Add another image', sub: 'Optional', go: 'drv-attach' })) +
          '<div style="margin-top:16px">' + U.field({ label: 'Comments', opt: true, textarea: true, ph: 'Anything dispatch should know', value: 'Customer kept 2 cylinders for next week.' }) + '</div>',
        foot: U.foot(U.btn('Next: review', { go: 'drv-unload-submit', disabled: !d.waybill }), d.waybill ? '' : 'Attach the way bill first.')
      });
    }), notes: { try: ['Tap Change to remove the way bill and see the error.'], keep: ['Way bill is required. Photo, gallery image or PDF up to 20 MB.', 'Files upload at Submit.'] }
  });

  P.def('drv-attach', { app: 'driver', group: G3, title: 'Choose attachment', state: 'sheet', render: withToast(c => P.screens['drv-unload-waybill'].render(c) + U.sheet('Add way bill', U.rows([['photo_camera', 'Take a photo'], ['photo_library', 'Choose from photos'], ['picture_as_pdf', 'Choose a PDF']].map(x => U.row({ icon: x[0], label: x[1], back: true, chev: false })).join('')) + '<div style="margin-top:8px">' + U.btn('Cancel', { kind: 'text', back: true, block: true }) + '</div>')) });

  P.def('drv-unload-submit', {
    app: 'driver', group: G3, title: 'Review and submit', render: withToast(c => {
      const d = D();
      const short = d.sizes.reduce((a, s) => a + s.ordered - s.count, 0);
      const given = d.sizes.reduce((a, s) => a + s.count, 0);
      const empties = d.empties.reduce((a, e) => a + e.own + e.codes.length, 0);
      return task(c, {
        title: 'Review delivery', step: 3,
        body: (c.off ? U.notice('warn', 'cloud_off', 'Offline. Reconnect to submit.') : '') + (short ? U.notice('warn', 'warning', short + ' fewer than ordered.') : '') +
          U.big(given + ' cylinders', 'To ' + TRIP.stops[1].name) +
          U.rows(d.sizes.map(s => U.kv(s.size + ' kg', s.count + ' of ' + s.ordered, { sub: s.codes.length + ' with codes', tone: s.count < s.ordered ? 'warn' : undefined })).join('') + U.kv('Empties', String(empties)) + U.kv('Way bill', 'Attached')),
        foot: U.foot(U.btn('Submit', { icon: 'check', go: short ? 'drv-short' : 'drv-submitted', disabled: c.off }), c.off ? 'Needs a connection.' : '')
      });
    }), notes: { what: 'The last step. Submit needs a connection and every change saved.', try: ['Switch Network to Offline: Submit turns off.', 'On Check handover, tap Preview: short by 2.'], keep: ['Completion waits for server confirmation of all earlier changes.', 'Only a short delivery asks for confirmation.'] }
  });

  P.def('drv-short', { app: 'driver', group: G3, title: 'Short delivery?', state: 'dialog', render: withToast(c => P.screens['drv-unload-submit'].render(c) + U.dialog({ title: 'Short delivery?', body: '14.5 kg: ' + D().sizes[0].count + ' of 12 handed over.', actions: U.dbtn('Go back', { back: true }) + U.btn('Complete', { block: false, go: 'drv-submitted' }) })) });

  P.def('drv-submitted', {
    app: 'driver', group: G3, title: 'Delivery saved', state: 'success', render: withToast(c => {
      const given = D().sizes.reduce((a, s) => a + s.count, 0);
      return U.result({ icon: 'check_circle', tone: 'ok', n: given + ' cylinders', title: 'Delivery saved', line: TRIP.stops[1].name, actions: U.btn('Next stop', { go: 'drv-home-proceed', p: { stop: 2 }, replace: true }) });
    }), notes: { what: 'Shown after the server confirms. Next stop opens stop 3.' }
  });

  // Tank delivery
  P.def('drv-intake', {
    app: 'driver', group: G4, title: 'Gas intake form', render: withToast(c => task(c, {
      title: 'Gas intake', close: true,
      body: U.fields(U.field({ label: 'Quantity loaded', value: '8,450.00', unit: 'kg', mode: 'decimal' }) + U.field({ label: 'Density', value: '0.54', mode: 'decimal' }) + U.field({ label: 'Details', opt: true, ph: 'Batch or seal numbers' })) +
        U.sec('Tank reading', U.fields(U.field({ label: 'Capacity', value: '20,000', unit: 'litres', readonly: true }) + U.field({ label: 'Left or first', value: '82', unit: '%', mode: 'decimal' }) + U.field({ label: 'Right or second', value: '84', unit: '%', mode: 'decimal' })) + U.rows(U.kv('Average', '83.0 %'))),
      foot: U.foot(U.btn('Submit intake', { go: 'drv-home-proceed' }))
    })), notes: { what: 'Tank trips only. Online only.', keep: ['Quantity above 0 with at most 2 decimals.', 'Density must contain a decimal point.', 'Average is calculated from left and right.'] }
  });
  P.def('drv-discharge', {
    app: 'driver', group: G4, title: 'Gas discharge: delivery', render: withToast(c => task(c, {
      title: 'Gas discharge', close: true, step: 0, of: 2,
      body: U.rows(U.kv('Start', '13:05') + U.kv('End', '13:48')) +
        U.sec('Customer tank', U.fields(U.field({ label: 'Capacity', value: '15,000', unit: 'litres', mode: 'decimal' }) + U.field({ label: 'Left or first', opt: true, value: '76', unit: '%' }) + U.field({ label: 'Right or second', opt: true, ph: '0', unit: '%' })) + U.rows(U.kv('Average', '76.0 %'))) +
        U.sec('', U.field({ label: 'Comments', opt: true, textarea: true, ph: 'Anything dispatch should know' })),
      foot: U.foot(U.btn('Next: way bill', { go: 'drv-discharge-2' }))
    })), notes: { keep: ['Capacity above 0 is required. Left and right are optional, zero or more.'] }
  });
  P.def('drv-discharge-2', {
    app: 'driver', group: G4, title: 'Gas discharge: way bill', render: withToast(c => task(c, {
      title: 'Way bill', step: 1, of: 2,
      body: U.rows(U.row({ icon: 'description', label: 'waybill-ORD-1907.jpg', sub: '1.8 MB', right: U.btn('Change', { kind: 'text', act: 'toast', arg: 'Choose a new file.' }) }) + U.row({ icon: 'add_photo_alternate', label: 'Add another image', sub: 'Optional', act: 'toast', arg: 'Camera or gallery opens.' })),
      foot: U.foot(U.btn('Submit', { icon: 'check', go: 'drv-home-proceed' }))
    }))
  });

  // Stops and checks
  P.def('drv-stop', { app: 'driver', group: G5, title: 'Add a stop', state: 'sheet', render: withToast(home('enroute', c => U.sheet('Why are you stopping?', '<div class="vstack">' + (c.off ? U.notice('warn', 'cloud_off', 'Stops need a connection.') : '') + U.chips([{ label: 'Vehicle check', on: true }, { label: 'Other reason' }], 'two', 'Reason') + '<div class="vstack" style="gap:4px">' + U.btn('Add stop', { go: 'drv-home-stop', replace: true, disabled: c.off }) + U.btn('Close', { kind: 'text', back: true }) + '</div></div>'))), notes: { keep: ['Add a stop is online only.', 'Your location is sent with the stop.'] } });
  P.def('drv-home-stop', { app: 'driver', group: G5, title: 'Stopped', render: withToast(home('stop')), notes: { what: 'While stopped, Continue trip is the only action.' } });
  P.def('drv-continue', { app: 'driver', group: G5, title: 'Continue trip?', state: 'dialog', render: withToast(home('stop', c => U.dialog({ title: 'Continue trip?', body: 'Ready to drive on?', actions: U.dbtn('Not yet', { back: true }) + U.btn('Continue trip', { block: false, go: 'drv-home-enroute', replace: true }) }))) });
  P.def('drv-home-checkin', { app: 'driver', group: G5, title: 'Check-in needed', render: withToast(home('checkin')), notes: { what: 'Shown when the last location is over 30 minutes old.' } });

  // Return and finish
  P.def('drv-home-return', { app: 'driver', group: G6, title: 'Return the truck', roleHome: true, render: withToast(home('return')), notes: { what: 'All deliveries are done. Record the parking point.', try: ['Tap Confirm drop-off.', 'Switch Network to Offline to see “Parking saved”.'], keep: ['The order is delivered at its final delivery. The truck return stays open until parking is recorded.'] } });
  function dropSheet(state) {
    return c => {
      const spin = '<span class="spinner"></span>';
      const status = {
        finding: lead(spin, { label: 'Finding your location…' }),
        ready: lead(iconTone('location_on', 'ok'), { label: 'Location ready', sub: 'About 5 m', right: U.btn('Update', { kind: 'text', go: 'drv-dropoff-finding', replace: true }) }),
        nofix: lead(iconTone('location_off', 'err'), { label: 'Location not found', sub: 'Turn on Location', right: U.btn('Retry', { kind: 'text', go: 'drv-dropoff-finding', replace: true }) }),
        saving: lead(iconTone('location_on', 'ok'), { label: 'Location ready', sub: 'About 5 m' }),
        failed: lead(iconTone('location_on', 'ok'), { label: 'Location ready', sub: 'About 5 m', right: U.btn('Update', { kind: 'text', go: 'drv-dropoff-finding', replace: true }) })
      }[state];
      const ok = state === 'ready' || state === 'failed';
      const btn = state === 'saving' ? U.btn('Saving…', { spin: true, disabled: true }) : U.btn(state === 'failed' ? 'Try again' : 'Confirm drop-off', { go: ok ? 'drv-dropoff-saving' : null, disabled: !ok, replace: true });
      return U.sheet('Where did you park?', '<div class="vstack">' + (state === 'failed' ? U.notice('err', 'error', 'Couldn’t confirm. Check connection.') : '') + U.rows(status + U.row({ icon: 'map', label: 'View on map', act: 'toast', arg: 'Opens a map preview.' })) +
        U.field({ label: 'Parking name', opt: true, value: 'Yard B, Spintex Road', readonly: state === 'saving' }) + btn + '</div>');
    };
  }
  P.def('drv-dropoff', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'ready', render: withToast(home('return', dropSheet('ready'))), notes: { keep: ['Needs a fresh GPS fix within 20 seconds.', 'Bulk trips queue parking offline. Only a fresh server read marks it done.'] } });
  P.def('drv-dropoff-finding', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'finding', render: withToast(home('return', dropSheet('finding'))) });
  P.def('drv-dropoff-nofix', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'no location', render: withToast(home('return', dropSheet('nofix'))) });
  P.def('drv-dropoff-saving', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'saving', render: withToast(home('return', dropSheet('saving'))), mount: () => { setTimeout(() => { if (P.cur === 'drv-dropoff-saving') P.go('drv-complete', {}, true); }, 1400); } });
  P.def('drv-dropoff-failed', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'failed', render: withToast(home('return', dropSheet('failed'))) });
  P.def('drv-complete', { app: 'driver', group: G6, title: 'Trip complete', state: 'success', render: withToast(home('complete')), notes: { what: 'Complete after the server confirms parking. Tracking stops.' } });

  // Menu screens
  P.def('drv-drawer', {
    app: 'driver', group: G7, title: 'Menu', render: withToast(home('unloading', c => '<div class="scrim drv-left" role="dialog" aria-modal="true" aria-label="Menu"><button class="drv-scrim-x" data-back aria-label="Close menu"></button><nav class="drv-drawer">' +
      '<div class="who"><span class="avatar">KA</span><div><b>Kojo Asante</b><small>Driver</small></div></div>' +
      U.rows([['person', 'My profile', 'drv-profile'], ['event_upcoming', 'Upcoming trips', 'drv-upcoming'], ['history', 'Trip history', 'drv-history'], ['key', 'Change password', 'drv-changepw']].map(x => U.row({ icon: x[0], label: x[1], go: x[2] })).join('')) +
      '<span class="spacer"></span>' + U.row({ icon: 'logout', label: 'Sign out', go: 'drv-signout', chev: false, cls: 'out' }) + '<div class="ver">Version 1.5.0 (60) · Dev</div></nav></div>'))
  });
  P.def('drv-signout', { app: 'driver', group: G7, title: 'Sign out?', state: 'unsent work', render: withToast(home('unloading', () => U.dialog({ title: 'Sign out?', body: '3 changes are not sent yet. They send after you sign in again.', actions: U.btn('Sign out', { kind: 'danger-text', go: 'drv-login' }) + U.btn('Stay signed in', { block: false, back: true }) }))), notes: { what: 'Warns before sign-out drops unsent work.', keep: ['Queued work stays on the phone for the same account.'] } });

  P.def('drv-upcoming', {
    app: 'driver', group: G7, title: 'Upcoming trips', render: withToast(c => U.bar({ back: true, title: 'Upcoming trips', off: c.off }) + U.body(
      U.sec('Next', U.rows(U.row({ icon: 'local_shipping', label: 'Today · 11:30', sub: 'Awudome → 3 stops', go: 'drv-upcoming-details' }))) +
      U.sec('Later', U.rows(U.row({ icon: 'local_shipping', label: 'Tomorrow · 07:00', sub: 'Awudome → 3 stops', go: 'drv-upcoming-details' }) + U.row({ icon: 'local_shipping', label: '21 Dec · 08:30', sub: 'Tema Terminal → 1 stop', go: 'drv-upcoming-details' }))), { top: true }))
  });
  P.def('drv-upcoming-details', {
    app: 'driver', group: G7, title: 'Trip details', state: 'sheet', render: withToast(c => P.screens['drv-upcoming'].render(c) + U.sheet('Today · 11:30',
      U.rows([['local_shipping', 'Anasset Depot', 'Truck pick-up'], ['warehouse', 'Awudome Loading Station', 'Load'], ['location_on', 'Dzorwulu Hotel', '14.5 kg × 6'], ['location_on', 'Osu Food Court', '6 kg × 12'], ['location_on', 'Labone Laundry', '50 kg × 2'], ['local_parking', 'Truck parking', 'Record where you park']].map(x => U.row({ icon: x[0], label: x[1], sub: x[2] })).join('')) +
      U.sec('Truck and crew', U.rows(U.kv('Vehicle', 'GT 4821-21') + U.kv('Assistant', TRIP.assistant) + U.kv('Trip', 'MKTA2019') + U.kv('Begin trip', 'From 11:15'))) +
      '<div style="margin-top:8px">' + U.btn('Cancel trip', { kind: 'danger-text', block: true, go: 'drv-cancel' }) + '</div>')), notes: { keep: ['The same 15-minute rule applies here as on the trip sheet.'] }
  });
  P.def('drv-history', {
    app: 'driver', group: G7, title: 'Trip history', render: withToast(c => U.bar({ back: true, title: 'Trip history', off: c.off }) + U.body(U.rows(
      U.row({ icon: 'local_shipping', label: 'Today', sub: 'Awudome → 4 stops', value: '07:10–17:42', go: 'drv-history-details' }) +
      U.row({ icon: 'local_shipping', label: '17 Dec', sub: 'Awudome → 2 stops', value: '06:55–15:20', go: 'drv-history-details' }) +
      U.row({ icon: 'local_shipping', label: '16 Dec', sub: 'Tema Terminal → 1 stop', value: 'Cancelled', tone: 'err', go: 'drv-history-details' })), { top: true }))
  });
  P.def('drv-history-details', {
    app: 'driver', group: G7, title: 'Trip history details', state: 'sheet', render: withToast(c => P.screens['drv-history'].render(c) + U.sheet('Today · 07:10–17:42',
      U.rows(TRIP.stops.map(s => lead(iconTone('check_circle', 'ok'), { label: s.name, sub: s.done })).join('')) +
      U.sec('Truck', U.rows(U.kv('Parking', 'Yard B') + U.kv('Vehicle', 'GT 4821-21') + U.kv('Trip', TRIP.id)))))
  });
  P.def('drv-profile', { app: 'driver', group: G7, title: 'My profile', render: withToast(c => U.bar({ back: true, title: 'My profile' }) + U.body('<div class="drv-profile"><span class="avatar lg">KA</span><div><b>Kojo Asante</b>' + U.btn('Change photo', { kind: 'text', act: 'toast', arg: 'Photo uploaded.' }) + '</div></div>' + U.rows(U.kv('First name', 'Kojo') + U.kv('Last name', 'Asante') + U.kv('Email', 'kojo.asante@anasset.co') + U.kv('Role', 'Driver') + U.kv('Version', '1.5.0 (60) · Dev')), { top: true })) });
  P.def('drv-changepw', { app: 'driver', group: G7, title: 'Change password', render: withToast(c => U.bar({ back: true, title: 'Change password' }) + U.body(U.fields(U.field({ label: 'Current password', value: '••••••••', trail: eye }) + U.field({ label: 'New password', value: '••••••••••', trail: eye }) + U.field({ label: 'Confirm password', value: '••••••••••', trail: eye })), { top: true }) + U.foot(U.btn('Change password', { act: 'toast', arg: 'Password changed.' }))), notes: { keep: ['At least 8 characters. The match check is exact.'] } });

  // System and recovery
  P.def('drv-perm-location', { app: 'driver', group: G8, title: 'Location access', state: 'disclosure', render: withToast(home('upnext-due', () => U.dialog({ title: 'Allow location?', body: 'We record your location during a trip. This continues when you switch apps or lock the screen.', actions: U.dbtn('Not now', { go: 'drv-gps-off' }) + U.btn('Continue', { block: false, back: true }) }))), notes: { keep: ['Same disclosure text meaning. Foreground service only; no background permission.'] } });
  P.def('drv-gps-off', { app: 'driver', group: G8, title: 'Location is off', state: 'blocked', render: withToast(home('enroute', null, { notice: U.notice('err', 'location_off', 'Location is off.', U.btn('Turn on', { kind: 'text', act: 'toast', arg: 'Opens Location settings.' })) })), notes: { what: 'The trip stays. One line says what to fix.' } });
  P.def('drv-offline', { app: 'driver', group: G8, title: 'Working offline', state: 'offline', render: withToast(c => home('unloading')(Object.assign({}, c, { off: true }))), notes: { what: 'One line says what waits to send.', keep: ['Bulk steps queue in order. Tank steps stay online only.'] } });
  P.def('drv-assistant', { app: 'driver', group: G8, title: 'Assistant view', state: 'view only', render: withToast(home('assistant')), notes: { what: 'The assistant sees the same sheet without the button.' } });
  P.def('drv-refused', { app: 'driver', group: G8, title: 'Change refused', state: 'error', render: withToast(c => handover(c, { refused: 'ANS-145-00977' })), notes: { keep: ['A refused write stops the queue until it is fixed.'] } });
  P.def('drv-session', { app: 'driver', group: G8, title: 'Session ended', state: 'sign in again', render: withToast(home('unloading', () => U.dialog({ title: 'Sign in again', body: 'Your trip work is saved on this phone.', actions: U.btn('Sign in', { block: false, go: 'drv-login' }) }))), notes: { what: 'Work stays saved. One button to sign in.' } });
})();
