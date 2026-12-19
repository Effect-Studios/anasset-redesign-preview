/* Design system page, rendered inside the device so theme and text size apply. */
(function () {
  'use strict';
  const ic = U.ic;
  function sheet(c) {
    const sw = (name, v, hex) => U.row({ label: name, sub: hex, right: '<span style="width:40px;height:40px;border-radius:12px;background:var(' + v + ');border:1px solid var(--line);flex:none"></span>' });
    const body =
      U.big('One job per screen', 'One big number. One column. One button.') +
      U.sec('Rules', U.rows([
        ['looks_one', 'One job per screen'], ['tag', 'One big number, shown once'], ['view_agenda', 'One column, rows with dividers'],
        ['smart_button', 'One button, always at the bottom'], ['short_text', 'Labels of 1 to 3 words'], ['error', 'Show problems only, in one line']
      ].map(r => U.row({ icon: r[0], label: r[1] })).join(''))) +
      U.sec('Colour', U.rows(sw('Primary · Anasset navy', '--primary', '#0F2493') + sw('Text', '--ink', '#141414') + sw('Secondary text', '--muted', '#6E6E6E') + sw('Divider', '--line', '#EBEBEB') + sw('Done', '--ok', '#067647') + sw('Waiting', '--warn', '#B54708') + sw('Problem', '--err', '#D92D20'))) +
      U.sec('Type', U.big('GHS 560.80', 'Big number · Urbanist 40') + U.rows(U.row({ label: 'Row label · Inter 16', value: 'Value · 16' }) + U.row({ label: 'Two lines only when needed', sub: 'Second line · 14 · grey' }))) +
      U.sec('Choices', U.chips(['6 kg', '12.5 kg', '14.5 kg', '50 kg'].map((z, i) => ({ label: z, on: i === 2 })), 'two') + U.rows(U.row({ label: 'Cylinders', right: U.stepper(2, {}, {}) }))) +
      U.sec('Fields', U.fields(U.field({ label: 'Kg filled', value: '14.5', unit: 'kg' }) + U.field({ label: 'Density', opt: true, value: '0.62', unit: 'kg/L', err: 'Use 0.5000 to 0.5900 kg/L.' }))) +
      U.sec('Problem line', U.notice('warn', 'cloud_off', '2 sales waiting to send.', U.btn('Retry', { kind: 'text' })) + U.notice('err', 'error', 'Search failed.', U.btn('Retry', { kind: 'text' }))) +
      U.sec('Buttons', '<div class="vstack" style="gap:8px">' + U.btn('Confirm sale', { amt: 'GHS 560.80' }) + U.btn('Tonal', { kind: 'tonal' }) + U.btn('Text button', { kind: 'text', block: true }) + U.btn('Not ready', { disabled: true }) + '</div>');
    return U.bar({ back: true, title: 'Design system' }) + U.body(body, { top: true });
  }
  const notes = { what: 'The simple system shared by both apps. Switch Theme and Text to check dark mode and 130% text.', changed: ['White page, rows and dividers. No cards, pills or tinted boxes.'] };
  P.def('pos-system', { app: 'pos', group: 'Design system', title: 'Rules, colour and parts', render: c => sheet(c), notes });
  P.def('drv-system', { app: 'driver', group: 'Design system', title: 'Rules, colour and parts', render: c => sheet(c), notes });
})();
