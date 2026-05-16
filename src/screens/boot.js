import { initSound, clickSound } from '../engine/sounds.js';
import { makeNavHandler } from '../engine/keynav.js';
import { lookupHiddenTape } from '../engine/hidden-tape.js';
import { abortCurrentTyping } from '../engine/typewriter.js';

export async function mountBoot(bootEl, { onTapeSelected, setKeyHandler }) {
    abortCurrentTyping();
    try {
        initSound();
        const response = await fetch('dati/manifest.json');
        if (!response.ok) throw new Error("Manifest non trovato");
        const tapes = await response.json();

        const publicTapes = tapes.filter(t => t.public === true);
        const hiddenTapes = tapes.filter(t => t.public !== true);

        // Ricostruisce la schermata iniziale con i file trovati
        bootEl.innerHTML = '<h2>ROBCO INDUSTRIES - UNIFIED OPERATING SYSTEM</h2><p>SELEZIONARE ARCHIVIO DA CARICARE:</p>';

        publicTapes.forEach(tape => {
            const btn = document.createElement('button');
            btn.className = 'choice-btn';
            btn.textContent = `[ ACCEDI: ${tape.nome} ]`;
            btn.onclick = () => onTapeSelected(tape.file);
            bootEl.appendChild(btn);
        });

        const separator = document.createElement('p');
        separator.textContent = '---';
        bootEl.appendChild(separator);

        const hiddenInputEl = document.createElement('input');
        hiddenInputEl.type = 'text';
        hiddenInputEl.id = 'hidden-input';
        hiddenInputEl.placeholder = 'INSERISCI NOME ARCHIVIO';
        hiddenInputEl.autocomplete = 'off';
        bootEl.appendChild(hiddenInputEl);

        const hiddenSubmitEl = document.createElement('button');
        hiddenSubmitEl.className = 'choice-btn';
        hiddenSubmitEl.id = 'hidden-submit';
        hiddenSubmitEl.textContent = '[ CARICA ]';
        bootEl.appendChild(hiddenSubmitEl);

        const hiddenErrorEl = document.createElement('p');
        hiddenErrorEl.id = 'hidden-error';
        hiddenErrorEl.style.display = 'none';
        hiddenErrorEl.style.color = 'red';
        hiddenErrorEl.textContent = 'ARCHIVIO NON TROVATO';
        bootEl.appendChild(hiddenErrorEl);

        function lookupHidden() {
            clickSound();
            const value = hiddenInputEl.value.trim();
            hiddenErrorEl.style.display = 'none';
            if (!value) {
                hiddenErrorEl.style.display = 'block';
                return;
            }
            const match = lookupHiddenTape(value, hiddenTapes);
            if (match) {
                onTapeSelected(match.file);
            } else {
                hiddenErrorEl.style.display = 'block';
            }
        }

        hiddenSubmitEl.onclick = lookupHidden;
        hiddenInputEl.addEventListener('keydown', e => {
            if (e.key === 'Enter') lookupHidden();
        });

        const bootFocusables = Array.from(bootEl.querySelectorAll('button, input'));
        setKeyHandler(makeNavHandler(bootFocusables));
        if (bootFocusables.length > 0) bootFocusables[0].focus();

    } catch (error) {
        abortCurrentTyping();
        bootEl.innerHTML = `<h2 style="color:red">ERRORE DI RETE</h2><p>Impossibile comunicare con la cartella 'dati'.<br>${error.message}</p>`;
        const backBtn = document.createElement('button');
        backBtn.className = 'choice-btn';
        backBtn.textContent = '[ Torna al menu ]';
        backBtn.onclick = () => mountBoot(bootEl, { onTapeSelected, setKeyHandler });
        bootEl.appendChild(backBtn);
        setKeyHandler(makeNavHandler([backBtn]));
        backBtn.focus();
    }
}
