import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { registerForPushNotificationsAsync } from '../services/notificationService';
import SplashScreenView from '../components/SplashScreenView';

export default function RootLayout() {
  const [showSplash, setShowSplash] = useState(true);
  const responseListenerRef = useRef(null);

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser?.uid) {
        registerForPushNotificationsAsync(firebaseUser.uid);
      }
    });

    responseListenerRef.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response?.notification?.request?.content?.data || {};
        if (data.chatId) {
          router.push({
            pathname: '/chat/[chatId]',
            params: {
              chatId: String(data.chatId),
              peerName: data.peerName ? String(data.peerName) : 'Chat Room',
              peerUid: data.peerUid ? String(data.peerUid) : ''
            }
          });
        }
      });

    return () => {
      unsubscribeAuth();
      if (responseListenerRef.current) {
        responseListenerRef.current.remove();
      }
    };
  }, []);

  return (
    <View style={styles.container}>
      <Stack screenOptions={{ headerShown: false }} />
      {showSplash && (
        <View style={styles.splashOverlay} pointerEvents="auto">
          <SplashScreenView onFinish={handleSplashFinish} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A1628',
  },
  splashOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    zIndex: 99999,
    elevation: 99999,
  },
});