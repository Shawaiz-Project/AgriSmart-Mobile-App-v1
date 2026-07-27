import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { AuthApi } from '@/api/endpoints';
import { useAuthStore } from '@/store/auth';
export default function ForgotPassword() { const setPending = useAuthStore(s => s.setPending); const [email, setEmail] = useState('farmer@agrismart.app'); const [loading, setLoading] = useState(false); async function submit() { try {
    setLoading(true);
    await AuthApi.passwordForgot(email);
    setPending(email, 'reset');
    router.push('/(public)/reset-password');
}
catch (e) {
    Alert.alert('Request failed', e.message || 'Please try again');
}
finally {
    setLoading(false);
} } return <Screen title='Forgot password' subtitle='Request a reset code'><View style={{ gap: 12 }}><Field label='Email address' value={email} onChangeText={setEmail} placeholder='you@example.com' keyboardType='email-address'/><Button label='Send reset code' loading={loading} onPress={submit}/></View></Screen>; }
