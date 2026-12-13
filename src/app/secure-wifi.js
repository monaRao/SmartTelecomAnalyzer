import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import * as Network from 'expo-network';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';

const WIFI_TIPS = [
  'Avoid banking or sensitive logins on unknown public/open Wi-Fi.',
  'Confirm HTTPS lock icon on websites before entering credentials.',
  'Disable auto-connect for unsecured hotspots in Wi-Fi settings.',
  'Use a trusted VPN when connected to shared or public networks.',
];

export default function SecureWifiScreen() {
  const [loading, setLoading] = useState(true);
  const [info, setInfo] = useState({
    type: 'UNKNOWN',
    isConnected: false,
    isInternetReachable: false,
    ipAddress: 'Unavailable',
    pingMs: null,
  });

  const runCheck = useCallback(async () => {
    setLoading(true);
    const start = Date.now();
    let ping = null;
    try {
      await fetch('https://clients3.google.com/generate_204', {
        method: 'HEAD',
        cache: 'no-store',
      });
      ping = Date.now() - start;
    } catch (_) {
      ping = null;
    }

    const [state, ip] = await Promise.all([
      Network.getNetworkStateAsync().catch(() => null),
      Network.getIpAddressAsync().catch(() => 'Unavailable'),
    ]);

    setInfo({
      type: state?.type ? String(state.type).toUpperCase() : 'UNKNOWN',
      isConnected: Boolean(state?.isConnected),
      isInternetReachable: Boolean(state?.isInternetReachable),
      ipAddress: ip || 'Unavailable',
      pingMs: ping,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    runCheck();
  }, [runCheck]);

  const isWifi = info.type === 'WIFI';
  const advisory = !info.isConnected
    ? 'No active connection detected.'
    : isWifi
    ? 'Connected via Wi-Fi. Treat public/untrusted hotspots with caution.'
    : 'Connected via cellular link instead of Wi-Fi.';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Secure Wi-Fi</Text>
        <Pressable style={styles.recheckBtn} onPress={runCheck}>
          <Text style={styles.recheckText}>Re-check</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#38BDF8" style={{ marginTop: 30 }} />
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.label}>CURRENT CONNECTION AUDIT</Text>
            <View style={styles.row}>
              <Text style={styles.k}>Link Type</Text>
              <Text style={styles.v}>{info.type}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Internet Reachable</Text>
              <Text style={styles.v}>{info.isInternetReachable ? 'Yes' : 'No'}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.k}>Device IP</Text>
              <Text style={styles.v}>{info.ipAddress}</Text>
            </View>
            <View style={[styles.row, { borderBottomWidth: 0 }]}>
              <Text style={styles.k}>HTTP Latency</Text>
              <Text style={styles.v}>
                {info.pingMs !== null ? `${info.pingMs} ms` : 'N/A'}
              </Text>
            </View>
            <Text style={styles.advText}>{advisory}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>WI-FI SAFETY CHECKLIST</Text>
            {WIFI_TIPS.map((tip, idx) => (
              <Text key={idx} style={styles.tipItem}>
                • {tip}
              </Text>
            ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background || '#061020' },
  content: { padding: 18, paddingTop: 46, paddingBottom: 36 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#0E2038',
    borderWidth: 1,
    borderColor: '#213D63',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  topTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  recheckBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
  },
  recheckText: { color: '#7DD3FC', fontSize: 12, fontWeight: '700' },
  card: {
    backgroundColor: '#0D213B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    marginBottom: 14,
  },
  label: {
    color: '#7DD3FC',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.12)',
  },
  k: { color: '#CBD5E1', fontSize: 13 },
  v: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  advText: { color: '#E2E8F0', fontSize: 12.5, marginTop: 12, lineHeight: 18 },
  tipItem: { color: '#CBD5E1', fontSize: 13, marginBottom: 8, lineHeight: 18 },
});