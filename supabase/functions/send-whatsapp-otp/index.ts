import { corsHeaders } from '../_shared/cors.ts';
// Secure adapter contract only. Configure an approved WhatsApp Business provider and secrets before enabling.
Deno.serve(async (req)=>{
 if(req.method==='OPTIONS') return new Response('ok',{headers:corsHeaders});
 const providerUrl=Deno.env.get('WHATSAPP_PROVIDER_URL'),token=Deno.env.get('WHATSAPP_PROVIDER_TOKEN');
 if(!providerUrl||!token) return Response.json({error:'WhatsApp provider is not configured. OTP delivery is disabled.'},{status:503,headers:corsHeaders});
 return Response.json({error:'Provider-specific request mapping must be configured and security-reviewed before enabling OTP.'},{status:501,headers:corsHeaders});
});
