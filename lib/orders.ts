import { supabase } from './supabase';
import { Order, OrderStatus, OrderWithItems, CartItem } from '@/types';

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus | null> = {
  pending: 'cooking',
  cooking: 'completed',
  completed: null,
};

export async function createOrder(
  customerId: string,
  customerName: string,
  items: CartItem[]
): Promise<Order> {
  if (!items.length) {
    throw new Error('购物车为空，无法下单');
  }

  const totalPrice = items.reduce(
    (sum, item) => sum + item.menuItem.price * item.quantity,
    0
  );

  // Step 1: Insert order
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      customer_id: customerId,
      customer_name: customerName,
      total_price: totalPrice,
      status: 'pending' as OrderStatus,
    })
    .select()
    .single();

  if (orderError || !order) {
    throw new Error('创建订单失败：' + (orderError?.message || '未知错误'));
  }

  // Step 2: Insert order items
  const orderItems = items.map((item) => ({
    order_id: order.id,
    menu_item_id: item.menuItem.id,
    quantity: item.quantity,
    unit_price: item.menuItem.price,
  }));

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(orderItems);

  if (itemsError) {
    // Rollback: delete the order if items insertion fails
    await supabase.from('orders').delete().eq('id', order.id);
    throw new Error('创建订单明细失败：' + itemsError.message);
  }

  return order as Order;
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus
): Promise<Order> {
  // Fetch current order
  const { data: current, error: fetchError } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .single();

  if (fetchError || !current) {
    throw new Error('订单不存在');
  }

  const currentStatus = current.status as OrderStatus;

  // Validate state machine transition
  const allowedNext = VALID_TRANSITIONS[currentStatus];
  if (allowedNext !== newStatus) {
    if (currentStatus === 'completed') {
      throw new Error('订单已完成，无法更改状态');
    }
    throw new Error(
      `状态不可回退：当前 "${currentStatus}"，不能变为 "${newStatus}"`
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from('orders')
    .update({
      status: newStatus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', orderId)
    .select()
    .single();

  if (updateError || !updated) {
    throw new Error('更新订单状态失败：' + (updateError?.message || '未知错误'));
  }

  return updated as Order;
}

export async function getOrderWithItems(
  orderId: string
): Promise<OrderWithItems> {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*, menu_items(*))')
    .eq('id', orderId)
    .single();

  if (error || !data) {
    throw new Error('获取订单详情失败：' + (error?.message || '订单不存在'));
  }

  return data as unknown as OrderWithItems;
}

export async function getOrderHistory(
  customerId: string,
  page: number,
  pageSize: number = 20
): Promise<{ data: OrderWithItems[]; hasMore: boolean }> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize; // fetch one extra to determine hasMore

  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*, menu_items(*))')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error('获取订单历史失败：' + error.message);
  }

  const rows = (data || []) as unknown as OrderWithItems[];
  const hasMore = rows.length > pageSize;

  return {
    data: hasMore ? rows.slice(0, pageSize) : rows,
    hasMore,
  };
}

export async function getTodayOrders(): Promise<OrderWithItems[]> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*, menu_items(*))')
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error('获取今日订单失败：' + error.message);
  }

  return (data || []) as unknown as OrderWithItems[];
}
