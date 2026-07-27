import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { AuthApi } from '@/api/endpoints';

export default function Signup() {
  const { colors, typography, spacing } = useTheme();
  const setPending = useAuthStore(s => s.setPending);
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!name || !email || !password) return Alert.alert('Error', 'Please fill in all fields');
    
    try {
      setLoading(true);
      await AuthApi.register(name.trim(), email.trim(), password, 'farmer');
      setPending(email.trim(), 'register');
      router.push('/(public)/verify-otp');
    } catch (e) {
      Alert.alert('Registration failed', e.message || 'Please try again');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: spacing.xxl, justifyContent: 'center' }}>
          
          <View style={styles.header}>
            <Text style={[styles.logoIcon, { color: colors.brand.primary }]}>🌿</Text>
            <Text style={[typography.title, styles.title, { color: colors.text.primary }]}>
              Create an Account
            </Text>
            <Text style={[typography.body, styles.subtitle, { color: colors.text.secondary }]}>
              Join AgriSmart today
            </Text>
          </View>

          <View style={[styles.form, { gap: spacing.base }]}>
            <Field 
              label="Full Name" 
              value={name} 
              onChangeText={setName} 
              placeholder="John Doe" 
              autoCapitalize="words"
            />
            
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
            
            <Button 
              label="Sign Up" 
              loading={loading} 
              onPress={submit} 
              style={{ marginTop: spacing.md }}
            />

            <View style={styles.loginContainer}>
              <Text style={[typography.body, { color: colors.text.secondary }]}>
                Already have an account?{' '}
              </Text>
              <TouchableOpacity onPress={() => router.push('/(public)/login')}>
                <Text style={[typography.body, { color: colors.brand.primary, fontWeight: '600' }]}>
                  Login
                </Text>
              </TouchableOpacity>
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
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 40,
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
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
});
