import { createClient } from '@supabase/supabase-js';
import { publicSupabaseUrl, publicSupabaseKey } from './supabaseDefaults.mjs';

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || publicSupabaseUrl,
  import.meta.env.VITE_SUPABASE_ANON_KEY || publicSupabaseKey,
);
