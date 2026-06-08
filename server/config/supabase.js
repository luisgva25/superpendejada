import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fydjjgpdbnrkizildrqy.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ5ZGpqZ3BkYm5ya2l6aWxkcnF5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3MzA5MTMyNSwiZXhwIjoyMDg4NjY3MzI1fQ.p-EKDVUja-vBBYdx5wpND9PPN2TeZ2JpzCmjNUuLwJg';

let supabase = null;

export async function initializeSupabase() {
  try {
    supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
    console.log('✅ Supabase conectado correctamente');
    return supabase;
  } catch (error) {
    console.error('❌ Error al conectar Supabase:', error.message);
    return null;
  }
}

export function getSupabase() {
  return supabase;
}
