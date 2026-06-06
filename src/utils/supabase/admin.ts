import { createClient } from '@supabase/supabase-js'

const fetchWithRetry = async (url: string | URL | Request, options?: RequestInit): Promise<Response> => {
  let retries = 3;
  let delay = 1000;
  while (retries > 0) {
    try {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(id);
      return res;
    } catch (err: any) {
      retries--;
      if (retries === 0) throw err;
      console.warn(`Supabase Admin Fetch failed: ${err.message || err}. Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw new Error("Fetch failed after retries");
};

// This client bypasses RLS and should ONLY be used in secure Server Actions
// where you have already verified the user's role (e.g. Owner/Admin).
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      },
      global: {
        fetch: fetchWithRetry,
      }
    }
  )
}
