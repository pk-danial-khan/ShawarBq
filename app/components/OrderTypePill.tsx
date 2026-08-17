import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { useOrderType } from '@/context/OrderTypeContext';
import OrderTypePicker from '@/components/OrderTypePicker';

export default function OrderTypePill() {
  const { theme } = useTheme();
  const c = theme.colors;
  const { orderType } = useOrderType();
  const [pickerVisible, setPickerVisible] = React.useState(false);

  if (orderType === null) return null;

  return (
    <>
      <Pressable
        onPress={() => setPickerVisible(true)}
        style={({ pressed }) => [
          styles.pill,
          { 
            backgroundColor: c.cardBg, 
            borderColor: c.cardBorder,
            opacity: pressed ? 0.7 : 1,
          }
        ]}
      >
        <Ionicons 
          name={orderType === 'delivery' ? 'bicycle' : 'walk'} 
          size={14} 
          color={c.gold} 
        />
        <Text style={[styles.pillText, { color: c.text }]}>
          {orderType === 'delivery' ? 'Delivery' : 'Pickup'}
        </Text>
        <Ionicons name="chevron-down" size={14} color={c.textMuted} />
      </Pressable>

      <OrderTypePicker 
        visible={pickerVisible} 
        onClose={() => setPickerVisible(false)} 
        forceSelection={false}
      />
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
  },
});
