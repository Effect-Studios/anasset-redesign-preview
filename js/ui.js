/* Shared building blocks for both apps (simple design, 19 Dec 2026).
   Each helper returns an HTML string. Keep screens to: bar, content, foot. */
(function () {
  'use strict';
  const esc = P.esc;

  // Navigation attributes: { go, p, replace, act, arg, back }
  function nav(o) {
    if (!o) return '';
    let a = '';
    if (o.go) a += ' data-go="' + o.go + '"' + (o.p ? " data-p='" + JSON.stringify(o.p) + "'" : '') + (o.replace ? ' data-replace' : '');
    if (o.act) a += ' data-act="' + o.act + '"' + (o.arg !== undefined ? ' data-arg="' + esc(o.arg) + '"' : '');
    if (o.back) a += ' data-back';
    return a;
  }
  const ic = (name, cls) => '<span class="ms ' + (cls || '') + '" aria-hidden="true">' + name + '</span>';

  const U = window.U = {
    nav, ic, esc,
    money: (n, cur) => (cur === false ? '' : 'GHS ') + Number(n).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    kg: n => Number(n).toLocaleString('en-GH', { maximumFractionDigits: 2 }) + ' kg',

    // Top bar. o: { back, close, menu:{nav}, title, logo, right, off, pending }
    bar(o) {
      o = o || {};
      const lead = o.back ? '<button class="ib" data-back aria-label="Back">' + ic('arrow_back') + '</button>'
        : o.close ? '<button class="ib" data-back aria-label="Close">' + ic('close') + '</button>'
        : o.menu ? '<button class="ib"' + nav(o.menu) + ' aria-label="Menu">' + ic('menu') + '</button>' : '';
      const mid = o.logo ? (P.ui && P.ui.app === 'pos' ? U.appTitle() : '<img class="logo" src="assets/wordmark-navy.png" alt="anasset">') + '<span class="grow"></span>' : '<div class="t">' + (o.title || '') + '</div>';
      return '<header class="bar">' + lead + mid + (o.off ? U.net(o.pending) : '') + (o.right || '') + '</header>';
    },
    // Text action for the top bar, e.g. "Save".
    barAct: (label, o) => '<button class="act"' + nav(o) + '>' + label + '</button>',
    barIcon: (icon, label, o, count) => '<button class="ib"' + nav(o) + ' aria-label="' + label + '">' + ic(icon) + (count ? '<span class="dot" style="position:absolute;top:6px;right:6px;min-width:16px;height:16px;border-radius:8px;background:var(--err);color:#fff;font-size:11px;font-weight:700;display:grid;place-items:center;padding:0 4px">' + count + '</span>' : '') + '</button>',
    // Offline only. Online shows nothing.
    net: pending => '<span class="net" role="status">' + ic('cloud_off') + 'Offline' + (pending ? ' · ' + pending : '') + '</span>',

    // Large title for a tab root.
    head: (title, line) => '<div class="head"><h1>' + title + '</h1>' + (line ? '<p>' + line + '</p>' : '') + '</div>',

    // Scrolling content. o: { top } adds top padding.
    body: (html, o) => '<div class="scroll"><div class="page' + (o && o.top ? ' top' : '') + '">' + html + '</div></div>',
    bodyRaw: html => '<div class="scroll">' + html + '</div>',

    // The one big number. tone: ok | warn | err
    // Smaller pesewas: "GHS 560.80" -> "GHS 560<span class=dec>.80</span>"
    dec: s => String(s).replace(/^((?:GHS )?[\d,]+)(\.\d\d)(.*)$/, '$1<span class="dec">$2</span>$3'),
    big: (n, cap, o) => '<div class="big' + (o && o.center ? ' center' : '') + '"><div class="n' + (o && o.tone ? ' ' + o.tone : '') + '">' + U.dec(n) + '</div>' + (cap ? '<div class="c">' + cap + '</div>' : '') + '</div>',

    // POS app title: the flame and "ePOS" (the app's name on screen, 19 Dec 2026).
    appTitle: () => '<span class="apptitle"><img src="assets/flame.png" alt="">ePOS</span>',
    // Navy hero for home screens. o: { off, pending, label, n, cap, actions: [{icon, label, go, act, arg, badge}] }
    hero: o => '<div class="hero"><div class="top">' + U.appTitle() + '<span class="grow"></span>' + (o.off ? U.net(o.pending) : '') + (o.right || '') + '</div>' +
      (o.label ? '<div class="k">' + o.label + '</div>' : '') + (o.n ? '<div class="n">' + U.dec(o.n) + '</div>' : '') + (o.cap ? '<div class="c">' + o.cap + '</div>' : '') +
      (o.actions ? '<div class="acts">' + o.actions.map(a => '<button' + nav(a) + '><span class="o">' + ic(a.icon) + (a.badge ? '<span class="badge">' + a.badge + '</span>' : '') + '</span>' + a.label + '</button>').join('') + '</div>' : '') + '</div>',
    hcard: (label, n, cap) => '<div class="hcard"><div class="k">' + label + '</div><div class="n">' + U.dec(n) + '</div>' + (cap ? '<div class="c">' + cap + '</div>' : '') + '</div>',

    sec: (title, html, act) => '<section class="sec">' + (title ? '<h2><span>' + title + '</span>' + (act || '') + '</h2>' : '') + html + '</section>',
    rows: html => '<div class="rows">' + html + '</div>',

    // Row. o: { icon, img, label, sub, value, vsub, tone, nav, chev, avatar, cnt, cls, right }
    row(o) {
      const tap = !!(o.go || o.act || o.back);
      const tag = tap ? 'button' : 'div';
      const v = o.value !== undefined ? '<span class="v' + (o.tone ? ' st-' + o.tone : '') + '">' + o.value + (o.vsub ? '<small class="' + (o.vtone ? 'st-' + o.vtone : 'muted') + '">' + o.vsub + '</small>' : '') + '</span>' : '';
      return '<' + tag + ' class="r' + (tap ? ' tap' : '') + (o.cls ? ' ' + o.cls : '') + '"' + nav(o) + '>' +
        (o.img ? '<span class="thumb">' + o.img + '</span>' : o.avatar ? '<span class="avatar">' + o.avatar + '</span>' : o.icon ? ic(o.icon) : '') +
        '<span class="l"><b>' + o.label + '</b>' + (o.sub ? '<small>' + o.sub + '</small>' : '') + '</span>' + v + (o.right || '') +
        (o.cnt ? '<span class="cnt' + (o.cntTone ? ' ' + o.cntTone : '') + '">' + o.cnt + '</span>' : '') +
        (tap && o.chev !== false ? ic('chevron_right', 'chev') : '') + '</' + tag + '>';
    },
    kv: (label, value, o) => U.row(Object.assign({ label, value }, o || {})),

    // Choice chips. items: [{label, on, nav, off}]
    chips: (items, cls, aria) => '<div class="chips ' + (cls || '') + '" role="radiogroup"' + (aria ? ' aria-label="' + aria + '"' : '') + '>' + items.map(i => '<button class="chip' + (i.on ? ' on' : '') + (i.off ? ' off' : '') + '" role="radio" aria-checked="' + !!i.on + '"' + nav(i) + '>' + (i.icon ? ic(i.icon, 'sm') : '') + i.label + '</button>').join('') + '</div>',
    filters: (items) => '<div class="filters">' + items.map(i => '<button class="fc' + (i.on ? ' on' : '') + '"' + nav(i) + '>' + (i.on ? ic('check') : '') + i.label + '</button>').join('') + '</div>',
    tabs: (items) => '<div class="tabs" role="tablist">' + items.map(i => '<button role="tab" class="' + (i.on ? 'on' : '') + '" aria-selected="' + !!i.on + '"' + nav(Object.assign({ replace: true }, i)) + '>' + i.label + '</button>').join('') + '</div>',

    // Field. o: { label, value, ph, unit, prefix, err, focus, opt, textarea, hint, mode, readonly, attr, trail }
    field(o) {
      const input = o.textarea
        ? '<textarea placeholder="' + esc(o.ph || '') + '"' + (o.readonly ? ' readonly' : '') + '>' + esc(o.value || '') + '</textarea>'
        : '<input type="' + (o.type || 'text') + '" inputmode="' + (o.mode || 'text') + '" value="' + esc(o.value || '') + '" placeholder="' + esc(o.ph || '') + '"' + (o.readonly ? ' readonly' : '') + (o.attr || '') + ' aria-label="' + esc(String(o.label || '').replace(/<[^>]+>/g, '')) + '">';
      return '<div class="field' + (o.err ? ' err' : '') + '">' + (o.label ? '<label>' + o.label + (o.opt ? ' <span class="opt">(optional)</span>' : '') + '</label>' : '') +
        '<div class="box' + (o.focus ? ' focus' : '') + '">' + (o.lead ? ic(o.lead, 'sm muted') : '') + (o.prefix ? '<span class="u">' + o.prefix + '</span>' : '') + input + (o.unit ? '<span class="u">' + o.unit + '</span>' : '') + (o.trail || '') + '</div>' +
        (o.err ? '<div class="msg" role="alert">' + ic('error') + '<span>' + o.err + '</span></div>' : o.hint ? '<div class="hint">' + o.hint + '</div>' : '') + '</div>';
    },
    fields: html => '<div class="fields">' + html + '</div>',
    // Collapsed optional fields: a link that shows them.
    moreLink: (label, o) => '<button class="more"' + nav(o) + '>' + ic('add') + label + '</button>',

    stepper: (val, minus, plus, label) => '<div class="stepper" role="group" aria-label="' + (label || 'Count') + '"><button' + nav(minus) + ' aria-label="Less">' + ic('remove') + '</button><span class="val">' + val + '</span><button' + nav(plus) + ' aria-label="More">' + ic('add') + '</button></div>',
    switchBtn: (on, o) => '<button class="switch' + (on ? ' on' : '') + '" role="switch" aria-checked="' + !!on + '"' + nav(o) + '></button>',

    // Buttons. o: { kind: primary|tonal|outline|text|danger|danger-text, amt, icon, disabled, spin, block, small }
    btn(label, o) {
      o = o || {};
      const kind = o.kind || 'primary';
      const block = o.block !== undefined ? o.block : ['primary', 'tonal', 'outline', 'danger'].includes(kind);
      return '<button class="btn ' + kind + (block ? ' block' : '') + (o.small ? ' small' : '') + '"' + (o.disabled ? ' aria-disabled="true"' : nav(o)) + '>' +
        (o.spin ? '<span class="spinner" style="width:20px;height:20px;border-width:2px"></span>' : o.icon ? ic(o.icon, 'sm') : '') + label + (o.amt ? '<span class="amt">' + o.amt + '</span>' : '') + '</button>';
    },
    // Bottom action area. Put one primary button in it; why = reason it is off.
    foot: (html, why, o) => '<div class="foot' + (o && o.clean ? ' clean' : '') + '">' + html + (why ? '<div class="why" role="status">' + why + '</div>' : '') + '</div>',
    pair: (a, b) => '<div class="pair">' + a + b + '</div>',

    // Problem line. kind: warn | err
    notice: (kind, icon, text, act) => '<div class="notice ' + kind + '" role="status">' + ic(icon) + '<span class="grow">' + text + '</span>' + (act || '') + '</div>',

    // Full-screen result. o: { icon, tone, title, n, line, actions }
    result: o => '<div class="result' + (o.tone === 'ok' ? ' brand' : '') + '"><div class="ico ' + (o.tone || '') + '">' + ic(o.icon, 'fill') + '</div>' + (o.n ? '<div class="n">' + U.dec(o.n) + '</div>' : '') + '<h1>' + o.title + '</h1>' + (o.line ? '<p>' + o.line + '</p>' : '') + '</div>' + (o.actions ? U.foot(o.actions, '', { clean: true }) : ''),
    empty: (icon, title, line, act) => '<div class="result"><div class="ico">' + ic(icon) + '</div><h1 style="font-size:calc(22px * var(--fs))">' + title + '</h1>' + (line ? '<p>' + line + '</p>' : '') + (act ? '<div style="margin-top:16px">' + act + '</div>' : '') + '</div>',
    loading: (title) => '<div class="result"><span class="spinner lg"></span><p style="margin-top:16px;color:var(--ink);font-weight:500">' + title + '</p></div>',

    // Dialog. o: { title, body, rows, actions } — actions are text or primary buttons, right aligned.
    dialog: o => '<div class="scrim center" role="dialog" aria-modal="true"><div class="dialog"><h2>' + o.title + '</h2>' + (o.body ? '<p>' + o.body + '</p>' : '') + (o.rows ? U.rows(o.rows) : '') + '<div class="acts">' + o.actions + '</div></div></div>',
    dbtn: (label, o) => U.btn(label, Object.assign({ kind: 'text', block: false }, o || {})),
    sheet: (title, html) => '<div class="scrim" role="dialog" aria-modal="true"><div class="sheet"><div class="grab"></div>' + (title ? '<h2>' + title + '</h2>' : '') + html + '</div></div>',
    snack: (text, act) => '<div class="snack" role="status"><span class="grow">' + text + '</span>' + (act || '') + '</div>',

    // Phone navigation bar and tablet rail. items: [{id, label, icon, go, dot}]
    navbar: (items, on) => '<nav class="navbar" aria-label="Main">' + items.map(i => '<button class="' + (i.id === on ? 'on' : '') + '"' + nav({ go: i.go, replace: true }) + ' aria-current="' + (i.id === on) + '"><span class="pip">' + ic(i.icon, i.id === on ? 'fill' : '') + (i.dot ? '<span class="dot">' + i.dot + '</span>' : '') + '</span>' + i.label + '</button>').join('') + '</nav>',
    rail: (items, on, fab) => '<nav class="rail" aria-label="Main"><img class="logo" src="assets/flame.png" alt="anasset">' + (fab || '') + items.map(i => '<button class="' + (i.id === on ? 'on' : '') + '"' + nav({ go: i.go, replace: true }) + ' aria-current="' + (i.id === on) + '"><span class="pip">' + ic(i.icon, i.id === on ? 'fill' : '') + (i.dot ? '<span class="dot">' + i.dot + '</span>' : '') + '</span>' + i.label + '</button>').join('') + '</nav>',
    // Wrap a tab-root screen: phone gets a bottom bar, tablet a rail on the left.
    tabRoot: (c, items, on, inner, fab) => c.medium
      ? '<div class="shell-row">' + U.rail(items, on, fab) + '<div class="shell-col">' + inner + '</div></div>'
      : inner + U.navbar(items, on)
  };
})();
