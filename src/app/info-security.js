import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { COLORS } from '../constants/theme';

const SECURITY_ITEMS = [
  {
    key: 'passwords',
    title: 'Strong Passwords',
    subtitle: 'Strength meter, entropy & generator',
    icon: '***',
    route: '/strong-passwords',
  },
  {
    key: '2fa',
    title: 'Two-Factor Authentication',
    subtitle: '2FA readiness score & backup codes',
    icon: '🛡️',
    route: '/two-factor-auth',
  },
  {
    key: 'wifi',
    title: 'Secure Wi-Fi',
    subtitle: 'Live connection & network safety check',
    icon: '📶',
    route: '/secure-wifi',
  },
  {
    key: 'updates',
    title: 'Software Updates',
    subtitle: 'Runtime version & update hygiene check',
    icon: '⬇️',
    route: '/software-updates',
  },
  {
    key: 'sim',
    title: 'SIM Security',
    subtitle: 'SIM PIN, forwarding USSD & safety steps',
    icon: '🪪',
    route: '/sim-security',
  },
];

export default function InfoSecurityScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backIcon}>←</Text>
        </Pressable>
        <Text style={styles.topTitle}>Information Security</Text>
        <View style={styles.spacer} />
      </View>

      <Text style={styles.heading}>Telecom Security Center</Text>
      <Text style={styles.subHeading}>
        Protect your mobile network, SIM and personal information.
      </Text>

      <View style={styles.listWrap}>
        {SECURITY_ITEMS.map((item) => (
          <Pressable
            key={item.key}
            style={({ pressed }) => [styles.rowCard, pressed && styles.rowPressed]}
            onPress={() => router.push(item.route)}
          >
            <View style={styles.iconBox}>
              <Text style={styles.iconText}>{item.icon}</Text>
            </View>
            <View style={styles.copyWrap}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowSub}>{item.subtitle}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}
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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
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
  backIcon: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  topTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  spacer: {
    width: 38,
  },
  heading: {
    color: '#38BDF8',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  subHeading: {
    color: '#CBD5E1',
    fontSize: 13.5,
    lineHeight: 19,
    marginBottom: 20,
  },
  listWrap: {
    gap: 12,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D213B',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1E3A5F',
    paddingVertical: 15,
    paddingHorizontal: 14,
  },
  rowPressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(56, 189, 248, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    color: '#38BDF8',
    fontSize: 15,
    fontWeight: '800',
  },
  copyWrap: {
    flex: 1,
    paddingRight: 8,
  },
  rowTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  rowSub: {
    color: '#94A3B8',
    fontSize: 12,
    marginTop: 2,
  },
  chevron: {
    color: '#94A3B8',
    fontSize: 22,
    fontWeight: '600',
  },
});