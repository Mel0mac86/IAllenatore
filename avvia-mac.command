#!/bin/bash
# Avvia IAllenatore su un Mac con un doppio clic.
# La prima volta scarica il progetto (se manca) e installa ciò che serve.
# Compatibile con la bash 3.2 di macOS.

export PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
export NEXT_TELEMETRY_DISABLED=1
INDIRIZZO=127.0.0.1

errore() {
  echo
  echo "ERRORE: $1"
  echo "Se non riesci a risolvere, copia tutto il testo di questa finestra e invialo a chi ti aiuta."
  read -r -p "Premi Invio per chiudere. " _
  exit 1
}

echo "IAllenatore"
echo

# 1. Node.js 22 o successivo
if ! command -v node >/dev/null 2>&1; then
  open "https://nodejs.org/en/download"
  errore "manca Node.js. Ho aperto la pagina per scaricarlo: installa la versione LTS, poi riapri questo file."
fi
VERSIONE=$(node -p 'process.versions.node.split(".")[0]')
if [ "$VERSIONE" -lt 22 ]; then
  open "https://nodejs.org/en/download"
  errore "Node.js $VERSIONE è troppo vecchio, serve la versione 22 o successiva. Ho aperto la pagina per aggiornarlo."
fi

# 2. Cartella del progetto
QUI=$(cd "$(dirname "$0")" && pwd)
CARTELLA=""
for d in "$QUI" "$HOME/Desktop/IAllenatore-main" "$HOME/Desktop/IAllenatore" "$HOME/IAllenatore" "$HOME/IAllenatore-main" "$HOME/Downloads/IAllenatore-main"; do
  if [ -f "$d/package.json" ] && grep -q '"name": "iallenatore"' "$d/package.json"; then CARTELLA="$d"; break; fi
done
if [ -z "$CARTELLA" ]; then
  CARTELLA="$HOME/IAllenatore"
  [ -e "$CARTELLA" ] && errore "la cartella $CARTELLA esiste già ma non contiene il progetto. Rinominala e riprova."
  echo "Scarico il progetto in $CARTELLA"
  TEMP=$(mktemp -d) || errore "non riesco a creare una cartella temporanea."
  curl -fL --progress-bar -o "$TEMP/progetto.zip" "https://github.com/Mel0mac86/IAllenatore/archive/refs/heads/main.zip" || errore "download non riuscito. Controlla la connessione a internet."
  unzip -q "$TEMP/progetto.zip" -d "$TEMP" || errore "il file scaricato non si apre."
  mv "$TEMP/IAllenatore-main" "$CARTELLA" || errore "non riesco a creare $CARTELLA."
fi
cd "$CARTELLA" || errore "non riesco ad aprire $CARTELLA. Se il Mac chiede di accedere alla cartella, scegli Consenti."
echo "Progetto: $CARTELLA"

# 3. Componenti e dati demo, solo la prima volta
if [ ! -f node_modules/.package-lock.json ]; then
  echo "Installo i componenti. Può richiedere qualche minuto."
  npm install --no-fund --no-audit || errore "installazione dei componenti non riuscita."
fi
if [ ! -d .data ]; then
  read -r -p "Vuoi caricare i dati demo? Premi Invio per sì, scrivi n per partire da zero: " DEMO
  case "$DEMO" in
    [nN]*) ;;
    *) npm run -s db:seed || errore "caricamento dei dati demo non riuscito." ;;
  esac
fi

# 4. Porta libera, o app già aperta
PORTA=""
for p in 3210 3211 3212 3213 3214 3215; do
  if node -e 'const s=require("net").createServer();s.once("error",()=>process.exit(1));s.listen(+process.argv[1],process.argv[2],()=>s.close())' "$p" "$INDIRIZZO"; then PORTA=$p; break; fi
  if curl -s --noproxy '*' -m 5 "http://$INDIRIZZO:$p/login" | grep -q "IAllenatore"; then
    echo "L'app è già avviata."
    open "http://$INDIRIZZO:$p"
    exit 0
  fi
done
[ -z "$PORTA" ] && errore "nessuna porta libera. Riavvia il Mac e riprova."
URL="http://$INDIRIZZO:$PORTA"

# 5. Avvio: il browser si apre solo quando l'app risponde davvero
echo "Avvio l'app"
APP_URL="$URL" node node_modules/next/dist/bin/next dev -H "$INDIRIZZO" -p "$PORTA" &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null' EXIT
trap 'exit 0' INT TERM HUP
PRONTA=""
for _ in $(seq 120); do
  kill -0 "$SERVER" 2>/dev/null || errore "l'app non si è avviata: il motivo è scritto qui sopra. Se dice che un altro server è già attivo, chiudi le altre finestre del Terminale e riprova."
  if curl -s -o /dev/null --noproxy '*' -m 60 "$URL/"; then PRONTA=1; break; fi
  sleep 1
done
[ -z "$PRONTA" ] && errore "l'app non risponde."
echo
echo "Pronta: $URL"
echo "Lascia aperta questa finestra mentre usi l'app. Chiudila per spegnerla."
echo
open "$URL"
wait "$SERVER"
