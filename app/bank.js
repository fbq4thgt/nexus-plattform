// Bank-CSV und Abo-Erkennung ohne App-Zustand: genutzt von der App (app.js) und vom kostenlosen Abo-Finder (tools/).
window.NXBank = (() => {
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => iso(new Date());
const parseD = s => s ? new Date(s + 'T00:00:00') : null;
const addMonths = (s, n) => { const d = parseD(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const num = v => Number(String(v ?? '').replace(',', '.')) || 0;
const yearCost = r => num(r.cost) * (r.interval === 'jährlich' ? 1 : 12);
function toIso(d, m, y) { y = +y < 100 ? 2000 + +y : +y; return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
function parseCSV(text) {
  text = text.replace(/^\uFEFF/, ''); const first = text.split(/\r?\n/).find(l => l.trim()) || '';
  const sep = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x.trim())) rows.push(row); row = []; } else cur += c; }
  row.push(cur); if (row.some(x => x.trim())) rows.push(row);
  return rows;
}
// Betrag mit beliebiger Währung ($, £, CHF …), deutsch (1.234,56) oder englisch (1,234.56); Minus auch als (15.49), 15.49- oder 15.49 DR.
function deNum(v) {
  v = String(v ?? '').trim(); if (!/\d/.test(v)) return v ? NaN : 0;
  const neg = /^\(.*\)$|-$|\bDR$/i.test(v); v = v.replace(/\b[CD]R$/i, '').replace(/[^\d.,+-]/g, '').replace(/(.)-$/, '$1');
  if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else v = v.replace(/,/g, '');
  const n = Number(v); return isFinite(n) ? (neg ? -Math.abs(n) : n) : NaN;
}
const MON = { jan: 1, feb: 2, mar: 3, 'mär': 3, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12 };
const usPref = () => typeof navigator !== 'undefined' && /^en-us\b/i.test(navigator.language || '');
// us: Datei schreibt Monat/Tag/Jahr (siehe usDates); ohne Angabe gilt die Browsersprache (en-US = Monat/Tag), sonst Tag/Monat/Jahr wie in UK/IE/EU.
// Eindeutige Daten (Zahl über 12) gelten immer so, wie sie dastehen. Uhrzeit dahinter wird ignoriert; auch „03 Dec 2026“ und „Dec 3, 2026“.
function anyDate(v, us = usPref()) {
  v = String(v || '').trim().replace(/[ T]\d{1,2}:\d{2}(:\d{2})?.*$/, ''); let m = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/); if (m) return toIso(m[1], m[2], m[3]);
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (m) return (us && +m[1] <= 12) || +m[2] > 12 ? toIso(m[2], m[1], m[3]) : toIso(m[1], m[2], m[3]);
  m = v.match(/^(\d{1,2})[ -]([a-zä]{3})[a-z]*\.?[ -](\d{2,4})$/i); if (m && MON[m[2].toLowerCase()]) return toIso(m[1], MON[m[2].toLowerCase()], m[3]);
  m = v.match(/^([a-zä]{3})[a-z]*\.? (\d{1,2}),? (\d{4})$/i); if (m && MON[m[1].toLowerCase()]) return toIso(m[2], MON[m[1].toLowerCase()], m[3]);
  m = v.match(/^(\d{4})[-\/](\d{2})[-\/](\d{2})/); return m ? `${m[1]}-${m[2]}-${m[3]}` : '';
}
// Schrägstrich-Daten: Zahl über 12 an zweiter Stelle = Monat/Tag/Jahr, an erster Stelle = Tag/Monat/Jahr.
// Ohne Beleg (alle Tage ≤ 12) entscheidet die Browsersprache: en-US liest Monat/Tag.
function usDates(rows, col, pref = usPref()) {
  if (col < 0) return false; let us = false, eu = false;
  for (const r of rows) { const m = String(r[col] || '').trim().match(/^(\d{1,2})\/(\d{1,2})\//); if (m) { if (+m[2] > 12) us = true; if (+m[1] > 12) eu = true; } }
  return us || (!eu && pref);
}
function detectCols(head) {
  let skip = []; const f = (...res) => { for (const re of res) { const i = head.findIndex((h, j) => re.test(h) && !skip.includes(j)); if (i >= 0) return i; } return -1; };
  // Getrennte Spalten für Ab- und Zugänge (Capital One, Citi, Lloyds, Nationwide); „Debit Amount“ ist dann kein Betrag mit Vorzeichen.
  const out = f(/^\s*(debit( amount)?|paid out|money out|withdrawals?( amount)?|ausgang|soll|belastung)\s*$/i), inc = f(/^\s*(credit( amount)?|paid in|money in|deposits?( amount)?|eingang|haben|gutschrift)\s*$/i); skip = [out, inc];
  // Empfänger zuerst; eine getrennte Auftraggeber-Spalte (DKB) gilt nur für Eingänge. Betrag exakt vor „Ursprungsbetrag“ (Sparkasse).
  const party = f(/beg(ü|ue|u)nstigt/i, /empf(ä|ae|a)nger/i, /zahlungsbeteiligt|partner name|payee/i, /\bname\b/i, /zahlungspflichtig|auftraggeber/i), payer = f(/zahlungspflichtig|auftraggeber/i);
  return { date: f(/buchungstag|buchungsdatum|^buchung$|booking date/i, /^(datum|date)\b/i, /datum|date/i, /valuta|wertstellung/i), desc: f(/verwendung|zweck/i, /payment reference/i, /beschreib|description/i, /buchungstext/i, /memo|narrative|merchant|details?$/i), party, payer: payer === party ? -1 : payer, amount: f(/^\s*(betrag|amount)\b/i, /betrag|amount/i, /umsatz|summe/i), out, in: inc };
}
// Kopfzeile = die Zeile (unter den ersten 40) mit den meisten erkannten Spalten; Vorspann-Zeilen (ING, DKB, comdirect) fallen so heraus.
function findHeader(rows) { let hi = 0, best = -1; rows.slice(0, 40).forEach((r, i) => { const d = detectCols(r); if (d.date < 0 || (d.amount < 0 && d.out < 0)) return; const sc = Object.values(d).filter(x => x >= 0).length; if (sc > best) { best = sc; hi = i; } }); return hi; }
// Deutsche und US/UK-Händler. Reihenfolge zählt (erster Treffer); Lebensmittel/Mobilität/Freizeit fallen aus der Abo-Suche (groups).
const CATS = [[/gehalt|lohn|salary|payroll|direct dep|wages|paycheck/i, 'Gehalt'], [/miete|nebenkosten|strom|gas(?! ?station)|wasser|\brent\b|mortgage|electric|utilit|water|council tax|comcast|xfinity|spectrum|at&t|british gas|octopus energy/i, 'Wohnen'],
  [/rewe|edeka|aldi|lidl|netto|penny|kaufland|supermarkt|walmart|kroger|costco|safeway|whole foods|trader joe|publix|wegmans|albertsons|food lion|tesco|sainsbury|asda|morrisons|waitrose|grocer/i, 'Lebensmittel'],
  [/uber ?eats|doordash|grubhub|deliveroo|just eat|starbucks|mcdonald|restaurant|\bcafe\b|\bbar\b|cinema|\bamc\b|ticketmaster/i, 'Freizeit'],
  [/aral|shell|esso|tank|deutsche bahn|\bdb\b|bvg|mvg|ticket|chevron|exxon|\bmobil\b|\bbp\b|texaco|speedway|\buber\b|\blyft\b|\btfl\b|trainline|amtrak|parking|gas station/i, 'Mobilität'],
  [/versicherung|allianz|huk|ergo|insurance|geico|state farm|progressive|allstate|aviva|direct line|admiral/i, 'Versicherung'],
  [/netflix|spotify|disney|amazon prime|abo|hulu|\bhbo\b|youtube|paramount|peacock|audible|patreon|icloud|dropbox|adobe|microsoft|openai|chatgpt|duolingo|subscription|membership|gym/i, 'Abos'], [/apotheke|arzt|praxis|pharmacy|\bcvs\b|walgreens|rite aid|boots|doctor|dental|clinic|hospital/i, 'Gesundheit']];
function catGuess(t) { const c = CATS.find(([re]) => re.test(t)); return c ? c[1] : 'Sonstiges'; }
// Kartenabrechnungen hängen je Buchung Datum, Telefonnummer oder Referenz an ("SPOTIFY 877-778-1161 01/15", "Amazon Prime*2A3B4C"): weg damit, sonst zerfällt ein Abo in Einzelbuchungen.
function payee(desc) { const d = String(desc || '').split(' – ')[0], s = d.replace(/\*\s*[a-z0-9]{4,}/gi, ' ').replace(/\b\d{1,2}[\/.]\d{1,2}([\/.]\d{2,4})?\b|\+?\d[\d -]{6,}\d|\b(?=[a-z]*\d)[a-z0-9]{6,}\b|\b\d{4,}\b/gi, ' '); return key(s) || key(d); }
function key(desc) { return String(desc || '').toLowerCase().replace(/\b(gmbh|ag|se|kg|ltd|inc|co|mbh|sarl|b\.v\.)\b|[^a-zäöüß0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }
// Sammel-Empfänger: dahinter stecken oft mehrere Abos mit wechselnden Beträgen.
const AGG = /paypal|apple\.com|itunes|app store|google( play|\*| payment)|klarna|amazon (digital|marketplace)|amzn mktp/i;
function groups(tx) { const g = {}; tx.filter(r => r.kind !== 'Einnahme' && r.date && !['Lebensmittel', 'Mobilität', 'Freizeit'].includes(r.cat)).forEach(r => { const k = payee(r.desc); if (k) (g[k] ||= []).push(r); }); return g; }
// Was das Muster nicht sicher erkennt, aber geprüft werden sollte: Sammel-Empfänger und einzelne größere Zahlungen, die jährlich wiederkommen könnten.
function hints(tx) {
  const agg = [], yearly = [], from = addMonths(today(), -13);
  for (const rs of Object.values(groups(tx))) {
    const last = rs.reduce((a, r) => r.date > a.date ? r : a), name = last.desc.split(' – ')[0], sum = rs.reduce((a, r) => a + num(r.amount), 0);
    if (AGG.test(last.desc)) { if (rs.length >= 2) agg.push({ name, n: rs.length, sum: Math.round(sum * 100) / 100 }); continue; }
    if (rs.length === 1 && num(last.amount) >= 30 && last.date >= from && (['Versicherung', 'Abos'].includes(last.cat) || /versicherung|software|lizenz|licen[cs]e|adobe|microsoft|domain|hosting|jahres|annual|yearly|mitglied/i.test(last.desc))) yearly.push({ name, cost: num(last.amount), date: last.date, renew: addMonths(last.date, 12) });
  }
  return { agg: agg.sort((a, b) => b.sum - a.sum), yearly: yearly.sort((a, b) => a.renew.localeCompare(b.renew)) };
}
// Miete, Hypothek, Kredit-/Darlehensraten: wiederkehrend, aber kein kündbares Abo → als „fixed“ markiert, die App zeigt sie getrennt.
const FIXED = /\b(miete|kaltmiete|warmmiete|rent|mortgage|hypothek\w*|darlehen\w*|kredit|kreditrate|ratenkredit|tilgung|loan|student loan|car payment|auto loan)\b/i;
// known: Namen bereits eingetragener Verträge, die nicht noch einmal vorgeschlagen werden.
function recurring(tx, known = []) {
  const g = groups(tx); known = known.map(payee).filter(Boolean);
  const out = [];
  for (const [k, rs] of Object.entries(g)) {
    if (rs.length < 2 || AGG.test(rs[0].desc)) continue; rs.sort((a, b) => a.date.localeCompare(b.date));
    const gaps = rs.slice(1).map((r, i) => (parseD(r.date) - parseD(rs[i].date)) / 864e5), avgGap = gaps.reduce((a, x) => a + x, 0) / gaps.length;
    const amts = rs.map(r => num(r.amount)), avg = amts.reduce((a, x) => a + x, 0) / amts.length;
    const interval = gaps.every(x => x >= 25 && x <= 35) ? 'monatlich' : gaps.every(x => x >= 350 && x <= 380) ? 'jährlich' : '';
    // Betrag je Zahlung gegen die vorige: eine Preisänderung ist erlaubt, wenn mindestens 3 Zahlungen das Muster stützen.
    const steps = amts.slice(1).map((a, i) => Math.abs(a - amts[i]) > amts[i] * .1 ? i + 1 : -1).filter(i => i > 0);
    if (!interval || steps.length > 1 || (steps.length && rs.length < 3)) continue;
    if (known.some(c => c.includes(k) || k.includes(c))) continue;
    const name = rs[rs.length - 1].desc.split(' – ')[0];
    const cur = steps.length ? amts.slice(steps[0]) : amts, cost = cur.reduce((a, x) => a + x, 0) / cur.length;
    out.push({ key: k, name, fixed: FIXED.test(rs.map(r => r.desc).join(' ')), cost: Math.round(cost * 100) / 100, interval, hike: steps.length ? { from: amts[steps[0] - 1], to: amts[steps[0]], date: rs[steps[0]].date } : null, n: rs.length, last: rs[rs.length - 1].date, next: interval === 'monatlich' ? addMonths(rs[rs.length - 1].date, 1) : addMonths(rs[rs.length - 1].date, 12), avgGap });
  }
  return out.sort((a, b) => yearCost(b) - yearCost(a));
}
// Eine CSV-Zeile → Umsatz { date, desc, amount, kind, cat } oder null (kein Datum/Betrag).
function rowToTx(r, map) {
  const raw = map.amount >= 0 ? deNum(r[map.amount]) : (deNum(r[map.in]) || 0) - Math.abs(deNum(r[map.out]) || 0), amt = map.flip ? -raw : raw, date = anyDate(r[map.date], map.us);
  if (!date || isNaN(amt) || !amt) return null;
  const pc = amt > 0 && map.payer >= 0 ? map.payer : map.party; let party = (pc >= 0 ? r[pc] : '') || '', text = (map.desc >= 0 ? r[map.desc] : '') || '';
  if (!party.trim()) { const m = text.match(/(?:Auftraggeber|Empf(?:ä|ae)nger):\s*(.+?)\s+Buchungstext:\s*(.*)$/i); if (m) { party = m[1]; text = m[2]; } } // comdirect: Name steht im Buchungstext
  const desc = [party, text].map(x => x.trim()).filter(Boolean).join(' – ').slice(0, 120) || 'Umsatz';
  return { date, desc, amount: Math.abs(amt), kind: amt > 0 ? 'Einnahme' : 'Ausgabe', cat: catGuess(desc) };
}

// Abbuchungen je eingetragenem Vertrag: Betrag weicht ab (drift, z. B. Preiserhöhung) oder es wird nach der Kündigung weiter abgebucht (zombie).
function watch(tx, contracts) {
  const out = [];
  for (const c of contracts) {
    const ks = [c.provider, c.name].map(payee).filter(k => k.length >= 3); if (!ks.length) continue;
    const rs = tx.filter(r => { if (r.kind === 'Einnahme' || !r.date) return false; const k = payee(r.desc); return k.length >= 3 && ks.some(x => k.includes(x) || x.includes(k)); }).sort((a, b) => a.date.localeCompare(b.date));
    if (!rs.length) continue; const last = rs[rs.length - 1], a = num(last.amount), cost = num(c.cost);
    if (c.cancelled) { const z = rs.filter(r => r.date > c.cancelled); if (z.length) out.push({ id: c.id, name: c.name, kind: 'zombie', n: z.length, amount: num(z[z.length - 1].amount), date: z[z.length - 1].date }); }
    // Faktor 0,5–2: Monats- gegen Jahresbetrag ist keine Preisänderung.
    else if (cost && a / cost > .5 && a / cost < 2 && Math.abs(a - cost) > cost * .02) out.push({ id: c.id, name: c.name, kind: 'drift', from: cost, to: a, date: last.date });
  }
  return out;
}

// Ohne Kopfzeile (Wells Fargo, HSBC UK): Spalten nach Inhalt – Datum, Betrag mit zwei Nachkommastellen, längster Text.
function guessCols(rows) {
  const s = rows.slice(0, 30), n = Math.max(0, ...s.map(r => r.length)), I = [...Array(n).keys()], cell = (r, i) => String(r[i] ?? '').trim();
  const share = t => I.map(i => s.filter(r => t(cell(r, i))).length / (s.length || 1));
  const dt = share(v => !!anyDate(v, false)), date = dt.indexOf(Math.max(...dt));
  const am = share(v => /^[-+(]?\D{0,3}\d[\d,.]*[.,]\d{2}\)?$/.test(v)).map((x, i) => i === date ? 0 : x), amount = am.indexOf(Math.max(...am));
  const tx = I.map(i => s.reduce((a, r) => a + (/[a-z]{2}/i.test(cell(r, i)) ? cell(r, i).length : 0), 0)), desc = tx.indexOf(Math.max(...tx));
  return dt[date] >= .8 && am[amount] >= .8 ? { date, desc: tx[desc] ? desc : -1, party: -1, payer: -1, amount, out: -1, in: -1 } : null;
}
// Kreditkarten (Amex, Discover) buchen Käufe positiv und Zahlungen negativ: vorschlagen, wenn eine Kartenzahlung negativ steht oder fast alles positiv ist.
function flipGuess(body, map) {
  if (map.amount < 0) return false;
  const v = body.map(r => [deNum(r[map.amount]), (r[map.desc] ?? '') + ' ' + (r[map.party] ?? '')]).filter(([a]) => a);
  if (v.some(([a, t]) => a < 0 && /payment.*thank|thank you|autopay|zahlung.*danke/i.test(t))) return true;
  return v.length >= 4 && v.filter(([a]) => a > 0).length / v.length >= .8;
}
// Zeilen einer Datei → { head, body, map }: Kopfzeile suchen, sonst Spalten nach Inhalt raten; Datumslesart und Vorzeichen vorschlagen.
function setup(rows) {
  const hi = findHeader(rows); let head = rows[hi] || [], body = rows.slice(hi + 1), map = detectCols(head);
  if (map.date < 0 || (map.amount < 0 && map.out < 0)) { const g = guessCols(rows); if (g) { map = g; body = rows; head = (rows[0] || []).map((v, i) => `#${i + 1} · ${String(v).slice(0, 24)}`); } }
  map.us = usDates(body, map.date); map.flip = flipGuess(body, map);
  return { head, body, map };
}

return { toIso, parseCSV, deNum, anyDate, usDates, detectCols, findHeader, guessCols, flipGuess, setup, catGuess, rowToTx, payee, groups, hints, recurring, watch, yearCost };
})();
