# Disaster Stocks auf Unraid

Ein Container, `disaster-stocks` (Image `ghcr.io/paundl/disaster-stocks`). Seine Datenbank liegt wie bei den anderen
Apps im Share `wndl_applications` im eigenen Unterordner:

```
/mnt/user/wndl_applications/
└── disaster-stocks/                         -> /data im Container
    ├── disaster-stocks.db                   <- die Datenbank (mit -wal / -shm, solange der Container läuft)
    └── backups/
        └── disaster-stocks-2026-12-17.db    <- tägliche, vollständige Kopie (DS_BACKUP_KEEP, Standard 14)
```

**Mit Docker Compose Manager:** `compose/disaster-stocks.yml` als Stack `disaster-stocks` anlegen, freie IP im
Netz `br0`, Passwörter in `DS_BOOTSTRAP_USERS` ändern und SMTP-Daten eintragen, *Compose Up*. Die App läuft dann unter `http://<ip>:8080/`, über den Reverse Proxy unter https://disaster.local.wndl.at. Danach in der App unter *Mehr → Warnungen per E-Mail* die „Adresse der App“ eintragen (für den Link in den Mails).
Update: *Compose Pull* und *Compose Up*. Neue Datenbank-Migrationen laufen beim Start automatisch.

**Mit Unraid-Vorlage:** `unraid/disaster-stocks.xml` nach `/boot/config/plugins/dockerMan/templates-user/` kopieren,
dann *Docker → Add Container → disaster-stocks*.

Das Image wird bei jedem Push auf `main` von GitHub Actions gebaut. Die Images sind privat (wie das Repo): auf Unraid
einmal `docker login ghcr.io -u paundl` mit einem Token mit Recht `read:packages`.

Nach dem Start: Webseite öffnen → *Mehr* → Haushalt, E-Mail-Adresse und Uhrzeit eintragen → **Test-Mail senden**.

## Sicherung

- Täglich (und bei jedem Start) eine vollständige Kopie nach `backups/`, die letzten `DS_BACKUP_KEEP` bleiben.
- Externe Sicherung (Appdata Backup, rsync, Cloud): den Ordner `backups/` mitnehmen. Die Live-Datei nur kopieren,
  wenn der Container gestoppt ist.
- **Wiederherstellen**: Container stoppen, `disaster-stocks.db`, `-wal`, `-shm` wegschieben, Backup als
  `disaster-stocks.db` hinkopieren, Container starten.
- Zusätzlich in der App: *Mehr → Sicherung → Exportieren* (JSON).

## Zugriff von unterwegs

Über den Reverse Proxy auf `br0` (mit HTTPS) oder per VPN ins Heimnetz. Die Anmeldung schützt die Daten, trotzdem nur über HTTPS von außen erreichbar machen.

## Benutzer

Wie bei Stakeholy: `DS_BOOTSTRAP_USERS` legt fehlende Benutzer beim Start an, bestehende bleiben unverändert.
Alle Benutzer sehen denselben Haushaltsvorrat. Jede Anmeldung (Web, Handy) bekommt ein eigenes Token.

```
docker exec -it disaster-stocks node src/cli.js list-users
docker exec -it disaster-stocks node src/cli.js add-user anna passwort
docker exec -it disaster-stocks node src/cli.js set-password anna neuesPasswort
docker exec -it disaster-stocks node src/cli.js backup
```
