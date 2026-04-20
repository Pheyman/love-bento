import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { OrderWithItems, OrderStatus } from '@/types';

interface OrderCardProps {
  order: OrderWithItems;
  onPress: () => void;
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: Colors.statusPending,
  cooking: Colors.statusCooking,
  completed: Colors.statusCompleted,
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: '待接单',
  cooking: '制作中',
  completed: '已完成',
};

export function OrderCard({ order, onPress }: OrderCardProps) {
  const dishNames = order.order_items
    .slice(0, 2)
    .map((i) => i.menu_items?.name || '未知')
    .join('、');
  const extraCount = order.order_items.length - 2;
  const date = new Date(order.created_at);

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.header}>
        <Text style={styles.date}>
          {date.getMonth() + 1}-{date.getDate()}{' '}
          {date.getHours().toString().padStart(2, '0')}:
          {date.getMinutes().toString().padStart(2, '0')}
        </Text>
        <View
          style={[
            styles.badge,
            { backgroundColor: STATUS_COLORS[order.status] },
          ]}
        >
          <Text style={styles.badgeText}>{STATUS_LABELS[order.status]}</Text>
        </View>
      </View>
      <Text style={styles.summary} numberOfLines={1}>
        {dishNames}
        {extraCount > 0 ? ` 等${order.order_items.length}道菜` : ''}
      </Text>
      <Text style={styles.total}>合计 ¥{order.total_price.toFixed(1)}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  date: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  badge: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  summary: {
    fontSize: 16,
    color: Colors.text,
    marginBottom: 4,
  },
  total: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
});
