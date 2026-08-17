// app/(auth)/login.tsx
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Image,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/theme';
import { useAuth } from '@/context/AuthContext';

// ─── Validation ──────────────────────────────────────────────────────────────

function validateEmail(email: string): string | null {
  if (!email.trim()) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address';
  return null;
}

function validatePassword(password: string): string | null {
  if (!password) return 'Password is required';
  if (password.length < 6) return 'Password must be at least 6 characters';
  return null;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function LoginScreen() {
  const { theme } = useTheme();
  const c = theme.colors;
  const router = useRouter();
  const { returnUrl } = useLocalSearchParams<{ returnUrl?: string }>();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    setErrors({ email: emailErr ?? undefined, password: passErr ?? undefined });
    return !emailErr && !passErr;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    setLoading(true);
    setErrors({});
    try {
      await signIn(email.trim(), password);
      if (returnUrl) {
        router.replace(returnUrl as any);
      } else {
        router.replace('/(tabs)/profile');
      }
    } catch (err: any) {
      const code: string = err?.code ?? '';
      let msg = 'Something went wrong. Please try again.';
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        msg = 'Incorrect email or password.';
      } else if (code === 'auth/too-many-requests') {
        msg = 'Too many attempts. Please try again later.';
      } else if (code === 'auth/network-request-failed') {
        msg = 'Network error. Check your connection.';
      }
      setErrors({ general: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Logo + Back */}
          <View style={styles.topRow}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backBtn, { opacity: pressed ? 0.6 : 1 }]}
              hitSlop={12}
            >
              <Ionicons name="chevron-back" size={24} color={c.text} />
            </Pressable>
            <Image
              source={require('@/assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          {/* Heading */}
          <Text style={[styles.title, { color: c.text }]}>WELCOME BACK</Text>
          <Text style={[styles.subtitle, { color: c.textMuted }]}>
            Sign in to your ShawarBQ account
          </Text>

          {/* General error */}
          {errors.general ? (
            <View style={[styles.generalError, { backgroundColor: c.red + '22', borderColor: c.red + '55' }]}>
              <Ionicons name="alert-circle-outline" size={16} color={c.red} />
              <Text style={[styles.generalErrorText, { color: c.red }]}>{errors.general}</Text>
            </View>
          ) : null}

          {/* Email */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: c.textMuted }]}>EMAIL ADDRESS</Text>
            <View style={[
              styles.inputWrap,
              { backgroundColor: c.inputBg, borderColor: errors.email ? c.red : c.cardBorder },
            ]}>
              <Ionicons name="mail-outline" size={18} color={errors.email ? c.red : c.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: c.text }]}
                placeholder="you@example.com"
                placeholderTextColor={c.textMuted}
                value={email}
                onChangeText={(v) => { setEmail(v); if (errors.email) setErrors(e => ({ ...e, email: undefined })); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
              />
            </View>
            {errors.email ? (
              <Text style={[styles.errorText, { color: c.red }]}>{errors.email}</Text>
            ) : null}
          </View>

          {/* Password */}
          <View style={styles.field}>
            <Text style={[styles.label, { color: c.textMuted }]}>PASSWORD</Text>
            <View style={[
              styles.inputWrap,
              { backgroundColor: c.inputBg, borderColor: errors.password ? c.red : c.cardBorder },
            ]}>
              <Ionicons name="lock-closed-outline" size={18} color={errors.password ? c.red : c.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: c.text }]}
                placeholder="••••••••"
                placeholderTextColor={c.textMuted}
                value={password}
                onChangeText={(v) => { setPassword(v); if (errors.password) setErrors(e => ({ ...e, password: undefined })); }}
                secureTextEntry={!showPassword}
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <Pressable onPress={() => setShowPassword(s => !s)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={c.textMuted}
                />
              </Pressable>
            </View>
            {errors.password ? (
              <Text style={[styles.errorText, { color: c.red }]}>{errors.password}</Text>
            ) : null}
          </View>

          {/* Submit */}
          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: pressed && !loading ? c.goldDim : c.gold, opacity: loading ? 0.8 : 1 },
            ]}
          >
            {loading ? (
              <ActivityIndicator color={c.chipActiveText} size="small" />
            ) : (
              <>
                <Ionicons name="log-in-outline" size={18} color={c.chipActiveText} />
                <Text style={[styles.submitBtnText, { color: c.chipActiveText }]}>SIGN IN</Text>
              </>
            )}
          </Pressable>

          {/* Switch to signup */}
          <View style={styles.switchRow}>
            <Text style={[styles.switchText, { color: c.textMuted }]}>Don't have an account? </Text>
            <Pressable onPress={() => router.push('/(auth)/signup')} hitSlop={8}>
              <Text style={[styles.switchLink, { color: c.gold }]}>Sign up</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 24, paddingBottom: 40, flexGrow: 1 },

  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 16,
    marginBottom: 32,
  },
  backBtn: { padding: 4 },
  logo: { width: 38, height: 38, borderRadius: 19 },

  title: {
    fontFamily: 'BebasNeue_400Regular',
    fontSize: 40,
    letterSpacing: 4,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 28,
  },

  generalError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 20,
  },
  generalErrorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    flex: 1,
  },

  field: { marginBottom: 20 },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  errorText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 2,
  },

  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 54,
    borderRadius: 50,
    marginTop: 8,
    marginBottom: 24,
  },
  submitBtnText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    letterSpacing: 2,
  },

  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  switchText: { fontFamily: 'Inter_400Regular', fontSize: 14 },
  switchLink: { fontFamily: 'Inter_600SemiBold', fontSize: 14 },
});
