import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from '../_shared/cors.ts';
// Provider-neutral job creation. A real image provider is intentionally not called until configured and approved.
Deno.serve(async (req) => {
  if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
  try {
    const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!,service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const auth=req.headers.get('Authorization')??'';
    const client=createClient(url,anon,{global:{headers:{Authorization:auth}}});
    const admin=createClient(url,service);
    const {data:{user}}=await client.auth.getUser(); if(!user) return new Response('Unauthorized',{status:401,headers:corsHeaders});
    const {player_id,source_photo_path,consent,guardian_consent}=await req.json();
    if(!player_id||!source_photo_path||consent!==true) return new Response('Player, private photo and explicit consent are required',{status:400,headers:corsHeaders});
    const {data:player}=await admin.from('players').select('id,birth_date,profile_id').eq('id',player_id).single();
    if(!player) return new Response('Player not found',{status:404,headers:corsHeaders});
    const {data:link}=await admin.from('parent_player_links').select('id').eq('player_id',player_id).eq('parent_profile_id',user.id).eq('status','approved').maybeSingle();
    if(player.profile_id!==user.id&&!link) return new Response('Player access denied',{status:403,headers:corsHeaders});
    const age=player.birth_date?Math.floor((Date.now()-new Date(player.birth_date).getTime())/31557600000):null;
    if((age===null||age<18)&&guardian_consent!==true) return new Response('Guardian consent required for minors',{status:400,headers:corsHeaders});
    const {data,error}=await admin.from('ai_character_jobs').insert({player_id,requested_by:user.id,source_photo_path,consent_confirmed_at:new Date().toISOString(),guardian_consent_confirmed_at:guardian_consent?new Date().toISOString():null,status:'awaiting_provider'}).select('id,status').single();
    if(error) throw error;
    return Response.json({job_id:data.id,status:data.status,message:'Request saved. No image provider was called.'},{headers:corsHeaders});
  }catch(e){return Response.json({error:String(e)},{status:400,headers:corsHeaders});}
});
