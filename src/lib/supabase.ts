import { createClient } from '@supabase/supabase-js';

const courseCompassSupabaseUrl = 'https://xadsqgrdwabbhrkwutba.supabase.co';
const courseCompassSupabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhhZHNxZ3Jkd2FiYmhya3d1dGJhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE4MTM4NTcsImV4cCI6MjEwNzM4OTg1N30.4CZSdpM6aV-k42PYi4ugnfL_99VqRHzJDEviA5ZNdz4';

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL === courseCompassSupabaseUrl
  ? import.meta.env.VITE_SUPABASE_URL
  : courseCompassSupabaseUrl;
export const supabaseAnonKey = supabaseUrl === courseCompassSupabaseUrl
  ? courseCompassSupabaseAnonKey
  : import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
