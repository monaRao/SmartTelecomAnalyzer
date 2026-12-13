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
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { auth, db } from '../../config/firebase';
import { COLORS } from '../../constants/theme';
import PrimaryButton from '../../components/PrimaryButton';

const MODULES = [
  {
    key: 'network',
    title: 'Network Analysis',
    icon: '📶',
    accent: '#38BDF8',
    tintBg: 'rgba(56, 189, 248, 0.14)',
    route: '/(tabs)/network',
  },
  {
    key: 'signal',
    title: 'Signal Info',
    icon: '📡',
    accent: '#22D3EE',
    tintBg: 'rgba(34, 211, 238, 0.14)',
    route: '/signal-info',
  },
  {
    key: 'chat',
    title: 'Chats & Logs',
    icon: '💬',
    accent: '#34D399',
    tintBg: 'rgba(52, 211, 153, 0.14)',
    route: '/(tabs)/communication',
  },
  {
    key: 'info-sec',
    title: 'Info Security',
    icon: '🔐',
    accent: '#FBBF24',
    tintBg: 'rgba(251, 191, 36, 0.14)',
    route: '/info-security',
  },
  {
    key: 'sim-sec',
    title: 'SIM Security',
    icon: '🪪',
    accent: '#A78BFA',
    tintBg: 'rgba(167, 139, 250, 0.14)',
    route: '/sim-security',
  },
  {
    key: 'profile',
    title: 'Account & Profile',
    icon: '👤',
    accent: '#F472B6',
    tintBg: 'rgba(244, 114, 182, 0.14)',
    route: '/(tabs)/profile',
  },
];

export default function HomeDashboard() {
  const [userEmail, setUserEmail] = useState(auth.currentUser?.email || '');
  const [username, setUsername] = useState(auth.currentUser?.displayName || '');
  const [netInfo, setNetInfo] = useState({
    type: 'Checking...',
    isConnected: null,
    isInternetReachable: null,
    ipAddress: 'N/A',
  });
  const [logsCount, setLogsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = useCallback(async (isPullRefresh = false) => {
    if (isPullRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    const safetyTimeout = setTimeout(() => {
      setLoading(false);
      setRefreshing(false);
    }, 4500);

    try {
      const currentUser = auth.currentUser;
      const emailText = currentUser?.email || '';
      setUserEmail(emailText);

      let resolvedUsername = currentUser?.displayName?.trim() || '';

      if (currentUser?.uid) {
        const userSnap = await getDoc(doc(db, 'users', currentUser.uid)).catch(() => null);
        if (userSnap?.exists()) {
          const data = userSnap.data();
          resolvedUsername =
            (data?.username || data?.name || data?.displayName || '').trim() || resolvedUsername;
        }

        const logsRef = collection(db, 'network_logs');
        const q = query(logsRef, where('userId', '==', currentUser.uid));
        const snapshot = await getDocs(q).catch(() => null);
        if (snapshot) {
          setLogsCount(snapshot.size);
        }
      }

      if (!resolvedUsername && emailText.includes('@')) {
        resolvedUsername = emailText.split('@')[0];
      }
      setUsername(resolvedUsername || 'User');

      const [state, ip] = await Promise.all([
        Network.getNetworkStateAsync().catch(() => null),
        Network.getIpAddressAsync().catch(() => 'Unavailable'),
      ]);

      const rawType = state?.type ? String(state.type).toUpperCase() : 'UNKNOWN';

      setNetInfo({
        type: rawType,
        isConnected: state?.isConnected ?? false,
        isInternetReachable: state?.isInternetReachable ?? false,
        ipAddress: ip || 'Unavailable',
      });
    } catch (error) {
      console.log('Dashboard load error:', error?.message || error);
    } finally {
      clearTimeout(safetyTimeout);
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

  if (loading && !refreshing) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={COLORS.primary || '#38BDF8'} />
        <Text style={styles.loaderText}>Loading STA Dashboard...</Text>
      </View>
    );
  }

  const userIdentityLine = userEmail ? `${username} • ${userEmail}` : username;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => loadDashboardData(true)}
          tintColor={COLORS.primary || '#38BDF8'}
        />
      }
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <View style={styles.topPill}>
            <Text style={styles.topPillText}>STA • CONTROL CENTER</Text>
          </View>
          <Text style={styles.title}>Smart Telecom Analyzer</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {userIdentityLine}
          </Text>
        </View>

        <Pressable
          style={styles.beaconButton}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <Text style={styles.beaconIcon}>📡</Text>
        </Pressable>
      </View>

      {/* Network Telemetry Card */}
      <View style={styles.telemetryCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardHeading}>NETWORK TELEMETRY</Text>
          <View
            style={[
              styles.liveBadge,
              {
                backgroundColor: netInfo.isConnected
                  ? 'rgba(74, 222, 128, 0.16)'
                  : 'rgba(248, 113, 113, 0.16)',
                borderColor: netInfo.isConnected
                  ? 'rgba(74, 222, 128, 0.45)'
                  : 'rgba(248, 113, 113, 0.45)',
              },
            ]}
          >
            <Text
              style={[
                styles.liveBadgeText,
                { color: netInfo.isConnected ? '#4ADE80' : '#F87171' },
              ]}
            >
              {netInfo.isConnected ? '● ONLINE' : '● OFFLINE'}
            </Text>
          </View>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Connection</Text>
          <Text
            style={[
              styles.metricValue,
              { color: netInfo.isConnected ? '#4ADE80' : '#F87171' },
            ]}
          >
            {netInfo.isConnected ? 'Connected' : 'Disconnected'}
          </Text>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Network Type</Text>
          <View style={styles.chip}>
            <Text style={styles.chipText}>{netInfo.type}</Text>
          </View>
        </View>

        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Device IP</Text>
          <Text style={styles.monoValue}>{netInfo.ipAddress}</Text>
        </View>

        <View style={[styles.metricRow, styles.lastRow]}>
          <Text style={styles.metricLabel}>Saved Logs</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{logsCount}</Text>
          </View>
        </View>
      </View>

      {/* Compact Module Grid: Icon Above + Title Below */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Telecom Control Center</Text>
        <Text style={styles.sectionHint}>Tap a module</Text>
      </View>

      <View style={styles.gridWrap}>
        {MODULES.map((item) => (
          <Pressable
            key={item.key}
            style={({ pressed }) => [
              styles.compactTile,
              { borderColor: '#233F66' },
              pressed && styles.tilePressed,
            ]}
            onPress={() => router.push(item.route)}
          >
            <View
              style={[
                styles.tileIconBox,
                { backgroundColor: item.tintBg, borderColor: item.accent },
              ]}
            >
              <Text style={styles.tileIcon}>{item.icon}</Text>
            </View>
            <Text style={styles.tileTitle} numberOfLines={2}>
              {item.title}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.actionBox}>
        <PrimaryButton
          title="Refresh Telemetry"
          onPress={() => loadDashboardData(true)}
          loading={refreshing}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background || '#071120',
  },
  content: {
    padding: 18,
    paddingTop: 46,
    paddingBottom: 34,
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: COLORS.background || '#071120',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loaderText: {
    color: '#CBD5E1',
    marginTop: 12,
    fontSize: 13.5,
    fontWeight: '600',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  topPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  topPillText: {
    color: '#7DD3FC',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 12.5,
    marginTop: 3,
    fontWeight: '500',
  },
  beaconButton: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#11243E',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  beaconIcon: {
    fontSize: 22,
  },
  telemetryCard: {
    backgroundColor: '#0E1E35',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#203B60',
    marginBottom: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingBottom: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.16)',
  },
  cardHeading: {
    color: '#7DD3FC',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  liveBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  liveBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  metricLabel: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  chip: {
    backgroundColor: 'rgba(56, 189, 248, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.45)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  chipText: {
    color: '#E0F2FE',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  monoValue: {
    color: '#F8FAFC',
    fontSize: 12.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countPill: {
    minWidth: 30,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#1B3558',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  countPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '800',
  },
  sectionHint: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  compactTile: {
    width: '48.4%',
    backgroundColor: '#0F223D',
    borderRadius: 15,
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 102,
  },
  tilePressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  tileIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  tileIcon: {
    fontSize: 20,
  },
  tileTitle: {
    color: '#F8FAFC',
    fontSize: 13.5,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 18,
  },
  actionBox: {
    marginTop: 18,
  },
});