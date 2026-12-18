/* Anasset Driver: redesign prototype screens. Sample data only. */
(function () {
  'use strict';
  const ic = U.ic, esc = P.esc;

  // ---------- sample data ----------
  const TRIP = {
    id: 'DOSZF1626', type: 'Bulk cylinders', truck: 'Isuzu NQR · GT 4821-21',
    driver: 'Kojo Asante', assistant: 'Yaw Boateng',
    pickup: { name: 'Anasset Depot', addr: 'Spintex Road, Accra' },
    station: { name: 'Awudome Loading Station', addr: 'Awudome Estates, Accra', loaded: '14.5 kg × 30 · 6 kg × 10 · 50 kg × 4' },
    stops: [
      { name: 'Mawuli Gas Retail', addr: 'Kpone Junction, Kpone', ref: 'ORD-2218', lines: '14.5 kg × 10 · 6 kg × 4', done: 'Delivered 14 (9 with codes) · Collected 6' },
      { name: 'Adjoa Mensah Enterprises', addr: 'Plot 14 Ashaiman Road, Tema', ref: 'ORD-2231', lines: '14.5 kg × 12 · 6 kg × 6' },
      { name: 'Grace Chop Bar', addr: 'Community 11, Tema', ref: 'ORD-2240', lines: '14.5 kg × 8' },
      { name: 'Tema General Hospital Kitchen', addr: 'Hospital Road, Tema', ref: 'ORD-2244', lines: '50 kg × 4' }
    ]
  };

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

  // ---------- map ----------
  function map(phase, h, aspect) {
    const vbH = Math.max(360, Math.round(600 / (aspect || 1.7)));
    const vbY = -Math.round((vbH - 360) / 2);
    const stopsXY = [[150, 210], [300, 150], [410, 205], [520, 120]];
    const station = [70, 120], park = [560, 300];
    const doneUpTo = { upnext: -1, transit: -1, station: -1, loading: -1, proceed: 0, enroute: 0, arrived: 1, unloading: 1, refill: 1, checkin: 1, stop: 0, return: 3, complete: 3, assistant: 1 }[phase] ?? 1;
    let truck = phase === 'return' || phase === 'complete' ? [535, 250] : phase === 'transit' ? [40, 220] : (phase === 'station' || phase === 'loading' || phase.startsWith('upnext')) ? station : phase === 'proceed' || phase === 'enroute' || phase === 'stop' ? [220, 185] : stopsXY[1];
    const pts = [station].concat(stopsXY).concat([park]);
    const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ');
    const donePts = pts.slice(0, doneUpTo + 2);
    const donePath = donePts.length > 1 ? donePts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') : '';
    let svg = '<svg viewBox="0 ' + vbY + ' 600 ' + vbH + '" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Route map">' +
      '<rect class="m-bg" y="' + vbY + '" width="600" height="' + vbH + '" fill="#0A1540"/>' +
      '<path d="M0 300 C120 280 200 330 330 310 S520 280 600 330 L600 ' + (vbY + vbH) + ' L0 ' + (vbY + vbH) + 'Z" class="m-sea" fill="#0C2160"/>' +
      '<g class="m-road" stroke="rgba(255,255,255,.07)" stroke-width="10" fill="none" stroke-linecap="round"><path d="M-10 60 L610 90"/><path d="M-10 -60 L610 -20"/><path d="M-10 420 L610 380"/><path d="M40 -400 L140 800"/><path d="M-10 250 L610 230"/><path d="M380 -400 L240 800"/><path d="M440 -400 L600 800"/></g>' +
      '<g class="m-road2" stroke="rgba(255,255,255,.045)" stroke-width="4" fill="none"><path d="M0 170 L600 140"/><path d="M180 -400 L260 800"/><path d="M460 -400 L340 800"/><path d="M0 120 L250 30"/><path d="M350 360 L600 200"/></g>' +
      '<path d="' + path + '" stroke="#00BAED" stroke-opacity=".55" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/>' +
      (donePath ? '<path d="' + donePath + '" stroke="#00B849" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>' : '') +
      '<g font-family="Urbanist,sans-serif" font-weight="700" font-size="13">' +
      '<rect x="' + (station[0] - 11) + '" y="' + (station[1] - 11) + '" width="22" height="22" rx="6" fill="#FF7A00"/><text x="' + station[0] + '" y="' + (station[1] + 4) + '" text-anchor="middle" fill="#1A0A00" font-size="12">L</text>' +
      stopsXY.map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="12" fill="' + (i <= doneUpTo && !(i === 1 && phase !== 'return' && phase !== 'complete') ? '#00B849' : i === 1 ? '#00BAED' : '#1B2A66') + '" stroke="#020E38" stroke-width="3"/><text x="' + p[0] + '" y="' + (p[1] + 4.5) + '" text-anchor="middle" fill="' + (i === 1 ? '#01122F' : '#fff') + '">' + (i + 1) + '</text>').join('') +
      '<rect x="' + (park[0] - 11) + '" y="' + (park[1] - 11) + '" width="22" height="22" rx="6" fill="#1B2A66" stroke="#9AA5CF"/><text x="' + park[0] + '" y="' + (park[1] + 4) + '" text-anchor="middle" fill="#fff" font-size="12">P</text>' +
      '</g>' +
      '<circle cx="' + truck[0] + '" cy="' + truck[1] + '" r="26" fill="#00BAED" opacity=".18"/><circle cx="' + truck[0] + '" cy="' + truck[1] + '" r="9" fill="#00BAED" stroke="#fff" stroke-width="3"/>' +
      '</svg>';
    return '<div class="map" style="height:' + h + '">' + svg +
      '<span class="gps' + (P.ui.net === 'off' ? '' : '') + '"><span class="dot"></span>GPS on · Ashaiman Road</span>' +
      (['proceed', 'enroute', 'transit', 'return', 'stop'].includes(phase) ? '<button class="btn ghost-dark" style="position:absolute;right:12px;bottom:12px;min-height:44px;background:rgba(2,14,56,.88)" data-act="toast" data-arg="Opens Google Maps navigation to the next point.">' + ic('navigation', 'sm') + 'Open map</button>' : '') +
      '</div>';
  }

  // ---------- trip sheet pieces ----------
  const PH = {
    'upnext-early': { head: 'Up next', chip: U.badge('neutral', 'Today · 11:30'), step: -1 },
    'upnext-due': { head: 'Up next', chip: U.badge('bad', 'Starts in 4 min · 10:46'), step: -1 },
    transit: { head: 'Ongoing trip', chip: U.badge('wait', 'In transit'), step: 0 },
    station: { head: 'Ongoing trip', chip: U.badge('wait', 'At loading station'), step: 0 },
    loading: { head: 'Ongoing trip', chip: U.badge('wait', 'Loading'), step: 0 },
    proceed: { head: 'Ongoing trip', chip: U.badge('info', 'Loaded'), step: 1 },
    enroute: { head: 'Ongoing trip', chip: U.badge('wait', 'In transit'), step: 1 },
    arrived: { head: 'Ongoing trip', chip: U.badge('info', 'At delivery point'), step: 1 },
    unloading: { head: 'Ongoing trip', chip: U.badge('info', 'Unloading'), step: 1 },
    refill: { head: 'Ongoing trip', chip: U.badge('wait', 'Refill run'), step: 1 },
    checkin: { head: 'Ongoing trip', chip: U.badge('wait', 'Check-in needed'), step: 1 },
    stop: { head: 'Ongoing trip', chip: U.badge('neutral', 'Stopped · Vehicle check'), step: 1 },
    'return': { head: 'Ongoing trip', chip: U.badge('wait', 'Return truck'), step: 2 },
    complete: { head: 'Trip complete', chip: U.badge('ok', 'Complete'), step: 3 },
    assistant: { head: 'Ongoing trip', chip: U.badge('info', 'Unloading'), step: 1 }
  };

  function steps(phase) {
    const s = PH[phase].step;
    const st = i => i < s ? 'done' : i === s ? 'now' : '';
    const k = (i, n) => '<div class="k"><span>' + (i < s ? 'Done' : i === s ? 'Now' : 'Next') + '</span>' + (i < s ? ic('check_circle', 'xs fill') : '') + '</div>';
    return '<div class="steps" aria-label="Trip progress">' +
      '<div class="step ' + st(0) + '">' + k(0) + '<b>Load</b><span>Awudome station</span></div>' +
      '<div class="step ' + st(1) + '">' + k(1) + '<b>Deliver</b><span>' + (s > 1 ? '4 of 4 done' : 'Stop 2 of 4') + '</span></div>' +
      '<div class="step ' + st(2) + '">' + k(2) + '<b>Return truck</b><span>Record parking</span></div></div>';
  }

  function routeCard(phase) {
    const s = PH[phase].step;
    const row = (icon, tone, title, sub, extra, right) => '<div class="li" style="cursor:default;align-items:flex-start"><span class="lead" style="' + tone + '">' + ic(icon, 'sm') + '</span><div class="main"><div class="t-body">' + title + '</div><div class="t-sub">' + sub + '</div>' + (extra ? '<div class="t-sub" style="color:var(--ink);font-weight:600">' + extra + '</div>' : '') + '</div>' + (right || '') + '</div>';
    const ok = 'background:var(--ok-bg);color:var(--ok)';
    const now = 'background:rgba(0,186,237,.16);color:#0086AD';
    const idle = '';
    let html = '<div class="card flush"><div class="row-between" style="padding:14px 16px 4px"><span class="t-kicker">Route</span><span class="t-sub">7 points</span></div><div class="list">';
    html += row('local_shipping', s >= 0 ? ok : idle, 'Truck pick-up', TRIP.pickup.name + ' · ' + TRIP.pickup.addr, '', s >= 0 ? U.badge('ok', 'Done', false) : '');
    html += row('warehouse', s > 0 ? ok : s === 0 ? 'background:var(--wait-bg);color:var(--wait)' : idle, 'Loading station', TRIP.station.name, s > 0 ? 'Loaded ' + TRIP.station.loaded : '', s > 0 ? U.badge('ok', 'Done', false) : s === 0 ? U.badge('wait', 'Now', false) : '');
    TRIP.stops.forEach((st, i) => {
      const done = s > 1 || (s === 1 && i === 0);
      const cur = s === 1 && i === 1;
      html += row(done ? 'check' : 'location_on', done ? ok : cur ? now : idle, (i + 1) + '. ' + st.name, st.addr + ' · ' + st.ref, done ? (st.done || 'Delivered ' + st.lines.replace(/ · /g, ', ')) : st.lines, done ? U.badge('ok', 'Delivered', false) : cur ? U.badge('info', phase === 'refill' ? 'Refill run' : 'Now', false) : '');
    });
    html += row('local_parking', s === 2 ? 'background:var(--ok-bg);color:var(--ok)' : s > 2 ? ok : idle, 'Truck parking', s > 2 ? 'Yard B, Spintex Road · recorded 17:42' : 'Record where you park', '', s > 2 ? U.badge('ok', 'Done', false) : s === 2 ? U.badge('ok', 'Now', false) : '');
    return html + '</div></div>';
  }

  function crewCard() {
    return '<div class="card"><div class="t-kicker" style="margin-bottom:8px">Vehicle and crew</div>' + U.kv('Vehicle', TRIP.truck) + U.kv('Driver', TRIP.driver) + U.kv('Driver assistant', TRIP.assistant) + '</div>';
  }

  function nowCard(phase) {
    const s = TRIP.stops[1];
    if (phase.startsWith('upnext')) {
      return '<div class="card"><div class="row-between"><span class="t-kicker kicker-brand">Trip #' + TRIP.id + '</span>' + PH[phase].chip + '</div>' +
        '<div class="t-title" style="margin:8px 0 2px">4 delivery points</div><div class="t-sub">Load at ' + TRIP.station.name + ' · 44 full cylinders</div>' +
        '<hr class="divider">' + U.kv('First stop', TRIP.stops[0].name) + U.kv('Vehicle', TRIP.truck) + U.kv('Assistant', TRIP.assistant) + '</div>';
    }
    if (['transit', 'station', 'loading'].includes(phase)) {
      return '<div class="card"><div class="row-between"><span class="t-kicker kicker-brand">Loading station</span>' + PH[phase].chip + '</div>' +
        '<div class="t-title" style="margin:8px 0 2px">' + TRIP.station.name + '</div><div class="t-sub">' + ic('location_on', 'xs') + ' ' + TRIP.station.addr + '</div>' +
        '<hr class="divider"><div class="t-sub" style="color:var(--ink);font-weight:650">Load for this trip</div><div class="t-body" style="margin-top:4px">' + TRIP.station.loaded + '</div>' +
        (phase !== 'transit' ? '<div class="t-sub" style="margin-top:8px">No tank readings for bulk cylinder trips.</div>' : '') + '</div>';
    }
    if (phase === 'return') {
      return '<div class="card"><div class="row-between"><span class="t-kicker kicker-brand">All 4 deliveries done</span>' + PH[phase].chip + '</div>' +
        '<div class="t-title" style="margin:8px 0 2px">Return the truck</div><div class="t-sub">Park the truck, then record the parking point. The trip ends when the server confirms it.</div></div>';
    }
    return '<div class="card"><div class="row-between"><span class="t-kicker kicker-brand">Stop 2 of 4 · ' + s.ref + '</span>' + PH[phase].chip + '</div>' +
      '<div class="t-title" style="margin:8px 0 2px">' + s.name + '</div><div class="t-sub">' + ic('location_on', 'xs') + ' ' + s.addr + '</div>' +
      '<hr class="divider"><div class="row"><span class="lead" style="width:40px;height:40px;border-radius:10px;background:var(--tile);display:grid;place-items:center;color:var(--navy)">' + ic('propane_tank') + '</span><div class="grow"><div class="t-body" style="font-weight:650">Deliver ' + s.lines + '</div><div class="t-sub">18 full cylinders · empties optional</div></div></div>' +
      (phase === 'refill' ? '<div class="banner info" style="margin-top:12px">' + ic('autorenew') + '<div><b>Refilling at the loading station.</b> This delivery stays open during its refill run. You can serve other customers meanwhile.</div></div>' : '') +
      '</div>';
  }

  function syncLine(c) {
    if (!c.off) return '';
    return U.banner('wait', 'cloud_off', '<b>Saved on this phone.</b> 1 change is waiting to send. It sends when the signal returns.', '<button class="btn outline" data-act="toast" data-arg="Trying to send now…">Retry</button>');
  }

  function actions(phase, c) {
    const add = U.btn('Add a stop', { kind: 'outline', icon: 'front_hand', go: 'drv-stop' });
    if (c.drole === 'assistant' || phase === 'assistant') return '<div class="actionbar">' + U.banner('info', 'visibility', '<b>View only.</b> Only the trip\'s driver can make changes.') + '</div>';
    const A = {
      'upnext-early': '<div class="t-sub center">Begin trip opens 15 minutes before the start time.</div>' + U.btn('Cancel trip', { kind: 'danger-outline', block: true, go: 'drv-cancel' }),
      'upnext-due': U.commit('Begin trip', 'Trip #' + TRIP.id, { go: 'drv-begin', icon: 'play_arrow' }) + U.btn('Cancel trip', { kind: 'danger-outline', block: true, go: 'drv-cancel' }),
      transit: U.commit('Arrived at loading station', TRIP.station.name, { go: 'drv-home-station', replace: true, icon: 'flag' }) + add,
      station: U.commit('Begin loading', 'At ' + TRIP.station.name, { go: 'drv-home-loading', replace: true, icon: 'play_arrow' }),
      loading: U.commit('Loading completed', '44 full cylinders', { go: 'drv-home-proceed', replace: true, icon: 'check' }),
      proceed: U.commit('Proceed to next delivery point', 'Opens Google Maps · ' + TRIP.stops[1].name, { go: 'drv-home-enroute', replace: true, icon: 'navigation' }),
      enroute: U.commit('Arrived at delivery point', TRIP.stops[1].name, { go: 'drv-home-arrived', replace: true, icon: 'flag' }) + add,
      arrived: U.commit('Begin unloading', TRIP.stops[1].name, { go: 'drv-home-active', replace: true, icon: 'play_arrow' }),
      unloading: U.commit('Unloading completed', 'Record cylinders, empties and way bill', { go: 'drv-unload-handover', icon: 'inventory_2' }),
      refill: U.commit('Heading back to ' + TRIP.stops[1].name, 'Refill done at the station', { act: 'toast', arg: 'Next: Arrived back at ' + TRIP.stops[1].name, icon: 'u_turn_left' }) + U.btn('Proceed to next delivery point', { kind: 'outline', block: true, icon: 'navigation', act: 'toast', arg: 'Opens Google Maps to Grace Chop Bar.' }),
      checkin: U.commit('Check in to continue trip', 'Last location is over 30 minutes old', { act: 'toast', arg: 'Location sent. Continue the trip.', icon: 'my_location' }),
      stop: U.commit('Continue trip', 'Stopped at 11:52 · Vehicle check', { go: 'drv-continue', icon: 'play_arrow' }),
      'return': c.off
        ? '<button class="btn-commit is-disabled" aria-disabled="true"><span class="lbl">Parking queued<small>Saved on this phone. Waiting for confirmation.</small></span><span class="tile">' + ic('schedule') + '</span></button>' + U.btn('Retry now', { kind: 'outline', block: true, icon: 'refresh', act: 'toast', arg: 'Still offline. The parking point sends when the signal returns.' })
        : U.commit('Confirm drop-off', 'Record where you parked', { go: 'drv-dropoff', icon: 'local_parking' }) + add
    };
    return '<div class="actionbar">' + (A[phase] || '') + '</div>';
  }

  function topbar(c) {
    return U.top({ menu: { go: 'drv-drawer' }, brand: 'Driver', right: U.net(c.off, c.off ? 1 : 0) + '<button class="icon-btn" data-act="toast" data-arg="Trips refreshed." aria-label="Refresh trips">' + ic('refresh') + '</button>' });
  }

  // Home = map + one trip sheet. Wide: map left, sheet right. Compact: map top, sheet below.
  function home(phase, overlay) {
    return function (c) {
      const phaseUse = c.drole === 'assistant' ? phase : phase;
      if (phase === 'complete') return homeShell(c, 'complete', completePanel(), '', overlay);
      const body = '<div class="stack" style="padding:16px">' + (phase.startsWith('upnext') ? '' : steps(phaseUse)) + nowCard(phaseUse) + syncLine(c) + routeCard(phaseUse) + crewCard() + '</div>';
      return homeShell(c, phaseUse, body, actions(phaseUse, c), overlay);
    };
  }
  function homeShell(c, phase, body, actionsHtml, overlay) {
    const head = '<div style="padding:16px 16px 0"><div class="row-between"><div><div class="t-kicker">' + (PH[phase] ? PH[phase].head : 'Up next') + '</div><div class="t-head">Trip #' + TRIP.id + ' · ' + TRIP.type + '</div></div></div></div>';
    if (c.wide) {
      return topbar(c) + '<div class="panes"><div class="pane-main">' + map(phase, '100%', (c.w - 440) / (c.h - 112)) + '</div><div class="pane-aside" style="width:440px"><div class="app-body">' + head + body + '</div>' + actionsHtml + '</div></div>' + (overlay ? overlay(c) : '');
    }
    const mh = c.medium ? '420px' : '240px';
    return topbar(c) + '<div class="app-body">' + map(phase, mh, c.w / parseInt(mh)) + '<div style="margin-top:-18px;position:relative;background:var(--stage);border-radius:20px 20px 0 0"><div class="grab" style="width:36px;height:4px;border-radius:2px;background:var(--line-strong);margin:0 auto;position:relative;top:8px"></div>' + head + '<div class="' + (c.medium ? 'readable' : '') + '">' + body + '</div></div></div>' + actionsHtml + (overlay ? overlay(c) : '');
  }

  function completePanel() {
    return '<div class="stack" style="padding:16px">' + steps('complete') +
      '<div class="hero glow-green"><div class="t-kicker">Trip complete</div><div class="t-title" style="margin-top:6px">All deliveries done</div><div class="t-sub" style="margin-top:6px">Truck return recorded for Trip #' + TRIP.id + ' at 17:42. Location tracking has stopped.</div></div>' +
      '<div class="card">' + U.kv('Delivered', '62 cylinders') + U.kv('With codes', '41') + U.kv('Empties collected', '19') + U.kv('Parking', 'Yard B, Spintex Road') + '</div>' +
      U.btn('View trip history', { kind: 'outline', block: true, icon: 'history', go: 'drv-history' }) +
      '<div class="card"><div class="t-kicker" style="margin-bottom:6px">Up next</div><div class="t-sub">You have no upcoming trips at the moment.</div></div></div>';
  }

  // ---------- helpers for full-screen task pages (phone) / side panel (tablet) ----------
  function task(c, o) {
    // o: title, sub, body, foot, phase
    const header = '<header class="topbar"><button class="icon-btn" data-back aria-label="Close">' + ic('close') + '</button><div class="title"><div class="t-head">' + o.title + '</div><div class="sub">' + o.sub + '</div></div>' + U.net(c.off) + '</header>';
    const foot = '<div class="actionbar">' + o.foot + '</div>';
    if (c.wide) {
      return topbar(c) + '<div class="panes"><div class="pane-main">' + map(o.phase || 'unloading', '100%', (c.w - 520) / (c.h - 112)) + '</div><div class="pane-aside" style="width:520px">' +
        header.replace('class="topbar"', 'class="topbar" style="background:var(--chrome-2)"') + '<div class="app-body"><div class="stack" style="padding:16px">' + o.body + '</div></div>' + foot + '</div></div>' + (o.overlay || '');
    }
    return header + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + o.body + '</div></div>' + foot + (o.overlay || '');
  }

  const custSub = () => TRIP.stops[1].name + ' · ' + TRIP.stops[1].ref;

  function syncFoot(c, extra) {
    const line = c.off
      ? '<div class="row" style="gap:8px;color:var(--wait);font-size:calc(14px * var(--fs));font-weight:650">' + ic('cloud_off', 'sm') + 'Saved on this phone. Reconnect to complete this delivery.</div>'
      : D().sizes[0].pend.length
        ? '<div class="row" style="gap:8px;color:var(--info);font-size:calc(14px * var(--fs));font-weight:650" data-act="toast" data-arg="Sending saved changes…">' + ic('sync', 'sm') + 'Saved on this phone. Waiting to sync. Tap to retry.</div>'
        : '<div class="row" style="gap:8px;color:var(--ok);font-size:calc(14px * var(--fs));font-weight:650">' + ic('check_circle', 'sm') + 'Draft saved on this phone.</div>';
    return line + (extra || '');
  }

  function flowSteps(i) {
    const names = ['Handover', 'Empties', 'Way bill', 'Review'];
    return '<div class="seg" style="gap:6px">' + names.map((n, k) => '<div style="text-align:center"><div style="height:6px;border-radius:3px;background:' + (k < i ? 'var(--ok)' : k === i ? 'var(--action)' : 'var(--line)') + '"></div><div style="font-size:calc(12px * var(--fs));font-weight:700;margin-top:6px;color:' + (k === i ? 'var(--ink)' : 'var(--muted)') + '">' + n + '</div></div>').join('') + '</div>';
  }

  function codeRows(list, pend, removable) {
    if (!list.length) return '<div class="t-sub">No codes yet. Codes are optional.</div>';
    return '<div class="chips">' + list.map(code => {
      const p = pend && pend.includes(code);
      return '<span class="code-chip' + (p ? ' pending' : '') + '">' + ic(p ? 'schedule' : 'check_circle', 'fill') + code + '<span class="t-sub" style="font-size:calc(12px * var(--fs));color:inherit">' + (p ? 'On phone' : 'Saved') + '</span>' +
        (removable ? '<button class="icon-btn" style="width:32px;height:32px;margin-right:-6px" data-act="drvRemoveCode" data-arg="' + code + '" aria-label="Remove ' + code + '">' + ic('close', 'xs') + '</button>' : '') + '</span>';
    }).join('') + '</div>';
  }

  // ---------- actions ----------
  P.act('toast', (msg) => { P.st.toast = msg; setTimeout(() => { if (P.st.toast === msg) { P.st.toast = null; P.render(); } }, 2600); });
  P.act('drvCount', (d) => { const s = D().sizes[D().si]; s.count = Math.max(s.codes.length, Math.min(s.ordered, s.count + Number(d))); D().err = ''; });
  P.act('drvMode', (m) => { D().mode = m; });
  P.act('drvAddCode', () => {
    const s = D().sizes[D().si];
    const n = 'ANS-145-0' + (1060 + s.codes.length);
    if (s.codes.length >= s.count) { D().err = 'Codes cannot exceed the handed-over count.'; return; }
    s.codes.push(n); s.pend.push(n); D().err = '';
  });
  P.act('drvDupCode', () => { D().err = 'This code is already recorded.'; });
  P.act('drvRemoveCode', (code) => { const s = D().sizes[D().si]; s.codes = s.codes.filter(c => c !== code); s.pend = s.pend.filter(c => c !== code); });
  P.act('drvSize', (d) => { D().si = Math.max(0, Math.min(D().sizes.length - 1, D().si + Number(d))); D().err = ''; });
  P.act('drvShort', () => { D().sizes[0].count = 10; });
  P.act('drvFull', () => { D().sizes[0].count = 12; });
  P.act('drvOwn', (d) => { const e = D().empties[D().ei]; e.own = Math.max(0, e.own + Number(d)); });
  P.act('drvESize', (d) => { D().ei = Math.max(0, Math.min(1, D().ei + Number(d))); });
  P.act('drvWaybill', () => { D().waybill = !D().waybill; });
  P.act('drvReset', () => { P.st.drv = fresh(); });

  const toastHtml = () => P.st.toast ? U.snack(P.st.toast) : '';
  const withToast = fn => c => fn(c) + toastHtml();

  // ---------- screens ----------
  const G1 = 'Sign in', G2 = 'Trip sheet (home)', G3 = 'Bulk delivery', G4 = 'Tank delivery', G5 = 'Stops and checks', G6 = 'Return and finish', G7 = 'Menu screens', G8 = 'System and recovery';

  // Sign in
  function authShell(c, inner) {
    const art = '<div style="position:relative;overflow:hidden;background:var(--chrome);color:var(--chrome-ink);padding:' + (c.medium ? '56px 32px 40px' : '40px 24px 32px') + '"><div style="position:absolute;right:-40px;top:-30px;width:220px;height:180px;border-radius:50%;background:var(--sky);filter:blur(60px);opacity:.28"></div>' +
      '<div class="row" style="gap:12px;position:relative"><span class="brand-chip" style="width:52px;height:52px"><img src="assets/flame.png" alt="" style="height:34px"></span><div><img src="assets/wordmark-white.png" alt="anasset" style="height:24px;display:block"><span class="app-tag" style="display:inline-block;margin-top:6px">Driver</span></div></div></div>';
    if (c.wide) return '<div class="panes"><div class="pane-main" style="position:relative;overflow:hidden;background:var(--chrome);justify-content:center;padding:48px"><div style="position:absolute;right:-80px;top:-60px;width:420px;height:320px;border-radius:50%;background:var(--sky);filter:blur(90px);opacity:.22"></div>' + art.replace(/<div style="position:absolute[^>]*><\/div>/, '').replace('padding:56px 32px 40px', 'padding:0;background:transparent') + '<div class="t-title" style="color:var(--chrome-ink);margin-top:28px;max-width:420px">Deliver, record and return the truck. Your work is saved on the phone when the signal drops.</div></div><div class="pane-main" style="justify-content:center"><div style="max-width:440px;width:100%;margin:0 auto;padding:32px">' + inner + '</div></div></div>';
    return '<div class="app-body">' + art + '<div class="' + (c.medium ? 'readable' : '') + '" style="padding:24px">' + inner + '</div></div>';
  }

  P.def('drv-splash', { app: 'driver', group: G1, title: 'Opening the app', render: c => '<div style="position:absolute;inset:0;background:var(--chrome);display:grid;place-items:center"><div class="center"><span class="brand-chip" style="width:84px;height:84px;margin:0 auto"><img src="assets/flame.png" alt="" style="height:54px"></span><img src="assets/wordmark-white.png" alt="anasset" style="height:30px;display:block;margin:18px auto 8px"><span class="app-tag">Driver</span><div class="spinner" style="margin:40px auto 0"></div></div></div>', notes: { what: 'The brand screen while the app checks the saved sign-in. It moves on as soon as the check ends, not after a fixed 3-second wait.', try: ['Pick “Sign in” in the list to continue.'] } });

  const loginForm = (c, err, busy) => '<div class="t-title">Sign in</div><div class="t-sub" style="margin:6px 0 20px">Use your staff ID or email address.</div><div class="stack-lg">' +
    U.field({ label: 'Staff ID or email', value: 'kojo.asante@anasset.co', mode: 'email', err: err === 'cred' ? ' ' : '' }) +
    U.field({ label: 'Password', value: '••••••••••', type: 'text', trail: '<button class="icon-btn" style="width:40px;height:40px" aria-label="Show password">' + ic('visibility') + '</button>', err: err === 'cred' ? 'Staff ID or password is not correct. Check them and try again.' : '' }) +
    (err === 'net' ? U.banner('wait', 'wifi_off', '<b>No connection.</b> Check your internet and try again. Your saved trip work stays on this phone.') : '') +
    (err === 'access' ? U.banner('bad', 'block', '<b>This account cannot use the Driver app.</b> Ask your dispatcher to check your role.') : '') +
    U.commit(busy ? 'Signing in…' : 'Sign in', '', { go: 'drv-home-active', icon: 'login', spin: busy, disabled: busy }) +
    U.btn('Forgot password?', { kind: 'text', go: 'drv-forgot', style: 'align-self:center' }) + '</div>';

  P.def('drv-login', { app: 'driver', group: G1, title: 'Sign in', render: c => authShell(c, loginForm(c)), notes: { what: 'One clear form. Sentence-case labels replace all-caps text. The button stays readable while it works.', changed: ['Separate messages for wrong details, no connection and no access.', 'Tablet shows the brand panel beside the form.'], try: ['Tap Sign in to open the trip sheet.', 'Switch Device to Tablet ⟷.'] } });
  P.def('drv-login-error', { app: 'driver', group: G1, title: 'Sign in', state: 'wrong details', render: c => authShell(c, loginForm(c, 'cred')), notes: { what: 'Wrong staff ID or password. The message sits under the field it is about.' } });
  P.def('drv-login-offline', { app: 'driver', group: G1, title: 'Sign in', state: 'no connection', render: c => authShell(c, loginForm(c, 'net')), notes: { what: 'Today a network error shows “Invalid login ID or password”. The redesign names the real problem.' } });
  P.def('drv-login-access', { app: 'driver', group: G1, title: 'Sign in', state: 'no access', render: c => authShell(c, loginForm(c, 'access')) });
  P.def('drv-login-busy', { app: 'driver', group: G1, title: 'Sign in', state: 'signing in', render: c => authShell(c, loginForm(c, '', true)), notes: { what: 'Fields lock while the app signs in. A time-out returns the form with a message, so the button never sticks.' } });

  P.def('drv-forgot', { app: 'driver', group: G1, title: 'Forgot password', render: c => authShell(c, '<button class="btn text" data-back style="padding:0;margin-bottom:8px">' + ic('arrow_back', 'sm') + 'Back to sign in</button><div class="t-title">Reset your password</div><div class="t-sub" style="margin:6px 0 20px">Enter your staff ID or email address. We send a 6-digit code to your email.</div><div class="stack-lg">' + U.field({ label: 'Staff ID or email', value: 'DRV-0142', focus: true }) + U.commit('Send code', '', { go: 'drv-verify', icon: 'send' }) + '</div>') });
  P.def('drv-verify', { app: 'driver', group: G1, title: 'Enter the code', render: c => authShell(c, '<button class="btn text" data-back style="padding:0;margin-bottom:8px">' + ic('arrow_back', 'sm') + 'Back</button><div class="t-title">Enter the code</div><div class="t-sub" style="margin:6px 0 20px">We sent a 6-digit code to k•••@anasset.co</div><div class="stack-lg"><div class="otp"><span>4</span><span>8</span><span>2</span><span>9</span><span class="on"></span><span></span></div>' + U.commit('Continue', '', { go: 'drv-newpass', disabled: false }) + U.btn('Send a new code', { kind: 'text', act: 'toast', arg: 'A new code is on its way.', style: 'align-self:center' }) + '</div>') });
  P.def('drv-newpass', { app: 'driver', group: G1, title: 'Set a new password', render: c => authShell(c, '<div class="t-title">Set a new password</div><div class="t-sub" style="margin:6px 0 20px">Use at least 8 characters.</div><div class="stack-lg">' + U.field({ label: 'New password', value: '••••••••••', trail: ic('visibility') }) + U.field({ label: 'Confirm new password', value: '•••••••••', trail: ic('visibility'), err: 'The passwords do not match.' }) + U.commit('Save new password', '', { go: 'drv-newpass-done' }) + '</div>'), notes: { what: 'The match check is exact, including letter case. Today the app ignores case.' } });
  P.def('drv-newpass-done', { app: 'driver', group: G1, title: 'Password saved', state: 'success', render: c => authShell(c, '<div class="empty" style="padding:24px 0"><div class="art" style="background:var(--ok-bg);color:var(--ok)">' + ic('check_circle', 'fill') + '</div><div class="t-title">Password saved</div><div class="t-sub">Sign in with your new password.</div></div>' + U.commit('Go to sign in', '', { go: 'drv-login' })) });

  // Trip sheet phases
  const phases = [
    ['drv-home-loadingtrips', 'Loading trips', 'loading'],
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
    'upnext-early': { what: 'The next trip, before its start window. Only Cancel trip is available.', keep: ['Begin trip appears 15 minutes before the start time, or when overdue.'] },
    'upnext-due': { what: 'The start window is open. The time chip turns red at 5 minutes or less.', try: ['Tap Begin trip.'] },
    transit: { what: 'Trip started. The truck drives to the loading station.', try: ['Tap Arrived at loading station.'], keep: ['Begin, arrive and loading steps queue offline on bulk trips and send in order.'] },
    station: { what: 'At the station. Bulk trips have no tank readings.', try: ['Tap Begin loading.'] },
    loading: { what: 'Loading in progress.', try: ['Tap Loading completed.'] },
    proceed: { what: 'Loading is done. One button opens Google Maps to the next delivery point.', try: ['Tap Proceed to next delivery point.'] },
    enroute: { what: 'Driving to the customer. Add a stop is always beside the next action.', try: ['Tap Arrived at delivery point.', 'Or tap Add a stop.'] },
    arrived: { what: 'At the customer.', try: ['Tap Begin unloading.'] },
    unloading: { what: 'The trip sheet: map, progress, the current stop and one next action. This is the main Driver screen.', changed: ['Three progress cards show Load, Deliver and Return at a glance.', 'The current stop is a large card with the customer, address, order and cylinders.', 'The next action is a large button at the bottom of the sheet.', 'Tablet: map on the left, sheet on the right.'], try: ['Tap Unloading completed to record the handover.', 'Switch Network to Offline.', 'Switch Crew to Assistant.'], keep: ['Same steps, same order, same server calls.', 'No separate trip page: the map and one sheet stay.'] },
    refill: { what: 'The empties went to the station for a refill. The stop stays open, and the driver can serve other customers meanwhile.' }
  };
  phases.forEach(([id, title, ph]) => {
    if (['loading', 'empty', 'error'].includes(ph) && id !== 'drv-home-loading') {
      P.def(id, {
        app: 'driver', group: G2, title, state: ph === 'loading' ? 'loading' : ph === 'empty' ? 'empty' : 'error',
        render: withToast(c => {
          const inner = ph === 'loading'
            ? '<div class="card flush">' + U.skelRows(3) + '</div><div class="t-sub center">Loading trips…</div>'
            : ph === 'empty' ? U.empty('event_available', 'No trips right now', 'You have no upcoming trips at the moment. New trips appear here when dispatch assigns them.', U.btn('Refresh', { kind: 'outline', icon: 'refresh', act: 'toast', arg: 'Still no trips.' }))
              : U.empty('wifi_off', 'Couldn’t load trips', 'Check your connection and try again. A started bulk trip still opens from this phone.', U.btn('Try again', { kind: 'primary', icon: 'refresh', go: 'drv-home-active', replace: true }));
          if (c.wide) return topbar(c) + '<div class="panes"><div class="pane-main">' + map('upnext-early', '100%', (c.w - 440) / (c.h - 112)) + '</div><div class="pane-aside" style="width:440px"><div class="app-body"><div class="stack" style="padding:16px"><div class="t-kicker">Up next</div>' + inner + '</div></div></div></div>';
          return topbar(c) + '<div class="app-body">' + map('upnext-early', '240px') + '<div class="stack" style="padding:16px"><div class="t-kicker">Up next</div>' + inner + '</div></div>';
        })
      });
      return;
    }
    P.def(id, { app: 'driver', group: G2, title, roleHome: true, render: withToast(home(ph)), notes: noteFor[ph] || {} });
  });

  P.def('drv-begin', { app: 'driver', group: G2, title: 'Begin trip?', state: 'dialog', render: withToast(home('upnext-due', c => U.dialog({ icon: 'play_arrow', title: 'Begin trip #' + TRIP.id + '?', body: 'After the trip starts, you can’t cancel it. Location tracking starts now.', actions: U.btn('Begin trip', { block: true, go: 'drv-home-transit', replace: true }) + U.btn('Not yet', { kind: 'outline', block: true, back: true }) }))), notes: { what: 'Confirms the one step that cannot be undone.' } });
  P.def('drv-cancel', { app: 'driver', group: G2, title: 'Cancel trip', state: 'dialog', render: withToast(home('upnext-early', c => U.sheet('<div class="t-sub" style="margin-bottom:16px">Tell dispatch why you are cancelling trip #' + TRIP.id + '.</div><div class="stack-lg"><div class="seg">' + ['Faulty vehicle', 'Other reason'].map(r => '<button class="choice pay' + (r === 'Other reason' ? ' on' : '') + '"><span class="big" style="font-size:calc(16px * var(--fs))">' + r + '</span></button>').join('') + '</div>' + U.field({ label: 'Your reason', textarea: true, value: 'Tyre puncture at the depot. Waiting for a replacement.' }) + U.btn('Cancel trip', { kind: 'danger', block: true, back: true }) + U.btn('Keep trip', { kind: 'outline', block: true, back: true }) + '</div>', 'Cancel this trip?'))), notes: { keep: ['Other reason needs text before Cancel trip works.'] } });

  // Bulk delivery flow
  P.def('drv-unload-handover', {
    app: 'driver', group: G3, title: 'Cylinders handed over', render: withToast(c => {
      const d = D(), s = d.sizes[d.si];
      const body = flowSteps(0) +
        '<div class="row-between"><div><div class="t-kicker kicker-brand">' + s.size + ' kg · Size ' + (d.si + 1) + ' of ' + d.sizes.length + '</div><div class="t-head">' + s.ordered + ' ordered</div></div>' + U.stepper(s.count, 'handed over', { act: 'drvCount', arg: -1 }, { act: 'drvCount', arg: 1 }) + '</div>' +
        '<div class="hero"><div class="row-between"><div><div class="t-kicker">Codes recorded</div><div class="t-hero" style="margin-top:4px">' + s.codes.length + '<span style="font-size:.5em;color:var(--chrome-muted);font-weight:650"> / ' + s.count + '</span></div></div><div class="t-sub" style="text-align:right;max-width:160px">Codes are optional. Add codes for Anasset cylinders only.</div></div>' +
        '<div class="bar" style="margin:14px 0"><i style="width:' + Math.round(100 * s.codes.length / Math.max(1, s.count)) + '%"></i></div>' +
        '<div class="grid-2"><button class="btn sky" data-act="drvMode" data-arg="scan" data-go="drv-unload-scan">' + ic('qr_code_scanner', 'sm') + 'Scan code</button><button class="btn ghost-dark" data-act="drvMode" data-arg="type">' + ic('keyboard', 'sm') + 'Type code</button></div></div>' +
        (d.mode === 'type' ? '<div class="row" style="align-items:flex-end">' + '<div class="grow">' + U.field({ label: 'Cylinder code', value: 'ANS-145-0', focus: true, err: d.err }) + '</div>' + U.btn('Add', { kind: 'primary', act: 'drvAddCode', style: 'margin-bottom:' + (d.err ? '26px' : '0') }) + '</div>' : (d.err ? U.banner('bad', 'error', d.err) : '')) +
        '<div class="card"><div class="card-head"><span class="t-kicker">Codes for ' + s.size + ' kg</span><span class="t-sub">' + s.count + ' handed over · ' + (s.ordered - s.count) + ' outstanding</span></div>' + codeRows(s.codes, s.pend, true) + '</div>';
      const last = d.si === d.sizes.length - 1;
      return task(c, {
        title: 'Complete unloading', sub: custSub(), body,
        foot: syncFoot(c) + '<div class="grid-2">' + (d.si ? U.btn('Previous', { kind: 'outline', act: 'drvSize', arg: -1 }) : U.btn('Save and close', { kind: 'outline', back: true })) +
          (last ? U.btn('Review', { go: 'drv-unload-review' }) : U.btn('Next size', { act: 'drvSize', arg: 1, icon: 'arrow_forward' })) + '</div>'
      });
    }), notes: { what: 'Record the cylinders handed over, one size at a time. The dark card is the same signature surface as the POS total.', changed: ['Scan and Type are two equal, large buttons.', 'Each code shows “On phone” until the server saves it.', 'A progress strip shows Handover → Empties → Way bill → Review.'], try: ['Use − and + to change the count.', 'Tap Type code, then Add.', 'Tap ✕ on a code to remove it.', 'Tap Next size, then Review.'], keep: ['Count must be between the codes recorded and the ordered amount.', 'Codes cannot exceed the handed-over count and must be unique.', 'Each change queues and sends in order.'] }
  });

  P.def('drv-unload-scan', {
    app: 'driver', group: G3, title: 'Scan cylinder codes', state: 'camera', render: withToast(c => {
      const s = D().sizes[D().si];
      const cam = '<div style="position:relative;border-radius:16px;overflow:hidden;background:#111;height:' + (c.medium ? '420px' : '340px') + '"><div style="position:absolute;inset:0;background:repeating-linear-gradient(90deg,#1b1b1b 0 14px,#232323 14px 28px);opacity:.6"></div>' +
        '<div style="position:absolute;left:50%;top:50%;width:190px;height:190px;transform:translate(-50%,-50%);border-radius:18px;box-shadow:0 0 0 2000px rgba(0,0,0,.45);border:3px solid var(--sky)"></div>' +
        '<div style="position:absolute;left:0;right:0;bottom:14px;text-align:center;color:#fff;font-weight:650;font-size:calc(14px * var(--fs))">Point at each code. Scans are added automatically.</div>' +
        '<span class="badge ok" style="position:absolute;left:12px;top:12px;background:rgba(0,184,73,.9);color:#fff">' + ic('check', 'xs') + ' ANS-145-01052 added</span></div>';
      return task(c, {
        title: 'Scan cylinder codes', sub: s.size + ' kg × ' + s.ordered + ' · ' + s.codes.length + ' of ' + s.count + ' recorded',
        body: cam + '<div class="card"><div class="card-head"><span class="t-kicker">Just scanned</span><span class="t-sub">' + s.codes.length + ' of ' + s.count + '</span></div>' + codeRows(s.codes.slice(-4), s.pend, false) + '</div>',
        foot: '<div class="grid-2">' + U.btn('Type instead', { kind: 'outline', icon: 'keyboard', back: true, act: 'drvMode', arg: 'type' }) + U.btn('Done scanning', { back: true }) + '</div>'
      });
    }), notes: { what: 'Camera scanning with a large frame. If camera access is denied, the app returns to Type with a short message.', keep: ['QR scan only. Type is always available.'] }
  });

  P.def('drv-unload-review', {
    app: 'driver', group: G3, title: 'Review handover', render: withToast(c => {
      const d = D();
      const rows = d.sizes.map((s, i) => '<div class="li" style="cursor:default"><span class="lead">' + ic('propane_tank') + '</span><div class="main"><div class="t-body">' + s.size + ' kg</div><div class="t-sub">' + s.count + ' of ' + s.ordered + ' handed over · ' + s.codes.length + ' with codes</div></div>' + U.btn('Edit', { kind: 'text', act: 'drvSize', arg: i - d.si, go: 'drv-unload-handover' }) + '</div>').join('');
      const short = d.sizes.reduce((a, s) => a + s.ordered - s.count, 0);
      return task(c, {
        title: 'Complete unloading', sub: custSub(),
        body: flowSteps(0) + '<div class="t-head">Review cylinders handed over</div><div class="card flush list">' + rows + '</div>' +
          (short ? U.banner('wait', 'warning', '<b>' + short + ' fewer cylinders than ordered.</b> You can confirm a short delivery at the end.') : '') +
          '<div class="row wrap" style="gap:8px"><span class="t-sub">Preview:</span>' + U.btn(short ? 'Make it a full delivery' : 'Make it short by 2', { kind: 'outline', act: short ? 'drvFull' : 'drvShort' }) + '</div>',
        foot: syncFoot(c) + '<div class="grid-2">' + U.btn('Previous', { kind: 'outline', back: true }) + U.btn('Continue to empties', { go: 'drv-unload-empties' }) + '</div>'
      });
    })
  });

  P.def('drv-unload-empties', {
    app: 'driver', group: G3, title: 'Empties collected', render: withToast(c => {
      const d = D(), e = d.empties[d.ei];
      return task(c, {
        title: 'Complete unloading', sub: custSub(),
        body: flowSteps(1) + '<div class="t-kicker kicker-brand">' + e.size + ' kg · Size ' + (d.ei + 1) + ' of 2</div><div class="t-head">Empty cylinders collected</div>' +
          '<div class="card"><div class="row-between"><div><div class="t-body" style="font-weight:650">Customer’s own</div><div class="t-sub">No codes needed for the customer’s own cylinders.</div></div>' + U.stepper(e.own, '', { act: 'drvOwn', arg: -1 }, { act: 'drvOwn', arg: 1 }) + '</div></div>' +
          '<div class="card"><div class="card-head"><div><div class="t-body" style="font-weight:650">Anasset empties</div><div class="t-sub">Scan or type the code of each Anasset cylinder.</div></div></div>' + codeRows(e.codes, [], true) + '<div class="grid-2" style="margin-top:12px">' + U.btn('Scan', { kind: 'tonal', icon: 'qr_code_scanner', go: 'drv-unload-scan' }) + U.btn('Type', { kind: 'tonal', icon: 'keyboard', act: 'toast', arg: 'Code field opens here.' }) + '</div></div>' +
          (e.own + e.codes.length === 0 ? U.btn('No empties collected', { kind: 'outline', block: true, icon: 'block' }) : ''),
        foot: syncFoot(c) + '<div class="grid-2">' + U.btn('Previous', { kind: 'outline', act: d.ei ? 'drvESize' : null, arg: -1, back: !d.ei }) + (d.ei ? U.btn('Review empties', { go: 'drv-unload-review-empties' }) : U.btn('Next size', { act: 'drvESize', arg: 1, icon: 'arrow_forward' })) + '</div>'
      });
    }), notes: { keep: ['Empties are optional.', 'Counts are whole numbers of zero or more.'] }
  });

  P.def('drv-unload-review-empties', {
    app: 'driver', group: G3, title: 'Review empties', render: withToast(c => {
      const d = D();
      const total = d.empties.reduce((a, e) => a + e.own + e.codes.length, 0);
      return task(c, {
        title: 'Complete unloading', sub: custSub(),
        body: flowSteps(1) + '<div class="t-head">Review empties collected</div><div class="card flush list">' + d.empties.map((e, i) => '<div class="li" style="cursor:default"><span class="lead">' + ic('recycling') + '</span><div class="main"><div class="t-body">' + e.size + ' kg</div><div class="t-sub">' + e.own + ' customer-owned · ' + e.codes.length + ' Anasset codes</div></div>' + U.btn('Edit', { kind: 'text', back: true }) + '</div>').join('') + '</div>' +
          '<div class="card"><div class="row"><span class="lead" style="width:44px;height:44px;border-radius:12px;background:var(--wait-bg);color:var(--wait);display:grid;place-items:center">' + ic('autorenew') + '</span><div class="grow"><div class="t-body" style="font-weight:650">' + total + ' empty cylinders collected</div><div class="t-sub">A refill run is optional.</div></div></div>' + U.btn('Take empties for refill', { kind: 'outline', block: true, go: 'drv-refill-confirm', style: 'margin-top:12px' }) + '</div>',
        foot: syncFoot(c) + '<div class="grid-2">' + U.btn('Previous', { kind: 'outline', back: true }) + U.btn('Continue to way bill', { go: 'drv-unload-waybill' }) + '</div>'
      });
    })
  });

  P.def('drv-refill-confirm', { app: 'driver', group: G3, title: 'Take empties for refill?', state: 'dialog', render: withToast(c => P.screens['drv-unload-review-empties'].render(c) + U.dialog({ icon: 'autorenew', tone: 'wait', title: 'Take empties for refill?', body: 'The delivery stays open. Refill the empties at ' + TRIP.station.name + ', then come back to finish. You can serve other customers meanwhile.', actions: U.btn('Take empties', { block: true, go: 'drv-home-refill' }) + U.btn('Go back', { kind: 'outline', block: true, back: true }) })) });

  P.def('drv-unload-waybill', {
    app: 'driver', group: G3, title: 'Way bill', render: withToast(c => {
      const d = D();
      return task(c, {
        title: 'Complete unloading', sub: custSub(),
        body: flowSteps(2) + '<div class="t-head">Upload way bill</div>' +
          (d.waybill ? '<div class="photo has" data-act="drvWaybill"><div>' + ic('description') + '<div class="t-body" style="font-weight:650">waybill-ORD-2231.jpg</div><div class="t-sub" style="color:#3B4766">Attached · 2.4 MB · tap to change</div></div></div>'
            : '<button class="photo" data-act="drvWaybill" style="width:100%;font:inherit;cursor:pointer">' + '<div>' + ic('add_a_photo') + '<div class="t-body" style="font-weight:650;color:var(--ink)">Add way bill</div><div class="t-sub">Take a photo, or choose an image or PDF</div></div></button>' + '<div class="field"><div class="err">' + ic('error') + '<span>Attach the way bill first.</span></div></div>') +
          '<button class="photo" style="width:100%;min-height:72px;font:inherit;cursor:pointer" data-go="drv-attach"><div class="row" style="justify-content:center">' + ic('add_photo_alternate') + '<span class="t-body" style="font-weight:650">Add another image</span><span class="t-sub">optional</span></div></button>' +
          U.field({ label: 'Comments', opt: true, textarea: true, ph: 'Anything dispatch should know', value: 'Customer kept 2 cylinders for next week.' }),
        foot: syncFoot(c) + '<div class="grid-2">' + U.btn('Previous', { kind: 'outline', back: true }) + U.btn('Review delivery', { go: 'drv-unload-submit', disabled: !d.waybill }) + '</div>'
      });
    }), notes: { try: ['Tap the way bill to remove it and see the error.'], keep: ['Way bill is required. Photo, gallery image or PDF up to 20 MB.', 'Files upload at Submit.'] }
  });

  P.def('drv-attach', { app: 'driver', group: G3, title: 'Choose attachment', state: 'sheet', render: withToast(c => P.screens['drv-unload-waybill'].render(c) + U.sheet('<div class="list">' + [['photo_camera', 'Take a photo'], ['photo_library', 'Choose from photos'], ['picture_as_pdf', 'Choose a PDF']].map(x => '<div class="li" data-back><span class="lead">' + ic(x[0]) + '</span><div class="main"><div class="t-body">' + x[1] + '</div></div></div>').join('') + '</div>' + U.btn('Cancel', { kind: 'outline', block: true, back: true, style: 'margin-top:12px' }), 'Add way bill')) });

  P.def('drv-unload-submit', {
    app: 'driver', group: G3, title: 'Review and submit', render: withToast(c => {
      const d = D();
      const short = d.sizes.reduce((a, s) => a + s.ordered - s.count, 0);
      const given = d.sizes.reduce((a, s) => a + s.count, 0);
      const blocked = c.off;
      return task(c, {
        title: 'Complete unloading', sub: custSub(),
        body: flowSteps(3) +
          '<div class="hero' + (short ? ' glow-orange' : ' glow-green') + '"><div class="t-kicker">Delivery to ' + TRIP.stops[1].name + '</div><div class="t-hero" style="margin-top:6px">' + given + ' <span style="font-size:.5em;font-weight:650;color:var(--chrome-muted)">of 18 cylinders</span></div><div class="t-sub" style="margin-top:6px">Way bill attached · 5 empties collected</div></div>' +
          '<div class="card">' + d.sizes.map(s => U.kv(s.size + ' kg handed over', s.count + ' of ' + s.ordered + ' · ' + s.codes.length + ' codes')).join('') + '<hr class="divider">' + d.empties.map(e => U.kv(e.size + ' kg empties', (e.own + e.codes.length) + ' (' + e.codes.length + ' codes)')).join('') + '</div>' +
          (short ? U.banner('wait', 'warning', '<b>' + short + ' fewer cylinders than ordered.</b> You can confirm a short delivery.') : '') +
          (blocked ? U.banner('wait', 'cloud_off', '<b>Saved on this phone.</b> Reconnect and wait for the changes to sync before completing.') : ''),
        foot: syncFoot(c) + '<div class="grid-2">' + U.btn('Previous', { kind: 'outline', back: true }) + U.btn('Submit', { icon: 'check', go: short ? 'drv-short' : 'drv-submitted', disabled: blocked }) + '</div>'
      });
    }), notes: { what: 'The last step. Submit needs a connection and every change saved on the server.', try: ['Switch Network to Offline: Submit turns off and the message explains why.', 'On Review handover, make it short to see the short-delivery check.'], keep: ['Completion waits for server confirmation of all earlier changes.', 'Only a short delivery asks for confirmation.'] }
  });

  P.def('drv-short', { app: 'driver', group: G3, title: 'Short delivery?', state: 'dialog', render: withToast(c => P.screens['drv-unload-submit'].render(c) + U.dialog({ icon: 'warning', tone: 'wait', title: 'Short delivery?', body: '14.5 kg: 10 of 12 handed over.<br>Complete with the cylinders recorded?', actions: U.btn('Complete delivery', { block: true, go: 'drv-submitted' }) + U.btn('Go back', { kind: 'outline', block: true, back: true }) })) });

  P.def('drv-submitted', { app: 'driver', group: G3, title: 'Delivery saved', state: 'success', render: withToast(c => home('proceed', () => U.snack('Delivery to ' + TRIP.stops[1].name + ' confirmed by the server.', U.btn('View', { kind: 'text' })))(c).replace(/Stop 2 of 4/g, 'Stop 3 of 4').replace(TRIP.stops[1].name, TRIP.stops[2].name)), notes: { what: 'The sheet moves to the next customer after the server confirms the delivery.' } });

  // Tank delivery
  P.def('drv-intake', {
    app: 'driver', group: G4, title: 'Gas intake form', render: withToast(c => task(c, {
      title: 'Complete gas intake', sub: 'Trip #TNK0418 · Awudome Loading Station', phase: 'station',
      body: '<div class="t-head">Product</div><div class="grid-2">' + U.field({ label: 'Quantity loaded', value: '8,450.00', unit: 'kg', mode: 'decimal' }) + U.field({ label: 'Density', value: '0.54', mode: 'decimal', help: 'Use a decimal, for example 0.54' }) + '</div>' + U.field({ label: 'Details', opt: true, ph: 'Batch or seal numbers' }) +
        '<div class="t-head" style="margin-top:4px">Vehicle tank reading</div>' + U.field({ label: 'Capacity', value: '20,000', unit: 'litres', readonly: true }) + '<div class="grid-2">' + U.field({ label: 'Left or first', value: '82', unit: '%' }) + U.field({ label: 'Right or second', value: '84', unit: '%' }) + '</div>' +
        '<div class="card tight row-between"><span class="t-sub">Average</span><span class="t-head num">83.0 %</span></div>',
      foot: U.commit('Submit intake', '8,450.00 kg · density 0.54', { go: 'drv-home-proceed', icon: 'check' })
    })), notes: { what: 'Tank trips only. Online only.', keep: ['Quantity above 0 with at most 2 decimals.', 'Density must contain a decimal point.', 'Average is calculated from left and right.'] }
  });
  P.def('drv-discharge', {
    app: 'driver', group: G4, title: 'Gas discharge: delivery', render: withToast(c => task(c, {
      title: 'Complete gas discharge', sub: 'Step 1 of 2 · Kasapreko Factory · ORD-1907', phase: 'arrived',
      body: '<div class="grid-2">' + U.field({ label: 'Start', value: '13:05', readonly: true }) + U.field({ label: 'End', value: '13:48', readonly: true }) + '</div>' +
        '<div class="t-head">Customer tank reading</div>' + U.field({ label: 'Capacity', value: '15,000', unit: 'litres', mode: 'decimal' }) + '<div class="grid-2">' + U.field({ label: 'Left or first', opt: true, value: '76', unit: '%' }) + U.field({ label: 'Right or second', opt: true, value: '', ph: '0', unit: '%' }) + '</div>' +
        '<div class="card tight row-between"><span class="t-sub">Average</span><span class="t-head num">76.0 %</span></div>' + U.field({ label: 'Comments', opt: true, textarea: true, ph: 'Anything dispatch should know' }),
      foot: '<div class="grid-2">' + U.btn('Close', { kind: 'outline', back: true }) + U.btn('Next: way bill', { go: 'drv-discharge-2', icon: 'arrow_forward' }) + '</div>'
    })), notes: { keep: ['Capacity above 0 is required. Left and right are optional, zero or more.'] }
  });
  P.def('drv-discharge-2', {
    app: 'driver', group: G4, title: 'Gas discharge: way bill', render: withToast(c => task(c, {
      title: 'Complete gas discharge', sub: 'Step 2 of 2 · Kasapreko Factory · ORD-1907', phase: 'arrived',
      body: '<div class="t-head">Upload way bill</div><div class="photo has"><div>' + ic('description') + '<div class="t-body" style="font-weight:650">waybill-ORD-1907.jpg</div><div class="t-sub" style="color:#3B4766">Attached · tap to change</div></div></div><button class="photo" style="width:100%;min-height:72px;font:inherit;cursor:pointer"><div class="row" style="justify-content:center">' + ic('add_photo_alternate') + '<span class="t-body" style="font-weight:650">Add another image</span><span class="t-sub">optional</span></div></button>',
      foot: '<div class="grid-2">' + U.btn('Previous', { kind: 'outline', back: true }) + U.btn('Submit', { icon: 'check', go: 'drv-home-proceed' }) + '</div>'
    }))
  });

  // Stops and checks
  P.def('drv-stop', { app: 'driver', group: G5, title: 'Add a stop', state: 'sheet', render: withToast(home('enroute', c => U.sheet('<div class="t-sub" style="margin-bottom:16px">Your location is sent with the stop.</div><div class="stack-lg"><div class="seg">' + ['Vehicle check', 'Other reason'].map((r, i) => '<button class="choice pay' + (i === 0 ? ' on' : '') + '"><span class="big" style="font-size:calc(16px * var(--fs))">' + r + '</span></button>').join('') + '</div>' + U.btn('Add stop', { block: true, go: 'drv-home-stop', replace: true }) + U.btn('Close', { kind: 'outline', block: true, back: true }) + (c.off ? U.banner('wait', 'cloud_off', 'Stops need a connection. Try again when the signal returns.') : '') + '</div>', 'Why are you stopping?'))), notes: { keep: ['Add a stop is online only.'] } });
  P.def('drv-home-stop', { app: 'driver', group: G5, title: 'Stopped', render: withToast(home('stop')), notes: { what: 'While a stop is open, Continue trip replaces every other action.' } });
  P.def('drv-continue', { app: 'driver', group: G5, title: 'Continue trip?', state: 'dialog', render: withToast(home('stop', c => U.dialog({ icon: 'play_arrow', title: 'Continue trip?', body: 'Are you ready to drive on now?', actions: U.btn('Continue trip', { block: true, go: 'drv-home-enroute', replace: true }) + U.btn('Not yet', { kind: 'outline', block: true, back: true }) }))) });
  P.def('drv-home-checkin', { app: 'driver', group: G5, title: 'Check-in needed', render: withToast(home('checkin')), notes: { what: 'Shown when the last trip location is older than 30 minutes. Check-in sends the current location before the next step.' } });

  // Return and finish
  P.def('drv-home-return', { app: 'driver', group: G6, title: 'Return the truck', roleHome: true, render: withToast(home('return')), notes: { what: 'All deliveries are done. The last step is to record the parking point.', try: ['Tap Confirm drop-off.', 'Switch Network to Offline to see “Parking queued”.'], keep: ['The order is delivered at its final delivery. The truck return stays open until parking is recorded.'] } });
  function dropDialog(state) {
    return c => {
      const box = {
        finding: '<div class="row">' + '<span class="spinner dark"></span><span class="t-body">Finding your current location…</span></div>',
        ready: '<div class="row"><span class="lead" style="width:40px;height:40px;border-radius:50%;background:var(--ok-bg);color:var(--ok);display:grid;place-items:center">' + ic('location_on', 'fill') + '</span><div><div class="t-body" style="font-weight:650">Location ready</div><div class="t-sub">Accuracy about 5 m</div></div></div>',
        nofix: '<div class="row" style="color:var(--bad)">' + ic('location_off') + '<span class="t-body" style="font-weight:650">Couldn’t find your location. Turn on Location and try again.</span></div>',
        perm: '<div class="row" style="color:var(--wait)">' + ic('location_disabled') + '<span class="t-body" style="font-weight:650">Allow location access to record where you parked.</span></div>',
        saving: '<div class="row"><span class="spinner dark"></span><span class="t-body">Saving truck return…</span></div>',
        failed: '<div class="row" style="color:var(--bad)">' + ic('error') + '<span class="t-body" style="font-weight:650">Couldn’t confirm the truck return. Check your connection and try again.</span></div>'
      }[state];
      const ok = state === 'ready' || state === 'failed';
      return home('return', () => U.sheet('<div class="t-sub" style="margin-bottom:14px">Confirm where you parked the truck.</div><div class="stack-lg"><div class="card">' + box + '</div><div class="grid-2">' + U.btn('Update location', { kind: 'tonal', icon: 'my_location', go: 'drv-dropoff-finding', replace: true, disabled: state === 'saving' }) + U.btn('View on map', { kind: 'tonal', icon: 'map', act: 'toast', arg: 'Opens a map preview.', disabled: state === 'saving' }) + '</div>' +
        U.field({ label: 'Parking point name', opt: true, value: 'Yard B, Spintex Road', readonly: state === 'saving' }) +
        U.commit(state === 'saving' ? 'Saving…' : state === 'failed' ? 'Try again' : 'Confirm drop-off', '', { go: ok ? 'drv-dropoff-saving' : null, disabled: !ok, spin: state === 'saving', icon: 'local_parking' }) + U.btn('Go back', { kind: 'outline', block: true, back: true, disabled: state === 'saving' }) + '</div>', 'Truck drop-off'))(c);
    };
  }
  P.def('drv-dropoff', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'ready', render: withToast(dropDialog('ready')), notes: { keep: ['Needs a fresh GPS fix within 20 seconds.', 'Bulk trips queue parking offline. Only a fresh server read marks it done.'] } });
  P.def('drv-dropoff-finding', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'finding', render: withToast(dropDialog('finding')) });
  P.def('drv-dropoff-nofix', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'no location', render: withToast(dropDialog('nofix')) });
  P.def('drv-dropoff-saving', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'saving', render: withToast(c => dropDialog('saving')(c)), mount: () => { setTimeout(() => { if (P.cur === 'drv-dropoff-saving') P.go('drv-complete', {}, true); }, 1400); } });
  P.def('drv-dropoff-failed', { app: 'driver', group: G6, title: 'Truck drop-off', state: 'failed', render: withToast(dropDialog('failed')) });
  P.def('drv-complete', { app: 'driver', group: G6, title: 'Trip complete', state: 'success', render: withToast(home('complete')), notes: { what: 'The trip is complete after the server confirms parking and completion. Tracking stops.' } });

  // Menu screens
  P.def('drv-drawer', {
    app: 'driver', group: G7, title: 'Menu', render: withToast(c => home('unloading', () => '<div class="scrim" style="justify-content:flex-start;align-items:stretch" data-back><div style="width:' + (c.medium ? '360px' : '84%') + ';background:var(--card);height:100%;display:flex;flex-direction:column;animation:rise 160ms ease" onclick="event.stopPropagation()">' +
      '<div style="background:var(--chrome);color:var(--chrome-ink);padding:20px"><div class="row"><span class="lead round" style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#0F2493,#00BAED);display:grid;place-items:center;font-weight:800;font-size:20px">KA</span><div><div class="t-head">Kojo Asante</div><div class="t-sub" style="color:var(--chrome-muted)">Driver · DRV-0142</div></div></div></div>' +
      '<div class="list" style="flex:1">' + [['person', 'My profile', 'drv-profile'], ['event_upcoming', 'Upcoming trips', 'drv-upcoming'], ['history', 'Trip history', 'drv-history'], ['key', 'Change password', 'drv-changepw']].map(x => '<div class="li" data-go="' + x[2] + '"><span class="lead">' + ic(x[0]) + '</span><div class="main"><div class="t-body">' + x[1] + '</div></div>' + ic('chevron_right') + '</div>').join('') + '</div>' +
      '<div style="padding:16px">' + U.btn('Sign out', { kind: 'danger-outline', block: true, icon: 'logout', go: 'drv-signout' }) + '<div class="t-sub center" style="margin-top:10px">Version 1.5.0 (60) · Dev</div></div></div></div>')(c))
  });
  P.def('drv-signout', { app: 'driver', group: G7, title: 'Sign out?', state: 'unsent work', render: withToast(home('unloading', () => U.dialog({ icon: 'logout', tone: 'wait', title: 'Sign out with unsent work?', body: '3 changes for trip #' + TRIP.id + ' are saved on this phone and not sent yet. They stay on this phone and send after you sign in again with this account.', actions: U.btn('Stay signed in', { block: true, back: true }) + U.btn('Sign out', { kind: 'danger-outline', block: true, go: 'drv-login' }) }))), notes: { what: 'New warning. Today sign-out gives no warning about unsent bulk work.', keep: ['Queued work stays on the phone for the same account.'] } });

  const tripRow = (id, when, from, to, chip) => '<div class="li" data-go="' + (chip ? 'drv-history-details' : 'drv-upcoming-details') + '"><span class="lead">' + ic('local_shipping') + '</span><div class="main"><div class="row-between"><span class="t-body">Trip #' + id + '</span>' + (chip || '') + '</div><div class="t-sub">' + when + '</div><div class="t-sub" style="color:var(--ink)">' + from + ' → ' + to + '</div></div></div>';
  P.def('drv-upcoming', {
    app: 'driver', group: G7, title: 'Upcoming trips', render: withToast(c => U.top({ back: true, title: 'Upcoming trips' }) + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' +
      '<div class="hero"><div class="row-between"><span class="t-kicker">Up next</span>' + U.badge('wait', 'Today · 11:30') + '</div><div class="t-title" style="margin-top:8px">Trip #MKTA2019</div><div class="t-sub" style="margin-top:4px">Awudome Loading Station → 3 delivery points</div><div class="row" style="margin-top:14px">' + U.btn('Details', { kind: 'ghost-dark', go: 'drv-upcoming-details' }) + '</div></div>' +
      '<div class="t-kicker">Later</div><div class="card flush list">' + tripRow('QPLZ3320', 'Tomorrow · 07:00', 'Awudome Loading Station', 'Dzorwulu Hotel (+2 more)') + tripRow('RTNB1187', '21 Dec 2026 · 08:30', 'Tema Terminal', 'Kasapreko Factory') + '</div></div></div>')
  });
  P.def('drv-upcoming-details', {
    app: 'driver', group: G7, title: 'Trip details', state: 'sheet', render: withToast(c => P.screens['drv-upcoming'].render(c) + U.sheet('<div class="row-between"><span class="t-kicker kicker-brand">Trip #MKTA2019</span>' + U.badge('wait', 'Today · 11:30') + '</div><div class="card flush list" style="margin-top:12px">' +
      [['local_shipping', 'Truck pick-up', 'Anasset Depot · Spintex Road'], ['warehouse', 'Loading station', 'Awudome Loading Station'], ['location_on', '1. Dzorwulu Hotel', 'ORD-2301 · 14.5 kg × 6'], ['location_on', '2. Osu Food Court', 'ORD-2305 · 6 kg × 12'], ['location_on', '3. Labone Laundry', 'ORD-2311 · 50 kg × 2'], ['local_parking', 'Truck parking', 'Record where you park']].map(x => '<div class="li" style="cursor:default"><span class="lead">' + ic(x[0], 'sm') + '</span><div class="main"><div class="t-body">' + x[1] + '</div><div class="t-sub">' + x[2] + '</div></div></div>').join('') + '</div>' +
      '<div class="card" style="margin-top:12px">' + U.kv('Vehicle', TRIP.truck) + U.kv('Driver', TRIP.driver) + U.kv('Assistant', TRIP.assistant) + '</div><div class="t-sub center" style="margin:12px 0">Begin trip opens 15 minutes before the start time.</div>' + U.btn('Cancel trip', { kind: 'danger-outline', block: true, go: 'drv-cancel' }))), notes: { keep: ['The same 15-minute rule applies here as on the trip sheet.'] }
  });
  P.def('drv-history', {
    app: 'driver', group: G7, title: 'Trip history', render: withToast(c => U.top({ back: true, title: 'Trip history' }) + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="card flush list">' +
      tripRow(TRIP.id, 'Today · 07:10 – 17:42', 'Awudome Loading Station', 'Mawuli Gas Retail (+3 more)', U.badge('ok', 'Completed')) + tripRow('KLWE7781', '17 Dec 2026 · 06:55 – 15:20', 'Awudome Loading Station', 'Tema Fish Market (+1 more)', U.badge('ok', 'Completed')) + tripRow('PZQA6604', '16 Dec 2026 · 08:00', 'Tema Terminal', 'Kasapreko Factory', U.badge('bad', 'Cancelled')) + '</div></div></div>')
  });
  P.def('drv-history-details', {
    app: 'driver', group: G7, title: 'Trip history details', state: 'sheet', render: withToast(c => P.screens['drv-history'].render(c) + U.sheet('<div class="row-between"><span class="t-kicker kicker-brand">Trip #' + TRIP.id + '</span>' + U.badge('ok', 'Completed') + '</div><div class="t-sub" style="margin:4px 0 12px">Today · 07:10 – 17:42</div><div class="card flush list">' +
      TRIP.stops.map((s, i) => '<div class="li" style="cursor:default"><span class="lead" style="background:var(--ok-bg);color:var(--ok)">' + ic('check', 'sm') + '</span><div class="main"><div class="t-body">' + (i + 1) + '. ' + s.name + '</div><div class="t-sub">' + s.ref + ' · ' + (s.done || ['', 'Delivered 18 (7 with codes) · Collected 5 · refill run', 'Delivered 8 (8 with codes) · Collected 0', 'Delivered 4 (0 with codes) · Collected 4'][i]) + '</div></div></div>').join('') +
      '</div><div class="card" style="margin-top:12px">' + U.kv('Truck parking', 'Yard B, Spintex Road') + U.kv('Vehicle', TRIP.truck) + U.kv('Assistant', TRIP.assistant) + '</div>'))
  });
  P.def('drv-profile', { app: 'driver', group: G7, title: 'My profile', render: withToast(c => U.top({ back: true, title: 'My profile' }) + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="row"><span style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,#0F2493,#00BAED);display:grid;place-items:center;color:#fff;font-weight:800;font-size:28px">KA</span><div class="stack" style="gap:6px"><div class="t-title">Kojo Asante</div>' + U.btn('Change photo', { kind: 'outline', icon: 'photo_camera', act: 'toast', arg: 'Uploading photo… 100%' }) + '</div></div><div class="card">' + U.kv('First name', 'Kojo') + U.kv('Last name', 'Asante') + U.kv('Email', 'kojo.asante@anasset.co') + U.kv('Role', 'Driver') + U.kv('Version', '1.5.0 (60) · Dev') + '</div></div></div>') });
  P.def('drv-changepw', { app: 'driver', group: G7, title: 'Change password', render: withToast(c => U.top({ back: true, title: 'Change password' }) + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + U.field({ label: 'Current password', value: '••••••••', trail: ic('visibility') }) + U.field({ label: 'New password', value: '••••••••••', trail: ic('visibility'), help: 'At least 8 characters.' }) + U.field({ label: 'Confirm new password', value: '••••••••••', trail: ic('visibility') }) + '</div></div><div class="actionbar">' + U.commit('Change password', '', { act: 'toast', arg: 'Password changed.', icon: 'check' }) + '</div>') });

  // System and recovery
  P.def('drv-perm-location', { app: 'driver', group: G8, title: 'Location access', state: 'disclosure', render: withToast(home('upnext-due', () => U.dialog({ icon: 'location_on', title: 'Allow location access', body: 'The Driver app records your location during an active trip, also when you switch apps or turn off the screen.', actions: U.btn('Continue', { block: true, back: true }) + U.btn('Not now', { kind: 'outline', block: true, go: 'drv-gps-off' }) }))), notes: { keep: ['Same disclosure text meaning. Foreground service only; no background permission.'] } });
  P.def('drv-gps-off', { app: 'driver', group: G8, title: 'Location is off', state: 'blocked', render: withToast(c => { const h = home('enroute')(c); return h.replace('<div class="stack" style="padding:16px">', '<div class="stack" style="padding:16px">' + U.banner('bad', 'location_off', '<b>Location is off.</b> Trip steps and tracking need your location.', '<button class="btn danger">Turn on</button>')); }), notes: { what: 'Today Home shows nothing when tracking is off. The redesign keeps the trip and explains what to fix.' } });
  P.def('drv-offline', { app: 'driver', group: G8, title: 'Working offline', state: 'offline', render: withToast(c => { const o = P.ui.net; P.ui.net = 'off'; const h = home('unloading')(Object.assign({}, c, { off: true })); P.ui.net = o; return h; }), notes: { what: 'The phone lost signal. The pill and the sheet both say what is waiting to send.', keep: ['Bulk steps queue in order. Tank steps stay online only.'] } });
  P.def('drv-assistant', { app: 'driver', group: G8, title: 'Assistant view', state: 'view only', render: withToast(home('assistant')), notes: { what: 'The assistant sees the same sheet without action buttons.' } });
  P.def('drv-refused', { app: 'driver', group: G8, title: 'Change refused', state: 'error', render: withToast(c => { const h = P.screens['drv-unload-handover'].render(c); return h.replace('<div class="card"><div class="card-head"><span class="t-kicker">Codes', U.banner('bad', 'error', '<b>The server refused this change.</b> ANS-145-00977 belongs to another customer. Remove it or check the code.') + '<div class="card"><div class="card-head"><span class="t-kicker">Codes').replace('ANS-145-00977<span class="t-sub" style="font-size:calc(12px * var(--fs));color:inherit">Saved', 'ANS-145-00977<span class="t-sub" style="font-size:calc(12px * var(--fs));color:var(--bad)">Refused').replace('<span class="code-chip">' + ic('check_circle', 'fill') + 'ANS-145-00977', '<span class="code-chip bad">' + ic('error', 'fill') + 'ANS-145-00977'); }), notes: { keep: ['A refused write stops the queue until it is fixed.'] } });
  P.def('drv-session', { app: 'driver', group: G8, title: 'Session ended', state: 'sign in again', render: withToast(home('unloading', () => U.dialog({ icon: 'lock', tone: 'wait', title: 'Sign in again', body: 'Your session ended. Your trip work is saved on this phone and sends after you sign in with the same account.', actions: U.btn('Sign in', { block: true, go: 'drv-login' }) }))), notes: { what: 'New. Today a rejected session leaves the driver on a broken screen.' } });
})();
