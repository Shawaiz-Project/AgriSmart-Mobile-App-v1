import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { secureStore } from '@/lib/secure-storage';

export default function Login() {
  const { colors, typography, spacing } = useTheme();
  const login = useAuthStore(s => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  useEffect(() => {
    // Load remembered email if it exists
    secureStore.get('remembered_email').then((savedEmail) => {
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    });
  }, []);

  async function submit() {
    if (!email || !password) return Alert.alert('Error', 'Please enter your email and password');
    try {
      setLoading(true);
      await login(email.trim(), password);
      
      if (rememberMe) {
        await secureStore.set('remembered_email', email.trim());
      } else {
        await secureStore.remove('remembered_email');
      }
      
      router.replace('/');
    } catch (e) {
      Alert.alert('Login failed', e.message || 'Please try again');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingHorizontal: spacing.xxl }]}>
        
        <View style={styles.header}>
          <Text style={[styles.logoIcon, { color: colors.brand.primary }]}>🌿</Text>
          <Text style={[typography.title, styles.title, { color: colors.text.primary }]}>
            Welcome Back! 👋
          </Text>
          <Text style={[typography.body, styles.subtitle, { color: colors.text.secondary }]}>
            Sign in to continue to AgriSmart
          </Text>
        </View>

        <View style={[styles.form, { gap: spacing.base }]}>
          <Field 
            label="Email Address" 
            value={email} 
            onChangeText={setEmail} 
            placeholder="you@gmail.com" 
            keyboardType="email-address"
            autoCapitalize="none"
          />
          
          <Field 
            label="Password" 
            value={password} 
            onChangeText={setPassword} 
            placeholder="••••••••" 
            secureTextEntry
          />

          <View style={styles.optionsRow}>
            <TouchableOpacity 
              style={styles.rememberMe} 
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons 
                name={rememberMe ? "checkbox-marked" : "checkbox-blank-outline"} 
                size={22} 
                color={rememberMe ? colors.brand.primary : colors.text.secondary} 
              />
              <Text style={[typography.caption, { color: colors.text.primary, marginLeft: 8 }]}>
                Remember me
              </Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => router.push('/(public)/forgot-password')}>
              <Text style={[typography.caption, { color: colors.brand.primary, fontWeight: '600' }]}>
                Forgot Password?
              </Text>
            </TouchableOpacity>
          </View>
          
          <Button 
            label="Login" 
            loading={loading} 
            onPress={submit} 
            style={{ marginTop: spacing.sm }}
          />

          <View style={styles.signupContainer}>
            <Text style={[typography.body, { color: colors.text.secondary }]}>
              New to AgriSmart?{' '}
            </Text>
            <TouchableOpacity onPress={() => router.push('/(public)/signup')}>
              <Text style={[typography.body, { color: colors.brand.primary, fontWeight: '600' }]}>
                Create an account
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[typography.caption, { color: colors.text.secondary, textAlign: 'center' }]}>By continuing, you agree to our</Text>
          <View style={styles.legalLinks}>
            <TouchableOpacity accessibilityRole="link" onPress={() => router.push('/(public)/terms')}><Text style={[typography.caption, { color: colors.brand.primary, fontWeight: '700' }]}>Terms of Service</Text></TouchableOpacity>
            <Text style={[typography.caption, { color: colors.text.secondary }]}> & </Text>
            <TouchableOpacity accessibilityRole="link" onPress={() => router.push('/(public)/privacy')}><Text style={[typography.caption, { color: colors.brand.primary, fontWeight: '700' }]}>Privacy Policy</Text></TouchableOpacity>
          </View>
        </View>

      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  title: {
    marginBottom: 8,
  },
  subtitle: {
    textAlign: 'center',
  },
  form: {
    marginBottom: 40,
  },
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -4,
    marginBottom: 8,
  },
  rememberMe: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signupContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  footer: {
    alignItems: 'center',
    marginTop: 10,
  },
  legalLinks: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
});
