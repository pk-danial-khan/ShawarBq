// components/CategoryChip.tsx
import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useTheme } from '@/theme/theme';
import { formatCategoryName } from '@/constants/menu';

interface CategoryChipProps {
  label: string;
  active: boolean;
  onPress: () => void;
}

export default function CategoryChip({
  label,
  active,
  onPress,
}: CategoryChipProps) {
  const { theme } = useTheme();
  const c = theme.colors;

  const displayLabel = formatCategoryName(label);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: active ? c.chipActive : c.chipInactive,
          borderColor: active ? c.chipActive : c.cardBorder,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.label,
          { color: active ? c.chipActiveText : c.chipInactiveText },
        ]}
      >
        {displayLabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 18,
    height: 38,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    minWidth: 70,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    letterSpacing: 0.2,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
