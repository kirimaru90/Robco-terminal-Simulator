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

Il manifest è un **elenco** (array JSON) che funge da menu di avvio del terminale. Ogni voce dell'elenco corrisponde a un possibile archivio che l'utente può caricare.

### 2.1 Struttura di una voce

Ogni voce è un oggetto con i seguenti campi:

| Campo    | Tipo    | Obbligatorio | Descrizione                                                                   |
|----------|---------|:------------:|-------------------------------------------------------------------------------|
| `file`   | string  | ✓            | Nome esatto del file `.json` presente nella cartella `dati/`.                 |
| `nome`   | string  | ✓            | Etichetta del pulsante (se pubblico) o nome segreto da digitare (se nascosto).|
| `public` | boolean |              | Se `true`, l'olonastro è visibile come pulsante nel menu. Se assente o `false`, è nascosto. |

### 2.2 Olonastri pubblici e nascosti

Il terminale divide gli olonastri in due categorie in base al campo `public`:

- **Pubblici** (`"public": true`): appaiono come pulsanti cliccabili nella schermata di avvio.
- **Nascosti** (campo `public` assente o non `true`): non compaiono nel menu visibile. Per accedervi, l'utente deve digitare il loro `nome` esatto nel campo di testo riservato in fondo alla schermata di avvio e premere `[ CARICA ]`. La ricerca è case-insensitive.

Questo meccanismo permette di creare contenuti segreti accessibili solo a chi conosce il nome corretto — un archivio classificato, una direttiva nascosta, un easter egg.

### 2.3 Esempio completo

```json
[
  {
    "file": "vault_101_logs.json",
    "nome": "Log del Sovrintendente - Vault 101",
    "public": true
  },
  {
    "file": "terminale_medico.json",
    "nome": "Sistema Med-Tek (Sede Centrale)",
    "public": true
  },
  {
    "file": "direttiva_omega.json",
    "nome": "Direttiva Omega"
  }
]
```

In questo esempio, i primi due olonastri appaiono come pulsanti. Il terzo (`direttiva_omega.json`) è nascosto: per caricarlo occorre digitare esattamente `Direttiva Omega` nel campo testo.

### 2.4 Regole sintattiche

- L'intero file deve essere racchiuso tra parentesi quadre `[ ... ]`.
- Ogni oggetto è separato dal successivo da una **virgola**.
- L'**ultimo** oggetto della lista **non** va seguito da virgola (errore comune che rompe il JSON).

---

## 3. Struttura di un Olonastro (`dati/*.json`)

Ogni olonastro è un file JSON costruito come una **mappa di nodi**. Ogni nodo rappresenta una schermata del terminale e contiene:

- Un **testo** da visualizzare.
- Un elenco di **scelte** (pulsanti) che portano ad altri nodi.

Facoltativamente, l'olonastro può definire un sistema di **autenticazione** (blocco `login`), sia a livello globale che su singoli nodi. Vedi la Sezione 4 per i dettagli.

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

## 4. Autenticazione (blocco `login`)

Il sistema supporta un meccanismo di **login** che blocca l'accesso a contenuti riservati finché l'utente non inserisce le credenziali corrette. Il blocco `login` può essere posizionato in due punti distinti, con comportamenti diversi.

### 4.1 Login globale (a livello di olonastro)

Aggiungendo un blocco `login` alla **radice** del file JSON — fuori dai nodi, allo stesso livello di `start` — si protegge l'intero olonastro. L'utente viene fermato da una schermata di autenticazione prima ancora di vedere il nodo `start`.

```json
{
  "login": {
    "users": [
      { "username": "Amministratore", "password": "vault101" }
    ]
  },
  "start": {
    "text": "Benvenuto, Amministratore. Sistema pronto.",
    "choices": []
  }
}
```

Quando il login va a buon fine, il terminale mostra il messaggio `Utente [nome] connesso` e poi carica il nodo `start`.

### 4.2 Login su nodo singolo

Aggiungendo un blocco `login` all'interno di un **nodo specifico**, si protegge solo quella sezione dell'olonastro. Il resto del contenuto rimane accessibile senza autenticazione; solo quando l'utente tenta di navigare verso quel nodo compare la schermata di login.

```json
"zona_classificata": {
  "login": {
    "users": [
      { "username": "Ingegnere Capo", "password": "robobrain" }
    ]
  },
  "text": "## AREA RISERVATA\n\nAccesso consentito.",
  "choices": []
}
```

### 4.3 Struttura del blocco `login`

Il blocco `login` è identico sia che venga usato a livello globale sia su un singolo nodo:

```json
"login": {
  "users": [
    { "username": "Nome Utente 1", "password": "password1" },
    { "username": "Nome Utente 2", "password": "password2" }
  ]
}
```

| Campo      | Tipo   | Descrizione                                                        |
|------------|--------|--------------------------------------------------------------------|
| `users`    | array  | Lista degli utenti autorizzati. Può contenere uno o più oggetti.   |
| `username` | string | Nome utente, mostrato in un menu a tendina nella schermata login.  |
| `password` | string | Password in chiaro associata all'utente.                           |

### 4.4 Comportamento della sessione

Una volta che un utente si autentica, le credenziali vengono **ricordate per tutta la sessione**. Se l'utente naviga fuori e poi torna allo stesso nodo protetto (o ricarica lo stesso olonastro con lo stesso login), non gli verrà richiesto di autenticarsi di nuovo. Il terminale mostra direttamente il messaggio `Utente [nome] connesso` e accede al contenuto.

### 4.5 Combinare login globale e login su nodo

È possibile usare entrambi nello stesso olonastro: un login globale protegge l'accesso iniziale, e un login su nodo aggiuntivo protegge una sezione ancora più riservata all'interno. Ogni blocco `login` gestisce le proprie credenziali in modo indipendente.

---

## 5. Esempio completo di Olonastro

### 5.1 Olonastro semplice (senza autenticazione)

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

### 5.2 Olonastro con login globale e login su nodo

File di esempio salvato come `dati/esempio-login.json`:

```json
{
  "login": {
    "users": [
      { "username": "Amministratore", "password": "vault101" }
    ]
  },
  "start": {
    "text": "# TERMINALE VAULT-TEC — ACCESSO RISERVATO\n\nBenvenuto, **Amministratore**.\n\nSeleziona sezione:",
    "choices": [
      { "label": "[ Archivi generali ]", "target": "archivi_generali" },
      { "label": "[ Zona ingegneria — CLASSIFICATO ]", "target": "zona_ingegneria" }
    ]
  },
  "archivi_generali": {
    "text": "# ARCHIVI GENERALI\n\nNessuna anomalia rilevata. Scorte idriche al 72%.",
    "choices": []
  },
  "zona_ingegneria": {
    "login": {
      "users": [
        { "username": "Ingegnere Capo", "password": "robobrain" }
      ]
    },
    "text": "# ZONA INGEGNERIA — CLASSIFICATO\n\nSistema GECK: **PRONTO**.\nReattore a fusione: operativo.",
    "choices": []
  }
}
```

### Flusso di navigazione dell'esempio con login

```
[ schermata login globale ]
          ↓ (credenziali corrette)
        [ start ]
       /          \
      ↓            ↓
[ archivi_generali ]  [ schermata login nodo ]
                               ↓ (credenziali corrette)
                        [ zona_ingegneria ]
```

---

## 6. Riferimento Markdown supportato nel campo `text`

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

## 7. Regole e accortezze finali

### 7.1 Caratteri speciali nel JSON

- **A capo:** usa sempre `\n`. Il JSON puro non accetta a capo letterali dentro le stringhe.
- **Virgolette:** se devi inserire una `"` dentro un testo, va preceduta da backslash: `\"`.
- **Apostrofi:** in italiano si usano molto. Nel JSON l'apostrofo `'` non va escapato, ma fai attenzione che il sistema operativo o l'editor non lo trasformi automaticamente in apostrofo tipografico (`'`), che potrebbe rendere male a schermo.

### 7.2 Pulsante "Torna indietro"

**Non inserirlo manualmente** in `choices`: il sistema lo genera automaticamente in fondo a ogni lista di scelte, così l'utente può sempre navigare a ritroso.

### 7.3 Validare il file prima del caricamento

Un errore di virgola o di parentesi rende l'intero file illeggibile dal terminale. Prima di registrare un olonastro nel manifest, **incollalo in un validatore JSON online** (es. jsonlint.com) per assicurarti che la sintassi sia corretta.

### 7.4 Convenzioni per gli ID dei nodi

- Usa solo lettere minuscole, numeri e `_` (underscore).
- Niente spazi, niente accenti, niente caratteri speciali.
- Scegli nomi descrittivi: `log_dottor_braun` è meglio di `nodo3`.

### 7.5 Sicurezza delle password

Le password nei blocchi `login` sono memorizzate **in chiaro** nel file JSON. Non usare password reali o sensibili: il meccanismo serve a creare immersione narrativa, non a proteggere dati veri.

### 7.6 Controlli prima di pubblicare

Checklist veloce:

- [ ] Esiste un nodo `start`.
- [ ] Tutti i `target` puntano a un nodo realmente esistente nel file.
- [ ] Il JSON è sintatticamente valido (nessuna virgola di troppo o mancante).
- [ ] Il file è registrato nel `manifest.json`.
- [ ] Il nome del file nel manifest coincide esattamente con quello nella cartella `dati/` (attenzione a maiuscole/minuscole).
- [ ] Se l'olonastro è pubblico, ha `"public": true` nel manifest.
- [ ] Se l'olonastro è nascosto, il campo `public` è assente e il `nome` scelto funziona come parola chiave segreta.
- [ ] Se usa il login, il blocco `login` è posizionato nel punto corretto (radice del file o dentro il nodo da proteggere).

---

*RobCo Industries — "Quality is our middle name." ™*
