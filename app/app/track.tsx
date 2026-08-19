// app/track.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useTheme } from '@/theme/theme';

export default function TrackOrderScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();

  const [orderCode, setOrderCode] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errors, setErrors] = useState({ orderCode: false, phone: false });

  const handleTrack = async () => {
    const newErrors = { orderCode: false, phone: false };
    let hasError = false;

    if (!orderCode.trim()) {
      newErrors.orderCode = true;
      hasError = true;
    }
    if (!phone.trim()) {
      newErrors.phone = true;
      hasError = true;
    }

    setErrors(newErrors);

    if (hasError) {
      setError('Please fill out all required fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const q = query(
        collection(db, 'orders'),
        where('orderCode', '==', orderCode.trim().toUpperCase()),
        where('phone', '==', phone.trim())
      );
      
      const snap = await getDocs(q);
      
      if (snap.empty) {
        setError('No order found with these details. Please check and try again.');
      } else {
        const orderId = snap.docs[0].id;
        router.push(`/order/${orderId}`);
      }
    } catch (err) {
      console.error('Failed to track order:', err);
      setError('An error occurred while tracking. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={c.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: c.text }]}>TRACK ORDER</Text>
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.content}>
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <Ionicons name="search" size={48} color={c.gold} style={{ marginBottom: 16 }} />
            <Text style={[styles.title, { color: c.text }]}>Find Your Order</Text>
            <Text style={[styles.subtitle, { color: c.textMuted }]}>
              Enter your 6-character order code and the phone number used at checkout.
            </Text>
          </View>

          <View style={[styles.inputWrap, { borderColor: errors.orderCode ? c.red : c.cardBorder, backgroundColor: c.inputBg, marginBottom: 16 }]}>
            <Ionicons name="barcode-outline" size={20} color={errors.orderCode ? c.red : c.textMuted} style={{ marginRight: 12 }} />
            <TextInput
              style={[styles.input, { color: c.text }]}
              placeholder={errors.orderCode ? "Order Code is required" : "Order Code (e.g. A1B2C3)"}
              placeholderTextColor={errors.orderCode ? c.red : c.textMuted}
              value={orderCode}
              onChangeText={(val) => { setOrderCode(val); if(errors.orderCode) setErrors({...errors, orderCode: false}); setError(''); }}
              autoCapitalize="characters"
              maxLength={6}
            />
          </View>

          <View style={[styles.inputWrap, { borderColor: errors.phone ? c.red : c.cardBorder, backgroundColor: c.inputBg, marginBottom: 24 }]}>
            <Ionicons name="call-outline" size={20} color={errors.phone ? c.red : c.textMuted} style={{ marginRight: 12 }} />
            <TextInput
              style={[styles.input, { color: c.text }]}
              placeholder={errors.phone ? "Phone Number is required" : "Phone Number"}
              placeholderTextColor={errors.phone ? c.red : c.textMuted}
              value={phone}
              onChangeText={(val) => { setPhone(val); if(errors.phone) setErrors({...errors, phone: false}); setError(''); }}
              keyboardType="phone-pad"
            />
          </View>

          {!!error && (
            <Text style={[styles.errorText, { color: c.red }]}>{error}</Text>
          )}

          <Pressable
            onPress={handleTrack}
            disabled={loading}
            style={({ pressed }) => [
              styles.trackBtn,
              { backgroundColor: pressed ? c.goldDim : c.gold, opacity: loading ? 0.8 : 1 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={c.chipActiveText} size="small" />
            ) : (
              <Text style={[styles.trackBtnText, { color: c.chipActiveText }]}>TRACK NOW</Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 24,
    letterSpacing: 2,
    flex: 1,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 16,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    height: 56,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  trackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 50,
  },
  trackBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    letterSpacing: 2,
  },
});
