import { SEED_DIAGNOSES, SEED_DRUG_CATALOG } from '../data/seedData';
import type { DrugCatalogEntry } from '../types/clinic';
import { readStore, writeStore } from './storage';

const DIAGNOSES_KEY = 'catalog_diagnoses';
const DRUGS_CATALOG_KEY = 'catalog_drugs_v2';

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

export async function listDrugCatalog(): Promise<DrugCatalogEntry[]> {
  return readStore<DrugCatalogEntry[]>(DRUGS_CATALOG_KEY, () => SEED_DRUG_CATALOG);
}

export async function addDrugToCatalog(
  brandName: string,
  genericName?: string,
  defaultDoseValue?: string,
  defaultDoseUnit?: string
): Promise<DrugCatalogEntry[]> {
  const cleanBrand = brandName.trim();
  if (!cleanBrand) return listDrugCatalog();
  const current = await listDrugCatalog();
  const existingIdx = current.findIndex(
    (d) => d.brandName.toLowerCase() === cleanBrand.toLowerCase()
  );

  if (existingIdx >= 0) {
    // Update genericName if newly supplied
    if (genericName?.trim() && !current[existingIdx].genericName) {
      const updated = current.map((d, i) =>
        i === existingIdx ? { ...d, genericName: genericName.trim() } : d
      );
      writeStore<DrugCatalogEntry[]>(DRUGS_CATALOG_KEY, updated);
      return updated;
    }
    return current;
  }

  const entry: DrugCatalogEntry = {
    brandName: cleanBrand,
    genericName: genericName?.trim() || '',
    defaultDoseValue: defaultDoseValue?.trim() || undefined,
    defaultDoseUnit: defaultDoseUnit?.trim() || undefined,
  };
  const updated = [entry, ...current];
  writeStore<DrugCatalogEntry[]>(DRUGS_CATALOG_KEY, updated);
  return updated;
}
