import React from 'react';

import {
  View,
  Text,
  StyleSheet
} from 'react-native';

import { router } from 'expo-router';

import PrimaryButton from '../../components/PrimaryButton';

import { COLORS } from '../../constants/theme';

export default function WelcomeScreen() {

  return (

    <View style={styles.container}>

      <Text style={styles.logo}>📡</Text>

      <Text style={styles.title}>
        Smart Telecom Analyzer
      </Text>

      <Text style={styles.subtitle}>
        Smart Communication and
        Network Monitoring System
      </Text>

      <View style={styles.buttons}>

        <PrimaryButton
          title="Login"
          onPress={() => router.push('/(auth)/login')}
        />

        <PrimaryButton
          title="Create New Account"
          onPress={() => router.push('/(auth)/signup')}
        />

      </View>

    </View>

  );

}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    padding: 25
  },

  logo: {
    fontSize: 65,
    textAlign: 'center',
    marginBottom: 20
  },

  title: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: 'bold',
    textAlign: 'center'
  },

  subtitle: {
    color: COLORS.muted,
    fontSize: 15,
    textAlign: 'center',
    marginTop: 15,
    lineHeight: 24
  },

  buttons: {
    marginTop: 45
  }

});