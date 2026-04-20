export interface User {
  id: string;
  name: string;
  role: 'customer' | 'chef';
  push_token?: string | null;
  created_at: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: 'main' | 'snack' | 'drink' | 'dessert';
  is_today_special: boolean;
  is_available: boolean;
  created_at: string;
}

export interface Order {
  id: string;
  customer_id: string;
  customer_name: string;
  total_price: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
}

export interface OrderWithItems extends Order {
  order_items: (OrderItem & { menu_items?: MenuItem })[];
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export type CategoryKey = 'all' | 'main' | 'snack' | 'drink' | 'dessert';
export type OrderStatus = 'pending' | 'cooking' | 'completed';
