import { useState, useEffect, useCallback } from 'react';
import { View, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/hooks/useAuth';
import { getOrderHistory } from '@/lib/orders';
import { OrderWithItems } from '@/types';
import { OrderCard } from '@/components/OrderCard';
import { EmptyState } from '@/components/EmptyState';
import { Text } from 'react-native';

export default function OrderHistoryPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  const loadOrders = useCallback(
    async (pageNum: number, isRefresh = false) => {
      if (!user) return;
      try {
        const result = await getOrderHistory(user.id, pageNum);
        if (isRefresh) {
          setOrders(result.data);
        } else {
          setOrders((prev) => [...prev, ...result.data]);
        }
        setHasMore(result.hasMore);
      } catch (error) {
        console.error('Failed to load orders:', error);
      } finally {
        setInitialLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(1);
    await loadOrders(1, true);
    setRefreshing(false);
  };

  const onEndReached = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    const nextPage = page + 1;
    setPage(nextPage);
    await loadOrders(nextPage);
    setLoadingMore(false);
  };

  if (initialLoading) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>我的订单</Text>
        </View>
        <EmptyState
          icon="📋"
          title="暂无订单"
          subtitle="去点餐吧，你爱的人在等你"
          actionLabel="去点餐"
          onAction={() => router.push('/')}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>我的订单</Text>
      </View>
      <FlatList
        data={orders}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            onPress={() => router.push(`/orders/${item.id}`)}
          />
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
          />
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
  },
  list: {
    paddingTop: 8,
    paddingBottom: 40,
  },
});
