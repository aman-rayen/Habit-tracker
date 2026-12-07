import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { handleFirestoreError, OperationType } from '../firebase/errorHandler';

export type UserSubcollectionName =
  | 'habits'
  | 'habitRecords'
  | 'tasks'
  | 'taskRecords'
  | 'goals'
  | 'milestones'
  | 'resources'
  | 'journalEntries'
  | 'reminders'
  | 'focusSessions'
  | 'gardenProgress'
  | 'settings';

/** Removes undefined keys so Firestore strict schema checks never receive unexpected undefined values */
export function sanitizePayload<T extends object>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function writeUserProfileDoc(
  uid: string,
  data: Record<string, unknown>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), sanitizePayload(data), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function writeSubcollectionDoc(
  uid: string,
  subcollection: UserSubcollectionName,
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, subcollection, docId), sanitizePayload(data), {
      merge: true,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSubcollectionDoc(
  uid: string,
  subcollection: UserSubcollectionName,
  docId: string
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcollection, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserDoc<T>(
  uid: string,
  onData: (data: T | null) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onData(snap.exists() ? (snap.data() as T) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

/**
 * Subscribes to a UID-scoped subcollection with explicit `where('userId', '==', uid)` and `limit(...)`
 * to satisfy Firestore security rule list enforcement and free-tier quota efficiency.
 */
export function subscribeSubcollection<T>(
  uid: string,
  subcollection: UserSubcollectionName,
  maxDocs: number,
  onData: (items: T[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/${subcollection}`;
  const q = query(
    collection(db, 'users', uid, subcollection),
    where('userId', '==', uid),
    limit(maxDocs)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as T);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}
