/**
 * Konfigurasi terpusat FlipPlay Frontend.
 *
 * PANDUAN DEPLOY VERCEL + RAILWAY:
 * Setelah backend Laravel selesai di-deploy ke Railway dan mendapatkan domain publik
 * (mis. https://flipplay-api-production.up.railway.app),
 * GANTI URL fallback di baris `export const API_BASE_URL` di bawah ini:
 *   - Lokal   : 'http://127.0.0.1:8000/api'
 *   - Railway : 'https://<domain-railway-anda>.up.railway.app/api'
 *
 * Pastikan diakhiri `/api` tanpa garis miring tambahan di belakang.
 */
export const API_BASE_URL = window.FLIPPLAY_ENV?.API_BASE_URL || 'http://127.0.0.1:8000/api'; // <-- GANTI URL INI dengan domain Railway saat deploy ke Vercel
