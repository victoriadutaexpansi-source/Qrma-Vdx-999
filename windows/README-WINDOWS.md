# Proyek Windows — Quantum Analyzer QRMA 999

Folder ini berisi konfigurasi Electron untuk mengemas aplikasi web **Quantum Analyzer QRMA 999** menjadi aplikasi desktop Windows offline (`.exe` installer NSIS dan versi portabel x64).

## Isi Folder

- `package.json` — Konfigurasi dependensi `electron` dan `electron-builder`
- `main.cjs` — Proses utama Electron (jendela lanskap `1366×768`, server lokal `127.0.0.1` untuk folder `dist/` agar seluruh aset gambar organ terbaca offline)
- `preload.cjs` — Jembatan aman untuk tombol Layar Penuh (`F11`) dan tutup jendela
- `electron-builder.json` — Konfigurasi installer NSIS dan versi portabel x64
- `icon.png` — Ikon aplikasi Windows
- `build-windows.bat` — Skrip build otomatis satu klik di Windows

## Cara Build `.exe` di Windows

1. Pastikan **Node.js (LTS)** sudah terpasang di komputer Windows.
2. Klik dua kali `windows\build-windows.bat`, atau jalankan perintah berikut di Command Prompt / PowerShell:

```bat
npm install
npm run build
cd windows
npm install
npm run dist:win
```

3. Setelah selesai, file hasil build tersedia di folder `windows\release\`:
   - `Quantum Analyzer QRMA 999 Setup 1.0.0.exe` (installer)
   - `Quantum Analyzer QRMA 999 1.0.0.exe` (portabel)

## Catatan

- Untuk menjalankan versi pengembangan desktop tanpa membuat `.exe`, jalankan `npm run build` di folder utama, lalu `cd windows && npm start`.
- Aplikasi menyimpan riwayat pemeriksaan secara lokal di penyimpanan perangkat (`localStorage`).
