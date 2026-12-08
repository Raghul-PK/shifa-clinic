import { createSeedVisits, getTodayDateStr } from '../data/seedData';
import type {
  AppointmentItem,
  ClinicalNotes,
  Prescription,
  ReviewDueItem,
  Visit,
  Vitals,
} from '../types/clinic';
import { listPatients } from './patientService';
import { generateId, readStore, writeStore } from './storage';

const VISITS_KEY = 'visits';

export interface BookAppointmentInput {
  patientId: string;
  visitDate: string; // YYYY-MM-DD
  appointmentTime?: string;
  doctorName: string;
  isReview?: boolean;
}

export async function listAllVisits(): Promise<Visit[]> {
  const stored = readStore<Visit[]>(VISITS_KEY, createSeedVisits);
  // Merge any newly added seed visits without overwriting existing user data
  const existingIds = new Set(stored.map((v) => v.id));
  const missingSeeds = createSeedVisits().filter((v) => !existingIds.has(v.id));
  if (missingSeeds.length > 0) {
    const merged = [...stored, ...missingSeeds];
    writeStore<Visit[]>(VISITS_KEY, merged);
    return merged;
  }
  return stored;
}

export async function getDueReviews(
  scope: 'today' | 'upcoming',
  doctorFilter?: string
): Promise<ReviewDueItem[]> {
  const today = getTodayDateStr();
  const [visits, patients] = await Promise.all([listAllVisits(), listPatients()]);
  const patientMap = new Map(patients.map((p) => [p.id, p]));

  // Track regular (non-review) appointments so we don't duplicate patients already booked normally
  const regularBookedKeys = new Set(
    visits.filter((v) => !v.isReview).map((v) => `${v.patientId}__${v.visitDate}`)
  );

  // Track already-opened review visits by (patientId + visitDate)
  const activeReviewMap = new Map<string, Visit>();
  for (const v of visits) {
    if (!v.isReview) continue;
    if (scope === 'today' && v.visitDate !== today) continue;
    if (scope === 'upcoming' && v.visitDate <= today) continue;
    activeReviewMap.set(`${v.patientId}__${v.visitDate}`, v);
  }

  // Deduplicate by (patientId + reviewDate), keeping the most recent prescription
  const byKey = new Map<string, ReviewDueItem>();
  const sortedByCreated = [...visits].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  for (const v of sortedByCreated) {
    const revDate = v.prescription.reviewDate?.trim();
    if (!revDate) continue;
    if (scope === 'today' && revDate !== today) continue;
    if (scope === 'upcoming' && revDate <= today) continue;

    const key = `${v.patientId}__${revDate}`;
    if (regularBookedKeys.has(key) || byKey.has(key)) continue;

    const activeVisit = activeReviewMap.get(key);
    const assignedDoctor = activeVisit?.doctorName || v.doctorName;
    if (doctorFilter && assignedDoctor !== doctorFilter) continue;

    const patient = patientMap.get(v.patientId);
    if (!patient) continue;

    byKey.set(key, {
      patient,
      sourceVisit: v,
      activeVisit,
      reviewDate: revDate,
      reviewInvestigations: v.prescription.reviewInvestigations.trim(),
    });
  }

  return Array.from(byKey.values()).sort((a, b) =>
    a.reviewDate.localeCompare(b.reviewDate)
  );
}

export async function getTodayAppointments(
  doctorFilter?: string
): Promise<AppointmentItem[]> {
  const today = getTodayDateStr();
  const [visits, patients] = await Promise.all([listAllVisits(), listPatients()]);
  const patientMap = new Map(patients.map((p) => [p.id, p]));

  const todayVisits = visits
    .filter(
      (v) =>
        v.visitDate === today &&
        !v.isReview &&
        (!doctorFilter || v.doctorName === doctorFilter)
    )
    .sort((a, b) => {
      // Keep active (waiting / vitals_done) patients above completed ones
      const aDone = a.status === 'completed' ? 1 : 0;
      const bDone = b.status === 'completed' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;

      if (a.appointmentTime && b.appointmentTime) {
        return a.appointmentTime.localeCompare(b.appointmentTime);
      }
      return a.createdAt.localeCompare(b.createdAt);
    });

  const results: AppointmentItem[] = [];
  for (const visit of todayVisits) {
    const patient = patientMap.get(visit.patientId);
    if (patient) {
      results.push({ visit, patient });
    }
  }
  return results;
}

export async function getUpcomingAppointments(
  doctorFilter?: string
): Promise<AppointmentItem[]> {
  const today = getTodayDateStr();
  const [visits, patients] = await Promise.all([listAllVisits(), listPatients()]);
  const patientMap = new Map(patients.map((p) => [p.id, p]));

  const upcomingVisits = visits
    .filter(
      (v) =>
        v.visitDate > today &&
        !v.isReview &&
        (!doctorFilter || v.doctorName === doctorFilter)
    )
    .sort((a, b) => {
      const dateCmp = a.visitDate.localeCompare(b.visitDate);
      if (dateCmp !== 0) return dateCmp;
      return (a.appointmentTime ?? '').localeCompare(b.appointmentTime ?? '');
    });

  const results: AppointmentItem[] = [];
  for (const visit of upcomingVisits) {
    const patient = patientMap.get(visit.patientId);
    if (patient) {
      results.push({ visit, patient });
    }
  }
  return results;
}

export async function getLastVisitDatesByPatient(): Promise<Record<string, string>> {
  const visits = await listAllVisits();
  const map: Record<string, string> = {};
  for (const v of visits) {
    const existing = map[v.patientId];
    if (!existing || v.visitDate > existing) {
      map[v.patientId] = v.visitDate;
    }
  }
  return map;
}

export async function bookAppointment(input: BookAppointmentInput): Promise<Visit> {
  const visits = await listAllVisits();

  // If patient already has an appointment on that date, update time/doctor and return it
  const existing = visits.find(
    (v) => v.patientId === input.patientId && v.visitDate === input.visitDate
  );
  if (existing) {
    const updated: Visit = {
      ...existing,
      doctorName: input.doctorName,
      appointmentTime: input.appointmentTime || existing.appointmentTime,
      isReview: input.isReview !== undefined ? input.isReview : existing.isReview,
    };
    writeStore<Visit[]>(
      VISITS_KEY,
      visits.map((v) => (v.id === existing.id ? updated : v))
    );
    return updated;
  }

  // Carry over known allergies from the most recent visit if available
  const previous = visits
    .filter((v) => v.patientId === input.patientId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const newVisit: Visit = {
    id: generateId('vis'),
    patientId: input.patientId,
    visitDate: input.visitDate,
    appointmentTime: input.appointmentTime || undefined,
    isReview: input.isReview || undefined,
    createdAt: new Date().toISOString(),
    doctorName: input.doctorName,
    status: 'waiting',
    vitals: {
      bp: '',
      pulse: '',
      temperature: '',
      spo2: '',
      allergies: previous?.vitals.allergies ?? '',
    },
    clinicalNotes: {
      complaints: '',
      diagnoses: [],
      plan: '',
    },
    prescription: {
      items: [],
      reviewDate: '',
      reviewInvestigations: '',
    },
  };

  writeStore<Visit[]>(VISITS_KEY, [...visits, newVisit]);
  return newVisit;
}

export async function getVisitById(visitId: string): Promise<Visit | null> {
  const visits = await listAllVisits();
  return visits.find((v) => v.id === visitId) ?? null;
}

export async function getPreviousVisits(
  patientId: string,
  excludeVisitId?: string
): Promise<Visit[]> {
  const visits = await listAllVisits();
  return visits
    .filter((v) => v.patientId === patientId && v.id !== excludeVisitId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addPatientToTodayAppointments(
  patientId: string,
  doctorName: string
): Promise<Visit> {
  const today = getTodayDateStr();
  const visits = await listAllVisits();

  // If patient already has an appointment today, return it
  const existing = visits.find(
    (v) => v.patientId === patientId && v.visitDate === today
  );
  if (existing) {
    return existing;
  }

  // Carry over known allergies from the most recent visit if available
  const previous = visits
    .filter((v) => v.patientId === patientId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  const newVisit: Visit = {
    id: generateId('vis'),
    patientId,
    visitDate: today,
    createdAt: new Date().toISOString(),
    doctorName,
    status: 'waiting',
    vitals: {
      bp: '',
      pulse: '',
      temperature: '',
      spo2: '',
      allergies: previous?.vitals.allergies ?? '',
    },
    clinicalNotes: {
      complaints: '',
      diagnoses: [],
      plan: '',
    },
    prescription: {
      items: [],
      reviewDate: '',
      reviewInvestigations: '',
    },
  };

  writeStore<Visit[]>(VISITS_KEY, [...visits, newVisit]);
  return newVisit;
}

async function updateVisit(
  visitId: string,
  updater: (visit: Visit) => Visit
): Promise<Visit> {
  const visits = await listAllVisits();
  let updated: Visit | null = null;
  const next = visits.map((v) => {
    if (v.id !== visitId) return v;
    updated = updater(v);
    return updated;
  });
  if (!updated) {
    throw new Error(`Visit not found: ${visitId}`);
  }
  writeStore<Visit[]>(VISITS_KEY, next);
  return updated;
}

export async function saveVitals(visitId: string, vitals: Vitals): Promise<Visit> {
  return updateVisit(visitId, (v) => ({
    ...v,
    vitals,
    status: v.status === 'waiting' ? 'vitals_done' : v.status,
  }));
}

export async function updateAppointmentTime(
  visitId: string,
  appointmentTime: string
): Promise<Visit> {
  return updateVisit(visitId, (v) => ({
    ...v,
    appointmentTime: appointmentTime.trim() || undefined,
  }));
}

export async function updateAppointmentDoctor(
  visitId: string,
  doctorName: string
): Promise<Visit> {
  return updateVisit(visitId, (v) => ({
    ...v,
    doctorName,
  }));
}

export async function getPatientIdsForDoctor(
  doctorName: string
): Promise<Set<string>> {
  const visits = await listAllVisits();
  const ids = new Set<string>();
  for (const v of visits) {
    if (v.doctorName === doctorName) {
      ids.add(v.patientId);
    }
  }
  return ids;
}

export async function saveClinicalNotes(
  visitId: string,
  clinicalNotes: ClinicalNotes,
  doctorName?: string
): Promise<Visit> {
  return updateVisit(visitId, (v) => ({
    ...v,
    clinicalNotes,
    doctorName: doctorName || v.doctorName,
  }));
}

export async function savePrescription(
  visitId: string,
  prescription: Prescription,
  doctorName?: string
): Promise<Visit> {
  return updateVisit(visitId, (v) => ({
    ...v,
    prescription,
    doctorName: doctorName || v.doctorName,
    status: prescription.items.length > 0 ? 'completed' : v.status,
  }));
}
