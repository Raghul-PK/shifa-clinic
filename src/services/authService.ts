import { signOut } from 'firebase/auth';
import { firebaseAuth } from './firebase';
import { listCloudDoctors } from './staffService';
import { SEED_USERS } from '../data/seedData';
import type { User } from '../types/clinic';
import { generateId, readStore, removeStore, STORAGE_PREFIX, writeStore } from './storage';

const USERS_KEY = 'users';
const SESSION_KEY = 'current_user';

function getUsers(): User[] {
  const stored = readStore<User[]>(USERS_KEY, () => SEED_USERS).filter(
    (u) => u.username.toLowerCase() !== 'admin'
  );
  const existingUsernames = new Set(stored.map((u) => u.username.toLowerCase()));
  const missing = SEED_USERS.filter(
    (u) => !existingUsernames.has(u.username.toLowerCase())
  );
  if (missing.length > 0) {
    const merged = [...stored, ...missing];
    writeStore<User[]>(USERS_KEY, merged);
    return merged;
  }
  return stored;
}

export async function login(
  username: string,
  password: string,
  rememberMe: boolean,
): Promise<User | null> {
  const normalized = username.trim().toLowerCase();
  const users = getUsers();
  const matched = users.find(
    (u) => u.username.toLowerCase() === normalized && u.password === password
  );
  if (!matched) {
    return null;
  }
  const sessionKey = STORAGE_PREFIX + SESSION_KEY;
  if (rememberMe) {
    sessionStorage.removeItem(sessionKey);
    writeStore(SESSION_KEY, matched.id);
  } else {
    removeStore(SESSION_KEY);
    sessionStorage.setItem(sessionKey, JSON.stringify(matched.id));
  }
  return matched;
}

export async function logout(): Promise<void> {
  if (firebaseAuth) return signOut(firebaseAuth);
  sessionStorage.removeItem(STORAGE_PREFIX + SESSION_KEY);
  removeStore(SESSION_KEY);
}

export function getCurrentUser(): User | null {
  try {
    const sessionKey = STORAGE_PREFIX + SESSION_KEY;
    const raw = sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey);
    if (!raw) return null;

    const session = JSON.parse(raw) as string | { id?: string } | null;
    const userId = typeof session === 'string' ? session : session?.id;
    return getUsers().find((user) => user.id === userId) ?? null;
  } catch {
    return null;
  }
}

export async function listDoctors(): Promise<User[]> {
  if (firebaseAuth) return listCloudDoctors();
  return getUsers().filter((u) => u.role === 'doctor');
}

export interface CreateDoctorInput {
  displayName: string;
  username: string;
  password: string;
  specialization?: string;
}

export async function createDoctor(input: CreateDoctorInput): Promise<User> {
  const users = getUsers();
  const normalizedUsername = input.username.trim().toLowerCase();
  if (users.some((u) => u.username.toLowerCase() === normalizedUsername)) {
    throw new Error(`Username "${input.username}" is already in use.`);
  }
  const newDoctor: User = {
    id: generateId('usr'),
    username: normalizedUsername,
    password: input.password,
    displayName: input.displayName.trim(),
    role: 'doctor',
    specialization: input.specialization?.trim() || undefined,
  };
  writeStore<User[]>(USERS_KEY, [...users, newDoctor]);
  return newDoctor;
}

export async function deleteDoctor(userId: string): Promise<void> {
  const users = getUsers();
  writeStore<User[]>(
    USERS_KEY,
    users.filter((u) => u.id !== userId)
  );
}
