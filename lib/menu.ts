import { supabase } from './supabase';
import { MenuItem, CategoryKey } from '@/types';
import { deleteDishImage } from './storage';

const MAX_TODAY_SPECIAL = 5;

export async function getMenuItems(options?: {
  category?: CategoryKey;
  onlyAvailable?: boolean;
  onlySpecial?: boolean;
}): Promise<MenuItem[]> {
  let query = supabase.from('menu_items').select('*');

  if (options?.onlyAvailable) {
    query = query.eq('is_available', true);
  }
  if (options?.onlySpecial) {
    query = query.eq('is_today_special', true);
  }
  if (options?.category && options.category !== 'all') {
    query = query.eq('category', options.category);
  }

  query = query.order('created_at', { ascending: false });

  const { data, error } = await query;

  if (error) {
    throw new Error('获取菜单失败：' + error.message);
  }

  return (data || []) as MenuItem[];
}

export async function getMenuItem(id: string): Promise<MenuItem> {
  const { data, error } = await supabase
    .from('menu_items')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !data) {
    throw new Error('菜品不存在');
  }

  return data as MenuItem;
}

export async function createMenuItem(data: {
  name: string;
  description?: string;
  price: number;
  category: MenuItem['category'];
  image_url?: string;
}): Promise<MenuItem> {
  const { data: item, error } = await supabase
    .from('menu_items')
    .insert({
      name: data.name,
      description: data.description || null,
      price: data.price,
      category: data.category,
      image_url: data.image_url || null,
      is_today_special: false,
      is_available: true,
    })
    .select()
    .single();

  if (error || !item) {
    throw new Error('添加菜品失败：' + (error?.message || '未知错误'));
  }

  return item as MenuItem;
}

export async function updateMenuItem(
  id: string,
  data: Partial<Omit<MenuItem, 'id' | 'created_at'>>
): Promise<MenuItem> {
  const { data: item, error } = await supabase
    .from('menu_items')
    .update(data)
    .eq('id', id)
    .select()
    .single();

  if (error || !item) {
    throw new Error('更新菜品失败：' + (error?.message || '未知错误'));
  }

  return item as MenuItem;
}

export async function deleteMenuItem(id: string): Promise<void> {
  // Check if menu item has associated order_items
  const { count, error: countError } = await supabase
    .from('order_items')
    .select('*', { count: 'exact', head: true })
    .eq('menu_item_id', id);

  if (countError) {
    throw new Error('检查菜品关联订单失败：' + countError.message);
  }

  if (count && count > 0) {
    // Soft delete: mark as unavailable
    await supabase
      .from('menu_items')
      .update({ is_available: false, is_today_special: false })
      .eq('id', id);
    return;
  }

  // Hard delete: fetch image_url first, then delete record, then clean storage
  const { data: item } = await supabase
    .from('menu_items')
    .select('image_url')
    .eq('id', id)
    .single();

  const { error: deleteError } = await supabase
    .from('menu_items')
    .delete()
    .eq('id', id);

  if (deleteError) {
    throw new Error('删除菜品失败：' + deleteError.message);
  }

  // Clean up storage image if exists
  if (item?.image_url) {
    await deleteDishImage(item.image_url).catch(() => {
      // Silently ignore storage cleanup errors
    });
  }
}

export async function toggleTodaySpecial(
  id: string,
  value: boolean
): Promise<void> {
  if (value) {
    // Check current count of today specials
    const { count, error: countError } = await supabase
      .from('menu_items')
      .select('*', { count: 'exact', head: true })
      .eq('is_today_special', true)
      .eq('is_available', true);

    if (countError) {
      throw new Error('检查特价数量失败：' + countError.message);
    }

    if (count !== null && count >= MAX_TODAY_SPECIAL) {
      throw new Error(`最多设置 ${MAX_TODAY_SPECIAL} 个今日特价`);
    }
  }

  const { error } = await supabase
    .from('menu_items')
    .update({ is_today_special: value })
    .eq('id', id);

  if (error) {
    throw new Error('更新特价状态失败：' + error.message);
  }
}
