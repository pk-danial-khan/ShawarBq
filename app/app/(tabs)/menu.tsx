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
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
        <View style={styles.headerTitleRow}>
          <View>
            <Text style={[styles.headerTitle, { color: c.text }]}>MENU</Text>
            <Text style={[styles.headerSub, { color: c.gold }]}>
              {categoryDisplay.toUpperCase()}
            </Text>
          </View>
          <OrderTypePill />
        </View>
      </View>

      {/* Category chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipList}
        style={[styles.chipScroll, { borderBottomColor: c.cardBorder }]}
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

      {/* Item count */}
      <View style={styles.countRow}>
        <Text style={[styles.countText, { color: c.textMuted }]}>
          {loading ? '...' : `${items.length} item${items.length !== 1 ? 's' : ''}`}
        </Text>
      </View>

      {/* Items list */}
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator color={c.gold} />
        </View>
      ) : (
        <FlatList
          key={numColumns}
          data={items}
          keyExtractor={(item) => item.id}
          numColumns={numColumns}
          columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
          renderItem={({ item }) => (
            <View style={numColumns > 1 ? { flex: 1, marginHorizontal: 8 } : undefined}>
              <MenuItemCard item={item as any} category={selectedCategory} />
            </View>
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 32,
    letterSpacing: 4,
  },
  headerLogo: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  headerSub: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    letterSpacing: 2,
    marginTop: 2,
  },
  chipScroll: {
    borderBottomWidth: 1,
    flexGrow: 0,
  },
  chipList: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  countRow: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
  },
  countText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  list: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
});
