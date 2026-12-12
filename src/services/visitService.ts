import { where } from 'firebase/firestore';
import { firestore } from './firebase';
import { emptyNotes, readCloudHistory, readCloudVisit, readCloudVisits, writeCloudNotes, writeCloudVisit } from './firebaseVisits';
import { createSeedVisits, getTodayDateStr } from '../data/seedData';
import type {
  AppointmentItem,
  ClinicalNotes,
  Prescription,
  ReviewDueItem,
  UserRole,
  Visit,
  Vitals,
} from '../types/clinic';
import { getCurrentUser } from './authService';
import { getPatientById, listPatients } from './patientService';
import { generateId, readStore, writeStore } from './storage';

const VISITS_KEY = 'visits';

export interface BookAppointmentInput {
  patientId: string;
  visitDate: string; // YYYY-MM-DD
  appointmentTime?: string;
  doctorName: string;
  isReview?: boolean;
}

function loadStoredVisits(): Visit[] {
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

function restrictClinicalNotes(
  visit: Visit,
  role: UserRole | null = getCurrentUser()?.role ?? null
): Visit {
  if (role && role !== 'frontdesk') return visit;
  return {
    ...visit,
    clinicalNotes: { complaints: '', diagnoses: [], plan: '' },
  };
}

export async function listAllVisits(): Promise<Visit[]> {
  if (firestore) return readCloudVisits();
  const role = getCurrentUser()?.role ?? null;
  return loadStoredVisits().map((visit) => restrictClinicalNotes(visit, role));
}

function requireClinicalEditingAccess(): void {
  const role = getCurrentUser()?.role;
  if (!role || role === 'frontdesk') {
    throw new Error('This account cannot edit clinical notes or prescriptions.');
  }
}

async function getVisitPatients(visits: Visit[]) {
  const patients = firestore
    ? await Promise.all([...new Set(visits.map((visit) => visit.patientId))].map(getPatientById))
    : await listPatients();
  return new Map(patients.flatMap((patient) => patient ? [[patient.id, patient] as const] : []));
}

export async function getDueReviewsForDate(
  date: string,
  doctorFilter?: string
): Promise<ReviewDueItem[]> {
  const visits = firestore
    ? await Promise.all([
        readCloudVisits(where('visitDate', '==', date)),
        readCloudVisits(where('prescription.reviewDate', '==', date)),
      ]).then(([booked, sources]) =>
        Array.from(new Map([...booked, ...sources].map((visit) => [visit.id, visit])).values()))
    : await listAllVisits();
  const patientMap = await getVisitPatients(visits);

  // Track regular (non-review) appointments so we don't duplicate patients already booked normally
  const regularBookedKeys = new Set(
    visits.filter((v) => !v.isReview).map((v) => `${v.patientId}__${v.visitDate}`)
  );

  // Track already-opened review visits by (patientId + visitDate)
  const activeReviewMap = new Map<string, Visit>();
  for (const v of visits) {
    if (!v.isReview) continue;
    if (v.visitDate !== date) continue;
    activeReviewMap.set(`${v.patientId}__${v.visitDate}`, v);
  }

  // Deduplicate by (patientId + reviewDate), keeping the most recent prescription
  const byKey = new Map<string, ReviewDueItem>();
  const sortedByCreated = [...visits].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  for (const v of sortedByCreated) {
    const revDate = v.prescription.reviewDate?.trim();
    if (revDate !== date) continue;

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

  return Array.from(byKey.values());
}

export async function getAppointmentsForDate(
  date: string,
  doctorFilter?: string
): Promise<AppointmentItem[]> {
  const visits = firestore
    ? await readCloudVisits(where('visitDate', '==', date))
    : await listAllVisits();

  const dayVisits = visits
    .filter(
      (v) =>
        v.visitDate === date &&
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

  const patientMap = await getVisitPatients(dayVisits);
  const results: AppointmentItem[] = [];
  for (const visit of dayVisits) {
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

async function bookInFirestore(input: BookAppointmentInput, keepExisting = false): Promise<Visit> {
  const id = `${input.patientId}_${input.visitDate}`;
  const prior = await readCloudVisits(where('patientId', '==', input.patientId));
  const previous = prior.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return writeCloudVisit(id, (current) => {
    if (current) {
      return keepExisting ? current : {
        ...current,
        doctorName: input.doctorName,
        appointmentTime: input.appointmentTime || current.appointmentTime,
        isReview: input.isReview ?? current.isReview,
      };
    }
    return {
      id,
      patientId: input.patientId,
      visitDate: input.visitDate,
      appointmentTime: input.appointmentTime || '',
      isReview: input.isReview ?? false,
      createdAt: new Date().toISOString(),
      doctorName: input.doctorName,
      status: 'waiting',
      vitals: { bp: '', pulse: '', temperature: '', spo2: '', allergies: previous?.vitals.allergies ?? '' },
      clinicalNotes: emptyNotes,
      prescription: { items: [], reviewDate: '', reviewInvestigations: '' },
    };
  });
}

export async function bookAppointment(input: BookAppointmentInput): Promise<Visit> {
  if (firestore) return bookInFirestore(input);
  const visits = loadStoredVisits();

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
    return restrictClinicalNotes(updated);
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

export async function getVisitById(visitId: string, includeNotes = false): Promise<Visit | null> {
  if (firestore) return readCloudVisit(visitId, includeNotes);
  const visits = await listAllVisits();
  return visits.find((v) => v.id === visitId) ?? null;
}

export async function getPreviousVisits(
  patientId: string,
  excludeVisitId?: string,
  includeNotes = false
): Promise<Visit[]> {
  const visits = firestore
    ? await readCloudHistory(patientId, includeNotes, excludeVisitId)
    : await listAllVisits();
  return visits
    .filter((v) => v.patientId === patientId && v.id !== excludeVisitId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addPatientToTodayAppointments(
  patientId: string,
  doctorName: string
): Promise<Visit> {
  const today = getTodayDateStr();
  if (firestore) return bookInFirestore({ patientId, doctorName, visitDate: today }, true);
  const visits = loadStoredVisits();

  // If patient already has an appointment today, return it
  const existing = visits.find(
    (v) => v.patientId === patientId && v.visitDate === today
  );
  if (existing) {
    return restrictClinicalNotes(existing);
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
  if (firestore) {
    return writeCloudVisit(visitId, (current) => {
      if (!current) throw new Error('Visit not found.');
      return updater(current);
    });
  }
  const visits = loadStoredVisits();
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
  return restrictClinicalNotes(updated);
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
    appointmentTime: appointmentTime.trim(),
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
  const visits = firestore ? await readCloudVisits(where('doctorName', '==', doctorName)) : await listAllVisits();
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
  if (firestore) {
    await writeCloudNotes(visitId, clinicalNotes);
    const visit = await readCloudVisit(visitId, true);
    if (!visit) throw new Error('Visit not found.');
    return visit;
  }
  requireClinicalEditingAccess();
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
  if (!firestore) requireClinicalEditingAccess();
  const updated = await updateVisit(visitId, (v) => ({
    ...v,
    prescription,
    doctorName: doctorName || v.doctorName,
    status: prescription.items.length > 0 ? 'completed' : v.status,
  }));
  return firestore ? (await readCloudVisit(visitId, true)) ?? updated : updated;
}
