// app/order-confirmation.tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';

export default function OrderConfirmationScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();
  const { orderCode, isGuest } = useLocalSearchParams<{ orderCode: string, isGuest: string }>();

  const [showGuestPrompt, setShowGuestPrompt] = useState(isGuest === 'true');
  const [orderStatus, setOrderStatus] = useState('pending');
  const [cancelReason, setCancelReason] = useState('');

  React.useEffect(() => {
    if (!orderCode) return;
    const q = query(collection(db, 'orders'), where('orderCode', '==', orderCode));
    const unsub = onSnapshot(q, (snap) => {
      if (!snap.empty) {
        const docData = snap.docs[0].data();
        setOrderStatus(docData.status);
        if (docData.cancelReason) setCancelReason(docData.cancelReason);
      }
    });
    return () => unsub();
  }, [orderCode]);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <View style={styles.content}>
        {orderStatus === 'cancelled' ? (
          <>
            <View style={[styles.iconCircle, { backgroundColor: c.red + '22' }]}>
              <Ionicons name="close-circle" size={80} color={c.red} />
            </View>
            <Text style={[styles.title, { color: c.red }]}>ORDER CANCELLED</Text>
          </>
        ) : (
          <>
            <View style={[styles.iconCircle, { backgroundColor: c.gold + '22' }]}>
              <Ionicons name="checkmark-circle" size={80} color={c.gold} />
            </View>
            <Text style={[styles.title, { color: c.text }]}>
              {orderStatus === 'pending' ? 'ORDER PLACED!' : 
               orderStatus === 'preparing' ? 'PREPARING!' : 
               orderStatus === 'out_for_delivery' ? 'ON THE WAY!' : 'DELIVERED!'}
            </Text>
          </>
        )}
        
        {!!orderCode && (
          <View style={[styles.codeBadge, { backgroundColor: c.cardBg, borderColor: c.gold }]}>
            <Text style={[styles.codeLabel, { color: c.textMuted }]}>ORDER CODE</Text>
            <Text style={[styles.codeValue, { color: c.gold }]}>{orderCode}</Text>
          </View>
        )}

        {orderStatus === 'cancelled' ? (
           <Text style={[styles.subtitle, { color: c.textMuted }]}>
             {cancelReason ? `Reason: ${cancelReason}` : 'Your order was cancelled by the store.'}
           </Text>
        ) : (
           <Text style={[styles.subtitle, { color: c.textMuted }]}>
             {orderStatus === 'pending' ? "Your order has been sent to the kitchen. We'll prepare it fresh and fast!" : 
              orderStatus === 'preparing' ? "The kitchen is currently preparing your order." :
              orderStatus === 'out_for_delivery' ? "Your order is out for delivery." : "Your order has been delivered. Enjoy!"}
           </Text>
        )}

        <Pressable
          onPress={() => router.replace('/(tabs)')}
          style={({ pressed }) => [
            styles.homeBtn,
            { backgroundColor: pressed ? c.goldDim : c.gold, marginBottom: showGuestPrompt ? 24 : 0 },
          ]}
        >
          <Text style={[styles.homeBtnText, { color: c.chipActiveText }]}>
            BACK TO HOME
          </Text>
        </Pressable>

        {showGuestPrompt && (
          <View style={[styles.guestPrompt, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            <Pressable 
              onPress={() => setShowGuestPrompt(false)} 
              style={styles.closePrompt} 
              hitSlop={12}
            >
              <Ionicons name="close" size={16} color={c.textMuted} />
            </Pressable>
            <Ionicons name="gift-outline" size={32} color={c.gold} style={{ marginBottom: 12 }} />
            <Text style={[styles.promptTitle, { color: c.text }]}>Save this order?</Text>
            <Text style={[styles.promptSub, { color: c.textMuted }]}>
              Create an account to easily track your orders and save addresses.
            </Text>
            <Pressable
              onPress={() => router.replace('/(auth)/signup')}
              style={({ pressed }) => [
                styles.signupBtn,
                { backgroundColor: pressed ? c.inputBg : c.bg, borderColor: c.gold }
              ]}
            >
              <Text style={[styles.signupBtnText, { color: c.gold }]}>CREATE ACCOUNT</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 40,
    letterSpacing: 2,
    marginBottom: 16,
  },
  codeBadge: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 24,
  },
  codeLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: 4,
  },
  codeValue: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 32,
    letterSpacing: 4,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 40,
    paddingHorizontal: 10,
  },
  homeBtn: {
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 50,
    width: '100%',
    alignItems: 'center',
  },
  homeBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    letterSpacing: 2,
  },
  // Guest Prompt
  guestPrompt: {
    width: '100%',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    position: 'relative',
  },
  closePrompt: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 4,
  },
  promptTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    marginBottom: 6,
  },
  promptSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  signupBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 50,
    borderWidth: 1,
    width: '100%',
    alignItems: 'center',
  },
  signupBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    letterSpacing: 1,
  },
});
