# 📟 MANUALE OPERATIVO ROBCO INDUSTRIES
**Oggetto:** Creazione e Integrazione di Olonastri (File JSON)
**Sistema Operativo:** RobCo Unified OS 810.4

---

## 1. CONTESTO: A COSA SERVE QUESTO FILE?
Questo manuale è la guida di riferimento per la creazione di nuovi contenuti (definiti gergalmente **"Olonastri"**) per il Simulatore di Terminale RobCo. 

Il simulatore non è un programma chiuso, ma un "motore" dinamico che carica contenuti dall'API. Per aggiungere una nuova storia, un nuovo log di un Vault o un menu di controllo di un reattore, non devi toccare il codice del sito: crea il file JSON seguendo le regole di questo documento e caricalo nel backoffice tramite le API. Il terminale si occuperà di tradurlo nell'iconica interfaccia a fosfori verdi.

> **Guida canonica per l'authoring API-backed:** vedi `reference/terminal-authoring-guide.md` per le istruzioni complete su come creare, importare e aggiornare olonastri tramite le API (`POST /campaigns/:id/terminals`, `PUT /terminals/:id`, ecc.).

---

## 2. REGISTRARE UN OLONASTRO (Flusso API/Backoffice)
I contenuti non risiedono più in file statici ma vengono gestiti tramite le API del backoffice. Per registrare un nuovo olonastro:

1. Prepara il file JSON dell'olonastro (struttura descritta nelle sezioni seguenti).
2. Scegli o crea la **campagna** a cui appartiene (endpoint `POST /campaigns`).
3. Importa l'olonastro nella campagna: `POST /campaigns/:id/terminals/import` con il corpo JSON del terminale.
4. L'olonastro appare immediatamente nel terminale per la campagna selezionata.

Per aggiornare un olonastro esistente usa `PUT /terminals/:id`; per esportarlo usa `POST /terminals/:id/export`.

> **Nota:** il vecchio flusso basato su `dati/manifest.json` e sulla cartella `dati/` è stato rimosso. Tutti i contenuti vivono ora nel database e sono serviti dall'API.

## 3. LA STRUTTURA DEI CONTENUTI (Formato JSON)
Il "cuore" del tuo olonastro è il corpo JSON. Il sistema utilizza una struttura a "nodi" (o schermate). Ogni nodo ha un ID univoco e contiene due cose:

Il testo da mostrare a schermo.

Le scelte (pulsanti) che portano ad altri nodi.

### Regola d'oro: Il Nodo "start"
Il terminale, quando carica un olonastro, cerca sempre un nodo chiamato "start". Se non lo trova, andrà in errore. Questo è il punto di ingresso della tua storia.

### Come impostare la schermata iniziale (Intestazione)
Per mantenere l'immersione nell'universo di Fallout, il nodo "start" dovrebbe sempre avere un'intestazione in stile terminale. I testi supportano il formato Markdown, quindi puoi usare # per i titoli.

Ecco l'intestazione standard consigliata da incollare all'inizio del testo del nodo "start":

```markdown
# ROBCO INDUSTRIES (TM) TERMLINK
PORTALE DI ACCESSO RISERVATO
---------------------------------------
STATO: CONNESSO AL DATABASE LOCALE
UTENTE: [INSERIRE NOME O RUOLO]
---------------------------------------

Benvenuto nel sistema. Inserire comando.
```

## 4. ESEMPIO COMPLETO DI UN OLONASTRO
Ecco come appare un file .json completo e pronto per essere importato tramite l'API (vedi sezione 2).

```json
{
  "start": {
    "text": "# ROBCO INDUSTRIES (TM) TERMLINK\nPORTALE DI ACCESSO RISERVATO\n---------------------------------------\nSTATO: CONNESSO AL DATABASE LOCALE\nUTENTE: AMMINISTRATORE\n---------------------------------------\n\nSelezionare l'archivio desiderato:",
    "choices": [
      { "label": "Leggi il Diario Personale", "target": "diario_1" },
      { "label": "Controllo Porte di Sicurezza", "target": "porte" }
    ]
  },
  "diario_1": {
    "text": "## DIARIO - 23 OTTOBRE 2077\n\nI telegiornali parlano di esplosioni a New York e in Pennsylvania. Ho detto a mia moglie di preparare le valigie per il Vault.\n\nSpero solo che ci facciano entrare.",
    "choices": []
  },
  "porte": {
    "text": "## CONTROLLO PORTE\n\n**ATTENZIONE:** Il sistema idraulico è bloccato. Richiesto override manuale dal Terminale Principale.",
    "choices": [
      { "label": "Forza Riavvio Sistema (Richiede Password)", "target": "errore_password" }
    ]
  },
  "errore_password": {
    "text": "### ACCESSO NEGATO\n\nPassword errata. Tre tentativi rimasti prima del blocco di sicurezza.",
    "choices": []
  }
}
```

### Note finali per la formattazione:
Usa \n per indicare al sistema di andare a capo (è obbligatorio nel formato JSON puro).

Il tasto "[ Torna al menu precedente ]" non va inserito manualmente nelle choices: il sistema lo genera in automatico in fondo alla lista per permettere di navigare indietro.

Se un nodo ha l'array "choices": [] vuoto, apparirà solo il testo e il tasto per tornare indietro.

---

## 5. STATO E VARIANTI (Phase 2 — Olonastri Dinamici)
Il sistema supporta olonastri con stato persistente lato server. Questo permette di costruire storie che si ricordano delle scelte del giocatore.

### 5.1 Dichiarazione delle variabili (blocco "state")
Ogni olonastro può dichiarare variabili nei due scope supportati:

- "local": variabili specifiche del terminale corrente (si azzerano uscendo dal terminale).
- "global": variabili condivise a livello di campagna (persistono tra terminali diversi).

Esempio di blocco "state" nell'olonastro:

```json
"state": {
  "local": {
    "visitato":  { "type": "bool",   "default": false },
    "contatore": { "type": "number", "default": 0     }
  },
  "global": {
    "karma": { "type": "number", "default": 0 }
  }
}
```

I tipi supportati sono: "bool", "number", "string", "enum".

### 5.2 Varianti condizionali (campo "variants" su un nodo)
Un nodo può avere più varianti. Il sistema mostra la prima variante la cui condizione è vera, o la variante "default: true" se nessuna corrisponde. Se non ci sono varianti valide, viene mostrato il testo base del nodo.

Ogni variante può sovrascrivere "text" e/o "choices". I campi omessi ereditano dal nodo base.

Formato di una condizione (foglia):
{ "var": "local.nome_variabile", "op": "eq", "value": valore }

Operatori disponibili: eq (uguale), neq (diverso), gt (maggiore), gte (maggiore o uguale),
lt (minore), lte (minore o uguale), in (valore presente nell'array).

Combinatori: { "and": [...] }, { "or": [...] }, { "not": { ... } }.
Le liste vuote: "and": [] = true, "or": [] = false.

Esempio di nodo con varianti:

```json
"inizio": {
  "text": "Testo base (nessuna variante corrisponde).",
  "variants": [
    {
      "condition": { "var": "local.visitato", "op": "eq", "value": true },
      "text": "Sei già stato qui prima."
    },
    {
      "default": true,
      "text": "Prima visita rilevata."
    }
  ],
  "choices": [...]
}
```

IMPORTANTE: le varianti vengono valutate sullo snapshot corrente PRIMA dell'invio delle mutazioni
on_enter. Il testo mostrato riflette lo stato precedente all'entrata nel nodo.

### 5.3 Mutazioni all'entrata di un nodo (campo "on_enter")
Quando il sistema entra in un nodo, può inviare automaticamente una lista di mutazioni al server.
Le mutazioni "local.*" vanno al terminale corrente; le mutazioni "global.*" vanno alla campagna.

Tipi di mutazione:
- { "op": "set",       "var": "local.nome", "value": valore }
- { "op": "increment", "var": "global.nome", "value": numero }
- { "op": "decrement", "var": "global.nome", "value": numero }
- { "op": "toggle",    "var": "local.nome" }

Esempio:

```json
"stanza_nord": {
  "text": "Sei entrato nella stanza nord.",
  "on_enter": [
    { "op": "set",       "var": "local.visitato_nord", "value": true },
    { "op": "increment", "var": "global.karma",         "value": 1   }
  ],
  "choices": [...]
}
```

Le mutazioni sono atomiche per scope (un'unica richiesta per local, una per global).
In caso di rifiuto del server (4xx), il sistema riaggiorna lo stato e ri-visualizza il nodo.

### 5.4 Mutazioni alla selezione di una scelta (campo "set" su una choice)
Una scelta può portare mutazioni di stato prima di navigare al nodo successivo.

Esempio:

```json
"choices": [
  {
    "label": "Aiuta il personaggio",
    "target": "nodo_successivo",
    "set": [
      { "op": "set",       "var": "local.ha_aiutato", "value": true },
      { "op": "increment", "var": "global.karma",      "value": 5   }
    ]
  }
]
```

### 5.5 Backward compatibility
Gli olonastri senza blocco "state" e senza "variants"/"on_enter"/"set" continuano a funzionare
esattamente come prima. Nessuna richiesta di stato viene inviata al server durante la sessione.

---

## 6. COMPONENTI DI INPUT (Phase 3 — Nodi con campo testuale)
Il sistema supporta nodi con un campo di testo libero (input component). Anziché mostrare pulsanti
di scelta, il nodo mostra un campo di inserimento testo in stile CRT: il giocatore digita un valore,
preme Invio (o il pulsante [ INVIA ]), e il motore scrive il valore in una variabile di stato, poi
naviga verso un nodo in base a condizioni valutate sul valore appena scritto.

### 6.1 Dichiarazione di un input component
Si aggiunge un array "components" al nodo. Ogni voce con "type": "input" descrive un campo testuale.
Un nodo può avere al massimo un input component. Se il nodo dichiara anche "choices", i pulsanti di
scelta vengono ignorati quando è presente l'input component.

Forma base:

```json
"id-nodo": {
  "text": "Testo visualizzato prima del campo.",
  "components": [
    {
      "type": "input",
      "placeholder": "Testo segnaposto nel campo",
      "set": "local.nome_variabile",
      "branches": [
        { "when": { "var": "local.nome_variabile", "op": "eq", "value": "valore_atteso" }, "target": "nodo-ok" },
        { "default": true, "target": "nodo-fallback" }
      ]
    }
  ]
}
```

Campi obbligatori dell'input component:
- "type": "input"          — discriminatore, valore fisso.
- "placeholder": "..."     — testo segnaposto nel campo (in italiano).
- "set": "local.X"        — variabile di stato in cui scrivere il valore. DEVE essere dichiarata
                             nel blocco "state" dell'olonastro. Può essere "local.*" o "global.*".
- "branches": [...]        — lista ordinata di rami di navigazione (vedi 6.2).

### 6.2 Rami di navigazione (branches)
Dopo che il server ha accettato la mutazione (2xx), il motore valuta i rami in ordine:
- La prima voce con "when" vera determina il nodo di destinazione.
- La voce con "default": true è il fallback se nessuna condizione è vera.
- Se non esiste nessun ramo valido e nessun default, il motore mostra un errore inline e non naviga.

La grammatica delle condizioni è identica a quella usata per le varianti (§5.2):
foglie { "var", "op", "value" } e combinatori "and"/"or"/"not".

Esempio tipico — codice di accesso:

```json
"branches": [
  { "when": { "var": "local.codice", "op": "eq", "value": "58874645" }, "target": "accesso-ok" },
  { "default": true, "target": "accesso-negato" }
]
```

### 6.3 Semantica del valore inviato
Il valore è sempre inviato come stringa grezza (nessun trim, nessuna conversione numerica).
Il server valida il tipo contro la variabile dichiarata nel blocco "state":
- Variabile "type": "string" — accetta qualsiasi valore non vuoto.
- Variabile "type": "enum"   — accetta solo i valori dichiarati nell'enum; un valore fuori lista
                               produce un 4xx (il nodo viene ri-renderizzato con il campo vuoto).
- Variabile "type": "number" — NON supportata da input component in Phase 3; il server risponde
                               con 4xx e il nodo viene ri-renderizzato.

Un campo vuoto non invia nessuna richiesta al server e non naviga da nessuna parte.

### 6.4 Gestione degli errori
- Rifiuto 4xx (es. valore fuori enum): il sistema riaggiorna lo stato e ri-mostra il nodo con il
  campo vuoto. Il valore digitato viene perso perché era semanticamente errato.
- Errore di rete o 5xx: appare un messaggio "ERRORE STATO" sopra il campo. Il valore digitato
  rimane nel campo così il giocatore può riprovare senza riscrivere.
- Nessun ramo valido (bug dell'olonastro): appare un messaggio "ERRORE LOGICA" e il campo rimane
  montato senza navigare.

### 6.5 Tastiera e navigazione
- Il campo riceve il focus automaticamente dopo il completamento dell'animazione di testo.
- Invio nel campo = invio del valore.
- ArrowDown / ArrowUp = sposta il focus tra [campo, [ INVIA ], torna/disconnetti].
- Escape = torna al nodo precedente (se c'è storico) oppure disconnette il terminale.
