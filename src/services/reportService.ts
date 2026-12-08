import { getTodayDateStr } from '../data/seedData';
import type { PatientReport, ReportCategory } from '../types/clinic';
import { generateId, STORAGE_PREFIX } from './storage';

const DB_NAME = 'shifa_clinic_reports_db';
const DB_VERSION = 1;
const STORE_NAME = 'reports';
const SEEDED_FLAG = STORAGE_PREFIX + 'reports_seeded';

interface StoredReportRecord extends PatientReport {
  blob: Blob;
}

export interface UploadReportInput {
  patientId: string;
  title: string;
  category: ReportCategory;
  reportDate: string;
  notes: string;
  uploadedBy: string;
  file: File;
}

function openReportsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('patientId', 'patientId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function stripBlob(record: StoredReportRecord): PatientReport {
  const { blob: _blob, ...meta } = record;
  return meta;
}

function buildSampleMriSvg(): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <rect width="800" height="800" fill="#090d11"/>
  <defs>
    <radialGradient id="skull" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#3c4652"/>
      <stop offset="68%" stop-color="#28313b"/>
      <stop offset="88%" stop-color="#7c8b99"/>
      <stop offset="94%" stop-color="#141a21"/>
      <stop offset="100%" stop-color="#090d11"/>
    </radialGradient>
    <radialGradient id="brain" cx="50%" cy="48%" r="48%">
      <stop offset="0%" stop-color="#b8c4d0"/>
      <stop offset="55%" stop-color="#7e8d9c"/>
      <stop offset="85%" stop-color="#4e5b68"/>
      <stop offset="100%" stop-color="#242c35"/>
    </radialGradient>
  </defs>
  <ellipse cx="400" cy="405" rx="255" ry="295" fill="url(#skull)"/>
  <ellipse cx="400" cy="405" rx="215" ry="255" fill="url(#brain)"/>
  <!-- Midline falx -->
  <line x1="400" y1="158" x2="400" y2="652" stroke="#182028" stroke-width="4"/>
  <!-- Lateral ventricles -->
  <path d="M392 315 C360 325, 345 380, 368 445 C380 465, 392 450, 394 415 Z" fill="#10171f"/>
  <path d="M408 315 C440 325, 455 380, 432 445 C420 465, 408 450, 406 415 Z" fill="#10171f"/>
  <!-- Cortical sulci hints -->
  <path d="M240 310 Q285 330 270 375 M560 310 Q515 330 530 375 M255 470 Q300 455 315 510 M545 470 Q500 455 485 510" stroke="#2c3742" stroke-width="5" fill="none" stroke-linecap="round"/>
  <!-- Radiology HUD overlays -->
  <g fill="#9fb3c4" font-family="monospace" font-size="16">
    <text x="24" y="34">SHIFA CLINIC • DIAGNOSTIC IMAGING (SAMPLE)</text>
    <text x="24" y="58">PATIENT: MEENAKSHI SUNDARAM (OP-1001)</text>
    <text x="24" y="82">MODALITY: MRI BRAIN • T2W AXIAL</text>
    <text x="640" y="34">SLICE: 12/24</text>
    <text x="640" y="58">THK: 5.0 mm</text>
    <text x="640" y="82">TR: 4200 TE: 98</text>
    <text x="24" y="768">IMPRESSION: Normal cerebral parenchyma. No acute infarct or hemorrhage.</text>
    <text x="392" y="135" fill="#d0dde8">A</text>
    <text x="392" y="700" fill="#d0dde8">P</text>
    <text x="115" y="410" fill="#d0dde8">R</text>
    <text x="675" y="410" fill="#d0dde8">L</text>
  </g>
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

function buildSampleLabReportSvg(): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="980" viewBox="0 0 820 980">
  <rect width="820" height="980" fill="#ffffff"/>
  <rect x="0" y="0" width="820" height="104" fill="#026e78"/>
  <g fill="#ffffff" font-family="sans-serif">
    <text x="36" y="48" font-size="26" font-weight="700">SHIFA DIAGNOSTICS — LAB REPORT (SAMPLE)</text>
    <text x="36" y="78" font-size="14" opacity="0.9">Biochemistry &amp; Metabolic Panel</text>
  </g>
  <g fill="#0f2933" font-family="sans-serif" font-size="15">
    <text x="36" y="144"><tspan font-weight="700">Patient:</tspan> Meenakshi Sundaram (OP-1001)</text>
    <text x="36" y="170"><tspan font-weight="700">Age / Sex:</tspan> 54 yrs / Female</text>
    <text x="480" y="144"><tspan font-weight="700">Ref. By:</tspan> Dr. Akka</text>
    <text x="480" y="170"><tspan font-weight="700">Sample Type:</tspan> Venous Blood</text>
  </g>
  <line x1="36" y1="196" x2="784" y2="196" stroke="#dce6e8" stroke-width="2"/>
  <rect x="36" y="216" width="748" height="40" fill="#eff6f7"/>
  <g fill="#01565e" font-family="sans-serif" font-size="14" font-weight="700">
    <text x="52" y="241">INVESTIGATION</text>
    <text x="380" y="241">RESULT</text>
    <text x="500" y="241">UNITS</text>
    <text x="610" y="241">REFERENCE RANGE</text>
  </g>
  <g fill="#0f2933" font-family="sans-serif" font-size="15">
    <text x="52" y="294">Fasting Blood Sugar (FBS)</text>
    <text x="380" y="294" font-weight="700" fill="#b45309">124</text>
    <text x="500" y="294">mg/dL</text>
    <text x="610" y="294">70 – 100</text>
    <line x1="36" y1="314" x2="784" y2="314" stroke="#edf2f4"/>

    <text x="52" y="354">Post-Prandial Blood Sugar (PPBS)</text>
    <text x="380" y="354" font-weight="700" fill="#b45309">168</text>
    <text x="500" y="354">mg/dL</text>
    <text x="610" y="354">&lt; 140</text>
    <line x1="36" y1="374" x2="784" y2="374" stroke="#edf2f4"/>

    <text x="52" y="414">Glycated Hemoglobin (HbA1c)</text>
    <text x="380" y="414" font-weight="700" fill="#b45309">6.9</text>
    <text x="500" y="414">%</text>
    <text x="610" y="414">4.0 – 5.6 (Target &lt; 7.0)</text>
    <line x1="36" y1="434" x2="784" y2="434" stroke="#edf2f4"/>

    <text x="52" y="474">Total Cholesterol</text>
    <text x="380" y="474" font-weight="700" fill="#047857">192</text>
    <text x="500" y="474">mg/dL</text>
    <text x="610" y="474">&lt; 200</text>
    <line x1="36" y1="494" x2="784" y2="494" stroke="#edf2f4"/>

    <text x="52" y="534">Serum Creatinine</text>
    <text x="380" y="534" font-weight="700" fill="#047857">0.86</text>
    <text x="500" y="534">mg/dL</text>
    <text x="610" y="534">0.6 – 1.1</text>
    <line x1="36" y1="554" x2="784" y2="554" stroke="#edf2f4"/>
  </g>
  <rect x="36" y="596" width="748" height="90" rx="8" fill="#f3f7f8" stroke="#dce6e8"/>
  <text x="56" y="628" font-family="sans-serif" font-size="14" font-weight="700" fill="#01565e">CLINICAL REMARKS</text>
  <text x="56" y="656" font-family="sans-serif" font-size="14" fill="#4a6570">Glycemic control borderline; continue oral hypoglycemic therapy &amp; review with physician.</text>
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

function buildSampleXraySvg(): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <rect width="800" height="800" fill="#0a0e13"/>
  <!-- Femur shaft & condyles -->
  <path d="M350 90 L450 90 L465 320 C485 360, 470 395, 435 395 L410 385 L390 385 L365 395 C330 395, 315 360, 335 320 Z" fill="#8998a8" opacity="0.85"/>
  <!-- Tibial plateau & shaft -->
  <path d="M325 430 C325 415, 475 415, 475 430 L452 490 L442 710 L358 710 L348 490 Z" fill="#7c8b9b" opacity="0.85"/>
  <!-- Fibula -->
  <path d="M472 455 C488 455, 496 475, 492 495 L482 710 L460 710 L466 490 Z" fill="#6b7a8a" opacity="0.75"/>
  <!-- Patella overlay -->
  <ellipse cx="400" cy="345" rx="44" ry="52" fill="#b4c2d0" opacity="0.45"/>
  <!-- Joint space annotation -->
  <line x1="280" y1="408" x2="520" y2="408" stroke="#38bdf8" stroke-width="1.5" stroke-dasharray="6 4"/>
  <g fill="#9fb3c4" font-family="monospace" font-size="16">
    <text x="24" y="34">SHIFA CLINIC • DIGITAL X-RAY (SAMPLE)</text>
    <text x="24" y="58">PATIENT: SURESH BABU (OP-1004)</text>
    <text x="24" y="82">VIEW: RIGHT KNEE — AP STANDING</text>
    <text x="24" y="768">IMPRESSION: Mild medial joint space narrowing consistent with early OA.</text>
  </g>
</svg>`;
  return new Blob([svg], { type: 'image/svg+xml' });
}

async function ensureSeedReports(db: IDBDatabase): Promise<void> {
  if (localStorage.getItem(SEEDED_FLAG) === '1') return;

  const today = getTodayDateStr();
  const mriBlob = buildSampleMriSvg();
  const labBlob = buildSampleLabReportSvg();
  const xrayBlob = buildSampleXraySvg();

  const seeds: StoredReportRecord[] = [
    {
      id: 'rep-seed-1',
      patientId: 'pat-1',
      title: 'Brain MRI — Axial T2W (Sample)',
      category: 'MRI',
      reportDate: today,
      fileName: 'brain_mri_axial_op1001.svg',
      mimeType: 'image/svg+xml',
      fileSize: mriBlob.size,
      notes: 'Normal cerebral parenchyma. No acute infarct or hemorrhage.',
      uploadedBy: 'Dr. Akka',
      uploadedAt: new Date().toISOString(),
      blob: mriBlob,
    },
    {
      id: 'rep-seed-2',
      patientId: 'pat-1',
      title: 'FBS, PPBS & HbA1c Lab Report (Sample)',
      category: 'Lab Report',
      reportDate: today,
      fileName: 'lab_panel_op1001.svg',
      mimeType: 'image/svg+xml',
      fileSize: labBlob.size,
      notes: 'FBS 124 mg/dL, PPBS 168 mg/dL, HbA1c 6.9%.',
      uploadedBy: 'Front Desk',
      uploadedAt: new Date().toISOString(),
      blob: labBlob,
    },
    {
      id: 'rep-seed-3',
      patientId: 'pat-4',
      title: 'Right Knee X-Ray — AP View (Sample)',
      category: 'CT / X-Ray',
      reportDate: today,
      fileName: 'knee_xray_ap_op1004.svg',
      mimeType: 'image/svg+xml',
      fileSize: xrayBlob.size,
      notes: 'Mild medial joint space narrowing consistent with early osteoarthritis.',
      uploadedBy: 'Dr. Akka',
      uploadedAt: new Date().toISOString(),
      blob: xrayBlob,
    },
  ];

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const rec of seeds) {
      store.put(rec);
    }
    tx.oncomplete = () => {
      localStorage.setItem(SEEDED_FLAG, '1');
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function listPatientReports(
  patientId: string
): Promise<PatientReport[]> {
  const db = await openReportsDb();
  await ensureSeedReports(db);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const index = tx.objectStore(STORE_NAME).index('patientId');
    const req = index.getAll(patientId);
    req.onsuccess = () => {
      const rows = (req.result as StoredReportRecord[])
        .map(stripBlob)
        .sort((a, b) => {
          const dateCmp = b.reportDate.localeCompare(a.reportDate);
          if (dateCmp !== 0) return dateCmp;
          return b.uploadedAt.localeCompare(a.uploadedAt);
        });
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function uploadPatientReport(
  input: UploadReportInput
): Promise<PatientReport> {
  const db = await openReportsDb();
  const record: StoredReportRecord = {
    id: generateId('rep'),
    patientId: input.patientId,
    title: input.title.trim() || input.file.name,
    category: input.category,
    reportDate: input.reportDate,
    fileName: input.file.name,
    mimeType: input.file.type || 'application/octet-stream',
    fileSize: input.file.size,
    notes: input.notes.trim(),
    uploadedBy: input.uploadedBy,
    uploadedAt: new Date().toISOString(),
    blob: input.file,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve(stripBlob(record));
    tx.onerror = () => reject(tx.error);
  });
}

export async function getReportBlobUrl(reportId: string): Promise<string | null> {
  const db = await openReportsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(reportId);
    req.onsuccess = () => {
      const record = req.result as StoredReportRecord | undefined;
      if (!record?.blob) {
        resolve(null);
        return;
      }
      resolve(URL.createObjectURL(record.blob));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deletePatientReport(reportId: string): Promise<void> {
  const db = await openReportsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(reportId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
