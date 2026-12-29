# FlipPlay — Platform Hiburan Digital (Backend Laravel 12 + Frontend Vanilla JS)

Proyek **FlipPlay** merupakan implementasi lengkap Praktikum Pemrograman Web (Modul 4–6) yang menggabungkan backend REST API berbasis **Laravel 12** (Eloquent ORM, JWT Auth, RBAC `user`/`creator`, Creator Studio, File Upload `public` storage, CORS) dengan antarmuka **Frontend JavaScript Murni** di folder `frontend/`.

## Teknologi yang Digunakan

- **Backend**: PHP `^8.2`, Laravel `^12.0`, `php-open-source-saver/jwt-auth` (`^2.8`), MySQL (`flipplay_api`)
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES Modules, `fetch`, `FormData`, `localStorage`)
- **Pengujian & Dokumentasi**: PHPUnit (`^11.5.50`), Postman Collection v2.1 (`flipplay_modul6.postman_collection.json`), [`API.md`](API.md)

---

## Struktur Folder Penting

```text
flipplay-api/
├── app/
│   ├── Http/
│   │   ├── Controllers/      # AuthController, MediaController, UserController
│   │   ├── Middleware/       # CheckRole (RBAC)
│   │   ├── Requests/         # RegisterRequest, LoginRequest, StoreMediaRequest, UpdateMediaRequest
│   │   └── Resources/        # MediaResource (file_path, file_url), UserResource (role)
│   └── Models/               # User (JWTSubject), Media
├── config/                   # auth.php (guard api: jwt), jwt.php, filesystems.php
├── database/
│   ├── migrations/           # users (+role), media (+file_path), media_user
│   └── seeders/              # UserSeeder, CreatorSeeder, MediaSeeder, DatabaseSeeder
├── frontend/
│   ├── css/style.css         # Styling UI gelap FlipPlay
│   ├── js/
│   │   ├── config.js         # Konfigurasi terpusat API_BASE_URL
│   │   ├── api.js            # Fungsi terpusat apiFetch() & handler global 401
│   │   ├── auth.js           # Manajemen sesi localStorage, route guard, logout, validasi 422
│   │   ├── main.js           # Katalog publik, pencarian, pagination, koleksi user
│   │   ├── login.js          # Halaman login
│   │   ├── register.js       # Halaman register
│   │   └── studio.js         # Creator Studio CRUD & upload FormData (_method=PATCH)
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── creator-studio.html
│   └── .env.example
├── routes/api.php            # Public routes, auth:api, dan Creator Studio (role:creator)
├── API.md                    # Dokumentasi lengkap endpoint API
├── .env.example              # Contoh environment variable backend
└── flipplay_modul6.postman_collection.json
```

---
## Daftar Fitur & Cara Penggunaan

1. **Autentikasi & Manajemen Sesi (JWT)**
   - **Cara menggunakan**: Buka halaman `register.html` untuk membuat akun baru (role default: `user`) atau `login.html` menggunakan akun demo untuk masuk. Token JWT disimpan di `localStorage` dan otomatis digunakan pada setiap request API.
2. **Katalog Publik, Pencarian & Pagination**
   - **Cara menggunakan**: Buka `index.html` untuk melihat daftar konten FlipPlay, gunakan kolom pencarian untuk memfilter judul, dan tombol navigasi halaman untuk berpindah halaman.
3. **Koleksi Pribadi (`user`)**
   - **Cara menggunakan**: Setelah login sebagai `user`, klik tombol tambah/hapus koleksi pada item media di halaman katalog untuk mengelola daftar tontonan pribadi.
4. **Creator Studio — CRUD & Upload Media (`creator`)**
   - **Cara menggunakan**: Login menggunakan akun `creator`, lalu buka `creator-studio.html` untuk menambah konten baru (termasuk upload file melalui `FormData`), mengedit data (`_method=PATCH`), atau menghapus media.

## Cara Menjalankan Backend (Laravel API)

1. **Install dependensi PHP**
   ```bash
   composer install
   ```
2. **Salin file `.env.example` menjadi `.env`**
   ```bash
   cp .env.example .env
   ```
   Pastikan `DB_DATABASE=flipplay_api`, `APP_URL=http://127.0.0.1:8000`, serta kredensial MySQL lokal sudah sesuai.
3. **Generate App Key dan JWT Secret**
   ```bash
   php artisan key:generate
   php artisan jwt:secret
   ```
4. **Jalankan migrasi, seeder, dan symbolic link storage**
   ```bash
   php artisan migrate:fresh --seed
   php artisan storage:link
   ```
5. **Jalankan server backend**
   ```bash
   php artisan serve
   ```
   Backend API aktif di `http://127.0.0.1:8000/api`.
6. **Menjalankan automated test (opsional)**
   ```bash
   php artisan test
   ```

---

## Cara Menjalankan Frontend (`frontend/`)

1. Pastikan alamat API pada `frontend/js/config.js` mengarah ke backend yang aktif:
   ```js
   export const API_BASE_URL = window.FLIPPLAY_ENV?.API_BASE_URL || 'http://127.0.0.1:8000/api';
   ```
2. Jalankan folder `frontend/` menggunakan **Live Server** (VS Code) atau server statis apa pun, misalnya:
   ```bash
   php -S 127.0.0.1:5500 -t frontend
   ```
   Lalu buka browser ke `http://127.0.0.1:5500/index.html`.

> **Catatan**: Karena frontend menggunakan `<script type="module">`, buka melalui HTTP server (Live Server / `php -S`), bukan langsung lewat `file://`.

---

## Akun Demo (Hasil Seeder)

| Role | Nama | Email | Password |
| :--- | :--- | :--- | :--- |
| **`creator`** | Creator Studio FlipPlay | `creator@flipplay.test` | `password123` |
| **`user`** | Raka Pratama | `raka@flipplay.test` | `password123` |
| **`user`** | Nadia Putri | `nadia@flipplay.test` | `password123` |
| **`user`** | Bima Wijaya | `bima@flipplay.test` | `password123` |

---

## Dokumentasi API & Postman

- Tabel lengkap seluruh endpoint (`Method`, `Endpoint`, `Auth`, `Role`, `Deskripsi`) dan format JSON tersedia di [`API.md`](API.md).
- Import file [`flipplay_modul6.postman_collection.json`](flipplay_modul6.postman_collection.json) ke Postman untuk menguji seluruh endpoint beserta skenario `401`, `403`, `404`, `409`, `422`, blacklist logout, dan upload `FormData` (`_method=PATCH`).
