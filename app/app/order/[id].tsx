// app/order/[id].tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { doc, onSnapshot } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { db } from '@/firebase/config';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/theme/theme';
import { Order } from '../(tabs)/orders';
import LoadingSkeleton from '@/components/LoadingSkeleton';
import StatusTracker from '@/components/StatusTracker';
export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { theme } = useTheme();
  const c = theme.colors;
  const { user } = useAuth();
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    
    const unsubscribe = onSnapshot(doc(db, 'orders', id), (docSnap) => {
      if (docSnap.exists()) {
        setOrder({ id: docSnap.id, ...docSnap.data() } as Order);
      } else {
        setOrder(null);
      }
      setLoading(false);
    }, (error) => {
      console.error('Error fetching order details', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [id]);

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
        <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={c.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: c.text }]}>LOADING...</Text>
          <View style={{ width: 32 }} />
        </View>
        <View style={styles.scroll}>
          <LoadingSkeleton height={200} borderRadius={14} style={{ marginBottom: 16 }} />
          <LoadingSkeleton height={150} borderRadius={14} style={{ marginBottom: 16 }} />
          <LoadingSkeleton height={150} borderRadius={14} />
        </View>
      </SafeAreaView>
    );
  }

  if (!order || (user && order.userId !== user.uid)) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color={c.text} />
          </Pressable>
        </View>
        <View style={styles.errorWrap}>
          <Ionicons name="alert-circle-outline" size={64} color={c.red} style={{ marginBottom: 16 }} />
          <Text style={[styles.errorTitle, { color: c.text }]}>ORDER NOT FOUND</Text>
          <Text style={[styles.errorSub, { color: c.textMuted }]}>
            We couldn't find this order, or you don't have permission to view it.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color={c.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: c.text }]}>
          ORDER #{order.id.slice(-6).toUpperCase()}
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        
        {/* Status Tracker */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: c.gold }]}>TRACKING</Text>
          <StatusTracker status={order.status} orderType={order.orderType} />
        </View>

        {/* Order Details */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: c.gold }]}>ORDER DETAILS</Text>
          <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: c.textMuted }]}>Date</Text>
              <Text style={[styles.detailValue, { color: c.text }]}>{formatDate(order.createdAt)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: c.textMuted }]}>Phone</Text>
              <Text style={[styles.detailValue, { color: c.text }]}>{order.phone}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={[styles.detailLabel, { color: c.textMuted }]}>Address</Text>
              <Text style={[styles.detailValue, { color: c.text }]} numberOfLines={2}>
                {order.address}
              </Text>
            </View>
            {!!order.notes && (
              <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.detailLabel, { color: c.textMuted }]}>Notes</Text>
                <Text style={[styles.detailValue, { color: c.text }]}>{order.notes}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Items Summary */}
        <View style={styles.section}>
          <Text style={[styles.sectionHeader, { color: c.gold }]}>ITEMS</Text>
          <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            {order.items.map((item, idx) => (
              <View key={idx} style={styles.summaryItem}>
                <Text style={[styles.summaryItemQty, { color: c.text }]}>{item.qty}x</Text>
                <Text style={[styles.summaryItemName, { color: c.text }]} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={[styles.summaryItemPrice, { color: c.text }]}>
                  PKR {(item.price * item.qty).toLocaleString()}
                </Text>
              </View>
            ))}
            <View style={[styles.divider, { backgroundColor: c.cardBorder }]} />
            <View style={styles.summaryTotalRow}>
              <Text style={[styles.summaryTotalLabel, { color: c.text }]}>Total</Text>
              <Text style={[styles.summaryTotalValue, { color: c.gold }]}>
                PKR {order.subtotal.toLocaleString()}
              </Text>
            </View>
          </View>
        </View>

      </ScrollView>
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
  // Tracker
  trackerRow: {
    flexDirection: 'row',
    minHeight: 48,
  },
  trackerLeft: {
    alignItems: 'center',
    width: 24,
    marginRight: 16,
  },
  trackerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  trackerLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  trackerRight: {
    flex: 1,
    paddingBottom: 24,
    justifyContent: 'flex-start',
    paddingTop: -2,
  },
  trackerStepTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  trackerStepDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginTop: 4,
  },
  // Details
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  detailLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    width: 80,
  },
  detailValue: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    flex: 1,
    textAlign: 'right',
  },
  // Summary
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
  // Error
  errorWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 28,
    letterSpacing: 2,
    marginBottom: 8,
  },
  errorSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    textAlign: 'center',
  },
});
