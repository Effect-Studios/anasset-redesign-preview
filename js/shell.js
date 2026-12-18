/* Review shell: device frame, router, controls. Sample data only. */
(function () {
  'use strict';

  const DEVICES = {
    phone: { w: 412, h: 915, label: 'Phone', cls: 'phone' },
    small: { w: 360, h: 740, label: 'Small phone', cls: 'phone' },
    tabL: { w: 1280, h: 800, label: 'Tablet landscape', cls: 'tablet' },
    tabP: { w: 800, h: 1280, label: 'Tablet portrait', cls: 'tablet' }
  };

  const P = window.P = {
    screens: {}, order: [], actions: {}, groups: {},
    ui: { dir: 'd', app: 'pos', device: 'phone', theme: 'light', fs: 1, net: 'on', role: 'cashier', droleDriver: 'driver' },
    stack: [], cur: null, params: {}
  };

  P.def = function (id, o) {
    o.id = id;
    P.screens[id] = o;
    P.order.push(id);
  };
  P.act = function (name, fn) { P.actions[name] = fn; };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  P.esc = esc;

  // ---------- persistence ----------
  try {
    const saved = JSON.parse(localStorage.getItem('anasset-preview-ui-v3') || 'null');
    if (saved) Object.assign(P.ui, saved);
  } catch (e) { /* storage unavailable */ }
  function saveUi() { try { localStorage.setItem('anasset-preview-ui-v3', JSON.stringify(P.ui)); } catch (e) { /* ignore */ } }

  // ---------- context passed to every screen ----------
  function ctx() {
    const d = DEVICES[P.ui.device];
    return {
      w: d.w, h: d.h,
      wide: d.w >= 840, medium: d.w >= 600,
      off: P.ui.net === 'off',
      role: P.ui.role,
      drole: P.ui.droleDriver,
      p: P.params,
      st: P.st
    };
  }

  // ---------- rendering ----------
  const els = {};
  function render() {
    const s = P.screens[P.cur];
    if (!s) return;
    if (s.app !== P.ui.app) { P.ui.app = s.app; syncControls(); }
    const d = DEVICES[P.ui.device];
    const dev = els.device;
    dev.className = 'device ' + d.cls;
    dev.dataset.theme = P.ui.theme;
    dev.dataset.dir = P.ui.dir || 'a';
    dev.style.width = d.w + 'px';
    dev.style.height = d.h + 'px';
    dev.style.setProperty('--fs', P.ui.fs);
    els.app.innerHTML = s.render(ctx());
    if (P.ui.dir && P.ui.dir !== 'a' && P.ui.theme !== 'dark') els.app.querySelectorAll('img[src$="wordmark-white.png"]').forEach(i => { i.src = 'assets/wordmark-navy.png'; });
    els.app.querySelectorAll('.app-body').forEach(b => { b.scrollTop = 0; });
    fit();
    renderNav();
    renderNotes(s);
    if (location.hash.slice(1) !== P.cur) history.replaceState(null, '', '#' + P.cur);
    if (P._anim) { const a = P._anim; els.app.classList.remove('m3-push', 'm3-pop'); void els.app.offsetWidth; els.app.classList.add(a); setTimeout(() => els.app.classList.remove(a), 340); P._anim = null; }
    if (s.mount) s.mount(els.app, ctx());
  }
  P.render = render;

  function fit() {
    const d = DEVICES[P.ui.device];
    const stage = els.stage;
    const narrow = window.innerWidth <= 760;
    let s;
    if (document.body.classList.contains('bare')) {
      s = 1;
    } else if (narrow) {
      // Fill the visitor's own screen: scale the dp width to the viewport width.
      s = window.innerWidth / d.w;
      els.device.style.height = Math.max(d.h, Math.round(window.innerHeight / s)) + 'px';
    } else {
      const aw = stage.clientWidth - 48, ah = stage.clientHeight - 48;
      s = Math.min(1, aw / (d.w + 22), ah / (d.h + 22));
    }
    const h = parseFloat(els.device.style.height);
    els.frame.style.transform = 'scale(' + s + ')';
    els.scaler.style.width = (d.w * s) + 'px';
    els.scaler.style.height = (h * s) + 'px';
  }

  // ---------- navigation ----------
  P.go = function (id, params, replace) {
    if (!P.screens[id]) return;
    P._anim = replace ? 'm3-push' : 'm3-push';
    if (P.cur && !replace) P.stack.push({ id: P.cur, params: P.params });
    P.cur = id;
    P.params = params || {};
    render();
  };
  P.back = function () {
    const prev = P.stack.pop();
    P._anim = 'm3-pop';
    if (prev) { P.cur = prev.id; P.params = prev.params; render(); }
  };
  P.jump = function (id) { P.stack = []; P.go(id, {}, true); };

  function onClick(e) {
    const t = e.target.closest('[data-go],[data-back],[data-act],[data-jump]');
    if (!t || !els.app.contains(t) && !t.closest('.sh-nav,.sh-notes,.sh-sheet')) return;
    if (t.dataset.jump) { P.jump(t.dataset.jump); closeSheet(); return; }
    if (t.hasAttribute('data-back')) { e.preventDefault(); P.back(); return; }
    if (t.dataset.go) {
      e.preventDefault();
      let params = {};
      if (t.dataset.p) { try { params = JSON.parse(t.dataset.p); } catch (x) { params = {}; } }
      P.go(t.dataset.go, params, t.hasAttribute('data-replace'));
      return;
    }
    if (t.dataset.act && P.actions[t.dataset.act]) {
      e.preventDefault();
      const r = P.actions[t.dataset.act](t.dataset.arg, t, ctx());
      if (r !== false) render();
    }
  }

  // ---------- side panels ----------
  function renderNav() {
    const app = P.ui.app;
    const guide = app === 'pos'
      ? [['pos-home', 'Sell gas and confirm a sale'], ['pos-fill', 'Phone: fill form and review'], ['pos-dup-possible', 'Duplicate warning'], ['pos-receipt', 'Receipt with New sale'], ['pos-shift', 'Shift readings'], ['pos-sup-home', 'Supervisor reports']]
      : [['drv-home-active', 'Trip sheet on the map'], ['drv-unload-handover', 'Record cylinders handed over'], ['drv-unload-submit', 'Review and submit a delivery'], ['drv-home-return', 'Return the truck'], ['drv-dropoff', 'Record the parking point'], ['drv-home-due', 'Start a trip']];
    let html = '<div class="sh-guide"><b>Start here</b><span>Direction D is the native Android proposal. A, B and C stay for comparison. Every screen works in all four. Tap a step, then use the app as a cashier or driver would.</span>' + guide.map((g, i) => '<button data-jump="' + g[0] + '"><i>' + (i + 1) + '</i>' + g[1] + '</button>').join('') + '</div>';
    let group = null;
    P.order.forEach(id => {
      const s = P.screens[id];
      if (s.app !== app || s.hidden) return;
      if (s.group !== group) { group = s.group; html += '<h3>' + esc(group) + '</h3>'; }
      html += '<button data-jump="' + id + '" class="' + (id === P.cur ? 'on' : '') + '">' + esc(s.title) +
        (s.state ? '<span class="st">' + esc(s.state) + '</span>' : '') + '</button>';
    });
    els.nav.innerHTML = html;
    if (els.sheetNav) els.sheetNav.innerHTML = html;
    const on = els.nav.querySelector('.on');
    if (on && on.scrollIntoViewIfNeeded) on.scrollIntoViewIfNeeded(false);
  }

  function renderNotes(s) {
    const n = s.notes || {};
    const DIRN = { d: 'Direction D · Native Android, Material 3 Expressive', a: 'Direction A · Navy chrome, light work area', b: 'Direction B · Sky counter with product pictures', c: 'Direction C · Clean white with gradient selection' };
    let h = '<div class="tag" style="margin-bottom:10px">' + DIRN[P.ui.dir || 'a'] + '</div><h2>' + esc(s.title) + '</h2><div class="where">' + esc(s.group) + (s.state ? ' · ' + esc(s.state) : '') + '</div>';
    if (n.what) h += '<p>' + n.what + '</p>';
    if (n.roles) h += '<h4>Who sees it</h4><p>' + n.roles + '</p>';
    if (n.changed && n.changed.length) h += '<h4>What changes</h4><ul>' + n.changed.map(x => '<li>' + x + '</li>').join('') + '</ul>';
    if (n.try && n.try.length) h += '<h4>Try this</h4><ul>' + n.try.map(x => '<li>' + x + '</li>').join('') + '</ul>';
    if (n.keep && n.keep.length) h += '<h4>Rules kept</h4><ul>' + n.keep.map(x => '<li>' + x + '</li>').join('') + '</ul>';
    if (P.stack.length) h += '<button class="sh-backlink back-btn" data-back style="min-height:40px;padding:0 14px;border-radius:8px;border:1px solid #C9CDD8;background:#fff;font-weight:650;cursor:pointer">◂ Back (Android Back)</button>';
    h += '<div class="sample">Sample data only. Names, amounts, codes and places are made up for this preview.</div>';
    els.notes.innerHTML = h;
  }

  // ---------- controls ----------
  const CONTROLS = [
    { key: 'dir', label: 'Direction', opts: [['d', 'D · Native'], ['a', 'A · Navy'], ['b', 'B · Sky'], ['c', 'C · Clean']] },
    { key: 'app', label: 'App', opts: [['pos', 'POS'], ['driver', 'Driver']] },
    { key: 'device', label: 'Device', opts: [['phone', 'Phone'], ['small', 'Small'], ['tabL', 'Tablet ⟷'], ['tabP', 'Tablet ↕']] },
    { key: 'theme', label: 'Theme', opts: [['light', 'Light'], ['dark', 'Dark']] },
    { key: 'fs', label: 'Text', opts: [[1, '100%'], [1.3, '130%']] },
    { key: 'net', label: 'Network', opts: [['on', 'Online'], ['off', 'Offline']] },
    { key: 'role', label: 'POS role', app: 'pos', opts: [['cashier', 'Cashier'], ['supervisor', 'Supervisor'], ['assistant', 'Sup. assistant']] },
    { key: 'droleDriver', label: 'Crew', app: 'driver', opts: [['driver', 'Driver'], ['assistant', 'Assistant']] }
  ];
  function controlsHtml() {
    return CONTROLS.filter(c => !c.app || c.app === P.ui.app).map(c =>
      '<span class="sh-label">' + c.label + '</span><span class="sh-group" role="group" aria-label="' + c.label + '">' +
      c.opts.map(o => '<button data-ctl="' + c.key + '" data-v="' + o[0] + '" class="' + (String(P.ui[c.key]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>').join('') +
      '</span>').join('');
  }
  function syncControls() {
    els.controls.innerHTML = controlsHtml();
    if (els.sheetControls) els.sheetControls.innerHTML = controlsHtml();
  }
  function onControl(e) {
    const b = e.target.closest('[data-ctl]');
    if (!b) return;
    const k = b.dataset.ctl;
    let v = b.dataset.v;
    if (k === 'fs') v = parseFloat(v);
    P.ui[k] = v;
    if (k === 'app') {
      P.stack = [];
      P.cur = v === 'pos' ? 'pos-home' : 'drv-home-active';
      P.params = {};
    }
    if (k === 'role' && P.screens[P.cur] && P.screens[P.cur].roleHome) {
      P.stack = [];
      P.cur = v === 'assistant' ? 'pos-sup-home' : 'pos-home';
    }
    saveUi();
    syncControls();
    render();
  }

  function closeSheet() { if (els.sheet) els.sheet.classList.remove('open'); }

  // ---------- boot ----------
  function boot() {
    els.stage = document.querySelector('.sh-stage');
    els.frame = document.querySelector('.sh-frame');
    els.scaler = document.querySelector('.sh-scaler');
    els.device = document.querySelector('.device');
    els.app = document.querySelector('.device .app');
    els.nav = document.querySelector('.sh-nav');
    els.notes = document.querySelector('.sh-notes');
    els.controls = document.querySelector('.sh-controls');
    els.sheet = document.querySelector('.sh-sheet');
    els.sheetNav = document.querySelector('.sh-sheet .sh-nav');
    els.sheetControls = document.querySelector('.sh-sheet .ctl');

    document.addEventListener('pointerdown', e => {
      if ((P.ui.dir || 'd') !== 'd') return;
      const t = e.target.closest('.device .btn, .device .btn-commit, .device .li, .device .choice, .device .stype, .device .navbar button, .device .rcpt, .device .chip, .device .icon-btn, .device .stepper button, .device .m3-rail button');
      if (!t) return;
      const r = t.getBoundingClientRect(), k = r.width / t.offsetWidth || 1;
      const size = Math.max(r.width, r.height) * 2 / k;
      const sp = document.createElement('span');
      sp.className = 'rpl';
      sp.style.width = sp.style.height = size + 'px';
      sp.style.left = ((e.clientX - r.left) / k - size / 2) + 'px';
      sp.style.top = ((e.clientY - r.top) / k - size / 2) + 'px';
      t.appendChild(sp);
      setTimeout(() => sp.remove(), 500);
    });
    document.addEventListener('click', onClick);
    document.addEventListener('click', onControl);
    document.querySelector('.sh-fab').addEventListener('click', () => els.sheet.classList.add('open'));
    els.sheet.addEventListener('click', e => { if (e.target === els.sheet || e.target.closest('.close')) closeSheet(); });
    document.querySelector('.back-hw').addEventListener('click', () => P.back());
    document.addEventListener('keydown', e => { if (e.key === 'Escape') P.back(); });
    window.addEventListener('resize', fit);
    window.addEventListener('hashchange', () => {
      const id = location.hash.slice(1);
      if (id && id !== P.cur && P.screens[id]) { P.stack = []; P.cur = id; P.params = {}; render(); }
    });

    // Optional link settings: ?device=phone&theme=dark&fs=1.3&net=off&role=supervisor&crew=assistant
    const q = new URLSearchParams(location.search);
    if (window.innerWidth <= 760 && !q.get('device') && DEVICES[P.ui.device].w > 600) P.ui.device = 'phone';
    if (q.get('device') && DEVICES[q.get('device')]) P.ui.device = q.get('device');
    if (['a', 'b', 'c', 'd'].includes(q.get('dir'))) P.ui.dir = q.get('dir');
    if (q.get('theme')) P.ui.theme = q.get('theme') === 'dark' ? 'dark' : 'light';
    if (q.get('fs')) P.ui.fs = parseFloat(q.get('fs')) || 1;
    if (q.get('net')) P.ui.net = q.get('net') === 'off' ? 'off' : 'on';
    if (q.get('role')) P.ui.role = q.get('role');
    if (q.get('crew')) P.ui.droleDriver = q.get('crew');
    if (q.get('chrome') === '0') document.body.classList.add('bare');

    const want = location.hash.slice(1);
    P.cur = P.screens[want] ? want : (P.ui.app === 'driver' ? 'drv-home-active' : 'pos-home');
    if (P.screens[P.cur].app !== P.ui.app) P.ui.app = P.screens[P.cur].app;
    syncControls();
    render();
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
