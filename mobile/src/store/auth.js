import { create } from 'zustand';
import { secureStore } from '@/lib/secure-storage';
import { AuthApi, AdminApi } from '@/api/endpoints';
export const useAuthStore = create((set, get) => ({ status: 'booting', user: null, token: null, pendingEmail: '', pendingPurpose: 'login', hasSeenOnboarding: false,
    setUser: (user) => set({ user }),
    setPending: (email, purpose) => set({ pendingEmail: email, pendingPurpose: purpose }),
    completeOnboarding: async () => { await secureStore.set('hasSeenOnboarding', 'true'); set({ hasSeenOnboarding: true }); },
    bootstrap: async () => { const [token, seenOb] = await Promise.all([secureStore.getAccessToken(), secureStore.get('hasSeenOnboarding')]); if (seenOb === 'true') set({ hasSeenOnboarding: true }); if (!token)
        return set({ status: 'guest', token: null, user: null }); try {
        const me = await AuthApi.me();
        set({ status: 'authenticated', token, user: me.user });
    }
    catch {
        try {
            const me = await AdminApi.me();
            set({ status: 'authenticated', token, user: me.user });
        }
        catch {
            await secureStore.clearAll();
            set({ status: 'guest', token: null, user: null });
        }
    } },
    login: async (email, password, admin = false) => { const res = admin ? await AdminApi.login(email, password) : await AuthApi.login(email, password); await secureStore.setAccessToken(res.token); set({ status: 'authenticated', token: res.token, user: res.user }); },
    completeOtp: async (email, code, purpose) => { const res = await AuthApi.otpVerify(email, code, purpose); await secureStore.setAccessToken(res.token); set({ status: 'authenticated', token: res.token, user: res.user }); },
    logout: async () => { try {
        await AuthApi.logout();
    }
    catch { } await secureStore.clearAll(); set({ status: 'guest', token: null, user: null, pendingEmail: '', pendingPurpose: 'login' }); }
}));
