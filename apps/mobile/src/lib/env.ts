export const ENV = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
  publicWebUrl: (process.env.EXPO_PUBLIC_PUBLIC_WEB_URL ?? 'https://yourdomain.com').replace(
    /\/+$/,
    ''
  ),
};

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(ENV.supabaseUrl) &&
    Boolean(ENV.supabaseAnonKey) &&
    !ENV.supabaseUrl.includes('YOUR_PROJECT_ID') &&
    !ENV.supabaseAnonKey.includes('YOUR_SUPABASE_ANON_KEY')
  );
}
