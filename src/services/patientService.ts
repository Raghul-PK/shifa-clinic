import { collection, doc, getDoc, getDocs, runTransaction } from 'firebase/firestore';
import { clinicDb, firestore } from './firebase';
import { SEED_PATIENTS, getTodayDateStr } from '../data/seedData';
import type { Patient, Sex } from '../types/clinic';
import { generateId, readStore, writeStore } from './storage';

const PATIENTS_KEY = 'patients';

export interface CreatePatientInput {
  name: string;
  age: number;
  sex: Sex;
  address: string;
  phone: string;
}

export async function listPatients(): Promise<Patient[]> {
  if (firestore) {
    const rows = await getDocs(collection(firestore, 'patients'));
    return rows.docs.map((row) => ({ ...(row.data() as Patient), id: row.id }))
      .sort((a, b) => b.opNumber.localeCompare(a.opNumber, undefined, { numeric: true }));
  }
  const stored = readStore<Patient[]>(PATIENTS_KEY, () => SEED_PATIENTS);
  const seedById = new Map(SEED_PATIENTS.map((p) => [p.id, p]));
  let changed = false;

  const synced = stored.map((p) => {
    const seed = seedById.get(p.id);
    if (seed && p.phone !== seed.phone) {
      changed = true;
      return { ...p, phone: seed.phone };
    }
    return p;
  });

  const existingIds = new Set(synced.map((p) => p.id));
  const missing = SEED_PATIENTS.filter((p) => !existingIds.has(p.id));
  if (missing.length > 0 || changed) {
    const merged = [...synced, ...missing];
    writeStore<Patient[]>(PATIENTS_KEY, merged);
    return merged;
  }
  return synced;
}

export async function getPatientById(id: string): Promise<Patient | null> {
  if (firestore) {
    const record = await getDoc(doc(firestore, 'patients', id));
    return record.exists() ? { ...(record.data() as Patient), id } : null;
  }
  const patients = await listPatients();
  return patients.find((p) => p.id === id) ?? null;
}

export async function searchPatients(query: string): Promise<Patient[]> {
  const q = query.trim().toLowerCase();
  const patients = await listPatients();
  if (!q) return patients;
  return patients.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.opNumber.toLowerCase().includes(q) ||
      p.phone.toLowerCase().includes(q)
  );
}

function nextOpNumber(patients: Patient[]): string {
  let maxNum = 1000;
  for (const p of patients) {
    const match = p.opNumber.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `OP-${maxNum + 1}`;
}

export async function createPatient(input: CreatePatientInput): Promise<Patient> {
  const newPatient: Patient = {
    id: generateId('pat'),
    opNumber: '',
    name: input.name.trim(),
    age: input.age,
    sex: input.sex,
    address: input.address.trim(),
    phone: input.phone.trim(),
    createdAt: getTodayDateStr(),
  };
  if (firestore) {
    const db = clinicDb();
    const counter = doc(db, 'counters', 'patient');
    const patientRef = doc(db, 'patients', newPatient.id);
    return runTransaction(db, async (transaction) => {
      const snapshot = await transaction.get(counter);
      const next = (Number(snapshot.data()?.lastNumber) || 1000) + 1;
      const patient = { ...newPatient, opNumber: `OP-${next}` };
      transaction.set(counter, { lastNumber: next });
      transaction.set(patientRef, patient);
      return patient;
    });
  }
  const patients = await listPatients();
  newPatient.opNumber = nextOpNumber(patients);
  writeStore<Patient[]>(PATIENTS_KEY, [newPatient, ...patients]);
  return newPatient;
}
