import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, VolumeX } from 'lucide-react';
import {
  ORGANS_SCAN_ORDER,
  PatientData,
  STATUS_COLORS,
  STATUS_LABELS,
  ScanPhase,
  calculateBmi,
  generateRandomScanFromPatient,
  getEffectiveScores,
  getOrganAssetUrl,
  getStatus,
  hasCompleteVitals,
} from '../lib/healthModel';
import {
  QrmaHidState,
  autoReconnectQrmaHid,
  getQrmaHidState,
  sendQrmaIdleLamp,
  sendQrmaScanDone,
  sendQrmaScanTick,
  subscribeQrmaHid,
} from '../lib/qrmaHid';

interface AnalisisViewProps {
  patient: PatientData;
  phase: ScanPhase;
  onChangePatient: (next: PatientData) => void;
  onChangePhase: (next: ScanPhase) => void;
  onGoHasil: () => void;
  onGoPasien: () => void;
}

const SCAN_DURATION_MS = 60000;
const clampVal = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function formatClockTime(d = new Date()): string {
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}.${mm}.${ss}`;
}

function getAudioContext(ref: { current: AudioContext | null }): AudioContext | null {
  try {
    if (!ref.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ref.current = new AC();
    }
    if (ref.current.state === 'suspended') {
      ref.current.resume().catch(() => {});
    }
    return ref.current;
  } catch {
    return null;
  }
}

function playBeepTone(
  ctx: AudioContext | null,
  freq: number,
  duration = 0.085,
  volume = 0.085,
  delay = 0
) {
  if (!ctx) return;
  try {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  } catch {
    // Ignore audio errors on restricted devices
  }
}

function playScanDoneChime(ctx: AudioContext | null) {
  playBeepTone(ctx, 880, 0.09, 0.08, 0);
  playBeepTone(ctx, 1046.5, 0.09, 0.085, 0.12);
  playBeepTone(ctx, 1318.5, 0.18, 0.09, 0.24);
}

function BlueprintGrid({ id, variant = 'wave' }: { id: string; variant?: 'anatomy' | 'wave' }) {
  if (variant === 'anatomy') {
    const majorId = `${id}-major`;
    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <defs>
          <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
            <path d="M 14 0 L 0 0 0 14" fill="none" stroke="#0d2a4d" strokeWidth="0.65" />
          </pattern>
          <pattern id={majorId} width="56" height="56" patternUnits="userSpaceOnUse">
            <rect width="56" height="56" fill={`url(#${id})`} />
            <path d="M 56 0 L 0 0 0 56" fill="none" stroke="#18477d" strokeWidth="0.9" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${majorId})`} />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full"
    >
      <defs>
        <pattern id={id} width="18" height="18" patternUnits="userSpaceOnUse">
          <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#102944" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

function CornerBrackets({ active }: { active: boolean }) {
  const c = active ? 'border-[#22d3ee]' : 'border-[#26507d]';
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-2 z-[3]">
      <span className={`absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 ${c}`} />
      <span className={`absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 ${c}`} />
      <span className={`absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 ${c}`} />
      <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 ${c}`} />
    </div>
  );
}

interface OrganScanMeta {
  region: string;
  bodyX: number;
  bodyY: number;
  terms: string[];
  metrics: Array<{ code: string; base: number; span: number; decimals: number; unit: string }>;
}

const ORGAN_SCAN_META: Record<string, OrganScanMeta> = {
  brain: {
    region: 'CRANIUM · ENCEPHALON',
    bodyX: 50,
    bodyY: 11,
    terms: ['Cerebral Cortex', 'Circulus Willisi', 'EEG Alpha Band', 'Hypothalamus'],
    metrics: [
      { code: 'ICP', base: 11.2, span: 2.8, decimals: 1, unit: 'mmHg' },
      { code: 'CBF', base: 51.4, span: 6.2, decimals: 1, unit: 'mL/100g' },
      { code: 'EEG-α', base: 10.4, span: 1.8, decimals: 1, unit: 'Hz' },
      { code: 'Na⁺', base: 140.0, span: 3.0, decimals: 1, unit: 'mmol/L' },
    ],
  },
  lungs: {
    region: 'THORAX · PULMO',
    bodyX: 44,
    bodyY: 29,
    terms: ['Alveoli Pulmonis', 'Bronchiolus', 'Pleura Visceralis', 'Saturasi Kapiler'],
    metrics: [
      { code: 'PaO₂', base: 92.4, span: 5.5, decimals: 1, unit: 'mmHg' },
      { code: 'PaCO₂', base: 39.2, span: 3.4, decimals: 1, unit: 'mmHg' },
      { code: 'FEV1', base: 81.5, span: 6.0, decimals: 1, unit: '%' },
      { code: 'RR', base: 16, span: 3, decimals: 0, unit: 'x/mnt' },
    ],
  },
  heart: {
    region: 'THORAX · MYOCARDIUM',
    bodyX: 53,
    bodyY: 31,
    terms: ['Myocardium', 'Nodus Sinus', 'Ventriculus Sin.', 'Valvula Mitralis'],
    metrics: [
      { code: 'LVEF', base: 62.3, span: 5.5, decimals: 1, unit: '%' },
      { code: 'QRS', base: 88, span: 8, decimals: 0, unit: 'ms' },
      { code: 'QTc', base: 404, span: 14, decimals: 0, unit: 'ms' },
      { code: 'SV', base: 72.5, span: 8.0, decimals: 1, unit: 'mL' },
    ],
  },
  liver: {
    region: 'ABDOMEN · HEPATOBILIER',
    bodyX: 45,
    bodyY: 40,
    terms: ['Hepatocyte', 'Vena Porta', 'Lobus Dexter', 'Metabolik Hepar'],
    metrics: [
      { code: 'SGOT', base: 24, span: 9, decimals: 0, unit: 'U/L' },
      { code: 'SGPT', base: 29, span: 11, decimals: 0, unit: 'U/L' },
      { code: 'ALB', base: 4.3, span: 0.4, decimals: 1, unit: 'g/dL' },
      { code: 'BIL-T', base: 0.72, span: 0.25, decimals: 2, unit: 'mg/dL' },
    ],
  },
  gallbladder: {
    region: 'ABDOMEN · BILIARY',
    bodyX: 44,
    bodyY: 44,
    terms: ['Vesica Fellea', 'Ductus Cysticus', 'Sekresi Bilier', 'Mukosa Bilier'],
    metrics: [
      { code: 'ALP', base: 86, span: 22, decimals: 0, unit: 'U/L' },
      { code: 'GGT', base: 28, span: 12, decimals: 0, unit: 'U/L' },
      { code: 'WALL', base: 2.1, span: 0.5, decimals: 1, unit: 'mm' },
      { code: 'BIL-D', base: 0.18, span: 0.08, decimals: 2, unit: 'mg/dL' },
    ],
  },
  spleen: {
    region: 'ABDOMEN · LYMPHATICA',
    bodyX: 56,
    bodyY: 40,
    terms: ['Pulpa Splenica', 'Folliculus Limf.', 'Sinus Venosus', 'Imunitas Sel'],
    metrics: [
      { code: 'Hb', base: 14.2, span: 1.4, decimals: 1, unit: 'g/dL' },
      { code: 'WBC', base: 7.4, span: 1.8, decimals: 1, unit: 'rb/µL' },
      { code: 'PLT', base: 268, span: 55, decimals: 0, unit: 'rb/µL' },
      { code: 'LEN', base: 10.4, span: 1.1, decimals: 1, unit: 'cm' },
    ],
  },
  stomach: {
    region: 'ABDOMEN · GASTER',
    bodyX: 52,
    bodyY: 43,
    terms: ['Mukosa Gaster', 'Fundus Ventriculi', 'Antrum Pyloricum', 'Motilitas GI'],
    metrics: [
      { code: 'pH', base: 2.3, span: 0.6, decimals: 1, unit: 'pH' },
      { code: 'GAST', base: 54, span: 18, decimals: 0, unit: 'pg/mL' },
      { code: 'EMPTY', base: 2.8, span: 0.6, decimals: 1, unit: 'jam' },
      { code: 'PERIS', base: 3.1, span: 0.7, decimals: 1, unit: 'cpm' },
    ],
  },
  pancreas: {
    region: 'ABDOMEN · METABOLIK',
    bodyX: 50,
    bodyY: 46,
    terms: ['Insula Langerhans', 'Sel Beta Pankreas', 'Ductus Wirsung', 'Enzim Amilase'],
    metrics: [
      { code: 'AMY', base: 68, span: 22, decimals: 0, unit: 'U/L' },
      { code: 'LIP', base: 52, span: 20, decimals: 0, unit: 'U/L' },
      { code: 'HbA1c', base: 5.2, span: 0.4, decimals: 1, unit: '%' },
      { code: 'INS', base: 8.6, span: 3.2, decimals: 1, unit: 'µIU/mL' },
    ],
  },
  kidneys: {
    region: 'RETROPERITONEUM · REN',
    bodyX: 46,
    bodyY: 49,
    terms: ['Nephron', 'Glomerulus', 'Cortex Renalis', 'Tubulus Prox.'],
    metrics: [
      { code: 'eGFR', base: 98, span: 12, decimals: 0, unit: 'mL/mnt' },
      { code: 'CREA', base: 0.92, span: 0.18, decimals: 2, unit: 'mg/dL' },
      { code: 'UREA', base: 24, span: 6, decimals: 0, unit: 'mg/dL' },
      { code: 'K⁺', base: 4.1, span: 0.4, decimals: 1, unit: 'mmol/L' },
    ],
  },
  intestines: {
    region: 'ABDOMEN · ENTERON',
    bodyX: 50,
    bodyY: 56,
    terms: ['Duodenum', 'Villus Intestinal', 'Colon Transv.', 'Absorpsi Enterik'],
    metrics: [
      { code: 'CRP', base: 1.8, span: 1.1, decimals: 1, unit: 'mg/L' },
      { code: 'CALP', base: 28, span: 12, decimals: 0, unit: 'µg/g' },
      { code: 'ABS', base: 91.4, span: 4.8, decimals: 1, unit: '%' },
      { code: 'FLUX', base: 18.2, span: 3.5, decimals: 1, unit: 'mL/s' },
    ],
  },
  bladder: {
    region: 'PELVIS · UROGENITAL',
    bodyX: 50,
    bodyY: 63,
    terms: ['Vesica Urinaria', 'Musc. Detrusor', 'Trigonum Vesicae', 'Epitel Transisi'],
    metrics: [
      { code: 'CAP', base: 440, span: 55, decimals: 0, unit: 'mL' },
      { code: 'u-pH', base: 6.2, span: 0.8, decimals: 1, unit: 'pH' },
      { code: 'SG', base: 1.018, span: 0.006, decimals: 3, unit: 'BJ' },
      { code: 'RES', base: 18, span: 12, decimals: 0, unit: 'mL' },
    ],
  },
  joints: {
    region: 'SKELETAL · ARTICULATIO',
    bodyX: 46,
    bodyY: 75,
    terms: ['Cartilago Hyalin', 'Membr. Synovia', 'Trabecula Ossea', 'Densitas Mineral'],
    metrics: [
      { code: 'Ca²⁺', base: 9.4, span: 0.5, decimals: 1, unit: 'mg/dL' },
      { code: 'BMD', base: -0.3, span: 0.5, decimals: 1, unit: 'T-scr' },
      { code: 'VIT-D', base: 42, span: 11, decimals: 0, unit: 'ng/mL' },
      { code: 'SYNV', base: 2.4, span: 0.6, decimals: 1, unit: 'mPa·s' },
    ],
  },
};

function fmtMetric(m: { base: number; span: number; decimals: number; unit: string }, wave: number): string {
  const val = m.base + Math.sin(wave * 1.7 + m.base) * m.span * 0.6 + Math.cos(wave * 2.9) * m.span * 0.25;
  return `${val.toFixed(m.decimals)} ${m.unit}`;
}

function sampleWave(kind: 'spo' | 'hr' | 'bp', t: number, hr: number): number {
  const period = 60 / Math.max(hr || 72, 30);
  const beat = Math.floor(t / period);
  const p = (((t / period) % 1) + 1) % 1;
  const amp = 1 + 0.08 * Math.sin(beat * 2.3);
  const gauss = (c: number, w: number, h: number) => h * Math.exp(-(((p - c) / w) ** 2));

  if (kind === 'hr') {
    return (
      28 -
      amp *
        (gauss(0.16, 0.035, 4) -
          gauss(0.27, 0.012, 4) +
          gauss(0.3, 0.012, 22) -
          gauss(0.335, 0.014, 8) +
          gauss(0.56, 0.065, 7)) +
      0.4 * Math.sin(t * 19)
    );
  }
  if (kind === 'spo') {
    return 28 - amp * (gauss(0.28, 0.09, 18) + gauss(0.55, 0.11, 8)) - 0.6 * Math.sin(t * 1.8);
  }
  // Arterial blood pressure wave (dicrotic notch shape)
  return 28 - amp * (gauss(0.24, 0.075, 19) + gauss(0.46, 0.1, 10) + gauss(0.68, 0.12, 3));
}

function deriveExtraRefValues(patient: PatientData) {
  const male = patient.jk === 'L';
  const h = patient.h || 170;
  const w = patient.w || 65;
  const hr = Number(patient.hr || 72);
  const spo = Number(patient.spo || 98);
  const hSq = (h / 100) ** 2;

  const seed = Math.abs(Math.round(h * 13 + w * 7 + patient.age * 11 + hr * 3));
  const temp = (36.3 + (seed % 7) * 0.1).toFixed(1);
  const respRate = Math.min(22, Math.max(12, Math.round(14 + (100 - spo) * 0.8 + (hr - 65) * 0.06)));
  const hb = male ? (13.6 + (seed % 28) * 0.1).toFixed(1) : (12.1 + (seed % 26) * 0.1).toFixed(1);
  const wbc = (5.4 + (seed % 42) * 0.1).toFixed(1);
  const plt = 195 + (seed % 165);

  return {
    idealMin: Math.round(18.5 * hSq),
    idealMax: Math.round(24.9 * hSq),
    temp,
    respRate,
    hb,
    wbc,
    plt,
  };
}

interface LogEntry {
  id: number;
  time: string;
  text: string;
}

export function AnalisisView({
  patient,
  phase,
  onChangePatient,
  onChangePhase,
  onGoHasil,
  onGoPasien,
}: AnalisisViewProps) {
  const [elapsed, setElapsed] = useState(phase === 2 ? SCAN_DURATION_MS : 0);
  const [selected, setSelected] = useState(0); // Start on Otak (matches reference screenshot)
  const [autoPlay, setAutoPlay] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [medTick, setMedTick] = useState(0);
  const [scanJitter, setScanJitter] = useState<{
    sys: number;
    dia: number;
    hr: number;
    spo: number;
    sug: number;
    chol: number;
    au: number;
    freq: number;
    organDeltas: number[];
  } | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([
    { id: 1, time: formatClockTime(), text: 'Siap. Tekan Mulai.' },
  ]);

  const [hid, setHid] = useState<QrmaHidState>(() => getQrmaHidState());
  const spoPathRef = useRef<SVGPathElement | null>(null);
  const hrPathRef = useRef<SVGPathElement | null>(null);
  const bpPathRef = useRef<SVGPathElement | null>(null);
  const elapsedRef = useRef(phase === 2 ? SCAN_DURATION_MS : 0);
  const patientRef = useRef(patient);
  const hrRef = useRef(Number(patient.hr || 72));
  const hidRef = useRef(hid);
  const phaseRef = useRef(phase);
  const soundOnRef = useRef(soundOn);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const ledStepRef = useRef(0);
  const lampOnRef = useRef(false);
  const lastIdleLampRef = useRef<boolean | null>(null);
  const lastLoggedOrganRef = useRef<number>(-1);
  const lastLoggedConnectedRef = useRef<boolean | null>(null);
  const lastLoggedGrippedRef = useRef<boolean | null>(null);
  const logIdRef = useRef(2);
  const logBoxRef = useRef<HTMLDivElement | null>(null);

  function pushLog(text: string) {
    const entry: LogEntry = { id: logIdRef.current++, time: formatClockTime(), text };
    setLogs((prev) => [...prev.slice(-24), entry]);
  }

  useEffect(() => {
    if (logBoxRef.current) {
      logBoxRef.current.scrollTop = logBoxRef.current.scrollHeight;
    }
  }, [logs]);

  useEffect(() => {
    patientRef.current = patient;
  }, [patient]);

  useEffect(() => {
    hidRef.current = hid;
  }, [hid]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    soundOnRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    elapsedRef.current = elapsed;
  }, [elapsed]);

  // Subscribe to QRMA 999 WebHID connection and auto-reconnect if previously permitted
  useEffect(() => {
    const unsub = subscribeQrmaHid(setHid);
    autoReconnectQrmaHid();
    return () => {
      unsub();
      if (phaseRef.current === 1) {
        sendQrmaIdleLamp(false);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Log USB connect / grip transitions cleanly
  useEffect(() => {
    if (lastLoggedConnectedRef.current === null) {
      lastLoggedConnectedRef.current = hid.connected;
      if (hid.connected) pushLog(`USB ${hid.deviceName || 'QRMA 999'} terhubung.`);
    } else if (lastLoggedConnectedRef.current !== hid.connected) {
      lastLoggedConnectedRef.current = hid.connected;
      pushLog(hid.connected ? `USB ${hid.deviceName || 'QRMA 999'} terhubung.` : 'USB QRMA 999 terputus.');
    }
  }, [hid.connected, hid.deviceName]);

  useEffect(() => {
    if (!hid.connected) {
      lastLoggedGrippedRef.current = null;
      return;
    }
    if (lastLoggedGrippedRef.current === null) {
      lastLoggedGrippedRef.current = hid.gripped;
      if (hid.gripped) pushLog('Sensor genggam aktif. Siap Mulai.');
    } else if (lastLoggedGrippedRef.current !== hid.gripped) {
      lastLoggedGrippedRef.current = hid.gripped;
      pushLog(hid.gripped ? 'Sensor genggam aktif.' : 'Sensor genggam dilepas.');
    }
  }, [hid.connected, hid.gripped]);

  // Mirror grip ready lamp when connected and idle (matches capture packet [1537]: b5=0x80 on grip)
  useEffect(() => {
    if (!hid.connected || phase !== 0) {
      lastIdleLampRef.current = null;
      return;
    }
    if (lastIdleLampRef.current !== hid.gripped) {
      lastIdleLampRef.current = hid.gripped;
      sendQrmaIdleLamp(hid.gripped);
    }
  }, [hid.connected, hid.gripped, phase]);

  // Pause scan & turn lamp off if handheld sensor is released or USB disconnects mid-scan
  useEffect(() => {
    if (phase === 1 && autoPlay && (!hid.connected || !hid.gripped)) {
      setAutoPlay(false);
      lampOnRef.current = false;
      sendQrmaIdleLamp(false);
      pushLog('Dijeda: genggam sensor tangan.');
    }
  }, [phase, autoPlay, hid.connected, hid.gripped]);

  useEffect(() => {
    if (phase === 0) {
      elapsedRef.current = 0;
      setElapsed(0);
      setScanJitter(null);
      lastLoggedOrganRef.current = -1;
    } else if (phase === 2) {
      elapsedRef.current = SCAN_DURATION_MS;
      setElapsed(SCAN_DURATION_MS);
      setScanJitter(null);
    }
  }, [phase]);

  const complete = hasCompleteVitals(patient);
  const scores = useMemo(() => (complete ? getEffectiveScores(patient) : []), [complete, patient]);

  // 60-second scan loop + blinking QRMA LED
  useEffect(() => {
    if (phase !== 1 || !autoPlay) return;
    let step = 0;
    ledStepRef.current = 0;
    lampOnRef.current = true;
    if (hidRef.current.connected) {
      sendQrmaScanTick(elapsedRef.current, true, 0);
    }

    const id = window.setInterval(() => {
      step += 1;
      const next = elapsedRef.current + 100;
      if (next >= SCAN_DURATION_MS) {
        elapsedRef.current = SCAN_DURATION_MS;
        setElapsed(SCAN_DURATION_MS);
        setScanJitter(null);
        lampOnRef.current = false;
        if (hidRef.current.connected) {
          sendQrmaScanDone();
        }
        if (soundOnRef.current) {
          playScanDoneChime(getAudioContext(audioCtxRef));
        }
        pushLog('Pemindaian selesai (60 detik).');
        onChangePhase(2);
        return;
      }

      elapsedRef.current = next;
      setElapsed(next);
      const organIdx = Math.min(11, Math.floor(next / 5000));
      setSelected(organIdx);
      const organSwitched = organIdx !== lastLoggedOrganRef.current;
      if (organSwitched) {
        lastLoggedOrganRef.current = organIdx;
        pushLog(`Memindai ${ORGANS_SCAN_ORDER[organIdx].name} (${organIdx + 1}/12)...`);
      }

      // Medical monitor bip-bip-bip sound (~once per second; higher pitch when advancing organ)
      if (soundOnRef.current && step % 10 === 0) {
        playBeepTone(
          getAudioContext(audioCtxRef),
          organSwitched ? 1244 : 1046,
          0.08,
          organSwitched ? 0.095 : 0.075
        );
      }

      // Drive QRMA 999 blinking lamp (~500ms ON / ~500ms OFF) and 6-bar LED (~200ms cycle)
      if (hidRef.current.connected) {
        if (step % 5 === 0) {
          lampOnRef.current = !lampOnRef.current;
        }
        if (step % 2 === 0) {
          ledStepRef.current = (ledStepRef.current + 1) % 6;
          sendQrmaScanTick(next, lampOnRef.current, ledStepRef.current);
        }
      }

      if (step % 2 === 0 && complete) {
        const p = patientRef.current;
        const progress = next / SCAN_DURATION_MS;
        // Fluctuates noticeably at the start, then converges smoothly toward 0 at 60s
        const k = 0.34 * (1 - progress) ** 1.15;
        const jitter = (val: number) => val * (1 + (Math.random() * 2 - 1) * k);
        const nextHr = Math.round(clampVal(jitter(Number(p.hr)), 40, 180));
        hrRef.current = nextHr;
        const baseFreq = 12.5 + organIdx * 2.8;
        setScanJitter({
          sys: Math.round(clampVal(jitter(Number(p.sys)), 60, 240)),
          dia: Math.round(clampVal(jitter(Number(p.dia)), 40, 150)),
          hr: nextHr,
          spo: Math.min(100, Math.max(85, Math.round(Number(p.spo) + (Math.random() * 2 - 1) * k * 14))),
          sug: Math.round(clampVal(jitter(Number(p.sug)), 45, 420)),
          chol: Math.round(clampVal(jitter(Number(p.chol)), 90, 420)),
          au: Number(clampVal(jitter(Number(p.au)), 1.5, 16).toFixed(1)),
          freq: Number((baseFreq + (Math.random() * 2 - 1) * (4.5 + k * 24)).toFixed(1)),
          organDeltas: Array.from({ length: 12 }, () => Math.round((Math.random() * 2 - 1) * k * 65)),
        });
      }

      if (step % 8 === 0) {
        setMedTick((t) => t + 1);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [phase, autoPlay, complete, onChangePhase]);

  // 3 Live Waveform Strips (flat when idle phase === 0, animated when scanning/done)
  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (phase === 0 || prefersReduced) {
      spoPathRef.current?.setAttribute('d', 'M0 28h800');
      hrPathRef.current?.setAttribute('d', 'M0 28h800');
      bpPathRef.current?.setAttribute('d', 'M0 28h800');
      return;
    }

    let raf = 0;
    const draw = (ms: number) => {
      const t = ms / 1000;
      const win = 4.2;
      const headX = ((t % win) / win) * 800;
      const activeHr = hrRef.current || Number(patientRef.current.hr || 72);

      const buildPath = (kind: 'spo' | 'hr' | 'bp') => {
        let d = '';
        let pen = false;
        for (let x = 0; x <= 800; x += 4) {
          const age = (((headX - x + 800) % 800) / 800) * win;
          if (x > headX && x < headX + 30) {
            pen = false;
            continue;
          }
          d += `${pen ? 'L' : 'M'}${x} ${sampleWave(kind, t - age, activeHr).toFixed(1)}`;
          pen = true;
        }
        return d;
      };

      spoPathRef.current?.setAttribute('d', buildPath('spo'));
      hrPathRef.current?.setAttribute('d', buildPath('hr'));
      bpPathRef.current?.setAttribute('d', buildPath('bp'));
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const organ = ORGANS_SCAN_ORDER[selected];
  const isIdle = phase === 0 || !complete;
  const activeScores = useMemo(() => {
    if (isIdle) return [];
    if (phase === 1 && scanJitter) {
      return scores.map((s, idx) => Math.min(99, Math.max(22, s + (scanJitter.organDeltas[idx] ?? 0))));
    }
    return scores;
  }, [isIdle, phase, scanJitter, scores]);

  const activeScore = !isIdle ? activeScores[organ.scoreIndex] : null;
  const activeStatus = activeScore !== null ? getStatus(activeScore) : null;
  const progressPct = phase === 2 && complete ? 100 : phase === 1 ? (elapsed / SCAN_DURATION_MS) * 100 : 0;
  const sec = Math.floor(elapsed / 1000);
  const timerStr = `${sec >= 60 ? '01:00' : `00:${String(sec).padStart(2, '0')}`} / 01:00`;

  const disp = useMemo(() => {
    if (isIdle) return null;
    if (phase === 1 && scanJitter) return scanJitter;
    return {
      sys: Number(patient.sys),
      dia: Number(patient.dia),
      hr: Number(patient.hr),
      spo: Number(patient.spo),
      sug: Number(patient.sug),
      chol: Number(patient.chol),
      au: Number(patient.au),
    };
  }, [isIdle, phase, scanJitter, patient]);

  const freqLabel = isIdle
    ? null
    : phase === 1 && scanJitter
    ? scanJitter.freq.toFixed(1)
    : (12.5 + organ.scoreIndex * 2.8 + ((activeScore ?? 75) % 10) * 0.1).toFixed(1);

  const bmi = calculateBmi(patient);
  const extraRef = useMemo(() => deriveExtraRefValues(patient), [patient]);
  const sensorReady = hid.connected && hid.validFrame && hid.gripped;
  const canStartScan = complete && sensorReady;

  function handleMulaiClick() {
    if (!complete) {
      onGoPasien();
      return;
    }
    if (phase === 1) {
      if (autoPlay) {
        setAutoPlay(false);
        lampOnRef.current = false;
        if (hid.connected) sendQrmaIdleLamp(false);
        pushLog('Pemindaian dijeda.');
      } else if (sensorReady) {
        if (soundOnRef.current) {
          playBeepTone(getAudioContext(audioCtxRef), 1046, 0.075, 0.075);
        }
        setAutoPlay(true);
        pushLog('Pemindaian dilanjutkan.');
      }
      return;
    }
    if (!sensorReady) return;
    if (soundOnRef.current) {
      playBeepTone(getAudioContext(audioCtxRef), 1046, 0.08, 0.08);
    }
    if (phase === 2) {
      const next = generateRandomScanFromPatient(patientRef.current);
      onChangePatient(next);
      hrRef.current = Number(next.hr || 72);
    } else {
      hrRef.current = Number(patientRef.current.hr || 72);
    }
    elapsedRef.current = 0;
    lastLoggedOrganRef.current = -1;
    setElapsed(0);
    setSelected(0);
    setScanJitter(null);
    setAutoPlay(true);
    pushLog('Mulai pemindaian 60 detik...');
    onChangePhase(1);
  }

  function handleBatalClick() {
    if (hid.connected) {
      sendQrmaIdleLamp(false);
    }
    lampOnRef.current = false;
    elapsedRef.current = 0;
    lastLoggedOrganRef.current = -1;
    setElapsed(0);
    setScanJitter(null);
    setAutoPlay(false);
    setSelected(0);
    onChangePhase(0);
    pushLog('Dibatalkan. Siap. Tekan Mulai.');
  }

  const primaryTiles = [
    { label: 'Tekanan darah', value: disp ? `${disp.sys}/${disp.dia}` : '--', unit: 'mmHg' },
    { label: 'Gula darah', value: disp ? `${disp.sug}` : '--', unit: 'mg/dL' },
    { label: 'Kolesterol', value: disp ? `${disp.chol}` : '--', unit: 'mg/dL' },
    { label: 'Asam urat', value: disp ? `${disp.au.toFixed(1)}` : '--', unit: 'mg/dL' },
    { label: 'Oksigen darah', value: disp ? `${disp.spo}` : '--', unit: '%' },
  ];

  const row2Tiles = [
    { label: 'Indeks massa tubuh', value: disp ? bmi.toFixed(1) : '--', sub: '' },
    { label: 'Rentang berat badan', value: disp ? `${extraRef.idealMin}–${extraRef.idealMax}` : '--', sub: 'kg, dari tinggi badan' },
    { label: 'Denyut maksimal', value: disp ? `${Math.max(90, 220 - patient.age)}` : '--', sub: 'perkiraan, bpm' },
    { label: 'Tekanan nadi', value: disp ? `${Math.max(10, disp.sys - disp.dia)}` : '--', sub: '' },
    { label: 'Tekanan arteri rata-rata', value: disp ? `${Math.round((disp.sys + 2 * disp.dia) / 3)}` : '--', sub: '' },
  ];

  const row3Tiles = [
    { label: 'Suhu tubuh', value: disp ? extraRef.temp : '--', sub: 'nilai rujukan, °C' },
    { label: 'Frekuensi napas', value: disp ? `${extraRef.respRate}` : '--', sub: 'nilai rujukan, kali/menit' },
    { label: 'Hemoglobin', value: disp ? extraRef.hb : '--', sub: 'nilai rujukan, g/dL' },
    { label: 'Leukosit', value: disp ? `${extraRef.wbc} rb` : '--', sub: 'nilai rujukan, /µL' },
    { label: 'Trombosit', value: disp ? `${extraRef.plt} rb` : '--', sub: 'nilai rujukan, /µL' },
  ];

  const usbDotClass = !hid.supported
    ? 'bg-[#64748b]'
    : sensorReady
    ? 'bg-emerald-400'
    : hid.connected
    ? 'bg-amber-400'
    : 'bg-[#64748b]';

  const usbMessage = !hid.supported
    ? 'USB belum didukung di browser ini. Gunakan APK Android (USB OTG), Chrome/Edge di PC, atau aplikasi Windows.'
    : hid.error
    ? hid.error
    : !hid.connected
    ? hid.transport === 'android-usb'
      ? 'USB OTG QRMA 999 belum terhubung. Colok kabel OTG atau hubungkan melalui layar pembuka.'
      : 'USB QRMA 999 belum terhubung. Hubungkan melalui layar pembuka.'
    : sensorReady
    ? `Sensor genggam terdeteksi (0x${(hid.sensorValue ?? 0).toString(16).padStart(2, '0')}). Siap memindai.`
    : hid.validFrame
    ? 'USB terhubung. Genggam sensor tangan QRMA 999 untuk mulai.'
    : 'USB terhubung. Menunggu data sensor genggam...';

  return (
    <div className="w-full h-full overflow-hidden px-3 py-2 flex flex-col gap-1.5 bg-[#051224] text-[#e6f1f8]">
      {/* 3-Column Horizontal Layout matching reference screenshot */}
      <div className="flex-1 min-h-0 grid grid-cols-[1.18fr_0.72fr_1.48fr] gap-2.5 items-stretch">
        {/* Column 1: Tall Full-Body Blueprint Grid Viewport */}
        <section className="min-w-0 min-h-0 bg-[#07182c] border border-[#1d3e66] rounded-xl p-2 flex flex-col">
          <div className="relative flex-1 min-h-0 rounded-lg bg-[#020816] border border-[#132f50] overflow-hidden flex items-center justify-center">
            <BlueprintGrid id="grid-body-main" variant="anatomy" />
            {phase === 1 && (
              <div aria-hidden="true" className="scan-data-line pointer-events-none absolute inset-0 z-[1]" />
            )}
            <img
              src={getOrganAssetUrl('body')}
              alt="Tubuh manusia X-ray"
              referrerPolicy="no-referrer"
              className={`relative z-[1] w-full h-full object-contain p-3 mix-blend-screen transition-opacity duration-300 ${
                isIdle ? 'opacity-20' : phase === 1 && autoPlay ? 'opacity-100 scan-img-active' : 'opacity-100'
              }`}
            />
            {phase > 0 && <CornerBrackets active={phase === 1 && autoPlay} />}

            {/* Active sweeping scan laser + anatomical crosshair target */}
            {phase === 1 && (() => {
              const meta = ORGAN_SCAN_META[organ.key] ?? ORGAN_SCAN_META.brain;
              const bodyTermsLeft = [
                { label: 'BIORESONANCE', value: `${(412 + (medTick % 9) * 14.3 + Math.sin(medTick) * 6).toFixed(1)} Ω` },
                { label: 'PHASE ANGLE', value: `+${(11.4 + (medTick % 7) * 0.9).toFixed(1)}°` },
                { label: 'NEURO-FLUX', value: `${(88.2 + Math.cos(medTick * 1.4) * 5.6).toFixed(1)} %` },
                { label: 'VASCULAR FLOW', value: `${(62.5 + Math.sin(medTick * 1.8) * 6.4).toFixed(1)} mL/s` },
                { label: 'SERUM pH', value: `${(7.37 + Math.sin(medTick * 0.9) * 0.04).toFixed(2)}` },
                { label: 'ATP SYN', value: `${(90.6 + Math.cos(medTick * 1.2) * 4.3).toFixed(1)} %` },
              ];
              const bodyTermsRight = [
                { label: 'HRV RMSSD', value: `${Math.round(44 + Math.sin(medTick * 1.3) * 8)} ms` },
                { label: 'PERFUSION PI', value: `${(3.1 + Math.cos(medTick * 1.5) * 0.8).toFixed(1)} %` },
                { label: 'MAP ARTERI', value: `${disp ? Math.round((disp.sys + 2 * disp.dia) / 3) : 92} mmHg` },
                { label: 'ECG SINUS', value: `${disp ? disp.hr : 72} bpm` },
                { label: 'SpO₂ PPG', value: `${disp ? disp.spo : 98} %` },
                { label: 'SNR SIGNAL', value: `${(39.2 + Math.sin(medTick * 1.6) * 3.4).toFixed(1)} dB` },
              ];
              const leftTop = bodyTermsLeft[medTick % bodyTermsLeft.length];
              const leftMid = bodyTermsLeft[(medTick + 3) % bodyTermsLeft.length];
              const rightTop = bodyTermsRight[medTick % bodyTermsRight.length];
              const rightMid = bodyTermsRight[(medTick + 2) % bodyTermsRight.length];

              return (
                <>
                  {/* Horizontal sweeping laser beam with glowing wake */}
                  <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
                    <div className={`scan-beam ${autoPlay ? '' : '[animation-play-state:paused]'}`} />
                  </div>

                  {/* Subtle horizontal depth guide & pulsing target dot on active organ */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 z-[2] border-t border-dashed border-[#22d3ee]/40 transition-all duration-700 ease-out"
                    style={{ top: `${meta.bodyY}%` }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute z-[3] -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-out"
                    style={{ left: `${meta.bodyX}%`, top: `${meta.bodyY}%` }}
                  >
                    <span className="block w-5 h-5 rounded-full border border-[#22d3ee]/80 scan-target-ping" />
                    <span className="block absolute inset-0 m-auto w-2 h-2 rounded-full bg-[#67e8f9] shadow-[0_0_10px_#22d3ee]" />
                  </div>

                  {/* Top-left rotating anatomical region & medical term */}
                  <div
                    key={`b-tl-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute top-4 left-4 z-[4] font-mono leading-tight max-w-[44%]"
                  >
                    <div className="text-[9px] tracking-[0.14em] text-[#22d3ee]/90 uppercase">
                      {meta.region}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#e0f2fe] mt-0.5">
                      {meta.terms[medTick % meta.terms.length]}
                    </div>
                    <div className="text-[9.5px] text-[#7dd3fc] tabular-nums mt-0.5">
                      {leftTop.label}: {leftTop.value}
                    </div>
                  </div>

                  {/* Top-right rotating systemic clinical metric */}
                  <div
                    key={`b-tr-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute top-4 right-4 z-[4] font-mono leading-tight text-right max-w-[44%]"
                  >
                    <div className="text-[9px] tracking-[0.14em] text-[#34d399] uppercase flex items-center justify-end gap-1">
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                      {autoPlay ? 'SCANNING' : 'JEDA'}
                    </div>
                    <div className="text-[10.5px] font-semibold text-[#e0f2fe] mt-0.5 tabular-nums">
                      {rightTop.value}
                    </div>
                    <div className="text-[9.5px] text-[#7dd3fc] mt-0.5">
                      {rightTop.label}
                    </div>
                  </div>

                  {/* Mid-left alternating clinical readout */}
                  <div
                    key={`b-ml-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute left-4 z-[4] font-mono text-[9.5px] leading-tight bg-[#031020]/75 border border-[#1d3e66] rounded px-2 py-1"
                    style={{ top: '48%' }}
                  >
                    <div className="text-[8.5px] tracking-wider text-[#60a5fa]">{leftMid.label}</div>
                    <div className="text-[#e0f2fe] font-semibold tabular-nums">{leftMid.value}</div>
                  </div>

                  {/* Mid-right alternating clinical readout */}
                  <div
                    key={`b-mr-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute right-4 z-[4] font-mono text-[9.5px] leading-tight text-right bg-[#031020]/75 border border-[#1d3e66] rounded px-2 py-1"
                    style={{ top: '54%' }}
                  >
                    <div className="text-[8.5px] tracking-wider text-[#22d3ee]">{rightMid.label}</div>
                    <div className="text-[#e0f2fe] font-semibold tabular-nums">{rightMid.value}</div>
                  </div>

                  {/* Lower floating clinical metric pair */}
                  <div
                    key={`b-bl-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute bottom-12 left-4 z-[4] font-mono text-[9px] text-[#67e8f9]/90 leading-snug tabular-nums"
                  >
                    <div>Z={((480 + (medTick % 11) * 9.4) / 10).toFixed(1)} kΩ · {freqLabel ?? '--'} Hz</div>
                    <div className="text-[#94b8d9]">
                      {meta.metrics[(medTick + 1) % meta.metrics.length].code}: {fmtMetric(meta.metrics[(medTick + 1) % meta.metrics.length], medTick)}
                    </div>
                  </div>

                  <div
                    key={`b-br-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute bottom-12 right-4 z-[4] font-mono text-[9px] text-right text-[#67e8f9]/90 leading-snug tabular-nums"
                  >
                    <div>CH-{String((medTick % 12) + 1).padStart(2, '0')} / {String(selected + 1).padStart(2, '0')}</div>
                    <div className="text-[#94b8d9]">
                      IDX: {activeScore ?? '--'} · {(0.82 + (medTick % 15) * 0.011).toFixed(3)}
                    </div>
                  </div>
                </>
              );
            })()}

            {!isIdle && (
              <div className="absolute bottom-2.5 left-3 right-3 z-[4] flex items-center justify-between text-[11px] font-mono bg-[#041122]/85 border border-[#1d3e66] rounded px-2.5 py-1">
                <span className="text-[#c9e0f5] truncate">
                  Fokus: {organ.name}
                  {phase === 1 ? ` · ${(ORGAN_SCAN_META[organ.key]?.terms[(medTick + 1) % 4] ?? '')}` : ''}
                </span>
                <span className={activeStatus !== null ? STATUS_COLORS[activeStatus].text : 'text-[#94b2cf]'}>
                  {activeScore !== null ? `${activeScore}/100` : '--'}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Column 2: Organ Name + Frequency + Square Grid Viewport + USB Status + Progress Bar + Log */}
        <section className="min-w-0 min-h-0 bg-[#07182c] border border-[#1d3e66] rounded-xl p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-[#e2eef9] truncate">
              {organ.name}
            </span>
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                aria-label={soundOn ? 'Matikan suara bip' : 'Nyalakan suara bip'}
                title={soundOn ? 'Suara bip aktif (klik untuk bisukan)' : 'Suara bip mati (klik untuk aktifkan)'}
                onClick={() => {
                  const next = !soundOn;
                  setSoundOn(next);
                  soundOnRef.current = next;
                  if (next) {
                    playBeepTone(getAudioContext(audioCtxRef), 1046, 0.06, 0.06);
                  }
                }}
                className={`p-0.5 mr-1 cursor-pointer transition-colors ${
                  soundOn ? 'text-[#22d3ee] hover:text-[#67e8f9]' : 'text-[#5b7796] hover:text-[#94b2cf]'
                }`}
              >
                {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                aria-label="Organ sebelumnya"
                onClick={() => setSelected((s) => (s + 11) % 12)}
                className="p-0.5 text-[#7ca4cc] hover:text-cyan-300 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono text-[10px] text-[#7ca4cc] tabular-nums">
                {selected + 1}/12
              </span>
              <button
                type="button"
                aria-label="Organ berikutnya"
                onClick={() => setSelected((s) => (s + 1) % 12)}
                className="p-0.5 text-[#7ca4cc] hover:text-cyan-300 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Big Frequency Display */}
          <div className="flex items-baseline justify-center gap-1.5 py-0.5 font-mono leading-none">
            <span className="text-[28px] font-bold tracking-[0.14em] tabular-nums text-[#38bdf8]">
              {freqLabel ?? '----'}
            </span>
            <span className="text-[14px] font-semibold text-[#38bdf8]">Hz</span>
          </div>

          {/* Organ Blueprint Grid Viewport (exact same fine square grid as body column) */}
          <div className="relative flex-1 min-h-[140px] rounded-lg bg-[#020816] border border-[#132f50] overflow-hidden flex items-center justify-center">
            <BlueprintGrid id="grid-organ-focus" variant="anatomy" />
            {phase === 1 && (
              <div aria-hidden="true" className="scan-data-line pointer-events-none absolute inset-0 z-[1]" />
            )}

            <img
              src={getOrganAssetUrl(organ.key)}
              alt={organ.name}
              referrerPolicy="no-referrer"
              className={`relative z-[1] w-full h-full object-contain p-3 mix-blend-screen transition-opacity duration-300 ${
                isIdle ? 'opacity-20' : phase === 1 && autoPlay ? 'opacity-100 scan-img-active' : 'opacity-100'
              }`}
            />
            {phase > 0 && <CornerBrackets active={phase === 1 && autoPlay} />}

            {phase === 1 && (() => {
              const meta = ORGAN_SCAN_META[organ.key] ?? ORGAN_SCAN_META.brain;
              const term = meta.terms[medTick % meta.terms.length];
              const m1 = meta.metrics[medTick % meta.metrics.length];
              const m2 = meta.metrics[(medTick + 2) % meta.metrics.length];
              return (
                <>
                  <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
                    <div className={`scan-beam scan-beam-fast ${autoPlay ? '' : '[animation-play-state:paused]'}`} />
                  </div>
                  {/* Top-left alternating medical term inside organ viewport */}
                  <div
                    key={`o-tl-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute top-3.5 left-3.5 z-[4] font-mono leading-tight max-w-[58%]"
                  >
                    <div className="text-[8.5px] tracking-[0.1em] text-[#22d3ee] uppercase">
                      {organ.system}
                    </div>
                    <div className="text-[10px] font-semibold text-[#e0f2fe] truncate">
                      {term}
                    </div>
                  </div>
                  {/* Top-right alternating medical numeric readout */}
                  <div
                    key={`o-tr-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute top-3.5 right-3.5 z-[4] font-mono text-right leading-tight tabular-nums"
                  >
                    <div className="text-[8.5px] text-[#34d399]">{m1.code}</div>
                    <div className="text-[10px] font-semibold text-[#e0f2fe]">{fmtMetric(m1, medTick)}</div>
                  </div>
                  {/* Bottom-left secondary live medical number */}
                  <div
                    key={`o-bl-${medTick}`}
                    className="scan-med-flash pointer-events-none absolute bottom-1.5 left-2 z-[4] font-mono tabular-nums text-[9px] px-1.5 py-0.5 rounded bg-[#031020]/90 border border-[#1d3e66] text-[#7dd3fc]"
                  >
                    {m2.code}: {fmtMetric(m2, medTick + 1)}
                  </div>
                </>
              );
            })()}

            <span
              className={`absolute bottom-1.5 right-2 z-[4] font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded bg-[#031020]/90 border border-[#1d3e66] ${
                activeStatus !== null ? STATUS_COLORS[activeStatus].text : 'text-[#89a9c7]'
              }`}
            >
              {activeScore !== null && activeStatus !== null
                ? `${activeScore}/100 · ${STATUS_LABELS[activeStatus]}`
                : '--/100'}
            </span>
          </div>

          {/* USB Status Box */}
          <div className="rounded-lg bg-[#041020] border border-[#1d3e66] px-2.5 py-2 flex items-start gap-2 text-[10.5px] leading-snug text-[#c7daf0] shrink-0">
            <i className={`w-2 h-2 rounded-full mt-1 shrink-0 ${usbDotClass}`} />
            <span>{usbMessage}</span>
          </div>

          {/* Progress Bar + Timer */}
          <div className="space-y-1 shrink-0">
            <div className="h-2 rounded-full bg-[#0c2038] border border-[#1d3e66] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0ea5e9] to-[#22d3ee] transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-[9.5px] text-[#7ca4cc] tabular-nums">
              <span>Progres</span>
              <span>{timerStr}</span>
            </div>
          </div>

          {/* Live Status Log Box */}
          <div
            ref={logBoxRef}
            className="h-[108px] shrink-0 rounded-lg bg-[#010712] border border-[#173252] px-2.5 py-2 font-mono text-[10px] leading-relaxed text-[#38bdf8] overflow-y-auto space-y-0.5"
          >
            {logs.map((entry) => (
              <div key={entry.id}>
                [{entry.time}] {entry.text}
              </div>
            ))}
          </div>
        </section>

        {/* Column 3: Stacked Waveform Card (top) + 3x5 Metrics Grid & Action Buttons Card (bottom) */}
        <div className="min-w-0 min-h-0 flex flex-col gap-2.5">
          {/* Top Card: 3 Waveform Strips (SpO2, Nadi, Tensi) */}
          <section className="shrink-0 bg-[#07182c] border border-[#1d3e66] rounded-xl p-2.5 flex flex-col gap-1.5">
            {[
              {
                key: 'spo' as const,
                label: 'SpO₂',
                unit: '%',
                value: disp ? `${disp.spo}` : '--',
                stroke: 'stroke-[#3b82f6]',
                textClass: 'text-[#60a5fa]',
                ref: spoPathRef,
              },
              {
                key: 'hr' as const,
                label: 'Nadi',
                unit: 'bpm',
                value: disp ? `${disp.hr}` : '--',
                stroke: 'stroke-[#22d3ee]',
                textClass: 'text-[#22d3ee]',
                ref: hrPathRef,
              },
              {
                key: 'bp' as const,
                label: 'Tensi',
                unit: 'mmHg',
                value: disp ? `${disp.sys}/${disp.dia}` : '--',
                stroke: 'stroke-[#cbd5e1]',
                textClass: 'text-[#e2eef9]',
                ref: bpPathRef,
              },
            ].map((wave) => (
              <div
                key={wave.key}
                className="relative h-[54px] rounded-md bg-[#02050a] border border-[#163458] overflow-hidden"
              >
                <BlueprintGrid id={`grid-wave-${wave.key}`} />
                <span className={`absolute top-1 left-2 z-[2] font-mono text-[10px] font-semibold ${wave.textClass}`}>
                  {wave.label}
                </span>
                <span className={`absolute top-0.5 right-2 z-[2] font-mono tabular-nums text-[15px] font-bold ${wave.textClass}`}>
                  {wave.value} {wave.unit}
                </span>
                <svg
                  viewBox="0 0 800 54"
                  preserveAspectRatio="none"
                  className={`relative z-[1] w-full h-full fill-none ${wave.stroke}`}
                  strokeWidth="1.9"
                >
                  <path ref={wave.ref} d="M0 28h800" />
                </svg>
                <span className="absolute bottom-1 right-2 z-[2] min-w-[68px] text-right font-mono tabular-nums text-[9.5px] px-1.5 py-0.5 rounded bg-[#07182c]/90 border border-[#1d3e66] text-[#9ec0e0]">
                  {disp ? wave.value : '--'}
                </span>
              </div>
            ))}
            <span className="text-[10px] text-[#7ca4cc] pt-0.5">
              Pantauan gelombang dan parameter selama pemindaian 60 detik.
            </span>
          </section>

          {/* Bottom Card: 3 Rows of 5 Metric Tiles + Patient Summary + 3 Action Buttons */}
          <section className="flex-1 min-h-0 bg-[#07182c] border border-[#1d3e66] rounded-xl p-2.5 flex flex-col justify-between gap-1.5">
            {/* Row 1: Primary 5 Vitals */}
            <div className="grid grid-cols-5 gap-1.5">
              {primaryTiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-lg bg-[#051324] border border-[#1b3a5f] px-2.5 py-2 flex flex-col justify-between min-h-[60px]"
                >
                  <span className="text-[10.5px] leading-tight text-[#b7cde3]">{tile.label}</span>
                  <div className="font-mono tabular-nums text-[15px] font-bold text-[#e8f3ff] leading-tight mt-0.5">
                    {tile.value}
                  </div>
                  <span className="text-[9.5px] text-[#7ca4cc]">{tile.unit}</span>
                </div>
              ))}
            </div>

            {/* Patient Line */}
            <div className="px-0.5 text-[10.5px] leading-tight text-[#9cb8d4]">
              <div className="truncate">
                Pasien: {patient.name || '--'}, {patient.age || '--'} th, {patient.h || '--'} cm, {patient.w || '--'} kg
              </div>
              <div className="text-[#c5daee] font-medium mt-0.5">
                Indikator tambahan ({patient.age < 18 ? 'anak/remaja' : 'dewasa'})
              </div>
            </div>

            {/* Row 2: Body & Hemodynamic 5 Tiles */}
            <div className="grid grid-cols-5 gap-1.5">
              {row2Tiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-lg bg-[#051324] border border-[#1b3a5f] px-2.5 py-2 flex flex-col justify-between min-h-[64px]"
                >
                  <span className="text-[10px] leading-tight text-[#b7cde3]">{tile.label}</span>
                  <div className="font-mono tabular-nums text-[14px] font-bold text-[#e8f3ff] leading-tight mt-0.5">
                    {tile.value}
                  </div>
                  <span className="text-[9px] leading-tight text-[#7ca4cc] min-h-[11px]">{tile.sub}</span>
                </div>
              ))}
            </div>

            {/* Row 3: Reference 5 Tiles */}
            <div className="grid grid-cols-5 gap-1.5">
              {row3Tiles.map((tile) => (
                <div
                  key={tile.label}
                  className="rounded-lg bg-[#051324] border border-[#1b3a5f] px-2.5 py-2 flex flex-col justify-between min-h-[64px]"
                >
                  <span className="text-[10px] leading-tight text-[#b7cde3]">{tile.label}</span>
                  <div className="font-mono tabular-nums text-[14px] font-bold text-[#e8f3ff] leading-tight mt-0.5">
                    {tile.value}
                  </div>
                  <span className="text-[9px] leading-tight text-[#7ca4cc]">{tile.sub}</span>
                </div>
              ))}
            </div>

            {/* Bottom 3 Action Buttons: Mulai | Batal | Lihat hasil */}
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <button
                type="button"
                onClick={handleMulaiClick}
                disabled={complete && (phase === 1 ? !autoPlay && !sensorReady : !canStartScan)}
                title={
                  !complete
                    ? 'Lengkapi data pasien terlebih dahulu'
                    : !hid.connected
                    ? 'Hubungkan USB QRMA 999 di layar pembuka'
                    : !sensorReady
                    ? 'Genggam sensor tangan QRMA 999 untuk mulai'
                    : undefined
                }
                className="h-9 rounded-lg bg-[#155e9f] hover:bg-[#1c72be] disabled:bg-[#0d2846] disabled:text-[#5c7c9e] disabled:border disabled:border-[#1d3e66] disabled:cursor-not-allowed text-white text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {phase === 1 ? (autoPlay ? 'Jeda' : sensorReady ? 'Lanjut' : 'Mulai') : !complete ? 'Isi Data' : 'Mulai'}
              </button>
              <button
                type="button"
                onClick={handleBatalClick}
                className="h-9 rounded-lg bg-[#0a2340] hover:bg-[#103259] border border-[#1d3e66] text-[#d5e7f7] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={onGoHasil}
                className="h-9 rounded-lg bg-[#0a2340] hover:bg-[#103259] border border-[#1d3e66] text-[#d5e7f7] text-[12.5px] font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                Lihat hasil
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom quiet disclaimer */}
      <div className="shrink-0 flex items-center justify-between gap-3 px-0.5">
        <span className="text-[11px] text-[#8aa9c7] truncate">
          Hasil bersifat saran umum, bukan pengganti diagnosis dokter.
        </span>
      </div>
    </div>
  );
}
