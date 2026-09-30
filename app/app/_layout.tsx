// app/_layout.tsx
import Toast, { BaseToast } from 'react-native-toast-message';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { View, Platform } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  BebasNeue_400Regular,
} from '@expo-google-fonts/bebas-neue';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';

import { ThemeProvider, useTheme } from '@/theme/theme';
import { CartProvider } from '@/context/CartContext';
import { AuthProvider } from '@/context/AuthContext';
import { OrderTypeProvider } from '@/context/OrderTypeContext';

import Head from 'expo-router/head';

import React, { useState, useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { collection, query, limit, getDocs } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useAuth } from '@/context/AuthContext';
import BrandedSplashScreen from '@/src/components/BrandedSplashScreen';

SplashScreen.preventAutoHideAsync();

function RootLayoutNav() {
  const { theme } = useTheme();

  return (
    <>
      <Head>
        <title>ShawarBQ | Best BBQ & Shawarma in Bahria Town, Lahore</title>
        <meta
          name="description"
          content="Order live from ShawarBQ Bahria Town, Lahore. Fresh BBQ, Shawarmas, and Naans delivered to your doorstep."
        />
        <meta property="og:site_name" content="ShawarBQ" />
        <meta property="og:title" content="ShawarBQ | Best BBQ & Shawarma in Bahria Town, Lahore" />
        <meta
          property="og:description"
          content="Order live from ShawarBQ Bahria Town, Lahore. Fresh BBQ, Shawarmas, and Naans delivered to your doorstep."
        />
        <meta property="og:type" content="restaurant" />
        <meta property="og:image" content="/assets/splash-icon.png" />
      </Head>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}

function MainApp() {
  const { theme } = useTheme();
  const c = theme.colors;
  const { loading: authLoading } = useAuth();
  const [firestoreReady, setFirestoreReady] = useState(false);
  const [splashVisible, setSplashVisible] = useState(true);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let isMounted = true;
    async function checkInitialFirestore() {
      try {
        const q = query(collection(db, 'menuItems'), limit(1));
        await getDocs(q);
      } catch (e) {
        // Continue if offline or rules apply
      } finally {
        if (isMounted) {
          setFirestoreReady(true);
        }
      }
    }
    checkInitialFirestore();
    return () => {
      isMounted = false;
    };
  }, []);

  const isReady = !authLoading && firestoreReady;

  useEffect(() => {
    if (isReady && splashVisible) {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 450,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => {
        setSplashVisible(false);
      });
    }
  }, [isReady, splashVisible, fadeAnim]);

  return (
    <View style={styles.mainContainer}>
      <RootLayoutNav />
      {splashVisible && (
        <Animated.View
          pointerEvents={isReady ? 'none' : 'auto'}
          style={[StyleSheet.absoluteFill, { opacity: fadeAnim, zIndex: 99999 }]}
        >
          <BrandedSplashScreen />
        </Animated.View>
      )}
      <Toast 
        config={{
          success: (props) => (
            <BaseToast
              {...props}
              style={{ borderLeftColor: c.gold, backgroundColor: c.cardBg }}
              contentContainerStyle={{ paddingHorizontal: 15 }}
              text1Style={{
                fontSize: 15,
                fontFamily: 'Inter_600SemiBold',
                color: c.text
              }}
            />
          )
        }}
      />
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BebasNeue_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const onLayoutRootView = useCallback(async () => {
    if (fontsLoaded || fontError) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (Platform.OS !== 'web' && !fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider>
      <AuthProvider>
        <OrderTypeProvider>
          <CartProvider>
            <View style={{ flex: 1, backgroundColor: '#0D0D0D' }} onLayout={onLayoutRootView}>
              <MainApp />
            </View>
          </CartProvider>
        </OrderTypeProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#0D0D0D',
  },
});
