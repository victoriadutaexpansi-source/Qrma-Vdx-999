export type TabId = 'pasien' | 'analisis' | 'hasil' | 'riwayat';
export type Gender = 'L' | 'P';
export type StatusLevel = 0 | 1 | 2; // 0 Optimal, 1 Sedang, 2 Perhatian
export type ScanPhase = 0 | 1 | 2; // 0 idle, 1 scanning, 2 done

export type NumericVitalKey = 'sys' | 'dia' | 'hr' | 'spo' | 'sug' | 'chol' | 'au';

export interface PatientData {
  name: string;
  jk: Gender;
  age: number;
  h: number;
  w: number;
  kel: string;
  sys: number | '';
  dia: number | '';
  hr: number | '';
  spo: number | '';
  sug: number | '';
  chol: number | '';
  au: number | '';
  organScores?: number[];
}

export interface HistoryRecord {
  id: string;
  name: string;
  jk: Gender;
  age: number;
  h: number;
  w: number;
  kel: string;
  sys: number;
  dia: number;
  hr: number;
  spo: number;
  sug: number;
  chol: number;
  au: number;
  score: number;
  organScores?: number[];
  timestamp: number;
}

export interface OrganDef {
  scoreIndex: number;
  key: string;
  name: string;
  system: string;
  tip: string;
  refs: string[];
}

export interface FieldBound {
  key: 'age' | 'h' | 'w' | NumericVitalKey;
  label: string;
  min: number;
  max: number;
  defaultVal: number;
  unit: string;
}

export const FIELD_BOUNDS: Record<FieldBound['key'], FieldBound> = {
  age: { key: 'age', label: 'Usia', min: 1, max: 130, defaultVal: 30, unit: 'tahun' },
  h: { key: 'h', label: 'Tinggi badan', min: 50, max: 260, defaultVal: 170, unit: 'cm' },
  w: { key: 'w', label: 'Berat badan', min: 10, max: 350, defaultVal: 65, unit: 'kg' },
  sys: { key: 'sys', label: 'Sistolik', min: 60, max: 260, defaultVal: 118, unit: 'mmHg' },
  dia: { key: 'dia', label: 'Diastolik', min: 35, max: 180, defaultVal: 78, unit: 'mmHg' },
  hr: { key: 'hr', label: 'Frekuensi nadi', min: 30, max: 220, defaultVal: 72, unit: 'bpm' },
  spo: { key: 'spo', label: 'Kadar oksigen', min: 70, max: 100, defaultVal: 98, unit: '%' },
  sug: { key: 'sug', label: 'Gula darah puasa', min: 40, max: 600, defaultVal: 95, unit: 'mg/dL' },
  chol: { key: 'chol', label: 'Kolesterol total', min: 80, max: 500, defaultVal: 178, unit: 'mg/dL' },
  au: { key: 'au', label: 'Asam urat', min: 1, max: 20, defaultVal: 5.5, unit: 'mg/dL' },
};

export const DEMO_PATIENT: PatientData = {
  name: 'Pasien Demo',
  jk: 'L',
  age: 30,
  h: 170,
  w: 65,
  kel: '',
  sys: 118,
  dia: 78,
  hr: 72,
  spo: 98,
  sug: 95,
  chol: 178,
  au: 5.5,
};

export const STATUS_LABELS: Record<StatusLevel, string> = {
  0: 'Optimal',
  1: 'Sedang',
  2: 'Perhatian',
};

export const STATUS_COLORS: Record<StatusLevel, { hex: string; text: string; bar: string; dot: string }> = {
  0: { hex: '#10b981', text: 'text-emerald-400', bar: 'bg-emerald-500', dot: 'bg-emerald-400' },
  1: { hex: '#f59e0b', text: 'text-amber-400', bar: 'bg-amber-400', dot: 'bg-amber-400' },
  2: { hex: '#ef4444', text: 'text-rose-400', bar: 'bg-rose-500', dot: 'bg-rose-400' },
};

// Organ scan order (index 0..11 corresponds to scores() output)
export const ORGANS_SCAN_ORDER: OrganDef[] = [
  {
    scoreIndex: 0,
    key: 'brain',
    name: 'Otak',
    system: 'Saraf Pusat',
    tip: 'Tidur teratur 7–9 jam per malam, cukupi air putih, dan kelola stres harian. Perbanyak makanan kaya omega-3 (ikan, kenari) serta istirahatkan mata dari layar setiap 20–30 menit.',
    refs: ['TIK 7–15 mmHg', 'Aliran darah otak ±50 mL/100g/mnt', 'Natrium 135–145 mmol/L'],
  },
  {
    scoreIndex: 1,
    key: 'lungs',
    name: 'Paru-paru',
    system: 'Pernapasan',
    tip: 'Hindari asap rokok, debu, dan polusi udara; gunakan masker saat di area berasap. Latih pernapasan dalam setiap pagi dan lakukan aktivitas aerobik ringan agar kapasitas paru tetap optimal.',
    refs: ['Frekuensi napas 12–20 x/mnt', 'PaO2 75–100 mmHg', 'PaCO2 35–45 mmHg', 'FEV1/FVC ≥ 0,70'],
  },
  {
    scoreIndex: 2,
    key: 'heart',
    name: 'Jantung',
    system: 'Kardiovaskular',
    tip: 'Batasi garam (< 1 sendok teh/hari), gorengan, dan lemak jenuh; hentikan merokok. Lakukan jalan cepat atau olahraga ringan 30 menit per hari minimal 5 kali seminggu serta pantau tekanan darah rutin.',
    refs: ['Nadi 60–100 bpm', 'Fraksi ejeksi 50–70%', 'Troponin I < 0,04 ng/mL', 'LDL optimal < 100 mg/dL'],
  },
  {
    scoreIndex: 3,
    key: 'liver',
    name: 'Hati',
    system: 'Hepatobilier',
    tip: 'Hindari alkohol, kurangi makanan berlemak/gorengan serta minuman tinggi gula. Jangan mengonsumsi obat atau jamu berlebihan tanpa anjuran dokter, dan cukupi tidur serta sayuran hijau.',
    refs: ['SGOT 10–40 U/L', 'SGPT 7–56 U/L', 'Bilirubin 0,1–1,2 mg/dL', 'Albumin 3,5–5,0 g/dL'],
  },
  {
    scoreIndex: 4,
    key: 'gallbladder',
    name: 'Kantung empedu',
    system: 'Bilier',
    tip: 'Biasakan makan teratur jangan melewatkan sarapan, perbanyak serat dari sayur dan buah, serta batasi santan, gorengan, dan lemak hewani. Jaga berat badan stabil dan cukupi minum air putih.',
    refs: ['Dinding empedu < 3 mm', 'ALP 44–147 U/L', 'GGT 8–61 U/L', 'Bilirubin direk ≤ 0,3 mg/dL'],
  },
  {
    scoreIndex: 5,
    key: 'spleen',
    name: 'Limpa',
    system: 'Imun & Limfatik',
    tip: 'Jaga daya tahan tubuh dengan makan bergizi seimbang (protein, sayur, buah kaya vitamin C), tidur cukup, dan kelola kelelahan. Kurangi konsumsi makanan ultra-proses dan minuman manis berlebih.',
    refs: ['Panjang limpa ≤ 12 cm', 'Trombosit 150–450 ribu/µL', 'Leukosit 4–11 ribu/µL', 'Hb 12–17,5 g/dL'],
  },
  {
    scoreIndex: 6,
    key: 'stomach',
    name: 'Lambung',
    system: 'Pencernaan Atas',
    tip: 'Makan teratur porsi kecil namun sering, kunyah makanan perlahan, dan beri jeda 2–3 jam sebelum tidur setelah makan. Hindari makanan terlalu pedas, asam, kopi saat perut kosong, dan stres berlebih.',
    refs: ['pH lambung 1,5–3,5', 'Gastrin puasa < 100 pg/mL', 'Pengosongan 2–4 jam'],
  },
  {
    scoreIndex: 7,
    key: 'pancreas',
    name: 'Pankreas',
    system: 'Metabolik',
    tip: 'Batasi gula pasir, minuman manis kemasan, dan tepung olahan; pilih karbohidrat kompleks berserat tinggi (oat, beras merah, sayuran). Aktif bergerak setelah makan dan jaga berat badan ideal.',
    refs: ['Amilase 30–110 U/L', 'Lipase 10–140 U/L', 'GDP 70–99 mg/dL', 'HbA1c < 5,7%'],
  },
  {
    scoreIndex: 8,
    key: 'kidneys',
    name: 'Ginjal',
    system: 'Urinaria Atas',
    tip: 'Minum air putih secukupnya (umumnya 6–8 gelas/hari sesuai anjuran kondisi tubuh), batasi garam serta makanan instan berpengawet. Hindari penggunaan obat pereda nyeri jangka panjang tanpa pengawasan dokter.',
    refs: ['Kreatinin 0,6–1,3 mg/dL', 'Ureum 15–40 mg/dL', 'eGFR ≥ 90', 'Kalium 3,5–5,0 mmol/L'],
  },
  {
    scoreIndex: 9,
    key: 'intestines',
    name: 'Usus',
    system: 'Pencernaan Bawah',
    tip: 'Perbanyak sayur, buah segar, biji-bijian, dan cairan agar buang air besar lancar. Tambahkan makanan sumber probiotik (seperti yogurt atau tempe) serta batasi gorengan dan daging olahan.',
    refs: ['CRP < 5 mg/L', 'Kalprotektin < 50 µg/g', 'BAB 3x/minggu–3x/hari'],
  },
  {
    scoreIndex: 10,
    key: 'bladder',
    name: 'Kandung kemih',
    system: 'Urinaria Bawah',
    tip: 'Cukupi minum air putih sepanjang hari dan biasakan tidak menahan buang air kecil terlalu lama. Kurangi minuman berkafein atau beralkohol berlebih serta jaga kebersihan area kewanitaan/pribadi.',
    refs: ['Kapasitas 400–600 mL', 'pH urin 4,5–8', 'BJ urin 1,005–1,030', 'Residu urin < 50 mL'],
  },
  {
    scoreIndex: 11,
    key: 'joints',
    name: 'Sendi & tulang',
    system: 'Muskuloskeletal',
    tip: 'Jaga berat badan ideal untuk mengurangi beban sendi, lakukan peregangan dan jalan santai rutin. Cukupi asupan kalsium, vitamin D (sinar matahari pagi), serta batasi makanan tinggi purin bila asam urat tinggi.',
    refs: ['Kalsium 8,5–10,5 mg/dL', 'Asam urat ≤ 7 mg/dL', 'Vitamin D 30–100 ng/mL', 'T-score ≥ -1'],
  },
];

// Report display order matching BioScan_3D_2f6ccb2a.html
const REPORT_INDEX_ORDER = [0, 2, 1, 3, 4, 6, 7, 9, 8, 5, 10, 11];
export const ORGANS_REPORT_ORDER: OrganDef[] = REPORT_INDEX_ORDER.map((i) => ORGANS_SCAN_ORDER[i]);

export const REPORT_FIELDS: Array<{
  key: 'tensi' | 'spo' | 'hr' | 'au' | 'chol' | 'sug';
  label: string;
  ref: string;
  placeholder: string;
  inputMode: 'text' | 'decimal';
}> = [
  { key: 'tensi', label: 'Tensi (mmHg)', ref: 'Rujukan < 120/80', placeholder: '120/80', inputMode: 'text' },
  { key: 'spo', label: 'Kadar oksigen (%)', ref: 'Rujukan 95–100', placeholder: '98', inputMode: 'decimal' },
  { key: 'hr', label: 'Frekuensi nadi (bpm)', ref: 'Rujukan 60–100', placeholder: '72', inputMode: 'decimal' },
  { key: 'au', label: 'Asam urat (mg/dL)', ref: 'Rujukan 2,5–7', placeholder: '5.5', inputMode: 'decimal' },
  { key: 'chol', label: 'Kolesterol total (mg/dL)', ref: 'Rujukan < 200', placeholder: '178', inputMode: 'decimal' },
  { key: 'sug', label: 'Gula darah puasa (mg/dL)', ref: 'Rujukan 70–99', placeholder: '95', inputMode: 'decimal' },
];

export function hasCompleteVitals(p: PatientData): boolean {
  return (
    p.sys !== '' &&
    p.dia !== '' &&
    p.hr !== '' &&
    p.spo !== '' &&
    p.sug !== '' &&
    p.chol !== '' &&
    p.au !== ''
  );
}

export function getStatus(score: number): StatusLevel {
  return score >= 80 ? 0 : score >= 60 ? 1 : 2;
}

export function calculateBmi(p: Pick<PatientData, 'w' | 'h'>): number {
  return p.w / Math.max(p.h / 100, 0.5) ** 2;
}

export function averageScore(scores: number[]): number {
  if (!scores.length) return 0;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

const inRange = (x: number, a: number, z: number) => x >= a && x <= z;

export function calculateScores(p: PatientData): number[] {
  const s = Number(p.sys || 118);
  const d = Number(p.dia || 78);
  const hr = Number(p.hr || 72);
  const g = Number(p.sug || 95);
  const c = Number(p.chol || 178);
  const o = Number(p.spo || 98);
  const age = Number(p.age || 30);
  const b = calculateBmi(p);
  const R = Math.round;

  const sp = inRange(s, 95, 124) ? 0 : inRange(s, 125, 134) ? 8 : inRange(s, 135, 149) ? 18 : inRange(s, 150, 169) ? 30 : s >= 170 ? 42 : inRange(s, 85, 94) ? 10 : 24;
  const dp = inRange(d, 60, 82) ? 0 : inRange(d, 83, 89) ? 7 : inRange(d, 90, 99) ? 16 : d >= 100 ? 28 : inRange(d, 50, 59) ? 8 : 20;
  const bp = Math.max(sp, R(sp * 0.7 + dp * 0.5));
  const h = inRange(hr, 58, 82) ? 0 : inRange(hr, 83, 95) ? 9 : inRange(hr, 96, 110) ? 20 : hr > 110 ? 34 : inRange(hr, 48, 57) ? 6 : 22;
  const su = inRange(g, 72, 109) ? 0 : inRange(g, 110, 125) ? 10 : inRange(g, 126, 159) ? 22 : inRange(g, 160, 219) ? 34 : g >= 220 ? 46 : inRange(g, 55, 71) ? 14 : 32;
  const ch = c < 190 ? 0 : c < 220 ? 9 : c < 250 ? 20 : c < 280 ? 31 : 42;
  const ox = o >= 96 ? 0 : o >= 94 ? 10 : o >= 91 ? 24 : o >= 88 ? 36 : 50;
  const bm = inRange(b, 18.5, 24.9) ? 0 : inRange(b, 25, 27.4) ? 8 : inRange(b, 27.5, 29.9) ? 16 : inRange(b, 30, 34.9) ? 26 : b >= 35 ? 36 : inRange(b, 16.5, 18.4) ? 10 : 22 + Math.min(R(Math.abs(16.5 - b)), 16);
  const ag = Math.min(R(Math.max(age - 45, 0) * 0.25), 12);
  const a2 = ag >> 1;

  return [
    96 - R(ox * 1.4) - R(bp * 0.8) - a2,
    97 - R(ox * 2) - R(h * 0.3),
    95 - R(bp * 1.1) - R(h * 1.1) - R(ch * 0.5),
    95 - R(ch * 1.15) - R(bm) - R(su * 0.4),
    94 - R(ch * 1.35) - R(bm * 0.95) - R(su * 0.3),
    93 - R(ox * 0.9) - R(h * 0.6) - Math.trunc(ag / 3),
    93 - R(su * 0.7) - R(bm * 0.85) - R(h * 0.3),
    95 - R(su * 1.75) - R(bm * 0.75),
    96 - R(bp * 1.05) - R(su * 0.95) - a2,
    94 - R(bm * 1.05) - R(ch * 0.75) - R(su * 0.35),
    95 - R(su * 0.85) - R(bp * 0.45) - a2,
    95 - R(bm * 1.3) - R(ag * 1.1) - R(ch * 0.25),
  ].map((x) => Math.min(99, Math.max(22, x)));
}

export function getEffectiveScores(p: PatientData): number[] {
  if (Array.isArray(p.organScores) && p.organScores.length === 12) {
    return p.organScores.map((x) => Math.min(99, Math.max(22, Math.round(x))));
  }
  return calculateScores(p);
}

function hashPatientInput(p: Pick<PatientData, 'name' | 'jk' | 'age' | 'h' | 'w' | 'kel'>): number {
  const raw = `${p.name.trim().toLowerCase()}|${p.jk}|${p.age}|${p.h}|${p.w}|${p.kel.trim().toLowerCase()}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createPrng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampNum(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

interface ComplaintRule {
  keywords: string[];
  primaryOrgans: number[]; // indices in ORGANS_SCAN_ORDER (push toward Perhatian)
  secondaryOrgans: number[]; // indices pushed toward Sedang
  vitalShift?: {
    sys?: [number, number];
    dia?: [number, number];
    hr?: [number, number];
    spo?: [number, number];
    sug?: [number, number];
    chol?: [number, number];
    au?: [number, number];
  };
}

// Organ index mapping (ORGANS_SCAN_ORDER):
// 0 Otak, 1 Paru-paru, 2 Jantung, 3 Hati, 4 Kantung empedu, 5 Limpa,
// 6 Lambung, 7 Pankreas, 8 Ginjal, 9 Usus, 10 Kandung kemih, 11 Sendi & tulang
const COMPLAINT_RULES: ComplaintRule[] = [
  {
    keywords: ['pusing', 'kepala', 'vertigo', 'migrain', 'stres', 'stress', 'insomnia', 'tidur', 'cemas', 'pelupa', 'pusin'],
    primaryOrgans: [0],
    secondaryOrgans: [2, 5],
    vitalShift: { sys: [6, 18], dia: [4, 10], hr: [4, 12] },
  },
  {
    keywords: ['batuk', 'sesak', 'napas', 'nafas', 'asma', 'pilek', 'flu', 'rokok', 'paru', 'bronk', 'dahak'],
    primaryOrgans: [1],
    secondaryOrgans: [2, 5],
    vitalShift: { spo: [-5, -2], hr: [6, 16] },
  },
  {
    keywords: ['dada', 'jantung', 'debar', 'hipertensi', 'darah tinggi', 'tensi tinggi', 'tensi naik'],
    primaryOrgans: [2],
    secondaryOrgans: [0, 8],
    vitalShift: { sys: [18, 38], dia: [10, 22], hr: [8, 22] },
  },
  {
    keywords: ['darah rendah', 'hipotensi', 'tensi rendah', 'kunang'],
    primaryOrgans: [0, 2],
    secondaryOrgans: [5],
    vitalShift: { sys: [-18, -8], dia: [-10, -4] },
  },
  {
    keywords: ['hati', 'liver', 'hepat', 'kuning', 'alkohol', 'begadang', 'lemak hati'],
    primaryOrgans: [3],
    secondaryOrgans: [4, 7],
    vitalShift: { chol: [16, 38] },
  },
  {
    keywords: ['empedu', 'pahit', 'berlemak', 'gorengan', 'kolesterol', 'tengkuk', 'kaku leher', 'kaku'],
    primaryOrgans: [4, 3],
    secondaryOrgans: [2, 9],
    vitalShift: { chol: [28, 72], sys: [4, 14] },
  },
  {
    keywords: ['maag', 'mag', 'lambung', 'gerd', 'asam lambung', 'perih', 'ulu hati', 'mual', 'kembung', 'muntah'],
    primaryOrgans: [6],
    secondaryOrgans: [9, 3],
    vitalShift: { hr: [2, 8] },
  },
  {
    keywords: ['diare', 'sembelit', 'susah bab', 'bab', 'usus', 'pencernaan', 'mules', 'mulas', 'perut'],
    primaryOrgans: [9],
    secondaryOrgans: [6, 4],
  },
  {
    keywords: ['gula', 'diabetes', 'kencing manis', 'haus', 'lapar terus', 'diabet', 'manis'],
    primaryOrgans: [7],
    secondaryOrgans: [8, 3, 10],
    vitalShift: { sug: [38, 108] },
  },
  {
    keywords: ['ginjal', 'pinggang', 'bengkak kaki', 'cuci darah'],
    primaryOrgans: [8],
    secondaryOrgans: [10, 2],
    vitalShift: { sys: [10, 24], dia: [6, 14], au: [0.6, 1.8] },
  },
  {
    keywords: ['kencing', 'pipis', 'bak', 'anyang', 'urin', 'kemih', 'isk'],
    primaryOrgans: [10],
    secondaryOrgans: [8],
  },
  {
    keywords: ['asam urat', 'sendi', 'lutut', 'pegal', 'encok', 'rematik', 'tulang', 'punggung', 'nyeri', 'linu', 'urat', 'kesemutan'],
    primaryOrgans: [11],
    secondaryOrgans: [8],
    vitalShift: { au: [1.3, 3.1] },
  },
  {
    keywords: ['lelah', 'capek', 'lemas', 'lesu', 'imun', 'demam', 'alergi', 'anemia', 'limpa', 'pucat', 'drop', 'masuk angin'],
    primaryOrgans: [5],
    secondaryOrgans: [3, 6],
    vitalShift: { hr: [4, 14], spo: [-2, 0] },
  },
];

export function generateRandomScanFromPatient(p: PatientData): PatientData {
  // Combine patient profile hash with fresh entropy so values vary on every scan
  // while remaining realistically anchored to age, BMI, gender, and complaints.
  const profileHash = hashPatientInput(p);
  const entropy = (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0;
  const rng = createPrng((profileHash ^ entropy) >>> 0);

  const age = clampNum(Number(p.age) || 30, FIELD_BOUNDS.age.min, FIELD_BOUNDS.age.max);
  const bmi = calculateBmi(p);
  const male = p.jk === 'L';
  const kelText = p.kel.trim().toLowerCase();

  const randRange = (min: number, max: number) => min + rng() * (max - min);
  // Smooth bell-shaped random in [min, max] for natural medical variance
  const randSmooth = (min: number, max: number) => min + ((rng() + rng()) / 2) * (max - min);

  // Determine matched complaint rules
  const primarySet = new Set<number>();
  const secondarySet = new Set<number>();
  const shift = { sys: 0, dia: 0, hr: 0, spo: 0, sug: 0, chol: 0, au: 0 };

  if (kelText) {
    for (const rule of COMPLAINT_RULES) {
      if (rule.keywords.some((kw) => kelText.includes(kw))) {
        rule.primaryOrgans.forEach((idx) => primarySet.add(idx));
        rule.secondaryOrgans.forEach((idx) => {
          if (!primarySet.has(idx)) secondarySet.add(idx);
        });
        if (rule.vitalShift) {
          if (rule.vitalShift.sys) shift.sys += randRange(rule.vitalShift.sys[0], rule.vitalShift.sys[1]);
          if (rule.vitalShift.dia) shift.dia += randRange(rule.vitalShift.dia[0], rule.vitalShift.dia[1]);
          if (rule.vitalShift.hr) shift.hr += randRange(rule.vitalShift.hr[0], rule.vitalShift.hr[1]);
          if (rule.vitalShift.spo) shift.spo += randRange(rule.vitalShift.spo[0], rule.vitalShift.spo[1]);
          if (rule.vitalShift.sug) shift.sug += randRange(rule.vitalShift.sug[0], rule.vitalShift.sug[1]);
          if (rule.vitalShift.chol) shift.chol += randRange(rule.vitalShift.chol[0], rule.vitalShift.chol[1]);
          if (rule.vitalShift.au) shift.au += randRange(rule.vitalShift.au[0], rule.vitalShift.au[1]);
        }
      }
    }
    // If the user typed a complaint that didn't match a known keyword, pick 1–2 plausible organs to watch
    if (primarySet.size === 0) {
      const pick = Math.floor(rng() * 12);
      primarySet.add(pick);
      secondarySet.add((pick + 1 + Math.floor(rng() * 10)) % 12);
    }
  }

  // Age-bracketed baseline vital ranges for realistic profiles
  const isYouth = age < 20;
  const isYoungAdult = age >= 20 && age < 35;
  const isAdult = age >= 35 && age < 50;
  const isMiddleAge = age >= 50 && age < 65;

  const bmiExcess = Math.max(0, bmi - 24);
  const bmiUnder = Math.max(0, 18.5 - bmi);

  const sysBase = isYouth
    ? randSmooth(98, 116)
    : isYoungAdult
    ? randSmooth(106, 124)
    : isAdult
    ? randSmooth(112, 134)
    : isMiddleAge
    ? randSmooth(120, 146)
    : randSmooth(126, 156);

  const diaBase = isYouth
    ? randSmooth(62, 74)
    : isYoungAdult
    ? randSmooth(66, 80)
    : isAdult
    ? randSmooth(72, 86)
    : isMiddleAge
    ? randSmooth(76, 92)
    : randSmooth(78, 95);

  const hrBase = isYouth ? randSmooth(68, 92) : isYoungAdult ? randSmooth(62, 84) : randSmooth(64, 90);
  const spoBase = isYouth || isYoungAdult ? randRange(97, 100) : isAdult ? randRange(96, 100) : randRange(94, 99);

  const sugBase = isYouth
    ? randSmooth(74, 96)
    : isYoungAdult
    ? randSmooth(78, 102)
    : isAdult
    ? randSmooth(84, 118)
    : isMiddleAge
    ? randSmooth(90, 138)
    : randSmooth(94, 148);

  const cholBase = isYouth
    ? randSmooth(128, 172)
    : isYoungAdult
    ? randSmooth(145, 192)
    : isAdult
    ? randSmooth(162, 214)
    : isMiddleAge
    ? randSmooth(176, 234)
    : randSmooth(180, 240);

  const auBase = male
    ? isYouth
      ? randSmooth(3.6, 5.6)
      : isYoungAdult
      ? randSmooth(4.2, 6.4)
      : isAdult
      ? randSmooth(4.8, 7.1)
      : randSmooth(5.2, 7.9)
    : isYouth
    ? randSmooth(2.8, 4.8)
    : isYoungAdult
    ? randSmooth(3.2, 5.4)
    : isAdult
    ? randSmooth(3.8, 6.2)
    : randSmooth(4.2, 6.9);

  const sys = Math.round(clampNum(sysBase + bmiExcess * randRange(0.8, 2.2) + shift.sys, FIELD_BOUNDS.sys.min, FIELD_BOUNDS.sys.max));
  const diaRaw = Math.round(diaBase + bmiExcess * randRange(0.4, 1.4) + shift.dia);
  const dia = clampNum(Math.min(diaRaw, sys - 24), FIELD_BOUNDS.dia.min, FIELD_BOUNDS.dia.max);
  const hr = Math.round(clampNum(hrBase + bmiExcess * 0.4 + shift.hr, FIELD_BOUNDS.hr.min, FIELD_BOUNDS.hr.max));
  const spo = Math.round(clampNum(spoBase - (bmiExcess > 8 ? 1 : 0) + shift.spo, 89, 100));
  const sug = Math.round(clampNum(sugBase + bmiExcess * randRange(1.4, 3.8) + shift.sug, FIELD_BOUNDS.sug.min, FIELD_BOUNDS.sug.max));
  const chol = Math.round(clampNum(cholBase + bmiExcess * randRange(1.5, 4.2) + shift.chol, FIELD_BOUNDS.chol.min, FIELD_BOUNDS.chol.max));
  const au = Number(clampNum(auBase + bmiExcess * randRange(0.06, 0.16) + shift.au, FIELD_BOUNDS.au.min, FIELD_BOUNDS.au.max).toFixed(1));

  const draft: PatientData = {
    ...p,
    sys,
    dia,
    hr,
    spo,
    sug,
    chol,
    au,
  };

  // Weighted organ risk pool based on age, BMI, and name hash
  const ageWearOrgans = new Set<number>();
  if (age >= 40 && rng() > 0.25) ageWearOrgans.add(11); // Sendi & tulang
  if (age >= 45 && rng() > 0.3) ageWearOrgans.add(2); // Jantung
  if (age >= 48 && rng() > 0.35) ageWearOrgans.add(7); // Pankreas
  if (age >= 50 && rng() > 0.35) ageWearOrgans.add(8); // Ginjal
  if (age >= 55 && rng() > 0.4) ageWearOrgans.add(10); // Kandung kemih
  if (age >= 58 && rng() > 0.4) ageWearOrgans.add(0); // Otak

  const bmiOrgans = new Set<number>();
  if (bmiExcess >= 1) {
    bmiOrgans.add(3); // Hati
    bmiOrgans.add(4); // Kantung empedu
    bmiOrgans.add(11); // Sendi & tulang
    if (bmiExcess >= 4) {
      bmiOrgans.add(2); // Jantung
      bmiOrgans.add(7); // Pankreas
    }
  }
  if (bmiUnder >= 1) {
    bmiOrgans.add(5); // Limpa
    bmiOrgans.add(6); // Lambung
    bmiOrgans.add(9); // Usus
  }

  // Deterministic-influenced organic weighting for remaining organs (never leaves report all-Optimal)
  const riskWeights = Array.from({ length: 12 }, (_, idx) => {
    let w = rng() * 1.4;
    if (ageWearOrgans.has(idx)) w += 1.1;
    if (bmiOrgans.has(idx)) w += 1.05;
    if (kelText && primarySet.has(idx)) w += 10;
    if (kelText && secondarySet.has(idx)) w += 5;
    // Slight realistic organ susceptibility from age
    if (idx === 6 && isYoungAdult) w += 0.35; // Lambung (pola makan/stres)
    if (idx === 0 && isAdult) w += 0.3; // Otak (stres/tidur)
    if (idx === 1 && rng() > 0.5) w += 0.3; // Paru-paru (polusi)
    return { idx, w };
  });

  const baseScores = calculateScores(draft);
  const organScores = baseScores.map((base, idx) => {
    // 1. Primary complaint organs clearly land in Perhatian (< 60)
    if (primarySet.has(idx)) {
      const severity = age >= 55 ? randRange(36, 52) : randRange(42, 57);
      return Math.round(clampNum(severity, 34, 58));
    }

    // 2. Secondary complaint organs realistically land in Sedang (60–77)
    if (secondarySet.has(idx)) {
      return Math.round(clampNum(Math.min(base, randRange(61, 76)), 60, 77));
    }

    // 3. Age, BMI, and natural variance
    let score = base;
    if (isYouth) {
      score = score + randSmooth(-10, 6);
    } else if (isYoungAdult) {
      score = score + randSmooth(-16, 5);
    } else if (isAdult) {
      score = score + randSmooth(-20, 4);
    } else if (isMiddleAge) {
      score = score + randSmooth(-24, 2);
    } else {
      score = score + randSmooth(-28, 0);
    }

    if (ageWearOrgans.has(idx)) {
      score -= age >= 60 ? randRange(12, 24) : randRange(7, 16);
    }
    if (bmiOrgans.has(idx)) {
      score -= randRange(7, 16);
    }

    return Math.round(clampNum(score, 38, 97));
  });

  // Guarantee a realistic mixed distribution (Optimal + Sedang + Perhatian) — never all Optimal
  const targetPerhatian = isYouth
    ? 1
    : isYoungAdult
    ? 1 + (rng() > 0.45 ? 1 : 0)
    : isAdult
    ? 2 + (rng() > 0.5 ? 1 : 0)
    : isMiddleAge
    ? 2 + (rng() > 0.35 ? 1 : 0) + (bmiExcess >= 4 ? 1 : 0)
    : 3 + (rng() > 0.4 ? 1 : 0);

  const targetSedang = isYouth
    ? 2 + (rng() > 0.5 ? 1 : 0)
    : isYoungAdult
    ? 3 + (rng() > 0.5 ? 1 : 0)
    : 3 + (rng() > 0.35 ? 1 : 0) + (rng() > 0.7 ? 1 : 0);

  const minOptimal = isYouth ? 5 : isYoungAdult ? 4 : isAdult ? 3 : 2;

  const adjustable = riskWeights
    .filter((item) => !primarySet.has(item.idx) && !secondarySet.has(item.idx))
    .sort((a, b) => b.w - a.w);

  const countStatus = (lvl: StatusLevel) => organScores.filter((s) => getStatus(s) === lvl).length;

  // Step A: Ensure enough Perhatian (< 60)
  for (const item of adjustable) {
    if (countStatus(2) >= Math.min(targetPerhatian, 5)) break;
    if (getStatus(organScores[item.idx]) !== 2) {
      const floor = age >= 55 ? 38 : 44;
      organScores[item.idx] = Math.round(randRange(floor, 58));
    }
  }

  // Step B: Ensure enough Sedang (60–79)
  for (const item of adjustable) {
    if (countStatus(1) >= targetSedang) break;
    if (getStatus(organScores[item.idx]) === 0) {
      organScores[item.idx] = Math.round(randRange(62, 78));
    }
  }

  // Step C: Ensure there are still healthy Optimal (>= 80) organs so results remain balanced
  const lowestRiskOrder = [...adjustable].reverse();
  for (const item of lowestRiskOrder) {
    if (countStatus(0) >= minOptimal) break;
    if (getStatus(organScores[item.idx]) !== 0) {
      // Prefer promoting Sedang before Perhatian
      if (getStatus(organScores[item.idx]) === 1) {
        organScores[item.idx] = Math.round(randRange(81, 95));
      }
    }
  }
  for (const item of lowestRiskOrder) {
    if (countStatus(0) >= minOptimal) break;
    if (getStatus(organScores[item.idx]) === 2 && countStatus(2) > 1) {
      organScores[item.idx] = Math.round(randRange(81, 92));
    }
  }

  // Final safety: if somehow any of the 3 buckets is still empty (e.g., extreme complaints), balance 1 slot
  if (countStatus(2) === 0) {
    const pick = adjustable[0]?.idx ?? 11;
    organScores[pick] = Math.round(randRange(44, 57));
  }
  if (countStatus(1) === 0) {
    const pick = adjustable.find((x) => getStatus(organScores[x.idx]) === 0)?.idx ?? 6;
    organScores[pick] = Math.round(randRange(63, 77));
  }
  if (countStatus(0) === 0) {
    const pick = lowestRiskOrder.find((x) => getStatus(organScores[x.idx]) === 1)?.idx ?? 1;
    organScores[pick] = Math.round(randRange(82, 94));
  }

  // Align displayed vitals softly when cardiovascular / metabolic organs land in Perhatian
  let outSys = draft.sys as number;
  let outDia = draft.dia as number;
  let outSug = draft.sug as number;
  let outChol = draft.chol as number;
  let outAu = draft.au as number;
  let outSpo = draft.spo as number;
  let outHr = draft.hr as number;

  if (getStatus(organScores[2]) === 2 && outSys < 130) {
    outSys = Math.round(clampNum(randRange(132, 152), FIELD_BOUNDS.sys.min, FIELD_BOUNDS.sys.max));
    outDia = Math.round(clampNum(Math.min(randRange(84, 96), outSys - 34), FIELD_BOUNDS.dia.min, FIELD_BOUNDS.dia.max));
  }
  if (getStatus(organScores[7]) === 2 && outSug < 118) {
    outSug = Math.round(clampNum(randRange(122, 168), FIELD_BOUNDS.sug.min, FIELD_BOUNDS.sug.max));
  }
  if (getStatus(organScores[3]) === 2 && outChol < 200) {
    outChol = Math.round(clampNum(randRange(206, 248), FIELD_BOUNDS.chol.min, FIELD_BOUNDS.chol.max));
  }
  if (getStatus(organScores[11]) === 2 && outAu < (male ? 7.0 : 6.0)) {
    outAu = Number(clampNum(randRange(male ? 7.2 : 6.2, male ? 8.9 : 7.8), FIELD_BOUNDS.au.min, FIELD_BOUNDS.au.max).toFixed(1));
  }
  if (getStatus(organScores[1]) === 2 && outSpo > 96) {
    outSpo = Math.round(randRange(93, 95));
  }
  if (getStatus(organScores[2]) === 2 && outHr < 88 && rng() > 0.4) {
    outHr = Math.round(randRange(92, 108));
  }

  return {
    ...draft,
    sys: outSys,
    dia: outDia,
    hr: outHr,
    spo: outSpo,
    sug: outSug,
    chol: outChol,
    au: outAu,
    organScores,
  };
}

export interface AdviceItem {
  text: string;
  urgent?: boolean;
}

const ORGAN_ATTENTION_TIPS: Record<string, string> = {
  brain: 'Perhatian Otak: Bila sering pusing, sulit fokus, atau kurang tidur, segera atur jam tidur 7–9 jam, kurangi stres/kafein sore, cukupi air putih, dan konsultasikan ke dokter bila keluhan menetap.',
  lungs: 'Perhatian Paru-paru: Hindari paparan asap rokok dan debu, lakukan latihan napas dalam 10 menit sehari, serta segera periksakan diri bila batuk berkepanjangan atau napas terasa pendek.',
  heart: 'Perhatian Jantung: Kurangi garam, makanan berlemak, dan rokok; istirahat cukup serta pantau tekanan darah dan nadi secara rutin. Segera periksa ke dokter bila muncul nyeri dada atau jantung berdebar.',
  liver: 'Perhatian Hati: Hentikan alkohol, batasi gorengan dan gula tinggi, hindari obat/suplemen tanpa anjuran medis, serta pertimbangkan pemeriksaan fungsi hati (SGOT/SGPT).',
  gallbladder: 'Perhatian Kantung Empedu: Hindari santan kental dan makanan berminyak berat, makan lebih teratur porsi sedang, perbanyak serat, dan konsultasikan ke dokter bila sering nyeri perut kanan atas.',
  spleen: 'Perhatian Limpa: Perkuat daya tahan tubuh dengan istirahat cukup, nutrisi tinggi protein & zat besi, sayuran hijau, serta kurangi kelelahan fisik berlebih.',
  stomach: 'Perhatian Lambung: Makan porsi kecil tapi teratur, hindari pedas, asam, gorengan, dan kopi saat perut kosong. Jangan langsung berbaring setelah makan dan periksakan bila perih atau mual berulang.',
  pancreas: 'Perhatian Pankreas: Ketatkan pembatasan gula, minuman manis, dan tepung olahan; perbanyak jalan kaki ringan setelah makan dan pertimbangkan cek gula darah puasa atau HbA1c.',
  kidneys: 'Perhatian Ginjal: Perhatikan kecukupan minum air putih, kurangi garam dan makanan instan/berpengawet, hindari obat anti nyeri sembarangan, serta cek kreatinin/urin bila perlu.',
  intestines: 'Perhatian Usus: Tingkatkan asupan serat (sayur, buah utuh, oat), cukupi air putih, batasi makanan pedas/berminyak/olahan, dan periksakan ke dokter bila sering kembung atau gangguan BAB.',
  bladder: 'Perhatian Kandung Kemih: Jangan menahan buang air kecil, cukupi cairan sepanjang hari, kurangi kafein dan minuman bersoda, serta periksa bila muncul nyeri atau sering berkemih.',
  joints: 'Perhatian Sendi & Tulang: Kurangi beban berlebih pada sendi, lakukan peregangan ringan, cukupi kalsium dan vitamin D, serta batasi makanan tinggi purin (jeroan, seafood, melinjo) bila sendi sering nyeri.',
};

export function calculateRecommendations(p: PatientData): AdviceItem[] {
  const s = Number(p.sys);
  const d = Number(p.dia);
  const hr = Number(p.hr);
  const o = Number(p.spo);
  const g = Number(p.sug);
  const c = Number(p.chol);
  const u = Number(p.au);
  const male = p.jk === 'L';
  const b = calculateBmi(p);
  const list: AdviceItem[] = [];

  // Urgent safety warning
  if (s >= 180 || d >= 110 || o < 92 || g < 70 || g >= 300) {
    list.push({
      urgent: true,
      text: 'Ada angka yang perlu segera diperiksa. Hubungi dokter atau IGD hari ini, terutama bila disertai nyeri dada, sesak, pusing berat, atau lemas.',
    });
  }

  // Tekanan Darah (Tensi)
  if (s >= 140 || d >= 90) {
    list.push({
      text: `Tensi tinggi (${s}/${d} mmHg): batasi garam (< 1 sdt/hari), hindari makanan instan/asin/kaleng, kelola stres, rutin jalan santai 30 menit/hari, dan pantau tensi pagi & sore sebelum berkonsultasi ke dokter.`,
    });
  } else if (s >= 120 || d >= 80) {
    list.push({
      text: `Tensi di atas acuan (${s}/${d} mmHg): kurangi natrium dan kopi berlebih, perbanyak buah/sayur kaya kalium (pisang, bayam, alpukat), tidur 7–8 jam, serta ukur ulang setelah istirahat 5 menit.`,
    });
  } else if (s < 90 || d < 60) {
    list.push({
      text: `Tensi rendah (${s}/${d} mmHg): cukupi minum air 2 liter/hari, makan porsi kecil tapi teratur, hindari berdiri mendadak dari posisi tidur/duduk, dan periksakan bila sering pusing.`,
    });
  } else {
    list.push({
      text: `Tensi dalam rentang baik (${s}/${d} mmHg): pertahankan pola makan rendah garam, aktivitas fisik rutin, dan istirahat cukup.`,
    });
  }

  // Gula Darah
  if (g >= 126) {
    list.push({
      text: `Gula darah tinggi (${g} mg/dL): hindari minuman manis, gula pasir, roti putih, dan porsi nasi berlebihan; pilih karbohidrat berserat (oat, beras merah, sayur). Biasakan jalan kaki 15–30 menit setelah makan dan cek GDP/HbA1c di laboratorium.`,
    });
  } else if (g >= 100) {
    list.push({
      text: `Gula darah di atas acuan puasa (${g} mg/dL): kurangi minuman kemasan dan camilan manis, perbanyak sayuran hijau serta buah utuh (bukan jus manis), lalu pantau ulang secara berkala.`,
    });
  } else if (g >= 70) {
    list.push({
      text: `Gula darah dalam batas baik (${g} mg/dL): jaga pola makan seimbang dan batasi tambahan gula harian agar tetap stabil.`,
    });
  }

  // Kolesterol Total
  if (c >= 240) {
    list.push({
      text: `Kolesterol tinggi (${c} mg/dL): hindari gorengan, santan kental, kulit ayam, lemak daging, dan makanan cepat saji. Perbanyak oat, ikan, kacang-kacangan, sayur, buah, serta cek profil lipid lengkap (LDL, HDL, trigliserida) ke dokter.`,
    });
  } else if (c >= 200) {
    list.push({
      text: `Kolesterol batas tinggi (${c} mg/dL): kurangi makanan berminyak dan kuning telur berlebih, tingkatkan asupan serat larut, olahraga rutin 150 menit/minggu, dan lakukan cek ulang 3 bulan kemudian.`,
    });
  } else {
    list.push({
      text: `Kolesterol dalam batas baik (${c} mg/dL): tetap pilih cara masak kukus, rebus, atau panggang serta konsumsi lemak sehat secukupnya.`,
    });
  }

  // Asam Urat
  const auHigh = male ? 7.0 : 6.0;
  const auBorder = male ? 6.0 : 5.2;
  if (u > auHigh) {
    list.push({
      text: `Asam urat tinggi (${u} mg/dL): hindari jeroan (hati, ampela, babat), sarden, kerang, udang, kaldu pekat, emping/melinjo, serta minuman manis/alkohol. Perbanyak air putih 2–2,5 liter/hari dan konsumsi buah sumber vitamin C alami.`,
    });
  } else if (u > auBorder) {
    list.push({
      text: `Asam urat perlu dipantau (${u} mg/dL): batasi lauk tinggi purin, kurangi minuman berpemanis fruktosa, jaga berat badan ideal, dan cukupi minum air putih setiap hari.`,
    });
  } else {
    list.push({
      text: `Asam urat dalam batas baik (${u} mg/dL): pertahankan hidrasi yang cukup dan batasi konsumsi jeroan maupun minuman manis.`,
    });
  }

  // IMT, SpO2, Nadi
  if (b >= 25) {
    list.push({ text: `IMT di atas normal (${b.toFixed(1)}): atur porsi makan, perbanyak sayur dan protein tanpa lemak, serta aktif bergerak minimal 150 menit per minggu.` });
  } else if (b < 18.5) {
    list.push({ text: `IMT di bawah normal (${b.toFixed(1)}): tingkatkan asupan kalori bergizi (protein, lemak sehat, karbohidrat kompleks) dan konsultasikan ke ahli gizi.` });
  }
  if (o >= 92 && o < 95) {
    list.push({ text: `SpO2 agak rendah (${o}%): istirahat, latih napas dalam, ukur ulang, dan periksakan bila tetap rendah atau disertai sesak.` });
  }
  if (hr > 100 || hr < 50) {
    list.push({ text: `Nadi di luar kisaran umum (${hr} bpm): ukur ulang saat tubuh tenang, kurangi kafein/stres, dan konsultasikan ke dokter bila keluhan berulang.` });
  }

  // Tailored organ-specific recommendations for organs in Perhatian (< 60)
  const scores = getEffectiveScores(p);
  const perhatianOrgans = ORGANS_SCAN_ORDER.filter((oItem) => getStatus(scores[oItem.scoreIndex] ?? 0) === 2)
    .sort((a, z) => (scores[a.scoreIndex] ?? 0) - (scores[z.scoreIndex] ?? 0));

  for (const organ of perhatianOrgans.slice(0, 5)) {
    const text = ORGAN_ATTENTION_TIPS[organ.key];
    if (text) list.push({ text });
  }

  list.push({ text: 'Untuk kepastian medis, lakukan pemeriksaan dan konsultasi langsung di fasilitas kesehatan.' });
  return list;
}

export interface BodyEstimateRow {
  label: string;
  value: string;
}

export function calculateBodyEstimates(p: PatientData): BodyEstimateRow[] {
  const male = p.jk === 'L';
  const b = calculateBmi(p);
  const hSq = (p.h / 100) ** 2;
  const kategori =
    p.age < 18
      ? 'Perlu kurva anak'
      : b < 18.5
      ? 'Kurang'
      : b < 25
      ? 'Normal'
      : b < 30
      ? 'Berlebih'
      : 'Obesitas';

  const rows: BodyEstimateRow[] = [
    { label: 'IMT', value: `${b.toFixed(1)} kg/m²` },
    { label: 'Kategori IMT', value: kategori },
    { label: 'Berat ideal', value: `${Math.round(18.5 * hSq)}–${Math.round(24.9 * hSq)} kg` },
  ];

  if (p.age >= 18) {
    const bmr = Math.round(10 * p.w + 6.25 * p.h - 5 * p.age + (male ? 5 : -161));
    const fat = Math.max(3, 1.2 * b + 0.23 * p.age - (male ? 10.8 : 0) - 5.4);
    rows.push(
      { label: 'Energi basal', value: `${bmr} kkal/hr` },
      { label: 'Lemak tubuh', value: `${fat.toFixed(1)}%` },
      { label: 'Nadi maks.', value: `${220 - p.age} bpm` },
    );
  }
  return rows;
}

const HISTORY_KEY = 'bs_qrma_history_v2';
const LEGACY_KEY = 'bs';

export function loadHistory(): HistoryRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) {
        return parsed.map((item: { n?: string; s?: number; t?: number }, i: number) => ({
          id: `legacy-${i}-${item.t ?? Date.now()}`,
          name: item.n ?? 'Pasien',
          jk: 'L' as Gender,
          age: 30,
          h: 170,
          w: 65,
          kel: '',
          sys: 118,
          dia: 78,
          hr: 72,
          spo: 98,
          sug: 95,
          chol: 178,
          au: 5.5,
          score: Number(item.s ?? 80),
          timestamp: Number(item.t ?? Date.now()),
        }));
      }
    }
  } catch {
    return [];
  }
  return [];
}

export function persistHistory(records: HistoryRecord[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function getOrganAssetUrl(key: string): string {
  return `/assets/organs/${key}.webp`;
}

export function formatNumberID(val: number, decimals = 1): string {
  return val.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}
