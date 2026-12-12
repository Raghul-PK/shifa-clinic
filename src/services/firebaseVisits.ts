import { collection, doc, getDoc, getDocs, query, runTransaction, setDoc, where, type QueryConstraint } from 'firebase/firestore';
import type { Visit, ClinicalNotes } from '../types/clinic';
import { clinicDb } from './firebase';

export const emptyNotes: ClinicalNotes = { complaints: '', diagnoses: [], plan: '' };
type StoredVisit = Omit<Visit, 'clinicalNotes'>;

function withoutNotes(visit: Visit): StoredVisit {
  const { clinicalNotes: _, ...data } = visit;
  return data;
}

export async function readCloudVisits(...constraints: QueryConstraint[]): Promise<Visit[]> {
  const records = await getDocs(query(collection(clinicDb(), 'visits'), ...constraints));
  return records.docs.map((record) => ({ ...(record.data() as StoredVisit), id: record.id, clinicalNotes: emptyNotes }));
}

export async function readCloudVisit(id: string, includeNotes: boolean): Promise<Visit | null> {
  const db = clinicDb();
  const record = await getDoc(doc(db, 'visits', id));
  if (!record.exists()) return null;
  const notes = includeNotes ? await getDoc(doc(db, 'clinicalNotes', id)) : null;
  return { ...(record.data() as StoredVisit), id, clinicalNotes: (notes?.data() as ClinicalNotes | undefined) ?? emptyNotes };
}

export async function readCloudHistory(patientId: string, includeNotes: boolean, excludeId?: string) {
  const records = await readCloudVisits(where('patientId', '==', patientId));
  const visits = records.filter((visit) => visit.id !== excludeId);
  if (!includeNotes) return visits;
  const db = clinicDb();
  return Promise.all(visits.map(async (visit) => {
    const notes = await getDoc(doc(db, 'clinicalNotes', visit.id));
    return { ...visit, clinicalNotes: (notes.data() as ClinicalNotes | undefined) ?? emptyNotes };
  }));
}

export async function writeCloudVisit(
  id: string,
  update: (current: Visit | null) => Visit,
): Promise<Visit> {
  const db = clinicDb();
  const ref = doc(db, 'visits', id);
  return runTransaction(db, async (transaction) => {
    const record = await transaction.get(ref);
    const current = record.exists()
      ? { ...(record.data() as StoredVisit), id, clinicalNotes: emptyNotes }
      : null;
    const next = update(current);
    if (next !== current) transaction.set(ref, withoutNotes(next));
    return next;
  });
}

export async function writeCloudNotes(id: string, notes: ClinicalNotes): Promise<void> {
  await setDoc(doc(clinicDb(), 'clinicalNotes', id), { ...notes });
}
