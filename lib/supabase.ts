import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config, hasSupabase } from "./config";
let client: SupabaseClient | null = null;
/** Returns a Supabase client when configured, otherwise null (accounts not open yet). */
export function getSupabase(): SupabaseClient | null {
  if (!hasSupabase()) return null;
  if (!client) client = createClient(config.supabaseUrl, config.supabaseAnonKey);
  return client;
}
/** Subscribe to new messages in a conversation (RLS restricts rows to participants). */
export function subscribeToMessages(conversationId: string, onMessage: (row: Record<string, unknown>) => void) {
  const sb = getSupabase(); if (!sb) return () => {};
  const channel = sb.channel(`conversation:${conversationId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
      payload => onMessage(payload.new as Record<string, unknown>))
    .subscribe();
  return () => { void sb.removeChannel(channel); };
}
