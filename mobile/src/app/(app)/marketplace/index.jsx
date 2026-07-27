import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, SafeAreaView, RefreshControl, TextInput, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { MarketApi } from '@/api/endpoints';
import { API_BASE } from '@/constants/config';
import { listOf, money } from '@/utils/api-data';
import { useTheme } from '@/theme/ThemeProvider';

const fallbackImage = require('../../../../assets/images/app-icon.png');
const serverRoot = API_BASE.replace(/\/api\/v1\/?$/, '');
const absolute = (value) => !value ? null : /^(https?:|data:|blob:)/i.test(value) ? value : `${serverRoot}${value.startsWith('/') ? value : `/${value}`}`;

export default function Marketplace() {
  const { colors, typography, spacing, shadows } = useTheme();
  
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  
  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['marketplace', debouncedSearch, activeCategory],
    queryFn: () => MarketApi.list({ q: debouncedSearch, category: activeCategory === 'All' ? undefined : activeCategory })
  });
  const catalog = useQuery({ queryKey: ['marketplace-categories'], queryFn: () => MarketApi.list({ limit: 60 }) });
  
  const items = listOf(data);

  const categories = ['All', ...new Set(listOf(catalog.data).map((item) => item.category).filter(Boolean))];

  const renderItem = ({ item }) => (
    <TouchableOpacity 
      style={[styles.productCard, { backgroundColor: colors.surface.card, borderColor: colors.border, ...shadows.sm }]}
      onPress={() => router.push(`/(app)/marketplace/${item.id}`)}
      activeOpacity={0.8}
    >
      <View style={styles.imageContainer}>
        <Image source={absolute(Array.isArray(item.images) ? item.images[0] : null) ? { uri: absolute(item.images[0]) } : fallbackImage} style={styles.productImage} resizeMode={item.images?.[0] ? 'cover' : 'contain'} accessibilityLabel={`${item.title} product image`} />
      </View>
      
      <View style={styles.productInfo}>
        <Text style={[typography.label, { color: colors.text.primary, marginBottom: 4 }]} numberOfLines={2}>
          {item.title}
        </Text>
        
        <Text style={[typography.caption, { color: colors.text.secondary, marginBottom: 8 }]} numberOfLines={1}>
          By {item.seller_name || 'Seller'}
        </Text>
        
        <View style={styles.priceRow}>
          <Text style={[typography.h2, { color: colors.brand.primary }]}>
            {money(item.price)}
          </Text>
          <Text style={[typography.caption, { color: colors.text.secondary }]}>
            /{item.unit || 'unit'}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.surface.background }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[typography.h2, { color: colors.text.primary }]}>Marketplace</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Manage my listings" style={[styles.cartButton, { backgroundColor: colors.surface.card, ...shadows.sm }]} onPress={() => router.push('/(app)/marketplace/mine')}>
            <MaterialCommunityIcons name="clipboard-edit-outline" size={22} color={colors.text.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.cartButton, { backgroundColor: colors.surface.card, ...shadows.sm }]} onPress={() => router.push('/(app)/marketplace/orders')}>
            <MaterialCommunityIcons name="cart-outline" size={24} color={colors.text.primary} />
            <View style={[styles.cartBadge, { backgroundColor: colors.brand.primary }]} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchBar, { backgroundColor: colors.surface.card, borderColor: colors.border }]}>
          <MaterialCommunityIcons name="magnify" size={24} color={colors.text.secondary} />
          <TextInput
            style={[styles.searchInput, typography.body, { color: colors.text.primary }]}
            placeholder="Search products..."
            placeholderTextColor={colors.text.secondary}
            value={searchQuery}
            onChangeText={(text) => {
              setSearchQuery(text);
              // In real app, debounce this before setting state
              setTimeout(() => setDebouncedSearch(text), 500);
            }}
          />
        </View>
        <TouchableOpacity style={[styles.filterButton, { backgroundColor: colors.brand.primary }]}>
          <MaterialCommunityIcons name="tune-variant" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Categories */}
      <View style={styles.categoriesContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
          {categories.map(category => {
            const isActive = activeCategory === category;
            return (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryTab,
                  { backgroundColor: isActive ? colors.brand.primary : colors.surface.card, borderColor: isActive ? colors.brand.primary : colors.border },
                ]}
                onPress={() => setActiveCategory(category)}
              >
                <Text style={[
                  typography.label,
                  { color: isActive ? '#FFF' : colors.text.secondary }
                ]}>
                  {category}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Product Grid */}
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        columnWrapperStyle={styles.row}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} />}
        ListEmptyComponent={
          isLoading ? <View style={styles.emptyState}><Text style={[typography.body, { color: colors.text.secondary }]}>Loading marketplace listings…</Text></View> : (
            <View style={styles.emptyState}>
              <MaterialCommunityIcons name="store-search-outline" size={64} color={colors.border} />
              <Text style={[typography.body, { color: colors.text.secondary, marginTop: 16 }]}>
                No products found.
              </Text>
            </View>
          )
        }
      />
      
      {/* Floating Action Button for Sellers */}
      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: colors.brand.primary, ...shadows.md }]}
        onPress={() => router.push('/(app)/marketplace/create')}
      >
        <MaterialCommunityIcons name="plus" size={24} color="#FFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  cartButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 16,
    gap: 12,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
  },
  filterButton: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoriesContainer: {
    marginBottom: 16,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  categoryTab: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  listContent: {
    padding: 12,
    paddingBottom: 80,
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 16,
  },
  productCard: {
    width: '48%',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 1,
    position: 'relative',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  productInfo: {
    padding: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
