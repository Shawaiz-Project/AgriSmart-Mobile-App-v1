import React, { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { AuthApi } from '@/api/endpoints';
import { useAuthStore } from '@/store/auth';
export default function ResetPassword() { const { pendingEmail } = useAuthStore(); const [code, setCode] = useState('123456'); const [password, setPassword] = useState('Farmer@12345'); const [loading, setLoading] = useState(false); async function submit() { try {
    setLoading(true);
    await AuthApi.passwordReset(pendingEmail, code, password);
    router.replace('/(public)/login');
}
catch (e) {
    Alert.alert('Reset failed', e.message || 'Please try again');
}
finally {
    setLoading(false);
} } return <Screen title='Reset password' subtitle={`Email: ${pendingEmail || 'unknown'}`}><View style={{ gap: 12 }}><Field label='Reset code' value={code} onChangeText={setCode} placeholder='123456' keyboardType='number-pad'/><Field label='New password' value={password} onChangeText={setPassword} placeholder='Password' secureTextEntry/><Button label='Update password' loading={loading} onPress={submit}/></View></Screen>; }
