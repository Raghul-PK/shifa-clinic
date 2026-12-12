import {
  browserSessionPersistence, GoogleAuthProvider, onAuthStateChanged,
  setPersistence, signInWithPopup, signOut,
} from 'firebase/auth';
import {
  collection, doc, getDocs, onSnapshot, query, runTransaction, updateDoc, where,
} from 'firebase/firestore';
import type { User } from '../types/clinic';
import { clinicDb, firebaseAuth } from './firebase';

export const STAFF_ACCESS_MESSAGE =
  'Ask Front Desk or your clinic administrator to add your Google email to the staff list.';

export interface StaffMember {
  displayName: string;
  role: 'doctor' | 'frontdesk';
  active: boolean;
  admin?: boolean;
  specialization?: string;
  qualification?: string;
}

function toUser(email: string, member: StaffMember): User {
  return { ...member, admin: member.role === 'frontdesk' && member.admin === true, id: email, username: email, password: '' };
}

export function observeStaff(onChange: (user: User | null, error?: string) => void) {
  const auth = firebaseAuth;
  if (!auth) return () => {};
  let stopStaff = () => {};
  let denialMessage: string | undefined;

  const deny = (accountId: string, message: string) => {
    if (auth.currentUser?.uid !== accountId) return;
    denialMessage = message;
    stopStaff();
    onChange(null, message);
    void signOut(auth).catch(() => onChange(null, message));
  };

  const stopAuth = onAuthStateChanged(auth, (account) => {
    stopStaff();
    if (!account) {
      onChange(null, denialMessage);
      denialMessage = undefined;
      return;
    }
    denialMessage = undefined;
    const email = account.email?.toLowerCase();
    if (!email || !account.emailVerified) {
      deny(account.uid, 'Use a verified Google account approved by Front Desk.');
      return;
    }
    stopStaff = onSnapshot(doc(clinicDb(), 'staff', email), { includeMetadataChanges: true }, (snapshot) => {
      if (snapshot.metadata.fromCache || auth.currentUser?.uid !== account.uid) return;
      const member = snapshot.data() as StaffMember | undefined;
      if (!member?.active || !['doctor', 'frontdesk'].includes(member.role)) {
        deny(account.uid, `This Google account does not have clinic access. ${STAFF_ACCESS_MESSAGE}`);
        return;
      }
      onChange(toUser(email, member));
    }, () => deny(account.uid, 'Unable to verify clinic access. Please try again.'));
  }, () => onChange(null, 'Unable to start a sign-in session.'));
  return () => { stopStaff(); stopAuth(); };
}

export async function signInWithGoogle() {
  if (!firebaseAuth) throw new Error('Firebase is not configured.');
  await setPersistence(firebaseAuth, browserSessionPersistence);
  await signInWithPopup(firebaseAuth, new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' }));
}

export async function listCloudDoctors(): Promise<User[]> {
  const doctors = await getDocs(query(collection(clinicDb(), 'staff'),
    where('role', '==', 'doctor'), where('active', '==', true)));
  return doctors.docs.map((record) => toUser(record.id, record.data() as StaffMember))
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function listStaff() {
  const db = clinicDb();
  const [rows, contacts] = await Promise.all([
    getDocs(collection(db, 'staff')),
    getDocs(collection(db, 'staffContacts')).catch((error) => {
      if (error?.code === 'permission-denied') return null;
      throw error;
    }),
  ]);
  const numbers = new Map(contacts?.docs.map((row) => [row.id, row.data().number as string]));
  return rows.docs.map((row) => ({
    email: row.id, ...(row.data() as StaffMember), contactNumber: numbers.get(row.id),
  })).sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function addStaff(
  email: string,
  member: Omit<StaffMember, 'admin' | 'active'>,
  contactNumber?: string,
) {
  const db = clinicDb();
  const ref = doc(db, 'staff', email.trim().toLowerCase());
  await runTransaction(db, async (transaction) => {
    if ((await transaction.get(ref)).exists()) throw new Error('That email is already in the staff directory.');
    transaction.set(ref, { ...member, active: true });
    const number = contactNumber?.trim();
    if (number) transaction.set(doc(db, 'staffContacts', ref.id), { number });
  });
}

export async function setStaffActive(email: string, active: boolean) {
  await updateDoc(doc(clinicDb(), 'staff', email), { active });
}
