import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const APP_ID = 'com.victoriadutaexpansi.qrma999';
const androidDir = path.join(__dirname, 'android');
const appMainDir = path.join(androidDir, 'app', 'src', 'main');
const manifestPath = path.join(appMainDir, 'AndroidManifest.xml');
const resDir = path.join(appMainDir, 'res');
const xmlDir = path.join(resDir, 'xml');
const stringsPath = path.join(resDir, 'values', 'strings.xml');
const filePathsXml = path.join(xmlDir, 'file_paths.xml');
const deviceFilterXml = path.join(xmlDir, 'device_filter.xml');
const iconSource = path.resolve(__dirname, '..', 'windows', 'icon.png');
const javaPackageDir = path.join(appMainDir, 'java', ...APP_ID.split('.'));
const mainActivityPath = path.join(javaPackageDir, 'MainActivity.java');
const buildGradlePath = path.join(androidDir, 'app', 'build.gradle');

if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml tidak ditemukan di:', manifestPath);
  process.exit(1);
}

if (!fs.existsSync(xmlDir)) {
  fs.mkdirSync(xmlDir, { recursive: true });
}

// 1. Write USB OTG device_filter.xml for QRMA 999 (VID 0x5608 = 22024, PID 0x0808 = 2056)
const usbFilterContent = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- QRMA 999 USB HID Device: VID 0x5608 (22024), PID 0x0808 (2056) -->
    <usb-device vendor-id="22024" product-id="2056" />
    <!-- Cadangan untuk revisi hardware dengan Vendor ID sama -->
    <usb-device vendor-id="22024" />
</resources>
`;
fs.writeFileSync(deviceFilterXml, usbFilterContent, 'utf8');
console.log('device_filter.xml dibuat untuk USB OTG QRMA 999 (5608:0808).');

// 2. Patch AndroidManifest.xml: sensorLandscape + USB_DEVICE_ATTACHED intent filter + permissions
let manifest = fs.readFileSync(manifestPath, 'utf8');

if (!manifest.includes('android:screenOrientation=')) {
  manifest = manifest.replace(
    /(<activity\b[^>]*android:name="\.MainActivity")/,
    '$1\n            android:screenOrientation="sensorLandscape"'
  );
}

if (!manifest.includes('android.hardware.usb.action.USB_DEVICE_ATTACHED')) {
  const usbIntentBlock = `
            <intent-filter>
                <action android:name="android.hardware.usb.action.USB_DEVICE_ATTACHED" />
            </intent-filter>
            <meta-data
                android:name="android.hardware.usb.action.USB_DEVICE_ATTACHED"
                android:resource="@xml/device_filter" />`;
  manifest = manifest.replace(
    /(<activity\b[^>]*android:name="\.MainActivity"[\s\S]*?)(\s*<\/activity>)/,
    `$1${usbIntentBlock}$2`
  );
}

const extraPermissions = [
  {
    check: 'android.permission.BLUETOOTH"',
    line: '    <uses-permission android:name="android.permission.BLUETOOTH" android:maxSdkVersion="30" />',
  },
  {
    check: 'android.permission.BLUETOOTH_ADMIN"',
    line: '    <uses-permission android:name="android.permission.BLUETOOTH_ADMIN" android:maxSdkVersion="30" />',
  },
  {
    check: 'android.permission.BLUETOOTH_CONNECT"',
    line: '    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />',
  },
  {
    check: 'android.permission.BLUETOOTH_SCAN"',
    line: '    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation" />',
  },
  {
    check: 'android.permission.ACCESS_FINE_LOCATION"',
    line: '    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" android:maxSdkVersion="30" />',
  },
  {
    check: 'android.permission.WRITE_EXTERNAL_STORAGE"',
    line: '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />',
  },
  {
    check: 'android.hardware.usb.host',
    line: '    <uses-feature android:name="android.hardware.usb.host" android:required="false" />',
  },
  {
    check: 'android.hardware.bluetooth_le',
    line: '    <uses-feature android:name="android.hardware.bluetooth_le" android:required="false" />',
  },
];

const linesToInsert = extraPermissions
  .filter((p) => !manifest.includes(p.check))
  .map((p) => p.line);

if (linesToInsert.length > 0) {
  manifest = manifest.replace(
    '</manifest>',
    `\n${linesToInsert.join('\n')}\n</manifest>`
  );
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('AndroidManifest.xml diperbarui (sensorLandscape + USB OTG intent + izin Bluetooth/USB).');

// 3. Patch strings.xml: app display name
if (fs.existsSync(stringsPath)) {
  let stringsXml = fs.readFileSync(stringsPath, 'utf8');
  stringsXml = stringsXml
    .replace(
      /<string name="app_name">[^<]*<\/string>/,
      '<string name="app_name">Quantum Analyzer</string>'
    )
    .replace(
      /<string name="title_activity_main">[^<]*<\/string>/,
      '<string name="title_activity_main">Quantum Analyzer</string>'
    );
  fs.writeFileSync(stringsPath, stringsXml, 'utf8');
  console.log('strings.xml diperbarui (Quantum Analyzer).');
}

// 4. Ensure FileProvider cache-path includes shared/ for PDF sharing
if (fs.existsSync(filePathsXml)) {
  let fp = fs.readFileSync(filePathsXml, 'utf8');
  const hasCacheShared = /<cache-path[^>]*path="(?:shared\/|\.)"/.test(fp);
  if (!hasCacheShared) {
    fp = fp.replace(
      '</paths>',
      '    <cache-path name="shared_pdf" path="shared/" />\n</paths>'
    );
    fs.writeFileSync(filePathsXml, fp, 'utf8');
    console.log('file_paths.xml diperbarui untuk berbagi PDF.');
  }
} else {
  const defaultFp = `<?xml version="1.0" encoding="utf-8"?>
<paths xmlns:android="http://schemas.android.com/apk/res/android">
    <external-path name="my_images" path="." />
    <cache-path name="shared_pdf" path="shared/" />
</paths>
`;
  fs.writeFileSync(filePathsXml, defaultFp, 'utf8');
  console.log('file_paths.xml dibuat untuk berbagi PDF.');
}

// 5. Apply Quantum Analyzer app icon across mipmap folders
if (fs.existsSync(iconSource)) {
  const entries = fs.readdirSync(resDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('mipmap-anydpi')) {
      const anydpiDir = path.join(resDir, entry.name);
      for (const xmlName of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
        const xmlPath = path.join(anydpiDir, xmlName);
        if (fs.existsSync(xmlPath)) fs.unlinkSync(xmlPath);
      }
      continue;
    }
    if (entry.name.startsWith('mipmap-')) {
      const targetDir = path.join(resDir, entry.name);
      fs.copyFileSync(iconSource, path.join(targetDir, 'ic_launcher.png'));
      fs.copyFileSync(iconSource, path.join(targetDir, 'ic_launcher_round.png'));
    }
  }
  console.log('Ikon Quantum Analyzer diterapkan ke semua ukuran mipmap Android.');
}

// 6. Write MainActivity.java with native JS bridge + USB OTG Host driver for QRMA 999
fs.mkdirSync(javaPackageDir, { recursive: true });
const mainActivityJava = `package ${APP_ID};

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.hardware.usb.UsbConstants;
import android.hardware.usb.UsbDevice;
import android.hardware.usb.UsbDeviceConnection;
import android.hardware.usb.UsbEndpoint;
import android.hardware.usb.UsbInterface;
import android.hardware.usb.UsbManager;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import androidx.core.content.FileProvider;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.util.HashMap;
import java.util.Locale;

public class MainActivity extends BridgeActivity {
    private static final int QRMA_VENDOR_ID = 0x5608;
    private static final int QRMA_PRODUCT_ID = 0x0808;
    private static final String ACTION_USB_PERMISSION = "${APP_ID}.USB_PERMISSION";

    private boolean isImmersive = false;
    private WebView printWebView = null;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    private UsbManager usbManager = null;
    private UsbDevice usbDevice = null;
    private UsbInterface usbInterface = null;
    private UsbEndpoint usbInEndpoint = null;
    private UsbEndpoint usbOutEndpoint = null;
    private UsbDeviceConnection usbConnection = null;
    private Thread usbReadThread = null;
    private volatile boolean usbRunning = false;
    private volatile boolean usbConnected = false;
    private volatile String usbDeviceName = "";
    private volatile String usbLastError = "";
    private volatile int usbVid = 0;
    private volatile int usbPid = 0;
    private boolean usbReceiverRegistered = false;
    private final Object usbLock = new Object();
    private final Object usbWriteLock = new Object();

    private final BroadcastReceiver usbReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null || intent.getAction() == null) return;
            String action = intent.getAction();
            UsbDevice device = extractUsbDevice(intent);

            if (ACTION_USB_PERMISSION.equals(action)) {
                boolean granted = intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false);
                if (granted && device != null) {
                    openQrmaUsbDevice(device);
                } else {
                    usbLastError = "Izin akses USB OTG ditolak.";
                    emitUsbError(usbLastError);
                }
            } else if (UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(action)) {
                if (device != null && isQrmaCandidate(device)) {
                    connectOrRequestPermission(device, false);
                }
            } else if (UsbManager.ACTION_USB_DEVICE_DETACHED.equals(action)) {
                if (device != null && usbDevice != null && device.getDeviceId() == usbDevice.getDeviceId()) {
                    closeUsbConnection("Kabel USB OTG QRMA 999 dicabut.", true);
                }
            }
        }
    };

    private UsbDevice extractUsbDevice(Intent intent) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            return intent.getParcelableExtra(UsbManager.EXTRA_DEVICE, UsbDevice.class);
        }
        return intent.getParcelableExtra(UsbManager.EXTRA_DEVICE);
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        usbManager = (UsbManager) getSystemService(Context.USB_SERVICE);
        registerUsbReceiver();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView wv = this.bridge.getWebView();
            WebSettings settings = wv.getSettings();
            settings.setDomStorageEnabled(true);
            settings.setMediaPlaybackRequiresUserGesture(false);
            wv.addJavascriptInterface(new AndroidNativeBridge(), "androidBridge");
        }

        handleUsbLaunchIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleUsbLaunchIntent(intent);
    }

    @Override
    public void onDestroy() {
        closeUsbConnection("", false);
        unregisterUsbReceiver();
        printWebView = null;
        super.onDestroy();
    }

    private void registerUsbReceiver() {
        if (usbReceiverRegistered) return;
        IntentFilter filter = new IntentFilter();
        filter.addAction(ACTION_USB_PERMISSION);
        filter.addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED);
        filter.addAction(UsbManager.ACTION_USB_DEVICE_DETACHED);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(usbReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(usbReceiver, filter);
        }
        usbReceiverRegistered = true;
    }

    private void unregisterUsbReceiver() {
        if (!usbReceiverRegistered) return;
        try {
            unregisterReceiver(usbReceiver);
        } catch (Exception ignored) {
        }
        usbReceiverRegistered = false;
    }

    private void handleUsbLaunchIntent(Intent intent) {
        if (intent == null) return;
        if (UsbManager.ACTION_USB_DEVICE_ATTACHED.equals(intent.getAction())) {
            UsbDevice device = extractUsbDevice(intent);
            if (device != null && isQrmaCandidate(device)) {
                connectOrRequestPermission(device, false);
            }
        }
    }

    private boolean isUsbHostAvailable() {
        if (usbManager == null) return false;
        PackageManager pm = getPackageManager();
        return pm != null && pm.hasSystemFeature(PackageManager.FEATURE_USB_HOST);
    }

    private boolean isQrmaCandidate(UsbDevice device) {
        if (device == null) return false;
        return device.getVendorId() == QRMA_VENDOR_ID;
    }

    private UsbDevice findQrmaDevice() {
        if (usbManager == null) return null;
        HashMap<String, UsbDevice> map = usbManager.getDeviceList();
        if (map == null || map.isEmpty()) return null;

        UsbDevice vendorFallback = null;
        for (UsbDevice d : map.values()) {
            if (d.getVendorId() == QRMA_VENDOR_ID && d.getProductId() == QRMA_PRODUCT_ID) {
                return d;
            }
            if (d.getVendorId() == QRMA_VENDOR_ID && vendorFallback == null) {
                vendorFallback = d;
            }
        }
        return vendorFallback;
    }

    private String describeAttachedDevices() {
        if (usbManager == null) return "";
        HashMap<String, UsbDevice> map = usbManager.getDeviceList();
        if (map == null || map.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        for (UsbDevice d : map.values()) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(String.format(Locale.US, "%04X:%04X", d.getVendorId(), d.getProductId()));
        }
        return sb.toString();
    }

    private boolean connectOrRequestPermission(UsbDevice device, boolean autoMode) {
        if (usbManager == null || device == null) return false;
        if (usbConnected && usbDevice != null && usbDevice.getDeviceId() == device.getDeviceId()) {
            emitUsbConnected();
            return true;
        }
        if (usbManager.hasPermission(device)) {
            return openQrmaUsbDevice(device);
        }
        if (autoMode) {
            return false;
        }
        try {
            emitUsbEvent("{\"type\":\"connecting\"}");
            Intent permIntent = new Intent(ACTION_USB_PERMISSION);
            permIntent.setPackage(getPackageName());
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                flags |= PendingIntent.FLAG_MUTABLE;
            }
            PendingIntent pi = PendingIntent.getBroadcast(this, 0, permIntent, flags);
            usbManager.requestPermission(device, pi);
            return true;
        } catch (Exception e) {
            usbLastError = "Gagal meminta izin USB OTG: " + e.getMessage();
            emitUsbError(usbLastError);
            return false;
        }
    }

    private boolean openQrmaUsbDevice(UsbDevice device) {
        synchronized (usbLock) {
            closeUsbConnectionInternal();
            if (usbManager == null) return false;

            UsbDeviceConnection conn = usbManager.openDevice(device);
            if (conn == null) {
                usbLastError = "Tidak dapat membuka perangkat USB OTG. Cabut lalu colok ulang kabel OTG.";
                emitUsbError(usbLastError);
                return false;
            }

            UsbInterface chosenIface = null;
            UsbEndpoint inEp = null;
            UsbEndpoint outEp = null;

            // Prefer HID interface first
            for (int i = 0; i < device.getInterfaceCount(); i++) {
                UsbInterface iface = device.getInterface(i);
                if (iface.getInterfaceClass() == UsbConstants.USB_CLASS_HID) {
                    chosenIface = iface;
                    break;
                }
            }
            if (chosenIface == null && device.getInterfaceCount() > 0) {
                chosenIface = device.getInterface(0);
            }

            if (chosenIface == null || !conn.claimInterface(chosenIface, true)) {
                conn.close();
                usbLastError = "Gagal mengklaim antarmuka HID QRMA 999 di USB OTG.";
                emitUsbError(usbLastError);
                return false;
            }

            // Pick Interrupt endpoints first, fallback to Bulk endpoints
            for (int i = 0; i < chosenIface.getEndpointCount(); i++) {
                UsbEndpoint ep = chosenIface.getEndpoint(i);
                int dir = ep.getDirection();
                int type = ep.getType();
                if (dir == UsbConstants.USB_DIR_IN) {
                    if (type == UsbConstants.USB_ENDPOINT_XFER_INT || inEp == null) {
                        inEp = ep;
                    }
                } else if (dir == UsbConstants.USB_DIR_OUT) {
                    if (type == UsbConstants.USB_ENDPOINT_XFER_INT || outEp == null) {
                        outEp = ep;
                    }
                }
            }

            if (inEp == null) {
                // Scan other interfaces as fallback
                for (int i = 0; i < device.getInterfaceCount(); i++) {
                    UsbInterface iface = device.getInterface(i);
                    if (iface == chosenIface) continue;
                    for (int j = 0; j < iface.getEndpointCount(); j++) {
                        UsbEndpoint ep = iface.getEndpoint(j);
                        if (ep.getDirection() == UsbConstants.USB_DIR_IN) {
                            if (conn.claimInterface(iface, true)) {
                                chosenIface = iface;
                                inEp = ep;
                                break;
                            }
                        }
                    }
                    if (inEp != null) break;
                }
            }

            if (inEp == null) {
                try { conn.releaseInterface(chosenIface); } catch (Exception ignored) {}
                conn.close();
                usbLastError = "Endpoint baca sensor QRMA 999 tidak ditemukan.";
                emitUsbError(usbLastError);
                return false;
            }

            usbDevice = device;
            usbInterface = chosenIface;
            usbInEndpoint = inEp;
            usbOutEndpoint = outEp;
            usbConnection = conn;
            usbVid = device.getVendorId();
            usbPid = device.getProductId();
            String pName = null;
            try {
                pName = device.getProductName();
            } catch (Exception ignored) {
            }
            usbDeviceName = (pName != null && !pName.trim().isEmpty()) ? pName.trim() : "QRMA 999";
            usbLastError = "";
            usbConnected = true;
            usbRunning = true;

            startUsbReaderThread();
            emitUsbConnected();
            return true;
        }
    }

    private void startUsbReaderThread() {
        final UsbDeviceConnection conn = usbConnection;
        final UsbEndpoint inEp = usbInEndpoint;
        if (conn == null || inEp == null) return;

        final int bufSize = Math.max(8, inEp.getMaxPacketSize());
        usbReadThread = new Thread(() -> {
            byte[] buf = new byte[bufSize];
            int lastSensor = -1;
            long lastEmitAt = 0L;
            int consecutiveErrors = 0;

            while (usbRunning && usbConnection == conn) {
                int len = conn.bulkTransfer(inEp, buf, buf.length, 250);
                if (!usbRunning) break;

                if (len >= 7) {
                    consecutiveErrors = 0;
                    int sensorVal = -1;
                    int reportLen = Math.min(len, 8);
                    if (len >= 8 && (buf[0] & 0xff) == 0x08 && matchesQrmaSignature(buf, 1, len)) {
                        sensorVal = buf[1] & 0xff;
                    } else if (matchesQrmaSignature(buf, 0, len)) {
                        sensorVal = buf[0] & 0xff;
                    }

                    if (sensorVal >= 0) {
                        long now = System.currentTimeMillis();
                        if (sensorVal != lastSensor || now - lastEmitAt >= 180L) {
                            lastSensor = sensorVal;
                            lastEmitAt = now;
                            emitUsbReport(buf, reportLen);
                        }
                    }
                } else if (len < 0) {
                    // Timeout returns -1 on many Android chipsets; only sleep lightly
                    consecutiveErrors++;
                    if (consecutiveErrors > 120) {
                        consecutiveErrors = 0;
                        try { Thread.sleep(20); } catch (InterruptedException ignored) { break; }
                    }
                }
            }
        }, "QrmaUsbReader");
        usbReadThread.setDaemon(true);
        usbReadThread.start();
    }

    private boolean matchesQrmaSignature(byte[] buf, int offset, int len) {
        if (len < offset + 7) return false;
        return (buf[offset + 1] & 0xff) == 0x01
            && (buf[offset + 2] & 0xff) == 0x02
            && (buf[offset + 3] & 0xff) == 0x03
            && (buf[offset + 4] & 0xff) == 0x04
            && (buf[offset + 5] & 0xff) == 0x05
            && (buf[offset + 6] & 0xff) == 0x06;
    }

    private void closeUsbConnectionInternal() {
        usbRunning = false;
        usbConnected = false;
        Thread t = usbReadThread;
        usbReadThread = null;
        if (t != null) {
            t.interrupt();
        }
        UsbDeviceConnection conn = usbConnection;
        UsbInterface iface = usbInterface;
        usbConnection = null;
        usbInterface = null;
        usbInEndpoint = null;
        usbOutEndpoint = null;
        usbDevice = null;
        if (conn != null) {
            if (iface != null) {
                try { conn.releaseInterface(iface); } catch (Exception ignored) {}
            }
            try { conn.close(); } catch (Exception ignored) {}
        }
    }

    private void closeUsbConnection(String reason, boolean notifyJs) {
        synchronized (usbLock) {
            closeUsbConnectionInternal();
            usbDeviceName = "";
            if (reason != null && !reason.isEmpty()) {
                usbLastError = reason;
            }
        }
        if (notifyJs) {
            try {
                JSONObject obj = new JSONObject();
                obj.put("type", "disconnected");
                obj.put("reason", reason == null ? "" : reason);
                emitUsbEvent(obj.toString());
            } catch (Exception ignored) {}
        }
    }

    private boolean sendQrmaOutReportInternal(int reportId, byte[] data7) {
        synchronized (usbWriteLock) {
            UsbDeviceConnection conn = usbConnection;
            UsbEndpoint outEp = usbOutEndpoint;
            UsbInterface iface = usbInterface;
            if (conn == null || !usbConnected) return false;

            byte[] pkt = new byte[8];
            pkt[0] = (byte) (reportId & 0xff);
            int copyLen = Math.min(7, data7.length);
            System.arraycopy(data7, 0, pkt, 1, copyLen);

            if (outEp != null) {
                int sent = conn.bulkTransfer(outEp, pkt, pkt.length, 300);
                if (sent >= 0) return true;
            }

            // Fallback: HID class SET_REPORT (Output report = 0x02)
            int ifaceNum = iface != null ? iface.getId() : 0;
            int wValue = (0x02 << 8) | (reportId & 0xff);
            int res = conn.controlTransfer(0x21, 0x09, wValue, ifaceNum, pkt, pkt.length, 300);
            return res >= 0;
        }
    }

    private void emitUsbConnected() {
        try {
            JSONObject obj = new JSONObject();
            obj.put("type", "connected");
            obj.put("deviceName", usbDeviceName);
            obj.put("vid", usbVid);
            obj.put("pid", usbPid);
            emitUsbEvent(obj.toString());
        } catch (Exception ignored) {}
    }

    private void emitUsbError(String message) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("type", "error");
            obj.put("message", message == null ? "Gagal menghubungkan USB OTG." : message);
            emitUsbEvent(obj.toString());
        } catch (Exception ignored) {}
    }

    private void emitUsbReport(byte[] buf, int len) {
        try {
            JSONArray arr = new JSONArray();
            for (int i = 0; i < len; i++) {
                arr.put(buf[i] & 0xff);
            }
            JSONObject obj = new JSONObject();
            obj.put("type", "report");
            obj.put("data", arr);
            emitUsbEvent(obj.toString());
        } catch (Exception ignored) {}
    }

    private void emitUsbEvent(final String jsonPayload) {
        mainHandler.post(() -> {
            if (bridge != null && bridge.getWebView() != null) {
                bridge.getWebView().evaluateJavascript(
                    "if(window.__onAndroidUsbEvent){window.__onAndroidUsbEvent(" + jsonPayload + ");}",
                    null
                );
            }
        });
    }

    private void applyFullscreen(boolean enable) {
        isImmersive = enable;
        View decor = getWindow().getDecorView();
        if (enable) {
            decor.setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            );
        } else {
            decor.setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    public class AndroidNativeBridge {
        @JavascriptInterface
        public boolean isUsbHostSupported() {
            return isUsbHostAvailable();
        }

        @JavascriptInterface
        public String usbGetStatusJson() {
            try {
                JSONObject obj = new JSONObject();
                obj.put("supported", isUsbHostAvailable());
                obj.put("connected", usbConnected);
                obj.put("deviceName", usbDeviceName);
                obj.put("vid", usbVid);
                obj.put("pid", usbPid);
                obj.put("error", usbLastError);
                return obj.toString();
            } catch (Exception e) {
                return "{\"supported\":false,\"connected\":false,\"deviceName\":\"\"}";
            }
        }

        @JavascriptInterface
        public boolean usbAutoConnect() {
            if (!isUsbHostAvailable()) return false;
            if (usbConnected) {
                emitUsbConnected();
                return true;
            }
            UsbDevice dev = findQrmaDevice();
            if (dev != null) {
                return connectOrRequestPermission(dev, true);
            }
            return false;
        }

        @JavascriptInterface
        public boolean usbConnect() {
            if (!isUsbHostAvailable()) {
                usbLastError = "Perangkat Android ini tidak mendukung fitur USB Host (OTG).";
                emitUsbError(usbLastError);
                return false;
            }
            UsbDevice dev = findQrmaDevice();
            if (dev == null) {
                String seen = describeAttachedDevices();
                usbLastError = seen.isEmpty()
                    ? "Alat QRMA 999 belum terdeteksi di USB OTG. Pastikan kabel OTG terpasang dan aktif."
                    : "Alat QRMA 999 (5608:0808) tidak cocok. Terdeteksi USB: " + seen;
                emitUsbError(usbLastError);
                return false;
            }
            return connectOrRequestPermission(dev, false);
        }

        @JavascriptInterface
        public void usbDisconnect() {
            closeUsbConnection("", false);
        }

        @JavascriptInterface
        public boolean usbSendOutReport(final int reportId, final String bytesCsv) {
            if (!usbConnected || bytesCsv == null || bytesCsv.trim().isEmpty()) return false;
            try {
                String[] parts = bytesCsv.split(",");
                byte[] data7 = new byte[7];
                for (int i = 0; i < Math.min(7, parts.length); i++) {
                    data7[i] = (byte) (Integer.parseInt(parts[i].trim()) & 0xff);
                }
                return sendQrmaOutReportInternal(reportId, data7);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean saveBase64File(final String filename, final String mimeType, final String base64Data) {
            try {
                final String safeName = filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                final byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver resolver = getContentResolver();
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mimeType);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);

                    Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (uri == null) return false;
                    try (OutputStream out = resolver.openOutputStream(uri)) {
                        if (out == null) return false;
                        out.write(bytes);
                        out.flush();
                    }
                } else {
                    File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                    if (!downloads.exists()) {
                        downloads.mkdirs();
                    }
                    File target = new File(downloads, safeName);
                    try (FileOutputStream fos = new FileOutputStream(target)) {
                        fos.write(bytes);
                        fos.flush();
                    }
                    MediaScannerConnection.scanFile(
                        MainActivity.this,
                        new String[]{target.getAbsolutePath()},
                        new String[]{mimeType},
                        null
                    );
                }

                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Tersimpan di Download: " + safeName,
                    Toast.LENGTH_LONG
                ).show());
                return true;
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Gagal menyimpan file: " + e.getMessage(),
                    Toast.LENGTH_LONG
                ).show());
                return false;
            }
        }

        @JavascriptInterface
        public boolean shareBase64Pdf(final String filename, final String base64Data) {
            try {
                final String safeName = filename.replaceAll("[^a-zA-Z0-9._-]", "_");
                final byte[] bytes = Base64.decode(base64Data, Base64.DEFAULT);

                File shareDir = new File(getCacheDir(), "shared");
                if (!shareDir.exists()) {
                    shareDir.mkdirs();
                }
                File outFile = new File(shareDir, safeName);
                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                    fos.write(bytes);
                    fos.flush();
                }

                final Uri contentUri = FileProvider.getUriForFile(
                    MainActivity.this,
                    getPackageName() + ".fileprovider",
                    outFile
                );

                runOnUiThread(() -> {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("application/pdf");
                    sendIntent.putExtra(Intent.EXTRA_STREAM, contentUri);
                    sendIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    Intent chooser = Intent.createChooser(sendIntent, "Bagikan / Cetak PDF");
                    startActivity(chooser);
                });
                return true;
            } catch (Exception e) {
                runOnUiThread(() -> Toast.makeText(
                    MainActivity.this,
                    "Gagal membagikan PDF: " + e.getMessage(),
                    Toast.LENGTH_LONG
                ).show());
                return false;
            }
        }

        @JavascriptInterface
        public boolean printHtml(final String htmlContent, final String jobName) {
            runOnUiThread(() -> {
                try {
                    WebView wv = new WebView(MainActivity.this);
                    wv.getSettings().setDefaultTextEncodingName("UTF-8");
                    wv.setWebViewClient(new WebViewClient() {
                        @Override
                        public void onPageFinished(WebView view, String url) {
                            PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                            if (pm != null) {
                                PrintDocumentAdapter adapter = view.createPrintDocumentAdapter(jobName);
                                PrintAttributes.Builder builder = new PrintAttributes.Builder();
                                pm.print(jobName, adapter, builder.build());
                            }
                        }
                    });
                    printWebView = wv;
                    wv.loadDataWithBaseURL(null, htmlContent, "text/html", "UTF-8", null);
                } catch (Exception e) {
                    Toast.makeText(
                        MainActivity.this,
                        "Gagal membuka cetak: " + e.getMessage(),
                        Toast.LENGTH_LONG
                    ).show();
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean toggleFullscreen() {
            final boolean next = !isImmersive;
            runOnUiThread(() -> applyFullscreen(next));
            return next;
        }

        @JavascriptInterface
        public boolean isFullscreen() {
            return isImmersive;
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(() -> {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    finishAndRemoveTask();
                } else {
                    finish();
                }
            });
        }
    }
}
`;

fs.writeFileSync(mainActivityPath, mainActivityJava, 'utf8');
console.log('MainActivity.java diperbarui dengan driver USB OTG Host QRMA 999 + androidBridge.');

// 7. Verify applicationId in build.gradle
if (fs.existsSync(buildGradlePath)) {
  const gradle = fs.readFileSync(buildGradlePath, 'utf8');
  if (!gradle.includes(APP_ID)) {
    console.warn('Catatan: applicationId belum cocok dengan capacitor.config.json.');
  }
}

console.log('Konfigurasi Android selesai.');
