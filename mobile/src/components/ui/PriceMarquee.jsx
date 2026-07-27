import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, Animated } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AmisApi } from '@/api/endpoints';
import { useTheme } from '@/theme/ThemeProvider';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SCROLL_SPEED = 60; // pixels per second

function buildMarqueeText(prices) {
  if (!prices || prices.length === 0) return '';

  // Group by city
  const byCity = {};
  prices.forEach(p => {
    const city = p.market || 'Pakistan';
    if (!byCity[city]) byCity[city] = [];
    byCity[city].push(p);
  });

  const cities = Object.keys(byCity);
  let parts = ['Avg. Wholesale Prices Of Commodities in Rs/100Kg'];

  cities.forEach(city => {
    parts.push(`\u2605 ${city.toUpperCase()}`);
    byCity[city].forEach(item => {
      const price = item.minimum_price ?? item.min_price ?? item.minPrice ?? item.average_price ?? 0;
      parts.push(`${item.commodity}  ${price.toLocaleString()}`);
    });
  });

  return parts.join('     ');
}

export function PriceMarquee() {
  const { typography } = useTheme();
  const scrollX = useRef(new Animated.Value(0)).current;
  const [textWidth, setTextWidth] = useState(SCREEN_WIDTH * 10);

  const { data, refetch } = useQuery({
    queryKey: ['amisPrices'],
    queryFn: AmisApi.prices,
    refetchInterval: 300000, // refresh every 5 minutes
  });

  const marqueeText = buildMarqueeText(data?.data);

  useEffect(() => {
    if (!marqueeText) return;

    // Estimate text width at ~8px per char
    const estimatedWidth = Math.max(marqueeText.length * 8, SCREEN_WIDTH * 3);
    setTextWidth(estimatedWidth);

    const duration = (estimatedWidth / SCROLL_SPEED) * 1000;

    scrollX.setValue(SCREEN_WIDTH);

    const anim = Animated.loop(
      Animated.timing(scrollX, {
        toValue: -estimatedWidth,
        duration,
        useNativeDriver: true,
        isInteraction: false,
      })
    );
    anim.start();

    return () => anim.stop();
  }, [marqueeText]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.scrollingContent,
          { width: textWidth + SCREEN_WIDTH, transform: [{ translateX: scrollX }] },
        ]}
      >
        {/* Label */}
        <Text style={[typography.caption, styles.label]}>
          {'Avg. Wholesale Prices – AMIS Pakistan   '}
        </Text>

        {/* City-grouped prices */}
        {data?.data?.map((item, index) => {
          const price = item.minimum_price ?? item.min_price ?? item.minPrice ?? item.average_price ?? 0;
          const isFirstOfCity =
            index === 0 || data.data[index - 1]?.market !== item.market;

          return (
            <Text
              key={item.id ?? index}
              style={[
                typography.caption,
                styles.item,
                isFirstOfCity && styles.cityLabel,
              ]}
            >
              {isFirstOfCity ? `  ★ ${item.market?.toUpperCase()}  ` : ''}
              {item.commodity}
              {'  '}
              <Text style={styles.price}>
                {price > 0 ? `Rs ${price.toLocaleString()}` : '--'}
              </Text>
              {'   '}
            </Text>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 30,
    backgroundColor: '#709F31',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  scrollingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 30,
  },
  label: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12,
    marginRight: 8,
  },
  item: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  cityLabel: {
    color: '#FFEB3B',
    fontWeight: 'bold',
  },
  price: {
    color: '#FFEB3B',
    fontWeight: '600',
  },
});
