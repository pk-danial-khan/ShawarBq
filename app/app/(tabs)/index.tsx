// app/(tabs)/index.tsx
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  FlatList,
  Dimensions,
  Image,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import Head from 'expo-router/head';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/config';

import { useTheme } from '@/theme/theme';
import { useCart } from '@/context/CartContext';
import { BRAND } from '@/constants/brand';
import { getItemImage, isWeightPriced } from '@/constants/menu';
import PriceTag from '@/components/PriceTag';
import OrderTypePill from '@/components/OrderTypePill';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

const { width } = Dimensions.get('window');

interface PopularItem {
  id: string;
  name: string;
  category: string;
  description?: string;
  imageUrl?: string;
  price?: number;
  priceKg?: number;
  priceHalfKg?: number;
  available: boolean;
  isPopular: boolean;
}

interface PopularCardProps {
  item: PopularItem;
}

const PopularCard = React.memo(function PopularCard({ item }: PopularCardProps) {
  const { theme } = useTheme();
  const { dispatch } = useCart();
  const c = theme.colors;

  const [selectedWeight, setSelectedWeight] = useState<'1KG' | 'HALF_KG'>('1KG');

  const isWeight = item.priceKg !== undefined && item.priceHalfKg !== undefined;
  const imageUrl = getItemImage(item, item.category);
  const unitPrice = isWeight ? (selectedWeight === '1KG' ? item.priceKg! : item.priceHalfKg!) : item.price!;
  const priceLabel = isWeight
    ? `PKR ${(selectedWeight === '1KG' ? item.priceKg! : item.priceHalfKg!).toLocaleString()}/${selectedWeight === '1KG' ? 'kg' : '½kg'}`
    : `PKR ${item.price!.toLocaleString()}`;

  const handleAdd = () => {
    dispatch({
      type: 'ADD_ITEM',
      payload: {
        id: isWeight ? `${item.id}__${selectedWeight}` : item.id,
        dbId: item.id,
        weight: isWeight ? selectedWeight : undefined,
        name: isWeight ? `${item.name} (${selectedWeight === '1KG' ? '1KG' : '½KG'})` : item.name,
        category: item.category,
        price: unitPrice,
        priceLabel,
        image: imageUrl,
      },
    });
    Toast.show({
      type: 'success',
      text1: 'Added to Cart',
      position: 'bottom',
      bottomOffset: 90,
      visibilityTime: 1500,
    });
  };

  return (
    <View style={[styles.popularCard, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
      {/* Cover Image */}
      <View style={styles.popularImgWrap}>
        <Image source={{ uri: imageUrl }} style={styles.popularImg} resizeMode="cover" />
        <View style={[styles.popularBadge, { backgroundColor: c.gold }]}>
          <Ionicons name="flame" size={14} color="#000" />
        </View>
      </View>
      
      {/* Content */}
      <View style={styles.popularContent}>
        <Text style={[styles.popularName, { color: c.text }]} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={[styles.popularDesc, { color: c.textMuted }]} numberOfLines={2}>
          {item.description || 'Tasty BBQ delicacy grilled fresh.'}
        </Text>
        <View style={styles.popularBottom}>
          {isWeight ? (
            <PriceTag 
              priceKg={item.priceKg!} 
              priceHalfKg={item.priceHalfKg!} 
              size="sm" 
              selectedWeight={selectedWeight}
              onSelectWeight={setSelectedWeight}
            />
          ) : (
            <PriceTag price={item.price!} size="sm" />
          )}
          <Pressable
            onPress={handleAdd}
            style={({ pressed }) => [
              styles.popularAddBtn,
              { backgroundColor: c.red, opacity: pressed ? 0.8 : 1 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Add ${item.name} to cart`}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
    </View>
  );
});

export default function HomeScreen() {
  const { theme } = useTheme();
  const router = useRouter();
  const c = theme.colors;
  const insets = useSafeAreaInsets();

  const [popularItems, setPopularItems] = useState<PopularItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Real-time listener for popular items from Firestore
  useEffect(() => {
    const q = query(
      collection(db, 'menuItems'),
      where('isPopular', '==', true),
      where('available', '==', true)
    );

    const unsub = onSnapshot(q, (snap) => {
      const items: PopularItem[] = [];
      snap.forEach(d => items.push({ id: d.id, ...d.data() } as PopularItem));
      setPopularItems(items);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching popular items:', error);
      setLoading(false);
    });

    return () => unsub();
  }, []);

  return (
    <>
      <Head>
        <title>ShawarBQ | Best BBQ & Shawarma in Bahria Town, Lahore</title>
        <meta
          name="description"
          content="Order live from ShawarBQ Bahria Town, Lahore. Fresh BBQ, Shawarmas, and Naans delivered to your doorstep."
        />
        <meta property="og:title" content="ShawarBQ | Best BBQ & Shawarma in Bahria Town, Lahore" />
        <meta
          property="og:description"
          content="Order live from ShawarBQ Bahria Town, Lahore. Fresh BBQ, Shawarmas, and Naans delivered to your doorstep."
        />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="/assets/splash-icon.png" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": ["Restaurant", "LocalBusiness"],
              "name": "ShawarBQ - Beyond Basic Bite",
              "image": "https://shawarbq.com/assets/icon.png",
              "telephone": "0329-4015523",
              "address": {
                "@type": "PostalAddress",
                "streetAddress": "Plaza G5, Eiffel Tower Rd, Violet Block, Bahria Town",
                "addressLocality": "Lahore",
                "postalCode": "53720",
                "addressRegion": "Punjab",
                "addressCountry": "Pakistan"
              },
              "servesCuisine": ["Shawarma", "Barbecue", "Fast Food", "Naan"],
              "priceRange": "$$",
              "url": "https://shawarbq.com"
            })
          }}
        />
      </Head>
      <ScrollView
        style={[styles.container, { backgroundColor: c.bg }]}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero Section ── */}
        <View style={styles.hero}>
        <View style={{ position: 'absolute', top: Math.max(insets.top + 8, 16), right: 16, zIndex: 10 }}>
          <OrderTypePill />
        </View>
        {/* Decorative gradient background */}
        <View style={[styles.heroBg, { backgroundColor: c.pureBlack }]}>
          {/* Subtle gold glow */}
          <View
            style={[
              styles.glow,
              { backgroundColor: c.gold + '18' },
            ]}
          />
        </View>

        {/* High Definition Circular Logo */}
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.heroLogo}
          resizeMode="contain"
        />

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: c.gold }]} />

        {/* Order Now CTA */}
        <Pressable
          onPress={() => router.push('/(tabs)/menu')}
          style={({ pressed }) => [
            styles.orderBtn,
            {
              backgroundColor: c.red,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Go to Menu to order now"
        >
          <Text style={[styles.orderBtnText, { color: '#FFFFFF' }]}>
            ORDER NOW
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
        </Pressable>

        {/* Track Order CTA */}
        <Pressable
          onPress={() => router.push('/track' as any)}
          style={({ pressed }) => [
            styles.trackBtn,
            {
              backgroundColor: pressed ? c.cardBg : 'transparent',
              borderColor: c.gold,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel="Track an existing order"
        >
          <Text style={[styles.trackBtnText, { color: c.gold }]}>
            TRACK ORDER
          </Text>
        </Pressable>

        {/* Address */}
        <View style={styles.addressRow}>
          <Ionicons name="location-outline" size={14} color={c.gray} />
          <Text style={[styles.addressText, { color: c.gray }]}>
            {BRAND.address}
          </Text>
        </View>
      </View>

      {/* ── Popular Section ── */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: c.text }]}>
            POPULAR
          </Text>
          <View style={[styles.sectionLine, { backgroundColor: c.gold }]} />
        </View>

        {loading ? (
          <ActivityIndicator color={c.gold} style={{ paddingVertical: 20 }} />
        ) : popularItems.length === 0 ? (
          <Text style={{ color: c.textMuted, textAlign: 'center', paddingVertical: 20, fontFamily: 'Inter_400Regular', fontSize: 13 }}>
            No popular items right now
          </Text>
        ) : (
          <FlatList
            data={popularItems}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <PopularCard item={item} />}
            contentContainerStyle={styles.popularList}
            scrollEnabled
            initialNumToRender={3}
            maxToRenderPerBatch={3}
            windowSize={3}
          />
        )}
      </View>

      {/* ── Contact CTAs ── */}
      <View style={styles.contactRow}>
        <Pressable 
          onPress={() => Linking.openURL(`tel:${BRAND.phone.replace(/[^0-9+]/g, '')}`)}
          style={({ pressed }) => [
            styles.callCard,
            { backgroundColor: c.cardBg, borderColor: c.cardBorder, flex: 1, opacity: pressed ? 0.8 : 1 }
          ]}
          accessibilityRole="button"
          accessibilityLabel="Call us"
        >
          <Ionicons name="call" size={20} color={c.gold} />
          <View>
            <Text style={[styles.callText, { color: c.text }]}>{BRAND.phone}</Text>
            <Text style={[styles.callSub, { color: c.textMuted }]}>Call us</Text>
          </View>
        </Pressable>

        <Pressable 
          onPress={() => Linking.openURL(`https://wa.me/${BRAND.phone.replace(/[^0-9+]/g, '')}`)}
          style={({ pressed }) => [
            styles.callCard,
            { backgroundColor: '#25D36622', borderColor: '#25D366', flex: 1, opacity: pressed ? 0.8 : 1 }
          ]}
          accessibilityRole="button"
          accessibilityLabel="WhatsApp us"
        >
          <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
          <View>
            <Text style={[styles.callText, { color: c.text }]}>WhatsApp</Text>
            <Text style={[styles.callSub, { color: c.textMuted }]}>Message us</Text>
          </View>
        </Pressable>
      </View>

      <View style={{ height: 24 }} />
    </ScrollView>
    </>
  );
}

const CARD_WIDTH = Math.min(180, (width - 48) * 0.55);

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1 },

  // Hero
  hero: {
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: 48,
    paddingHorizontal: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  heroBg: {
    ...StyleSheet.absoluteFill,
  },
  glow: {
    position: 'absolute',
    top: 40,
    left: '50%',
    marginLeft: -120,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
  heroLogo: {
    width: 170,
    height: 170,
    borderRadius: 85,
    marginBottom: 8,
  },
  divider: {
    width: 48,
    height: 2,
    borderRadius: 1,
    marginVertical: 24,
  },
  orderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 36,
    paddingVertical: 16,
    borderRadius: 50,
    marginBottom: 12,
  },
  orderBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 2,
  },
  trackBtn: {
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 50,
    borderWidth: 1,
    marginBottom: 20,
  },
  trackBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 1,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  addressText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    textAlign: 'center',
    flex: 1,
    lineHeight: 18,
  },

  // Section
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'BebasNeue_400Regular',
    letterSpacing: 3,
  },
  sectionLine: {
    flex: 1,
    height: 1,
    borderRadius: 1,
  },

  // Popular cards
  popularList: {
    paddingRight: 20,
  },
  popularCard: {
    width: 210,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 14,
    overflow: 'hidden',
  },
  popularImgWrap: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
    backgroundColor: '#1E1E1E',
  },
  popularImg: {
    width: '100%',
    height: '100%',
  },
  popularBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  popularContent: {
    padding: 12,
    gap: 4,
  },
  popularName: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    letterSpacing: 0.1,
  },
  popularDesc: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    lineHeight: 15,
  },
  popularBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  popularAddBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Call card
  contactRow: {
    flexDirection: 'row',
    marginHorizontal: 20,
    gap: 12,
  },
  callCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  callText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
  },
  callSub: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
  },
});
