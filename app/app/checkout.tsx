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
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, collection, setDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import * as Notifications from 'expo-notifications';
import { useTheme } from '@/theme/theme';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useOrderType } from '@/context/OrderTypeContext';
import { db } from '@/firebase/config';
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
  const [errors, setErrors] = useState({ name: false, phone: false, address: false });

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
      if (Platform.OS === 'web') {
        window.alert('Sorry, we are not accepting orders right now.');
      } else {
        Alert.alert('Store Closed', 'Sorry, we are not accepting orders right now.');
      }
      return;
    }

    const newErrors = { name: false, phone: false, address: false };
    let hasError = false;

    if (!name.trim()) {
      newErrors.name = true;
      hasError = true;
    }
    if (!phone.trim()) {
      newErrors.phone = true;
      hasError = true;
    }

    let finalAddress = '';
    let deliveryFee = 0;
    let zoneName = '';
    if (orderType === 'delivery') {
      finalAddress = detailedAddress.trim();
      if (!finalAddress) {
        newErrors.address = true;
        hasError = true;
      }
      zoneName = ZONES[selectedZoneIndex].label;
      deliveryFee = ZONES[selectedZoneIndex].fee;
    }

    setErrors(newErrors);

    if (hasError) {
      if (Platform.OS === 'web') window.alert('Please fill out all required fields.');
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
        console.log('Push token capture failed or unsupported:', e);
      }

      // 2. Generate document ID and order code
      const orderRef = doc(collection(db, 'orders'));
      const orderCode = orderRef.id.slice(-6).toUpperCase();

      // 3. Build order data
      const orderData: any = {
        userId: user ? user.uid : null,
        orderType: orderType,
        items: state.items.map(i => ({ name: i.name, qty: i.quantity, price: i.price })),
        subtotal: subtotal,
        deliveryFee: orderType === 'delivery' ? deliveryFee : 0,
        phone: phone.trim(),
        notes: notes.trim(),
        status: 'pending',
        orderCode,
        pushToken,
        createdAt: serverTimestamp(),
      };

      orderData.guestName = name.trim();
      orderData.guestPhone = phone.trim();

      if (orderType === 'delivery') {
        orderData.address = finalAddress;
        orderData.zone = zoneName;
      }

      await setDoc(orderRef, orderData);
      
      dispatch({ type: 'CLEAR' });
      router.replace({ pathname: '/order-confirmation', params: { orderCode, isGuest: user ? 'false' : 'true' } } as any);
    } catch (error) {
      console.error('Order placement failed:', error);
      if (Platform.OS === 'web') window.alert('Failed to place order. Please try again.');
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="chevron-back" size={24} color={c.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: c.text }]}>CHECKOUT</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          
          {/* ── Contact Details ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.gold }]}>CONTACT DETAILS</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              <View style={[styles.inputWrap, { borderColor: errors.name ? c.red : c.cardBorder, backgroundColor: c.inputBg, marginBottom: 12 }]}>
                <Ionicons name="person-outline" size={16} color={errors.name ? c.red : c.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.input, { color: c.text }]}
                  placeholder={errors.name ? "Full Name is required" : "Full Name"}
                  placeholderTextColor={errors.name ? c.red : c.textMuted}
                  value={name}
                  onChangeText={(val) => { setName(val); if(errors.name) setErrors({...errors, name: false}); }}
                />
              </View>
              <View style={[styles.inputWrap, { borderColor: errors.phone ? c.red : c.cardBorder, backgroundColor: c.inputBg }]}>
                <Ionicons name="call-outline" size={16} color={errors.phone ? c.red : c.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={[styles.input, { color: c.text }]}
                  placeholder={errors.phone ? "Phone number is required" : "Phone number"}
                  placeholderTextColor={errors.phone ? c.red : c.textMuted}
                  value={phone}
                  onChangeText={(val) => { setPhone(val); if(errors.phone) setErrors({...errors, phone: false}); }}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>

          {/* ── Address (Delivery) or Pickup Location ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.gold }]}>
              {orderType === 'delivery' ? 'DELIVERY ADDRESS' : 'PICKUP LOCATION'}
            </Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              
              {orderType === 'pickup' ? (
                <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                  <Ionicons name="location" size={32} color={c.gold} style={{ marginBottom: 8 }} />
                  <Text style={[styles.pickupText, { color: c.text }]}>{BRAND.name}</Text>
                  <Text style={[styles.pickupSub, { color: c.textMuted }]}>{BRAND.address}</Text>
                  <View style={[styles.timeBadge, { backgroundColor: c.gold + '22' }]}>
                    <Ionicons name="time-outline" size={16} color={c.gold} />
                    <Text style={[styles.timeText, { color: c.gold }]}>Ready in 20-30 min</Text>
                  </View>
                </View>
              ) : (
                <>
                  <Text style={{ fontFamily: 'Inter_500Medium', color: c.textMuted, fontSize: 11, marginBottom: 6, marginTop: 4 }}>Delivery Zone</Text>
                  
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
                          <Text style={{ color: c.text, fontSize: 16, fontFamily: 'Inter_600SemiBold', textAlign: 'center' }}>Select Delivery Zone</Text>
                        </View>
                        {ZONES.map((zone, idx) => (
                          <TouchableOpacity
                            key={idx}
                            style={[
                              { flexDirection: 'row', justifyContent: 'space-between', padding: 16, borderBottomWidth: 1, borderBottomColor: c.cardBorder },
                              idx === selectedZoneIndex && { backgroundColor: c.gold + '20' }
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
                  
                  <Text style={{ fontFamily: 'Inter_500Medium', color: c.textMuted, fontSize: 11, marginTop: 16, marginBottom: 6 }}>Detailed Address</Text>
                  <View style={[styles.inputWrap, { borderColor: errors.address ? c.red : c.cardBorder, backgroundColor: c.inputBg }]}>
                    <TextInput
                      style={[styles.input, { color: c.text }]}
                      placeholder={errors.address ? "Address is required" : "e.g. House 123, Street 4"}
                      placeholderTextColor={errors.address ? c.red : c.textMuted}
                      value={detailedAddress}
                      onChangeText={(val) => { setDetailedAddress(val); if(errors.address) setErrors({...errors, address: false}); }}
                    />
                  </View>
                </>
              )}
            </View>
          </View>

          {/* ── Payment Method ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.gold }]}>PAYMENT METHOD</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder, flexDirection: 'row', alignItems: 'center' }]}>
              <Ionicons name="cash-outline" size={24} color="#4CAF50" style={{ marginRight: 12 }} />
              <Text style={[styles.paymentText, { color: c.text }]}>Cash on {orderType === 'pickup' ? 'Pickup' : 'Delivery'}</Text>
            </View>
          </View>

          {/* ── Notes ── */}
          <View style={styles.section}>
            <Text style={[styles.sectionHeader, { color: c.gold }]}>NOTES (OPTIONAL)</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              <View style={[styles.inputWrap, { borderColor: c.cardBorder, backgroundColor: c.inputBg, minHeight: 80 }]}>
                <TextInput
                  style={[styles.input, { color: c.text, textAlignVertical: 'top' }]}
                  placeholder="Any special requests..."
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
            <Text style={[styles.sectionHeader, { color: c.gold }]}>ORDER SUMMARY</Text>
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              {state.items.map((item, idx) => (
                <View key={idx} style={styles.summaryItem}>
                  <Text style={[styles.summaryItemQty, { color: c.text }]}>{item.quantity}x</Text>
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
                  <Text style={[styles.summaryTotalLabel, { color: c.text, fontSize: 14, fontFamily: 'Inter_500Medium' }]}>Delivery Fee</Text>
                  <Text style={[styles.summaryTotalValue, { color: c.text, fontSize: 16, fontFamily: 'Inter_600SemiBold' }]}>
                    PKR {ZONES[selectedZoneIndex].fee}
                  </Text>
                </View>
              )}
              <View style={styles.summaryTotalRow}>
                <Text style={[styles.summaryTotalLabel, { color: c.text }]}>Total</Text>
                <Text style={[styles.summaryTotalValue, { color: c.gold }]}>
                  PKR {(subtotal + (orderType === 'delivery' ? ZONES[selectedZoneIndex].fee : 0)).toLocaleString()}
                </Text>
              </View>
            </View>
          </View>

        </ScrollView>

        {/* Footer */}
        <View style={[styles.footer, { backgroundColor: c.cardBg, borderTopColor: c.cardBorder }]}>
          {!acceptingOrders && (
            <Text style={{ textAlign: 'center', color: c.red, fontFamily: 'Inter_600SemiBold', marginBottom: 12 }}>
              Sorry, we are currently not accepting orders.
            </Text>
          )}
          <Pressable
            onPress={handlePlaceOrder}
            disabled={placingOrder}
            style={({ pressed }) => [
              styles.placeOrderBtn,
              { backgroundColor: pressed ? c.redDark : c.red, opacity: placingOrder ? 0.5 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Place Order"
          >
            {placingOrder ? (
              <ActivityIndicator color={c.white} size="small" />
            ) : (
              <Text style={[styles.placeOrderText, { color: c.white }]}>PLACE ORDER</Text>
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
  scroll: {
    padding: 16,
    paddingBottom: 40,
    gap: 24,
  },
  section: { gap: 10 },
  sectionHeader: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    letterSpacing: 2,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  pickupText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    marginBottom: 4,
  },
  pickupSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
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
    fontSize: 13,
  },
  paymentText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    gap: 12,
  },
  radioText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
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
    fontSize: 14,
    width: 32,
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
    marginVertical: 12,
  },
  summaryTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryTotalLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
  },
  summaryTotalValue: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 24,
    letterSpacing: 1,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
  },
  placeOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 50,
  },
  placeOrderText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    letterSpacing: 2,
  },
});
