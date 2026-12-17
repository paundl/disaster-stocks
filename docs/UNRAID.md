# Disaster Stocks auf unraid

## 1. Image

Das Docker-Image wird bei jedem Push auf `main` von GitHub Actions gebaut und nach
`ghcr.io/paundl/disaster-stocks:latest` veröffentlicht (amd64 + arm64).

> Ist das Repository privat, ist auch das Paket privat. Dann entweder das Paket unter
> *GitHub → Packages → disaster-stocks → Package settings* auf **Public** stellen oder auf
> unraid einmalig `docker login ghcr.io` mit einem Personal Access Token (Scope `read:packages`) ausführen.

## 2. Template installieren

```bash
# auf dem unraid-Server (Terminal)
wget -O /boot/config/plugins/dockerMan/templates-user/my-disaster-stocks.xml \
  https://raw.githubusercontent.com/paundl/disaster-stocks/main/unraid/disaster-stocks.xml
```

Bei privatem Repo die Datei `unraid/disaster-stocks.xml` einfach manuell dorthin kopieren.

Dann: **Docker → Add Container → Template: disaster-stocks**.

## 3. Einstellungen im Template

| Feld | Beispiel |
|---|---|
| WebUI Port | `8080` |
| Daten | `/mnt/user/appdata/disaster-stocks` |
| Zeitzone | `Europe/Vienna` |
| Zugangs-Token | ein langes Passwort (empfohlen, wenn die App von außen erreichbar ist) |
| Öffentliche URL | `http://192.168.1.10:8080` |
| SMTP Server / Port / SSL | z. B. `smtp.gmail.com` / `587` / `false` |
| SMTP Benutzer / Passwort | Bei Gmail ein **App-Passwort** verwenden |
| Absender | `Disaster Stocks <vorrat@example.at>` |

Nach dem Start: `http://<unraid-ip>:8080` öffnen → *Einstellungen* → Haushalt, E-Mail-Adresse und Uhrzeit eintragen → **Test-Mail senden**.

## 4. Sicherung

Die gesamte Datenbank liegt in `/mnt/user/appdata/disaster-stocks/disaster-stocks.db` und wird damit von
*Appdata Backup* mitgesichert. Zusätzlich gibt es in der App *Einstellungen → Sicherung → Exportieren*.

## 5. Zugriff von unterwegs

Am einfachsten über ein VPN ins Heimnetz (z. B. WireGuard in unraid oder Tailscale). Den Port nicht ohne
`APP_TOKEN` und HTTPS-Reverse-Proxy ins Internet freigeben.
