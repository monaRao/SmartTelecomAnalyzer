import React from 'react';

import {
  View,
  Text,
  StyleSheet
} from 'react-native';

import { COLORS } from '../../constants/theme';

export default function SIMSecurity() {

  return (

    <View style={styles.container}>

      <Text style={styles.title}>
        SIM Security
      </Text>

      <Text style={styles.icon}>
        📱
      </Text>

      <View style={styles.card}>

        <Text style={styles.heading}>
          Protect Your SIM
        </Text>

        <Text style={styles.text}>
          • Never share your OTP.
        </Text>

        <Text style={styles.text}>
          • Use SIM PIN protection.
        </Text>

        <Text style={styles.text}>
          • Report suspicious SIM activity.
        </Text>

        <Text style={styles.text}>
          • Contact your mobile operator
          if your SIM suddenly stops working.
        </Text>

      </View>

    </View>

  );

}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    justifyContent: 'center'
  },

  title: {
    color: COLORS.white,
    fontSize: 26,
    fontWeight: 'bold'
  },

  icon: {
    fontSize: 60,
    marginVertical: 20
  },

  card: {
    backgroundColor: COLORS.card,
    padding: 20,
    borderRadius: 15
  },

  heading: {
    color: COLORS.primary,
    fontSize: 20,
    marginBottom: 15
  },

  text: {
    color: COLORS.white,
    lineHeight: 25,
    marginBottom: 10
  }

});