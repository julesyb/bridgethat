/**
 * Live rooms use a Supabase Realtime relay: broadcast + presence channels only, no tables, nothing stored.
 * Set these in .env (or Vercel / EAS environment variables). The publishable key is safe to ship in the app.
 *   EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
 *   EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
 */
// The relay project. It is shared with Flag That (the "knowthat.app" Supabase project), which keeps its own
// tables and functions there. Bridge That uses only Realtime broadcast and presence, stores nothing, and seals
// every message between players end to end (seal.ts). The key below is a publishable key: it can do no more than
// any visitor of Flag That can (its tables are closed by row-level security; its public functions check a player
// secret). To be able to turn off Bridge That's access without touching Flag That, give it its own publishable
// key (Supabase dashboard, Settings, API Keys) and set EXPO_PUBLIC_SUPABASE_KEY in Vercel and EAS.
export const RELAY_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uhdnpoiyupiytqweuifp.supabase.co';
export const RELAY_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY || 'sb_publishable_eIpEyO337oxP5CZUkYT-qg_LscwSW-R';
export const relayConfigured = () => !!RELAY_URL && !!RELAY_KEY;
