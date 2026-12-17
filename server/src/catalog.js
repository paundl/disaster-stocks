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
//
// Regel dieser App: Lebensmittel im Vorrat halten mindestens 6 Monate und brauchen keinen
// Kühlschrank (im Blackout fällt er aus). Joghurt, Topfen, Eier, Butter, Käse, Speck, Dauerwurst
// und frische Kartoffeln und Zwiebeln aus der ZSV-Liste sind deshalb durch haltbare Alternativen
// ersetzt. Was frischer ist, hat man zuhause – oder eben nicht.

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
    id: 'kompakt',
    name: 'Kompaktliste dieser App – pragmatisch nach gängigen Prepping-Grundsätzen (Wasser, essfertige Kalorien, Eiweiß aus Hülsenfrüchten, Kochen, Licht, Info)',
    url: '',
  },
  {
    id: 'extra',
    name: 'Ergänzung dieser App (nicht Teil der offiziellen Listen)',
    url: '',
  },
];

// suggestions: konkrete Einkaufsideen, die ohne Strom und mit wenig oder ganz ohne Hitze funktionieren
export const CATEGORIES = [
  {
    id: 'wasser',
    name: 'Wasser & Getränke',
    icon: '💧',
    suggestions: ['Mineralwasser still (1,5-l-Flaschen, leicht zu tragen)', 'Orangen- oder Multivitaminsaft im Tetrapak (Vitamin C)', 'Instant-Eistee- oder Iso-Pulver (in kaltem Wasser löslich)', 'Wasserkanister 10–20 l mit Hahn zum Selbstbefüllen'],
  },
  {
    id: 'getreide',
    name: 'Getreide & Brot',
    icon: '🌾',
    suggestions: ['Knäckebrot und Zwieback (essfertig)', 'Haferflocken (kalt einweichen statt kochen)', 'Couscous oder Bulgur (nur mit heißem Wasser übergießen)', 'Schnellkoch-Nudeln (3 Minuten statt 12) und Instant-Reis', 'Vollkornbrot in der Dose oder vakuumverpackt'],
  },
  {
    id: 'milch',
    name: 'Milchprodukte',
    icon: '🥛',
    suggestions: ['Magermilchpulver (kalt anrührbar, hält länger als Vollmilchpulver)', 'Magermilchpulver mit wenig Wasser dick angerührt als Topfen-Ersatz', 'H-Milch in kleinen Packungen (schnell aufgebraucht)', 'Volleipulver statt Eier (1 Teil Pulver, 3 Teile Wasser)'],
  },
  {
    id: 'fleisch',
    name: 'Fleisch, Fisch & Eiweiß',
    icon: '🥫',
    suggestions: ['Thunfisch in Öl (Dose) – essfertig, viel Eiweiß', 'Sardinen mit Gräten (liefern Calcium, Ersatz für Käse), Makrelen, Hering in Tomatensauce', 'Corned Beef oder Hühnerfleisch in der Dose (wenig, Eiweiß kommt aus Hülsenfrüchten)', 'Hummus oder Bohnenaufstrich im Glas', 'Erdnussbutter (sehr eiweiß- und kalorienreich)'],
  },
  {
    id: 'gemuese',
    name: 'Gemüse, Obst & Hülsenfrüchte',
    icon: '🥕',
    suggestions: ['Bohnen, Kichererbsen, Linsen aus Dose oder Glas – vorgekocht, kalt essbar (getrocknete brauchen 1–2 h Kochzeit!)', 'Rote Linsen getrocknet – gar in 10–15 Minuten, ideal für Suppe und Dal', 'Mais, Erbsen, Rote Rüben, Essiggurken, Sauerkraut im Glas', 'Kartoffeln im Glas (vorgekocht)', 'Röstzwiebeln, Zwiebel- und Knoblauchgranulat', 'Pfirsiche, Mandarinen, Apfelmus in Dose oder Glas', 'Nüsse, Studentenfutter, Trockenobst'],
  },
  {
    id: 'fette',
    name: 'Öle & Fette',
    icon: '🫒',
    suggestions: ['Raps- oder Olivenöl in kleinen Flaschen', 'Butterschmalz oder Ghee im Glas (ungekühlt monatelang haltbar)', 'Kokosfett'],
  },
  {
    id: 'sonstiges',
    name: 'Sonstige Lebensmittel',
    icon: '🍯',
    suggestions: ['Fertiggerichte in der Dose (Eintopf, Ravioli, Gulasch) – zur Not kalt essbar', 'Instant-Suppen und Kartoffelpüree-Pulver (nur heißes Wasser)', 'Essig, Salz, Pfeffer, Senf, Ketchup, Suppenwürfel', 'Honig, Marmelade, Schokolade, Müsliriegel', 'Lösliches Kaffeepulver und Teebeutel'],
  },
  { id: 'hygiene', name: 'Hygiene', icon: '🧻', suggestions: ['Feuchttücher und Desinfektionsgel (Hände waschen ohne fließendes Wasser)', 'Müllsäcke für eine Not-Toilette', 'Katzenstreu oder Sägespäne als Bindemittel für die Not-Toilette'] },
  { id: 'medizin', name: 'Hausapotheke', icon: '🩹', suggestions: ['Elektrolyt-Pulver', 'Rezeptpflichtige Dauermedikamente für 1 Monat (mit Ärztin oder Arzt besprechen)'] },
  {
    id: 'energie',
    name: 'Licht, Energie & Kochen',
    icon: '🔦',
    suggestions: ['Gaskocher mit Schraubkartuschen (Butan/Propan-Mix, auch bei Kälte)', 'Fondue-Brenner mit Brennpaste als Notkochstelle', 'Stirnlampe und LED-Laterne', 'Kurbelradio mit USB-Ladefunktion', 'Thermoskanne – einmal Wasser kochen, den ganzen Tag heißes Wasser'],
  },
  { id: 'dokumente', name: 'Dokumente & Bargeld', icon: '📁', suggestions: ['Kopien von Ausweisen, Versicherungen, Befunden in wasserdichter Mappe', 'USB-Stick mit Scans (verschlüsselt)'] },
  { id: 'eigene', name: 'Eigene Artikel', icon: '📦', suggestions: [] },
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
  maintenanceMonths: opts.maintenanceMonths ?? null,
  maintenanceText: opts.maintenanceText ?? '',
});

export const CATALOG = [
  // Wasser & Getränke
  f('wasser', 'wasser', 'Trinkwasser / Mineralwasser', 'l', 35, {
    shelfMonths: 24,
    essential: true,
    source: 'oegv',
    note: '2,5 l pro Person und Tag zum Trinken und Kochen. Der ZSV nennt mindestens 14 l Mineralwasser + 7 l Saft für 14 Tage.',
  }),
  f('saft', 'wasser', 'Frucht- und Gemüsesäfte', 'l', 7, {
    kcal: 450,
    shelfMonths: 12,
    note: 'Tipp: Orangen- oder Multivitaminsaft – eine der wenigen haltbaren Vitamin-C-Quellen im Vorrat.',
  }),
  f('wasseraufbereitung', 'wasser', 'Wasserentkeimungstabletten (z. B. Micropur)', 'Pkg', 1, {
    maintenanceMonths: 12,
    maintenanceText: 'Ablaufdatum prüfen, Packung unbeschädigt?',
    scope: 'household',
    shelfMonths: 60,
    source: 'lzsv',
    note: 'Eine Packung reicht für ca. 100 l.',
  }),

  // Getreide & Brot
  f('mehl', 'getreide', 'Mehl / Grieß', 'kg', 1, {
    kcal: 3500,
    shelfMonths: 12,
    essential: true,
    note: 'Weißmehl (W480/W700) hält trocken gelagert weit über das MHD hinaus, Vollkornmehl nur 4–6 Monate.',
  }),
  f('reis', 'getreide', 'Reis', 'kg', 0.5, { kcal: 3500, shelfMonths: 24, essential: true }),
  f('haferflocken', 'getreide', 'Haferflocken', 'kg', 0.5, { kcal: 3700, shelfMonths: 12, note: 'Werden wegen des Fettgehalts nach etwa einem Jahr ranzig – laufend verbrauchen und nachkaufen.' }),
  f('teigwaren', 'getreide', 'Teigwaren', 'kg', 0.5, { kcal: 3600, shelfMonths: 24, essential: true }),
  f('brot', 'getreide', 'Brot (vakuumverpackt)', 'kg', 1, { kcal: 2400, shelfMonths: 6 }),
  f('knaeckebrot', 'getreide', 'Knäckebrot', 'kg', 0.5, { kcal: 3500, shelfMonths: 12 }),
  f('zwieback', 'getreide', 'Zwieback', 'kg', 0.5, { kcal: 4000, shelfMonths: 12 }),
  f('trockenhefe', 'getreide', 'Trockenhefe', 'Pkg', 1, { shelfMonths: 12 }),

  // Milchprodukte
  f('haltbarmilch', 'milch', 'Haltbarmilch (H-Milch)', 'l', 2, { kcal: 640, shelfMonths: 6 }),
  f('milchpulver', 'milch', 'Milchpulver (am besten Magermilchpulver)', 'kg', 1, {
    kcal: 4000,
    shelfMonths: 24,
    note: 'Ersetzt Joghurt, Topfen und Käse: rund 35 g Eiweiß pro 100 g, dazu Calcium. Mit wenig Wasser dick angerührt wie Topfen verwendbar. Magermilchpulver hält länger als Vollmilchpulver.',
  }),
  f('volleipulver', 'milch', 'Volleipulver (Ei-Ersatz)', 'kg', 0.12, {
    kcal: 5900,
    shelfMonths: 60,
    source: 'extra',
    note: 'Ersetzt frische Eier: ca. 12 g Pulver + 3 EL Wasser = 1 Ei, 120 g ≈ 10 Eier. Nur zum Kochen und Backen.',
  }),

  // Fleisch & Fisch
  f('cornedbeef', 'fleisch', 'Corned Beef / Fleischkonserven', 'kg', 0.25, {
    kcal: 2000,
    shelfMonths: 36,
    note: 'Bewusst wenig Fleisch – das Eiweiß kommt vor allem aus Linsen, Bohnen und Kichererbsen.',
  }),
  f('fischkonserven', 'fleisch', 'Fischkonserven', 'kg', 0.5, {
    kcal: 2000,
    shelfMonths: 36,
    note: 'Sardinen mit Gräten liefern Calcium (Ersatz für Käse), Makrele und Hering Omega-3 und Vitamin D.',
  }),

  // Gemüse, Obst & Hülsenfrüchte
  f('kartoffelkonserven', 'gemuese', 'Kartoffeln im Glas oder in der Dose', 'kg', 1, {
    kcal: 650,
    shelfMonths: 24,
    note: 'Ersetzt frische Kartoffeln, die im Keller keimen. Vorgekocht, nur erwärmen oder kalt als Salat.',
  }),
  f('kartoffelpueree', 'gemuese', 'Kartoffelpüree (Pulver)', 'Pkg', 1, { kcal: 1000, shelfMonths: 12 }),
  f('gemuesekonserven', 'gemuese', 'Gemüsekonserven', 'kg', 1.5, {
    kcal: 300,
    shelfMonths: 36,
    essential: true,
    note: 'Aufgussflüssigkeit mitverwenden (Suppe, Sauce) – darin stecken die wasserlöslichen Vitamine. Rote Rüben und Mais verlieren beim Einkochen kaum Vitamin C.',
  }),
  f('tomatensauce', 'gemuese', 'Tomatensauce / passierte Tomaten', 'kg', 0.5, {
    kcal: 350,
    shelfMonths: 24,
    source: 'extra',
    note: 'Ergänzung, nicht Teil der offiziellen ZSV-Liste – passt zu Nudeln und Reis.',
  }),
  f('huelsenfruechte', 'gemuese', 'Bohnen & Kichererbsen (Dose / Glas)', 'kg', 1.5, {
    kcal: 1000,
    shelfMonths: 36,
    essential: true,
    note: 'Haupt-Eiweißquelle des Vorrats. Aus Dose oder Glas kaufen – vorgekocht und kalt essbar. Getrocknete brauchen 1–2 Stunden Kochzeit und viel Brennstoff.',
  }),
  f('linsen', 'gemuese', 'Linsen (Dose / Glas oder rote Linsen getrocknet)', 'kg', 1, {
    kcal: 1000,
    shelfMonths: 24,
    essential: true,
    source: 'extra',
    note: 'Menge als gekochte Linsen gerechnet: 100 g getrocknete ergeben etwa 250 g. Rote Linsen brauchen nur 10–15 Minuten Kochzeit, Linsen aus der Dose sind kalt essbar. Viel Eiweiß, Eisen und Ballaststoffe.',
  }),
  f('zwiebelgranulat', 'gemuese', 'Röstzwiebeln, Zwiebel- & Knoblauchgranulat', 'Pkg', 2, {
    scope: 'household',
    shelfMonths: 24,
    source: 'extra',
    note: 'Ergänzung der App statt frischer Zwiebeln – geben kalten Gerichten wie Bohnensalat Geschmack.',
  }),
  f('salate', 'gemuese', 'Salate im Glas (Sauerkraut, Rote Rüben, Paprika)', 'kg', 1, {
    kcal: 200,
    shelfMonths: 24,
    note: 'Sauerkraut, Rote Rüben und Paprika aus dem Glas liefern Vitamin C, das sonst im Vorrat knapp ist.',
  }),
  f('obstkonserven', 'gemuese', 'Obstkonserven', 'kg', 1, { kcal: 700, shelfMonths: 24 }),
  f('trockenfruechte', 'gemuese', 'Trockenfrüchte', 'kg', 0.5, { kcal: 2800, shelfMonths: 12 }),
  f('nuesse', 'gemuese', 'Nüsse', 'kg', 0.25, { kcal: 6000, shelfMonths: 12, note: 'Ganze Nüsse halten länger als gehackte oder gemahlene. Ranzig oder schimmlig: wegwerfen.' }),

  // Öle & Fette
  f('speiseoel', 'fette', 'Speiseöl', 'l', 0.5, { kcal: 8200, shelfMonths: 12 }),
  f('butterschmalz', 'fette', 'Butterschmalz / Ghee', 'kg', 0.25, {
    kcal: 9000,
    shelfMonths: 9,
    note: 'Ersetzt Butter und Margarine, die gekühlt werden müssen. Hält ungekühlt etwa 9 Monate.',
  }),

  // Sonstige Lebensmittel
  f('zucker', 'sonstiges', 'Zucker', 'kg', 1, { kcal: 4000, shelfMonths: 60 }),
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
    maintenanceMonths: 6,
    maintenanceText: 'Ablaufdaten prüfen, verbrauchte Medikamente nachbesorgen.',
    scope: 'household',
    essential: true,
    note: 'Dauermedikation für mindestens einen Monat.',
  }),
  f('erstehilfe', 'medizin', 'Erste-Hilfe-Set / Verbandmaterial', 'Stk', 1, { scope: 'household', shelfMonths: 60, source: 'lzsv', maintenanceMonths: 12, maintenanceText: 'Vollständigkeit und Ablaufdaten prüfen (Pflaster, Kompressen, Desinfektion).' }),
  f('schmerzmittel', 'medizin', 'Schmerz- und Fiebermittel', 'Pkg', 1, { scope: 'household', shelfMonths: 36, source: 'lzsv' }),
  f('durchfall', 'medizin', 'Mittel gegen Durchfall & Elektrolyte', 'Pkg', 1, { scope: 'household', shelfMonths: 36, source: 'lzsv' }),
  f('desinfektion', 'medizin', 'Haut- und Wunddesinfektion', 'Stk', 1, { scope: 'household', shelfMonths: 36, source: 'lzsv' }),
  f('thermometer', 'medizin', 'Fieberthermometer & Pinzette', 'Stk', 1, { scope: 'household', source: 'lzsv' }),

  // Licht, Energie & Kochen
  f('taschenlampe', 'energie', 'Taschenlampe / Kurbellampe', 'Stk', 1, { scope: 'personFix', source: 'oegv', maintenanceMonths: 6, maintenanceText: 'Einschalten, Kurbel bzw. Akku testen, Batterien tauschen.' }),
  f('batterien', 'energie', 'Reservebatterien', 'Stk', 8, { scope: 'household', shelfMonths: 60, source: 'oegv', maintenanceMonths: 12, maintenanceText: 'Ablaufdatum und Ladezustand prüfen, ausgelaufene entsorgen.' }),
  f('radio', 'energie', 'Kurbel- oder Batterieradio (Ö3/ORF-Krisenfunk)', 'Stk', 1, {
    scope: 'household',
    essential: true,
    source: 'oegv',
    maintenanceMonths: 12,
    maintenanceText: 'Kurbeln bzw. Batterien einlegen, Ö3/Ö1 empfangen? Akku einmal voll laden.',
  }),
  f('kerzen', 'energie', 'Kerzen & Feuerzeug / Zünder', 'Pkg', 1, { scope: 'household', source: 'oegv' }),
  f('kocher', 'energie', 'Notkochstelle (Camping-/Gaskocher)', 'Stk', 1, {
    maintenanceMonths: 12,
    maintenanceText: 'Im Freien Probe kochen, Dichtungen und Zündung prüfen, Kartuschen zählen.',
    scope: 'household',
    essential: true,
    source: 'oegv',
    note: 'Nie in Innenräumen ohne Freigabe des Herstellers verwenden – Kohlenmonoxid!',
  }),
  f('brennstoff', 'energie', 'Brennstoff (Gaskartuschen / Brennpaste)', 'Stk', 4, { scope: 'household', shelfMonths: 60 }),
  f('powerbank', 'energie', 'Powerbank / Solarladegerät', 'Stk', 1, { scope: 'household', maintenanceMonths: 3, maintenanceText: 'Voll aufladen – Akkus entladen sich mit der Zeit.' }),
  f('decken', 'energie', 'Warme Decken / Schlafsäcke', 'Stk', 1, { scope: 'personFix', source: 'oegv' }),

  // Dokumente & Bargeld
  f('bargeld', 'dokumente', 'Bargeld in kleinen Scheinen', '€', 100, {
    maintenanceMonths: 12,
    maintenanceText: 'Betrag kontrollieren – reicht er noch für zwei Wochen Einkauf?',
    scope: 'personFix',
    source: 'oegv',
    note: 'Etwa der doppelte Wocheneinkauf, bis zu 100 € pro Person.',
  }),
  f('dokumentenmappe', 'dokumente', 'Dokumentenmappe (wasserdicht)', 'Stk', 1, { scope: 'household', source: 'lzsv', maintenanceMonths: 12, maintenanceText: 'Kopien aktuell? Neue Ausweise, Polizzen, Befunde ergänzen.' }),
  f('notfallnummern', 'dokumente', 'Liste mit Notrufnummern & Kontakten', 'Stk', 1, { scope: 'household', source: 'lzsv' }),
];

export const CATALOG_BY_KEY = Object.fromEntries(CATALOG.map((c) => [c.key, c]));

// Empfehlungslisten. Beide verweisen auf Artikel aus CATALOG, damit erfasste Vorräte beim Wechsel
// der Liste weiter zählen. Ein Listeneintrag kann Name, Menge, kcal und Hinweis überschreiben;
// covers: weitere Katalogartikel, die auf diesen Eintrag angerechnet werden (z. B. Nudeln auf „Reis und Nudeln“).
const k = (key, over = {}) => ({ key, ...over });

export const LISTS = {
  kompakt: {
    id: 'kompakt',
    name: 'Kompaktliste',
    description: 'Das Wesentliche in rund 25 Einträgen: ungekühlt mindestens 6 Monate haltbar, wenig Fleisch, möglichst kalt essbar.',
    entries: [
      k('wasser', { source: 'kompakt' }),
      k('haferflocken', { amount: 1, source: 'kompakt', note: 'Frühstück: kalt über Nacht eingeweicht.' }),
      k('reis', { name: 'Reis und Nudeln', amount: 1.5, kcal: 3550, covers: ['teigwaren'], source: 'kompakt' }),
      k('knaeckebrot', { name: 'Knäckebrot oder Zwieback', amount: 1, kcal: 3700, covers: ['zwieback', 'brot'], source: 'kompakt' }),
      k('huelsenfruechte', {
        name: 'Bohnen, Kichererbsen, Linsen (Dose / Glas)',
        amount: 3,
        covers: ['linsen'],
        source: 'kompakt',
        note: 'Haupt-Eiweißquelle: vorgekocht und kalt essbar. Getrocknete rote Linsen garen in 10–15 Minuten.',
      }),
      k('fischkonserven', { name: 'Fischkonserven (Thunfisch, Sardinen)', source: 'kompakt' }),
      k('gemuesekonserven', {
        name: 'Gemüse- und Tomatenkonserven, Sauerkraut',
        amount: 2,
        covers: ['tomatensauce', 'salate', 'kartoffelkonserven'],
        source: 'kompakt',
      }),
      k('obstkonserven', { name: 'Obstkonserven und Trockenobst', amount: 1.5, kcal: 1400, covers: ['trockenfruechte'], source: 'kompakt' }),
      k('nuesse', { name: 'Erdnussbutter und Nüsse', amount: 0.5, source: 'kompakt', note: 'Sehr viele Kalorien auf wenig Platz.' }),
      k('speiseoel', { covers: ['butterschmalz'], source: 'kompakt' }),
      k('milchpulver', { amount: 0.5, source: 'kompakt' }),
      k('zucker', { name: 'Zucker, Honig, Schokolade', covers: ['marmelade'], source: 'kompakt' }),
      k('suppen', { name: 'Eintöpfe in der Dose (vegetarisch)', amount: 2, kcal: 800, source: 'kompakt', note: 'Fertige warme Mahlzeit, zur Not kalt essbar.' }),
      k('salz', { name: 'Salz, Gewürze, Brühwürfel, Tee, Kaffee', covers: ['tee', 'essig'], source: 'kompakt' }),
      k('wasseraufbereitung', { name: 'Wasserentkeimung (Tabletten oder Filter)', source: 'kompakt' }),
      k('kocher', { name: 'Gaskocher', source: 'kompakt' }),
      k('brennstoff', { name: 'Gaskartuschen', source: 'kompakt' }),
      k('taschenlampe', { name: 'Stirnlampe', source: 'kompakt' }),
      k('batterien', { source: 'kompakt' }),
      k('radio', { source: 'kompakt' }),
      k('powerbank', { source: 'kompakt' }),
      k('medikamente', { name: 'Medikamente (1 Monat) und Erste-Hilfe-Set', covers: ['erstehilfe'], source: 'kompakt' }),
      k('klopapier', { name: 'Klopapier, Feuchttücher, Müllsäcke (Not-Toilette)', covers: ['muellsaecke'], source: 'kompakt' }),
      k('bargeld', { name: 'Bargeld und Dokumentenmappe', covers: ['dokumentenmappe'], source: 'kompakt' }),
    ],
  },
  zsv: {
    id: 'zsv',
    name: 'Zivilschutz-Liste (ausführlich)',
    description: 'Angelehnt an die Broschüre „Bevorratung“ des Österreichischen Zivilschutzverbands, angepasst: nur ungekühlt mindestens 6 Monate Haltbares, wenig Fleisch.',
    entries: CATALOG.map((c) => k(c.key)),
  },
};

export const DEFAULT_LIST = 'kompakt';

/** Einträge der in den Einstellungen gewählten Liste, mit Überschreibungen aufgelöst. */
export function activeCatalog(settings = {}) {
  const list = LISTS[settings.list] ?? LISTS[DEFAULT_LIST];
  return list.entries.map(({ key, ...over }) => ({ ...CATALOG_BY_KEY[key], covers: [], ...over }));
}

export function activeList(settings = {}) {
  const list = LISTS[settings.list] ?? LISTS[DEFAULT_LIST];
  return { id: list.id, name: list.name, description: list.description };
}

export function listOptions() {
  return Object.values(LISTS).map(({ id, name, description }) => ({ id, name, description }));
}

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
