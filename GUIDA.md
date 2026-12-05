# Guida rapida

La guida completa, illustrata passo per passo, è nel file **[Guida-sito.pdf](Guida-sito.pdf)**.
Qui sotto c'è la versione breve.

## A. Da Adobe Portfolio al nuovo sito (una volta sola)

1. GitHub → repository `Sito_web` → **Settings → General → Default branch** → scegli `main`.
2. **Settings → General → Danger Zone → Change visibility → Public** (necessario con l'account gratuito).
3. **Settings → Pages → Source → GitHub Actions**. Poi scheda **Actions → Pubblica il sito → Run workflow**
   e attendi la spunta verde. Torna in **Settings → Pages**, scrivi `lorenzomangini.com` in **Custom domain** e salva.
4. Namecheap → **Domain List → Manage → Advanced DNS**. Fai uno screenshot dei record esistenti.
   **Non toccare i record MX e TXT** (servono all'email).
5. Elimina i record che portano ad Adobe (`www` → `…myportfolio.com` e i record `@` di tipo A / URL Redirect) e aggiungi:

   | Type | Host | Value |
   | --- | --- | --- |
   | A Record | `@` | `185.199.108.153` |
   | A Record | `@` | `185.199.109.153` |
   | A Record | `@` | `185.199.110.153` |
   | A Record | `@` | `185.199.111.153` |
   | CNAME Record | `www` | `h9stbrn52j-ux.github.io` |

6. Dopo qualche minuto/ora: in **Settings → Pages** spunta **Enforce HTTPS**, controlla
   `https://lorenzomangini.com` e solo allora scollega il dominio da Adobe Portfolio.

## B. Aggiungere un nuovo video (3 minuti)

1. Prepara una copertina JPG orizzontale 16:9, larga circa 1600 px, con un nome semplice: `nuovo-spot.jpg`.
2. GitHub → cartella `docs/assets/img/covers` → **Add file → Upload files** → **Commit changes**.
3. Apri `content/site.json` → matita ✎ → subito dopo la riga `"projects": [` incolla:

   ```json
       {
         "title": "Nuovo Spot",
         "kind":  "Commercial",
         "role":  "Director",
         "cover": "nuovo-spot.jpg",
         "video": "https://vimeo.com/1179671398/4ad090542b"
       },
   ```

   Cambia solo i testi tra virgolette a destra dei due punti.
   `role` può essere `Director`, `Director of Photography` oppure `Director & DoP`
   (in quest'ultimo caso il lavoro compare sotto entrambi i filtri della home).
4. **Commit changes**. Dopo circa 2 minuti il sito è aggiornato.

L'indirizzo della pagina, i filtri della home e l'**animazione iniziale** si aggiornano da soli:
i fotogrammi dell'intro sono le copertine dei progetti.

### Varianti

- Video verticale: aggiungi la riga `"vertical": true` (con una virgola alla fine della riga precedente).
- Più video nella stessa pagina: `"video": ["link-uno", "link-due"]`.
- Nuovo reel nella pagina Vertical ADV: nel progetto `vertical-adv`, dentro `"blocks": [`, aggiungi `{ "reel": "link" },`.
- Cambiare l'ordine in home: sposta il blocco del progetto più in alto o più in basso.
- Togliere un progetto: cancella il suo blocco, dalla `{` alla `},`.

### Se compare una croce rossa in Actions

Il sito online resta quello di prima: non si rompe nulla. Clicca sulla croce: una riga `ERRORE`
spiega cosa manca. Di solito è una virgola o una virgoletta cancellata, oppure il nome in `"cover"`
diverso dal file caricato. Correggi e salva di nuovo.

## C. Lo Studio: modificare il sito senza scrivere codice

Apri **lorenzomangini.com/studio/** (la pagina è privata: non compare su Google e senza chiave non si può usare).

- **Prima volta**: segui i 3 passi sullo schermo per creare la chiave di accesso su GitHub, incollala e scegli il tuo **codice dello Studio** (almeno 8 caratteri). La chiave resta solo su quel dispositivo, cifrata con il codice; lo Studio chiede il codice a ogni apertura e si blocca da solo dopo 20 minuti.
- **Altri dispositivi (iPhone…)**: dal Mac, Impostazioni → Collega un altro dispositivo: inquadra il QR code e scrivi il codice di collegamento (vale 10 minuti).
- **Se perdi un dispositivo**: revoca la chiave su GitHub (Impostazioni dello Studio → Revoca la chiave) e creane una nuova.
- **Contenuti**: tutti i lavori nell'ordine della home. Trascinali per cambiare l'ordine, tocca l'occhio per nasconderli o rimetterli in home, la matita per modificarli (titolo, ruolo, copertina, video, foto, testi, crediti), «Nuovo lavoro» per aggiungerne uno.
- **Vertical ADV**: reel (aggiungi con il link, cambia ordine e copertine), loghi del carosello (con la grandezza di ognuno) e tutti i testi in italiano e inglese.
- **Pagine** e **Personalizzazione**: testo About, contatti, social, descrizioni per Google.
- **Salva** conserva le modifiche nel browser; **Pubblica** le mette online (circa un minuto).
- **Cronologia**: ogni pubblicazione è una versione; puoi tornare a una precedente con «Ripristina».
