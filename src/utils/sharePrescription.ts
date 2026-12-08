import type { Patient, Visit } from '../types/clinic';

export function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDisplayTime(timeStr?: string): string {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export interface SharePrescriptionOptions {
  includeClinicalNotes?: boolean;
}

/**
 * Builds the patient-facing prescription text.
 * By default includes ONLY Prescription items, Review Date, and Investigations at Review.
 * Clinical Notes & Vitals are added ONLY if includeClinicalNotes is explicitly true.
 */
export function formatPrescriptionText(
  patient: Patient,
  visit: Visit,
  options: SharePrescriptionOptions = {}
): string {
  const { includeClinicalNotes = false } = options;
  const { items, reviewDate, reviewInvestigations } = visit.prescription;

  const lines: string[] = [
    'SHIFA CLINIC — KARICODE, KOLLAM - 5',
    '──────────────────────────',
    `Date: ${formatDisplayDate(visit.visitDate)}`,
    `Patient: ${patient.name} (${patient.opNumber})`,
    `Age / Sex: ${patient.age} yrs / ${patient.sex}`,
    `Doctor: ${visit.doctorName}`,
  ];

  if (includeClinicalNotes) {
    const v = visit.vitals;
    const n = visit.clinicalNotes;
    const vitalParts = [
      v.bp ? `BP: ${v.bp} mmHg` : '',
      v.pulse ? `Pulse: ${v.pulse} bpm` : '',
      v.temperature ? `Temp: ${v.temperature}°F` : '',
      v.spo2 ? `SpO2: ${v.spo2}%` : '',
      v.weight ? `Wt: ${v.weight} kg` : '',
      v.height ? `Ht: ${v.height} cm` : '',
      v.bmi ? `BMI: ${v.bmi}` : '',
    ].filter(Boolean);

    lines.push('', 'Clinical Summary:');
    if (vitalParts.length > 0) lines.push(`  Vitals: ${vitalParts.join(' | ')}`);
    if (n.comorbidities?.trim()) lines.push(`  Comorbidities: ${n.comorbidities.trim()}`);
    if (n.complaints.trim()) lines.push(`  Complaints: ${n.complaints.trim()}`);
    if (n.examinationFindings?.trim()) {
      lines.push(`  Examination: ${n.examinationFindings.trim()}`);
    }
    if (n.outsideInvestigations?.trim()) {
      lines.push(`  Investigations (Outside): ${n.outsideInvestigations.trim()}`);
    }
    if (n.diagnoses.length > 0) {
      lines.push(`  Diagnosis: ${n.diagnoses.join(', ')}`);
    }
    if (n.plan.trim()) lines.push(`  Plan: ${n.plan.trim()}`);
  }

  lines.push('', 'Rx (Medicines):');

  if (items.length === 0) {
    lines.push('  (No medicines prescribed)');
  } else {
    items.forEach((item, idx) => {
      const doseText = item.doseValue
        ? `${item.doseValue} ${item.doseUnit || 'mg'}`
        : '';
      const durText = item.days
        ? `${item.days} ${item.durationUnit || 'days'}`
        : '';
      const brandLine = `${idx + 1}. ${item.drugName}${item.genericName ? ` (${item.genericName})` : ''}`;
      const details = [
        doseText,
        item.dosage,
        durText,
        item.quantity ? `Qty: ${item.quantity}` : '',
        item.remarks ? `(${item.remarks})` : '',
      ].filter(Boolean);
      lines.push(`  ${brandLine}${details.length ? ' — ' + details.join(' | ') : ''}`);
    });
  }

  lines.push('');
  lines.push(`Review Date: ${reviewDate ? formatDisplayDate(reviewDate) : 'As advised'}`);

  if (reviewInvestigations.trim()) {
    lines.push(`Investigations at Review: ${reviewInvestigations.trim()}`);
  }

  lines.push('');
  lines.push('— SHIFA CLINIC');
  lines.push('Near Ziyarathumoodu Jumma Masjid, Karicode, Kollam - 5');
  lines.push('For appointments: Ph: 9292334800');
  return lines.join('\n');
}

export function buildWhatsAppUrl(
  patient: Patient,
  visit: Visit,
  options: SharePrescriptionOptions = {}
): string {
  const digits = patient.phone.replace(/\D/g, '');
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(formatPrescriptionText(patient, visit, options));
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function buildEmailUrl(
  patient: Patient,
  visit: Visit,
  options: SharePrescriptionOptions = {}
): string {
  const subject = encodeURIComponent(
    `SHIFA CLINIC Prescription — ${patient.name} (${patient.opNumber}) — ${formatDisplayDate(visit.visitDate)}`
  );
  const body = encodeURIComponent(formatPrescriptionText(patient, visit, options));
  return `mailto:?subject=${subject}&body=${body}`;
}

export function buildReminderWhatsAppUrl(params: {
  patient: Patient;
  date: string;
  time?: string;
  doctorName?: string;
  investigations?: string;
  isReview: boolean;
}): string {
  const { patient, date, time, doctorName, investigations, isReview } = params;
  const digits = patient.phone.replace(/\D/g, '');
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;

  const lines = [
    `Hello ${patient.name},`,
    '',
    isReview
      ? `This is a friendly reminder from SHIFA CLINIC for your scheduled review visit on ${formatDisplayDate(date)}.`
      : `This is a friendly reminder from SHIFA CLINIC for your appointment on ${formatDisplayDate(date)}${time ? ` at ${time}` : ''}.`,
  ];

  if (doctorName) {
    lines.push(`Doctor: ${doctorName}`);
  }
  if (investigations?.trim()) {
    lines.push(`Please bring your investigations: ${investigations.trim()}`);
  }
  lines.push('', '— SHIFA CLINIC');

  const text = encodeURIComponent(lines.join('\n'));
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
