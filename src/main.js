import { abortCurrentTyping } from './engine/typewriter.js';
import { dataTerminalSound } from './engine/sounds.js';
import { makeNavHandler } from './engine/keynav.js';
import { getLoggedInUser } from './engine/login-fictional.js';
import { apiGet } from './api/client.js';
import { rehydrate, logout as sessionLogout } from './api/session.js';
import { mountCampaignSelect } from './screens/campaign-select.js';
import { mountTerminalList } from './screens/terminal-list.js';
import { mountTerminal } from './screens/terminal.js';
import { mountLoginFictional } from './screens/login-fictional.js';
import { mountLoginReal } from './screens/login-real.js';
import * as store from './state/store.js';

document.addEventListener('DOMContentLoaded', () => {
    const campaignSelectEl = document.getElementById('campaign-select-screen');
    const bootEl           = document.getElementById('boot-screen');
    const loginEl          = document.getElementById('login-screen');
    const loginRealEl      = document.getElementById('login-real-screen');
    const terminalEl       = document.getElementById('terminal-container');
    const contentEl        = document.getElementById('screen-content');
    const choicesEl        = document.getElementById('choices-container');

    let _currentKeyHandler = null;
    function setKeyHandler(handler) {
        if (_currentKeyHandler) document.removeEventListener('keydown', _currentKeyHandler);
        _currentKeyHandler = handler;
        if (handler) document.addEventListener('keydown', handler);
    }

    let currentCampaign = null;

    const terminal = mountTerminal(contentEl, choicesEl, terminalEl, {
        onDisconnect: showCampaignSelect,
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

    const login     = mountLoginFictional(loginEl, { setKeyHandler });
    const loginReal = mountLoginReal(loginRealEl, { setKeyHandler });

    // Returns an onLogin() that resolves after the user logs in or cancels.
    // main.js owns the show/hide toggling between the calling screen (campaign
    // select or the terminal list mounted on bootEl) and login-real
    // (Decision 5 / tasks 6.2, 10.3).
    function makeOnLogin(screenEl) {
        return () => new Promise(resolve => {
            screenEl.style.display = 'none';
            loginRealEl.style.display = 'flex';
            loginReal.showLogin(
                () => { loginRealEl.style.display = 'none'; screenEl.style.display = 'flex'; resolve(); },
                () => { loginRealEl.style.display = 'none'; screenEl.style.display = 'flex'; resolve(); },
            );
        });
    }

    async function onLogout() {
        store.clear();
        await sessionLogout();
    }

    function showCampaignSelect() {
        store.clear();
        abortCurrentTyping();
        terminalEl.style.display = 'none';
        loginEl.style.display = 'none';
        loginRealEl.style.display = 'none';
        bootEl.style.display = 'none';
        campaignSelectEl.style.display = 'flex';
        mountCampaignSelect(campaignSelectEl, {
            onCampaignSelected, setKeyHandler,
            onLogin: makeOnLogin(campaignSelectEl), onLogout,
        });
    }

    function showTerminalList() {
        store.clear();
        campaignSelectEl.style.display = 'none';
        loginEl.style.display = 'none';
        terminalEl.style.display = 'none';
        bootEl.style.display = 'flex';
        mountTerminalList(bootEl, {
            campaignId: currentCampaign.id,
            campaignName: currentCampaign.name,
            campaignIsPublic: currentCampaign.isPublic,
            onTerminalSelected: handleTerminalSelected,
            onTerminalDataLoaded: playTerminalData,
            onBack: showCampaignSelect,
            onLogin: makeOnLogin(bootEl),
            onLogout,
            setKeyHandler,
        });
    }

    function onCampaignSelected(campaign) {
        currentCampaign = campaign;
        showTerminalList();
    }

    async function handleTerminalSelected(terminalId) {
        try {
            const rawData = await apiGet('/terminals/' + encodeURIComponent(terminalId) + '/load');
            playTerminalData(rawData);
        } catch (error) {
            abortCurrentTyping();
            bootEl.innerHTML = `<h2 style="color:red">ERRORE LETTURA</h2><p>${error.message}</p>`;
            const backBtn = document.createElement('button');
            backBtn.className = 'choice-btn';
            backBtn.textContent = '[ Torna al menu ]';
            backBtn.onclick = showTerminalList;
            bootEl.appendChild(backBtn);
            setKeyHandler(makeNavHandler([backBtn]));
            backBtn.focus();
        }
    }

    function playTerminalData(rawData) {
        bootEl.innerHTML = '<p>ESTRAZIONE DATI IN CORSO...</p><span class="cursor">_</span>';
        bootEl.style.display = 'flex';
        dataTerminalSound();

        try {
            const nodes = rawData.content.nodes;
            const globalLogin = rawData.content.login;
            const terminalId = rawData.content.meta.id;

            if (!nodes['start']) throw new Error("Nodo 'start' mancante");

            store.seed({ localState: rawData.localState, globalState: rawData.globalState });
            terminal.loadTapeData(nodes, terminalId, currentCampaign.id);

            // Artificial 1.5s delay for immersion
            setTimeout(() => {
                // login-fictional compares credentials in-JS; if the server has already stripped
                // passwords from the payload the login screen will reject every attempt until
                // Phase 5 ships server-side fictional login.
                if (globalLogin && globalLogin.users && globalLogin.users.length > 0) {
                    const loggedUser = getLoggedInUser(globalLogin);
                    if (!loggedUser) {
                        loginEl.style.display = 'flex';
                        bootEl.style.display = 'none';
                        login.showLogin(globalLogin, (username) => {
                            loginEl.style.display = 'none';
                            terminalEl.style.display = 'block';
                            terminal.showAlreadyLoggedIn(username, () => terminal.loadNode('start'));
                        }, () => {
                            loginEl.style.display = 'none';
                            abortCurrentTyping();
                            showTerminalList();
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
            backBtn.onclick = showTerminalList;
            bootEl.appendChild(backBtn);
            setKeyHandler(makeNavHandler([backBtn]));
            backBtn.focus();
        }
    }

    // Boot on load: await rehydrate so the first /campaigns fetch runs in the
    // correct authenticated-or-anonymous mode (task 6.1).
    (async () => {
        try { await rehydrate(); } catch (_) {}
        showCampaignSelect();
    })();

    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => {});
        });
    }
});
