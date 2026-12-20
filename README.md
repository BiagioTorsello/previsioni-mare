# 🌊 Il Mare Adesso

**Il mare, le onde e il vento. Tutto quello che vuoi sapere sulle condizioni marine, in un'unica pagina.**

Il Mare Adesso è una piccola applicazione web gratuita che permette di consultare le previsioni del mare, le condizioni del vento e del cielo per qualsiasi località.

Nessuna registrazione, nessun account e nessun server da gestire: tutto funziona direttamente nel browser, utilizzando le API gratuite di [Open-Meteo](https://open-meteo.com/) e i contenuti fotografici di Wikipedia e Wikimedia Commons.

## ✨ Funzionalità

- 🌊 **Previsioni marine:** altezza, periodo e direzione delle onde.
- 💨 **Vento:** velocità, raffiche e direzione.
- ☀️ **Condizioni meteo:** informazioni sul cielo e sulle condizioni atmosferiche.
- 📍 **Ricerca località:** ricerca geografica con suggerimenti.
- ⭐ **Preferiti:** possibilità di salvare le località direttamente nel browser.
- 🖼️ **Fotografie:** immagini delle località provenienti da Wikipedia e Wikimedia Commons, con relativa attribuzione.
- 📝 **Note personali:** una nota associata a ciascuna località.
- 🧭 **Incidenza delle onde sulla costa:** una stima dell'orientamento dell'onda rispetto alla conformazione della costa.
- 🌓 **Tema chiaro e scuro:** interfaccia personalizzabile, con tema chiaro predefinito.
- 🔄 **Aggiornamento automatico:** le previsioni vengono aggiornate ogni 30 minuti se la pagina rimane aperta.

## 🛠️ Tecnologie e API

Il progetto utilizza esclusivamente servizi accessibili gratuitamente:

| Servizio | Utilizzo |
|---|---|
| Open-Meteo Marine API | Dati e previsioni marine |
| Open-Meteo Weather API | Dati meteorologici |
| Open-Meteo Geocoding API | Ricerca delle località |
| Open-Meteo Elevation API | Dati altimetrici del terreno |
| Wikipedia / Wikimedia Commons | Fotografie e informazioni sulle località |

Non è necessario configurare chiavi API o servizi backend.

## 📁 Struttura del progetto

```text
previsioni-mare/
│
├── index.html                 # Struttura HTML della pagina
│
├── css/
│   └── style.css              # Stili e temi chiaro/scuro
│
├── js/
│   ├── config.js              # Endpoint, località predefinita e scale
│   ├── state.js               # Stato condiviso dell'applicazione
│   ├── utils.js               # Formattazione, quadranti e funzioni utili
│   ├── api.js                 # Unico modulo che comunica con le API
│   ├── theme.js               # Gestione del tema
│   ├── geocode-bootstrap.js   # Caricamento lazy della ricerca
│   ├── geocode.js             # Ricerca località e suggerimenti
│   ├── favorites.js           # Gestione delle località preferite
│   ├── photos.js              # Recupero delle fotografie
│   ├── notes.js               # Note personali per località
│   ├── coast.js               # Stima dell'incidenza delle onde sulla costa
│   ├── render.js              # Unico modulo che aggiorna la pagina
│   └── main.js                # Avvio, eventi e aggiornamenti
│
└── README.md                  # Documentazione del progetto
```

### Architettura

Il progetto segue una struttura modulare, con responsabilità ben separate:

- **`api.js`** è l'unico modulo autorizzato a effettuare richieste di rete.
- **`render.js`** è l'unico modulo che modifica il DOM e aggiorna l'interfaccia.
- **`main.js`** si occupa esclusivamente di collegare i moduli, gestire gli eventi e coordinare l'avvio e gli aggiornamenti.

Questa organizzazione rende il codice più semplice da leggere, mantenere e modificare.

Per cambiare la località iniziale o personalizzare le scale utilizzate nell'applicazione, è sufficiente intervenire su:

```text
js/config.js
```

## 🚀 Pubblicazione su GitHub Pages

Il progetto può essere pubblicato gratuitamente tramite GitHub Pages, senza configurare server o workflow aggiuntivi.

### 1. Crea il repository

- Accedi a [GitHub](https://github.com/).
- Crea un nuovo repository pubblico chiamato `previsioni-mare`.
- Carica tutti i file e le cartelle mantenendo esattamente la struttura indicata sopra.

Puoi creare i file direttamente dall'interfaccia web di GitHub tramite **Add file → Create new file**. Inserendo, ad esempio, `css/style.css` come nome del file, GitHub creerà automaticamente la cartella necessaria.

### 2. Attiva GitHub Pages

Nel repository:

1. Apri **Settings → Pages**.
2. Nella sezione **Build and deployment**, seleziona `Deploy from a branch`.
3. Scegli il branch `main`.
4. Seleziona la cartella `/ (root)`.
5. Premi **Save**.

### 3. Visita il sito

Dopo la pubblicazione, il sito sarà disponibile all'indirizzo:

```text
https://TUOUTENTE.github.io/previsioni-mare/
```

Sostituisci `TUOUTENTE` con il tuo username GitHub.

Non sono necessari workflow, permessi aggiuntivi o configurazioni backend: le richieste alle API vengono effettuate direttamente dal browser di chi visita la pagina.

## 💻 Esecuzione in locale

Il progetto utilizza moduli JavaScript ES (`type="module"`).

Per questo motivo, alcuni browser potrebbero bloccare il caricamento dei moduli se la pagina viene aperta direttamente tramite `file://`.

Per eseguire correttamente il progetto in locale, apri un terminale nella cartella principale e avvia un semplice server Python:

```bash
python -m http.server 8000
```

Successivamente, apri il browser all'indirizzo:

**http://localhost:8000**

In alternativa, puoi pubblicare direttamente il progetto su GitHub Pages e consultarlo online.

## 📊 Attendibilità e limiti delle previsioni

È importante conoscere la natura dei dati utilizzati e i limiti delle stime.

- **Risoluzione dei dati:** le previsioni provengono da modelli meteorologici e marini a griglia, con celle di alcuni chilometri. I valori descrivono principalmente le condizioni del mare al largo e non necessariamente quelle presenti sulla singola spiaggia.
- **Incidenza delle onde sulla costa:** l'applicazione elabora una stima basata sulla geometria del terreno circostante. Quando i dati disponibili non consentono una valutazione sufficientemente affidabile, viene mostrata una descrizione generica.
- **Maree:** attualmente non sono incluse. Le maree non vengono fornite dai servizi Open-Meteo utilizzati dal progetto.
- **Fotografie:** le immagini provengono da Wikipedia e Wikimedia Commons. Le relative attribuzioni sono riportate nelle didascalie. Se non sono disponibili immagini adatte a una località, la sezione fotografica non viene visualizzata.

## ⚠️ Sicurezza e responsabilità

Le informazioni mostrate da Il Mare Adesso hanno finalità esclusivamente informative.

I dati dei modelli non rappresentano necessariamente tutte le condizioni effettive del mare. In particolare, non vengono descritte in modo completo:

- Correnti marine.
- Caratteristiche e variazioni del fondale.
- Onde riflesse.
- Raffiche di vento locali.
- Condizioni specifiche della battigia e della zona di balneazione.

**Le previsioni non costituiscono una valutazione di sicurezza e non devono essere utilizzate come autorizzazione a entrare in acqua.**

Prima di qualsiasi attività in mare, verifica sempre le condizioni locali e le eventuali indicazioni delle autorità competenti.

In caso di dubbio, non entrare in acqua.

---

## 💙 Un progetto semplice, gratuito e accessibile

Il Mare Adesso nasce con un obiettivo: rendere le informazioni sul mare facilmente accessibili a tutti, senza registrazioni, abbonamenti o complicazioni.

Apri la pagina, scegli una località e scopri cosa succede in mare.

**Buon vento e buon mare! 🌊**