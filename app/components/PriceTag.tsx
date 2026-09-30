// components/PriceTag.tsx
import React from 'react';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { useTheme } from '@/theme/theme';

interface PriceTagProps {
  price?: number;
  priceKg?: number;
  priceHalfKg?: number;
  size?: 'sm' | 'md' | 'lg';
  selectedWeight?: '1KG' | 'HALF_KG';
  onSelectWeight?: (w: '1KG' | 'HALF_KG') => void;
}

export default function PriceTag({
  price,
  priceKg,
  priceHalfKg,
  size = 'md',
  selectedWeight,
  onSelectWeight,
}: PriceTagProps) {
  const { theme } = useTheme();
  const c = theme.colors;

  const fontSize = size === 'sm' ? 12 : size === 'md' ? 14 : 16;
  const labelSize = size === 'sm' ? 10 : size === 'md' ? 11 : 13;

  if (priceKg !== undefined && priceHalfKg !== undefined) {
    return (
      <View style={styles.kgContainer}>
        <Pressable 
          onPress={() => onSelectWeight?.('1KG')}
          style={[styles.kgRow, selectedWeight === '1KG' && { backgroundColor: 'transparent', borderLeftColor: c.gold }]}
        >
          <Text style={[styles.kgLabel, { color: selectedWeight === '1KG' ? c.gold : c.textMuted, fontSize: labelSize }]}>
            1KG
          </Text>
          <Text style={[styles.price, { color: c.gold, fontSize }]}>
            PKR {priceKg.toLocaleString()}
          </Text>
        </Pressable>
        <Pressable 
          onPress={() => onSelectWeight?.('HALF_KG')}
          style={[styles.kgRow, selectedWeight === 'HALF_KG' && { backgroundColor: 'transparent', borderLeftColor: c.gold }]}
        >
          <Text style={[styles.kgLabel, { color: selectedWeight === 'HALF_KG' ? c.gold : c.textMuted, fontSize: labelSize }]}>
            ½KG
          </Text>
          <Text style={[styles.price, { color: c.gold, fontSize }]}>
            PKR {priceHalfKg.toLocaleString()}
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Text style={[styles.price, { color: c.gold, fontSize }]}>
      PKR {price?.toLocaleString() ?? '—'}
    </Text>
  );
}

const styles = StyleSheet.create({
  price: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  kgContainer: {
    gap: 2,
  },
  kgRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 2,
    paddingRight: 6,
    paddingLeft: 6,
    borderLeftWidth: 2,
    borderLeftColor: 'transparent',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    marginLeft: -8,
  },
  kgLabel: {
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    minWidth: 24,
  },
});
