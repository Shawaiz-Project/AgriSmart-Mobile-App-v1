import React, { useState, useRef, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, Alert, TextInput } from 'react-native';
import { router } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { OTP_LENGTH } from '@/constants/config';

export default function VerifyOtp() {
  const { colors, typography, spacing } = useTheme();
  const { pendingEmail, pendingPurpose, completeOtp } = useAuthStore();
  
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(45);
  const inputRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer(t => (t > 0 ? t - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  async function submit() {
    if (code.length !== OTP_LENGTH) return Alert.alert('Error', 'Please enter a 6-digit code');
    try {
      setLoading(true);
      await completeOtp(pendingEmail, code, pendingPurpose);
      router.replace('/');
    } catch (e) {
      Alert.alert('Verification failed', e.message || 'Please try again');
    } finally {
      setLoading(false);
    }
  }

  // Generate boxes for UI
  const renderBoxes = () => {
    const boxes = [];
    for (let i = 0; i < OTP_LENGTH; i++) {
      const char = code[i] || '';
      const isActive = i === code.length || (i === OTP_LENGTH - 1 && code.length === OTP_LENGTH);
      
      boxes.push(
        <View 
          key={i} 
          style={[
            styles.box, 
            { borderColor: isActive ? colors.brand.primary : colors.border },
            char ? { backgroundColor: colors.surface.card } : { backgroundColor: colors.surface.background }
          ]}
        >
          <Text style={[typography.h2, { color: colors.text.primary }]}>{char}</Text>
        </View>
      );
    }
    return boxes;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      <View style={[styles.content, { paddingHorizontal: spacing.xxl }]}>
        
        <View style={styles.header}>
          <Text style={[typography.title, styles.title, { color: colors.text.primary }]}>
            Verify OTP
          </Text>
          <Text style={[typography.body, styles.subtitle, { color: colors.text.secondary }]}>
            Enter the 6-digit code sent to{'\n'}
            <Text style={{ fontWeight: '600', color: colors.text.primary }}>{pendingEmail}</Text>
          </Text>
        </View>

        <View style={styles.form}>
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={() => inputRef.current?.focus()}
            style={styles.boxesContainer}
          >
            {renderBoxes()}
          </TouchableOpacity>
          
          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={(t) => setCode(t.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH))}
            keyboardType="number-pad"
            style={styles.hiddenInput}
            maxLength={OTP_LENGTH}
            autoFocus
          />
          
          <Text style={[typography.caption, styles.timer, { color: colors.text.secondary }]}>
            {timer > 0 ? `Resend OTP in 00:${timer.toString().padStart(2, '0')}` : 'Resend OTP'}
          </Text>

          <Button 
            label={pendingPurpose === 'login' ? 'Verify & Login' : 'Verify & Continue'}
            loading={loading} 
            onPress={submit} 
            style={{ marginTop: spacing.lg }}
          />

          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 24 }}>
            <Text style={[typography.label, { color: colors.text.secondary, textAlign: 'center' }]}>
              Change Email
            </Text>
          </TouchableOpacity>
        </View>

      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingTop: 80,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    marginBottom: 16,
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    alignItems: 'center',
  },
  boxesContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  box: {
    width: 48,
    height: 56,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  timer: {
    marginBottom: 8,
  },
});
