// components/ThemeToggle.tsx
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, ThemeMode } from '@/theme/theme';

const OPTIONS: { label: string; value: ThemeMode }[] = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
];

export default function ThemeToggle() {
  const { theme, themeMode, setThemeMode } = useTheme();
  const c = theme.colors;

  return (
    <View style={[styles.container, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
      {OPTIONS.map((opt, idx) => {
        const isActive = themeMode === opt.value;
        const isFirst = idx === 0;
        const isLast = idx === OPTIONS.length - 1;
        return (
          <Pressable
            key={opt.value}
            onPress={() => setThemeMode(opt.value)}
            style={[
              styles.segment,
              {
                backgroundColor: isActive ? c.gold : 'transparent',
                borderTopLeftRadius: isFirst ? 10 : 0,
                borderBottomLeftRadius: isFirst ? 10 : 0,
                borderTopRightRadius: isLast ? 10 : 0,
                borderBottomRightRadius: isLast ? 10 : 0,
              },
            ]}
          >
            <Text
              style={[
                styles.label,
                { color: isActive ? c.pureBlack : c.textMuted },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
