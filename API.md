# FlipPlay — Dokumentasi Endpoint API

Base URL lokal: `http://127.0.0.1:8000/api`  
Header standar: `Accept: application/json` (dan `Authorization: Bearer <token>` untuk endpoint terproteksi).

## Daftar Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Public | Mendaftarkan pengguna baru (role otomatis `user`, mengabaikan input `role`) |
| `POST` | `/api/auth/login` | Tidak | Public | Autentikasi email & password, mengembalikan token JWT dan data user |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang aktif |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Memasukkan token JWT ke blacklist sehingga tidak bisa digunakan lagi |
| `GET` | `/api/media` | Tidak | Public | Menampilkan daftar konten FlipPlay terpaginasi (mendukung `?search=` & `?page=`) |
| `GET` | `/api/media/{media}` | Tidak | Public | Menampilkan detail konten beserta `file_path`, `file_url`, dan relasi `users` |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Menambahkan konten baru ke katalog (mendukung upload `file_path` via `FormData`) |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` | Memperbarui konten (gunakan `POST` + `_method=PATCH` jika mengunggah file baru) |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` | Menghapus konten beserta file gambarnya di disk `public` |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten pada area Creator Studio |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Menambahkan konten baru di Creator Studio (mendukung upload `file_path`) |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menampilkan detail konten di Creator Studio |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Memperbarui konten di Creator Studio (`POST` + `_method=PATCH` untuk upload file) |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menghapus konten di Creator Studio beserta file gambar di disk `public` |
| `GET` | `/api/users` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar pengguna beserta koleksi media masing-masing |
| `GET` | `/api/users/{user}` | Ya (Bearer) | `user`, `creator` | Menampilkan detail pengguna beserta koleksi medianya |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media ke koleksi pengguna (`201`, atau `409` jika duplikat) |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pengguna (`200`, atau `404` jika tidak ada) |

---

## Struktur JSON Response

### 1. Login (`POST /api/auth/login`) — `200 OK`
```json
{
  "message": "Login berhasil",
  "user": {
    "id": 1,
    "name": "Creator Studio FlipPlay",
    "email": "creator@flipplay.test",
    "role": "creator"
  },
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "token_type": "bearer"
}
```

### 2. Konten FlipPlay (`GET /api/media` / `POST /api/creator/media`) — `200 OK` / `201 Created`
```json
{
  "data": {
    "id": 9,
    "title": "Vinland Saga",
    "type": "anime",
    "genre": "Action, Historical",
    "episodes": 48,
    "release_year": 2019,
    "rating": 8.8,
    "description": "Kisah perjalanan Thorfinn.",
    "file_path": "media/example.jpg",
    "file_url": "http://127.0.0.1:8000/storage/media/example.jpg"
  }
}
```

### 3. Error Validasi (`422 Unprocessable Content`)
```json
{
  "message": "Judul media wajib diisi.",
  "errors": {
    "title": [
      "Judul media wajib diisi."
    ]
  }
}
```
