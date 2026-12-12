import React from 'react';

import {
  View,
  Text,
  StyleSheet,
  ScrollView
} from 'react-native';

import { COLORS } from '../../constants/theme';

export default function Security() {

  const tips = [
    'Use strong passwords.',
    'Avoid unsecured public Wi-Fi.',
    'Never share your OTP.',
    'Keep your mobile software updated.',
    'Avoid suspicious links.'
  ];

  return (

    <ScrollView style={styles.container}>

      <Text style={styles.title}>
        Information Security
      </Text>

      <Text style={styles.subtitle}>
        Protect your mobile and personal data.
      </Text>

      {tips.map((tip, index) => (

        <View key={index} style={styles.card}>

          <Text style={styles.tip}>
            🛡️ {tip}
          </Text>

        </View>

      ))}

    </ScrollView>

  );

}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 20
  },

  title: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: 'bold',
    marginTop: 30
  },

  subtitle: {
    color: COLORS.muted,
    marginVertical: 15
  },

  card: {
    backgroundColor: COLORS.card,
    padding: 18,
    borderRadius: 12,
    marginVertical: 8
  },

  tip: {
    color: COLORS.white,
    fontSize: 15
  }

});