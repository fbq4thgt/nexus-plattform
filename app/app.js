/* NEXUS – Phase 1: läuft lokal im Browser, alle Daten in localStorage (kein Server, keine Zahlungen). */
'use strict';
const LS = 'nexus.v1';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => iso(new Date());
const parseD = s => s ? new Date(s + 'T00:00:00') : null;
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (s, n) => { const d = parseD(s); const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const daysUntil = s => s ? Math.round((parseD(s) - parseD(today())) / 864e5) : null;
const US = /^en-us\b/i.test(navigator.language || '');
const LOC = typeof NX_LANG !== 'undefined' && NX_LANG === 'en' ? (US ? 'en-US' : 'en-IE') : 'de-DE';
// Anzeigewährung der eigenen Daten (Einstellungen). NEXUS-Preise selbst sind immer Euro (Gumroad/DS24 rechnen in EUR).
let CUR = 'EUR';
const CURS = { EUR: '€', USD: '$', GBP: '£', CAD: 'CA$', AUD: 'A$', CHF: 'CHF' };
// Intl-Formatierer einmal je Währung bauen: toLocaleString(…, Optionen) baut ihn bei jedem Aufruf neu (5.000 Zeilen ≈ 1 s)
const NF = {}; const eur = n => (NF[CUR] ||= new Intl.NumberFormat(LOC, { style: 'currency', currency: CUR })).format(Number(n) || 0);
const num = v => Number(String(v ?? '').replace(',', '.')) || 0;
const F1 = new Intl.NumberFormat(LOC, { minimumFractionDigits: 1, maximumFractionDigits: 1 }), f1 = v => F1.format(Number(v) || 0);
const DF = new Intl.DateTimeFormat(LOC), fmtD = s => { if (!s) return ''; const d = parseD(s); return isNaN(d) ? esc(s) : DF.format(d); }; // ungültiges Datum (CSV/Sicherung) zeigen statt Absturz
const dueP = s => { const d = daysUntil(s); if (!Number.isFinite(d)) return ''; const c = d < 0 ? 'p-red' : d <= 14 ? 'p-amber' : 'p-green'; return `<span class="pill ${c}">${d < 0 ? 'seit ' + -d + ' T' : d === 0 ? 'heute' : 'in ' + d + ' T'}</span>`; };

/* ---------- Pläne, Erweiterungen, Branchen ---------- */
/* Versionen (einmalig, Gumroad hektarson). LIFE-Grundfunktionen sind immer kostenlos. */
const PRIV = ['finance_ai', 'realestate', 'petpro', 'travel', 'claims', 'skills', 'estate'];
const BIZX = ['scheduler', 'invoice_auto', 'supply', 'opps', 'tenders', 'revpilot', 'inv_intel'];
const TIERS = { free: { n: 'Free', p: '0 €', d: 'LIFE-Grundfunktionen' }, plus: { n: 'Plus', p: '19 €', d: 'LIFE + alle 7 privaten Add-ons' }, business: { n: 'Business', p: '49 €', d: 'BUSINESS-Bereich + alle 7 Business-Add-ons' }, complete: { n: 'Komplett', p: '59 €', d: 'Alles: LIFE, BUSINESS und alle 14 Add-ons' } };
const SHOP = { main: { id: 'rwYsX3qbFqmOB4sKge64XA==', url: 'https://hektarson.gumroad.com/l/nexus' }, addons: { id: 'OxpbO_pleXpXjqxsItOusA==', url: 'https://hektarson.gumroad.com/l/nexus-addons' },
  // Digistore24-Bestellformulare (PayPal, Klarna, Lastschrift; Seite deutsch)
  ds24: { plus: 'https://www.checkout-ds24.com/product/802808', business: 'https://www.checkout-ds24.com/product/802811', complete: 'https://www.checkout-ds24.com/product/802821', finance_ai: 'https://www.checkout-ds24.com/product/802828', realestate: 'https://www.checkout-ds24.com/product/802839', petpro: 'https://www.checkout-ds24.com/product/802842', travel: 'https://www.checkout-ds24.com/product/802851', claims: 'https://www.checkout-ds24.com/product/802867', skills: 'https://www.checkout-ds24.com/product/802872', estate: 'https://www.checkout-ds24.com/product/802877', scheduler: 'https://www.checkout-ds24.com/product/804157', invoice_auto: 'https://www.checkout-ds24.com/product/804160', supply: 'https://www.checkout-ds24.com/product/804163', opps: 'https://www.checkout-ds24.com/product/804166', tenders: 'https://www.checkout-ds24.com/product/804167', revpilot: 'https://www.checkout-ds24.com/product/804170', inv_intel: 'https://www.checkout-ds24.com/product/804173' },
  // Eigene Gumroad-Seite je privatem Add-on (Lizenz = genau dieses Add-on)
  single: { finance_ai: { id: 'SspWw6StX9hBioc21BChDA==', url: 'https://hektarson.gumroad.com/l/nexus-finance-forecast' }, realestate: { id: 'UL5B_VNOqTIvinTWHHgxtQ==', url: 'https://hektarson.gumroad.com/l/nexus-real-estate-manager' }, petpro: { id: 'vt8KeYkwoPHzrWh1uFfLzQ==', url: 'https://hektarson.gumroad.com/l/nexus-pet-care-pro' }, travel: { id: 'gnsvjU1Hq6QyZjDJ0dqxvg==', url: 'https://hektarson.gumroad.com/l/nexus-travel-assistant' }, claims: { id: 'sNT-XXF32NlQZb1CfYkqtw==', url: 'https://hektarson.gumroad.com/l/nexus-claimdesk' }, skills: { id: '8uqC4sHFAgiMBQnJef54Hw==', url: 'https://hektarson.gumroad.com/l/nexus-skillforge' }, estate: { id: 'rb3gDg0XYZlevwAHrECl3A==', url: 'https://hektarson.gumroad.com/l/nexus-digitalestate' }, scheduler: { id: '8dFry-IWbA_-3vMO2NvLFg==', url: 'https://hektarson.gumroad.com/l/nexus-employee-scheduler' }, invoice_auto: { id: 'bT6XZSlH4i1Yb9r_kca2YA==', url: 'https://hektarson.gumroad.com/l/nexus-invoice-automation' }, supply: { id: 'WoImM7IYxxzXacEGx2S85Q==', url: 'https://hektarson.gumroad.com/l/nexus-supplyradar' }, opps: { id: '-WP6FJVA5G-CZ3Nf2mLjLw==', url: 'https://hektarson.gumroad.com/l/nexus-opportunityradar' }, tenders: { id: 'hI9buXnTVCxCx16JXWwukQ==', url: 'https://hektarson.gumroad.com/l/nexus-tenderradar' }, revpilot: { id: 'tDPEaWXndKsYilBgEblnKQ==', url: 'https://hektarson.gumroad.com/l/nexus-revenuepilot' }, inv_intel: { id: '583oaqcWwEroA_3BIEAaWw==', url: 'https://hektarson.gumroad.com/l/nexus-inventory-intelligence' } } };
const addonBuy = e => SHOP.single[e.id]?.url || buyUrl(SHOP.addons, e.n);
// Pakete aus catalog/nexus_catalog.json (sync_catalog.py): Lizenzregel b:<id> schaltet genau inc frei. Nur Pakete mit status LIVE/RETIRED stehen hier; url nur bei LIVE.
const BUNDLES = { 'bundle_household': { n: "Haushalts-Paket", inc: ["finance_ai", "claims", "estate", "travel"], p: '9,99 €', id: 'Hxd_R1-wUYO-vboh8z-D-g==', url: 'https://hektarson.gumroad.com/l/nexus-household-pack', ds: 'https://www.checkout-ds24.com/product/804175' }, 'bundle_freelancer': { n: "Freelancer-Paket", inc: ["invoice_auto", "opps", "revpilot", "finance_ai"], p: '19,99 €', id: 'USUCyDYRpDEQ9S9Zbtf9Uw==', url: 'https://hektarson.gumroad.com/l/nexus-freelancer-pack', ds: 'https://www.checkout-ds24.com/product/804177' }, 'bundle_trades': { n: "Handwerk- & Handel-Paket", inc: ["invoice_auto", "scheduler", "inv_intel", "supply", "tenders"], p: '29,99 €', id: '9ESW_yhM2mTETy8Ph66M-g==', url: 'https://hektarson.gumroad.com/l/nexus-trades-retail-pack', ds: 'https://www.checkout-ds24.com/product/804179' } }; // BUNDLES
const TRIAL_DAYS = 7;
const NX_BUILD = window.NX_BUILD = '7678800'; // NX_BUILD: tools_src/deploy.py setzt hier die Build-ID (Commit), live_check.py vergleicht sie
const help = (page, label) => NX_LANG === 'en' ? ` <a href="../help/${page}.html" target="_blank" rel="noopener">${label}</a>` : ''; // englisches Hilfe-Center
const SITE = 'https://fbq4thgt.github.io/nexus-plattform/'; // öffentliche Startseite zum Weiterempfehlen
const EXT = [
  { id: 'finance_ai', n: 'Finance Forecast', v: '1.0', t: 'Schon am 10. wissen, wie dein Monat endet.', buyer: 'Privatpersonen und Unternehmen', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Ausgaben nach Kategorien, Monatsvergleich und Prognose für das Monatsende.', unlock: ['forecast'] },
  { id: 'realestate', n: 'Real Estate Manager', v: '1.0', t: 'Jede Einheit, jeder Mieter und jede offene Miete auf einer Seite.', buyer: 'Vermieter', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Objekte, Mieter, Sollmiete und Zahlungseingang, offene Mieten auf einen Blick.', unlock: ['properties'] },
  { id: 'petpro', n: 'Pet Care Pro', v: '1.0', t: 'Nie wieder eine Impfung oder einen Tierarzttermin verpassen.', buyer: 'Haustierbesitzer', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Impf- und Tierarzterinnerungen automatisch als Aufgabe.', unlock: ['rule:vaccineDue'], go: 'pets' },
  { id: 'scheduler', n: 'Employee Scheduler', v: '1.0', t: 'Stunden und Kosten der Woche sehen, bevor Überstunden entstehen.', buyer: 'Unternehmen', price: 'in Business/Komplett', d: 'Wochen-Schichtplan mit Stunden, Kosten und Überstundenwarnung.', unlock: ['shifts'], needs: ['employees'] },
  { id: 'invoice_auto', n: 'Invoice Automation', v: '1.0', t: 'Aus dem Angebot wird mit einem Klick die Rechnung.', buyer: 'Selbstständige', price: 'in Business/Komplett', d: 'Angebot → Rechnung mit einem Klick, Mahnaufgaben bei überfälligen Rechnungen.', unlock: ['rule:invoiceOverdue', 'convert'], go: 'invoices', needs: ['invoices', 'customers', 'services'] },
  { id: 'travel', n: 'Travel Assistant', v: '1.0', t: 'Für jede Reise eine fertige Packliste.', buyer: 'Reisende', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Packliste nach Reisedauer und Reiseart – per Klick oder automatisch für jede neue Reise.', unlock: ['packing'], go: 'trips' },
  { id: 'supply', n: 'SupplyRadar', v: '1.0', t: 'Bei jeder Bestellung den günstigsten Lieferanten sehen.', buyer: 'Handwerk und Händler', price: 'in Business/Komplett', d: 'Lieferantenpreise je Artikel vergleichen: günstigster Anbieter, Ersparnis bei der nächsten Bestellung.', unlock: ['supply'], needs: ['supplierPrices', 'stock'] },
  { id: 'opps', n: 'OpportunityRadar', v: '1.0', t: 'Zuerst an den Chancen arbeiten, die sich am meisten lohnen.', buyer: 'Selbstständige und Firmen', price: 'in Business/Komplett', d: 'Chancen bewerten: Wert × Wahrscheinlichkeit ÷ Aufwand, gewichtete Pipeline.', unlock: ['opps'] },
  { id: 'tenders', n: 'TenderRadar', v: '1.0', t: 'Keine Abgabefrist einer Ausschreibung mehr verpassen.', buyer: 'Handwerk, Bau, Dienstleister', price: 'in Business/Komplett', d: 'Ausschreibungen mit Abgabefrist, Passung zu deinen Stichwörtern, Erinnerung vor Fristende.', unlock: ['tenders', 'rule:tenderDue'] },
  { id: 'claims', n: 'ClaimDesk', v: '1.0', t: 'Dein Geld zurückholen, bevor die Frist abläuft.', buyer: 'Privatpersonen', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Reklamationen, Erstattungen und Versicherungsfälle mit Fristen; Fluggastrechte-Richtwert nach Strecke.', unlock: ['claims', 'rule:claimDue'] },
  { id: 'skills', n: 'SkillForge', v: '1.0', t: 'Heute sehen, ob du dein Lernziel rechtzeitig erreichst.', buyer: 'Lernende und Teams', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Fähigkeiten mit Stufe, Wochenstunden und Prognose, ob das Ziel bis zum Termin erreicht wird.', unlock: ['skills'] },
  { id: 'estate', n: 'DigitalEstate', v: '1.0', t: 'Digitale Werte, Verlängerungen und Notfallkontakt in einer Liste.', buyer: 'Privatpersonen und Selbstständige', price: '3,99 € einmalig (oder in Plus/Komplett)', d: 'Domains, Konten und digitale Abos mit Verlängerung, Kosten und Notfallkontakt – ohne Passwörter.', unlock: ['estate', 'rule:estateRenew'] },
  { id: 'revpilot', n: 'RevenuePilot', v: '1.0', t: 'Vor einer Preisänderung sehen, was sie in 12 Monaten bringt.', buyer: 'Unternehmen', price: 'in Business/Komplett', d: 'Umsatz-Szenarien für 12 Monate: Preis, Neukunden, Kündigungsquote, Wachstum.', unlock: ['revenue'] },
  { id: 'inv_intel', n: 'Inventory Intelligence', v: '1.0', t: 'Wissen, was nachbestellt werden muss, bevor das Lager leer ist.', buyer: 'Händler', price: 'in Business/Komplett', d: 'Bestellvorschläge: was, wie viel und bei wem, mit Bestellwert.', unlock: ['reorder'], needs: ['stock'] },
];
// Leerzustand je Add-on: 3 Schritte + Beispiel (Rechnung im Beispiel = Rechnung im Code)
const HOW = {
  finance_ai: ['Ausgaben unter „Finanzen“ eintragen oder den Kontoauszug als CSV importieren.', 'NEXUS rechnet dein bisheriges Ausgabentempo auf den ganzen Monat hoch.', 'Je Kategorie siehst du den Vergleich mit dem Vormonat.', 'Beispiel: 600 € Ausgaben bis zum 10. eines 30-Tage-Monats ergeben eine Prognose von 1.800 €.'],
  realestate: ['Je Wohnung oder Einheit mit „+ Neu“ Mieter, Sollmiete und „Bezahlt bis (Monat)“ eintragen.', 'Offene Monate erscheinen rot mit Betrag; „Miete erhalten“ bucht den Eingang und erstellt die Quittung.', 'Ausgaben je Objekt eintragen: Die Jahresübersicht zeigt Einnahmen, Ausgaben und Ergebnis, auch als CSV.', 'Beispiel: Sollmiete 800 €, fällig am 3., bezahlt bis Januar, heute ist der 10. April → 3 Monate offen = 2.400 €.'],
  petpro: ['Haustier mit „+ Neu“ anlegen: Tierarzt, Futter und Notfallinfo.', 'Bei „Impfung fällig“ das Datum eintragen: Pet Care Pro legt rechtzeitig vorher automatisch eine Aufgabe an.', '„Notfallkarte“ fasst alles für Tiersitter oder Tierklinik auf einer druckbaren Seite zusammen.', 'Beispiel: Tollwut-Impfung am 1. Juni → Aufgabe ab dem 11. Mai (21 Tage vorher, einstellbar unter NEXUS Automation).'],
  travel: ['Reise mit Ziel, Zeitraum und Reiseart anlegen (Strand, Wandern, Städtereise, Geschäftsreise, Winter).', '„Packliste“ erzeugt eine Liste passend zu Dauer und Reiseart; danach kannst du sie anpassen.', 'Budget und Ausgaben je Reise stehen in derselben Zeile.', 'Beispiel: 5 Tage Strand → u. a. Unterwäsche ×6, Socken ×6, Badesachen und Sonnencreme.'],
  claims: ['Fall anlegen: Firma, Forderung und Frist für die Antwort.', 'Bis der Fall erstattet oder abgelehnt ist, erinnert dich NEXUS vor der Frist mit einer Aufgabe.', 'Bei Flugverspätung Strecke in km und Verspätung in Stunden eintragen: Du siehst den Richtwert nach EU-Verordnung 261/2004.', 'Beispiel: 2.000 km, 4 Stunden verspätet, Flug innerhalb der EU → Richtwert 400 €.'],
  skills: ['Fähigkeit mit Stufe jetzt und Zielstufe (1–5) anlegen.', 'Stunden pro Woche und Stunden je Stufe eintragen (ohne Angabe: 20 Stunden je Stufe).', 'Du siehst, wann du das Ziel erreichst und ob der Termin reicht – sonst die nötigen Stunden pro Woche.', 'Beispiel: Stufe 1 → 3 mit 20 Stunden je Stufe und 5 Stunden pro Woche → 40 Stunden, erreicht in 8 Wochen.'],
  estate: ['Domains, Konten, Cloud-Speicher und Abos eintragen – nie Passwörter, nur wo der Zugang hinterlegt ist.', 'Je Eintrag Notfallkontakt und Wunsch festhalten: löschen, übertragen, Gedenkzustand oder weiterführen.', 'Vor jeder Verlängerung entsteht automatisch eine Aufgabe: verlängern oder kündigen.', 'Beispiel: Domain mit Verlängerung am 1. März, 12 € pro Jahr, Notfallkontakt Sam, im Notfall übertragen.'],
  scheduler: ['Unter „Mitarbeiter“ Name, Stundenlohn und maximale Stunden pro Woche anlegen.', 'Hier je Tag eine Schicht wählen: Früh, Spät, Nacht, Tag, Halb, Urlaub oder Krank.', 'Stunden und Lohnkosten der Woche stehen sofort daneben; über dem Maximum wird die Zahl rot.', 'Beispiel: 3 Frühschichten à 8 Stunden bei 20 € pro Stunde → 24 Stunden, 480 €.'],
  invoice_auto: ['Mit „+ Angebot“ Kunde und Leistungen wählen und speichern.', 'Sagt der Kunde zu: „In Rechnung umwandeln“ übernimmt Positionen, Kunde und Steuer und vergibt die Rechnungsnummer.', 'Ist eine Rechnung überfällig, entsteht automatisch eine Aufgabe zur Zahlungserinnerung.', 'Beispiel: Angebot über 1.000 € netto → ein Klick → Rechnung, zahlbar in 14 Tagen.'],
  supply: ['Artikel mit Bestand, Zielbestand und aktuellem Einkaufspreis unter „Material & Lager“ anlegen.', 'Unter „Lieferantenpreise“ Angebote anderer Lieferanten zum selben Artikelnamen eintragen.', 'SupplyRadar zeigt je Artikel den günstigsten Anbieter und die Ersparnis bei der nächsten Bestellung.', 'Beispiel: 18 Stück nachbestellen, jetzt 3,00 €, anderswo 2,50 € → 9,00 € gespart.'],
  opps: ['Chance mit Wert, Wahrscheinlichkeit in % und Aufwand (1–5) anlegen.', 'Score = Wert × Wahrscheinlichkeit ÷ Aufwand: Oben steht, was sich am meisten lohnt.', 'Den nächsten Schritt mit Datum festhalten, damit keine Chance liegen bleibt.', 'Beispiel: 10.000 € × 50 % ÷ Aufwand 2 → Score 2.500, gewichtet 5.000 €.'],
  tenders: ['Unter Einstellungen deine TenderRadar-Stichwörter eintragen, z. B. Heizung, Sanitär, Wartung.', 'Ausschreibung mit Abgabefrist anlegen und die Leistungsbeschreibung einfügen: Du siehst, wie gut sie zu deinen Stichwörtern passt.', 'Vor Fristende entsteht automatisch eine Aufgabe, solange der Status „prüfen“ oder „bieten“ ist.', 'Beispiel: Stichwörter Heizung und Wartung, beide im Text → Passung 100 %.'],
  inv_intel: ['Artikel unter „Material & Lager“ mit Bestand, Meldebestand, Zielbestand, Einkaufspreis und Lieferant anlegen.', 'Erreicht ein Bestand den Meldebestand, steht der Artikel hier: Menge bis zum Zielbestand und Bestellwert, je Lieferant.', '„Bestelltext kopieren“ liefert die fertige Bestellung für E-Mail oder Shop.', 'Beispiel: Bestand 2, Meldebestand 5, Zielbestand 20 → 18 Stück bestellen.'],
};
const intro = id => { const e = EXT.find(x => x.id === id), h = HOW[id]; return `<div class="panel" data-intro="${id}"><h3>${esc(e.n)}</h3><p>${esc(e.t)}</p><p class="small"><b>So funktioniert's</b></p><ol class="small">${h.slice(0, 3).map(s => `<li>${esc(s)}</li>`).join('')}</ol><p class="muted small">${esc(h[3])}</p></div>`; };
const INDUSTRY = {
  handwerk: { n: 'Handwerk (z. B. SHK, Elektro, Maler)', services: [['Arbeitsstunde Geselle', 58, 34, 'Std'], ['Arbeitsstunde Meister', 72, 42, 'Std'], ['Anfahrt pauschal', 35, 12, 'Stk'], ['Kleinmaterial pauschal', 18, 9, 'Stk']] },
  immobilien: { n: 'Immobilienverwaltung', services: [['Verwaltung je Einheit', 28, 11, 'Monat'], ['Nebenkostenabrechnung', 45, 18, 'Stk'], ['Objektbegehung', 85, 40, 'Stk']] },
  reinigung: { n: 'Gebäudereinigung', services: [['Unterhaltsreinigung', 1.9, 1.2, 'm²'], ['Glasreinigung', 3.5, 1.8, 'm²'], ['Grundreinigung', 4.2, 2.6, 'm²']] },
  agentur: { n: 'Agentur', services: [['Beratung', 110, 45, 'Std'], ['Design', 90, 40, 'Std'], ['Betreuung monatlich', 490, 210, 'Monat']] },
  handel: { n: 'Einzelhandel', services: [['Lieferung', 9.9, 6, 'Stk'], ['Montage', 49, 25, 'Std']] },
  selbst: { n: 'Selbstständige / Freelancer', services: [['Stundensatz', 75, 0, 'Std'], ['Tagessatz', 560, 0, 'Tag']] },
};

const PROFILES = {
  privat: { n: 'Privat', d: 'Finanzen, Verträge & Abos, Haushalt, Reisen, Reklamationen.', plan: 'free', ext: ['finance_ai', 'claims', 'estate', 'travel'], go: 'contracts' },
  selbst: { n: 'Selbstständig / Freelancer', d: 'Kunden, Angebote & Rechnungen, Stundensatz, Chancen – plus dein Privatbereich.', plan: 'pro', ext: ['invoice_auto', 'opps', 'revpilot', 'finance_ai'], ind: 'selbst', go: 'customers' },
  handwerk: { n: 'Handwerk / Betrieb', d: 'Aufträge, Rechnungen, Schichten, Lager mit Preisvergleich, Ausschreibungen.', plan: 'pro', ext: ['invoice_auto', 'scheduler', 'inv_intel', 'supply', 'tenders'], ind: 'handwerk', go: 'orders' },
  vermieter: { n: 'Vermieter', d: 'Objekte, Mieter, offene Mieten, Verträge und Wartung.', plan: 'free', ext: ['realestate', 'finance_ai'], go: 'properties' },
};
function applyProfile(k) {
  const p = PROFILES[k]; S.profile = k;
  if (p.ind) INDUSTRY[p.ind].services.forEach(s => { if (!S.data.services.some(x => x.name === s[0])) S.data.services.push({ id: uid(), name: s[0], price: s[1], cost: s[2], unit: s[3] }); });
  const newTrial = k !== 'privat' && !S.trialAt; if (newTrial) startTrial(); // Ziel-Ansicht ist kostenpflichtig: direkt testen statt Sperre
  save(); location.hash = '#/' + p.go; render(); toast(newTrial ? 'Eingerichtet – 7-Tage-Test aller Funktionen gestartet' : 'Eingerichtet: ' + p.n);
}
/* ---------- Module (generische Listen) ---------- */
const sel = (...o) => ({ type: 'select', options: o });
// Ausgabenarten für Vermieter, angelehnt an übliche Steuer-Gruppen (z. B. US Schedule E); keine Steuerberatung.
const PROPCAT = ['Reparaturen', 'Reinigung & Wartung', 'Versicherung', 'Grundsteuer & Abgaben', 'Hypothekenzinsen', 'Nebenkosten / Versorger', 'Verwaltung', 'Rechts- & Steuerberatung', 'Werbung', 'Material', 'Fahrtkosten', 'Sonstiges'];
const M = {
  tx: { area: 'LIFE', t: 'Finanzen', f: { date: ['Datum', 'date'], desc: ['Beschreibung'], amount: ['Betrag €', 'number'], kind: ['Art', sel('Ausgabe', 'Einnahme')], cat: ['Kategorie', sel('Wohnen', 'Lebensmittel', 'Mobilität', 'Versicherung', 'Freizeit', 'Abos', 'Gesundheit', 'Gehalt', 'Sonstiges')] },
    cols: r => [fmtD(r.date), esc(r.desc), `<span class="${r.kind === 'Einnahme' ? 'pill p-green' : ''}">${eur(r.kind === 'Einnahme' ? r.amount : -r.amount)}</span>`, esc(r.cat)], h: ['Datum', 'Beschreibung', 'Betrag', 'Kategorie'], sort: 'date' },
  contracts: { area: 'LIFE', t: 'Verträge & Abos', f: { name: ['Vertrag'], provider: ['Anbieter'], cost: ['Kosten €', 'number'], interval: ['Zahlweise', sel('monatlich', 'jährlich')], start: ['Beginn', 'date'], term: ['Mindestlaufzeit (Monate)', 'number'], renew: ['Verlängerung (Monate)', 'number'], notice: ['Kündigungsfrist (Tage)', 'number'], cancelled: ['Gekündigt zum (leer = läuft)', 'date'] },
    calc: r => { const c = contractDates(r); return c; },
    cols: r => { const c = contractDates(r); return [esc(r.name), esc(r.provider), eur(r.cost) + ' ' + esc(r.interval || ''), eur(yearCost(r)), fmtD(c.end), r.cancelled ? `<span class="pill p-gray">gekündigt zum</span> ${fmtD(r.cancelled)}` : c.end && !c.deadline ? '<span class="pill p-amber">unbekannt – im Vertrag prüfen</span>' : fmtD(c.deadline) + ' ' + dueP(c.deadline)]; }, h: ['Vertrag', 'Anbieter', 'Kosten', 'pro Jahr', 'Laufzeitende', 'Kündigen bis'] },
  home: { area: 'LIFE', t: 'Zuhause & Garantien', f: { name: ['Gegenstand'], room: ['Raum'], bought: ['Kaufdatum', 'date'], price: ['Preis €', 'number'], warranty: ['Garantie (Monate)', 'number'], maint: ['Wartung alle (Monate)', 'number'], last: ['Letzte Wartung', 'date'] },
    cols: r => { const w = r.bought && r.warranty ? addMonths(r.bought, num(r.warranty)) : ''; const m = r.maint ? addMonths(r.last || r.bought || today(), num(r.maint)) : ''; return [esc(r.name), esc(r.room), eur(r.price), w ? fmtD(w) + ' ' + dueP(w) : '–', m ? fmtD(m) + ' ' + dueP(m) : '–']; }, h: ['Gegenstand', 'Raum', 'Preis', 'Garantie bis', 'Wartung fällig'] },
  pets: { area: 'LIFE', t: 'Haustiere', f: { name: ['Name'], species: ['Tierart'], birthday: ['Geburtstag', 'date'], vet: ['Tierarzt'], food: ['Futter / Menge'], vaccine: ['Nächste Impfung'], vaccineDue: ['Impfung fällig', 'date'], emergency: ['Notfallinfo', 'textarea'] },
    cols: r => [esc(r.name), esc(r.species), Number.isFinite(daysUntil(r.birthday)) ? Math.floor(-daysUntil(r.birthday) / 365.25) + ' J.' : '', esc(r.vet), esc(r.vaccine) + ' ' + (r.vaccineDue ? fmtD(r.vaccineDue) + ' ' + dueP(r.vaccineDue) : '')], h: ['Name', 'Art', 'Alter', 'Tierarzt', 'Impfung'] },
  trips: { area: 'LIFE', t: 'Reisen', f: { dest: ['Reiseziel'], from: ['Von', 'date'], to: ['Bis', 'date'], kind: ['Reiseart', sel('Städtereise', 'Strand', 'Wandern', 'Geschäftsreise', 'Winter')], budget: ['Budget €', 'number'], spent: ['Ausgegeben €', 'number'], bookings: ['Buchungen / Bestätigungen', 'textarea'], packing: ['Packliste', 'textarea'] },
    cols: r => { const p = num(r.budget) ? num(r.spent) / num(r.budget) : 0; return [esc(r.dest), fmtD(r.from) + '–' + fmtD(r.to), dueP(r.from), eur(r.spent) + ' / ' + eur(r.budget) + ` <span class="pill ${p > 1 ? 'p-red' : p > .85 ? 'p-amber' : 'p-green'}">${Math.round(p * 100)} %</span>`]; }, h: ['Reiseziel', 'Zeitraum', 'Start', 'Budget'] },
  tasks: { area: 'LIFE', t: 'Termine & Aufgaben', f: { title: ['Aufgabe'], due: ['Fällig', 'date'], owner: ['Wer'], done: ['Erledigt', 'checkbox'], source: ['Quelle'] },
    cols: r => [`<input type="checkbox" data-done="${r.id}" ${r.done ? 'checked' : ''}>`, r.done ? `<s>${esc(r.title)}</s>` : esc(r.title), r.due ? fmtD(r.due) + ' ' + (r.done ? '' : dueP(r.due)) : '', esc(r.owner), `<span class="muted">${esc(r.source)}</span>`], h: ['', 'Aufgabe', 'Fällig', 'Wer', 'Quelle'], sort: 'due' },
  docs: { area: 'LIFE', t: 'Dokumente', f: { title: ['Titel'], type: ['Typ', sel('Vertrag', 'Rechnung', 'Garantie', 'Versicherung', 'Ausweis', 'Sonstiges')], date: ['Datum', 'date'], expiry: ['Gültig bis', 'date'], text: ['Inhalt (Text einfügen)', 'textarea'] },
    cols: r => [esc(r.title), esc(r.type), fmtD(r.date), r.expiry ? fmtD(r.expiry) + ' ' + dueP(r.expiry) : '', `<button class="btn sm" data-extract="${r.id}">Fristen erkennen</button>`], h: ['Titel', 'Typ', 'Datum', 'Gültig bis', ''] },
  goals: { area: 'LIFE', t: 'Ziele & Projekte', f: { title: ['Ziel'], area: ['Bereich', sel('Finanzen', 'Gesundheit', 'Beruf', 'Lernen', 'Familie', 'Projekt')], target: ['Zielwert', 'number'], current: ['Aktuell', 'number'], deadline: ['Bis', 'date'] },
    cols: r => { const p = num(r.target) ? Math.min(100, Math.round(num(r.current) / num(r.target) * 100)) : 0; return [esc(r.title), esc(r.area), `<div style="background:var(--raise);border-radius:6px;height:8px;width:140px"><div style="background:var(--accent,#7c9cff);height:8px;border-radius:6px;width:${p}%"></div></div> ${p} %`, r.deadline ? fmtD(r.deadline) + ' ' + dueP(r.deadline) : '']; }, h: ['Ziel', 'Bereich', 'Fortschritt', 'Bis'] },
  family: { area: 'LIFE', t: 'Familie', f: { name: ['Name'], role: ['Rolle'], birthday: ['Geburtstag', 'date'], phone: ['Telefon'] },
    cols: r => { const nb = r.birthday ? nextBirthday(r.birthday) : ''; return [esc(r.name), esc(r.role), nb ? fmtD(nb) + ' ' + dueP(nb) : '', esc(r.phone), `${S.data.tasks.filter(t => t.owner === r.name && !t.done).length} offen`]; }, h: ['Name', 'Rolle', 'Nächster Geburtstag', 'Telefon', 'Aufgaben'] },
  properties: { area: 'LIFE', t: 'Immobilien & Mieter', ext: 'realestate', f: { object: ['Objekt / Einheit'], tenant: ['Mieter'], rent: ['Sollmiete €', 'number'], dueDay: ['Fällig am (Tag)', 'number'], paidUntil: ['Bezahlt bis (Monat)', 'month'], deposit: ['Kaution €', 'number'] },
    cols: r => { const st = rentState(r); return [esc(r.object), esc(r.tenant), eur(r.rent), !st.paidUntil ? '–' : st.overdue > 0 ? `<span class="pill p-red">${st.overdue} Monat(e) offen = ${eur(st.overdue * num(r.rent))}</span>` : st.open > 0 ? `<span class="pill p-amber">fällig</span> ${fmtD(st.due)}` : '<span class="pill p-green">bezahlt</span>', eur(r.deposit), `<button class="btn sm primary" data-rentin="${r.id}">Miete erhalten</button>`]; }, h: ['Objekt', 'Mieter', 'Miete', 'Status', 'Kaution', ''] },
  rentpay: { area: 'LIFE', t: 'Mieteingänge', ext: 'realestate', f: { date: ['Eingang am', 'date'], property: ['Objekt', 'ref:properties:object'], tenant: ['Mieter'], month: ['Miete für (Monat)', 'month'], amount: ['Betrag €', 'number'], method: ['Zahlungsart', sel('Überweisung', 'Bar', 'Scheck', 'Karte / App', 'Sonstiges')], note: ['Notiz'] },
    cols: r => [fmtD(r.date), esc(r.property), esc(r.tenant), esc(r.month), eur(r.amount), esc(r.method), `<button class="btn sm" data-receipt="${r.id}">Quittung</button>`], h: ['Eingang', 'Objekt', 'Mieter', 'Für Monat', 'Betrag', 'Zahlungsart', ''], sort: 'date' },
  propcost: { area: 'LIFE', t: 'Ausgaben je Objekt', ext: 'realestate', f: { date: ['Datum', 'date'], property: ['Objekt', 'ref:properties:object'], cat: ['Kategorie', sel(...PROPCAT)], desc: ['Beschreibung'], amount: ['Betrag €', 'number'] },
    cols: r => [fmtD(r.date), esc(r.property), esc(r.cat), esc(r.desc), eur(r.amount)], h: ['Datum', 'Objekt', 'Kategorie', 'Beschreibung', 'Betrag'], sort: 'date' },
  claims: { area: 'LIFE', t: 'Reklamationen & Erstattungen', ext: 'claims', f: { title: ['Fall'], kind: ['Art', sel('Reklamation', 'Erstattung', 'Versicherungsfall', 'Flugverspätung', 'Sonstiges')], party: ['Gegenüber (Firma)'], amount: ['Forderung €', 'number'], opened: ['Eröffnet am', 'date'], due: ['Frist / Antwort bis', 'date'], km: ['Flugstrecke km (nur Flug)', 'number'], delay: ['Verspätung Std. (nur Flug)', 'number'], eu: ['Flug innerhalb der EU', 'checkbox'], status: ['Status', sel('offen', 'eingereicht', 'Rückfrage', 'erstattet', 'abgelehnt')], notes: ['Verlauf / Belege', 'textarea'] },
    cols: r => { const g = r.kind === 'Flugverspätung' ? flightComp(r.km, r.delay, r.eu) : null; return [esc(r.title), esc(r.kind), esc(r.party), eur(r.amount) + (g !== null ? ` <span class="pill p-blue">Richtwert ${eur(g)}</span>` : ''), r.due && !['erstattet', 'abgelehnt'].includes(r.status) ? fmtD(r.due) + ' ' + dueP(r.due) : fmtD(r.due), `<span class="pill ${{ erstattet: 'p-green', abgelehnt: 'p-gray', offen: 'p-amber' }[r.status] || 'p-blue'}">${esc(r.status)}</span>`]; }, h: ['Fall', 'Art', 'Gegenüber', 'Forderung', 'Frist', 'Status'], sort: 'opened' },
  skills: { area: 'LIFE', t: 'SkillForge – Fähigkeiten', ext: 'skills', f: { skill: ['Fähigkeit'], level: ['Stufe jetzt (1–5)', 'number'], target: ['Zielstufe (1–5)', 'number'], hours: ['Stunden pro Woche', 'number'], perLevel: ['Stunden je Stufe', 'number'], deadline: ['Ziel bis', 'date'], resources: ['Kurse / Bücher / Übungen', 'textarea'] },
    cols: r => { const p = skillPlan(r); return [esc(r.skill), `${esc(r.level)} → ${esc(r.target)}`, p.hours + ' Std', p.done ? '<span class="pill p-green">erreicht</span>' : p.eta ? fmtD(p.eta) : '–', r.deadline ? fmtD(r.deadline) + ' ' + (p.done ? '' : p.ok ? '<span class="pill p-green">schaffbar</span>' : `<span class="pill p-red">${p.need ? f1(p.need) + ' Std/Woche nötig' : 'zu knapp'}</span>`) : '']; }, h: ['Fähigkeit', 'Stufe', 'Aufwand', 'Erreicht ca.', 'Ziel'] },
  estate: { area: 'LIFE', t: 'DigitalEstate – digitale Werte', ext: 'estate', f: { name: ['Name (Domain, Konto, Abo …)'], type: ['Typ', sel('Domain', 'E-Mail-Konto', 'Cloud-Speicher', 'Social Media', 'Shop / Marktplatz', 'Software-Abo', 'Krypto-Wallet', 'Sonstiges')], renew: ['Verlängerung am', 'date'], cost: ['Kosten pro Jahr €', 'number'], access: ['Zugang hinterlegt bei (kein Passwort eintragen!)'], heir: ['Notfallkontakt / Erbe'], action: ['Im Notfall', sel('löschen', 'übertragen', 'Gedenkzustand', 'weiterführen')] },
    cols: r => [esc(r.name), esc(r.type), r.renew ? fmtD(r.renew) + ' ' + dueP(r.renew) : '–', eur(r.cost), esc(r.access), esc(r.heir) + (r.action ? ` <span class="pill p-gray">${esc(r.action)}</span>` : '')], h: ['Name', 'Typ', 'Verlängerung', 'Kosten/Jahr', 'Zugang bei', 'Notfall'] },
  customers: { area: 'BUSINESS', t: 'Kunden (CRM)', f: { name: ['Name'], company: ['Firma'], email: ['E-Mail'], phone: ['Telefon'], city: ['Ort'], notes: ['Notizen / Historie', 'textarea'] },
    cols: r => { const o = S.data.orders.filter(x => x.customer === r.name); return [esc(r.name), esc(r.company), esc(r.email), esc(r.city), o.length + ' Aufträge · ' + eur(o.reduce((a, x) => a + num(x.value), 0))]; }, h: ['Name', 'Firma', 'E-Mail', 'Ort', 'Umsatz'] },
  orders: { area: 'BUSINESS', t: 'Aufträge & Projekte', f: { title: ['Auftrag'], customer: ['Kunde', 'ref:customers'], status: ['Status', sel('Anfrage', 'Angebot', 'Auftrag', 'In Arbeit', 'Abgeschlossen', 'Verloren')], service: ['Leistung', 'ref:services'], date: ['Datum', 'date'], value: ['Auftragswert €', 'number'], cost: ['Kosten €', 'number'] },
    cols: r => { const m = margin(r); return [esc(r.title), esc(r.customer), `<span class="pill ${{ Abgeschlossen: 'p-green', Verloren: 'p-gray', Anfrage: 'p-blue' }[r.status] || 'p-amber'}">${esc(r.status)}</span>`, eur(r.value), `<span class="pill ${m.pct < S.settings.minMargin ? 'p-red' : 'p-green'}">${m.pct.toFixed(0)} %</span>`]; }, h: ['Auftrag', 'Kunde', 'Status', 'Wert', 'Marge'], sort: 'date' },
  services: { area: 'BUSINESS', t: 'Leistungen & Preise', f: { name: ['Leistung'], price: ['Preis €', 'number'], cost: ['Kosten €', 'number'], unit: ['Einheit'] },
    cols: r => { const p = num(r.price) ? (num(r.price) - num(r.cost)) / num(r.price) * 100 : 0; return [esc(r.name), eur(r.price) + ' / ' + esc(r.unit), eur(r.cost), `<span class="pill ${p < S.settings.minMargin ? 'p-red' : 'p-green'}">${p.toFixed(0)} %</span>`]; }, h: ['Leistung', 'Preis', 'Kosten', 'Marge'] },
  employees: { area: 'BUSINESS', t: 'Mitarbeiter', f: { name: ['Name'], role: ['Rolle'], rate: ['Stundenlohn €', 'number'], maxHours: ['Max. Std/Woche', 'number'] },
    cols: r => [esc(r.name), esc(r.role), eur(r.rate), esc(r.maxHours)], h: ['Name', 'Rolle', 'Lohn/Std', 'Max/Woche'] },
  stock: { area: 'BUSINESS', t: 'Material & Lager', f: { sku: ['Artikelnr.'], name: ['Artikel'], qty: ['Bestand', 'number'], reorder: ['Meldebestand', 'number'], target: ['Zielbestand', 'number'], unitCost: ['EK je Stück €', 'number'], supplier: ['Lieferant'] },
    cols: r => [esc(r.sku), esc(r.name), `<span class="pill ${num(r.qty) <= num(r.reorder) ? 'p-red' : 'p-green'}">${esc(r.qty)}</span>`, esc(r.reorder), eur(num(r.qty) * num(r.unitCost)), esc(r.supplier)], h: ['Nr.', 'Artikel', 'Bestand', 'Meldebestand', 'Lagerwert', 'Lieferant'] },
  opps: { area: 'BUSINESS', t: 'OpportunityRadar – Chancen', ext: 'opps', f: { title: ['Chance'], source: ['Quelle', sel('Empfehlung', 'Bestandskunde', 'Website', 'Messe', 'Ausschreibung', 'Kaltakquise', 'Sonstiges')], value: ['Wert €', 'number'], prob: ['Wahrscheinlichkeit %', 'number'], effort: ['Aufwand (1–5)', 'number'], next: ['Nächster Schritt'], due: ['Nächster Schritt bis', 'date'] },
    cols: r => [esc(r.title), esc(r.source), eur(r.value), Math.min(100, Math.max(0, num(r.prob))) + ' %', eur(oppScore(r).weighted), `<span class="pill ${oppScore(r).score >= 1000 ? 'p-green' : oppScore(r).score >= 300 ? 'p-amber' : 'p-gray'}">${Math.round(oppScore(r).score)}</span>`, esc(r.next) + (r.due ? ' ' + dueP(r.due) : '')], h: ['Chance', 'Quelle', 'Wert', 'Wahrsch.', 'Gewichtet', 'Score', 'Nächster Schritt'] },
  tenders: { area: 'BUSINESS', t: 'TenderRadar – Ausschreibungen', ext: 'tenders', f: { title: ['Ausschreibung'], authority: ['Vergabestelle'], value: ['Geschätzter Wert €', 'number'], deadline: ['Abgabefrist', 'date'], text: ['Leistungsbeschreibung (Text einfügen)', 'textarea'], status: ['Status', sel('prüfen', 'bieten', 'abgegeben', 'gewonnen', 'verloren', 'verzichtet')] },
    cols: r => { const f = tenderFit(r); return [esc(r.title), esc(r.authority), eur(r.value), r.deadline ? fmtD(r.deadline) + ' ' + (['prüfen', 'bieten'].includes(r.status) ? dueP(r.deadline) : '') : '', `<span class="pill ${f.pct >= 60 ? 'p-green' : f.pct >= 30 ? 'p-amber' : 'p-gray'}" title="${esc(f.hits.join(', '))}">${f.pct} %</span>`, esc(r.status)]; }, h: ['Ausschreibung', 'Vergabestelle', 'Wert', 'Frist', 'Passung', 'Status'], sort: 'deadline' },
  time: { area: 'BUSINESS', t: 'Zeiterfassung', f: { date: ['Datum', 'date'], customer: ['Kunde', 'ref:customers'], project: ['Auftrag / Projekt', 'ref:orders:title'], desc: ['Tätigkeit'], hours: ['Stunden', 'number'], rate: ['Stundensatz €', 'number'], billable: ['Abrechenbar', 'checkbox'] },
    cols: r => { const inv = billedInv(r); return [fmtD(r.date), esc(r.customer), esc(r.project), esc(r.desc), f1(r.hours) + ' h', eur(num(r.hours) * num(r.rate)), inv ? `<span class="pill p-green">abgerechnet</span> ${esc(inv.no)}` : r.billable ? '<span class="pill p-amber">offen</span>' : '<span class="pill p-gray">nicht abrechenbar</span>']; }, h: ['Datum', 'Kunde', 'Projekt', 'Tätigkeit', 'Stunden', 'Betrag', 'Status'], sort: 'date' },
  supplierPrices: { area: 'BUSINESS', t: 'Lieferantenpreise', ext: 'supply', f: { article: ['Artikel (wie im Lager)', 'ref:stock:name'], supplier: ['Lieferant'], price: ['Preis je Stück €', 'number'], minQty: ['Mindestmenge', 'number'], days: ['Lieferzeit (Tage)', 'number'], date: ['Preis vom', 'date'] },
    cols: r => [esc(r.article), esc(r.supplier), eur(r.price), esc(r.minQty || 1), esc(r.days) + ' T', fmtD(r.date)], h: ['Artikel', 'Lieferant', 'Preis', 'Mindestmenge', 'Lieferzeit', 'Stand'], sort: 'date' },
  partners: { area: 'PARTNERS', t: 'Partner', f: { name: ['Partner'], channel: ['Kanal', sel('YouTube', 'Blog', 'Newsletter', 'Agentur', 'Reseller', 'Entwickler', 'Sonstiges')], code: ['Partnercode'], rate: ['Provision %', 'number'], discount: ['Rabattcode'], discountPct: ['Rabatt %', 'number'], whitelabel: ['White-Label erlaubt', 'checkbox'] },
    cols: r => { const c = S.data.conversions.filter(x => x.code === r.code); const rev = c.reduce((a, x) => a + num(x.amount), 0); return [esc(r.name), esc(r.channel), `<code>${esc(r.code)}</code>`, esc(r.rate) + ' %', c.length + ' · ' + eur(rev), eur(rev * num(r.rate) / 100), r.whitelabel ? '<span class="pill p-blue">White-Label</span>' : '']; }, h: ['Partner', 'Kanal', 'Code', 'Provision', 'Verkäufe', 'Verdient', ''] },
  conversions: { area: 'PARTNERS', t: 'Partner-Verkäufe', f: { date: ['Datum', 'date'], code: ['Partnercode', 'ref:partners:code'], product: ['Produkt'], amount: ['Nettobetrag €', 'number'], note: ['Beleg / Notiz'] },
    cols: r => { const p = S.data.partners.find(x => x.code === r.code); return [fmtD(r.date), `<code>${esc(r.code)}</code>`, esc(r.product), eur(r.amount), eur(num(r.amount) * num(p?.rate) / 100), esc(r.note)]; }, h: ['Datum', 'Code', 'Produkt', 'Netto', 'Provision', 'Beleg'], sort: 'date' },
};
const AREAS = [
  ['ÜBERSICHT', 'blue', [['dashboard', 'Dashboard'], ['inbox', 'Posteingang (KI-Backoffice)']]],
  ['NEXUS LIFE', 'blue', [['tx', 0], ['forecast', 'Finanz-Prognose'], ['contracts', 0], ['home', 0], ['properties', 0], ['rentpay', 0], ['propcost', 0], ['pets', 0], ['trips', 0], ['tasks', 0], ['docs', 0], ['goals', 0], ['family', 0], ['claims', 0], ['skills', 0], ['estate', 0]]],
  ['NEXUS BUSINESS', 'green', [['customers', 0], ['orders', 0], ['board', 'Auftrags-Board'], ['portfolio', 'Produktportfolio'], ['invoices', 'Angebote & Rechnungen'], ['time', 0], ['services', 0], ['employees', 0], ['shifts', 'Schichtplan'], ['stock', 0], ['reorder', 'Bestellvorschläge'], ['supplierPrices', 0], ['supply', 'SupplyRadar – Preisvergleich'], ['profit', 'Gewinnanalyse'], ['revenue', 'RevenuePilot – Szenarien'], ['opps', 0], ['tenders', 0], ['industry', 'Branchenvorlagen']]],
  ['NEXUS MARKET', 'purple', [['market', 'Erweiterungen'], ['develop', 'Für Entwickler']]],
  ['NEXUS PARTNERS', 'yellow', [['partners', 0], ['conversions', 0], ['links', 'Links & White-Label']]],
  ['PLATTFORM', 'gray', [['automation', 'NEXUS Automation'], ['agents', 'NEXUS AI Agents'], ['id', 'NEXUS ID & Lizenzen'], ['settings', 'Einstellungen & Teilen']]],
];
const LOCK = { forecast: 'finance_ai', properties: 'realestate', shifts: 'scheduler', reorder: 'inv_intel', supply: 'supply', revenue: 'revpilot' };

/* ---------- Zustand ---------- */
let BROKEN = null, HOLD = false, PRE = null; // beschädigter Speicherstand (Rohtext) / Kopie nicht möglich → nicht überschreiben
let S = load(); CUR = S.settings.cur || 'EUR'; window.NXSYM = CURS[CUR];
function blank() {
  const data = {}; Object.keys(M).forEach(k => data[k] = []); data.invoices = []; data.shifts = {}; data.inbox = [];
  return { v: 1, data, custom: {}, ext: [], lic: [], trialAt: 0, user: { name: '', email: '' }, brand: { name: 'NEXUS', sub: 'One platform.', accent: '#7c9cff' }, rules: defaultRules(), agents: defaultAgents(), settings: { cur: US ? 'USD' : /^en-gb\b/i.test(navigator.language || '') ? 'GBP' : 'EUR', minMargin: 20, footer: false, apiKey: '', model: 'claude-haiku-5-5', budgets: {}, rentFin: true, revInv: true, tenderKw: '', rev: { price: 49, start: 20, newPm: 8, churn: 3 } }, ref: uid().toUpperCase(), demo: false };
}
function load() {
  prune(LS + '.corrupt.', 2);
  const raw = localStorage.getItem(LS); if (raw == null) return blank();
  try { const s = JSON.parse(raw); if (s && s.v === 1) return normalize(s); } catch (e) { }
  // nie still überschreiben: Rohdaten als Kopie behalten; geht das nicht (Speicher voll), speichert save() nichts, bis exportiert ist
  BROKEN = raw; try { localStorage.setItem(LS + '.corrupt.' + Date.now(), raw); prune(LS + '.corrupt.', 2); } catch (e) { HOLD = true; }
  return blank();
}
// Kopien <präfix><zeit>: neueste `keep` behalten; ältere erst löschen, wenn exportiert (force) oder älter als 30 Tage
function prune(prefix, keep, force) {
  const ks = Object.keys(localStorage).filter(k => k.startsWith(prefix)).sort((a, b) => b.slice(prefix.length) - a.slice(prefix.length));
  for (const k of ks.slice(keep)) if (force || Date.now() - k.slice(prefix.length) > 30 * 864e5) localStorage.removeItem(k);
}
function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
// Felder übernehmen, aber nur mit dem Typ des Standardwerts (null/falsche Typen aus Altdaten bringen Ansichten zum Absturz)
function fit(b, s) { if (isObj(s)) for (const k of Object.keys(s)) { const d = b[k], v = s[k]; if (k !== '__proto__' && (d == null || (v != null && typeof v === typeof d && Array.isArray(v) === Array.isArray(d)))) b[k] = v; } return b; }
// IDs landen in data-*-Attributen: nur [\w-] zulassen (XSS aus Sicherungsdateien)
function fixRows(rows) { return rows.filter(isObj).map(r => { if (r.id != null && !/^[\w-]{1,40}$/.test(r.id)) r.id = String(r.id).replace(/[^\w-]/g, '_').slice(0, 40) || uid(); return r; }); }
// Gespeicherten Stand oder Sicherung auf das aktuelle Format bringen (Laden, Import, Zusammenführen)
function normalize(s) {
  const b = blank(), d = blank();
  fit(b, s); for (const k of ['settings', 'brand', 'user']) b[k] = fit(d[k], s[k]);
  b.data = d.data;
  for (const [k, v] of Object.entries(isObj(s.data) ? s.data : {})) {
    if (k === '__proto__') continue; const def = Object.hasOwn(b.data, k) ? b.data[k] : undefined;
    if (Array.isArray(v) && (def === undefined || Array.isArray(def))) b.data[k] = fixRows(v); else if (def === undefined || (isObj(v) && isObj(def))) b.data[k] = v;
  }
  b.custom = {}; for (const [k, c] of Object.entries(isObj(s.custom) ? s.custom : {})) if (/^x_[a-z0-9_]{0,30}$/.test(k) && isObj(c) && isObj(c.f) && Object.entries(c.f).every(([f, x]) => /^[a-z][a-z0-9_]{0,30}$/i.test(f) && Array.isArray(x))) b.custom[k] = { area: 'CUSTOM', t: String(c.t ?? k), f: c.f, dev: String(c.dev ?? '') }; // nur bekannte Felder (z. B. kein ext → lockedView)
  for (const k in b.custom) b.data[k] ??= [];
  // Feldtypen aus fremden/alten Sicherungen angleichen: Text/Datum als Text, Zahl/Haken nie Objekt (sonst z. B. date.startsWith → Absturz)
  for (const [k, d] of [...Object.entries(M), ...Object.entries(b.custom)]) if (Array.isArray(b.data[k]) && isObj(d.f)) for (const [f, x] of Object.entries(d.f)) {
    const t = Array.isArray(x) ? x[1] : null, txt = t !== 'number' && t !== 'checkbox';
    for (const r of b.data[k]) { const v = r[f]; if (v == null) continue; if (typeof v === 'object') delete r[f]; else if (txt && typeof v !== 'string') r[f] = String(v); }
  }
  b.data.invoices.forEach(i => { i.items = Array.isArray(i.items) ? i.items.filter(isObj) : []; }); // Rechnung ohne Positionen (Altdaten) → invTotal stürzte ab
  b.lic = b.lic.filter(isObj); b.rules = fixRows(b.rules); b.agents = fixRows(b.agents); b.agents.forEach(a => { if (!Array.isArray(a.rules)) a.rules = []; });
  for (const r of d.rules) if (!b.rules.some(x => x.trigger === r.trigger)) b.rules.push(r);
  return b;
}
function save() {
  if (HOLD) { toast('Nicht gespeichert: Beschädigte Daten zuerst exportieren.', 1); return false; }
  try {
    localStorage.setItem(LS, JSON.stringify(S)); return true;
  } catch (e) { toast('Nicht gespeichert: Browser-Speicher voll. Bitte Sicherung exportieren (Einstellungen) und alte Einträge löschen.', 1); return false; }
}
function brokenNotice() {
  modal(`<h3>Gespeicherte Daten beschädigt</h3><p>Die gespeicherten Daten in diesem Browser ließen sich nicht lesen. NEXUS startet leer und überschreibt sie nicht.</p><p>${HOLD ? 'Neue Änderungen werden erst gespeichert, wenn du die Rohdaten exportiert hast.' : 'Eine Kopie bleibt im Browser erhalten.'}</p><p>Exportiere die Rohdaten und importiere danach deine letzte Sicherung (Einstellungen).</p><div class="toolbar"><button class="btn primary" id="rawExp">Rohdaten exportieren</button><button class="btn" onclick="closeModal()">Schließen</button></div>`);
  $('#rawExp').onclick = () => { download('nexus-rohdaten-' + today() + '.txt', BROKEN, 'text/plain'); HOLD = false; prune(LS + '.corrupt.', 2, true); };
}
/* ---------- Lizenzen ---------- */
// Rechte = gekaufte Versionen/Add-ons + einmaliger 7-Tage-Test (pro Browser, startet mit Beispieldaten oder per Knopf)
// „Jetzt“ für den Test = spätester je gesehener Zeitpunkt (Uhr zurückdrehen verlängert nichts); trialAt nach diesem Zeitpunkt = manipuliert → kein Test.
// seen stundengenau: ändert den Zustand nicht bei jedem Rendern (Backup-Rundlauf bleibt gleich).
function trialLeft() { if (!S.trialAt) return 0; S.seen = Math.max(S.seen || 0, Math.floor(Date.now() / 36e5) * 36e5); const now = Math.max(Date.now(), S.seen); return S.trialAt > now ? 0 : Math.max(0, Math.ceil((S.trialAt + TRIAL_DAYS * 864e5 - now) / 864e5)); }
// BUG-23: Erststart setzt seen zurück – eine früher vorgehende Uhr darf den neuen Test nicht sofort beenden (trialAt gibt es nur einmal je Browser)
function startTrial() { if (!S.trialAt) { S.trialAt = Date.now(); S.seen = 0; } }
function ent(trial = true) { // trial=false: nur gekaufte Lizenzen (Marktansicht „gekauft“)
  const e = { biz: false, ext: new Set(), tier: 'free' }, R = ['free', 'plus', 'business', 'complete'];
  for (const l of S.lic || []) {
    if (l.t) { if (l.t === 'plus' || l.t === 'complete') PRIV.forEach(x => e.ext.add(x)); if (l.t === 'business' || l.t === 'complete') { e.biz = true; BIZX.forEach(x => e.ext.add(x)); } if (R.indexOf(l.t) > R.indexOf(e.tier)) e.tier = l.t; }
    if (l.x) e.ext.add(l.x);
    if (l.b) (BUNDLES[l.b]?.inc || []).forEach(x => e.ext.add(x));
  }
  if (e.tier === 'complete' || (e.ext.size === 14 && e.biz)) e.tier = 'complete';
  if (trial && trialLeft()) { e.biz = true; [...PRIV, ...BIZX].forEach(x => e.ext.add(x)); }
  return e;
}
function has(ext) { return ent().ext.has(ext); }
function biz() { return ent().biz; }
// BUSINESS-Ansicht v nutzbar: ganze BUSINESS-Version, oder ein (einzeln gekauftes) Add-on, dessen Ansichten (unlock) bzw. Grundansichten (needs = BASE in docs/strategy/ADDON_INVENTORY.md) v enthalten.
// Aufträge, Board, Portfolio, Zeiterfassung, Gewinnanalyse, Branchen bleiben Business-exklusiv (stehen in keinem needs).
function bizFor(v) { const e = ent(); return e.biz || EXT.some(x => e.ext.has(x.id) && [...x.unlock, ...(x.needs || [])].includes(v)); }
function tierOf(v) { v = String(v || '').toLowerCase(); return /complete|komplett/.test(v) ? 'complete' : /business/.test(v) ? 'business' : /plus/.test(v) ? 'plus' : ''; }
function addonOf(v) { v = String(v || '').toLowerCase(); const e = EXT.find(x => PRIV.includes(x.id) && v.includes(x.n.toLowerCase())); return e ? e.id : ''; }
async function gumVerify(pid, key) {
  const r = await fetch('https://api.gumroad.com/v2/licenses/verify', { method: 'POST', body: new URLSearchParams({ product_id: pid, license_key: key, increment_uses_count: 'false' }) });
  if (!r.ok && r.status !== 404) throw new Error('gumroad ' + r.status); // nur 404 heißt „gibt es nicht“; 429/5xx = später erneut prüfen
  return r.json();
}
// Digistore24-Schlüssel (NEXUS-…): die Liste liegt bei Digistore24, hier nur gekürzte SHA-256-Hashes → 't:plus' | 'x:finance_ai'.
// DS24-Erstattung: python tools_src/ds24_keys.py revoke NEXUS-… (entfernt den Hash aus ds24keys.json), dann deployen; die App prüft gespeicherte Schlüssel wöchentlich neu.
// Leere oder kaputte Liste zählt als „nicht erreichbar“, damit ein fehlerhaftes Deploy keine bezahlten Lizenzen löscht.
async function ds24Check(key) {
  let m; try { m = await (await fetch('ds24keys.json', { cache: 'no-cache' })).json(); } catch (e) { return { ok: false, why: 'net' }; }
  if (!m || typeof m !== 'object' || !Object.keys(m).length) return { ok: false, why: 'net' };
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key.toUpperCase()));
  const v = m[[...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16)];
  if (!v) return { ok: false, why: 'none' };
  const [t, id] = v.split(':'); return { ok: true, lic: { [t]: id, k: key, at: Date.now(), ds: 1 } };
}
// Ergebnis: {ok, lic} | {ok:false, why:'net'|'refund'|'unknown'|'none'}
// Schlüssel enthalten nie Leerraum; aus Mails kopierte Leer- und unsichtbare Zeichen entfernen. DS24-Schlüssel einheitlich groß.
const normKey = k => { k = String(k || '').replace(/[\s\u200b-\u200d\u2060\ufeff]+/g, ''); return /^NEXUS-/i.test(k) ? k.toUpperCase() : k; };
async function checkKey(key) {
  if (/^NEXUS-/i.test(key)) return ds24Check(key);
  let net = false;
  for (const [p, c] of [['main', SHOP.main], ['addons', SHOP.addons], ...Object.entries(SHOP.single), ...Object.entries(BUNDLES).map(([k, b]) => ['b:' + k, b])]) {
    if (!c.id) continue;
    let j; try { j = await gumVerify(c.id, key); } catch (e) { net = true; continue; }
    if (!j || !j.success) continue;
    const pu = j.purchase || {};
    if (pu.refunded || pu.chargebacked || (pu.disputed && !pu.dispute_won)) return { ok: false, why: 'refund' };
    const l = p === 'main' ? { t: tierOf(pu.variants) } : p === 'addons' ? { x: addonOf(pu.variants) } : p.startsWith('b:') ? { b: p.slice(2) } : { x: p };
    const proof = { ...(pu.sale_timestamp ? { on: String(pu.sale_timestamp).slice(0, 10) } : {}), ...(pu.order_number ? { ord: String(pu.order_number) } : {}) }; // Kaufnachweis (keine E-Mail speichern)
    return (l.t || l.x || l.b) ? { ok: true, lic: { ...l, ...proof, k: key, at: Date.now() } } : { ok: false, why: 'unknown' };
  }
  return { ok: false, why: net ? 'net' : 'none' };
}
async function addLicense(key) {
  key = normKey(key); if (!key) return;
  const r = await checkKey(key);
  if (!r.ok) return void toast({ net: 'Keine Verbindung zur Lizenzprüfung. Bitte später noch einmal versuchen.', refund: 'Dieser Kauf wurde erstattet, der Schlüssel ist nicht mehr gültig.', unknown: 'Schlüssel gültig, aber die Version wurde nicht erkannt. Bitte im Discord melden.', none: 'Schlüssel nicht gefunden. Bitte genau so einfügen, wie er in der Kaufbestätigung steht.' }[r.why]);
  licPending = ''; S.lic = (S.lic || []).filter(l => l.k !== key).concat(r.lic); save(); render();
  toast('Lizenz freigeschaltet ✓'); return true;
}
// Kauf-Rückkehr: app/#/id?key=… schaltet direkt frei. Der Schlüssel steht nur im #-Teil (geht an keinen Server, nicht in den Cache)
// und wird sofort aus Adresszeile und Verlauf entfernt; klappt die Prüfung nicht (z. B. offline), bleibt er im Eingabefeld.
let licPending = '';
function keyFromLink() {
  const m = location.hash.match(/^#\/?(?:id|license)\?(?:[^#]*&)?key=([^&#]*)/i); if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search + '#/id');
  let k = ''; try { k = normKey(decodeURIComponent(m[1].replace(/\+/g, ' '))); } catch (e) { }
  if (k) { licPending = k; addLicense(k); } return true;
}
// Erstattete Käufe beim Start entfernen (höchstens alle 7 Tage je Schlüssel; ohne Netz bleibt alles, wie es ist)
async function recheckLicenses() {
  for (const l of S.lic || []) {
    if (!l.k || typeof l.k !== 'string') { S.lic = S.lic.filter(x => x !== l); continue; } // ohne Schlüssel nicht prüfbar
    if (l.at <= Date.now() && Date.now() - l.at < 7 * 864e5) continue; // Zeitstempel in der Zukunft/ungültig (z. B. aus Sicherung) = sofort prüfen
    const r = await checkKey(l.k); // DS24: Erstattung = Hash aus ds24keys.json entfernt → hier 'none'
    if (r.ok) S.lic = S.lic.map(x => x === l ? { ...r.lic, k: l.k } : x); else if (r.why === 'refund' || r.why === 'none') S.lic = S.lic.filter(x => x !== l);
  }
  save();
}
function defaultRules() {
  return [
    { id: 'r1', trigger: 'contractDeadline', days: 30, on: true },
    { id: 'r2', trigger: 'warrantyEnd', days: 30, on: true },
    { id: 'r3', trigger: 'maintDue', days: 14, on: true },
    { id: 'r4', trigger: 'vaccineDue', days: 21, on: true },
    { id: 'r5', trigger: 'invoiceOverdue', days: 0, on: true },
    { id: 'r6', trigger: 'stockLow', days: 0, on: true },
    { id: 'r7', trigger: 'tripStart', days: 7, on: true },
    { id: 'r8', trigger: 'docExpiry', days: 60, on: true },
    { id: 'r9', trigger: 'rentOpen', days: 0, on: true },
    { id: 'r10', trigger: 'tenderDue', days: 10, on: true },
    { id: 'r11', trigger: 'claimDue', days: 7, on: true },
    { id: 'r12', trigger: 'estateRenew', days: 30, on: true },
    { id: 'r13', trigger: 'budgetOver', days: 0, on: true },
    { id: 'r14', trigger: 'oppDue', days: 3, on: true },
    { id: 'r15', trigger: 'skillDue', days: 14, on: true },
  ];
}
function defaultAgents() {
  return [
    { id: 'a1', name: 'Fristen-Agent', goal: 'Verträge, Garantien, Dokumente und Impfungen prüfen und Aufgaben anlegen.', rules: ['r1', 'r2', 'r4', 'r8', 'r10', 'r11', 'r12'], llm: false },
    { id: 'a2', name: 'Backoffice-Agent', goal: 'Posteingang sortieren: Anfragen → Auftrag, Rechnungen → Dokument, Termine → Aufgabe.', rules: [], inbox: true, llm: false },
    { id: 'a3', name: 'Finanz-Agent', goal: 'Überfällige Rechnungen, offene Mieten und Lager unter Meldebestand melden.', rules: ['r5', 'r6', 'r9', 'r13'], llm: false },
    { id: 'a4', name: 'Reise-Agent', goal: 'Vor jeder Reise Packliste und Erinnerung anlegen.', rules: ['r7'], packing: true, llm: false },
  ];
}
const TRIG = {
  contractDeadline: { n: 'Kündigungsfrist eines Vertrags', items: d => S.data.contracts.filter(r => !r.cancelled).map(r => ({ id: r.id, date: contractDates(r).deadline, t: `Kündigen oder behalten: ${r.name} (${r.provider || ''})` })) },
  warrantyEnd: { n: 'Garantieende', items: () => S.data.home.filter(r => r.bought && r.warranty).map(r => ({ id: r.id, date: addMonths(r.bought, num(r.warranty)), t: `Garantie läuft ab: ${r.name} – Mängel jetzt melden` })) },
  maintDue: { n: 'Wartung fällig', items: () => S.data.home.filter(r => r.maint).map(r => ({ id: r.id + (r.last || ''), date: addMonths(r.last || r.bought || today(), num(r.maint)), t: `Wartung: ${r.name}` })) },
  vaccineDue: { n: 'Impfung Haustier', ext: 'petpro', items: () => S.data.pets.filter(r => r.vaccineDue).map(r => ({ id: r.id + r.vaccineDue, date: r.vaccineDue, t: `Impfung ${r.vaccine || ''} für ${r.name} – Termin bei ${r.vet || 'Tierarzt'}` })) },
  invoiceOverdue: { n: 'Rechnung überfällig', ext: 'invoice_auto', items: () => S.data.invoices.filter(i => i.type === 'Rechnung' && i.status === 'offen').map(i => ({ id: i.id, date: i.due, t: `Zahlungserinnerung: ${i.no} an ${i.customer} (${eur(invTotal(i).gross)})` })) },
  stockLow: { n: 'Lager unter Meldebestand', items: () => S.data.stock.filter(r => (r.name || r.sku) && num(r.qty) <= num(r.reorder)).map(r => ({ id: r.id + num(r.qty), date: today(), t: `Nachbestellen: ${r.name || r.sku} (Bestand ${num(r.qty)}) bei ${r.supplier || 'Lieferant'}` })) },
  tripStart: { n: 'Reisebeginn', items: () => S.data.trips.filter(r => r.from).map(r => ({ id: r.id, date: r.from, t: `Reise nach ${r.dest}: Dokumente, Packliste, Check-in` })) },
  docExpiry: { n: 'Dokument läuft ab', items: () => S.data.docs.filter(r => r.expiry).map(r => ({ id: r.id, date: r.expiry, t: `${r.type || 'Dokument'} läuft ab: ${r.title}` })) },
  tenderDue: { n: 'Abgabefrist Ausschreibung', ext: 'tenders', items: () => S.data.tenders.filter(r => r.deadline && ['prüfen', 'bieten'].includes(r.status)).map(r => ({ id: r.id, date: r.deadline, t: `Angebot abgeben: ${r.title} (${r.authority || 'Vergabestelle'})` })) },
  claimDue: { n: 'Frist Reklamation / Erstattung', ext: 'claims', items: () => S.data.claims.filter(r => r.due && !['erstattet', 'abgelehnt'].includes(r.status)).map(r => ({ id: r.id + r.due, date: r.due, t: `Nachhaken: ${r.title} bei ${r.party || 'Gegenüber'} (${eur(r.amount)})` })) },
  estateRenew: { n: 'Verlängerung digitaler Wert', ext: 'estate', items: () => S.data.estate.filter(r => r.renew).map(r => ({ id: r.id + r.renew, date: r.renew, t: `Verlängern oder kündigen: ${r.name} (${eur(r.cost)}/Jahr)` })) },
  budgetOver: { n: 'Monatsbudget überschritten', items: () => budgetStatus().filter(b => b.over).map(b => ({ id: b.cat + today().slice(0, 7), date: today(), t: `Budget ${b.cat} überschritten: ${eur(b.spent)} von ${eur(b.budget)}` })) },
  // Chance aus TenderRadar mit unveränderter Abgabefrist: die Frist meldet tenderDue (sonst doppelt, und nach „abgegeben“ noch „Angebot abgeben“)
  oppDue: { n: 'Nächster Schritt einer Chance', ext: 'opps', items: () => S.data.opps.filter(r => r.due && !(r.tender && has('tenders') && S.data.tenders.some(t => t.id === r.tender && t.deadline === r.due))).map(r => ({ id: r.id + r.due, date: r.due, t: `Chance nachfassen: ${r.title}` + (r.next ? ` – ${r.next}` : '') })) },
  skillDue: { n: 'Lernziel-Termin', ext: 'skills', items: () => S.data.skills.filter(r => r.deadline && !skillPlan(r).done).map(r => ({ id: r.id + r.deadline, date: r.deadline, t: `Lernziel ${r.skill}: Stufe ${num(r.target)} erreichen` })) },
  rentOpen: { n: 'Miete offen', ext: 'realestate', items: () => S.data.properties.map(r => [r, rentState(r)]).filter(([, st]) => st.overdue > 0).map(([r, st]) => ({ id: r.id + st.paidUntil, date: today(), t: `Miete offen: ${r.tenant} (${r.object}) – ${st.overdue} Monat(e)` })) },
};

/* ---------- Berechnungen ---------- */
function contractDates(r) {
  // Jeder Termin vom Beginn aus gerechnet: verkettetes addMonths(end, …) ließe 31.01. → 28.02. → 28.03. driften.
  if (!r.start) return {}; const term = num(r.term) || 12, renew = num(r.renew) || 12, at = k => addMonths(r.start, term + k * renew); let k = 0, end = at(0);
  while (daysUntil(end) < 0) end = at(++k);
  if (r.notice === undefined || r.notice === null || r.notice === '') return { end, deadline: '' }; // Frist unbekannt: kein „Kündigen bis“ raten
  let deadline = addDays(end, -(num(r.notice) || 0));
  if (daysUntil(deadline) < 0) { end = at(++k); deadline = addDays(end, -(num(r.notice) || 0)); }
  return { end, deadline };
}
// Gekündigte Verträge zählen ab dem Kündigungsdatum nicht mehr zu den Fixkosten.
function yearCost(r) { return r.cancelled && r.cancelled <= today() ? 0 : NXBank.yearCost(r); }
function nextBirthday(b) { const d = parseD(b), t = parseD(today()); let n = new Date(t.getFullYear(), d.getMonth(), d.getDate()); if (n < t) n = new Date(t.getFullYear() + 1, d.getMonth(), d.getDate()); return iso(n); }
// Bezahlt bis = Feld oder letzter voll bezahlter Monat aus den Mieteingängen. Offen = Monate danach bis heute; überfällig erst nach dem Fälligkeitstag.
// shortcut: Lücken (ein Monat dazwischen fehlt) zählen nicht als offen; bei Bedarf je Monat prüfen.
function rentState(r) {
  const sum = {}; (S.data.rentpay || []).filter(p => p.property === r.object && p.month).forEach(p => sum[p.month] = (sum[p.month] || 0) + num(p.amount));
  const paid = Object.keys(sum).filter(m => sum[m] >= num(r.rent) - .005), paidUntil = [r.paidUntil || '', ...paid].sort().pop();
  const open = monthsOpen(paidUntil), d = new Date(), dd = Math.min(num(r.dueDay) || 1, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()), cur = open > 0 && d.getDate() <= dd ? 1 : 0;
  return { paidUntil, open, overdue: open - cur, due: iso(new Date(d.getFullYear(), d.getMonth(), dd)) };
}
function propYear(y) {
  const inY = r => (r.date || '').startsWith(y), rows = S.data.properties.map(p => { const inc = S.data.rentpay.filter(x => x.property === p.object && inY(x)).reduce((a, x) => a + num(x.amount), 0), cost = {}; S.data.propcost.filter(x => x.property === p.object && inY(x)).forEach(x => cost[x.cat || 'Sonstiges'] = (cost[x.cat || 'Sonstiges'] || 0) + num(x.amount)); const exp = Object.values(cost).reduce((a, x) => a + x, 0); return { object: p.object, inc, cost, exp, net: inc - exp }; });
  return rows;
}
function propYearCsv(y) { const rows = propYear(y), T = x => (window.nxT ? nxT(x) : x); return '\uFEFF' + [['Objekt', 'Mieteinnahmen', ...PROPCAT, 'Ausgaben', 'Ergebnis'].map(x => csvCell(T(x))).join(';'), ...rows.map(r => [r.object, r.inc, ...PROPCAT.map(c => r.cost[c] || 0), r.exp, r.net].map(v => csvCell(typeof v === 'number' ? v.toFixed(2) : v)).join(';'))].join('\r\n'); }
// Pet Care Pro: alle Angaben eines Tiers auf einer druckbaren Seite (Tiersitter, Tierklinik)
function petCard(id) {
  const x = S.data.pets.find(r => r.id === id); if (!x) return;
  $('#view').innerHTML = `<div class="toolbar noprint"><button class="btn" onclick="render()">← Zurück</button><button class="btn primary" onclick="window.print()">Drucken / PDF</button></div>
  <style>#petcard td{color:#111;padding:8px 6px;white-space:pre-line}</style><div class="inv-print" id="petcard"><h2 style="margin-top:0">Notfallkarte</h2><table><tbody>${Object.entries(M.pets.f).filter(([k]) => x[k]).map(([k, [l, t]]) => `<tr><td>${esc(l)}</td><td><b>${t === 'date' ? fmtD(x[k]) : esc(x[k])}</b></td></tr>`).join('')}</tbody></table></div>`;
}
// Mieteingänge/Ausgaben hängen am Objektnamen: beim Umbenennen mitziehen.
function renameProperty(from, to) { for (const k of ['rentpay', 'propcost']) S.data[k].forEach(r => { if (r.property === from) r.property = to; }); }
function rentReceipt(id) {
  const x = S.data.rentpay.find(r => r.id === id); if (!x) return; const p = S.data.properties.find(r => r.object === x.property) || {};
  $('#view').innerHTML = `<div class="toolbar noprint"><button class="btn" onclick="render()">← Zurück</button><button class="btn primary" onclick="window.print()">Drucken / PDF</button></div>
  <style>#receipt td{color:#111;padding:8px 6px}</style><div class="inv-print" id="receipt"><h2 style="margin-top:0">Mietquittung</h2><p><span>Nr.</span> ${esc(x.id.toUpperCase())} · ${fmtD(x.date)}</p>
  <table><tbody><tr><td>Erhalten von</td><td><b>${esc(x.tenant || p.tenant)}</b></td></tr><tr><td>Betrag</td><td><b>${eur(x.amount)}</b></td></tr><tr><td>Miete für</td><td>${esc(x.month)}</td></tr><tr><td>Objekt</td><td>${esc(x.property)}</td></tr><tr><td>Zahlungsart</td><td>${esc(x.method)}</td></tr>${x.note ? `<tr><td>Notiz</td><td>${esc(x.note)}</td></tr>` : ''}</tbody></table>
  <p style="margin-top:48px">______________________________<br><span>Vermieter</span>: ${esc(S.user.name || '')}</p></div>`;
}
function monthsOpen(paidUntil) { if (!paidUntil) return 0; const [y, m] = paidUntil.split('-').map(Number); const t = new Date(); return Math.max(0, (t.getFullYear() - y) * 12 + (t.getMonth() + 1 - m)); }
// EU-Verordnung 261/2004, Ankunftsverspätung ab 3 Std.; Richtwert, keine Rechtsberatung
function flightComp(km, delay, eu) { km = num(km); if (num(delay) < 3 || !km) return 0; return km <= 1500 ? 250 : eu || km <= 3500 ? 400 : 600; }
function skillPlan(r) {
  const gap = Math.max(0, num(r.target) - num(r.level)), hours = gap * (num(r.perLevel) || 20), hpw = num(r.hours);
  if (!gap) return { hours: 0, done: true };
  const eta = hpw ? addDays(today(), Math.ceil(hours / hpw * 7)) : '';
  const wk = r.deadline ? daysUntil(r.deadline) / 7 : 0;
  return { hours, eta, ok: !!(eta && r.deadline && eta <= r.deadline), need: wk > 0 ? hours / wk : 0 };
}
function oppScore(r) { const weighted = num(r.value) * Math.min(100, Math.max(0, num(r.prob))) / 100; /* Wahrscheinlichkeit 0–100 % */ return { weighted, score: weighted / Math.max(1, num(r.effort) || 1) }; }
// TenderRadar „bieten“ → einmalig eine Chance in OpportunityRadar (Verknüpfung über tender = ID; Wahrscheinlichkeit trägt der Nutzer ein)
function tenderToOpp(t) {
  if (t.status !== 'bieten' || !has('opps') || S.data.opps.some(o => o.tender === t.id)) return null;
  const o = { id: uid(), tender: t.id, title: t.title, source: 'Ausschreibung', value: t.value, next: NX_LANG === 'en' ? 'Submit bid' : 'Angebot abgeben', due: t.deadline || '' };
  S.data.opps.push(o); return o;
}
function tenderFit(r) {
  const kw = (S.settings.tenderKw || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
  const txt = ((r.title || '') + ' ' + (r.text || '')).toLowerCase(); const hits = kw.filter(k => txt.includes(k));
  return { hits, pct: kw.length ? Math.round(hits.length / kw.length * 100) : 0 };
}
// Bestellmenge bis Zielbestand (ohne Ziel: doppelter Meldebestand) – eine Formel für SupplyRadar, Inventory Intelligence und Bestelltext
const orderQty = r => Math.max(0, (num(r.target) || num(r.reorder) * 2) - num(r.qty));
// Angebote aus „Lieferantenpreise“ für einen Lagerartikel, günstigstes zuerst; höhere Mindestmenge als die Bestellmenge zählt nicht
const offersFor = (r, qty) => S.data.supplierPrices.filter(o => o.article === r.name && num(o.minQty || 1) <= qty).sort((a, b) => num(a.price) - num(b.price));
function supplyPlan() {
  return S.data.stock.map(r => {
    const qty = orderQty(r) || num(r.target) || 1;
    const offers = offersFor(r, qty);
    const best = offers[0]; const save = best ? (num(r.unitCost) - num(best.price)) * qty : 0;
    return { r, qty, offers, best, save };
  }).filter(x => x.offers.length);
}
function revenuePlan(p, months = 12) {
  let c = num(p.start), cum = 0; const rows = [];
  const churn = Math.min(100, Math.max(0, num(p.churn))); // Quote außerhalb 0–100 % ergäbe negative Kunden
  for (let m = 1; m <= months; m++) { c = Math.max(0, c * (1 - churn / 100) + num(p.newPm)); const mrr = c * num(p.price); cum += mrr; rows.push({ m, c, mrr, cum }); }
  return rows;
}
// RevenuePilot ← Rechnungen: Ist-Werte der letzten 3 vollen Monate (Rechnungen ohne stornierte, netto, nach Rechnungsdatum); null = keine Daten → Handeingabe
function invRevenue() {
  if (!bizFor('invoices')) return null;
  const d = new Date(), ms = [1, 2, 3].map(k => iso(new Date(d.getFullYear(), d.getMonth() - k, 1)).slice(0, 7));
  const inv = S.data.invoices.filter(i => i.type === 'Rechnung' && i.status !== 'storniert' && i.date && Array.isArray(i.items)), first = {};
  inv.forEach(i => { if (!first[i.customer] || i.date < first[i.customer]) first[i.customer] = i.date; });
  let n = 0, net = 0, cm = 0, nw = 0;
  for (const m of ms) { const r = inv.filter(i => i.date.startsWith(m)); n += r.length; net += r.reduce((a, i) => a + invTotal(i).net, 0); cm += new Set(r.map(i => i.customer)).size; nw += Object.values(first).filter(x => x.startsWith(m)).length; }
  return n ? { n, net: net / 3, price: Math.round(net / cm * 100) / 100, start: Math.round(cm / 3), newPm: Math.round(nw / 3 * 10) / 10 } : null;
}
function budgetStatus(mo = today().slice(0, 7)) {
  const spent = {}; S.data.tx.filter(r => (r.date || '').startsWith(mo) && r.kind !== 'Einnahme').forEach(r => spent[r.cat || 'Sonstiges'] = (spent[r.cat || 'Sonstiges'] || 0) + num(r.amount));
  const d = new Date(), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), part = mo === today().slice(0, 7) ? d.getDate() / dim : 1;
  return Object.entries(S.settings.budgets || {}).filter(([, b]) => num(b) > 0).map(([cat, b]) => { const s = spent[cat] || 0, pct = s / num(b) * 100; return { cat, budget: num(b), spent: s, pct, over: s > num(b), pace: s > num(b) * part * 1.1 }; });
}
function margin(o) { const v = num(o.value), c = num(o.cost); return { abs: v - c, pct: v ? (v - c) / v * 100 : 0 }; }
function invTotal(i) { const net = i.items.reduce((a, x) => a + num(x.qty) * num(x.price), 0); const cost = i.items.reduce((a, x) => a + num(x.qty) * num(x.cost), 0); const vat = net * num(i.vat) / 100; return { net, vat, gross: net + vat, cost }; }

/* ---------- Automation ---------- */
function runRules(ids) {
  let made = 0; const keys = new Set(S.data.tasks.map(t => t.key)); // statt tasks.some() je Eintrag (quadratisch bei vielen Rechnungen)
  for (const r of S.rules) {
    if (!r.on || (ids && !ids.includes(r.id))) continue; const T = TRIG[r.trigger]; if (!T || (T.ext && !has(T.ext))) continue;
    for (const it of T.items()) {
      if (!it.date || !(daysUntil(it.date) <= num(r.days))) continue; // ungültiges Datum (NaN) → keine Aufgabe
      const key = r.trigger + ':' + it.id;
      if (keys.has(key)) continue; keys.add(key);
      S.data.tasks.push({ id: uid(), key, title: it.t, due: it.date < today() ? today() : it.date, owner: S.user.name || '', done: false, source: 'Automation: ' + T.n });
      made++;
    }
  }
  save(); return made;
}

/* ---------- Texterkennung (Regeln; KI optional) ---------- */
const { toIso } = NXBank;
// Betrag mit Währung davor oder dahinter, deutsch (1.234,56) oder englisch (1,234.56) geschrieben
function moneyIn(t) { const m = t.match(/(?:€|\beur\b|\$|£)\s?(\d(?:[\d.,]*\d)?)|(\d(?:[\d.,]*\d)?)\s?(?:€|eur\b)/i); return m ? deNum(m[1] || m[2]) || 0 : 0; }
// Freitext-Daten: Punkt = Tag.Monat; Schrägstrich in en-US = Monat/Tag (wenn die Zahlen es zulassen)
function datesIn(t) { const us = /^en-us\b/i.test(navigator.language || ''); return [...t.matchAll(/(\d{4})-(\d{2})-(\d{2})|(\d{1,2})([./])(\d{1,2})[./](\d{2,4})/g)].map(m => m[1] ? `${m[1]}-${m[2]}-${m[3]}` : (m[5] === '/' && (+m[6] > 12 || (us && +m[4] <= 12))) ? toIso(m[6], m[4], m[7]) : toIso(m[4], m[6], m[7])); }
function extractContract(text) {
  const t = text.replace(/\s+/g, ' '); const out = {};
  const cost = moneyIn(t); if (cost) out.cost = cost;
  if (/jährlich|pro jahr|jahresbeitrag|annual|yearly|per year|a year|\/ ?year/i.test(t)) out.interval = 'jährlich'; else if (/monatlich|pro monat|mtl\.|monthly|per month|a month|\/ ?mo/i.test(t)) out.interval = 'monatlich';
  const term = t.match(/(?:(?:mindest)?laufzeit|minimum term|contract term|initial term)[^.\d]{0,30}(\d{1,2})\s*(?:monat|month)/i); if (term) out.term = +term[1];
  const ren = t.match(/(?:verlängert sich|renews?|extends?)[^.\d]{0,40}(\d{1,2})\s*(?:monat|month)/i); if (ren) out.renew = +ren[1];
  const n = t.match(/(?:kündigungsfrist|notice period|notice)[^.\d]{0,30}(\d{1,2})\s*(tag|woche|monat|day|week|month)/i) || t.match(/()(\d{1,2})\s*(day|week|month)s?'?\s+(?:written\s+)?notice/i);
  if (n) { const [k, u] = n[1] ? [n[1], n[2]] : [n[2], n[3]]; out.notice = +k * ({ tag: 1, day: 1, woche: 7, week: 7, monat: 31, month: 31 }[u.toLowerCase()]); } // 31: lieber etwas zu früh kündigen als zu spät (3 Monate sind bis zu 92 Tage)
  const st = t.match(/(?:beginn|ab dem|startet am|vertragsbeginn|start date|starting|starts on|commencing|effective)([^\d]{0,20}.{0,12})/i);
  const sd = (st && datesIn(st[1])[0]) || datesIn(t)[0]; if (sd) out.start = sd;
  // Firmenname: Folge großgeschriebener Wörter nach dem Stichwort, Rechtsform am Ende weg
  const prov = t.match(/(?:[Aa]nbieter|[Zz]wischen|[Vv]on der|[Vv]on|[Pp]rovider:?|[Ff]rom|[Bb]etween)\s+([A-ZÄÖÜ][\w&\-]*(?:\s+[A-ZÄÖÜ][\w&\-]*){0,3})/);
  if (prov) out.provider = prov[1].replace(/(\s+(GmbH|AG|SE|KG|UG|Ltd|Inc|LLC|plc|Co))+$/, '').trim();
  return out;
}
function classify(text) {
  const t = text.toLowerCase();
  const dates = datesIn(text);
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [])[0] || '';
  const name = (text.match(/(?:grüße|gruß|mfg|regards|sincerely|cheers)[,\s]+([A-ZÄÖÜ][\wäöüß]+(?:\s[A-ZÄÖÜ][\wäöüß]+)?)/i) || [])[1] || '';
  let type = 'Sonstiges';
  if (/rechnung|invoice|zahlbar|fällig bis|betrag|amount due|payment due/.test(t)) type = 'Rechnung';
  if (/anfrage|angebot|kostenvoranschlag|könnten sie|bitte um ein angebot|preis für|quote|quotation|estimate|could you|how much/.test(t)) type = 'Anfrage';
  if (/termin|treffen|besichtigung|uhr\b|meeting|appointment|schedule/.test(t) && type === 'Sonstiges') type = 'Termin';
  if (/vertrag|kündigungsfrist|laufzeit|contract|notice period/.test(t)) type = 'Vertrag';
  return { type, amount: moneyIn(text), dates, email, name };
}
async function askLLM(prompt) {
  if (!S.settings.apiKey) throw new Error('Kein API-Schlüssel hinterlegt (Einstellungen).');
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': S.settings.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: S.settings.model, max_tokens: 800, messages: [{ role: 'user', content: prompt }] }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || r.status); return j.content.map(c => c.text || '').join('');
}

/* ---------- UI-Helfer ---------- */
function toast(m, sticky) { if (!sticky && toast.lock > Date.now()) return; const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.h); const ms = sticky ? 8000 : 2600; if (sticky) toast.lock = Date.now() + ms; toast.h = setTimeout(() => t.hidden = true, ms); } // sticky: Fehler nicht durch folgendes „Gespeichert“ verdecken
function modal(html) { $('#modalBox').innerHTML = html; $('#modal').hidden = false; }
function closeModal() { $('#modal').hidden = true; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function fieldInput(k, def, val) {
  const [raw, type = 'text'] = def, label = esc(raw); const v = val ?? ''; // Label/Optionen können aus fremden Manifesten stammen
  const full = type === 'textarea' ? ' full' : '';
  if (type && typeof type === 'object') return `<label>${label}<select name="${k}">${(type.options || []).map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  if (String(type).startsWith('ref:')) { const [, mod, prop = 'name'] = type.split(':'); return `<label>${label}<input name="${k}" list="dl_${k}" value="${esc(v)}"><datalist id="dl_${k}">${(Array.isArray(S.data[mod]) ? S.data[mod] : []).map(x => `<option value="${esc(x[prop])}">`).join('')}</datalist></label>`; }
  if (type === 'textarea') return `<label class="${full}">${label}<textarea name="${k}" rows="4">${esc(v)}</textarea></label>`;
  if (type === 'checkbox') return `<label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" name="${k}" style="width:auto" ${v ? 'checked' : ''}>${label}</label>`;
  return `<label>${label}<input name="${k}" type="${esc(type)}" value="${esc(v)}" ${type === 'number' ? 'step="any"' : ''}></label>`;
}
function readForm(form, fields) { const o = {}; for (const k in fields) { const el = form.elements[k]; if (!el) continue; o[k] = el.type === 'checkbox' ? el.checked : el.value; } return o; }
function editRow(mod, id, preset) {
  const def = modDef(mod); const row = id ? S.data[mod].find(x => x.id === id) : Object.assign({}, preset || {});
  modal(`<h3>${id ? 'Bearbeiten' : 'Neu'}: ${esc(def.t)}</h3><form id="ef"><div class="fgrid">${Object.entries(def.f).map(([k, d]) => fieldInput(k, d, row[k])).join('')}</div>
  <div class="toolbar" style="margin-top:14px"><button class="btn primary">Speichern</button>${id ? '<button type="button" class="btn danger" id="del">Löschen</button>' : ''}<button type="button" class="btn" onclick="closeModal()">Abbrechen</button></div></form>`);
  $('#ef').onsubmit = e => { e.preventDefault(); const o = readForm(e.target, def.f); if (id && mod === 'properties' && o.object !== row.object) renameProperty(row.object, o.object); const rec = id ? Object.assign(row, o) : S.data[mod][S.data[mod].push(Object.assign({ id: uid() }, preset || {}, o)) - 1]; const opp = mod === 'tenders' && tenderToOpp(rec); if (!save()) return; closeModal(); render(); toast(opp ? 'Gespeichert · Chance in OpportunityRadar angelegt' : 'Gespeichert'); };
  if (id) $('#del').onclick = () => { if (confirm('Wirklich löschen?')) { S.data[mod] = S.data[mod].filter(x => x.id !== id); save(); closeModal(); render(); } };
}
function modDef(mod) { return Object.hasOwn(M, mod) ? M[mod] : Object.hasOwn(S.custom, mod) ? S.custom[mod] : undefined; }
const buyUrl = (shop, v) => shop.url + '?variant=' + encodeURIComponent(v); // Gumroad wählt die Version per ?variant= vor
function buyBtns(kind) { const main = `<a class="btn primary" id="buyMain" href="${buyUrl(SHOP.main, kind === 'biz' ? 'Business' : 'Plus')}" target="_blank" rel="noopener">${kind === 'biz' ? 'Business kaufen (49 €)' : 'Plus kaufen (19 €)'}</a>`; return `${main} <a class="btn" href="#/id">Lizenzschlüssel eingeben</a>${S.trialAt ? '' : ' <button class="btn" id="trialOn">7 Tage kostenlos testen</button>'}`; }
function lockedView(ext) { const e = EXT.find(x => x.id === ext), priv = PRIV.includes(ext); return `<div class="panel locked"><h3>🔒 ${esc(e.n)}</h3><p class="muted">${esc(e.d)}</p><p>${priv ? `Enthalten in NEXUS Plus (19 €) und Komplett (${TIERS.complete.p}), oder einzeln für 3,99 €. Einmal zahlen, kein Abo.` : `Enthalten in NEXUS Business (49 €) und Komplett (${TIERS.complete.p}). Einmal zahlen, kein Abo.`}</p>${buyBtns(priv ? 'plus' : 'biz')}${priv || SHOP.single[ext] ? ` <a class="btn" href="${addonBuy(e)}" target="_blank" rel="noopener">${priv ? 'Einzeln kaufen (3,99 €)' : 'Einzeln kaufen'}</a>` : ''}${priv && typeof extPreview === 'function' ? ` <button class="btn" data-preview="${ext}">Vorschau mit Beispieldaten</button>` : ''}${NX_LANG === 'de' && SHOP.ds24.plus ? `<p class="small" style="margin-top:8px">Lieber mit PayPal, Klarna oder Lastschrift? Über Digistore24: <a href="${SHOP.ds24[priv ? 'plus' : 'business']}" target="_blank" rel="noopener">${priv ? 'Plus' : 'Business'}</a>${SHOP.ds24[ext] ? ` · <a href="${SHOP.ds24[ext]}" target="_blank" rel="noopener">nur ${esc(e.n)}</a>` : ''}</p>` : ''}${S.trialAt && !trialLeft() ? '<p class="note" style="margin-top:10px">Dein 7-Tage-Test ist abgelaufen.</p>' : ''}<p class="muted small" style="margin-top:10px">Deine Daten bleiben gespeichert und lassen sich jederzeit unter Einstellungen als Backup exportieren.</p></div>`; }

/* ---------- Ansichten ---------- */
const V = {};
const LIM = {}; // sichtbare Zeilen je Liste; Suche läuft weiter über alle Daten
function listView(mod) {
  const def = modDef(mod); if (def.ext && !has(def.ext)) return lockedView(def.ext);
  if (def.area === 'BUSINESS' && !bizFor(mod)) return businessGate();
  const q = ($('#search').value || '').toLowerCase();
  let rows = S.data[mod].filter(r => !q || JSON.stringify(r).toLowerCase().includes(q));
  if (def.sort) rows = rows.slice().sort((a, b) => String(b[def.sort] || '').localeCompare(String(a[def.sort] || '')));
  if (mod === 'opps') rows.sort((a, b) => oppScore(b).score - oppScore(a).score); // lohnendste Chance zuerst
  if (mod === 'tasks') rows.sort((a, b) => (a.done - b.done) || String(a.due || '9').localeCompare(String(b.due || '9')));
  const total = rows.length; rows = rows.slice(0, LIM[mod] || 200); // große Listen: erst 200 Zeilen, „Mehr anzeigen“ lädt nach
  const cols = def.cols || (r => Object.keys(def.f).slice(0, 5).map(k => esc(r[k])));
  const head = def.h || Object.values(def.f).slice(0, 5).map(x => x[0]);
  let extra = '';
  if (mod === 'contracts') { const y = S.data.contracts.reduce((a, r) => a + yearCost(r), 0), rec = findRecurring(), sub = rec.filter(r => !r.fixed), ry = sub.reduce((a, r) => a + yearCost(r), 0), saved = S.data.contracts.filter(r => r.cancelled).reduce((a, r) => a + NXBank.yearCost(r), 0), w = contractWatch();
    extra = `<div class="cards"><div class="card"><div class="k">Fixkosten pro Jahr</div><div class="v">${eur(y)}</div><div class="s">${eur(y / 12)} pro Monat</div></div><div class="card"><div class="k">Fristen in 60 Tagen</div><div class="v">${S.data.contracts.filter(r => { if (r.cancelled) return false; const d = daysUntil(contractDates(r).deadline); return d !== null && d <= 60; }).length}</div></div>${sub.length ? `<div class="card"><div class="k">Abos aus dem Kontoauszug</div><div class="v">${eur(ry)}</div><div class="s">pro Jahr · ${sub.length} <span>noch nicht eingetragen</span></div></div>` : ''}${saved ? `<div class="card"><div class="k">Gekündigt: gespart pro Jahr</div><div class="v">${eur(saved)}</div></div>` : ''}</div>
    ${w.length ? `<div class="panel" id="cwatch"><h3>Abbuchungen prüfen</h3><ul>${w.map(x => x.kind === 'zombie' ? `<li><b>${esc(x.name)}</b>: <span class="pill p-red">nach der Kündigung abgebucht</span> ${x.n}× · ${eur(x.amount)} · ${fmtD(x.date)} – <span>Geld zurückfordern und beim Anbieter widersprechen.</span></li>` : `<li><b>${esc(x.name)}</b>: <span class="pill ${x.to > x.from ? 'p-red' : 'p-green'}">${x.to > x.from ? 'Preis erhöht' : 'Preis gesenkt'}: ${eur(x.from)} → ${eur(x.to)}</span> <span class="muted small">${fmtD(x.date)}</span> <button class="btn sm" data-drift="${x.id}">Betrag übernehmen</button></li>`).join('')}</ul></div>` : ''}
    <div class="toolbar"><button class="btn" id="fromText">Vertrag aus Text erkennen</button></div>${sub.length ? `<div class="panel"><h3>Wiederkehrende Zahlungen erkannt</h3><p class="muted small">Aus deinen Umsätzen: gleiche Empfänger, ähnlicher Betrag, regelmäßiger Abstand. Noch nicht als Vertrag eingetragen.</p><table><thead><tr><th>Empfänger</th><th>Betrag</th><th>Zahlweise</th><th>pro Jahr</th><th>Nächste Abbuchung</th><th>Zahlungen</th><th></th></tr></thead><tbody>${rec.map((r, i) => r.fixed ? '' : `<tr><td data-l="Empfänger">${esc(r.name)}</td><td data-l="Betrag">${eur(r.cost)}${r.hike ? `<br><span class="pill ${r.hike.to > r.hike.from ? 'p-red' : 'p-green'}">${r.hike.to > r.hike.from ? 'Preis erhöht' : 'Preis gesenkt'}: ${eur(r.hike.from)} → ${eur(r.hike.to)}</span>` : ''}</td><td data-l="Zahlweise">${r.interval}</td><td data-l="pro Jahr"><b>${eur(yearCost(r))}</b></td><td data-l="Nächste Abbuchung">${fmtD(r.next)} ${dueP(r.next)}<br><span class="muted small">vorher kündigen</span></td><td data-l="Zahlungen">${r.n}× · zuletzt ${fmtD(r.last)}</td><td><button class="btn sm primary" data-recadd="${i}">Als Vertrag anlegen</button></td></tr>`).join('')}</tbody></table></div>` : ''}${rec.length > sub.length ? `<div class="panel" id="fixedRec"><h3>Feste Kosten erkannt</h3><p class="muted small">Miete, Kredit- und Darlehensraten: wiederkehrend, aber kein kündbares Abo. Als Vertrag eintragen, damit sie in den Fixkosten zählen.</p><table><tbody>${rec.map((r, i) => r.fixed ? `<tr><td data-l="Empfänger">${esc(r.name)}</td><td data-l="Betrag">${eur(r.cost)} ${r.interval}</td><td data-l="pro Jahr">${eur(yearCost(r))}</td><td data-l=""><button class="btn sm" data-recadd="${i}">Als Vertrag anlegen</button></td></tr>` : '').join('')}</tbody></table></div>` : ''}${(() => { const h = txHints(); return h.agg.length || h.yearly.length ? `<div class="panel"><h3>Genauer prüfen</h3>${h.agg.length ? `<p class="muted small">Sammel-Empfänger: Hinter PayPal, Apple, Google Play und Co. können mehrere Abos stecken. Schau im jeweiligen Konto nach, was dort läuft.</p><ul>${h.agg.map(a => `<li><b>${esc(a.name)}</b>: ${a.n} Abbuchungen, zusammen ${eur(a.sum)}</li>`).join('')}</ul>` : ''}${h.yearly.length ? `<p class="muted small">Einzelne größere Zahlung – verlängert sich das jährlich? Für Jahresabos reicht ein Jahr Kontoauszug oft nicht.</p><ul>${h.yearly.map(y => `<li><b>${esc(y.name)}</b>: ${eur(y.cost)} am ${fmtD(y.date)} · mögliche Verlängerung um ${fmtD(y.renew)}</li>`).join('')}</ul>` : ''}</div>` : ''; })()}`; }
  if (mod === 'tx') { const mo = today().slice(0, 7); const m = finTx().filter(r => (r.date || '').startsWith(mo)); const out = m.filter(r => r.kind !== 'Einnahme').reduce((a, r) => a + num(r.amount), 0), inc = m.filter(r => r.kind === 'Einnahme').reduce((a, r) => a + num(r.amount), 0); extra = `<div class="toolbar"><button class="btn" id="csvImp">Kontoauszug importieren (CSV)</button></div><div class="cards"><div class="card"><div class="k">Einnahmen ${mo}</div><div class="v">${eur(inc)}</div></div><div class="card"><div class="k">Ausgaben ${mo}</div><div class="v">${eur(out)}</div></div><div class="card"><div class="k">Saldo</div><div class="v">${eur(inc - out)}</div></div></div>${rentNote()}${budgetPanel()}${cashChart()}`; }
  if (mod === 'properties') { const ys = [...new Set([today().slice(0, 4), ...[...S.data.rentpay, ...S.data.propcost].map(r => (r.date || '').slice(0, 4)).filter(Boolean)])].sort().reverse(), y = V.propYear || ys[0], rows = propYear(y), tot = k => rows.reduce((a, r) => a + r[k], 0);
    extra = `<div class="panel"><h3>Jahresübersicht je Objekt</h3><div class="toolbar"><select id="pyear" style="width:auto">${ys.map(x => `<option ${x === y ? 'selected' : ''}>${x}</option>`).join('')}</select><button class="btn" id="pyCsv">Als CSV exportieren</button><a class="btn" href="#/rentpay">Mieteingänge</a><a class="btn" href="#/propcost">Ausgaben je Objekt</a></div>
    <table><thead><tr><th>Objekt</th><th>Mieteinnahmen</th><th>Ausgaben</th><th>Ergebnis</th></tr></thead><tbody>${rows.map(r => `<tr><td data-l="Objekt">${esc(r.object)}</td><td data-l="Mieteinnahmen">${eur(r.inc)}</td><td data-l="Ausgaben">${eur(r.exp)}${Object.keys(r.cost).length ? `<br><span class="muted small">${Object.entries(r.cost).map(([c, v]) => `<span>${esc(c)}</span> ${eur(v)}`).join(' · ')}</span>` : ''}</td><td data-l="Ergebnis"><b>${eur(r.net)}</b></td></tr>`).join('')}<tr><td><b>Summe</b></td><td><b>${eur(tot('inc'))}</b></td><td><b>${eur(tot('exp'))}</b></td><td><b>${eur(tot('net'))}</b></td></tr></tbody></table>
    <p class="muted small">Übersicht für deine Unterlagen oder deine Steuerberatung. Keine Steuerberatung: Was absetzbar ist, hängt von deinem Land und deiner Situation ab.</p></div>`; }
  if (mod === 'trips' && has('travel')) extra = `<div class="note" style="margin-bottom:12px">Travel Assistant aktiv: In jeder Reise erzeugt „Packliste“ eine Liste passend zu Dauer und Reiseart.</div>`;
  if (mod === 'pets' && has('petpro')) extra = `<div class="note" style="margin-bottom:12px">Pet Care Pro aktiv: Vor jeder fälligen Impfung entsteht automatisch eine Aufgabe. „Notfallkarte“ druckt alle Angaben für Tiersitter oder Tierklinik auf einer Seite.</div>`;
  if (mod === 'time') extra = timePanel();
  if (mod === 'opps' && S.data.opps.length) extra = `<div class="cards"><div class="card"><div class="k">Gewichtete Pipeline</div><div class="v">${eur(S.data.opps.reduce((a, r) => a + oppScore(r).weighted, 0))}</div><div class="s">${S.data.opps.length} <span>Chancen, nach Score sortiert</span></div></div></div>`;
  { const ix = { properties: 'realestate', pets: 'petpro', trips: 'travel', claims: 'claims', skills: 'skills', estate: 'estate', opps: 'opps', tenders: 'tenders' }[mod]; if (ix && has(ix) && !S.data[mod].length) extra = intro(ix) + extra; }
  if (mod === 'partners') extra = `<div class="note" style="margin-bottom:12px">Die Provision wird auf den <b>Nettobetrag</b> gerechnet, also ohne Umsatzsteuer. Verkäufe trägst du mit Beleg unter „Partner-Verkäufe“ ein. Erfundene Verkäufe zählen nicht.</div>`;
  return `${extra}<div class="toolbar"><button class="btn primary" id="add">+ Neu</button><label class="btn" style="flex-direction:row">CSV importieren<input type="file" id="modCsvImp" accept=".csv,text/csv" hidden></label><button class="btn" id="modCsvExp">CSV exportieren</button><span class="muted small">${total} Einträge</span>${total > rows.length ? `<span class="muted small">${rows.length} von ${total}</span><button class="btn sm" data-more="${mod}">Mehr anzeigen</button>` : ''}</div>
  <div class="panel" style="padding:0;overflow:auto"><table><thead><tr>${head.map(h => `<th>${def.h ? h : esc(h)}</th>`).join('')}<th></th></tr></thead><tbody>
  ${rows.map(r => `<tr>${cols(r).map((c, n) => `<td data-l="${esc(head[n] || '')}">${c}</td>`).join('')}<td style="white-space:nowrap">${mod === 'trips' && has('travel') ? `<button class="btn sm" data-pack="${r.id}">Packliste</button> ` : ''}${mod === 'pets' && has('petpro') ? `<button class="btn sm" data-petcard="${r.id}">Notfallkarte</button> ` : ''}${mod === 'customers' ? `<button class="btn sm" data-hist="${r.id}">Verlauf</button> ` : ''}<button class="btn sm" data-edit="${r.id}">Bearbeiten</button></td></tr>`).join('') || `<tr><td colspan="${head.length + 1}" class="muted">Noch keine Einträge.</td></tr>`}
  </tbody></table></div>`;
}
/* ---------- CSV je Modul: Spalten per Feldname/Bezeichnung/Alias zuordnen ---------- */
const CSV_ALIAS = { email: /e-?mail/, phone: /phone|telefon|mobil|handy/, company: /company|firma|organi[sz]ation|unternehmen/, city: /city|^ort$|stadt|wohnort/, notes: /notes?$|notiz/ };
const normH = h => String(h || '').toLowerCase().replace(/[€()]/g, '').replace(/\s+/g, ' ').trim();
function csvMap(mod, head) {
  const f = modDef(mod).f, H = head.map(normH), m = {};
  for (const [k, [label]] of Object.entries(f)) {
    let i = H.findIndex(h => h === k.toLowerCase() || h === normH(label));
    if (i < 0 && CSV_ALIAS[k]) i = H.findIndex(h => CSV_ALIAS[k].test(h));
    if (i >= 0 && !Object.values(m).includes(i)) m[k] = i;
  }
  if (m.name === undefined && f.name) { const fi = H.findIndex(h => /^(first name|vorname|given name)$/.test(h)), li = H.findIndex(h => /^(last name|nachname|family name|surname)$/.test(h)); if (fi >= 0 || li >= 0) m.name = [fi, li]; }
  return m;
}
function csvImportRows(mod, text) {
  const rows = parseCSV(text).filter(r => r.some(c => String(c).trim())); if (rows.length < 2) return 0;
  const f = modDef(mod).f, m = csvMap(mod, rows[0]); if (!Object.keys(m).length) return -1;
  let n = 0;
  const us = Object.fromEntries(Object.entries(m).filter(([k, i]) => f[k][1] === 'date' && !Array.isArray(i)).map(([k, i]) => [k, usDates(rows.slice(1), i)]));
  for (const r of rows.slice(1)) {
    const o = { id: uid() };
    for (const [k, i] of Object.entries(m)) {
      let v = Array.isArray(i) ? i.filter(x => x >= 0).map(x => r[x] || '').join(' ').trim() : (r[i] ?? '').trim();
      const t = f[k][1];
      if (t === 'number') { v = deNum(v); if (!isFinite(v)) v = ''; } else if (t === 'date') v = anyDate(v, us[k]); else if (t === 'checkbox') v = /^(1|true|ja|yes|x|wahr)$/i.test(v);
      o[k] = v;
    }
    if (Object.keys(o).some(k => k !== 'id' && o[k] !== '' && o[k] !== false)) { S.data[mod].push(o); n++; }
  }
  S.demo = false; save(); return n;
}
// =,+,-,@,Tab,CR am Zellanfang wertet Excel als Formel → mit ' entschärfen; echte Zahlen bleiben Zahlen
const csvCell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v) && !/^[+-]?\d+([.,]\d+)*$/.test(v)) v = "'" + v; return /[;"\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
function csvExport(mod) { const f = modDef(mod).f, ks = Object.keys(f); return '\uFEFF' + [ks.map(k => csvCell(f[k][0])).join(';'), ...S.data[mod].map(r => ks.map(k => csvCell(r[k])).join(';'))].join('\r\n'); }
// Real Estate → Finanzen: Mieteingänge zählen als Einnahme (nur gerechnet, nicht in tx gespeichert; abschaltbar über settings.rentFin).
// Schon von Hand oder per CSV erfasste Miete (Einnahme, gleicher Betrag, höchstens 7 Tage Abstand) zählt nicht doppelt.
function rentFin() {
  const all = [], dup = []; if (!has('realestate')) return { on: false, add: all, all, dup };
  const used = new Set(), inc = S.data.tx.filter(t => t.kind === 'Einnahme');
  for (const r of S.data.rentpay) {
    const date = r.date || (r.month ? r.month + '-01' : ''), amt = num(r.amount); if (!date || !(amt > 0)) continue;
    const m = inc.find(t => !used.has(t) && Math.abs(num(t.amount) - amt) < 0.005 && Math.abs(parseD(t.date || '') - parseD(date)) <= 7 * 864e5);
    if (m) { used.add(m); dup.push(r); } else all.push({ id: 'rent:' + r.id, date, desc: `Miete ${r.tenant || ''} (${r.property || ''})`, amount: amt, kind: 'Einnahme', cat: 'Sonstiges' });
  }
  const on = S.settings.rentFin !== false; return { on, add: on ? all : [], all, dup };
}
const finTx = () => [...S.data.tx, ...rentFin().add];
function rentNote() {
  if (!has('realestate') || !S.data.rentpay.length) return '';
  const f = rentFin();
  return `<div class="panel small" id="rentFinBox"><label><input type="checkbox" id="rentFin"${f.on ? ' checked' : ''}> <span>Mieteingänge aus „Immobilien“ als Einnahme mitzählen</span></label><div class="muted"><span>Mieteingänge</span>: ${f.all.length} · ${eur(f.all.reduce((a, x) => a + x.amount, 0))}${f.dup.length ? ` · <span>schon als Einnahme erfasst, nicht doppelt gezählt</span>: ${f.dup.length}` : ''} · <a href="#/rentpay">Mieteingänge</a></div></div>`;
}
function monthTotals(n = 6) {
  const d = new Date(today()), ms = [];
  for (let i = n - 1; i >= 0; i--) { const x = new Date(d.getFullYear(), d.getMonth() - i, 1); ms.push(x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0')); }
  const tx = finTx(); return ms.map(m => { const r = tx.filter(t => (t.date || '').startsWith(m)); return { m, inc: r.filter(t => t.kind === 'Einnahme').reduce((a, t) => a + num(t.amount), 0), out: r.filter(t => t.kind !== 'Einnahme').reduce((a, t) => a + num(t.amount), 0) }; });
}
// Gruppierte Balken, Slots 1/2 der validierten Dark-Palette (blau/orange), Legende + Tabelle als Textalternative.
function cashChart() {
  const d = monthTotals(); if (!d.some(x => x.inc || x.out)) return '';
  const W = 640, H = 200, P = 34, max = Math.max(...d.flatMap(x => [x.inc, x.out])) || 1, gw = (W - P) / d.length, bw = Math.min(28, gw / 2 - 6), y = v => H - 20 - (v / max) * (H - 40);
  const bar = (x, v, c, lbl) => { const top = y(v), h = H - 20 - top; return h <= 0 ? '' : `<path d="M${x},${H - 20}V${top + Math.min(4, h)}q0,-4 4,-4h${bw - 8}q4,0 4,4V${H - 20}Z" class="${c}"><title>${lbl}</title></path>`; };
  const ticks = [0, .5, 1].map(f => `<line x1="${P}" x2="${W}" y1="${y(max * f)}" y2="${y(max * f)}" class="gl"/><text x="${P - 6}" y="${y(max * f) + 4}" text-anchor="end" class="ax" font-size="10">${Math.round(max * f / 100) / 10}k</text>`).join('');
  const bars = d.map((x, i) => { const cx = P + gw * i + gw / 2; return bar(cx - bw - 1, x.inc, 's1', `${x.m} · Einnahmen · ${eur(x.inc)}`) + bar(cx + 1, x.out, 's2', `${x.m} · Ausgaben · ${eur(x.out)}`) + `<text x="${cx}" y="${H - 5}" text-anchor="middle" class="ax" font-size="10">${x.m.slice(5)}/${x.m.slice(2, 4)}</text>`; }).join('');
  return `<div class="panel"><h3>Einnahmen und Ausgaben, letzte 6 Monate</h3><div class="small" style="display:flex;gap:14px;margin-bottom:6px"><span><i class="sw1" style="display:inline-block;width:10px;height:10px;border-radius:2px"></i> Einnahmen</span><span><i class="sw2" style="display:inline-block;width:10px;height:10px;border-radius:2px"></i> Ausgaben</span></div><svg id="cashSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Einnahmen und Ausgaben je Monat">${ticks}${bars}</svg><details><summary class="small muted">Als Tabelle</summary><table><thead><tr><th>Monat</th><th>Einnahmen</th><th>Ausgaben</th><th>Saldo</th></tr></thead><tbody>${d.map(x => `<tr><td>${x.m}</td><td>${eur(x.inc)}</td><td>${eur(x.out)}</td><td>${eur(x.inc - x.out)}</td></tr>`).join('')}</tbody></table></details></div>`;
}
function budgetPanel() {
  const st = budgetStatus(), cats = M.tx.f.cat[1].options.filter(c => c !== 'Gehalt');
  return `<details class="panel" ${st.length ? 'open' : ''}><summary><b>Monatsbudgets</b> <span class="muted small">${st.filter(b => b.over).length} überschritten</span></summary>
  ${st.map(b => `<div style="margin:8px 0"><div style="display:flex;justify-content:space-between"><span>${esc(b.cat)}</span><span class="small">${eur(b.spent)} / ${eur(b.budget)} ${b.over ? '<span class="pill p-red">überschritten</span>' : b.pace ? '<span class="pill p-amber">schneller als geplant</span>' : ''}</span></div><div style="background:var(--raise);border-radius:6px;height:8px"><div style="background:${b.over ? '#ef4444' : b.pace ? '#f59e0b' : '#10b981'};height:8px;border-radius:6px;width:${Math.min(100, b.pct)}%"></div></div></div>`).join('')}
  <div class="fgrid" style="margin-top:10px">${cats.map(c => `<label>${esc(c)} €/Monat<input type="number" data-budget="${esc(c)}" value="${esc(S.settings.budgets[c] || '')}" placeholder="kein Budget"></label>`).join('')}</div></details>`;
}
function businessGate() { return `<div class="panel locked"><h3>NEXUS BUSINESS</h3><p class="muted">Kunden, Aufträge, Angebote und Rechnungen, Schichten, Lager und Gewinnanalyse.</p><p>Enthalten in NEXUS Business (49 €) und Komplett (${TIERS.complete.p}). Einmal zahlen, ohne Abo und ohne Konto.</p>${buyBtns('biz')}${S.trialAt && !trialLeft() ? '<p class="note" style="margin-top:10px">Dein 7-Tage-Test ist abgelaufen.</p>' : ''}<p class="muted small" style="margin-top:10px">Deine Daten bleiben gespeichert und lassen sich jederzeit unter Einstellungen als Backup exportieren.</p></div>`; }
window.closeModal = closeModal;

V.dashboard = () => {
  const up = [];
  for (const [k, T] of Object.entries(TRIG)) { if (T.ext && !has(T.ext)) continue; for (const it of T.items()) { const d = daysUntil(it.date); if (d !== null && d <= 60) up.push({ ...it, d, k: T.n }); } }
  up.sort((a, b) => a.d - b.d);
  const open = S.data.tasks.filter(t => !t.done).sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
  const mo = today().slice(0, 7); const spend = S.data.tx.filter(r => (r.date || '').startsWith(mo) && r.kind !== 'Einnahme').reduce((a, r) => a + num(r.amount), 0);
  const fix = S.data.contracts.reduce((a, r) => a + yearCost(r), 0) / 12;
  const openInv = S.data.invoices.filter(i => i.type === 'Rechnung' && i.status === 'offen');
  const low = S.data.stock.filter(r => num(r.qty) <= num(r.reorder)).length;
  const pipe = S.data.orders.filter(o => ['Angebot', 'Auftrag', 'In Arbeit'].includes(o.status)).reduce((a, o) => a + num(o.value), 0);
  const own = !S.demo && Object.values(S.data).some(v => Array.isArray(v) && v.length), bAge = S.lastBackup ? -daysUntil(S.lastBackup) : null;
  const backupNote = own && (bAge === null || bAge > 30) ? `<div class="note" style="margin-bottom:14px"><span>${bAge === null ? 'Noch kein Backup.' : 'Letztes Backup vor ' + bAge + ' Tagen.'}</span> <span>Deine Daten liegen nur in diesem Browser.</span> <span>Mit einer Backup-Datei sind sie sicher und ziehen auf ein anderes Gerät um.</span> <a class="btn sm" href="#/settings">Backup exportieren</a></div>` : '';
  const fresh = !S.demo && !own;
  // Erst nach dem Einstieg (eigene oder Beispieldaten) zeigen, damit Neue zuerst die Begrüßung sehen
  const dcNote = S.settings.noDc || !Object.values(S.data).some(v => Array.isArray(v) && v.length) ? '' : `<div class="note" style="margin-bottom:14px">NEXUS hat einen Discord: Hilfe, Ideen, Updates. <a class="btn sm" href="https://discord.gg/SpCWqRawbZ" target="_blank" rel="noopener">Discord beitreten</a> <button class="btn sm" id="dcHide">Ausblenden</button></div>`;
  return `${backupNote}${dcNote}${S.demo ? `<div class="note" style="margin-bottom:14px">Beispieldaten aktiv. <button class="btn sm" id="clearDemo">Beispieldaten löschen</button></div>` : (fresh ? welcome() : own ? startList() : '')}${fresh ? '' : `
  <div class="cards">
    <div class="card"><div class="k">Offene Aufgaben</div><div class="v">${open.length}</div><div class="s">${open.filter(t => daysUntil(t.due) < 0).length} überfällig</div></div>
    <div class="card"><div class="k">Fristen ≤ 60 Tage</div><div class="v">${up.length}</div><div class="s">Verträge, Garantien, Impfungen …</div></div>
    <div class="card"><div class="k">Ausgaben ${mo}</div><div class="v">${eur(spend)}</div><div class="s">Fixkosten ${eur(fix)}/Monat</div></div>
    ${biz() ? `<div class="card"><div class="k">Offene Rechnungen</div><div class="v">${eur(openInv.reduce((a, i) => a + invTotal(i).gross, 0))}</div><div class="s">${openInv.length} Rechnungen</div></div>
    <div class="card"><div class="k">Pipeline</div><div class="v">${eur(pipe)}</div><div class="s">Angebote und laufende Aufträge</div></div>
    <div class="card"><div class="k">Lager</div><div class="v">${low}</div><div class="s">Artikel unter Meldebestand</div></div>` : ''}
  </div>
  <div class="dash">${cashChart() || `<div class="panel"><h3>Einnahmen und Ausgaben, letzte 6 Monate</h3><p class="muted">Noch keine Daten.</p><p class="small">Kontoauszug importieren oder Buchungen eintragen, dann erscheint hier der Verlauf.</p></div>`}
    <div class="panel"><h3>Schnellaktionen</h3><div class="qbtns"><button class="btn" id="runAuto">Automationen jetzt ausführen</button><button class="btn" id="icsAll">Fristen in Kalender (.ics)</button><button class="btn" id="dashCsv">Kontoauszug importieren (CSV)</button><a class="btn" href="#/settings">Backup exportieren</a>${biz() ? '<a class="btn" href="#/invoices">Angebote & Rechnungen</a>' : ''}</div></div>
  </div>
  <div class="grid g2" style="gap:16px">
    <div class="panel"><h3>Nächste Fristen</h3>${up.slice(0, 10).map(i => `<div class="rowline"><span>${esc(i.t)}<br><span class="muted small">${esc(i.k)} · ${fmtD(i.date)}</span></span>${dueP(i.date)}</div>`).join('') || '<p class="muted">Keine Fristen in den nächsten 60 Tagen.</p>'}</div>
    <div class="panel"><h3>Aufgaben</h3>${open.slice(0, 10).map(t => `<label style="flex-direction:row;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);color:var(--txt)"><input type="checkbox" data-done="${t.id}" style="width:auto"> <span style="flex:1">${esc(t.title)}<br><span class="muted small">${esc(t.source || '')}</span></span>${t.due ? dueP(t.due) : ''}</label>`).join('') || '<p class="muted">Alles erledigt.</p>'}
</div>
  </div>
  <div class="dash">${addonPanel()}${sysPanel()}</div>`}`;
};
// Control Center: Add-on-Status aus den Lizenzen, Systemwerte aus diesem Browser – nur echte Werte, nichts geschätzt
function addonPanel() {
  const st = EXT.map(e => [e, extState(e.id)]), n = st.filter(x => x[1] !== 'locked').length;
  return `<div class="panel"><div class="ph"><h3>Add-ons</h3><span class="pill ${n ? 'p-green' : 'p-gray'}">${n} / ${EXT.length}</span> <span class="small muted">aktiv</span></div><ul class="xlist">${st.map(([e, s]) => `<li><i class="sd ${s}" aria-hidden="true"></i><a href="#/${extGo(e) || 'market'}">${esc(e.n)}</a><span class="small muted">${{ own: 'gekauft', trial: 'im Test', locked: 'gesperrt' }[s]}</span></li>`).join('')}</ul><p class="small" style="margin:10px 0 0"><a href="#/market">Erweiterungen</a></p></div>`;
}
function sysPanel() {
  const raw = localStorage.getItem(LS) || '', kb = Math.ceil(raw.length / 1024), pct = Math.min(100, raw.length / 5e6 * 100);
  const rows = Object.values(S.data).reduce((a, v) => a + (Array.isArray(v) ? v.length : 0), 0);
  return `<div class="panel"><h3>System</h3><dl class="sys"><div><dt>Datensätze</dt><dd>${rows}</dd></div><div><dt>Speicher (von ca. 5 MB)</dt><dd>${kb} KB</dd></div></dl><div class="meter" role="img" aria-label="${pct.toFixed(1)} %"><i style="width:${Math.max(pct, 1)}%"></i></div><dl class="sys"><div><dt>Letztes Backup</dt><dd>${S.lastBackup ? fmtD(S.lastBackup) : 'noch keins'}</dd></div><div><dt>Offline-Modus</dt><dd>${navigator.serviceWorker?.controller ? 'bereit' : 'nicht aktiv'}</dd></div></dl></div>`;
}
// Erststart: nach Aufgabe statt nach Selbsteinordnung fragen (Positionierung: Abos/Fristen zuerst)
const GOALS = [
  ['tx', '🔎', 'Vergessene Abos finden', 'Kontoauszug als CSV-Datei importieren: NEXUS findet wiederkehrende Zahlungen und Preiserhöhungen. Ohne Bank-Login.', 'Kontoauszug importieren'],
  ['contracts', '📅', 'Keine Kündigungsfrist verpassen', 'Vertrag oder Abo eintragen: NEXUS rechnet aus, bis wann du kündigen musst, und erinnert dich rechtzeitig.', 'Vertrag eintragen'],
  ['selbst', '🧾', 'Angebote und Rechnungen schreiben', 'Kunden, Angebote, Rechnungen und Zahlungserinnerungen. Teil von Business, 7 Tage kostenlos testen.', 'Einrichten'],
];
function welcome() {
  return `<div class="panel welcome"><h2>Willkommen bei ${esc(S.brand.name)}</h2><p class="lead">Was willst du zuerst erledigen?</p>
  <div class="goals">${GOALS.map(([k, ic, t, d, b]) => `<div class="goal"><span class="gi" aria-hidden="true">${ic}</span><b>${t}</b><span class="small muted">${d}</span><button class="btn primary" ${k === 'selbst' ? 'data-profile="selbst"' : `data-start="${k}"`}>${b}</button></div>`).join('')}
  <div class="goal"><span class="gi" aria-hidden="true">👀</span><b>Erst mal umsehen</b><span class="small muted">Alle Bereiche mit Beispieldaten ansehen. Mit einem Klick wieder gelöscht.</span><button class="btn" id="loadDemo">Beispieldaten laden</button></div></div>
  ${S.trialAt || S.lic?.length ? '' : '<p class="small">Kostenlos: die LIFE-Grundfunktionen. Mit den Beispieldaten oder einem Profil startet ein 7-Tage-Test aller übrigen Funktionen – ohne Konto, ohne Zahlungsdaten. Danach geht es mit Free weiter, oder du kaufst einmalig ab 19 €.</p>'}
  <p class="small muted">Kein Konto, kein Bank-Login, keine Cloud: Deine Daten bleiben in diesem Browser. Keine automatische Synchronisation – auf ein anderes Gerät kommst du mit einer Backup-Datei.</p>
  <div class="profiles"><span class="small muted">Oder nach Lebenslage einrichten:</span>${Object.entries(PROFILES).map(([k, p]) => `<button class="btn sm" data-profile="${k}" title="${esc(p.d)}">${esc(p.n)}</button>`).join('')}</div></div>`;
}
// Fortschritt für neue Nutzer mit eigenen Daten; verschwindet, wenn alles erledigt oder ausgeblendet ist
function startList() {
  if (S.settings.noStart) return '';
  const st = [[S.data.contracts.length, 'Ersten Vertrag oder ein Abo eintragen', '#/contracts'], [S.data.tx.length, 'Kontoauszug importieren (CSV)', '#/tx'], [S.icsAt, 'Fristen in deinen Kalender übernehmen (.ics)', ''], [S.lastBackup, 'Backup speichern – auch für den Umzug auf ein anderes Gerät', '#/settings']];
  const n = st.filter(s => s[0]).length; if (n === st.length) return '';
  return `<div class="panel start"><div class="toolbar" style="margin:0 0 6px"><h3 style="margin:0">Erste Schritte</h3><span class="pill p-blue">${n} von ${st.length}</span><span class="spacer"></span><button class="btn sm" id="startHide">Ausblenden</button></div><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${st.length}" aria-valuenow="${n}"><i style="width:${n / st.length * 100}%"></i></div>
  <ul class="steps">${st.map(([d, t, h]) => `<li class="${d ? 'done' : ''}"><span aria-hidden="true">${d ? '✓' : '○'}</span> ${d ? `<span>${t}</span>` : h ? `<a href="${h}">${t}</a>` : `<button class="linkbtn" data-ics>${t}</button>`}</li>`).join('')}</ul></div>`;
}
V.forecast = () => {
  if (!has('finance_ai')) return lockedView('finance_ai');
  const mo = today().slice(0, 7); const d = new Date(); const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); const day = d.getDate();
  const cur = S.data.tx.filter(r => (r.date || '').startsWith(mo) && r.kind !== 'Einnahme');
  const byCat = {}; cur.forEach(r => byCat[r.cat || 'Sonstiges'] = (byCat[r.cat || 'Sonstiges'] || 0) + num(r.amount));
  const prev = iso(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7);
  const pCat = {}; S.data.tx.filter(r => (r.date || '').startsWith(prev) && r.kind !== 'Einnahme').forEach(r => pCat[r.cat || 'Sonstiges'] = (pCat[r.cat || 'Sonstiges'] || 0) + num(r.amount));
  const total = Object.values(byCat).reduce((a, b) => a + b, 0);
  const proj = total / day * dim; const max = Math.max(1, ...Object.values(byCat), ...Object.values(pCat));
  const inc = finTx().filter(r => (r.date || '').startsWith(mo) && r.kind === 'Einnahme').reduce((a, r) => a + num(r.amount), 0);
  return `${!total && !Object.keys(pCat).length ? intro('finance_ai') + '<div class="toolbar"><a class="btn primary" href="#/tx">Finanzen</a></div>' : ''}<div class="cards"><div class="card"><div class="k">Bisher ${mo}</div><div class="v">${eur(total)}</div><div class="s">Tag ${day} von ${dim}</div></div><div class="card"><div class="k">Prognose Monatsende</div><div class="v">${eur(proj)}</div><div class="s">bei gleichem Tempo</div></div><div class="card"><div class="k">Vormonat</div><div class="v">${eur(Object.values(pCat).reduce((a, b) => a + b, 0))}</div></div><div class="card"><div class="k">Einnahmen ${mo}</div><div class="v">${eur(inc)}</div><div class="s"><span>Saldo zum Monatsende</span> ${eur(inc - proj)}</div></div></div>${rentNote()}
  <div class="panel"><h3>Kategorien: dieser Monat gegenüber Vormonat</h3>${[...new Set([...Object.keys(byCat), ...Object.keys(pCat)])].map(c => `<div style="margin:8px 0"><div class="small">${esc(c)} <span class="muted">${eur(byCat[c] || 0)} · <span>Vormonat</span> ${eur(pCat[c] || 0)}</span></div><div style="background:var(--accent,#7c9cff);height:8px;border-radius:4px;width:${(byCat[c] || 0) / max * 100}%"></div><div style="background:var(--line2);height:4px;border-radius:4px;margin-top:2px;width:${(pCat[c] || 0) / max * 100}%"></div></div>`).join('') || '<p class="muted">Noch keine Ausgaben in diesem oder dem letzten Monat.</p>'}</div>`;
};
V.invoices = () => {
  if (!bizFor('invoices')) return businessGate();
  const ag = agingBuckets();
  return `${!S.data.invoices.length && has('invoice_auto') ? intro('invoice_auto') : ''}<div class="toolbar"><button class="btn primary" data-newinv="Angebot">+ Angebot</button><button class="btn primary" data-newinv="Rechnung">+ Rechnung</button><button class="btn" id="invCsv" title="Alle Belege mit Netto, Steuer, Brutto und Bezahlt-Datum">CSV für Buchhaltung</button></div>
  ${ag.some(x => x) ? `<div class="cards" id="aging"><div class="card"><div class="k">Offen, noch nicht fällig</div><div class="v">${eur(ag[0])}</div></div><div class="card"><div class="k">1–30 Tage überfällig</div><div class="v">${eur(ag[1])}</div></div><div class="card"><div class="k">31–60 Tage überfällig</div><div class="v">${eur(ag[2])}</div></div><div class="card"><div class="k">Über 60 Tage überfällig</div><div class="v">${eur(ag[3])}</div></div></div>` : ''}
  <div class="panel" style="padding:0;overflow:auto"><table><thead><tr><th>Nr.</th><th>Typ</th><th>Kunde</th><th>Datum</th><th>Brutto</th><th>Marge</th><th>Status</th><th></th></tr></thead><tbody>
  ${S.data.invoices.slice().reverse().map(i => { const t = invTotal(i); const m = t.net ? (t.net - t.cost) / t.net * 100 : 0; const over = i.type === 'Rechnung' && i.status === 'offen' && daysUntil(i.due) < 0; return `<tr><td>${esc(i.no)}${num(i.repeat) ? ' <span class="pill p-green" title="Wiederkehrende Rechnung">↻</span>' : ''}</td><td>${esc(i.type)}</td><td>${esc(i.customer)}</td><td>${fmtD(i.date)}</td><td>${eur(t.gross)}</td><td><span class="pill ${m < S.settings.minMargin ? 'p-red' : 'p-green'}">${m.toFixed(0)} %</span></td><td><span class="pill ${i.status === 'bezahlt' || i.status === 'angenommen' ? 'p-green' : over ? 'p-red' : 'p-amber'}">${over ? 'überfällig' : esc(i.status)}</span>${i.status === 'offen' && paidSum(i) ? ` <span class="pill p-blue">teilbezahlt</span>` : ''}</td><td style="white-space:nowrap"><button class="btn sm" data-inv="${i.id}">Öffnen</button> <button class="btn sm" data-dup="${i.id}" title="Kopie mit neuer Nummer und heutigem Datum">Duplizieren</button>${i.type === 'Rechnung' && i.status === 'offen' ? ` <button class="btn sm" data-paid="${i.id}">Bezahlt</button>` : ''}${over ? ` <a class="btn sm" href="${esc(dunMail(i))}" data-dun="${i.id}">Zahlungserinnerung</a>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="muted">Noch keine Angebote oder Rechnungen.</td></tr>'}</tbody></table></div>`;
};
/* ---------- Zeiterfassung: Timer (Startzeit gespeichert, überlebt Reload), offene Zeiten → Rechnung ---------- */
const billedInv = r => r.invId && S.data.invoices.find(i => i.id === r.invId); // gelöschte Rechnung gibt die Zeit wieder frei
const unbilled = () => S.data.time.filter(r => r.billable && !billedInv(r));
function defRate(customer) { const t = S.data.time, l = [...t].reverse().find(r => r.customer === customer && num(r.rate)) || [...t].reverse().find(r => num(r.rate)); if (l) return num(l.rate); const s = S.data.services.find(x => /^(std|h|stunde|hour|hr)\.?$/i.test(String(x.unit || '').trim())); return s ? num(s.price) : 0; }
const dur = ms => { const m = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(m / 3600)}:${String(Math.floor(m / 60) % 60).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
setInterval(() => { const c = document.getElementById('tclock'); if (c && S.timer) c.textContent = dur(Date.now() - S.timer.start); }, 1000);
function timeStop() {
  const T = S.timer; if (!T) return null;
  const r = { id: uid(), date: iso(new Date(T.start)), customer: T.customer, project: T.project, desc: T.desc, hours: Math.max(0.01, Math.round((Date.now() - T.start) / 36e3) / 100), rate: defRate(T.customer), billable: true, timer: true };
  S.data.time.push(r); S.timer = null; save(); return r;
}
function billTime(customer) {
  const es = unbilled().filter(r => (r.customer || '') === customer).sort((a, b) => String(a.date).localeCompare(String(b.date))); if (!es.length) return null;
  const pj = [...new Set(es.map(r => r.project || ''))], ord = pj.length === 1 && pj[0] ? S.data.orders.find(o => o.title === pj[0] && (!o.customer || o.customer === customer)) : null;
  const inv = { id: uid(), type: 'Rechnung', no: nextNo('Rechnung'), customer, date: today(), due: addDays(today(), 14), ...taxDefault(), items: es.map(r => ({ desc: [fmtD(r.date), pj.length > 1 && r.project, r.desc].filter(Boolean).join(' · '), qty: num(r.hours), price: num(r.rate), cost: 0, kind: 'Arbeit' })), status: 'offen', note: '' };
  if (ord) inv.order = ord.id;
  S.data.invoices.push(inv); es.forEach(r => r.invId = inv.id); save(); return inv;
}
function timePanel() {
  if (!biz()) return ''; const T = S.timer, wk = mondayOf(today()), we = addDays(wk, 6), week = S.data.time.filter(r => r.date >= wk && r.date <= we), ub = unbilled(), byC = {};
  ub.forEach(r => { const c = byC[r.customer || ''] ||= { h: 0, v: 0 }; c.h += num(r.hours); c.v += num(r.hours) * num(r.rate); });
  const dl = (id, arr) => `<datalist id="${id}">${arr.map(x => `<option value="${esc(x)}">`).join('')}</datalist>`;
  return `<div class="panel" id="tpanel"><h3>Timer</h3>${T ? `<div class="toolbar"><b id="tclock" style="font-size:1.4rem;font-variant-numeric:tabular-nums">${dur(Date.now() - T.start)}</b><span>${esc(T.customer)}${T.project ? ' · ' + esc(T.project) : ''}${T.desc ? ' · ' + esc(T.desc) : ''}</span><button class="btn primary" id="tStop">Stopp und speichern</button><button class="btn" id="tCancel">Verwerfen</button></div>`
    : `<div class="fgrid"><label>Kunde<input id="tCust" list="dlTc">${dl('dlTc', S.data.customers.map(c => c.name))}</label><label>Auftrag / Projekt<input id="tProj" list="dlTp">${dl('dlTp', S.data.orders.map(o => o.title))}</label><label>Tätigkeit<input id="tDesc"></label></div><div class="toolbar" style="margin-top:10px"><button class="btn primary" id="tStart">▶ Timer starten</button></div>`}</div>
  <div class="cards"><div class="card"><div class="k">Diese Woche</div><div class="v" id="tweek">${f1(week.reduce((a, r) => a + num(r.hours), 0))} h</div><div class="s">${f1(week.filter(r => r.billable).reduce((a, r) => a + num(r.hours), 0))} h <span>abrechenbar</span></div></div><div class="card"><div class="k">Nicht abgerechnet</div><div class="v">${eur(ub.reduce((a, r) => a + num(r.hours) * num(r.rate), 0))}</div><div class="s">${f1(ub.reduce((a, r) => a + num(r.hours), 0))} h</div></div></div>
  ${ub.length ? `<div class="panel" id="tunbilled"><h3>Nicht abgerechnete Zeit → Rechnung</h3><table><thead><tr><th>Kunde</th><th>Stunden</th><th>Betrag</th><th></th></tr></thead><tbody>${Object.entries(byC).map(([c, x]) => `<tr><td data-l="Kunde">${esc(c) || '–'}</td><td data-l="Stunden">${f1(x.h)} h</td><td data-l="Betrag">${eur(x.v)}</td><td><button class="btn sm primary" data-billtime="${esc(c)}">Rechnung erstellen</button></td></tr>`).join('')}</tbody></table></div>` : ''}`;
}
/* ---------- Teilzahlungen: Zahlungen je Rechnung, offener Betrag ---------- */
const paidSum = i => (i.payments || []).reduce((a, x) => a + num(x.amount), 0);
const balance = i => i.status === 'bezahlt' ? 0 : Math.max(0, Math.round((invTotal(i).gross - paidSum(i)) * 100) / 100);
// Kundenhistorie: alle Belege und Aufträge eines Kunden mit offenem und bezahltem Betrag.
function custHistory(id) {
  const c = S.data.customers.find(x => x.id === id); if (!c) return;
  const inv = S.data.invoices.filter(i => i.customer === c.name), ord = S.data.orders.filter(o => o.customer === c.name), sum = s => inv.filter(i => i.type === 'Rechnung' && i.status !== 'storniert').reduce((a, i) => a + (s === 'offen' ? balance(i) : invTotal(i).gross - balance(i)), 0);
  const rows = [...inv.map(i => ({ d: i.date, h: `<span>${esc(i.type)}</span> ${esc(i.no)}`, v: invTotal(i).gross, s: i.type === 'Rechnung' && i.status === 'offen' && daysUntil(i.due) < 0 ? 'überfällig' : i.status })), ...ord.map(o => ({ d: o.date, h: esc(o.title), v: num(o.value), s: o.status }))].sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
  modal(`<h3>${esc(c.name)}${c.company ? ' · ' + esc(c.company) : ''}</h3><div class="cards" id="hcards"><div class="card"><div class="k">Offen</div><div class="v">${eur(sum('offen'))}</div></div><div class="card"><div class="k">Bezahlt</div><div class="v">${eur(sum('bezahlt'))}</div></div><div class="card"><div class="k">Aufträge</div><div class="v">${ord.length}</div></div></div>${c.notes ? `<p class="small">${lines(c.notes)}</p>` : ''}
  <table><thead><tr><th>Datum</th><th>Beleg / Auftrag</th><th>Betrag</th><th>Status</th></tr></thead><tbody>${rows.map(x => `<tr><td>${fmtD(x.d)}</td><td>${x.h}</td><td>${eur(x.v)}</td><td>${esc(x.s)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Noch keine Belege oder Aufträge.</td></tr>'}</tbody></table><button class="btn" onclick="closeModal()">Schließen</button>`);
}
// Zahlungserinnerung als mailto: Empfänger aus CRM, Stufe aus Anzahl bisheriger Erinnerungen.
function dunMail(i) {
  const c = S.data.customers.find(x => x.name === i.customer) || {}, t = { gross: balance(i) }, lvl = (i.dunned || 0) + 1, en = NX_LANG === 'en', from = S.user.name || S.brand.name;
  const subj = en ? `${lvl > 1 ? lvl + '. reminder' : 'Payment reminder'}: invoice ${i.no}` : `${lvl > 1 ? lvl + '. Erinnerung' : 'Zahlungserinnerung'}: Rechnung ${i.no}`;
  const body = en ? `Hello ${i.customer},\n\nour invoice ${i.no} of ${fmtD(i.date)} for ${eur(t.gross)} was due on ${fmtD(i.due)}. We have not received the payment yet; it may simply have been overlooked.\n\nPlease transfer the amount within the next 7 days. If you have already paid, please ignore this message.\n\nKind regards\n${from}`
    : `Hallo ${i.customer},\n\nunsere Rechnung ${i.no} vom ${fmtD(i.date)} über ${eur(t.gross)} war am ${fmtD(i.due)} fällig. Bisher ist keine Zahlung eingegangen – vielleicht ist sie nur untergegangen.\n\nBitte überweise den Betrag innerhalb der nächsten 7 Tage. Falls du schon bezahlt hast, betrachte diese Nachricht als erledigt.\n\nViele Grüße\n${from}`;
  return `mailto:${encodeURIComponent(c.email || '')}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
}
function dupInvoice(id) {
  const o = S.data.invoices.find(x => x.id === id); if (!o) return null;
  const c = { ...JSON.parse(JSON.stringify(o)), id: uid(), no: nextNo(o.type), date: today(), due: addDays(today(), Math.max(0, -daysUntil(o.date) + daysUntil(o.due)) || 14), status: 'offen' };
  delete c.dunned; delete c.log; S.data.invoices.push(c); save(); return c;
}
// Wiederkehrende Rechnungen: Kopie je fälligem Intervall, gerechnet ab Originaldatum (kein Datumsdrift), höchstens 24 je Lauf.
function runRecurring() {
  let made = 0;
  for (const o of S.data.invoices.slice()) {
    if (o.type !== 'Rechnung' || !num(o.repeat) || o.status === 'storniert') continue;
    for (let k = 0; k < 24; k++) {
      const d = addMonths(o.date, ((o.runs || 0) + 1) * num(o.repeat)); if (d > today()) break;
      const c = { ...JSON.parse(JSON.stringify(o)), id: uid(), no: nextNo('Rechnung'), date: d, due: addDays(d, Math.max(0, daysUntil(o.due) - daysUntil(o.date)) || 14), status: 'offen', from: o.no };
      delete c.repeat; delete c.runs; delete c.dunned; delete c.log; S.data.invoices.push(c); o.runs = (o.runs || 0) + 1; made++;
    }
  }
  if (made) save(); return made;
}
// Höchste Nummer + 1 (nicht Anzahl + 1): nach dem Löschen eines Belegs keine doppelten Nummern.
// Präfix: wie bestehende Belege dieses Typs; nur ganz neue englische Nutzer bekommen INV-/QT-.
function nextNo(type) { const own = S.data.invoices.filter(i => i.type === type).map(i => String(i.no || '')), en = type === 'Angebot' ? 'QT' : 'INV', p = (own.some(n => n.startsWith(en + '-')) || (!own.length && NX_LANG === 'en') ? en : type === 'Angebot' ? 'AN' : 'RE') + '-' + today().slice(0, 4) + '-'; const n = Math.max(0, ...S.data.invoices.filter(i => String(i.no || '').startsWith(p)).map(i => parseInt(i.no.slice(p.length)) || 0)) + 1; return p + String(n).padStart(3, '0'); }
// Steuer-Vorgabe: letzter Beleg, sonst je Währung (USA: Sales tax je Bundesstaat, daher 0 %; UK 20 % VAT; sonst 19 % USt).
function taxDefault() { const l = S.data.invoices[S.data.invoices.length - 1]; return l ? { vat: num(l.vat), tax: l.tax || 'USt' } : CUR === 'USD' ? { vat: 0, tax: 'Sales tax' } : CUR === 'GBP' ? { vat: 20, tax: 'VAT' } : { vat: 19, tax: NX_LANG === 'en' ? 'VAT' : 'USt' }; }
const tEN = s => NX_LANG === 'en' && window.NX_EN?.[s] || s; // gespeicherte deutsche Vorlagenwerte (Leistungen) auf englischen Belegen
const httpsUrl = s => { try { const u = new URL(String(s || '').trim()); return u.protocol === 'https:' ? u.href : ''; } catch (e) { return ''; } };
const lines = s => esc(s).replace(/\n/g, '<br>');
// Logo: nur PNG/JPEG/SVG als Data-URL, höchstens 200 KB; Rasterbilder notfalls per Canvas verkleinern. SVG nur als <img> (dort laufen keine Skripte).
const LOGO_MAX = 200 * 1024, logoOk = s => /^data:image\/(png|jpeg|svg\+xml);base64,[a-z0-9+/=]+$/i.test(String(s || '')) && s.length * 0.75 <= LOGO_MAX;
async function fitLogo(url, type) {
  if (url.length * 0.75 <= LOGO_MAX) return url;
  if (type === 'image/svg+xml') return '';
  const img = new Image(); img.src = url; await img.decode();
  for (const [max, t] of [[600, type], [400, type], [400, 'image/jpeg'], [250, 'image/jpeg']]) {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
    if (t === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(img, 0, 0, c.width, c.height);
    const out = c.toDataURL(t, 0.85); if (out.length * 0.75 <= LOGO_MAX) return out;
  }
  return '';
}
// CSV: Zellen mit = + - @ am Anfang bekommen ' davor (Formel-Injektion in Excel/Sheets); negative Zahlen bleiben Zahlen.
function invCsv() {
  const en = NX_LANG === 'en', sep = en ? ',' : ';', cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v) && !/^-?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return v.includes(sep) || /["\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }, r2 = x => (Math.round(x * 100 + 1e-7) / 100).toFixed(2), n2 = x => en ? r2(x) : r2(x).replace('.', ','); // wie auf dem Beleg gerundet
  const head = en ? ['Number', 'Type', 'Customer', 'Company', 'Date', 'Due', 'Status', 'Paid on', 'Net', 'Tax', 'Tax %', 'Tax amount', 'Gross', 'Paid amount', 'Balance due', 'Currency'] : ['Nummer', 'Typ', 'Kunde', 'Firma', 'Datum', 'Fällig', 'Status', 'Bezahlt am', 'Netto', 'Steuer', 'Steuer %', 'Steuerbetrag', 'Brutto', 'Bezahlt', 'Offen', 'Währung'];
  return '\uFEFF' + [head.map(cell).join(sep), ...S.data.invoices.map(i => { const t = invTotal(i), c = S.data.customers.find(x => x.name === i.customer) || {}; return [i.no, en ? { Angebot: 'Quote', Rechnung: 'Invoice' }[i.type] : i.type, i.customer, c.company, i.date, i.due, en ? tEN(i.status) : i.status, i.paidAt, n2(t.net), i.tax || 'USt', num(i.vat), n2(t.vat), n2(t.gross), n2(i.type === 'Rechnung' && i.status !== 'storniert' ? t.gross - balance(i) : 0), n2(i.type === 'Rechnung' && i.status !== 'storniert' ? balance(i) : 0), CUR].map(cell).join(sep); })].join('\r\n');
}
// Offene Rechnungen nach Alter (wie „Aged receivables“): noch nicht fällig, 1–30, 31–60, über 60 Tage überfällig.
function agingBuckets() {
  const b = [0, 0, 0, 0]; S.data.invoices.filter(i => i.type === 'Rechnung' && i.status === 'offen').forEach(i => { const d = -(daysUntil(i.due) ?? 0); b[d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : 3] += balance(i); }); return b;
}
function invEditor(id, type) {
  let i = id ? S.data.invoices.find(x => x.id === id) : { id: uid(), type, no: nextNo(type), customer: '', date: today(), due: addDays(today(), 14), ...taxDefault(), items: [{ desc: '', qty: 1, price: 0, cost: 0 }], status: 'offen', note: '' };
  const st = S.settings; let mine = !(st.bizAddr || st.payInfo) || !!(st.payLink && !httpsUrl(st.payLink)); // „Deine Angaben“ offen lassen, solange leer oder gerade bearbeitet
  const draw = () => {
    const t = invTotal(i); const cust = S.data.customers.find(c => c.name === i.customer) || {}, q = i.type === 'Angebot', dep = q ? num(i.deposit) : 0, link = httpsUrl(st.payLink), taxL = i.tax || 'USt';
    const th = h => `<th style="background:#f3f4f6;color:#111">${h}</th>`; // Inline: #view table/th (app.css) würden sonst helle Schrift auf Weiß erzwingen
    $('#view').innerHTML = `<div class="toolbar noprint"><button class="btn" id="iback">← Zurück</button><button class="btn primary" id="isave">Speichern</button><button class="btn" onclick="window.print()">Drucken / PDF</button>
    ${q ? `<button class="btn" id="iconv">${has('invoice_auto') ? 'In Rechnung umwandeln' : '🔒 In Rechnung umwandeln (Invoice Automation)'}</button>` : ''}
    <select id="istatus" style="width:auto">${(q ? ['offen', 'angenommen', 'abgelehnt'] : ['offen', 'bezahlt', 'storniert']).map(s => `<option ${s === i.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
    <button class="btn danger" id="idel">Löschen</button></div>
    <div class="panel noprint"><div class="fgrid"><label>Kunde<input id="icust" list="dlc" value="${esc(i.customer)}"><datalist id="dlc">${S.data.customers.map(c => `<option value="${esc(c.name)}">`).join('')}</datalist></label><label>Nummer<input id="ino" value="${esc(i.no)}"></label><label>Datum<input type="date" id="idate" value="${esc(i.date)}"></label><label>${q ? 'Gültig bis' : 'Zahlbar bis'}<input type="date" id="idue" value="${esc(i.due)}"></label><label>Steuer-Bezeichnung<input id="itax" list="dltax" value="${esc(taxL)}"><datalist id="dltax">${['Sales tax', 'VAT', 'GST', 'Tax', 'USt', 'MwSt'].map(x => `<option value="${x}">`).join('')}</datalist></label><label>Steuersatz %<input type="number" step="any" id="ivat" value="${num(i.vat)}"></label>${q ? `<label>Anzahlung %<input type="number" step="any" min="0" max="100" id="idep" value="${dep || ''}"></label>` : `<label>Wiederholen<select id="irep">${[[0, 'nie'], [1, 'monatlich'], [3, 'vierteljährlich'], [12, 'jährlich']].map(([v, l]) => `<option value="${v}" ${num(i.repeat) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`}<label>Leistung hinzufügen<select id="isvc"><option value="">– aus Leistungen –</option>${S.data.services.map(s => `<option value="${s.id}">${esc(s.name)} (${eur(s.price)}/${esc(s.unit)})</option>`).join('')}</select></label><label>Auftrag / Projekt<select id="iord"><option value="">–</option>${S.data.orders.filter(o => !i.customer || o.customer === i.customer || o.id === i.order).map(o => `<option value="${o.id}" ${o.id === i.order ? 'selected' : ''}>${esc(o.title)}</option>`).join('')}</select></label><label class="full">Notiz auf dem Beleg<textarea id="inote" rows="2">${esc(i.note || '')}</textarea></label></div>
    <table style="margin-top:12px"><thead><tr><th>Beschreibung</th><th>Art</th><th>Menge</th><th>Preis €</th><th>Kosten €</th><th>Summe</th><th></th></tr></thead><tbody>${i.items.map((x, n) => `<tr><td><input data-it="${n}" data-f="desc" value="${esc(x.desc)}"></td><td><select data-it="${n}" data-f="kind" style="width:auto">${[['', '–'], ['Material', 'Materialposten'], ['Arbeit', 'Arbeitszeit']].map(([v, l]) => `<option value="${v}" ${(x.kind || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td><input data-it="${n}" data-f="qty" type="number" step="any" value="${num(x.qty)}" style="width:80px"></td><td><input data-it="${n}" data-f="price" type="number" step="any" value="${num(x.price)}" style="width:100px"></td><td><input data-it="${n}" data-f="cost" type="number" step="any" value="${num(x.cost)}" style="width:100px"></td><td>${eur(num(x.qty) * num(x.price))}</td><td><button class="btn sm danger" data-rm="${n}">×</button></td></tr>`).join('')}</tbody></table>
    <button class="btn sm" id="iadd">+ Position</button>${q ? '' : `<div id="ipays" style="margin-top:12px"><b>Zahlungen</b>${(i.payments || []).map((x, n) => `<div class="small">${fmtD(x.date)} · ${eur(x.amount)}${x.dep ? ' <span class="pill p-blue">Anzahlung</span>' : ''} <button class="btn sm danger" data-rmpay="${n}" aria-label="Zahlung entfernen">×</button></div>`).join('')}<div class="toolbar" style="margin:6px 0 0"><input type="date" id="ipdate" value="${today()}" style="width:auto"><input type="number" step="any" id="ipamt" placeholder="Betrag" value="${balance(i) || ''}" style="width:120px"><button class="btn sm" id="ipadd">Zahlung erfassen</button><span class="small"><span>Offener Betrag</span>: <b>${eur(balance(i))}</b></span></div></div>`}<p class="muted small">Kosten erscheinen nicht auf dem Beleg, sie dienen nur der Gewinnanalyse. Marge: <b>${t.net ? f1((t.net - t.cost) / t.net * 100) : 0} %</b> (${eur(t.net - t.cost)})</p>
    <details id="imine" ${mine ? 'open' : ''}><summary>Deine Angaben auf allen Belegen</summary><div class="fgrid" style="margin-top:8px"><label>Absender (Name, Adresse, Steuernummer)<textarea id="sbiz" rows="3">${esc(st.bizAddr || '')}</textarea></label><label>Zahlungshinweis (Bankverbindung, Zahlungsziel)<textarea id="spay" rows="3">${esc(st.payInfo || '')}</textarea></label><label>Zahlungslink (nur https://, z. B. PayPal oder Stripe)<input id="slink" value="${esc(st.payLink || '')}" placeholder="https://"></label><label>Logo (PNG, JPEG oder SVG, max. 200 KB)<input type="file" id="slogo" accept="image/png,image/jpeg,image/svg+xml"></label>${logoOk(st.logo) ? `<div><img src="${esc(st.logo)}" alt="Logo" style="max-height:48px;max-width:160px;background:#fff;padding:4px;border-radius:4px"> <button class="btn sm danger" id="slogoDel">Logo entfernen</button></div>` : ''}</div>${st.payLink && !link ? '<p class="note small">Der Zahlungslink muss mit https:// beginnen und wird sonst nicht gedruckt.</p>' : ''}</details></div>
    <div class="inv-print"><div style="display:flex;justify-content:space-between;gap:16px"><div>${logoOk(st.logo) ? `<img id="plogo" src="${esc(st.logo)}" alt="" style="max-height:70px;max-width:220px;display:block;margin-bottom:8px">` : ''}${st.bizAddr ? lines(st.bizAddr).replace(/^(.*?)(<br>|$)/, '<b style="font-size:1.3rem">$1</b>$2') : `<b style="font-size:1.3rem">${esc(S.brand.name)}</b><br>${esc(S.user.name)}`}<br>${esc(S.user.email)}</div><div style="text-align:right"><b>${esc(i.type)} ${esc(i.no)}</b><br>Datum ${fmtD(i.date)}<br><span>${q ? 'gültig bis' : 'zahlbar bis'}</span> ${fmtD(i.due)}</div></div>
    <p style="margin-top:24px"><b>${esc(i.customer)}</b><br>${esc(cust.company || '')}<br>${esc(cust.city || '')}</p>
    <table style="color:#111"><thead><tr>${['Beschreibung', 'Menge', 'Einzelpreis', 'Summe'].map(th).join('')}</tr></thead><tbody>${i.items.filter(x => x.desc || num(x.price)).map(x => `<tr><td>${esc(x.desc)}</td><td>${num(x.qty)}</td><td>${eur(x.price)}</td><td>${eur(num(x.qty) * num(x.price))}</td></tr>`).join('')}</tbody></table>
    <p style="text-align:right">${i.items.some(x => x.kind) ? ['Material', 'Arbeit', ''].map(k => { const v = i.items.filter(x => (x.kind || '') === k).reduce((a, x) => a + num(x.qty) * num(x.price), 0); return v || k ? `<span>${{ Material: 'Summe Material', Arbeit: 'Summe Arbeitszeit', '': 'Summe Sonstiges' }[k]}</span> ${eur(v)}<br>` : ''; }).join('') : ''}Netto ${eur(t.net)}<br>${num(i.vat) ? `${esc(taxL)} ${num(i.vat)} % ${eur(t.vat)}<br>` : ''}<b>Gesamt ${eur(t.gross)}</b>${!q && paidSum(i) ? `${(i.payments || []).some(x => x.dep) ? `<br><span>Anzahlung erhalten</span> −${eur((i.payments || []).filter(x => x.dep).reduce((a, x) => a + num(x.amount), 0))}` : ''}${(i.payments || []).some(x => !x.dep) ? `<br><span>Bezahlt</span> −${eur((i.payments || []).filter(x => !x.dep).reduce((a, x) => a + num(x.amount), 0))}` : ''}<br><b id="pbal"><span>Offener Betrag</span> ${eur(balance(i))}</b>` : ''}</p>${dep ? `<p style="text-align:right" id="pdep"><span>Anzahlung bei Auftragserteilung</span> (${dep} %): <b>${eur(t.gross * dep / 100)}</b></p>` : ''}
    ${i.note ? `<p style="margin-top:16px">${lines(i.note)}</p>` : ''}${!q && (st.payInfo || link) ? `<div id="ppay" style="margin-top:20px;font-size:.9rem"><b>Zahlung</b><br>${lines(st.payInfo || '')}${link ? `${st.payInfo ? '<br>' : ''}<a href="${esc(link)}" target="_blank" rel="noopener noreferrer" style="color:#1d4ed8">Jetzt online bezahlen</a> <span style="color:#555">${esc(link)}</span>` : ''}</div>` : ''}
    ${q ? `<div id="paccept" style="margin-top:40px;display:flex;gap:40px;font-size:.85rem"><div style="flex:1;border-top:1px solid #111;padding-top:4px">Angebot angenommen: Datum, Unterschrift</div><div style="flex:1;border-top:1px solid #111;padding-top:4px">Name in Druckbuchstaben</div></div>` : ''}${S.settings.footer ? `<p style="color:#888;font-size:.75rem;margin-top:30px">Erstellt mit ${esc(S.brand.name)}</p>` : ''}</div>`;
    const sync = () => {
      i.customer = $('#icust').value; i.no = $('#ino').value; i.date = $('#idate').value; i.due = $('#idue').value; i.vat = num($('#ivat').value); i.tax = $('#itax').value.trim() || 'USt'; i.status = $('#istatus').value; i.note = $('#inote').value;
      if ($('#irep')) i.repeat = num($('#irep').value); if ($('#idep')) i.deposit = Math.min(100, Math.max(0, num($('#idep').value)));
      if (i.status === 'bezahlt') i.paidAt ||= today(); else delete i.paidAt; if ($('#iord').value) i.order = $('#iord').value; else delete i.order;
      st.bizAddr = $('#sbiz').value; st.payInfo = $('#spay').value; st.payLink = $('#slink').value.trim();
    };
    document.querySelectorAll('[data-it]').forEach(el => el.onchange = () => { sync(); i.items[el.dataset.it][el.dataset.f] = ['desc', 'kind'].includes(el.dataset.f) ? el.value : num(el.value); draw(); });
    ['icust', 'ino', 'idate', 'idue', 'ivat', 'itax', 'istatus', 'irep', 'idep', 'inote', 'iord'].forEach(k => { if ($('#' + k)) $('#' + k).onchange = () => { sync(); draw(); }; });
    $('#slogo').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (!['image/png', 'image/jpeg', 'image/svg+xml'].includes(f.type)) return toast('Nur PNG, JPEG oder SVG'); const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r(''); fr.readAsDataURL(f); }); const out = await fitLogo(url, f.type).catch(() => ''); if (!logoOk(out)) return toast('Logo zu groß oder ungültig (max. 200 KB)'); sync(); st.logo = out; mine = true; save(); draw(); };
    if ($('#slogoDel')) $('#slogoDel').onclick = () => { sync(); delete st.logo; mine = true; save(); draw(); };
    ['sbiz', 'spay', 'slink'].forEach(k => $('#' + k).onchange = () => { sync(); mine = true; save(); draw(); });
    const payDone = () => { const rest = invTotal(i).gross - paidSum(i); if (rest <= 0.005) { i.status = 'bezahlt'; i.paidAt = i.payments[i.payments.length - 1].date; } else if (i.status === 'bezahlt') { i.status = 'offen'; delete i.paidAt; } if (S.data.invoices.includes(i)) save(); draw(); };
    if ($('#ipadd')) $('#ipadd').onclick = () => { sync(); const a = num($('#ipamt').value); if (a <= 0) return toast('Betrag fehlt'); (i.payments ||= []).push({ date: $('#ipdate').value || today(), amount: a }); payDone(); };
    document.querySelectorAll('[data-rmpay]').forEach(el => el.onclick = () => { sync(); i.payments.splice(+el.dataset.rmpay, 1); if (i.payments.length) payDone(); else { delete i.payments; if (S.data.invoices.includes(i)) save(); draw(); } });
    $('#iback').onclick = () => { location.hash = '#/invoices'; render(); }; // gleicher Hash löst kein hashchange aus
    $('#iadd').onclick = () => { sync(); i.items.push({ desc: '', qty: 1, price: 0, cost: 0 }); draw(); };
    document.querySelectorAll('[data-rm]').forEach(el => el.onclick = () => { sync(); i.items.splice(+el.dataset.rm, 1); draw(); });
    $('#isvc').onchange = e => { const s = S.data.services.find(x => x.id === e.target.value); if (s) { sync(); const nm = tEN(s.name); i.items.push({ desc: /\)$/.test(nm) ? nm : nm + ' (' + tEN(s.unit) + ')', qty: 1, price: num(s.price), cost: num(s.cost), kind: /^(std|h|stunde|hour|hr|tag|day)\.?$/i.test(String(s.unit || '').trim()) ? 'Arbeit' : '' }); draw(); } };
    $('#isave').onclick = () => { sync(); if (!S.data.invoices.includes(i)) S.data.invoices.push(i); save(); toast('Gespeichert'); };
    $('#idel').onclick = () => { if (confirm('Löschen?')) { S.data.invoices = S.data.invoices.filter(x => x !== i); save(); location.hash = '#/invoices'; } };
    // Umwandeln: Anzahlung aus dem Angebot als erhalten buchen (in der Rechnung entfernbar), sonst zahlt der Kunde doppelt
    if ($('#iconv')) $('#iconv').onclick = () => { if (!has('invoice_auto')) return installPrompt('invoice_auto'); sync(); i.status = 'angenommen'; if (!S.data.invoices.includes(i)) S.data.invoices.push(i); const r = { ...JSON.parse(JSON.stringify(i)), id: uid(), type: 'Rechnung', no: nextNo('Rechnung'), date: today(), due: addDays(today(), 14), status: 'offen', from: i.no }; delete r.deposit; if (num(i.deposit)) r.payments = [{ date: today(), amount: Math.round(invTotal(i).gross * num(i.deposit)) / 100, dep: true }]; S.data.invoices.push(r); save(); invEditor(r.id); toast('Rechnung ' + r.no + ' erstellt'); };
  };
  $('#viewTitle').textContent = i.type + ' ' + i.no; draw();
}
function installPrompt(ext) { extModal(lockedView(ext) + '<button class="btn" onclick="closeModal()">Schließen</button>'); }
// Modal mit Kauf-/Test-Knöpfen: bind() läuft nur beim Rendern der Ansicht, daher hier selbst verdrahten
function extModal(html) {
  modal(html); const b = $('#modalBox');
  b.querySelector('#trialOn')?.addEventListener('click', () => { startTrial(); if (!save()) return; closeModal(); render(); toast('7-Tage-Test gestartet'); });
  b.querySelectorAll('a[href^="#/"]').forEach(a => a.addEventListener('click', closeModal));
}
V.shifts = () => {
  if (!has('scheduler')) return lockedView('scheduler');
  const wk = V.shifts.week || mondayOf(today()); V.shifts.week = wk; const days = [...Array(7)].map((_, n) => addDays(wk, n));
  const SH = { '': ['–', 0], F: ['Früh 6–14', 8], S: ['Spät 14–22', 8], N: ['Nacht 22–6', 8], T: ['Tag 9–17', 8], H: ['Halb 4 h', 4], U: ['Urlaub', 0], K: ['Krank', 0] };
  const plan = S.data.shifts[wk] ||= {};
  // Englisch: kurze Kürzel + Legende (gespeicherte Werte F/S/N/T/H/U/K bleiben); USA mit 12-Stunden-Zeiten
  const en = NX_LANG === 'en', SE = { '': ['–', 'off'], F: ['E', 'Early ' + (US ? '6am–2pm' : '06–14')], S: ['L', 'Late ' + (US ? '2pm–10pm' : '14–22')], N: ['N', 'Night ' + (US ? '10pm–6am' : '22–06')], T: ['D', 'Day ' + (US ? '9am–5pm' : '09–17')], H: ['H', 'Half shift, 4 h'], U: ['V', 'Vacation'], K: ['SK', 'Sick'] };
  const rows = S.data.employees.map(e => { const h = days.reduce((a, d) => a + (SH[plan[e.id + d]] || SH[''])[1], 0); const over = num(e.maxHours) && h > num(e.maxHours); return `<tr><td>${esc(e.name)}<br><span class="muted small">${esc(e.role)}</span></td>${days.map(d => `<td><select data-sh="${e.id + d}">${Object.entries(SH).map(([k, v]) => `<option value="${k}" ${plan[e.id + d] === k ? 'selected' : ''}${en ? ` title="${SE[k][1]}"` : ''}>${en ? SE[k][0] : v[0]}</option>`).join('')}</select></td>`).join('')}<td><span class="pill ${over ? 'p-red' : 'p-green'}">${h} h</span></td><td>${eur(h * num(e.rate))}</td></tr>`; });
  const cover = days.map(d => S.data.employees.filter(e => ['F', 'S', 'N', 'T', 'H'].includes(plan[e.id + d])).length);
  return `<div class="toolbar"><button class="btn" id="wprev">← Woche</button><b>KW ab ${fmtD(wk)}</b><button class="btn" id="wnext">Woche →</button><button class="btn" id="wcopy">Vorwoche übernehmen</button><button class="btn" onclick="window.print()">Drucken</button></div>
  <div class="panel shift" style="overflow:auto;padding:0"><table><thead><tr><th>Mitarbeiter</th>${days.map(d => `<th>${parseD(d).toLocaleDateString(LOC, { weekday: 'short', day: '2-digit', month: '2-digit' })}</th>`).join('')}<th>Std</th><th>Kosten</th></tr></thead><tbody>${rows.join('') || `<tr><td colspan="10">${intro('scheduler')}<a class="btn primary" href="#/employees">Mitarbeiter anlegen</a></td></tr>`}
  <tr><td class="muted">Besetzt</td>${cover.map(c => `<td>${c}</td>`).join('')}<td></td><td><b>${eur(S.data.employees.reduce((a, e) => a + days.reduce((x, d) => x + (SH[plan[e.id + d]] || SH[''])[1], 0) * num(e.rate), 0))}</b></td></tr></tbody></table></div>${en ? `<p class="small muted" id="shLegend">${Object.entries(SE).filter(([k]) => k).map(([, [c, l]]) => `<b>${c}</b> ${l}`).join(' · ')}</p>` : ''}`;
};
function mondayOf(s) { const d = parseD(s); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return iso(d); }
V.reorder = () => {
  if (!has('inv_intel')) return lockedView('inv_intel');
  const low = S.data.stock.filter(r => num(r.qty) <= num(r.reorder)).map(r => { const q = orderQty(r); return { ...r, q, val: q * num(r.unitCost), best: has('supply') ? offersFor(r, q)[0] : null }; });
  const bySup = {}; low.forEach(r => (bySup[r.supplier || 'ohne Lieferant'] ||= []).push(r));
  const sup = low.some(r => r.best); // Spalte nur mit SupplyRadar-Lizenz und passenden Lieferantenpreisen
  return `<div class="cards"><div class="card"><div class="k">Artikel nachbestellen</div><div class="v">${low.length}</div></div><div class="card"><div class="k">Bestellwert</div><div class="v">${eur(low.reduce((a, r) => a + r.val, 0))}</div></div></div>
  ${Object.entries(bySup).map(([s, rs]) => `<div class="panel"><h3>${esc(s)} · ${eur(rs.reduce((a, r) => a + r.val, 0))}</h3><table><thead><tr><th>Artikel</th><th>Bestand</th><th>Bestellen</th><th>Wert</th>${sup ? '<th>Günstigster Lieferant</th>' : ''}</tr></thead><tbody>${rs.map(r => `<tr><td>${esc(r.name || r.sku || '?')} <span class="muted">${esc(r.sku)}</span></td><td>${num(r.qty)}</td><td><b>${r.q}</b></td><td>${eur(r.val)}</td>${sup ? `<td>${r.best ? `${esc(r.best.supplier)} · ${eur(r.best.price)}${num(r.unitCost) > num(r.best.price) ? ` <span class="pill p-green">spart ${eur((num(r.unitCost) - num(r.best.price)) * r.q)}</span>` : ''}` : '<span class="muted">kein Angebot</span>'}</td>` : ''}</tr>`).join('')}</tbody></table><button class="btn sm" data-copyorder="${esc(s)}">Bestelltext kopieren</button></div>`).join('') || (S.data.stock.length ? '<div class="panel muted">Alles über Meldebestand.</div>' : intro('inv_intel') + '<a class="btn primary" href="#/stock">Material & Lager</a>')}`;
};
const STAGES = ['Anfrage', 'Angebot', 'Auftrag', 'In Arbeit', 'Abgeschlossen', 'Verloren'];
function moveOrder(id, status) { const o = S.data.orders.find(x => x.id === id); if (!o || !STAGES.includes(status)) return false; o.status = status; save(); return true; }
/* ---------- Produktportfolio: Produkte aus mehreren Shops und Marken (nur Anzeige; Quelle bleibt das eigene System) ---------- */
const PSTAGE = [['IDEA', 'Idee', 'p-amber'], ['DEV', 'In Arbeit', 'p-amber'], ['PUBLISHED', 'Veröffentlicht', 'p-green'], ['BLOCKED', 'Blockiert', 'p-red'], ['ARCHIVED', 'Archiv', '']];
const pStage = s => s === 'IMPROVE' || s === 'QA' ? 'DEV' : PSTAGE.some(x => x[0] === s) ? s : 'DEV';
const pPill = st => { const c = st === 'PUBLISHED' || st === 'APPROVED' ? 'p-green' : /BLOCK|REJECT/.test(st) ? 'p-red' : 'p-amber'; return c; };
// Prüft und vereinheitlicht eine Portfolio-Datei; wirft bei falschem Format.
function portfolioCheck(j) {
  if (!j || j.v !== 1 || !Array.isArray(j.products)) throw new Error('Keine NEXUS-Portfolio-Datei');
  j.products = j.products.filter(p => p && p.id && p.name).map(p => ({ ...p, platforms: p.platforms || {}, stage: pStage(p.stage) }));
  j.accounts = Array.isArray(j.accounts) ? j.accounts : []; return j;
}
function portfolioFilter(P, f) {
  const q = (f.q || '').toLowerCase();
  return P.products.filter(p => (!f.brand || p.brand === f.brand) && (!f.stage || p.stage === f.stage) && (!f.plat || (p.platforms[f.plat] || {}).status === 'PUBLISHED' || (f.plat === 'DS24' && p.ds24))
    && (!q || [p.id, p.name, p.category, p.next, p.brand].some(v => String(v || '').toLowerCase().includes(q))));
}
function portfolioCsv(rows) {
  const plat = p => Object.entries(p.platforms).map(([k, v]) => k + ':' + v.status).join(' ');
  return '\uFEFF' + [['ID', 'Name', 'Marke', 'Konto', 'Stufe', 'Preis', 'Plattformen', 'Digistore24', 'Verkäufe', 'Nächster Schritt'], ...rows.map(p => [p.id, p.name, p.brand, p.account, p.stage, p.price ?? '', plat(p), p.ds24 ? p.ds24.status || '' : '', p.sales ?? '', p.next || ''])].map(r => r.map(csvCell).join(';')).join('\r\n');
}
const PDEMO = { v: 1, generated: '', accounts: [{ id: 'SHOP_A', brand: 'Marke A', name: 'Shop Marke A', products: 3, live: 2, sales_total: 14 }, { id: 'SHOP_B', brand: 'Marke B', name: 'Shop Marke B', products: 2, live: 0, sales_total: 0 }],
  products: [{ id: 'A-1', name: 'Budget-Vorlage', brand: 'Marke A', account: 'SHOP_A', stage: 'PUBLISHED', price: 12, platforms: { GR: { status: 'PUBLISHED' }, ET: { status: 'DRAFT' } }, sales: 9, next: 'Etsy-Bilder fertig machen' },
    { id: 'A-2', name: 'Reiseplaner', brand: 'Marke A', account: 'SHOP_A', stage: 'PUBLISHED', price: 9, platforms: { GR: { status: 'PUBLISHED' } }, sales: 5, next: '' },
    { id: 'A-3', name: 'Rezeptbuch', brand: 'Marke A', account: 'SHOP_A', stage: 'DEV', price: 15, platforms: {}, next: 'Kapitel 3 schreiben' },
    { id: 'B-1', name: 'Hochzeitsplaner', brand: 'Marke B', account: 'SHOP_B', stage: 'DEV', price: 19, platforms: { GR: { status: 'DRAFT' } }, next: 'Test in Google Sheets' },
    { id: 'B-2', name: 'Umzugs-Checkliste', brand: 'Marke B', account: 'SHOP_B', stage: 'IDEA', platforms: {}, next: 'Nachfrage prüfen' }], platforms: { GR: 'Gumroad', ET: 'Etsy' }, demo: true };
V.portfolio = () => {
  const P = S.portfolio, f = V.portfolio.f ||= { brand: '', stage: '', plat: '', q: '' }, local = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const load = `<label class="btn" style="flex-direction:row">Portfolio-Datei laden<input type="file" id="pfImp" accept=".json" hidden></label>${local ? '<button class="btn" id="pfSync">Aktualisieren</button><a class="btn" href="/">Klassische Ansicht</a>' : ''}`;
  if (!P) return `<div class="panel"><h3>Produktportfolio</h3><p class="muted">Alle Produkte aus mehreren Shops und Marken an einem Ort: Stand je Plattform, Preise, Verkäufe, nächster Schritt – als Liste oder Board, mit Suche (Strg+K) und CSV-Export. Die Daten kommen als Datei aus deinem eigenen System und bleiben in diesem Browser; NEXUS ändert dort nichts.</p><div class="toolbar">${load}<button class="btn" id="pfDemo">Beispiel ansehen</button></div></div>`;
  const rows = portfolioFilter(P, f), brands = [...new Set(P.products.map(p => p.brand))], plats = Object.keys(P.platforms || {}).filter(k => P.products.some(p => (p.platforms[k] || {}).status === 'PUBLISHED'));
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const plat = p => Object.entries(p.platforms).map(([k, v]) => `<span class="pill ${pPill(v.status)}" title="${esc((P.platforms || {})[k] || k)}">${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener" style="color:inherit">${esc(k)}</a>` : esc(k)} ${esc(String(v.status || '').toLowerCase())}</span>`).join(' ') + (p.ds24 ? ` <span class="pill ${pPill(String(p.ds24.status || '').split(' ')[0])}" title="Digistore24">DS24 ${esc(String(p.ds24.status || '').split(' ')[0].toLowerCase())}</span>` : '');
  const stageL = s => (PSTAGE.find(x => x[0] === s) || [s, s])[1];
  const money = (a) => a.revenue_30d_usd != null ? '$' + a.revenue_30d_usd : a.revenue_total_usd != null ? '$' + a.revenue_total_usd : a.revenue_total_eur != null ? eur(a.revenue_total_eur) : '–';
  const head = `<div class="cards">${P.accounts.map(a => `<div class="card"><div class="k">${esc(a.name || a.id)}</div><div class="v">${a.live ?? 0} / ${a.products ?? 0}</div><div class="s">live / Produkte · Verkäufe ${a.sales_30d ?? a.sales_total ?? '–'}${a.sales_30d != null ? ' (30 T)' : ''} · Umsatz ${money(a)}</div></div>`).join('')}</div>
  <p class="muted small">${P.demo ? 'Beispieldaten. ' : ''}${P.generated ? 'Stand der Daten: ' + esc(P.generated.replace('T', ' ').slice(0, 16)) + '. ' : ''}${P.last_sales_check ? 'Letzter Verkaufs-Check: ' + esc(P.last_sales_check) + '. ' : ''}${P.rule ? esc(P.rule) : ''}</p>
  <div class="toolbar">${load}<button class="btn" id="pfCsv">CSV exportieren</button><button class="btn ${V.portfolio.board ? '' : 'primary'}" data-pfmode="0">Liste</button><button class="btn ${V.portfolio.board ? 'primary' : ''}" data-pfmode="1">Board</button></div>
  <div class="toolbar"><select id="pfBrand" style="width:auto">${opt('', 'Alle Marken', f.brand)}${brands.map(b => opt(b, b, f.brand)).join('')}</select><select id="pfStage" style="width:auto">${opt('', 'Alle Stufen', f.stage)}${PSTAGE.map(x => opt(x[0], x[1], f.stage)).join('')}</select><select id="pfPlat" style="width:auto">${opt('', 'Alle Plattformen', f.plat)}${plats.map(k => opt(k, 'live auf ' + ((P.platforms || {})[k] || k), f.plat)).join('')}${P.products.some(p => p.ds24) ? opt('DS24', 'mit Digistore24', f.plat) : ''}</select><input id="pfQ" placeholder="Suchen: ID, Name, Notiz …" value="${esc(f.q)}" style="max-width:260px"><span class="muted small">${rows.length} von ${P.products.length}</span></div>`;
  if (V.portfolio.board) return head + `<div class="board" style="display:grid;grid-template-columns:repeat(${PSTAGE.length},minmax(180px,1fr));gap:10px;overflow:auto">${PSTAGE.map(([k, l, c]) => { const col = rows.filter(p => p.stage === k); return `<div class="panel" style="padding:10px"><h3 style="margin:0 0 8px">${l} <span class="pill ${c}">${col.length}</span></h3>${col.map(p => `<div class="card" style="display:flex;flex-direction:column;gap:4px;margin-bottom:8px"><b>${esc(p.name)}</b><span class="muted small">${esc(p.id)} · ${esc(p.brand)}${p.price != null ? ' · ' + esc(String(p.price)) + ' ' + esc(p.currency || '') : ''}</span><span>${plat(p)}</span></div>`).join('') || '<p class="muted small">–</p>'}</div>`; }).join('')}</div>`;
  return head + `<div class="panel" style="padding:0;overflow:auto"><table><thead><tr><th>ID</th><th>Produkt</th><th>Marke</th><th>Stufe</th><th>Preis</th><th>Plattformen</th><th>Nächster Schritt</th></tr></thead><tbody>${rows.map(p => `<tr><td data-l="ID">${esc(p.id)}</td><td data-l="Produkt">${esc(p.name)}<br><span class="muted small">${esc(p.kind || '')}${p.category ? ' · ' + esc(p.category) : ''}</span></td><td data-l="Marke">${esc(p.brand)}</td><td data-l="Stufe"><span class="pill ${(PSTAGE.find(x => x[0] === p.stage) || [])[2] || ''}">${stageL(p.stage)}</span></td><td data-l="Preis">${p.price != null ? esc(String(p.price)) + ' ' + esc(p.currency || '') : '–'}</td><td data-l="Plattformen">${plat(p) || '–'}</td><td data-l="Nächster Schritt" class="small">${esc(String(p.next || '').slice(0, 140))}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Keine Treffer.</td></tr>'}</tbody></table></div>`;
};
// Lokal (Portfolio-Manager-Server): Daten direkt neben der App; öffentlich gibt es keine Datei.
async function portfolioSync(quiet) {
  if (!/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) return false;
  try { const r = await fetch('portfolio.json', { cache: 'no-store' }); if (!r.ok) return false; S.portfolio = portfolioCheck(await r.json()); save(); if (route() === 'portfolio') render(); if (!quiet) toast('Portfolio aktualisiert'); return true; }
  catch (e) { if (!quiet) toast('Portfolio nicht geladen'); return false; }
}
V.board = () => {
  if (!biz()) return businessGate();
  return `<p class="muted small">Karten zwischen den Spalten ziehen oder mit ← → verschieben. Summe je Spalte = Auftragswert.</p><div class="board" style="display:grid;grid-template-columns:repeat(${STAGES.length},minmax(180px,1fr));gap:10px;overflow:auto">${STAGES.map(st => { const os = S.data.orders.filter(o => (o.status || 'Anfrage') === st); return `<div class="panel col" data-col="${st}" style="padding:10px;min-height:200px"><div style="display:flex;justify-content:space-between"><b>${esc(st)}</b><span class="muted small">${os.length}</span></div><div class="muted small" style="margin-bottom:8px">${eur(os.reduce((a, o) => a + num(o.value), 0))}</div>${os.map(o => { const m = margin(o), i = STAGES.indexOf(st); return `<div class="card" draggable="true" data-card="${o.id}" style="margin-bottom:8px;cursor:grab;display:flex;flex-direction:column;gap:4px"><b class="small">${esc(o.title)}</b><span class="muted small">${esc(o.customer)}</span><span class="small">${eur(o.value)} · <span class="pill ${m.pct < S.settings.minMargin ? 'p-red' : 'p-green'}">${m.pct.toFixed(0)} %</span></span><span>${i > 0 ? `<button class="btn sm" data-mv="${o.id}|${STAGES[i - 1]}" aria-label="zurück">←</button>` : ''} ${i < STAGES.length - 1 ? `<button class="btn sm" data-mv="${o.id}|${STAGES[i + 1]}" aria-label="weiter">→</button>` : ''}</span></div>`; }).join('')}</div>`; }).join('')}</div>`;
};
V.supply = () => {
  if (!has('supply')) return lockedView('supply');
  const plan = supplyPlan(), total = plan.reduce((a, x) => a + Math.max(0, x.save), 0);
  return `${plan.length ? '' : intro('supply') + '<div class="toolbar"><a class="btn" href="#/stock">Material & Lager</a><a class="btn" href="#/supplierPrices">Lieferantenpreise</a></div>'}<div class="cards"><div class="card"><div class="k">Mögliche Ersparnis nächste Bestellung</div><div class="v">${eur(total)}</div><div class="s">${plan.filter(x => x.save > 0).length} Artikel günstiger zu haben</div></div></div>
  <p class="muted small">Vergleicht deinen aktuellen Einkaufspreis im Lager mit den Preisen unter „Lieferantenpreise“. Menge = Zielbestand minus Bestand; Angebote mit höherer Mindestmenge zählen nicht.</p>
  <div class="panel" style="padding:0;overflow:auto"><table><thead><tr><th>Artikel</th><th>Menge</th><th>Jetzt</th><th>Günstigster</th><th>Ersparnis</th><th>Alle Angebote</th></tr></thead><tbody>${plan.map(x => `<tr><td data-l="Artikel">${esc(x.r.name)}</td><td data-l="Menge">${x.qty}</td><td data-l="Jetzt">${eur(x.r.unitCost)} · ${esc(x.r.supplier)}</td><td data-l="Günstigster">${eur(x.best.price)} · ${esc(x.best.supplier)}${x.best.days ? ` <span class="muted small">${esc(x.best.days)} T</span>` : ''}</td><td data-l="Ersparnis"><span class="pill ${x.save > 0 ? 'p-green' : 'p-gray'}">${eur(x.save)}</span></td><td data-l="Alle" class="small">${x.offers.map(o => esc(o.supplier) + ' ' + eur(o.price)).join(' · ')}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Noch keine Lieferantenpreise zu Lagerartikeln. Unter „Lieferantenpreise“ eintragen (Artikelname wie im Lager).</td></tr>'}</tbody></table></div>`;
};
V.revenue = () => {
  if (!has('revpilot')) return lockedView('revpilot');
  const iv = invRevenue(), auto = !!iv && S.settings.revInv !== false, dis = auto ? ' disabled' : '';
  const p = auto ? { ...S.settings.rev, price: iv.price, start: iv.start, newPm: iv.newPm } : S.settings.rev, sc = [['Vorsichtig', { ...p, newPm: num(p.newPm) * .5, churn: num(p.churn) * 1.5 }], ['Basis', p], ['Optimistisch', { ...p, newPm: num(p.newPm) * 1.5, churn: num(p.churn) * .7 }]].map(([n, q]) => [n, revenuePlan(q)]);
  const base = sc[1][1];
  return `${iv ? `<div class="panel small" id="revInvBox"><label><input type="checkbox" id="revInv"${auto ? ' checked' : ''}> <span>Mit echten Rechnungsumsätzen rechnen (letzte 3 volle Monate)</span></label><div class="muted"><span>Rechnungen</span>: ${iv.n} · <span>Umsatz netto je Monat</span>: ${eur(iv.net)} · <span>Kündigungsquote bleibt deine Eingabe</span></div></div>` : ''}<div class="panel"><h3>Annahmen</h3><div class="fgrid"><label>Preis pro Kunde und Monat €<input data-rev="price" type="number" value="${esc(p.price)}"${dis}></label><label>Kunden heute<input data-rev="start" type="number" value="${esc(p.start)}"${dis}></label><label>Neukunden pro Monat<input data-rev="newPm" type="number" value="${esc(p.newPm)}"${dis}></label><label>Kündigungsquote % pro Monat<input data-rev="churn" type="number" value="${esc(p.churn)}"></label></div></div>
  <div class="cards">${sc.map(([n, r]) => `<div class="card"><div class="k">${n} – Monat 12</div><div class="v">${eur(r[11].mrr)}</div><div class="s">${Math.round(r[11].c)} Kunden · 12 Monate ${eur(r[11].cum)}</div></div>`).join('')}</div>
  <p class="muted small">Vorsichtig = halb so viele Neukunden, 1,5-fache Kündigungsquote. Optimistisch = 1,5-fache Neukunden, 0,7-fache Kündigungsquote. Rechnung: Kunden × (1 − Kündigungsquote) + Neukunden, jeden Monat.</p>
  <div class="panel" style="padding:0;overflow:auto"><table><thead><tr><th>Monat</th><th>Kunden</th><th>Monatsumsatz</th><th>Kumuliert</th></tr></thead><tbody>${base.map(r => `<tr><td data-l="Monat">${r.m}</td><td data-l="Kunden">${f1(r.c)}</td><td data-l="Monatsumsatz">${eur(r.mrr)}</td><td data-l="Kumuliert">${eur(r.cum)}</td></tr>`).join('')}</tbody></table></div>`;
};
// Gewinn je Projekt: verknüpfte Rechnungen (ohne stornierte). Kosten = Positionskosten der Rechnungen, sonst Kosten am Auftrag.
function projectProfit() {
  return S.data.orders.map(o => { const inv = S.data.invoices.filter(i => i.type === 'Rechnung' && i.order === o.id && i.status !== 'storniert'); if (!inv.length) return null; const T = inv.map(invTotal), billed = T.reduce((a, t) => a + t.net, 0), paid = inv.reduce((a, i, n) => a + (i.status === 'bezahlt' ? T[n].net : 0), 0), cost = T.reduce((a, t) => a + t.cost, 0) || num(o.cost); return { o, n: inv.length, billed, paid, cost, profit: billed - cost, pct: billed ? (billed - cost) / billed * 100 : 0 }; }).filter(Boolean);
}
V.profit = () => {
  if (!biz()) return businessGate();
  const done = S.data.orders.filter(o => o.status !== 'Verloren' && o.status !== 'Anfrage');
  const bySvc = {}; done.forEach(o => { const k = o.service || 'ohne Leistung'; (bySvc[k] ||= { v: 0, c: 0, n: 0 }); bySvc[k].v += num(o.value); bySvc[k].c += num(o.cost); bySvc[k].n++; });
  const tv = done.reduce((a, o) => a + num(o.value), 0), tc = done.reduce((a, o) => a + num(o.cost), 0);
  const weak = done.filter(o => margin(o).pct < S.settings.minMargin);
  const svcWeak = S.data.services.filter(s => num(s.price) && (num(s.price) - num(s.cost)) / num(s.price) * 100 < S.settings.minMargin);
  const lost = S.data.orders.filter(o => o.status === 'Verloren'); const won = S.data.orders.filter(o => ['Auftrag', 'In Arbeit', 'Abgeschlossen'].includes(o.status));
  return `<div class="cards"><div class="card"><div class="k">Umsatz</div><div class="v">${eur(tv)}</div></div><div class="card"><div class="k">Rohertrag</div><div class="v">${eur(tv - tc)}</div><div class="s"><span>${tv ? f1((tv - tc) / tv * 100) : 0}</span> % Marge</div></div><div class="card"><div class="k">Abschlussquote</div><div class="v">${won.length + lost.length ? Math.round(won.length / (won.length + lost.length) * 100) : 0} %</div><div class="s">${won.length} gewonnen · ${lost.length} verloren</div></div><div class="card"><div class="k">Warnungen</div><div class="v">${weak.length + svcWeak.length}</div><div class="s">unter ${S.settings.minMargin} % Marge</div></div></div>
  <div class="panel"><h3>Wo geht Gewinn verloren?</h3>${weak.map(o => `<div>⚠️ Auftrag <b>${esc(o.title)}</b> (${esc(o.customer)}): Marge ${f1(margin(o).pct)} %, also ${eur(margin(o).abs)} Rohertrag auf ${eur(o.value)}.</div>`).join('')}${svcWeak.map(s => `<div>⚠️ Leistung <b>${esc(s.name)}</b> ist knapp kalkuliert: ${eur(s.price)} Preis gegen ${eur(s.cost)} Kosten. Für ${S.settings.minMargin} % Marge wären mindestens ${eur(num(s.cost) / (1 - S.settings.minMargin / 100))} nötig.</div>`).join('')}${weak.length + svcWeak.length ? '' : '<p class="muted">Keine Aufträge oder Leistungen unter der Mindestmarge.</p>'}
  <p class="muted small">Mindestmarge änderst du unter Einstellungen.</p></div>
  ${(() => { const pp = projectProfit(); return `<div class="panel" id="pproj"><h3>Nach Projekt (aus Rechnungen)</h3>${pp.length ? `<table><thead><tr><th>Projekt</th><th>Kunde</th><th>Rechnungen</th><th>Berechnet netto</th><th>Davon bezahlt</th><th>Kosten</th><th>Rohertrag</th><th>Marge</th></tr></thead><tbody>${pp.sort((a, b) => b.profit - a.profit).map(x => `<tr><td data-l="Projekt">${esc(x.o.title)}</td><td data-l="Kunde">${esc(x.o.customer)}</td><td data-l="Rechnungen">${x.n}</td><td data-l="Berechnet netto">${eur(x.billed)}</td><td data-l="Davon bezahlt">${eur(x.paid)}</td><td data-l="Kosten">${eur(x.cost)}</td><td data-l="Rohertrag">${eur(x.profit)}</td><td data-l="Marge"><span class="pill ${x.pct < S.settings.minMargin ? 'p-red' : 'p-green'}">${x.pct.toFixed(0)} %</span></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Noch keine Rechnung mit einem Auftrag verknüpft. Im Rechnungseditor unter „Auftrag / Projekt“ wählen.</p>'}</div>`; })()}
  <div class="panel"><h3>Nach Leistung</h3><table><thead><tr><th>Leistung</th><th>Aufträge</th><th>Umsatz</th><th>Rohertrag</th><th>Marge</th></tr></thead><tbody>${Object.entries(bySvc).sort((a, b) => b[1].v - a[1].v).map(([k, x]) => `<tr><td>${esc(k)}</td><td>${x.n}</td><td>${eur(x.v)}</td><td>${eur(x.v - x.c)}</td><td><span class="pill ${x.v && (x.v - x.c) / x.v * 100 < S.settings.minMargin ? 'p-red' : 'p-green'}">${x.v ? ((x.v - x.c) / x.v * 100).toFixed(0) : 0} %</span></td></tr>`).join('')}</tbody></table></div>`;
};
V.industry = () => {
  if (!biz()) return businessGate();
  return `<p class="muted">Eine Branchenvorlage legt passende Leistungen mit Preisen und Kosten an. Die Werte sind Startwerte und sollten an den eigenen Betrieb angepasst werden.</p><div class="mkt">${Object.entries(INDUSTRY).map(([k, b]) => `<div class="card"><b>${esc(b.n)}</b><div class="muted small">${b.services.map(s => `<span>${esc(s[0])}</span>`).join(' · ')}</div><button class="btn sm" data-ind="${k}">Vorlage übernehmen</button></div>`).join('')}</div>`;
};
V.inbox = () => `<div class="panel"><h3>Posteingang</h3><p class="muted small">E-Mail, Anfrage oder Rechnung als Text einfügen. Der Backoffice-Agent erkennt die Art, Beträge, Daten und den Absender und legt den passenden Vorgang an. Ohne API-Schlüssel arbeitet er mit festen Regeln, mit Schlüssel zusätzlich mit KI.</p>
  <textarea id="inText" rows="7" placeholder="Hallo, könnten Sie mir bitte ein Angebot für den Austausch unserer Heizungspumpe machen? Termin wäre ab dem 12.01.2027 möglich. Viele Grüße Jana Berger, jana@example.com"></textarea>
  <div class="toolbar" style="margin-top:10px"><button class="btn primary" id="inGo">Erkennen</button>${S.settings.apiKey ? '<button class="btn" id="inAI">Mit KI zusammenfassen</button>' : ''}</div><div id="inOut"></div></div>
  <div class="panel"><h3>Verlauf</h3>${S.data.inbox.slice().reverse().slice(0, 20).map(x => `<div style="padding:6px 0;border-bottom:1px solid var(--line)"><span class="pill p-blue">${esc(x.type)}</span> ${esc(String(x.text || "").slice(0, 120))}… <span class="muted small">→ ${esc(x.result)}</span></div>`).join('') || '<p class="muted">Noch nichts verarbeitet.</p>'}</div>`;
function processInbox(text) {
  const c = classify(text); let result = '';
  if (c.type === 'Anfrage') {
    const name = c.name || 'Neuer Kunde'; if (!S.data.customers.some(x => x.name === name)) S.data.customers.push({ id: uid(), name, email: c.email, notes: 'Aus Posteingang: ' + text.slice(0, 200) });
    S.data.orders.push({ id: uid(), title: text.replace(/\s+/g, ' ').slice(0, 60), customer: name, status: 'Anfrage', date: today(), value: c.amount || 0, cost: 0 });
    S.data.tasks.push({ id: uid(), title: `Angebot schreiben für ${name}`, due: addDays(today(), 2), done: false, source: 'Backoffice-Agent' }); result = `Kunde „${name}“, Auftrag (Anfrage) und Aufgabe „Angebot schreiben“ angelegt`;
  } else if (c.type === 'Rechnung') {
    S.data.docs.push({ id: uid(), title: 'Rechnung ' + (c.name || '') + (c.amount ? ' ' + eur(c.amount) : ''), type: 'Rechnung', date: c.dates[0] || today(), text });
    S.data.tasks.push({ id: uid(), title: `Rechnung prüfen und zahlen${c.amount ? ' (' + eur(c.amount) + ')' : ''}`, due: c.dates[1] || c.dates[0] || addDays(today(), 7), done: false, source: 'Backoffice-Agent' }); result = 'Dokument und Zahlungsaufgabe angelegt';
  } else if (c.type === 'Termin') {
    S.data.tasks.push({ id: uid(), title: 'Termin: ' + text.replace(/\s+/g, ' ').slice(0, 70), due: c.dates[0] || today(), done: false, source: 'Backoffice-Agent' }); result = 'Termin als Aufgabe angelegt';
  } else if (c.type === 'Vertrag') {
    const x = extractContract(text); S.data.contracts.push({ id: uid(), name: 'Vertrag aus Posteingang', ...x }); result = 'Vertrag angelegt: ' + JSON.stringify(x);
  } else { S.data.tasks.push({ id: uid(), title: 'Prüfen: ' + text.slice(0, 70), due: today(), done: false, source: 'Backoffice-Agent' }); result = 'Als Aufgabe abgelegt'; }
  S.data.inbox.push({ id: uid(), date: today(), text, type: c.type, result }); save(); return { c, result };
}
// Marktansicht: Filter (nicht gespeichert), Status je Add-on, Vorschau als Modal
let mktF = 'all';
function mktFilter(k) { mktF = k; render(); }
const EXT_INC = { convert: 'Angebot → Rechnung per Klick', packing: 'Packliste je Reise' };
const extLabel = u => u.startsWith('rule:') ? 'Automation: ' + TRIG[u.slice(5)].n : EXT_INC[u] || AREAS.flatMap(a => a[2]).find(x => x[0] === u)?.[1] || M[u]?.t || u;
const extGo = e => e.unlock.find(u => V[u] || M[u]) || e.go;
const extState = id => ent(false).ext.has(id) ? 'own' : has(id) ? 'trial' : 'locked';
const extInc = e => `<span class="small muted">Enthält: ${[...e.unlock, ...(e.needs || [])].map(u => `<span>${esc(extLabel(u))}</span>`).join(', ')}</span>`;
const extPill = id => ({ own: '<span class="pill p-green" style="width:fit-content">gekauft</span>', trial: `<span class="pill p-amber" style="width:fit-content">Im Test (${trialLeft()} T)</span>`, locked: '<span class="pill p-gray" style="width:fit-content">🔒 gesperrt</span>' })[extState(id)];
const extBuy = (e, cls) => (PRIV.includes(e.id) || SHOP.single[e.id] ? `<a class="${cls}" href="${addonBuy(e)}" target="_blank" rel="noopener" data-buy="${e.id}">${PRIV.includes(e.id) ? 'Kaufen (3,99 €)' : 'Einzeln kaufen'}</a>` : `<a class="${cls}" href="${buyUrl(SHOP.main, 'Business')}" target="_blank" rel="noopener" data-buy="${e.id}">Mit Business (49 €)</a>`) + (NX_LANG === 'de' && SHOP.ds24[e.id] ? ` <a class="${cls.replace(' primary', '')}" href="${SHOP.ds24[e.id]}" target="_blank" rel="noopener" data-buyds="${e.id}">Digistore24</a>` : '');
// Vorschau mit Beispieldaten: Ansicht auf einer frischen Datenkopie rendern, die Daten des Nutzers bleiben unberührt.
// save/render/toast sind währenddessen stillgelegt, S wird im finally immer zurückgesetzt. Ohne Ansicht oder bei Fehler: Bild.
function extDemo(e, go) {
  const img = `<img src="../assets/addons/${e.id}.png" alt="${esc(e.n)}" loading="lazy" style="width:100%;border-radius:8px;margin:4px 0 8px">`;
  if (!go) return img;
  const keep = S, sv = save, rd = render, ts = toast, wk = V.shifts.week; let html;
  try {
    S = blank(); save = render = toast = () => { }; loadDemo();
    if (go === 'shifts') { const w = mondayOf(today()), pl = S.data.shifts[w] = {}, [a, b] = S.data.employees; [0, 1, 2, 3, 4].forEach(n => { pl[a.id + addDays(w, n)] = 'F'; pl[b.id + addDays(w, n)] = n < 4 ? 'S' : 'U'; }); V.shifts.week = w; }
    html = V[go] ? V[go]() : listView(go);
  } catch (err) { html = ''; } finally { S = keep; save = sv; render = rd; toast = ts; V.shifts.week = wk; }
  // ohne id-Attribute (keine Doppel-IDs neben der Ansicht), inert = nicht bedienbar, Rahmen scrollt
  return html ? `<style>.xprev table{color:var(--txt)}.xprev th{background:var(--raise);color:var(--dim)}.xprev td,.xprev th{border-color:var(--line)}</style><p class="small muted">Vorschau mit Beispieldaten:</p><div class="xprev" style="max-height:360px;overflow:auto;border:1px solid #2a3040;border-radius:10px;padding:10px;margin-bottom:10px"><div inert style="zoom:.72">${html.replace(/\sid="[^"]*"/g, '')}</div></div>` : img;
}
function extPreview(id) {
  const e = EXT.find(x => x.id === id), go = extGo(e), st = extState(id);
  extModal(`<h3>${esc(e.n)}</h3><p><b>${esc(e.t)}</b></p><p class="muted">${esc(e.d)} <span class="pill p-gray">Version ${esc(e.v)}</span></p>${extDemo(e, go)}<p>${extInc(e)}</p><p>${extPill(id)}</p>
  <div class="toolbar">${go ? `<a class="btn primary" href="#/${go}">${st === 'locked' ? 'Ansehen' : 'Öffnen'}</a>` : ''}${st === 'own' ? '' : extBuy(e, 'btn')}${S.trialAt ? '' : '<button class="btn" id="trialOn">7 Tage kostenlos testen</button>'}<button class="btn" onclick="closeModal()">Schließen</button></div>`);
}
V.market = () => {
  const own = ent(false), list = EXT.filter(e => mktF === 'all' || (mktF === 'priv') === PRIV.includes(e.id)), n = EXT.filter(e => own.ext.has(e.id)).length;
  return `<p class="muted">Erweiterungen fügen Module und Automationen hinzu. Eigene Erweiterungen können Entwickler unter „Für Entwickler“ kostenlos anlegen.</p>
  ${own.tier === 'plus' || own.tier === 'complete' ? '' : `<div class="note" style="margin-bottom:12px">Alle 7 privaten Add-ons einzeln kosten 7 × 3,99 € = 27,93 €. NEXUS Plus kostet 19 € einmalig und enthält genau diese 7 Add-ons; die LIFE-Grundfunktionen sind immer kostenlos. <a class="btn sm primary" href="${buyUrl(SHOP.main, 'Plus')}" target="_blank" rel="noopener">Plus kaufen (19 €)</a></div>`}
  <div class="toolbar" id="mktFilter">${[['all', 'Alle'], ['priv', 'Privat'], ['biz', 'Business']].map(([k, l]) => `<button class="btn sm${mktF === k ? ' primary' : ''}" data-mkt="${k}" onclick="mktFilter('${k}')">${l}</button>`).join('')}<span class="muted small">Gekauft: <b>${n}/${EXT.length}</b></span></div>
  ${mktF === 'biz' && !BIZX.some(x => SHOP.single[x]) ? `<p class="muted small">Die 7 Business-Add-ons gibt es nicht einzeln, nur in NEXUS Business (49 €) und Komplett (${TIERS.complete.p}), zusammen mit dem BUSINESS-Bereich.</p>` : ''}
  <div class="mkt">${list.map(e => { const priv = PRIV.includes(e.id), st = extState(e.id); return `<div class="card" data-ext="${e.id}" data-state="${st}"><b>${esc(e.n)}</b><span class="small"><b>${esc(e.t)}</b></span><span class="muted small">Für: ${esc(e.buyer)}</span><span class="small">${esc(e.d)}</span>${extInc(e)}<span class="pill p-gray" style="width:fit-content">${priv ? 'In Plus und Komplett · einzeln 3,99 €' : 'In Business und Komplett'}</span>${extPill(e.id)}<span class="toolbar" style="margin:0"><button class="btn sm" data-prev="${e.id}" onclick="extPreview('${e.id}')">Vorschau</button>${st === 'own' ? '' : extBuy(e, 'btn sm primary')}</span></div>`; }).join('')}
  ${mktF === 'all' ? Object.entries(S.custom).map(([k, c]) => `<div class="card"><b>${esc(c.t)}</b><span class="muted small">Eigene Erweiterung von <span>${esc(c.dev || 'dir')}</span></span><span class="small">${Object.values(c.f).map(f => esc(f[0])).join(', ')}</span><a class="btn sm" href="#/${k}">Öffnen</a></div>`).join('') : ''}</div>
  ${Object.values(BUNDLES).some(b => b.url) ? `<h3 style="margin-top:16px" id="bundles">Pakete</h3><div class="mkt">${Object.entries(BUNDLES).filter(([, b]) => b.url).map(([k, b]) => `<div class="card" data-bundle="${k}"><b>${esc(b.n)}</b><span class="v" style="font-size:1.1rem">${esc(b.p)}</span><span class="small muted">Enthält: ${b.inc.map(x => `<span>${esc(EXT.find(y => y.id === x)?.n || x)}</span>`).join(', ')}</span><span class="toolbar" style="margin:0"><a class="btn sm primary" href="${b.url}" target="_blank" rel="noopener" data-buybundle="${k}">Kaufen</a>${NX_LANG === 'de' && b.ds ? `<a class="btn sm" href="${b.ds}" target="_blank" rel="noopener">Digistore24</a>` : ''}</span></div>`).join('')}</div>` : ''}
  <p class="muted small" style="margin-top:14px">Alle Preise einmalig, kein Abo. Nach dem Kauf bekommst du einen Lizenzschlüssel per E-Mail. <a href="#/id">Lizenzschlüssel eingeben</a></p>`;
};
V.develop = () => `<div class="panel"><h3>Eigene Erweiterung bauen</h3><p class="muted small">Eine Erweiterung ist eine Beschreibung im JSON-Format: Name, Bereich und Felder. NEXUS baut daraus ein vollständiges Modul mit Liste, Formular, Suche und Export. Feldtypen: text, number, date, textarea, checkbox oder eine Auswahlliste <code>{"options":[…]}</code>.</p>
  <textarea id="manifest" rows="12">${esc(JSON.stringify({ name: 'Fahrtenbuch', area: 'BUSINESS', developer: 'Dein Name', fields: { date: ['Datum', 'date'], from: ['Start'], to: ['Ziel'], km: ['Kilometer', 'number'], purpose: ['Zweck', { options: ['Kundentermin', 'Material', 'Privat'] }] } }, null, 2))}</textarea>
  <div class="toolbar" style="margin-top:10px"><button class="btn primary" id="mkExt">Erweiterung installieren</button></div></div>
  <div class="panel"><h3>Umsatzbeteiligung (geplant, Phase 6)</h3><p class="muted small">Verkaufen Entwickler Erweiterungen über NEXUS MARKET, geht ein Anteil an die Plattform. Die Höhe ist noch nicht festgelegt.</p></div>`;
V.links = () => {
  const base = location.href.replace(/app\/.*$/, 'index.html');
  return `<div class="panel"><h3>Partnerlink erzeugen</h3><div class="fgrid"><label>Partner<select id="lp">${S.data.partners.map(p => `<option value="${esc(p.code)}">${esc(p.name)} (${esc(p.code)})</option>`).join('')}</select></label><label>Kampagne<input id="lc" value="launch"></label></div><p><input id="lout" readonly></p><button class="btn" id="lcopy">Kopieren</button>
  <p class="muted small">Besucher über diesen Link sehen auf der Startseite den Rabattcode des Partners. Der Code wird lokal gespeichert, damit der Verkauf dem Partner zugeordnet werden kann. Für echte Zuordnung braucht es einen Shop mit Partnerprogramm, zum Beispiel Digistore24.</p></div>
  <div class="panel"><h3>White-Label / Reseller</h3><p class="muted small">Agenturen und Reseller können NEXUS unter eigenem Namen anbieten. Die Einstellungen gelten sofort in der App und auf allen Belegen.</p><div class="fgrid"><label>Markenname<input id="bn" value="${esc(S.brand.name)}"></label><label>Untertitel<input id="bs" value="${esc(S.brand.sub)}"></label><label>Akzentfarbe<input id="ba" type="color" value="${esc(S.brand.accent)}"></label></div><div class="toolbar" style="margin-top:10px"><button class="btn primary" id="bsave">Übernehmen</button><button class="btn" id="breset">Zurück zu NEXUS</button></div></div>`;
};
V.automation = () => `<p class="muted">Jede Regel prüft beim Öffnen der App und auf Knopfdruck, ob etwas fällig wird, und legt dann eine Aufgabe an. Dieselbe Aufgabe entsteht nie doppelt.</p>
  <div class="panel" style="padding:0"><table><thead><tr><th>Aktiv</th><th>Wenn …</th><th>… in höchstens</th><th>dann</th><th></th></tr></thead><tbody>${S.rules.map(r => { const T = TRIG[r.trigger]; const lock = T.ext && !has(T.ext); return `<tr><td><input type="checkbox" data-ron="${r.id}" ${r.on ? 'checked' : ''} style="width:auto"></td><td>${esc(T.n)} ${lock ? `<span class="pill p-gray">🔒 ${esc(EXT.find(e => e.id === T.ext).n)}</span>` : ''}</td><td><input type="number" data-rdays="${r.id}" value="${r.days}" style="width:80px"> Tagen</td><td>Aufgabe anlegen</td><td><button class="btn sm danger" data-rdel="${r.id}">×</button></td></tr>`; }).join('')}</tbody></table></div>
  <div class="toolbar"><select id="rnew" style="width:auto">${Object.entries(TRIG).map(([k, t]) => `<option value="${k}">${esc(t.n)}</option>`).join('')}</select><button class="btn" id="radd">+ Regel</button><button class="btn primary" id="rrun">Alle jetzt ausführen</button></div>`;
V.agents = () => `<p class="muted">Agenten bündeln Regeln und Aufgaben. Ohne API-Schlüssel arbeiten sie mit festen Regeln. Mit einem eigenen Anthropic-API-Schlüssel (Einstellungen) kann jeder Agent zusätzlich eine KI-Einschätzung zu deinen Daten schreiben.</p>
  <div class="mkt">${S.agents.map(a => `<div class="card"><b>🤖 ${esc(a.name)}</b><span class="small">${esc(a.goal)}</span><span class="muted small">Regeln: ${a.rules.map(id => TRIG[S.rules.find(r => r.id === id)?.trigger]?.n).filter(Boolean).join(', ') || '–'}${a.inbox ? ' · Posteingang' : ''}${a.packing ? ' · Packlisten' : ''}</span><button class="btn sm primary" data-agent="${a.id}">Ausführen</button>${S.settings.apiKey ? `<button class="btn sm" data-agentai="${a.id}">KI-Einschätzung</button>` : ''}</div>`).join('')}</div>
  <div class="panel" style="margin-top:16px"><h3>Neuer Agent</h3><div class="fgrid"><label>Name<input id="agn" placeholder="z. B. Monatsabschluss-Agent"></label><label>Ziel<input id="agg" placeholder="Was soll er erledigen?"></label><label class="full">Regeln<select id="agr" multiple size="5">${S.rules.map(r => `<option value="${r.id}">${esc(TRIG[r.trigger].n)} (${r.days} T)</option>`).join('')}</select></label></div><button class="btn" id="agadd" style="margin-top:10px">Agent anlegen</button></div><div id="agOut"></div>`;
V.id = () => { const e = ent(); return `<div class="panel"><h3>Lizenzschlüssel eingeben</h3><p class="muted small">Den Schlüssel findest du in der Kaufbestätigung von Gumroad oder Digistore24. Gumroad-Schlüssel werden bei Gumroad (api.gumroad.com) geprüft, Digistore24-Schlüssel (NEXUS-…) direkt in der App; sonst wird nichts gesendet.${help('license-and-restore', 'Hilfe zu Lizenz und Wiederherstellung')}</p><div class="toolbar" style="margin:0"><input id="licKey" placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX" autocomplete="off" style="flex:1;min-width:220px" value="${esc(licPending)}"><button class="btn primary" id="licAdd">Freischalten</button></div>
  ${(S.lic || []).length ? `<h4 style="margin:14px 0 4px" id="myBuys">Meine Käufe</h4><table><tbody>${S.lic.map((l, i) => `<tr><td>✓ ${l.t ? 'NEXUS ' + esc(TIERS[l.t]?.n || l.t) : l.b ? esc(BUNDLES[l.b]?.n || l.b) : esc(EXT.find(x => x.id === l.x)?.n || l.x)}</td><td class="muted small">${l.ds ? 'Digistore24' : 'Gumroad'}${l.ord ? ` · <span>Bestellung</span> ${esc(l.ord)}` : ''}${l.on ? ` · <span>gekauft am</span> ${fmtD(l.on)}` : ''} · …${esc(String(l.k).slice(-8))}<br><span>zuletzt geprüft</span> ${l.at ? new Date(l.at).toLocaleDateString(LOC) : '–'}${Date.now() - (l.at || 0) > 7 * 864e5 ? ' <span class="pill p-gray">Prüfung ausstehend, bleibt freigeschaltet</span>' : ''}</td><td><button class="btn sm danger" data-licdel="${i}">Entfernen</button></td></tr>`).join('')}</tbody></table><p class="muted small" style="margin-top:8px">Nachweis: Kaufbestätigung per E-Mail von Gumroad bzw. Digistore24. Ohne Internet bleiben gekaufte Funktionen frei; geprüft wird, sobald wieder eine Verbindung besteht.</p>` : ''}
  ${trialLeft() ? `<p class="note" style="margin-top:12px"><span>7-Tage-Test aktiv, verbleibende Tage:</span> <b>${trialLeft()}</b></p>` : ''}</div>
  <div class="panel"><h3>Versionen</h3><div class="mkt">${Object.entries(TIERS).map(([k, t]) => `<div class="card"><b>${t.n}</b><span class="v" style="font-size:1.1rem">${t.p}</span><span class="muted small">${t.d}</span>${e.tier === k ? '<span class="pill p-green" style="width:fit-content">deine Version</span>' : k === 'free' ? '' : `<a class="btn sm primary" href="${buyUrl(SHOP.main, { plus: 'Plus', business: 'Business', complete: 'Complete' }[k])}" target="_blank" rel="noopener" data-buytier="${k}">Kaufen</a>`}</div>`).join('')}</div><p class="muted small" style="margin-top:10px">Einmal zahlen, kein Abo, kein Konto. Private Add-ons gibt es auch einzeln für 3,99 € im <a href="#/market">Market</a>. Bezahlt wird über Gumroad; dort gelten auch Widerrufsrecht und Rechnung.</p></div>
  <div class="panel"><h3>Profil</h3><p class="muted small">Name und E-Mail erscheinen nur auf deinen eigenen Belegen. Alles wird nur lokal in diesem Browser gespeichert.</p><div class="fgrid"><label>Name<input id="un" value="${esc(S.user.name)}"></label><label>E-Mail<input id="ue" value="${esc(S.user.email)}"></label></div><button class="btn primary" id="usave" style="margin-top:10px">Speichern</button></div>`; };
V.settings = () => `<div class="panel"><h3>Allgemein</h3><div class="fgrid"><label>Sprache / Language<select id="slang"><option value="de" ${NX_LANG === 'de' ? 'selected' : ''}>Deutsch</option><option value="en" ${NX_LANG === 'en' ? 'selected' : ''}>English</option></select></label><label>Währung deiner Beträge<select id="scur">${Object.keys(CURS).map(c => `<option ${c === CUR ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label>Mindestmarge für Warnungen (%)<input id="smm" type="number" value="${S.settings.minMargin}"></label><label>TenderRadar-Stichwörter (Komma)<input id="stkw" value="${esc(S.settings.tenderKw)}" placeholder="z. B. Heizung, Sanitär, Wartung"></label><label style="flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="sfoot" style="width:auto" ${S.settings.footer ? 'checked' : ''}> Belege mit dezentem Hinweis „Erstellt mit ${esc(S.brand.name)}“ (standardmäßig aus)</label></div></div>
  <div class="panel"><h3>KI (optional)</h3><p class="muted small">Eigener Anthropic-API-Schlüssel. Er bleibt nur in diesem Browser und geht direkt an api.anthropic.com. Kosten entstehen auf deinem eigenen API-Konto.</p><div class="fgrid"><label>API-Schlüssel<input id="skey" type="password" value="${esc(S.settings.apiKey)}" autocomplete="off"></label><label>Modell<input id="smod" value="${esc(S.settings.model)}"></label></div></div>
  <div class="panel"><h3>Erinnerungen</h3><p class="muted small">Beim Öffnen der App einmal am Tag eine Browser-Benachrichtigung zu fälligen Aufgaben. Für Erinnerungen ohne geöffnete App: alle Fristen als Kalenderdatei (.ics) in Google-, Apple- oder Outlook-Kalender importieren, mit Hinweis einen Tag vorher.</p><div class="toolbar"><button class="btn" id="notifyOn">Browser-Erinnerungen aktivieren</button><button class="btn" id="icsAll">Fristen in Kalender (.ics)</button></div></div>
  <div class="toolbar"><button class="btn primary" id="ssave">Speichern</button></div>
  <div class="panel" id="backup"><h3>Backup & Umzug auf ein anderes Gerät</h3><p class="muted small">NEXUS speichert alles nur in diesem Browser. Es gibt keine automatische Synchronisation zwischen Geräten. So nimmst du deine Daten mit:</p><ol class="small move"><li><b>Backup exportieren</b> <span>klicken – du bekommst eine .json-Datei.</span></li><li>Die Datei auf das neue Gerät bringen, z. B. per USB-Stick, Cloud-Ordner oder E-Mail an dich selbst.</li><li><span>Auf dem neuen Gerät NEXUS öffnen:</span> <b>Einstellungen</b> → <b>Backup importieren</b>. <span>Lizenzen sind im Backup enthalten.</span></li></ol><p class="small"><span>Letztes Backup:</span> <b>${S.lastBackup ? fmtD(S.lastBackup) : '–'}</b></p><div class="toolbar" style="margin:0"><button class="btn primary" id="exp">Backup exportieren</button><label class="btn" style="flex-direction:row">Backup importieren<input type="file" id="imp" accept=".json" hidden></label><label class="btn" style="flex-direction:row" title="Fügt fehlende Einträge hinzu, ohne vorhandene zu ändern">Backup zusammenführen<input type="file" id="merge" accept=".json" hidden></label></div><p class="muted small" style="margin-bottom:0">„Importieren“ ersetzt die Daten in diesem Browser, „Zusammenführen“ ergänzt nur fehlende Einträge. Der KI-Schlüssel wird nicht mitgesichert.${help('backup-and-devices', 'Mehr zu Backup und Geräten')}</p></div>
  <div class="panel"><h3>NEXUS weiterempfehlen</h3><p class="muted small">Gefällt dir NEXUS? Teile diesen Link. Für das Teilen gibt es keine Prämie.</p><input readonly id="shareUrl" aria-label="Link zu NEXUS" value="${SITE}${NX_LANG === 'en' ? 'en.html' : ''}"><div class="toolbar" style="margin-top:10px"><button class="btn" id="shareCopy">Link kopieren</button><button class="btn" id="share">Bericht teilen (HTML-Datei)</button></div></div>
  <div class="panel"><h3>Community & Feedback</h3><p class="muted small">Fehler gefunden, Idee für ein Modul, Frage? Schreib es auf Discord oder öffentlich auf GitHub – ohne Werbung.</p><div class="toolbar"><a class="btn primary" href="https://discord.gg/SpCWqRawbZ" target="_blank" rel="noopener">Discord beitreten</a><a class="btn" href="https://github.com/fbq4thgt/nexus-plattform/discussions" target="_blank" rel="noopener">GitHub-Community</a></div></div>
  <div class="panel danger-zone"><h3>Gefahrenzone</h3><p class="muted small">Löscht alle Einträge in diesem Browser. Vorher ein Backup exportieren, sonst sind die Daten weg.</p><button class="btn danger" id="wipe">Alle Daten löschen</button></div>
  <p class="muted small" id="nxBuild" style="text-align:right"><a href="#/id">Meine Käufe & Lizenzen</a> · NEXUS · Build ${esc(NX_BUILD)}</p>`;

/* ---------- Beispieldaten ---------- */
function loadDemo() {
  const t = today(), D = n => addDays(t, n), Mo = n => addMonths(t, n);
  // Englische Oberfläche: Beispieldaten englisch und US-typisch; Auswahlwerte (Kategorien, Status, Intervalle) bleiben die deutschen Schlüssel
  const en = NX_LANG === 'en', L = (de, x) => en ? x : de;
  const d = S.data; S.demo = true; const newTrial = !S.trialAt; startTrial(); S.settings.tenderKw = S.settings.tenderKw || L('Heizung, Sanitär, Wartung, Bad', 'heating, plumbing, maintenance, bathroom'); S.settings.budgets = en ? { Lebensmittel: 600, Mobilität: 60, Wohnen: 1500 } : { Lebensmittel: 400, Mobilität: 40, Wohnen: 900 }; S.user = { name: S.user.name || L('Alex Muster', 'Alex Morgan'), email: S.user.email || 'alex@example.com' };
  const P = (mod, arr) => arr.forEach(o => d[mod].push({ id: uid(), ...o }));
  const jana = L('Jana Berger', 'Jenna Brooks'), tom = L('Tom Weiß', 'Tom Walker'), whs = L('Großhandel Nord', 'Northside Supply'), pipe = L('Kupferrohr 15 mm (m)', 'Copper pipe 1/2" (ft)'), seal = L('Dichtungsset', 'Gasket kit');
  const rent = L(890, 1450), pay = L(2850, 4200);
  P('tx', [{ date: D(-2), desc: L('Supermarkt', 'Grocery store'), amount: L(64.3, 86.4), kind: 'Ausgabe', cat: 'Lebensmittel' }, { date: D(-5), desc: L('Miete', 'Rent'), amount: rent, kind: 'Ausgabe', cat: 'Wohnen' }, { date: D(-6), desc: L('Gehalt', 'Paycheck'), amount: pay, kind: 'Einnahme', cat: 'Gehalt' }, { date: D(-1), desc: L('Tanken', 'Gas station'), amount: L(58, 72), kind: 'Ausgabe', cat: 'Mobilität' }, { date: D(-33), desc: L('Supermarkt', 'Grocery store'), amount: L(71.5, 92.15), kind: 'Ausgabe', cat: 'Lebensmittel' }, { date: D(-36), desc: L('Miete', 'Rent'), amount: rent, kind: 'Ausgabe', cat: 'Wohnen' }]);
  P('contracts', [{ name: L('Fitnessstudio', 'Gym membership'), provider: 'FitClub', cost: L(29.9, 39.99), interval: 'monatlich', start: addMonths(D(20), -12), term: 12, renew: 1, notice: L(28, 30) }, { name: L('Handyvertrag', 'Cell phone plan'), provider: L('Mobilfunk', 'Wireless Co'), cost: L(24.99, 45), interval: 'monatlich', start: addMonths(D(45), -24), term: 24, renew: 1, notice: 30 }, { name: L('Hausrat', 'Renters insurance'), provider: L('Versicherer', 'Insurer'), cost: L(96, 180), interval: 'jährlich', start: addMonths(D(70), -12), term: 12, renew: 12, notice: L(90, 30) }]);
  P('home', [{ name: L('Waschmaschine', 'Washing machine'), room: L('Bad', 'Laundry room'), bought: addMonths(D(18), -24), price: L(549, 699), warranty: 24 }, { name: L('Gastherme', 'Gas furnace'), room: L('Keller', 'Basement'), bought: addMonths(t, -40), price: L(3800, 4500), maint: 12, last: addMonths(D(10), -12) }]);
  P('pets', [{ name: 'Luna', species: L('Hund', 'Dog'), birthday: addMonths(t, -40), vet: L('Praxis am Park', 'Park Vet Clinic'), food: L('2× täglich 150 g', '2× daily, 1 cup'), vaccine: L('Tollwut', 'Rabies'), vaccineDue: D(12), emergency: L('Allergie: Huhn', 'Allergy: chicken') }]);
  P('trips', [{ dest: L('Lissabon', 'Lisbon'), from: D(5), to: D(9), kind: 'Städtereise', budget: L(900, 1800), spent: L(610, 1240), bookings: L('Flug TP 555, Hotel Alfama', 'Flight TP 202, Hotel Alfama') }]);
  P('docs', [{ title: L('Personalausweis', 'Passport'), type: 'Ausweis', date: addMonths(t, -118), expiry: D(50) }]);
  P('goals', [{ title: L('Notgroschen', 'Emergency fund'), area: 'Finanzen', target: L(5000, 10000), current: L(3200, 6400), deadline: Mo(6) }]);
  P('family', [{ name: 'Sam', role: L('Partner', 'Partner'), birthday: addMonths(D(25), -12 * 31) }]);
  P('properties', [{ object: L('Whg. 2 OG links', 'Unit 2B'), tenant: L('Familie Kaya', 'The Garcia family'), rent: L(780, 1650), dueDay: L(3, 1), paidUntil: iso(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)).slice(0, 7), deposit: L(2340, 1650) }]);
  { const pm = iso(new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1)).slice(0, 7); P('rentpay', [{ date: pm + '-03', property: L('Whg. 2 OG links', 'Unit 2B'), tenant: L('Familie Kaya', 'The Garcia family'), month: pm, amount: L(780, 1650), method: L('Überweisung', 'Bank transfer') }]); }
  P('propcost', [{ date: D(-40), property: L('Whg. 2 OG links', 'Unit 2B'), cat: 'Reparaturen', desc: L('Wasserhahn getauscht', 'Faucet replaced'), amount: 85 }, { date: D(-15), property: L('Whg. 2 OG links', 'Unit 2B'), cat: 'Versicherung', desc: L('Gebäudeversicherung', 'Building insurance'), amount: 240 }]);
  P('customers', [{ name: jana, company: L('Berger Immobilien', 'Brooks Property Group'), email: L('jana@example.com', 'jenna@example.com'), city: L('Köln', 'Austin, TX') }, { name: tom, company: '', email: 'tom@example.com', city: L('Bonn', 'Round Rock, TX') }]);
  const svc = en ? [['Labor hour – technician', 85, 48, 'hr'], ['Labor hour – master plumber', 110, 62, 'hr'], ['Service call (flat)', 89, 25, 'ea'], ['Small parts (flat)', 25, 12, 'ea']] : INDUSTRY.handwerk.services;
  P('services', svc.map(s => ({ name: s[0], price: s[1], cost: s[2], unit: s[3] })));
  P('orders', [{ title: L('Heizungspumpe tauschen', 'Replace boiler pump'), customer: jana, status: 'Abgeschlossen', service: svc[0][0], date: D(-12), value: L(640, 850), cost: L(410, 540) }, { title: L('Bad-Armaturen', 'Bathroom faucets'), customer: tom, status: 'Angebot', service: svc[1][0], date: D(-3), value: L(1180, 1600), cost: L(690, 940) }, { title: L('Notdienst Rohrbruch', 'Emergency pipe burst'), customer: tom, status: 'Abgeschlossen', service: svc[2][0], date: D(-20), value: L(220, 320), cost: L(195, 285) }]);
  P('employees', [{ name: 'Mia', role: L('Gesellin', 'Technician'), rate: L(21, 32), maxHours: 40 }, { name: 'Leon', role: L('Azubi', 'Apprentice'), rate: L(9, 18), maxHours: L(38, 40) }]);
  P('stock', [{ sku: 'K-15', name: pipe, qty: 8, reorder: 20, target: 60, unitCost: L(6.4, 2.1), supplier: whs }, { sku: 'D-01', name: seal, qty: 40, reorder: 15, target: 50, unitCost: L(2.1, 3.25), supplier: whs }]);
  P('partners', [{ name: L('Handwerk-Blog', 'Trades blog'), channel: 'Blog', code: 'HWBLOG', rate: 30, discount: 'HWBLOG10', discountPct: 10, whitelabel: false }, { name: L('Agentur Muster', 'Sample Agency'), channel: 'Agentur', code: 'AGMUST', rate: 20, discount: '', discountPct: 0, whitelabel: true }]);
  P('supplierPrices', [{ article: pipe, supplier: whs, price: L(6.4, 2.1), minQty: 1, days: 2, date: D(-30) }, { article: pipe, supplier: L('Metall Süd', 'Southern Metals'), price: L(5.75, 1.85), minQty: 25, days: 4, date: D(-8) }, { article: pipe, supplier: L('Online-Fachhandel', 'Online trade store'), price: L(5.95, 1.95), minQty: 1, days: 3, date: D(-5) }, { article: seal, supplier: L('Online-Fachhandel', 'Online trade store'), price: L(1.85, 2.9), minQty: 50, days: 3, date: D(-5) }]);
  P('opps', [{ title: L('Wartungsvertrag Wohnanlage', 'Maintenance contract, apartment complex'), source: 'Bestandskunde', value: L(4800, 6500), prob: 60, effort: 2, next: L('Angebot schicken', 'Send quote'), due: D(4) }, { title: L('Badsanierung Neubau', 'Bathroom remodel, new build'), source: 'Empfehlung', value: L(14500, 18000), prob: 25, effort: 4, next: L('Besichtigung', 'Site visit'), due: D(9) }]);
  P('tenders', [{ title: L('Wartung Heizungsanlagen Grundschule', 'Heating maintenance, elementary school'), authority: L('Stadt Musterstadt', 'City of Springfield'), value: L(38000, 45000), deadline: D(12), status: 'bieten', text: L('Jährliche Wartung und Störungsdienst der Heizung und Sanitär-Anlagen in 3 Gebäuden.', 'Annual maintenance and on-call repairs for heating and plumbing systems in 3 buildings.') }, { title: L('Dachsanierung Turnhalle', 'Gym roof replacement'), authority: L('Kreis Beispiel', 'Example County'), value: L(120000, 150000), deadline: D(20), status: 'prüfen', text: L('Abdichtung und Dämmung Flachdach.', 'Waterproofing and insulation of a flat roof.') }]);
  P('claims', [{ title: L('Flug LIS–FRA 4 Std. verspätet', 'Flight LIS–JFK 4 h late'), kind: 'Flugverspätung', party: L('Airline', 'Airline'), amount: L(400, 600), opened: D(-10), due: D(4), km: L(1890, 5410), delay: 4, eu: true, status: 'eingereicht' }, { title: L('Kopfhörer defekt', 'Headphones faulty'), kind: 'Reklamation', party: L('Elektronikshop', 'Electronics store'), amount: L(129, 149), opened: D(-3), due: D(11), status: 'offen' }]);
  P('skills', [{ skill: L('Englisch (Beruf)', 'Spanish for work'), level: 2, target: 4, hours: 3, perLevel: 40, deadline: Mo(9) }, { skill: L('Excel-Formeln', 'Excel formulas'), level: 3, target: 4, hours: 2, perLevel: 20, deadline: Mo(2) }]);
  P('estate', [{ name: L('musterfirma.de', 'example-business.com'), type: 'Domain', renew: D(25), cost: L(12, 15), access: L('Passwortmanager, Ordner Firma', 'Password manager, folder "Business"'), heir: 'Sam', action: 'übertragen' }, { name: L('Cloud-Fotos 2 TB', 'Cloud photos 2 TB'), type: 'Cloud-Speicher', renew: D(80), cost: 99.99, access: L('Passwortmanager', 'Password manager'), heir: 'Sam', action: 'übertragen' }]);
  // Steuer der Beispielrechnung nach Währung (wird über taxDefault zur Vorgabe für neue Belege)
  const tax = CUR === 'USD' ? { vat: 0, tax: 'Sales tax' } : CUR === 'GBP' ? { vat: 20, tax: 'VAT' } : { vat: 19, tax: en ? 'VAT' : 'USt' };
  d.invoices.push({ id: uid(), type: 'Rechnung', no: nextNo('Rechnung'), customer: jana, date: D(-20), due: D(-6), ...tax, items: [{ desc: L('Heizungspumpe tauschen', 'Replace boiler pump'), qty: 1, price: L(640, 850), cost: L(410, 540) }], status: 'offen', order: d.orders.find(o => o.title === L('Heizungspumpe tauschen', 'Replace boiler pump'))?.id });
  save(); runRules(); render(); toast(newTrial ? 'Beispieldaten geladen – 7-Tage-Test aller Funktionen gestartet' : 'Beispieldaten geladen');
}
function clearDemo() { const keep = { user: S.user, brand: S.brand, settings: S.settings, ref: S.ref, lic: S.lic, trialAt: S.trialAt }; S = Object.assign(blank(), keep); save(); render(); toast('Beispieldaten gelöscht'); }

/* ---------- Packliste ---------- */
/* ---------- Kalender-Export (.ics) ---------- */
function deadlines(days = 400) {
  const out = [];
  for (const [k, T] of Object.entries(TRIG)) { if (T.ext && !has(T.ext)) continue; for (const it of T.items()) { const d = daysUntil(it.date); if (it.date && d !== null && d >= -1 && d <= days) out.push({ uid: k + '-' + it.id, date: it.date, t: it.t, k: T.n }); } }
  for (const t of S.data.tasks) if (!t.done && t.due && daysUntil(t.due) >= -1) out.push({ uid: 'task-' + t.id, date: t.due, t: t.title, k: 'Aufgabe' });
  const seen = new Set(); return out.filter(x => !seen.has(x.uid) && seen.add(x.uid)).sort((a, b) => a.date.localeCompare(b.date));
}
function icsEsc(v) { return String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
function icsFold(l) { const o = []; while (l.length > 73) { o.push(l.slice(0, 73)); l = ' ' + l.slice(73); } o.push(l); return o.join('\r\n'); }
function toIcs(items) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', D = s => s.replace(/-/g, '');
  const ev = items.map(x => ['BEGIN:VEVENT', 'UID:' + x.uid + '@nexus', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + D(x.date), 'DTEND;VALUE=DATE:' + D(addDays(x.date, 1)), 'SUMMARY:' + icsEsc(x.t), 'DESCRIPTION:' + icsEsc(x.k + ' – aus ' + S.brand.name), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(x.t), 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT'].map(icsFold).join('\r\n'));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NEXUS//Fristen//DE', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + icsEsc(S.brand.name + ' Fristen'), ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
/* ---------- Bank-CSV-Import ---------- */
const { parseCSV, deNum, anyDate, usDates, detectCols, findHeader, catGuess, rowToTx, payee } = NXBank;
function importTx(rows, map) {
  // Doppelt = schon gespeichert. Gleiche Käufe am selben Tag in einer Datei sind echt: Vorkommen je Schlüssel zählen, nicht verwerfen.
  const key = r => r.date + '|' + Number(r.amount).toFixed(2) + '|' + r.kind + '|' + String(r.desc || '').toLowerCase();
  const have = {}, seen = {}; S.data.tx.forEach(r => have[key(r)] = (have[key(r)] || 0) + 1); let added = 0, skipped = 0, bad = 0;
  for (const r of rows) {
    const tx = rowToTx(r, map); if (!tx) { bad++; continue; } const k = key(tx);
    if ((seen[k] = (seen[k] || 0) + 1) <= (have[k] || 0)) { skipped++; continue; } S.data.tx.push({ id: uid(), ...tx }); added++;
  }
  save(); return { added, skipped, bad };
}
function csvDialog() {
  modal(`<h3>Kontoauszug importieren (CSV)</h3><p class="muted small">CSV-Export aus dem Online-Banking wählen. Die Datei wird nur in diesem Browser gelesen. Doppelte Umsätze werden übersprungen.${help('import-bank-csv', 'So exportierst du die CSV aus deiner Bank')}</p><input type="file" id="csvf" accept=".csv,text/csv,.txt"><div id="csvm" style="margin-top:10px"></div><div class="toolbar" style="margin-top:10px"><button class="btn primary" id="csvgo" disabled>Importieren</button><button class="btn" onclick="closeModal()">Abbrechen</button></div>`);
  let rows = [], auto = {};
  $('#csvf').onchange = async e => { const f = e.target.files[0]; if (!f) return; const buf = await f.arrayBuffer(); let txt = new TextDecoder('utf-8').decode(buf); if (txt.includes('\uFFFD')) txt = new TextDecoder('windows-1252').decode(buf);
    const st = NXBank.setup(parseCSV(txt)), head = st.head, d = st.map; rows = st.body; auto = d;
    const sel = (k, l) => `<label>${l}<select data-map="${k}"><option value="-1">–</option>${head.map((h, i) => `<option value="${i}" ${d[k] === i ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`;
    $('#csvm').innerHTML = `<div class="fgrid">${sel('date', 'Datum')}${sel('amount', 'Betrag')}${sel('out', 'Abgang (Debit / Paid out)')}${sel('in', 'Zugang (Credit / Paid in)')}${sel('party', 'Empfänger / Auftraggeber')}${sel('desc', 'Verwendungszweck')}</div><label style="flex-direction:row;align-items:center;gap:8px;margin-top:8px"><input type="checkbox" id="csvflip" style="width:auto" ${d.flip ? 'checked' : ''}>Ausgaben stehen als positive Beträge (Kreditkarte): Vorzeichen umkehren</label><p class="muted small">${rows.length} Zeilen gefunden.</p>`; $('#csvgo').disabled = false; };
  $('#csvgo').onclick = () => { const map = { payer: -1, ...auto }; document.querySelectorAll('[data-map]').forEach(s => map[s.dataset.map] = +s.value); map.flip = $('#csvflip').checked; if (map.date < 0 || (map.amount < 0 && map.out < 0 && map.in < 0)) return toast('Bitte Datum und Betrag zuordnen'); const before = new Set(findRecurring().map(x => x.key)), r = importTx(rows, map); closeModal(); render(); toast(`${r.added} importiert, ${r.skipped} doppelt, ${r.bad} ohne Datum/Betrag`);
    // Neu erkannte Abos sofort zeigen: das ist der Wert des Imports (Jahreskosten, nächste Abbuchung, Preiserhöhung).
    const rec = findRecurring().filter(x => !before.has(x.key) && !x.fixed); if (rec.length) modal(`<h3>Abos im Kontoauszug gefunden</h3><div class="cards"><div class="card"><div class="k">Abos</div><div class="v">${rec.length}</div></div><div class="card"><div class="k">pro Jahr</div><div class="v">${eur(rec.reduce((a, x) => a + yearCost(x), 0))}</div></div>${rec.some(x => x.hike && x.hike.to > x.hike.from) ? `<div class="card"><div class="k">Preis erhöht</div><div class="v">${rec.filter(x => x.hike && x.hike.to > x.hike.from).length}</div></div>` : ''}</div><table><tbody>${rec.slice(0, 8).map(x => `<tr><td>${esc(x.name)}</td><td>${eur(x.cost)} ${x.interval}</td><td>${fmtD(x.next)}</td></tr>`).join('')}</tbody></table><div class="toolbar" style="margin-top:10px"><a class="btn primary" id="recGo" href="#/contracts" onclick="closeModal()">Abos ansehen und kündigen</a><button class="btn" onclick="closeModal()">Schließen</button></div>`); };
}
/* ---------- Abo-Erkennung aus Umsätzen ---------- */
function txHints() { return NXBank.hints(S.data.tx); }
function findRecurring() { return NXBank.recurring(S.data.tx, S.data.contracts.map(c => c.provider || c.name)); }
function contractWatch() { return NXBank.watch(S.data.tx, S.data.contracts); }
/* ---------- Befehlspalette (Strg+K): Ansichten, Datensätze, Aktionen ---------- */
function rowLabel(mod, r) { const def = modDef(mod); const k = Object.keys(def.f); return [r[k[0]], r[k[1]]].filter(x => x && typeof x !== 'boolean').join(' · '); }
function searchAll(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const T = x => (window.nxT ? nxT(x) : x);
  const out = [];
  AREAS.flatMap(a => a[2]).forEach(([k, l]) => { const n = T(l || M[k].t); if (n.toLowerCase().includes(q) || k.includes(q)) out.push({ kind: 'view', label: n, go: '#/' + k }); });
  [['Beispieldaten laden', () => loadDemo()], ['Fristen in Kalender (.ics)', () => $('#icsAll') ? $('#icsAll').click() : (location.hash = '#/dashboard')], ['Backup exportieren', () => (location.hash = '#/settings')], ['Kontoauszug importieren (CSV)', () => { location.hash = '#/tx'; setTimeout(csvDialog, 50); }], ['Automationen jetzt ausführen', () => { toast(runRules() + ' neue Aufgaben'); render(); }]]
    .forEach(([l, fn]) => { if (T(l).toLowerCase().includes(q)) out.push({ kind: 'action', label: T(l), fn }); });
  for (const mod of [...Object.keys(M), ...Object.keys(S.custom)]) {
    const def = modDef(mod); if (def.ext && !has(def.ext)) continue;
    for (const r of S.data[mod] || []) if (Object.values(r).some(v => typeof v === 'string' && v.toLowerCase().includes(q))) out.push({ kind: 'row', label: rowLabel(mod, r), sub: T(def.t), mod, id: r.id });
  }
  for (const p of S.portfolio ? S.portfolio.products : []) if ((p.id + ' ' + p.name).toLowerCase().includes(q)) out.push({ kind: 'action', label: p.id + ' · ' + p.name, sub: p.brand, fn: () => { V.portfolio.f = { brand: '', stage: '', plat: '', q: p.id }; location.hash = '#/portfolio'; render(); } });
  for (const i of S.data.invoices) if ((i.no + ' ' + i.customer).toLowerCase().includes(q)) out.push({ kind: 'row', label: i.no + ' · ' + i.customer, sub: T(i.type), inv: i.id });
  return out.slice(0, 30);
}
function palette() {
  modal(`<input id="pq" placeholder="Suchen: Ansicht, Kunde, Vertrag, Rechnung, Aktion …" autocomplete="off"><div id="pr" style="margin-top:10px;max-height:60vh;overflow:auto"></div><p class="muted small" style="margin:8px 0 0">↑ ↓ wählen · Enter öffnen · Esc schließen</p>`);
  let res = [], sel = 0;
  const draw = () => { $('#pr').innerHTML = res.map((r, i) => `<div data-pi="${i}" style="padding:8px 10px;border-radius:8px;cursor:pointer;${i === sel ? 'background:var(--raise)' : ''}"><span class="pill ${{ view: 'p-blue', action: 'p-green', row: 'p-gray' }[r.kind]}">${{ view: 'Ansicht', action: 'Aktion', row: 'Eintrag' }[r.kind]}</span> ${esc(r.label)} ${r.sub ? `<span class="muted small">· ${esc(r.sub)}</span>` : ''}</div>`).join('') || (($('#pq').value || '').trim() ? '<p class="muted">Nichts gefunden.</p>' : ''); document.querySelectorAll('[data-pi]').forEach(el => el.onclick = () => openRes(+el.dataset.pi)); };
  const openRes = i => { const r = res[i]; if (!r) return; closeModal(); if (r.kind === 'view') location.hash = r.go; else if (r.kind === 'action') r.fn(); else if (r.inv) { location.hash = '#/invoices'; setTimeout(() => invEditor(r.inv), 50); } else { location.hash = '#/' + r.mod; setTimeout(() => editRow(r.mod, r.id), 50); } };
  const q = $('#pq'); q.focus();
  q.oninput = () => { res = searchAll(q.value); sel = 0; draw(); };
  q.onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(sel + 1, res.length - 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(sel - 1, 0); draw(); e.preventDefault(); } else if (e.key === 'Enter') openRes(sel); else if (e.key === 'Escape') closeModal(); };
}
// Zusammenführen: nur Datensätze mit unbekannter id kommen dazu; Vorhandenes bleibt unverändert.
// Sicherung wird wie beim Laden geprüft (IDs, Erweiterungs-Schlüssel, nur eigene Bereiche); Lizenzen gelten erst nach Nachprüfung.
function mergeBackup(b) {
  let n = 0; b = normalize(b);
  for (const [k, rows] of Object.entries(b.data)) { if (!Array.isArray(rows) || (Object.hasOwn(S.data, k) && !Array.isArray(S.data[k]))) continue; const cur = S.data[k] = S.data[k] || []; const ids = new Set(cur.map(r => r.id)); rows.forEach(r => { if (r && r.id && !ids.has(r.id)) { cur.push(r); ids.add(r.id); n++; } }); }
  for (const [k, def] of Object.entries(b.custom)) if (!Object.hasOwn(S.custom, k)) S.custom[k] = def;
  const nl = S.lic.length; b.lic.forEach(l => l.k && !S.lic.some(x => x.k === l.k) && S.lic.push({ ...l, at: 0 }));
  S.demo = false; save(); if (S.lic.length > nl) recheckLicenses().then(() => render()).catch(() => { }); return n;
}
// Import ersetzt den Stand: Testphase nie verlängern, eigener API-Schlüssel bleibt, Lizenzen sofort nachprüfen
function importBackup(b) {
  const s = normalize(b), tr = [S.trialAt, s.trialAt].filter(x => x > 0);
  s.trialAt = tr.length ? Math.min(...tr) : 0; if (S.seen || s.seen) s.seen = Math.max(+S.seen || 0, +s.seen || 0);
  s.settings.apiKey ||= S.settings.apiKey; s.lic = s.lic.map(l => ({ ...l, at: 0 }));
  // Rückfallebene: bisheriger Stand als einzige Kopie nexus.v1.preimport.<zeit> (+ im Speicher für „Import rückgängig“)
  PRE = JSON.stringify(S); prune(LS + '.preimport.', 0, true); let k = LS + '.preimport.' + Date.now(); try { localStorage.setItem(k, PRE); } catch (e) { k = null; }
  S = s; let ok = save(); if (!ok && k) { localStorage.removeItem(k); ok = save(); }
  if (S.lic.length) recheckLicenses().then(() => render()).catch(() => { }); return ok;
}
function undoImport() { if (PRE == null) return; S = normalize(JSON.parse(PRE)); PRE = null; if (save()) { prune(LS + '.preimport.', 0, true); toast('Import rückgängig gemacht'); } render(); }
function notifyDue() {
  if (!('Notification' in window) || Notification.permission !== 'granted' || S.lastNotify === today()) return;
  const due = S.data.tasks.filter(t => !t.done && t.due && daysUntil(t.due) <= 0);
  if (due.length) new Notification(S.brand.name + ': ' + due.length + ' Aufgabe(n) fällig', { body: due.slice(0, 3).map(t => t.title).join('\n'), icon: 'icon-192.png' });
  S.lastNotify = today(); save();
}
function packList(trip) {
  const days = trip.from && trip.to ? Math.max(1, daysUntil(trip.to) - daysUntil(trip.from) + 1) : 3;
  // Die Liste landet als Text im Datensatz (Textfeld wird nicht übersetzt): deshalb gleich in der Sprache der Oberfläche schreiben.
  const en = NX_LANG === 'en';
  const base = en ? ['ID / passport', 'Health insurance card', 'Chargers', 'Medication', 'Toothbrush & toiletries', `Underwear ×${days + 1}`, `Socks ×${days + 1}`, `Tops ×${Math.ceil(days * .8)}`] : ['Ausweis / Reisepass', 'Krankenversicherungskarte', 'Ladekabel', 'Medikamente', 'Zahnbürste & Kulturbeutel', `Unterwäsche ×${days + 1}`, `Socken ×${days + 1}`, `Oberteile ×${Math.ceil(days * .8)}`];
  const k = (en ? { Strand: ['Swimwear', 'Sunscreen', 'Sunglasses', 'Beach towel'], Wandern: ['Hiking boots', 'Rain jacket', 'Water bottle', 'First aid kit'], Städtereise: ['Comfortable shoes', 'Power bank', 'Day pack'], Geschäftsreise: ['Laptop', 'Business cards', 'Shirt/blouse ×' + days], Winter: ['Winter coat', 'Hat & gloves', 'Thermal underwear'] }
    : { Strand: ['Badesachen', 'Sonnencreme', 'Sonnenbrille', 'Strandtuch'], Wandern: ['Wanderschuhe', 'Regenjacke', 'Trinkflasche', 'Erste-Hilfe-Set'], Städtereise: ['Bequeme Schuhe', 'Powerbank', 'Tagesrucksack'], Geschäftsreise: ['Laptop', 'Visitenkarten', 'Hemd/Bluse ×' + days], Winter: ['Winterjacke', 'Mütze & Handschuhe', 'Thermounterwäsche'] })[trip.kind] || [];
  return [...base, ...k].map(x => '☐ ' + x).join('\n');
}

/* ---------- Router & Ereignisse ---------- */
function menu() {
  const r = route();
  $('#menu').innerHTML = AREAS.map(([g, c, items]) => `<div class="grp">${g}</div>` + items.map(([k, label]) => { const lk = LOCK[k] && !has(LOCK[k]) || (M[k]?.ext && !has(M[k].ext)); return `<a href="#/${k}" class="${r === k ? 'on' : ''}"><span class="dot" style="background:${{ blue: '#3b82f6', green: '#10b981', purple: '#a855f7', yellow: '#eab308', gray: '#6b7280' }[c]}"></span>${esc(label || M[k].t)}${lk ? ' 🔒' : ''}</a>`; }).join('')).join('')
    + (Object.keys(S.custom).length ? `<div class="grp">EIGENE ERWEITERUNGEN</div>` + Object.entries(S.custom).map(([k, c]) => `<a href="#/${esc(k)}" class="${r === k ? 'on' : ''}"><span class="dot" style="background:#a855f7"></span>${esc(c.t)}</a>`).join('') : '');
  $('#helpLink').hidden = NX_LANG !== 'en'; $('#brandName').textContent = S.brand.name; $('#brandSub').textContent = S.brand.sub; const ac = String(S.brand.accent || '').toLowerCase(), rs = document.documentElement.style; if (ac && ac !== '#7c9cff') { rs.setProperty('--accent', ac); rs.setProperty('--btn-bg', ac); rs.setProperty('--btn-t', '#0b0d11'); } else ['--accent', '--btn-bg', '--btn-t'].forEach(v => rs.removeProperty(v)); $('#brandMark').textContent = (String(S.brand.name || '').trim() || 'N').charAt(0).toUpperCase();
  $('#who').innerHTML = (S.user.name ? esc(S.user.name) + ' · ' : '') + `<a href="#/id" class="tier">${TIERS[ent().tier].n}</a>` + (trialLeft() && ent().tier !== 'complete' ? ` · <span>Test-Tage übrig:</span> <b>${trialLeft()}</b>` : ''); document.title = S.brand.name + ' – App';
}
function route() { return (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/')[0]; }
function render() {
  const r = route(); menu();
  const label = AREAS.flatMap(a => a[2]).find(x => x[0] === r);
  $('#viewTitle').textContent = label ? (label[1] || M[r].t) : (S.custom[r]?.t || 'NEXUS');
  $('#view').innerHTML = Object.hasOwn(V, r) ? V[r]() : modDef(r) ? listView(r) : V.dashboard();
  bind();
}
function bind() {
  const pb = $('#palBtn'); if (pb && /Mac|iPhone|iPad/.test(navigator.platform)) pb.textContent = '⌘K';
  const on = (sel, fn) => document.querySelectorAll(sel).forEach(el => el.addEventListener(el.tagName === 'INPUT' || el.tagName === 'SELECT' ? 'change' : 'click', fn));
  const r = route();
  document.querySelectorAll('#view table').forEach(t => { const h = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()); if (h.length) t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => td.hasAttribute('data-l') || td.setAttribute('data-l', td.colSpan > 1 ? '' : h[i] || ''))); }); // Handy: Spaltenname je Zelle
  on('#pfImp', e => { const fl = e.currentTarget.files[0]; if (!fl) return; fl.text().then(t => { try { S.portfolio = portfolioCheck(JSON.parse(t)); save(); render(); toast(S.portfolio.products.length + ' Produkte geladen'); } catch (err) { toast('Keine NEXUS-Portfolio-Datei'); } }); });
  on('#pfDemo', () => { S.portfolio = portfolioCheck(JSON.parse(JSON.stringify(PDEMO))); save(); render(); });
  on('#pfSync', () => portfolioSync(false));
  on('#pfCsv', () => download(`nexus-portfolio-${today()}.csv`, portfolioCsv(portfolioFilter(S.portfolio, V.portfolio.f)), 'text/csv'));
  on('[data-pfmode]', e => { V.portfolio.board = e.currentTarget.dataset.pfmode === '1'; render(); });
  [['#pfBrand', 'brand'], ['#pfStage', 'stage'], ['#pfPlat', 'plat']].forEach(([sel, k]) => on(sel, e => { V.portfolio.f[k] = e.currentTarget.value; render(); }));
  if ($('#pfQ')) $('#pfQ').addEventListener('input', e => { V.portfolio.f.q = e.target.value; const pos = e.target.selectionStart; render(); const q = $('#pfQ'); q.focus(); q.setSelectionRange(pos, pos); });
  on('#modCsvExp', () => download(`nexus-${r}-${today()}.csv`, csvExport(r), 'text/csv'));
  on('#modCsvImp', e => { const fl = e.currentTarget.files[0]; if (!fl) return; fl.arrayBuffer().then(buf => { let t = new TextDecoder('utf-8').decode(buf); if (t.includes('\uFFFD')) t = new TextDecoder('windows-1252').decode(buf); const n = csvImportRows(r, t.replace(/^\uFEFF/, '')); toast(n < 0 ? 'Keine passenden Spalten gefunden' : n + ' Einträge importiert'); render(); }); });
  on('#add', () => editRow(r, null, r === 'time' ? { date: today(), billable: true, rate: defRate() } : undefined));
  on('#tStart', () => { S.timer = { start: Date.now(), customer: $('#tCust').value.trim(), project: $('#tProj').value.trim(), desc: $('#tDesc').value.trim() }; save(); render(); }); on('#tStop', () => { timeStop(); render(); toast('Zeit gespeichert'); }); on('#tCancel', () => { if (confirm('Timer verwerfen?')) { S.timer = null; save(); render(); } });
  on('[data-billtime]', e => { const inv = billTime(e.currentTarget.dataset.billtime); if (inv) { invEditor(inv.id); toast('Rechnung ' + inv.no + ' erstellt'); } }); on('[data-edit]', e => editRow(r, e.currentTarget.dataset.edit));
  on('[data-done]', e => { const t = S.data.tasks.find(x => x.id === e.currentTarget.dataset.done); t.done = e.currentTarget.checked; save(); render(); });
  on('#revInv', e => { S.settings.revInv = e.currentTarget.checked; save(); render(); }); on('[data-rev]', e => { S.settings.rev[e.currentTarget.dataset.rev] = num(e.currentTarget.value); save(); render(); });
  on('#icsAll,[data-ics]', () => { const it = deadlines(); if (!it.length) return toast('Keine Fristen'); S.icsAt = today(); save(); if (route() === 'dashboard') render(); download(S.brand.name.replace(/\W+/g, '_') + '_Fristen.ics', toIcs(it), 'text/calendar'); toast(it.length + ' Termine exportiert'); });
  on('#csvImp', csvDialog); on('#dashCsv', () => { location.hash = '#/tx'; setTimeout(csvDialog, 50); }); on('#rentFin', e => { S.settings.rentFin = e.currentTarget.checked; save(); render(); });
  on('[data-dup]', e => { const c = dupInvoice(e.currentTarget.dataset.dup); render(); toast(c.no + ' angelegt'); invEditor(c.id); });
  on('[data-dun]', e => { const i = S.data.invoices.find(x => x.id === e.currentTarget.dataset.dun); i.dunned = (i.dunned || 0) + 1; (i.log = i.log || []).push(today() + ' Zahlungserinnerung ' + i.dunned); save(); });
  on('#invCsv', () => download('nexus-invoices-' + today() + '.csv', invCsv(), 'text/csv;charset=utf-8')); on('[data-hist]', e => custHistory(e.currentTarget.dataset.hist)); on('[data-paid]', e => { const i = S.data.invoices.find(x => x.id === e.currentTarget.dataset.paid); if (i.payments?.length) i.payments.push({ date: today(), amount: balance(i) }); i.status = 'bezahlt'; i.paidAt = today(); save(); render(); toast('Als bezahlt markiert'); });
  on('[data-mv]', e => { const [id, st] = e.currentTarget.dataset.mv.split('|'); moveOrder(id, st); render(); });
  document.querySelectorAll('[data-card]').forEach(c => c.addEventListener('dragstart', e => e.dataTransfer.setData('text/plain', c.dataset.card)));
  document.querySelectorAll('[data-col]').forEach(c => { c.addEventListener('dragover', e => e.preventDefault()); c.addEventListener('drop', e => { e.preventDefault(); if (moveOrder(e.dataTransfer.getData('text/plain'), c.dataset.col)) render(); }); });
  on('[data-profile]', e => applyProfile(e.currentTarget.dataset.profile));
  on('[data-start]', e => { const k = e.currentTarget.dataset.start; addEventListener('hashchange', () => k === 'tx' ? csvDialog() : editRow(k), { once: true }); location.hash = '#/' + k; }); // Dialog erst nach dem Ansichtswechsel (der schließt offene Dialoge)
  on('[data-preview]', e => extPreview(e.currentTarget.dataset.preview)); // Market-Vorschau (extPreview), falls vorhanden
  on('[data-more]', e => { const m = e.currentTarget.dataset.more; LIM[m] = (LIM[m] || 200) + 1000; render(); });
  on('#startHide', () => { S.settings.noStart = true; save(); render(); });
  on('#slang', e => { localStorage.setItem('nexus.lang', e.currentTarget.value); location.reload(); });
  on('[data-budget]', e => { const v = num(e.currentTarget.value); if (v > 0) S.settings.budgets[e.currentTarget.dataset.budget] = v; else delete S.settings.budgets[e.currentTarget.dataset.budget]; save(); render(); });
  on('[data-rentin]', e => { const p = S.data.properties.find(x => x.id === e.currentTarget.dataset.rentin), pu = rentState(p).paidUntil; editRow('rentpay', null, { date: today(), property: p.object, tenant: p.tenant, month: pu ? addMonths(pu + '-01', 1).slice(0, 7) : today().slice(0, 7), amount: p.rent, method: 'Überweisung' }); });
  on('[data-receipt]', e => rentReceipt(e.currentTarget.dataset.receipt)); on('[data-petcard]', e => petCard(e.currentTarget.dataset.petcard));
  on('#pyear', e => { V.propYear = e.currentTarget.value; render(); }); on('#pyCsv', () => { const y = $('#pyear').value; download(`nexus-rental-${y}.csv`, propYearCsv(y), 'text/csv'); });
  on('[data-drift]', e => { const c = S.data.contracts.find(x => x.id === e.currentTarget.dataset.drift), w = contractWatch().find(x => x.id === c.id); if (w) { c.cost = w.to; save(); render(); toast('Gespeichert'); } });
  on('[data-recadd]', e => { const r = findRecurring()[+e.currentTarget.dataset.recadd]; editRow('contracts', null, { name: r.name, provider: r.name, cost: r.cost, interval: r.interval, start: r.last, term: r.interval === 'jährlich' ? 12 : 1, renew: r.interval === 'jährlich' ? 12 : 1 }); }); // Kündigungsfrist bewusst leer: steht nicht im Kontoauszug
  on('#notifyOn', async () => { if (!('Notification' in window)) return toast('Dieser Browser kann keine Benachrichtigungen'); const r = await Notification.requestPermission(); toast(r === 'granted' ? 'Erinnerungen aktiv' : 'Nicht erlaubt'); S.lastNotify = ''; notifyDue(); });
  on('#loadDemo', loadDemo); on('#dcHide', () => { S.settings.noDc = true; save(); render(); }); on('#clearDemo', () => confirm('Alle Beispieldaten löschen?') && clearDemo());
  on('#runAuto', () => toast(runRules() + ' neue Aufgaben') || render()); on('#rrun', () => { toast(runRules() + ' neue Aufgaben'); render(); });
  on('[data-extract]', e => { const d = S.data.docs.find(x => x.id === e.currentTarget.dataset.extract); const x = extractContract(d.text || ''); if (!Object.keys(x).length) return toast('Keine Vertragsdaten im Text gefunden'); editRow('contracts', null, { name: d.title, ...x }); });
  on('#fromText', () => { modal(`<h3>Vertrag aus Text erkennen</h3><textarea id="ct" rows="8" placeholder="Vertragstext einfügen, z. B.: Vertragsbeginn 01.03.2026, Mindestlaufzeit 24 Monate, monatlich 39,99 €, Kündigungsfrist 3 Monate …"></textarea><div class="toolbar" style="margin-top:10px"><button class="btn primary" id="ctgo">Erkennen</button><button class="btn" onclick="closeModal()">Abbrechen</button></div>`); $('#ctgo').onclick = () => { const x = extractContract($('#ct').value); const txt = $('#ct').value; if (!Object.keys(x).length) return toast('Nichts erkannt – Felder bitte von Hand ausfüllen'); S.data.docs.push({ id: uid(), title: 'Vertrag ' + (x.provider || ''), type: 'Vertrag', date: today(), text: txt }); save(); editRow('contracts', null, { name: x.provider ? 'Vertrag ' + x.provider : 'Neuer Vertrag', ...x }); }; });
  on('[data-pack]', e => { const t = S.data.trips.find(x => x.id === e.currentTarget.dataset.pack); t.packing = packList(t); save(); editRow('trips', t.id); });
  on('[data-newinv]', e => invEditor(null, e.currentTarget.dataset.newinv)); on('[data-inv]', e => invEditor(e.currentTarget.dataset.inv));
  on('[data-sh]', e => { S.data.shifts[V.shifts.week][e.currentTarget.dataset.sh] = e.currentTarget.value; save(); render(); });
  on('#wprev', () => { V.shifts.week = addDays(V.shifts.week, -7); render(); }); on('#wnext', () => { V.shifts.week = addDays(V.shifts.week, 7); render(); });
  on('#wcopy', () => { const prev = S.data.shifts[addDays(V.shifts.week, -7)] || {}; const cur = S.data.shifts[V.shifts.week] = {}; for (const k in prev) { const id = k.slice(0, -10), d = k.slice(-10); cur[id + addDays(d, 7)] = prev[k]; } save(); render(); });
  on('[data-copyorder]', e => { const s = e.currentTarget.dataset.copyorder; const rs = S.data.stock.filter(r => (r.supplier || 'ohne Lieferant') === s && num(r.qty) <= num(r.reorder)); const li = rs.map(r => `- ${orderQty(r)} × ${tEN(r.name || r.sku || '?')} (${r.sku || ''})`).join('\n'), txt = NX_LANG === 'en' ? `Hello,\n\nwe would like to order:\n${li}\n\nThank you\n${S.user.name}` : `Guten Tag,\n\nwir bestellen:\n${li}\n\nVielen Dank\n${S.user.name}`; navigator.clipboard?.writeText(txt); modal(`<h3>Bestelltext</h3><textarea rows="10">${esc(txt)}</textarea><button class="btn" onclick="closeModal()">Schließen</button>`); });
  on('[data-ind]', e => { const b = INDUSTRY[e.currentTarget.dataset.ind]; if (!biz()) return; b.services.forEach(s => { if (!S.data.services.some(x => x.name === s[0])) S.data.services.push({ id: uid(), name: s[0], price: s[1], cost: s[2], unit: s[3] }); }); save(); toast('Leistungen übernommen'); location.hash = '#/services'; });
  on('#inGo', () => { const t = $('#inText').value.trim(); if (!t) return; const { c, result } = processInbox(t); $('#inOut').innerHTML = `<div class="note" style="margin-top:10px">Erkannt: <b>${esc(c.type)}</b>${c.amount ? ' · Betrag ' + eur(c.amount) : ''}${c.dates.length ? ' · Daten ' + c.dates.map(fmtD).join(', ') : ''}${c.email ? ' · ' + esc(c.email) : ''}${c.name ? ' · ' + esc(c.name) : ''}<br>→ ${esc(result)}</div>`; $('#inText').value = ''; });
  on('#inAI', async () => { const t = $('#inText').value.trim(); if (!t) return; $('#inOut').innerHTML = '<p class="muted">KI arbeitet …</p>'; try { const a = await askLLM('Fasse diese geschäftliche Nachricht auf Deutsch in 3 Stichpunkten zusammen und schlage eine kurze, höfliche Antwort vor:\n\n' + t); $('#inOut').innerHTML = `<div class="note" style="margin-top:10px;white-space:pre-wrap">${esc(a)}</div>`; } catch (err) { $('#inOut').innerHTML = `<div class="note">Fehler: ${esc(err.message)}</div>`; } });
  on('#licAdd', () => addLicense($('#licKey').value)); on('[data-licdel]', e => { if (confirm('Lizenz aus diesem Browser entfernen?')) { S.lic.splice(+e.currentTarget.dataset.licdel, 1); save(); render(); } }); on('#trialOn', () => { startTrial(); save(); render(); toast('7-Tage-Test gestartet'); });
  on('#mkExt', () => { try { const m = JSON.parse($('#manifest').value); if (!m.name || !m.fields || typeof m.fields !== 'object') throw new Error('name und fields sind Pflicht'); const f = {}; for (const [k, v] of Object.entries(m.fields)) { if (!/^[a-z][a-z0-9_]{0,30}$/.test(k) || k === 'id') throw new Error('Ungültiger Feldname: ' + k); const [lab, ty = 'text'] = Array.isArray(v) ? v : [String(v)]; f[k] = [String(lab), typeof ty === 'object' ? sel(...(ty.options || []).map(String)) : ['text', 'number', 'date', 'textarea', 'checkbox'].includes(ty) ? ty : 'text']; } const key = 'x_' + m.name.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 30); S.custom[key] = { area: m.area === 'BUSINESS' ? 'CUSTOM' : 'CUSTOM', t: String(m.name), f, dev: m.developer || '' }; S.data[key] ||= []; save(); toast('Erweiterung installiert'); location.hash = '#/' + key; } catch (err) { toast('Fehler: ' + err.message); } });
  const lupd = () => { if (!$('#lout')) return; const base = location.href.replace(/app\/.*$/, 'index.html'); $('#lout').value = `${base}?ref=${encodeURIComponent($('#lp').value || '')}&utm_source=partner&utm_campaign=${encodeURIComponent($('#lc').value)}`; };
  if ($('#lp')) { lupd(); $('#lp').onchange = lupd; $('#lc').oninput = lupd; }
  on('#shareCopy', () => { navigator.clipboard?.writeText($('#shareUrl').value); toast('Kopiert'); });
  on('#lcopy', () => { navigator.clipboard?.writeText($('#lout').value); toast('Kopiert'); });
  on('#bsave', () => { S.brand = { name: $('#bn').value || 'NEXUS', sub: $('#bs').value, accent: $('#ba').value }; save(); render(); toast('Marke übernommen'); });
  on('#breset', () => { S.brand = { name: 'NEXUS', sub: 'One platform.', accent: '#7c9cff' }; save(); render(); });
  on('[data-ron]', e => { S.rules.find(x => x.id === e.currentTarget.dataset.ron).on = e.currentTarget.checked; save(); });
  on('[data-rdays]', e => { S.rules.find(x => x.id === e.currentTarget.dataset.rdays).days = num(e.currentTarget.value); save(); });
  on('[data-rdel]', e => { S.rules = S.rules.filter(x => x.id !== e.currentTarget.dataset.rdel); save(); render(); });
  on('#radd', () => { S.rules.push({ id: 'r' + uid(), trigger: $('#rnew').value, days: 14, on: true }); save(); render(); });
  on('[data-agent]', e => { const a = S.agents.find(x => x.id === e.currentTarget.dataset.agent); let n = runRules(a.rules); if (a.packing && has('travel')) S.data.trips.filter(t => !t.packing && daysUntil(t.from) >= 0 && daysUntil(t.from) <= 14).forEach(t => { t.packing = packList(t); n++; }); if (a.inbox) { const open = S.data.orders.filter(o => o.status === 'Anfrage' && !S.data.tasks.some(t => t.title === `Angebot schreiben für ${o.customer}` && !t.done)); open.forEach(o => { S.data.tasks.push({ id: uid(), title: `Angebot schreiben für ${o.customer}`, due: addDays(today(), 2), done: false, source: a.name }); n++; }); } save(); $('#agOut').innerHTML = `<div class="note">${esc(a.name)}: ${n} neue Aufgaben oder Einträge.</div>`; menu(); });
  on('[data-agentai]', async e => { const a = S.agents.find(x => x.id === e.currentTarget.dataset.agentai); $('#agOut').innerHTML = '<p class="muted">KI arbeitet …</p>'; const ctx = { offeneAufgaben: S.data.tasks.filter(t => !t.done).map(t => [t.title, t.due]), vertraege: S.data.contracts.map(c => [c.name, c.cost, c.interval, contractDates(c).deadline]), offeneRechnungen: S.data.invoices.filter(i => i.status === 'offen').map(i => [i.no, i.customer, invTotal(i).gross, i.due]) }; try { const ans = await askLLM(`Du bist der "${a.name}" in einer Organisations-App. Ziel: ${a.goal}\nDaten (JSON): ${JSON.stringify(ctx).slice(0, 6000)}\nGib auf Deutsch maximal 5 konkrete nächste Schritte mit Begründung.`); $('#agOut').innerHTML = `<div class="note" style="white-space:pre-wrap">${esc(ans)}</div>`; } catch (err) { $('#agOut').innerHTML = `<div class="note">Fehler: ${esc(err.message)}</div>`; } });
  on('#agadd', () => { const n = $('#agn').value.trim(); if (!n) return toast('Name fehlt'); S.agents.push({ id: 'a' + uid(), name: n, goal: $('#agg').value, rules: [...$('#agr').selectedOptions].map(o => o.value), llm: false }); save(); render(); });
  on('#usave', () => { S.user = { name: $('#un').value, email: $('#ue').value }; save(); render(); toast('Gespeichert'); });
  on('#ssave', () => { S.settings.cur = $('#scur').value; CUR = S.settings.cur; window.NXSYM = CURS[CUR]; S.settings.minMargin = num($('#smm').value); S.settings.tenderKw = $('#stkw').value; S.settings.footer = $('#sfoot').checked; S.settings.apiKey = $('#skey').value.trim(); S.settings.model = $('#smod').value.trim() || 'claude-haiku-5-5'; save(); toast('Gespeichert'); render(); });
  on('#exp', () => { S.lastBackup = today(); save(); const s = JSON.parse(JSON.stringify(S)); s.settings.apiKey = ''; download('nexus-backup-' + today() + '.json', JSON.stringify(s, null, 1), 'application/json'); });
  on('#merge', e => { const f = e.currentTarget.files[0]; if (!f) return; f.text().then(t => { let s; try { s = JSON.parse(t); } catch (_) { } if (!s || s.v !== 1 || !s.data) return toast('Keine NEXUS-Sicherung'); toast(mergeBackup(s) + ' Einträge hinzugefügt'); render(); }); });
  on('#imp', e => { const f = e.currentTarget.files[0]; if (!f) return; f.text().then(t => { let s; try { s = JSON.parse(t); } catch (_) { } if (!s || s.v !== 1 || !s.data) return toast('Keine NEXUS-Sicherung'); const ok = importBackup(s); render(); if (ok) { toast('Importiert', 1); const u = document.createElement('button'); u.className = 'btn sm'; u.id = 'undoImp'; u.textContent = 'Import rückgängig'; u.onclick = () => { $('#toast').hidden = true; toast.lock = 0; undoImport(); }; $('#toast').append(' ', u); } }); });
  on('#wipe', () => { if (confirm('Wirklich ALLE Daten in diesem Browser löschen?')) { localStorage.removeItem(LS); const t = S.trialAt; S = blank(); S.trialAt = t; render(); } });
  on('#share', () => { const open = S.data.tasks.filter(t => !t.done); const html = `<!DOCTYPE html><meta charset="utf-8"><title>${esc(S.brand.name)} Bericht</title><body style="font-family:system-ui;max-width:700px;margin:40px auto"><h1>Übersicht ${fmtD(today())}</h1><h2>Offene Aufgaben (${open.length})</h2><ul>${open.map(t => `<li>${esc(t.title)} ${t.due ? '– ' + fmtD(t.due) : ''}</li>`).join('')}</ul><h2>Fixkosten</h2><p>${eur(S.data.contracts.reduce((a, r) => a + yearCost(r), 0))} pro Jahr</p>${S.settings.footer ? `<p style="color:#888;font-size:12px">Erstellt mit ${esc(S.brand.name)}</p>` : ''}</body>`; download('bericht-' + today() + '.html', html, 'text/html'); });
}
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
$('#palBtn').addEventListener('click', () => palette());
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); } });
$('#search').addEventListener('input', () => { const r = route(); if (modDef(r)) { $('#view').innerHTML = listView(r); bind(); } });
window.addEventListener('hashchange', () => { keyFromLink(); closeModal(); document.body.classList.remove('menu-open'); $('#burger').setAttribute('aria-expanded', 'false'); render(); });
$('#burger').addEventListener('click', () => $('#burger').setAttribute('aria-expanded', document.body.classList.toggle('menu-open')));
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeModal(); else if (document.body.classList.contains('menu-open')) $('#burger').click(); } });
// Reparatur: ältere englische Oberfläche speicherte übersetzte Auswahlwerte („open“ statt „offen“).
function fixEnValues() {
  const D = window.NX_EN || {}, back = (v, opts) => opts.includes(v) ? v : opts.find(o => D[o] === v);
  let n = 0; const fix = (r, k, opts) => { const b = back(r[k], opts); if (r[k] && b && b !== r[k]) { r[k] = b; n++; } };
  for (const k of Object.keys(S.data)) { const d = modDef(k); if (!d || !Array.isArray(S.data[k])) continue; for (const [f, [, t]] of Object.entries(d.f)) if (t && t.type === 'select') S.data[k].forEach(r => fix(r, f, t.options)); }
  S.data.invoices.forEach(i => fix(i, 'status', ['offen', 'angenommen', 'abgelehnt', 'bezahlt', 'storniert']));
  if (n) save(); return n;
}
if (BROKEN != null) brokenNotice();
keyFromLink(); fixEnValues(); portfolioSync(true); const recMade = runRecurring(); runRules(); render(); notifyDue(); if ((S.lic || []).length) { const n0 = S.lic.length; recheckLicenses().then(() => { if (S.lic.length < n0) toast('Lizenz entfernt: Der Kauf wurde erstattet oder der Schlüssel ist nicht mehr gültig.'); render(); }).catch(() => { }); } if (recMade) toast(recMade + ' wiederkehrende Rechnungen erstellt');
if (navigator.storage?.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => { });
window.NEXUS = { S: () => S, contractWatch, yearCost, projectProfit, nextNo, taxDefault, invCsv, agingBuckets, httpsUrl, ent, addLicense, checkKey, recheckLicenses, SHOP, TIERS, BUNDLES, EXT, bizFor, trialLeft, csvMap, csvImportRows, csvExport, dupInvoice, runRecurring, portfolioCheck, portfolioFilter, portfolioCsv, PDEMO, fixEnValues, mergeBackup, dunMail, monthTotals, moveOrder, searchAll, palette, applyProfile, PROFILES, budgetStatus, findRecurring, txHints, payee, deadlines, toIcs, parseCSV, deNum, anyDate, detectCols, findHeader, catGuess, importTx, flightComp, skillPlan, oppScore, tenderFit, tenderToOpp, supplyPlan, revenuePlan, runRules, extractContract, classify, contractDates, invTotal, packList, loadDemo, clearDemo, margin, rentState, propYear, propYearCsv, rentReceipt, timeStop, billTime, unbilled, defRate, balance, paidSum, fitLogo, logoOk };
