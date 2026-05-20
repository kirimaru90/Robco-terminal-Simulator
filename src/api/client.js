import { API_BASE_URL } from './config.js';

export class ApiError extends Error {
    constructor(kind, path, extras = {}) {
        super(`API ${kind}: ${path}${extras.status ? ` (${extras.status})` : ''}`);
        this.kind = kind;
        this.path = path;
        this.status = extras.status;
        this.body = extras.body;
    }
}

export async function apiGet(path) {
    const url = API_BASE_URL ? new URL(path, API_BASE_URL).href : path;
    let response;
    try {
        response = await fetch(url, { headers: { 'Accept': 'application/json' } });
    } catch (_) {
        throw new ApiError('network', path);
    }
    if (!response.ok) {
        let body;
        try { body = await response.json(); } catch (_) { body = await response.text().catch(() => null); }
        throw new ApiError('http', path, { status: response.status, body });
    }
    try {
        return await response.json();
    } catch (_) {
        throw new ApiError('parse', path);
    }
}

export async function apiPost(path, body) {
    const url = API_BASE_URL ? new URL(path, API_BASE_URL).href : path;
    let response;
    try {
        response = await fetch(url, {
            method: 'POST',
            headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    } catch (_) {
        throw new ApiError('network', path);
    }
    if (!response.ok) {
        let respBody;
        try { respBody = await response.json(); } catch (_) { respBody = await response.text().catch(() => null); }
        throw new ApiError('http', path, { status: response.status, body: respBody });
    }
    try {
        return await response.json();
    } catch (_) {
        throw new ApiError('parse', path);
    }
}
