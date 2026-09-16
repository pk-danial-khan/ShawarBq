// components/MenuItemCard.tsx
import React from 'react';
import { Image, Pressable, StyleSheet, Text, View, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { useCart } from '@/context/CartContext';
import { MenuItem, getItemImage, isWeightPriced } from '@/constants/menu';
import PriceTag from './PriceTag';

interface MenuItemCardProps {
  item: MenuItem;
  category: string;
}

export default function MenuItemCard({ item, category }: MenuItemCardProps) {
  const { theme } = useTheme();
  const c = theme.colors;
  const { dispatch } = useCart();

  const isWeight = isWeightPriced(item);
  const imageUrl = getItemImage(item, category);

  const unitPrice = isWeight ? item.priceKg : item.price;
  const priceLabel = isWeight
    ? `PKR ${item.priceKg.toLocaleString()}/kg`
    : `PKR ${item.price.toLocaleString()}`;

  const itemId = `${category}__${item.name}`;

  const handleAdd = () => {
    if (isWeight) {
      Alert.alert(
        'Select Weight',
        `Choose weight for ${item.name}`,
        [
          {
            text: `1 KG (PKR ${item.priceKg?.toLocaleString()})`,
            onPress: () => {
              dispatch({
                type: 'ADD_ITEM',
                payload: {
                  id: `${itemId}__1KG`,
                  name: `${item.name} (1KG)`,
                  category,
                  price: item.priceKg!,
                  priceLabel: `PKR ${item.priceKg?.toLocaleString()}/kg`,
                  image: imageUrl,
                },
              });
            },
          },
          {
            text: `1/2 KG (PKR ${item.priceHalfKg?.toLocaleString()})`,
            onPress: () => {
              dispatch({
                type: 'ADD_ITEM',
                payload: {
                  id: `${itemId}__HALF_KG`,
                  name: `${item.name} (1/2KG)`,
                  category,
                  price: item.priceHalfKg!,
                  priceLabel: `PKR ${item.priceHalfKg?.toLocaleString()}`,
                  image: imageUrl,
                },
              });
            },
          },
          { text: 'Cancel', style: 'cancel' },
        ],
        { cancelable: true }
      );
    } else {
      dispatch({
        type: 'ADD_ITEM',
        payload: {
          id: itemId,
          name: item.name,
          category,
          price: unitPrice,
          priceLabel,
          image: imageUrl,
        },
      });
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: c.cardBg,
          borderColor: c.cardBorder,
        },
      ]}
    >
      {/* Food Thumbnail */}
      <Image
        source={{ uri: imageUrl }}
        style={styles.image}
        resizeMode="cover"
      />

      {/* Info: name, description, price */}
      <View style={styles.info}>
        <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        {item.description ? (
          <Text style={[styles.desc, { color: c.textMuted }]} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        <View style={styles.priceRow}>
          {isWeight ? (
            <PriceTag priceKg={item.priceKg} priceHalfKg={item.priceHalfKg} size="sm" />
          ) : (
            <PriceTag price={item.price} size="sm" />
          )}
        </View>
      </View>

      {/* Add button */}
      <Pressable
        onPress={handleAdd}
        style={({ pressed }) => [
          styles.addBtn,
          {
            backgroundColor: pressed ? c.goldDim : c.gold,
          },
        ]}
      >
        <Ionicons name="add" size={20} color={c.chipActiveText} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 12,
    padding: 12,
    gap: 12,
  },
  image: {
    width: 82,
    height: 82,
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#1E1E1E',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    letterSpacing: 0.1,
  },
  desc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },
  priceRow: {
    flexDirection: 'row',
    marginTop: 2,
  },
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});
