import { activeCatalog } from './catalog.js';

// Gerichte aus dem Krisenvorrat – möglichst ohne oder mit wenig Hitze (kein Strom!).
// heat: 'kalt' = gar keine Hitze, 'heisswasser' = nur Wasser erhitzen (Kocher, Thermoskanne),
//       'kocher' = kurz auf dem Notkocher kochen (ca. 10–20 Minuten)
// ingredients[].key verweist auf den Katalog; ohne key = Gewürz/Kleinigkeit, wird nicht geprüft.

export const HEAT = {
  kalt: { label: 'Ohne Hitze', icon: '❄️', text: 'Kein Kocher nötig' },
  heisswasser: { label: 'Nur heißes Wasser', icon: '♨️', text: 'Wasser kurz am Kocher erhitzen' },
  kocher: { label: 'Kurz kochen', icon: '🔥', text: '10–20 Minuten am Notkocher' },
};

const i = (key, label, amount, optional = false) => ({ key, label, amount, optional });

export const RECIPES = [
  {
    id: 'bohnensalat',
    name: 'Bohnensalat mit Röstzwiebeln',
    heat: 'kalt',
    minutes: 10,
    protein: 'hoch',
    tags: ['Eiweiß', 'Klassiker'],
    intro: 'Der Krisen-Klassiker: Bohnen aus der Dose sind schon gekocht – nur noch anmachen.',
    ingredients: [
      i('huelsenfruechte', 'Bohnen aus der Dose (Kidney, weiße oder Käferbohnen), abgetropft', '1 Dose (ca. 250 g)'),
      i('zwiebelgranulat', 'Röstzwiebeln oder Zwiebelgranulat', '1–2 EL'),
      i('essig', 'Essig', '1–2 EL'),
      i('speiseoel', 'Öl (Kürbiskernöl, wenn vorhanden!)', '1–2 EL'),
      i(null, 'Salz, Pfeffer', 'nach Geschmack'),
    ],
    steps: [
      'Bohnen abgießen und kurz mit etwas Wasser abspülen (das Wasser kann zum Händewaschen weiterverwendet werden).',
      'Zwiebelgranulat mit Essig, Öl, Salz und Pfeffer verrühren (Röstzwiebeln erst zum Schluss darüberstreuen, damit sie knusprig bleiben).',
      'Mit den Bohnen mischen und 5 Minuten ziehen lassen. Dazu passen Knäckebrot oder Zwieback.',
    ],
  },
  {
    id: 'thunfisch-bohnen',
    name: 'Thunfisch-Bohnen-Salat',
    heat: 'kalt',
    minutes: 10,
    protein: 'sehr hoch',
    tags: ['Eiweiß', 'sättigend'],
    intro: 'Rund 40 g Eiweiß pro Portion – ganz ohne Kochen.',
    ingredients: [
      i('fischkonserven', 'Thunfisch in Öl', '1 Dose'),
      i('huelsenfruechte', 'Weiße Bohnen oder Kichererbsen (Dose)', '½ Dose'),
      i('gemuesekonserven', 'Mais oder Erbsen (Dose)', '3 EL', true),
      i('zwiebelgranulat', 'Röstzwiebeln oder Zwiebelgranulat', '1 EL', true),
      i('essig', 'Essig', '1 EL'),
      i(null, 'Salz, Pfeffer, Senf', 'nach Geschmack'),
    ],
    steps: ['Alles abtropfen lassen – das Öl vom Thunfisch gleich als Dressing verwenden.', 'Mit Essig, Senf, Salz und Pfeffer abschmecken und vermischen.'],
  },
  {
    id: 'linsensalat',
    name: 'Linsensalat mit Essiggurken',
    heat: 'kalt',
    minutes: 10,
    protein: 'hoch',
    tags: ['Eiweiß', 'vegetarisch'],
    intro: 'Linsen aus der Dose sind schon gar – würzig angemacht ein sättigender Salat.',
    ingredients: [
      i('linsen', 'Linsen aus der Dose oder dem Glas, abgetropft', '1 Dose (ca. 250 g)'),
      i('salate', 'Essiggurken oder Rote Rüben (Glas)', '3–4 Stück', true),
      i('zwiebelgranulat', 'Röstzwiebeln oder Zwiebelgranulat', '1 EL', true),
      i('essig', 'Essig oder Gurkenwasser', '1–2 EL'),
      i('speiseoel', 'Öl', '1 EL'),
      i(null, 'Salz, Pfeffer, Senf', 'nach Geschmack'),
    ],
    steps: ['Linsen abtropfen lassen, Gurken klein schneiden.', 'Mit Essig, Öl, Senf, Salz und Pfeffer anmachen und 5 Minuten ziehen lassen.'],
  },
  {
    id: 'kichererbsen-salat',
    name: 'Kichererbsen-Salat mit Gemüse',
    heat: 'kalt',
    minutes: 10,
    protein: 'hoch',
    tags: ['Eiweiß', 'vegetarisch'],
    intro: 'Bunter Salat aus dem Glas- und Dosenregal.',
    ingredients: [
      i('huelsenfruechte', 'Kichererbsen (Dose)', '1 Dose'),
      i('gemuesekonserven', 'Mais, Paprika oder Erbsen (Dose)', '½ Dose'),
      i('salate', 'Essiggurken oder Rote Rüben (Glas)', '3–4 Stück', true),
      i('speiseoel', 'Öl', '1 EL'),
      i('essig', 'Essig oder Gurkenwasser', '1 EL'),
    ],
    steps: ['Kichererbsen und Gemüse abtropfen lassen.', 'Gurken klein schneiden, alles mit Öl und Essig marinieren.'],
  },
  {
    id: 'knaeckebrot-teller',
    name: 'Jause mit Knäckebrot',
    heat: 'kalt',
    minutes: 5,
    protein: 'mittel',
    tags: ['schnell', 'Kinder'],
    intro: 'Die österreichische Jause geht auch ohne Kühlschrank.',
    ingredients: [
      i('knaeckebrot', 'Knäckebrot oder vakuumiertes Brot', '4 Scheiben'),
      i('fischkonserven', 'Sardinen oder Makrele (Dose)', '½ Dose', true),
      i('cornedbeef', 'Corned Beef (Dose)', '50 g', true),
      i('salate', 'Essiggurken (Glas)', '2 Stück', true),
    ],
    steps: ['Knäckebrot mit Fisch, Corned Beef oder Bohnenaufstrich (Bohnen mit der Gabel zerdrückt, mit Öl und Salz) belegen.', 'Mit Essiggurken servieren. Angebrochene Dosen am selben Tag aufbrauchen.'],
  },
  {
    id: 'bircher',
    name: 'Bircher-Müsli über Nacht',
    heat: 'kalt',
    minutes: 5,
    protein: 'mittel',
    tags: ['Frühstück', 'Kinder'],
    intro: 'Haferflocken werden über Nacht weich – ganz ohne Kochen.',
    ingredients: [
      i('haferflocken', 'Haferflocken', '60 g'),
      i('milchpulver', 'Milchpulver (mit Wasser angerührt) oder H-Milch', '3 EL'),
      i('wasser', 'Trinkwasser', '200 ml'),
      i('trockenfruechte', 'Rosinen oder anderes Trockenobst', '1 Handvoll', true),
      i('nuesse', 'Nüsse', '1 Handvoll', true),
      i('obstkonserven', 'Obst aus der Dose oder Apfelmus', '3 EL', true),
    ],
    steps: ['Milchpulver im Wasser auflösen und über die Haferflocken gießen.', 'Zugedeckt über Nacht (mindestens 2 Stunden) quellen lassen.', 'Mit Obst, Nüssen und etwas Zucker oder Honig essen.'],
  },
  {
    id: 'couscous',
    name: 'Couscous-Salat',
    heat: 'heisswasser',
    minutes: 15,
    protein: 'mittel',
    tags: ['sättigend', 'vegetarisch'],
    intro: 'Couscous gart allein im heißen Wasser – der Kocher läuft nur 2 Minuten.',
    ingredients: [
      i(null, 'Couscous oder Bulgur', '80 g'),
      i('wasser', 'Wasser, aufgekocht', '120 ml'),
      i('gemuesekonserven', 'Gemüse aus der Dose', '½ Dose'),
      i('huelsenfruechte', 'Kichererbsen (Dose)', '½ Dose', true),
      i('speiseoel', 'Öl', '1 EL'),
      i(null, 'Suppenwürfel oder Salz', '¼ Würfel'),
    ],
    steps: ['Wasser mit Suppenwürfel aufkochen und über den Couscous gießen.', '10 Minuten zugedeckt quellen lassen, mit einer Gabel auflockern.', 'Gemüse, Kichererbsen und Öl untermischen.'],
  },
  {
    id: 'pueree-cornedbeef',
    name: 'Kartoffelpüree mit Corned Beef',
    heat: 'heisswasser',
    minutes: 10,
    protein: 'hoch',
    tags: ['warm', 'sättigend'],
    intro: 'Warmes Essen mit minimalem Brennstoff.',
    ingredients: [
      i('kartoffelpueree', 'Kartoffelpüree-Pulver', '½ Packung'),
      i('wasser', 'Wasser, heiß', '250 ml'),
      i('milchpulver', 'Milchpulver', '2 EL', true),
      i('cornedbeef', 'Corned Beef oder Fleisch aus der Dose', '100 g'),
      i('gemuesekonserven', 'Erbsen oder Karotten (Dose)', '3 EL', true),
    ],
    steps: ['Wasser erhitzen (nicht kochen), Püree-Pulver und Milchpulver einrühren.', 'Corned Beef in Würfel schneiden und unterheben – die Wärme reicht zum Anwärmen.'],
  },
  {
    id: 'suppe',
    name: 'Suppe oder Eintopf aus der Dose',
    heat: 'heisswasser',
    minutes: 10,
    protein: 'mittel',
    tags: ['warm', 'schnell'],
    intro: 'Nur erwärmen. Zur Not schmecken Dosen-Eintöpfe auch kalt.',
    ingredients: [
      i('suppen', 'Eintopf oder Suppe (Dose/Packung)', '1 Portion'),
      i('zwieback', 'Zwieback oder Semmelwürfel als Einlage', '2 Stück', true),
      i('huelsenfruechte', 'Bohnen oder Linsen (Dose) zum Strecken', '3 EL', true),
    ],
    steps: ['Dose öffnen und im Topf am Kocher kurz erwärmen.', 'Mit Bohnen strecken, wenn mehrere Personen satt werden müssen.'],
  },
  {
    id: 'nudeln-tomate-thunfisch',
    name: 'Nudeln mit Tomatensauce & Thunfisch',
    heat: 'kocher',
    minutes: 15,
    protein: 'hoch',
    tags: ['warm', 'Kinder'],
    intro: 'Spar-Tipp: Nudeln 2 Minuten kochen, Topf vom Kocher nehmen und zugedeckt 10 Minuten ziehen lassen.',
    ingredients: [
      i('teigwaren', 'Nudeln (am besten dünne oder Schnellkoch-Nudeln)', '100 g'),
      i('wasser', 'Wasser', '500 ml'),
      i('tomatensauce', 'Tomatensauce / passierte Tomaten', '150 g'),
      i('fischkonserven', 'Thunfisch (Dose)', '½ Dose', true),
      i('zwiebelgranulat', 'Röstzwiebeln oder Zwiebelgranulat', '1 EL', true),
    ],
    steps: [
      'Nudeln in wenig Wasser aufkochen, 2 Minuten kochen, dann Deckel drauf und ohne Flamme fertig ziehen lassen.',
      'Wasser abgießen (zum Abwaschen aufheben), Tomatensauce und Thunfisch untermischen – die Hitze der Nudeln wärmt die Sauce.',
    ],
  },
  {
    id: 'reis-bohnen',
    name: 'Reis mit Bohnen und Tomaten',
    heat: 'kocher',
    minutes: 20,
    protein: 'hoch',
    tags: ['warm', 'vegetarisch', 'sättigend'],
    intro: 'Reis und Bohnen ergänzen sich zu vollwertigem Eiweiß.',
    ingredients: [
      i('reis', 'Reis (Instant-Reis spart Brennstoff)', '80 g'),
      i('wasser', 'Wasser', '200 ml'),
      i('huelsenfruechte', 'Kidneybohnen (Dose)', '½ Dose'),
      i('tomatensauce', 'Tomatensauce', '100 g'),
      i('gemuesekonserven', 'Mais (Dose)', '3 EL', true),
      i(null, 'Paprikapulver, Salz, Kreuzkümmel', 'nach Geschmack'),
    ],
    steps: ['Reis im Wasser aufkochen, Hitze klein, 5 Minuten köcheln, dann zugedeckt 10 Minuten quellen lassen.', 'Bohnen, Tomatensauce und Mais unterrühren und kurz erwärmen.'],
  },
  {
    id: 'linsensuppe',
    name: 'Rote-Linsen-Suppe mit Tomaten',
    heat: 'kocher',
    minutes: 15,
    protein: 'hoch',
    tags: ['warm', 'vegetarisch', 'sättigend'],
    intro: 'Rote Linsen zerfallen in 10–15 Minuten – kaum Brennstoff, viel Eiweiß.',
    ingredients: [
      i('linsen', 'Rote Linsen getrocknet (oder 1 Dose Linsen)', '80 g'),
      i('wasser', 'Wasser', '500 ml'),
      i('tomatensauce', 'Passierte Tomaten', '150 g', true),
      i('zwiebelgranulat', 'Zwiebel- und Knoblauchgranulat', '1 TL', true),
      i(null, 'Suppenwürfel, Paprikapulver, Kreuzkümmel', 'nach Geschmack'),
    ],
    steps: ['Linsen kurz abspülen und mit Wasser und Suppenwürfel aufkochen.', '10–15 Minuten köcheln, bis sie zerfallen, Tomaten und Gewürze einrühren.', 'Linsen aus der Dose nur mit Tomaten und Wasser erwärmen.'],
  },
  {
    id: 'obst-zwieback',
    name: 'Obstsalat mit Zwieback',
    heat: 'kalt',
    minutes: 5,
    protein: 'niedrig',
    tags: ['Nachspeise', 'Kinder'],
    intro: 'Süßes für die Moral – wichtig in langen Krisentagen.',
    ingredients: [
      i('obstkonserven', 'Obst aus der Dose (mit Saft)', '½ Dose'),
      i('zwieback', 'Zwieback, zerbröselt', '2 Stück'),
      i('nuesse', 'Nüsse', '1 EL', true),
      i('marmelade', 'Honig', '1 TL', true),
    ],
    steps: ['Obst mit Saft in eine Schüssel geben, Zwieback darüberbröseln.', 'Mit Nüssen und Honig verfeinern.'],
  },
];

export const TIPS = [
  'Kaufe Hülsenfrüchte in Dose oder Glas – getrocknete brauchen 1–2 Stunden Kochzeit und sehr viel Brennstoff.',
  'Eiweißquellen ohne Kochen: Linsen, Bohnen und Kichererbsen aus der Dose, Thunfisch, Sardinen, Nüsse, Erdnussbutter, Milchpulver.',
  'Thermoskanne nutzen: Einmal Wasser kochen und den ganzen Tag Tee, Instant-Suppe oder Püree damit zubereiten.',
  'Nudeln und Reis mit der „Ausschalt-Methode“ garen: kurz aufkochen, dann zugedeckt ohne Flamme quellen lassen.',
  'Aufgussflüssigkeit von Gemüse- und Obstkonserven mitverwenden – darin stecken Vitamine, und es spart Trinkwasser.',
  'Vitamin C ist im Vorrat knapp: Orangensaft, Sauerkraut, Rote Rüben und Paprika aus dem Glas helfen.',
  'Angebrochene Konserven ohne Kühlschrank am selben Tag aufbrauchen – lieber kleine Dosen kaufen.',
  'Den Notkocher nur im Freien oder bei guter Lüftung verwenden – Kohlenmonoxid ist unsichtbar und geruchlos.',
];

export function recipesWithAvailability(articles, settings = {}) {
  const have = new Map();
  const add = (key, n) => have.set(key, (have.get(key) ?? 0) + n);
  // Sammeleinträge der gewählten Liste (z. B. „Reis und Nudeln“) zählen auch für die angerechneten Artikel
  const covers = Object.fromEntries(activeCatalog(settings).map((c) => [c.key, c.covers ?? []]));
  for (const a of articles) {
    if (!a.catalogKey) continue;
    add(a.catalogKey, a.usable);
    for (const key of covers[a.catalogKey] ?? []) add(key, a.usable);
  }
  const recipes = RECIPES.map((r) => {
    const ingredients = r.ingredients.map((x) => ({ ...x, available: x.key ? (have.get(x.key) ?? 0) > 0 : null }));
    const missing = ingredients.filter((x) => x.key && !x.optional && !x.available).map((x) => x.label);
    return { ...r, ingredients, missing, cookable: missing.length === 0 };
  });
  return { heat: HEAT, tips: TIPS, recipes };
}
