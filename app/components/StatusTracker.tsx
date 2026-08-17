import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';

export type OrderStatus = 'pending' | 'preparing' | 'ready_for_pickup' | 'out_for_delivery' | 'delivered' | 'completed';

interface StatusTrackerProps {
  status: string;
  orderType?: 'pickup' | 'delivery' | null;
}

export default function StatusTracker({ status, orderType = 'delivery' }: StatusTrackerProps) {
  const { theme } = useTheme();
  const c = theme.colors;

  const steps = orderType === 'pickup' 
    ? [
        { id: 'pending', label: 'Order Placed', desc: 'We have received your order.' },
        { id: 'preparing', label: 'Preparing', desc: 'Your food is being prepared.' },
        { id: 'ready_for_pickup', label: 'Ready for Pickup', desc: 'Your food is ready at the counter!' },
        { id: 'completed', label: 'Completed', desc: 'Enjoy your meal!' },
      ]
    : [
        { id: 'pending', label: 'Order Placed', desc: 'We have received your order.' },
        { id: 'preparing', label: 'Preparing', desc: 'Your food is being prepared.' },
        { id: 'out_for_delivery', label: 'Out for Delivery', desc: 'Rider is on the way!' },
        { id: 'delivered', label: 'Delivered', desc: 'Enjoy your meal!' },
      ];

  // If we encounter a status like 'delivered' on a pickup order, map it to the last step gracefully
  let currentStatusIndex = steps.findIndex(s => s.id === status);
  if (currentStatusIndex === -1) {
    if (status === 'completed' || status === 'delivered') {
      currentStatusIndex = steps.length - 1;
    } else {
      currentStatusIndex = 0;
    }
  }

  return (
    <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
      {steps.map((step, index) => {
        const isActive = index === currentStatusIndex;
        const isPast = index < currentStatusIndex;
        const isLast = index === steps.length - 1;
        
        let dotColor = c.cardBorder;
        if (isActive) dotColor = c.gold;
        else if (isPast) dotColor = c.goldDim;

        return (
          <View key={step.id} style={styles.trackerRow}>
            <View style={styles.trackerLeft}>
              <View style={[
                styles.trackerDot,
                { backgroundColor: dotColor, borderColor: isActive ? c.gold : 'transparent', borderWidth: isActive ? 2 : 0 }
              ]}>
                {isPast && <Ionicons name="checkmark" size={10} color={c.chipActiveText} />}
              </View>
              {!isLast && (
                <View style={[styles.trackerLine, { backgroundColor: isPast ? c.goldDim : c.cardBorder }]} />
              )}
            </View>
            <View style={styles.trackerRight}>
              <Text style={[
                styles.trackerStepTitle,
                { color: isActive || isPast ? c.text : c.textMuted }
              ]}>
                {step.label}
              </Text>
              {isActive && (
                <Text style={[styles.trackerStepDesc, { color: c.textMuted }]}>
                  {step.desc}
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  trackerRow: {
    flexDirection: 'row',
    minHeight: 48,
  },
  trackerLeft: {
    alignItems: 'center',
    width: 24,
    marginRight: 16,
  },
  trackerDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  trackerLine: {
    width: 2,
    flex: 1,
    marginVertical: 4,
  },
  trackerRight: {
    flex: 1,
    paddingBottom: 24,
    justifyContent: 'flex-start',
    paddingTop: -2,
  },
  trackerStepTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  trackerStepDesc: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    marginTop: 4,
  },
});
