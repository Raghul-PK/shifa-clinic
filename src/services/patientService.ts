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
  const patients = await listPatients();
  const newPatient: Patient = {
    id: generateId('pat'),
    opNumber: nextOpNumber(patients),
    name: input.name.trim(),
    age: input.age,
    sex: input.sex,
    address: input.address.trim(),
    phone: input.phone.trim(),
    createdAt: getTodayDateStr(),
  };
  writeStore<Patient[]>(PATIENTS_KEY, [newPatient, ...patients]);
  return newPatient;
}
