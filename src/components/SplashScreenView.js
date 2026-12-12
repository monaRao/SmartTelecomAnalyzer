import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
} from 'react-native';

const SPLASH_DURATION_MS = 8000; // ~8 seconds

export default function SplashScreenView({ onFinish }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const horizontalScrollAnim = useRef(new Animated.Value(-22)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 1100,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1100,
          useNativeDriver: true,
        }),
      ])
    );

    const horizontalLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(horizontalScrollAnim, {
          toValue: 22,
          duration: 2400,
          useNativeDriver: true,
        }),
        Animated.timing(horizontalScrollAnim, {
          toValue: -22,
          duration: 2400,
          useNativeDriver: true,
        }),
      ])
    );

    pulseLoop.start();
    horizontalLoop.start();

    const timer = setTimeout(() => {
      pulseLoop.stop();
      horizontalLoop.stop();
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished && onFinish) {
          onFinish();
        }
      });
    }, SPLASH_DURATION_MS);

    return () => {
      clearTimeout(timer);
      pulseLoop.stop();
      horizontalLoop.stop();
    };
  }, [fadeAnim, scaleAnim, pulseAnim, horizontalScrollAnim, onFinish]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.centerBox,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        <Animated.View
          style={[
            styles.logoCircle,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Text style={styles.logoEmoji}>📡</Text>
        </Animated.View>

        <Text style={styles.badge}>REAL-TIME TELEMETRY & DIAGNOSTICS</Text>

        <View style={styles.scrollTrack}>
          <Animated.Text
            style={[
              styles.appName,
              { transform: [{ translateX: horizontalScrollAnim }] },
            ]}
          >
            Smart Telecom Analyzer <Text style={styles.staInline}>(STA)</Text>
          </Animated.Text>
        </View>

        <Text style={styles.tagline}>
          Smart Communication and Network Monitoring System
        </Text>
      </Animated.View>

      <Text style={styles.footerText}>
        Smart Telecommunication and Network Analyzer System
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#0A1628',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 99999,
    elevation: 99999,
  },
  centerBox: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCircle: {
    width: 104,
    height: 104,
    borderRadius: 30,
    backgroundColor: '#13233C',
    borderWidth: 2,
    borderColor: '#38BDF8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  logoEmoji: {
    fontSize: 48,
  },
  badge: {
    color: '#38BDF8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textAlign: 'center',
    marginBottom: 12,
  },
  scrollTrack: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  appName: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  staInline: {
    color: '#38BDF8',
    fontStyle: 'italic',
    fontWeight: '800',
  },
  tagline: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 20,
    letterSpacing: 0.2,
  },
  footerText: {
    position: 'absolute',
    bottom: 36,
    left: 20,
    right: 20,
    color: '#94A3B8',
    fontSize: 12,
    textAlign: 'center',
    letterSpacing: 0.3,
  },
});