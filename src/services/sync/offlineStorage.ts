import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import type { AppDataSnapshot, PendingMutation } from '../../types';

const CACHE_PREFIX = 'verdant_cache_v1_';
const QUEUE_PREFIX = 'verdant_queue_v1_';

async function setRaw(key: string, value: string): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
    } else if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Storage quota exceeded or unavailable
  }
}

async function getRaw(key: string): Promise<string | null> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      return value;
    }
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch {
    return null;
  }
  return null;
}

export async function saveLocalSnapshot(scopeKey: string, snapshot: AppDataSnapshot): Promise<void> {
  await setRaw(`${CACHE_PREFIX}${scopeKey}`, JSON.stringify(snapshot));
}

export async function loadLocalSnapshot(scopeKey: string): Promise<AppDataSnapshot | null> {
  const raw = await getRaw(`${CACHE_PREFIX}${scopeKey}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AppDataSnapshot;
  } catch {
    return null;
  }
}

export async function loadPendingMutations(scopeKey: string): Promise<PendingMutation[]> {
  const raw = await getRaw(`${QUEUE_PREFIX}${scopeKey}`);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingMutation[]) : [];
  } catch {
    return [];
  }
}

export async function savePendingMutations(
  scopeKey: string,
  queue: PendingMutation[]
): Promise<void> {
  await setRaw(`${QUEUE_PREFIX}${scopeKey}`, JSON.stringify(queue));
}
