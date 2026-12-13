import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
} from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';

const STEPS = [
  { id: 'os', title: 'Check OS security & system patches in device Settings.' },
  { id: 'app', title: 'Install latest app build / store update for bug & security fixes.' },
  { id: 'unused', title: 'Uninstall unused apps that no longer receive updates.' },
];

export default function SoftwareUpdatesScreen() {
  const [done, setDone] = useState({ os: false, app: false, unused: false });

  const toggle = (id) => setDone((p) => ({ ...p, [id]: !p[id] }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Software Updates</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>ENVIRONMENT DETAILS</Text>
        <View style={styles.row}>
          <Text style={styles.k}>Platform</Text>
          <Text style={styles.v}>{Platform.OS.toUpperCase()}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.k}>Platform Version</Text>
          <Text style={styles.v}>{String(Platform.Version)}</Text>
        </View>
        <View style={[styles.row, { borderBottomWidth: 0 }]}>
          <Text style={styles.k}>App Version</Text>
          <Text style={styles.v}>{Constants.expoConfig?.version || '1.0.1'}</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>UPDATE HYGIENE CHECKLIST</Text>
        {STEPS.map((s) => {
          const checked = Boolean(done[s.id]);
          return (
            <Pressable key={s.id} style={styles.checkRow} onPress={() => toggle(s.id)}>
              <Text style={{ color: checked ? '#4ADE80' : '#94A3B8', fontWeight: '800' }}>
                {checked ? '✓' : '○'}
              </Text>
              <Text style={[styles.checkText, checked && styles.doneText]}>{s.title}</Text>
            </Pressable>
          );
        })}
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
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkText: { color: '#CBD5E1', fontSize: 13, flex: 1, lineHeight: 18 },
  doneText: { color: '#FFFFFF', fontWeight: '600' },
});