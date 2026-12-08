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

/**
 * Builds the patient-facing prescription text.
 * Intentionally includes ONLY Prescription items, Review Date, and Investigations at Review
 * (plus clinic header and basic patient identifiers). Vitals & clinical notes are excluded.
 */
export function formatPrescriptionText(patient: Patient, visit: Visit): string {
  const { items, reviewDate, reviewInvestigations } = visit.prescription;
  const lines: string[] = [
    'SHIFA CLINIC — PRESCRIPTION',
    '──────────────────────────',
    `Date: ${formatDisplayDate(visit.visitDate)}`,
    `Patient: ${patient.name} (${patient.opNumber})`,
    `Age / Sex: ${patient.age} yrs / ${patient.sex}`,
    `Doctor: ${visit.doctorName}`,
    '',
    'Rx (Medicines):',
  ];

  if (items.length === 0) {
    lines.push('  (No medicines prescribed)');
  } else {
    items.forEach((item, idx) => {
      const parts = [
        `${idx + 1}. ${item.drugName}`,
        item.dosage ? `Dosage: ${item.dosage}` : '',
        item.days ? `${item.days} days` : '',
        item.quantity ? `Qty: ${item.quantity}` : '',
        item.remarks ? `(${item.remarks})` : '',
      ].filter(Boolean);
      lines.push(`  ${parts.join(' | ')}`);
    });
  }

  lines.push('');
  lines.push(`Review Date: ${reviewDate ? formatDisplayDate(reviewDate) : 'As advised'}`);

  if (reviewInvestigations.trim()) {
    lines.push(`Investigations at Review: ${reviewInvestigations.trim()}`);
  }

  lines.push('');
  lines.push('— SHIFA CLINIC');
  return lines.join('\n');
}

export function buildWhatsAppUrl(patient: Patient, visit: Visit): string {
  const digits = patient.phone.replace(/\D/g, '');
  // Default to India country code (+91) if 10-digit local number
  const normalizedPhone = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(formatPrescriptionText(patient, visit));
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}

export function buildEmailUrl(patient: Patient, visit: Visit): string {
  const subject = encodeURIComponent(
    `SHIFA CLINIC Prescription — ${patient.name} (${patient.opNumber}) — ${formatDisplayDate(visit.visitDate)}`
  );
  const body = encodeURIComponent(formatPrescriptionText(patient, visit));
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
