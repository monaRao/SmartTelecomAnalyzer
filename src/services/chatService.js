import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

export function getDirectChatId(uidA, uidB) {
  return [uidA, uidB].sort().join('_');
}

export async function getOtherUsers(currentUid) {
  const snap = await getDocs(collection(db, 'users'));
  const list = [];

  snap.forEach((docSnap) => {
    const data = docSnap.data();
    const uid = data.uid || docSnap.id;
    if (uid && uid !== currentUid) {
      list.push({
        uid,
        name: data.name || 'Telecom User',
        email: data.email || ''
      });
    }
  });

  return list;
}

export async function getOrCreateDirectChat(currentUser, otherUser) {
  const chatId = getDirectChatId(currentUser.uid, otherUser.uid);
  const chatRef = doc(db, 'chats', chatId);
  const snap = await getDoc(chatRef);

  const currentName =
    currentUser.displayName || currentUser.email || 'User';

  if (!snap.exists()) {
    await setDoc(chatRef, {
      participants: [currentUser.uid, otherUser.uid],
      participantNames: {
        [currentUser.uid]: currentName,
        [otherUser.uid]: otherUser.name || 'User'
      },
      lastMessage: '',
      lastMessageAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } else {
    await setDoc(
      chatRef,
      {
        participantNames: {
          [currentUser.uid]: currentName,
          [otherUser.uid]: otherUser.name || 'User'
        }
      },
      { merge: true }
    );
  }

  return chatId;
}

export function subscribeToUserChats(currentUid, onData, onError) {
  const q = query(
    collection(db, 'chats'),
    where('participants', 'array-contains', currentUid)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({
          id: d.id,
          ...d.data()
        }))
        .sort((a, b) => {
          const tA = a.updatedAt?.toMillis ? a.updatedAt.toMillis() : 0;
          const tB = b.updatedAt?.toMillis ? b.updatedAt.toMillis() : 0;
          return tB - tA;
        });

      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeToMessages(chatId, onData, onError) {
  const q = query(
    collection(db, 'chats', chatId, 'messages'),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data()
      }));
      onData(msgs);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export async function sendChatMessage(chatId, sender, text) {
  const cleanText = text.trim();
  if (!cleanText || !sender?.uid) return;

  const senderName = sender.displayName || sender.email || 'User';

  await addDoc(collection(db, 'chats', chatId, 'messages'), {
    senderId: sender.uid,
    senderName,
    text: cleanText,
    createdAt: serverTimestamp()
  });

  await setDoc(
    doc(db, 'chats', chatId),
    {
      lastMessage: cleanText,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}