// components/MenuItemCard.tsx
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { useCart } from '@/context/CartContext';
import { MenuItem, getItemImage, isWeightPriced } from '@/constants/menu';
import PriceTag from './PriceTag';
import Toast from 'react-native-toast-message';

interface MenuItemCardProps {
  item: MenuItem;
  category: string;
}

export default React.memo(function MenuItemCard({ item, category }: MenuItemCardProps) {
  const { theme } = useTheme();
  const c = theme.colors;
  const { dispatch } = useCart();

  const [selectedWeight, setSelectedWeight] = useState<'1KG' | 'HALF_KG'>('1KG');

  const isWeight = isWeightPriced(item);
  const imageUrl = getItemImage(item, category);

  const unitPrice = isWeight ? item.priceKg : item.price;
  const priceLabel = isWeight
    ? `PKR ${item.priceKg.toLocaleString()}/kg`
    : `PKR ${item.price.toLocaleString()}`;

  const itemId = `${category}__${item.name}`;

  const handleAdd = () => {
    if (isWeight) {
      if (selectedWeight === '1KG') {
        dispatch({
          type: 'ADD_ITEM',
          payload: {
            id: `${itemId}__1KG`,
            dbId: (item as any).id,
            weight: '1KG',
            name: `${item.name} (1KG)`,
            category,
            price: item.priceKg!,
            priceLabel: `PKR ${item.priceKg?.toLocaleString()}/kg`,
            image: imageUrl,
          },
        });
      } else {
        dispatch({
          type: 'ADD_ITEM',
          payload: {
            id: `${itemId}__HALF_KG`,
            dbId: (item as any).id,
            weight: 'HALF_KG',
            name: `${item.name} (1/2KG)`,
            category,
            price: item.priceHalfKg!,
            priceLabel: `PKR ${item.priceHalfKg?.toLocaleString()}`,
            image: imageUrl,
          },
        });
      }
    } else {
      dispatch({
        type: 'ADD_ITEM',
        payload: {
          id: itemId,
          dbId: (item as any).id,
          name: item.name,
          category,
          price: unitPrice,
          priceLabel,
          image: imageUrl,
        },
      });
    }
    
    Toast.show({
      type: 'success',
      text1: 'Added to Cart',
      position: 'bottom',
      bottomOffset: 90,
      visibilityTime: 1500,
    });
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
      {/* Left Info: Name, description, price */}
      <View style={styles.info}>
        <Text style={[styles.name, { color: c.text }]} numberOfLines={2}>
          {item.name}
        </Text>
        {item.description ? (
          <Text style={[styles.desc, { color: c.textMuted }]} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}
        <View style={styles.priceRow}>
          {isWeight ? (
            <PriceTag 
              priceKg={item.priceKg} 
              priceHalfKg={item.priceHalfKg} 
              size="md" 
              selectedWeight={selectedWeight}
              onSelectWeight={setSelectedWeight}
            />
          ) : (
            <PriceTag price={item.price} size="md" />
          )}
        </View>
      </View>

      <View style={styles.imageContainer}>
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
        />
        <Pressable
          onPress={handleAdd}
          style={({ pressed }) => [
            styles.addPill,
            {
              backgroundColor: c.red,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name} to cart`}
        >
          <Text style={[styles.addText, { color: '#FFFFFF' }]}>Add to Cart</Text>
        </Pressable>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14,
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 6,
  },
  name: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    lineHeight: 21,
  },
  desc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 16,
  },
  priceRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  imageContainer: {
    position: 'relative',
    alignItems: 'center',
  },
  image: {
    width: 92,
    height: 92,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  addPill: {
    position: 'absolute',
    bottom: -6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 3,
    gap: 4,
  },
  addText: {
    color: '#FFFFFF',
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 0.5,
  },
});
