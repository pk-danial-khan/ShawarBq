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
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const { theme } = useTheme();
  const { totalItems } = useCart();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  
  const { orderType, isLoading } = useOrderType();
  const [pickerVisible, setPickerVisible] = React.useState(false);

  // Show picker on launch if orderType is null
  React.useEffect(() => {
    if (!isLoading && orderType === null) {
      setPickerVisible(true);
    }
  }, [isLoading, orderType]);

  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: c.cardBg,
            borderTopColor: c.cardBorder,
            borderTopWidth: 1,
            height: Platform.OS === 'ios' ? 86 : 72,
            paddingTop: 10,
            paddingBottom: Platform.OS === 'ios' ? 26 : 12,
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

      {/* Floating Order Type Pill */}
      {orderType !== null && (
        <View style={[styles.pillContainer, { top: Math.max(insets.top + 8, 16) }]}>
          <Pressable
            onPress={() => setPickerVisible(true)}
            style={({ pressed }) => [
              styles.pill,
              { 
                backgroundColor: c.cardBg, 
                borderColor: c.cardBorder,
                opacity: pressed ? 0.7 : 1,
              }
            ]}
          >
            <Ionicons 
              name={orderType === 'delivery' ? 'bicycle' : 'walk'} 
              size={14} 
              color={c.gold} 
            />
            <Text style={[styles.pillText, { color: c.text }]}>
              {orderType === 'delivery' ? 'Delivery' : 'Pickup'}
            </Text>
            <Ionicons name="chevron-down" size={14} color={c.textMuted} />
          </Pressable>
        </View>
      )}

      {/* Picker Modal */}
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
  pillContainer: {
    position: 'absolute',
    right: 16,
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  pillText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
});
