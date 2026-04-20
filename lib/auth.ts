import { supabase } from './supabase';
import { User } from '@/types';

export async function signUp(
  name: string,
  password: string,
  role: 'customer' | 'chef'
): Promise<User> {
  // Use Supabase Auth with email format: name@lovebento.local
  const email = `${name.toLowerCase().replace(/\s+/g, '_')}@lovebento.local`;

  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
  });

  if (authError) {
    if (authError.message.includes('already registered')) {
      throw new Error('该用户名已被注册');
    }
    throw new Error(authError.message);
  }

  if (!authData.user) {
    throw new Error('注册失败，请重试');
  }

  // Insert into users table
  const { data: user, error: insertError } = await supabase
    .from('users')
    .insert({
      id: authData.user.id,
      name,
      role,
    })
    .select()
    .single();

  if (insertError) {
    // Cleanup: remove auth user if profile insert fails
    await supabase.auth.admin.deleteUser(authData.user.id).catch(() => {});
    throw new Error('创建用户资料失败');
  }

  return user as User;
}

export async function signIn(
  name: string,
  password: string
): Promise<User> {
  const email = `${name.toLowerCase().replace(/\s+/g, '_')}@lovebento.local`;

  const { error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) {
    throw new Error('用户名或密码错误');
  }

  const user = await getCurrentUser();
  if (!user) {
    throw new Error('获取用户信息失败');
  }

  return user;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error('退出登录失败');
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.user) return null;

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', session.user.id)
    .single();

  if (error || !data) return null;
  return data as User;
}
