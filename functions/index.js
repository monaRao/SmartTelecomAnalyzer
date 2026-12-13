const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { setGlobalOptions } = require('firebase-functions/v2');
const admin = require('firebase-admin');

admin.initializeApp();
setGlobalOptions({ maxInstances: 10 });

const db = admin.firestore();

exports.sendChatMessageNotification = onDocumentCreated(
  'chats/{chatId}/messages/{messageId}',
  async (event) => {
    const snap = event.data;
    if (!snap) return;

    const message = snap.data() || {};
    const { chatId } = event.params;
    const senderId = message.senderId;

    if (!senderId) return;

    const chatDoc = await db.collection('chats').doc(chatId).get();
    if (!chatDoc.exists) return;

    const chatData = chatDoc.data() || {};
    const participants = Array.isArray(chatData.participants)
      ? chatData.participants
      : [];

    const recipientIds = participants.filter((uid) => uid && uid !== senderId);
    if (recipientIds.length === 0) return;

    const senderName =
      message.senderName ||
      (chatData.participantNames && chatData.participantNames[senderId]) ||
      'New Message';

    const bodyText =
      message.type === 'network_log'
        ? message.text || 'Shared a network log'
        : message.text || 'Sent a message';

    const tokensToSend = [];

    for (const recipientId of recipientIds) {
      const userDoc = await db.collection('users').doc(recipientId).get();
      if (!userDoc.exists) continue;
      const pushToken = userDoc.data()?.expoPushToken;
      if (
        typeof pushToken === 'string' &&
        (pushToken.startsWith('ExponentPushToken[') ||
          pushToken.startsWith('ExpoPushToken['))
      ) {
        tokensToSend.push({
          to: pushToken,
          sound: 'default',
          channelId: 'chat-messages',
          title: senderName,
          body: bodyText,
          data: {
            chatId,
            peerName: senderName,
            peerUid: senderId
          }
        });
      }
    }

    if (tokensToSend.length === 0) return;

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(tokensToSend)
    });

    const result = await response.json();
    console.log('Expo push response:', JSON.stringify(result));
  }
);
