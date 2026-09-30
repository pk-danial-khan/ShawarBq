// app/(tabs)/_layout.tsx
import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { useCart } from '@/context/CartContext';
import { View, Text, StyleSheet, Platform, Pressable } from 'react-native';

function CartBadge({ count }: { count: number }) {
  const { theme } = useTheme();
  if (count === 0) return null;
  return (
    <View style={[styles.badge, { backgroundColor: theme.colors.red }]}>
      <Text style={styles.badgeText}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

import OrderTypePicker from '@/components/OrderTypePicker';
import { useOrderType } from '@/context/OrderTypeContext';
import { useAuth } from '@/context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const { theme } = useTheme();
  const { totalItems } = useCart();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  
  const { orderType, isLoading } = useOrderType();
  const { user, isLoading: authLoading } = useAuth();
  const [pickerVisible, setPickerVisible] = React.useState(false);
  const [hasShownOnLoad, setHasShownOnLoad] = React.useState(false);

  // Show picker on launch if orderType is null or user is not logged in
  React.useEffect(() => {
    if (!isLoading && !authLoading && !hasShownOnLoad) {
      if (!user || orderType === null) {
        setTimeout(() => setPickerVisible(true), 1250);
      }
      setHasShownOnLoad(true);
    }
  }, [isLoading, authLoading, hasShownOnLoad, user, orderType]);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: c.cardBg,
            borderTopColor: c.cardBorder,
            borderTopWidth: 1,
            height: Platform.select({ ios: 86, web: 72, default: 72 }),
            paddingTop: Platform.select({ web: 8, default: 10 }),
            paddingBottom: Platform.select({ ios: 26, web: 12, default: 12 }),
          },
          tabBarItemStyle: { paddingBottom: 4 },
          tabBarIconStyle: { marginTop: -2 },
          tabBarActiveTintColor: c.gold,
          tabBarInactiveTintColor: c.textMuted,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            fontFamily: 'Inter_600SemiBold',
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color} size={size} /> }} />
        <Tabs.Screen name="menu" options={{ title: 'Menu', tabBarIcon: ({ color, size }) => <Ionicons name="restaurant" color={color} size={size} /> }} />
        <Tabs.Screen name="cart" options={{ title: 'Cart', tabBarIcon: ({ color, size }) => <View><Ionicons name="cart" color={color} size={size} /><CartBadge count={totalItems} /></View> }} />
        <Tabs.Screen name="orders" options={{ title: 'Orders', tabBarIcon: ({ color, size }) => <Ionicons name="receipt" color={color} size={size} /> }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color} size={size} /> }} />
      </Tabs>

      {/* Global Picker Modal on Launch */}
      <OrderTypePicker 
        visible={pickerVisible} 
        onClose={() => setPickerVisible(false)} 
        forceSelection={orderType === null}
      />
    </>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
});
