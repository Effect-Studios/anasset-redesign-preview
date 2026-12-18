/* Shared UI helpers for both apps. Each returns an HTML string. */
(function () {
  'use strict';
  const esc = P.esc;

  function nav(o) {
    if (!o) return '';
    let a = '';
    if (o.go) a += ' data-go="' + o.go + '"' + (o.p ? " data-p='" + JSON.stringify(o.p) + "'" : '') + (o.replace ? ' data-replace' : '');
    if (o.act) a += ' data-act="' + o.act + '"' + (o.arg !== undefined ? ' data-arg="' + esc(o.arg) + '"' : '');
    if (o.back) a += ' data-back';
    return a;
  }


  // Material 3 Expressive shapes (cookie, clover, sunny, flower) and the wavy progress mask.
  (function () {
    const poly = (n, r0, a, steps) => {
      let d = '';
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const r = r0 + a * Math.cos(n * t);
        const x = 50 + r * 100 * Math.cos(t - Math.PI / 2), y = 50 + r * 100 * Math.sin(t - Math.PI / 2);
        d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
      }
      return d + 'Z';
    };
    const uri = d => 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='" + d + "'/></svg>") + '")';
    const wave = 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 12'><path d='M0 6 Q6 1 12 6 T24 6' stroke='black' stroke-width='4' fill='none' stroke-linecap='round'/></svg>") + '")';
    const css = ':root{--shape-cookie:' + uri(poly(9, .455, .045, 360)) + ';--shape-clover:' + uri(poly(4, .40, .10, 360)) + ';--shape-sunny:' + uri(poly(8, .45, .05, 360)) + ';--shape-flower:' + uri(poly(6, .43, .07, 360)) + ';--wave:' + wave + '}';
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  })();

  const U = window.U = {
    nav,
    ic: (name, cls) => '<span class="ms ' + (cls || '') + '" aria-hidden="true">' + name + '</span>',

    money: (n, cur) => (cur === false ? '' : 'GHS ') + Number(n).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    kg: n => Number(n).toLocaleString('en-GH', { maximumFractionDigits: 2 }) + ' kg',

    brand: tag => '<div class="brand-lockup"><span class="brand-chip"><img src="assets/flame.png" alt=""></span><img class="wm" src="assets/wordmark-white.png" alt="anasset">' + (tag ? '<span class="app-tag">' + tag + '</span>' : '') + '</div>',

    net: (off, pending) => off
      ? '<span class="net-pill off" role="status" aria-label="Offline' + (pending ? ', ' + pending + ' waiting to send' : '') + '"><span class="dot"></span>Offline' + (pending ? '<span class="long"> · ' + pending + ' to send</span><span class="short"> · ' + pending + '</span>' : '') + '</span>'
      : '<span class="net-pill" role="status"><span class="dot"></span>' + (pending ? pending + ' sending' : 'Online') + '</span>',

    top(o) {
      o = o || {};
      const lead = o.back ? '<button class="icon-btn" data-back aria-label="Back">' + U.ic('arrow_back') + '</button>'
        : o.menu ? '<button class="icon-btn" ' + nav(o.menu) + ' aria-label="Open menu">' + U.ic('menu') + '</button>'
        : o.close ? '<button class="icon-btn" data-back aria-label="Close">' + U.ic('close') + '</button>' : '';
      const mid = o.brand ? U.brand(o.brand) + '<div class="grow"></div>'
        : '<div class="title"><div class="t-head">' + esc(o.title || '') + '</div>' + (o.sub ? '<div class="sub">' + o.sub + '</div>' : '') + '</div>';
      return '<header class="topbar' + (o.light ? ' light' : '') + '">' + lead + mid + (o.right || '') + '</header>';
    },

    btn(label, o) {
      o = o || {};
      const cls = 'btn ' + (o.kind || 'primary') + (o.block ? ' block' : '') + (o.disabled ? ' is-disabled' : '');
      return '<button class="' + cls + '"' + nav(o) + (o.disabled ? ' aria-disabled="true"' : '') + (o.style ? ' style="' + o.style + '"' : '') + '>' +
        (o.icon ? U.ic(o.icon, 'sm') : '') + (o.spin ? '<span class="spinner' + (o.kind && o.kind !== 'primary' ? ' dark' : '') + '"></span>' : '') + label + '</button>';
    },

    commit(label, small, o) {
      o = o || {};
      return '<button class="btn-commit' + (o.disabled ? ' is-disabled' : '') + (o.green ? ' green' : '') + '"' + nav(o) + (o.disabled ? ' aria-disabled="true"' : '') + '>' +
        '<span class="lbl">' + label + (small ? '<small' + (/^GHS /.test(small) ? ' class="amt"' : '') + '>' + small + '</small>' : '') + '</span>' +
        '<span class="tile">' + (o.spin ? '<span class="spinner dark"></span>' : U.ic(o.icon || 'arrow_forward')) + '</span></button>';
    },

    badge: (kind, text, dot) => '<span class="badge ' + kind + '">' + (dot !== false ? '<span class="dot"></span>' : '') + text + '</span>',

    kv: (k, v, cls) => '<div class="kv ' + (cls || '') + '"><span>' + k + '</span><b>' + v + '</b></div>',

    field(o) {
      const box = 'box' + (o.focus ? ' focus' : '') + (o.err ? ' error' : '') + (o.readonly ? ' readonly' : '');
      const input = o.textarea
        ? '<textarea placeholder="' + esc(o.ph || '') + '"' + (o.readonly ? ' readonly' : '') + '>' + esc(o.value || '') + '</textarea>'
        : o.select
          ? '<select>' + o.select.map(x => '<option' + (x === o.value ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select>'
          : '<input ' + (o.id ? 'id="' + o.id + '" ' : '') + 'type="' + (o.type || 'text') + '" inputmode="' + (o.mode || 'text') + '" value="' + esc(o.value || '') + '" placeholder="' + esc(o.ph || '') + '"' + (o.readonly ? ' readonly' : '') + '>';
      return '<div class="field">' + (o.label ? '<label>' + o.label + (o.opt ? ' <span class="opt">(optional)</span>' : '') + '</label>' : '') +
        '<div class="' + box + '">' + (o.lead ? '<span class="unit">' + o.lead + '</span>' : '') + input + (o.unit ? '<span class="unit">' + o.unit + '</span>' : '') + (o.trail || '') + '</div>' +
        (o.err ? '<div class="err" role="alert">' + U.ic('error') + '<span>' + o.err + '</span></div>' : '') +
        (o.help ? '<div class="help">' + o.help + '</div>' : '') + '</div>';
    },

    banner: (kind, icon, html, act) => '<div class="banner ' + kind + '" role="status">' + U.ic(icon) + '<div class="grow">' + html + '</div>' + (act ? '<div class="act">' + act + '</div>' : '') + '</div>',

    stepper: (val, unit, minus, plus) => '<div class="stepper"><button ' + nav(minus) + ' aria-label="Less">' + U.ic('remove') + '</button><div class="val"><b>' + val + '</b>' + (unit ? '<span>' + unit + '</span>' : '') + '</div><button ' + nav(plus) + ' aria-label="More">' + U.ic('add') + '</button></div>',

    dialog(o) {
      const icon = o.icon ? '<div class="icon-top" style="background:var(--' + (o.tone || 'info') + '-bg);color:var(--' + (o.tone || 'info') + ')">' + U.ic(o.icon) + '</div>' : '';
      return '<div class="scrim center" role="dialog" aria-modal="true">' + '<div class="dialog">' + icon + '<div class="t-head" style="font-size:calc(21px * var(--fs))">' + o.title + '</div>' +
        (o.body ? '<div class="t-body muted" style="margin-top:8px;font-weight:500">' + o.body + '</div>' : '') + (o.extra || '') +
        '<div class="dialog-actions">' + o.actions + '</div></div></div>';
    },

    sheet: (html, title) => '<div class="scrim" role="dialog" aria-modal="true"><div class="sheet"><div class="grab"></div>' + (title ? '<div class="t-head" style="margin-bottom:12px">' + title + '</div>' : '') + html + '</div></div>',

    empty: (icon, title, text, act) => '<div class="empty"><div class="art">' + U.ic(icon) + '</div><div class="t-head">' + title + '</div><div class="t-sub" style="max-width:320px">' + text + '</div>' + (act || '') + '</div>',

    snack: (text, act) => '<div class="snack" role="status"><span class="grow">' + text + '</span>' + (act || '') + '</div>',

    skelRows: n => Array.from({ length: n }, () => '<div class="row" style="padding:12px 16px"><div class="skel" style="width:40px;height:40px;border-radius:10px"></div><div class="grow stack" style="gap:8px"><div class="skel" style="height:14px;width:60%"></div><div class="skel" style="height:12px;width:40%"></div></div><div class="skel" style="height:16px;width:72px"></div></div>').join(''),

    navbar(items, on) {
      return '<nav class="navbar compact-only" aria-label="Main">' + items.map(i =>
        '<button class="' + (i.id === on ? 'on' : '') + '"' + nav(i) + ' data-replace aria-current="' + (i.id === on) + '"><span class="pip">' + U.ic(i.icon, i.id === on ? 'fill' : '') + (i.count ? '<span class="count">' + i.count + '</span>' : '') + '</span>' + i.label + '</button>').join('') + '</nav>';
    }
  };
})();
