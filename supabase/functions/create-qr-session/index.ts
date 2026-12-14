import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const auth = req.headers.get('Authorization') ?? '';
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const adminClient = createClient(url, service);
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });
    const { data: profile } = await adminClient.from('profiles').select('role').eq('id', user.id).single();
    if (!profile || !['admin','staff','coach'].includes(profile.role)) return new Response('Forbidden', { status: 403, headers: corsHeaders });
    const { training_session_id } = await req.json();
    if (!training_session_id) return new Response('training_session_id required', { status: 400, headers: corsHeaders });
    const { data: session } = await adminClient.from('training_sessions').select('id,coach_profile_id').eq('id', training_session_id).single();
    if (!session || (profile.role === 'coach' && session.coach_profile_id !== user.id)) return new Response('Forbidden', { status: 403, headers: corsHeaders });
    const raw = crypto.randomUUID() + crypto.randomUUID();
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
    const hash = [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
    const { error } = await adminClient.from('qr_sessions').insert({ training_session_id, token_hash: hash, expires_at: new Date(Date.now()+90_000).toISOString(), created_by: user.id });
    if (error) throw error;
    return Response.json({ token: raw, expires_in_seconds: 90 }, { headers: corsHeaders });
  } catch (e) { return Response.json({ error: String(e) }, { status: 400, headers: corsHeaders }); }
});
