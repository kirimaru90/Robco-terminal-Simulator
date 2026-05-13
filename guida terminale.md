Markdown
# 📟 MANUALE OPERATIVO ROBCO INDUSTRIES
**Oggetto:** Creazione e Integrazione di Olonastri (File JSON)
**Sistema Operativo:** RobCo Unified OS 810.4

---

## 1. CONTESTO: A COSA SERVE QUESTO FILE?
Questo manuale è la guida di riferimento per la creazione di nuovi contenuti (definiti gergalmente **"Olonastri"**) per il Simulatore di Terminale RobCo. 

Il simulatore non è un programma chiuso, ma un "motore" dinamico che legge file di testo. Ogni volta che vuoi creare una nuova storia, un nuovo log di un Vault o un menu di controllo di un reattore, non devi toccare il codice del sito: ti basta creare un file `.json` seguendo le regole di questo documento e registrarlo nel sistema centrale. Il terminale si occuperà di tradurlo nell'iconica interfaccia a fosfori verdi.

---

## 2. AGGIORNARE L'INDICE CENTRALE (Il Manifest)
Prima che il terminale possa leggere il tuo nuovo olonastro, deve sapere che esiste. Questo avviene tramite il file `dati/manifest.json`.

Il manifest è un semplice elenco (array) che funge da menu di avvio. Ogni volta che crei un nuovo file `.json`, devi aggiungere una riga qui dentro.

**Sintassi per una nuova riga nel Manifest:**
Devi inserire un oggetto con due parametri:
- `"file"`: Il nome esatto del tuo file salvato nella cartella `dati/`.
- `"nome"`: Il testo che apparirà sul pulsante di avvio nel terminale.

**Esempio di `manifest.json` configurato:**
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
(Nota: Assicurati di separare ogni blocco con una virgola, tranne l'ultimo).

3. LA STRUTTURA DEI FILE DI CONTENUTO (.json)
Il "cuore" del tuo olonastro è il file .json. Il sistema utilizza una struttura a "nodi" (o schermate). Ogni nodo ha un ID univoco e contiene due cose:

Il testo da mostrare a schermo.

Le scelte (pulsanti) che portano ad altri nodi.

Regola d'oro: Il Nodo "start"
Il terminale, quando carica un file, cerca sempre un nodo chiamato "start". Se non lo trova, andrà in errore. Questo è il punto di ingresso della tua storia.

Come impostare la schermata iniziale (Intestazione)
Per mantenere l'immersione nell'universo di Fallout, il nodo "start" dovrebbe sempre avere un'intestazione in stile terminale. I testi supportano il formato Markdown, quindi puoi usare # per i titoli.

Ecco l'intestazione standard consigliata da incollare all'inizio del testo del nodo "start":

Markdown
# ROBCO INDUSTRIES (TM) TERMLINK
PORTALE DI ACCESSO RISERVATO
---------------------------------------
STATO: CONNESSO AL DATABASE LOCALE
UTENTE: [INSERIRE NOME O RUOLO]
---------------------------------------

Benvenuto nel sistema. Inserire comando.
4. ESEMPIO COMPLETO DI UN OLONASTRO
Ecco come appare un file .json completo e pronto per essere letto dal terminale. Salvalo nella cartella dati/ con un nome a tua scelta (es. esempio.json).

JSON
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
Note finali per la formattazione:
Usa \n per indicare al sistema di andare a capo (è obbligatorio nel formato JSON puro).

Il tasto "[ Torna al menu precedente ]" non va inserito manualmente nelle choices: il sistema lo genera in automatico in fondo alla lista per permettere di navigare indietro.

Se un nodo ha l'array "choices": [] vuoto, apparirà solo il testo e il tasto per tornare indietro.