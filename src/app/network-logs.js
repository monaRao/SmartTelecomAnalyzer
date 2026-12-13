import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert
} from 'react-native';
import { router } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase';
import { COLORS } from '../constants/theme';
import { subscribeToUserNetworkLogs } from '../services/networkLogService';

function formatLogTime(timestamp) {
  if (!timestamp?.toDate) return 'Just now';
  return timestamp
    .toDate()
    .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function NetworkLogsScreen() {
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  useEffect(() => {
    let unsubscribeLogs = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeLogs) {
        unsubscribeLogs();
        unsubscribeLogs = null;
      }

      if (!user) {
        setLogs([]);
        setLoadingLogs(false);
        return;
      }

      setLoadingLogs(true);
      unsubscribeLogs = subscribeToUserNetworkLogs(
        user.uid,
        (items) => {
          const sorted = [...items].sort((a, b) => {
            const tA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
            const tB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
            return tB - tA;
          });
          setLogs(sorted);
          setLoadingLogs(false);
        },
        (error) => {
          console.log('Network logs subscribe error:', error.code, error.message);
          setLoadingLogs(false);
          Alert.alert(
            'Read Error',
            `${error?.code || 'firestore-error'}: ${error?.message || 'Logs load nahi ho sakay.'}`
          );
        }
      );
    });

    return () => {
      if (unsubscribeLogs) unsubscribeLogs();
      unsubscribeAuth();
    };
  }, []);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Saved Firestore Logs</Text>
        <View style={styles.spacer} />
      </View>

      {loadingLogs ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loaderText}>Loading saved logs...</Text>
        </View>
      ) : logs.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Abhi koi log save nahi hua. Network Analyzer mein "Save Log to Firestore" dabao.
          </Text>
        </View>
      ) : (
        <View style={styles.logsList}>
          {logs.map((item) => (
            <View key={item.id} style={styles.logCard}>
              <View style={styles.logTopRow}>
                <Text style={styles.logType}>{item.networkType || 'Network'}</Text>
                <Text style={styles.logTime}>{formatLogTime(item.createdAt)}</Text>
              </View>
              <Text style={styles.logMetrics}>
                Signal: {item.signalDbm ?? '--'} dBm • Latency: {item.latencyMs ?? '--'} ms • {item.status || 'Logged'}
              </Text>
              {Boolean(item.note) && (
                <Text style={styles.logNote}>{item.note}</Text>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  content: {
    paddingTop: 46,
    paddingHorizontal: 20,
    paddingBottom: 34
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center'
  },
  backIcon: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: 'bold'
  },
  topTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: 'bold'
  },
  spacer: {
    width: 38
  },
  loaderWrap: {
    paddingVertical: 32,
    alignItems: 'center'
  },
  loaderText: {
    color: COLORS.muted,
    marginTop: 10,
    fontSize: 13
  },
  emptyCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 16
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13.5,
    lineHeight: 19
  },
  logsList: {
    gap: 12
  },
  logCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14
  },
  logTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4
  },
  logType: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: 'bold'
  },
  logTime: {
    color: COLORS.muted,
    fontSize: 11.5
  },
  logMetrics: {
    color: COLORS.primary,
    fontSize: 12.5,
    fontWeight: '600'
  },
  logNote: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5
  }
});