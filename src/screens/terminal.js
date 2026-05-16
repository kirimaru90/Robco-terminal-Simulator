import {
    ENGINE_CONFIG,
    scrollFocusIntoViewIfNeeded,
    abortCurrentTyping,
    getLastTypingEndAt,
    typeWriterHTML,
} from '../engine/typewriter.js';
import { typingSound, clickSound, selectionSound } from '../engine/sounds.js';
import { pushHistory, popHistory, peekHistory, getHistoryLength, clearHistory } from '../engine/back-history.js';
import { getLoggedInUser } from '../engine/login-fictional.js';

export function mountTerminal(contentEl, choicesEl, terminalEl, { onDisconnect, onRequestLogin, setKeyHandler }) {
    let terminalData = {};
    let seenNodes = new Set();

    function addBtnSounds(btn) {
        btn.addEventListener('mouseenter', selectionSound);
        btn.addEventListener('click', () => { clickSound(); });
    }

    function getLoginForNode(nodeId) {
        const node = terminalData[nodeId];
        return (node && node.login) ? node.login : null;
    }

    function showAlreadyLoggedIn(username, onDone) {
        choicesEl.style.display = 'none';
        choicesEl.innerHTML = '';
        const speed = Math.round(ENGINE_CONFIG.typingSpeed * 0.5);
        typeWriterHTML(`<p>Utente ${username} connesso</p>`, contentEl, () => {
            setTimeout(onDone, 2000);
        }, speed);
    }

    function renderNode(nodeId, node) {
        choicesEl.style.display = 'none';
        choicesEl.innerHTML = '';
        const speed = seenNodes.has(nodeId) ? ENGINE_CONFIG.typingSpeed * 0.25 : ENGINE_CONFIG.typingSpeed;
        seenNodes.add(nodeId);
        const htmlContent = marked.parse(node.text || '');
        if (htmlContent.trim()) typingSound.start();
        typeWriterHTML(htmlContent, contentEl, () => {
            typingSound.stop();
            showChoices(node.choices);
        }, speed);
    }

    function loadNode(nodeId, isBack = false) {
        const node = terminalData[nodeId];
        if (!node) return;

        const loginBlock = getLoginForNode(nodeId);
        if (loginBlock) {
            const loggedUser = getLoggedInUser(loginBlock);
            if (!loggedUser) {
                onRequestLogin(loginBlock, (username) => {
                    if (!isBack) pushHistory(nodeId);
                    showAlreadyLoggedIn(username, () => renderNode(nodeId, node));
                }, () => {
                    popHistory();
                    const prev = peekHistory();
                    if (prev !== undefined) {
                        loadNode(prev, true);
                    } else {
                        clearHistory();
                        onDisconnect();
                    }
                });
                return;
            }
            if (!isBack) pushHistory(nodeId);
            showAlreadyLoggedIn(loggedUser, () => renderNode(nodeId, node));
            return;
        }

        if (!isBack) pushHistory(nodeId);
        renderNode(nodeId, node);
    }

    function goBack() {
        if (getHistoryLength() > 1) {
            popHistory();
            const previousNode = peekHistory();
            loadNode(previousNode, true);
        }
    }

    function disconnectTerminal() {
        abortCurrentTyping();
        terminalData = {};
        seenNodes = new Set();
        clearHistory();
        setKeyHandler(null);
        terminalEl.style.display = 'none';
        onDisconnect();
    }

    function showChoices(choices) {
        choicesEl.innerHTML = '';
        if (choices && choices.length > 0) {
            choices.forEach(choice => {
                const btn = document.createElement('button');
                btn.className = 'choice-btn';
                btn.textContent = choice.label;
                btn.onclick = () => loadNode(choice.target);
                addBtnSounds(btn);
                choicesEl.appendChild(btn);
            });
        }

        if (getHistoryLength() > 1) {
            const backBtn = document.createElement('button');
            backBtn.className = 'choice-btn';
            backBtn.textContent = "[ Torna al menu precedente ]";
            backBtn.onclick = goBack;
            addBtnSounds(backBtn);
            choicesEl.appendChild(backBtn);
        }

        if (getHistoryLength() === 1) {
            const sep = document.createElement('p');
            sep.className = 'system-separator';
            sep.textContent = '---';
            choicesEl.appendChild(sep);

            const exitBtn = document.createElement('button');
            exitBtn.className = 'choice-btn choice-btn-system';
            exitBtn.textContent = '[ disconnetti terminale ]';
            exitBtn.onclick = disconnectTerminal;
            addBtnSounds(exitBtn);
            choicesEl.appendChild(exitBtn);
        }

        choicesEl.style.display = 'block';

        const buttons = Array.from(choicesEl.querySelectorAll('button'));

        setKeyHandler(function(e) {
            const idx = buttons.indexOf(document.activeElement);
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const next = buttons[(idx + 1) % buttons.length];
                next.focus();
                scrollFocusIntoViewIfNeeded(next);
                selectionSound();
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prev = buttons[(idx - 1 + buttons.length) % buttons.length];
                prev.focus();
                scrollFocusIntoViewIfNeeded(prev);
                selectionSound();
            } else if (e.key === 'Enter') {
                e.preventDefault();
                if (performance.now() - getLastTypingEndAt() < ENGINE_CONFIG.postTypingEnterCooldownMs) return;
                if (idx !== -1) document.activeElement.click();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                clickSound();
                if (getHistoryLength() > 1) goBack();
                else disconnectTerminal();
            }
        });

        if (buttons.length > 0) {
            buttons[0].focus();
            scrollFocusIntoViewIfNeeded(buttons[0]);
        }
    }

    function loadTapeData(data) {
        terminalData = data;
        seenNodes = new Set();
        clearHistory();
    }

    return { loadTapeData, loadNode, showAlreadyLoggedIn };
}
