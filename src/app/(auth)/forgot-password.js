import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  ScrollView,
  Platform
} from 'react-native';
import { router } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import FormInput from '../../components/FormInput';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../constants/theme';
import { auth } from '../../config/firebase';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleReset() {
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      Alert.alert('Error', 'Enter your email address.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      Alert.alert(
        'Reset Link Sent',
        'Check your email inbox (and spam folder) for password reset instructions.',
        [
          {
            text: 'Back to Login',
            onPress: () => router.replace('/(auth)/login')
          }
        ]
      );
    } catch (error) {
      let message = 'Could not send reset email. Please try again.';
      if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-email') {
        message = 'No account found with this email address.';
      }
      Alert.alert('Reset Failed', message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Forgot Password?</Text>
        <Text style={styles.subtitle}>
          Enter your email address to reset your password.
        </Text>

        <FormInput
          label="Email Address"
          placeholder="Enter registered email"
          value={email}
          onChangeText={setEmail}
        />

        <PrimaryButton
          title="Reset Password"
          onPress={handleReset}
          loading={loading}
        />

        <Text
          style={styles.link}
          onPress={() => router.replace('/(auth)/login')}
        >
          Back to Login
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: COLORS.background
  },
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    padding: 25
  },
  title: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: 'bold'
  },
  subtitle: {
    color: COLORS.muted,
    marginVertical: 20,
    lineHeight: 23
  },
  link: {
    color: COLORS.primary,
    textAlign: 'center',
    marginTop: 20
  }
});