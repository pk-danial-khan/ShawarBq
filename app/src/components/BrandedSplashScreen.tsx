import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  ActivityIndicator,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';

const { width } = Dimensions.get('window');

interface BrandedSplashScreenProps {
  onFinish?: () => void;
  tagline?: string;
}

export default function BrandedSplashScreen({
  onFinish,
  tagline = 'Beyond Basic Bite',
}: BrandedSplashScreenProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    return () => pulseLoop.stop();
  }, [pulseAnim]);

  return (
    <View style={styles.container}>
      <View style={styles.centerContent}>
        {/* Pulsing ShawarBQ Logo */}
        <Animated.View style={[styles.logoContainer, { transform: [{ scale: pulseAnim }] }]}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Wordmark Title */}
        <Text style={styles.title}>ShawarBQ</Text>

        {/* Sleek Tagline */}
        <Text style={styles.tagline}>{tagline.toUpperCase()}</Text>

        {/* Subtle Gold Activity Indicator */}
        <View style={styles.indicatorContainer}>
          <ActivityIndicator size="small" color="#FFC000" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0D0D0D',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 99999,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  logoContainer: {
    width: Math.min(width * 0.45, 180),
    height: Math.min(width * 0.45, 180),
    marginBottom: 20,
    borderRadius: 90,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFC000',
    backgroundColor: '#000000',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    fontFamily: 'Inter_700Bold',
    color: '#FFC000',
    letterSpacing: 2,
    marginBottom: 6,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: 'Inter_600SemiBold',
    color: '#7F7F7F',
    letterSpacing: 3,
    marginBottom: 28,
  },
  indicatorContainer: {
    marginTop: 8,
  },
});
