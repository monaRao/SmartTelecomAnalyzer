import React from 'react';

import {
  View,
  Text,
  TextInput,
  StyleSheet
} from 'react-native';

import { COLORS } from '../constants/theme';

export default function FormInput({
  label,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false
}) {

  return (
    <View style={styles.container}>

      <Text style={styles.label}>
        {label}
      </Text>

      <TextInput
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={COLORS.muted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        autoCapitalize="none"
      />

    </View>
  );
}

const styles = StyleSheet.create({

  container: {
    marginBottom: 16
  },

  label: {
    color: COLORS.white,
    fontSize: 14,
    marginBottom: 8
  },

  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 15,
    color: COLORS.white,
    fontSize: 15
  }

});