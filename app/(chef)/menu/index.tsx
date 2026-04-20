import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors } from '@/constants/colors';
import { getMenuItems, updateMenuItem, deleteMenuItem, toggleTodaySpecial } from '@/lib/menu';
import { MenuItem } from '@/types';

export default function MenuManagementPage() {
  const router = useRouter();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMenu = useCallback(async () => {
    try {
      const data = await getMenuItems();
      setItems(data);
    } catch (error) {
      console.error('Failed to load menu:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMenu();
    }, [loadMenu])
  );

  const handleDelete = (item: MenuItem) => {
    Alert.alert('删除菜品', `确定删除「${item.name}」？`, [
      { text: '取消', style: 'cancel' },
      {
        text: '删除',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMenuItem(item.id);
            Alert.alert('', '已删除');
            loadMenu();
          } catch (error: any) {
            Alert.alert('删除失败', error.message);
          }
        },
      },
    ]);
  };

  const handleToggleSpecial = async (item: MenuItem, value: boolean) => {
    try {
      await toggleTodaySpecial(item.id, value);
      loadMenu();
    } catch (error: any) {
      Alert.alert('', error.message);
    }
  };

  const handleToggleAvailable = async (item: MenuItem, value: boolean) => {
    try {
      await updateMenuItem(item.id, { is_available: value });
      loadMenu();
    } catch (error: any) {
      Alert.alert('更新失败', error.message);
    }
  };

  const renderItem = ({ item }: { item: MenuItem }) => (
    <TouchableOpacity
      style={styles.itemCard}
      onPress={() => router.push(`/menu/edit/${item.id}`)}
      onLongPress={() => handleDelete(item)}
    >
      <View style={styles.itemMain}>
        <Text style={styles.itemName}>{item.name}</Text>
        <Text style={styles.itemPrice}>¥{item.price.toFixed(1)}</Text>
      </View>
      <View style={styles.controls}>
        <View style={styles.controlItem}>
          <Text style={styles.controlLabel}>可售</Text>
          <Switch
            value={item.is_available}
            onValueChange={(v) => handleToggleAvailable(item, v)}
            trackColor={{ false: Colors.border, true: Colors.primary }}
          />
        </View>
        <View style={styles.controlItem}>
          <Text style={styles.controlLabel}>特价</Text>
          <Switch
            value={item.is_today_special}
            onValueChange={(v) => handleToggleSpecial(item, v)}
            trackColor={{ false: Colors.border, true: Colors.primary }}
          />
        </View>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => router.push(`/menu/edit/${item.id}`)}
        >
          <Text style={styles.editButtonText}>编辑</Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>菜单管理</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/menu/add')}
        >
          <Text style={styles.addButtonText}>+ 添加</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>暂无菜品</Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => router.push('/menu/add')}
              >
                <Text style={styles.emptyButtonText}>添加第一个菜品</Text>
              </TouchableOpacity>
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
    color: Colors.text,
  },
  addButton: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addButtonText: {
    color: Colors.white,
    fontWeight: '600',
  },
  list: {
    padding: 16,
  },
  itemCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  itemMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  itemName: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  itemPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  controlItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  controlLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  editButton: {
    marginLeft: 'auto',
  },
  editButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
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
    marginBottom: 16,
  },
  emptyButton: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  emptyButtonText: {
    color: Colors.white,
    fontWeight: '600',
  },
});
