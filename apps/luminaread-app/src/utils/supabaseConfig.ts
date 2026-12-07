import { getRuntimeConfig } from '@/services/runtimeConfig';

const decodeBase64Env = (value?: string): string => {
  if (!value) return '';
  try {
    return atob(value);
  } catch {
    return '';
  }
};

export const resolveSupabaseConfig = () => {
  const supabaseUrl =
    getRuntimeConfig()?.supabaseUrl ||
    process.env['SUPABASE_URL'] ||
    process.env['NEXT_PUBLIC_SUPABASE_URL'] ||
    decodeBase64Env(process.env['NEXT_PUBLIC_DEFAULT_SUPABASE_URL_BASE64']);
  const supabaseAnonKey =
    getRuntimeConfig()?.supabaseAnonKey ||
    process.env['SUPABASE_ANON_KEY'] ||
    process.env['NEXT_PUBLIC_SUPABASE_ANON_KEY'] ||
    decodeBase64Env(process.env['NEXT_PUBLIC_DEFAULT_SUPABASE_KEY_BASE64']);
  return {
    supabaseUrl,
    supabaseAnonKey,
    configured: Boolean(supabaseUrl && supabaseAnonKey),
  };
};

export const isSupabaseConfigured = (): boolean => resolveSupabaseConfig().configured;
