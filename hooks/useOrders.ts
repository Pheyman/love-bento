import { useState, useEffect, useRef, useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { supabase } from '@/lib/supabase';
import { getTodayOrders, getOrderWithItems } from '@/lib/orders';
import { OrderWithItems, OrderStatus } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

const RECONNECT_DELAY = 5000;
const MAX_COMPLETED_DISPLAY = 5;

export interface ChefOrdersState {
  pendingOrders: OrderWithItems[];
  cookingOrders: OrderWithItems[];
  completedOrders: OrderWithItems[];
  todayStats: { total: number; pending: number; completed: number };
  loading: boolean;
}

function groupOrders(orders: OrderWithItems[]) {
  const pending = orders.filter((o) => o.status === 'pending');
  const cooking = orders.filter((o) => o.status === 'cooking');
  const completed = orders
    .filter((o) => o.status === 'completed')
    .slice(0, MAX_COMPLETED_DISPLAY);

  return {
    pendingOrders: pending,
    cookingOrders: cooking,
    completedOrders: completed,
    todayStats: {
      total: orders.length,
      pending: pending.length,
      completed: orders.filter((o) => o.status === 'completed').length,
    },
  };
}

export function useChefOrders(): ChefOrdersState {
  const [allOrders, setAllOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchAllOrders = useCallback(async () => {
    try {
      const orders = await getTodayOrders();
      setAllOrders(orders);
    } catch (err) {
      console.error('Failed to fetch today orders:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const subscribe = useCallback(() => {
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel('chef-orders-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders',
        },
        async (payload) => {
          // New order: fetch full order with items and add to list
          try {
            const newOrder = await getOrderWithItems(payload.new.id);
            setAllOrders((prev) => [newOrder, ...prev]);
            // Haptic feedback for new order
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          } catch (err) {
            console.error('Failed to fetch new order:', err);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
        },
        async (payload) => {
          // Order updated: fetch full data and replace in list
          try {
            const updated = await getOrderWithItems(payload.new.id);
            setAllOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? updated : o))
            );
          } catch (err) {
            console.error('Failed to fetch updated order:', err);
          }
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
          }
          reconnectTimerRef.current = setTimeout(() => {
            subscribe();
            fetchAllOrders();
          }, RECONNECT_DELAY);
        }
      });

    channelRef.current = channel;
  }, [fetchAllOrders]);

  useEffect(() => {
    fetchAllOrders();
    subscribe();

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };
  }, [fetchAllOrders, subscribe]);

  const grouped = groupOrders(allOrders);

  return {
    ...grouped,
    loading,
  };
}
