import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MarketApi, OrdersApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { Screen } from '@/components/ui/Screen';
import { StateView } from '@/components/ui/StateView';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackImage = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const money = (value) => `PKR ${Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const absolute = (value) => {
  if (!value) return null;
  if (/^(https?:|data:|blob:)/i.test(value)) return value;
  return `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;
};
const makeIdempotencyKey = (listingId) => `${listingId}-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export default function ListingDetail() {
  const { listingId } = useLocalSearchParams();
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const currentUser = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const galleryRef = useRef(null);
  const idempotencyKey = useRef(makeIdempotencyKey(String(listingId || 'listing')));
  const query = useQuery({
    queryKey: ['listing', listingId],
    queryFn: () => MarketApi.get(listingId),
    enabled: Boolean(listingId),
  });
  const listing = query.data?.data;
  const [imageIndex, setImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState({});
  const [fullScreen, setFullScreen] = useState(false);
  const [quantity, setQuantity] = useState('1');
  const [shipping, setShipping] = useState({
    name: currentUser?.name || '',
    phone: currentUser?.phone || '',
    province: '',
    district: '',
    city: '',
    address: currentUser?.address || '',
    note: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState('');

  const rawImages = useMemo(
    () => (Array.isArray(listing?.images) ? listing.images.filter(Boolean) : []),
    [listing?.images],
  );
  const galleryItems = rawImages.length ? rawImages : [null];
  const galleryWidth = Math.max(280, Math.min(width - 32, 920));
  const minimum = Math.max(1, Number(listing?.minimum_order_quantity || 1));
  const stock = Math.max(0, Number(listing?.quantity || 0));
  const numericQuantity = Number(quantity);
  const validQuantity = Number.isFinite(numericQuantity)
    && numericQuantity > 0
    && numericQuantity >= minimum
    && numericQuantity <= stock;
  const delivery = Number(listing?.delivery_charge || 0);
  const subtotal = validQuantity ? Number((numericQuantity * Number(listing?.price || 0)).toFixed(2)) : 0;
  const total = Number((subtotal + delivery).toFixed(2));
  const isOwnListing = Boolean(currentUser?.id && listing?.seller_id === currentUser.id);
  const isActive = listing?.active === true && listing?.status === 'active';
  const outOfStock = stock <= 0 || listing?.stock_state === 'out_of_stock';
  const canOrder = isActive && !outOfStock && !isOwnListing;

  useEffect(() => {
    if (!listing) return;
    const nextMinimum = Math.max(1, Number(listing.minimum_order_quantity || 1));
    setQuantity(String(Math.min(Math.max(nextMinimum, 1), Math.max(Number(listing.quantity || 0), 1))));
    idempotencyKey.current = makeIdempotencyKey(listing.id);
    setImageIndex(0);
    setFailedImages({});
  }, [listing?.id]);

  const imageSource = (value, index) => {
    const uri = absolute(value);
    return uri && !failedImages[index] ? { uri } : fallbackImage;
  };

  const goToImage = (next) => {
    const safe = Math.max(0, Math.min(galleryItems.length - 1, next));
    setImageIndex(safe);
    galleryRef.current?.scrollToIndex?.({ index: safe, animated: true });
  };

  const setField = (key, value) => setShipping((current) => ({ ...current, [key]: value }));

  const placeOrder = async () => {
    setSubmitError('');
    if (!currentUser) {
      Alert.alert('Sign in required', 'Please sign in before placing an order.');
      return;
    }
    if (isOwnListing) {
      Alert.alert('Order unavailable', 'You cannot order your own marketplace listing.');
      return;
    }
    if (!isActive) {
      Alert.alert('Inactive listing', 'This listing is not accepting orders.');
      return;
    }
    if (outOfStock) {
      Alert.alert('Out of stock', 'This listing has no available inventory.');
      return;
    }
    if (!Number.isFinite(numericQuantity) || numericQuantity <= 0) {
      Alert.alert('Invalid quantity', 'Quantity must be greater than zero.');
      return;
    }
    if (numericQuantity < minimum) {
      Alert.alert('Minimum order', `The minimum order quantity is ${minimum} ${listing.unit}.`);
      return;
    }
    if (numericQuantity > stock) {
      Alert.alert('Not enough stock', `Only ${stock} ${listing.unit} is currently available.`);
      return;
    }
    const missing = [
      ['name', 'shipping name'],
      ['phone', 'phone number'],
      ['province', 'province'],
      ['district', 'district'],
      ['city', 'city'],
      ['address', 'complete address'],
    ].filter(([key]) => !shipping[key]?.trim());
    if (missing.length) {
      Alert.alert('Shipping details required', `Enter ${missing.map(([, label]) => label).join(', ')}.`);
      return;
    }
    if (submitting) return;
    setSubmitting(true);
    try {
      const response = await OrdersApi.create({
        listing_id: listing.id,
        quantity: numericQuantity,
        shipping_name: shipping.name.trim(),
        shipping_phone: shipping.phone.trim(),
        shipping_province: shipping.province.trim(),
        shipping_district: shipping.district.trim(),
        shipping_city: shipping.city.trim(),
        shipping_address: shipping.address.trim(),
        buyer_note: shipping.note.trim() || null,
        idempotency_key: idempotencyKey.current,
      });
      const order = response.data;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['listing', listingId] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      ]);
      idempotencyKey.current = makeIdempotencyKey(listing.id);
      router.replace({
        pathname: '/(app)/orders/[orderId]',
        params: { orderId: order.id, created: '1', orderNumber: order.order_number },
      });
    } catch (error) {
      const message = error?.kind === 'authentication'
        ? 'Your session has expired. Sign in and try again.'
        : error?.kind === 'network'
          ? 'The network request failed. Your order key was preserved; retrying will not create a duplicate.'
          : error?.message || 'The server could not validate this order.';
      setSubmitError(message);
      Alert.alert('Could not place order', message);
    } finally {
      setSubmitting(false);
    }
  };

  const submitReport = async () => {
    if (!reportReason.trim() || reporting) return;
    setReporting(true);
    setReportFeedback('');
    try {
      await MarketApi.report(listing.id, reportReason.trim(), reportDetails.trim());
      setReportFeedback('Your report was submitted to marketplace moderation.');
      setReportOpen(false);
      setReportReason('');
      setReportDetails('');
    } catch (error) {
      setReportFeedback(error.message || 'The report could not be submitted.');
    } finally {
      setReporting(false);
    }
  };

  if (query.isLoading || query.error || !listing) {
    const empty = !query.isLoading && !query.error && !listing;
    return (
      <Screen title="Marketplace listing">
        <StateView
          loading={query.isLoading}
          error={query.error}
          empty={empty}
          onRetry={query.refetch}
          emptyText="This listing was not found or is no longer available."
        />
      </Screen>
    );
  }

  return (
    <Screen title={listing.title} subtitle={`${listing.category} · ${listing.status}`}>
      <View style={{ width: galleryWidth, maxWidth: '100%', alignSelf: 'center' }}>
        <FlatList
          ref={galleryRef}
          data={galleryItems}
          horizontal
          pagingEnabled
          keyExtractor={(item, index) => `${item || 'fallback'}-${index}`}
          showsHorizontalScrollIndicator={false}
          getItemLayout={(_data, index) => ({ length: galleryWidth, offset: galleryWidth * index, index })}
          onMomentumScrollEnd={(event) => {
            const next = Math.round(event.nativeEvent.contentOffset.x / galleryWidth);
            setImageIndex(Math.max(0, Math.min(galleryItems.length - 1, next)));
          }}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => { setImageIndex(index); setFullScreen(true); }}
              accessibilityRole="button"
              accessibilityLabel={`Open ${listing.title} image ${index + 1} of ${galleryItems.length} full screen`}
              style={{ width: galleryWidth }}
            >
              <Image
                source={imageSource(item, index)}
                onError={() => setFailedImages((current) => ({ ...current, [index]: true }))}
                accessibilityLabel={`${listing.title} product image ${index + 1} of ${galleryItems.length}`}
                style={[styles.hero, { width: galleryWidth, backgroundColor: colors.surface.card }]}
                resizeMode={item ? 'cover' : 'contain'}
              />
            </Pressable>
          )}
        />
        <View style={styles.counter}>
          <Ionicons name="images-outline" color="#fff" size={14} />
          <Text style={styles.counterText}>{imageIndex + 1} / {galleryItems.length}</Text>
        </View>
        {Platform.OS === 'web' && galleryItems.length > 1 ? (
          <>
            <GalleryArrow side="left" disabled={imageIndex === 0} onPress={() => goToImage(imageIndex - 1)} />
            <GalleryArrow side="right" disabled={imageIndex === galleryItems.length - 1} onPress={() => goToImage(imageIndex + 1)} />
          </>
        ) : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
        {galleryItems.map((uri, index) => (
          <Pressable
            key={`${uri || 'fallback'}-thumbnail-${index}`}
            onPress={() => goToImage(index)}
            accessibilityRole="button"
            accessibilityLabel={`Show product image ${index + 1}`}
            accessibilityState={{ selected: imageIndex === index }}
          >
            <Image
              source={imageSource(uri, index)}
              accessibilityLabel={`${listing.title} thumbnail ${index + 1}`}
              style={[styles.thumbnail, { borderColor: imageIndex === index ? colors.brand.primary : colors.border }]}
              resizeMode={uri ? 'cover' : 'contain'}
            />
          </Pressable>
        ))}
      </ScrollView>

      {!isActive ? <Feedback tone="warning" title="Listing inactive" body="The seller or an administrator has disabled ordering for this listing." /> : null}
      {outOfStock ? <Feedback tone="danger" title="Out of stock" body="This product is currently unavailable. You can still review the seller and similar listings below." /> : null}
      {isOwnListing ? <Feedback tone="info" title="Your listing" body="You cannot purchase a listing you own." /> : null}

      <View style={styles.desktopColumns}>
        <View style={styles.mainColumn}>
          <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <View style={styles.titleRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.category, { color: colors.brand.primary }]}>{listing.category}</Text>
                <Text style={[styles.heading, { color: colors.text.primary }]}>{listing.title}</Text>
              </View>
              <View style={[styles.stateBadge, { backgroundColor: isActive ? colors.brand.primaryLight : colors.surface.background }]}>
                <Text style={{ color: isActive ? colors.brand.primary : colors.text.secondary, fontWeight: '800' }}>{isActive ? 'Active' : 'Inactive'}</Text>
              </View>
            </View>
            <Text style={[styles.price, { color: colors.brand.primary }]}>
              {money(listing.price)} <Text style={styles.unit}>/ {listing.unit}</Text>
            </Text>
            <Text style={[styles.sectionHeading, { color: colors.text.primary }]}>Description</Text>
            <Text style={{ color: colors.text.primary, lineHeight: 23 }}>
              {listing.description?.trim() || 'No description was provided by the seller.'}
            </Text>
            <View style={styles.facts}>
              <Fact label="Available quantity" value={`${stock} ${listing.unit}`} colors={colors} />
              <Fact label="Minimum order" value={listing.minimum_order_quantity ? `${minimum} ${listing.unit}` : 'Not configured'} colors={colors} />
              <Fact label="Location" value={listing.location || 'Not specified'} colors={colors} />
              <Fact label="Listing date" value={new Date(listing.created_at).toLocaleDateString()} colors={colors} />
              <Fact label="Listing state" value={isActive ? 'Active' : 'Inactive'} colors={colors} />
              <Fact label="Stock state" value={outOfStock ? 'Out of stock' : 'In stock'} colors={colors} />
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionHeading, { color: colors.text.primary }]}>Seller information</Text>
            <View style={styles.sellerRow}>
              <Image
                source={listing.seller_avatar ? { uri: absolute(listing.seller_avatar) } : fallbackImage}
                style={[styles.avatar, { backgroundColor: colors.surface.background }]}
                accessibilityLabel={`${listing.seller_name || 'Seller'} avatar`}
              />
              <View style={{ flex: 1 }}>
                <View style={styles.sellerName}>
                  <Text style={{ color: colors.text.primary, fontSize: 18, fontWeight: '900' }}>{listing.seller_name || 'Seller'}</Text>
                  {listing.seller_verified ? <Ionicons name="checkmark-circle" size={18} color={colors.semantic.success} accessibilityLabel="Verified seller" /> : null}
                </View>
                <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{listing.seller_farm || 'Farm not provided'}</Text>
                <Text style={{ color: colors.text.secondary, marginTop: 3 }}>{listing.seller_location || listing.location || 'Location not provided'}</Text>
                <Text style={{ color: colors.text.secondary, marginTop: 3 }}>
                  Member since {listing.seller_member_since ? new Date(listing.seller_member_since).toLocaleDateString() : 'not available'}
                </Text>
              </View>
            </View>
            <View style={styles.inlineActions}>
              <Button label="Share listing" variant="secondary" onPress={() => Share.share({ message: `${listing.title} · ${money(listing.price)} · ${listing.location || 'AgriSmart marketplace'}` })} />
              {!isOwnListing ? <Button label="Report listing" variant="ghost" onPress={() => setReportOpen(true)} /> : null}
            </View>
            {reportFeedback ? <Text style={{ color: colors.text.secondary }}>{reportFeedback}</Text> : null}
          </View>
        </View>

        <View style={[styles.orderCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
          <Text style={[styles.sectionHeading, { color: colors.text.primary }]}>Place an order</Text>
          <Text style={{ color: colors.text.secondary, lineHeight: 19 }}>All prices and totals are recalculated by the server before inventory is reserved.</Text>
          <Text style={[styles.fieldLabel, { color: colors.text.primary }]}>Quantity ({listing.unit})</Text>
          <View style={styles.quantityRow}>
            <Pressable
              onPress={() => setQuantity(String(Math.max(minimum, (Number.isFinite(numericQuantity) ? numericQuantity : minimum) - 1)))}
              style={[styles.step, { backgroundColor: colors.brand.primaryLight }]}
              accessibilityRole="button"
              accessibilityLabel="Decrease quantity"
            >
              <Ionicons name="remove" size={22} color={colors.brand.primary} />
            </Pressable>
            <TextInput
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="decimal-pad"
              accessibilityLabel="Order quantity"
              style={[styles.quantityInput, { color: colors.text.primary, borderColor: validQuantity ? colors.border : colors.semantic.error, backgroundColor: colors.surface.background }]}
            />
            <Pressable
              onPress={() => setQuantity(String(Math.min(stock, (Number.isFinite(numericQuantity) ? numericQuantity : minimum) + 1)))}
              style={[styles.step, { backgroundColor: colors.brand.primaryLight }]}
              accessibilityRole="button"
              accessibilityLabel="Increase quantity"
            >
              <Ionicons name="add" size={22} color={colors.brand.primary} />
            </Pressable>
          </View>
          {!validQuantity ? (
            <Text style={{ color: colors.semantic.error, fontSize: 12 }}>
              Enter between {minimum} and {stock} {listing.unit}.
            </Text>
          ) : null}
          <View style={[styles.totals, { borderColor: colors.border }]}>
            <TotalRow label="Unit price" value={money(listing.price)} colors={colors} />
            <TotalRow label="Subtotal" value={money(subtotal)} colors={colors} />
            <TotalRow label="Delivery charge" value={delivery ? money(delivery) : 'Free'} colors={colors} />
            <View style={[styles.grandTotal, { borderTopColor: colors.border }]}>
              <Text style={{ color: colors.text.primary, fontWeight: '900' }}>Final total</Text>
              <Text style={{ color: colors.brand.primary, fontSize: 20, fontWeight: '900' }}>{money(total)}</Text>
            </View>
          </View>
          {[
            ['name', 'Shipping name'],
            ['phone', 'Phone number'],
            ['province', 'Province'],
            ['district', 'District'],
            ['city', 'City'],
            ['address', 'Complete address'],
            ['note', 'Buyer note (optional)'],
          ].map(([key, label]) => (
            <View key={key} style={{ gap: 5 }}>
              <Text style={[styles.fieldLabel, { color: colors.text.primary }]}>{label}</Text>
              <TextInput
                value={shipping[key]}
                onChangeText={(value) => setField(key, value)}
                placeholder={label}
                placeholderTextColor={colors.text.secondary}
                multiline={key === 'address' || key === 'note'}
                accessibilityLabel={label}
                style={[
                  styles.input,
                  (key === 'address' || key === 'note') && styles.multiline,
                  { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background },
                ]}
              />
            </View>
          ))}
          {submitError ? <Feedback tone="danger" title="Order not submitted" body={submitError} compact /> : null}
          <Button
            label={submitting ? 'Placing order…' : `Place order · ${money(total)}`}
            loading={submitting}
            disabled={submitting || !canOrder || !validQuantity}
            onPress={placeOrder}
          />
        </View>
      </View>

      <ListingRail title="Similar listings" rows={listing.similar_listings} colors={colors} />
      <ListingRail title={`${listing.seller_name || 'Seller'}’s other active listings`} rows={listing.seller_listings} colors={colors} />

      <Modal visible={fullScreen} transparent animationType="fade" onRequestClose={() => setFullScreen(false)}>
        <View style={styles.fullScreen}>
          <Pressable style={styles.close} onPress={() => setFullScreen(false)} accessibilityLabel="Close full-screen image">
            <Ionicons name="close" size={28} color="#fff" />
          </Pressable>
          <Image
            source={imageSource(galleryItems[imageIndex], imageIndex)}
            style={styles.fullImage}
            resizeMode="contain"
            accessibilityLabel={`${listing.title} full-screen image ${imageIndex + 1} of ${galleryItems.length}`}
          />
          <View style={styles.fullControls}>
            <Pressable disabled={imageIndex === 0} onPress={() => goToImage(imageIndex - 1)} style={[styles.fullButton, imageIndex === 0 && { opacity: 0.35 }]} accessibilityLabel="Previous full-screen image">
              <Ionicons name="chevron-back" size={27} color="#fff" />
            </Pressable>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{imageIndex + 1} / {galleryItems.length}</Text>
            <Pressable disabled={imageIndex === galleryItems.length - 1} onPress={() => goToImage(imageIndex + 1)} style={[styles.fullButton, imageIndex === galleryItems.length - 1 && { opacity: 0.35 }]} accessibilityLabel="Next full-screen image">
              <Ionicons name="chevron-forward" size={27} color="#fff" />
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={reportOpen} transparent animationType="fade" onRequestClose={() => setReportOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.reportCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionHeading, { color: colors.text.primary }]}>Report listing</Text>
            <Text style={{ color: colors.text.secondary }}>Explain why this listing should be reviewed by marketplace moderation.</Text>
            <TextInput
              value={reportReason}
              onChangeText={setReportReason}
              placeholder="Reason (required)"
              placeholderTextColor={colors.text.secondary}
              style={[styles.input, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background }]}
            />
            <TextInput
              value={reportDetails}
              onChangeText={setReportDetails}
              placeholder="Additional details (optional)"
              placeholderTextColor={colors.text.secondary}
              multiline
              style={[styles.input, styles.multiline, { color: colors.text.primary, borderColor: colors.border, backgroundColor: colors.surface.background }]}
            />
            <View style={styles.inlineActions}>
              <Button label="Cancel" variant="ghost" onPress={() => setReportOpen(false)} />
              <Button label="Submit report" loading={reporting} disabled={!reportReason.trim()} onPress={submitReport} />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function GalleryArrow({ side, disabled, onPress }) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={`${side === 'left' ? 'Previous' : 'Next'} product image`}
      style={[styles.galleryArrow, side === 'left' ? styles.galleryArrowLeft : styles.galleryArrowRight, disabled && { opacity: 0.3 }]}
    >
      <Ionicons name={side === 'left' ? 'chevron-back' : 'chevron-forward'} size={24} color="#fff" />
    </Pressable>
  );
}

function Fact({ label, value, colors }) {
  return (
    <View style={[styles.fact, { backgroundColor: colors.surface.background, borderColor: colors.border }]}>
      <Text style={{ color: colors.text.secondary, fontSize: 11, textTransform: 'uppercase', fontWeight: '700' }}>{label}</Text>
      <Text style={{ color: colors.text.primary, fontWeight: '800', marginTop: 5 }}>{value}</Text>
    </View>
  );
}

function TotalRow({ label, value, colors }) {
  return (
    <View style={styles.totalRow}>
      <Text style={{ color: colors.text.secondary }}>{label}</Text>
      <Text style={{ color: colors.text.primary, fontWeight: '800' }}>{value}</Text>
    </View>
  );
}

function Feedback({ tone, title, body, compact = false }) {
  const { colors, isDark } = useTheme();
  const palette = tone === 'danger'
    ? { bg: isDark ? '#35171A' : '#FFF0F0', border: colors.semantic.error, icon: 'alert-circle-outline' }
    : tone === 'warning'
      ? { bg: isDark ? '#342A14' : '#FFF8E9', border: colors.semantic.warning, icon: 'warning-outline' }
      : { bg: isDark ? '#132B39' : '#EEF7FF', border: colors.semantic.info, icon: 'information-circle-outline' };
  return (
    <View style={[styles.feedback, compact && { padding: 10 }, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <Ionicons name={palette.icon} size={20} color={palette.border} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: colors.text.primary, fontWeight: '900' }}>{title}</Text>
        <Text style={{ color: colors.text.secondary, marginTop: 2, lineHeight: 18 }}>{body}</Text>
      </View>
    </View>
  );
}

function ListingRail({ title, rows = [], colors }) {
  if (!rows.length) return null;
  return (
    <View style={{ gap: 9 }}>
      <Text style={[styles.sectionHeading, { color: colors.text.primary }]}>{title}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {rows.map((item) => {
          const image = Array.isArray(item.images) ? item.images[0] : null;
          return (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/(app)/marketplace/${item.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`Open ${item.title}`}
              style={[styles.listingCard, { backgroundColor: colors.surface.card, borderColor: colors.border }]}
            >
              <Image source={image ? { uri: absolute(image) } : fallbackImage} style={styles.listingImage} resizeMode={image ? 'cover' : 'contain'} accessibilityLabel={`${item.title} product image`} />
              <View style={{ padding: 10, gap: 3 }}>
                <Text numberOfLines={2} style={{ color: colors.text.primary, fontWeight: '900' }}>{item.title}</Text>
                <Text style={{ color: colors.brand.primary, fontWeight: '900' }}>{money(item.price)} / {item.unit}</Text>
                <Text numberOfLines={1} style={{ color: colors.text.secondary, fontSize: 12 }}>{item.market || item.location || item.seller_name}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 360, borderRadius: 14 },
  counter: { position: 'absolute', right: 12, bottom: 12, backgroundColor: 'rgba(0,0,0,0.68)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 5 },
  counterText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  galleryArrow: { position: 'absolute', top: '42%', width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center' },
  galleryArrowLeft: { left: 12 },
  galleryArrowRight: { right: 12 },
  thumbnails: { gap: 8, paddingVertical: 4 },
  thumbnail: { width: 70, height: 58, borderRadius: 8, borderWidth: 2 },
  desktopColumns: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 14 },
  mainColumn: { flexGrow: 2, flexBasis: 470, gap: 14 },
  orderCard: { flexGrow: 1, flexBasis: 320, maxWidth: 460, borderWidth: 1, borderRadius: 12, padding: 16, gap: 11 },
  card: { borderWidth: 1, borderRadius: 12, padding: 16, gap: 12 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  category: { fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 0.7 },
  heading: { fontSize: 27, lineHeight: 34, fontWeight: '900', marginTop: 3 },
  stateBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  price: { fontSize: 24, fontWeight: '900' },
  unit: { fontSize: 14, fontWeight: '600' },
  sectionHeading: { fontSize: 19, fontWeight: '900' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  fact: { flexGrow: 1, flexBasis: 145, borderWidth: 1, borderRadius: 9, padding: 11 },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 13 },
  avatar: { width: 64, height: 64, borderRadius: 32 },
  sellerName: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  fieldLabel: { fontSize: 12, fontWeight: '800' },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  step: { width: 46, height: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  quantityInput: { flex: 1, minWidth: 90, height: 46, borderWidth: 1, borderRadius: 9, textAlign: 'center', fontWeight: '900' },
  totals: { borderWidth: 1, borderRadius: 9, padding: 11, gap: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  grandTotal: { borderTopWidth: 1, paddingTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 8, paddingHorizontal: 11, paddingVertical: 9 },
  multiline: { minHeight: 86, textAlignVertical: 'top' },
  feedback: { borderWidth: 1, borderRadius: 10, padding: 12, flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  rail: { gap: 10, paddingRight: 4 },
  listingCard: { width: 220, borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  listingImage: { width: '100%', height: 120, backgroundColor: '#EAF2EC' },
  fullScreen: { flex: 1, backgroundColor: 'rgba(0,0,0,0.96)', alignItems: 'center', justifyContent: 'center', padding: 18 },
  fullImage: { width: '100%', height: '82%' },
  close: { position: 'absolute', top: 42, right: 22, zIndex: 2, width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  fullControls: { width: '100%', maxWidth: 430, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  fullButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  reportCard: { width: '100%', maxWidth: 500, borderWidth: 1, borderRadius: 13, padding: 17, gap: 11 },
});
