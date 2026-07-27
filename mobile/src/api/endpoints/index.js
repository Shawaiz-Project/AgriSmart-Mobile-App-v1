import { api } from '../client';
export const AuthApi = { login: (email, password) => api.post('/auth/login', { email, password }, { skipAuth: true }), register: (name, email, password, role) => api.post('/auth/register', { name, email, password, role }, { skipAuth: true }), otpRequest: (email, purpose = 'login') => api.post('/auth/otp/request', { email, purpose }, { skipAuth: true }), otpVerify: (email, code, purpose = 'login') => api.post('/auth/otp/verify', { email, code, purpose }, { skipAuth: true }), passwordForgot: (email) => api.post('/auth/password/forgot', { email }, { skipAuth: true }), passwordReset: (email, code, password) => api.post('/auth/password/reset', { email, code, password }, { skipAuth: true }), logout: () => api.post('/auth/logout'), me: () => api.get('/auth/me') };
export const DashboardApi = { overview: () => api.get('/dashboard') };
export const UsersApi = { me: () => api.get('/users/me'), updateMe: (patch) => api.put('/users/me', patch), uploadAvatar: (form) => api.post('/users/me/avatar', undefined, { multipart: form }), registerPushToken: (token) => api.patch('/users/me/push-token', { token }), removePushToken: () => api.del('/users/me/push-token') };
export const FarmsApi = { list: () => api.get('/farms'), get: (id) => api.get(`/farms/${id}`), create: (data) => api.post('/farms', data), update: (id, data) => api.put(`/farms/${id}`, data), remove: (id) => api.del(`/farms/${id}`) };
export const CropsApi = { list: (query = {}) => api.get('/crops', { query }), get: (id) => api.get(`/crops/${id}`), create: (data) => api.post('/crops', data), update: (id, data) => api.put(`/crops/${id}`, data), remove: (id) => api.del(`/crops/${id}`) };
export const MarketApi = { list: (query = {}) => api.get('/marketplace', { query }), mine: () => api.get('/marketplace/mine'), get: (id) => api.get(`/marketplace/${id}`), uploadImages: async (assets) => {
  const form = new FormData();
  for (const asset of assets) {
    const name = asset.fileName || asset.name || `listing-image-${Date.now()}.jpg`;
    if (typeof window !== 'undefined') {
      // Expo web supplies File on current browsers, but older web picker results
      // only expose a blob URI. Convert either form into a browser multipart file.
      const file = asset.file || await fetch(asset.uri).then((response) => response.blob());
      form.append('images', file, name);
    } else {
      form.append('images', { uri: asset.uri, name, type: asset.mimeType || 'image/jpeg' });
    }
  }
  return api.post('/marketplace/images', undefined, { multipart: form });
}, create: (data) => api.post('/marketplace', data), update: (id, data) => api.put(`/marketplace/${id}`, data), remove: (id) => api.del(`/marketplace/${id}`), report: (id, reason, details) => api.post(`/marketplace/${id}/report`, { reason, details }) };
export const OrdersApi = { list: (query = {}) => api.get('/orders', { query }), buying: (query = {}) => api.get('/orders/buying', { query }), selling: (query = {}) => api.get('/orders/selling', { query }), get: (id) => api.get(`/orders/${id}`), create: (data) => api.post('/orders', data, { headers: { 'Idempotency-Key': data.idempotency_key } }), updateStatus: (id, status, reason, extra = {}) => api.patch(`/orders/${id}/status`, { status, reason, ...extra }), cancel: (id, reason) => api.post(`/orders/${id}/cancel`, { reason }) };
export const NotificationsApi = { list: () => api.get('/notifications'), unreadCount: () => api.get('/notifications/unread-count'), markRead: (id) => api.patch(`/notifications/${id}/read`), markAllRead: () => api.patch('/notifications/read-all') };
export const PricesApi = { list: (query = {}) => api.get('/market-prices/prices', { query }), latest: (query = {}) => api.get('/market-prices/latest', { query }), filters: () => api.get('/market-prices/filters'), dashboard: (query = {}) => api.get('/market-prices/dashboard', { query }), trends: (query = {}) => api.get('/market-prices/dashboard', { query }), compare: (query = {}) => api.get('/market-prices/compare', { query }), exportCsv: (query = {}) => api.get('/market-prices/export.csv', { query, responseType: 'text' }) };
export const AmisApi = { prices: (query = {}) => api.get('/amis/prices', { query }), latest: (query = {}) => api.get('/amis/latest', { query }), dashboard: (query = {}) => api.get('/amis/dashboard', { query }) };
export const WeatherApi = { get: (query) => api.get('/weather', { query }) };
export const AiApi = { scan: async (imageUri, cropId) => {
        const form = new FormData();
        if (typeof window !== 'undefined' && imageUri?.startsWith('blob:')) { const blob = await fetch(imageUri).then((response) => response.blob()); form.append('image', blob, 'scan.jpg'); }
        else if (typeof window !== 'undefined' && imageUri?.startsWith('data:')) { const blob = await fetch(imageUri).then((response) => response.blob()); form.append('image', blob, 'scan.jpg'); }
        else form.append('image', { uri: imageUri, name: 'scan.jpg', type: 'image/jpeg' });
        form.append('request_id', `scan-${Date.now()}-${Math.random().toString(36).slice(2)}`);
        if (cropId)
            form.append('crop_id', cropId);
        return api.post('/ai/scan', undefined, { multipart: form });
    }, scans: () => api.get('/ai/scans'), chat: (message, context) => api.post('/ai/chat', { message, context }) };
export const SupportApi = { list: () => api.get('/support/tickets'), create: (subject, body, priority = 'normal') => api.post('/support/tickets', { subject, body, priority }), get: (id) => api.get(`/support/tickets/${id}`), reply: (id, body) => api.post(`/support/tickets/${id}/messages`, { body }) };
export const SubscriptionsApi = { plans: (billing_period = 'monthly') => api.get('/subscriptions/plans', { query: { billing_period } }), me: () => api.get('/subscriptions/me'), quote: (plan_id, billing_period = 'monthly') => api.post('/subscriptions/quote', { plan_id, billing_period }), paymentMethods: () => api.get('/subscriptions/payment-methods'), submitPayment: (form) => api.post('/subscriptions/payments', undefined, { multipart: form }), payments: () => api.get('/subscriptions/payments'), history: () => api.get('/subscriptions/history'), activateFree: () => api.post('/subscriptions/free'), cancel: (reason) => api.post('/subscriptions/cancel', { reason }) };
export const AdminApi = {
    login: (email, password) => api.post('/admin/auth/login', { email, password }, { skipAuth: true }),
    me: () => api.get('/admin/auth/me'),
    dashboard: (query = {}) => api.get('/admin/dashboard', { query }),
    users: (query = {}) => api.get('/admin/users', { query }),
    user: (id) => api.get(`/admin/users/${id}`),
    updateUser: (id, body) => api.patch(`/admin/users/${id}`, body),
    setRole: (id, role, reason) => api.patch(`/admin/users/${id}`, { role, reason }),
    deleteUser: (id, reason) => api.del(`/admin/users/${id}`, { body: { reason } }),
    farms: (query = {}) => api.get('/admin/farms', { query }),
    farm: (id) => api.get(`/admin/farms/${id}`),
    crops: (query = {}) => api.get('/admin/crops', { query }),
    crop: (id) => api.get(`/admin/crops/${id}`),
    listings: (query = {}) => api.get('/admin/listings', { query }),
    listing: (id) => api.get(`/admin/listings/${id}`),
    moderateListing: (id, body) => api.patch(`/admin/listings/${id}/moderate`, body),
    deleteListing: (id, reason) => api.del(`/admin/listings/${id}`, { body: { reason } }),
    restoreListing: (id, reason) => api.post(`/admin/listings/${id}/restore`, { reason }),
    orders: (query = {}) => api.get('/admin/orders', { query }),
    order: (id) => api.get(`/admin/orders/${id}`),
    updateOrderStatus: (id, status, reason) => api.patch(`/admin/orders/${id}/status`, { status, reason }),
    addOrderNote: (id, body) => api.post(`/admin/orders/${id}/notes`, { body }),
    prices: (query = {}) => api.get('/admin/market-prices', { query }),
    createPrice: (body) => api.post('/admin/market-prices', body),
    updatePrice: (id, body) => api.patch(`/admin/market-prices/${id}`, body),
    deletePrice: (id, reason) => api.del(`/admin/market-prices/${id}`, { body: { reason } }),
    restorePrice: (id, reason) => api.post(`/admin/market-prices/${id}/restore`, { reason }),
    importPrices: (form) => api.post('/admin/market-prices/import', undefined, { multipart: form, timeout: 120000 }),
    importBatches: (query = {}) => api.get('/admin/market-prices/imports', { query }),
    syncLogs: (query = {}) => api.get('/admin/market-prices/sync-logs', { query }),
    importBatch: (id) => api.get(`/admin/market-prices/imports/${id}`),
    publishImport: (id, body) => api.post(`/admin/market-prices/imports/${id}/publish`, body),
    rollbackImport: (id, reason) => api.post(`/admin/market-prices/imports/${id}/rollback`, { reason }),
    syncPrices: (reason) => api.post('/admin/market-prices/sync', { reason }),
    diseaseReports: (query = {}) => api.get('/admin/disease-reports', { query }),
    notifications: (query = {}) => api.get('/admin/notifications', { query }),
    broadcast: (body) => api.post('/admin/notifications/broadcast', body),
    subscriptions: (query = {}) => api.get('/admin/subscriptions', { query }),
    subscription: (id) => api.get(`/admin/subscriptions/${id}`),
    grantSubscription: (userId, body) => api.post(`/admin/subscriptions/${userId}/grant`, body),
    extendSubscription: (id, body) => api.post(`/admin/subscriptions/${id}/extend`, body),
    cancelSubscription: (id, reason) => api.post(`/admin/subscriptions/${id}/cancel`, { reason }),
    plans: () => api.get('/admin/subscription-plans'),
    updatePlan: (id, body) => api.patch(`/admin/subscription-plans/${id}`, body),
    discounts: () => api.get('/admin/discounts'),
    createDiscount: (body) => api.post('/admin/discounts', body),
    updateDiscount: (id, body) => api.patch(`/admin/discounts/${id}`, body),
    paymentMethods: () => api.get('/admin/payment-methods'),
    createPaymentMethod: (body) => api.post('/admin/payment-methods', body),
    updatePaymentMethod: (id, body) => api.patch(`/admin/payment-methods/${id}`, body),
    uploadPaymentQr: (form) => api.post('/admin/payment-methods/qr', undefined, { multipart: form }),
    payments: (query = {}) => api.get('/admin/subscription-payments', { query }),
    payment: (id) => api.get(`/admin/subscription-payments/${id}`),
    reviewPayment: (id, body) => api.post(`/admin/subscription-payments/${id}/review`, body),
    approvePayment: (id, body) => api.post(`/admin/subscription-payments/${id}/approve`, body),
    rejectPayment: (id, body) => api.post(`/admin/subscription-payments/${id}/reject`, body),
    tickets: (query = {}) => api.get('/admin/support/tickets', { query }),
    ticket: (id) => api.get(`/admin/support/tickets/${id}`),
    updateTicket: (id, patch) => api.patch(`/admin/support/tickets/${id}`, patch),
    aiUsage: (query = {}) => api.get('/admin/ai-usage', { query }),
    auditLogs: (query = {}) => api.get('/admin/audit-logs', { query }),
    settings: () => api.get('/admin/settings'),
    updateSetting: (key, body) => api.patch(`/admin/settings/${encodeURIComponent(key)}`, body),
    security: () => api.get('/admin/security/policies'),
    aiModels: () => api.get('/admin/ai-models'),
    cmsPages: () => api.get('/admin/cms/pages'),
    roles: () => api.get('/admin/super-admin/roles'),
};
