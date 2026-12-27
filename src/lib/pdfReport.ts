import { jsPDF } from 'jspdf';
import {
  ORGANS_REPORT_ORDER,
  PatientData,
  STATUS_LABELS,
  StatusLevel,
  calculateBmi,
  calculateRecommendations,
  getStatus,
} from './healthModel';
import { buildReceipt58mmLines } from './thermalPrinter58';
import { getAndroidBridge } from './androidBridge';

function safeText(text: string): string {
  return String(text ?? '')
    .replace(/·/g, '|')
    .replace(/[–—]/g, '-')
    .replace(/²/g, '2')
    .replace(/₂/g, '2')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/µ/g, 'u')
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim();
}

function makeFileSlug(name: string): string {
  const cleaned = safeText(name || 'Pasien')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || 'Pasien';
}

function dateStampFile(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}${m}${day}-${hh}${mm}`;
}

function statusRgb(status: StatusLevel): [number, number, number] {
  if (status === 0) return [16, 185, 129]; // emerald-500
  if (status === 1) return [245, 158, 11]; // amber-500
  return [239, 68, 68]; // rose-500
}

function docToBase64(doc: jsPDF): string {
  const dataUri = doc.output('datauristring');
  const idx = dataUri.indexOf(',');
  return idx >= 0 ? dataUri.slice(idx + 1) : dataUri;
}

function triggerDownload(doc: jsPDF, filename: string): void {
  const bridge = getAndroidBridge();
  if (bridge?.saveBase64File) {
    const ok = bridge.saveBase64File(filename, 'application/pdf', docToBase64(doc));
    if (ok) return;
  }
  try {
    doc.save(filename);
  } catch {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

export function saveReportPdfA4(
  patient: PatientData,
  scores: number[],
  overall: number
): string {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 14;
  const contentW = pageW - margin * 2;

  const dateStr = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Top Header Banner
  doc.setFillColor(7, 24, 44);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(6, 182, 212);
  doc.rect(0, 28, pageW, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('PT. Victoria Duta Expansi', margin, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(186, 230, 253);
  doc.text('Laporan Pemeriksaan Quantum Analyzer', margin, 18);

  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Tanggal: ${safeText(dateStr)}`, pageW - margin, 11.5, { align: 'right' });
  doc.text('Operator/Pemeriksa: A. Istiawan', pageW - margin, 18, { align: 'right' });

  let y = 36;

  // Patient Identity Card
  const bmi = calculateBmi(patient);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, 24, 2, 2, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Identitas Pasien', margin + 4, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const col1 = margin + 4;
  const col2 = margin + 68;
  const col3 = margin + 122;

  doc.text(`Nama: ${safeText(patient.name || '-')}`, col1, y + 12);
  doc.text(`Usia: ${patient.age} tahun`, col2, y + 12);
  doc.text(`Jenis Kelamin: ${patient.jk === 'L' ? 'Laki-laki' : 'Perempuan'}`, col3, y + 12);

  doc.text(`Tinggi/Berat: ${patient.h} cm / ${patient.w} kg`, col1, y + 18);
  doc.text(`IMT: ${bmi.toFixed(1)} kg/m2`, col2, y + 18);
  const kelLines = doc.splitTextToSize(`Keluhan: ${safeText(patient.kel.trim() || '-')}`, 60);
  doc.text(kelLines[0] || 'Keluhan: -', col3, y + 18);

  y += 30;

  // Overall Health Index Strip
  const overallStatus = getStatus(overall);
  const [or, og, ob] = statusRgb(overallStatus);
  const optCount = scores.filter((s) => getStatus(s) === 0).length;
  const sedCount = scores.filter((s) => getStatus(s) === 1).length;
  const perCount = scores.filter((s) => getStatus(s) === 2).length;

  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, 18, 2, 2, 'FD');

  doc.setTextColor(71, 85, 105);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('INDEKS KESEHATAN', margin + 4, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(or, og, ob);
  doc.text(`${overall}/100`, margin + 4, y + 14);
  doc.setFontSize(10.5);
  doc.text(STATUS_LABELS[overallStatus], margin + 28, y + 14);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(16, 185, 129);
  doc.text(`Optimal: ${optCount}`, margin + 96, y + 11);
  doc.setTextColor(217, 119, 6);
  doc.text(`Sedang: ${sedCount}`, margin + 125, y + 11);
  doc.setTextColor(220, 38, 38);
  doc.text(`Perhatian: ${perCount}`, margin + 152, y + 11);

  y += 24;

  // Primary Vitals (2 rows x 3 cols)
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Parameter Pemeriksaan Utama', margin, y + 4);
  y += 7;

  const vitals = [
    { label: 'Tekanan Darah', value: `${patient.sys}/${patient.dia} mmHg`, ref: 'Rujukan < 120/80' },
    { label: 'Gula Darah Puasa', value: `${patient.sug} mg/dL`, ref: 'Rujukan 70-99' },
    { label: 'Kolesterol Total', value: `${patient.chol} mg/dL`, ref: 'Rujukan < 200' },
    { label: 'Asam Urat', value: `${patient.au} mg/dL`, ref: 'Rujukan 2,5-7,0' },
    { label: 'Oksigen Darah (SpO2)', value: `${patient.spo}%`, ref: 'Rujukan 95-100%' },
    { label: 'Frekuensi Nadi', value: `${patient.hr} bpm`, ref: 'Rujukan 60-100' },
  ];

  const boxGap = 3;
  const boxW = (contentW - boxGap * 2) / 3;
  const boxH = 16;

  vitals.forEach((v, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const bx = margin + col * (boxW + boxGap);
    const by = y + row * (boxH + boxGap);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(bx, by, boxW, boxH, 1.5, 1.5, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(v.label, bx + 3, by + 5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(v.value, bx + 3, by + 10.6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(v.ref, bx + 3, by + 14.2);
  });

  y += boxH * 2 + boxGap + 8;

  // 12 Organ Results Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Hasil Pemeriksaan 12 Organ', margin, y + 3.5);
  y += 6.5;

  // Table Header
  doc.setFillColor(15, 23, 42);
  doc.rect(margin, y, contentW, 6.8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('Organ', margin + 2.5, y + 4.6);
  doc.text('Sistem', margin + 40, y + 4.6);
  doc.text('Indikator', margin + 84, y + 4.6);
  doc.text('Skor', margin + 128, y + 4.6);
  doc.text('Status', margin + 150, y + 4.6);
  y += 6.8;

  ORGANS_REPORT_ORDER.forEach((organ, idx) => {
    const score = scores[organ.scoreIndex] ?? 0;
    const status = getStatus(score);
    const [r, g, b] = statusRgb(status);

    const rowH = 9.2;
    if (y + rowH > pageH - 22) {
      doc.addPage();
      y = 16;
    }

    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(margin, y, contentW, rowH, 'FD');

    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.4);
    doc.text(safeText(organ.name), margin + 2.5, y + 5.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(71, 85, 105);
    doc.text(safeText(organ.system), margin + 40, y + 5.8);

    // Status progress bar
    const barX = margin + 84;
    const barY = y + 3.2;
    const barW = 38;
    const barH = 2.8;
    doc.setFillColor(226, 232, 240);
    doc.roundedRect(barX, barY, barW, barH, 1, 1, 'F');
    doc.setFillColor(r, g, b);
    doc.roundedRect(barX, barY, Math.max(2, (score / 100) * barW), barH, 1, 1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(`${score}/100`, margin + 128, y + 5.8);

    doc.setTextColor(r, g, b);
    doc.text(STATUS_LABELS[status], margin + 150, y + 5.8);

    y += rowH;
  });

  y += 6;

  // Recommendations Box
  const advice = calculateRecommendations(patient);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  const lineH = 3.9;
  const adviceLines: string[] = advice.flatMap((a) =>
    doc.splitTextToSize(`- ${safeText(a.text)}`, contentW - 8) as string[]
  );
  const adviceH = 10 + adviceLines.length * lineH;

  if (y + Math.min(adviceH, 80) > pageH - 22) {
    doc.addPage();
    y = 16;
  }

  let boxStartY = y;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Saran Kesehatan Umum', margin + 4, y + 5.8);
  doc.setDrawColor(203, 213, 225);
  y += 10;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);

  for (const line of adviceLines) {
    if (y + lineH > pageH - 20) {
      doc.rect(margin, boxStartY, contentW, y - boxStartY + 2, 'S');
      doc.addPage();
      y = 16;
      boxStartY = y;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text('Saran Kesehatan Umum (lanjutan)', margin + 4, y + 5.5);
      y += 9.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(51, 65, 85);
    }
    doc.text(line, margin + 4, y);
    y += lineH;
  }
  doc.setDrawColor(203, 213, 225);
  doc.rect(margin, boxStartY, contentW, y - boxStartY + 2, 'S');

  // Footer
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, pageH - 14, pageW - margin, pageH - 14);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Info kesehatan umum, bukan pengganti diagnosis dokter.', margin, pageH - 9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Operator/Pemeriksa: A. Istiawan', pageW - margin, pageH - 9, { align: 'right' });

  const filename = `Laporan-Quantum-${makeFileSlug(patient.name)}-${dateStampFile()}.pdf`;
  triggerDownload(doc, filename);
  return filename;
}

function buildReceipt58mmDoc(patient: PatientData, scores: number[]): { doc: jsPDF; filename: string } {
  const lines = buildReceipt58mmLines(patient, scores);
  const lineHeight = 3.6;
  const topPad = 6;
  const bottomPad = 8;
  const totalH = Math.max(85, topPad + bottomPad + lines.length * lineHeight);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [58, totalH] });
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.1);
  doc.setTextColor(15, 23, 42);

  let y = topPad;
  for (const row of lines) {
    doc.setFont('courier', row.bold ? 'bold' : 'normal');
    if (row.align === 'center') {
      doc.text(row.text, 29, y, { align: 'center' });
    } else {
      doc.text(row.text, 3, y);
    }
    y += lineHeight;
  }

  const filename = `Struk-58mm-${makeFileSlug(patient.name)}-${dateStampFile()}.pdf`;
  return { doc, filename };
}

export function saveReceipt58mmPdf(patient: PatientData, scores: number[]): string {
  const { doc, filename } = buildReceipt58mmDoc(patient, scores);
  triggerDownload(doc, filename);
  return filename;
}

export function shareReceipt58mmPdf(patient: PatientData, scores: number[]): string {
  const { doc, filename } = buildReceipt58mmDoc(patient, scores);
  const bridge = getAndroidBridge();
  if (bridge?.shareBase64Pdf) {
    const ok = bridge.shareBase64Pdf(filename, docToBase64(doc));
    if (ok) return filename;
  }
  triggerDownload(doc, filename);
  return filename;
}
