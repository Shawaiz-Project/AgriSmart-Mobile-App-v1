import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SubscriptionsApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Button } from '@/components/ui/Button';
import { useTheme } from '@/theme/ThemeProvider';

const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;
const money = (value) => `PKR ${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

export default function Subscription() {
  const { colors, isDark } = useTheme();
  const queryClient = useQueryClient();
  const [billingPeriod, setBillingPeriod] = useState('monthly');
  const plans = useQuery({ queryKey: ['plans', billingPeriod], queryFn: () => SubscriptionsApi.plans(billingPeriod) });
  const me = useQuery({ queryKey: ['subscription-me'], queryFn: SubscriptionsApi.me });
  const methods = useQuery({ queryKey: ['subscription-methods'], queryFn: SubscriptionsApi.paymentMethods });
  const payments = useQuery({ queryKey: ['subscription-payments'], queryFn: SubscriptionsApi.payments });
  const history = useQuery({ queryKey: ['subscription-history'], queryFn: SubscriptionsApi.history });
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [selectedMethod, setSelectedMethod] = useState(null);
  const [proof, setProof] = useState(null);
  const [resubmissionOf, setResubmissionOf] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [form, setForm] = useState({
    transaction_ref: '',
    sender_account_name: '',
    sender_account_number: '',
    paid_amount: '',
    payment_date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const quote = useQuery({
    queryKey: ['subscription-quote', selectedPlan?.id, billingPeriod],
    queryFn: () => SubscriptionsApi.quote(selectedPlan.id, billingPeriod),
    enabled: Boolean(selectedPlan?.id),
  });

  const rows = plans.data?.data || [];
  const availableMethods = methods.data?.data || [];
  const paymentRows = payments.data?.data || [];
  const historyRows = history.data?.data || [];
  const current = me.data?.data;
  const entitlement = me.data?.entitlement;
  const selectedQuote = quote.data?.data || selectedPlan?.quote;

  useEffect(() => {
    if (selectedQuote?.final_amount != null) {
      setForm((currentForm) => ({ ...currentForm, paid_amount: String(selectedQuote.final_amount) }));
    }
  }, [selectedQuote?.final_amount]);

  const refreshAll = () => Promise.all([
    me.refetch(), payments.refetch(), history.refetch(), plans.refetch(), methods.refetch(),
  ]);

  const activateFree = useMutation({
    mutationFn: SubscriptionsApi.activateFree,
    onSuccess: async () => {
      await refreshAll();
      setSelectedPlan(null);
      Alert.alert('Free plan active', 'Your entitlements were updated immediately.');
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      if (!selectedPlan || !selectedMethod || !form.transaction_ref.trim() || !form.sender_account_name.trim()
        || !form.sender_account_number.trim() || !form.paid_amount || !form.payment_date || !proof) {
        throw new Error('Select a payment method, attach proof, and complete every required field.');
      }
      if (Number(form.paid_amount) <= 0) throw new Error('Paid amount must be greater than zero.');
      const payload = new FormData();
      payload.append('plan_id', selectedPlan.id);
      payload.append('payment_method_id', selectedMethod.id);
      payload.append('billing_period', billingPeriod);
      payload.append('transaction_ref', form.transaction_ref.trim());
      payload.append('sender_account_name', form.sender_account_name.trim());
      payload.append('sender_account_number', form.sender_account_number.trim());
      payload.append('paid_amount', form.paid_amount);
      payload.append('payment_date', form.payment_date);
      payload.append('notes', form.notes.trim());
      if (resubmissionOf) payload.append('resubmission_of', resubmissionOf);
      if (typeof window !== 'undefined') {
        const blob = proof.file || await fetch(proof.uri).then((response) => response.blob());
        payload.append('screenshot', blob, proof.fileName || proof.name || 'payment-proof.jpg');
      } else {
        payload.append('screenshot', {
          uri: proof.uri,
          name: proof.fileName || 'payment-proof.jpg',
          type: proof.mimeType || 'image/jpeg',
        });
      }
      return SubscriptionsApi.submitPayment(payload);
    },
    onSuccess: async () => {
      await refreshAll();
      Alert.alert('Proof submitted', 'Your payment is pending administrator review. The plan will not activate before approval.');
      closePayment();
    },
  });

  const cancel = useMutation({
    mutationFn: () => SubscriptionsApi.cancel(cancelReason.trim()),
    onSuccess: async () => {
      await refreshAll();
      setCancelOpen(false);
      setCancelReason('');
      Alert.alert('Subscription cancelled', 'Your subscription history has been updated.');
    },
  });

  const choosePlan = (plan, resubmissionId = null) => {
    setSelectedPlan(plan);
    setSelectedMethod(availableMethods[0] || null);
    setProof(null);
    setResubmissionOf(resubmissionId);
    setForm((currentForm) => ({
      ...currentForm,
      transaction_ref: '',
      paid_amount: String(plan.quote?.final_amount ?? plan.price_monthly ?? ''),
      payment_date: new Date().toISOString().slice(0, 10),
      notes: resubmissionId ? `Resubmission for rejected payment ${resubmissionId}` : '',
    }));
  };

  const closePayment = () => {
    setSelectedPlan(null);
    setSelectedMethod(null);
    setProof(null);
    setResubmissionOf(null);
    setForm((currentForm) => ({ ...currentForm, transaction_ref: '', notes: '' }));
  };

  const selectProof = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photo access required', 'Allow photo access to attach a JPEG, PNG, or WebP payment screenshot.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.9,
    });
    if (!result.canceled) setProof(result.assets[0]);
  };

  const activePlan = useMemo(() => rows.find((plan) => plan.code === current?.plan_code), [rows, current?.plan_code]);
  const stateError = plans.error || me.error || methods.error || payments.error || history.error;

  return (
    <Screen title="Subscription and payments" subtitle="Database-managed plans, discounts, payment instructions, approval, and history" scroll={false}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <StateView loading={plans.isLoading || me.isLoading || methods.isLoading} error={stateError} onRetry={refreshAll} />

        {current ? (
          <View style={[styles.currentCard, { backgroundColor: isDark ? '#153A25' : '#EAF8EF', borderColor: colors.brand.primary }]}>
            <View style={styles.titleRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.brand.primary, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' }}>Current plan</Text>
                <Text style={{ color: colors.text.primary, fontSize: 25, fontWeight: '900', marginTop: 4 }}>{current.plan_name}</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: colors.brand.primary }]}>
                <Text style={{ color: colors.text.inverse, fontWeight: '900' }}>ACTIVE</Text>
              </View>
            </View>
            <View style={styles.metricGrid}>
              <Metric label="Remaining days" value={current.remaining_days == null ? 'No expiry' : String(current.remaining_days)} colors={colors} />
              <Metric label="AI scans used today" value={String(entitlement?.ai_scans_used ?? 0)} colors={colors} />
              <Metric label="AI scans remaining" value={entitlement?.ai_scans_remaining == null ? 'Unlimited' : String(entitlement.ai_scans_remaining)} colors={colors} />
              <Metric label="AMIS dashboard" value={current.amis_full_access ? 'Full access' : 'Basic latest prices'} colors={colors} />
              <Metric label="AMIS export" value={current.amis_export ? 'Included' : 'Not included'} colors={colors} />
              <Metric label="Expiry" value={current.ends_at ? new Date(current.ends_at).toLocaleDateString() : 'No expiry'} colors={colors} />
            </View>
            <View style={styles.actions}>
              <Button label={current.plan_code === 'free' ? 'Upgrade plan' : 'Renew or change plan'} onPress={() => {
                const target = rows.find((plan) => plan.code !== 'free' && plan.code !== current.plan_code) || activePlan;
                if (target) choosePlan(target);
              }} />
              {current.id && current.plan_code !== 'free' ? <Button label="Cancel subscription" variant="ghost" onPress={() => setCancelOpen(true)} /> : null}
            </View>
          </View>
        ) : null}

        <View style={styles.periodRow}>
          <Text style={{ color: colors.text.primary, fontWeight: '900' }}>Billing period</Text>
          {['monthly', 'yearly'].map((period) => (
            <Pressable key={period} onPress={() => setBillingPeriod(period)} style={[styles.period, { backgroundColor: billingPeriod === period ? colors.brand.primary : colors.surface.card, borderColor: colors.border }]}>
              <Text style={{ color: billingPeriod === period ? colors.text.inverse : colors.text.secondary, fontWeight: '800', textTransform: 'capitalize' }}>{period}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.planGrid}>
          {rows.map((plan) => {
            const planQuote = plan.quote || {};
            const isCurrent = plan.code === current?.plan_code;
            return (
              <View key={plan.id} style={[styles.planCard, { backgroundColor: colors.surface.card, borderColor: isCurrent ? colors.brand.primary : colors.border }]}>
                <View style={styles.titleRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text.primary, fontSize: 21, fontWeight: '900' }}>{plan.name}</Text>
                    <Text style={{ color: colors.text.secondary, marginTop: 4 }}>{plan.description}</Text>
                  </View>
                  {isCurrent ? <View style={[styles.badge, { backgroundColor: colors.brand.primaryLight }]}><Text style={{ color: colors.brand.primary, fontWeight: '900' }}>CURRENT</Text></View> : null}
                </View>
                <Text style={{ color: colors.brand.primary, fontSize: 24, fontWeight: '900', marginTop: 12 }}>
                  {money(planQuote.final_amount ?? (billingPeriod === 'yearly' ? plan.price_yearly : plan.price_monthly))}
                  <Text style={{ fontSize: 13, color: colors.text.secondary }}> / {billingPeriod === 'yearly' ? 'year' : 'month'}</Text>
                </Text>
                {Number(planQuote.discount_amount || 0) > 0 ? (
                  <Text style={{ color: colors.semantic.success, fontWeight: '800', marginTop: 4 }}>
                    {planQuote.discount?.label || 'Configured discount'}: save {money(planQuote.discount_amount)} from {money(planQuote.original_price)}
                  </Text>
                ) : <Text style={{ color: colors.text.secondary, marginTop: 4 }}>No discount is currently configured.</Text>}
                <View style={{ gap: 7, marginVertical: 13 }}>
                  {(Array.isArray(plan.features) ? plan.features : []).map((feature) => (
                    <View key={feature} style={styles.feature}>
                      <Ionicons name="checkmark-circle" size={18} color={colors.semantic.success} />
                      <Text style={{ color: colors.text.primary, flex: 1 }}>{feature}</Text>
                    </View>
                  ))}
                  <Feature label={plan.daily_scan_limit == null ? 'Unlimited AI scans with abuse protection' : `${plan.daily_scan_limit} AI scans per day`} colors={colors} />
                  <Feature label={plan.amis_full_access ? 'Complete AMIS dashboard and trends' : 'Basic AMIS latest-price list'} colors={colors} />
                  <Feature label={plan.amis_export ? 'AMIS export included' : 'AMIS export not included'} colors={colors} />
                </View>
                <Button
                  label={plan.code === 'free' ? (isCurrent ? 'Free plan active' : 'Use Free plan') : isCurrent ? 'Renew plan' : 'Choose plan'}
                  variant={plan.code === 'free' ? 'secondary' : 'primary'}
                  loading={activateFree.isPending}
                  disabled={plan.code === 'free' && isCurrent}
                  onPress={() => plan.code === 'free' ? activateFree.mutate() : choosePlan(plan)}
                />
              </View>
            );
          })}
        </View>

        {selectedPlan ? (
          <View style={[styles.paymentCard, { backgroundColor: colors.surface.card, borderColor: colors.brand.primary }]}>
            <View style={styles.titleRow}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.text.primary, fontSize: 21, fontWeight: '900' }}>Payment proof · {selectedPlan.name}</Text>
                <Text style={{ color: colors.text.secondary, marginTop: 4 }}>{resubmissionOf ? 'Resubmitting a rejected payment proof.' : 'The plan activates only after administrator approval.'}</Text>
              </View>
              <Pressable onPress={closePayment} accessibilityLabel="Close payment form"><Ionicons name="close" size={24} color={colors.text.primary} /></Pressable>
            </View>

            <View style={[styles.quote, { backgroundColor: colors.surface.background, borderColor: colors.border }]}>
              <QuoteRow label="Original price" value={money(selectedQuote?.original_price)} colors={colors} />
              <QuoteRow label="Discount" value={selectedQuote?.discount_amount ? `− ${money(selectedQuote.discount_amount)}` : money(0)} colors={colors} />
              {selectedQuote?.discount ? <Text style={{ color: colors.semantic.success, fontWeight: '800' }}>{selectedQuote.discount.label || `${selectedQuote.discount.type} discount`}</Text> : null}
              <QuoteRow label="Payable amount" value={money(selectedQuote?.final_amount)} colors={colors} total />
            </View>

            <Text style={{ color: colors.text.primary, fontWeight: '900' }}>Select payment method</Text>
            {availableMethods.length ? (
              <View style={styles.methodGrid}>
                {availableMethods.map((method) => (
                  <Pressable
                    key={method.id}
                    onPress={() => setSelectedMethod(method)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: selectedMethod?.id === method.id }}
                    style={[styles.method, { borderColor: selectedMethod?.id === method.id ? colors.brand.primary : colors.border, backgroundColor: colors.surface.background }]}
                  >
                    <View style={styles.titleRow}>
                      <Text style={{ color: colors.text.primary, fontSize: 16, fontWeight: '900', flex: 1 }}>{method.name}</Text>
                      {selectedMethod?.id === method.id ? <Ionicons name="checkmark-circle" size={20} color={colors.brand.primary} /> : null}
                    </View>
                    <Text style={{ color: colors.text.secondary }}>{method.account_title || 'Account title not supplied'}</Text>
                    <Text selectable style={{ color: colors.text.primary, fontWeight: '800' }}>{method.account_number || method.iban || 'Account number not supplied'}</Text>
                    {method.bank_name ? <Text style={{ color: colors.text.secondary }}>{method.bank_name}{method.branch_name ? ` · ${method.branch_name}` : ''}</Text> : null}
                    {method.instructions ? <Text style={{ color: colors.text.secondary, lineHeight: 19 }}>{method.instructions}</Text> : null}
                    {method.qr_code_url ? <Image source={{ uri: absolute(method.qr_code_url) }} style={styles.qr} resizeMode="contain" accessibilityLabel={`${method.name} payment QR code`} /> : null}
                  </Pressable>
                ))}
              </View>
            ) : <Text style={{ color: colors.semantic.error }}>No active payment method is configured. An administrator must add JazzCash, Easypaisa, or bank-transfer details.</Text>}

            <Pressable onPress={selectProof} style={[styles.proof, { backgroundColor: colors.surface.background, borderColor: colors.brand.primary }]} accessibilityRole="button">
              {proof ? <Image source={{ uri: proof.uri }} style={styles.proofImage} accessibilityLabel="Selected payment proof screenshot" /> : (
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <Ionicons name="cloud-upload-outline" size={30} color={colors.brand.primary} />
                  <Text style={{ color: colors.brand.primary, fontWeight: '900' }}>Attach JPEG, PNG, or WebP payment screenshot</Text>
                </View>
              )}
            </Pressable>

            <View style={styles.formGrid}>
              {[
                ['transaction_ref', 'Transaction ID'],
                ['sender_account_name', 'Sender name'],
                ['sender_account_number', 'Sender account'],
                ['paid_amount', 'Paid amount'],
                ['payment_date', 'Payment date (YYYY-MM-DD)'],
                ['notes', 'Note (optional)'],
              ].map(([key, label]) => (
                <View key={key} style={[styles.field, key === 'notes' && { flexBasis: 300 }]}>
                  <Text style={{ color: colors.text.primary, fontSize: 12, fontWeight: '800' }}>{label}</Text>
                  <TextInput
                    value={form[key]}
                    onChangeText={(value) => setForm((currentForm) => ({ ...currentForm, [key]: value }))}
                    placeholder={label}
                    placeholderTextColor={colors.text.secondary}
                    keyboardType={key === 'paid_amount' ? 'decimal-pad' : 'default'}
                    style={[styles.input, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background }]}
                  />
                </View>
              ))}
            </View>
            {submit.error ? <Text style={{ color: colors.semantic.error }}>{submit.error.message}</Text> : null}
            <View style={styles.actions}>
              <Button label="Cancel" variant="ghost" onPress={closePayment} />
              <Button label={resubmissionOf ? 'Resubmit proof' : 'Submit proof for approval'} loading={submit.isPending} disabled={!availableMethods.length || submit.isPending} onPress={() => submit.mutate()} />
            </View>
          </View>
        ) : null}

        <View style={styles.historyColumns}>
          <HistorySection title="Payment history" colors={colors}>
            {paymentRows.length ? paymentRows.map((payment) => (
              <View key={payment.id} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text.primary, fontWeight: '900' }}>{payment.plan_name} · {money(payment.paid_amount)}</Text>
                  <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{payment.payment_method_name || 'Payment method'} · {payment.transaction_ref} · {new Date(payment.created_at).toLocaleString()}</Text>
                  {payment.rejection_reason ? <Text style={{ color: colors.semantic.error, marginTop: 4 }}>Rejected: {payment.rejection_reason}</Text> : null}
                </View>
                <Status value={payment.status} colors={colors} isDark={isDark} />
                {payment.status === 'rejected' ? <Button label="Resubmit proof" variant="secondary" onPress={() => {
                  const plan = rows.find((item) => item.id === payment.plan_id);
                  if (plan) choosePlan(plan, payment.id);
                }} /> : null}
              </View>
            )) : <Text style={{ color: colors.text.secondary }}>No payment submissions yet.</Text>}
          </HistorySection>

          <HistorySection title="Subscription history" colors={colors}>
            {historyRows.length ? historyRows.map((item) => (
              <View key={item.id} style={[styles.historyRow, { borderBottomColor: colors.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text.primary, fontWeight: '900', textTransform: 'capitalize' }}>{item.action} · {item.plan_name || 'Plan'}</Text>
                  <Text style={{ color: colors.text.secondary, marginTop: 3 }}>
                    {item.starts_at ? new Date(item.starts_at).toLocaleDateString() : new Date(item.created_at).toLocaleDateString()}
                    {item.ends_at ? ` to ${new Date(item.ends_at).toLocaleDateString()}` : ''}
                  </Text>
                  {item.reason ? <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{item.reason}</Text> : null}
                </View>
              </View>
            )) : <Text style={{ color: colors.text.secondary }}>No subscription changes yet.</Text>}
          </HistorySection>
        </View>

        {cancelOpen ? (
          <View style={[styles.paymentCard, { backgroundColor: colors.surface.card, borderColor: colors.semantic.error }]}>
            <Text style={{ color: colors.text.primary, fontSize: 19, fontWeight: '900' }}>Cancel subscription</Text>
            <Text style={{ color: colors.text.secondary }}>Enter a reason. This action is written to subscription history.</Text>
            <TextInput value={cancelReason} onChangeText={setCancelReason} placeholder="Cancellation reason" placeholderTextColor={colors.text.secondary} multiline style={[styles.input, styles.cancelInput, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background }]} />
            {cancel.error ? <Text style={{ color: colors.semantic.error }}>{cancel.error.message}</Text> : null}
            <View style={styles.actions}>
              <Button label="Keep subscription" variant="secondary" onPress={() => setCancelOpen(false)} />
              <Button label="Confirm cancellation" variant="ghost" loading={cancel.isPending} disabled={!cancelReason.trim()} onPress={() => cancel.mutate()} />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Metric({ label, value, colors }) {
  return <View style={[styles.metric, { backgroundColor: colors.surface.card, borderColor: colors.border }]}><Text style={{ color: colors.text.secondary, fontSize: 11, fontWeight: '800' }}>{label}</Text><Text style={{ color: colors.text.primary, fontSize: 16, fontWeight: '900', marginTop: 5 }}>{value}</Text></View>;
}
function Feature({ label, colors }) {
  return <View style={styles.feature}><Ionicons name="checkmark-circle" size={18} color={colors.semantic.success} /><Text style={{ color: colors.text.primary, flex: 1 }}>{label}</Text></View>;
}
function QuoteRow({ label, value, colors, total = false }) {
  return <View style={[styles.quoteRow, total && { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 9 }]}><Text style={{ color: total ? colors.text.primary : colors.text.secondary, fontWeight: total ? '900' : '600' }}>{label}</Text><Text style={{ color: total ? colors.brand.primary : colors.text.primary, fontSize: total ? 19 : 14, fontWeight: '900' }}>{value}</Text></View>;
}
function HistorySection({ title, children, colors }) {
  return <View style={[styles.historyCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}><Text style={{ color: colors.text.primary, fontSize: 19, fontWeight: '900', marginBottom: 7 }}>{title}</Text>{children}</View>;
}
function Status({ value, colors, isDark }) {
  const good = value === 'approved';
  const bad = value === 'rejected';
  return <View style={[styles.status, { backgroundColor: good ? (isDark ? '#153A25' : '#EAF8EF') : bad ? (isDark ? '#3A171B' : '#FFF0F0') : (isDark ? '#342A14' : '#FFF8E8') }]}><Text style={{ color: good ? colors.semantic.success : bad ? colors.semantic.error : colors.semantic.warning, fontWeight: '900', textTransform: 'capitalize' }}>{value.replaceAll('_', ' ')}</Text></View>;
}

const styles = StyleSheet.create({
  content: { paddingBottom: 36, gap: 14 },
  currentCard: { borderWidth: 1, borderRadius: 13, padding: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metric: { flexGrow: 1, flexBasis: 130, borderWidth: 1, borderRadius: 9, padding: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  period: { minHeight: 38, borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center' },
  planGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  planCard: { flexGrow: 1, flexBasis: 280, borderWidth: 1, borderRadius: 12, padding: 15 },
  feature: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
  paymentCard: { borderWidth: 1, borderRadius: 13, padding: 16, gap: 12 },
  quote: { borderWidth: 1, borderRadius: 10, padding: 12, gap: 8 },
  quoteRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  methodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  method: { flexGrow: 1, flexBasis: 220, borderWidth: 1, borderRadius: 10, padding: 12, gap: 5 },
  qr: { width: 110, height: 110, marginTop: 5 },
  proof: { minHeight: 130, borderWidth: 1, borderStyle: 'dashed', borderRadius: 10, alignItems: 'center', justifyContent: 'center', padding: 10 },
  proofImage: { width: '100%', height: 190, borderRadius: 8 },
  formGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  field: { flexGrow: 1, flexBasis: 190, gap: 5 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9 },
  historyColumns: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  historyCard: { flexGrow: 1, flexBasis: 340, borderWidth: 1, borderRadius: 12, padding: 15 },
  historyRow: { borderBottomWidth: 1, paddingVertical: 10, gap: 8 },
  status: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  cancelInput: { minHeight: 88, textAlignVertical: 'top' },
});
