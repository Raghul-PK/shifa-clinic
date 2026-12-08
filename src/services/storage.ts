export const STORAGE_PREFIX = 'shifa_clinic_v3_';

export function readStore<T>(key: string, fallback: () => T): T {
  const fullKey = STORAGE_PREFIX + key;
  try {
    const raw = localStorage.getItem(fullKey);
    if (raw === null) {
      const initial = fallback();
      localStorage.setItem(fullKey, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

export function writeStore<T>(key: string, value: T): void {
  localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
}

export function removeStore(key: string): void {
  localStorage.removeItem(STORAGE_PREFIX + key);
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}
