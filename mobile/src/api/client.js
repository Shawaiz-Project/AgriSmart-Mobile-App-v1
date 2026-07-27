import { API_BASE, DEFAULT_TIMEOUT_MS } from '@/constants/config';
import { secureStore } from '@/lib/secure-storage';
export class AppError extends Error {
    constructor(kind, message, extra = {}) { super(message); this.kind = kind; Object.assign(this, extra); }
}
const kind = (status) => status === 400 ? 'validation' : status === 401 ? 'authentication' : status === 403 ? 'authorization' : status === 404 ? 'notFound' : status === 409 ? 'conflict' : status === 429 ? 'rateLimit' : status >= 500 ? 'server' : 'unknown';
async function request(path, opts = {}) {
    const url = new URL(API_BASE + path);
    if (opts.query)
        for (const [k, v] of Object.entries(opts.query))
            if (v !== undefined && v !== null && v !== '')
                url.searchParams.set(k, String(v));
    const token = opts.skipAuth ? null : await secureStore.getAccessToken();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeout || DEFAULT_TIMEOUT_MS);
    try {
        const res = await fetch(url.toString(), { method: opts.method || 'GET', headers: { Accept: 'application/json', ...(opts.multipart ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(opts.headers || {}) }, body: opts.multipart ? opts.multipart : opts.body != null ? JSON.stringify(opts.body) : undefined, signal: controller.signal });
        clearTimeout(timer);
        const text = await res.text();
        let json = {};
        if (text && opts.responseType !== 'text') {
            try {
                json = JSON.parse(text);
            }
            catch {
                json = {};
            }
        }
        if (!res.ok)
            throw new AppError(kind(res.status), json?.message || text || 'Request failed', { status: res.status, fieldErrors: json?.fieldErrors });
        return opts.responseType === 'text' ? text : json;
    }
    catch (e) {
        clearTimeout(timer);
        if (e?.name === 'AbortError')
            throw new AppError('timeout', 'Request timed out');
        throw e?.kind ? e : new AppError('network', 'Network request failed');
    }
}
export const api = { get: (path, opts = {}) => request(path, { ...opts, method: 'GET' }), post: (path, body, opts = {}) => request(path, { ...opts, method: 'POST', body }), put: (path, body, opts = {}) => request(path, { ...opts, method: 'PUT', body }), patch: (path, body, opts = {}) => request(path, { ...opts, method: 'PATCH', body }), del: (path, opts = {}) => request(path, { ...opts, method: 'DELETE' }) };
