import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { router } from 'expo-router';
import * as Network from 'expo-network';
import { COLORS } from '../constants/theme';

const SIGNAL_BARS = [1, 2, 3, 4, 5, 6, 7, 8];

async function measureReachabilityLatency() {
  const start = Date.now();
  try {
    await fetch('https://clients3.google.com/generate_204', {
      method: 'HEAD',
      cache: 'no-store',
    });
    return `${Date.now() - start} ms`;
  } catch (_) {
    return 'N/A';
  }
}

export default function SignalInfoScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [netState, setNetState] = useState({
    type: 'UNKNOWN',
    isConnected: false,
    isInternetReachable: false,
    ipAddress: 'Unavailable',
    latency: '—',
  });

  const loadSignalData = useCallback(async (isPull = false) => {
    if (isPull) setRefreshing(true);
    else setLoading(true);

    try {
      const [state, ip, latency] = await Promise.all([
        Network.getNetworkStateAsync().catch(() => null),
        Network.getIpAddressAsync().catch(() => 'Unavailable'),
        measureReachabilityLatency(),
      ]);

      setNetState({
        type: state?.type ? String(state.type).toUpperCase() : 'UNKNOWN',
        isConnected: Boolean(state?.isConnected),
        isInternetReachable: Boolean(state?.isInternetReachable),
        ipAddress: ip || 'Unavailable',
        latency,
      });
    } catch (err) {
      console.log('Signal info error:', err?.message || err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSignalData(false);
    const interval = setInterval(() => {
      loadSignalData(true);
    }, 10000);
    return () => clearInterval(interval);
  }, [loadSignalData]);

  const isCellular = netState.type === 'CELLULAR';
  const isWifi = netState.type === 'WIFI';
  const activeBars = netState.isConnected
    ? netState.isInternetReachable
      ? 6
      : 3
    : 0;

  if (loading && !refreshing) {
    return (
      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color={COLORS.primary || '#38BDF8'} />
        <Text style={styles.loaderText}>Checking live signal status...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadSignalData(true)}
          tintColor="#38BDF8"
        />
      }
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Signal Information</Text>
        <Pressable style={styles.refreshChip} onPress={() => loadSignalData(true)}>
          <Text style={styles.refreshText}>Sync</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionLabel}>SIGNAL STATUS</Text>

      {/* Mobile SIM Signal Card */}
      <View style={[styles.card, styles.simCard]}>
        <View style={styles.cardTop}>
          <View style={styles.simIconCircle}>
            <Text style={styles.iconGlyph}>🪪</Text>
          </View>
          <View style={styles.cardTitleWrap}>
            <Text style={styles.cardTitle}>Mobile SIM Signal</Text>
            <Text style={styles.cardSub}>Cellular Network</Text>
          </View>
        </View>

        <View style={styles.meterRow}>
          <Text style={styles.dbmText}>
            {isCellular && netState.isConnected ? 'Active' : '-- dBm'}
          </Text>

          <View style={styles.permPill}>
            <Text style={styles.permText}>
              {isCellular && netState.isConnected ? '● Cellular Link' : '○ Inactive'}
            </Text>
          </View>
        </View>

        <View style={styles.barsRow}>
          {SIGNAL_BARS.map((bar, idx) => {
            const lit = isCellular && idx < activeBars;
            return (
              <View
                key={bar}
                style={[
                  styles.barItem,
                  {
                    height: 10 + idx * 4,
                    backgroundColor: lit ? '#38BDF8' : '#1E3554',
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <Text style={styles.metaKey}>📡 Signal Source</Text>
          <Text style={styles.metaVal}>Mobile SIM</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaKey}>📶 Reading</Text>
          <Text style={styles.metaVal}>
            {isCellular && netState.isConnected
              ? `Connected (${netState.latency})`
              : 'Unavailable'}
          </Text>
        </View>
      </View>

      {/* Wi-Fi Signal Card */}
      <View style={[styles.card, styles.wifiCard]}>
        <View style={styles.cardTop}>
          <View style={styles.wifiIconCircle}>
            <Text style={styles.iconGlyph}>📶</Text>
          </View>
          <View style={styles.cardTitleWrap}>
            <Text style={styles.cardTitle}>Wi-Fi Signal</Text>
            <Text style={styles.cardSub}>Connected Wi-Fi</Text>
          </View>
        </View>

        <View style={styles.meterRow}>
          <Text style={styles.dbmText}>
            {isWifi && netState.isConnected ? 'Active' : '-- dBm'}
          </Text>

          <View style={styles.permPill}>
            <Text style={styles.permText}>
              {isWifi && netState.isConnected ? '● Wi-Fi Link' : '○ Inactive'}
            </Text>
          </View>
        </View>

        <View style={styles.barsRow}>
          {SIGNAL_BARS.map((bar, idx) => {
            const lit = isWifi && idx < activeBars;
            return (
              <View
                key={bar}
                style={[
                  styles.barItem,
                  {
                    height: 10 + idx * 4,
                    backgroundColor: lit ? '#A78BFA' : '#1E3554',
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.divider} />

        <View style={styles.metaRow}>
          <Text style={styles.metaKey}>🛜 Signal Source</Text>
          <Text style={styles.metaVal}>Wi-Fi</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaKey}>🔒 Reading</Text>
          <Text style={styles.metaVal}>
            {isWifi && netState.isConnected
              ? `IP ${netState.ipAddress} • ${netState.latency}`
              : 'Unavailable'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background || '#061020',
  },
  content: {
    padding: 18,
    paddingTop: 46,
    paddingBottom: 36,
  },
  loaderWrap: {
    flex: 1,
    backgroundColor: COLORS.background || '#061020',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderText: {
    color: '#CBD5E1',
    marginTop: 10,
    fontSize: 13,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: '#0F223D',
    borderWidth: 1,
    borderColor: '#233F66',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
  },
  refreshChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
  },
  refreshText: {
    color: '#7DD3FC',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionLabel: {
    color: '#38BDF8',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#0B1D36',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    marginBottom: 18,
  },
  simCard: {
    borderColor: '#0EA5E9',
  },
  wifiCard: {
    borderColor: '#7C3AED',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  simIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(14, 165, 233, 0.16)',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  wifiIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(124, 58, 237, 0.18)',
    borderWidth: 1.5,
    borderColor: '#A78BFA',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  iconGlyph: {
    fontSize: 24,
  },
  cardTitleWrap: {
    flex: 1,
  },
  cardTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  cardSub: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 2,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  dbmText: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },
  permPill: {
    backgroundColor: '#122642',
    borderWidth: 1,
    borderColor: '#2B4870',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  permText: {
    color: '#CBD5E1',
    fontSize: 12,
    fontWeight: '600',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 44,
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  barItem: {
    flex: 1,
    marginHorizontal: 3,
    borderRadius: 5,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(148, 163, 184, 0.16)',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  metaKey: {
    color: '#CBD5E1',
    fontSize: 13.5,
    fontWeight: '600',
  },
  metaVal: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
});