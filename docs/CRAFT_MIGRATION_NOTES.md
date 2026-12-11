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

## 2. Inventaris Foto Unsplash Lokal & Lisensi (Keputusan K9 & Bagian 8)

Seluruh 4 URL Unsplash yang dirujuk di `frontend/src/` telah diunduh dan disimpan secara lokal di `frontend/public/images/`:

| No | File Lokal | Ukuran | Sumber Asli Unsplash | Halaman Lisensi | Pemakaian |
| --- | --- | ---: | --- | --- | --- |
| 1 | `/images/himar-hero-brew.jpg` | 232.943 B | `https://unsplash.com/photos/photo-1495474472287-4d71bcdd2085` | [Unsplash License](https://unsplash.com/license) | Slide 1 Hero & Banner Parallax Beranda (`HomeHeroSlider.jsx`, `home.css`) |
| 2 | `/images/himar-editorial-1.jpg` | 525.249 B | `https://unsplash.com/photos/photo-1511920170033-f8396924c348` | [Unsplash License](https://unsplash.com/license) | Slide 2 Hero Beranda (`HomeHeroSlider.jsx`) |
| 3 | `/images/himar-editorial-2.jpg` | 392.839 B | `https://unsplash.com/photos/photo-1447933601403-0c6688de566e` | [Unsplash License](https://unsplash.com/license) | Blok 2 Catatan Kedai Beranda (`Home.jsx`) |
| 4 | `/images/himar-visit-cafe.jpg` | 250.063 B | `https://unsplash.com/photos/photo-1445116572660-236099ec97a0` | [Unsplash License](https://unsplash.com/license) | Disiapkan untuk Halaman Kunjungi pada Fase 3 (`Visit.jsx`) |

Ketentuan [Unsplash License](https://unsplash.com/license): mengizinkan pengunduhan, modifikasi, dan pemakaian gratis untuk keperluan komersial maupun non-komersial tanpa kewajiban atribusi (tidak boleh dijual ulang sebagai stok foto mentah).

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

### 4.2 Fase 2 — Beranda (`home-3.html`)

1. **Urutan 8 Blok Beranda (PRD Bagian 5.2, Keputusan K2 & K3)**:
   - **Blok 1 (`craftcoffee-slider-parallax`)**: `HomeHeroSlider.jsx` dibungkus `React.memo` dengan `key` tetap agar mutasi DOM `TweenMax` tidak berbenturan dengan re-render React; `data-autoplay="5000"`, `data-pagination="1"`, `data-navigation="0"`, 2 slide dari konten asli `Home.jsx` dan foto lokal `/images/himar-hero-brew.jpg` & `/images/himar-editorial-1.jpg` (`loading="eager"`).
   - **Blok 2 (Our Story + About Us)**: Pita teks berjalan (`EditorialMarquee`) + seksi `Catatan Kedai` bergaya `home-3.html` dengan teks dekoratif parallax `scrollme`, foto lokal `/images/himar-editorial-2.jpg`, alamat kedai, dan manifesto *The Lost Sheep* & *Merry Gloss*.
   - **Blok 3 (Banner Parallax "Tasty Menus")**: Seksi `themegoods-parallax` (`jarallax`, `speed: 0.8`) menampilkan `Pilihan Utama Barista`, `Dua gelas yang jadi wajah Himar.`, keterangan hitungan `2×` delivery, dan tombol `Buka seluruh katalog`.
   - **Blok 4 (`craftcoffee-service-grid` — Menu Kategori `"Signature Coffee"` dari API)**: Menggantikan daftar 5 kategori statis sesuai Keputusan K3. Menggunakan slot foto berbingkai `92×92 px` via `ImageWithFallback` (agar foto Supabase Storage resolusi kecil 67–237 px tidak pecah dan fallback ke blok warna krem `#f3ecde` bila tanpa foto), klik kartu membuka `MenuDetailModal`, serta menampilkan `ErrorMessage`/`EmptyState` bila API gagal atau kosong.
   - **Blok 5 (`craftcoffee-woocommerce-grid` — Favorit & Terlaris)**: Menampilkan hingga 6 menu terlaris/unggulan non-signature (tanpa mengulang menu `Signature Coffee`), slot produk `156×156 px` di atas pedestal krem `#f3ecde`, badge `Terlaris`, dan pembuka `MenuDetailModal`.
   - **Blok 6 (Blok Gelap "History" `#1e1d19`)**: Tiga langkah pemesanan (`01 Katalog Digital`, `02 Midtrans Instan`, `03 Pickup & Himar Delivery`).
   - **Blok 7 (Agenda Himar — gaya `blog-list.html`)**: Daftar event mendatang memakai struktur `.blog-post-content-wrapper.layout-list` (`CraftEventListItem.jsx`) lengkap dengan lencana tanggal/bulan besar, `ImageWithFallback` (blok krem bila tanpa poster), dan `ErrorMessage`/`EmptyState`.
   - **Blok 8 (`VisitPanel`)**: Blok info kunjungan di `#kunjungi` bergaya Craft krem-hitam-karamel dengan seluruh teks dan tombol WhatsApp/Kunjungi asli.
2. **Status Plugin**:
   - Seluruh plugin asli (`craftcoffee-slider-parallax` + `TweenMax`, `craftcoffee-service-grid`, `jarallax`, `jquery.parallax-scroll`, `jquery.smoove`) tetap dipakai tanpa diganti padanan React.
3. **Ukuran `frontend/dist/` Setelah Fase 2**:
   - Build berhasil (`vite v6.4.5`, `2,66 detik`), tanpa peringatan baru.
   - Bundle aplikasi: `index.html` (`0,97 kB`), CSS (`98,28 kB` / gzip `17,38 kB`), JS (`560,32 kB` / gzip `158,89 kB`).
   - Total `frontend/dist/` (termasuk 4 foto Unsplash lokal `1,40 MB` di `public/images/`): `6.828.742 bytes` (`6,83 MB` / `6,51 MiB`).

### 4.3 Fase 3 — Halaman Publik Lain (`/menu`, `/events`, `/kunjungi`)

1. **Menu (`/menu` — acuan `menu.html` + filter kategori `shop.html`)**:
   - Hero gelap parallax (`is-menu-hero`) dengan judul, deskripsi, dan penghitung jumlah menu aktif.
   - Pencarian dengan debounce `350 ms` dan `CategoryFilter` bergaya `.page-shop-categories-filter` (tab kategori dari API + tombol reset).
   - Daftar menu dikelompokkan per kategori seperti seksi `menu.html` (prioritas `Signature Coffee` di urutan pertama dengan penanda hitungan `2×` delivery), menggunakan layout 2 kolom `.food-menu-grid-wrapper` (`MenuCard.jsx`) lengkap dengan garis titik-titik ke harga, bar sorotan hitam untuk `Unggulan` / `Signature 2×` / `Habis`, dan slot foto `76×76 px` via `ImageWithFallback` (agar foto Supabase berukuran kecil 67–237 px tidak pecah dan slot tanpa foto menampilkan blok warna krem). Klik item membuka `MenuDetailModal`.
2. **Event (`/events` — acuan `blog-list.html`)**:
   - Hero gelap parallax (`is-events-hero`), tab `Mendatang` dan `Sudah berlalu` (`role="tablist"`), serta daftar bergaya `.blog-post-content-wrapper.layout-list` dengan garis waktu vertikal (`01`, `02`, …) dan lencana tanggal/bulan besar (`CraftEventListItem.jsx`).
3. **Kunjungi (`/kunjungi` — acuan `contact-us-1.html`, Keputusan K4)**:
   - Hero gelap parallax (`is-visit-hero`) dengan tombol `Buka rute` dan `Tanya barista`.
   - Blok informasi terstruktur bergaya `contact-us-1.html`: tabel `Jam Buka` (`10.00 – 22.00 WIB`), garis pemisah, blok `01 / Alamat`, `03 / Reservasi & Rombongan`, foto suasana lokal `/images/himar-visit-cafe.jpg` (`Fig. 02 — Ruang Duduk Himar`), peta tertanam Google Maps (`craft-map-frame`), dan CTA penutup. Formulir kontak, shortcode, dan ikon sosial bawaan template dibuang.
4. **Status Plugin & Audit**:
   - Seluruh plugin asli (`themegoods-parallax` / `jarallax`, `jquery.smoove`) tetap berjalan tanpa diganti padanan React.
   - `0` referensi URL eksternal `unsplash`, `upload/`, maupun `Lorem` tersisa di seluruh `frontend/src/`.

### 4.4 Fase 4 — Alur Pesan (Keranjang, Checkout, Status Order, 404, Chat)

1. **Penerapan Token Visual Craft (PRD Bagian 5.6)**:
   - Seluruh komponen alur pesan & halaman tanpa padanan template (`CartDrawer.jsx`, `MenuDetailModal.jsx`, `Checkout.jsx`, `OrderStatus.jsx`, `NotFound.jsx`, `ChatWidget.jsx`, `MessageBubble.jsx`, dan `Toaster` di `main.jsx`) dikonversi ke token Craft: latar krem `#fffbf2` / `#f3ecde`, aksen hitam `#000000` / arang `#1e1d19` / karamel `#c7a17a`, sudut tajam `0px`, garis batas hitam tegas, serta tipografi `bebas_neuebold`, `arkipelagoregular`, dan `Roboto`.
   - Seluruh logika bisnis, validasi formulir, hitungan ganda `2×` menu `Signature Coffee` untuk minimum `Himar Delivery`, syarat `Order Luar Kota` (3 lusin / 36 item), tombol `+12 (1 lusin)` / `Set 3 Lusin (36)`, fallback WhatsApp, integrasi Midtrans Snap (`window.snap.pay`), serta polling otomatis status order (`POLL_INTERVAL_MS` & `FULFILLMENT_POLL_MS`) dipertahankan tanpa perubahan perilaku.
   - Seluruh overlay tetap dibungkus `.craft-ui-layer` agar aturan global tag `button`/`p`/`input` dari CSS Craft tidak merusak tampilan maupun interaksi.
2. **Ukuran `frontend/dist/` Setelah Fase 4**:
   - Build berhasil (`vite v6.4.5`, `2,63 detik`), tanpa peringatan baru.
   - Bundle aplikasi: `index.html` (`0,97 kB`), CSS (`108,46 kB` / gzip `18,43 kB`), JS (`556,02 kB` / gzip `158,09 kB`).
   - Total `frontend/dist/`: `6.834.615 bytes` (`6,83 MB`).

### 4.5 Fase 5 — Penyelesaian, Optimasi, & Audit Akhir

1. **Pembersihan Aset & Komponen Tak Terpakai**:
   - Menghapus 3 komponen editorial lama yang sudah tidak dipakai: `frontend/src/components/SectionIntro.jsx`, `frontend/src/components/EditorialFeature.jsx`, dan `frontend/src/features/events/EventCard.jsx`.
2. **Optimasi Bobot & Build (`frontend/vite.config.js`)**:
   - Menambahkan `manualChunks.vendor` (`react`, `react-dom`, `react-router-dom`, `axios`, `lucide-react`, `react-hot-toast`), sehingga peringatan chunk `> 500 kB` bawaan `main` hilang sepenuhnya.
3. **Aksesibilitas**:
   - Menambahkan aturan `:focus-visible` (`outline: 3px solid var(--craft-accent)`) di dalam `.craft-scope` pada `frontend/src/craft/tokens.css`, mempertahankan `aria-label`, `role="dialog"`, `role="tablist"`, `Esc` untuk menutup drawer/modal, serta `prefers-reduced-motion: reduce`.
4. **Perbandingan Ukuran `frontend/dist/` Sebelum vs Sesudah**:
   - **Sebelum (`main` `931a810`)**: `1.969.053 bytes` (`1,97 MB`) — bundle app `618,82 kB` (`index.js` `549,59 kB` dengan 1 peringatan > 500 kB) + aset statis `1,35 MB`.
   - **Sesudah (`feat/tema-craft`)**: `6.831.151 bytes` (`6,83 MB`) — bundle app `661,99 kB` (`index.html` `1,05 kB`, CSS `104,63 kB`, `vendor.js` `136,85 kB`, `index.js` `419,46 kB`, **0 peringatan**) + aset logo `1,35 MB` + 4 foto lokal `1,40 MB` + aset Craft terkurasi `3,42 MB` (dari `15,7 MB` paket mentah).
   - **Waktu build akhir**: `2,31 detik` (`vite v6.4.5`).
5. **Audit Akhir Lingkup & Konten**:
   - `backend/`, `ai-service/`, `dashboard/`, dan skema database **tidak tersentuh** di git diff terhadap `main`.
   - `0` kemunculan `upload/`, `Lorem`, `Rules for a Productive`, maupun `unsplash` di `frontend/src/` dan `frontend/public/craft/`.
