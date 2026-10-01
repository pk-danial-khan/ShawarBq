// app/(tabs)/cart.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Alert,
  Image,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/theme';
import { useCart, CartItem } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { CATEGORY_IMAGES, MenuCategory } from '@/constants/menu';
import OrderTypePill from '@/components/OrderTypePill';

const MIN_ORDER = 1000;

interface CartRowProps {
  item: CartItem;
}

function CartRow({ item }: CartRowProps) {
  const { theme } = useTheme();
  const { dispatch } = useCart();
  const c = theme.colors;

  const imageUrl = item.image || (item.category in CATEGORY_IMAGES ? CATEGORY_IMAGES[item.category as MenuCategory] : CATEGORY_IMAGES.Shawarma);

  return (
    <View style={[styles.row, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
      {/* Thumbnail */}
      <Image source={{ uri: imageUrl }} style={styles.rowThumb} resizeMode="cover" />

      {/* Item info */}
      <View style={styles.rowInfo}>
        <Text style={[styles.rowName, { color: c.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.rowPrice, { color: c.gold }]}>
          {item.priceLabel}
        </Text>
      </View>

      {/* Qty stepper */}
      <View style={[styles.stepper, { borderColor: c.cardBorder }]}>
        <Pressable
          onPress={() =>
            dispatch({ type: 'UPDATE_QTY', payload: { id: item.id, quantity: item.quantity - 1 } })
          }
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: pressed ? c.cardBorder : 'transparent' },
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Decrease quantity for ${item.name}`}
        >
          <Ionicons name="remove" size={16} color={c.gold} />
        </Pressable>

        <Text style={[styles.qty, { color: c.text }]}>{item.quantity}</Text>

        <Pressable
          onPress={() =>
            dispatch({ type: 'UPDATE_QTY', payload: { id: item.id, quantity: item.quantity + 1 } })
          }
          style={({ pressed }) => [
            styles.stepBtn,
            { backgroundColor: pressed ? c.cardBorder : 'transparent' },
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Increase quantity for ${item.name}`}
        >
          <Ionicons name="add" size={16} color={c.gold} />
        </Pressable>
      </View>

      {/* Line total */}
      <View style={styles.lineTotal}>
        <Text style={[styles.lineTotalText, { color: c.text }]}>
          PKR {(item.price * item.quantity).toLocaleString()}
        </Text>
      </View>

      {/* Remove */}
      <Pressable
        onPress={() => dispatch({ type: 'REMOVE_ITEM', payload: { id: item.id } })}
        style={({ pressed }) => [styles.removeBtn, { opacity: pressed ? 0.6 : 1 }]}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`Remove ${item.name} from cart`}
      >
        <Ionicons name="trash-outline" size={18} color={c.red} />
      </Pressable>
    </View>
  );
}

export default function CartScreen() {
  const { theme } = useTheme();
  const { state, dispatch, subtotal, totalItems } = useCart();
  const c = theme.colors;
  const router = useRouter();
  const { user } = useAuth();

  const handleCheckout = () => {
    if (subtotal < MIN_ORDER) return;
    router.push('/checkout' as any);
  };

  const belowMinimum = subtotal < MIN_ORDER;

  const handleClear = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Remove all items from your cart?')) {
        dispatch({ type: 'CLEAR' });
      }
    } else {
      Alert.alert(
        'Clear Cart',
        'Remove all items from your cart?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Clear', style: 'destructive', onPress: () => dispatch({ type: 'CLEAR' }) },
        ]
      );
    }
  };

  if (state.items.length === 0) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
        <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
          <Text style={[styles.headerTitle, { color: c.gold }]}>CART</Text>
        </View>
        <View style={styles.emptyState}>
          <Ionicons name="basket-outline" size={72} color={c.gold} />
          <Text style={[styles.emptyTitle, { color: c.text }]}>
            Your bucket is empty
          </Text>
          <Text style={[styles.emptySub, { color: c.textMuted }]}>
            Delicious shawarmas and juicy BBQ are just a tap away
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Browse Menu"
            style={({ pressed }) => [
              styles.browseBtn,
              { backgroundColor: c.red, opacity: pressed ? 0.8 : 1 },
            ]}
            onPress={() => router.push('/(tabs)/menu' as any)}
          >
            <Text style={[styles.browseBtnText, { color: '#FFFFFF' }]}>BROWSE MENU</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]} edges={['top', 'left', 'right']}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
        <Text style={[styles.headerTitle, { color: c.gold }]}>CART</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <OrderTypePill />
          <Pressable 
            onPress={handleClear} 
            style={({ pressed }) => [styles.clearBtn, { opacity: pressed ? 0.6 : 1 }]}
            accessibilityRole="button"
            accessibilityLabel="Clear all items from cart"
          >
            <Text style={[styles.clearText, { color: c.textMuted }]}>Clear</Text>
          </Pressable>
        </View>
      </View>

      {/* Item count */}
      <View style={styles.countRow}>
        <Text style={[styles.countText, { color: c.textMuted }]}>
          {totalItems} item{totalItems !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* List */}
      <FlatList
        data={state.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <CartRow item={item} />}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />

      {/* Footer */}
      <View style={[styles.footer, { backgroundColor: c.cardBg, borderTopColor: c.cardBorder }]}>
        {/* Subtotal */}
        <View style={styles.subtotalRow}>
          <Text style={[styles.subtotalLabel, { color: c.textMuted }]}>
            SUBTOTAL
          </Text>
          <Text style={[styles.subtotalAmount, { color: c.gold }]}>
            PKR {subtotal.toLocaleString()}
          </Text>
        </View>

        {/* Minimum order warning */}
        {belowMinimum && (
          <View style={styles.minOrderRow}>
            <Ionicons name="information-circle-outline" size={15} color={c.red} />
            <Text style={[styles.minOrderText, { color: c.red }]}>
              Minimum order amount is PKR {MIN_ORDER.toLocaleString()}
            </Text>
          </View>
        )}

        {/* Checkout button */}
        <Pressable
          onPress={handleCheckout}
          disabled={belowMinimum}
          style={({ pressed }) => [
            styles.checkoutBtn,
            { backgroundColor: belowMinimum ? c.textMuted : c.red, opacity: pressed && !belowMinimum ? 0.8 : 1 },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Proceed to checkout"
        >
          <Text style={[styles.checkoutText, { color: '#FFFFFF' }]}>
            CHECKOUT
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 32,
    letterSpacing: 4,
    flex: 1,
  },
  clearBtn: { padding: 4 },
  clearText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },

  countRow: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  countText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },

  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    padding: 12,
    gap: 10,
  },
  rowThumb: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#1E1E1E',
  },
  rowInfo: {
    flex: 1,
    gap: 4,
  },
  rowName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    lineHeight: 19,
  },
  rowPrice: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },

  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  stepBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qty: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    minWidth: 24,
    textAlign: 'center',
  },

  lineTotal: { minWidth: 72, alignItems: 'flex-end' },
  lineTotalText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },

  removeBtn: { padding: 4 },

  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 28,
    letterSpacing: 2,
    marginTop: 8,
  },
  emptySub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  browseBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 50,
  },
  browseBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    letterSpacing: 2,
  },

  // Footer
  footer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderTopWidth: 1,
    gap: 16,
  },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtotalLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    letterSpacing: 1.5,
  },
  subtotalAmount: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 28,
    letterSpacing: 2,
  },
  checkoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 50,
  },
  checkoutText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    letterSpacing: 2,
  },
  minOrderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: 8,
  },
  minOrderText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
});
