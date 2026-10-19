// app/checkout.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  TouchableOpacity,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import * as Notifications from 'expo-notifications';
import { useTheme } from '@/theme/theme';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useOrderType } from '@/context/OrderTypeContext';
import { db, functions } from '@/firebase/config';
import { BRAND } from '@/constants/brand';

const ZONES = [
  { label: 'Bahria Homes', fee: 0 },
  { label: 'Sector E / Violet', fee: 60 },
  { label: 'Sector D & C', fee: 120 },
  { label: 'Sector B & A', fee: 180 },
  { label: 'Outside Bahria Town', fee: 250 },
];

export default function CheckoutScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();
  const { user } = useAuth();
  const { state, subtotal, dispatch } = useCart();
  const { orderType } = useOrderType();

  const [loadingData, setLoadingData] = useState(true);
  
  // Form State
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedZoneIndex, setSelectedZoneIndex] = useState(0);
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [detailedAddress, setDetailedAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; address?: string }>({});

  const [acceptingOrders, setAcceptingOrders] = useState(true);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'store'), (snap) => {
      if (snap.exists()) {
        setAcceptingOrders(snap.data().acceptingOrders ?? true);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (user) {
      setName(user.displayName || user.email?.split('@')[0] || '');
      let cancelled = false;
      (async () => {
        try {
          const snap = await getDoc(doc(db, 'users', user.uid));
          if (!cancelled && snap.exists()) {
            const data = snap.data();
            setPhone(data.phone || '');
          }
        } catch (err) {
          console.error('Failed to load user data', err);
        } finally {
          if (!cancelled) setLoadingData(false);
        }
      })();
      return () => { cancelled = true; };
    } else {
      setLoadingData(false);
    }
  }, [user]);

  const handlePlaceOrder = async () => {
    if (!acceptingOrders) {
      Alert.alert('Store Closed', 'Sorry, we are not accepting orders right now.');
      return;
    }

    if (state.items.length === 0) {
      Alert.alert('Empty Cart', 'Your cart is empty. Please add items before placing an order.');
      return;
    }

    if (subtotal < 1000) {
      Alert.alert('Minimum Order', 'A minimum order amount of PKR 1,000 is required.');
      return;
    }

    const newErrors: { name?: string; phone?: string; address?: string } = {};
    let hasError = false;

    const trimmedName = name.trim();
    if (!trimmedName || trimmedName.length < 3) {
      newErrors.name = 'Please enter your full name (at least 3 letters)';
      hasError = true;
    }

    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    const pakPhoneRegex = /^((\+92)?|0)3[0-9]{9}$/;
    if (!cleanPhone || !pakPhoneRegex.test(cleanPhone)) {
      newErrors.phone = 'Please enter a valid mobile number (e.g. 03294015523)';
      hasError = true;
    }

    let finalAddress = '';
    let deliveryFee = 0;
    let zoneName = '';
    if (orderType === 'delivery') {
      finalAddress = detailedAddress.trim();
      if (!finalAddress || finalAddress.length < 8) {
        newErrors.address = 'Please enter a complete delivery address (at least 8 characters)';
        hasError = true;
      }
      zoneName = ZONES[selectedZoneIndex].label;
      deliveryFee = ZONES[selectedZoneIndex].fee;
    }

    setErrors(newErrors);

    if (hasError) {
      return;
    }

    setPlacingOrder(true);
    
    try {
      // 1. Capture Push Token (best effort)
      let pushToken = null;
      try {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const { status } = await Notifications.requestPermissionsAsync();
          finalStatus = status;
        }
        if (finalStatus === 'granted') {
          const tokenData = await Notifications.getExpoPushTokenAsync();
          pushToken = tokenData.data;
        }
      } catch (e) {
        // Silently ignore push token errors - note: remote push delivery only works in Expo Go on iOS currently
      }

      // 2. Build order payload
      const orderPayload = {
        orderType: orderType,
        items: state.items.map(i => ({ 
          id: i.dbId || i.id, // Fallback to i.id for backward compatibility with old carts
          name: i.name, 
          qty: i.quantity,
          // carts saved before `weight` existed encode it in the cart id suffix
          weight: i.weight || (i.id.endsWith('__HALF_KG') ? 'HALF_KG' : i.id.endsWith('__1KG') ? '1KG' : null),
        })),
        phone: phone.trim(),
        notes: notes.trim(),
        pushToken,
        guestName: name.trim(),
        address: orderType === 'delivery' ? finalAddress : undefined,
        zone: orderType === 'delivery' ? zoneName : undefined,
        deliveryFee: orderType === 'delivery' ? deliveryFee : 0,
      };

      // 3. Call the secure Cloud Function
      const createOrder = httpsCallable(functions, 'createOrder');
      const result = await createOrder(orderPayload);
      const { orderCode } = result.data as { orderCode: string };
      
      dispatch({ type: 'CLEAR' });
      router.replace({ pathname: '/order-confirmation', params: { orderCode, isGuest: user ? 'false' : 'true' } } as any);
    } catch (error) {
      console.error('Order placement failed:', error);
      const code = (error as any)?.code as string | undefined;
      const known = ['functions/not-found', 'functions/invalid-argument', 'functions/failed-precondition'];
      const msg = code && known.includes(code) && (error as any)?.message
        ? (error as any).message
        : 'Failed to place order. Please check your connection and try again.';
      Alert.alert('Order Failed', msg);
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loadingData) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.bg, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={c.gold} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <Head>
        <title>Checkout | ShawarBQ Bahria Town Lahore</title>
        <meta
          name="description"
          content="Complete your order for delicious Shawarma and BBQ at ShawarBQ Bahria Town Lahore."
        />
        <meta property="og:title" content="Checkout | ShawarBQ Bahria Town Lahore" />
      </Head>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={[styles.header, { backgroundColor: c.cardBg, borderBottomColor: c.cardBorder }]}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={24} color={c.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: c.text }]}>Checkout</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          
          {/* ── Contact Details ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.text }]}>Contact Details</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              <View style={[styles.inputWrap, { borderColor: errors.name ? c.red : c.cardBorder, backgroundColor: c.inputBg, marginBottom: errors.name ? 4 : 12 }]}>
                <Ionicons name="person-outline" size={16} color={errors.name ? c.red : c.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.input, { color: c.text }]}
                  placeholder="Full Name (e.g. Ali Ahmed)"
                  placeholderTextColor={c.textMuted}
                  value={name}
                  onChangeText={(val) => { setName(val); if(errors.name) setErrors(prev => ({...prev, name: undefined})); }}
                />
              </View>
              {errors.name ? (
                <Text style={{ color: c.red, fontSize: 11, fontFamily: 'Inter_500Medium', marginBottom: 10, marginLeft: 4 }}>
                  {errors.name}
                </Text>
              ) : null}

              <View style={[styles.inputWrap, { borderColor: errors.phone ? c.red : c.cardBorder, backgroundColor: c.inputBg }]}>
                <Ionicons name="call-outline" size={16} color={errors.phone ? c.red : c.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.input, { color: c.text }]}
                  placeholder="Mobile (e.g. 03294015523)"
                  placeholderTextColor={c.textMuted}
                  value={phone}
                  onChangeText={(val) => { setPhone(val); if(errors.phone) setErrors(prev => ({...prev, phone: undefined})); }}
                  keyboardType="phone-pad"
                />
              </View>
              {errors.phone ? (
                <Text style={{ color: c.red, fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 4, marginLeft: 4 }}>
                  {errors.phone}
                </Text>
              ) : null}
            </View>
          </View>

          {/* ── Address (Delivery) or Pickup Location ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.text }]}>
              {orderType === 'delivery' ? 'Delivery Address' : 'Pickup Location'}
            </Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              
              {orderType === 'pickup' ? (
                <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                  <Ionicons name="location" size={32} color={c.gold} style={{ marginBottom: 8 }} />
                  <Text style={[styles.pickupText, { color: c.text }]}>{BRAND.name}</Text>
                  <Text style={[styles.pickupSub, { color: c.textMuted }]}>{BRAND.address}</Text>
                  <View style={[styles.timeBadge, { backgroundColor: '#FEE2E2' }]}>
                    <Ionicons name="time-outline" size={16} color={c.gold} />
                    <Text style={[styles.timeText, { color: c.gold }]}>Ready in 20-30 min</Text>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={{ fontFamily: 'Inter_500Medium', color: c.textMuted, fontSize: 12, marginBottom: 6, marginTop: 4 }}>Select (Area/Sector)</Text>
                  
                  <Pressable 
                    onPress={() => setShowZoneModal(true)}
                    style={[styles.inputWrap, { borderColor: c.cardBorder, backgroundColor: c.inputBg, justifyContent: 'center' }]}
                  >
                    <Text style={{ color: c.text, fontSize: 14 }}>
                      {ZONES[selectedZoneIndex].label} (PKR {ZONES[selectedZoneIndex].fee})
                    </Text>
                    <Ionicons name="chevron-down" size={16} color={c.textMuted} style={{ position: 'absolute', right: 12 }} />
                  </Pressable>

                  {/* Custom Zone Modal */}
                  <Modal visible={showZoneModal} transparent animationType="fade">
                    <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }} onPress={() => setShowZoneModal(false)}>
                      <Pressable style={{ backgroundColor: c.cardBg, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: c.cardBorder }}>
                        <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: c.cardBorder }}>
                          <Text style={{ color: c.text, fontSize: 16, fontFamily: 'Inter_600SemiBold', textAlign: 'center' }}>Select (Area/Sector)</Text>
                        </View>
                        {ZONES.map((zone, idx) => (
                          <TouchableOpacity
                            key={idx}
                            style={[
                              { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: c.cardBorder },
                              idx === selectedZoneIndex && { backgroundColor: c.gold + '1A' }
                            ]}
                            onPress={() => {
                              setSelectedZoneIndex(idx);
                              setShowZoneModal(false);
                            }}
                          >
                            <Text style={[{ color: c.text, fontSize: 15 }, idx === selectedZoneIndex && { fontFamily: 'Inter_600SemiBold' }]}>
                              {zone.label}
                            </Text>
                            <Text style={{ color: c.gold, fontSize: 15, fontFamily: 'Inter_600SemiBold' }}>
                              PKR {zone.fee}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </Pressable>
                    </Pressable>
                  </Modal>
                  
                  <Text style={{ fontFamily: 'Inter_500Medium', color: c.textMuted, fontSize: 12, marginTop: 16, marginBottom: 6 }}>Detailed Address</Text>
                  <View style={[styles.inputWrap, { borderColor: errors.address ? c.red : c.cardBorder, backgroundColor: c.inputBg }]}>
                    <TextInput
                      style={[styles.input, { color: c.text }]}
                      placeholder="e.g. House 123, Street 4, Sector C"
                      placeholderTextColor={c.textMuted}
                      value={detailedAddress}
                      onChangeText={(val) => { setDetailedAddress(val); if(errors.address) setErrors(prev => ({...prev, address: undefined})); }}
                    />
                  </View>
                  {errors.address ? (
                    <Text style={{ color: c.red, fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 4, marginLeft: 4 }}>
                      {errors.address}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          </View>

          {/* ── Payment Method ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.text }]}>Payment Method</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder, flexDirection: 'row', alignItems: 'center' }]}>
              <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
                <Ionicons name="cash-outline" size={20} color="#16A34A" />
              </View>
              <Text style={[styles.paymentText, { color: c.text }]}>Cash on {orderType === 'pickup' ? 'Pickup' : 'Delivery'}</Text>
            </View>
          </View>

          {/* ── Notes ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.text }]}>Notes (Optional)</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              <View style={[styles.inputWrap, { borderColor: c.cardBorder, backgroundColor: c.inputBg, minHeight: 70 }]}>
                <TextInput
                  style={[styles.input, { color: c.text, textAlignVertical: 'top' }]}
                  placeholder="Any special requests or instructions..."
                  placeholderTextColor={c.textMuted}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                />
              </View>
            </View>
          </View>

          {/* ── Order Summary ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.text }]}>Order Summary</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              {state.items.map((item, idx) => (
                <View key={idx} style={styles.summaryItem}>
                  <Text style={[styles.summaryItemQty, { color: c.gold }]}>{item.quantity}x</Text>
                  <Text style={[styles.summaryItemName, { color: c.text }]} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={[styles.summaryItemPrice, { color: c.text }]}>
                    PKR {(item.price * item.quantity).toLocaleString()}
                  </Text>
                </View>
              ))}
              <View style={[styles.divider, { backgroundColor: c.cardBorder }]} />
              {orderType === 'delivery' && (
                <View style={[styles.summaryTotalRow, { marginBottom: 8 }]}>
                  <Text style={[styles.summaryTotalLabel, { color: c.textSecondary, fontSize: 13 }]}>Delivery Fee</Text>
                  <Text style={[styles.summaryTotalValue, { color: c.text, fontSize: 14 }]}>
                    PKR {ZONES[selectedZoneIndex].fee}
                  </Text>
                </View>
              )}
              <View style={styles.summaryTotalRow}>
                <Text style={[styles.summaryTotalLabel, { color: c.text, fontSize: 15, fontFamily: 'Inter_700Bold' }]}>Subtotal</Text>
                <Text style={[styles.summaryTotalValue, { color: c.gold, fontSize: 18, fontFamily: 'Inter_700Bold' }]}>
                  PKR {(subtotal + (orderType === 'delivery' ? ZONES[selectedZoneIndex].fee : 0)).toLocaleString()}
                </Text>
              </View>
            </View>
          </View>

        </ScrollView>

        {/* Modern Sticky Bottom Checkout Bar */}
        <View style={[styles.footer, { backgroundColor: c.cardBg, borderTopColor: c.cardBorder }]}>
          {!acceptingOrders && (
            <Text style={{ textAlign: 'center', color: c.red, fontFamily: 'Inter_600SemiBold', marginBottom: 8, fontSize: 13 }}>
              Sorry, we are currently not accepting orders.
            </Text>
          )}
          <View style={styles.footerRow}>
            <View>
              <Text style={{ fontSize: 12, color: c.textMuted, fontFamily: 'Inter_500Medium' }}>Total to Pay</Text>
              <Text style={{ fontSize: 20, color: c.gold, fontFamily: 'Inter_700Bold' }}>
                PKR {(subtotal + (orderType === 'delivery' ? ZONES[selectedZoneIndex].fee : 0)).toLocaleString()}
              </Text>
            </View>
            <Pressable
              onPress={handlePlaceOrder}
              disabled={placingOrder}
              style={({ pressed }) => [
                styles.placeOrderBtn,
                { backgroundColor: c.red, opacity: placingOrder ? 0.6 : (pressed ? 0.8 : 1) },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Place Order"
            >
              {placingOrder ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={[styles.placeOrderText, { color: '#FFFFFF' }]}>Place Order</Text>
              )}
            </Pressable>
          </View>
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
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    flex: 1,
    textAlign: 'center',
  },
  scroll: {
    padding: 16,
    paddingBottom: 24,
    gap: 18,
  },
  section: { gap: 8 },
  sectionHeader: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  pickupText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    marginBottom: 4,
  },
  pickupSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
    marginBottom: 12,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  timeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  paymentText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  summaryItemQty: {
    fontFamily: 'Inter_700Bold',
    fontSize: 13,
    width: 28,
  },
  summaryItemName: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    flex: 1,
  },
  summaryItemPrice: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTotalLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  summaryTotalValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  placeOrderBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 10,
  },
  placeOrderText: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
  },
});
