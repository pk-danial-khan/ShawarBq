import React from 'react';
import { View, Text, StyleSheet, Modal, Pressable, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { useOrderType, OrderType } from '@/context/OrderTypeContext';

interface OrderTypePickerProps {
  visible: boolean;
  onClose: () => void;
  forceSelection?: boolean; // If true, hide the close button and prevent closing by clicking outside
}

export default function OrderTypePicker({ visible, onClose, forceSelection = false }: OrderTypePickerProps) {
  const { theme } = useTheme();
  const c = theme.colors;
  const { orderType, setOrderType } = useOrderType();

  const handleSelect = (type: OrderType) => {
    setOrderType(type);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!forceSelection) onClose();
      }}
    >
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
          
          {!forceSelection && (
            <Pressable onPress={onClose} style={[styles.closeBtn, Platform.OS === 'web' ? { outlineStyle: 'none' } as any : null]} hitSlop={12}>
              <Ionicons name="close" size={24} color={c.text} />
            </Pressable>
          )}
          <Text style={[styles.title, { color: c.text }]}>How would you like to order?</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            You can change this later from the top menu.
          </Text>

          <View style={styles.options}>
            <Pressable
              style={({ pressed }) => [
                styles.optionBtn,
                { 
                  backgroundColor: orderType === 'delivery' ? c.gold + '22' : c.inputBg,
                  borderColor: orderType === 'delivery' ? c.gold : c.cardBorder,
                  opacity: pressed ? 0.8 : 1
                }
              ]}
              onPress={() => handleSelect('delivery')}
            >
              <View style={[styles.iconBg, { backgroundColor: orderType === 'delivery' ? c.gold : c.cardBorder }]}>
                <Ionicons name="bicycle" size={24} color={orderType === 'delivery' ? c.chipActiveText : c.text} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={[styles.optionTitle, { color: c.text }]}>Delivery</Text>
                <Text style={[styles.optionSub, { color: c.textMuted }]}>Delivered to your door</Text>
              </View>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.optionBtn,
                { 
                  backgroundColor: orderType === 'pickup' ? c.gold + '22' : c.inputBg,
                  borderColor: orderType === 'pickup' ? c.gold : c.cardBorder,
                  opacity: pressed ? 0.8 : 1
                }
              ]}
              onPress={() => handleSelect('pickup')}
            >
              <View style={[styles.iconBg, { backgroundColor: orderType === 'pickup' ? c.gold : c.cardBorder }]}>
                <Ionicons name="walk" size={24} color={orderType === 'pickup' ? c.chipActiveText : c.text} />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={[styles.optionTitle, { color: c.text }]}>Pickup</Text>
                <Text style={[styles.optionSub, { color: c.textMuted }]}>Collect from our kitchen</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    paddingTop: 40,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    padding: 4,
  },
  title: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 28,
    letterSpacing: 1,
    marginBottom: 4,
    marginTop: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  options: {
    gap: 12,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  iconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: {
    flex: 1,
  },
  optionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    marginBottom: 2,
  },
  optionSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
});
