import { clickSound } from '../engine/sounds.js';
import { makeNavHandler } from '../engine/keynav.js';
import { checkCredentials, recordLogin } from '../engine/login-fictional.js';

export function mountLoginFictional(loginEl, { setKeyHandler }) {
    const loginUsernameEl = loginEl.querySelector('#login-username');
    const loginPasswordEl = loginEl.querySelector('#login-password');
    const loginErrorEl    = loginEl.querySelector('#login-error');

    loginPasswordEl.addEventListener('keydown', e => {
        if (e.key === 'Enter') loginEl.querySelector('#login-submit').click();
    });

    function showLogin(loginBlock, onSuccess, onBack) {
        loginUsernameEl.innerHTML = '';
        loginBlock.users.forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.username;
            opt.textContent = u.username;
            loginUsernameEl.appendChild(opt);
        });
        loginPasswordEl.value = '';
        loginErrorEl.style.display = 'none';
        loginEl.style.display = 'flex';

        const submitBtn = loginEl.querySelector('#login-submit');
        const backBtn   = loginEl.querySelector('#login-back');
        const newSubmit = submitBtn.cloneNode(true);
        submitBtn.parentNode.replaceChild(newSubmit, submitBtn);
        const newBack = backBtn.cloneNode(true);
        backBtn.parentNode.replaceChild(newBack, backBtn);

        loginEl.querySelector('#login-submit').onclick = () => {
            clickSound();
            const user = checkCredentials(loginBlock, loginUsernameEl.value, loginPasswordEl.value);
            if (user) {
                recordLogin(user.username);
                loginEl.style.display = 'none';
                onSuccess(user.username);
            } else {
                loginErrorEl.style.display = 'block';
            }
        };

        loginEl.querySelector('#login-back').onclick = () => {
            loginEl.style.display = 'none';
            onBack();
        };

        const loginFocusables = [
            loginUsernameEl,
            loginPasswordEl,
            loginEl.querySelector('#login-submit'),
            loginEl.querySelector('#login-back'),
        ];
        setKeyHandler(makeNavHandler(loginFocusables));
        loginUsernameEl.focus();
    }

    return { showLogin };
}
