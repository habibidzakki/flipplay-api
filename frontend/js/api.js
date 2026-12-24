import { API_BASE_URL } from './config.js';

/**
 * Hapus sesi lokal saat token kedaluwarsa atau tidak valid (401) dan arahkan ke login.
 */
export function handleExpiredSession(message = 'Sesi Anda telah berakhir, silakan login kembali.') {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userId');

    sessionStorage.setItem('auth_notice', message);

    if (!window.location.pathname.endsWith('/login.html')) {
        window.alert(message);
        window.location.href = './login.html';
    }
}

/**
 * Pembungkus fetch terpusat untuk seluruh request ke FlipPlay REST API.
 * - Otomatis menyisipkan Bearer token JWT dari localStorage.
 * - Tidak menimpa Content-Type saat body berupa FormData.
 * - Menangani 401 secara global (kecuali opsi skipAuthRedirect: true pada login).
 *
 * @param {string} endpoint
 * @param {RequestInit & { skipAuthRedirect?: boolean }} [options]
 * @returns {Promise<any>}
 */
export async function apiFetch(endpoint, options = {}) {
    const { skipAuthRedirect = false, headers: customHeaders = {}, ...fetchOptions } = options;
    const token = localStorage.getItem('token');

    const headers = {
        Accept: 'application/json',
        ...customHeaders,
    };

    if (fetchOptions.body && !(fetchOptions.body instanceof FormData) && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
    }

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...fetchOptions,
        headers,
    });

    if (response.status === 401 && !skipAuthRedirect) {
        handleExpiredSession('Sesi Anda telah berakhir, silakan login kembali.');
        const err = new Error('Sesi Anda telah berakhir, silakan login kembali.');
        err.status = 401;
        throw err;
    }

    if (!response.ok) {
        const errorBody = await response.json().catch(() => null);
        const error = new Error(errorBody?.message || `Permintaan gagal (HTTP ${response.status}).`);
        error.status = response.status;
        error.body = errorBody;
        throw error;
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}
