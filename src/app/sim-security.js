import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Linking,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';

const USSD_CODES = [
  { code: '*#21#', label: 'Check unconditional call forwarding status' },
  { code: '*#62#', label: 'Check forwarding when unreachable / no signal' },
  { code: '##002#', label: 'Cancel all active call forwarding rules (carrier dependent)' },
];

export default function SimSecurityScreen() {
  const [copiedCode, setCopiedCode] = useState('');

  const handleCopyCode = async (code) => {
    await Clipboard.setStringAsync(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const openDialerWithCode = async (code) => {
    const encoded = encodeURIComponent(code);
    const url = `tel:${encoded}`;
    const supported = await Linking.canOpenURL(url).catch(() => false);
    if (supported) {
      await Linking.openURL(url);
    } else {
      await handleCopyCode(code);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>SIM Security</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>FORWARDING & USSD CHECK CODES</Text>
        <Text style={styles.sub}>
          Tap Dial to open your phone dialer, or Copy to paste manually. Availability varies by carrier/device.
        </Text>

        {USSD_CODES.map((item) => (
          <View key={item.code} style={styles.ussdBox}>
            <View style={styles.ussdTop}>
              <Text style={styles.codeBadge}>{item.code}</Text>
              <View style={styles.ussdActions}>
                <Pressable style={styles.miniBtn} onPress={() => handleCopyCode(item.code)}>
                  <Text style={styles.miniBtnText}>
                    {copiedCode === item.code ? 'Copied' : 'Copy'}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.dialBtn}
                  onPress={() => openDialerWithCode(item.code)}
                >
                  <Text style={styles.dialBtnText}>Dial</Text>
                </Pressable>
              </View>
            </View>
            <Text style={styles.ussdDesc}>{item.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>SIM PROTECTION STEPS</Text>
        <Text style={styles.bullet}>• Enable SIM PIN lock so nobody can use your SIM in another phone after a reboot.</Text>
        <Text style={styles.bullet}>• Keep your official carrier helpline ready to block the SIM immediately if lost or swapped.</Text>
        <Text style={styles.bullet}>• Never share OTPs or SIM replacement PINs with callers claiming to be support.</Text>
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
    marginBottom: 8,
  },
  sub: { color: '#CBD5E1', fontSize: 12.5, lineHeight: 18, marginBottom: 12 },
  ussdBox: {
    backgroundColor: '#071426',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#223E63',
    marginBottom: 10,
  },
  ussdTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  codeBadge: { color: '#38BDF8', fontSize: 15, fontWeight: '800' },
  ussdActions: { flexDirection: 'row', gap: 8 },
  miniBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#142B4A',
    borderWidth: 1,
    borderColor: '#284A75',
  },
  miniBtnText: { color: '#E2E8F0', fontSize: 11.5, fontWeight: '700' },
  dialBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#0284C7',
  },
  dialBtnText: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '700' },
  ussdDesc: { color: '#CBD5E1', fontSize: 12.5 },
  bullet: { color: '#CBD5E1', fontSize: 13, marginBottom: 8, lineHeight: 18 },
});