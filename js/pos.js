/* Anasset POS: redesign prototype screens. Sample data only. */
(function () {
  'use strict';
  const ic = U.ic, M = U.money, esc = P.esc;

  // ---------- sample data and sale state ----------
  const RATE = 20;
  const STATION = 'Awudome Station', USER = 'Ama Owusu', ROLE_NAME = { cashier: 'Cashier', supervisor: 'Supervisor', assistant: 'Supervisor assistant' };
  const PAY = ['Cash', 'Mobile Money', 'Card', 'Bank Transfer', 'Cheque'];
  const SIZES = ['6', '12.5', '14.5', '50'];
  const TYPES = {
    cyl: { name: 'Fill cylinder', sub: 'Domestic cylinder refill', icon: 'propane_tank', g: 'sky' },
    veh: { name: 'Fill vehicle', sub: 'Autogas at the dispenser', icon: 'local_gas_station', g: 'orange' },
    bulk: { name: 'Bulk customer', sub: 'Registered bulk buyers', icon: 'inventory_2', g: 'green' },
    pick: { name: 'Pick-up orders', sub: '3 waiting for collection', icon: 'shopping_bag', g: 'violet' },
    acc: { name: 'Accessories', sub: 'Regulators, hoses, burners', icon: 'build', g: 'blue' }
  };
  const CUST = { name: 'Kwame Mensah', phone: '024 555 0182', ini: 'KM', voucher: 19.20 };

  function fresh() {
    return { type: 'cyl', cust: 'sel', lines: [{ size: '14.5', qty: '14.5', count: 2 }], pay: 'Cash', voucher: 'applied', vAmt: 19.20, err: '' };
  }
  P.st = P.st || {};
  P.st.pos = fresh();
  const S = () => P.st.pos;

  const lineAmt = l => Math.round(parseFloat(l.qty || 0) * RATE * l.count * 100) / 100;
  const subtotal = () => S().lines.reduce((a, l) => a + lineAmt(l), 0);
  const vouch = () => (S().voucher === 'applied' && S().cust === 'sel' && S().type !== 'bulk') ? S().vAmt : 0;
  const total = () => Math.max(0, subtotal() - vouch());
  const valid = () => !!S().pay && S().lines.every(l => parseFloat(l.qty) > 0) && (S().type !== 'bulk' || S().cust === 'sel');
  const fmtQty = q => String(parseFloat(q)).replace(/\.0+$/, '');
  const linesText = () => S().lines.map(l => (S().type === 'veh' ? fmtQty(l.qty) + ' kg autogas' : l.count + ' × ' + fmtQty(l.qty) + ' kg')).join(' · ');

  const RECENT = [
    { ref: 'L-7F3A91C2', t: '10:38', type: 'Fill vehicle · 12.4 kg', amt: 248, local: true },
    { ref: 'L-2B6E0D14', t: '10:31', type: 'Cylinder · 2 × 14.5 kg', amt: 580, local: true },
    { ref: 'EKCCJ-1526', t: '10:12', type: 'Accessories · 2 items', amt: 95 },
    { ref: 'EKCCJ-1525', t: '09:54', type: 'Cylinder · 12.5 kg', amt: 250 },
    { ref: 'EKCCJ-1524', t: '09:31', type: 'Bulk · 5 × 14.5 kg', amt: 1450 }
  ];

  // ---------- actions ----------
  P.act('posType', t => { const s = S(); s.type = t; s.err = ''; if (t === 'veh') s.lines = [{ size: '', qty: '12.4', count: 1 }]; else if (s.lines[0].size === '') s.lines = [{ size: '14.5', qty: '14.5', count: 2 }]; if (t === 'bulk') { s.voucher = 'none'; } });
  P.act('posSize', a => { const [i, sz] = a.split('|'); const l = S().lines[+i]; l.size = sz; l.qty = sz; });
  P.act('posCount', a => { const [i, d] = a.split('|'); const l = S().lines[+i]; l.count = Math.max(1, Math.min(100, l.count + Number(d))); });
  P.act('posAddLine', () => { if (S().lines.length < 10) S().lines.push({ size: '6', qty: '6', count: 1 }); });
  P.act('posRemoveLine', i => { S().lines.splice(+i, 1); });
  P.act('posPay', p => { S().pay = p; });
  P.act('posNoPay', () => { S().pay = null; });
  P.act('posCust', v => { S().cust = v; if (v !== 'sel') S().voucher = 'none'; });
  P.act('posVoucher', v => { S().voucher = v; });
  P.act('posReset', () => { P.st.pos = fresh(); });
  P.act('posNewSale', () => { P.st.pos = fresh(); S().cust = 'none'; S().pay = null; S().voucher = 'none'; S().lines = [{ size: '14.5', qty: '14.5', count: 1 }]; });
  P.act('toastPos', msg => { P.st.toast = msg; setTimeout(() => { if (P.st.toast === msg) { P.st.toast = null; P.render(); } }, 2600); });
  const toastHtml = () => P.st.toast ? U.snack(P.st.toast) : '';
  const T = fn => c => fn(c) + toastHtml();

  // ---------- chrome ----------
  const canSell = c => c.role !== 'assistant';
  const canReport = c => c.role !== 'cashier';
  function navItems(c) {
    const items = [];
    if (canSell(c)) items.push({ id: 'pos-home', label: 'Sell', icon: 'point_of_sale', go: 'pos-home' });
    if (canReport(c)) items.push({ id: 'pos-sup-home', label: 'Reports', icon: 'monitoring', go: 'pos-sup-home', count: 2 });
    if (canSell(c)) items.push({ id: 'pos-history', label: 'Sales', icon: 'receipt_long', go: 'pos-history' });
    if (canSell(c)) items.push({ id: 'pos-shift', label: 'Shift', icon: 'schedule', go: 'pos-shift' });
    items.push({ id: 'pos-more', label: 'More', icon: 'account_circle', go: 'pos-more' });
    return items;
  }
  function topMain(c, on) {
    const pending = c.off ? 2 : 0;
    if (c.medium && ['d', 'e'].includes(P.ui.dir)) {
      const rail = '<nav class="m3-rail" aria-label="Main"><button class="fab" data-act="posNewSale" data-go="pos-home" aria-label="New sale">' + ic('add') + '</button>' +
        navItems(c).filter(i => i.id !== 'pos-more').map(i => '<button class="item' + (i.id === on ? ' on' : '') + '" data-go="' + i.go + '" data-replace><span class="pip">' + ic(i.icon, i.id === on ? 'fill' : '') + (i.count ? '<span class="count">' + i.count + '</span>' : '') + '</span>' + i.label + '</button>').join('') +
        '<span class="spacer"></span><button class="item' + (on === 'pos-more' ? ' on' : '') + '" data-go="pos-more" data-replace><span class="pip">' + ic('account_circle') + '</span>Account</button></nav>';
      return rail + '<header class="topbar" style="padding-left:16px;gap:12px">' + U.brand('POS') + '<div style="line-height:1.25;margin-left:8px"><div style="font-weight:600;font-size:calc(16px * var(--fs))">' + STATION + '</div><div style="font-size:calc(13px * var(--fs));color:var(--muted)">' + USER + ' · ' + ROLE_NAME[c.role] + (canSell(c) ? ' · Morning shift open' : '') + '</div></div><div class="grow"></div>' + U.net(c.off, pending) + '<span style="width:8px"></span></header>';
    }
    if (c.wide) {
      const tabs = navItems(c).filter(i => i.id !== 'pos-more').map(i => '<button class="btn" style="min-height:44px;padding:0 14px;background:' + (i.id === on ? 'rgba(0,186,237,.16)' : 'transparent') + ';color:' + (i.id === on ? 'var(--chrome-ink)' : 'var(--chrome-muted)') + ';font-size:calc(15px * var(--fs))" data-go="' + i.go + '" data-replace>' + ic(i.icon, 'sm' + (i.id === on ? ' fill' : '')) + i.label + (i.count ? '<span class="badge wait" style="min-height:20px;padding:0 6px;margin-left:2px">' + i.count + '</span>' : '') + '</button>').join('');
      return '<header class="topbar" style="padding-left:12px;gap:8px">' + U.brand('POS') +
        '<div style="width:1px;height:28px;background:var(--chrome-line);margin:0 8px"></div><div style="line-height:1.25"><div style="font-weight:700;font-size:calc(15px * var(--fs))">' + STATION + '</div><div style="font-size:calc(13px * var(--fs));color:var(--chrome-muted)">' + USER + ' · ' + ROLE_NAME[c.role] + (canSell(c) ? ' · Morning shift open' : '') + '</div></div>' +
        '<div class="row" style="gap:2px;margin-left:12px">' + tabs + '</div><div class="grow"></div>' + U.net(c.off, pending) +
        '<button class="icon-btn" data-go="pos-more" aria-label="Account">' + '<span style="width:36px;height:36px;border-radius:50%;background:linear-gradient(135deg,#0F2493,#00BAED);display:grid;place-items:center;font-weight:800;font-size:14px">AO</span></button></header>';
    }
    return '<header class="topbar" style="padding-left:4px">' + U.brand('POS') + '<div class="grow"></div>' + U.net(c.off, pending) + '<span style="width:8px"></span></header>';
  }
  const bottomNav = (c, on) => (c.wide || (c.medium && ['d', 'e'].includes(P.ui.dir))) ? '' : U.navbar(navItems(c), on);
  const sub = (c, title, subtitle, right) => U.top({ back: true, title, sub: subtitle, right: (right || '') + (c.off ? U.net(true) : '') });

  // ---------- shared sale pieces ----------
  function saleTypeCards(c, active, cols) {
    return '<div class="stype-grid c' + cols + '" style="display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));gap:8px">' + Object.keys(TYPES).map(k => {
      const t = TYPES[k];
      const go = k === 'acc' ? 'data-go="pos-acc"' : k === 'pick' ? 'data-go="pos-pickups"' : (c.wide ? 'data-act="posType" data-arg="' + k + '"' : 'data-act="posType" data-arg="' + k + '" data-go="pos-fill"');
      return '<button class="stype' + (k === active ? ' on' : '') + '" data-g="' + t.g + '" ' + go + '><span class="ico">' + ic(t.icon) + '</span><img class="ph" alt="" src="assets/b-' + Object.keys(TYPES).indexOf(k) + '.png"><span class="tx"><b>' + t.name + '</b>' + (cols < 3 && !c.wide ? '' : '<span>' + t.sub + '</span>') + '</span>' + (c.wide ? '' : '') + '</button>';
    }).join('') + '</div>';
  }

  function recentList(c, n) {
    return '<div class="stack" style="gap:8px">' + RECENT.slice(0, n).map(r => {
      const wait = r.local && c.off;
      return '<div class="rcpt" data-go="pos-sale-sheet"><div class="row-between"><b class="num">#' + r.ref + '</b><b>' + M(r.amt) + '</b></div><div class="row-between"><span class="meta">' + r.t + ' · ' + r.type + '</span>' + (wait ? U.badge('wait', 'Waiting to send') : U.badge('ok', 'Sent')) + '</div></div>';
    }).join('') + '</div>';
  }

  function customerBlock(c) {
    const s = S();
    const label = s.type === 'bulk' ? 'Bulk customer' : 'Customer <span class="opt">(optional)</span>';
    if (s.cust === 'sel') {
      return '<div class="card"><div class="card-head"><span class="t-kicker">' + (s.type === 'bulk' ? 'Bulk customer' : 'Customer') + '</span>' + (s.type === 'bulk' ? U.badge('ok', 'Discount applies') : '') + '</div>' +
        '<div class="row"><span style="width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,var(--navy),var(--sky));display:grid;place-items:center;color:#fff;font-weight:800">' + (s.type === 'bulk' ? 'TG' : CUST.ini) + '</span><div class="grow"><div class="t-body" style="font-weight:700">' + (s.type === 'bulk' ? 'Tema Gas Distributors' : CUST.name) + '</div><div class="t-sub num">' + (s.type === 'bulk' ? '030 221 4410' : CUST.phone) + '</div></div>' +
        U.btn('Change', { kind: 'outline', act: 'posCust', arg: 'none', style: 'min-height:44px' }) + '</div>' +
        (s.type !== 'bulk' ? '<div class="row-between" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)"><span class="t-sub">' + ic('redeem', 'xs') + ' Rewards: ' + M(CUST.voucher) + ' voucher available</span>' + U.btn('History', { kind: 'text', go: 'pos-rewards', style: 'min-height:40px' }) + '</div>' : '') + '</div>';
    }
    if (s.cust === 'results') {
      return '<div class="card">' + U.field({ label, value: '024 555', focus: true, mode: 'numeric', trail: '<span class="spinner dark" style="width:18px;height:18px;border-width:2px;opacity:0"></span>' }) +
        '<div class="list" style="margin-top:8px">' + [['Kwame Mensah', '024 555 0182'], ['Kwame Asare', '024 555 9031']].map(x => '<div class="li" data-act="posCust" data-arg="sel" style="padding:10px 4px"><span class="lead round">' + x[0].split(' ').map(w => w[0]).join('') + '</span><div class="main"><div class="t-body">' + x[0] + '</div><div class="t-sub num">' + x[1] + '</div></div>' + ic('chevron_right') + '</div>').join('') + '</div></div>';
    }
    if (s.cust === 'nomatch') {
      return '<div class="card">' + U.field({ label, value: '055 812 4470', focus: true, mode: 'numeric', err: s.type === 'bulk' ? 'This bulk customer does not exist. Ask an admin to add them.' : '' }) +
        (s.type === 'bulk' ? '' : '<div class="banner info" style="margin-top:12px">' + ic('person_add') + '<div class="grow">No customer with this number.</div><div class="act">' + U.btn('Create customer', { kind: 'primary', act: 'posCust', arg: 'sel' }) + '</div></div><div class="t-sub" style="margin-top:8px">Or clear the number to sell without a customer.</div>') + '</div>';
    }
    if (s.cust === 'searchfail') {
      return '<div class="card">' + U.field({ label, value: '024 555', mode: 'numeric' }) + '<div style="margin-top:12px">' + U.banner('wait', 'wifi_off', '<b>Couldn’t search customers.</b> Check the connection, or clear the number to sell without a customer.', U.btn('Retry', { kind: 'outline', act: 'posCust', arg: 'results' })) + '</div></div>';
    }
    return '<div class="card">' + U.field({ label, ph: s.type === 'bulk' ? 'Search by phone number' : 'Phone number', mode: 'numeric', lead: ic('search', 'sm'), help: s.type === 'bulk' ? 'A bulk sale needs a registered bulk customer.' : 'Leave empty to sell without a customer.' }) +
      '<div class="row" style="margin-top:8px;gap:8px">' + U.btn('Show results', { kind: 'text', act: 'posCust', arg: 'results' }) + U.btn('No match', { kind: 'text', act: 'posCust', arg: 'nomatch' }) + '</div></div>';
  }

  function linesBlock(c) {
    const s = S();
    if (s.type === 'veh') {
      const l = s.lines[0];
      return '<div class="card"><div class="card-head"><span class="t-kicker">Autogas filled</span><span class="t-sub">Rate ' + M(RATE) + ' per kg</span></div><div class="grid-2">' +
        U.field({ label: 'Quantity filled', value: fmtQty(l.qty), unit: 'kg', mode: 'decimal' }) + U.field({ label: 'Amount', value: M(lineAmt(l), false), lead: 'GHS', mode: 'decimal' }) + '</div></div>';
    }
    return '<div class="card"><div class="card-head"><span class="t-kicker">Cylinders</span>' + U.btn('Reload rate', { kind: 'text', icon: 'refresh', act: 'toastPos', arg: 'Gas rate updated: GHS 20.00 per kg.', style: 'min-height:40px' }) + '</div><div class="stack-lg">' +
      s.lines.map((l, i) => '<div class="stack" style="' + (i ? 'padding-top:16px;border-top:1px solid var(--line)' : '') + '">' +
        '<div class="row-between"><span class="t-sub" style="color:var(--ink);font-weight:650">Cylinder ' + (i + 1) + '</span>' + (s.lines.length > 1 ? U.btn('Remove', { kind: 'text', icon: 'delete', act: 'posRemoveLine', arg: i, style: 'min-height:40px;color:var(--bad)' }) : '') + '</div>' +
        '<div class="seg sizes" role="radiogroup" aria-label="Cylinder size">' + SIZES.map(z => '<button class="choice' + (l.size === z ? ' on' : '') + '" data-act="posSize" data-arg="' + i + '|' + z + '" role="radio" aria-checked="' + (l.size === z) + '"><span class="big">' + z + ' kg</span><span class="small num">' + M(z * RATE) + '</span></button>').join('') + '</div>' +
        '<div class="grid-2">' + U.field({ label: 'Quantity filled', value: fmtQty(l.qty), unit: 'kg', mode: 'decimal' }) + U.field({ label: 'Amount each', value: M(parseFloat(l.qty) * RATE, false), lead: 'GHS', mode: 'decimal' }) + '</div>' +
        '<div class="row-between"><div>' + U.stepper(l.count, l.count === 1 ? 'cylinder' : 'cylinders', { act: 'posCount', arg: i + '|-1' }, { act: 'posCount', arg: i + '|1' }) + '</div><div style="text-align:right"><div class="t-sub num">' + l.count + ' × ' + fmtQty(l.qty) + ' kg × ' + M(RATE) + '</div><div class="t-head t-money">' + M(lineAmt(l)) + '</div></div></div></div>').join('') +
      '</div>' + U.btn('Add another cylinder', { kind: 'tonal', block: true, icon: 'add', act: 'posAddLine', style: 'margin-top:14px' }) + '</div>';
  }

  function payBlock(c) {
    const s = S();
    return '<div class="card"><div class="card-head"><span class="t-kicker">Payment method</span>' + (s.pay ? '' : '<span class="t-sub" style="color:var(--wait);font-weight:650">Required</span>') + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(' + (c.wide ? 3 : c.medium ? 5 : 3) + ',minmax(0,1fr));gap:8px" role="radiogroup" aria-label="Payment method">' +
      PAY.map(p => '<button class="choice pay' + (s.pay === p ? ' on' : '') + '" data-act="posPay" data-arg="' + p + '" role="radio" aria-checked="' + (s.pay === p) + '">' + ic({ Cash: 'payments', 'Mobile Money': 'smartphone', Card: 'credit_card', 'Bank Transfer': 'account_balance', Cheque: 'receipt' }[p]) + '<span class="big" style="font-size:calc(15px * var(--fs))">' + p + '</span></button>').join('') + '</div>' +
      (s.pay ? '' : '<div class="row" style="margin-top:10px">' + '</div>') + '</div>';
  }

  function voucherBlock(c, dark) {
    const s = S();
    if (s.type === 'bulk' || s.cust !== 'sel') return '';
    const wrap = h => '<div class="card"><div class="card-head"><span class="t-kicker">Voucher</span>' + U.btn('Rewards history', { kind: 'text', go: 'pos-rewards', style: 'min-height:40px' }) + '</div>' + h + '</div>';
    if (c.off && s.voucher !== 'applied') return wrap('<div class="row"><span class="lead" style="width:40px;height:40px;border-radius:10px;background:var(--tile);display:grid;place-items:center;color:var(--muted)">' + ic('cloud_off') + '</span><div class="t-sub">Vouchers need a connection. You can still record the sale without one.</div></div>');
    if (s.voucher === 'applied') {
      return wrap('<div class="row"><span class="lead" style="width:40px;height:40px;border-radius:10px;background:var(--ok-bg);color:var(--ok);display:grid;place-items:center">' + ic('redeem') + '</span><div class="grow"><div class="t-body" style="font-weight:700">Voucher applied</div><div class="t-sub">From ' + CUST.name + '’s rewards</div></div><b class="t-money" style="color:var(--ok);font-size:calc(17px * var(--fs))">−' + M(s.vAmt) + '</b></div>' +
        (c.off ? '<div style="margin-top:12px">' + U.banner('bad', 'cloud_off', 'Vouchers need a connection. Reconnect or remove the voucher to continue.') + '</div>' : '') +
        U.btn('Remove voucher', { kind: 'danger-outline', block: true, act: 'posVoucher', arg: 'none', style: 'margin-top:12px' }));
    }
    if (s.voucher === 'editing') {
      return wrap('<div class="stack">' + U.field({ label: 'Voucher amount', value: '19.20', lead: 'GHS', focus: true, mode: 'decimal', help: 'Available: ' + M(CUST.voucher) + '. Up to the sale total.' }) + '<div class="grid-2">' + U.btn('Not now', { kind: 'outline', act: 'posVoucher', arg: 'none' }) + U.btn('Apply voucher', { act: 'posVoucher', arg: 'applied' }) + '</div></div>');
    }
    return wrap('<div class="row"><span class="lead" style="width:40px;height:40px;border-radius:10px;background:var(--info-bg);color:var(--info);display:grid;place-items:center">' + ic('redeem') + '</span><div class="grow"><div class="t-body" style="font-weight:700">' + M(CUST.voucher) + ' available</div><div class="t-sub">Use some or all of it on this sale.</div></div>' + U.btn('Use voucher', { kind: 'outline', act: 'posVoucher', arg: 'editing' }) + '</div>');
  }

  function totalHero(c) {
    const s = S();
    if (P.ui.dir === 'e') return '';
    return '<div class="hero"><div class="t-kicker">Total to pay</div><div class="t-hero" style="margin-top:4px">' + M(total()) + '</div><div class="t-sub accent" style="margin-top:6px;color:var(--sky)">' + ic('check', 'xs') + ' ' + TYPES[s.type].name + ' · ' + linesText() + (s.cust === 'sel' && s.type !== 'bulk' ? ' · ' + CUST.name : '') + '</div></div>';
  }
  function breakdown(c) {
    const s = S();
    return '<div class="card">' + U.kv('Subtotal', M(subtotal())) + (s.type === 'bulk' && s.cust === 'sel' ? U.kv('Customer discount (2.5%)', '−' + M(subtotal() * 0.025), 'minus') : '') + (vouch() ? U.kv('Voucher', '−' + M(vouch()), 'minus') : '') + U.kv('Payment', s.pay || '<span style="color:var(--wait)">Not chosen</span>') + U.kv('Customer', s.cust === 'sel' ? (s.type === 'bulk' ? 'Tema Gas Distributors' : CUST.name) : 'Not recorded') + (P.ui.dir === 'e' ? U.kv('Total to pay', M(total()), 'total') : '') + '</div>';
  }
  function commitHtml(c, go) {
    const ok = valid() && !(c.off && S().voucher === 'applied');
    const why = !S().pay ? 'Choose a payment method to continue.' : (S().type === 'bulk' && S().cust !== 'sel') ? 'Select the bulk customer to continue.' : (c.off && S().voucher === 'applied') ? 'Remove the voucher or reconnect to continue.' : '';
    return U.commit(go === 'pos-review' ? 'Review sale' : 'Confirm sale', M(total()), { go: ok ? go : null, disabled: !ok, icon: go === 'pos-review' ? 'arrow_forward' : 'check' }) + (why ? '<div class="t-sub center" role="status">' + why + '</div>' : '');
  }

  // ---------- SELL: home / tablet workspace ----------
  function tabletWorkspace(c, overlay, centerOverride) {
    const s = S();
    const rail = '<aside class="pane-rail" style="padding:16px;gap:16px"><div class="t-kicker" style="color:var(--chrome-muted)">Start a sale</div>' + saleTypeCards(c, s.type, 1) +
      (c.off ? '<div class="banner wait" style="background:rgba(255,122,0,.14);border-color:rgba(255,174,92,.35);color:#FFB870">' + ic('cloud_off') + '<div><b>2 sales saved on this tablet.</b> They send with their original time when the signal returns.</div></div>' : '') +
      '<div class="row-between" style="margin-top:4px"><span class="t-kicker" style="color:var(--chrome-muted)">Recent sales</span><button class="btn text" style="min-height:36px;color:var(--sky)" data-go="pos-history" data-replace>See all</button></div>' + recentList(c, 5) + '</aside>';
    const center = centerOverride || ('<div class="row-between"><div><div class="t-kicker kicker-brand">Current sale</div><div class="t-title">' + TYPES[s.type].name + '</div></div>' + U.btn('Clear sale', { kind: 'outline', icon: 'restart_alt', act: 'posNewSale' }) + '</div>' + customerBlock(c) + linesBlock(c) + payBlock(c));
    const aside = '<aside class="pane-aside"><div class="app-body"><div class="stack" style="padding:20px"><div class="row-between"><span class="t-head">Sale summary</span>' + U.badge('info', 'Rate ' + M(RATE) + '/kg', false) + '</div>' + totalHero(c) + breakdown(c) + voucherBlock(c) + '</div></div><div class="actionbar" style="border-top:1px solid var(--line)">' + commitHtml(c, 'pos-processing') + '</div></aside>';
    return topMain(c, 'pos-home') + '<div class="panes">' + rail + '<div class="pane-main"><div class="app-body"><div class="stack-lg" style="padding:20px 24px">' + center + '</div></div></div>' + aside + '</div>' + (overlay || '');
  }

  function phoneHome(c) {
    const greet = '<div class="greet" style="background:var(--chrome);color:var(--chrome-ink);padding:16px 16px 20px;border-bottom:1px solid var(--chrome-line)"><div class="t-sub" style="color:var(--chrome-muted)">' + STATION + ' · Morning shift open</div><div class="t-title" style="margin:2px 0 14px">Hello, Ama</div>' +
      '<div class="t-kicker" style="color:var(--chrome-muted);margin-bottom:8px">Start a sale</div>' + saleTypeCards(c, null, c.medium ? 3 : 2) + '</div>';
    const pending = c.off ? '<div style="padding:16px 16px 0">' + U.banner('wait', 'cloud_off', '<b>2 sales are saved on this phone.</b> They send with their original time when the signal returns.', U.btn('Retry', { kind: 'outline', act: 'toastPos', arg: 'Still offline. Sales stay saved.' })) + '</div>' : '';
    const rejected = c.role === 'supervisor' ? '<div style="padding:16px 16px 0">' + U.banner('bad', 'assignment_return', '<b>Report for 16 Dec was returned.</b> Cash banked does not match the till. Review and correct it.', U.btn('Open', { kind: 'outline', go: 'pos-report-rejected' })) + '</div>' : '';
    const recent = '<div style="padding:16px"><div class="row-between" style="margin-bottom:8px"><span class="t-head">Recent sales</span>' + U.btn('See all', { kind: 'text', go: 'pos-history', replace: true }) + '</div><div class="card flush list">' +
      RECENT.map(r => '<div class="li" data-go="pos-sale-sheet"><span class="lead">' + ic(r.type.startsWith('Accessories') ? 'build' : r.type.startsWith('Fill vehicle') ? 'local_gas_station' : 'propane_tank') + '</span><div class="main"><div class="t-body num">#' + r.ref + '</div><div class="t-sub">' + r.t + ' · ' + r.type + '</div></div><div class="end"><b class="t-money">' + M(r.amt) + '</b>' + (r.local && c.off ? U.badge('wait', 'Waiting') : U.badge('ok', 'Sent')) + '</div></div>').join('') + '</div></div>';
    return topMain(c, 'pos-home') + '<div class="app-body">' + greet + rejected + pending + '<div class="' + (c.medium ? 'readable' : '') + '">' + recent + '</div></div>' + bottomNav(c, 'pos-home');
  }

  const G = { auth: 'Sign in and access', sell: 'Sell gas', out: 'Sale result and receipt', acc: 'Accessories and pick-ups', saved: 'Offline and saved sales', hist: 'Sales history', shift: 'Shift readings', rep: 'Supervisor reports', acct: 'Account' };

  P.def('pos-home', {
    app: 'pos', group: G.sell, title: 'Sell (home)', roleHome: true,
    render: T(c => {
      if (c.role === 'assistant') return P.screens['pos-sup-home'].render(c);
      return c.wide ? tabletWorkspace(c) : phoneHome(c);
    }),
    notes: {
      what: 'The cashier’s main screen. On a tablet, one workspace holds sale types, the current sale and the summary. On a phone, home lists sale types and recent sales.',
      roles: 'Attendant, cashier and supervisor. The supervisor assistant goes to Reports.',
      changed: ['Tablet: three panes. Dark rail to start a sale and see recent sales, light work area, and a summary with the dark total card.', 'Phone: bottom navigation replaces the hidden drawer.', 'Every sale shows Sent or Waiting to send.', 'The connection pill is always in the top bar.'],
      try: ['Tablet: tap a cylinder size, change the count, pick a payment method, then Confirm sale.', 'Phone: tap Fill cylinder.', 'Switch Network to Offline.', 'Switch POS role to Supervisor assistant.'],
      keep: ['Payment method is required. There is no default.', 'Price = quantity × rate × count, rounded to 2 decimals.', 'The server confirms a sale before any receipt shows.']
    }
  });

  P.def('pos-fill', {
    app: 'pos', group: G.sell, title: 'Fill cylinder form',
    render: T(c => {
      if (c.wide) return tabletWorkspace(c);
      const s = S();
      const chips = '<div class="chiprow" role="tablist" aria-label="Sale type">' + Object.keys(TYPES).map(k => '<button class="chip' + (k === s.type ? ' on' : '') + '" role="tab" aria-selected="' + (k === s.type) + '" ' + (k === 'acc' ? 'data-go="pos-acc"' : k === 'pick' ? 'data-go="pos-pickups"' : 'data-act="posType" data-arg="' + k + '"') + '>' + ic(TYPES[k].icon, 'sm') + TYPES[k].name + '</button>').join('') + '</div>';
      return sub(c, TYPES[s.type].name, STATION + ' · Rate ' + M(RATE) + ' per kg') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:12px 16px 16px">' + chips + customerBlock(c) + linesBlock(c) + payBlock(c) + '</div></div>' +
        '<div class="actionbar"><div class="sumline"><span class="t-sub">' + linesText() + (vouch() ? ' · voucher −' + M(vouch()) : '') + '</span><b class="t-head t-money">' + M(total()) + '</b></div>' + commitHtml(c, 'pos-review') + '</div>';
    }),
    notes: { what: 'The sale form on a phone. The running total is always visible above the button.', changed: ['Cylinder sizes are large chips with the price for each size.', 'Count uses a 48 dp stepper.', 'Payment methods are visible choices, not a hidden dropdown.', 'The button explains what is missing.'], try: ['Tap a size.', 'Use + and −.', 'Tap Add another cylinder.', 'Pick a payment method, then Review sale.'], keep: ['Quantity filled allows at most 2 decimals.', 'Same-size lines stay as separate rows.', 'Up to 10 lines.'] }
  });

  P.def('pos-fill-nopay', { app: 'pos', group: G.sell, title: 'Fill cylinder form', state: 'missing payment', render: T(c => { const keep = S().pay; S().pay = null; const h = P.screens['pos-fill'].render(c); S().pay = keep; return h; }), notes: { what: 'The commit button is off and says why.' } });
  P.def('pos-fill-veh', { app: 'pos', group: G.sell, title: 'Fill vehicle form', render: T(c => { const k = JSON.stringify(S()); P.actions.posType('veh'); const h = P.screens['pos-fill'].render(c); P.st.pos = JSON.parse(k); return h; }), notes: { what: 'Autogas: quantity and amount only. No cylinder size or count.' } });
  P.def('pos-fill-bulk', { app: 'pos', group: G.sell, title: 'Bulk customer form', render: T(c => { const k = JSON.stringify(S()); P.actions.posType('bulk'); S().cust = 'none'; S().pay = 'Bank Transfer'; S().lines = [{ size: '14.5', qty: '14.5', count: 5 }]; const h = P.screens['pos-fill'].render(c); P.st.pos = JSON.parse(k); return h; }), notes: { what: 'A bulk sale needs a registered bulk customer. Vouchers do not apply.', keep: ['New bulk customers cannot be created here.'] } });
  P.def('pos-cust-results', { app: 'pos', group: G.sell, title: 'Customer search', state: 'results', render: T(c => { const k = S().cust; S().cust = 'results'; const h = P.screens['pos-fill'].render(c); S().cust = k; return h; }), notes: { what: 'Results appear after 3 digits. Tap a row to select the customer.' } });
  P.def('pos-cust-new', { app: 'pos', group: G.sell, title: 'Customer search', state: 'no match', render: T(c => { const k = S().cust; S().cust = 'nomatch'; const h = P.screens['pos-fill'].render(c); S().cust = k; return h; }), notes: { keep: ['A typed number must be selected, created or cleared before the sale.'] } });
  P.def('pos-cust-failed', { app: 'pos', group: G.sell, title: 'Customer search', state: 'search failed', render: T(c => { const k = S().cust; S().cust = 'searchfail'; const h = P.screens['pos-fill'].render(c); S().cust = k; return h; }), notes: { what: 'New. Today a failed search looks like “no match” and offers to create a customer.' } });
  P.def('pos-rate-missing', {
    app: 'pos', group: G.sell, title: 'Gas rate unavailable', state: 'manual entry', render: T(c => {
      const h = P.screens['pos-fill'].render(c);
      return h.replace('<div class="card"><div class="card-head"><span class="t-kicker">Cylinders</span>', U.banner('wait', 'error', '<b>Automatic calculation is off.</b> The gas rate did not load. Enter both quantity and amount, or reload the rate.', U.btn('Reload', { kind: 'outline', act: 'toastPos', arg: 'Gas rate updated.' })) + '<div class="card"><div class="card-head"><span class="t-kicker">Cylinders</span>');
    }), notes: { keep: ['Manual entry must work when there is no gas rate.'] }
  });

  P.def('pos-review', {
    app: 'pos', group: G.sell, title: 'Review sale', render: T(c => {
      if (c.wide) return tabletWorkspace(c);
      const s = S();
      const table = '<table class="tbl"><thead><tr><th>Item</th><th class="r">Qty (kg)</th><th class="r">Price/kg</th><th class="r">Total</th></tr></thead><tbody>' + s.lines.map(l => '<tr><td>' + (s.type === 'veh' ? 'Autogas' : fmtQty(l.size) + ' kg') + '</td><td class="r">' + fmtQty(l.qty) + (s.type === 'veh' ? '' : 'x' + l.count) + '</td><td class="r">' + M(RATE, false) + '</td><td class="r">' + M(lineAmt(l), false) + '</td></tr>').join('') + '</tbody></table>';
      return sub(c, 'Review sale', TYPES[s.type].name + ' · ' + STATION) + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + totalHero(c) +
        '<div class="card"><div class="card-head"><span class="t-kicker">Order details</span>' + U.btn('Edit', { kind: 'text', back: true, style: 'min-height:40px' }) + '</div>' + table + '<hr class="divider">' + U.kv('Subtotal', M(subtotal())) + (vouch() ? U.kv('Voucher', '−' + M(vouch()), 'minus') : '') + U.kv('Total to pay', M(total()), 'total') + '</div>' +
        voucherBlock(c) + '<div class="card">' + U.kv('Customer', s.cust === 'sel' ? CUST.name + ' · ' + CUST.phone : 'Not recorded') + U.kv('Payment', s.pay || '—') + '</div></div></div>' +
        '<div class="actionbar">' + commitHtml(c, 'pos-processing') + '</div>';
    }), notes: { what: 'The last check before the sale is recorded. The total shows once, in the dark card.', changed: ['The qty column shows fill × count, like 14.5x2, as in David’s receipt spec.', 'Voucher controls sit in one card with one clear action.'], try: ['Tap Remove voucher, then Use voucher.', 'Tap Confirm sale.'], keep: ['Vouchers need a connection.', 'Receipt money comes from the server.'] }
  });

  P.def('pos-voucher-edit', { app: 'pos', group: G.sell, title: 'Voucher', state: 'editing', render: T(c => { const k = S().voucher; S().voucher = 'editing'; const h = P.screens[c.wide ? 'pos-home' : 'pos-review'].render(c); S().voucher = k; return h; }), notes: { what: 'Enter an amount up to the balance and the sale total.', keep: ['Errors: “The voucher cannot be more than the sale total.” and “Only GHS x is available.”'] } });
  P.def('pos-voucher-none', { app: 'pos', group: G.sell, title: 'Voucher', state: 'available', render: T(c => { const k = S().voucher; S().voucher = 'none'; const h = P.screens[c.wide ? 'pos-home' : 'pos-review'].render(c); S().voucher = k; return h; }) });

  P.def('pos-rewards', {
    app: 'pos', group: G.sell, title: 'Rewards history', state: 'sheet', render: T(c => P.screens[c.wide ? 'pos-home' : 'pos-review'].render(c) + U.sheet(
      '<div class="hero" style="margin-bottom:12px"><div class="row-between"><span class="t-kicker">Kwame Mensah · Silver</span>' + U.badge('ok', 'Active 7 months') + '</div><div class="t-hero" style="margin-top:6px">' + M(19.20) + '</div><div class="t-sub">Available voucher · 384 points · 24 refills · 6 more refills to Gold</div></div>' +
      '<div class="card">' + U.kv('Held on pending sales', M(0)) + U.kv('Locked voucher', M(12.00)) + '<div class="t-sub">GHS 12.00 unlocks on 2 Jan 2027.</div></div>' +
      '<div class="tabs" style="margin:12px -20px 0;padding:0 20px"><button class="on">Earned</button><button>Spent</button></div><div class="list">' +
      [['16 Dec 2026', 'Refill #EKCCJ-1488', 'Earned: 29 points'], ['9 Dec 2026', 'Refill #EKCCJ-1402', 'Earned: 29 points'], ['2 Dec 2026', 'Refill #EKCCJ-1355', 'Earned: 14 points']].map(r => '<div class="li" style="cursor:default;padding-left:0;padding-right:0"><div class="main"><div class="t-body">' + r[1] + '</div><div class="t-sub">' + r[0] + '</div></div><b class="num">' + r[2] + '</b></div>').join('') + '</div>' + U.btn('Close', { kind: 'outline', block: true, back: true, style: 'margin-top:12px' }), 'Customer rewards'))
  });

  // ---------- SALE OUTCOMES ----------
  const outcome = (o) => T(c => {
    const base = c.wide ? tabletWorkspace(c) : P.screens['pos-review'].render(c);
    return base + U.dialog(o);
  });
  P.def('pos-processing', { app: 'pos', group: G.out, title: 'Recording sale', state: 'processing', render: T(c => (c.wide ? tabletWorkspace(c) : P.screens['pos-review'].render(c)) + '<div class="scrim center"><div class="dialog center"><span class="spinner dark" style="width:40px;height:40px;border-width:4px;display:inline-block"></span><div class="t-head" style="margin-top:16px">Recording sale…</div><div class="t-sub" style="margin-top:4px">' + M(total()) + ' · ' + (S().pay || '') + '</div></div></div>'), mount: () => setTimeout(() => { if (P.cur === 'pos-processing') P.go(P.ui.net === 'off' ? 'pos-queued' : 'pos-completed', {}, true); }, 1300), notes: { what: 'The sale is sent once. Its ID and time are kept for any retry.', try: ['Switch Network to Offline, then confirm a sale to see the saved result.'] } });
  P.def('pos-completed', { app: 'pos', group: G.out, title: 'Sale recorded', state: 'success', render: outcome({ icon: 'check_circle', tone: 'ok', title: 'Sale recorded', body: 'Sale #EKCCJ-1527 · ' + M(total()) + ' · ' + (S().pay || 'Cash') + '<br>The server confirmed this sale.', actions: U.commit('Show receipt', '', { go: 'pos-receipt', icon: 'receipt_long' }) + U.btn('New sale', { kind: 'outline', block: true, act: 'posNewSale', go: 'pos-home' }) }), notes: { changed: ['“New sale” clears the form and returns to selling.'] } });
  P.def('pos-queued', { app: 'pos', group: G.out, title: 'Saved, not confirmed', state: 'offline', render: outcome({ icon: 'cloud_off', tone: 'wait', title: 'Sale saved on this device', body: 'We could not confirm whether the server recorded this sale. It is saved with its original time and sends again automatically. No receipt until the server confirms it.', actions: U.btn('Retry now', { block: true, icon: 'refresh', act: 'toastPos', arg: 'Still offline. The sale stays saved.' }) + U.btn('Continue later', { kind: 'outline', block: true, act: 'posNewSale', go: 'pos-home' }) }), notes: { keep: ['A queued sale never shows a receipt.', 'Retries reuse the same sale ID and time.'] } });
  P.def('pos-dup-possible', { app: 'pos', group: G.out, title: 'Possible duplicate', state: 'warning', render: outcome({ icon: 'content_copy', tone: 'wait', title: 'Possible duplicate', body: 'This matches a sale recorded 1 minute ago: <b>#EKCCJ-1526 · ' + M(total()) + '</b>. Review the sale, or record it anyway if it is a separate purchase.', actions: U.btn('Review sale', { block: true, back: true }) + U.btn('Record anyway', { kind: 'outline', block: true, go: 'pos-processing', replace: true }) }), notes: { what: 'The safe choice is the primary button. Record anyway is secondary.', changed: ['Today “Record Anyway” is the strong blue button. The redesign makes the safe choice primary.'], keep: ['Duplicate window is 2 minutes.', 'Record anyway reuses the same sale ID.'] } });
  P.def('pos-dup-server', { app: 'pos', group: G.out, title: 'Similar sale found', state: 'server', render: outcome({ icon: 'content_copy', tone: 'wait', title: 'Similar sale found', body: 'A similar sale is already recorded as <b>#EKCCJ-1526</b>. Choose Record anyway only if this is a separate purchase.', actions: U.btn('Keep existing sale', { block: true, act: 'posNewSale', go: 'pos-home' }) + U.btn('Record anyway', { kind: 'outline', block: true, go: 'pos-processing', replace: true }) }) });
  P.def('pos-already', { app: 'pos', group: G.out, title: 'Already recorded', state: 'no receipt here', render: outcome({ icon: 'task_alt', tone: 'info', title: 'Sale already recorded', body: 'This sale was already recorded as #EKCCJ-1526. No new sale was added. Find it in Sales history.', actions: U.btn('Done', { block: true, act: 'posNewSale', go: 'pos-home' }) }) });
  P.def('pos-failed', { app: 'pos', group: G.out, title: 'Sale not recorded', state: 'error', render: outcome({ icon: 'error', tone: 'bad', title: 'Sale not recorded', body: 'Stock changed. Go back and lower the accessory quantities.', actions: U.btn('Go back to the sale', { block: true, back: true }) }) });
  P.def('pos-auth-sale', { app: 'pos', group: G.out, title: 'Sign in again', state: 'session expired', render: outcome({ icon: 'lock', tone: 'wait', title: 'Sign in again', body: 'This sale is safely stored, but your session expired. Sign in again as Ama Owusu to send it.', actions: U.btn('Sign in again', { block: true, go: 'pos-login' }) }) });
  P.def('pos-access-sale', { app: 'pos', group: G.out, title: 'Sale access needed', state: 'no permission', render: outcome({ icon: 'block', tone: 'bad', title: 'Sale access needed', body: 'You do not have access to record sales at this station. Ask your supervisor to check your station access.', actions: U.btn('Close', { block: true, back: true }) }) });

  P.def('pos-receipt', {
    app: 'pos', group: G.out, title: 'Receipt', render: T(c => {
      const s = S();
      const paper = '<div class="paper"><div class="center"><img src="assets/anasset_logo_blue.png" alt="anasset" style="height:64px"><div style="font-weight:700;margin-top:6px">' + STATION + '</div><div style="font-size:13px;color:#555">info@anasset.co | 030 279 4400</div></div><div class="dash"></div>' +
        '<div style="font-weight:800;text-align:center;letter-spacing:.3px">Purchase receipt</div><div style="margin-top:8px">' + U.kv('Order ID', '#EKCCJ-1527') + U.kv('Date', '18 Dec 2026, 10:42') + U.kv('Customer', s.cust === 'sel' ? CUST.name : '—') + U.kv('Phone', s.cust === 'sel' ? CUST.phone : '—') + U.kv('Payment', s.pay || 'Cash') + '</div><div class="dash"></div>' +
        '<table class="tbl" style="color:#111"><thead><tr><th style="color:#555">Item</th><th class="r" style="color:#555">Qty (kg)</th><th class="r" style="color:#555">Price/kg</th><th class="r" style="color:#555">Total</th></tr></thead><tbody>' + s.lines.map(l => '<tr><td>' + fmtQty(l.size || l.qty) + ' kg</td><td class="r">' + fmtQty(l.qty) + 'x' + l.count + '</td><td class="r">20.00</td><td class="r">' + M(lineAmt(l), false) + '</td></tr>').join('') + '</tbody></table><div class="dash"></div>' +
        U.kv('Subtotal', M(subtotal())) + (vouch() ? U.kv('Voucher', '−' + M(vouch()), 'minus') : '') + '<div class="kv total"><span style="color:#111">Total</span><b>' + M(total()) + '</b></div>' + (s.cust === 'sel' ? '<div class="dash"></div>' + U.kv('Points earned', '29') + U.kv('Voucher balance', M(0)) : '') +
        '<div class="dash"></div><div class="center" style="font-size:12.5px;color:#555;line-height:1.5"><b style="color:#111;font-size:14px">Thank you!</b><br>House B345/7, Nim Tree Avenue, Awudome Estates, Accra<br>www.anasset.co</div></div>';
      const acts = U.commit('New sale', '', { act: 'posNewSale', go: 'pos-home', icon: 'add' }) + '<div class="grid-2">' + U.btn('Print', { kind: 'outline', icon: 'print', act: 'toastPos', arg: 'Sent to the printer.' }) + U.btn('Share', { kind: 'outline', icon: 'share', act: 'toastPos', arg: 'Share sheet opens with the receipt PDF.' }) + '</div>';
      if (c.wide) return topMain(c, 'pos-home') + '<div class="app-body" style="background:var(--stage)"><div style="display:grid;grid-template-columns:420px 360px;gap:32px;justify-content:center;padding:32px">' + paper + '<div class="stack">' + '<div class="hero glow-green"><div class="t-kicker">Sale recorded</div><div class="t-hero" style="margin-top:4px">' + M(total()) + '</div><div class="t-sub">#EKCCJ-1527 · confirmed by the server</div></div>' + acts + '</div></div></div>';
      return U.top({ close: true, title: 'Receipt #EKCCJ-1527', sub: 'Confirmed by the server' }) + '<div class="app-body" style="background:var(--tile)"><div class="' + (c.medium ? 'readable' : '') + '" style="padding:16px">' + paper + '</div></div><div class="actionbar">' + acts + '</div>';
    }), notes: { what: 'The receipt keeps its paper layout. It now ends with New sale, Print and Share.', changed: ['New sale clears the stack and returns to selling.', 'Money uses GHS everywhere, also on the receipt.', 'One date format: 18 Dec 2026, 10:42.'], keep: ['Receipt money comes from the server, using the before-voucher amount.', 'Qty shows fill × count, for example 14.5x2.'] }
  });

  // ---------- ACCESSORIES & PICKUPS ----------
  const ACC = [
    { n: 'Low-pressure regulator', p: 85, st: 'Available: 14', icon: 'tune' },
    { n: 'Gas hose, 1.5 m', p: 35, st: 'Low stock: 3 left', low: true, icon: 'cable' },
    { n: 'Two-burner stove top', p: 420, st: 'Available: 6', icon: 'local_fire_department' },
    { n: 'Hose clips (pair)', p: 10, st: 'Out of stock', out: true, icon: 'link' },
    { n: 'Cylinder valve key', p: 25, st: 'Available: 22', icon: 'key' },
    { n: 'Gas leak detector', p: 150, st: 'Available: 4', icon: 'sensors' }
  ];
  P.def('pos-acc', {
    app: 'pos', group: G.acc, title: 'Accessories', render: T(c => {
      const cols = c.wide ? 3 : c.medium ? 3 : 2;
      const grid = '<div style="display:grid;grid-template-columns:repeat(' + cols + ',minmax(0,1fr));gap:12px">' + ACC.map(a => '<div class="card tight stack" style="gap:8px' + (a.out ? ';opacity:.7' : '') + '"><div style="height:84px;border-radius:10px;background:var(--tile);display:grid;place-items:center;color:var(--navy)">' + ic(a.icon) + '</div><div class="t-body" style="font-weight:700;line-height:1.25">' + a.n + '</div><div class="t-sub" style="color:' + (a.out ? 'var(--bad)' : a.low ? 'var(--wait)' : 'var(--muted)') + ';font-weight:650">' + a.st + '</div><div class="row-between"><b class="t-money">' + M(a.p) + '</b></div>' + U.btn(a.out ? 'Unavailable' : 'Add', { kind: a.out ? 'tonal' : 'outline', block: true, icon: a.out ? '' : 'add_shopping_cart', disabled: a.out, go: 'pos-acc-detail' }) + '</div>').join('') + '</div>';
      const head = '<div class="row-between"><div class="field grow" style="max-width:420px"><div class="box">' + ic('search') + '<input placeholder="Search accessories"></div></div>' + U.btn('Refresh stock', { kind: 'text', icon: 'refresh', act: 'toastPos', arg: 'Stock refreshed.' }) + '</div>' + (c.off ? U.banner('wait', 'cloud_off', '<b>Offline.</b> Stock shows the last station count.') : '');
      const basketBtn = '<button class="icon-btn" data-go="pos-basket" aria-label="Basket, 2 items" style="position:relative">' + ic('shopping_basket') + '<span class="badge wait" style="position:absolute;top:2px;right:0;min-height:18px;padding:0 5px;background:var(--orange);color:#1A0A00">2</span></button>';
      if (c.wide) return topMain(c, 'pos-home') + '<div class="panes"><aside class="pane-rail" style="padding:16px;gap:16px"><div class="t-kicker" style="color:var(--chrome-muted)">Start a sale</div>' + saleTypeCards(c, 'acc', 1) + '</aside><div class="pane-main"><div class="app-body"><div class="stack-lg" style="padding:20px 24px"><div class="t-title">Accessories</div>' + head + grid + '</div></div></div>' + basketAside(c) + '</div>';
      return sub(c, 'Accessories', STATION, basketBtn) + '<div class="app-body"><div class="stack" style="padding:16px">' + head + grid + '</div></div>';
    }), notes: { what: 'Stock states sit on each card: available, low, out, and offline last count.', try: ['Tap Add on an item.', 'Phone: tap the basket icon.'] }
  });
  function basketRows() {
    return '<div class="card flush list">' + [['Low-pressure regulator', 1, 85, 'Available: 14'], ['Gas hose, 1.5 m', 2, 35, 'Low stock: 3 left']].map(r => '<div class="li" style="cursor:default;align-items:flex-start"><div class="main"><div class="t-body">' + r[0] + '</div><div class="t-sub" style="color:' + (r[3].startsWith('Low') ? 'var(--wait)' : 'var(--muted)') + '">' + r[3] + '</div><div style="margin-top:8px">' + U.stepper(r[1], '', { act: 'toastPos', arg: 'Quantity updated.' }, { act: 'toastPos', arg: 'Quantity updated.' }) + '</div></div><b class="t-money">' + M(r[1] * r[2]) + '</b></div>').join('') + '</div>';
  }
  function basketAside(c) {
    return '<aside class="pane-aside"><div class="app-body"><div class="stack" style="padding:20px"><div class="t-head">Basket · 3 items</div>' + basketRows() + '<div class="hero"><div class="t-kicker">Total to pay</div><div class="t-hero" style="margin-top:4px">' + M(155) + '</div></div>' + payBlock(c) + '</div></div><div class="actionbar">' + U.commit('Confirm sale', M(155), { go: 'pos-processing', icon: 'check', disabled: !S().pay }) + '</div></aside>';
  }
  P.def('pos-acc-detail', {
    app: 'pos', group: G.acc, title: 'Accessory detail', render: T(c => sub(c, 'Gas hose, 1.5 m', 'Accessories') + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div style="height:180px;border-radius:16px;background:var(--tile);display:grid;place-items:center;color:var(--navy)"><span class="ms" style="font-size:64px">cable</span></div><div class="row-between"><div><div class="t-title">Gas hose, 1.5 m</div><div class="t-sub" style="color:var(--wait);font-weight:650">Low stock: 3 left</div></div><b class="t-head t-money">' + M(35) + '</b></div>' +
      '<div class="card row-between"><span class="t-body" style="font-weight:650">Quantity</span>' + U.stepper(2, '', { act: 'toastPos', arg: '1' }, { act: 'toastPos', arg: 'Maximum available stock reached.' }) + '</div>' + (c.off ? U.banner('wait', 'cloud_off', 'Offline · using the last station count. Only 3 left by the last count. The sale will be flagged for head office.') : '') + '</div></div><div class="actionbar"><div class="grid-2">' + U.btn('Add to basket', { kind: 'outline', back: true }) + U.btn('Go to basket', { go: 'pos-basket' }) + '</div></div>')
  });
  P.def('pos-basket', {
    app: 'pos', group: G.acc, title: 'Basket', render: T(c => {
      if (c.wide) return P.screens['pos-acc'].render(c);
      return sub(c, 'Basket', '3 items') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + basketRows() + customerBlock(Object.assign({}, c)) + payBlock(c) + '</div></div><div class="actionbar"><div class="sumline"><span class="t-sub">3 items</span><b class="t-head t-money">' + M(155) + '</b></div>' + U.commit('Review sale', M(155), { go: 'pos-review', disabled: !S().pay }) + '</div>';
    })
  });
  P.def('pos-basket-empty', { app: 'pos', group: G.acc, title: 'Basket', state: 'empty', render: T(c => sub(c, 'Basket', '') + '<div class="app-body">' + U.empty('shopping_basket', 'Your basket is empty', 'Add accessories before you review an order.', U.btn('Back to accessories', { kind: 'primary', back: true })) + '</div>') });

  P.def('pos-pickups', {
    app: 'pos', group: G.acc, title: 'Pick-up orders', render: T(c => {
      const rows = [['EKCCJ-1490', 'Efua Badu', '020 771 3321', '16 Dec 2026, 14:05', '2 × 14.5 kg', 'Mobile Money'], ['EKCCJ-1502', 'No customer', '', '17 Dec 2026, 09:40', '12.5 kg', 'Cash'], ['EKCCJ-1511', 'Yaw Darko', '026 118 2290', '17 Dec 2026, 16:22', '6 kg', 'Card']];
      const body = c.wide
        ? '<div class="card flush"><table class="tbl"><thead><tr><th>Order</th><th>Customer</th><th>Ordered</th><th class="r">Quantity</th><th>Payment</th><th></th></tr></thead><tbody>' + rows.map(r => '<tr data-go="pos-pickup-fill" style="cursor:pointer"><td class="num" style="font-weight:700">#' + r[0] + '</td><td>' + r[1] + '<div class="t-sub num">' + (r[2] || '—') + '</div></td><td>' + r[3] + '</td><td class="r">' + r[4] + '</td><td>' + r[5] + '</td><td class="r">' + U.btn('Open', { kind: 'outline', style: 'min-height:40px' }) + '</td></tr>').join('') + '</tbody></table></div>'
        : '<div class="card flush list">' + rows.map(r => '<div class="li" data-go="pos-pickup-fill"><span class="lead">' + ic('shopping_bag') + '</span><div class="main"><div class="t-body num">#' + r[0] + '</div><div class="t-sub">' + r[1] + ' · ' + r[3] + '</div></div><div class="end"><b>' + r[4] + '</b><span class="t-sub">' + r[5] + '</span></div></div>').join('') + '</div>';
      return (c.wide ? topMain(c, 'pos-home') : sub(c, 'Pick-up orders', '3 waiting for collection')) + '<div class="app-body"><div class="stack' + (c.medium && !c.wide ? ' readable' : '') + '" style="padding:' + (c.wide ? '24px' : '16px') + '">' + (c.wide ? '<div class="t-title">Pick-up orders</div>' : '') + body + '</div></div>';
    }), notes: { what: 'Prepaid orders waiting for collection.' }
  });
  P.def('pos-pickup-fill', {
    app: 'pos', group: G.acc, title: 'Complete pick-up', render: T(c => sub(c, 'Pick-up #EKCCJ-1490', 'Efua Badu · ordered 16 Dec 2026, 14:05') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + U.banner('info', 'lock', 'Pickup details are saved. Confirm when the customer collects.') +
      '<div class="card">' + U.kv('Customer', 'Efua Badu · 020 771 3321') + U.kv('Cylinders', '2 × 14.5 kg') + U.kv('Booked price', M(580)) + U.kv('Payment', 'Mobile Money') + '</div></div></div><div class="actionbar">' + U.commit('Confirm collection', M(580), { go: 'pos-processing', icon: 'check' }) + '</div>'), notes: { keep: ['Customer, lines, payment and count are read-only.', 'Booked price and held voucher are kept.', 'Completion keeps its original time.'] }
  });

  // ---------- SAVED & OFFLINE ----------
  P.def('pos-offline-home', { app: 'pos', group: G.saved, title: 'Working offline', state: 'offline', render: T(c => { const o = P.ui.net; P.ui.net = 'off'; const cc = Object.assign({}, c, { off: true }); const h = (cc.wide ? tabletWorkspace(cc) : phoneHome(cc)); P.ui.net = o; return h; }), notes: { what: 'The connection pill turns amber and counts what waits to send. Saved sales show “Waiting to send”.', keep: ['Each saved sale keeps its original ID, time, owner, station and voucher.'] } });
  P.def('pos-delayed-dup', { app: 'pos', group: G.saved, title: 'Saved sale matches', state: 'dialog', render: T(c => (c.wide ? tabletWorkspace(c) : phoneHome(c)) + U.dialog({ icon: 'content_copy', tone: 'wait', title: 'Saved sale may be a duplicate', body: 'Saved sale #L-2B6E0D14 (' + M(580) + ', 10:31) matches #EKCCJ-1523 recorded at 10:30. Send it only if it is a separate purchase.', actions: U.btn('Keep the recorded sale', { block: true, back: true }) + U.btn('Send it anyway', { kind: 'outline', block: true, back: true }) })) });
  P.def('pos-rejected-snack', { app: 'pos', group: G.saved, title: 'Saved sale rejected', state: 'snackbar', render: T(c => (c.wide ? tabletWorkspace(c) : phoneHome(c)) + U.snack('Sale #L-7F3A91C2 was rejected and will not retry. Reason: price changed at the station.', U.btn('OK', { kind: 'text', back: true }))) });
  P.def('pos-former-station', { app: 'pos', group: G.saved, title: 'From previous station', state: 'blocked', render: T(c => sub(c, 'Saved sales', '1 needs head office') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="card"><div class="row-between"><b class="num">#L-91C0AA37</b>' + U.badge('wait', 'From previous station') + '</div><div class="t-sub" style="margin-top:4px">Cylinder refill · ' + M(290) + ' · 12 Dec 2026, 16:10</div><div style="margin-top:12px">' + U.banner('wait', 'support_agent', 'Saved on this device. Ask head office to review this sale from your previous station before it can be recorded.') + '</div></div></div></div>') });

  // ---------- HISTORY ----------
  const HIST = [['Today, 18 Dec 2026', [['EKCCJ-1527', '10:42', 'Cylinder · 2 × 14.5 kg', 560.80], ['EKCCJ-1526', '10:12', 'Accessories', 95], ['EKCCJ-1525', '09:54', 'Cylinder · 12.5 kg', 250]]], ['Yesterday, 17 Dec 2026', [['EKCCJ-1511', '16:22', 'Cylinder · 6 kg', 120], ['EKCCJ-1508', '15:03', 'Fill vehicle · 18.2 kg', 364]]]];
  P.def('pos-history', {
    app: 'pos', group: G.hist, title: 'Sales history', render: T(c => {
      const list = HIST.map(g => '<div class="t-kicker" style="margin:8px 0">' + g[0] + '</div><div class="card flush list">' + g[1].map(r => '<div class="li" data-go="pos-sale-sheet"><div class="main"><div class="t-body num">#' + r[0] + '</div><div class="t-sub">' + r[1] + ' · ' + r[2] + '</div></div><div class="end"><b class="t-money">' + M(r[3]) + '</b>' + U.badge('ok', 'Completed', false) + '</div></div>').join('') + '</div>').join('');
      const head = '<div class="row wrap" style="gap:8px">' + ['Today', 'Yesterday', 'This week'].map((x, i) => '<button class="btn ' + (i === 0 ? 'primary' : 'outline') + '" style="min-height:40px;box-shadow:none">' + x + '</button>').join('') + '</div><div class="hero"><div class="row-between"><div><div class="t-kicker">Your sales today</div><div class="t-hero" style="margin-top:4px">' + M(905.80) + '</div></div><div style="text-align:right"><div class="t-sub">3 sales</div><div class="t-sub">43.5 kg gas</div></div></div></div>';
      if (c.wide) return topMain(c, 'pos-history') + '<div class="panes"><div class="pane-main"><div class="app-body"><div class="stack" style="padding:24px;max-width:760px">' + head + list + '</div></div></div><aside class="pane-aside" style="width:460px"><div class="app-body"><div style="padding:20px">' + saleDetail(c) + '</div></div></aside></div>';
      return topMain(c, 'pos-history') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="t-title">Sales history</div>' + head + list + '</div></div>' + bottomNav(c, 'pos-history');
    }), notes: { what: 'Your recorded sales, grouped by day. Tablet shows the selected sale beside the list.', changed: ['Quick day filters and a day total.'], keep: ['Only the signed-in user’s confirmed sales.'] }
  });
  function saleDetail(c, adjust) {
    return '<div class="row-between"><div><div class="t-kicker kicker-brand">Sale #EKCCJ-1527</div><div class="t-head">Today, 10:42</div></div>' + U.badge('ok', 'Completed') + '</div>' +
      '<div class="card" style="margin-top:12px"><table class="tbl"><thead><tr><th>Item</th><th class="r">Qty (kg)</th><th class="r">Price/kg</th><th class="r">Total</th></tr></thead><tbody><tr><td>14.5 kg</td><td class="r">14.5x2</td><td class="r">20.00</td><td class="r">580.00</td></tr></tbody></table><hr class="divider">' + U.kv('Voucher', '−' + M(19.20), 'minus') + U.kv('Amount', M(560.80), 'total') + '</div>' +
      '<div class="card" style="margin-top:12px">' + U.kv('Customer', CUST.name) + U.kv('Phone', CUST.phone) + U.kv('Payment', 'Cash') + '</div>' +
      '<div class="stack" style="margin-top:12px">' + U.btn('View receipt', { kind: 'outline', block: true, icon: 'receipt_long', go: 'pos-receipt' }) + (adjust ? '' : U.btn('Request an adjustment', { kind: 'text', block: true, icon: 'edit_note', go: 'pos-adjust' })) + '</div>';
  }
  P.def('pos-sale-sheet', { app: 'pos', group: G.hist, title: 'Sale details', state: 'sheet', render: T(c => c.wide ? P.screens['pos-history'].render(c) : P.screens['pos-history'].render(c) + U.sheet(saleDetail(c))) });
  P.def('pos-history-empty', { app: 'pos', group: G.hist, title: 'Sales history', state: 'empty', render: T(c => topMain(c, 'pos-history') + '<div class="app-body">' + U.empty('receipt_long', 'No sales yet', 'Your recorded sales will appear here.', U.btn('Refresh', { kind: 'outline', icon: 'refresh' })) + '</div>' + bottomNav(c, 'pos-history')) });
  P.def('pos-history-error', { app: 'pos', group: G.hist, title: 'Sales history', state: 'error', render: T(c => topMain(c, 'pos-history') + '<div class="app-body">' + U.empty('wifi_off', 'Could not load sales', 'Connect to the internet and try again.', U.btn('Try again', { kind: 'primary', icon: 'refresh', go: 'pos-history', replace: true })) + '</div>' + bottomNav(c, 'pos-history')) });
  P.def('pos-adjust', {
    app: 'pos', group: G.hist, title: 'Request an adjustment', render: T(c => sub(c, 'Request an adjustment', 'Sale #EKCCJ-1527 · ' + M(560.80)) + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + U.banner('info', 'info', 'The request stays pending until a POS admin approves it.') +
      '<div class="field"><label>Type</label><div class="seg">' + ['Void', 'Refund', 'Correction'].map((t, i) => '<button class="choice pay' + (i === 2 ? ' on' : '') + '" role="radio"><span class="big" style="font-size:calc(16px * var(--fs))">' + t + '</span></button>').join('') + '</div></div>' +
      U.field({ label: '14.5 kg cylinders: filled weight', value: '14.2', unit: 'kg', mode: 'decimal', help: 'Changing filled weight recalculates the amount at the original rate. Enter an amount to override it.' }) + U.field({ label: 'Correct amount', opt: true, lead: 'GHS', ph: '0.00', mode: 'decimal' }) + U.field({ label: 'Payment', select: ['Keep current payment method', 'Cash', 'Mobile Money', 'Card', 'Bank Transfer', 'Cheque'], value: 'Keep current payment method' }) +
      U.field({ label: 'Reason', textarea: true, value: 'Customer cylinder was 14.2 kg after re-weighing.', }) + U.field({ label: 'Supervisor code', opt: true, ph: 'Code' }) + '</div></div><div class="actionbar">' + U.commit('Submit request', 'Correction', { go: 'pos-adjust-sent', icon: 'send' }) + '</div>')
  });
  P.def('pos-adjust-sent', { app: 'pos', group: G.hist, title: 'Request an adjustment', state: 'pending', render: T(c => c.wide ? P.screens['pos-history'].render(c) : P.screens['pos-history'].render(c) + U.sheet(U.banner('wait', 'hourglass_top', '<b>Request pending approval.</b> Your correction request has been sent.') + '<div style="margin-top:12px">' + saleDetail(c, true) + '</div>')) });

  // ---------- SHIFT ----------
  P.def('pos-shift-gate', { app: 'pos', group: G.shift, title: 'Checking your shift', state: 'loading', render: T(c => topMain(c, 'pos-shift') + '<div class="app-body"><div class="empty" style="padding-top:120px"><span class="spinner dark" style="width:40px;height:40px;border-width:4px"></span><div class="t-head">Checking your shift…</div></div></div>' + bottomNav(c, 'pos-shift')) });
  P.def('pos-shift-start', {
    app: 'pos', group: G.shift, title: 'Start shift', render: T(c => {
      const form = '<div class="card"><div class="card-head"><span class="t-kicker">Previous shift ended 06:00</span>' + U.badge('ok', 'No variance flagged') + '</div><div class="grid-2">' + U.kv('Dispensed', '1,842.50 L') + U.kv('Tank drawdown', '996.40 kg') + '</div>' + U.kv('Variance', '4.1 kg') + '</div>' +
        '<div class="field"><label>Shift</label><div class="seg">' + ['Morning', 'Afternoon', 'Night'].map((t, i) => '<button class="choice pay' + (i === 0 ? ' on' : '') + '"><span class="big" style="font-size:calc(16px * var(--fs))">' + t + '</span><span class="small">' + ['06:00–11:59', '12:00–17:59', '18:00–05:59'][i] + '</span></button>').join('') + '</div></div>' +
        '<div class="' + (c.w >= 620 ? 'grid-2' : 'stack-lg') + '">' + U.field({ label: 'Opening dispenser meter', value: '482,113.60', unit: 'L', mode: 'decimal' }) + U.field({ label: 'Opening density', opt: true, value: '0.5412', unit: 'kg/L', mode: 'decimal', help: 'Allowed: 0.5000 to 0.5900 kg/L.' }) + U.field({ label: 'Opening tank rotor', value: '62.5', unit: '%', mode: 'decimal' }) + U.field({ label: 'Opening tank weight', opt: true, ph: '0.00', unit: 'kg', mode: 'decimal' }) + '</div>' + U.field({ label: 'Notes', opt: true, textarea: true, ph: 'Anything the next person should know' });
      return sub(c, 'Start shift', STATION + ' · Signed in as ' + USER, U.btn('Sign out', { kind: 'text', go: 'pos-signout', style: 'color:#8EC5FF' })) + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + U.banner('info', 'info', 'Record the opening readings before the first sale.') + form + '</div></div><div class="actionbar">' + U.commit('Start shift', 'Morning · 18 Dec 2026', { go: 'pos-shift', icon: 'play_arrow' }) + '</div>';
    }), notes: { what: 'Opening readings come before the first sale. Units sit inside each field.', changed: ['Shift choice shows its hours.', 'Two-column readings from 620 dp.'], keep: ['Morning, Afternoon, Night preselected by Accra time.', 'Density and tank weight are optional. Missing density is never zero variance.'] }
  });
  P.def('pos-shift-start-error', { app: 'pos', group: G.shift, title: 'Start shift', state: 'validation', render: T(c => P.screens['pos-shift-start'].render(c).replace('value="0.5412"', 'value="0.62"').replace('Allowed: 0.5000 to 0.5900 kg/L.</div>', 'Allowed: 0.5000 to 0.5900 kg/L.</div>').replace('<div class="box"><span class="unit"></span>', '').replace(/(<label>Opening density[\s\S]*?<div class="box)/, '$1 error').replace('Allowed: 0.5000 to 0.5900 kg/L.</div>', 'Allowed: 0.5000 to 0.5900 kg/L.</div><div class="err" role="alert">' + ic('error') + '<span>Enter a density between 0.5000 and 0.5900 kg/L.</span></div>')), notes: { what: 'The error sits under the field it is about. Today only the first error shows, in a card at the top.' } });
  P.def('pos-shift', {
    app: 'pos', group: G.shift, title: 'Current shift', render: T(c => {
      const status = c.off ? U.banner('wait', 'cloud_off', '<b>Shift is active on this device.</b> Opening readings are saved and waiting to sync.') : U.banner('ok', 'check_circle', '<b>Shift is active.</b> Opening readings are synced.');
      const open = '<div class="card"><div class="t-kicker" style="margin-bottom:6px">Opening readings · 06:02</div>' + U.kv('Dispenser meter', '482,113.60 L') + U.kv('Density', '0.5412') + U.kv('Tank rotor', '62.5 %') + U.kv('Tank weight', '—') + '</div>';
      const end = '<div class="card stack-lg"><div><div class="t-head">End shift</div><div class="t-sub">Record the closing meter and tank gauge. Density and tank weight are optional.</div></div><div class="' + (c.w >= 620 ? 'grid-2' : 'stack-lg') + '">' + U.field({ label: 'Closing dispenser meter', value: '483,960.10', unit: 'L', mode: 'decimal' }) + U.field({ label: 'Closing density', opt: true, ph: '0.0000', unit: 'kg/L' }) + U.field({ label: 'Closing tank rotor', value: '41.0', unit: '%' }) + U.field({ label: 'Closing tank weight', opt: true, ph: '0.00', unit: 'kg' }) + '</div>' + U.field({ label: 'Notes', opt: true, textarea: true, ph: 'Handover notes' }) + U.btn('End shift', { kind: 'danger', block: true, icon: 'stop_circle', go: 'pos-shift-end-confirm' }) + '</div>';
      const head = '<div class="hero"><div class="row-between"><div><div class="t-kicker">Morning shift · 18 Dec 2026</div><div class="t-title" style="margin-top:4px">Open since 06:02</div><div class="t-sub" style="margin-top:2px">Running for 4 h 40 min</div></div>' + U.badge('ok', 'Active') + '</div><div class="grid-2" style="margin-top:14px"><div><div class="t-sub">Sales so far</div><div class="t-head num">14 · ' + M(4210.80) + '</div></div><div><div class="t-sub">Gas sold</div><div class="t-head num">201.4 kg</div></div></div></div>';
      if (c.wide) return topMain(c, 'pos-shift') + '<div class="app-body"><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:20px;padding:24px">' + '<div class="stack">' + head + status + open + '</div>' + end + '</div></div>';
      return topMain(c, 'pos-shift') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + head + status + open + end + '</div></div>' + bottomNav(c, 'pos-shift');
    }), notes: { what: 'Shift status, opening readings and the end-shift form in one place.', changed: ['New confirmation before ending the shift, with the closing figures.', 'Shift status and sales so far in the dark card.'], try: ['Tap End shift.', 'Switch Network to Offline.'], keep: ['Closing meter cannot be lower than the opening meter.', 'Signing out never ends a shift.', 'Back stays blocked while closing readings are unsynced.'] }
  });
  P.def('pos-shift-end-confirm', { app: 'pos', group: G.shift, title: 'End shift?', state: 'dialog', render: T(c => P.screens['pos-shift'].render(c) + U.dialog({ icon: 'stop_circle', tone: 'bad', title: 'End the morning shift?', body: 'Check the closing readings. You can’t edit them after you end the shift.', extra: '<div class="card" style="margin-top:14px">' + U.kv('Closing meter', '483,960.10 L') + U.kv('Dispensed', '1,846.50 L') + U.kv('Closing rotor', '41.0 %') + U.kv('Density', 'Not recorded') + '</div>', actions: U.btn('End shift', { kind: 'danger', block: true, go: 'pos-shift-ended' }) + U.btn('Keep editing', { kind: 'outline', block: true, back: true }) })), notes: { what: 'New. Today the shift ends with no confirmation and no summary.' } });
  P.def('pos-shift-ended', { app: 'pos', group: G.shift, title: 'Shift ended', state: 'pending sync', render: T(c => topMain(c, 'pos-shift') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="hero glow-green"><div class="t-kicker">Morning shift ended · 13:58</div><div class="t-title" style="margin-top:4px">Closing readings saved</div><div class="t-sub" style="margin-top:6px">' + (c.off ? 'Saved on this device. Stay signed in to sync, or sign in again with this account later.' : 'Synced with the server. The next person can sign in and start their shift.') + '</div></div><div class="card">' + U.kv('Dispensed', '1,846.50 L') + U.kv('Tank drawdown', '1,004.30 kg') + U.kv('Variance', 'Needs density and tank weight') + '</div>' + (c.off ? U.banner('wait', 'cloud_off', 'Back is blocked until the closing readings sync.') : U.btn('Sign out', { kind: 'outline', block: true, go: 'pos-login' })) + '</div></div>' + bottomNav(c, 'pos-shift')) });
  P.def('pos-shift-none', { app: 'pos', group: G.shift, title: 'No active shift', state: 'empty', render: T(c => topMain(c, 'pos-shift') + '<div class="app-body">' + U.empty('schedule', 'No active shift', 'Start a shift before recording sales.', U.btn('Start shift', { kind: 'primary', icon: 'play_arrow', go: 'pos-shift-start' })) + '</div>' + bottomNav(c, 'pos-shift')), notes: { changed: ['Adds a Start shift button. Today this screen only offers Refresh.'] } });
  P.def('pos-signout', { app: 'pos', group: G.shift, title: 'Sign out with open shift', state: 'dialog', render: T(c => P.screens['pos-more'].render(c) + U.dialog({ icon: 'logout', tone: 'wait', title: 'Your shift is still open', body: 'Signing out does not end this shift. Enter and sync closing readings in Current shift before you hand over this phone.', actions: U.btn('Review current shift', { block: true, go: 'pos-shift' }) + U.btn('Sign out', { kind: 'outline', block: true, go: 'pos-login' }) + U.btn('Stay signed in', { kind: 'text', block: true, back: true }) })) });

  // ---------- SUPERVISOR REPORTS ----------
  const REPORTS = [['DSR-00176', '18 Dec 2026', 'Draft', 'info', 'Report 1 of 1 · 06:00–now', 8420.50], ['DSR-00174', '16 Dec 2026', 'Returned', 'bad', '06:00–24:00', 11240], ['DSR-00175', '17 Dec 2026', 'Awaiting review', 'wait', '06:00–24:00', 9870.25], ['DSR-00172', '15 Dec 2026', 'Approved', 'ok', '06:00–24:00', 10115]];
  P.def('pos-sup-home', {
    app: 'pos', group: G.rep, title: 'Reports hub', roleHome: true, render: T(c => {
      const tile = (icon, title, sub, badge, go) => '<button class="card" style="text-align:left;cursor:pointer;font:inherit;color:inherit;display:flex;gap:14px;align-items:center" data-go="' + go + '"><span style="width:48px;height:48px;border-radius:12px;background:var(--info-bg);color:var(--info);display:grid;place-items:center;flex:none">' + ic(icon) + '</span><span class="grow"><span class="t-body" style="display:block;font-weight:700">' + title + '</span><span class="t-sub">' + sub + '</span></span>' + (badge || '') + ic('chevron_right') + '</button>';
      const body = U.banner('bad', 'assignment_return', '<b>Report for 16 Dec was returned.</b> Cash banked does not match the till. Correct it and resubmit.', U.btn('Review and correct', { kind: 'outline', go: 'pos-report-rejected' })) +
        '<div class="hero"><div class="row-between"><div><div class="t-kicker">Today · ' + STATION + '</div><div class="t-hero" style="margin-top:4px">' + M(8420.50) + '</div><div class="t-sub">Gas sales so far · 421.0 kg</div></div>' + U.badge('info', 'Report opens 18:00') + '</div></div>' +
        '<div class="' + (c.medium ? 'grid-2-md' : 'stack') + '">' + tile('summarize', 'Daily reports', '1 draft · 1 returned', U.badge('bad', '1 returned', false), 'pos-reports') + tile('fact_check', 'Shift reviews', 'Flagged readings', U.badge('wait', '2 to review', false), 'pos-reviews') + tile('local_shipping', 'Top-ups', '1 pending delivery', U.badge('info', '1 pending', false), 'pos-topups') + tile('speed', 'Daily readings', 'Sales and variance by day', '', 'pos-readings') + '</div>';
      return topMain(c, 'pos-sup-home') + '<div class="app-body"><div class="stack' + (c.wide ? '' : c.medium ? ' readable' : '') + '" style="padding:' + (c.wide ? '24px;max-width:1000px' : '16px') + '"><div class="t-title">Reports</div>' + body + '</div></div>' + bottomNav(c, 'pos-sup-home');
    }), notes: { what: 'Supervisor work in one place. Returned reports come first.', roles: 'Supervisor and supervisor assistant. Head office approves reports outside the app.', try: ['Switch POS role to Cashier: Reports disappears.', 'Tap Daily reports.'] }
  });
  P.def('pos-reports', {
    app: 'pos', group: G.rep, title: 'Daily reports', render: T(c => {
      const list = '<div class="card flush list">' + REPORTS.map(r => '<div class="li" data-go="' + (r[2] === 'Returned' ? 'pos-report-rejected' : r[2] === 'Approved' ? 'pos-report-approved' : 'pos-report') + '"><span class="lead">' + ic('summarize') + '</span><div class="main"><div class="t-body">' + r[1] + '</div><div class="t-sub num">' + r[0] + ' · ' + r[4] + '</div></div><div class="end">' + U.badge(r[3], r[2]) + '<span class="t-sub num">Sold ' + M(r[5]) + '</span></div></div>').join('') + '</div>';
      return sub(c, 'Daily reports', STATION, c.off ? '' : '<button class="icon-btn" data-go="pos-report" aria-label="Create daily report">' + ic('add') + '</button>') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + (c.off ? U.banner('wait', 'cloud_off', 'You are offline. Saved reports open read-only.') : '') + list + '</div></div>';
    })
  });
  function reportTabs(on) { return '<div class="tabs">' + ['Summary', 'Credit', 'Accessories', 'Swap & Go'].map(t => '<button class="' + (t === on ? 'on' : '') + '" data-go="' + { Summary: 'pos-report', Credit: 'pos-report-credit', Accessories: 'pos-report-acc', 'Swap & Go': 'pos-report-swap' }[t] + '" data-replace>' + t + '</button>').join('') + '</div>'; }
  function reportTotals() {
    return '<div class="hero"><div class="t-kicker">Payment check</div><div class="t-title" style="margin-top:4px">' + M(25.50) + ' short</div><div class="t-sub">Accounted ' + M(8395.00) + ' of ' + M(8420.50) + ' sold</div></div><div class="card">' + U.kv('Gas sales today', M(8420.50)) + U.kv('Sales to date', M(186240.75)) + U.kv('Sold', '64.2 %') + U.kv('Remaining', '35.8 %') + U.kv('Accessories', M(310.00)) + U.kv('Swap & Go', M(0)) + U.kv('Credit', M(1200.00)) + U.kv('Report difference', '−' + M(25.50), 'total') + '</div>';
  }
  function reportHead(c, status, kind) { return '<div style="padding:14px 16px;background:var(--card);border-bottom:1px solid var(--line)"><div class="row-between"><div><div class="t-head">18 Dec 2026 · DSR-00176</div><div class="t-sub">Report 1 of 1 · 06:00–now · Figures as of 17:52</div></div>' + U.badge(kind, status) + '</div></div>'; }
  function reportShell(c, tab, form, status, kind, foot) {
    if (c.wide && tab === 'Summary') return sub(c, 'Daily sales report', STATION) + reportHead(c, status, kind) + reportTabs(tab) + '<div class="app-body"><div style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:20px;padding:20px 24px"><div class="stack-lg">' + form + '</div><div class="stack">' + reportTotals() + '</div></div></div>' + foot;
    return sub(c, 'Daily sales report', STATION) + reportHead(c, status, kind) + reportTabs(tab) + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + form + (tab === 'Summary' && !c.wide ? reportTotals() : '') + '</div></div>' + foot;
  }
  const reportFoot = (c, ro) => ro ? '' : '<div class="actionbar"><div class="row-between"><span class="t-sub">' + ic('check', 'xs') + ' Draft saved 17:52</span></div><div class="grid-2">' + U.btn('Save draft', { kind: 'outline', act: 'toastPos', arg: 'Draft saved.' }) + U.btn('Submit to head office', { go: 'pos-report-submit', disabled: c.off }) + '</div></div>';
  function summaryForm(c, ro) {
    const R = ro ? { readonly: true } : {};
    return '<div class="card"><div class="t-kicker" style="margin-bottom:8px">Recorded in POS</div><div class="grid-2">' + U.kv('Cash', M(5120.00)) + U.kv('Mobile Money', M(2440.50)) + U.kv('Card', M(860.00)) + U.kv('Credit (not banked)', M(1200.00)) + '</div></div>' +
      '<div class="t-head">Banking</div><div class="' + (c.w >= 620 ? 'grid-2' : 'stack-lg') + '">' + U.field(Object.assign({ label: 'Cash banked', lead: 'GHS', value: '5,094.50', help: '<span style="color:var(--wait);font-weight:650">GHS 25.50 short</span>' }, R)) + U.field(Object.assign({ label: 'MoMo banked', lead: 'GHS', value: '2,440.50', help: '<span style="color:var(--ok);font-weight:650">Matches</span>' }, R)) + U.field(Object.assign({ label: 'Card banked', lead: 'GHS', value: '860.00', help: '<span style="color:var(--ok);font-weight:650">Matches</span>' }, R)) + '</div>' +
      '<div class="field"><label>Waiting for a load?</label><div class="seg" style="max-width:320px"><button class="choice pay"><span class="big" style="font-size:calc(16px * var(--fs))">Yes</span></button><button class="choice pay on"><span class="big" style="font-size:calc(16px * var(--fs))">No</span></button></div></div>' +
      U.field(Object.assign({ label: 'Notes', textarea: true, value: 'Cash short by GHS 25.50: change given from the till for sale #EKCCJ-1519.', help: 'Explain any sales or payment difference.' }, R)) +
      '<div class="card"><div class="t-kicker" style="margin-bottom:8px">Invoices</div><div class="chips"><span class="code-chip">#INV-8812 · 1,000.00 kg</span><span class="code-chip">#INV-8820 · 500.00 kg</span></div><div class="t-sub" style="margin-top:8px">Total loaded 1,500.00 kg · Expected ' + M(30000) + '</div></div>';
  }
  P.def('pos-report', { app: 'pos', group: G.rep, title: 'Daily report: summary', state: 'draft', render: T(c => reportShell(c, 'Summary', summaryForm(c), 'Draft', 'info', reportFoot(c))), notes: { what: 'Banking against recorded payments, with the difference always visible.', changed: ['Each banking field says “matches” or how much is short.', 'Tablet: form and report totals side by side.'], try: ['Tap the tabs.', 'Tap Submit to head office.', 'Switch Network to Offline.'], keep: ['Banking fields start blank and are required to submit.', 'A difference needs a note.', 'Today’s report opens at 18:00 Accra time.'] } });
  P.def('pos-report-credit', { app: 'pos', group: G.rep, title: 'Daily report: credit', state: 'draft', render: T(c => reportShell(c, 'Credit', '<div class="card stack-lg"><div class="row-between"><span class="t-head">Credit entry 1</span>' + U.btn('Remove', { kind: 'text', icon: 'delete', style: 'color:var(--bad)' }) + '</div>' + U.field({ label: 'Customer name', value: 'Tema Gas Distributors' }) + '<div class="grid-2">' + U.field({ label: 'Cylinder type', select: ['14.5 kg', '12.5 kg', '6 kg'], value: '14.5 kg' }) + U.field({ label: 'Quantity', value: '4' }) + '</div><div class="grid-2">' + U.field({ label: 'Amount', lead: 'GHS', value: '1,200.00' }) + U.field({ label: 'Due date', value: '31 Dec 2026', trail: ic('event') }) + '</div></div>' + U.btn('Add credit entry', { kind: 'tonal', block: true, icon: 'add' }), 'Draft', 'info', reportFoot(c))) });
  P.def('pos-report-acc', { app: 'pos', group: G.rep, title: 'Daily report: accessories', state: 'draft', render: T(c => reportShell(c, 'Accessories', '<div class="card flush list">' + [['Low-pressure regulator', '2', '85.00', 'Matches POS', 'ok'], ['Gas hose, 1.5 m', '4', '35.00', 'Difference: +GHS 35.00', 'wait']].map(r => '<div style="padding:14px 16px" class="stack"><div class="row-between"><span class="t-body" style="font-weight:700">' + r[0] + '</span>' + U.badge(r[4], r[3]) + '</div><div class="grid-2">' + U.field({ label: 'Quantity', value: r[1] }) + U.field({ label: 'Unit price', lead: 'GHS', value: r[2] }) + '</div><div class="t-sub">POS: ' + (r[4] === 'ok' ? r[1] : '3') + ' × GHS ' + r[2] + '</div></div>').join('') + '</div>' + U.btn('Add item', { kind: 'tonal', block: true, icon: 'add' }), 'Draft', 'info', reportFoot(c))) });
  P.def('pos-report-swap', { app: 'pos', group: G.rep, title: 'Daily report: Swap & Go', state: 'draft', render: T(c => reportShell(c, 'Swap & Go', '<div class="card stack-lg"><div class="field"><label>Cylinder size</label><div class="seg">' + ['6 kg', '12.5 kg', '14.5 kg'].map((s, i) => '<button class="choice pay' + (i === 2 ? ' on' : '') + '"><span class="big" style="font-size:calc(16px * var(--fs))">' + s + '</span></button>').join('') + '</div></div><div class="grid-2">' + U.field({ label: 'Swap quantity', value: '3' }) + U.field({ label: 'Swap amount', lead: 'GHS', value: '870.00' }) + U.field({ label: 'Outright quantity', value: '1' }) + U.field({ label: 'Outright amount', lead: 'GHS', value: '650.00' }) + '</div></div>' + U.btn('Add Swap & Go entry', { kind: 'tonal', block: true, icon: 'add' }), 'Draft', 'info', reportFoot(c))) });
  P.def('pos-report-submit', { app: 'pos', group: G.rep, title: 'Submit report?', state: 'dialog', render: T(c => P.screens['pos-report'].render(c) + U.dialog({ icon: 'send', title: 'Submit to head office?', body: 'Check the saved figures. You can’t edit a submitted report.', extra: '<div class="card" style="margin-top:14px">' + U.kv('Gas sales', M(8420.50)) + U.kv('Banked', M(8395.00)) + U.kv('Difference', '−' + M(25.50)) + U.kv('Waiting for a load', 'No') + '</div>', actions: U.btn('Submit to head office', { block: true, go: 'pos-report-sent' }) + U.btn('Go back', { kind: 'outline', block: true, back: true }) })) });
  P.def('pos-report-sent', { app: 'pos', group: G.rep, title: 'Report submitted', state: 'awaiting review', render: T(c => reportShell(c, 'Summary', U.banner('ok', 'check_circle', '<b>Submitted to head office.</b> Awaiting review. The report is read-only now.') + summaryForm(c, true), 'Awaiting review', 'wait', '')) });
  P.def('pos-report-rejected', { app: 'pos', group: G.rep, title: 'Returned report', state: 'rejected', render: T(c => reportShell(c, 'Summary', U.banner('bad', 'assignment_return', '<b>Returned: cash banked does not match the till.</b><br>Returned by Abena Osei · 17 Dec 2026, 09:14. Correct the report, then resubmit it.') + summaryForm(c), 'Returned', 'bad', '<div class="actionbar"><div class="grid-2">' + U.btn('Save changes', { kind: 'outline' }) + U.btn('Resubmit to head office', { go: 'pos-report-submit' }) + '</div></div>').replace('18 Dec 2026 · DSR-00176', '16 Dec 2026 · DSR-00174')) });
  P.def('pos-report-approved', { app: 'pos', group: G.rep, title: 'Approved report', state: 'approved', render: T(c => reportShell(c, 'Summary', U.banner('ok', 'verified', '<b>Approved by Abena Osei</b> · 16 Dec 2026, 10:02') + summaryForm(c, true), 'Approved', 'ok', '').replace('18 Dec 2026 · DSR-00176', '15 Dec 2026 · DSR-00172')) });
  P.def('pos-report-closed', { app: 'pos', group: G.rep, title: 'Daily report', state: 'opens at 18:00', render: T(c => sub(c, 'Daily sales report', STATION) + '<div class="app-body">' + U.empty('schedule', 'Today’s report opens at 6 pm', 'You can prepare the 18 Dec report from 18:00 Accra time. Earlier reports are in the list.', U.btn('Back to reports', { kind: 'outline', back: true })) + '</div>') });

  const READ = [['18 Dec 2026', 'Clear', 'ok', 2, '421.0', '0.8'], ['17 Dec 2026', 'Flagged', 'wait', 3, '612.4', '2.6'], ['16 Dec 2026', 'Clear', 'ok', 3, '588.9', '1.1'], ['15 Dec 2026', 'Not available', 'neutral', 2, '540.2', '—']];
  function readingDetail() {
    return '<div class="row-between"><div><div class="t-head">17 Dec 2026</div><div class="t-sub">3 shifts · 1 pending review</div></div>' + U.badge('wait', 'Flagged') + '</div>' +
      '<div class="hero glow-orange" style="margin-top:12px"><div class="t-kicker">Variance</div><div class="t-hero" style="margin-top:4px">2.6 %</div><div class="t-sub">Above the 2% review line</div></div>' +
      '<div class="card" style="margin-top:12px"><div class="t-kicker" style="margin-bottom:6px">Reconciliation</div>' + U.kv('Actual sales', '612.4 kg') + U.kv('Dispensed', '1,164.20 L') + U.kv('Dispensed weight', '628.3 kg') + '</div>' +
      '<div class="card" style="margin-top:12px"><div class="t-kicker" style="margin-bottom:6px">Dispenser</div>' + U.kv('Opening meter', '480,949.40 L') + U.kv('Closing meter', '482,113.60 L') + U.kv('Opening density', '0.5398') + U.kv('Closing density', 'Not recorded') + '</div>' +
      '<div class="card" style="margin-top:12px"><div class="t-kicker" style="margin-bottom:6px">Tank</div>' + U.kv('Opening rotor', '78.0 %') + U.kv('Closing rotor', '62.5 %') + U.kv('Gauge drawdown', '15.5 pp') + U.kv('Tank drawdown', '640.1 kg') + '</div>';
  }
  P.def('pos-readings', {
    app: 'pos', group: G.rep, title: 'Daily readings', render: T(c => {
      const list = '<div class="row-between"><span class="t-sub">Sales and variance by day</span><label class="row" style="gap:8px"><span class="t-sub" style="color:var(--ink);font-weight:650">Over 2% only</span><button class="switch" aria-label="Over 2% variance"></button></label></div><div class="card flush list">' + READ.map(r => '<div class="li" data-go="pos-reading-detail" style="min-height:88px"><div class="main"><div class="row-between"><span class="t-body">' + r[0] + '</span>' + U.badge(r[2], r[1]) + '</div><div class="t-sub num" style="margin-top:4px">' + r[3] + ' shifts · ' + r[4] + ' kg sold · variance ' + r[5] + (r[5] === '—' ? '' : ' %') + '</div></div></div>').join('') + '</div>' + U.btn('Load more days', { kind: 'outline', block: true });
      if (c.wide) return sub(c, 'Daily readings', STATION) + '<div class="panes"><div class="pane-main" style="max-width:520px;border-right:1px solid var(--line)"><div class="app-body"><div class="stack" style="padding:20px">' + list + '</div></div></div><div class="pane-main"><div class="app-body"><div style="padding:20px 24px">' + readingDetail() + '</div></div></div></div>';
      return sub(c, 'Daily readings', STATION) + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + list + '</div></div>';
    }), notes: { keep: ['Missing density shows “Not recorded”, never zero variance.', 'Variance is not rounded.'] }
  });
  P.def('pos-reading-detail', { app: 'pos', group: G.rep, title: 'Daily reading detail', render: T(c => c.wide ? P.screens['pos-readings'].render(c) : sub(c, '17 Dec 2026', 'Daily reading') + '<div class="app-body"><div class="' + (c.medium ? 'readable' : '') + '" style="padding:16px">' + readingDetail() + '</div></div>') });

  function reviewDetail(c) {
    return '<div class="row-between"><div><div class="t-head">Afternoon shift · 17 Dec 2026</div><div class="t-sub">Kofi Boateng · attendant</div></div>' + U.badge('wait', 'Pending review') + '</div>' +
      '<div class="card" style="margin-top:12px">' + U.kv('Dispenser', '481,320.10 → 482,113.60 L') + U.kv('Tank gauge', '71.0 → 62.5 %') + U.kv('Density', '0.5398 → Not recorded') + U.kv('Dispensed', '793.50 L') + U.kv('Tank drawdown', '351.2 kg') + U.kv('Variance', '<span style="color:var(--bad)">9.4 kg</span>') + U.kv('Attendant notes', 'Pump 2 paused 20 min for a leak check.') + '</div>' +
      '<div class="stack" style="margin-top:12px">' + U.field({ label: 'Review note', textarea: true, ph: 'Explain what you checked and why the reading is accepted.', value: 'Checked pump 2 log. Leak test used 9 kg. Accepted.' }) + U.btn('Mark reviewed', { block: true, go: 'pos-review-confirm' }) + '</div>';
  }
  P.def('pos-reviews', {
    app: 'pos', group: G.rep, title: 'Shift reviews', render: T(c => {
      const list = '<div class="card flush list">' + [['17 Dec 2026 · Afternoon', 'Kofi Boateng', 'Pending review', 'wait'], ['16 Dec 2026 · Night', 'Esi Quaye', 'Pending review', 'wait'], ['14 Dec 2026 · Morning', 'Ama Owusu', 'Reviewed', 'ok']].map(r => '<div class="li" data-go="pos-review-detail"><span class="lead" style="color:var(--bad)">' + ic('warning') + '</span><div class="main"><div class="t-body">' + r[0] + '</div><div class="t-sub">' + r[1] + ' · variance</div></div>' + U.badge(r[3], r[2]) + '</div>').join('') + '</div>';
      if (c.wide) return sub(c, 'Shift reviews', '2 to review') + '<div class="panes"><div class="pane-main" style="max-width:480px;border-right:1px solid var(--line)"><div class="app-body"><div style="padding:20px">' + list + '</div></div></div><div class="pane-main"><div class="app-body"><div style="padding:20px 24px">' + reviewDetail(c) + '</div></div></div></div>';
      return sub(c, 'Shift reviews', '2 to review') + '<div class="app-body"><div class="' + (c.medium ? 'readable' : '') + '" style="padding:16px">' + list + '</div></div>';
    }), notes: { keep: ['A supervisor cannot review their own shift.', 'Review note is required.'] }
  });
  P.def('pos-review-detail', { app: 'pos', group: G.rep, title: 'Shift review detail', render: T(c => c.wide ? P.screens['pos-reviews'].render(c) : sub(c, 'Afternoon shift', '17 Dec 2026') + '<div class="app-body"><div class="' + (c.medium ? 'readable' : '') + '" style="padding:16px">' + reviewDetail(c) + '</div></div>') });
  P.def('pos-review-own', { app: 'pos', group: G.rep, title: 'Shift review detail', state: 'own shift', render: T(c => sub(c, 'Morning shift', '14 Dec 2026') + '<div class="app-body"><div class="' + (c.medium ? 'readable' : '') + '" style="padding:16px">' + U.banner('info', 'person', 'This is your shift. Ask another reviewer to check it.') + '</div></div>') });
  P.def('pos-review-confirm', { app: 'pos', group: G.rep, title: 'Mark reviewed?', state: 'dialog', render: T(c => P.screens['pos-review-detail'].render(c) + U.dialog({ icon: 'fact_check', title: 'Mark shift reviewed?', body: 'This records your review for the afternoon shift on 17 Dec 2026.', extra: '<div class="card" style="margin-top:12px"><div class="t-sub">“Checked pump 2 log. Leak test used 9 kg. Accepted.”</div></div>', actions: U.btn('Mark reviewed', { block: true, go: 'pos-reviews', replace: true }) + U.btn('Cancel', { kind: 'outline', block: true, back: true }) })) });
  P.def('pos-topups', { app: 'pos', group: G.rep, title: 'Top-ups', render: T(c => sub(c, 'Top-ups', '1 pending') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="card"><div class="row-between"><div><div class="t-kicker kicker-brand">Pending top-up</div><div class="t-title num">5,000 kg</div></div>' + U.badge('wait', 'Pending') + '</div><hr class="divider">' + U.kv('Date', '18 Dec 2026, 08:15') + U.kv('Invoice', '#INV-8831') + U.btn('Confirm top-up', { block: true, go: 'pos-topup-confirm', style: 'margin-top:12px' }) + '</div></div></div>') });
  P.def('pos-topup-confirm', { app: 'pos', group: G.rep, title: 'Confirm top-up?', state: 'dialog', render: T(c => P.screens['pos-topups'].render(c) + U.dialog({ icon: 'local_shipping', title: 'Confirm top-up?', body: 'This adds 5,000 kg to the reserve. Confirm only after you verify the delivery.', actions: U.btn('Confirm top-up', { block: true, back: true }) + U.btn('Cancel', { kind: 'outline', block: true, back: true }) })) });

  // ---------- ACCOUNT ----------
  P.def('pos-more', {
    app: 'pos', group: G.acct, title: 'Account (More)', render: T(c => topMain(c, 'pos-more') + '<div class="app-body"><div class="stack' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="hero"><div class="row"><span style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#0F2493,#00BAED);display:grid;place-items:center;font-weight:800;font-size:20px">AO</span><div><div class="t-head">' + USER + '</div><div class="t-sub">' + ROLE_NAME[c.role] + ' · ' + STATION + '</div></div></div></div>' +
      '<div class="card flush list">' + [['person', 'My profile', 'pos-profile'], ['key', 'Change password', 'pos-changepw']].concat(c.role !== 'assistant' ? [['schedule', 'Current shift', 'pos-shift'], ['receipt_long', 'Sales history', 'pos-history']] : []).map(x => '<div class="li" data-go="' + x[2] + '"><span class="lead">' + ic(x[0]) + '</span><div class="main"><div class="t-body">' + x[1] + '</div></div>' + ic('chevron_right') + '</div>').join('') + '</div>' +
      U.btn('Sign out', { kind: 'danger-outline', block: true, icon: 'logout', go: c.role === 'assistant' ? 'pos-login' : 'pos-signout' }) + '<div class="t-sub center">Version 1.7.0 (56) · Dev</div></div></div>' + bottomNav(c, 'pos-more'))
  });
  P.def('pos-profile', { app: 'pos', group: G.acct, title: 'My profile', render: T(c => sub(c, 'My profile', '') + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px"><div class="row"><span style="width:80px;height:80px;border-radius:50%;background:linear-gradient(135deg,#0F2493,#00BAED);display:grid;place-items:center;color:#fff;font-weight:800;font-size:28px">AO</span><div class="stack" style="gap:6px"><div class="t-title">' + USER + '</div>' + U.btn('Change photo', { kind: 'outline', icon: 'photo_camera', act: 'toastPos', arg: 'Photo uploaded.' }) + '</div></div><div class="card">' + U.kv('First name', 'Ama') + U.kv('Last name', 'Owusu') + U.kv('Email', 'ama.owusu@anasset.co') + U.kv('Phone', '024 410 8823') + U.kv('Role', ROLE_NAME[c.role]) + U.kv('Station', STATION) + '</div></div></div>'), notes: { changed: ['Role shows the station role, not the dealer ID.'] } });
  P.def('pos-changepw', { app: 'pos', group: G.acct, title: 'Change password', render: T(c => sub(c, 'Change password', '') + '<div class="app-body"><div class="stack-lg' + (c.medium ? ' readable' : '') + '" style="padding:16px">' + U.field({ label: 'Current password', value: '••••••••', trail: ic('visibility') }) + U.field({ label: 'New password', value: '••••••••••', trail: ic('visibility'), help: '✓ At least 8 characters' }) + U.field({ label: 'Confirm new password', value: '•••••••••', trail: ic('visibility'), err: 'The passwords do not match.' }) + '</div></div><div class="actionbar">' + U.commit('Change password', '', { disabled: true, icon: 'check' }) + '</div>'), notes: { changed: ['Errors show in red under the field. Today they show in a green success banner.'] } });

  // ---------- SIGN IN & ACCESS ----------
  function authShell(c, inner) {
    const art = '<div style="position:relative;overflow:hidden;background:var(--chrome);color:var(--chrome-ink);padding:' + (c.medium ? '48px 32px 36px' : '36px 24px 28px') + '"><div style="position:absolute;right:-40px;top:-30px;width:220px;height:180px;border-radius:50%;background:var(--sky);filter:blur(60px);opacity:.28"></div><div class="row" style="gap:12px;position:relative"><span class="brand-chip" style="width:52px;height:52px"><img src="assets/flame.png" alt="" style="height:34px"></span><div><img src="assets/wordmark-white.png" alt="anasset" style="height:24px;display:block"><span class="app-tag" style="display:inline-block;margin-top:6px">POS</span></div></div></div>';
    if (c.wide) return '<div class="panes"><div class="pane-main" style="position:relative;overflow:hidden;background:var(--chrome);justify-content:center;padding:56px"><div style="position:absolute;right:-80px;top:-60px;width:420px;height:320px;border-radius:50%;background:var(--sky);filter:blur(90px);opacity:.22"></div>' + art.replace(/<div style="position:absolute[^>]*><\/div>/, '').replace(/padding:[^"]*"/, 'padding:0;background:transparent"') + '<div class="t-title" style="color:var(--chrome-ink);margin-top:28px;max-width:460px">Sell gas, record shift readings and close the day at ' + STATION + '.</div></div><div class="pane-main" style="justify-content:center"><div style="max-width:440px;width:100%;margin:0 auto;padding:32px">' + inner + '</div></div></div>';
    return '<div class="app-body">' + art + '<div class="' + (c.medium ? 'readable' : '') + '" style="padding:24px">' + inner + '</div></div>';
  }
  const loginInner = (err) => '<div class="t-title">Sign in</div><div class="t-sub" style="margin:6px 0 20px">Use your staff ID, email or phone number.</div><div class="stack-lg">' +
    (err ? U.banner(err[0], err[1], err[2]) : '') + U.field({ label: 'Staff ID, email or phone', value: 'AWD-0217' }) + U.field({ label: 'Password', value: '••••••••••', trail: '<button class="icon-btn" style="width:40px;height:40px" aria-label="Show password">' + ic('visibility') + '</button>' }) +
    U.commit('Sign in', '', { go: 'pos-code', icon: 'login', disabled: err && err[3] }) + U.btn('Forgot password?', { kind: 'text', go: 'pos-forgot', style: 'align-self:center' }) + '</div>';
  P.def('pos-splash', { app: 'pos', group: G.auth, title: 'Opening the app', render: c => '<div style="position:absolute;inset:0;background:var(--chrome);display:grid;place-items:center"><div class="center"><span class="brand-chip" style="width:84px;height:84px;margin:0 auto"><img src="assets/flame.png" alt="" style="height:54px"></span><img src="assets/wordmark-white.png" alt="anasset" style="height:30px;display:block;margin:18px auto 8px"><span class="app-tag">POS</span><div class="spinner" style="margin:40px auto 0"></div></div></div>' });
  P.def('pos-login', { app: 'pos', group: G.auth, title: 'Sign in', render: T(c => authShell(c, loginInner())), notes: { what: 'Sentence-case sign-in on dark navy. Tablet shows the brand panel beside the form.', try: ['Tap Sign in.'] } });
  P.def('pos-login-error', { app: 'pos', group: G.auth, title: 'Sign in', state: 'error', render: T(c => authShell(c, loginInner(['bad', 'error', 'Check your staff ID, email or phone number and password.']))) });
  P.def('pos-login-replaced', { app: 'pos', group: G.auth, title: 'Sign in', state: 'staff ID changed', render: T(c => authShell(c, loginInner(['wait', 'badge', 'Your staff ID has changed. Ask your supervisor for your current ID, or use your email or phone.']))) });
  P.def('pos-login-limit', { app: 'pos', group: G.auth, title: 'Sign in', state: 'rate limited', render: T(c => authShell(c, loginInner(['wait', 'timer', '<b>Too many requests.</b> Try again in 0:48.', true]))) });
  P.def('pos-code', { app: 'pos', group: G.auth, title: 'Verify sign-in', render: T(c => authShell(c, '<button class="btn text" data-back style="padding:0;margin-bottom:8px">' + ic('arrow_back', 'sm') + 'Change details</button><div class="t-title">Enter the code</div><div class="t-sub" style="margin:6px 0 20px">We sent a 6-digit code to a•••@anasset.co and 024 ••• 8823.</div><div class="stack-lg"><div class="otp"><span>3</span><span>0</span><span>9</span><span>1</span><span>7</span><span class="on">5</span></div>' + U.commit('Continue', '', { go: 'pos-home' }) + '<div class="t-sub center">Resend code in 0:42</div></div>')), notes: { keep: ['Resend waits 60 seconds.', 'Too many wrong codes blocks for 15 minutes.'] } });
  P.def('pos-forgot', { app: 'pos', group: G.auth, title: 'Forgot password', render: T(c => authShell(c, '<button class="btn text" data-back style="padding:0;margin-bottom:8px">' + ic('arrow_back', 'sm') + 'Back to sign in</button><div class="t-title">Reset your password</div><div class="t-sub" style="margin:6px 0 20px">Enter your staff ID, email or phone number.</div><div class="stack-lg">' + U.field({ label: 'Staff ID, email or phone', value: 'AWD-0217', focus: true }) + U.commit('Send code', '', { go: 'pos-setpass-reset', icon: 'send' }) + '</div>')) });
  const passInner = (first) => '<div class="t-title">' + (first ? 'Set your password' : 'Set a new password') + '</div><div class="t-sub" style="margin:6px 0 20px">' + (first ? 'Choose your own password before you start.' : 'Your reset code is checked when you save.') + '</div><div class="stack-lg">' + U.field({ label: 'New password', value: '••••••••••' }) + U.field({ label: 'Confirm new password', value: '••••••••••' }) + '<div class="stack" style="gap:6px"><span class="t-sub" style="color:var(--ok);font-weight:650">' + ic('check_circle', 'xs fill') + ' At least 8 characters</span><span class="t-sub" style="color:var(--ok);font-weight:650">' + ic('check_circle', 'xs fill') + ' Passwords match</span></div>' + U.commit(first ? 'Set password' : 'Reset password', '', { go: first ? 'pos-home' : 'pos-reset-done' }) + '</div>';
  P.def('pos-setpass-first', { app: 'pos', group: G.auth, title: 'Set your password', state: 'first sign-in', render: T(c => authShell(c, passInner(true))), notes: { keep: ['Home and saved-sale sync wait until the first password is set.'] } });
  P.def('pos-setpass-reset', { app: 'pos', group: G.auth, title: 'Set a new password', state: 'reset', render: T(c => authShell(c, passInner(false))) });
  P.def('pos-reset-done', { app: 'pos', group: G.auth, title: 'Password saved', state: 'success', render: T(c => authShell(c, '<div class="empty" style="padding:24px 0"><div class="art" style="background:var(--ok-bg);color:var(--ok)">' + ic('check_circle', 'fill') + '</div><div class="t-title">Password saved</div><div class="t-sub">Sign in with your new password.</div></div>' + U.commit('Go to sign in', '', { go: 'pos-login' }))) });
  P.def('pos-access-loading', { app: 'pos', group: G.auth, title: 'Checking station access', state: 'loading', render: T(c => topMain(c, 'pos-home') + '<div class="app-body"><div class="empty" style="padding-top:120px"><span class="spinner dark" style="width:40px;height:40px;border-width:4px"></span><div class="t-head">Checking station access</div><div class="t-sub">Please wait before using POS features.</div></div></div>') });
  P.def('pos-restricted', { app: 'pos', group: G.auth, title: 'Station access required', state: 'blocked', render: T(c => topMain(c, 'pos-home') + '<div class="app-body">' + U.empty('lock', 'Station access required', 'Your station role does not have POS access. Ask your supervisor or an administrator.', '<div class="row" style="margin-top:8px">' + U.btn('Retry', { kind: 'outline', icon: 'refresh' }) + U.btn('Sign out', { kind: 'primary', go: 'pos-login' }) + '</div>') + '</div>'), notes: { changed: ['A missing permission shows this screen with a way out. Today it shows “Checking station access” forever.'] } });
})();
