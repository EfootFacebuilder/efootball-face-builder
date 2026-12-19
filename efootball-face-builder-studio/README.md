# eFootball Face Builder Studio

PWA Android-first untuk membuat model kepala 3D pemain sepak bola dari foto wajah, untuk alur kerja modding eFootball Mobile.

**Status: PHASE 01 — Frontend Foundation.** Aplikasi sudah punya Dashboard, manajemen project, input foto, 3D viewer, dan Settings.
**Belum ada AI atau rekonstruksi 3D.** Model di viewer adalah placeholder berlabel **DEMO** dan tidak dibuat dari foto.

## Fitur PHASE 01

- Dashboard: logo, Create New Project, Recent Projects, jumlah project
- New Project: nama pemain, mode Single Photo / Multiple Photos (front, left, right, tambahan opsional sampai 6), preview, hapus foto, validasi (JPG/PNG/WebP, maks 15 MB, minimal 256 px, harus bisa didecode)
- Project Manager: simpan, rename, hapus, buka kembali (IndexedDB, 100% lokal)
- 3D Viewer (Three.js + React Three Fiber): rotate, zoom, pan, preset Front/Left/Right/Back/Top, grid, wireframe, pencahayaan, model DEMO
- Settings: tema gelap, info aplikasi, versi, pemakaian storage, tombol install PWA (muncul hanya jika browser mendukung), hapus semua data
- PWA: manifest, service worker (offline setelah kunjungan pertama), ikon

## Struktur folder

```
src/
  components/
    layout/    AppShell (bottom nav), PageHeader
    photos/    PhotoEditor, ProjectThumb
    ui/        Button, Sheet, Toast, Icon, EmptyState, Spinner, Logo
    viewer/    HeadViewer, DemoHead, CameraRig, ViewerBoundary
  hooks/       useObjectUrl, useInstallPrompt
  lib/         db (IndexedDB), types, image (validasi), projects-context, utils
  modules/     kontrak arsitektur untuk fase berikutnya (belum ada implementasi)
  pages/       Dashboard, NewProject, Projects, ProjectPage, Settings, NotFound
public/        ikon, _headers
scripts/       generate-icons.mjs
```

`src/modules/index.ts` mendefinisikan interface (`FaceDetector`, `FaceReconstructor`, `TextureGenerator`, `MeshExporter`, `CompatibilityChecker`) dan daftar roadmap. Fitur-fitur itu belum dibuat.

## Menjalankan di GitHub Codespaces (dari Android)

1. Buka repo di github.com lewat Chrome Android, aktifkan **Desktop site**.
2. Tekan **Code → Codespaces → Create codespace on main**.
3. Di terminal Codespaces:
   ```bash
   npm install
   npm run dev
   ```
4. Codespaces menampilkan notifikasi port 5173. Buka lewat **Ports → Open in Browser**.
5. Cek tipe dan build produksi: `npm run build`.

## Deploy ke Cloudflare Pages (dari Android)

1. Upload seluruh isi folder proyek ini ke repo GitHub (tanpa `node_modules` dan `dist`; sudah ada di `.gitignore`).
2. Buka dash.cloudflare.com di Chrome Android (Desktop site) → **Workers & Pages → Create → Pages → Connect to Git**.
3. Pilih repo, lalu isi:
   - Framework preset: **Vite** (atau None)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = `20`
4. Tekan **Save and Deploy**. Setelah selesai, buka alamat `*.pages.dev`.
5. Untuk memasang di Android: buka alamat itu di Chrome → menu ⋮ → **Install app** / **Add to Home screen**.

Cloudflare Pages otomatis melayani `index.html` untuk route seperti `/projects`, jadi tidak perlu file `_redirects`. `public/_headers` mengatur cache dan header keamanan.

## Catatan teknis

- TypeScript strict, `noUncheckedIndexedAccess` aktif.
- Foto disimpan apa adanya sebagai Blob di IndexedDB (belum dikecilkan). Storage browser dibatasi perangkat.
- Viewer memakai `frameloop="demand"` untuk menghemat baterai.
- Tidak ada backend, tidak ada panggilan jaringan ke layanan eksternal, tidak ada font CDN.

## Batasan yang diketahui di PHASE 01

- Build dan typecheck lulus. Rendering UI dan WebGL **belum diuji di browser nyata** karena lingkungan pembuatan tidak punya browser. Uji di Chrome Android setelah deploy dan laporkan bug apa pun.
- Belum ada pengujian otomatis.
