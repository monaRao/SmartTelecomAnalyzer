import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator
} from 'react-native';
import { COLORS } from '../constants/theme';

export default function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false
}) {
  const isInactive = loading || disabled;

  return (
    <Pressable
      style={[
        styles.button,
        isInactive && styles.disabledButton
      ]}
      onPress={onPress}
      disabled={isInactive}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.background} />
      ) : (
        <Text style={styles.text}>{title}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: COLORS.primary,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginVertical: 8
  },
  disabledButton: {
    opacity: 0.6
  },
  text: {
    color: COLORS.background,
    fontSize: 16,
    fontWeight: 'bold'
  }
});