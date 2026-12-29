import { apiFetch } from './api.js';
import { clearFieldErrors, saveSession, showFieldErrors } from './auth.js';

const loginForm = document.getElementById('login-form');
const loginBtn = document.getElementById('btn-login');
const noticeEl = document.getElementById('auth-notice');
const errorBannerEl = document.getElementById('login-error');

const notice = sessionStorage.getItem('auth_notice');
if (notice) {
    noticeEl.textContent = notice;
    noticeEl.classList.remove('hidden');
    sessionStorage.removeItem('auth_notice');
}

loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(loginForm);
    errorBannerEl.classList.add('hidden');
    errorBannerEl.textContent = '';

    const payload = {
        email: loginForm.email.value.trim(),
        password: loginForm.password.value,
    };

    loginBtn.disabled = true;
    loginBtn.textContent = 'Memproses login...';

    try {
        const result = await apiFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify(payload),
            skipAuthRedirect: true,
        });

        saveSession(result.token, result.user);
        window.location.href = './index.html';
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(loginForm, error.body.errors);
        } else {
            errorBannerEl.textContent = error.message || 'Login gagal. Periksa email dan password.';
            errorBannerEl.classList.remove('hidden');
        }
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = 'Login';
    }
});
