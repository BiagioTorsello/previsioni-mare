# Il Mare Adesso

Previsioni del mare, onde, vento e cielo per la località che vuoi. Gratis, senza
registrazione, senza server: tutto gira nella pagina e usa le API gratuite di
Open-Meteo (Marine, Weather, Geocoding, Elevation) più Wikipedia/Wikimedia Commons
per le foto.

## Struttura

```
previsioni-mare/
├── index.html               la pagina (markup)
├── css/style.css            stile, temi chiaro e scuro
├── js/
│   ├── config.js            endpoint, località predefinita, scale
│   ├── state.js             stato condiviso
│   ├── utils.js             formattazione, quadranti, frasi, storage
│   ├── api.js               UNICO modulo che chiama la rete
│   ├── theme.js             tema chiaro/scuro (chiaro di default)
│   ├── geocode.js           ricerca località con suggerimenti
│   ├── favorites.js         località salvate nel browser
│   ├── photos.js            foto della località (Wikipedia/Commons)
│   ├── notes.js             nota personale legata alla località
│   ├── coast.js             frase sull'incidenza dell'onda sulla costa
│   ├── render.js            UNICO modulo che scrive nella pagina
│   └── main.js              cablaggio: eventi, avvio, refresh
└── README.md
```

Regole di ogniamento: `api.js` è l'unico che parla con la rete, `render.js` l'unico
che tocca la pagina, `main.js` solo collega. Per cambiare il punto di partenza o le
scale: `js/config.js`.

## Pubblicazione su GitHub Pages

1. Crea un repository pubblico (`previsioni-mare`) e carica tutti i file e le cartelle
   mantenendo la struttura sopra (su GitHub web: *Add file → Create new file*; scrivendo
   `css/style.css` come nome della cartella le directory si creano da sole).
2. *Settings → Pages → Build and deployment*: Source **Deploy from a branch**,
   branch `main`, cartella **/ (root)** → *Save*.
3. Il sito sarà a `https://TUOUTENTE.github.io/previsioni-mare/`.

Niente workflow, niente permessi da concedere: la pagina interroga le API in diretta
ad ogni visita e si autoaggiorna ogni 30 minuti se resta aperta.

## Test in locale

I moduli ES (`type="module"`) funzionano da `https://` e da un server locale, ma alcuni
browser li bloccano se la pagina è aperta con doppio clic (`file://`). In quel caso:

```
python -m http.server 8000
```

nella cartella del progetto, poi apri `http://localhost:8000`. Oppure pubblica
direttamente e guarda il sito su GitHub Pages.

## Onestà delle stime

- I valori sono di modello a griglia (celle di qualche km): parlano del mare al largo,
  non della spiaggia.
- L'incidenza dell'onda sulla costa è stimata automaticamente dalla geometria del
  terreno attorno al punto: quando la stima non è affidabile la frase resta generica.
- Le maree non sono incluse: nel Mediterraneo l'escursione è di pochi centimetri e
  Open-Meteo non le fornisce.
- Le foto provengono da Wikipedia e Wikimedia Commons con attribuzione in ogni
  didascalia; se per una località non ve ne sono, la fascia non appare.

## Sicurezza

I dati sono stime di modello: correnti, fondale, onde riflesse e raffiche locali non
sono rappresentati. Usa i numeri per il contesto, non come autorizzazione a entrare
in acqua. In caso di dubbio, non entrare.
