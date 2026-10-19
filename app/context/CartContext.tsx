// context/CartContext.tsx
import React, {
  createContext,
  useContext,
  useEffect,
  useReducer,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface CartItem {
  id: string;           // unique key: category + name
  dbId: string;         // actual Firestore document ID
  weight?: '1KG' | 'HALF_KG'; // set for weight-priced items
  name: string;
  category: string;
  price: number;        // unit price (for weight-priced items: caller picks kg or half-kg)
  priceLabel: string;   // e.g. "PKR 320" or "PKR 1,400/kg"
  quantity: number;
  image?: string;
}

export interface CartState {
  items: CartItem[];
}

// ─── Actions ─────────────────────────────────────────────────────────────────

type CartAction =
  | { type: 'ADD_ITEM'; payload: Omit<CartItem, 'quantity'> }
  | { type: 'REMOVE_ITEM'; payload: { id: string } }
  | { type: 'UPDATE_QTY'; payload: { id: string; quantity: number } }
  | { type: 'CLEAR' }
  | { type: 'REHYDRATE'; payload: CartItem[] };

// ─── Reducer ─────────────────────────────────────────────────────────────────

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const existing = state.items.find((i) => i.id === action.payload.id);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.id === action.payload.id
              ? { ...i, quantity: i.quantity + 1 }
              : i
          ),
        };
      }
      return { items: [...state.items, { ...action.payload, quantity: 1 }] };
    }
    case 'REMOVE_ITEM':
      return {
        items: state.items.filter((i) => i.id !== action.payload.id),
      };
    case 'UPDATE_QTY': {
      if (action.payload.quantity <= 0) {
        return {
          items: state.items.filter((i) => i.id !== action.payload.id),
        };
      }
      return {
        items: state.items.map((i) =>
          i.id === action.payload.id
            ? { ...i, quantity: action.payload.quantity }
            : i
        ),
      };
    }
    case 'CLEAR':
      return { items: [] };
    case 'REHYDRATE':
      return { items: action.payload };
    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

interface CartContextValue {
  state: CartState;
  dispatch: React.Dispatch<CartAction>;
  totalItems: number;
  subtotal: number;
}

const CartContext = createContext<CartContextValue>({
  state: { items: [] },
  dispatch: () => {},
  totalItems: 0,
  subtotal: 0,
});

export function useCart(): CartContextValue {
  return useContext(CartContext);
}

// ─── Provider ────────────────────────────────────────────────────────────────

const CART_STORAGE_KEY = '@shawarbq_cart';

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [] });

  // Rehydrate on mount
  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          const items: CartItem[] = JSON.parse(raw);
          dispatch({ type: 'REHYDRATE', payload: items });
        } catch {
          // ignore parse errors
        }
      }
    });
  }, []);

  // Persist on every change
  useEffect(() => {
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.items));
  }, [state.items]);

  const totalItems = state.items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = state.items.reduce(
    (acc, i) => acc + i.price * i.quantity,
    0
  );

  return (
    <CartContext.Provider value={{ state, dispatch, totalItems, subtotal }}>
      {children}
    </CartContext.Provider>
  );
}
