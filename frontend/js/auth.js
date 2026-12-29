import { apiFetch } from './api.js';

/**
 * Ambil data sesi yang tersimpan di localStorage.
 */
export function getSession() {
    return {
        token: localStorage.getItem('token'),
        role: localStorage.getItem('userRole'),
        name: localStorage.getItem('userName'),
        email: localStorage.getItem('userEmail'),
        id: localStorage.getItem('userId'),
    };
}

/**
 * Simpan data hasil login ke localStorage.
 */
export function saveSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('userRole', user?.role || 'user');
    localStorage.setItem('userName', user?.name || '');
    localStorage.setItem('userEmail', user?.email || '');
    if (user?.id !== undefined && user?.id !== null) {
        localStorage.setItem('userId', String(user.id));
    }
}

/**
 * Bersihkan seluruh data sesi dari localStorage.
 */
export function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userId');
}

/**
 * Logout ke backend (/auth/logout) lalu selalu hapus token lokal di blok finally.
 */
export async function logout() {
    try {
        if (localStorage.getItem('token')) {
            await apiFetch('/auth/logout', {
                method: 'POST',
                skipAuthRedirect: true,
            });
        }
    } catch {
        // Abaikan error network/token kedaluwarsa saat logout agar client tetap bersih.
    } finally {
        clearSession();
        sessionStorage.setItem('auth_notice', 'Anda telah keluar dari akun FlipPlay.');
        window.location.href = './login.html';
    }
}

/**
 * Route guard untuk halaman Creator Studio:
 * wajib login dan memiliki role === 'creator'.
 */
export function requireCreatorAccess() {
    const { token, role } = getSession();

    if (!token) {
        sessionStorage.setItem('auth_notice', 'Silakan login terlebih dahulu untuk mengakses Creator Studio.');
        window.location.replace('./login.html');
        return false;
    }

    if (role !== 'creator') {
        sessionStorage.setItem('auth_notice', 'Akses ditolak: Creator Studio hanya untuk pengguna dengan role creator.');
        window.location.replace('./login.html');
        return false;
    }

    return true;
}

/**
 * Perbarui navigasi agar sesuai status login dan role (sembunyikan Creator Studio dari user biasa).
 */
export function renderNavbar() {
    const { token, role, name } = getSession();

    const creatorMenuEl = document.getElementById('nav-creator-studio');
    const authGuestEl = document.getElementById('nav-guest-actions');
    const authUserEl = document.getElementById('nav-user-actions');
    const userLabelEl = document.getElementById('nav-user-label');
    const logoutBtn = document.getElementById('btn-logout');

    if (creatorMenuEl) {
        if (token && role === 'creator') {
            creatorMenuEl.classList.remove('hidden');
        } else {
            creatorMenuEl.classList.add('hidden');
        }
    }

    if (token) {
        authGuestEl?.classList.add('hidden');
        authUserEl?.classList.remove('hidden');
        if (userLabelEl) {
            userLabelEl.textContent = `${name || 'Pengguna'} (${role || 'user'})`;
        }
    } else {
        authGuestEl?.classList.remove('hidden');
        authUserEl?.classList.add('hidden');
    }

    if (logoutBtn && !logoutBtn.dataset.bound) {
        logoutBtn.dataset.bound = 'true';
        logoutBtn.addEventListener('click', () => {
            logoutBtn.disabled = true;
            logoutBtn.textContent = 'Keluar...';
            logout();
        });
    }
}

/**
 * Helper menampilkan error validasi 422 per field di bawah masing-masing input.
 */
export function showFieldErrors(form, errors = {}) {
    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`#error-${field}`);
        if (errorEl) {
            errorEl.textContent = Array.isArray(messages) ? messages[0] : String(messages);
        }
        const inputEl = form.querySelector(`[name="${field}"]`);
        if (inputEl) {
            inputEl.classList.add('input-invalid');
        }
    });
}

/**
 * Bersihkan seluruh pesan error validasi per field pada form.
 */
export function clearFieldErrors(form) {
    form.querySelectorAll('[id^="error-"]').forEach((el) => {
        el.textContent = '';
    });
    form.querySelectorAll('.input-invalid').forEach((el) => {
        el.classList.remove('input-invalid');
    });
}
