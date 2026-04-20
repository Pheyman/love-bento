import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { useCartStore } from '@/stores/cart';

export function CartBadge() {
  const count = useCartStore((s) => s.getTotalCount());

  if (count === 0) return null;

  return (
    <View style={styles.badge}>
      <Text style={styles.text}>{count > 99 ? '99+' : count}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: Colors.error,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  text: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: 'bold',
  },
});
