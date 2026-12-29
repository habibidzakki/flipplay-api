import { apiFetch } from './api.js';
import { clearFieldErrors, showFieldErrors } from './auth.js';

const registerForm = document.getElementById('register-form');
const registerBtn = document.getElementById('btn-register');
const successBannerEl = document.getElementById('register-success');
const errorBannerEl = document.getElementById('register-error');

registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(registerForm);
    successBannerEl.classList.add('hidden');
    errorBannerEl.classList.add('hidden');

    const payload = {
        name: registerForm.name.value.trim(),
        email: registerForm.email.value.trim(),
        password: registerForm.password.value,
    };

    registerBtn.disabled = true;
    registerBtn.textContent = 'Mendaftarkan...';

    try {
        await apiFetch('/auth/register', {
            method: 'POST',
            body: JSON.stringify(payload),
            skipAuthRedirect: true,
        });

        registerForm.reset();
        sessionStorage.setItem('auth_notice', 'Registrasi berhasil! Silakan login dengan akun baru Anda.');
        successBannerEl.textContent = 'Registrasi berhasil! Mengalihkan ke halaman login...';
        successBannerEl.classList.remove('hidden');

        setTimeout(() => {
            window.location.href = './login.html';
        }, 700);
    } catch (error) {
        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(registerForm, error.body.errors);
        } else {
            errorBannerEl.textContent = error.message || 'Registrasi gagal.';
            errorBannerEl.classList.remove('hidden');
        }
    } finally {
        registerBtn.disabled = false;
        registerBtn.textContent = 'Daftar Sekarang';
    }
});
