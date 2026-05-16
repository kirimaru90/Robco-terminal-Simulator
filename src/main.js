import { abortCurrentTyping } from './engine/typewriter.js';
import { dataTerminalSound } from './engine/sounds.js';
import { makeNavHandler } from './engine/keynav.js';
import { getLoggedInUser } from './engine/login-fictional.js';
import { mountBoot } from './screens/boot.js';
import { mountTerminal } from './screens/terminal.js';
import { mountLoginFictional } from './screens/login-fictional.js';

document.addEventListener('DOMContentLoaded', () => {
    const bootEl      = document.getElementById('boot-screen');
    const loginEl     = document.getElementById('login-screen');
    const terminalEl  = document.getElementById('terminal-container');
    const contentEl   = document.getElementById('screen-content');
    const choicesEl   = document.getElementById('choices-container');

    // Single shared keyboard-handler slot — replaces the global currentKeyHandler pattern.
    let _currentKeyHandler = null;
    function setKeyHandler(handler) {
        if (_currentKeyHandler) document.removeEventListener('keydown', _currentKeyHandler);
        _currentKeyHandler = handler;
        if (handler) document.addEventListener('keydown', handler);
    }

    // Mount screen modules
    const terminal = mountTerminal(contentEl, choicesEl, terminalEl, {
        onDisconnect: showBoot,
        onRequestLogin(loginBlock, onSuccess, onBack) {
            loginEl.style.display = 'flex';
            terminalEl.style.display = 'none';
            login.showLogin(loginBlock, (username) => {
                loginEl.style.display = 'none';
                terminalEl.style.display = 'block';
                onSuccess(username);
            }, () => {
                loginEl.style.display = 'none';
                terminalEl.style.display = 'block';
                onBack();
            });
        },
        setKeyHandler,
    });

    const login = mountLoginFictional(loginEl, { setKeyHandler });

    function showBoot() {
        terminalEl.style.display = 'none';
        loginEl.style.display = 'none';
        bootEl.style.display = 'flex';
        mountBoot(bootEl, { onTapeSelected: handleTapeSelected, setKeyHandler });
    }

    async function handleTapeSelected(filename) {
        // Feedback visivo
        bootEl.innerHTML = '<p>ESTRAZIONE DATI IN CORSO...</p><span class="cursor">_</span>';
        dataTerminalSound();

        try {
            const res = await fetch('dati/' + filename);
            if (!res.ok) throw new Error("File corrotto o mancante");
            const data = await res.json();

            if (!data['start']) throw new Error("Nodo 'start' mancante");

            terminal.loadTapeData(data);

            // Finto tempo di caricamento (1.5 secondi) per immersione
            setTimeout(() => {
                if (data.login) {
                    const loggedUser = getLoggedInUser(data.login);
                    if (!loggedUser) {
                        loginEl.style.display = 'flex';
                        bootEl.style.display = 'none';
                        login.showLogin(data.login, (username) => {
                            loginEl.style.display = 'none';
                            bootEl.style.display = 'none';
                            terminalEl.style.display = 'block';
                            terminal.showAlreadyLoggedIn(username, () => terminal.loadNode('start'));
                        }, () => {
                            // Back from root login: return to boot
                            loginEl.style.display = 'none';
                            abortCurrentTyping();
                            showBoot();
                        });
                        return;
                    }
                }
                bootEl.style.display = 'none';
                terminalEl.style.display = 'block';
                terminal.loadNode('start');
            }, 1500);

        } catch (error) {
            abortCurrentTyping();
            bootEl.innerHTML = `<h2 style="color:red">ERRORE LETTURA</h2><p>${error.message}</p>`;
            const backBtn = document.createElement('button');
            backBtn.className = 'choice-btn';
            backBtn.textContent = '[ Torna al menu ]';
            backBtn.onclick = showBoot;
            bootEl.appendChild(backBtn);
            setKeyHandler(makeNavHandler([backBtn]));
            backBtn.focus();
        }
    }

    // Boot on load
    showBoot();

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
        });
    }
});
