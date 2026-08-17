// app/(tabs)/profile.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
  Image,
  TextInput,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useTheme } from '@/theme/theme';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/firebase/config';
import { BRAND } from '@/constants/brand';
import ThemeToggle from '@/components/ThemeToggle';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getInitials(name: string | null): string {
  if (!name) return '?';
  return name
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0].toUpperCase())
    .slice(0, 2)
    .join('');
}

function SectionHeader({ title, color }: { title: string; color: string }) {
  return <Text style={[styles.sectionHeader, { color }]}>{title}</Text>;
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

// ─── Guest Card ───────────────────────────────────────────────────────────────

function GuestCard() {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();

  return (
    <View style={[styles.avatarCard, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
      <View style={[styles.avatar, { backgroundColor: c.gold + '22', borderColor: c.gold }]}>
        <Ionicons name="person" size={40} color={c.gold} />
      </View>
      <Text style={[styles.guestLabel, { color: c.text }]}>Guest</Text>
      <Text style={[styles.guestSub, { color: c.textMuted }]}>
        Sign in to track your orders and manage your profile
      </Text>
      <Pressable
        onPress={() => router.push('/(auth)/login')}
        style={({ pressed }) => [
          styles.loginBtn,
          { backgroundColor: pressed ? c.goldDim : c.gold },
        ]}
      >
        <Ionicons name="log-in-outline" size={18} color={c.chipActiveText} />
        <Text style={[styles.loginBtnText, { color: c.chipActiveText }]}>LOGIN</Text>
      </Pressable>
    </View>
  );
}

// ─── Logged-in Card ───────────────────────────────────────────────────────────

function UserCard() {
  const { theme } = useTheme();
  const c = theme.colors;
  const { user, signOut } = useAuth();

  const [phone, setPhone] = useState('');
  const [phoneEdit, setPhoneEdit] = useState('');
  const [phoneEditing, setPhoneEditing] = useState(false);
  const [phoneSaving, setPhoneSaving] = useState(false);

  const [addresses, setAddresses] = useState<string[]>([]);
  const [newAddress, setNewAddress] = useState('');
  const [addrSaving, setAddrSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Load user doc from Firestore
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (!cancelled && snap.exists()) {
          const data = snap.data();
          setPhone(data.phone ?? '');
          setAddresses(data.addresses ?? []);
        }
      } catch {
        // non-fatal — show empty state
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const savePhone = useCallback(async () => {
    if (!user) return;
    setPhoneSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), { phone: phoneEdit.trim() });
      setPhone(phoneEdit.trim());
      setPhoneEditing(false);
    } catch {
      if (Platform.OS === 'web') window.alert('Could not save phone number. Please try again.');
      else Alert.alert('Error', 'Could not save phone number. Please try again.');
    } finally {
      setPhoneSaving(false);
    }
  }, [user, phoneEdit]);

  const addAddress = useCallback(async () => {
    if (!user || !newAddress.trim()) return;
    const updated = [...addresses, newAddress.trim()];
    setAddrSaving(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), { addresses: updated });
      setAddresses(updated);
      setNewAddress('');
    } catch {
      if (Platform.OS === 'web') window.alert('Could not save address. Please try again.');
      else Alert.alert('Error', 'Could not save address. Please try again.');
    } finally {
      setAddrSaving(false);
    }
  }, [user, addresses, newAddress]);

  const deleteAddress = useCallback(
    async (index: number) => {
      if (!user) return;
      
      const doDelete = async () => {
        const updated = addresses.filter((_, i) => i !== index);
        try {
          await updateDoc(doc(db, 'users', user.uid), { addresses: updated });
          setAddresses(updated);
        } catch {
          if (Platform.OS === 'web') window.alert('Could not delete address.');
          else Alert.alert('Error', 'Could not delete address.');
        }
      };

      if (Platform.OS === 'web') {
        if (window.confirm('Delete this saved address?')) {
          doDelete();
        }
        return;
      }

      Alert.alert('Remove Address', 'Delete this saved address?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: doDelete },
      ]);
    },
    [user, addresses]
  );

  const handleSignOut = () => {
    if (Platform.OS === 'web') {
      if (window.confirm('Are you sure you want to sign out?')) {
        signOut();
      }
      return;
    }
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

  const displayName = user?.displayName ?? user?.email ?? 'User';
  const initials = getInitials(user?.displayName ?? null);

  return (
    <>
      {/* ── Identity card ── */}
      <View style={[styles.avatarCard, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
        {/* Initials avatar */}
        <View style={[styles.avatar, { backgroundColor: c.gold + '22', borderColor: c.gold }]}>
          <Text style={[styles.initials, { color: c.gold }]}>{initials}</Text>
        </View>
        <Text style={[styles.guestLabel, { color: c.text }]}>{displayName}</Text>
        <Text style={[styles.guestSub, { color: c.textMuted }]}>{user?.email}</Text>

        {/* Sign out */}
        <Pressable
          onPress={handleSignOut}
          style={({ pressed }) => [
            styles.signOutBtn,
            { borderColor: c.cardBorder, backgroundColor: pressed ? c.inputBg : 'transparent' },
          ]}
        >
          <Ionicons name="log-out-outline" size={16} color={c.textMuted} />
          <Text style={[styles.signOutText, { color: c.textMuted }]}>Sign Out</Text>
        </Pressable>
      </View>

      {loadingData ? (
        <ActivityIndicator color={c.gold} style={{ marginVertical: 24 }} />
      ) : (
        <>
          {/* ── Phone number ── */}
          <View style={styles.section}>
            <SectionHeader title="CONTACT" color={c.gold} />
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Phone Number</Text>

              {phoneEditing ? (
                <View style={styles.editRow}>
                  <View style={[styles.inputWrap, { backgroundColor: c.inputBg, borderColor: c.cardBorder, flex: 1 }]}>
                    <TextInput
                      style={[styles.input, { color: c.text }]}
                      value={phoneEdit}
                      onChangeText={setPhoneEdit}
                      placeholder="+92 300 0000000"
                      placeholderTextColor={c.textMuted}
                      keyboardType="phone-pad"
                      autoFocus
                    />
                  </View>
                  <Pressable
                    onPress={savePhone}
                    disabled={phoneSaving}
                    style={[styles.saveBtn, { backgroundColor: c.gold }]}
                  >
                    {phoneSaving ? (
                      <ActivityIndicator size="small" color={c.chipActiveText} />
                    ) : (
                      <Text style={[styles.saveBtnText, { color: c.chipActiveText }]}>Save</Text>
                    )}
                  </Pressable>
                  <Pressable
                    onPress={() => { setPhoneEditing(false); setPhoneEdit(phone); }}
                    style={[styles.cancelBtn, { borderColor: c.cardBorder }]}
                  >
                    <Ionicons name="close" size={18} color={c.textMuted} />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={() => { setPhoneEdit(phone); setPhoneEditing(true); }}
                  style={styles.editRowReadonly}
                >
                  <Text style={[styles.fieldValue, { color: phone ? c.text : c.textMuted }]}>
                    {phone || 'Tap to add phone number'}
                  </Text>
                  <Ionicons name="pencil-outline" size={16} color={c.gold} />
                </Pressable>
              )}
            </View>
          </View>

          {/* ── Addresses ── */}
          <View style={styles.section}>
            <SectionHeader title="SAVED ADDRESSES" color={c.gold} />
            <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
              {addresses.length === 0 && (
                <Text style={[styles.emptyText, { color: c.textMuted }]}>
                  No saved addresses yet
                </Text>
              )}

              {addresses.map((addr, i) => (
                <React.Fragment key={i}>
                  {i > 0 && <Divider color={c.cardBorder} />}
                  <View style={styles.addressRow}>
                    <Ionicons name="location-outline" size={16} color={c.gold} style={{ marginTop: 2 }} />
                    <Text style={[styles.addressText, { color: c.text }]}>{addr}</Text>
                    <Pressable
                      onPress={() => deleteAddress(i)}
                      hitSlop={8}
                      style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
                    >
                      <Ionicons name="trash-outline" size={17} color={c.red} />
                    </Pressable>
                  </View>
                </React.Fragment>
              ))}

              {/* Add address */}
              <View style={[styles.addRow, addresses.length > 0 && { borderTopWidth: 1, borderTopColor: c.cardBorder, marginTop: 12, paddingTop: 12 }]}>
                <View style={[styles.inputWrap, { backgroundColor: c.inputBg, borderColor: c.cardBorder, flex: 1 }]}>
                  <TextInput
                    style={[styles.input, { color: c.text }]}
                    value={newAddress}
                    onChangeText={setNewAddress}
                    placeholder="Add a new address…"
                    placeholderTextColor={c.textMuted}
                    returnKeyType="done"
                    onSubmitEditing={addAddress}
                  />
                </View>
                <Pressable
                  onPress={addAddress}
                  disabled={addrSaving || !newAddress.trim()}
                  style={[
                    styles.addBtn,
                    { backgroundColor: c.gold, opacity: !newAddress.trim() ? 0.5 : 1 },
                  ]}
                >
                  {addrSaving ? (
                    <ActivityIndicator size="small" color={c.chipActiveText} />
                  ) : (
                    <Ionicons name="add" size={20} color={c.chipActiveText} />
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </>
      )}
    </>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function ProfileScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const { user } = useAuth();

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

        {/* Auth-aware card */}
        {user ? <UserCard /> : <GuestCard />}

        {/* Appearance — always visible */}
        <View style={styles.section}>
          <SectionHeader title="APPEARANCE" color={c.gold} />
          <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            <Text style={[styles.settingLabel, { color: c.text }]}>Theme</Text>
            <View style={{ marginTop: 12 }}>
              <ThemeToggle />
            </View>
          </View>
        </View>

        {/* About — always visible */}
        <View style={styles.section}>
          <SectionHeader title="ABOUT" color={c.gold} />
          <View style={[styles.card, { backgroundColor: c.cardBg, borderColor: c.cardBorder }]}>
            <InfoRow icon="restaurant-outline" label={BRAND.name} value={BRAND.tagline} color={c} />
            <Divider color={c.cardBorder} />
            <InfoRow icon="location-outline" label="Address" value={BRAND.address} color={c} />
            <Divider color={c.cardBorder} />
            <InfoRow icon="call-outline" label="Phone" value={BRAND.phone} color={c} />
          </View>
        </View>

        <Text style={[styles.versionText, { color: c.textMuted }]}>
          ShawarBQ v1.0.0 · Stage 2
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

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
  initials: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 30,
    letterSpacing: 2,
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
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 50,
    paddingHorizontal: 20,
    paddingVertical: 9,
    marginTop: 4,
  },
  signOutText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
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

  fieldLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  fieldValue: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    flex: 1,
  },

  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editRowReadonly: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 44,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
  },
  saveBtn: {
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  cancelBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
    marginVertical: 8,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 10,
  },
  addressText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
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
