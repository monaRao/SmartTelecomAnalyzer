import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';

const ACCOUNTS = [
  { id: 'email', name: 'Primary Email (Gmail / Outlook)', recommended: 'Authenticator / Passkey' },
  { id: 'bank', name: 'Banking & Mobile Wallet', recommended: 'App / Hardware Key + Alerts' },
  { id: 'chat', name: 'Messaging & Social Accounts', recommended: 'Two-Step PIN + Authenticator' },
  { id: 'cloud', name: 'Cloud & Device Account', recommended: 'Passkey / Authenticator' },
];

function makeBackupSet() {
  return Array.from({ length: 4 }, () => {
    const part1 = Math.floor(1000 + Math.random() * 9000);
    const part2 = Math.floor(1000 + Math.random() * 9000);
    return `${part1}-${part2}`;
  });
}

export default function TwoFactorAuthScreen() {
  const [enabledMap, setEnabledMap] = useState({
    email: true,
    bank: false,
    chat: false,
    cloud: false,
  });
  const [codes, setCodes] = useState(() => makeBackupSet());
  const [copied, setCopied] = useState(false);

  const readinessPercent = useMemo(() => {
    const active = Object.values(enabledMap).filter(Boolean).length;
    return Math.round((active / ACCOUNTS.length) * 100);
  }, [enabledMap]);

  const toggleAccount = (id) => {
    setEnabledMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyCodes = async () => {
    await Clipboard.setStringAsync(codes.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Two-Factor Authentication</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.scoreCard}>
        <Text style={styles.label}>2FA READINESS SCORE</Text>
        <Text style={styles.scoreBig}>{readinessPercent}%</Text>
        <Text style={styles.hint}>
          Prefer Authenticator Apps or Passkeys over SMS OTP whenever possible to reduce SIM-swap risk.
        </Text>
      </View>

      <View style={styles.listCard}>
        <Text style={styles.label}>TAP TO TOGGLE ACCOUNT STATUS</Text>
        {ACCOUNTS.map((acc) => {
          const isOn = Boolean(enabledMap[acc.id]);
          return (
            <Pressable
              key={acc.id}
              style={styles.accRow}
              onPress={() => toggleAccount(acc.id)}
            >
              <View style={styles.accCopy}>
                <Text style={styles.accName}>{acc.name}</Text>
                <Text style={styles.accRec}>{acc.recommended}</Text>
              </View>
              <View style={[styles.badge, isOn ? styles.badgeOn : styles.badgeOff]}>
                <Text style={[styles.badgeText, isOn ? styles.textOn : styles.textOff]}>
                  {isOn ? 'ENABLED' : 'PENDING'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.codeCard}>
        <Text style={styles.label}>SAMPLE RECOVERY CODES FORMAT</Text>
        <View style={styles.codesGrid}>
          {codes.map((c) => (
            <Text key={c} style={styles.codeItem}>
              {c}
            </Text>
          ))}
        </View>
        <View style={styles.btnRow}>
          <Pressable
            style={styles.secBtn}
            onPress={() => setCodes(makeBackupSet())}
          >
            <Text style={styles.secBtnText}>Regenerate</Text>
          </Pressable>
          <Pressable style={styles.priBtn} onPress={handleCopyCodes}>
            <Text style={styles.priBtnText}>{copied ? 'Copied' : 'Copy Codes'}</Text>
          </Pressable>
        </View>
      </View>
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
  topTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '800' },
  spacer: { width: 38 },
  scoreCard: {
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
    marginBottom: 8,
  },
  scoreBig: { color: '#4ADE80', fontSize: 28, fontWeight: '800', marginBottom: 4 },
  hint: { color: '#CBD5E1', fontSize: 12.5, lineHeight: 18 },
  listCard: {
    backgroundColor: '#0D213B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    marginBottom: 14,
  },
  accRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(148, 163, 184, 0.12)',
  },
  accCopy: { flex: 1, paddingRight: 10 },
  accName: { color: '#F8FAFC', fontSize: 13.5, fontWeight: '700' },
  accRec: { color: '#94A3B8', fontSize: 11.5, marginTop: 2 },
  badge: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8, borderWidth: 1 },
  badgeOn: {
    backgroundColor: 'rgba(74, 222, 128, 0.14)',
    borderColor: 'rgba(74, 222, 128, 0.45)',
  },
  badgeOff: {
    backgroundColor: 'rgba(251, 191, 36, 0.14)',
    borderColor: 'rgba(251, 191, 36, 0.45)',
  },
  badgeText: { fontSize: 10.5, fontWeight: '800' },
  textOn: { color: '#4ADE80' },
  textOff: { color: '#FBBF24' },
  codeCard: {
    backgroundColor: '#0D213B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  codesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  codeItem: {
    width: '48%',
    backgroundColor: '#071426',
    color: '#E2E8F0',
    paddingVertical: 9,
    textAlign: 'center',
    borderRadius: 10,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: '#223E63',
  },
  btnRow: { flexDirection: 'row', gap: 10 },
  secBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: '#142B4A',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#284A75',
  },
  secBtnText: { color: '#E2E8F0', fontWeight: '700', fontSize: 13 },
  priBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: '#0284C7',
    alignItems: 'center',
  },
  priBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
});