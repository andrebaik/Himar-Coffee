# Catatan Migrasi Template Craft — Himar Coffee

Dokumen ini mencatat kondisi awal (baseline), keputusan teknis turunan, lisensi aset lokal, serta log penggantian plugin selama migrasi antarmuka publik Himar Coffee ke template **Craft** sesuai PRD v3 (11 Desember 2026).

---

## 1. Status Fase 0 — Persiapan & Baseline

- **Tanggal pemeriksaan**: 11 Desember 2026
- **Commit dasar (`main`)**: `931a810` (`Merge branch 'feat/frontend'`)
- **Branch kerja**: `feat/tema-craft`
- **Status visibilitas repo GitHub (`andrebaik/Himar-Coffee`)**:
  - Hasil cek `https://api.github.com/repos/andrebaik/Himar-Coffee`: **`"private": false`, `"visibility": "public"`** (masih publik).
  - **Tindakan pengamanan lisensi (PRD Bagian 3.3 & K10)**: Belum ada file template Craft yang disalin ke repositori dan belum dilakukan `git commit` pertama sampai pemilik mengubah visibilitas repositori menjadi **Private**.

### 1.1 Hasil Build Awal (`frontend/`)

Perintah: `npm run build` (`vite v6.4.5`)

- **Modul ditransformasi**: `1.695` modul
- **Waktu build Vite**: `2,50 detik` (wall-clock proses `npm run build`: `3,46 detik`)
- **Peringatan bawaan sebelum migrasi**:
  - `Some chunks are larger than 500 kB after minification` pada `dist/assets/index-E1TLi1eZ.js` (`549,59 kB`).

| File `frontend/dist/` | Ukuran (Bytes) | Ukuran Terformat | Gzip |
| --- | ---: | ---: | ---: |
| `dist/index.html` | 968 | 0,97 kB | 0,52 kB |
| `dist/assets/index-Dx4wYo9I.css` | 68.258 | 68,26 kB | 12,87 kB |
| `dist/assets/index-E1TLi1eZ.js` | 549.589 | 549,59 kB | 154,55 kB |
| `dist/favicon.png` | 6.570 | 6,57 kB | — |
| `dist/favicon.svg` | 114 | 0,11 kB | — |
| `dist/logo/himar-emblem.webp` | 97.692 | 97,69 kB | — |
| `dist/logo/himar-logo.webp` | 79.522 | 79,52 kB | — |
| `dist/logo/LOGO HIMAR.png` | 1.166.340 | 1.166,34 kB | — |
| **Subtotal bundle aplikasi (`index.html` + `assets/*`)** | **618.815** | **618,82 kB** | **167,94 kB** |
| **Subtotal aset statis (`public/`)** | **1.350.238** | **1.350,24 kB** | — |
| **Total `frontend/dist/`** | **1.969.053** | **1,97 MB (1,88 MiB)** | — |

---

## 2. Inventaris Foto Unsplash di Kode Awal (Keputusan K9 & Bagian 8)

Empat URL Unsplash yang dirujuk langsung di `frontend/src/` pada kondisi awal (akan diunduh ke `frontend/public/images/` dan dirujuk secara lokal):

1. `frontend/src/pages/Home.jsx` (baris 19)
   - URL sumber: `https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1800&q=85`
   - Halaman Unsplash: `https://unsplash.com/photos/photo-1495474472287-4d71bcdd2085`
   - Lisensi: [Unsplash License](https://unsplash.com/license) (gratis untuk penggunaan komersial & non-komersial tanpa kewajiban atribusi; dilarang menjual ulang foto tanpa modifikasi).
2. `frontend/src/pages/Home.jsx` (baris 22)
   - URL sumber: `https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1400&q=85`
   - Halaman Unsplash: `https://unsplash.com/photos/photo-1511920170033-f8396924c348`
   - Lisensi: [Unsplash License](https://unsplash.com/license).
3. `frontend/src/pages/Home.jsx` (baris 23)
   - URL sumber: `https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1400&q=85`
   - Halaman Unsplash: `https://unsplash.com/photos/photo-1447933601403-0c6688de566e`
   - Lisensi: [Unsplash License](https://unsplash.com/license).
4. `frontend/src/pages/Visit.jsx` (baris 12)
   - URL sumber: `https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1400&q=85`
   - Halaman Unsplash: `https://unsplash.com/photos/photo-1445116572660-236099ec97a0`
   - Lisensi: [Unsplash License](https://unsplash.com/license).

*(Catatan fotografer dan path file lokal masing-masing akan dilengkapi saat pengunduhan dilakukan).*

---

## 3. Verifikasi Paket Template Acuan

File zip `craft-coffee-shop-cafe-restaurant-html-2023-11-27-04-51-15-utc.zip` telah diverifikasi di luar repositori (folder scratch) dengan struktur `craft - placehold/` yang memuat seluruh halaman acuan PRD:

- `home-3.html` (229.515 bytes) — acuan Beranda (`/`)
- `menu.html` (195.253 bytes) & `shop.html` (195.252 bytes) — acuan Menu (`/menu`)
- `blog-list.html` (148.473 bytes) — acuan Event (`/events`) & seksi Agenda di Beranda
- `contact-us-1.html` (154.149 bytes) — acuan Kunjungi (`/kunjungi`)
- Direktori aset: `css/`, `js/`, `fonts/`, `icons/` (`upload/` tidak akan digunakan sesuai Keputusan K8).

---

## 4. Log Keputusan Teknis & Penggantian Plugin

### 4.1 Fase 1 — Kerangka, Isolasi CSS, Loader Plugin, Navbar & Footer

1. **Isolasi CSS dengan CSS Cascade Layers + Pencabutan `<link>` Dinamis**:
   - Urutan layer dideklarasikan di `frontend/src/index.css`: `@layer theme, base, craft, components, utilities;`.
   - Seluruh 17 stylesheet template Craft dimuat melalui `/craft/css/craft-theme.css` ke dalam `layer(craft)` menggunakan `CraftThemeProvider` **hanya pada rute publik**, dan langsung dicabut dari `document.head` (bersama seluruh kelas `body` Craft dan atribut `html[data-menu]`) ketika berpindah ke `/admin/*`.
   - Hasil: `layer(craft)` menang atas `@layer base` (sehingga tipografi `bebas_neuebold`, `arkipelagoregular`, `Roboto`, warna `#fffbf2` & `#000000`, serta layout Elementor tampil otentik), sedangkan `@layer components` (`.craft-ui-layer` untuk `CartDrawer`, `MenuDetailModal`, `ChatWidget`, `Toaster`) dan `@layer utilities` Tailwind tidak tertimpa aturan elemen global (`button`, `p`, `input`) dari `style.css`/`wordpress.css`.
2. **Sanitasi Aset Template (`public/craft/`)**:
   - Hanya file CSS, JS (29 skrip sesuai urutan PRD Bagian 3.2), font (`arkipelago-webfont.woff2`/`.woff`, `bebasneue-bold-webfont.woff`, `themify.woff`/`.ttf`), dan ikon (`modulobox.svg`) yang benar-benar dipakai yang disalin (`3,42 MB` dari `15,7 MB` mentah).
   - Seluruh referensi `url(../upload/...)` di dalam `style.css` dan `custom-css.min.css` telah dibersihkan (`0` referensi `upload/` tersisa), dan seluruh `@font-face` dipasangi `font-display: swap`.
3. **Adaptasi SPA pada Plugin Asli (Tanpa Mengganti Plugin)**:
   - Seluruh plugin asli template dijalankan sesuai urutan PRD Bagian 3.2 melalui `frontend/src/craft/loader.js` (sekali per sesi) dan `frontend/src/craft/useCraftPlugins.js`.
   - Delegated click handler bawaan `craftcoffee-plugins.js` pada `.mobile-main-nav li a` yang memaksa `window.location.href` (reload penuh) dinonaktifkan pasca-muat agar `<Link>` React Router di `#mobile_main_menu` berpindah halaman secara SPA tanpa reload dan tanpa menumpuk listener pada `window.resize`.
   - Array `$.fn.smoove.items` dibersihkan dari node DOM yang sudah unmount setiap pergantian rute, `TweenMax.killChildTweensOf` dan `clearTimeout(slideshow.data('timeout'))` dijalankan saat cleanup, serta `jarallax('destroy')` dipanggil pada elemen halaman yang ditinggalkan.
   - **Belum ada plugin yang diganti padanan React**.
4. **Kontras Logo Himar pada Sticky Header Krem**:
   - Karena aset `/logo/himar-logo.webp` berwarna krem terang di atas latar transparan, pada header transparan di atas hero gelap logo tampil dalam warna aslinya, sedangkan pada sticky/solid header berlatar krem (`#fffbf2`) diterapkan `filter: brightness(0)` agar kontras memenuhi WCAG AAA.
5. **Ukuran `frontend/dist/` Setelah Fase 1**:
   - Build berhasil (`vite v6.4.5`, `2,62 detik`), tanpa peringatan baru.
   - Bundle aplikasi: `index.html` (`0,97 kB`), CSS (`80,08 kB` / gzip `15,02 kB`), JS (`560,63 kB` / gzip `158,40 kB`).
   - Total `frontend/dist/` (termasuk `public/craft/` dan `public/logo/`): `5.409.756 bytes` (`5,41 MB` / `5,16 MiB`).
   - Catatan commit: bekerja secara lokal di branch `feat/tema-craft` tanpa `git push` ke remote publik sesuai arahan pemilik.
