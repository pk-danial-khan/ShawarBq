// app/(tabs)/menu.tsx
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Head from 'expo-router/head';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';
import { useTheme } from '@/theme/theme';
import { CATEGORIES, MenuCategory, formatCategoryName } from '@/constants/menu';
import CategoryChip from '@/components/CategoryChip';
import MenuItemCard from '@/components/MenuItemCard';
import OrderTypePill from '@/components/OrderTypePill';

interface FirestoreMenuItem {
  id: string;
  name: string;
  category: string;
  description?: string;
  imageUrl?: string;
  price?: number;
  priceKg?: number;
  priceHalfKg?: number;
  available: boolean;
  isPopular: boolean;
}

export default function MenuScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const { width } = useWindowDimensions();
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>('Shawarma');
  const [items, setItems] = useState<FirestoreMenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Real-time listener — only fetch available items for the selected category
  useEffect(() => {
    setLoading(true);
    const q = query(
      collection(db, 'menuItems'),
      where('category', '==', selectedCategory),
      where('available', '==', true)
    );

    const unsub = onSnapshot(q, (snap) => {
      const fetched: FirestoreMenuItem[] = [];
      snap.forEach(d => fetched.push({ id: d.id, ...d.data() } as FirestoreMenuItem));
      setItems(fetched);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching menu items:', error);
      setLoading(false);
    });

    return () => unsub();
  }, [selectedCategory]);

  const numColumns = width > 600 ? 2 : 1;
  const categoryDisplay = formatCategoryName(selectedCategory);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <Head>
        <title>Menu & Deals | ShawarBQ Bahria Town Lahore</title>
        <meta
          name="description"
          content="Explore ShawarBQ's full menu: Chicken Tikka, Beef Burgers, Shawarma rolls, Platters, and Loaded Fries in Bahria Town Lahore."
        />
        <meta property="og:title" content="Menu & Deals | ShawarBQ Bahria Town Lahore" />
        <meta
          property="og:description"
          content="Explore ShawarBQ's full menu: Chicken Tikka, Beef Burgers, Shawarma rolls, Platters, and Loaded Fries in Bahria Town Lahore."
        />
      </Head>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: c.cardBg, borderBottomColor: c.cardBorder }]}>
        <View style={styles.headerTitleRow}>
          <View>
            <Text style={[styles.headerTitle, { color: c.text }]}>Menu</Text>
            <Text style={[styles.headerSub, { color: c.textMuted }]}>
              {categoryDisplay}
            </Text>
          </View>
          <OrderTypePill />
        </View>
      </View>

      {/* Sticky Foodpanda-style category chips */}
      <View style={[styles.stickyBar, { backgroundColor: c.cardBg, borderBottomColor: c.cardBorder }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipList}
        >
          {CATEGORIES.map((cat) => (
            <CategoryChip
              key={cat}
              label={cat}
              active={selectedCategory === cat}
              onPress={() => setSelectedCategory(cat)}
            />
          ))}
        </ScrollView>
      </View>

      {/* Item count */}
      <View style={styles.countRow}>
        <Text style={[styles.countText, { color: c.textMuted }]}>
          {loading ? 'Loading delicious items...' : `${items.length} item${items.length !== 1 ? 's' : ''} available`}
        </Text>
      </View>

      {/* Items list */}
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={c.gold} size="large" />
        </View>
      ) : (
        <FlatList
          key={numColumns}
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={numColumns}
          columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
          renderItem={({ item }) => (
            <View style={numColumns > 1 ? { flex: 1, marginHorizontal: 6 } : undefined}>
              <MenuItemCard item={item as any} category={selectedCategory} />
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          initialNumToRender={6}
          maxToRenderPerBatch={4}
          windowSize={5}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    letterSpacing: -0.3,
  },
  headerSub: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    marginTop: 2,
  },
  stickyBar: {
    borderBottomWidth: 1,
    paddingVertical: 6,
  },
  chipList: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    alignItems: 'center',
  },
  countRow: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  countText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
});
