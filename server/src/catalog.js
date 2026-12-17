// Empfohlener Grundvorrat nach dem Österreichischen Zivilschutzverband (ZSV)
// "Bevorratung" – Mengen pro erwachsener Person für 14 Tage (ca. 2.000 kcal/Tag).
// Ergänzt um oesterreich.gv.at (Wasser 2,5 l pro Person und Tag, Bargeld, Licht, Radio)
// und die Checklisten der Landes-Zivilschutzverbände (Hausapotheke, Energie, Dokumente).
//
// scope:
//   "person"    – Menge pro Person für 14 Tage, wird mit Personen und Tagen skaliert
//   "personFix" – Menge pro Person, unabhängig von der Dauer (z. B. Zahnbürste)
//   "household" – Menge pro Haushalt, unabhängig von Personen und Dauer
// amount: null = reiner Checklisten-Punkt ("nach Bedarf")
// kcal: Energie pro Einheit (Richtwerte), für die Berechnung "Nahrung reicht für X Tage"
// shelfMonths: typische Haltbarkeit, Vorschlag für MHD und Rotation

export const SOURCES = [
  {
    id: 'zsv',
    name: 'Österreichischer Zivilschutzverband – Broschüre „Bevorratung“ (Vorrat für 14 Tage pro Person)',
    url: 'https://www.zivilschutz.at',
  },
  {
    id: 'oegv',
    name: 'oesterreich.gv.at – Verhalten bei Blackout (10–14 Tage Vorrat, 2,5 l Wasser pro Person/Tag)',
    url: 'https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/1/Seite.29500329',
  },
  {
    id: 'lzsv',
    name: 'Landes-Zivilschutzverbände (z. B. Steiermark, Tirol) – Checklisten Hausapotheke, Energie, Dokumente',
    url: 'https://www.zivilschutz.steiermark.at',
  },
  {
    id: 'extra',
    name: 'Ergänzung dieser App (nicht Teil der offiziellen Listen)',
    url: '',
  },
];

export const CATEGORIES = [
  { id: 'wasser', name: 'Wasser & Getränke', icon: '💧' },
  { id: 'getreide', name: 'Getreide & Brot', icon: '🌾' },
  { id: 'milch', name: 'Milchprodukte', icon: '🥛' },
  { id: 'fleisch', name: 'Fleisch & Fisch', icon: '🥫' },
  { id: 'gemuese', name: 'Gemüse, Obst & Hülsenfrüchte', icon: '🥕' },
  { id: 'fette', name: 'Öle & Fette', icon: '🫒' },
  { id: 'sonstiges', name: 'Sonstige Lebensmittel', icon: '🍯' },
  { id: 'hygiene', name: 'Hygiene', icon: '🧻' },
  { id: 'medizin', name: 'Hausapotheke', icon: '🩹' },
  { id: 'energie', name: 'Licht, Energie & Kochen', icon: '🔦' },
  { id: 'dokumente', name: 'Dokumente & Bargeld', icon: '📁' },
  { id: 'eigene', name: 'Eigene Artikel', icon: '📦' },
];

const f = (key, category, name, unit, amount, opts = {}) => ({
  key,
  category,
  name,
  unit,
  amount,
  scope: opts.scope ?? 'person',
  kcal: opts.kcal ?? 0,
  shelfMonths: opts.shelfMonths ?? null,
  note: opts.note ?? '',
  source: opts.source ?? 'zsv',
  essential: opts.essential ?? false,
});

export const CATALOG = [
  // Wasser & Getränke
  f('wasser', 'wasser', 'Trinkwasser / Mineralwasser', 'l', 35, {
    shelfMonths: 24,
    essential: true,
    source: 'oegv',
    note: '2,5 l pro Person und Tag zum Trinken und Kochen. Der ZSV nennt mindestens 14 l Mineralwasser + 7 l Saft für 14 Tage.',
  }),
  f('saft', 'wasser', 'Frucht- und Gemüsesäfte', 'l', 7, { kcal: 450, shelfMonths: 12 }),
  f('wasseraufbereitung', 'wasser', 'Wasserentkeimungstabletten (z. B. Micropur)', 'Pkg', 1, {
    scope: 'household',
    shelfMonths: 60,
    source: 'lzsv',
    note: 'Eine Packung reicht für ca. 100 l.',
  }),

  // Getreide & Brot
  f('mehl', 'getreide', 'Mehl / Grieß', 'kg', 1, { kcal: 3500, shelfMonths: 12, essential: true }),
  f('reis', 'getreide', 'Reis', 'kg', 0.5, { kcal: 3500, shelfMonths: 24, essential: true }),
  f('haferflocken', 'getreide', 'Haferflocken', 'kg', 0.5, { kcal: 3700, shelfMonths: 12 }),
  f('teigwaren', 'getreide', 'Teigwaren', 'kg', 0.5, { kcal: 3600, shelfMonths: 24, essential: true }),
  f('brot', 'getreide', 'Brot (vakuumverpackt)', 'kg', 1, { kcal: 2400, shelfMonths: 6 }),
  f('knaeckebrot', 'getreide', 'Knäckebrot', 'kg', 0.5, { kcal: 3500, shelfMonths: 12 }),
  f('zwieback', 'getreide', 'Zwieback', 'kg', 0.5, { kcal: 4000, shelfMonths: 12 }),
  f('trockenhefe', 'getreide', 'Trockenhefe', 'Pkg', 1, { shelfMonths: 12 }),

  // Milchprodukte
  f('haltbarmilch', 'milch', 'Haltbarmilch (H-Milch)', 'l', 2, { kcal: 640, shelfMonths: 6 }),
  f('milchpulver', 'milch', 'Milchpulver', 'kg', 0.5, { kcal: 4900, shelfMonths: 18 }),
  f('streichkaese', 'milch', 'Streichkäse', 'kg', 0.5, { kcal: 2500, shelfMonths: 6 }),
  f('hartkaese', 'milch', 'Hartkäse', 'kg', 0.5, { kcal: 4000, shelfMonths: 6 }),
  f('joghurt', 'milch', 'Joghurt', 'kg', 0.5, { kcal: 700, shelfMonths: 1 }),
  f('topfen', 'milch', 'Topfen', 'kg', 0.25, { kcal: 1000, shelfMonths: 1 }),

  // Fleisch & Fisch
  f('cornedbeef', 'fleisch', 'Corned Beef / Fleischkonserven', 'kg', 0.5, { kcal: 2000, shelfMonths: 36 }),
  f('speck', 'fleisch', 'Geräuchertes / Speck', 'kg', 0.5, { kcal: 3500, shelfMonths: 3 }),
  f('dauerwurst', 'fleisch', 'Dauerwurst', 'kg', 0.25, { kcal: 4500, shelfMonths: 3 }),
  f('fischkonserven', 'fleisch', 'Fischkonserven', 'kg', 0.25, { kcal: 2000, shelfMonths: 36 }),

  // Gemüse, Obst & Hülsenfrüchte
  f('kartoffeln', 'gemuese', 'Kartoffeln', 'kg', 1, { kcal: 750, shelfMonths: 3 }),
  f('kartoffelpueree', 'gemuese', 'Kartoffelpüree (Pulver)', 'Pkg', 1, { kcal: 1000, shelfMonths: 12 }),
  f('gemuesekonserven', 'gemuese', 'Gemüsekonserven', 'kg', 1.5, { kcal: 300, shelfMonths: 36, essential: true }),
  f('tomatensauce', 'gemuese', 'Tomatensauce / passierte Tomaten', 'kg', 0.5, {
    kcal: 350,
    shelfMonths: 24,
    source: 'extra',
    note: 'Ergänzung, nicht Teil der offiziellen ZSV-Liste – passt zu Nudeln und Reis.',
  }),
  f('huelsenfruechte', 'gemuese', 'Hülsenfrüchte (getrocknet oder Dose)', 'kg', 0.5, { kcal: 3300, shelfMonths: 24 }),
  f('salate', 'gemuese', 'Salate im Glas', 'kg', 1, { kcal: 200, shelfMonths: 24 }),
  f('obstkonserven', 'gemuese', 'Obstkonserven', 'kg', 1, { kcal: 700, shelfMonths: 24 }),
  f('trockenfruechte', 'gemuese', 'Trockenfrüchte', 'kg', 0.5, { kcal: 2800, shelfMonths: 12 }),
  f('nuesse', 'gemuese', 'Nüsse', 'kg', 0.25, { kcal: 6000, shelfMonths: 12 }),

  // Öle & Fette
  f('speiseoel', 'fette', 'Speiseöl', 'l', 0.5, { kcal: 8200, shelfMonths: 12 }),
  f('butter', 'fette', 'Butter / Margarine (oder Butterschmalz)', 'kg', 0.25, { kcal: 7400, shelfMonths: 3 }),

  // Sonstige Lebensmittel
  f('zucker', 'sonstiges', 'Zucker', 'kg', 1, { kcal: 4000, shelfMonths: 60 }),
  f('eier', 'sonstiges', 'Eier', 'Stk', 10, { kcal: 80, shelfMonths: 1 }),
  f('marmelade', 'sonstiges', 'Marmelade / Honig', 'kg', 0.5, { kcal: 2800, shelfMonths: 24 }),
  f('tee', 'sonstiges', 'Tee / Kaffee / Kakao', 'kg', 0.5, { shelfMonths: 24 }),
  f('aufstriche', 'sonstiges', 'Brotaufstriche', 'kg', 0.5, { kcal: 3000, shelfMonths: 12 }),
  f('suppen', 'sonstiges', 'Suppen (Dose / Packung)', 'kg', 1, { kcal: 500, shelfMonths: 24 }),
  f('semmelwuerfel', 'sonstiges', 'Semmelwürfel', 'Pkg', 1, { kcal: 950, shelfMonths: 6 }),
  f('essig', 'sonstiges', 'Essig', 'l', 0.25, { shelfMonths: 60 }),
  f('salz', 'sonstiges', 'Salz & Gewürze', 'Pkg', null, { scope: 'household', note: 'Nach Bedarf.' }),
  f('sondernahrung', 'sonstiges', 'Diät-, Baby- und Tiernahrung', 'Pkg', null, {
    scope: 'household',
    note: 'Nach Bedarf – an Babys, Diabetiker und Haustiere denken.',
  }),
  f('notration', 'sonstiges', 'Notverpflegung (z. B. BP-5 / NRG-5)', 'Pkg', null, {
    scope: 'household',
    kcal: 2300,
    shelfMonths: 60,
    source: 'lzsv',
    note: 'Optional. Eine Packung deckt etwa einen Tagesbedarf.',
  }),

  // Hygiene
  f('klopapier', 'hygiene', 'Toilettenpapier', 'Rollen', 10, { shelfMonths: null }),
  f('seife', 'hygiene', 'Seife', 'Stk', 2, {}),
  f('zahnpasta', 'hygiene', 'Zahnpasta', 'Stk', 1, { scope: 'personFix', shelfMonths: 36 }),
  f('zahnbuerste', 'hygiene', 'Zahnbürste', 'Stk', 1, { scope: 'personFix' }),
  f('damenhygiene', 'hygiene', 'Damenhygiene', 'Pkg', null, { scope: 'household', note: 'Nach Bedarf, ca. 1 Packung pro Person.' }),
  f('reinigungsmittel', 'hygiene', 'Reinigungsmittel', 'Stk', 1, { scope: 'household' }),
  f('muellsaecke', 'hygiene', 'Müllsäcke (verschließbar)', 'Pkg', 1, { scope: 'household' }),
  f('handschuhe', 'hygiene', 'Einweghandschuhe', 'Pkg', 1, { scope: 'household', source: 'lzsv' }),
  f('einweggeschirr', 'hygiene', 'Einweggeschirr & -besteck', 'Pkg', 1, { scope: 'household', source: 'lzsv' }),

  // Hausapotheke
  f('medikamente', 'medizin', 'Persönliche Medikamente (Vorrat für 1 Monat)', 'Pkg', null, {
    scope: 'household',
    essential: true,
    note: 'Dauermedikation für mindestens einen Monat.',
  }),
  f('erstehilfe', 'medizin', 'Erste-Hilfe-Set / Verbandmaterial', 'Stk', 1, { scope: 'household', shelfMonths: 60, source: 'lzsv' }),
  f('schmerzmittel', 'medizin', 'Schmerz- und Fiebermittel', 'Pkg', 1, { scope: 'household', shelfMonths: 36, source: 'lzsv' }),
  f('durchfall', 'medizin', 'Mittel gegen Durchfall & Elektrolyte', 'Pkg', 1, { scope: 'household', shelfMonths: 36, source: 'lzsv' }),
  f('desinfektion', 'medizin', 'Haut- und Wunddesinfektion', 'Stk', 1, { scope: 'household', shelfMonths: 36, source: 'lzsv' }),
  f('thermometer', 'medizin', 'Fieberthermometer & Pinzette', 'Stk', 1, { scope: 'household', source: 'lzsv' }),

  // Licht, Energie & Kochen
  f('taschenlampe', 'energie', 'Taschenlampe / Kurbellampe', 'Stk', 1, { scope: 'personFix', source: 'oegv' }),
  f('batterien', 'energie', 'Reservebatterien', 'Stk', 8, { scope: 'household', shelfMonths: 60, source: 'oegv' }),
  f('radio', 'energie', 'Kurbel- oder Batterieradio (Ö3/ORF-Krisenfunk)', 'Stk', 1, { scope: 'household', essential: true, source: 'oegv' }),
  f('kerzen', 'energie', 'Kerzen & Feuerzeug / Zünder', 'Pkg', 1, { scope: 'household', source: 'oegv' }),
  f('kocher', 'energie', 'Notkochstelle (Camping-/Gaskocher)', 'Stk', 1, {
    scope: 'household',
    essential: true,
    source: 'oegv',
    note: 'Nie in Innenräumen ohne Freigabe des Herstellers verwenden – Kohlenmonoxid!',
  }),
  f('brennstoff', 'energie', 'Brennstoff (Gaskartuschen / Brennpaste)', 'Stk', 4, { scope: 'household', shelfMonths: 60 }),
  f('powerbank', 'energie', 'Powerbank / Solarladegerät', 'Stk', 1, { scope: 'household' }),
  f('decken', 'energie', 'Warme Decken / Schlafsäcke', 'Stk', 1, { scope: 'personFix', source: 'oegv' }),

  // Dokumente & Bargeld
  f('bargeld', 'dokumente', 'Bargeld in kleinen Scheinen', '€', 100, {
    scope: 'personFix',
    source: 'oegv',
    note: 'Etwa der doppelte Wocheneinkauf, bis zu 100 € pro Person.',
  }),
  f('dokumentenmappe', 'dokumente', 'Dokumentenmappe (wasserdicht)', 'Stk', 1, { scope: 'household', source: 'lzsv' }),
  f('notfallnummern', 'dokumente', 'Liste mit Notrufnummern & Kontakten', 'Stk', 1, { scope: 'household', source: 'lzsv' }),
];

export const CATALOG_BY_KEY = Object.fromEntries(CATALOG.map((c) => [c.key, c]));

// Kinder zählen bei Lebensmitteln und Wasser anteilig
export const CHILD_FACTOR = 0.6;

export function effectivePersons(settings) {
  return Math.max(0, Number(settings.adults) || 0) + CHILD_FACTOR * Math.max(0, Number(settings.children) || 0);
}

export function headcount(settings) {
  return Math.max(0, Number(settings.adults) || 0) + Math.max(0, Number(settings.children) || 0);
}

/** Benötigte Menge eines Katalogartikels für den Haushalt. null = nach Bedarf */
export function requiredAmount(entry, settings) {
  if (entry.amount === null || entry.amount === undefined) return null;
  const days = Math.max(1, Number(settings.days) || 14);
  let need;
  if (entry.scope === 'household') need = entry.amount;
  else if (entry.scope === 'personFix') need = entry.amount * headcount(settings);
  else need = (entry.amount * effectivePersons(settings) * days) / 14;
  if (entry.unit === 'Stk' || entry.unit === 'Pkg' || entry.unit === 'Rollen' || entry.unit === '€') return Math.ceil(need);
  return Math.round(need * 100) / 100;
}
