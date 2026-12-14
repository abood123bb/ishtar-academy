import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const url=Deno.env.get('SUPABASE_URL')!, anon=Deno.env.get('SUPABASE_ANON_KEY')!, service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const auth=req.headers.get('Authorization')??'';
    const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}}});
    const admin=createClient(url,service);
    const {data:{user}}=await userClient.auth.getUser();
    if(!user) return new Response('Unauthorized',{status:401,headers:corsHeaders});
    const {token,player_id}=await req.json(); if(!token||!player_id) return new Response('token and player_id required',{status:400,headers:corsHeaders});
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));
    const hash=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');
    const {data:qr}=await admin.from('qr_sessions').select('id,training_session_id,expires_at,revoked_at').eq('token_hash',hash).maybeSingle();
    if(!qr||qr.revoked_at||new Date(qr.expires_at).getTime()<Date.now()) return new Response('QR invalid or expired',{status:410,headers:corsHeaders});
    const {data:player}=await admin.from('players').select('id,profile_id').eq('id',player_id).single();
    const {data:profile}=await admin.from('profiles').select('role').eq('id',user.id).single();
    const {data:parentLink}=await admin.from('parent_player_links').select('id').eq('player_id',player_id).eq('parent_profile_id',user.id).eq('status','approved').maybeSingle();
    if(profile?.role!=='admin'&&profile?.role!=='staff'&&player?.profile_id!==user.id&&!parentLink) return new Response('Player access denied',{status:403,headers:corsHeaders});
    const {data:existing}=await admin.from('training_attendance').select('id').eq('training_session_id',qr.training_session_id).eq('player_id',player_id).maybeSingle();
    if(existing) return Response.json({status:'already_recorded'},{headers:corsHeaders});
    const {error}=await admin.from('training_attendance').insert({training_session_id:qr.training_session_id,player_id,status:'present',recorded_by:user.id,qr_session_id:qr.id});
    if(error) throw error;
    return Response.json({status:'checked_in'},{headers:corsHeaders});
  }catch(e){return Response.json({error:String(e)},{status:400,headers:corsHeaders});}
});
