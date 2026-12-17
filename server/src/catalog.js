// Empfohlener Krisenvorrat – Kompaktliste: das Wesentliche für 14 Tage pro erwachsener Person.
// Pragmatisch nach gängigen Prepping-Grundsätzen: zuerst Wasser, dann essfertige Kalorien und Eiweiß
// (vor allem aus Hülsenfrüchten, wenig Fleisch), dann Kochen, Licht, Information und Gesundheit.
// Lebensmittel halten ungekühlt mindestens 6 Monate – was frischer ist, hat man zuhause oder eben nicht.
// Wasser nach oesterreich.gv.at (2,5 l pro Person und Tag).
//
// scope:
//   "person"    – Menge pro Person für 14 Tage, wird mit Personen und Tagen skaliert
//   "personFix" – Menge pro Person, unabhängig von der Dauer (z. B. Stirnlampe)
//   "household" – Menge pro Haushalt, unabhängig von Personen und Dauer
// amount: null = reiner Checklisten-Punkt ("nach Bedarf")
// kcal: Energie pro Einheit (Richtwerte), für die Berechnung "Nahrung reicht für X Tage"
// shelfMonths: typische Haltbarkeit, Vorschlag für MHD und Rotation
// covers: weitere Artikel-Schlüssel, die auf diesen Eintrag angerechnet werden (z. B. Nudeln auf
//   „Reis und Nudeln“). So zählen auch Vorräte weiter, die mit älteren Versionen der Liste erfasst wurden.

export const SOURCES = [
  {
    id: 'kompakt',
    name: 'Kompaktliste dieser App – pragmatisch nach gängigen Prepping-Grundsätzen',
    url: '',
  },
  {
    id: 'oegv',
    name: 'oesterreich.gv.at – Verhalten bei Blackout (10–14 Tage Vorrat, 2,5 l Wasser pro Person/Tag)',
    url: 'https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/1/Seite.29500329',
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
  source: opts.source ?? 'kompakt',
  essential: opts.essential ?? false,
  maintenanceMonths: opts.maintenanceMonths ?? null,
  maintenanceText: opts.maintenanceText ?? '',
  covers: opts.covers ?? [],
});

export const CATALOG = [
  // Wasser
  f('wasser', 'wasser', 'Trinkwasser / Mineralwasser', 'l', 35, {
    shelfMonths: 24,
    essential: true,
    source: 'oegv',
    covers: ['saft'],
    note: '2,5 l pro Person und Tag zum Trinken und Kochen. Saft zählt mit – Orangensaft liefert zusätzlich Vitamin C.',
  }),
  f('wasseraufbereitung', 'wasser', 'Wasserentkeimung (Tabletten oder Filter)', 'Pkg', 1, {
    scope: 'household',
    shelfMonths: 60,
    note: 'Eine Packung Tabletten reicht für ca. 100 l.',
    maintenanceMonths: 12,
    maintenanceText: 'Ablaufdatum prüfen, Packung unbeschädigt?',
  }),

  // Getreide
  f('haferflocken', 'getreide', 'Haferflocken', 'kg', 1, {
    kcal: 3700,
    shelfMonths: 12,
    note: 'Frühstück: kalt über Nacht eingeweicht. Werden nach etwa einem Jahr ranzig – laufend verbrauchen und nachkaufen.',
  }),
  f('reis', 'getreide', 'Reis und Nudeln', 'kg', 1.5, {
    kcal: 3550,
    shelfMonths: 24,
    essential: true,
    covers: ['teigwaren', 'mehl'],
    note: 'Weißer Reis und Hartweizennudeln halten trocken gelagert weit über das MHD hinaus. Spar-Tipp: kurz aufkochen, dann zugedeckt ohne Flamme quellen lassen.',
  }),
  f('knaeckebrot', 'getreide', 'Knäckebrot oder Zwieback', 'kg', 1, {
    kcal: 3700,
    shelfMonths: 12,
    covers: ['zwieback', 'brot', 'dosenbrot'],
    note: 'Brotersatz, essfertig.',
  }),

  // Eiweiß
  f('huelsenfruechte', 'gemuese', 'Bohnen, Kichererbsen, Linsen (Dose / Glas)', 'kg', 3, {
    kcal: 1000,
    shelfMonths: 36,
    essential: true,
    covers: ['linsen'],
    note: 'Haupt-Eiweißquelle: vorgekocht und kalt essbar. Getrocknete Bohnen brauchen 1–2 Stunden Kochzeit, rote Linsen nur 10–15 Minuten.',
  }),
  f('fischkonserven', 'fleisch', 'Fischkonserven (Thunfisch, Sardinen)', 'kg', 0.5, {
    kcal: 2000,
    shelfMonths: 36,
    note: 'Sardinen mit Gräten liefern Calcium, Makrele und Hering Omega-3 und Vitamin D.',
  }),
  f('milchpulver', 'milch', 'Milchpulver (am besten Magermilchpulver)', 'kg', 0.5, {
    kcal: 4000,
    shelfMonths: 24,
    covers: ['haltbarmilch', 'volleipulver'],
    note: 'Rund 35 g Eiweiß pro 100 g, dazu Calcium. Fürs Müsli oder dick angerührt wie Topfen. Magermilchpulver hält länger als Vollmilchpulver.',
  }),
  f('nuesse', 'gemuese', 'Erdnussbutter und Nüsse', 'kg', 0.5, {
    kcal: 6000,
    shelfMonths: 12,
    covers: ['aufstriche'],
    note: 'Sehr viele Kalorien auf wenig Platz. Ganze Nüsse halten länger als gehackte.',
  }),

  // Gemüse & Obst
  f('gemuesekonserven', 'gemuese', 'Gemüse- und Tomatenkonserven, Sauerkraut', 'kg', 2, {
    kcal: 300,
    shelfMonths: 36,
    essential: true,
    covers: ['tomatensauce', 'salate', 'kartoffelkonserven'],
    note: 'Aufgussflüssigkeit mitverwenden (Suppe, Sauce) – darin stecken die wasserlöslichen Vitamine. Sauerkraut, Rote Rüben und Paprika liefern Vitamin C.',
  }),
  f('obstkonserven', 'gemuese', 'Obstkonserven und Trockenobst', 'kg', 1.5, {
    kcal: 1400,
    shelfMonths: 24,
    covers: ['trockenfruechte'],
    note: 'Obst im eigenen Saft statt in Sirup.',
  }),

  // Fett, Süßes, Fertiges
  f('speiseoel', 'fette', 'Speiseöl', 'l', 0.5, { kcal: 8200, shelfMonths: 12, covers: ['butterschmalz'], note: 'Rapsöl liefert Omega-3.' }),
  f('zucker', 'sonstiges', 'Zucker, Honig, Schokolade', 'kg', 1, { kcal: 4000, shelfMonths: 24, covers: ['marmelade'], note: 'Schnelle Energie – und gut für die Moral.' }),
  f('suppen', 'sonstiges', 'Eintöpfe in der Dose (vegetarisch)', 'kg', 2, {
    kcal: 800,
    shelfMonths: 24,
    note: 'Fertige warme Mahlzeit, zur Not kalt essbar.',
  }),
  f('salz', 'sonstiges', 'Salz, Gewürze, Brühwürfel, Tee, Kaffee', 'Pkg', null, {
    scope: 'household',
    covers: ['tee', 'essig', 'zwiebelgranulat'],
    note: 'Nach Bedarf. Röstzwiebeln und Zwiebelgranulat geben kalten Gerichten Geschmack.',
  }),

  // Kochen, Licht, Information
  f('kocher', 'energie', 'Gaskocher', 'Stk', 1, {
    scope: 'household',
    essential: true,
    note: 'Nie in Innenräumen ohne Freigabe des Herstellers verwenden – Kohlenmonoxid!',
    maintenanceMonths: 12,
    maintenanceText: 'Im Freien Probe kochen, Dichtungen und Zündung prüfen, Kartuschen zählen.',
  }),
  f('brennstoff', 'energie', 'Gaskartuschen', 'Stk', 4, { scope: 'household', shelfMonths: 60 }),
  f('taschenlampe', 'energie', 'Stirnlampe', 'Stk', 1, {
    scope: 'personFix',
    maintenanceMonths: 6,
    maintenanceText: 'Einschalten, Akku testen, Batterien tauschen.',
  }),
  f('batterien', 'energie', 'Reservebatterien', 'Stk', 8, {
    scope: 'household',
    shelfMonths: 60,
    maintenanceMonths: 12,
    maintenanceText: 'Ablaufdatum und Ladezustand prüfen, ausgelaufene entsorgen.',
  }),
  f('radio', 'energie', 'Kurbel- oder Batterieradio (Ö3/ORF-Krisenfunk)', 'Stk', 1, {
    scope: 'household',
    essential: true,
    maintenanceMonths: 12,
    maintenanceText: 'Kurbeln bzw. Batterien einlegen, Ö3/Ö1 empfangen? Akku einmal voll laden.',
  }),
  f('powerbank', 'energie', 'Powerbank / Solarladegerät', 'Stk', 1, {
    scope: 'household',
    maintenanceMonths: 3,
    maintenanceText: 'Voll aufladen – Akkus entladen sich mit der Zeit.',
  }),

  // Gesundheit, Hygiene, Dokumente
  f('medikamente', 'medizin', 'Medikamente (1 Monat) und Erste-Hilfe-Set', 'Pkg', null, {
    scope: 'household',
    essential: true,
    covers: ['erstehilfe', 'schmerzmittel', 'durchfall', 'desinfektion'],
    note: 'Dauermedikation für mindestens einen Monat, dazu Verbandmaterial, Schmerz- und Durchfallmittel.',
    maintenanceMonths: 6,
    maintenanceText: 'Ablaufdaten prüfen, verbrauchte Medikamente nachbesorgen.',
  }),
  f('klopapier', 'hygiene', 'Klopapier, Feuchttücher, Müllsäcke (Not-Toilette)', 'Rollen', 10, { covers: ['muellsaecke'] }),
  f('bargeld', 'dokumente', 'Bargeld und Dokumentenmappe', '€', 100, {
    scope: 'personFix',
    covers: ['dokumentenmappe'],
    note: 'Bis zu 100 € pro Person in kleinen Scheinen, dazu Kopien von Ausweisen und Versicherungen in einer wasserdichten Mappe.',
    maintenanceMonths: 12,
    maintenanceText: 'Betrag kontrollieren, Kopien aktuell?',
  }),
];

export const CATALOG_BY_KEY = Object.fromEntries(CATALOG.map((c) => [c.key, c]));

/** Katalogeintrag, auf den ein Artikel-Schlüssel angerechnet wird (eigener Eintrag oder über covers). */
export function catalogFor(key) {
  return CATALOG_BY_KEY[key] ?? CATALOG.find((c) => c.covers.includes(key)) ?? null;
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
