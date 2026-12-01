/**
 * Live rooms use a Supabase Realtime relay: broadcast + presence channels only, no tables, nothing stored.
 * Set these in .env (or Vercel / EAS environment variables). The publishable key is safe to ship in the app.
 *   EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
 *   EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
 */
// Bridge That's relay project. A publishable key is meant to ship inside apps; the project has no tables or data.
export const RELAY_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://uhdnpoiyupiytqweuifp.supabase.co';
export const RELAY_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY || 'sb_publishable_eIpEyO337oxP5CZUkYT-qg_LscwSW-R';
export const relayConfigured = () => !!RELAY_URL && !!RELAY_KEY;
