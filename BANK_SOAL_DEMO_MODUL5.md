# Modul 5 — Ringkasan Materi & Bank Soal Demo (FlipPlay REST API)

Dokumen pendamping penilaian **Demo Modul 5 (Autentikasi, Middleware & File Storage)** pada proyek **FlipPlay REST API (Laravel 12 + MySQL)**, disusun berdasarkan `modul 5.pdf` dan implementasi aktual di workspace `flipplay-api`.

---

## Bagian 1: Ringkasan Materi Inti Modul 5

### 1.1. Autentikasi JWT (Stateless Token-Based Authentication)
- **Konsep**: Berbeda dengan *session-based auth* yang menyimpan status login di server/cookie, **JSON Web Token (JWT)** bersifat *stateless*. Server menandatangani token saat login dan client mengirimkannya kembali pada header `Authorization: Bearer <token>`.
- **Struktur JWT**: Terdiri dari **Header** (algoritma & tipe token, mis. `HS256`), **Payload** (klaim seperti `sub` / ID user, `iat`, `exp`), dan **Signature** (tanda tangan kriptografis menggunakan `JWT_SECRET` agar token tidak dapat dipalsukan).
- **Implementasi Aktual di `flipplay-api`**:
  - Package: `php-open-source-saver/jwt-auth` (`composer.json:12`, versi `^2.8`).
  - Konfigurasi: `config/jwt.php` serta `JWT_SECRET` dan `JWT_ALGO=HS256` pada `.env:67-69`.
  - Guard API: `config/auth.php:46-49` mendefinisikan guard `'api'` dengan `'driver' => 'jwt'` dan `'provider' => 'users'`.
  - Model: `App\Models\User` (`app/Models/User.php:13, 63-76`) mengimplementasikan kontrak `JWTSubject` dengan `getJWTIdentifier()` (`return $this->getKey();`) dan `getJWTCustomClaims()` (`return [];`).
  - Controller: `App\Http\Controllers\AuthController` (`app/Http/Controllers/AuthController.php`) menyediakan `register()`, `login()`, `me()`, dan `logout()`.

### 1.2. Middleware, Proteksi Route & JSON Error Handling
- **Pemisahan Route (`routes/api.php:8-42`)**:
  - **Public Routes**: `POST /api/auth/register`, `POST /api/auth/login`, serta `GET /api/media` dan `GET /api/media/{media}` (`only(['index', 'show'])`).
  - **Protected Routes (`auth:api`)**: `GET /api/auth/me`, `POST /api/auth/logout`, dan seluruh endpoint koleksi user (`/api/users`, `/api/users/{user}`, `/api/users/{user}/collection`, `/api/users/{user}/collection/{media}`).
  - **Creator Studio Routes (`auth:api` + `role:creator`)**: operasi tulis `/api/media` (`except(['index', 'show'])`) serta seluruh CRUD `/api/creator/media` (`routes/api.php:32-41`).
- **JSON Exception Rendering (`bootstrap/app.php:21-25`)**:
  - Method `withExceptions()` memakai `shouldRenderJsonWhen(...)` untuk `api/*` agar error `401 Unauthenticated`, `403`, `404`, maupun `422` selalu dirender dalam format JSON meskipun client lupa menyertakan header `Accept: application/json`.

### 1.3. Otorisasi Berbasis Role (RBAC `user` vs `creator`)
- **Perbedaan Autentikasi vs Otorisasi**:
  - `auth:api` memverifikasi *siapa pengguna ini* -> jika token tidak ada/tidak valid/di-blacklist, ditolak dengan **`401 Unauthorized`**.
  - `CheckRole` (`app/Http/Middleware/CheckRole.php:16-27`) memverifikasi *apakah role berhak mengakses endpoint* -> jika sudah login tetapi role tidak cocok, ditolak dengan **`403 Forbidden`**.
- **Keamanan Role Saat Register**:
  - Kolom `role` ditambahkan lewat `2026_12_09_150000_add_role_to_users_table.php:15` dengan `default('user')`.
  - Field `'role'` **sengaja tidak dimasukkan** ke `User::$fillable` (`app/Models/User.php:23-27`) dan `AuthController::register()` (`app/Http/Controllers/AuthController.php:20-24`) hanya membaca `name`, `email`, `password`.
  - Akun `creator` hanya dibuat melalui seeder (`database/seeders/CreatorSeeder.php:15-20`) dengan assignment langsung `$creator->role = 'creator'`.

### 1.4. Creator Studio & File Upload ke Disk `public`
- **Penyimpanan File (`config/filesystems.php:33-48`)**:
  - Disk `local` menyimpan ke `storage/app/private` (tidak bisa diakses via URL publik), sedangkan disk `public` menyimpan ke `storage/app/public` dengan base URL `APP_URL/storage` (`.env:5` diset ke `http://127.0.0.1:8000`).
  - Perintah `php artisan storage:link` membuat symlink `public/storage` -> `storage/app/public`.
- **Alur Upload & Validasi**:
  - Kolom `file_path` (nullable) ditambahkan pada tabel `media` (`2026_12_09_150001_add_file_path_to_media_table.php:15`) dan dimasukkan ke `Media::$fillable` (`app/Models/Media.php:32`).
  - Validasi gambar (`nullable|image|mimes:jpg,jpeg,png,webp|max:10240`) didefinisikan pada `StoreMediaRequest.php:22` dan `UpdateMediaRequest.php:30`, dengan pesan error Bahasa Indonesia di `BaseMediaRequest.php:44-46`.
  - `MediaController::store()`, `update()`, dan `destroy()` (`app/Http/Controllers/MediaController.php:37-90`) menyimpan file ke folder `media` pada disk `public` serta menghapus file lama ketika gambar diganti atau konten dihapus.
  - `MediaResource` (`app/Http/Resources/MediaResource.php:27-28`) mengembalikan `file_path` dan `file_url` (`Storage::disk('public')->url($this->file_path)`).

### 1.5. CORS & Pengujian di Postman
- **CORS (Cross-Origin Resource Sharing)**: Mekanisme keamanan browser saat frontend berjalan di origin berbeda (mis. `http://localhost:5173`) memanggil API Laravel (`http://127.0.0.1:8000`). Pengujian lewat Postman tidak diblokir CORS karena Postman bukan browser web, namun memahami konsep `allowed_origins` (`config/cors.php`) tetap penting untuk integrasi frontend.
- **Catatan Pengujian Postman**: Gunakan `Authorization: Bearer <token>`, manfaatkan tab *Body -> form-data* untuk mengunggah `file_path` (tipe `File`), serta gunakan method `POST` dengan field `_method=PUT` saat menguji upload file pada update data.

---

## Bagian 2: Bank Soal & Jawaban Latihan Demo (16 Soal)

### 1. Apa perbedaan autentikasi berbasis session dengan autentikasi berbasis token JWT, dan bagaimana konfigurasi guard JWT di proyek ini?
**Jawaban:**  
Autentikasi berbasis **session** menyimpan state sesi di server dan mengandalkan cookie browser (`driver: session`), sedangkan **JWT** bersifat *stateless*: server menandatangani token berisi identitas user lalu client mengirimkannya lewat header `Authorization: Bearer <token>` pada setiap request ke route terproteksi.  
Pada proyek ini, konfigurasi guard terletak di `config/auth.php` (bagian `'guards'`, baris 46–49):
```php
'api' => [
    'driver' => 'jwt',
    'provider' => 'users',
],
```
Dengan konfigurasi ini, pemanggilan `auth('api')` di `AuthController` dan `CheckRole` otomatis menggunakan driver JWT dan mengambil data user dari model `App\Models\User`.

---

### 2. Mengapa model `User` harus mengimplementasikan `JWTSubject`? Jelaskan kedua method wajibnya!
**Jawaban:**  
Package `php-open-source-saver/jwt-auth` membutuhkan kontrak `PHPOpenSourceSaver\JWTAuth\Contracts\JWTSubject` agar tahu data apa yang harus disematkan ke dalam payload token saat token dibuat. Pada `app/Models/User.php` (baris 13 dan 63–76):
- `getJWTIdentifier()` (baris 63–66): mengembalikan `$this->getKey()` (ID primary key user) yang disimpan pada klaim `sub` di payload JWT.
- `getJWTCustomClaims()` (baris 73–76): mengembalikan array klaim tambahan (`[]` karena role dicek langsung dari database melalui `auth('api')->user()`).

---

### 3. Jelaskan alur lengkap proses `login` hingga menghasilkan token JWT pada proyek ini!
**Jawaban:**  
Alurnya ditangani oleh `AuthController::login(LoginRequest $request)` di `app/Http/Controllers/AuthController.php` (baris 36–53):
1. `LoginRequest` (`app/Http/Requests/LoginRequest.php:17-23`) memvalidasi `email` dan `password` (jika gagal, otomatis mengembalikan `422`).
2. Baris 38–39 mengambil kredensial lalu memanggil `$token = auth('api')->attempt($credentials);`.
3. Jika email/password tidak cocok (`!$token`), baris 41–45 mengembalikan respons JSON `'Email atau password salah'` dengan status **`401 Unauthorized`**.
4. Jika valid, baris 47–52 mengembalikan status **`200 OK`** berisi `user` (lewat `UserResource`), `token`, dan `token_type: 'bearer'`.

---

### 4. Bagaimana cara kerja endpoint `logout` agar token yang sudah di-logout tidak bisa dipakai lagi?
**Jawaban:**  
Pada `AuthController::logout()` (`app/Http/Controllers/AuthController.php:68-75`), dipanggil perintah:
```php
auth('api')->logout();
```
Perintah ini memasukkan token JWT yang sedang dipakai ke **blacklist** yang dikelola oleh `PHPOpenSourceSaver\JWTAuth\Providers\Storage\Illuminate` (`config/jwt.php:319`) menggunakan `CACHE_STORE=database` (`.env:40`). Akibatnya, jika client mencoba memakai token yang sama untuk mengakses `GET /api/auth/me` atau route terproteksi lainnya, middleware `auth:api` akan menolak request tersebut dengan status **`401 Unauthorized`**.

---

### 5. Mengapa pada `User` kolom `role` tidak dimasukkan ke `$fillable`? Bagaimana mencegah celah keamanan saat `register`?
**Jawaban:**  
Jika `'role'` dimasukkan ke `User::$fillable` atau dibaca dari `$request` saat registrasi, pengguna jahat dapat mengirim payload `{"name": "X", "email": "x@mail.com", "password": "password123", "role": "creator"}` pada `POST /api/auth/register` untuk langsung memperoleh hak akses `creator` (*Privilege Escalation / Mass Assignment*).  
Pencegahan di proyek ini berlapis:
1. `database/migrations/2026_12_09_150000_add_role_to_users_table.php:15` memberi nilai bawaan `'user'` (`$table->string('role')->default('user')`).
2. `app/Models/User.php:23-27` hanya mendaftarkan `'name'`, `'email'`, dan `'password'` di `$fillable`.
3. `AuthController::register()` (`app/Http/Controllers/AuthController.php:20-25`) hanya meneruskan `name`, `email`, `password` dari `RegisterRequest::validated()` lalu memanggil `$user->refresh()` agar role `'user'` dari database ikut tampil di respons `201`.
4. Akun `creator` hanya dibuat melalui `database/seeders/CreatorSeeder.php` (baris 15–20) dengan assignment eksplisit `$creator->role = 'creator'`.

---

### 6. Apa fungsi `bootstrap/app.php` pada bagian `withMiddleware` dan `withExceptions`?
**Jawaban:**  
Pada `bootstrap/app.php`:
- **Baris 16–20 (`withMiddleware`)**: Mendaftarkan alias `'role' => CheckRole::class`, sehingga di `routes/api.php` cukup menulis `middleware('role:creator')` alih-alih nama class lengkapnya.
- **Baris 21–25 (`withExceptions`)**:
  ```php
  $exceptions->shouldRenderJsonWhen(function (Request $request, Throwable $e): bool {
      return $request->is('api/*') || $request->expectsJson();
  });
  ```
  Ini memastikan seluruh exception (`401`, `403`, `404`, `422`) pada endpoint `/api/*` selalu dikembalikan dalam bentuk JSON, bukan halaman HTML atau redirect.

---

### 7. Mengapa di `routes/api.php` middleware `auth:api` harus dipasang lebih dulu daripada `role:creator`?
**Jawaban:**  
Laravel mengeksekusi middleware secara berurutan dari luar ke dalam. Pada `routes/api.php:20-41`, group `role:creator` (baris 32) berada **di dalam** group `auth:api` (baris 20).  
`auth:api` harus berjalan lebih dulu untuk memvalidasi token JWT dan mengisi objek pengguna pada `auth('api')->user()`. Jika `role:creator` dijalankan sebelum `auth:api`, maka `auth('api')->user()` di `CheckRole::handle()` (`app/Http/Middleware/CheckRole.php:18`) akan bernilai `null` dan semua request akan ditolak sebagai `403` meskipun seharusnya `401` (belum login).

---

### 8. Jelaskan cara kerja middleware `CheckRole` dan bagaimana mendukung multi-role!
**Jawaban:**  
Pada `app/Http/Middleware/CheckRole.php` (baris 16–27):
```php
public function handle(Request $request, Closure $next, string ...$roles): Response
{
    $user = auth('api')->user();

    if (! $user || ! in_array($user->role, $roles, true)) {
        return response()->json([
            'message' => 'Forbidden. Anda tidak memiliki akses ke fitur ini.',
        ], 403);
    }

    return $next($request);
}
```
Parameter variadic `string ...$roles` menerima satu atau beberapa role yang dipisahkan koma pada route (misalnya `role:creator` atau `role:creator,admin`). Jika role user saat ini tidak termasuk dalam daftar `$roles`, middleware menghentikan request dan mengembalikan HTTP **`403 Forbidden`**.

---

### 9. Jelaskan pemisahan Public Route, Protected Route, dan Creator Studio di `routes/api.php`!
**Jawaban:**  
Pada `routes/api.php`:
- **Public Route (baris 9–17)**: `POST /api/auth/register`, `POST /api/auth/login`, serta katalog baca `GET /api/media` dan `GET /api/media/{media}` (`only(['index', 'show'])`). Dapat diakses tanpa token.
- **Protected Route `auth:api` (baris 20–30)**: `GET /api/auth/me`, `POST /api/auth/logout`, dan endpoint koleksi user (`/api/users`, `/api/users/{user}`, `/api/users/{user}/collection`, `/api/users/{user}/collection/{media}`). Dapat diakses oleh role `user` maupun `creator` yang sudah login.
- **Creator Studio `auth:api` + `role:creator` (baris 32–41)**: membungkus operasi tulis `/api/media` (`except(['index', 'show'])`) serta seluruh route `/api/creator/media` (`index`, `store`, `show`, `update`, `destroy` dengan nama route `creator.media.*`). Seluruh endpoint di sini menolak role `user` dengan `403`.

---

### 10. Jelaskan perbedaan skenario error `401`, `403`, `404`, `409`, dan `422` pada proyek ini!
**Jawaban:**  
- **`401 Unauthorized`**: Token tidak dikirim, token salah/kedaluwarsa, token sudah di-logout (`auth:api`), atau email/password salah saat login (`AuthController.php:42-44`).
- **`403 Forbidden`**: User sudah login dengan token valid, tetapi rolenya tidak berhak—misalnya akun `user` (`raka@flipplay.test`) mengakses `GET /api/creator/media` atau `POST /api/creator/media` (`CheckRole.php:20-24`).
- **`404 Not Found`**: ID media/user tidak ada di database (Route Model Binding), atau menghapus media yang tidak ada di koleksi user (`UserController.php:62-66`).
- **`409 Conflict`**: User mencoba menambahkan `media_id` yang sudah ada di koleksinya (`UserController.php:44-48`).
- **`422 Unprocessable Content`**: Data input atau file unggahan melanggar aturan Form Request (`RegisterRequest`, `LoginRequest`, `StoreMediaRequest`, `UpdateMediaRequest`) atau `$request->validate()` di `UserController::addToCollection`.

---

### 11. Mengapa di proyek ini file gambar disimpan ke disk `public` dan bukan disk default (`local`)? Bagaimana URL publiknya bisa diakses?
**Jawaban:**  
Berdasarkan `config/filesystems.php` (baris 16 & 33–48), disk default Laravel adalah `'local'` yang menyimpan file ke `storage/app/private` dan **tidak dapat diakses langsung dari browser**. Untuk thumbnail media yang harus bisa dibuka melalui URL publik, file disimpan secara eksplisit ke disk `'public'` (`storage/app/public`).  
Agar URL publik `http://127.0.0.1:8000/storage/media/<namafile>` dapat diakses web server, dijalankan perintah `php artisan storage:link` yang membuat *symbolic link* dari `public/storage` ke `storage/app/public` (`config/filesystems.php:76-78`), serta `APP_URL=http://127.0.0.1:8000` di `.env:5`.

---

### 12. Jelaskan aturan validasi file upload pada `StoreMediaRequest` & `UpdateMediaRequest` beserta tujuannya!
**Jawaban:**  
Pada `app/Http/Requests/StoreMediaRequest.php:22` dan `app/Http/Requests/UpdateMediaRequest.php:30`:
```php
'file_path' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
```
(dengan tambahan `'sometimes'` pada `UpdateMediaRequest`).
- `nullable`: unggahan gambar bersifat opsional.
- `image`: memastikan file adalah file gambar valid.
- `mimes:jpg,jpeg,png,webp`: memeriksa MIME type dari isi file (bukan sekadar ekstensi nama file) untuk mencegah unggahan skrip berbahaya seperti `.php` atau `.exe`.
- `max:10240`: membatasi ukuran maksimal **10.240 KB (10 MB)**.
- Pesan error berbahasa Indonesia didefinisikan terpusat pada `app/Http/Requests/BaseMediaRequest.php:44-46`.

---

### 13. Bagaimana proses penyimpanan, penggantian, dan penghapusan file di `MediaController` agar tidak meninggalkan file sampah di storage?
**Jawaban:**  
Di `app/Http/Controllers/MediaController.php`:
- **`store()` (baris 37–39)**: jika `$request->hasFile('file_path')`, file disimpan ke folder `media` pada disk `public` melalui `$request->file('file_path')->store('media', 'public')`.
- **`update()` (baris 66–73)**: jika ada file baru yang diunggah, file lama dihapus lebih dulu dengan `Storage::disk('public')->delete($media->file_path)` sebelum menyimpan file baru. Jika tidak mengunggah file baru (`else`), `unset($data['file_path'])` menjaga path lama tidak tertimpa `null`.
- **`destroy()` (baris 87–89)**: sebelum `$media->delete()`, file terkait di disk `public` ikut dihapus dengan `Storage::disk('public')->delete($media->file_path)`.

---

### 14. Bagaimana `MediaResource` membentuk `file_url`, dan mengapa mengembalikan `null` jika tidak ada file?
**Jawaban:**  
Pada `app/Http/Resources/MediaResource.php` (baris 27–28):
```php
'file_path' => $this->file_path,
'file_url' => $this->file_path ? Storage::disk('public')->url($this->file_path) : null,
```
Jika `file_path` terisi (misal `media/abc123.jpg`), `Storage::disk('public')->url(...)` menghasilkan URL publik lengkap berdasarkan `APP_URL` (`.env:5`), yaitu `http://127.0.0.1:8000/storage/media/abc123.jpg`. Jika `file_path` kosong (`null`), `file_url` dikembalikan sebagai `null` agar tidak menghasilkan URL rusak (`/storage/`).

---

### 15. Mengapa di Postman saat melakukan update media sambil mengunggah gambar (`form-data`) harus memakai method `POST` + `_method=PUT`?
**Jawaban:**  
Secara spesifikasi PHP/HTTP, PHP hanya mem-parsing body `multipart/form-data` (yang membawa file biner) pada request dengan HTTP method **`POST`**, bukan `PUT` atau `PATCH`. Oleh karena itu, di Postman digunakan method `POST` ke `/api/creator/media/{media}` dengan body `form-data` yang menyertakan field `_method = PUT` (*method spoofing* Laravel). Jika update hanya berupa teks/JSON tanpa file, method `PUT` atau `PATCH` dengan raw JSON dapat dipakai langsung.

---

### 16. Bagaimana cara memverifikasi secara otomatis seluruh alur JWT, RBAC, dan File Upload di proyek ini?
**Jawaban:**  
Proyek memiliki suite pengujian otomatis di `tests/Feature/FlipPlayApiTest.php` yang dijalankan dengan `php artisan test`:
- `test_seeder_populates_users_creator_and_media` (baris 28–38): memastikan akun `creator@flipplay.test` ber-role `'creator'` dan media ter-seed.
- `test_jwt_auth_register_login_me_and_logout_blacklist` (baris 40–81): menguji register mengabaikan `"role": "creator"`, login salah (`401`), `me` tanpa token (`401`), `me` dengan token (`200`), `logout`, dan penolakan token yang sudah di-logout (`401`).
- `test_public_catalog_and_rbac_protection` (baris 83–127): menguji endpoint publik (`200`), endpoint terproteksi tanpa token (`401`), dan penolakan token `user` di Creator Studio (`403`).
- `test_creator_studio_crud_and_public_disk_file_upload` (baris 129–202): menggunakan `Storage::fake('public')` untuk menguji penolakan file non-gambar (`422`), upload gambar (`201`), penggantian file (`200` + file lama terhapus), dan penghapusan media (`200` + file terhapus).
- `test_user_collection_endpoints_work_with_jwt` (baris 204–238): menguji fitur koleksi user Modul 4 dengan Bearer token JWT (`200`, `201`, `409`, `404`).
