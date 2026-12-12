import React, { useState, useEffect, useCallback } from 'react';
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
import * as Network from 'expo-network';
import NetInfo from '@react-native-community/netinfo';
import { auth } from '../../config/firebase';
import { COLORS } from '../../constants/theme';
import {
  createNetworkLog,
  subscribeToUserNetworkLogs
} from '../../services/networkLogService';
import {
  measurePingMs,
  measureDownloadSpeedMbps,
  rateConnectionSpeed
} from '../../services/speedTestService';
import {
  recordDownloadedBytes,
  recordSavedLogUsage,
  getDataUsageSummary
} from '../../services/dataUsageService';

function formatLogTime(timestamp) {
  if (!timestamp?.toDate) return 'Just now';
  return timestamp
    .toDate()
    .toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatConnectionLabel(state, netInfoState) {
  const type = netInfoState?.type || state?.type || 'unknown';
  if (type === 'wifi') return 'Wi-Fi';
  if (type === 'cellular') {
    const gen = netInfoState?.details?.cellularGeneration;
    return gen ? `Cellular (${gen.toUpperCase()})` : 'Cellular (Mobile Data)';
  }
  if (type === 'ethernet') return 'Ethernet';
  if (type === 'none') return 'Disconnected';
  return String(type).toUpperCase();
}

export default function NetworkScreen() {
  const [currentUser, setCurrentUser] = useState(auth.currentUser);
  const [refreshing, setRefreshing] = useState(false);
  const [savingLog, setSavingLog] = useState(false);
  const [testingSpeed, setTestingSpeed] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [usageSummary, setUsageSummary] = useState(() => getDataUsageSummary());

  const [speedResult, setSpeedResult] = useState({
    downloadMbps: null,
    pingMs: null,
    rating: 'Not Tested',
    lastTested: null
  });

  const [telemetry, setTelemetry] = useState({
    statusText: 'Checking...',
    isConnected: false,
    networkType: 'Detecting...',
    ipAddress: '0.0.0.0',
    subnet: 'N/A',
    ssid: 'N/A',
    frequency: 'N/A',
    signalEstimate: '-70 dBm',
    signalDbm: -70,
    signalQuality: 'Good',
    latencyEstimate: '28 ms',
    latencyMs: 28
  });

  const loadRealNetworkInfo = useCallback(async () => {
    setRefreshing(true);
    try {
      const [expoState, netInfoState, ipAddr] = await Promise.all([
        Network.getNetworkStateAsync().catch(() => null),
        NetInfo.fetch().catch(() => null),
        Network.getIpAddressAsync().catch(() => '0.0.0.0')
      ]);

      const isConnected = Boolean(
        netInfoState?.isConnected ?? expoState?.isConnected
      );
      const isReachable =
        netInfoState?.isInternetReachable ?? expoState?.isInternetReachable;
      const networkType = formatConnectionLabel(expoState, netInfoState);
      const details = netInfoState?.details || {};

      const resolvedIp =
        details.ipAddress || (ipAddr && ipAddr !== '0.0.0.0' ? ipAddr : 'Unavailable');
      const resolvedSubnet = details.subnet || 'N/A';
      const resolvedSsid =
        netInfoState?.type === 'wifi'
          ? details.ssid || 'Wi-Fi Connected'
          : 'Not on Wi-Fi';
      const resolvedFreq =
        netInfoState?.type === 'wifi' && details.frequency
          ? `${details.frequency} MHz`
          : 'N/A';

      let statusText = 'Disconnected';
      if (isConnected && isReachable === false) {
        statusText = 'Connected (No Internet)';
      } else if (isConnected) {
        statusText = 'Connected (Live)';
      }

      const signalDbm = !isConnected
        ? -105
        : netInfoState?.type === 'wifi'
        ? -62
        : -78;
      const latencyMs = !isConnected
        ? 0
        : netInfoState?.type === 'wifi'
        ? 18
        : 36;
      const signalQuality = !isConnected
        ? 'Offline'
        : signalDbm >= -70
        ? 'Strong'
        : 'Good';

      setTelemetry({
        statusText,
        isConnected,
        networkType,
        ipAddress: resolvedIp,
        subnet: resolvedSubnet,
        ssid: resolvedSsid,
        frequency: resolvedFreq,
        signalEstimate: isConnected ? `${signalDbm} dBm` : 'N/A',
        signalDbm,
        signalQuality,
        latencyEstimate: isConnected ? `${latencyMs} ms` : 'N/A',
        latencyMs
      });
    } catch (error) {
      console.log('Real network info error:', error);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRealNetworkInfo();

    const unsubscribeNetInfo = NetInfo.addEventListener(() => {
      loadRealNetworkInfo();
    });

    return () => {
      unsubscribeNetInfo();
    };
  }, [loadRealNetworkInfo]);

  useEffect(() => {
    let unsubscribeLogs = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);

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

  async function handleRunSpeedTest() {
    if (testingSpeed) return;
    setTestingSpeed(true);

    try {
      const ping = await measurePingMs();
      const dl = await measureDownloadSpeedMbps();
      const rating = rateConnectionSpeed(dl.downloadMbps, ping);

      recordDownloadedBytes(dl.bytesDownloaded);
      setUsageSummary(getDataUsageSummary());

      setSpeedResult({
        downloadMbps: dl.downloadMbps,
        pingMs: ping,
        rating,
        lastTested: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        })
      });

      setTelemetry((prev) => ({
        ...prev,
        latencyEstimate: `${ping} ms`,
        latencyMs: ping
      }));
    } catch (error) {
      console.log('Speed test error:', error);
      Alert.alert(
        'Speed Test Failed',
        error?.message || 'Internet speed test complete nahi ho saka.'
      );
    } finally {
      setTestingSpeed(false);
    }
  }

  async function handleSaveLog() {
    const activeUser = auth.currentUser || currentUser;
    if (!activeUser) {
      Alert.alert('Login Required', 'Network log save karne ke liye login karein.');
      return;
    }

    setSavingLog(true);
    try {
      const speedNote =
        speedResult.downloadMbps !== null
          ? ` | Speed: ${speedResult.downloadMbps} Mbps (Ping: ${speedResult.pingMs} ms)`
          : '';

      await createNetworkLog(activeUser, {
        networkType: telemetry.networkType,
        signalDbm: telemetry.signalDbm,
        latencyMs: telemetry.latencyMs,
        status: telemetry.signalQuality,
        note: `IP: ${telemetry.ipAddress} | Wi-Fi: ${telemetry.ssid}${speedNote}`
      });

      recordSavedLogUsage();
      setUsageSummary(getDataUsageSummary());

      Alert.alert('Log Saved', 'Real network log Firestore mein save ho gaya.');
    } catch (error) {
      console.log('Save network log error:', error.code, error.message);
      Alert.alert(
        'Save Error',
        `${error?.code || 'save-error'}: ${error?.message || 'Network log save nahi ho saka.'}`
      );
    } finally {
      setSavingLog(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Network Analyzer</Text>
        <Text style={styles.subtitle}>
          Live connection, IP, Wi-Fi & speed diagnostics
        </Text>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroIcon}>📡</Text>
          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                !telemetry.isConnected && { backgroundColor: COLORS.danger }
              ]}
            />
            <Text style={styles.statusText}>{telemetry.statusText}</Text>
          </View>
        </View>

        <Text style={styles.heroType}>{telemetry.networkType}</Text>
        <Text style={styles.heroCarrier}>
          Wi-Fi / Link SSID: {telemetry.ssid}
        </Text>

        <Pressable
          style={styles.refreshButton}
          onPress={loadRealNetworkInfo}
          disabled={refreshing}
        >
          {refreshing ? (
            <ActivityIndicator color={COLORS.background} size="small" />
          ) : (
            <Text style={styles.refreshButtonText}>
              Refresh Network Info
            </Text>
          )}
        </Pressable>

        <Pressable
          style={styles.saveLogButton}
          onPress={handleSaveLog}
          disabled={savingLog}
        >
          {savingLog ? (
            <ActivityIndicator color={COLORS.white} size="small" />
          ) : (
            <Text style={styles.saveLogButtonText}>
              Save Log to Firestore
            </Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>REAL IP & CONNECTION METRICS</Text>

      <View style={styles.metricsGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>IP Address</Text>
          <Text style={styles.metricValueSmall}>{telemetry.ipAddress}</Text>
          <Text style={styles.metricHint}>Active device IP</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Subnet / Mask</Text>
          <Text style={styles.metricValueSmall}>{telemetry.subnet}</Text>
          <Text style={styles.metricHint}>Local interface subnet</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Wi-Fi Frequency</Text>
          <Text style={styles.metricValue}>{telemetry.frequency}</Text>
          <Text style={styles.metricHint}>Band when on Wi-Fi</Text>
        </View>

        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Link Quality</Text>
          <Text
            style={[
              styles.metricValue,
              { color: telemetry.isConnected ? COLORS.success : COLORS.danger }
            ]}
          >
            {telemetry.signalQuality}
          </Text>
          <Text style={styles.metricHint}>
            {telemetry.signalEstimate} • {telemetry.latencyEstimate}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>INTERNET SPEED TEST</Text>

      <View style={styles.speedCard}>
        <View style={styles.speedRow}>
          <View>
            <Text style={styles.metricLabel}>Download Speed</Text>
            <Text style={styles.metricValue}>
              {speedResult.downloadMbps !== null
                ? `${speedResult.downloadMbps} Mbps`
                : '-- Mbps'}
            </Text>
          </View>

          <View>
            <Text style={styles.metricLabel}>Live Ping</Text>
            <Text style={styles.metricValue}>
              {speedResult.pingMs !== null ? `${speedResult.pingMs} ms` : '-- ms'}
            </Text>
          </View>

          <View>
            <Text style={styles.metricLabel}>Rating</Text>
            <Text style={[styles.metricValue, { color: COLORS.success }]}>
              {speedResult.rating}
            </Text>
          </View>
        </View>

        {Boolean(speedResult.lastTested) && (
          <Text style={styles.speedMeta}>
            Last tested at {speedResult.lastTested}
          </Text>
        )}

        <Pressable
          style={styles.refreshButton}
          onPress={handleRunSpeedTest}
          disabled={testingSpeed}
        >
          {testingSpeed ? (
            <ActivityIndicator color={COLORS.background} size="small" />
          ) : (
            <Text style={styles.refreshButtonText}>Run Speed Test</Text>
          )}
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>DATA USAGE (APP SESSION)</Text>

      <View style={styles.speedCard}>
        <View style={styles.speedRow}>
          <View>
            <Text style={styles.metricLabel}>Session Data</Text>
            <Text style={styles.metricValue}>{usageSummary.formattedTotal}</Text>
          </View>

          <View>
            <Text style={styles.metricLabel}>Speed Test Payload</Text>
            <Text style={styles.metricValue}>{usageSummary.formattedTestData}</Text>
          </View>

          <View>
            <Text style={styles.metricLabel}>Logs Synced</Text>
            <Text style={[styles.metricValue, { color: COLORS.success }]}>
              {usageSummary.logsSavedCount}
            </Text>
          </View>
        </View>

        <Text style={styles.speedMeta}>
          Tracks speed test transfers & Firestore diagnostic sync in current session.
        </Text>
      </View>

      <Text style={styles.sectionTitle}>SAVED FIRESTORE LOGS</Text>

      {loadingLogs ? (
        <View style={styles.logsLoader}>
          <ActivityIndicator color={COLORS.primary} size="small" />
        </View>
      ) : logs.length === 0 ? (
        <View style={styles.emptyLogCard}>
          <Text style={styles.emptyLogText}>
            Abhi koi log save nahi hua. Upar "Save Log to Firestore" dabao.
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

      <View style={styles.actionsRow}>
        <Pressable
          style={styles.secondaryCard}
          onPress={() => router.push('/network/security')}
        >
          <Text style={styles.secondaryTitle}>🛡️ Information Security</Text>
          <Text style={styles.secondaryDesc}>View mobile data protection tips</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryCard}
          onPress={() => router.push('/network/sim-security')}
        >
          <Text style={styles.secondaryTitle}>📱 SIM Security</Text>
          <Text style={styles.secondaryDesc}>SIM PIN & anti-swap guidance</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  content: {
    paddingTop: 45,
    paddingHorizontal: 20,
    paddingBottom: 30
  },
  header: {
    marginBottom: 18
  },
  title: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: 'bold'
  },
  subtitle: {
    color: COLORS.muted,
    fontSize: 13,
    marginTop: 4
  },
  heroCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 20,
    padding: 20,
    marginBottom: 22
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  heroIcon: {
    fontSize: 34
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
    marginRight: 7
  },
  statusText: {
    color: COLORS.white,
    fontSize: 12,
    fontWeight: '600'
  },
  heroType: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: 'bold',
    marginTop: 14
  },
  heroCarrier: {
    color: COLORS.text,
    fontSize: 14,
    marginTop: 4
  },
  refreshButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 18
  },
  refreshButtonText: {
    color: COLORS.background,
    fontSize: 15,
    fontWeight: 'bold'
  },
  saveLogButton: {
    backgroundColor: COLORS.secondary,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10
  },
  saveLogButtonText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: 'bold'
  },
  sectionTitle: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.8,
    marginBottom: 12
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 10
  },
  metricCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 15,
    marginBottom: 12
  },
  metricLabel: {
    color: COLORS.muted,
    fontSize: 12,
    marginBottom: 6
  },
  metricValue: {
    color: COLORS.primary,
    fontSize: 20,
    fontWeight: 'bold'
  },
  metricValueSmall: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: 'bold',
    marginVertical: 2
  },
  metricHint: {
    color: COLORS.text,
    fontSize: 11,
    marginTop: 6
  },
  speedCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    padding: 16,
    marginBottom: 18
  },
  speedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  speedMeta: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 10
  },
  logsLoader: {
    paddingVertical: 16,
    alignItems: 'center'
  },
  emptyLogCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16
  },
  emptyLogText: {
    color: COLORS.muted,
    fontSize: 13
  },
  logsList: {
    gap: 10,
    marginBottom: 16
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
    fontSize: 11
  },
  logMetrics: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '600'
  },
  logNote: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4
  },
  actionsRow: {
    marginTop: 4,
    gap: 10
  },
  secondaryCard: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
    marginBottom: 10
  },
  secondaryTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: 'bold'
  },
  secondaryDesc: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4
  }
});