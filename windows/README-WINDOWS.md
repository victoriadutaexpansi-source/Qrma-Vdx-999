# Proyek Windows 7 32-bit — Quantum Analyzer QRMA 999

Folder ini berisi konfigurasi **Electron 22.3.27 (Chromium 108, ia32 / 32-bit)** agar aplikasi **Quantum Analyzer QRMA 999** dapat berjalan secara native di **Windows 7 SP1 32-bit** (serta tetap dapat dijalankan di Windows 7/8/10/11 64-bit).

## Mengapa Electron 22.3.27?

Electron 22.3.27 adalah versi resmi terakhir yang mendukung **Windows 7 32-bit (`ia32`)** sekaligus sudah mendukung **WebHID** (untuk alat USB **QRMA 999**, `VID 0x5608 / PID 0x0808`) dan **Web Bluetooth** (untuk printer termal **58mm**).

## Isi Folder

- `package.json` — Konfigurasi dependensi `electron@22.3.27` dan `electron-builder@^24.13.3` dengan target `ia32`
- `main.cjs` — Proses utama Electron (mode lanskap, server offline `127.0.0.1`, izin WebHID QRMA 999 & Web Bluetooth 58mm)
- `preload.cjs` — Jembatan aman untuk tombol Layar Penuh (`F11`) dan tutup jendela
- `electron-builder.json` — Konfigurasi installer NSIS dan versi portabel 32-bit (`ia32`)
- `icon.png` — Ikon aplikasi Windows
- `build-windows.bat` — Skrip build otomatis satu klik di Windows

## Cara Build `.exe` Windows 7 32-bit

1. Pastikan **Node.js 22 (LTS)** sudah terpasang di komputer build Windows (atau jalankan workflow GitHub Actions **Build Quantum Analyzer EXE**).
2. Klik dua kali `windows\build-windows.bat`, atau jalankan:

```bat
npm install
npm run build
cd windows
npm install
npm run dist:win32
```

3. Hasil build 32-bit tersedia di folder `windows\release\`:
   - `Quantum-Analyzer-QRMA999-Setup-Win7-32bit.exe` (installer)
   - `Quantum-Analyzer-QRMA999-Portable-Win7-32bit.exe` (portabel tanpa instal)
