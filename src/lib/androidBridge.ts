export interface AndroidUsbEvent {
  type: 'connected' | 'disconnected' | 'error' | 'report' | 'connecting';
  deviceName?: string;
  vid?: number;
  pid?: number;
  reason?: string;
  message?: string;
  data?: number[];
}

export interface AndroidUsbStatus {
  supported: boolean;
  connected: boolean;
  deviceName: string;
  vid?: number;
  pid?: number;
  error?: string;
}

export interface AndroidBridgeApi {
  saveBase64File: (filename: string, mimeType: string, base64Data: string) => boolean;
  shareBase64Pdf: (filename: string, base64Data: string) => boolean;
  printHtml: (htmlContent: string, jobName: string) => boolean;
  toggleFullscreen: () => boolean;
  isFullscreen: () => boolean;
  exitApp: () => void;
  isUsbHostSupported?: () => boolean;
  usbGetStatusJson?: () => string;
  usbAutoConnect?: () => boolean;
  usbConnect?: () => boolean;
  usbDisconnect?: () => void;
  usbSendOutReport?: (reportId: number, bytesCsv: string) => boolean;
}

declare global {
  interface Window {
    androidBridge?: AndroidBridgeApi;
    __onAndroidUsbEvent?: (event: AndroidUsbEvent) => void;
  }
}

export function getAndroidBridge(): AndroidBridgeApi | null {
  if (typeof window === 'undefined') return null;
  return window.androidBridge ?? null;
}

export function isAndroidUsbHostSupported(): boolean {
  const bridge = getAndroidBridge();
  if (!bridge || typeof bridge.isUsbHostSupported !== 'function') return false;
  try {
    return Boolean(bridge.isUsbHostSupported());
  } catch {
    return false;
  }
}

export function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
