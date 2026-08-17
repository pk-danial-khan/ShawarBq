import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type OrderType = 'pickup' | 'delivery' | null;

interface OrderTypeContextProps {
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  isLoading: boolean;
}

const OrderTypeContext = createContext<OrderTypeContextProps>({
  orderType: null,
  setOrderType: () => {},
  isLoading: true,
});

export function OrderTypeProvider({ children }: { children: React.ReactNode }) {
  const [orderType, setOrderTypeState] = useState<OrderType>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const loadOrderType = async () => {
      try {
        const stored = await AsyncStorage.getItem('@shawarbq_order_type');
        if (!cancelled && (stored === 'pickup' || stored === 'delivery')) {
          setOrderTypeState(stored);
        }
      } catch (error) {
        console.error('Failed to load order type', error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    loadOrderType();
    return () => { cancelled = true; };
  }, []);

  const setOrderType = async (type: OrderType) => {
    setOrderTypeState(type);
    try {
      if (type) {
        await AsyncStorage.setItem('@shawarbq_order_type', type);
      } else {
        await AsyncStorage.removeItem('@shawarbq_order_type');
      }
    } catch (error) {
      console.error('Failed to save order type', error);
    }
  };

  return (
    <OrderTypeContext.Provider value={{ orderType, setOrderType, isLoading }}>
      {children}
    </OrderTypeContext.Provider>
  );
}

export const useOrderType = () => useContext(OrderTypeContext);
