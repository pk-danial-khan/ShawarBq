// app/(tabs)/orders.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { db } from '@/firebase/config';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/theme/theme';
import LoadingSkeleton from '@/components/LoadingSkeleton';

interface OrderItem {
  name: string;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  userId: string;
  items: OrderItem[];
  subtotal: number;
  address: string;
  phone: string;
  notes?: string;
  status: 'pending' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  orderType?: 'pickup' | 'delivery';
  createdAt: any;
  cancelReason?: string;
}

export default function OrdersScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }

    setLoadingOrders(true);
    const q = query(
      collection(db, 'orders'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedOrders: Order[] = [];
      snapshot.forEach((doc) => {
        fetchedOrders.push({ id: doc.id, ...doc.data() } as Order);
      });
      setOrders(fetchedOrders);
      setLoadingOrders(false);
    }, (error) => {
      console.error("Error fetching orders:", error);
      setLoadingOrders(false);
    });

    return () => unsubscribe();
  }, [user]);

  const renderStatus = (status: Order['status']) => {
    let color = c.gold;
    let label = 'PENDING';
    if (status === 'preparing') { color = '#3498db'; label = 'PREPARING'; }
    if (status === 'out_for_delivery') { color = '#f39c12'; label = 'OUT FOR DELIVERY'; }
    if (status === 'delivered') { color = '#2ecc71'; label = 'DELIVERED'; }
    if (status === 'cancelled') { color = c.red; label = 'CANCELLED'; }
    
    return (
      <View style={[styles.statusBadge, { backgroundColor: color + '22' }]}>
        <Text style={[styles.statusText, { color }]}>{label}</Text>
      </View>
    );
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (authLoading || (user && loadingOrders)) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
        <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: c.text }]}>MY ORDERS</Text>
        </View>
        <View style={styles.listContent}>
          <LoadingSkeleton height={140} borderRadius={14} style={{ marginBottom: 16 }} />
          <LoadingSkeleton height={140} borderRadius={14} style={{ marginBottom: 16 }} />
          <LoadingSkeleton height={140} borderRadius={14} />
        </View>
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
        <View style={styles.emptyWrap}>
          <Ionicons name="receipt-outline" size={64} color={c.gold} style={{ marginBottom: 16 }} />
          <Text style={[styles.emptyTitle, { color: c.text }]}>NOT LOGGED IN</Text>
          <Text style={[styles.emptySubtitle, { color: c.textMuted }]}>
            Log in to view your order history
          </Text>
          <Pressable
            style={({ pressed }) => [
              styles.loginBtn,
              { backgroundColor: c.red, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={() => router.push('/(auth)/login?returnUrl=/(tabs)/orders' as any)}
          >
            <Text style={[styles.loginBtnText, { color: '#FFFFFF' }]}>LOGIN</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
        <Text style={[styles.headerTitle, { color: c.gold }]}>MY ORDERS</Text>
      </View>
      
      {orders.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Ionicons name="receipt-outline" size={64} color={c.gold} style={{ marginBottom: 16 }} />
          <Text style={[styles.emptyTitle, { color: c.text }]}>No recent orders</Text>
          <Text style={[styles.emptySubtitle, { color: c.textMuted }]}>
            You have not placed any orders yet. Start your feast today!
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Start Ordering"
            style={({ pressed }) => [
              styles.loginBtn,
              { backgroundColor: c.red, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={() => router.push('/(tabs)/menu' as any)}
          >
            <Text style={[styles.loginBtnText, { color: '#FFFFFF' }]}>START ORDERING</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const itemCount = item.items.reduce((acc, curr) => acc + curr.qty, 0);
            return (
              <Pressable
                onPress={() => {
                  if (item.status === 'cancelled') {
                    Alert.alert(
                      'Order Cancelled',
                      item.cancelReason ? `Reason: ${item.cancelReason}` : 'Your order was cancelled by the store.'
                    );
                  } else {
                    router.push(`/order/${item.id}` as any);
                  }
                }}
                style={({ pressed }) => [
                  styles.orderCard,
                  { backgroundColor: c.cardBg, borderColor: c.cardBorder, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.orderId, { color: c.text }]}>
                    Order #{item.id.slice(-6).toUpperCase()}
                  </Text>
                  {renderStatus(item.status)}
                </View>
                
                <View style={styles.cardBody}>
                  <Text style={[styles.dateText, { color: c.textMuted }]}>
                    {formatDate(item.createdAt)}
                  </Text>
                  <Text style={[styles.itemsText, { color: c.textMuted }]}>
                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                  </Text>
                </View>
                
                <View style={[styles.cardFooter, { borderTopColor: c.cardBorder }]}>
                  <Text style={[styles.totalLabel, { color: c.text }]}>Total</Text>
                  <Text style={[styles.totalValue, { color: c.gold }]}>
                    PKR {item.subtotal.toLocaleString()}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 28,
    letterSpacing: 2,
  },
  listContent: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  orderCard: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    paddingBottom: 8,
  },
  orderId: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1,
  },
  cardBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  dateText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    marginBottom: 4,
  },
  itemsText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderTopWidth: 1,
  },
  totalLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  totalValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 28,
    letterSpacing: 2,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 32,
  },
  loginBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 50,
  },
  loginBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    letterSpacing: 2,
  },
});
