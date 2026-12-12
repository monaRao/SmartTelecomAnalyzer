import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export function evaluateSignalStatus(signalDbm, latencyMs) {
  const dbm = Number(signalDbm);
  const latency = Number(latencyMs);

  if (dbm >= -75 && latency <= 60) return 'Good';
  if (dbm >= -90 && latency <= 150) return 'Moderate';
  return 'Poor';
}

export async function createNetworkLog(user, payload) {
  if (!user?.uid) {
    throw new Error('User is not authenticated');
  }

  const signalDbm = Number(payload.signalDbm);
  const latencyMs = Number(payload.latencyMs);
  const status =
    payload.status || evaluateSignalStatus(signalDbm, latencyMs);

  const docRef = await addDoc(collection(db, 'networkLogs'), {
    userId: user.uid,
    userName: user.displayName || user.email || 'Telecom User',
    networkType: payload.networkType || '4G LTE',
    signalDbm,
    latencyMs,
    status,
    note: (payload.note || '').trim(),
    createdAt: serverTimestamp()
  });

  return docRef.id;
}

export async function getUserNetworkLogs(userId) {
  const q = query(
    collection(db, 'networkLogs'),
    where('userId', '==', userId)
  );

  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...d.data()
  }));
}

export function subscribeToUserNetworkLogs(userId, onData, onError) {
  const q = query(
    collection(db, 'networkLogs'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const logs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data()
      }));
      onData(logs);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}