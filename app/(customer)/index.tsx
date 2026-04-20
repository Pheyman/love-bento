import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { CATEGORIES } from '@/constants/categories';
import { CategoryKey } from '@/types';
import { getMenuItems } from '@/lib/menu';
import { MenuItem } from '@/types';
import { DishCard } from '@/components/DishCard';

export default function CustomerHomePage() {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<CategoryKey>('all');
  const [specials, setSpecials] = useState<MenuItem[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [sp, items] = await Promise.all([
        getMenuItems({ onlySpecial: true, onlyAvailable: true }),
        getMenuItems({
          category: selectedCategory === 'all' ? undefined : selectedCategory,
          onlyAvailable: true,
        }),
      ]);
      setSpecials(sp);
      setMenuItems(items);
    } catch (error) {
      console.error('Failed to load menu:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedCategory]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const renderSpecial = ({ item }: { item: MenuItem }) => (
    <TouchableOpacity
      style={styles.specialCard}
      onPress={() => router.push(`/dish/${item.id}`)}
    >
      {item.image_url ? (
        <Image source={{ uri: item.image_url }} style={styles.specialImage} />
      ) : (
        <View style={[styles.specialImage, styles.specialPlaceholder]}>
          <Text style={styles.specialPlaceholderText}>🍱</Text>
        </View>
      )}
      <Text style={styles.specialName} numberOfLines={1}>
        {item.name}
      </Text>
      <Text style={styles.specialPrice}>¥{item.price.toFixed(1)}</Text>
    </TouchableOpacity>
  );

  const renderDish = ({ item }: { item: MenuItem }) => (
    <DishCard item={item} onPress={() => router.push(`/dish/${item.id}`)} />
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🍱 爱心便当</Text>
        <TouchableOpacity onPress={() => router.push('/(chef)/profile')}>
          <Text style={styles.headerIcon}>👤</Text>
        </TouchableOpacity>
      </View>

      {specials.length > 0 && (
        <View style={styles.specialSection}>
          <Text style={styles.sectionTitle}>今日特价</Text>
          <FlatList
            horizontal
            data={specials}
            renderItem={renderSpecial}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.specialList}
          />
        </View>
      )}

      <View style={styles.tabContainer}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.key}
            style={[
              styles.tab,
              selectedCategory === cat.key && styles.tabActive,
            ]}
            onPress={() => setSelectedCategory(cat.key)}
          >
            <Text
              style={[
                styles.tabText,
                selectedCategory === cat.key && styles.tabTextActive,
              ]}
            >
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={menuItems}
        renderItem={renderDish}
        keyExtractor={(item) => item.id}
        numColumns={2}
        contentContainerStyle={styles.grid}
        columnWrapperStyle={styles.row}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>暂无菜品</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  headerIcon: {
    fontSize: 24,
  },
  specialSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  specialList: {
    paddingHorizontal: 12,
  },
  specialCard: {
    width: 120,
    marginHorizontal: 4,
    backgroundColor: Colors.primaryLight,
    borderRadius: 12,
    padding: 8,
  },
  specialImage: {
    width: 104,
    height: 80,
    borderRadius: 8,
  },
  specialPlaceholder: {
    backgroundColor: Colors.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  specialPlaceholderText: {
    fontSize: 32,
  },
  specialName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginTop: 6,
  },
  specialPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 12,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.surface,
  },
  tabActive: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.white,
    fontWeight: '600',
  },
  grid: {
    padding: 6,
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
});
