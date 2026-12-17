# Android-App bauen, signieren und als Test veröffentlichen

Die Android-App ist eine [Capacitor](https://capacitorjs.com)-App (Ordner `web/android`). Sie enthält die
Web-Oberfläche und verbindet sich beim ersten Start mit deinem unraid-Server (Adresse, Benutzername, Passwort).

- App-ID: `at.disasterstocks.app` (in `web/capacitor.config.ts` und `web/android/app/build.gradle`; **vor dem ersten Play-Upload festlegen**, danach nicht mehr änderbar)
- Ziel: Android 16 (API 36), mindestens Android 7 (API 24)
- `http://`-Verbindungen ins Heimnetz sind erlaubt

## 1. Schlüssel (Keystore) erzeugen – einmalig

```bash
./scripts/create-keystore.sh
```

Das Skript fragt die Passwörter ab (für die GitHub-Secrets Keystore- und Key-Passwort gleich wählen), erzeugt
`keys/disaster-stocks-release.jks` und schreibt `web/android/keystore.properties`.
Beides ist in `.gitignore` und wird **nicht** eingecheckt.

> ⚠️ Keystore-Datei und Passwörter sicher aufbewahren (z. B. Passwortmanager). Ohne sie kannst du keine
> Updates mehr signieren. Mit *Play App Signing* ist das der Upload-Schlüssel – Google kann ihn bei Verlust zurücksetzen.

## 2. Signierte Version bauen

### Variante A: GitHub Actions (empfohlen)

1. Im Repo unter **Settings → Secrets and variables → Actions** zwei Secrets anlegen (wie bei Stakeholy):

   | Secret | Wert |
   |---|---|
   | `DS_KEYSTORE_BASE64` | die Schlüsseldatei `disaster-stocks-release.jks`, base64-kodiert (`base64 -w0 disaster-stocks-release.jks`) |
   | `DS_KEYSTORE_PASSWORD` | das Passwort der Schlüsseldatei (Alias: `disaster-stocks`, Key-Passwort = Keystore-Passwort) |

2. Version taggen und pushen:

   ```bash
   git tag v1.0.0 && git push origin v1.0.0
   ```

   oder unter *Actions → Android-App (signiert) → Run workflow* starten.

3. Ergebnis: `disaster-stocks-1.0.0.apk` und `disaster-stocks-1.0.0.aab` als Artefakt bzw. am GitHub-Release.
   Der `versionCode` wird automatisch hochgezählt.

### Variante B: lokal

Voraussetzungen: Node.js 22, JDK 21, Android SDK (z. B. über Android Studio).

```bash
cd web
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleRelease bundleRelease -PversionCode=2 -PversionName=1.0.1
```

- APK: `web/android/app/build/outputs/apk/release/app-release.apk`
- AAB: `web/android/app/build/outputs/bundle/release/app-release.aab`

Statt `keystore.properties` gehen auch die Umgebungsvariablen `ANDROID_KEYSTORE_FILE`,
`ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD`, `ANDROID_KEY_ALIAS`.
Ohne Signatur-Konfiguration wird ein unsignierter Release-Build erstellt (mit Warnung).

Prüfen: `apksigner verify --print-certs app-release.apk`

## 3. Als Test veröffentlichen (Google Play Console)

1. [Play Console](https://play.google.com/console) → **App erstellen** (Name „Disaster Stocks“, kostenlos).
2. **Testen → Interner Test → Neuen Release erstellen**.
3. *Play App Signing* akzeptieren (Google verwaltet den App-Signaturschlüssel, dein Keystore ist der Upload-Schlüssel).
4. Die `.aab`-Datei hochladen, Versionshinweise eintragen, speichern und zur Überprüfung senden.
5. Unter **Tester** eine E-Mail-Liste anlegen und den Opt-in-Link an die Tester schicken.

Für eine schnelle Installation ohne Play Store: die `.apk` aufs Handy kopieren und installieren
(„Installation aus unbekannten Quellen“ erlauben).

## 4. Nach dem ersten Start

Server-Adresse eingeben, z. B. `https://disaster.local.wndl.at` (vorausgefüllt), dazu Benutzername und Passwort.
Abmelden geht unter *Mehr → Anmeldung*.
