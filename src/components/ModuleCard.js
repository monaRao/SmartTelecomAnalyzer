import React from 'react';

import {
  View,
  Text,
  Pressable,
  StyleSheet
} from 'react-native';

import { COLORS } from '../constants/theme';

export default function ModuleCard({
  icon,
  title,
  description,
  onPress
}) {

  return (
    <Pressable
      style={styles.card}
      onPress={onPress}
    >

      <Text style={styles.icon}>
        {icon}
      </Text>

      <View style={styles.content}>

        <Text style={styles.title}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>

      </View>

    </Pressable>
  );
}

const styles = StyleSheet.create({

  card: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 18,
    padding: 18,
    width: '48%',
    minHeight: 175,
    justifyContent: 'space-between',
    marginBottom: 15
  },

  icon: {
    fontSize: 35,
    color: COLORS.primary
  },

  content: {
    marginTop: 15
  },

  title: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8
  },

  description: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 18
  }

});