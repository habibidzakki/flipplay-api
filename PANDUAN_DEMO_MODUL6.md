# Panduan Praktis & Bank Tanya-Jawab Demo Modul 6 — FlipPlay

> **Topik:** Integrasi Frontend JavaScript Murni dengan REST API Laravel, Autentikasi JWT, Role-Based Access Control (RBAC), File Upload (`FormData`), dan Dokumentasi.  
> **Lingkungan Lokal:** Backend `http://127.0.0.1:8000/api` | Frontend `http://127.0.0.1:5500`

---

## 1. Checklist Persiapan Sebelum Demo

Pastikan semua layanan dan konfigurasi berikut sudah aktif sebelum presentasi dimulai:

- [ ] **MySQL / Laragon aktif:** Buka Laragon → klik **Start All** (pastikan service MySQL pada port `3306` berjalan hijau).
- [ ] **Database & seeder siap:** Jika database baru/kosong, jalankan:
  ```bash
  php artisan migrate --seed
  ```
- [ ] **Symlink storage aktif:** Pastikan folder `public/storage` terhubung ke `storage/app/public` agar gambar cover bisa diakses lewat URL publik:
  ```bash
  php artisan storage:link
  ```
- [ ] **Backend Laravel berjalan:** Jalankan di terminal root project `C:\pemrograman web\flipplay-api`:
  ```bash
  php artisan serve
  ```
  Verifikasi endpoint publik merespons di `http://127.0.0.1:8000/api/media`.
- [ ] **Frontend Live Server berjalan:** Buka `frontend/index.html` menggunakan ekstensi **Live Server** VS Code pada alamat `http://127.0.0.1:5500/frontend/index.html` (atau root Live Server sesuai folder yang dibuka).
- [ ] **Base URL frontend sesuai:** Cek `frontend/js/config.js` mengarah ke `http://127.0.0.1:8000/api`.
- [ ] **Browser DevTools siap:** Buka tab **Network** (filter `Fetch/XHR`) dan tab **Application → Local Storage** agar alur token, status HTTP (`200`, `201`, `401`, `403`, `422`), dan payload `FormData` mudah ditunjukkan ke penguji.
- [ ] **Siapkan 1 file gambar uji:** Misalnya `.jpg`, `.png`, atau `.webp` berukuran di bawah 10 MB untuk demo upload cover.

---

## 2. Daftar Akun Uji Coba

Akun berasal dari `database/seeders/UserSeeder.php` dan `database/seeders/CreatorSeeder.php`.

| Role | Nama | Email | Password | Akses Utama |
| :--- | :--- | :--- | :--- | :--- |
| `user` | Raka Pratama | `raka@flipplay.test` | `password123` | Katalog publik, koleksi pribadi, `/auth/me`, `/auth/logout` |
| `user` | Nadia Putri | `nadia@flipplay.test` | `password123` | Sama seperti di atas |
| `user` | Bima Wijaya | `bima@flipplay.test` | `password123` | Sama seperti di atas |
| `creator` | Creator Studio FlipPlay | `creator@flipplay.test` | `password123` | Semua akses `user` + **Creator Studio** (CRUD & upload cover) |

> **Catatan:** Registrasi baru melalui `register.html` selalu menghasilkan akun dengan role `user` (tidak bisa memilih `creator` dari client).

---

## 3. Alur Demo Langkah demi Langkah

### Langkah 1 — Katalog Publik & Pencarian (`index.html`)
1. Buka `http://127.0.0.1:5500/frontend/index.html` (dalam kondisi belum login).
2. Tunjukkan hero section **"SETIAP CERITA PUNYA DUNIANYA."** lalu klik **Mulai Menjelajah** untuk menggulir ke section **The Vibe Grid**.
3. Tunjukkan di tab **Network** bahwa halaman memanggil `GET /api/media?page=1` **tanpa header `Authorization`** (public route) dan menampilkan loading indicator sebelum grid poster dirender.
4. Ketik kata kunci pada kolom pencarian (misal judul konten yang ada di database), klik **Cari**, dan tunjukkan request `GET /api/media?page=1&search=...`. Klik **Reset** untuk kembali ke daftar penuh.

### Langkah 2 — Login sebagai `user` & Menu Creator Studio Tersembunyi
1. Klik **Login** pada navbar untuk menuju `login.html`.
2. Masukkan `raka@flipplay.test` / `password123`, lalu klik **Login**.
3. Tunjukkan di DevTools → **Application → Local Storage** bahwa key berikut tersimpan: `token`, `userRole` (`user`), `userName`, `userEmail`, dan `userId`.
4. Di navbar `index.html`, tunjukkan bahwa **menu Creator Studio tidak ditampilkan** (`class="hidden"`), dan tombol **Cek Sesi (`/auth/me`)** serta **Logout** muncul.
5. *(Opsional)* Klik **Cek Sesi (`/auth/me`)** untuk membuktikan header `Authorization: Bearer <token>` otomatis disisipkan oleh `apiFetch()`.

### Langkah 3 — Uji Route Guard (`creator-studio.html` Redirect ke `login.html`)
1. Selagi masih login sebagai `user`, ketik langsung URL `creator-studio.html` di address bar browser.
2. Tunjukkan bahwa `requireCreatorAccess()` di `frontend/js/auth.js` langsung mengalihkan pengguna kembali ke `login.html` dengan pesan notice:  
   *"Akses ditolak: Creator Studio hanya untuk pengguna dengan role creator."*
3. *(Opsional)* Coba juga saat belum login sama sekali — akan diarahkan ke `login.html` dengan pesan *"Silakan login terlebih dahulu untuk mengakses Creator Studio."*

### Langkah 4 — Login sebagai `creator`
1. Pada `login.html`, login menggunakan `creator@flipplay.test` / `password123`.
2. Setelah diarahkan ke `index.html`, tunjukkan bahwa `userRole` di Local Storage bernilai `creator` dan **menu Creator Studio kini tampil** di navbar.
3. Klik menu **Creator Studio** untuk masuk ke `creator-studio.html`. Tunjukkan daftar konten dimuat dari `GET /api/creator/media?page=1`.

### Langkah 5 — Uji Validasi `422` per Field (Submit Form Kosong)
1. Biarkan seluruh field wajib (`title`, `type`, `genre`) dalam keadaan kosong.
2. Klik **Simpan Konten**.
3. Tunjukkan di tab **Network** bahwa backend membalas HTTP **`422 Unprocessable Content`** berisi objek `errors`.
4. Tunjukkan di UI bahwa pesan error tampil **tepat di bawah masing-masing field** (bukan `alert()` generik), dan tombol submit tidak stuck dalam keadaan disabled.

### Langkah 6 — Tambah Konten Tipe `movie` + Upload Cover (`FormData`)
1. Isi **Judul Konten** (unik, misal `Spirited Away Demo`), **Genre** (`Fantasy, Adventure`), dan **Deskripsi**.
2. Pilih **Tipe** = `movie`.
   - Tunjukkan bahwa input **Jumlah Episode** otomatis terisi **`1`** dan menjadi **`readOnly`** (tidak bisa diubah manual, tetapi nilainya tetap ikut terkirim ke API).
   - Coba ganti sebentar ke `anime`/`drama` untuk membuktikan `readOnly` terbuka kembali, lalu kembalikan ke `movie`.
3. Biarkan **Tahun Rilis** dan **Rating** **kosong** untuk membuktikan nilai default backend (`release_year` = tahun sekarang, `rating` = `0`).
4. Pilih gambar cover pada input **Cover / Thumbnail** dan tunjukkan preview gambar muncul sebelum disubmit.
5. Klik **Simpan Konten**.
   - Tunjukkan di tab **Network** bahwa request berupa `POST /api/creator/media` dengan `Content-Type: multipart/form-data; boundary=...` (diatur otomatis oleh browser).
   - Status **`201 Created`**. Konten langsung muncul di tabel Creator Studio dan saat kembali ke `index.html`, cover tampil dari `file_url`.

### Langkah 7 — Uji Edit & Hapus Konten
1. Klik tombol **Edit** pada konten yang baru dibuat. Form otomatis terisi ulang, heading berubah menjadi `Edit Konten #<id>`, dan tombol berubah menjadi **Update Konten**.
2. Ubah judul atau deskripsi (dan boleh upload cover baru atau biarkan kosong untuk mempertahankan cover lama), lalu klik **Update Konten**.
   - Tunjukkan di tab **Network** bahwa request dikirim sebagai `POST /api/creator/media/{id}` dengan field **`_method=PATCH`** (Laravel method spoofing) dan dibalas **`200 OK`**.
3. Klik tombol **Hapus** pada konten demo tersebut.
   - Tunjukkan dialog konfirmasi terlebih dahulu (jika dibatalkan, tidak ada request `DELETE` terkirim).
   - Klik **OK**, tunjukkan request `DELETE /api/creator/media/{id}` berhasil dan item hilang dari tabel.

### Langkah 8 — Uji `401 Unauthorized` (Hapus Token Manual)
1. Buka DevTools → **Application → Local Storage** → hapus key `token` (atau ubah nilainya menjadi teks acak seperti `token_rusak`).
2. Di halaman `index.html`, klik **Cek Sesi (`/auth/me`)** (atau di `creator-studio.html`, klik **Refresh** / submit form).
3. Tunjukkan di tab **Network** bahwa backend membalas **`401 Unauthorized`**.
4. `apiFetch()` menangkap status `401` secara global, memanggil `handleExpiredSession()`, membersihkan seluruh sesi di `localStorage`, menampilkan pesan *"Sesi Anda telah berakhir, silakan login kembali."*, dan mengalihkan pengguna ke `login.html`.

### Langkah 9 — Uji Logout
1. Login kembali sebagai `user` atau `creator`.
2. Klik **Logout** di navbar.
3. Tunjukkan di tab **Network** bahwa frontend memanggil **`POST /api/auth/logout`** dengan Bearer token untuk menginvalidasi token di server (bukan sekadar menghapus di client).
4. Setelah itu, blok `finally` menghapus semua data sesi di `localStorage` dan mengarahkan kembali ke `login.html`.
5. Buka `creator-studio.html` kembali untuk membuktikan akses sudah terkunci lagi.

---

## 4. Rangkuman Lokasi File Penting

| File | Peran Utama |
| :--- | :--- |
| `app/Http/Controllers/MediaController.php` | CRUD media (`index`, `show`, `store`, `update`, `destroy`), upload/hapus file di disk `public`, serta pemberian nilai default (`rating = 0`, `release_year = date('Y')`, `episodes = 1` untuk `movie` atau jika kosong). |
| `app/Http/Requests/StoreMediaRequest.php` | Aturan validasi `POST` tambah media (termasuk `unique:media,title`, mime gambar, dan maks 10 MB). |
| `app/Http/Requests/UpdateMediaRequest.php` | Aturan validasi `PATCH` update media menggunakan `sometimes` dan `Rule::unique(...)->ignore(...)`. |
| `frontend/index.html` | Halaman utama berisi hero section FlipPlay Modul 1–3 (`#beranda`) dan section katalog dinamis (`#katalog` / The Vibe Grid). |
| `frontend/creator-studio.html` | Halaman manajemen konten khusus role `creator` (form tambah/edit, preview cover, dan daftar konten studio). |
| `frontend/js/studio.js` | Logika Creator Studio: route guard, `syncEpisodesByType()` (`readOnly` otomatis untuk `movie`), `buildFormData()` + `_method=PATCH`, submit, edit, hapus, pagination, dan validasi `422`. |
| `frontend/js/api.js` | Pembungkus `apiFetch()` terpusat: injeksi `Authorization: Bearer`, deteksi `FormData`, dan penanganan global `401`. |
| `frontend/css/style.css` | Stylesheet CSS murni (tanpa Tailwind / `node_modules`) bertema dark `#0a0a0a` dengan aksen gradasi pink–rose–oranye dan tipografi `Anton` + `DM Sans`. |

---

## 5. Bank Pertanyaan & Jawaban (Tanya-Jawab Demo)

### 1. Apa itu CORS dan mengapa perlu dikonfigurasi saat mengintegrasikan frontend dengan Laravel API?
**Jawaban:**  
CORS (*Cross-Origin Resource Sharing*) adalah mekanisme keamanan browser yang membatasi request `fetch`/AJAX lintas origin (perbedaan skema, domain, atau port). Pada demo lokal, frontend berjalan di `http://127.0.0.1:5500` sedangkan backend di `http://127.0.0.1:8000` (berbeda port, sehingga dianggap cross-origin). Laravel harus mengizinkan origin frontend (dan header seperti `Authorization` serta `Content-Type`) agar browser tidak memblokir respons dengan error *"blocked by CORS policy"*. Error `401`/`403` bukan masalah CORS, melainkan autentikasi/otorisasi.

### 2. Mengapa token JWT disimpan di `localStorage` pada demo ini, dan apa risiko serta alternatifnya?
**Jawaban:**  
`localStorage` digunakan karena sederhana untuk frontend statis JavaScript murni dan nilainya tetap bertahan saat halaman di-refresh hingga pengguna logout atau menghapus data browser. Risikonya adalah **XSS (*Cross-Site Scripting*)**: JavaScript apa pun yang berjalan di origin yang sama dapat membaca `localStorage.getItem('token')`. Pada aplikasi production yang lebih sensitif, alternatif yang lebih aman adalah menyimpan token di **cookie `HttpOnly`** (tidak dapat dibaca JavaScript) atau pola *hybrid* (access token berumur pendek di memory + refresh token di cookie `HttpOnly`).

### 3. Mengapa upload file harus menggunakan `FormData` dan tidak boleh mengatur header `Content-Type` secara manual?
**Jawaban:**  
File biner tidak dapat dikirim dalam payload JSON biasa (`JSON.stringify`). `FormData` membungkus field teks dan file menjadi format `multipart/form-data`. Jika `Content-Type: multipart/form-data` ditulis manual tanpa nilai `boundary=...`, server tidak akan bisa memisahkan batas antar field dan file di body request sehingga parsing gagal. Karena itu di `apiFetch()` ada pengecekan `!(fetchOptions.body instanceof FormData)` agar browser otomatis menyertakan header beserta `boundary` yang benar.

### 4. Mengapa saat update konten dengan file dikirim sebagai `POST` ditambah `_method=PATCH`, bukan langsung `PATCH`?
**Jawaban:**  
PHP secara native tidak mem-parsing body `multipart/form-data` untuk request dengan HTTP method `PATCH` atau `PUT` (variabel `$_POST` dan `$_FILES` hanya otomatis terisi untuk `POST`). Solusi standar Laravel adalah **method spoofing**: tetap mengirim request sebagai `POST` sambil menyisipkan `formData.append('_method', 'PATCH')` agar router Laravel mengarahkannya ke method `update()`.

### 5. Apa perbedaan `readOnly` dan `disabled` pada input Jumlah Episode saat memilih tipe `movie`?
**Jawaban:**  
Input dengan atribut **`disabled`** **tidak akan disertakan** oleh browser saat membentuk `new FormData(form)` maupun saat submit form HTML biasa. Sebaliknya, input dengan atribut **`readOnly`** tetap mencegah pengguna mengetik/mengubah nilainya secara manual, namun nilainya (`1`) **tetap ikut terkirim** ke backend dalam `FormData` tanpa perlu menambahkan `formData.append('episodes', 1)` secara terpisah.

### 6. Apa perbedaan validasi `422` dengan pemberian nilai default di backend (`MediaController.php`)?
**Jawaban:**  
- **Validasi `422`** (didefinisikan di `StoreMediaRequest` / `UpdateMediaRequest`) menolak request jika **field wajib** tidak diisi atau format data tidak sesuai aturan (misal `title` kosong, `title` duplikat, atau file bukan gambar/lebih dari 10 MB). Responsnya berupa HTTP `422` berisi objek `errors` per field yang ditampilkan langsung di bawah masing-masing input.
- **Nilai default di backend** digunakan untuk **field opsional** yang memang boleh kosong (`nullable` di FormRequest) tetapi kolom databasenya `NOT NULL` (seperti `rating`, `release_year`, dan `episodes`). Jika dikosongkan dari form, `ConvertEmptyStringsToNull` mengubahnya menjadi `null`, sehingga `MediaController` mengisi nilai default (`rating = 0`, `release_year = date('Y')`, `episodes = 1`) sebelum disimpan agar tidak memicu error `500` (`SQLSTATE[23000]: Integrity constraint violation: 1048`).

### 7. Mengapa menyembunyikan menu Creator Studio dan memasang route guard di frontend saja tidak cukup untuk keamanan?
**Jawaban:**  
Segala sesuatu di sisi frontend (termasuk menghapus class `hidden`, mengubah `userRole` di `localStorage`, atau mem-bypass `requireCreatorAccess()`) dapat dimodifikasi oleh pengguna lewat Browser DevTools atau dilewati dengan mengirim request langsung melalui Postman/`curl`. Oleh karena itu, frontend hanya berfungsi untuk **pengalaman pengguna (UX)**, sedangkan **keamanan sesungguhnya** tetap ditegakkan oleh backend melalui middleware **`auth:api`** (`401`) dan **`role:creator`** (`403`) di `routes/api.php`.
