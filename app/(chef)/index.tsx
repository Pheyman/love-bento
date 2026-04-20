import { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useChefOrders } from '@/hooks/useOrders';
import { updateOrderStatus } from '@/lib/orders';
import { OrderWithItems } from '@/types';

export default function ChefHomePage() {
  const router = useRouter();
  const {
    pendingOrders,
    cookingOrders,
    completedOrders,
    todayStats,
    loading,
  } = useChefOrders();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    // useChefOrders auto-refreshes via Realtime
    setTimeout(() => setRefreshing(false), 500);
  };

  const handleStatusUpdate = async (
    orderId: string,
    newStatus: 'cooking' | 'completed'
  ) => {
    try {
      await updateOrderStatus(orderId, newStatus);
      Alert.alert(
        '',
        newStatus === 'cooking' ? '开始制作！' : '已完成！'
      );
    } catch (error: any) {
      Alert.alert('操作失败', error.message);
    }
  };

  const renderOrderCard = (
    order: OrderWithItems,
    showAction?: 'cooking' | 'completed'
  ) => (
    <TouchableOpacity
      key={order.id}
      style={styles.orderCard}
      onPress={() => router.push(`/order/${order.id}`)}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.customerName}>{order.customer_name}</Text>
        <Text style={styles.orderTime}>
          {new Date(order.created_at).toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>
      <Text style={styles.orderSummary} numberOfLines={1}>
        {order.order_items
          .map((i) => `${i.menu_items?.name || '未知'}×${i.quantity}`)
          .join('、')}
      </Text>
      <View style={styles.cardFooter}>
        <Text style={styles.orderTotal}>¥{order.total_price.toFixed(1)}</Text>
        {showAction && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              showAction === 'cooking'
                ? styles.startButton
                : styles.doneButton,
            ]}
            onPress={() => handleStatusUpdate(order.id, showAction)}
          >
            <Text style={styles.actionButtonText}>
              {showAction === 'cooking' ? '🍳 开始制作' : '✅ 完成制作'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={Colors.primary}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🍳 厨房工作台</Text>
      </View>

      <View style={styles.statsContainer}>
        <View style={[styles.statCard, { backgroundColor: Colors.surface }]}>
          <Text style={styles.statNumber}>{todayStats.total}</Text>
          <Text style={styles.statLabel}>今日总单</Text>
        </View>
        <View
          style={[
            styles.statCard,
            { backgroundColor: Colors.statusPending + '20' },
          ]}
        >
          <Text style={[styles.statNumber, { color: Colors.statusPending }]}>
            {todayStats.pending}
          </Text>
          <Text style={styles.statLabel}>待处理</Text>
        </View>
        <View
          style={[
            styles.statCard,
            { backgroundColor: Colors.statusCompleted + '20' },
          ]}
        >
          <Text style={[styles.statNumber, { color: Colors.statusCompleted }]}>
            {todayStats.completed}
          </Text>
          <Text style={styles.statLabel}>已完成</Text>
        </View>
      </View>

      {pendingOrders.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors.statusPending }]}>
            🟠 待接单 ({pendingOrders.length})
          </Text>
          {pendingOrders.map((o) => renderOrderCard(o, 'cooking'))}
        </View>
      )}

      {cookingOrders.length > 0 && (
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: Colors.statusCooking }]}>
            🔵 制作中 ({cookingOrders.length})
          </Text>
          {cookingOrders.map((o) => renderOrderCard(o, 'completed'))}
        </View>
      )}

      {completedOrders.length > 0 && (
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, { color: Colors.statusCompleted }]}
          >
            🟢 已完成
          </Text>
          {completedOrders.map((o) => renderOrderCard(o))}
        </View>
      )}

      {pendingOrders.length === 0 && cookingOrders.length === 0 && (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🎉</Text>
          <Text style={styles.emptyText}>暂无新订单</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  section: {
    marginBottom: 20,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  orderTime: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  orderSummary: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  orderTotal: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  actionButton: {
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  startButton: {
    backgroundColor: Colors.statusCooking,
  },
  doneButton: {
    backgroundColor: Colors.statusCompleted,
  },
  actionButtonText: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 80,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: Colors.textSecondary,
  },
});
