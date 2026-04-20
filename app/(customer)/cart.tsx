import { View, Text, FlatList, TouchableOpacity, Image, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { useCartStore } from '@/stores/cart';
import { CartItem } from '@/types';
import { EmptyState } from '@/components/EmptyState';

export default function CartPage() {
  const router = useRouter();
  const { items, addItem, removeItem, deleteItem, getTotalPrice } = useCartStore();

  const handleRemove = (cartItem: CartItem) => {
    if (cartItem.quantity === 1) {
      Alert.alert(
        '移除菜品',
        `确定从购物车移除「${cartItem.menuItem.name}」？`,
        [
          { text: '取消', style: 'cancel' },
          {
            text: '移除',
            style: 'destructive',
            onPress: () => deleteItem(cartItem.menuItem.id),
          },
        ]
      );
    } else {
      removeItem(cartItem.menuItem.id);
    }
  };

  if (items.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>购物车</Text>
        </View>
        <EmptyState
          icon="🛒"
          title="购物车是空的"
          subtitle="去挑选你喜欢的菜品吧"
          actionLabel="去逛逛菜单"
          onAction={() => router.push('/')}
        />
      </View>
    );
  }

  const renderItem = ({ cartItem }: { cartItem: CartItem }) => (
    <View style={styles.itemCard}>
      <TouchableOpacity
        style={styles.itemContent}
        onPress={() => router.push(`/dish/${cartItem.menuItem.id}`)}
      >
        {cartItem.menuItem.image_url ? (
          <Image source={{ uri: cartItem.menuItem.image_url }} style={styles.thumbnail} />
        ) : (
          <View style={[styles.thumbnail, styles.thumbnailPlaceholder]}>
            <Text style={styles.thumbnailPlaceholderText}>🍱</Text>
          </View>
        )}
        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={1}>
            {cartItem.menuItem.name}
          </Text>
          <Text style={styles.itemPrice}>¥{cartItem.menuItem.price.toFixed(1)}</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.quantityControl}>
        <TouchableOpacity
          style={styles.quantityButton}
          onPress={() => handleRemove(cartItem)}
        >
          <Text style={styles.quantityButtonText}>
            {cartItem.quantity === 1 ? '🗑' : '－'}
          </Text>
        </TouchableOpacity>
        <Text style={styles.quantity}>{cartItem.quantity}</Text>
        <TouchableOpacity
          style={styles.quantityButton}
          onPress={() => addItem(cartItem.menuItem)}
        >
          <Text style={styles.quantityButtonText}>＋</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.subtotal}>¥{(cartItem.menuItem.price * cartItem.quantity).toFixed(1)}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>购物车</Text>
        <Text style={styles.itemCount}>{items.length} 个菜品</Text>
      </View>

      <FlatList
        data={items}
        renderItem={({ item }) => renderItem({ cartItem: item })}
        keyExtractor={(item) => item.menuItem.id}
        contentContainerStyle={styles.list}
      />

      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>合计</Text>
          <Text style={styles.totalPrice}>¥{getTotalPrice().toFixed(1)}</Text>
        </View>
        <TouchableOpacity
          style={styles.checkoutButton}
          onPress={() => router.push('/confirm')}
        >
          <Text style={styles.checkoutButtonText}>去结算</Text>
        </TouchableOpacity>
      </View>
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
    color: Colors.text,
  },
  itemCount: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  list: {
    padding: 16,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  itemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  thumbnailPlaceholder: {
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  thumbnailPlaceholderText: {
    fontSize: 28,
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  quantityControl: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    gap: 8,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
  },
  quantity: {
    fontSize: 16,
    fontWeight: '600',
    minWidth: 24,
    textAlign: 'center',
  },
  subtotal: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    minWidth: 60,
    textAlign: 'right',
  },
  footer: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
  checkoutButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
  },
  checkoutButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
