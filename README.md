# IAllenatore

Gestionale SaaS per personal trainer. Ogni trainer ha il proprio spazio isolato; ogni cliente crea il proprio profilo, collegato a un trainer già registrato.

- **Trainer**: clienti, schede (a mano, da modello o da bozza IA), agenda con sedute ricorrenti, registro pagamenti, statistiche dei clienti in tempo reale, chat.
- **Cliente**: scheda del giorno, serie da spuntare con i dischi da caricare, progressi, misure, chat con il trainer.
- **SaaS**: prova di 14 giorni, piani Starter e Pro via Stripe. A prova scaduta l'account passa in sola lettura.

Next.js, TypeScript, Drizzle, Postgres, Tailwind.

## Avvio in locale

Serve solo Node 22 o successivo: senza `DATABASE_URL` si usa un database incorporato in `.data/`.

```bash
npm install
npm run db:seed   # facoltativo: dati demo, da lanciare a server spento
npm run dev
```

Su Mac basta aprire `avvia-mac.command`: installa ciò che serve, avvia l'app su `http://127.0.0.1:3210` e apre il browser quando è pronta. Se macOS lo blocca perché scaricato da internet, lancialo dal Terminale con `bash avvia-mac.command`.

Account demo: `trainer@example.com`, `cliente@example.com` e `giulia@example.com` (richiesta in attesa), password `demo-password`.

Senza chiavi esterne l'app funziona: il generatore IA e gli abbonamenti risultano disattivati, le email finiscono nel log.

## Come si collegano cliente e trainer

- **Il cliente si registra** da `/registrati/cliente`, sceglie il trainer e invia la richiesta. Il trainer la accetta o la rifiuta; prima di accettare vede solo nome, email, obiettivo e messaggio.
- **Il trainer invita** un cliente che ha già inserito, dalla pagina del cliente.

La ricerca mostra solo i trainer che hanno scelto di comparire. Gli altri si trovano con il codice di 8 caratteri o il link nelle loro impostazioni.

## Tempo reale

Le pagine ascoltano `/api/eventi` (Server-Sent Events) e si aggiornano da sole a ogni serie spuntata, misura o messaggio. Gli eventi passano da `LISTEN/NOTIFY` di Postgres, quindi funzionano anche con più istanze. Se il canale cade, le pagine si riallineano ogni minuto.

- L'hosting deve consentire connessioni aperte per 5 minuti e risposte non bufferizzate.
- Con un pooler in modalità transazione serve anche `DATABASE_DIRECT_URL`.

## Mettere online

1. Crea un database Postgres e imposta le variabili di `.env.example`.
2. Applica le migrazioni con `DATABASE_URL=... npm run db:migrate`, a ogni rilascio.
3. `npm run build && npm start`. `/api/salute` risponde 200 quando app e database funzionano.
4. **Stripe**: crea due prezzi mensili ricorrenti (gli importi mostrati sono in `src/lib/plans.ts`), attiva il portale clienti con il cambio piano e punta un webhook a `/api/stripe/webhook` con gli eventi `customer.subscription.created`, `.updated` e `.deleted`.
5. **Email**: verifica il dominio su Resend. Senza, il recupero password non arriva a nessuno.
6. **IA**: crea una chiave API Anthropic. Il modello è impostato in `src/lib/ai.ts` e prevede la conservazione dei dati per 30 giorni.

La generazione di una bozza può superare il minuto: l'hosting deve consentire richieste di almeno 5 minuti.

## Dati sulla salute

Limitazioni fisiche, misure e allenamenti sono dati particolari per il GDPR. L'app raccoglie il consenso alla registrazione o all'invito, esporta ed elimina i dati di ogni cliente, e non invia all'IA nome e contatti. Quando il trainer elimina un cliente, sparisce anche il suo accesso, salvo che segua un altro percorso. Prima di vendere il servizio servono comunque informativa privacy, termini di servizio e nomina a responsabile del trattamento, **non inclusi**.

## Verifiche

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e   # richiede Playwright con Chromium
```

Il test end-to-end usa un finto server IA e, se `DATABASE_URL` è impostata, quel database (già migrato): non puntarlo alla produzione.

## Non ancora presenti

Cancellazione autonoma dell'account (trainer e cliente), verifica dell'email alla registrazione, allegati e notifiche push nella chat, piani alimentari, foto dei progressi, incassi online dai clienti, promemoria automatici.
