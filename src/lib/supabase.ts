// eslint-disable-next-line unicorn/prefer-node-protocol
import process from 'process';
import {createClient, SupabaseClient} from '@supabase/supabase-js';

/**
 * The site is a static export, so the Supabase project is reached directly from the
 * browser with the public anon key. All authorization lives in Postgres (RLS + RPCs),
 * so the anon key is safe to ship — the same pattern CyberVT already uses for the
 * club meeting check-in on cybervt.org.
 *
 * Override either value with NEXT_PUBLIC_SUPABASE_* when building.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
	?? 'https://zbzsxweftspjokwbtzua.supabase.co';

const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
	?? 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpienN4d2VmdHNwam9rd2J0enVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgwMTI1MDksImV4cCI6MjEwMzU4ODUwOX0.qZYjBf8MtYnQdY_T0TS6R-EgaN5E-F-9ACoX4sVAeQo';

let client: SupabaseClient | undefined;

/** Lazily create the client — never at module scope, the page is statically exported. */
export function getSupabase(): SupabaseClient {
	if (!client) {
		client = createClient(supabaseUrl, supabaseAnonKey, {
			auth: {persistSession: false, autoRefreshToken: false},
		});
	}

	return client;
}

export {supabaseUrl};
