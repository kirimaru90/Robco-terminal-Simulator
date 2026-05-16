const loggedInUsers = new Map();

function getLoggedInUser(loginBlock) {
    for (const u of loginBlock.users) {
        if (loggedInUsers.has(u.username)) return u.username;
    }
    return null;
}

function checkCredentials(loginBlock, username, password) {
    const user = loginBlock.users.find(u => u.username === username);
    return (user && user.password === password) ? user : null;
}

function recordLogin(username) {
    loggedInUsers.set(username, true);
}

function clearLogins() {
    loggedInUsers.clear();
}

export { getLoggedInUser, checkCredentials, recordLogin, clearLogins };
