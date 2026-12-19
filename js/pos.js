/* Anasset POS: simple design prototype (19 Dec 2026). Sample data only.
   One job, one number and one button per screen. */
(function () {
  'use strict';
  const ic = U.ic, M = U.money;

  // ---------- sample data and sale state ----------
  const RATE = 20;
  const STATION = 'Awudome Station', USER = 'Ama Owusu', ROLE_NAME = { cashier: 'Cashier', supervisor: 'Supervisor', assistant: 'Supervisor assistant' };
  const PAY = ['Cash', 'Mobile Money', 'Card', 'Bank transfer', 'Cheque'];
  // Real list: Remote Config `cylinder_capacities` (Dev and Production, 19 Dec 2026). The list can grow without an app update.
  const SIZES = ['3', '6', '12.5', '14.5', '25', '35', '45', '52', '55'];
  const SIZES_MORE = ['5', '9', '15', '19', '37.5', '47.5']; // sample only: shows a longer list
  const MAX_LINES = 10;
  const GHS_PRESETS = [50, 100, 200];
  const TYPES = {
    cyl: { name: 'Fill cylinder', icon: 'propane_tank' },
    veh: { name: 'Fill vehicle', icon: 'local_gas_station' },
    bulk: { name: 'Bulk customer', icon: 'inventory_2' },
    pick: { name: 'Pick-up orders', icon: 'shopping_bag' },
    acc: { name: 'Accessories', icon: 'build' }
  };
  const CUST = { name: 'Kwame Mensah', phone: '024 555 0182', ini: 'KM', voucher: 19.20 };
  const BULK = { name: 'Tema Gas Distributors', phone: '030 221 4410', ini: 'TG' };

  function fresh() {
    return { type: 'cyl', cust: 'sel', lines: [{ size: '14.5', qty: '14.5', count: 2 }], pay: 'Cash', voucher: 'applied', vAmt: 19.20, acc: false, more: false, edit: null, mode: 'kg', many: false };
  }
  P.st = P.st || {};
  P.st.pos = fresh();
  const S = () => P.st.pos;

  const lineAmt = l => l.amt != null ? l.amt : Math.round(parseFloat(l.qty || 0) * RATE * l.count * 100) / 100;
  const subtotal = () => S().acc ? 155 : S().lines.reduce((a, l) => a + lineAmt(l), 0);
  const discount = () => (S().type === 'bulk' && S().cust === 'sel' && !S().acc) ? Math.round(subtotal() * 2.5) / 100 : 0;
  const vouch = () => (S().voucher === 'applied' && S().cust === 'sel' && S().type !== 'bulk' && !S().acc) ? S().vAmt : 0;
  const total = () => Math.max(0, subtotal() - vouch() - discount());
  const fmtQty = q => String(parseFloat(q)).replace(/\.0+$/, '');
  const lineLabel = l => S().type === 'veh' ? fmtQty(l.qty) + ' kg autogas' : l.count + ' × ' + fmtQty(l.size || l.qty) + ' kg';
  const fillText = l => (parseFloat(l.qty) === parseFloat(l.size) ? 'Full · ' : '') + fmtQty(l.qty) + ' kg' + (l.count > 1 ? ' each' : '');
  const r2 = n => Math.round(n * 100) / 100;
  // Drawn cylinder: taller for bigger sizes, so sizes are told apart at a glance.
  const cyl = z => { const k = +z, h = k <= 6 ? 17 : k <= 15 ? 25 : 33, w = k <= 6 ? 20 : 22, x = (28 - w) / 2, y = 40 - h;
    return '<svg class="cyl" viewBox="0 0 28 44" width="28" height="44" aria-hidden="true"><rect class="top" x="' + (x + w * .25) + '" y="' + (y - 6) + '" width="' + (w * .5) + '" height="8" rx="2"/><rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="6"/><rect x="' + (x + 2) + '" y="' + (y + h - 1) + '" width="' + (w - 4) + '" height="5" rx="1.5"/></svg>'; };
  const tgt = t => t === 'veh' ? S().lines[0] : S().edit;
  const custName = () => S().type === 'bulk' ? BULK.name : CUST.name;

  // ---------- actions ----------
  P.act('posType', t => { const s = S(); s.type = t; s.acc = false; if (t === 'veh') s.lines = [{ size: '', qty: '12.4', count: 1 }]; else if (!s.lines.length || s.lines[0].size === '') s.lines = [{ size: '14.5', qty: '14.5', count: 2 }]; if (t === 'bulk') { s.voucher = 'none'; } });
  // Staged add, the same way as the customer: "Add a size" opens a sheet.
  // Step 1 picks the size. Step 2 takes kg filled, amount and cylinders. "Add to order" puts the line in the list.
  const newEdit = () => ({ i: -1, size: null, qty: '', amt: null, count: 1, src: 'kg', raw: null });
  P.act('posAddStart', () => { S().edit = newEdit(); S().sizeQ = ''; });
  P.act('posPickSize', z => { const s = S(); if (!s.edit) s.edit = newEdit(); s.edit.size = z; s.sizeQ = ''; });
  P.act('posChangeSize', () => { S().sizeQ = ''; });
  // A line in the order: opens step 2 to change or remove it.
  P.act('posEdit', i => { const l = S().lines[+i]; S().edit = { i: +i, size: l.size, qty: l.qty, amt: l.amt == null ? null : l.amt, count: l.count, src: l.amt == null ? 'kg' : 'ghs', raw: l.amt == null ? null : String(l.amt) }; });
  P.act('posMode', m => { S().mode = m; });
  P.act('posFull', () => { const e = S().edit; e.qty = e.size; e.amt = null; e.src = 'kg'; e.raw = null; });
  P.act('posGhs', a => { const [t, v] = a.split('|'); const l = tgt(t); l.qty = String(r2(Number(v) / (RATE * (l.count || 1)))); });
  // Kg is per cylinder, so a new count keeps the kg and works out the amount again.
  P.act('posEditCount', d => { const e = S().edit; e.count = Math.max(1, Math.min(100, e.count + Number(d))); if (!e.manual && e.src === 'ghs') { e.src = 'kg'; e.raw = null; e.amt = null; } });
  P.act('posEditSave', () => { const s = S(), e = s.edit; if (!e || !e.size || !e.qty || (e.manual && e.amt == null)) return; const l = { size: e.size, qty: e.qty, count: e.count }; if (e.amt != null) l.amt = e.amt; if (e.i < 0) s.lines.push(l); else s.lines[e.i] = l; s.edit = null; });
  P.act('posEditRemove', () => { const s = S(); if (s.edit && s.edit.i >= 0) s.lines.splice(s.edit.i, 1); s.edit = null; });
  P.act('posEditClose', () => { S().edit = null; });
  // Typing in step 2: kg or amount, and the app works out the other (as in the app today). Also the size search.
  const dec2 = v => v.replace(/[^\d.]/g, '').replace(/^(\d*\.?\d{0,2}).*$/, '$1');
  document.addEventListener('input', ev => {
    const t = ev.target, f = t && t.dataset ? t.dataset.fill : null;
    if (!f || !P.st.pos) return;
    const s = S(), e = s.edit, v = dec2(t.value), n = parseFloat(v), pos = Math.min(t.selectionStart || v.length, v.length);
    if (f === 'size') s.sizeQ = v;
    else if (!e) return;
    else if (f === 'kg') { e.src = 'kg'; e.raw = v; e.amt = null; e.qty = n > 0 ? String(r2(n)) : ''; }
    else if (f === 'ghs') { e.src = 'ghs'; e.raw = v; e.amt = n > 0 ? r2(n) : null; e.qty = n > 0 ? String(r2(n / (RATE * e.count))) : ''; }
    else if (f === 'mkg') { e.rawKg = v; e.qty = n > 0 ? String(r2(n)) : ''; }
    else if (f === 'mghs') { e.rawAmt = v; e.amt = n > 0 ? r2(n) : null; }
    P.render();
    const el = document.querySelector('[data-fill="' + f + '"]');
    if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) { /* number inputs */ } }
  });
  P.act('posPay', p => { S().pay = p; });
  P.act('posCust', v => { S().cust = v; if (v !== 'sel') S().voucher = 'none'; });
  P.act('posVoucher', v => { S().voucher = v; });
  P.act('posMore', () => { S().more = !S().more; });
  P.act('posAcc', () => { S().acc = true; });
  P.act('posNewSale', () => { P.st.pos = fresh(); S().cust = 'none'; S().pay = null; S().voucher = 'none'; S().lines = []; });
  P.act('toastPos', msg => { P.st.toast = msg; setTimeout(() => { if (P.st.toast === msg) { P.st.toast = null; P.render(); } }, 2600); });
  const toast = () => P.st.toast ? U.snack(P.st.toast) : '';
  const T = fn => c => fn(c) + toast();

  // ---------- navigation ----------
  const canSell = c => c.role !== 'assistant';
  const canReport = c => c.role !== 'cashier';
  function navItems(c) {
    const items = [];
    if (canSell(c)) items.push({ id: 'pos-home', label: 'Sell', icon: 'point_of_sale', go: 'pos-home' });
    if (canReport(c)) items.push({ id: 'pos-sup-home', label: 'Reports', icon: 'bar_chart', go: 'pos-sup-home', dot: 1 });
    if (canSell(c)) items.push({ id: 'pos-history', label: 'Sales', icon: 'receipt_long', go: 'pos-history' });
    items.push({ id: 'pos-more', label: 'Me', icon: 'account_circle', go: 'pos-more' });
    return items;
  }
  const pending = c => c.off ? 2 : 0;
  // Tab root: logo bar, large title, content; bottom bar on phones, rail on tablets.
  const topOf = c => c.medium ? (c.off ? U.bar({ off: true, pending: pending(c) }) : '<div style="height:24px;flex:none"></div>') : U.bar({ logo: true, off: c.off, pending: pending(c) });
  const root = (c, on, title, line, inner, foot) => U.tabRoot(c, navItems(c), on,
    topOf(c) + U.bodyRaw(U.head(title, line) + '<div class="page">' + inner + '</div>') + (foot || ''));
  // Sub screen: back arrow and title.
  const sub = (c, title, inner, foot, right) => U.bar({ back: true, title, off: c.off, right }) + U.body(inner, { top: true }) + (foot || '');

  // ---------- shared sale pieces ----------
  function customerRow(c) {
    const s = S();
    if (s.cust === 'sel') return U.row({ avatar: s.type === 'bulk' ? BULK.ini : CUST.ini, label: custName(), sub: s.type === 'bulk' ? BULK.phone : CUST.phone, go: 'pos-cust-results' });
    if (s.type === 'bulk') return U.row({ icon: 'person_search', label: 'Bulk customer', value: 'Required', tone: 'warn', go: 'pos-cust-results' });
    return U.row({ icon: 'person_add', label: 'Add customer', value: 'Optional', tone: 'muted', go: 'pos-cust-results' });
  }
  function custSheet(state) {
    const s = S();
    const bulk = s.type === 'bulk';
    let html = '';
    if (state === 'results') {
      html = U.field({ label: 'Phone number', value: '024 555', focus: true, mode: 'numeric', lead: 'search' }) +
        U.rows([['Kwame Mensah', '024 555 0182', 'KM'], ['Kwame Asare', '024 555 9031', 'KA']].map(x => U.row({ avatar: x[2], label: bulk ? BULK.name : x[0], sub: x[1], act: 'posCust', arg: 'sel', back: true, chev: false })).join(''));
    } else if (state === 'nomatch') {
      html = U.field({ label: 'Phone number', value: '055 812 4470', focus: true, mode: 'numeric', lead: 'search', err: bulk ? 'No bulk customer with this number.' : '' }) +
        (bulk ? '' : '<div style="margin-top:16px">' + U.btn('Create customer', { kind: 'tonal', act: 'posCust', arg: 'sel', back: true, icon: 'person_add' }) + '</div>');
    } else {
      html = U.field({ label: 'Phone number', value: '024 555', mode: 'numeric', lead: 'search' }) + '<div style="margin-top:16px">' + U.notice('err', 'wifi_off', 'Search failed.', U.btn('Retry', { kind: 'text', act: 'posCust', arg: 'results', go: 'pos-cust-results', replace: true })) + '</div>';
    }
    return U.sheet(bulk ? 'Bulk customer' : 'Customer', html + (bulk || state === 'nomatch' ? '' : U.btn('Sell without customer', { kind: 'text', block: true, act: 'posCust', arg: 'none', back: true })));
  }
  // Kg or money: the cashier types what the customer asked for; the other value is worked out.
  function amountEditor(l, t, manual) {
    const count = l.count || 1, amt = l.qty ? r2(parseFloat(l.qty) * RATE * count) : 0;
    if (manual) return U.fields(U.field({ label: 'Kg filled' + (count > 1 ? ', each' : ''), value: l.qty ? fmtQty(l.qty) : '', ph: '0', unit: 'kg', mode: 'decimal', focus: true }) + U.field({ label: 'Amount', value: l.qty ? M(amt, false) : '', ph: '0.00', prefix: 'GHS', mode: 'decimal' }));
    const kg = S().mode === 'kg';
    const seg = U.chips([{ label: 'Kg filled', on: kg, act: 'posMode', arg: 'kg' }, { label: 'Amount (GHS)', on: !kg, act: 'posMode', arg: 'ghs' }], 'seg', 'Enter by');
    const field = kg
      ? U.field({ label: 'Kg filled' + (count > 1 ? ', each cylinder' : ''), value: l.qty ? fmtQty(l.qty) : '', ph: '0', unit: 'kg', mode: 'decimal', focus: true, hint: l.qty ? '= ' + M(amt) + (count > 1 ? ' for ' + count + ' cylinders' : '') : 'GHS ' + RATE.toFixed(2) + ' per kg' })
      : U.field({ label: 'Amount' + (count > 1 ? ' for ' + count + ' cylinders' : ''), value: l.qty ? M(amt, false) : '', ph: '0.00', prefix: 'GHS', mode: 'decimal', focus: true, hint: l.qty ? '= ' + fmtQty(l.qty) + ' kg' + (count > 1 ? ' in each cylinder' : '') : 'GHS ' + RATE.toFixed(2) + ' per kg' });
    const presets = kg
      ? (t === 'veh' ? [] : [{ label: 'Full · ' + fmtQty(l.size) + ' kg', on: l.qty && parseFloat(l.qty) === parseFloat(l.size), act: 'posFull' }])
      : GHS_PRESETS.map(v => ({ label: 'GHS ' + v, on: !!l.qty && Math.abs(amt - v) < 0.05, act: 'posGhs', arg: t + '|' + v }));
    return seg + U.fields(field) + (presets.length ? U.chips(presets, 'quick', 'Quick fill') : '');
  }
  // The order: one row per line, then "Add a size". Same size can repeat as its own line.
  function orderSec() {
    const s = S(), full = s.lines.length >= MAX_LINES;
    const lines = s.lines.map((l, i) => U.row({ icon: cyl(l.size), label: lineLabel(l), sub: fillText(l), value: M(lineAmt(l)), act: 'posEdit', arg: i, go: 'pos-fill-edit' })).join('');
    const add = full
      ? U.row({ icon: 'add_circle', label: 'Add a size', sub: 'A sale can have up to 10 lines.', cls: 'add off' })
      : U.row({ icon: 'add_circle', label: 'Add a size', cls: 'add', act: 'posAddStart', go: 'pos-add-size' });
    return U.sec('Order', U.rows(lines + add));
  }
  function lineEditor(c, manual) {
    const s = S();
    if (s.type === 'veh') return U.sec('Autogas', amountEditor(s.lines[0], 'veh', manual));
    return orderSec();
  }
  const stepLine = n => '<p class="step">Step ' + n + ' of 2 · ' + (n === 1 ? 'Size' : 'Kg, amount, cylinders') + '</p>';
  // Step 1: every size in one list, smallest first, with the full price. Search narrows it.
  function sizeSheet(c) {
    const s = S();
    if (!s.edit) s.edit = newEdit();
    const e = s.edit, q = s.sizeQ || '';
    const all = (s.many ? SIZES.concat(SIZES_MORE) : SIZES).slice().sort((a, b) => a - b);
    const hits = all.filter(z => !q || fmtQty(z).startsWith(q) || fmtQty(z).includes(q));
    const row = z => U.row({ icon: cyl(z), label: fmtQty(z) + ' kg', sub: 'Full · ' + M(r2(z * RATE)), act: 'posPickSize', arg: z, go: e.i < 0 ? 'pos-fill-add' : 'pos-fill-edit', replace: true, chev: e.size !== z, right: e.size === z ? ic('check', 'on') : '', cls: e.size === z ? 'picked' : '' });
    return U.sheet(e.i < 0 ? 'Add a size' : 'Change size', stepLine(1) +
      U.field({ label: 'Search size', value: q, ph: 'For example 12.5', lead: 'search', mode: 'decimal', attr: ' data-fill="size"' }) +
      (hits.length ? U.rows(hits.map(row).join('')) : '<p class="why" style="margin:16px 0">No ' + q + ' kg size.</p>'));
  }
  // Step 2: kg filled, amount, cylinders, then "Add to order".
  function fillSheet(c, manual) {
    const s = S();
    if (!s.edit || !s.edit.size) s.edit = Object.assign(newEdit(), s.edit || {}, { size: '6' });
    const e = s.edit, isNew = e.i < 0, each = e.count > 1, amt = lineAmt(e);
    const kgVal = manual ? (e.rawKg != null ? e.rawKg : e.qty ? fmtQty(e.qty) : '') : (e.src === 'kg' && e.raw != null ? e.raw : e.qty ? fmtQty(e.qty) : '');
    const ghsVal = manual ? (e.rawAmt != null ? e.rawAmt : e.amt != null ? M(e.amt, false) : '') : (e.src === 'ghs' && e.raw != null ? e.raw : e.qty ? M(amt, false) : '');
    const fullBtn = '<button class="trail' + (e.qty && parseFloat(e.qty) === parseFloat(e.size) ? ' on' : '') + '"' + U.nav({ act: 'posFull' }) + '>Full</button>';
    const ready = !!e.qty && (!manual || e.amt != null);
    const why = ready ? '' : manual ? 'Enter the kg and the amount' : 'Enter the kg or the amount';
    const title = '<span class="sheet-cyl">' + cyl(e.size) + fmtQty(e.size) + ' kg</span>' + U.btn('Change size', { kind: 'text', small: true, act: 'posChangeSize', go: 'pos-add-size', replace: true });
    return U.sheet(title, stepLine(2) +
      (manual ? U.notice('warn', 'error', 'Gas rate missing. Enter kg and amount.') + '<div style="height:12px"></div>' : '') +
      U.fields(
        U.field({ label: 'Kg filled' + (each ? ' in each' : ''), value: kgVal, ph: '0', unit: 'kg', mode: 'decimal', focus: !e.qty, attr: ' data-fill="' + (manual ? 'mkg' : 'kg') + '"', trail: manual ? '' : fullBtn }) +
        U.field({ label: 'Amount' + (each ? ' for ' + e.count : ''), value: ghsVal, ph: '0.00', prefix: 'GHS', mode: 'decimal', attr: ' data-fill="' + (manual ? 'mghs' : 'ghs') + '"', hint: manual ? '' : 'Type the kg or the amount. The other fills in. GHS ' + RATE.toFixed(2) + ' per kg.' })) +
      U.rows(U.row({ label: 'Cylinders', right: U.stepper(e.count, { act: 'posEditCount', arg: -1 }, { act: 'posEditCount', arg: 1 }, 'Cylinders') })) +
      '<div style="margin-top:16px">' + U.btn(isNew ? 'Add to order' : 'Save', { amt: ready ? M(amt) : null, act: 'posEditSave', back: ready, disabled: !ready }) + '</div>' +
      (why ? '<p class="why">' + why + '</p>' : '') +
      (isNew ? '' : U.btn('Remove from order', { kind: 'danger-text', block: true, act: 'posEditRemove', back: true })));
  }
  // Payment: one row that opens a list, the same way as Customer and Add a size. No default, as in the app.
  const PAY_ICON = { 'Cash': 'payments', 'Mobile Money': 'smartphone', 'Card': 'credit_card', 'Bank transfer': 'account_balance', 'Cheque': 'receipt' };
  const payRow = () => { const p = S().pay;
    return U.sec('Payment', U.rows(p
      ? U.row({ icon: PAY_ICON[p], label: p, go: 'pos-pay-other' })
      : U.row({ icon: 'payments', label: 'Payment method', value: 'Choose', tone: 'muted', go: 'pos-pay-other' }))); };
  const paySheet = () => U.sheet('Payment method', U.rows(PAY.map(x => U.row({ icon: PAY_ICON[x], label: x, act: 'posPay', arg: x, back: true, chev: false, cls: S().pay === x ? 'picked' : '', right: S().pay === x ? ic('check', 'on') : '' })).join('')));
  function saleForm(c, manual) {
    return (manual ? U.notice('warn', 'error', 'Gas rate missing. Enter amounts.', U.btn('Reload', { kind: 'text', act: 'toastPos', arg: 'Gas rate updated.' })) : '') +
      U.rows(customerRow(c)) + lineEditor(c, manual) + payRow();
  }
  function whyOff(c) {
    const s = S();
    if (s.type !== 'veh' && !s.acc && !s.lines.length) return 'Add a size to start';
    if (!s.pay) return 'Choose a payment method';
    if (s.type === 'bulk' && s.cust !== 'sel') return 'Add the bulk customer';
    if (c.off && vouch()) return 'Vouchers need internet';
    return '';
  }
  function summaryRows(c, tapVoucher) {
    const s = S();
    let h = s.lines.map(l => U.kv(lineLabel(l), M(lineAmt(l)), s.type === 'veh' ? {} : { sub: fillText(l) })).join('');
    if (discount()) h += U.kv('Bulk discount', '−' + M(discount()), { tone: 'ok' });
    if (vouch()) h += U.row({ label: 'Voucher', value: '−' + M(vouch()), tone: 'ok', act: tapVoucher ? 'posVoucher' : null, arg: 'editing', go: tapVoucher ? 'pos-voucher-edit' : null });
    else if (s.cust === 'sel' && s.type !== 'bulk' && !c.off) h += U.row({ icon: 'redeem', label: 'Use voucher', value: M(CUST.voucher), tone: 'ok', act: 'posVoucher', arg: 'editing', go: 'pos-voucher-edit' });
    h += U.kv('Customer', s.cust === 'sel' ? custName() : 'None');
    h += U.kv('Payment', s.pay || '—');
    return U.rows(h);
  }

  // ---------- SELL ----------
  function tabletSell(c, overlay, manual) {
    const s = S();
    const why = whyOff(c);
    const types = U.filters(['cyl', 'veh', 'bulk', 'pick', 'acc'].map(k => ({ label: TYPES[k].name, on: s.type === k, act: (k === 'pick' || k === 'acc') ? null : 'posType', arg: k, go: k === 'pick' ? 'pos-pickups' : k === 'acc' ? 'pos-acc' : null })));
    const left = '<div class="pane">' + U.bar({ title: 'New sale', off: c.off, pending: pending(c) }) + types + U.body((c.off ? U.notice('warn', 'cloud_off', '2 sales waiting to send.', U.btn('Retry', { kind: 'text', act: 'toastPos', arg: 'Still offline. Sales stay saved.' })) : '') + saleForm(c, manual)) + '</div>';
    const right = '<div class="pane side">' + U.bar({ title: 'Total' }) + U.body(U.hcard('Total to pay', M(total()), s.pay || 'Choose payment') + (c.off && vouch() ? U.notice('err', 'cloud_off', 'Vouchers need internet.', U.btn('Remove', { kind: 'text', act: 'posVoucher', arg: 'none' })) : '') + summaryRows(c, true)) +
      U.foot(U.btn('Confirm sale', { go: why ? null : 'pos-processing', disabled: !!why }), why) + '</div>';
    return U.tabRoot(c, navItems(c), 'pos-home', '<div class="panes">' + left + right + '</div>') + (overlay || '');
  }

  // Hero screens: navy block with the day's number and round actions, then cards.
  const heroRoot = (c, on, hero, inner) => U.tabRoot(c, navItems(c), on, U.bodyRaw(hero + '<div class="page lift">' + inner + '</div>'));
  const RECENT = [['2 × 14.5 kg', '10:42', 560.80], ['Fill vehicle · 12.4 kg', '10:38', 248], ['Accessories', '10:12', 95]];
  function phoneHome(c) {
    const acts = [
      { icon: 'propane_tank', label: 'Cylinder', act: 'posType', arg: 'cyl', go: 'pos-fill' },
      { icon: 'local_gas_station', label: 'Vehicle', act: 'posType', arg: 'veh', go: 'pos-fill' },
      { icon: 'inventory_2', label: 'Bulk', act: 'posType', arg: 'bulk', go: 'pos-fill' },
      { icon: 'shopping_bag', label: 'Pick-ups', go: 'pos-pickups', badge: 3 },
      { icon: 'build', label: 'Accessories', go: 'pos-acc' }
    ];
    const hero = U.hero({ off: c.off, pending: pending(c), label: 'Sold today', n: M(4210.80), cap: '14 sales · ' + STATION, actions: acts });
    let inner = '';
    if (c.role === 'supervisor') inner += U.notice('err', 'assignment_return', '16 Dec report returned.', U.btn('Open', { kind: 'text', go: 'pos-report-rejected' }));
    if (c.off) inner += U.notice('warn', 'cloud_off', '2 sales waiting to send.', U.btn('Retry', { kind: 'text', act: 'toastPos', arg: 'Still offline. Sales stay saved.' }));
    inner += U.sec('Recent sales', U.rows(RECENT.map((r, i) => U.row({ label: r[0], sub: r[1], value: M(r[2]), vsub: c.off && i < 2 ? 'Waiting' : '', vtone: 'warn', go: 'pos-sale-sheet', chev: false })).join('')), U.btn('See all', { kind: 'text', go: 'pos-history', replace: true }));
    inner += U.sec('Shift', U.rows(U.row({ icon: 'schedule', label: 'Morning shift', value: 'Since 06:02', tone: 'muted', go: 'pos-shift' })));
    return heroRoot(c, 'pos-home', hero, inner);
  }

  const G = { auth: 'Sign in and access', sell: 'Sell gas', out: 'Sale result and receipt', acc: 'Accessories and pick-ups', saved: 'Offline and saved sales', hist: 'Sales history', shift: 'Shift readings', rep: 'Supervisor reports', acct: 'Account' };

  P.def('pos-home', {
    app: 'pos', group: G.sell, title: 'Sell (home)', roleHome: true,
    render: T(c => {
      if (c.role === 'assistant') return P.screens['pos-sup-home'].render(c);
      return c.wide ? tabletSell(c) : phoneHome(c);
    }),
    notes: {
      what: 'Phone: today’s sales in a navy hero, five round buttons to start a sale, then recent sales. Tablet: the sale form and the total side by side.',
      roles: 'Attendant, cashier and supervisor. The supervisor assistant goes to Reports.',
      changed: ['Round sale buttons in the hero.', 'Status shows only when something is wrong.', 'Shift is one row.'],
      try: ['Tap Fill cylinder.', 'Switch Network to Offline.', 'Switch POS role to Supervisor.'],
      keep: ['Payment method is required. There is no default.', 'Price = quantity × rate × count, rounded to 2 decimals.', 'The server confirms a sale before any receipt shows.']
    }
  });

  function fillScreen(c, overlay, manual) {
    if (c.wide) return tabletSell(c, overlay, manual);
    const why = whyOff(c);
    return sub(c, TYPES[S().type].name, saleForm(c, manual), U.foot(U.btn('Continue', { amt: subtotal() ? M(total()) : null, go: why ? null : 'pos-review', disabled: !!why }), why)) + (overlay || '');
  }
  const REF_ORDER = [['7-Eleven', '7eb0d827-b671-4625-b26e-482d6769088e', 'the cart is a list of lines with an “Add Items” button'], ['Burger King', 'ca2327c9-57a2-42de-9235-2424aa0c59e3', 'each order line can be edited or removed; “Add Items” sits under the list'], ['Natural AI', '16e52953-89f1-4088-9b97-9c77902ffb5e', '“Add more items” is the last row of the order list']];
  P.def('pos-fill', {
    app: 'pos', group: G.sell, title: 'Fill cylinder form',
    render: T(c => fillScreen(c)),
    notes: { what: 'The sale is an order list. “Add a size” works like “Add customer”: it opens a sheet. Step 1 picks the size. Step 2 takes the kg filled, the amount and the number of cylinders. “Add to order” puts the line in the list. Repeat for each line.', changed: ['The size dropdown is gone. Sizes are picked in a sheet, the same way as the customer.', 'Each line is one size with its own kg, amount and cylinder count.', 'The same size can be added again as its own line, for example one full 6 kg and one 6 kg with 3 kg.'], try: ['Tap “Add a size”, then 6 kg.', 'Type 3 in Kg filled, or tap Full.', 'Tap Add to order.', 'Tap a line to change or remove it.'], keep: ['Sizes come from Remote Config `cylinder_capacities`: 3, 6, 12.5, 14.5, 25, 35, 45, 52 and 55 kg today.', 'Up to 10 lines in one sale.', 'Kg filled allows at most 2 decimals.'],
      refs: REF_ORDER }
  });
  P.def('pos-pay-other', { app: 'pos', group: G.sell, title: 'Payment method', state: 'sheet', render: T(c => { const top = P.stack.length ? P.stack[P.stack.length - 1] : null, prev = top ? top.id : 'pos-fill';
      // Draw the screen below with its own params, so it is not reset.
      const own = P.params; if (top) P.params = top.params || {};
      const under = P.screens[prev] && prev !== 'pos-pay-other' ? P.screens[prev].render(c).replace(/<div class="snack"[\s\S]*$/, '') : fillScreen(c);
      P.params = own; return under + paySheet(); }),
    notes: { what: 'Payment works like Customer and Add a size: tap the row, pick from the list. The list shows all five methods with the chosen one ticked. Tap one to choose it and close the sheet.', keep: ['No method is chosen by default, as in the app.'], refs: [['Gojek', '8aa2b885-107e-4b82-8f35-45c475800599', '“Select a payment method” sheet over the purchase, an icon per method, the chosen one marked'], ['Careem', '4d525d6e-1aef-4c37-963c-0c8b6cc72816', 'payment methods in a sheet, cash next to cards']] } });
  P.def('pos-fill-empty', { app: 'pos', group: G.sell, title: 'Fill cylinder form', state: 'empty', render: T(c => { P.params = P.params || {}; if (!P.params.fresh) { P.params.fresh = true; Object.assign(S(), { lines: [], pay: null, edit: null }); } return fillScreen(c); }), notes: { what: 'A new sale shows the customer row and “Add a size”. The button says what to do first.', try: ['Tap “Add a size”.'], refs: REF_ORDER } });
  P.def('pos-add-size', {
    app: 'pos', group: G.sell, title: 'Add a size', state: 'step 1: size', render: T(c => { if (!S().edit) S().edit = newEdit(); return fillScreen(c, sizeSheet(c)); }),
    notes: { what: 'Step 1. Every size in one list, smallest first, with the price of a full fill. The list scrolls inside the sheet, and search narrows it. Tap a size to go to step 2.', try: ['Type 1 in Search size.', 'Tap 6 kg.'], keep: ['Sizes come from Remote Config `cylinder_capacities`, so the list can grow without an app update.'],
      refs: [['Binance', '6f1a5714-eeba-4e2a-aa7e-070de2044eb9', 'long list in a sheet with search at the top']] }
  });
  P.def('pos-fill-many', { app: 'pos', group: G.sell, title: 'Add a size', state: 'long size list', render: T(c => { const k = S().many; S().many = true; if (!S().edit) S().edit = newEdit(); const h = fillScreen(c, sizeSheet(c)); S().many = k; return h; }),
    notes: { what: 'With 15 sizes the sheet scrolls and search finds a size by number. The sale screen does not grow.', keep: ['The extra sizes here are sample only. Today there are 9.'], try: ['Type 37 in Search size.'],
      refs: [['Binance', '6f1a5714-eeba-4e2a-aa7e-070de2044eb9', 'long list in a sheet with search at the top']] } });
  P.def('pos-fill-add', {
    app: 'pos', group: G.sell, title: 'Add a size', state: 'step 2: kg, amount, cylinders', render: T(c => { if (!S().edit || S().edit.i >= 0 || S().edit.manual) { S().edit = newEdit(); S().edit.size = '6'; } return fillScreen(c, fillSheet(c)); }),
    notes: { what: 'Step 2. Kg filled, then Amount, then Cylinders. Type the kg or the amount and the other fills in. Full fills the kg for this size. Change size goes back to step 1.', try: ['Type 3 in Kg filled.', 'Or type 100 in Amount.', 'Tap + for 2 cylinders.', 'Tap Add to order.'], keep: ['Kg filled and amount stay linked both ways, as in the app today.', 'The rate includes the customer’s extra charge per kg when there is one.', 'Count is 1 to 100.'],
      refs: [['Uber Eats', '11050e02-1d39-4da9-a364-bc160b4ed137', 'item sheet with a count and “Add · price” in one button']] }
  });
  P.def('pos-fill-edit', { app: 'pos', group: G.sell, title: 'Change a line', state: 'step 2 for a line', render: T(c => { const s = S(); if (!s.lines.length) s.lines = [{ size: '14.5', qty: '14.5', count: 2 }]; if (!s.edit || s.edit.i < 0 || !s.lines[s.edit.i]) P.actions.posEdit(0); return fillScreen(c, fillSheet(c)); }), notes: { what: 'Tapping a line opens step 2 with its values, Save and Remove from order. Change size goes to step 1.', refs: [['Burger King', 'ca2327c9-57a2-42de-9235-2424aa0c59e3', 'Edit and Remove on each order line']] } });
  // Sample order: two 6 kg lines with different fills, to show that a size can repeat.
  const ORDER = [{ size: '14.5', qty: '14.5', count: 2 }, { size: '6', qty: '6', count: 1 }, { size: '6', qty: '3', count: 1 }, { size: '12.5', qty: '5', count: 1, amt: 100 }];
  const withLines = (lines, fn) => c => { const k = JSON.stringify(S()); P.actions.posType('cyl'); S().lines = JSON.parse(JSON.stringify(lines)); const h = fn(c); P.st.pos = JSON.parse(k); return h; };
  const twoSizes = fn => withLines(ORDER, fn);
  P.def('pos-fill-multi', { app: 'pos', group: G.sell, title: 'Fill cylinder form', state: 'several lines', render: T(twoSizes(c => fillScreen(c))), notes: { what: 'Four lines in one order. 6 kg appears twice: one full, one with 3 kg. The 12.5 kg line was entered as GHS 100.', try: ['Tap “Add a size” to add a fifth line.', 'Tap a line to change or remove it.'], keep: ['Up to 10 lines in one sale.', 'Each line keeps its own kg filled and amount.'], refs: REF_ORDER } });
  P.def('pos-fill-max', { app: 'pos', group: G.sell, title: 'Fill cylinder form', state: '10 lines', render: T(withLines(ORDER.concat(ORDER, ORDER.slice(0, 2)), c => fillScreen(c))), notes: { what: 'At 10 lines “Add a size” turns grey and says why. The list scrolls; the total stays in the button.', keep: ['A sale can have up to 10 lines, as in the app today.'] } });
  P.def('pos-fill-nopay', { app: 'pos', group: G.sell, title: 'Fill cylinder form', state: 'missing payment', render: T(c => { const keep = S().pay; S().pay = null; const h = fillScreen(c); S().pay = keep; return h; }), notes: { what: 'The button is off and says why in four words.' } });
  P.def('pos-fill-veh', { app: 'pos', group: G.sell, title: 'Fill vehicle form', render: T(c => { const k = JSON.stringify(S()); P.actions.posType('veh'); const h = fillScreen(c); P.st.pos = JSON.parse(k); return h; }), notes: { what: 'Autogas: no size or count. Kg filled or Amount (GHS), with quick amounts, as on fuel apps.', keep: ['Kg filled and amount stay linked both ways.', 'Vehicle kg has no decimal limit.'], refs: [['Setel', '8c761e63-b6cd-4221-a9c9-ce54ef536b6e', 'money or volume switch with quick amounts']] } });
  P.def('pos-fill-bulk', { app: 'pos', group: G.sell, title: 'Bulk customer form', render: T(c => { const k = JSON.stringify(S()); P.actions.posType('bulk'); S().cust = 'none'; S().pay = 'Bank transfer'; S().lines = [{ size: '14.5', qty: '14.5', count: 5 }]; const h = fillScreen(c); P.st.pos = JSON.parse(k); return h; }), notes: { what: 'A bulk sale needs a registered bulk customer. Vouchers do not apply.', keep: ['New bulk customers cannot be created here.'] } });
  P.def('pos-cust-results', { app: 'pos', group: G.sell, title: 'Customer search', state: 'results', render: T(c => fillScreen(c, custSheet('results'))), notes: { what: 'Results appear after 3 digits. Tap a name to add it.' } });
  P.def('pos-cust-new', { app: 'pos', group: G.sell, title: 'Customer search', state: 'no match', render: T(c => fillScreen(c, custSheet('nomatch'))), notes: { keep: ['A typed number must be selected, created or cleared before the sale.'] } });
  P.def('pos-cust-failed', { app: 'pos', group: G.sell, title: 'Customer search', state: 'search failed', render: T(c => fillScreen(c, custSheet('fail'))), notes: { what: 'A failed search is no longer shown as “no match”.' } });
  P.def('pos-rate-missing', { app: 'pos', group: G.sell, title: 'Gas rate unavailable', state: 'manual entry', render: T(c => { if (!S().edit || !S().edit.manual) S().edit = Object.assign(newEdit(), { size: '12.5', manual: true }); return fillScreen(c, fillSheet(c, true), true); }), notes: { what: 'With no gas rate the two fields are not linked: the cashier types both.', keep: ['Manual entry must work when there is no gas rate.'] } });

  function reviewScreen(c, overlay) {
    if (c.wide) return tabletSell(c, overlay);
    const why = whyOff(c);
    return sub(c, 'Review sale', U.big(M(total()), S().pay || '') + (c.off && vouch() ? U.notice('err', 'cloud_off', 'Vouchers need internet.', U.btn('Remove', { kind: 'text', act: 'posVoucher', arg: 'none' })) : '') + summaryRows(c, true),
      U.foot(U.btn('Confirm sale', { go: why ? null : 'pos-processing', disabled: !!why, icon: 'check' }), why)) + (overlay || '');
  }
  P.def('pos-review', {
    app: 'pos', group: G.sell, title: 'Review sale', render: T(c => reviewScreen(c)),
    notes: { what: 'The total once, then one row per item. Tap the voucher to change it.', changed: ['No table, no second total, no voucher card.'], try: ['Tap Voucher.', 'Tap Confirm sale.'], keep: ['Vouchers need a connection.', 'Receipt money comes from the server.'] }
  });
  P.def('pos-review-multi', { app: 'pos', group: G.sell, title: 'Review sale', state: 'several lines', render: T(twoSizes(c => reviewScreen(c))), notes: { what: 'One row per line, then the voucher, then one total at the top.', keep: ['The receipt lists each line.'] } });
  const voucherSheet = () => U.sheet('Voucher', U.fields(U.field({ label: 'Amount', value: '19.20', prefix: 'GHS', focus: true, mode: 'decimal', hint: 'Up to ' + M(CUST.voucher) })) +
    '<div style="margin-top:24px">' + U.btn('Apply', { act: 'posVoucher', arg: 'applied', back: true }) + U.btn('Don’t use voucher', { kind: 'text', block: true, act: 'posVoucher', arg: 'none', back: true }) + '</div>');
  P.def('pos-voucher-edit', { app: 'pos', group: G.sell, title: 'Voucher', state: 'editing', render: T(c => { const k = S().voucher; S().voucher = 'none'; const h = reviewScreen(c, voucherSheet()); S().voucher = k; return h; }), notes: { what: 'One field and one button.', keep: ['Errors: “The voucher cannot be more than the sale total.” and “Only GHS x is available.”'] } });
  P.def('pos-voucher-none', { app: 'pos', group: G.sell, title: 'Voucher', state: 'available', render: T(c => { const k = S().voucher; S().voucher = 'none'; const h = reviewScreen(c); S().voucher = k; return h; }) });
  P.def('pos-rewards', {
    app: 'pos', group: G.sell, title: 'Rewards history', state: 'sheet', render: T(c => reviewScreen(c, U.sheet('Rewards', U.big(M(19.20), CUST.name + ' · Silver') +
      U.rows(U.kv('Points', '384') + U.kv('Refills', '24') + U.kv('Locked', M(12), { vsub: 'Unlocks 2 Jan' })) +
      U.sec('Recent', U.rows([['16 Dec', '+29 points'], ['9 Dec', '+29 points'], ['2 Dec', '+14 points']].map(r => U.kv('Refill · ' + r[0], r[1])).join(''))) +
      '<div style="margin-top:16px">' + U.btn('Close', { kind: 'tonal', back: true }) + '</div>')))
  });

  // ---------- SALE OUTCOMES ----------
  const fullResult = o => T(c => U.result(o(c)));
  P.def('pos-processing', { app: 'pos', group: G.out, title: 'Recording sale', state: 'processing', render: T(c => U.loading('Recording sale…')), mount: () => setTimeout(() => { if (P.cur === 'pos-processing') P.go(P.ui.net === 'off' ? 'pos-queued' : 'pos-completed', {}, true); }, 1200), notes: { what: 'Sent once. The sale ID and time are kept for any retry.', try: ['Switch Network to Offline, then confirm a sale.'] } });
  P.def('pos-completed', { app: 'pos', group: G.out, title: 'Sale recorded', state: 'success', render: fullResult(c => ({ icon: 'check_circle', tone: 'ok', n: M(total()), title: 'Sale recorded', line: S().pay || 'Cash', actions: U.btn('New sale', { act: 'posNewSale', go: 'pos-home', replace: true }) + U.btn('Show receipt', { kind: 'text', block: true, go: 'pos-receipt' }) })), notes: { what: 'Amount, one line, one button.', changed: ['New sale clears the form.'] } });
  P.def('pos-queued', { app: 'pos', group: G.out, title: 'Saved, not confirmed', state: 'offline', render: fullResult(c => ({ icon: 'cloud_off', tone: 'warn', n: M(total()), title: 'Saved on this phone', line: 'It sends when you are online.', actions: U.btn('New sale', { act: 'posNewSale', go: 'pos-home', replace: true }) + U.btn('Retry now', { kind: 'text', block: true, act: 'toastPos', arg: 'Still offline. The sale stays saved.' }) })), notes: { keep: ['A queued sale never shows a receipt.', 'Retries reuse the same sale ID and time.'] } });
  P.def('pos-dup-possible', { app: 'pos', group: G.out, title: 'Possible duplicate', state: 'warning', render: T(c => reviewScreen(c, U.dialog({ title: 'Possible duplicate', body: 'Same amount 1 minute ago.', rows: U.kv('#EKCCJ-1526', M(total())), actions: U.dbtn('Record anyway', { go: 'pos-processing', replace: true }) + U.btn('Go back', { kind: 'primary', block: false, back: true }) }))), notes: { what: 'The safe choice is the filled button.', keep: ['Duplicate window is 2 minutes.', 'Record anyway reuses the same sale ID.'] } });
  P.def('pos-dup-server', { app: 'pos', group: G.out, title: 'Similar sale found', state: 'server', render: T(c => reviewScreen(c, U.dialog({ title: 'Already recorded?', body: 'A similar sale exists: #EKCCJ-1526.', actions: U.dbtn('Record anyway', { go: 'pos-processing', replace: true }) + U.btn('Keep existing', { kind: 'primary', block: false, act: 'posNewSale', go: 'pos-home', replace: true }) }))) });
  P.def('pos-already', { app: 'pos', group: G.out, title: 'Already recorded', state: 'no receipt here', render: fullResult(c => ({ icon: 'task_alt', title: 'Already recorded', line: 'Sale #EKCCJ-1526. Nothing new added.', actions: U.btn('Done', { act: 'posNewSale', go: 'pos-home', replace: true }) })) });
  P.def('pos-failed', { app: 'pos', group: G.out, title: 'Sale not recorded', state: 'error', render: fullResult(c => ({ icon: 'error', tone: 'err', title: 'Sale not recorded', line: 'Stock changed. Lower the quantity.', actions: U.btn('Go back', { back: true }) })) });
  P.def('pos-auth-sale', { app: 'pos', group: G.out, title: 'Sign in again', state: 'session expired', render: fullResult(c => ({ icon: 'lock', tone: 'warn', title: 'Sign in again', line: 'The sale is saved. Sign in to send it.', actions: U.btn('Sign in', { go: 'pos-login' }) })) });
  P.def('pos-access-sale', { app: 'pos', group: G.out, title: 'Sale access needed', state: 'no permission', render: fullResult(c => ({ icon: 'block', tone: 'err', title: 'No sale access', line: 'Ask your supervisor.', actions: U.btn('Close', { back: true }) })) });

  P.def('pos-receipt', {
    app: 'pos', group: G.out, title: 'Receipt', render: T(c => {
      const s = S();
      const kv = (k, v, cls) => '<div class="kv ' + (cls || '') + '"><span>' + k + '</span><b>' + v + '</b></div>';
      const paper = '<div class="paper"><div class="c"><img src="assets/anasset_logo_blue.png" alt="anasset" style="height:56px"><div style="font-weight:600;margin-top:6px">' + STATION + '</div><div style="font-size:12.5px;color:#555">info@anasset.co · 030 279 4400</div></div><div class="dash"></div>' +
        kv('Order ID', '#EKCCJ-1527') + kv('Date', '18 Dec 2026, 10:42') + kv('Customer', s.cust === 'sel' ? custName() : '—') + kv('Payment', s.pay || 'Cash') + '<div class="dash"></div>' +
        '<table><thead><tr><th>Item</th><th class="r2">Qty (kg)</th><th class="r2">Price/kg</th><th class="r2">Total</th></tr></thead><tbody>' + s.lines.map(l => '<tr><td>' + fmtQty(l.size || l.qty) + ' kg</td><td class="r2">' + fmtQty(l.qty) + 'x' + l.count + '</td><td class="r2">20.00</td><td class="r2">' + M(lineAmt(l), false) + '</td></tr>').join('') + '</tbody></table><div class="dash"></div>' +
        kv('Subtotal', M(subtotal())) + (vouch() ? kv('Voucher', '−' + M(vouch())) : '') + kv('Total', M(total()), 'total') +
        '<div class="dash"></div><div class="c" style="font-size:12.5px;color:#555;line-height:1.5"><b style="color:#111">Thank you!</b><br>Awudome Estates, Accra · www.anasset.co</div></div>';
      const right = U.barIcon('print', 'Print', { act: 'toastPos', arg: 'Sent to the printer.' }) + U.barIcon('share', 'Share', { act: 'toastPos', arg: 'Share sheet opens with the PDF.' });
      return U.bar({ close: true, title: 'Receipt', right }) + '<div class="scroll paper-wrap"><div class="page top" style="max-width:440px;margin:0 auto">' + paper + '</div></div>' + U.foot(U.btn('New sale', { act: 'posNewSale', go: 'pos-home', replace: true }));
    }), notes: { what: 'The printed layout stays. Print and Share sit in the top bar.', keep: ['Receipt money comes from the server, using the before-voucher amount.', 'Qty shows fill × count, for example 14.5x2.'] }
  });

  // ---------- ACCESSORIES & PICKUPS ----------
  // Product pictures. The app shows each item's photo from the server (item.image); these drawings are sample pictures.
  const ART = {
    reg: '<circle cx="30" cy="35" r="17" fill="#3A3F4B"/><circle cx="30" cy="35" r="11" fill="#D5D9E1"/><path d="M30 35l6-7" stroke="#E5484D" stroke-width="2.2" stroke-linecap="round"/><circle cx="30" cy="35" r="2.2" fill="#3A3F4B"/><rect x="45" y="31" width="14" height="8" rx="2" fill="#B8BDC7"/><rect x="24" y="10" width="12" height="9" rx="2" fill="#C9A44C"/>',
    hose: '<ellipse cx="30" cy="36" rx="21" ry="15" fill="none" stroke="#FF7A00" stroke-width="5"/><ellipse cx="30" cy="36" rx="12" ry="8" fill="none" stroke="#D96600" stroke-width="5"/><path d="M51 36c5-8 3-19-6-23" fill="none" stroke="#FF7A00" stroke-width="5" stroke-linecap="round"/><rect x="39" y="7" width="11" height="7" rx="1.5" fill="#C9A44C" transform="rotate(-20 44 10)"/>',
    stove: '<rect x="5" y="15" width="54" height="34" rx="5" fill="#2B2F38"/><circle cx="20" cy="30" r="9" fill="none" stroke="#8A919E" stroke-width="3"/><circle cx="20" cy="30" r="3" fill="#8A919E"/><circle cx="44" cy="30" r="9" fill="none" stroke="#8A919E" stroke-width="3"/><circle cx="44" cy="30" r="3" fill="#8A919E"/><rect x="5" y="45" width="54" height="9" rx="3" fill="#C4C9D2"/><circle cx="20" cy="49.5" r="2.5" fill="#2B2F38"/><circle cx="44" cy="49.5" r="2.5" fill="#2B2F38"/>',
    clip: '<circle cx="23" cy="36" r="12" fill="none" stroke="#9AA1AD" stroke-width="4"/><rect x="17" y="20" width="12" height="7" rx="1.5" fill="#6E7582"/><circle cx="41" cy="30" r="12" fill="none" stroke="#B8BDC7" stroke-width="4"/><rect x="35" y="14" width="12" height="7" rx="1.5" fill="#8A919E"/>',
    key: '<circle cx="18" cy="32" r="10" fill="none" stroke="#C9A44C" stroke-width="5"/><rect x="27" y="29" width="30" height="6" rx="2" fill="#C9A44C"/><rect x="44" y="35" width="5" height="7" fill="#C9A44C"/><rect x="51" y="35" width="5" height="10" fill="#C9A44C"/>',
    detect: '<rect x="20" y="6" width="24" height="44" rx="7" fill="#F4F5F8" stroke="#C4C9D2" stroke-width="2"/><rect x="25" y="12" width="14" height="9" rx="2" fill="#2B2F38"/><circle cx="32" cy="29" r="3" fill="#E5484D"/><rect x="26" y="36" width="12" height="2" rx="1" fill="#C4C9D2"/><rect x="26" y="40" width="12" height="2" rx="1" fill="#C4C9D2"/><rect x="29" y="50" width="6" height="9" rx="2" fill="#8A919E"/>'
  };
  const art = k => '<svg viewBox="0 0 64 64" aria-hidden="true">' + ART[k] + '</svg>';
  const ACC = [
    { n: 'Low-pressure regulator', p: 85, k: 'reg' },
    { n: 'Gas hose, 1.5 m', p: 35, st: '3 left', tone: 'warn', k: 'hose' },
    { n: 'Two-burner stove top', p: 420, k: 'stove' },
    { n: 'Hose clips (pair)', p: 10, st: 'Out of stock', tone: 'err', out: true, k: 'clip' },
    { n: 'Cylinder valve key', p: 25, k: 'key' },
    { n: 'Gas leak detector', p: 150, k: 'detect' }
  ];
  const accRows = () => U.rows(ACC.map(a => U.row({ img: art(a.k), label: a.n, value: M(a.p), vsub: a.st, vtone: a.tone, go: a.out ? null : 'pos-acc-detail', cls: a.out ? 'muted' : '' })).join(''));
  // Basket line: picture, name, price each and the stepper below; line total on the right. Fits a 360 px phone.
  const basketRows = () => U.rows([['Low-pressure regulator', 1, 85, 'reg'], ['Gas hose, 1.5 m', 2, 35, 'hose']].map(r => '<div class="r basket-row"><span class="thumb">' + art(r[3]) + '</span><span class="l"><b>' + r[0] + '</b><small>' + M(r[2]) + ' each</small>' + U.stepper(r[1], { act: 'toastPos', arg: 'Quantity updated.' }, { act: 'toastPos', arg: 'Quantity updated.' }, 'Quantity') + '</span><span class="v">' + M(r[1] * r[2]) + '</span></div>').join(''));
  P.def('pos-acc', {
    app: 'pos', group: G.acc, title: 'Accessories', render: T(c => {
      const off = c.off ? U.notice('warn', 'cloud_off', 'Offline. Last stock count.') : '';
      if (c.wide) {
        const left = '<div class="pane">' + U.bar({ back: true, title: 'Accessories', off: c.off, right: U.barIcon('search', 'Search', {}) }) + U.body(off + accRows(), { top: true }) + '</div>';
        const right = '<div class="pane side">' + U.bar({ title: 'Basket' }) + U.body(U.hcard('Basket', M(155), '3 items') + basketRows() + payRow()) + U.foot(U.btn('Confirm sale', { act: 'posAcc', go: S().pay ? 'pos-processing' : null, disabled: !S().pay }), S().pay ? '' : 'Choose a payment method') + '</div>';
        return '<div class="panes">' + left + right + '</div>';
      }
      return sub(c, 'Accessories', off + accRows(), U.foot(U.btn('View basket', { amt: M(155), go: 'pos-basket' })), U.barIcon('search', 'Search', {}));
    }), notes: { what: 'Picture, name and price per row. Stock shows only when low or out.', changed: ['The product picture is back on each row, in the basket and on the item screen, as in the app today.'], keep: ['Pictures come from each accessory’s image on the server. The drawings here are sample pictures.'], try: ['Tap an item.', 'Tap View basket.'] }
  });
  P.def('pos-acc-detail', {
    app: 'pos', group: G.acc, title: 'Accessory detail', render: T(c => sub(c, 'Gas hose, 1.5 m',
      '<div class="thumb lg">' + art('hose') + '</div>' + U.big(M(35), '<span class="st-warn">3 left</span>') + (c.off ? U.notice('warn', 'cloud_off', 'Offline. Last stock count.') : '') +
      U.rows(U.row({ label: 'Quantity', right: U.stepper(2, { act: 'toastPos', arg: '1' }, { act: 'toastPos', arg: 'Only 3 in stock.' }, 'Quantity') })),
      U.foot(U.btn('Add to basket', { amt: M(70), go: 'pos-basket' }))))
  });
  P.def('pos-basket', {
    app: 'pos', group: G.acc, title: 'Basket', render: T(c => {
      if (c.wide) return P.screens['pos-acc'].render(c);
      const why = S().pay ? '' : 'Choose a payment method';
      return sub(c, 'Basket', basketRows() + U.sec('Customer', U.rows(customerRow(c))) + payRow(), U.foot(U.btn('Confirm sale', { amt: M(155), act: 'posAcc', go: why ? null : 'pos-processing', disabled: !!why }), why));
    })
  });
  P.def('pos-basket-empty', { app: 'pos', group: G.acc, title: 'Basket', state: 'empty', render: T(c => U.bar({ back: true, title: 'Basket' }) + U.empty('shopping_basket', 'Basket is empty', '', U.btn('Add accessories', { kind: 'tonal', small: true, block: false, back: true }))) });

  const PICK = [['Efua Badu', '2 × 14.5 kg', '16 Dec'], ['No customer', '12.5 kg', '17 Dec'], ['Yaw Darko', '6 kg', '17 Dec']];
  P.def('pos-pickups', {
    app: 'pos', group: G.acc, title: 'Pick-up orders', render: T(c => sub(c, 'Pick-up orders', U.rows(PICK.map(r => U.row({ label: r[0], sub: r[1], value: r[2], tone: 'muted', go: 'pos-pickup-fill' })).join('')))),
    notes: { what: 'Paid orders waiting for collection.' }
  });
  P.def('pos-pickup-fill', {
    app: 'pos', group: G.acc, title: 'Complete pick-up', render: T(c => sub(c, 'Pick-up', U.big(M(580), 'Efua Badu') +
      U.rows(U.kv('Cylinders', '2 × 14.5 kg') + U.kv('Payment', 'Mobile Money') + U.kv('Ordered', '16 Dec, 14:05') + U.kv('Order', '#EKCCJ-1490')),
      U.foot(U.btn('Confirm collection', { go: 'pos-processing', icon: 'check' })))),
    notes: { keep: ['Customer, lines, payment and count are read-only.', 'Booked price and held voucher are kept.', 'Completion keeps its original time.'] }
  });

  // ---------- SAVED & OFFLINE ----------
  const homeAs = (c, extra) => (c.wide ? tabletSell(c) : phoneHome(c)) + (extra || '');
  P.def('pos-offline-home', { app: 'pos', group: G.saved, title: 'Working offline', state: 'offline', render: T(c => { const cc = Object.assign({}, c, { off: true }); return homeAs(cc); }), notes: { what: 'A small Offline chip and one line about waiting sales.', keep: ['Each saved sale keeps its original ID, time, owner, station and voucher.'] } });
  P.def('pos-delayed-dup', { app: 'pos', group: G.saved, title: 'Saved sale matches', state: 'dialog', render: T(c => homeAs(c, U.dialog({ title: 'Send saved sale?', body: 'It matches a sale at 10:30.', rows: U.kv('Saved · 10:31', M(580)), actions: U.dbtn('Send anyway', { back: true }) + U.btn('Keep recorded', { kind: 'primary', block: false, back: true }) }))) });
  P.def('pos-rejected-snack', { app: 'pos', group: G.saved, title: 'Saved sale rejected', state: 'snackbar', render: T(c => homeAs(c, U.snack('Saved sale rejected: price changed.', U.btn('OK', { kind: 'text', back: true })))) });
  P.def('pos-former-station', { app: 'pos', group: G.saved, title: 'From previous station', state: 'blocked', render: T(c => sub(c, 'Saved sales', U.rows(U.row({ label: 'Cylinder refill', sub: '12 Dec, 16:10', value: M(290), vsub: 'Ask head office', vtone: 'warn' })))) });

  // ---------- SALES HISTORY ----------
  const HIST = [['10:42', '2 × 14.5 kg', 560.80], ['10:12', 'Accessories', 95], ['09:54', '12.5 kg', 250]];
  const histList = (sel) => U.hcard('Today', M(905.80), '3 sales · 43.5 kg') + U.rows(HIST.map((r, i) => U.row({ label: r[1], sub: r[0], value: M(r[2]), go: 'pos-sale-sheet', cls: sel && i === 0 ? 'sel' : '' })).join(''));
  const dayFilters = () => U.filters([{ label: 'Today', on: true }, { label: 'Yesterday' }, { label: 'This week' }]);
  function saleDetail(c, adjust) {
    return U.big(M(560.80), 'Today, 10:42 · Cash') + U.rows(U.kv('2 × 14.5 kg', M(580)) + U.kv('Voucher', '−' + M(19.20), { tone: 'ok' }) + U.kv('Customer', CUST.name) + U.kv('Sale ID', '#EKCCJ-1527')) +
      '<div style="margin-top:24px">' + U.btn('View receipt', { kind: 'tonal', go: 'pos-receipt' }) + (adjust ? '' : U.btn('Request a change', { kind: 'text', block: true, go: 'pos-adjust' })) + '</div>';
  }
  P.def('pos-history', {
    app: 'pos', group: G.hist, title: 'Sales history', render: T(c => {
      if (c.wide) {
        const inner = '<div class="panes"><div class="pane list">' + U.bar({ title: 'Sales', off: c.off }) + dayFilters() + U.body(histList(true)) + '</div><div class="pane">' + U.bar({ title: 'Sale' }) + U.body(saleDetail(c)) + '</div></div>';
        return U.tabRoot(c, navItems(c), 'pos-history', inner);
      }
      return U.tabRoot(c, navItems(c), 'pos-history', topOf(c) + U.bodyRaw(U.head('Sales') + dayFilters() + '<div class="page">' + histList() + '</div>'));
    }), notes: { what: 'Today’s total, then one row per sale.', changed: ['No “Completed” on every row.'], keep: ['Only the signed-in user’s confirmed sales.'] }
  });
  P.def('pos-sale-sheet', { app: 'pos', group: G.hist, title: 'Sale details', state: 'sheet', render: T(c => c.wide ? P.screens['pos-history'].render(c) : P.screens['pos-history'].render(c) + U.sheet('', saleDetail(c))) });
  P.def('pos-history-empty', { app: 'pos', group: G.hist, title: 'Sales history', state: 'empty', render: T(c => U.tabRoot(c, navItems(c), 'pos-history', topOf(c) + U.empty('receipt_long', 'No sales yet', 'Your sales show here.'))) });
  P.def('pos-history-error', { app: 'pos', group: G.hist, title: 'Sales history', state: 'error', render: T(c => U.tabRoot(c, navItems(c), 'pos-history', topOf(c) + U.empty('wifi_off', 'Could not load sales', 'Check the connection.', U.btn('Try again', { kind: 'tonal', small: true, block: false, go: 'pos-history', replace: true })))) });
  P.def('pos-adjust', {
    app: 'pos', group: G.hist, title: 'Request an adjustment', render: T(c => sub(c, 'Request a change',
      U.chips(['Void', 'Refund', 'Correction'].map((t, i) => ({ label: t, on: i === 2 })), 'three', 'Change type') +
      '<div style="margin-top:24px">' + U.fields(U.field({ label: 'Kg filled', value: '14.2', unit: 'kg', mode: 'decimal' }) + U.field({ label: 'Amount', opt: true, prefix: 'GHS', ph: '0.00', mode: 'decimal' }) + U.field({ label: 'Reason', textarea: true, value: 'Cylinder was 14.2 kg after re-weighing.' }) + U.field({ label: 'Supervisor code', opt: true, ph: 'Code' })) + '</div>',
      U.foot(U.btn('Send request', { go: 'pos-adjust-sent' })))),
    notes: { keep: ['Payment change stays possible: “Keep current payment method” is the default.', 'Changing kg recalculates at the original rate.', 'A POS admin approves every request.'] }
  });
  P.def('pos-adjust-sent', { app: 'pos', group: G.hist, title: 'Request an adjustment', state: 'pending', render: T(c => P.screens['pos-history'].render(c) + U.sheet('Request sent', '<p class="muted" style="margin:0 0 8px">Waiting for admin approval.</p>' + saleDetail(c, true))) });

  // ---------- SHIFT ----------
  const shiftOpt = () => S().more
    ? U.field({ label: 'Density', opt: true, value: '0.5412', unit: 'kg/L', mode: 'decimal' }) + U.field({ label: 'Tank weight', opt: true, ph: '0.00', unit: 'kg', mode: 'decimal' }) + U.field({ label: 'Notes', opt: true, textarea: true, ph: 'For the next person' })
    : U.moreLink('Add density, weight or notes', { act: 'posMore' });
  P.def('pos-shift-gate', { app: 'pos', group: G.shift, title: 'Checking your shift', state: 'loading', render: T(c => U.bar({ back: true, title: 'Shift' }) + U.loading('Checking your shift…')) });
  function startShift(c, err) {
    return sub(c, 'Start shift', U.chips(['Morning', 'Afternoon', 'Night'].map((t, i) => ({ label: t, on: i === 0 })), 'three', 'Shift') +
      '<div style="margin-top:24px">' + U.fields(U.field({ label: 'Opening meter', value: '482,113.60', unit: 'L', mode: 'decimal' }) + U.field({ label: 'Tank rotor', value: '62.5', unit: '%', mode: 'decimal' }) +
        (err ? U.field({ label: 'Density', opt: true, value: '0.62', unit: 'kg/L', err: 'Use 0.5000 to 0.5900 kg/L.' }) + U.field({ label: 'Tank weight', opt: true, ph: '0.00', unit: 'kg' }) : shiftOpt())) + '</div>',
      U.foot(U.btn('Start shift', { go: 'pos-shift' })), U.barAct('Sign out', { go: 'pos-signout' }));
  }
  P.def('pos-shift-start', { app: 'pos', group: G.shift, title: 'Start shift', render: T(c => startShift(c)), notes: { what: 'Two required readings. The optional ones stay folded.', try: ['Tap “Add density, weight or notes”.'], keep: ['Morning, Afternoon, Night preselected by Accra time.', 'Density and tank weight are optional. Missing density is never zero variance.'] } });
  P.def('pos-shift-start-error', { app: 'pos', group: G.shift, title: 'Start shift', state: 'validation', render: T(c => startShift(c, true)), notes: { what: 'The error sits under its field.' } });
  P.def('pos-shift', {
    app: 'pos', group: G.shift, title: 'Current shift', render: T(c => sub(c, 'Shift',
      U.big('Open since 06:02', 'Morning shift · 4 h 40 min') + (c.off ? U.notice('warn', 'cloud_off', 'Readings waiting to sync.') : '') +
      U.rows(U.kv('Sales', '14 · ' + M(4210.80)) + U.kv('Gas sold', '201.4 kg')) +
      U.sec('Opening readings', U.rows(U.kv('Meter', '482,113.60 L') + U.kv('Density', '0.5412') + U.kv('Tank rotor', '62.5 %'))),
      U.foot(U.btn('End shift', { kind: 'outline', go: 'pos-shift-end' })))),
    notes: { what: 'Shift status and opening readings. Ending the shift is its own screen.', keep: ['Closing meter cannot be lower than the opening meter.', 'Signing out never ends a shift.', 'Back stays blocked while closing readings are unsynced.'] }
  });
  const endShift = c => sub(c, 'End shift', U.fields(U.field({ label: 'Closing meter', value: '483,960.10', unit: 'L', mode: 'decimal', focus: true }) + U.field({ label: 'Tank rotor', value: '41.0', unit: '%', mode: 'decimal' }) + shiftOpt()), U.foot(U.btn('End shift', { kind: 'danger', go: 'pos-shift-end-confirm' })));
  P.def('pos-shift-end', { app: 'pos', group: G.shift, title: 'End shift', render: T(endShift), notes: { what: 'New screen: only the closing readings.' } });
  P.def('pos-shift-end-confirm', { app: 'pos', group: G.shift, title: 'End shift?', state: 'dialog', render: T(c => endShift(c) + U.dialog({ title: 'End morning shift?', body: 'You can’t edit readings after this.', rows: U.kv('Closing meter', '483,960.10 L') + U.kv('Dispensed', '1,846.50 L'), actions: U.dbtn('Cancel', { back: true }) + U.btn('End shift', { kind: 'danger', block: false, go: 'pos-shift-ended', replace: true }) })), notes: { what: 'New. Today the shift ends with no check.' } });
  P.def('pos-shift-ended', { app: 'pos', group: G.shift, title: 'Shift ended', state: 'pending sync', render: fullResult(c => ({ icon: c.off ? 'cloud_off' : 'check_circle', tone: c.off ? 'warn' : 'ok', title: 'Shift ended', line: c.off ? 'Saved. Stay signed in to sync.' : 'Readings synced.', actions: c.off ? '' : U.btn('Sign out', { go: 'pos-login' }) })) });
  P.def('pos-shift-none', { app: 'pos', group: G.shift, title: 'No active shift', state: 'empty', render: T(c => U.bar({ back: true, title: 'Shift' }) + U.empty('schedule', 'No open shift', 'Start one before you sell.', U.btn('Start shift', { small: true, block: false, go: 'pos-shift-start' }))), notes: { changed: ['Adds a Start shift button. Today this screen only offers Refresh.'] } });
  P.def('pos-signout', { app: 'pos', group: G.shift, title: 'Sign out with open shift', state: 'dialog', render: T(c => P.screens['pos-more'].render(c) + U.dialog({ title: 'Shift still open', body: 'Signing out does not end it.', actions: U.dbtn('Go to shift', { go: 'pos-shift' }) + U.dbtn('Cancel', { back: true }) + U.btn('Sign out', { kind: 'primary', block: false, go: 'pos-login' }) })) });

  // ---------- SUPERVISOR REPORTS ----------
  P.def('pos-sup-home', {
    app: 'pos', group: G.rep, title: 'Reports hub', roleHome: true, render: T(c => heroRoot(c, 'pos-sup-home',
      U.hero({ off: c.off, pending: pending(c), label: 'Sold today', n: M(8420.50), cap: '421 kg · ' + STATION, actions: [
        { icon: 'summarize', label: 'Reports', go: 'pos-reports', badge: 1 }, { icon: 'fact_check', label: 'Reviews', go: 'pos-reviews', badge: 2 },
        { icon: 'local_shipping', label: 'Top-ups', go: 'pos-topups', badge: 1 }, { icon: 'speed', label: 'Readings', go: 'pos-readings' }] }),
      U.sec('Needs you', U.rows(
        U.row({ icon: 'assignment_return', label: '16 Dec report', value: 'Returned', tone: 'err', go: 'pos-report-rejected' }) +
        U.row({ icon: 'fact_check', label: 'Kofi Boateng’s shift', value: 'Review', tone: 'warn', go: 'pos-review-detail' }) +
        U.row({ icon: 'local_shipping', label: 'Top-up 5,000 kg', value: 'Confirm', tone: 'warn', go: 'pos-topups' }))))),
    notes: { what: 'Today’s sales in the navy hero, four round actions, then the three things waiting for you.', roles: 'Supervisor and supervisor assistant. Head office approves reports outside the app.', try: ['Switch POS role to Cashier: Reports disappears.', 'Tap Reports.'] }
  });
  const REPORTS = [['18 Dec', 'Draft', 'muted', 8420.50, 'pos-report'], ['17 Dec', 'In review', 'warn', 9870.25, 'pos-report-sent'], ['16 Dec', 'Returned', 'err', 11240, 'pos-report-rejected'], ['15 Dec', 'Approved', 'ok', 10115, 'pos-report-approved']];
  P.def('pos-reports', {
    app: 'pos', group: G.rep, title: 'Daily reports', render: T(c => sub(c, 'Daily reports', (c.off ? U.notice('warn', 'cloud_off', 'Offline. Reports are read-only.') : '') +
      U.rows(REPORTS.map(r => U.row({ label: r[0], value: M(r[3]), vsub: r[1], vtone: r[2], go: r[4] })).join('')), '', c.off ? '' : U.barIcon('add', 'New report', { go: 'pos-report' })))
  });
  const reportTabs = on => U.tabs(['Summary', 'Credit', 'Accessories', 'Swap & Go'].map(t => ({ label: t, on: t === on, go: { Summary: 'pos-report', Credit: 'pos-report-credit', Accessories: 'pos-report-acc', 'Swap & Go': 'pos-report-swap' }[t] })));
  function reportScreen(c, o) {
    const ro = !!o.ro;
    const foot = ro ? '' : U.foot(U.btn(o.resubmit ? 'Resubmit' : 'Submit report', { go: c.off ? null : 'pos-report-submit', disabled: c.off }), c.off ? 'Needs internet' : '');
    return U.bar({ back: true, title: (o.date || '18 Dec') + ' report', off: c.off, right: ro ? '' : U.barAct('Save', { act: 'toastPos', arg: 'Draft saved.' }) }) + reportTabs(o.tab || 'Summary') + U.body(o.body, { top: true }) + foot;
  }
  function summaryBody(o) {
    o = o || {};
    const R = o.ro ? { readonly: true } : {};
    return (o.top || '') + U.big(M(25.50) + ' short', 'Banked ' + M(8395) + ' of ' + M(8420.50), { tone: 'warn' }) +
      U.fields(U.field(Object.assign({ label: 'Cash banked', prefix: 'GHS', value: '5,094.50', hint: '<span class="st-warn">' + M(25.50) + ' short</span>' }, R)) + U.field(Object.assign({ label: 'MoMo banked', prefix: 'GHS', value: '2,440.50' }, R)) + U.field(Object.assign({ label: 'Card banked', prefix: 'GHS', value: '860.00' }, R)) +
        U.field(Object.assign({ label: 'Note', textarea: true, value: 'Change given from the till for #EKCCJ-1519.' }, R))) +
      U.sec('', U.rows(U.row({ label: 'Waiting for a load', right: U.switchBtn(false, {}) }) + U.row({ label: 'Invoices', value: '2 · 1,500 kg', tone: 'muted', act: 'toastPos', arg: 'INV-8812 and INV-8820' }))) +
      U.sec('In POS', U.rows(U.kv('Cash', M(5120)) + U.kv('Mobile Money', M(2440.50)) + U.kv('Card', M(860)) + U.kv('Credit', M(1200))));
  }
  P.def('pos-report', { app: 'pos', group: G.rep, title: 'Daily report: summary', state: 'draft', render: T(c => reportScreen(c, { body: summaryBody() })), notes: { what: 'The difference is the one big number. Each field says only when it is short.', try: ['Tap the tabs.', 'Tap Submit report.', 'Switch Network to Offline.'], keep: ['Banking fields start blank and are required to submit.', 'A difference needs a note.', 'Today’s report opens at 18:00 Accra time.'] } });
  P.def('pos-report-credit', { app: 'pos', group: G.rep, title: 'Daily report: credit', state: 'draft', render: T(c => reportScreen(c, { tab: 'Credit', body: U.rows(U.row({ label: 'Tema Gas Distributors', sub: '4 × 14.5 kg · due 31 Dec', value: M(1200), act: 'toastPos', arg: 'Opens the credit entry.' })) + '<div style="margin-top:8px">' + U.moreLink('Add credit', { act: 'toastPos', arg: 'Opens a new credit entry.' }) + '</div>' })) });
  P.def('pos-report-acc', { app: 'pos', group: G.rep, title: 'Daily report: accessories', state: 'draft', render: T(c => reportScreen(c, { tab: 'Accessories', body: U.rows(U.row({ label: 'Regulator', sub: '2 × ' + M(85), value: M(170), act: 'toastPos', arg: 'Opens the item.' }) + U.row({ label: 'Gas hose', sub: '4 × ' + M(35), value: M(140), vsub: 'POS: 3', vtone: 'warn', act: 'toastPos', arg: 'Opens the item.' })) + '<div style="margin-top:8px">' + U.moreLink('Add item', { act: 'toastPos', arg: 'Opens a new item.' }) + '</div>' })) });
  P.def('pos-report-swap', { app: 'pos', group: G.rep, title: 'Daily report: Swap & Go', state: 'draft', render: T(c => reportScreen(c, { tab: 'Swap & Go', body: U.chips(['6 kg', '12.5 kg', '14.5 kg'].map((s, i) => ({ label: s, on: i === 2 })), 'three', 'Size') + '<div style="margin-top:24px">' + U.fields(U.field({ label: 'Swaps', value: '3', mode: 'numeric' }) + U.field({ label: 'Swap amount', prefix: 'GHS', value: '870.00' }) + U.field({ label: 'Outright sales', value: '1', mode: 'numeric' }) + U.field({ label: 'Outright amount', prefix: 'GHS', value: '650.00' })) + '</div>' })) });
  P.def('pos-report-submit', { app: 'pos', group: G.rep, title: 'Submit report?', state: 'dialog', render: T(c => reportScreen(c, { body: summaryBody() }) + U.dialog({ title: 'Submit report?', body: 'You can’t edit it after.', rows: U.kv('Sold', M(8420.50)) + U.kv('Banked', M(8395)) + U.kv('Short', M(25.50), { tone: 'warn' }), actions: U.dbtn('Cancel', { back: true }) + U.btn('Submit', { kind: 'primary', block: false, go: 'pos-report-sent', replace: true }) })) });
  P.def('pos-report-sent', { app: 'pos', group: G.rep, title: 'Report submitted', state: 'awaiting review', render: T(c => reportScreen(c, { ro: true, date: '17 Dec', body: summaryBody({ ro: true, top: U.rows(U.kv('Status', 'In review', { tone: 'warn' })) }) })) });
  P.def('pos-report-rejected', { app: 'pos', group: G.rep, title: 'Returned report', state: 'rejected', render: T(c => reportScreen(c, { resubmit: true, date: '16 Dec', body: summaryBody({ top: U.notice('err', 'assignment_return', 'Returned: cash does not match the till.') }) })) });
  P.def('pos-report-approved', { app: 'pos', group: G.rep, title: 'Approved report', state: 'approved', render: T(c => reportScreen(c, { ro: true, date: '15 Dec', body: summaryBody({ ro: true, top: U.rows(U.kv('Status', 'Approved', { tone: 'ok', vsub: 'Abena Osei · 16 Dec' })) }) })) });
  P.def('pos-report-closed', { app: 'pos', group: G.rep, title: 'Daily report', state: 'opens at 18:00', render: T(c => U.bar({ back: true, title: 'Today’s report' }) + U.empty('schedule', 'Opens at 6 pm', 'Earlier reports are in the list.', U.btn('Back', { kind: 'tonal', small: true, block: false, back: true }))) });

  const READ = [['18 Dec', '421 kg sold', '0.8 %', ''], ['17 Dec', '612 kg sold', '2.6 %', 'warn'], ['16 Dec', '589 kg sold', '1.1 %', ''], ['15 Dec', '540 kg sold', 'No density', 'muted']];
  const readList = sel => U.rows(U.row({ label: 'Over 2% only', right: U.switchBtn(false, {}) })) + U.sec('', U.rows(READ.map((r, i) => U.row({ label: r[0], sub: r[1], value: r[2], tone: r[3], go: 'pos-reading-detail', cls: sel && i === 1 ? 'sel' : '' })).join(''))) + U.btn('Load more', { kind: 'text', block: true });
  const readingDetail = () => U.big('2.6 %', 'Variance · above 2%', { tone: 'warn' }) +
    U.rows(U.kv('Actual sales', '612.4 kg') + U.kv('Dispensed', '1,164.20 L') + U.kv('Dispensed weight', '628.3 kg')) +
    U.sec('Dispenser', U.rows(U.kv('Opening meter', '480,949.40 L') + U.kv('Closing meter', '482,113.60 L') + U.kv('Opening density', '0.5398') + U.kv('Closing density', 'Not recorded', { tone: 'muted' }))) +
    U.sec('Tank', U.rows(U.kv('Opening rotor', '78.0 %') + U.kv('Closing rotor', '62.5 %') + U.kv('Tank drawdown', '640.1 kg')));
  P.def('pos-readings', {
    app: 'pos', group: G.rep, title: 'Daily readings', render: T(c => c.wide
      ? '<div class="panes"><div class="pane list">' + U.bar({ back: true, title: 'Daily readings' }) + U.body(readList(true), { top: true }) + '</div><div class="pane">' + U.bar({ title: '17 Dec' }) + U.body(readingDetail()) + '</div></div>'
      : sub(c, 'Daily readings', readList())),
    notes: { keep: ['Missing density shows “Not recorded”, never zero variance.', 'Variance is not rounded.'] }
  });
  P.def('pos-reading-detail', { app: 'pos', group: G.rep, title: 'Daily reading detail', render: T(c => c.wide ? P.screens['pos-readings'].render(c) : sub(c, '17 Dec', readingDetail())) });

  const REV = [['Kofi Boateng', '17 Dec · Afternoon', 'To review', 'warn'], ['Esi Quaye', '16 Dec · Night', 'To review', 'warn'], ['Ama Owusu', '14 Dec · Morning', 'Reviewed', 'muted']];
  const reviewList = sel => U.rows(REV.map((r, i) => U.row({ label: r[0], sub: r[1], value: r[2], tone: r[3], go: i === 2 ? 'pos-review-own' : 'pos-review-detail', cls: sel && i === 0 ? 'sel' : '' })).join(''));
  const reviewDetail = () => U.big('9.4 kg', 'Variance · Kofi Boateng', { tone: 'err' }) +
    U.rows(U.kv('Dispenser', '793.50 L') + U.kv('Tank drawdown', '351.2 kg') + U.kv('Density', 'Not recorded', { tone: 'muted' }) + U.row({ label: 'Note', sub: 'Pump 2 paused 20 min for a leak check.' })) +
    U.sec('', U.field({ label: 'Your review', textarea: true, value: 'Checked pump 2 log. Leak test used 9 kg.' }));
  P.def('pos-reviews', {
    app: 'pos', group: G.rep, title: 'Shift reviews', render: T(c => c.wide
      ? '<div class="panes"><div class="pane list">' + U.bar({ back: true, title: 'Shift reviews' }) + U.body(reviewList(true), { top: true }) + '</div><div class="pane">' + U.bar({ title: 'Afternoon · 17 Dec' }) + U.body(reviewDetail()) + U.foot(U.btn('Mark reviewed', { go: 'pos-review-confirm' })) + '</div></div>'
      : sub(c, 'Shift reviews', reviewList())),
    notes: { keep: ['A supervisor cannot review their own shift.', 'Review note is required.'] }
  });
  P.def('pos-review-detail', { app: 'pos', group: G.rep, title: 'Shift review detail', render: T(c => c.wide ? P.screens['pos-reviews'].render(c) : sub(c, 'Afternoon · 17 Dec', reviewDetail(), U.foot(U.btn('Mark reviewed', { go: 'pos-review-confirm' })))) });
  P.def('pos-review-own', { app: 'pos', group: G.rep, title: 'Shift review detail', state: 'own shift', render: T(c => U.bar({ back: true, title: 'Morning · 14 Dec' }) + U.empty('person', 'This is your shift', 'Ask another reviewer.')) });
  P.def('pos-review-confirm', { app: 'pos', group: G.rep, title: 'Mark reviewed?', state: 'dialog', render: T(c => P.screens['pos-review-detail'].render(c) + U.dialog({ title: 'Mark as reviewed?', body: '“Checked pump 2 log. Leak test used 9 kg.”', actions: U.dbtn('Cancel', { back: true }) + U.btn('Mark reviewed', { kind: 'primary', block: false, go: 'pos-reviews', replace: true }) })) });
  P.def('pos-topups', { app: 'pos', group: G.rep, title: 'Top-ups', render: T(c => sub(c, 'Top-up', U.big('5,000 kg', 'Waiting for you to confirm') + U.rows(U.kv('Delivered', '18 Dec, 08:15') + U.kv('Invoice', '#INV-8831')), U.foot(U.btn('Confirm top-up', { go: 'pos-topup-confirm' })))) });
  P.def('pos-topup-confirm', { app: 'pos', group: G.rep, title: 'Confirm top-up?', state: 'dialog', render: T(c => P.screens['pos-topups'].render(c) + U.dialog({ title: 'Confirm top-up?', body: 'Adds 5,000 kg to the reserve.', actions: U.dbtn('Cancel', { back: true }) + U.btn('Confirm', { kind: 'primary', block: false, back: true }) })) });

  // ---------- ME ----------
  P.def('pos-more', {
    app: 'pos', group: G.acct, title: 'Account (Me)', render: T(c => root(c, 'pos-more', 'Me', '',
      U.rows(U.row({ avatar: 'AO', label: USER, sub: ROLE_NAME[c.role] + ' · ' + STATION, go: 'pos-profile' })) +
      U.sec('', U.rows((canSell(c) ? U.row({ icon: 'schedule', label: 'Shift', go: 'pos-shift' }) : '') + U.row({ icon: 'key', label: 'Change password', go: 'pos-changepw' }) + U.row({ icon: 'logout', label: 'Sign out', go: canSell(c) ? 'pos-signout' : 'pos-login', chev: false }))) +
      '<p class="muted" style="text-align:center;font-size:13px;margin-top:32px">Version 1.7.0 (56) · Dev</p>'))
  });
  P.def('pos-profile', { app: 'pos', group: G.acct, title: 'My profile', render: T(c => sub(c, 'Profile', '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;padding:8px 0 16px"><span class="avatar lg">AO</span>' + U.btn('Change photo', { kind: 'text', act: 'toastPos', arg: 'Photo uploaded.' }) + '</div>' + U.rows(U.kv('Name', USER) + U.kv('Email', 'ama.owusu@anasset.co') + U.kv('Phone', '024 410 8823') + U.kv('Role', ROLE_NAME[c.role]) + U.kv('Station', STATION)))), notes: { changed: ['Role shows the station role, not the dealer ID.'] } });
  P.def('pos-changepw', { app: 'pos', group: G.acct, title: 'Change password', render: T(c => sub(c, 'Change password', U.fields(U.field({ label: 'Current password', type: 'password', value: '••••••••' }) + U.field({ label: 'New password', type: 'password', value: '••••••••••', hint: 'At least 8 characters' }) + U.field({ label: 'Confirm new password', type: 'password', value: '•••••••••', err: 'Passwords do not match.' })), U.foot(U.btn('Save', { disabled: true })))), notes: { changed: ['Errors show in red under the field.'] } });

  // ---------- SIGN IN & ACCESS ----------
  // ---------- SIGN IN (texts and rules from PosAuthViewModel, PosAuthRepository and the auth screens, 19 Dec 2026) ----------
  const mark = '<div class="mark"><img class="flame" src="assets/flame.png" alt=""><span class="ttl">ePOS</span></div>';
  const auth = (c, inner, back) => (back ? U.bar({ back: true }) : '') + '<div class="scroll" style="display:flex;flex-direction:column"><div class="auth"' + (back ? ' style="padding-top:8px"' : '') + '>' + (back ? '' : mark) + inner + '</div></div>';
  const eye = '<button class="ib" style="width:40px;height:40px;margin-right:-8px" aria-label="Show password">' + ic('visibility') + '</button>';
  // err: [kind, icon, text, locked, cleared]
  const loginInner = err => '<div><h1>Sign in</h1></div>' + (err ? U.notice(err[0], err[1], err[2]) : '') +
    U.fields(U.field({ label: 'Staff ID, email or phone', value: err && err[4] ? '' : 'AWD-0217', ph: 'Staff ID, email or phone' }) + U.field({ label: 'Password', type: 'password', value: err && err[4] ? '' : '••••••••••', trail: eye })) +
    '<div>' + U.btn('Sign in', { go: err && (err[3] || err[4]) ? null : 'pos-code', disabled: err && (err[3] || err[4]) }) + U.btn('Forgot password?', { kind: 'text', block: true, go: 'pos-forgot' }) + '</div>';
  const SENT = 'Enter the code sent to 024 ••• 8823 and a•••@anasset.co.';
  const otp = (digits, o) => '<div class="otp' + (o && o.err ? ' err' : '') + '" role="group" aria-label="Verification code">' + [0, 1, 2, 3, 4, 5].map(i => '<span' + (!(o && o.err) && i === digits.length - 1 ? ' class="on"' : '') + '>' + (digits[i] || '') + '</span>').join('') + '</div>';
  // Code screen for sign-in and reset. o: { reset, err, locked }
  const codeInner = o => '<div><h1>' + (o.reset ? 'Reset code' : 'Enter the code') + '</h1><p>' + SENT + '</p></div>' +
    (o.locked ? U.notice('warn', 'timer', 'Too many wrong codes. Wait 15 minutes before trying again.') : '') +
    otp(o.err ? '309174' : '309175', { err: o.err }) +
    (o.err ? '<div class="field err" style="margin-top:-12px"><div class="msg" role="alert">' + ic('error') + '<span>This code is wrong or has expired. Request a new code and try again.</span></div></div>' : '') +
    '<div>' + U.btn('Continue', { go: o.locked ? null : (o.reset ? 'pos-setpass-reset' : 'pos-access-loading'), replace: !o.reset, disabled: o.locked }) +
    '<div class="auth-links">' + (o.err ? U.btn('Resend code', { kind: 'text', act: 'toastPos', arg: 'A new code is on its way.' }) : '<span class="muted">Resend code in 42s</span>') + U.btn('Change details', { kind: 'text', back: true }) + '</div></div>';
  const checks = items => '<ul class="checks">' + items.map(x => '<li class="' + (x[1] ? 'ok' : '') + '">' + ic(x[1] ? 'check_circle' : 'radio_button_unchecked', 'sm') + x[0] + '</li>').join('') + '</ul>';
  const passInner = first => '<div><h1>' + (first ? 'Set your password' : 'Set new password') + '</h1><p>' + (first ? 'Choose your own password before you start.' : 'Your reset code is checked when you save.') + '</p></div>' +
    U.fields(U.field({ label: 'New password', type: 'password', value: '••••••••••', trail: eye }) + U.field({ label: 'Confirm new password', type: 'password', value: '••••••••••', trail: eye })) +
    checks([['At least 8 characters', true], ['Passwords match', true]]) +
    U.btn(first ? 'Set password' : 'Reset password', { go: first ? 'pos-access-loading' : 'pos-reset-done', replace: true });
  const CODE_REFS = [['Coinbase', '7e592019-490a-4a38-8b80-a470e473b84f', 'six boxes, “Resend code in 30”, and a way back under them'], ['OpenPhone', 'f6f93764-9f91-4177-ba8b-d5c78a4b9001', 'one line under the title says where the code went']];
  P.def('pos-splash', { app: 'pos', group: G.auth, title: 'Opening the app', render: c => '<div class="splash"><span class="disc"><img src="assets/flame.png" alt=""></span><span class="ttl">ePOS</span></div>',
    notes: { what: 'Navy screen with the flame and “ePOS”, as today (the app shows the flame and “POS” on navy).', keep: ['Goes to Home when a saved sign-in exists, otherwise to Sign in.'] } });
  P.def('pos-login', { app: 'pos', group: G.auth, title: 'Sign in', render: T(c => auth(c, loginInner())),
    notes: { what: 'Navy header with ePOS, then two fields and one button.', changed: ['“LOGIN” becomes “Sign in”, the usual Android word.', 'The app name shows as ePOS.'], keep: ['One field takes a staff ID, email or phone. The server decides which it is.', 'Sign in stays off until both fields are filled.', 'The password is never checked on the phone, only on the server.'], try: ['Tap Sign in.', 'Tap Forgot password?'] } });
  P.def('pos-login-error', { app: 'pos', group: G.auth, title: 'Sign in', state: 'wrong details', render: T(c => auth(c, loginInner(['err', 'error', 'Check your staff ID, email or phone number and password.']))) });
  P.def('pos-login-replaced', { app: 'pos', group: G.auth, title: 'Sign in', state: 'staff ID changed', render: T(c => auth(c, loginInner(['warn', 'badge', 'Your staff ID has changed. Ask your supervisor for your current ID, or use your email or phone.', false, true]))), notes: { keep: ['The fields are cleared, as today.'] } });
  P.def('pos-login-noaccess', { app: 'pos', group: G.auth, title: 'Sign in', state: 'no POS access', render: T(c => auth(c, loginInner(['err', 'block', 'This account does not have POS access. Ask your supervisor for help.']))) });
  P.def('pos-login-nocontact', { app: 'pos', group: G.auth, title: 'Sign in', state: 'no phone or email', render: T(c => auth(c, loginInner(['warn', 'contact_phone', 'No phone or email is saved for this account. Ask your supervisor to add one.']))) });
  P.def('pos-login-offline', { app: 'pos', group: G.auth, title: 'Sign in', state: 'offline', render: T(c => auth(c, loginInner(['warn', 'wifi_off', 'No connection. Reconnect and try again.']))) });
  P.def('pos-login-limit', { app: 'pos', group: G.auth, title: 'Sign in', state: 'too many requests', render: T(c => auth(c, loginInner(['warn', 'timer', 'Too many requests. Wait before trying again.', true]))), notes: { keep: ['Sign in stays off until the wait ends (60 seconds, or what the server says).'] } });
  P.def('pos-code', { app: 'pos', group: G.auth, title: 'Enter the code', render: T(c => auth(c, codeInner({}), true)),
    notes: { what: 'Six boxes for the code. Resend and Change details sit under the button.', keep: ['The code has 6 digits.', 'It goes to the phone and email the server names.', 'Resend waits 60 seconds.', 'Change details goes back to Sign in.'], try: ['Tap Continue.'], refs: CODE_REFS } });
  P.def('pos-code-wrong', { app: 'pos', group: G.auth, title: 'Enter the code', state: 'wrong code', render: T(c => auth(c, codeInner({ err: true }), true)) });
  P.def('pos-code-locked', { app: 'pos', group: G.auth, title: 'Enter the code', state: 'too many wrong codes', render: T(c => auth(c, codeInner({ locked: true }), true)), notes: { keep: ['Too many wrong codes blocks for 15 minutes.'] } });
  P.def('pos-forgot', { app: 'pos', group: G.auth, title: 'Forgot password', render: T(c => auth(c, '<div><h1>Forgot password</h1><p>Enter your staff ID, email or phone number.</p></div>' + U.field({ label: 'Staff ID, email or phone', value: 'AWD-0217', focus: true }) + U.btn('Continue', { go: 'pos-reset-code' }), true)), notes: { try: ['Tap Continue.'] } });
  P.def('pos-reset-code', { app: 'pos', group: G.auth, title: 'Reset code', render: T(c => auth(c, codeInner({ reset: true }), true)), notes: { keep: ['The reset code is checked when the new password is saved, as today.'] } });
  P.def('pos-setpass-first', { app: 'pos', group: G.auth, title: 'Set your password', state: 'first sign-in', render: T(c => auth(c, passInner(true))), notes: { what: 'Two fields. The two rules tick green as they are met.', keep: ['Shown when the server asks for a first password.', 'At least 8 characters. Both fields must match.'] } });
  P.def('pos-setpass-reset', { app: 'pos', group: G.auth, title: 'Set new password', state: 'reset', render: T(c => auth(c, passInner(false), true)) });
  P.def('pos-reset-done', { app: 'pos', group: G.auth, title: 'Password saved', state: 'success', render: fullResult(c => ({ icon: 'check_circle', tone: 'ok', title: 'Password saved', line: 'Sign in with your new password.', actions: U.btn('Go to sign in', { go: 'pos-login', replace: true }) })), notes: { keep: ['The cashier is not signed in by this. They sign in again.'] } });
  P.def('pos-access-loading', { app: 'pos', group: G.auth, title: 'Checking station access', state: 'loading', render: T(c => U.loading('Checking station access…')), mount: () => setTimeout(() => { if (P.cur === 'pos-access-loading') P.go('pos-home', {}, true); }, 1200), notes: { keep: ['Home stays hidden until station access loads.'] } });
  P.def('pos-restricted', { app: 'pos', group: G.auth, title: 'Station access required', state: 'blocked', render: T(c => U.empty('lock', 'Station access required', 'Your station membership is incomplete. Contact an administrator.', U.btn('Retry', { small: true, block: false, go: 'pos-access-loading', replace: true }) + U.btn('Sign out', { kind: 'text', small: true, block: false, go: 'pos-login', replace: true }))), notes: { keep: ['Retry and Sign out, as today.', 'Other messages: “Your station role does not have POS access.” and “Connect to the internet to load station access.”'] } });
})();
