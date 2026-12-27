# Build APK Android di GitHub Actions

Proyek ini sudah dilengkapi workflow otomatis untuk membangun file **APK Android** (`Quantum-Analyzer-Android.apk`) langsung di GitHub menggunakan **Capacitor 6** (mendukung Android 5.1 hingga Android terbaru, orientasi **landscape**).

## Langkah Unduh APK dari GitHub
1. Kirim (push) proyek ini ke repositori GitHub Anda melalui tombol **GitHub** di AI Studio.
2. Buka repositori di GitHub, lalu masuk ke tab **Actions**.
3. Pilih workflow **Build Quantum Analyzer APK (Android)** (akan berjalan otomatis saat push ke branch `main`/`master`, atau klik **Run workflow** secara manual).
4. Setelah selesai (centang hijau), buka hasil build dan unduh artifact **`Quantum-Analyzer-Android-APK`**.
5. Ekstrak ZIP tersebut lalu pasang file **`Quantum-Analyzer-Android.apk`** di HP/tablet Android Anda (izinkan *Install unknown apps* / *Sumber tidak dikenal*).

## Catatan Perangkat Keras di Android
- **Laporan PDF A4 & PDF Struk 58mm**: Berfungsi langsung di dalam aplikasi Android dan dapat dikirim ke aplikasi printer termal Bluetooth di Android (seperti RawBT / Bluetooth Print).
- **USB WebHID QRMA 999**: Android WebView tidak menyediakan API WebHID langsung untuk pembacaan USB OTG mentah. Untuk komunikasi langsung dengan alat USB **QRMA 999**, gunakan aplikasi desktop **Windows** (`.exe` dari workflow `Build Quantum Analyzer EXE (Win7 32-bit)`).
- **Bluetooth Langsung**: Android WebView membatasi Web Bluetooth langsung. Gunakan opsi **PDF 58mm** / **Cetak Struk** atau buka versi web di Chrome Android (HTTPS) bila membutuhkan Web Bluetooth langsung.
