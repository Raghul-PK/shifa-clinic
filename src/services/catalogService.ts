import { SEED_DIAGNOSES, SEED_DRUGS } from '../data/seedData';
import { readStore, writeStore } from './storage';

const DIAGNOSES_KEY = 'catalog_diagnoses';
const DRUGS_KEY = 'catalog_drugs';

export async function listDiagnoses(): Promise<string[]> {
  return readStore<string[]>(DIAGNOSES_KEY, () => SEED_DIAGNOSES);
}

export async function addDiagnosisToCatalog(diagnosis: string): Promise<string[]> {
  const clean = diagnosis.trim();
  if (!clean) return listDiagnoses();
  const current = await listDiagnoses();
  const exists = current.some((d) => d.toLowerCase() === clean.toLowerCase());
  if (exists) return current;
  const updated = [clean, ...current];
  writeStore<string[]>(DIAGNOSES_KEY, updated);
  return updated;
}

export async function listDrugs(): Promise<string[]> {
  return readStore<string[]>(DRUGS_KEY, () => SEED_DRUGS);
}

export async function addDrugToCatalog(drugName: string): Promise<string[]> {
  const clean = drugName.trim();
  if (!clean) return listDrugs();
  const current = await listDrugs();
  const exists = current.some((d) => d.toLowerCase() === clean.toLowerCase());
  if (exists) return current;
  const updated = [clean, ...current];
  writeStore<string[]>(DRUGS_KEY, updated);
  return updated;
}
