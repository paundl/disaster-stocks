#!/usr/bin/env bash
# Erstellt den Upload-/Signaturschlüssel für die Android-App und gibt die Werte
# für GitHub-Secrets aus. Den Keystore und die Passwörter GUT AUFHEBEN – ohne sie
# können keine Updates mehr veröffentlicht werden.
set -euo pipefail

OUT_DIR="${1:-keys}"
ALIAS="${KEY_ALIAS:-disaster-stocks}"
FILE="$OUT_DIR/disaster-stocks-release.jks"

command -v keytool >/dev/null || { echo "keytool nicht gefunden – bitte ein JDK (17+) installieren."; exit 1; }
[ -e "$FILE" ] && { echo "$FILE existiert bereits – Abbruch, um ihn nicht zu überschreiben."; exit 1; }
mkdir -p "$OUT_DIR"

read -r -s -p "Keystore-Passwort (min. 6 Zeichen): " STORE_PW; echo
read -r -s -p "Key-Passwort (Enter = gleich wie Keystore): " KEY_PW; echo
KEY_PW="${KEY_PW:-$STORE_PW}"
read -r -p "Name für das Zertifikat (z. B. Max Mustermann): " CN

keytool -genkeypair -v \
  -keystore "$FILE" -storetype PKCS12 \
  -alias "$ALIAS" -keyalg RSA -keysize 4096 -validity 10000 \
  -storepass "$STORE_PW" -keypass "$KEY_PW" \
  -dname "CN=${CN:-Disaster Stocks}, C=AT"

cat > web/android/keystore.properties <<PROPS
storeFile=../../$FILE
storePassword=$STORE_PW
keyAlias=$ALIAS
keyPassword=$KEY_PW
PROPS

echo
echo "✔ Keystore erstellt: $FILE"
echo "✔ web/android/keystore.properties geschrieben (nicht einchecken!)"
echo
echo "Für GitHub Actions (Settings → Secrets and variables → Actions):"
echo "  ANDROID_KEYSTORE_BASE64  = Inhalt von: base64 -w0 $FILE"
echo "  ANDROID_KEYSTORE_PASSWORD = dein Keystore-Passwort"
echo "  ANDROID_KEY_PASSWORD      = dein Key-Passwort"
echo "  ANDROID_KEY_ALIAS         = $ALIAS"
