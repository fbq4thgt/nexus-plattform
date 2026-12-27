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
function deNum(v) { v = String(v ?? '').replace(/[€\s]/g, ''); if (/,\d{1,2}$/.test(v)) v = v.replace(/\./g, '').replace(',', '.'); else v = v.replace(/,/g, ''); const n = Number(v); return isFinite(n) ? n : NaN; }
// us: Datei schreibt Monat/Tag/Jahr (siehe usDates); sonst gilt Tag/Monat/Jahr wie in UK/IE/EU.
function anyDate(v, us) { v = String(v || '').trim(); let m = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/); if (m) return toIso(m[1], m[2], m[3]); m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (m) return us || +m[2] > 12 ? toIso(m[2], m[1], m[3]) : toIso(m[1], m[2], m[3]); m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0].slice(0, 10) : ''; }
// Schrägstrich-Daten: Zahl über 12 an zweiter Stelle = Monat/Tag/Jahr, an erster Stelle = Tag/Monat/Jahr.
// Ohne Beleg (alle Tage ≤ 12) entscheidet die Browsersprache: en-US liest Monat/Tag.
function usDates(rows, col, pref = typeof navigator !== 'undefined' && /^en-us\b/i.test(navigator.language || '')) {
  if (col < 0) return false; let us = false, eu = false;
  for (const r of rows) { const m = String(r[col] || '').trim().match(/^(\d{1,2})\/(\d{1,2})\//); if (m) { if (+m[2] > 12) us = true; if (+m[1] > 12) eu = true; } }
  return us || (!eu && pref);
}
function detectCols(head) {
  const f = (...res) => { for (const re of res) { const i = head.findIndex(h => re.test(h)); if (i >= 0) return i; } return -1; };
  // Empfänger zuerst; eine getrennte Auftraggeber-Spalte (DKB) gilt nur für Eingänge. Betrag exakt vor „Ursprungsbetrag“ (Sparkasse).
  const party = f(/beg(ü|ue|u)nstigt/i, /empf(ä|ae|a)nger/i, /zahlungsbeteiligt|partner name|payee/i, /\bname\b/i, /zahlungspflichtig|auftraggeber/i), payer = f(/zahlungspflichtig|auftraggeber/i);
  return { date: f(/buchungstag|buchungsdatum|^buchung$|booking date/i, /^(datum|date)\b/i, /datum|date/i, /valuta|wertstellung/i), desc: f(/verwendung|zweck/i, /payment reference/i, /beschreib|description/i, /buchungstext/i), party, payer: payer === party ? -1 : payer, amount: f(/^\s*(betrag|amount)\b/i, /betrag|amount/i, /umsatz|summe/i) };
}
// Kopfzeile = die Zeile (unter den ersten 40) mit den meisten erkannten Spalten; Vorspann-Zeilen (ING, DKB, comdirect) fallen so heraus.
function findHeader(rows) { let hi = 0, best = -1; rows.slice(0, 40).forEach((r, i) => { const d = detectCols(r); if (d.date < 0 || d.amount < 0) return; const sc = Object.values(d).filter(x => x >= 0).length; if (sc > best) { best = sc; hi = i; } }); return hi; }
const CATS = [[/miete|nebenkosten|strom|gas|wasser/i, 'Wohnen'], [/rewe|edeka|aldi|lidl|netto|penny|kaufland|supermarkt/i, 'Lebensmittel'], [/aral|shell|esso|tank|deutsche bahn|\bdb\b|bvg|mvg|ticket/i, 'Mobilität'], [/versicherung|allianz|huk|ergo/i, 'Versicherung'], [/netflix|spotify|disney|amazon prime|abo/i, 'Abos'], [/apotheke|arzt|praxis/i, 'Gesundheit'], [/gehalt|lohn|salary/i, 'Gehalt']];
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
    out.push({ key: k, name, cost: Math.round(cost * 100) / 100, interval, hike: steps.length ? { from: amts[steps[0] - 1], to: amts[steps[0]], date: rs[steps[0]].date } : null, n: rs.length, last: rs[rs.length - 1].date, next: interval === 'monatlich' ? addMonths(rs[rs.length - 1].date, 1) : addMonths(rs[rs.length - 1].date, 12), avgGap });
  }
  return out.sort((a, b) => yearCost(b) - yearCost(a));
}
// Eine CSV-Zeile → Umsatz { date, desc, amount, kind, cat } oder null (kein Datum/Betrag).
function rowToTx(r, map) {
  const amt = deNum(r[map.amount]), date = anyDate(r[map.date], map.us);
  if (!date || isNaN(amt) || !amt) return null;
  const pc = amt > 0 && map.payer >= 0 ? map.payer : map.party; let party = (pc >= 0 ? r[pc] : '') || '', text = (map.desc >= 0 ? r[map.desc] : '') || '';
  if (!party.trim()) { const m = text.match(/(?:Auftraggeber|Empf(?:ä|ae)nger):\s*(.+?)\s+Buchungstext:\s*(.*)$/i); if (m) { party = m[1]; text = m[2]; } } // comdirect: Name steht im Buchungstext
  const desc = [party, text].map(x => x.trim()).filter(Boolean).join(' – ').slice(0, 120) || 'Umsatz';
  return { date, desc, amount: Math.abs(amt), kind: amt > 0 ? 'Einnahme' : 'Ausgabe', cat: catGuess(desc) };
}

return { toIso, parseCSV, deNum, anyDate, usDates, detectCols, findHeader, catGuess, rowToTx, payee, groups, hints, recurring, yearCost };
})();
