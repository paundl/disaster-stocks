// Wichtige Zivilschutz-Infos für Österreich. Bewusst statisch im App-Bundle, damit die Seite
// auch ohne Verbindung zum Server (z. B. im Blackout) funktioniert.

import { Icon } from '../components/ui';

const SIRENS = [
  {
    name: 'Warnung',
    pattern: '3 Minuten gleichbleibender Dauerton',
    wave: '▬▬▬▬▬▬▬▬▬▬▬▬',
    meaning: 'Herannahende Gefahr. Radio oder Fernsehen (ORF) einschalten bzw. orf.at aufrufen und die Verhaltensmaßnahmen beachten.',
    tone: 'warn',
  },
  {
    name: 'Alarm',
    pattern: '1 Minute auf- und abschwellender Heulton',
    wave: '〰〰〰〰〰〰',
    meaning: 'Gefahr! Schützende Räume aufsuchen und die Anweisungen über Radio, Fernsehen oder Internet befolgen.',
    tone: 'danger',
  },
  {
    name: 'Entwarnung',
    pattern: '1 Minute gleichbleibender Dauerton',
    wave: '▬▬▬▬',
    meaning: 'Ende der Gefahr. Weitere Hinweise über Radio, Fernsehen oder Internet beachten.',
    tone: 'ok',
  },
  {
    name: 'Feuerwehr',
    pattern: '3 × 15 Sekunden Dauerton',
    wave: '▬ ▬ ▬',
    meaning: 'Alarmierung der Feuerwehr – keine Warnung der Bevölkerung.',
    tone: 'muted',
  },
];

const NUMBERS: { nr: string; label: string; tel?: string; note?: string }[] = [
  { nr: '112', label: 'Euro-Notruf', note: 'funktioniert in ganz Europa, auch ohne Guthaben' },
  { nr: '122', label: 'Feuerwehr' },
  { nr: '133', label: 'Polizei' },
  { nr: '144', label: 'Rettung' },
  { nr: '140', label: 'Bergrettung, Alpinnotruf' },
  { nr: '141', label: 'Ärztenotdienst' },
  { nr: '1450', label: 'Gesundheitsberatung', note: 'wenn es kein Notfall ist' },
  { nr: '128', label: 'Gas-Notruf' },
  { nr: '01 406 43 43', tel: '014064343', label: 'Vergiftungsinformation (VIZ)' },
  { nr: '0800 133 133', tel: '0800133133', label: 'Gehörlosen-Notruf', note: 'per SMS oder Fax' },
  { nr: '142', label: 'Telefonseelsorge' },
  { nr: '116 123', tel: '116123', label: 'Ö3-Kummernummer' },
];

const AT_ALERT = [
  { level: 'Notfallalarm', text: 'Höchste Stufe, immer mit lautem Ton – auch bei stummgeschaltetem Handy. Kann nicht abgeschaltet werden.' },
  { level: 'Extreme Gefahr', text: 'Unmittelbare Gefahr für Leib und Leben in deiner Gegend.' },
  { level: 'Erhebliche Gefahr', text: 'Ernste Gefahr, Anweisungen der Behörden beachten (am iPhone „Ernste Gefahr“).' },
  { level: 'Gefahreninformation', text: 'Hinweise zu einer möglichen Gefahr.' },
  { level: 'Abgängige Personen', text: 'Suche nach vermissten Personen (am iPhone „Vermisste Personen“).' },
];

const BLACKOUT = [
  'Ruhe bewahren und das Kurbel- oder Batterieradio einschalten (Ö3, Ö1, ORF-Regionalradio).',
  'Notrufnummern nur in echten Notfällen wählen – das Netz ist schnell überlastet und fällt nach einigen Stunden ganz aus.',
  'Elektrische Geräte ausstecken, damit sie bei der Rückkehr des Stroms nicht beschädigt werden. Eine Lampe eingeschaltet lassen, dann merkst du, wann der Strom wieder da ist.',
  'Kühl- und Gefrierschrank geschlossen halten. Zuerst verbrauchen, was verderben kann.',
  'Kerzen nie unbeaufsichtigt brennen lassen. Gaskocher und Heizstrahler nur mit guter Lüftung verwenden – Kohlenmonoxid ist geruchlos.',
  'Nach Nachbarn sehen, vor allem nach älteren, kranken oder allein lebenden Menschen.',
  'Mit der Familie vorab einen Treffpunkt vereinbaren, falls das Handynetz ausfällt.',
];

export function Info() {
  return (
    <div className="page">
      <h1 className="page-title">Notfall-Infos</h1>
      <p className="muted">
        Die wichtigsten Zivilschutz-Infos für Österreich. Diese Seite ist in der App gespeichert und funktioniert auch ohne Verbindung zum
        Server.
      </p>

      <section className="card">
        <h2 className="title-icon">
          <Icon name="campaign" /> Sirenensignale
        </h2>
        <div className="info-list">
          {SIRENS.map((s) => (
            <div key={s.name} className={`info-item siren-${s.tone}`}>
              <div className="info-head">
                <strong>{s.name}</strong>
                <span className="siren-wave" aria-hidden>
                  {s.wave}
                </span>
              </div>
              <div className="small">{s.pattern}</div>
              <p className="small muted">{s.meaning}</p>
            </div>
          ))}
        </div>
        <p className="small muted">
          Sirenenprobe: jeden Samstag um 12 Uhr (außer in Wien). Zivilschutz-Probealarm: jedes Jahr am ersten Samstag im Oktober zwischen 12 und
          13 Uhr in ganz Österreich – dabei werden alle Signale getestet.
        </p>
      </section>

      <section className="card">
        <h2 className="title-icon">
          <Icon name="call" /> Notrufnummern
        </h2>
        <div className="info-list">
          {NUMBERS.map((n) => (
            <a key={n.nr} className="info-item phone" href={`tel:${n.tel ?? n.nr}`}>
              <span className="phone-nr">{n.nr}</span>
              <span>
                {n.label}
                {n.note && <span className="small muted"> · {n.note}</span>}
              </span>
            </a>
          ))}
        </div>
        <p className="small muted">Beim Notruf: Wo ist es passiert? Was ist passiert? Wie viele Verletzte? Wer ruft an? Dann auf Rückfragen warten.</p>
      </section>

      <section className="card">
        <h2 className="title-icon">
          <Icon name="notifications_active" /> AT-Alert – Warnungen aufs Handy
        </h2>
        <p className="small">
          Behörden warnen per Cell Broadcast direkt aufs Handy, ohne App und ohne Anmeldung. Warnungen kommen an, wenn du dich im betroffenen
          Gebiet aufhältst. AT-Alert ergänzt die Sirenen, ersetzt sie aber nicht.
        </p>
        <div className="info-list">
          {AT_ALERT.map((a) => (
            <div key={a.level} className="info-item">
              <strong>{a.level}</strong>
              <p className="small muted">{a.text}</p>
            </div>
          ))}
        </div>
        <p className="small muted">
          Die Stufen außer dem Notfallalarm lassen sich in den Handy-Einstellungen ein- und ausschalten (Android: „Sicherheit und Notfall“,
          iPhone: „Mitteilungen“). Am besten alle eingeschaltet lassen.
        </p>
      </section>

      <section className="card">
        <h2 className="title-icon">
          <Icon name="power_off" /> Verhalten bei Blackout
        </h2>
        <ul className="info-bullets">
          {BLACKOUT.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section className="card sources">
        <h2>Quellen</h2>
        <ul>
          <li>
            <a href="https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/2/Seite.29500311.html" target="_blank" rel="noreferrer">
              oesterreich.gv.at – Warn- und Alarmsignale, AT-Alert
            </a>
          </li>
          <li>
            <a href="https://www.gesundheit.gv.at/service/notruf/notrufnummern.html" target="_blank" rel="noreferrer">
              gesundheit.gv.at – Notrufnummern
            </a>
          </li>
          <li>
            <a href="https://tirol.gv.at/sicherheit/katziv/leitstellenwesen-und-landeswarnzentrale/landeswarnzentrale-tirol/at-alert-cell-broadcast" target="_blank" rel="noreferrer">
              Land Tirol – AT-Alert Warnstufen
            </a>
          </li>
          <li>
            <a href="https://www.zivilschutz.at" target="_blank" rel="noreferrer">
              Österreichischer Zivilschutzverband
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}
