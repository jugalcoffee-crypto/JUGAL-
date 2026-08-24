import { supabase } from "./supabaseClient";

/**
 * Shared data (orders, coffee types, inventory transactions, notifications)
 * lives in Supabase so every device/browser sees the same board.
 * Table: kv_store(key text primary key, value jsonb, updated_at timestamptz)
 * See supabase/schema.sql for the table + policies.
 */
export async function loadShared(key, fallback) {
  try {
    const { data, error } = await supabase
      .from("kv_store")
      .select("value")
      .eq("key", key)
      .maybeSingle();
    if (error || !data) return fallback;
    return data.value ?? fallback;
  } catch {
    return fallback;
  }
}

export async function saveShared(key, value) {
  try {
    const { error } = await supabase
      .from("kv_store")
      .upsert({ key, value, updated_at: new Date().toISOString() });
    return !error;
  } catch {
    return false;
  }
}

/**
 * Personal data (who you are, what you've read) stays in this browser only,
 * via localStorage — no server round trip needed.
 */
export async function loadPersonal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export async function savePersonal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
