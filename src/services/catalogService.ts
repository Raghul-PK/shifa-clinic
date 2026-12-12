import { doc, getDoc, runTransaction } from 'firebase/firestore';
import { firestore } from './firebase';
import { SEED_DIAGNOSES, SEED_DRUG_CATALOG } from '../data/seedData';
import type { DrugCatalogEntry } from '../types/clinic';
import { readStore, writeStore } from './storage';

const DIAGNOSES_KEY = 'catalog_diagnoses';
const DRUGS_CATALOG_KEY = 'catalog_drugs_v2';


async function readCatalog<T>(key: string, seed: T[]): Promise<T[]> {
  if (!firestore) return readStore<T[]>(key, () => seed);
  const snapshot = await getDoc(doc(firestore, 'catalogs', key));
  return (snapshot.data()?.items as T[] | undefined) ?? seed;
}

async function updateCatalog<T>(key: string, seed: T[], apply: (current: T[]) => T[]): Promise<T[]> {
  if (!firestore) {
    const updated = apply(readStore<T[]>(key, () => seed));
    writeStore(key, updated);
    return updated;
  }
  const ref = doc(firestore, 'catalogs', key);
  return runTransaction(firestore, async (transaction) => {
    const snapshot = await transaction.get(ref);
    const current = (snapshot.data()?.items as T[] | undefined) ?? seed;
    const updated = apply(current);
    if (updated !== current) transaction.set(ref, { items: updated });
    return updated;
  });
}
export async function listDiagnoses(): Promise<string[]> {
  return readCatalog(DIAGNOSES_KEY, SEED_DIAGNOSES);
}

export async function addDiagnosisToCatalog(diagnosis: string): Promise<string[]> {
  const clean = diagnosis.trim();
  if (!clean) return listDiagnoses();
  return updateCatalog(DIAGNOSES_KEY, SEED_DIAGNOSES, (current) =>
    current.some((entry) => entry.toLowerCase() === clean.toLowerCase()) ? current : [clean, ...current]
  );
}

export async function listDrugCatalog(): Promise<DrugCatalogEntry[]> {
  return readCatalog(DRUGS_CATALOG_KEY, SEED_DRUG_CATALOG);
}

export async function addDrugToCatalog(
  brandName: string,
  genericName?: string,
  defaultDoseValue?: string,
  defaultDoseUnit?: string
): Promise<DrugCatalogEntry[]> {
  const cleanBrand = brandName.trim();
  if (!cleanBrand) return listDrugCatalog();
  return updateCatalog(DRUGS_CATALOG_KEY, SEED_DRUG_CATALOG, (current) => {
    const existing = current.find((entry) => entry.brandName.toLowerCase() === cleanBrand.toLowerCase());
    if (existing) {
      const generic = genericName?.trim();
      if (!generic || existing.genericName) return current;
      return current.map((entry) => entry === existing ? { ...entry, genericName: generic } : entry);
    }
    return [{
      brandName: cleanBrand,
      genericName: genericName?.trim() || '',
      defaultDoseValue: defaultDoseValue?.trim() || undefined,
      defaultDoseUnit: defaultDoseUnit?.trim() || undefined,
    }, ...current];
  });
}
