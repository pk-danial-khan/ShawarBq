// components/PriceTag.tsx
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/theme';

interface PriceTagProps {
  price?: number;
  priceKg?: number;
  priceHalfKg?: number;
  size?: 'sm' | 'md' | 'lg';
}

export default function PriceTag({
  price,
  priceKg,
  priceHalfKg,
  size = 'md',
}: PriceTagProps) {
  const { theme } = useTheme();
  const c = theme.colors;

  const fontSize = size === 'sm' ? 12 : size === 'md' ? 14 : 16;
  const labelSize = size === 'sm' ? 10 : size === 'md' ? 11 : 13;

  if (priceKg !== undefined && priceHalfKg !== undefined) {
    return (
      <View style={styles.kgContainer}>
        <View style={styles.kgRow}>
          <Text style={[styles.kgLabel, { color: c.textMuted, fontSize: labelSize }]}>
            1kg
          </Text>
          <Text style={[styles.price, { color: c.gold, fontSize }]}>
            PKR {priceKg.toLocaleString()}
          </Text>
        </View>
        <View style={styles.kgRow}>
          <Text style={[styles.kgLabel, { color: c.textMuted, fontSize: labelSize }]}>
            ½kg
          </Text>
          <Text style={[styles.price, { color: c.gold, fontSize }]}>
            PKR {priceHalfKg.toLocaleString()}
          </Text>
        </View>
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
  },
  kgLabel: {
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    minWidth: 24,
  },
});
