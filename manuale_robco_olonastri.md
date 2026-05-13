# 📟 Manuale Operativo RobCo Industries

**Oggetto:** Creazione e Integrazione di Olonastri (file JSON)
**Sistema Operativo:** RobCo Unified OS 810.4

---

## 1. Introduzione

### 1.1 A cosa serve questo manuale

Questa è la guida di riferimento per la creazione di nuovi contenuti — detti **"Olonastri"** — per il Simulatore di Terminale RobCo.

Il simulatore **non è un programma chiuso**, ma un motore dinamico che legge file di testo esterni. Questo significa che per aggiungere una nuova storia, un log di Vault, o un menu di controllo di un reattore, **non devi modificare il codice del sito**: ti basta creare un file `.json` seguendo le regole di questo documento e registrarlo nell'indice centrale. Il terminale si occuperà di tradurlo nell'iconica interfaccia a fosfori verdi.

### 1.2 Architettura del sistema

Il sistema è composto da tre livelli:

```
┌─────────────────────────────────────────────┐
│   IL MOTORE (codice del simulatore)         │
│   Non va mai toccato                        │
└─────────────────────────────────────────────┘
                    ↓ legge
┌─────────────────────────────────────────────┐
│   IL MANIFEST (dati/manifest.json)          │
│   Indice/menu principale degli olonastri    │
└─────────────────────────────────────────────┘
                    ↓ punta a
┌─────────────────────────────────────────────┐
│   GLI OLONASTRI (dati/*.json)               │
│   I singoli contenuti, strutturati a nodi   │
└─────────────────────────────────────────────┘
```

### 1.3 Workflow per aggiungere un nuovo olonastro

1. Crea un nuovo file `.json` dentro la cartella `dati/`.
2. Strutturalo a nodi, includendo obbligatoriamente un nodo `start`.
3. Registralo nel `manifest.json` aggiungendo una nuova voce.
4. Il pulsante apparirà nel menu di avvio del terminale.

---

## 2. Il Manifest (`dati/manifest.json`)

Il manifest è un **elenco** (array JSON) che funge da menu di avvio del terminale. Ogni voce dell'elenco corrisponde a un pulsante che l'utente vedrà nella schermata principale.

### 2.1 Struttura di una voce

Ogni voce è un oggetto con due campi:

| Campo  | Tipo   | Descrizione                                                    |
|--------|--------|----------------------------------------------------------------|
| `file` | string | Nome esatto del file `.json` presente nella cartella `dati/`.  |
| `nome` | string | Etichetta del pulsante mostrata nel terminale.                 |

### 2.2 Esempio completo

```json
[
  {
    "file": "vault_101_logs.json",
    "nome": "Log del Sovrintendente - Vault 101"
  },
  {
    "file": "terminale_medico.json",
    "nome": "Sistema Med-Tek (Sede Centrale)"
  }
]
```

### 2.3 Regole sintattiche

- L'intero file deve essere racchiuso tra parentesi quadre `[ ... ]`.
- Ogni oggetto è separato dal successivo da una **virgola**.
- L'**ultimo** oggetto della lista **non** va seguito da virgola (errore comune che rompe il JSON).

---

## 3. Struttura di un Olonastro (`dati/*.json`)

Ogni olonastro è un file JSON costruito come una **mappa di nodi**. Ogni nodo rappresenta una schermata del terminale e contiene:

- Un **testo** da visualizzare.
- Un elenco di **scelte** (pulsanti) che portano ad altri nodi.

### 3.1 Anatomia di un nodo

```json
"id_nodo": {
  "text": "Testo mostrato a schermo",
  "choices": [
    { "label": "Etichetta del pulsante", "target": "id_altro_nodo" }
  ]
}
```

| Campo     | Tipo   | Descrizione                                                                    |
|-----------|--------|--------------------------------------------------------------------------------|
| `text`    | string | Contenuto testuale del nodo. Supporta Markdown (titoli, grassetto, liste...).  |
| `choices` | array  | Lista di pulsanti. Può essere vuota (`[]`) se è una schermata finale.          |

Ogni scelta dentro `choices` è un oggetto con:

| Campo    | Tipo   | Descrizione                                                       |
|----------|--------|-------------------------------------------------------------------|
| `label`  | string | Testo mostrato sul pulsante.                                      |
| `target` | string | ID del nodo a cui il pulsante porta (deve esistere nel file).     |

### 3.2 Regola d'oro: il nodo `start`

Il terminale, quando carica un olonastro, **cerca sempre un nodo chiamato `start`**. Se non lo trova, va in errore.

`start` è quindi il punto di ingresso obbligatorio della tua storia.

### 3.3 Intestazione consigliata per il nodo `start`

Per mantenere l'immersione, il nodo `start` dovrebbe sempre aprirsi con un'intestazione in stile terminale. Dato che `text` supporta Markdown, puoi usare `#` per i titoli e `\n` per andare a capo.

Modello standard da incollare all'inizio del `text` del nodo `start`:

```
# ROBCO INDUSTRIES (TM) TERMLINK
PORTALE DI ACCESSO RISERVATO
---------------------------------------
STATO: CONNESSO AL DATABASE LOCALE
UTENTE: [INSERIRE NOME O RUOLO]
---------------------------------------

Benvenuto nel sistema. Inserire comando.
```

Ricorda: nel JSON questo testo va su un'unica riga, con `\n` al posto degli a capo (vedi esempio sotto).

### 3.4 Schermate terminali (foglie)

Un nodo che è un punto morto narrativo — ad esempio una nota finale, un errore, un log letto fino in fondo — ha semplicemente `"choices": []` (array vuoto). Il sistema mostrerà solo il testo e il pulsante automatico per tornare indietro.

---

## 4. Esempio completo di Olonastro

File di esempio salvato come `dati/esempio.json`:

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

### Flusso di navigazione dell'esempio

```
                    [ start ]
                   /         \
                  ↓           ↓
            [ diario_1 ]   [ porte ]
                              ↓
                      [ errore_password ]
```

---

## 5. Riferimento Markdown supportato nel campo `text`

Dato che il campo `text` viene interpretato come Markdown, puoi sfruttare la formattazione per dare ritmo e gerarchia ai tuoi olonastri.

| Sintassi               | Risultato                       |
|------------------------|---------------------------------|
| `# Titolo`             | Titolo grande (H1)              |
| `## Sottotitolo`       | Titolo medio (H2)               |
| `### Sotto-sottotitolo`| Titolo piccolo (H3)             |
| `**testo**`            | **Grassetto**                   |
| `*testo*`              | *Corsivo*                       |
| `---`                  | Linea orizzontale separatrice   |
| `- voce`               | Elemento di lista puntata       |
| `\n`                   | A capo (obbligatorio nel JSON)  |

---

## 6. Regole e accortezze finali

### 6.1 Caratteri speciali nel JSON

- **A capo:** usa sempre `\n`. Il JSON puro non accetta a capo letterali dentro le stringhe.
- **Virgolette:** se devi inserire una `"` dentro un testo, va preceduta da backslash: `\"`.
- **Apostrofi:** in italiano si usano molto. Nel JSON l'apostrofo `'` non va escapato, ma fai attenzione che il sistema operativo o l'editor non lo trasformi automaticamente in apostrofo tipografico (`’`), che potrebbe rendere male a schermo.

### 6.2 Pulsante "Torna indietro"

**Non inserirlo manualmente** in `choices`: il sistema lo genera automaticamente in fondo a ogni lista di scelte, così l'utente può sempre navigare a ritroso.

### 6.3 Validare il file prima del caricamento

Un errore di virgola o di parentesi rende l'intero file illeggibile dal terminale. Prima di registrare un olonastro nel manifest, **incollalo in un validatore JSON online** (es. jsonlint.com) per assicurarti che la sintassi sia corretta.

### 6.4 Convenzioni per gli ID dei nodi

- Usa solo lettere minuscole, numeri e `_` (underscore).
- Niente spazi, niente accenti, niente caratteri speciali.
- Scegli nomi descrittivi: `log_dottor_braun` è meglio di `nodo3`.

### 6.5 Controlli prima di pubblicare

Checklist veloce:

- [ ] Esiste un nodo `start`.
- [ ] Tutti i `target` puntano a un nodo realmente esistente nel file.
- [ ] Il JSON è sintatticamente valido (nessuna virgola di troppo o mancante).
- [ ] Il file è registrato nel `manifest.json`.
- [ ] Il nome del file nel manifest coincide esattamente con quello nella cartella `dati/` (attenzione a maiuscole/minuscole).

---

*RobCo Industries — "Quality is our middle name." ™*
