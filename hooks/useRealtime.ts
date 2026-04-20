import { useState, useEffect, useRef, useCallback } from 'react';
import { Alert } from 'react-native';
import { supabase } from '@/lib/supabase';
import { getOrderWithItems } from '@/lib/orders';
import { OrderWithItems } from '@/types';
import { RealtimeChannel } from '@supabase/supabase-js';

const RECONNECT_DELAY = 5000;

export function useOrderRealtime(orderId: string) {
  const [order, setOrder] = useState<OrderWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchOrder = useCallback(async () => {
    try {
      const data = await getOrderWithItems(orderId);
      setOrder((prev) => {
        // Check if status changed to completed
        if (prev && prev.status !== 'completed' && data.status === 'completed') {
          Alert.alert('🍱 用餐通知', '您的餐点已做好！');
        }
        return data;
      });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('获取订单失败'));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  const subscribe = useCallback(() => {
    // Clean up existing channel
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`order-realtime-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        () => {
          // Re-fetch full order with items on any update
          fetchOrder();
        }
      )
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          // Schedule reconnect
          if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current);
          }
          reconnectTimerRef.current = setTimeout(() => {
            subscribe();
            fetchOrder(); // Re-fetch to catch up on missed changes
          }, RECONNECT_DELAY);
        }
      });

    channelRef.current = channel;
  }, [orderId, fetchOrder]);

  useEffect(() => {
    fetchOrder();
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
  }, [orderId, fetchOrder, subscribe]);

  return { order, loading, error };
}
