// Sprachumschaltung DE/EN: übersetzt die fertig gerenderte Oberfläche (Textknoten + placeholder/title) per Wörterbuch und Mustern.
const NX_LANG = localStorage.getItem('nexus.lang') || ((navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en');
(() => {
  if (NX_LANG !== 'en') return;
  document.documentElement.lang = 'en';
  const D = window.NX_EN || {};
  const tr = s => { if (D[s] !== undefined) return D[s]; const k = s.trim(), x = D[k]; return x === undefined ? undefined : s.replace(k, () => x); }; // Leerzeichen am Rand (z. B. vor Links) behalten
  const sym = x => (window.NXSYM && window.NXSYM !== '€' && typeof x === 'string' ? x.replace(/ €$/, ' ' + window.NXSYM) : x); // Feldnamen wie „Amount €“ in der gewählten Währung
  const t = s => { const x = tr(s); if (x !== undefined) return sym(x); const p = pat(s); return sym(p ?? s); };
  const parts = (s, sep) => { const a = s.split(sep); const b = a.map(x => tr(x) ?? pat(x) ?? x); return b.some((x, i) => x !== a[i]) ? b.join(sep) : null; };
  // Betrag in jeder Anzeigewährung (en-US/en-IE): €1.00, $1.00, £1.00, CA$1.00, A$1.00, CHF 1.00, auch negativ
  const US = /^en-us\b/i.test(navigator.language || ''); // US: „Tax“ statt „VAT“
  const AMT = '-?(?:€|\\$|£|CA\\$|A\\$|CHF\\s?)[\\d.,]+';
  // Name mit Zusatz in Klammern („Handyvertrag (Mobilfunk)“): beide Teile übersetzen, unbekannte Namen bleiben
  const tn = s => { const m = s.match(/^(.+) \((.*)\)$/); return m ? `${t(m[1])} (${t(m[2])})` : t(s); };
  const WD = { 'Mo.': 'Mon', 'Di.': 'Tue', 'Mi.': 'Wed', 'Do.': 'Thu', 'Fr.': 'Fri', 'Sa.': 'Sat', 'So.': 'Sun' };
  const P = [
    [/^in (\d+) T$/, (m, n) => `in ${n} d`], [/^seit (\d+) T$/, (m, n) => `${n} d overdue`],
    [/^(.+) \((\d+) T\)$/, (m, a, n) => tr(a) && `${tr(a)} (${n} d)`], [/^(.+) · (\d{1,2}[./]\d{1,2}[./]\d{4})$/, (m, a, d) => tr(a) && `${tr(a)} · ${d}`],
    [/^Bearbeiten: (.+)$/, (m, a) => 'Edit: ' + t(a)], [/^Neu: (.+)$/, (m, a) => 'New: ' + t(a)], [/^(.+) 🔒$/, (m, a) => t(a) + ' 🔒'],
    [/^🔒 (.+) nötig$/, (m, a) => `🔒 ${a} required`], [/^Für: (.+)$/, (m, a) => 'For: ' + a.split(/( und |, )/).map(x => x === ' und ' ? ' and ' : x === ', ' ? x : t(x)).join('')],
    [/^Erweiterung aktivieren \((.+)\)$/, (m, a) => `Activate extension (${a.replace('/Monat', '/month').replace('einmalig', 'one-time')})`],
    [/^Automation: (.+)$/, (m, a) => 'Automation: ' + t(a)], [/^Regeln: (.+)$/, (m, a) => 'Rules: ' + a.split(/(, | · )/).map(x => /^(, | · )$/.test(x) ? x : x === 'Posteingang' ? 'Inbox' : x === 'Packlisten' ? 'Packing lists' : t(x)).join('')],
    [/^(.+) €\/Monat$/, (m, a) => tr(a) && `${tr(a)} ${window.NXSYM || '€'}/month`], [/^(Ausgaben|Einnahmen|Bisher) (\d{4}-\d{2})$/, (m, a, d) => ({ Ausgaben: 'Expenses', Einnahmen: 'Income', Bisher: 'So far' })[a] + ' ' + d],
    [/^Tag (\d+) von (\d+)$/, (m, a, b) => `Day ${a} of ${b}`], [/^KW ab (.+)$/, (m, a) => 'Week from ' + a], [/^Fixkosten (.+)\/Monat$/, (m, a) => `Fixed costs ${a}/month`],
    [/^(Gesamt|Netto|Datum) (.+)$/, (m, a, b) => ({ Gesamt: 'Total', Netto: 'Net', Datum: 'Date' })[a] + ' ' + b], [/^USt (.+)$/, (m, a) => (US ? 'Tax ' : 'VAT ') + a], [/^gültig bis (.+)$/, (m, a) => 'valid until ' + a], [/^zahlbar bis (.+)$/, (m, a) => 'due by ' + a],
    [/^Richtwert (.+)$/, (m, a) => 'Guide value ' + a], [/^(\d+) (Einträge|überfällig|Rechnungen|offen|überschritten|Aufträge)$/, (m, n, a) => `${n} ${({ Einträge: n === '1' ? 'entry' : 'entries', überfällig: 'overdue', Rechnungen: 'invoices', offen: 'open', überschritten: 'exceeded', Aufträge: 'jobs' })[a]}`],
    [/^(\d+)× · zuletzt (.+)$/, (m, n, d) => `${n}× · last ${d}`], [/^(.+) Std\/Woche nötig$/, (m, a) => `${a} h/week needed`], [/^(\d+) Kunden · 12 Monate (.+)$/, (m, n, a) => `${n} customers · 12 months ${a}`],
    [/^(\d+) Artikel günstiger zu haben$/, (m, n) => `${n} item(s) available cheaper`], [/^(\d+) Std$/, (m, n) => `${n} h`], [/^(\d+) Zeilen gefunden\.$/, (m, n) => `${n} rows found.`],
    [/^(Mo\.|Di\.|Mi\.|Do\.|Fr\.|Sa\.|So\.), (.+)$/, (m, a, d) => `${WD[a]}, ${d}`], [/^(.+) · (Free|Business Pro|Business Enterprise|Consumer Premium)$/, (m, a, b) => `${a === 'Gast' ? 'Guest' : a} · ${b}`],
    [/^Kündigen oder behalten: (.+)$/, (m, a) => 'Cancel or keep: ' + tn(a)], [/^Garantie läuft ab: (.+) – Mängel jetzt melden$/, (m, a) => `Warranty ends: ${t(a)} – report defects now`], [/^Wartung: (.+)$/, (m, a) => 'Maintenance: ' + t(a)],
    [/^Impfung (.*) für (.+) – Termin bei (.+)$/, (m, a, b, c) => `Vaccination ${t(a)} for ${b} – appointment at ${t(c)}`], [/^Zahlungserinnerung: (\S+) an (.+) \((.+)\)$/, (m, a, b, c) => `Payment reminder: ${a} to ${b} (${c})`],
    [/^Nachbestellen: (.+) \(Bestand (.+)\) bei (.+)$/, (m, a, b, c) => `Reorder: ${t(a)} (stock ${b}) from ${t(c)}`], [/^Reise nach (.+): Dokumente, Packliste, Check-in$/, (m, a) => `Trip to ${t(a)}: documents, packing list, check-in`],
    [/^(.+) läuft ab: (.+)$/, (m, a, b) => `${t(a)} expires: ${t(b)}`], [/^Miete offen: (.+) \((.+)\) – (\d+) Monat\(e\)$/, (m, a, b, n) => `Rent overdue: ${t(a)} (${t(b)}) – ${n} month(s)`],
    [/^Nachhaken: (.+) bei (.+) \((.+)\)$/, (m, a, b, c) => `Follow up: ${t(a)} with ${t(b)} (${c})`], [/^Verlängern oder kündigen: (.+) \((.+)\/Jahr\)$/, (m, a, b) => `Renew or cancel: ${t(a)} (${b}/year)`],
    [/^Budget (.+) überschritten: (.+) von (.+)$/, (m, a, b, c) => `Budget ${t(a)} exceeded: ${b} of ${c}`], [/^Chance nachfassen: (.+?)(?: – (.+))?$/, (m, a, b) => `Follow up opportunity: ${t(a)}` + (b ? ` – ${t(b)}` : '')], [/^Lernziel (.+): Stufe (\d+) erreichen$/, (m, a, n) => `Learning goal ${t(a)}: reach level ${n}`], [/^spart (.+)$/, (m, a) => 'saves ' + a], [/^Angebot abgeben: (.+) \((.+)\)$/, (m, a, b) => `Submit bid: ${t(a)} (${t(b)})`], [/^Angebot schreiben für (.+)$/, (m, a) => 'Write quote for ' + a],
    [/^\((.+)\): Marge (.+), also (.+) Rohertrag auf (.+)\.$/, (m, a, b, c, d) => `(${a}): margin ${b}, i.e. ${c} gross profit on ${d}.`], [/^(.+) \((.+)\/(Std|Stk|Monat|m²|Tag)\)$/, (m, a, b, u) => tr(a) && `${tr(a)} (${b}/${({ Std: 'h', Stk: 'pc', Monat: 'month', 'm²': 'm²', Tag: 'day' })[u]})`],
    [/^(\d+) neue Aufgaben$/, (m, n) => `${n} new tasks`], [/^(\d+) Termine exportiert$/, (m, n) => `${n} events exported`], [/^(\d+) importiert, (\d+) doppelt, (\d+) ohne Datum\/Betrag$/, (m, a, b, c) => `${a} imported, ${b} duplicates, ${c} without date/amount`],
    [/^\+ (.+)$/, (m, a) => '+ ' + t(a)], [/^(\d+) Monat\(e\) offen = (.+)$/, (m, n, a) => `${n} month(s) open = ${a}`],
    [/^(ab )?([\d,–]+) €\/Monat$/, (m, ab, a) => `${ab ? 'from ' : ''}€${a.replace(/,/g, '.')}/month`], [/^(Angebot|Rechnung) (\S+-\d{4}-\d+)$/, (m, a, b) => `${a === 'Angebot' ? 'Quote' : 'Invoice'} ${b}`],
    [new RegExp(`^(.+) (${AMT})$`), (m, a, b) => tr(a) && `${tr(a)} ${b}`], [/^(.+) pro Monat$/, (m, a) => a + ' per month'], [/^(.+) (jährlich|monatlich)$/, (m, a, b) => `${a} ${b === 'jährlich' ? 'yearly' : 'monthly'}`],
    [/^(.+) \/ (Std|Stk|Monat|m²|Tag)$/, (m, a, u) => `${a} / ${({ Std: 'h', Stk: 'pc', Monat: 'month', 'm²': 'm²', Tag: 'day' })[u]}`],
    [/^(\d+) T$/, (m, n) => `${n} d`], [/^(\d+) J\.$/, (m, n) => `${n} y`], [/^(\d+) gewonnen$/, (m, n) => `${n} won`], [/^(\d+) verloren$/, (m, n) => `${n} lost`],
    [/^([\d,]+) € einmalig$/, (m, a) => `€${a.replace(',', '.')} one-time`], [/^unter (\d+) % Marge$/, (m, n) => `below ${n} % margin`],
    [/^Letztes Backup vor (\d+) Tagen\.$/, (m, n) => `Last backup ${n} days ago.`],
    [/^Eingerichtet: (.+)$/, (m, a) => 'Set up: ' + t(a)],
    [/^(\d+) Einträge hinzugefügt$/, (m, n) => `${n} entries added`],
    [/^((?:RE|AN)-\d{4}-\d+) angelegt$/, (m, n) => `${n} created`], [/^Rechnung (\S+) erstellt$/, (m, n) => `Invoice ${n} created`],
    [/^(.+): (\d+) neue Aufgaben oder Einträge\.$/, (m, a, n) => `${t(a)}: ${n} new tasks or entries.`],
    [/^: (\d+) Abbuchungen, zusammen (.+)$/, (m, n, x) => `: ${n} charges, ${x} in total`],
    [/^: (.+) am (.+) · mögliche Verlängerung um (.+)$/, (m, a, d, r) => `: ${a} on ${d} · may renew around ${r}`],
    [/^Preis (erhöht|gesenkt): (.+)$/, (m, k, x) => `Price ${k === 'erhöht' ? 'increased' : 'decreased'}: ${x}`],
    [/^(\d+) von (\d+)$/, (m, a, b) => `${a} of ${b}`], [/^live auf (.+)$/, (m, x) => `live on ${x}`], [/^(\d+) Produkte geladen$/, (m, n) => `${n} products loaded`],
    [/^Verkäufe (\S+)( \(30 T\))?$/, (m, n, t) => `Sales ${n}${t ? ' (30 d)' : ''}`], [/^Umsatz (.+)$/, (m, x) => `Revenue ${x}`],
    [/^(\d+) wiederkehrende Rechnungen erstellt$/, (m, n) => `${n} recurring invoices created`],
    [/^(\d+) Einträge importiert$/, (m, n) => `${n} entries imported`],
    [/^Aktiviert: (.+)$/, (m, a) => 'Activated: ' + a],
  ];
  function pat(s) { const k = s.trim(); for (const [re, f] of P) { const m = k.match(re); if (m) { const r = f(...m); if (r) return s.replace(k, r); } } const sp = k.includes(' · ') && parts(k, ' · '); return sp ? s.replace(k, sp) : null; }
  window.nxT = t;
  const seen = new WeakMap();
  function run(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const todo = [];
    while ((n = w.nextNode())) { const v = n.nodeValue; if (!v.trim() || seen.get(n) === v || n.parentElement?.closest('script,style,textarea')) continue; todo.push(n); }
    for (const n of todo) { const v = n.nodeValue, r = t(v); if (r !== v) { const o = n.parentElement; if (o && o.tagName === 'OPTION' && !o.hasAttribute('value')) o.setAttribute('value', o.text); n.nodeValue = r; } seen.set(n, n.nodeValue); } // Option ohne value: deutscher Wert bleibt, nur der Text wird übersetzt
    (root.querySelectorAll ? root : document).querySelectorAll('[placeholder],[title],[aria-label],[data-l]').forEach(e => ['placeholder', 'title', 'aria-label', 'data-l'].forEach(a => { const v = e.getAttribute(a); if (v) { const r = t(v); if (r !== v) e.setAttribute(a, r); } }));
  }
  const go = () => { if (document.body) run(document.body); const nt = t(document.title); if (nt !== document.title) document.title = nt; };
  new MutationObserver(() => go()).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  document.addEventListener('DOMContentLoaded', go);
  const origAlert = window.confirm; window.confirm = m => origAlert(t(m));
})();
