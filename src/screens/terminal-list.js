import { initSound, clickSound, selectionSound } from '../engine/sounds.js';
import { makeNavHandler } from '../engine/keynav.js';
import { apiGet } from '../api/client.js';
import { abortCurrentTyping } from '../engine/typewriter.js';

// API field names follow the server contract in reference/Swagger API.html
export async function mountTerminalList(rootEl, { campaignId, onTerminalSelected, onTerminalDataLoaded, onBack, setKeyHandler }) {
    abortCurrentTyping();
    initSound();

    let terminals;
    try {
        terminals = await apiGet('/campaigns/' + encodeURIComponent(campaignId) + '/terminals');
    } catch (error) {
        rootEl.innerHTML = `<h2 style="color:red">ERRORE DI RETE</h2><p>Impossibile comunicare con il server.<br>${error.message}</p>`;
        const backBtn = document.createElement('button');
        backBtn.className = 'choice-btn';
        backBtn.textContent = '[ Indietro ]';
        backBtn.onclick = onBack;
        rootEl.appendChild(backBtn);
        setKeyHandler(makeNavHandler([backBtn]));
        backBtn.focus();
        return;
    }

    rootEl.innerHTML = '<h2>ROBCO INDUSTRIES - UNIFIED OPERATING SYSTEM</h2><p>SELEZIONARE ARCHIVIO DA CARICARE:</p>';

    terminals.filter(t => t.isPublic).forEach(terminal => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = `[ ACCEDI: ${terminal.title} ]`;
        btn.addEventListener('mouseenter', selectionSound);
        btn.onclick = () => onTerminalSelected(terminal.id);
        rootEl.appendChild(btn);
    });

    const separator = document.createElement('p');
    separator.textContent = '---';
    rootEl.appendChild(separator);

    const hiddenInputEl = document.createElement('input');
    hiddenInputEl.type = 'text';
    hiddenInputEl.id = 'hidden-input';
    hiddenInputEl.placeholder = 'INSERISCI NOME ARCHIVIO';
    hiddenInputEl.autocomplete = 'off';
    rootEl.appendChild(hiddenInputEl);

    const hiddenSubmitEl = document.createElement('button');
    hiddenSubmitEl.className = 'choice-btn';
    hiddenSubmitEl.id = 'hidden-submit';
    hiddenSubmitEl.textContent = '[ CARICA ]';
    hiddenSubmitEl.addEventListener('mouseenter', selectionSound);
    rootEl.appendChild(hiddenSubmitEl);

    const hiddenErrorEl = document.createElement('p');
    hiddenErrorEl.id = 'hidden-error';
    hiddenErrorEl.style.display = 'none';
    hiddenErrorEl.style.color = 'red';
    hiddenErrorEl.textContent = 'ARCHIVIO NON TROVATO';
    rootEl.appendChild(hiddenErrorEl);

    const backBtn = document.createElement('button');
    backBtn.className = 'choice-btn';
    backBtn.textContent = '[ Indietro ]';
    backBtn.addEventListener('mouseenter', selectionSound);
    backBtn.onclick = onBack;
    rootEl.appendChild(backBtn);

    async function lookupHidden() {
        clickSound();
        const value = hiddenInputEl.value.trim();
        hiddenErrorEl.style.display = 'none';
        if (!value) {
            hiddenErrorEl.style.display = 'block';
            return;
        }
        try {
            // by-hidden-id returns the same playback shape as /terminals/{id}/load, so we
            // hand the data straight to the loader without a second round-trip. Any
            // error (404, auth, network, parse) maps to ARCHIVIO NON TROVATO so
            // authorization failures don't leak terminal existence.
            const rawData = await apiGet(
                '/campaigns/' + encodeURIComponent(campaignId) +
                '/terminals/by-hidden-id/' + encodeURIComponent(value)
            );
            onTerminalDataLoaded(rawData);
        } catch (_) {
            hiddenErrorEl.style.display = 'block';
        }
    }

    hiddenSubmitEl.onclick = lookupHidden;
    hiddenInputEl.addEventListener('keydown', e => {
        if (e.key === 'Enter') lookupHidden();
    });

    const focusables = Array.from(rootEl.querySelectorAll('button, input'));
    setKeyHandler(makeNavHandler(focusables));
    if (focusables.length > 0) focusables[0].focus();
}
