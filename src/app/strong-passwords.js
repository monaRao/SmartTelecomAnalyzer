import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';

const COMMON_PATTERNS = [
  '1234',
  '12345',
  '123456',
  'password',
  'pass@123',
  'qwerty',
  'abc123',
  'admin',
  'pakistan',
];

function evaluatePassword(pwd = '') {
  if (!pwd.length) {
    return {
      score: 0,
      label: 'Empty',
      color: '#64748B',
      entropy: 0,
      crackTime: '—',
      checks: [
        { id: 'len', text: 'At least 8 characters', ok: false },
        { id: 'up', text: 'Uppercase letter (A-Z)', ok: false },
        { id: 'lo', text: 'Lowercase letter (a-z)', ok: false },
        { id: 'num', text: 'Number (0-9)', ok: false },
        { id: 'sym', text: 'Special symbol (!@#$%)', ok: false },
        { id: 'pat', text: 'No common words or 3x repeated chars', ok: true },
      ],
    };
  }

  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasNumber = /[0-9]/.test(pwd);
  const hasSymbol = /[^A-Za-z0-9]/.test(pwd);
  const minLen8 = pwd.length >= 8;
  const lower = pwd.toLowerCase();
  const hasCommon = COMMON_PATTERNS.some((p) => lower.includes(p));
  const hasRepeat = /(.)\1{2,}/.test(pwd);
  const cleanPattern = !hasCommon && !hasRepeat;

  const checks = [
    { id: 'len', text: 'At least 8 characters', ok: minLen8 },
    { id: 'up', text: 'Uppercase letter (A-Z)', ok: hasUpper },
    { id: 'lo', text: 'Lowercase letter (a-z)', ok: hasLower },
    { id: 'num', text: 'Number (0-9)', ok: hasNumber },
    { id: 'sym', text: 'Special symbol (!@#$%)', ok: hasSymbol },
    { id: 'pat', text: 'No common words or 3x repeated chars', ok: cleanPattern },
  ];

  let pool = 0;
  if (hasLower) pool += 26;
  if (hasUpper) pool += 26;
  if (hasNumber) pool += 10;
  if (hasSymbol) pool += 32;
  if (!pool) pool = 26;

  const entropy = Math.round(pwd.length * Math.log2(pool));
  const passedCount = checks.filter((c) => c.ok).length;

  let score = Math.round((passedCount / 6) * 80);
  if (pwd.length >= 10) score += 10;
  if (entropy >= 50) score += 10;
  if (hasCommon) score = Math.min(score, 20);
  if (hasRepeat) score = Math.max(5, score - 15);
  score = Math.max(5, Math.min(100, score));

  let label = 'Weak';
  let color = '#F87171';
  if (score >= 80 && cleanPattern && minLen8) {
    label = 'Strong';
    color = '#4ADE80';
  } else if (score >= 50) {
    label = 'Moderate';
    color = '#FBBF24';
  }

  const secs = Math.pow(pool, pwd.length) / 2 / 1e10;
  let crackTime = 'Instant';
  if (secs >= 31536000 * 100) crackTime = 'Centuries';
  else if (secs >= 31536000) crackTime = `${Math.round(secs / 31536000)} yrs`;
  else if (secs >= 86400) crackTime = `${Math.round(secs / 86400)} days`;
  else if (secs >= 3600) crackTime = `${Math.round(secs / 3600)} hrs`;
  else if (secs >= 60) crackTime = `${Math.round(secs / 60)} mins`;
  else if (secs >= 1) crackTime = `${Math.round(secs)} secs`;

  return { score, label, color, entropy, crackTime, checks };
}

function buildRandomPassword(length = 8) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const nums = '23456789';
  const syms = '!@#$%^&*_-+=';
  const all = upper + lower + nums + syms;

  const pick = (str) => str[Math.floor(Math.random() * str.length)];
  const chars = [pick(upper), pick(lower), pick(nums), pick(syms)];
  while (chars.length < length) {
    chars.push(pick(all));
  }
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

export default function StrongPasswordsScreen() {
  const [password, setPassword] = useState('');
  const [hidden, setHidden] = useState(true);
  const [copiedMsg, setCopiedMsg] = useState('');

  const analysis = useMemo(() => evaluatePassword(password), [password]);

  const handleGenerate = () => {
    const nextPwd = buildRandomPassword(8);
    setPassword(nextPwd);
    setHidden(false);
    setCopiedMsg('');
  };

  const handleCopy = async () => {
    if (!password) return;
    await Clipboard.setStringAsync(password);
    setCopiedMsg('Copied to clipboard');
    setTimeout(() => setCopiedMsg(''), 2000);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Strong Passwords</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.inputCard}>
        <Text style={styles.label}>ANALYZE PASSWORD (LOCAL ONLY)</Text>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={(t) => {
              setPassword(t);
              setCopiedMsg('');
            }}
            placeholder="Enter or generate password..."
            placeholderTextColor="#64748B"
            secureTextEntry={hidden}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Pressable style={styles.smallBtn} onPress={() => setHidden((h) => !h)}>
            <Text style={styles.smallBtnText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        </View>

        <View style={styles.actionRow}>
          <Pressable style={styles.genBtn} onPress={handleGenerate}>
            <Text style={styles.genBtnText}>Generate 8-Char</Text>
          </Pressable>
          <Pressable style={styles.copyBtn} onPress={handleCopy}>
            <Text style={styles.copyBtnText}>{copiedMsg || 'Copy'}</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.meterCard}>
        <View style={styles.meterHeader}>
          <Text style={[styles.strengthLabel, { color: analysis.color }]}>
            {analysis.label}
          </Text>
          <Text style={styles.scoreText}>{analysis.score}/100</Text>
        </View>

        <View style={styles.barTrack}>
          <View
            style={[
              styles.barFill,
              { width: `${analysis.score}%`, backgroundColor: analysis.color },
            ]}
          />
        </View>

        <View style={styles.statsRow}>
          <Text style={styles.statText}>Entropy: {analysis.entropy} bits</Text>
          <Text style={styles.statText}>Est. Crack: {analysis.crackTime}</Text>
        </View>
      </View>

      <View style={styles.checkCard}>
        <Text style={styles.label}>SECURITY CHECKS</Text>
        {analysis.checks.map((c) => (
          <View key={c.id} style={styles.checkRow}>
            <Text style={{ color: c.ok ? '#4ADE80' : '#94A3B8', fontWeight: '800' }}>
              {c.ok ? '✓' : '○'}
            </Text>
            <Text style={[styles.checkText, c.ok && styles.checkPassed]}>
              {c.text}
            </Text>
          </View>
        ))}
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
  topTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  spacer: { width: 38 },
  inputCard: {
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
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    backgroundColor: '#071426',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#254670',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
  },
  smallBtn: {
    backgroundColor: '#152E4F',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2A4F7D',
  },
  smallBtnText: { color: '#E2E8F0', fontSize: 12.5, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  genBtn: {
    flex: 1,
    backgroundColor: '#0284C7',
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
  },
  genBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  copyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#132946',
    borderWidth: 1,
    borderColor: '#2A4F7D',
    alignItems: 'center',
  },
  copyBtnText: { color: '#7DD3FC', fontSize: 13, fontWeight: '700' },
  meterCard: {
    backgroundColor: '#0D213B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    marginBottom: 14,
  },
  meterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  strengthLabel: { fontSize: 18, fontWeight: '800' },
  scoreText: { color: '#F8FAFC', fontSize: 14, fontWeight: '700' },
  barTrack: {
    height: 9,
    borderRadius: 999,
    backgroundColor: '#183254',
    overflow: 'hidden',
    marginBottom: 10,
  },
  barFill: { height: '100%', borderRadius: 999 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statText: { color: '#CBD5E1', fontSize: 12, fontWeight: '600' },
  checkCard: {
    backgroundColor: '#0D213B',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 7,
  },
  checkText: { color: '#94A3B8', fontSize: 13, flex: 1 },
  checkPassed: { color: '#F1F5F9', fontWeight: '600' },
});