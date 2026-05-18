import { apiGet } from '../api/client.js';
import { makeNavHandler } from '../engine/keynav.js';
import { initSound, selectionSound } from '../engine/sounds.js';

// API field names follow the server contract in reference/Swagger API.html
export async function mountCampaignSelect(rootEl, { onCampaignSelected, setKeyHandler }) {
    rootEl.innerHTML = '<h2>ROBCO INDUSTRIES - UNIFIED OPERATING SYSTEM</h2><p>CONNESSIONE IN CORSO...</p><span class="cursor">_</span>';
    initSound();

    let campaigns;
    try {
        campaigns = await apiGet('/campaigns');
    } catch (_) {
        _renderError(rootEl, () => mountCampaignSelect(rootEl, { onCampaignSelected, setKeyHandler }), setKeyHandler);
        return;
    }

    if (campaigns.length === 0) {
        _renderEmpty(rootEl, () => mountCampaignSelect(rootEl, { onCampaignSelected, setKeyHandler }), setKeyHandler);
        return;
    }

    if (campaigns.length === 1) {
        onCampaignSelected(campaigns[0]);
        return;
    }

    _renderChooser(rootEl, campaigns, onCampaignSelected, setKeyHandler);
}

function _renderChooser(rootEl, campaigns, onCampaignSelected, setKeyHandler) {
    rootEl.innerHTML = '<h2>ROBCO INDUSTRIES - UNIFIED OPERATING SYSTEM</h2><p>SELEZIONARE CAMPAGNA:</p>';
    const buttons = campaigns.map(campaign => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        btn.textContent = `[ ACCEDI: ${campaign.name} ]`;
        btn.addEventListener('mouseenter', selectionSound);
        btn.onclick = () => onCampaignSelected(campaign);
        rootEl.appendChild(btn);
        return btn;
    });
    setKeyHandler(makeNavHandler(buttons));
    buttons[0].focus();
}

function _renderEmpty(rootEl, onRetry, setKeyHandler) {
    rootEl.innerHTML = '<h2>ROBCO INDUSTRIES - UNIFIED OPERATING SYSTEM</h2><p>Nessuna campagna disponibile</p>';
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.textContent = '[ Riprova ]';
    btn.onclick = onRetry;
    rootEl.appendChild(btn);
    setKeyHandler(makeNavHandler([btn]));
    btn.focus();
}

function _renderError(rootEl, onRetry, setKeyHandler) {
    rootEl.innerHTML = '<h2 style="color:red">ERRORE DI RETE</h2><p>Impossibile contattare il server.</p>';
    const btn = document.createElement('button');
    btn.className = 'choice-btn';
    btn.textContent = '[ Riprova ]';
    btn.onclick = onRetry;
    rootEl.appendChild(btn);
    setKeyHandler(makeNavHandler([btn]));
    btn.focus();
}
