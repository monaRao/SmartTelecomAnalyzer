import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true
  })
});

export async function registerForPushNotificationsAsync(userId) {
  if (!userId) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('chat-messages', {
      name: 'Chat Messages',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default'
    });
  }

  if (!Device.isDevice) {
    console.log('Push notifications require a physical device.');
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    console.log('Notification permission not granted.');
    return null;
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ||
    Constants?.easConfig?.projectId ||
    'a0d1c156-03f6-4b06-9b0f-447a11ef701d';

  try {
    const tokenResponse = await Notifications.getExpoPushTokenAsync({
      projectId
    });
    const expoPushToken = tokenResponse?.data || null;

    if (expoPushToken) {
      await setDoc(
        doc(db, 'users', userId),
        {
          expoPushToken,
          updatedAt: serverTimestamp()
        },
        { merge: true }
      );
    }

    return expoPushToken;
  } catch (error) {
    console.log('Expo push token error:', error?.message || error);
    return null;
  }
}