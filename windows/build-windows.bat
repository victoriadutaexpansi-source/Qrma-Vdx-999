@echo off
setlocal
echo === Quantum Analyzer QRMA 999 - Build Windows ===

pushd "%~dp0.."
echo [1/4] Menginstal dependensi web...
call npm install
if errorlevel 1 goto :fail

echo [2/4] Membangun aplikasi web (dist)...
call npm run build
if errorlevel 1 goto :fail
popd

pushd "%~dp0"
echo [3/4] Menginstal dependensi Electron...
call npm install
if errorlevel 1 goto :fail

echo [4/4] Membuat installer Windows (.exe)...
call npm run dist:win
if errorlevel 1 goto :fail
popd

echo.
echo Selesai! File installer dan portabel ada di: windows\release\
pause
exit /b 0

:fail
echo.
echo Terjadi kesalahan saat proses build. Periksa pesan di atas.
pause
exit /b 1
