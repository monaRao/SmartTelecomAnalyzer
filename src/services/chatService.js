import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  arrayUnion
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
        email: data.email || '',
        photoURL: data.photoURL || ''
      });
    }
  });

  return list;
}

export function subscribeToUsersDirectory(onData, onError) {
  return onSnapshot(
    collection(db, 'users'),
    (snapshot) => {
      const photoMap = {};
      const nameMap = {};
      const list = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        const uid = data.uid || docSnap.id;
        if (!uid) return;

        const photoURL = data.photoURL || '';
        const name = data.name || 'Telecom User';
        photoMap[uid] = photoURL;
        nameMap[uid] = name;

        list.push({
          uid,
          name,
          email: data.email || '',
          photoURL
        });
      });

      onData({ photoMap, nameMap, users: list });
    },
    (error) => {
      if (onError) onError(error);
    }
  );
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

export async function markMessagesAsSeen(chatId, messages, readerUid) {
  if (!chatId || !readerUid || !Array.isArray(messages) || messages.length === 0) {
    return;
  }

  const unseenFromPeer = messages.filter(
    (msg) =>
      msg.senderId &&
      msg.senderId !== readerUid &&
      (!Array.isArray(msg.seenBy) || !msg.seenBy.includes(readerUid))
  );

  if (unseenFromPeer.length === 0) return;

  await Promise.all(
    unseenFromPeer.map((msg) =>
      updateDoc(doc(db, 'chats', chatId, 'messages', msg.id), {
        seenBy: arrayUnion(readerUid),
        seenAt: serverTimestamp()
      })
    )
  );
}

async function resolveSenderDisplayName(sender, chatData) {
  if (sender?.displayName) return sender.displayName;
  if (chatData?.participantNames?.[sender.uid]) {
    return chatData.participantNames[sender.uid];
  }
  try {
    const senderSnap = await getDoc(doc(db, 'users', sender.uid));
    if (senderSnap.exists() && senderSnap.data()?.name) {
      return senderSnap.data().name;
    }
  } catch (_) {}
  return sender?.email || 'New Message';
}

async function notifyChatRecipients(chatId, sender, bodyText) {
  try {
    if (!chatId || !sender?.uid) return;

    let chatData = {};
    let recipientIds = [];

    const chatSnap = await getDoc(doc(db, 'chats', chatId));
    if (chatSnap.exists()) {
      chatData = chatSnap.data() || {};
      if (Array.isArray(chatData.participants)) {
        recipientIds = chatData.participants.filter(
          (uid) => uid && uid !== sender.uid
        );
      }
    }

    if (recipientIds.length === 0 && chatId.includes('_')) {
      recipientIds = chatId
        .split('_')
        .filter((uid) => uid && uid !== sender.uid);
    }

    if (recipientIds.length === 0) return;

    const senderName = await resolveSenderDisplayName(sender, chatData);
    const messagesToSend = [];

    for (const recipientId of recipientIds) {
      const userSnap = await getDoc(doc(db, 'users', recipientId));
      if (!userSnap.exists()) continue;

      const pushToken = userSnap.data()?.expoPushToken;
      if (
        typeof pushToken === 'string' &&
        (pushToken.startsWith('ExponentPushToken[') ||
          pushToken.startsWith('ExpoPushToken['))
      ) {
        messagesToSend.push({
          to: pushToken,
          sound: 'default',
          channelId: 'chat-messages',
          title: senderName,
          body: bodyText,
          data: {
            chatId,
            peerName: senderName,
            peerUid: sender.uid
          }
        });
      }
    }

    if (messagesToSend.length === 0) return;

    const res = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(messagesToSend)
    });

    const result = await res.json();
    console.log('Expo push response:', JSON.stringify(result));
  } catch (err) {
    console.log('Push notify error:', err?.message || err);
  }
}

export async function sendChatMessage(chatId, sender, text) {
  const cleanText = text.trim();
  if (!cleanText || !sender?.uid) return;

  const senderName = sender.displayName || sender.email || 'User';

  await addDoc(collection(db, 'chats', chatId, 'messages'), {
    type: 'text',
    senderId: sender.uid,
    senderName,
    text: cleanText,
    seenBy: [sender.uid],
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

  await notifyChatRecipients(chatId, sender, cleanText);
}

export async function getUserNetworkLogs(userId, maxItems = 25) {
  if (!userId) return [];

  try {
    const q = query(
      collection(db, 'networkLogs'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(maxItems)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...d.data()
    }));
  } catch (err) {
    const fallbackQ = query(
      collection(db, 'networkLogs'),
      where('userId', '==', userId)
    );
    const snap = await getDocs(fallbackQ);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...d.data()
      }))
      .sort((a, b) => {
        const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
        const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
        return tB - tA;
      })
      .slice(0, maxItems);
  }
}

function summarizeNetworkLog(log) {
  const type = log.networkType || 'Network';
  const status = log.status || '';
  const signal =
    log.signalDbm !== undefined && log.signalDbm !== null
      ? `${log.signalDbm} dBm`
      : null;
  const latency =
    log.latencyMs !== undefined && log.latencyMs !== null
      ? `${log.latencyMs} ms`
      : null;

  const parts = [type, status, signal, latency].filter(Boolean);
  return `📊 Log: ${parts.join(' • ')}`;
}

export async function sendNetworkLogMessage(chatId, sender, logItem) {
  if (!chatId || !sender?.uid || !logItem) return;

  const senderName = sender.displayName || sender.email || 'User';
  const previewText = summarizeNetworkLog(logItem);

  const sanitizedLog = {
    id: logItem.id || '',
    networkType: logItem.networkType || '4G LTE',
    status: logItem.status || 'Good',
    signalDbm:
      logItem.signalDbm !== undefined && logItem.signalDbm !== null
        ? logItem.signalDbm
        : 'N/A',
    latencyMs:
      logItem.latencyMs !== undefined && logItem.latencyMs !== null
        ? logItem.latencyMs
        : 'N/A',
    note: logItem.note || ''
  };

  await addDoc(collection(db, 'chats', chatId, 'messages'), {
    type: 'network_log',
    senderId: sender.uid,
    senderName,
    text: previewText,
    logData: sanitizedLog,
    seenBy: [sender.uid],
    createdAt: serverTimestamp()
  });

  await setDoc(
    doc(db, 'chats', chatId),
    {
      lastMessage: previewText,
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );

  await notifyChatRecipients(chatId, sender, previewText);
}