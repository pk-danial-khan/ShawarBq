// app/(tabs)/menu.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  SafeAreaView,
  Image,
} from 'react-native';
import { useTheme } from '@/theme/theme';
import { MENU, CATEGORIES, MenuCategory, formatCategoryName } from '@/constants/menu';
import CategoryChip from '@/components/CategoryChip';
import MenuItemCard from '@/components/MenuItemCard';

export default function MenuScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory>('Shawarma');

  const items = MENU[selectedCategory];

  const categoryDisplay = formatCategoryName(selectedCategory);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      {/* Header */}
      <View style={[styles.header, { borderBottomColor: c.cardBorder }]}>
        <View style={styles.headerTitleRow}>
          <Text style={[styles.headerTitle, { color: c.text }]}>MENU</Text>
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        </View>
        <Text style={[styles.headerSub, { color: c.gold }]}>
          {categoryDisplay.toUpperCase()}
        </Text>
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
          {items.length} item{items.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Items list */}
      <FlatList
        data={items}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => (
          <MenuItemCard item={item} category={selectedCategory} />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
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
});
