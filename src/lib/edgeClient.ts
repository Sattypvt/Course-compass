import { supabase } from '@/lib/supabase';

/**
 * Fetch wrapper for edge functions that require a signed-in user.
 * Sends the user's real session token so verify_jwt and supabase.auth.getUser()
 * work on the server. Falls back to the anon key only when signed out.
 * Accepts a plain object (sent as JSON) or FormData (sent as-is).
 */
export async function callEdgeFunction(
  functionName: string,
  body: unknown
): Promise<Response> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token ?? import.meta.env.VITE_SUPABASE_ANON_KEY;

  const isForm = body instanceof FormData;
  return fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${functionName}`, {
    method: 'POST',
    headers: isForm
      ? { Authorization: `Bearer ${token}` }
      : {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
    body: isForm ? (body as FormData) : JSON.stringify(body),
  });
}

/** Standard error extraction for non-2xx edge function responses. */
export async function edgeFunctionError(response: Response, fallback: string): Promise<string> {
  try {
    const body = await response.json();
    if (body?.ai_detail) return `${body.error ?? fallback} — ${body.ai_detail}`;
    if (body?.error) return body.error;
  } catch {
    // keep fallback
  }
  return `${fallback} (${response.status})`;
}
