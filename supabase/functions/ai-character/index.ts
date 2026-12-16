import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('APP_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MODEL = '@cf/black-forest-labs/flux-2-klein-9b';
const MAX_SOURCE_BYTES = 5 * 1024 * 1024;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return Response.json({ error: 'Method not allowed' }, { status: 405, headers: corsHeaders });

  let jobId: string | null = null;
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const accountId = Deno.env.get('CLOUDFLARE_ACCOUNT_ID');
    const apiToken = Deno.env.get('CLOUDFLARE_API_TOKEN');
    if (!supabaseUrl || !anonKey || !serviceKey) throw new Error('Supabase server configuration is incomplete.');
    if (!accountId || !apiToken) throw new Error('خدمة إنشاء الشخصية غير مربوطة بعد. أضف أسرار Cloudflare إلى إعدادات الخادم.');

    const authorization = req.headers.get('Authorization') ?? '';
    const userClient = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } });
    const admin = createClient(supabaseUrl, serviceKey);
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: corsHeaders });

    const body = await req.json();
    const { player_id, source_photo_path, consent, guardian_consent, jersey_number = 10, kit = 'home' } = body;
    if (!source_photo_path || consent !== true) {
      return Response.json({ error: 'ارفع الصورة ووافق على استخدامها قبل التوليد.' }, { status: 400, headers: corsHeaders });
    }
    if (typeof jersey_number !== 'number' || jersey_number < 1 || jersey_number > 99) {
      return Response.json({ error: 'رقم القميص لازم يكون بين 1 و99.' }, { status: 400, headers: corsHeaders });
    }
    // Resolve the signed-in user's authoritative profile and player record on the server.
    // Never depend on a player_id supplied by a potentially stale browser session.
    let player: any = null;
    let profileRole: string | null = null;
    const { data: ownPlayer, error: ownPlayerError } = await admin.from('players')
      .select('id,birth_date,profile_id,full_name')
      .eq('profile_id', user.id).maybeSingle();
    if (ownPlayerError) {
      throw new Error(`تعذر قراءة سجل اللاعب من قاعدة البيانات: ${ownPlayerError.message}`);
    }
    player = ownPlayer;

    if (!player) {
      const { data: accountProfile, error: accountProfileError } = await admin
        .from('profiles').select('id,role,display_name,username').eq('id', user.id).maybeSingle();
      if (accountProfileError) {
        throw new Error(`تعذر التحقق من نوع الحساب: ${accountProfileError.message}`);
      }

      let resolvedProfile = accountProfile;
      if (!resolvedProfile) {
        const meta = user.user_metadata ?? {};
        const username = String(meta.username || '').trim().toLowerCase();
        if (username === 'ishtar') {
          throw new Error('حساب المدير العام لا يمكن استخدامه كحساب لاعب.');
        }
        const { error: profileCreateError } = await admin.from('profiles').insert({
          id: user.id,
          phone: user.phone ?? null,
          display_name: String(meta.display_name || user.phone || 'لاعب عشتار'),
          email: user.email ?? null,
          username: username || null,
          role: 'player',
          status: 'approved'
        });
        if (profileCreateError) {
          throw new Error(`تعذر إنشاء ملف الحساب: ${profileCreateError.message}`);
        }
        const { data: createdProfile, error: createdProfileError } = await admin
          .from('profiles').select('id,role,display_name,username').eq('id', user.id).single();
        if (createdProfileError || !createdProfile) {
          throw new Error(`تعذر استرجاع ملف الحساب بعد إنشائه: ${createdProfileError?.message || 'profile missing'}`);
        }
        resolvedProfile = createdProfile;
      }

      profileRole = resolvedProfile.role;
      if (resolvedProfile.role === 'player') {
        const meta = user.user_metadata ?? {};
        const age = Number(meta.age);
        let birthDate: string | null = null;
        if (Number.isFinite(age) && age >= 3 && age <= 100) {
          const d = new Date();
          d.setFullYear(d.getFullYear() - age);
          birthDate = d.toISOString().slice(0, 10);
        }
        const { data: repairedPlayer, error: repairError } = await admin.from('players').insert({
          profile_id: user.id,
          full_name: String(meta.display_name || resolvedProfile.display_name || user.phone || 'لاعب عشتار'),
          birth_date: birthDate,
          position: meta.position || null,
          emergency_contact_name: meta.father_name || null,
          emergency_contact_phone: meta.guardian_phone || user.phone || null,
          status: 'approved',
          joined_at: new Date().toISOString().slice(0, 10)
        }).select('id,birth_date,profile_id,full_name').single();
        if (repairError) {
          throw new Error(`تعذر إنشاء سجل اللاعب: ${repairError.message}`);
        }
        player = repairedPlayer;
      }
    }

    // Parent accounts may act only on a player explicitly linked to them.
    if (!player && player_id) {
      const { data: requestedPlayer, error: requestedPlayerError } = await admin.from('players')
        .select('id,birth_date,profile_id,full_name')
        .eq('id', player_id).maybeSingle();
      if (requestedPlayerError) {
        console.error('AI character player lookup failed:', requestedPlayerError.message);
      }
      if (requestedPlayer) {
        const { data: parentLink, error: parentLinkError } = await admin.from('parent_player_links')
          .select('id').eq('player_id', requestedPlayer.id)
          .eq('parent_profile_id', user.id).eq('status', 'approved').maybeSingle();
        if (parentLinkError) console.error('AI character parent-link lookup failed:', parentLinkError.message);
        if (parentLink) player = requestedPlayer;
      }
    }

    if (!player) {
      return Response.json({
        error: profileRole && profileRole !== 'parent'
          ? 'هذا الحساب ليس مسجلاً كحساب لاعب. سجّل الدخول بحساب اللاعب أو تواصل مع إدارة الأكاديمية.'
          : 'ما لقينا لاعباً مرتبطاً بهذا الحساب. إذا كان الحساب لولي أمر، يجب ربط اللاعب به من الإدارة.',
        code: profileRole && profileRole !== 'parent' ? 'PLAYER_ACCOUNT_REQUIRED' : 'PLAYER_PROFILE_NOT_FOUND'
      }, { status: 404, headers: corsHeaders });
    }
    const metadataAge = Number(user.user_metadata?.age || 0);
    const calculatedAge = player.birth_date
      ? Math.floor((Date.now() - new Date(player.birth_date).getTime()) / 31557600000)
      : metadataAge;
    if ((!calculatedAge || calculatedAge < 18) && guardian_consent !== true) {
      return Response.json({ error: 'موافقة ولي الأمر مطلوبة للاعبين دون 18 سنة.' }, { status: 400, headers: corsHeaders });
    }

    const cleanPath = String(source_photo_path);
    if (!cleanPath.startsWith(user.id + '/') || cleanPath.includes('..')) {
      return Response.json({ error: 'مسار الصورة غير صالح.' }, { status: 400, headers: corsHeaders });
    }
    const { data: photoFile, error: photoError } = await admin.storage.from('player-private').download(cleanPath);
    if (photoError || !photoFile) throw new Error('تعذر قراءة الصورة الخاصة من التخزين.');
    if (photoFile.size > MAX_SOURCE_BYTES) throw new Error('حجم الصورة يتجاوز 5 ميگابايت.');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(photoFile.type)) throw new Error('صيغة الصورة غير مدعومة.');

    const { data: job, error: jobError } = await admin.from('ai_character_jobs').insert({
      player_id: player.id,
      requested_by: user.id,
      source_photo_path: cleanPath,
      consent_confirmed_at: new Date().toISOString(),
      guardian_consent_confirmed_at: guardian_consent === true ? new Date().toISOString() : null,
      provider: 'cloudflare-workers-ai',
      status: 'processing'
    }).select('id').single();
    if (jobError || !job) throw jobError || new Error('تعذر إنشاء طلب التوليد.');
    jobId = job.id;

    const kitDescription = kit === 'away'
      ? 'Use the official ISHTAR Academy away kit: predominantly white jersey with black and navy details.'
      : kit === 'gold'
        ? 'Use a special black and antique-gold ISHTAR Academy training kit.'
        : 'Use the official ISHTAR Academy home jersey: black and white abstract graffiti brushstroke pattern, black collar and sleeves, small original ISHTAR Academy shield crest on the left chest, a small gold sportswear mark on the right chest, and the player jersey number on the front. Match the reference jersey design; do not invent another club crest or brand logo.';
    const prompt = `Create a premium, highly realistic 3D FOOTBALL VIDEO GAME PLAYER CHARACTER RENDER, with the visual quality of a modern AAA football game's in-engine player model and character-selection screen. This is NOT a cartoon, NOT an animated-movie character, NOT anime, NOT chibi, and NOT a flat illustration. Aim for realistic human anatomy, natural human facial proportions, lifelike skin shading and pores, realistic eyes, detailed individual hair strands, physically based sports fabric, and the convincing digital-human finish seen in top-tier football games. The uploaded input image 0 is the exact player's identity reference. Preserve the same real person as closely as possible: identical face shape and proportions, forehead, cheekbones, jaw, chin, eye shape and spacing, eyebrows, nose, lips, ears, skin tone, apparent age, hairline, exact hairstyle, hair length, curl pattern, hair density and volume. Do not invent a different face, do not beautify, do not change age, do not change hairstyle, and do not replace the person with a generic game character. Translate the same person into a realistic 3D game-engine football player, not a photograph and not a stylized cartoon. Natural athletic human body proportions, believable hands, legs and feet. Show one player in a full-body, straight-on character-selection pose, standing naturally with arms slightly away from the sides, both hands, both legs and both boots fully visible. ${kitDescription} Jersey number: ${jersey_number}. The kit must look like real premium football sportswear with accurate stitching, folds, seams, fabric texture and clear academy crest placement. Use realistic AAA game lighting, detailed PBR materials, subtle skin imperfections, natural facial expression, lifelike hair grooming, crisp 3D render, neutral dark studio / game character showcase background. Match the reference person's face and hair before optimizing any other visual detail. No cartoon proportions, no oversized eyes or head, no plastic toy look, no anime, no illustration, no painterly look, no generic face, no extra people, no text, no watermark, no UI, no cropped body parts.`;

    const form = new FormData();
    form.append('prompt', prompt);
    form.append('input_image_0', photoFile, 'player-reference.' + (photoFile.type === 'image/png' ? 'png' : photoFile.type === 'image/webp' ? 'webp' : 'jpg'));
    form.append('width', '768');
    form.append('height', '1024');

    const aiResponse = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`,
      { method: 'POST', headers: { Authorization: `Bearer ${apiToken}` }, body: form }
    );
    if (!aiResponse.ok) {
      const detail = await aiResponse.text();
      if (detail.includes('3030') || detail.toLowerCase().includes('output has been flagged')) {
        throw new Error('رفضت خدمة الصور هذه الصورة أو وصف التوليد. جرّب صورة واضحة للاعب وحده، بإضاءة جيدة ومن دون فلاتر أو كتابة أو صور إضافية.');
      }
      throw new Error(`Cloudflare AI failed (${aiResponse.status}): ${detail.slice(0, 500)}`);
    }
    const aiPayload = await aiResponse.json();
    if (!aiPayload?.success || !aiPayload?.result?.image) {
      throw new Error('خدمة الذكاء الاصطناعي ما رجّعت صورة. جرّب مرة ثانية.');
    }

    const imageBytes = Uint8Array.from(atob(aiPayload.result.image), c => c.charCodeAt(0));
    const resultPath = `${user.id}/characters/${job.id}.png`;
    const { error: uploadError } = await admin.storage.from('player-private').upload(resultPath, imageBytes, {
      contentType: 'image/png', upsert: false
    });
    if (uploadError) throw uploadError;

    const { error: updateError } = await admin.from('ai_character_jobs').update({
      result_path: resultPath, status: 'generated', approved_at: null
    }).eq('id', job.id);
    if (updateError) throw updateError;

    const { data: signed, error: signedError } = await admin.storage.from('player-private').createSignedUrl(resultPath, 60 * 60);
    if (signedError || !signed?.signedUrl) throw signedError || new Error('تعذر تجهيز رابط المعاينة.');
    return Response.json({ job_id: job.id, status: 'generated', image_url: signed.signedUrl }, { headers: corsHeaders });
  } catch (error) {
    if (jobId) {
      try {
        const url = Deno.env.get('SUPABASE_URL')!, key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
        const admin = createClient(url, key);
        await admin.from('ai_character_jobs').update({ status: 'failed' }).eq('id', jobId);
      } catch { /* keep the original error */ }
    }
    return Response.json({ error: error instanceof Error ? error.message : String(error) }, { status: 400, headers: corsHeaders });
  }
});
