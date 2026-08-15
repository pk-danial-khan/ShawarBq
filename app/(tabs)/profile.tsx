// app/(tabs)/profile.tsx
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  SafeAreaView,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { BRAND } from '@/constants/brand';
import ThemeToggle from '@/components/ThemeToggle';

function SectionHeader({ title, color }: { title: string; color: string }) {
  return (
    <Text style={[styles.sectionHeader, { color }]}>{title}</Text>
  );
}

export default function ProfileScreen() {
  const { theme } = useTheme();
  const c = theme.colors;

  const handleLogin = () => {
    Alert.alert(
      'Coming in Stage 2',
      'Authentication (login / sign-up) will be available in the next update.',
      [{ text: 'Got it' }]
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <Text style={[styles.headerTitle, { color: c.text }]}>PROFILE</Text>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.headerLogo}
              resizeMode="contain"
            />
          </View>
        </View>

        {/* Avatar / Login placeholder */}
        <View style={[styles.avatarCard, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
          <View style={[styles.avatar, { backgroundColor: c.gold + '22', borderColor: c.gold }]}>
            <Ionicons name="person" size={40} color={c.gold} />
          </View>
          <Text style={[styles.guestLabel, { color: c.text }]}>Guest</Text>
          <Text style={[styles.guestSub, { color: c.textMuted }]}>
            Sign in to track your orders and manage your profile
          </Text>
          <Pressable
            onPress={handleLogin}
            style={({ pressed }) => [
              styles.loginBtn,
              { backgroundColor: pressed ? c.goldDim : c.gold },
            ]}
          >
            <Ionicons name="log-in-outline" size={18} color={c.chipActiveText} />
            <Text style={[styles.loginBtnText, { color: c.chipActiveText }]}>
              LOGIN  {/* Auth logic — Stage 2 */}
            </Text>
          </Pressable>
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <SectionHeader title="APPEARANCE" color={c.gold} />
          <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            <Text style={[styles.settingLabel, { color: c.text }]}>Theme</Text>
            <View style={{ marginTop: 12 }}>
              <ThemeToggle />
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <SectionHeader title="ABOUT" color={c.gold} />
          <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            <InfoRow
              icon="restaurant-outline"
              label={BRAND.name}
              value={BRAND.tagline}
              color={c}
            />
            <Divider color={c.cardBorder} />
            <InfoRow
              icon="location-outline"
              label="Address"
              value={BRAND.address}
              color={c}
            />
            <Divider color={c.cardBorder} />
            <InfoRow
              icon="call-outline"
              label="Phone"
              value={BRAND.phone}
              color={c}
            />
          </View>
        </View>

        {/* App info */}
        <Text style={[styles.versionText, { color: c.textMuted }]}>
          ShawarBQ v1.0.0 · Stage 1
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Divider({ color }: { color: string }) {
  return <View style={[styles.divider, { backgroundColor: color }]} />;
}

interface InfoRowProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
  color: ReturnType<typeof useTheme>['theme']['colors'];
}

function InfoRow({ icon, label, value, color: c }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: c.gold + '18' }]}>
        <Ionicons name={icon} size={18} color={c.gold} />
      </View>
      <View style={styles.infoText}>
        <Text style={[styles.infoLabel, { color: c.textMuted }]}>{label}</Text>
        <Text style={[styles.infoValue, { color: c.text }]}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },

  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 32,
    letterSpacing: 4,
  },
  headerLogo: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },

  avatarCard: {
    marginHorizontal: 16,
    marginBottom: 24,
    borderRadius: 18,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestLabel: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 24,
    letterSpacing: 2,
  },
  guestSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 4,
  },
  loginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 12,
    borderRadius: 50,
    marginTop: 8,
  },
  loginBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 14,
    letterSpacing: 1.5,
  },

  section: {
    marginHorizontal: 16,
    marginBottom: 20,
    gap: 10,
  },
  sectionHeader: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    letterSpacing: 2,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
  },
  settingLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: { flex: 1, gap: 2 },
  infoLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    lineHeight: 19,
  },
  divider: {
    height: 1,
    marginHorizontal: -16,
  },

  versionText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
