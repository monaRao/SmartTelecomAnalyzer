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
      {/* Header with STA Satellite Icon */}
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <View style={styles.topPill}>
            <Text style={styles.topPillText}>STA • LIVE TELEMETRY</Text>
          </View>
          <Text style={styles.title}>Smart Telecom Analyzer</Text>
          <Text style={styles.subtitle}>{userIdentityLine}</Text>
        </View>

        <Pressable
          style={styles.beaconButton}
          onPress={() => router.push('/(tabs)/profile')}
        >
          <Text style={styles.beaconIcon}>📡</Text>
        </Pressable>
      </View>

      {/* Stylish Network & Telemetry Card */}
      <View style={styles.telemetryCard}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardHeading}>NETWORK TELEMETRY</Text>
          <View
            style={[
              styles.liveBadge,
              {
                backgroundColor: netInfo.isConnected
                  ? 'rgba(74, 222, 128, 0.14)'
                  : 'rgba(248, 113, 113, 0.14)',
                borderColor: netInfo.isConnected
                  ? 'rgba(74, 222, 128, 0.4)'
                  : 'rgba(248, 113, 113, 0.4)',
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
          <Text style={styles.metricLabel}>Connection Status</Text>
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
          <Text style={styles.metricLabel}>Local / Device IP</Text>
          <Text style={styles.monoValue}>{netInfo.ipAddress}</Text>
        </View>

        <View style={[styles.metricRow, styles.lastRow]}>
          <Text style={styles.metricLabel}>Saved Diagnostic Logs</Text>
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{logsCount}</Text>
          </View>
        </View>
      </View>

      {/* Distinct Workspace Modules */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Workspace Modules</Text>
        <Text style={styles.sectionHint}>Tap to open</Text>
      </View>

      <Pressable
        style={[styles.moduleRowCard, { borderLeftColor: '#38BDF8' }]}
        onPress={() => router.push('/(tabs)/network')}
      >
        <View style={styles.indexBadge}>
          <Text style={styles.indexText}>01</Text>
        </View>
        <View style={styles.moduleCopy}>
          <Text style={styles.moduleTitle}>Network & Speed Analyzer</Text>
          <Text style={styles.moduleSubtitle}>
            Live diagnostics, IP/link state, speed test & logs
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Pressable
        style={[styles.moduleRowCard, { borderLeftColor: '#34D399' }]}
        onPress={() => router.push('/(tabs)/communication')}
      >
        <View style={styles.indexBadge}>
          <Text style={styles.indexText}>02</Text>
        </View>
        <View style={styles.moduleCopy}>
          <Text style={styles.moduleTitle}>Communication & Chats</Text>
          <Text style={styles.moduleSubtitle}>
            Real-time messaging & active user threads
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Pressable
        style={[styles.moduleRowCard, { borderLeftColor: '#A78BFA' }]}
        onPress={() => router.push('/(tabs)/profile')}
      >
        <View style={styles.indexBadge}>
          <Text style={styles.indexText}>03</Text>
        </View>
        <View style={styles.moduleCopy}>
          <Text style={styles.moduleTitle}>Account & Profile</Text>
          <Text style={styles.moduleSubtitle}>
            Identity details, session info & sign out controls
          </Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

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
    padding: 20,
    paddingTop: 48,
    paddingBottom: 38,
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: COLORS.background || '#071120',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loaderText: {
    color: COLORS.muted || '#94A3B8',
    marginTop: 12,
    fontSize: 13,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  topPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  topPillText: {
    color: '#38BDF8',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  title: {
    color: COLORS.white || '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 0.3,
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 12.5,
    marginTop: 4,
  },
  beaconButton: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#11223A',
    borderWidth: 1.5,
    borderColor: '#38BDF8',
    justifyContent: 'center',
    alignItems: 'center',
  },
  beaconIcon: {
    fontSize: 26,
  },
  telemetryCard: {
    backgroundColor: '#0F1E34',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    marginBottom: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.14)',
  },
  cardHeading: {
    color: '#7DD3FC',
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1.2,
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
    letterSpacing: 0.6,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.1)',
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  metricLabel: {
    color: '#94A3B8',
    fontSize: 13.5,
    fontWeight: '500',
  },
  metricValue: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  chip: {
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
  },
  chipText: {
    color: '#7DD3FC',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  monoValue: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  countPill: {
    minWidth: 32,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#182E4D',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  countPillText: {
    color: '#FFFFFF',
    fontSize: 12.5,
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
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  sectionHint: {
    color: '#64748B',
    fontSize: 12,
  },
  moduleRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F1E34',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    borderLeftWidth: 4,
    paddingVertical: 15,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  indexBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#162944',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  indexText: {
    color: '#38BDF8',
    fontSize: 12.5,
    fontWeight: '800',
  },
  moduleCopy: {
    flex: 1,
    paddingRight: 8,
  },
  moduleTitle: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
    marginBottom: 3,
  },
  moduleSubtitle: {
    color: '#94A3B8',
    fontSize: 12,
    lineHeight: 17,
  },
  chevron: {
    color: '#64748B',
    fontSize: 22,
    fontWeight: '600',
  },
  actionBox: {
    marginTop: 10,
  },
});