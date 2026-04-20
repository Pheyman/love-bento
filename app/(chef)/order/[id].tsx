import { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { getOrderWithItems } from '@/lib/orders';
import { updateOrderStatus } from '@/lib/orders';
import { OrderWithItems } from '@/types';

export default function ChefOrderDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      getOrderWithItems(id)
        .then(setOrder)
        .catch(() => {
          Alert.alert('错误', '订单不存在');
          router.back();
        })
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleStatusUpdate = async (newStatus: 'cooking' | 'completed') => {
    if (!order) return;
    try {
      await updateOrderStatus(order.id, newStatus);
      Alert.alert('', newStatus === 'cooking' ? '开始制作！' : '已完成！');
      router.back();
    } catch (error: any) {
      Alert.alert('操作失败', error.message);
    }
  };

  if (loading || !order) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>加载中...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backText}>← 返回</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>订单详情</Text>
        <View style={styles.placeholder} />
      </View>

      <FlatList
        data={order.order_items}
        renderItem={({ item }) => (
          <View style={styles.itemRow}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>
                {item.menu_items?.name || '未知菜品'}
              </Text>
              <Text style={styles.itemMeta}>
                ¥{item.unit_price.toFixed(1)} × {item.quantity}
              </Text>
            </View>
            <Text style={styles.itemTotal}>
              ¥{(item.unit_price * item.quantity).toFixed(1)}
            </Text>
          </View>
        )}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <>
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>顾客</Text>
                <Text style={styles.infoValue}>{order.customer_name}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>下单时间</Text>
                <Text style={styles.infoValue}>
                  {new Date(order.created_at).toLocaleString('zh-CN')}
                </Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>状态</Text>
                <Text
                  style={[
                    styles.infoValue,
                    {
                      color:
                        order.status === 'pending'
                          ? Colors.statusPending
                          : order.status === 'cooking'
                          ? Colors.statusCooking
                          : Colors.statusCompleted,
                    },
                  ]}
                >
                  {order.status === 'pending'
                    ? '🟠 待接单'
                    : order.status === 'cooking'
                    ? '🔵 制作中'
                    : '🟢 已完成'}
                </Text>
              </View>
            </View>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>菜品清单</Text>
            </View>
          </>
        }
        ListFooterComponent={
          <View style={styles.footer}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>合计</Text>
              <Text style={styles.totalPrice}>
                ¥{order.total_price.toFixed(1)}
              </Text>
            </View>

            {order.status === 'pending' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.startButton]}
                onPress={() => handleStatusUpdate('cooking')}
              >
                <Text style={styles.actionButtonText}>🍳 开始制作</Text>
              </TouchableOpacity>
            )}

            {order.status === 'cooking' && (
              <TouchableOpacity
                style={[styles.actionButton, styles.doneButton]}
                onPress={() => handleStatusUpdate('completed')}
              >
                <Text style={styles.actionButtonText}>✅ 完成制作</Text>
              </TouchableOpacity>
            )}

            {order.status === 'completed' && (
              <Text style={styles.completedText}>
                已于 {new Date(order.updated_at).toLocaleTimeString('zh-CN')} 完成
              </Text>
            )}
          </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 60,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  backText: {
    fontSize: 16,
    color: Colors.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
  },
  placeholder: {
    width: 50,
  },
  list: {
    paddingBottom: 40,
  },
  infoSection: {
    backgroundColor: Colors.surface,
    margin: 16,
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.text,
  },
  sectionHeader: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    color: Colors.text,
    marginBottom: 4,
  },
  itemMeta: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  itemTotal: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
  },
  footer: {
    padding: 20,
    paddingTop: 20,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  totalLabel: {
    fontSize: 18,
    color: Colors.text,
  },
  totalPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  actionButton: {
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  startButton: {
    backgroundColor: Colors.statusCooking,
  },
  doneButton: {
    backgroundColor: Colors.statusCompleted,
  },
  actionButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  completedText: {
    textAlign: 'center',
    color: Colors.statusCompleted,
    fontSize: 16,
    fontWeight: '600',
    padding: 18,
  },
});
