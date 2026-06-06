import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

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
      console.warn(`Supabase Server Fetch failed: ${err.message || err}. Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      delay *= 2;
    }
  }
  throw new Error("Fetch failed after retries");
};

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch (error) {
            // Ignored if called from a Server Component.
          }
        },
      },
      global: {
        fetch: fetchWithRetry,
      },
    }
  )
}
