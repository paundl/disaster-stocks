# 🛡️ Disaster Stocks

Krisenvorrat planen und verwalten – pragmatisch, mit dem Wesentlichen für 14 Tage und den wichtigsten Zivilschutz-Infos für Österreich.

Disaster Stocks zeigt dir, was dein Haushalt für einen Blackout oder eine andere Krise zu Hause haben sollte, was davon schon im Keller oder am Dachboden liegt, wann etwas abläuft und wann du Ware austauschen solltest. Warnungen kommen per E-Mail.

| | |
|---|---|
| **Web-App** | Läuft im Browser am PC und Handy (installierbar als PWA) |
| **Android-App** | Capacitor-App, signierbar für die Google Play Console (interner Test) |
| **Backend** | Node.js + SQLite in einem Docker-Container – fertig für **unraid** |

## Funktionen

- **Kompakte Empfehlung**: rund 25 Einträge mit dem Wesentlichen für 14 Tage pro Person – nur Lebensmittel, die ungekühlt mindestens 6 Monate halten, wenig Fleisch, viel Hülsenfrüchte. Mengen werden automatisch auf Erwachsene, Kinder und die gewünschte Dauer (3, 5, 7, 10 oder 14 Tage) hochgerechnet.
- **Notfall-Infos** (auch offline): Sirenensignale, Notrufnummern, AT-Alert-Warnstufen und Verhalten bei Blackout.
- **Bestand mit Chargen**: Jede Einlagerung mit Menge, **MHD** und Lagerort (Keller, Dachboden …).
- **„Autark für X Tage“**: Berechnet aus Wasser (2,5 l/Person/Tag) und Kalorien (≈ 2.200 kcal/Person/Tag).
- **MHD-Warnungen**: abgelaufen / läuft bald ab (Schwelle einstellbar).
- **Rotationspläne**: z. B. *15 kg Mehl – jedes Jahr 5 kg austauschen*. Die App erinnert, wenn die Rotation fällig ist, und bucht beim Rotieren die älteste Ware aus und die frische ein (FIFO).
- **Aufgaben zum Abhaken**: Aus MHD-Warnungen, fälligen Rotationen und **Wartungsintervallen** (z. B. Kurbelradio jährlich prüfen, Powerbank alle 3 Monate laden) entstehen Aufgaben. Bis du sie abhakst, kommt jede Woche eine Erinnerung.
- **Rezepte ohne Strom**: 11 Gerichte aus dem Vorrat, sortiert nach „ohne Hitze“, „nur heißes Wasser“ und „kurz kochen“ (z. B. Bohnensalat mit Zwiebel, Essig und Öl). Die App zeigt, was du mit deinem Vorrat schon zubereiten kannst.
- **Einkaufsideen** je Kategorie: Produkte, die ohne Strom funktionieren (Bohnen aus der Dose statt getrocknet, Thunfisch, Couscous …).
- **E-Mail-Erinnerungen**: tägliche Prüfung zur eingestellten Uhrzeit, Sammel-Mail nur bei neuen Hinweisen, erneute Erinnerung nach X Tagen.
- **Einkaufsliste**: alles, was noch fehlt – teilen oder kopieren.
- **Sicherung**: Export/Import als JSON.
- **Anmeldung wie bei Stakeholy** (Benutzer mit Passwort, Token pro Gerät), Dark Mode, mobil und am Desktop optimiert.

## Schnellstart

### Unraid

Wie die anderen Apps: eigener Ordner `/mnt/user/wndl_applications/disaster-stocks`, eigene IP im Netz `br0`,
tägliche Sicherung nach `backups/`. Stack `compose/disaster-stocks.yml` im Docker Compose Manager anlegen,
*Compose Up* – Details in **[docs/UNRAID.md](docs/UNRAID.md)**.

### Android

Siehe **[docs/ANDROID.md](docs/ANDROID.md)** – Schlüssel erzeugen, signierte APK/AAB bauen (lokal oder per GitHub Actions) und als interner Test in der Play Console veröffentlichen.

## Entwicklung

```bash
# Backend (Port 8080)
cd server && npm install && DS_BOOTSTRAP_USERS="paul:test1234" npm run dev

# Web-App mit Hot Reload (Port 5173, leitet /api an 8080 weiter)
cd web && npm install && npm run dev

# Tests
cd server && npm test
```

Voraussetzung: Node.js 22.13 oder neuer (nutzt das eingebaute `node:sqlite`, keine nativen Abhängigkeiten).

## Konfiguration (Umgebungsvariablen)

| Variable | Bedeutung | Standard |
|---|---|---|
| `PORT` | HTTP-Port | `8080` |
| `DATA_DIR` | Ordner für die SQLite-Datenbank | `/data` (Docker) |
| `DS_BACKUP_KEEP` | Tägliche Sicherungen in `DATA_DIR/backups` behalten, `0` = aus | `14` |
| `TZ` | Zeitzone für die tägliche Prüfung | `Europe/Vienna` |
| `DS_BOOTSTRAP_USERS` | `name:passwort;name2:passwort2` – legt fehlende Benutzer beim Start an | – |
| `PUBLIC_URL` | Startwert für den Link in den E-Mails (wird in der App unter Mehr → E-Mail eingestellt) | – |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Mailserver für Warnungen | – / `587` / `false` |

Empfänger, Uhrzeit, Vorwarnzeit und Erinnerungsintervall stellst du in der App unter *Einstellungen* ein.

## Quellen der Empfehlung

- Kompaktliste dieser App, pragmatisch nach gängigen Prepping-Grundsätzen (Wasser, essfertige Kalorien, Eiweiß aus Hülsenfrüchten, Kochen, Licht, Information)
- [oesterreich.gv.at – Verhalten bei Blackout](https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/1/Seite.29500329) (10–14 Tage, 2,5 l Wasser pro Person und Tag, Bargeld, Licht, Radio)
- Notfall-Infos: [oesterreich.gv.at – Warn- und Alarmsignale](https://www.oesterreich.gv.at/de/themen/notfaelle_unfaelle_und_kriminalitaet/katastrophenfaelle/2/Seite.29500311.html), [gesundheit.gv.at – Notrufnummern](https://www.gesundheit.gv.at/service/notruf/notrufnummern.html)

Die Liste steht in [`server/src/catalog.js`](server/src/catalog.js) und lässt sich dort leicht anpassen.
