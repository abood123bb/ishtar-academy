import React, { useEffect, useMemo, useState } from "react";
import { supabase, isBackendConfigured } from "./lib/supabase";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard, UserRound, CalendarDays, QrCode, Trophy, ChartNoAxesCombined,
  Dumbbell, Video, Medal, MessageCircle, Bell, ShoppingBag, CreditCard, Users,
  ClipboardList, Settings, Search, Menu, X, ChevronLeft, ChevronDown, Plus,
  ArrowUpLeft, Clock3, MapPin, CheckCircle2, CircleAlert, Languages, LogOut, Pencil, Download,
  ShieldCheck, Sparkles, Activity, Wallet, Package, CalendarCheck, Target,
  FileText, UserPlus, Star, TrendingUp, Eye, MoreHorizontal, Share2
} from "lucide-react";
import "./styles.css";
import StaticAvatarViewer from "./components/StaticAvatarViewer.jsx";
import PhotoToAvatarBuilder from "./components/PhotoToAvatarBuilder.jsx";

const logo = "/ishtar-academy-logo.webp";

const navGroups = [
  { title: "الرئيسية", items: [
    ["overview","نظرة عامة",LayoutDashboard],["discover","اكتشف اللاعبين",Search],["profile","ملفي الشخصي",UserRound],
    ["training","التدريبات",CalendarDays],["attendance","الحضور",QrCode],
  ]},
  { title: "التطوير الرياضي", items: [
    ["performance","تقييمي وتطوري",ChartNoAxesCombined],["matches","المباريات",Trophy],
    ["achievements","الإنجازات",Medal],["challenges","تحديات المهارات",Target],
    ["videos","مكتبة التدريب",Video],["ai","شخصيتي الذكية",Sparkles],
  ]},
  { title: "الخدمات", items: [
    ["trial","حجز تجربة",CalendarCheck],["subscriptions","الاشتراكات",CreditCard],
    ["store","متجر الأكاديمية",ShoppingBag],["messages","المراسلات",MessageCircle],
  ]},
  { title: "الإدارة", items: [
    ["admin","لوحة الإدارة",ShieldCheck],["users","إدارة المستخدمين",Users],
    ["parents","أولياء الأمور",Users],["coaches","المدربون والموظفون",UserRound],
    ["teams","الفرق والفئات",Dumbbell],["branches","الفروع",MapPin],
    ["categories","الفئات العمرية",Users],["payments","المدفوعات",CreditCard],
    ["expenses","المصروفات",Wallet],["inventory","المخزون والمنتجات",Package],
    ["orders","الطلبات",ShoppingBag],["health","الملف الصحي",Activity],
    ["reports","التقارير",FileText],["audit","سجل التدقيق",ClipboardList],
    ["settings","الإعدادات",Settings],
  ]}
];

const stats = [
  {label:"نسبة الحضور",value:"92%",detail:"+4% من الشهر الماضي",icon:CalendarCheck,tone:"green"},
  {label:"الحصص المكتملة",value:"18",detail:"من أصل 20 حصة",icon:Activity,tone:"blue"},
  {label:"الإنجازات",value:"07",detail:"إنجازات مسجلة",icon:Medal,tone:"gold"},
  {label:"الاشتراك",value:"نشط",detail:"ينتهي 30 كانون الأول",icon:CreditCard,tone:"navy"},
];

const featureContent = {
  profile:["الملف الشخصي","بيانات اللاعب، الفريق، الفئة العمرية، المركز الرياضي ومعلومات الحساب."],
  training:["جدول التدريبات","تابع مواعيد الحصص التدريبية ومواقعها والمدربين المكلفين."],
  attendance:["سجل الحضور","عرض سجل الحضور والغياب ومسح رمز QR الخاص بالحصص."],
  performance:["التقييم والتطور","متابعة تطور المهارات والتقييمات المسجلة من المدرب."],
  matches:["المباريات","مواعيد المباريات والنتائج والإحصائيات المعتمدة."],
  achievements:["الإنجازات","الشارات والإنجازات التي حصل عليها اللاعب."],
  challenges:["تحديات المهارات","التحديات المنشورة وإرسال المشاركات لمراجعة المدرب."],
  videos:["مكتبة التدريب","محتوى تدريبي مصنف حسب المهارة والمستوى."],
  ai:["شخصيتي الذكية","حوّل صورتك إلى لاعب ثلاثي الأبعاد واقعي بمستوى ألعاب كرة القدم الحديثة، مع الحفاظ على ملامح وجهك وشعرك."],
  trial:["حجز تجربة","اختيار الفئة والموعد المتاح وإرسال طلب تجربة الانضمام."],
  subscriptions:["الاشتراكات والمدفوعات","عرض حالة الاشتراك والرسوم وسجل الدفعات."],
  store:["متجر الأكاديمية","الأطقم والملابس والمستلزمات والطلبات."],
  messages:["المراسلات","التواصل مع إدارة الأكاديمية ومتابعة الردود."],
  discover:["اكتشف اللاعبين","ابحث عن لاعب وشاهد ملفه الرياضي وإنجازاته العامة."],
  admin:["لوحة الإدارة","مركز التحكم بإدارة الأكاديمية والعمليات اليومية."],
  users:["إدارة المستخدمين","إدارة حسابات اللاعبين وأولياء الأمور والمدربين والموظفين."],
  teams:["الفرق والفئات","إدارة الفئات العمرية والفرق والمدربين والفروع."],
  reports:["التقارير","التقارير الرياضية والإدارية والمالية."],
  settings:["الإعدادات","إعدادات الهوية واللغة والإشعارات والصلاحيات."],
  parents:["إدارة أولياء الأمور","طلبات ربط ولي الأمر باللاعبين ومراجعة إثبات العلاقة والموافقة على الربط."],
  coaches:["المدربون والموظفون","إدارة حسابات المدربين والموظفين وتعيين الفرق والصلاحيات."],
  branches:["الفروع","إضافة الفروع وإدارة مواقع الأكاديمية ومعلومات التواصل."],
  categories:["الفئات العمرية","تعريف الفئات حسب سنة الميلاد أو العمر وترتيبها وتفعيلها."],
  payments:["المدفوعات","التحقق من الدفعات النقدية والتحويلات وإصدار الإيصالات ومتابعة المتأخرات."],
  expenses:["المصروفات","تسجيل المصروفات وإرفاق المستندات ومراجعة التقارير المالية."],
  inventory:["المخزون والمنتجات","إدارة المنتجات والمقاسات والألوان والباركود والكميات وحركات المخزون."],
  orders:["طلبات المتجر","متابعة طلبات اللاعبين وحالات التجهيز والتسليم والدفع عند الاستلام."],
  health:["الملفات الصحية","بيانات صحية ورياضية حساسة بصلاحيات خاصة وموافقة موثقة."],
  audit:["سجل التدقيق","تتبع العمليات الإدارية الحساسة وتغييرات الحسابات والبيانات." ]
};

function App(){
  const [active,setActive] = useState("overview");
  const [role,setRole] = useState("player");
  const [session,setSession] = useState(null);
  const [authLoading,setAuthLoading] = useState(true);
  const [loginUser,setLoginUser] = useState("");
  const [registerUsername,setRegisterUsername] = useState("");
  const [managerMode] = useState(()=>new URLSearchParams(window.location.search).get("manager")==="1");
  const [directoryQuery,setDirectoryQuery] = useState("");
  const [directoryResults,setDirectoryResults] = useState([]);
  const [directoryLoading,setDirectoryLoading] = useState(false);
  const [publicPlayer,setPublicPlayer] = useState(null);
  const [loginPass,setLoginPass] = useState("");
  const [loginError,setLoginError] = useState("");
  const [showPassword,setShowPassword] = useState(false);
  const [registerMode,setRegisterMode] = useState(false);
  const [registerName,setRegisterName] = useState("");
  const [registerPhone,setRegisterPhone] = useState("");
  const [registerFather,setRegisterFather] = useState("");
  const [registerGuardianPhone,setRegisterGuardianPhone] = useState("");
  const [registerAge,setRegisterAge] = useState("");
  const [registerPosition,setRegisterPosition] = useState("");
  const [lang,setLang] = useState("ar");
  const [mobileOpen,setMobileOpen] = useState(false);
  const [query,setQuery] = useState("");
  const [toast,setToast] = useState("");
  const [records,setRecords] = useState(()=>{try{return JSON.parse(localStorage.getItem("ishtar-demo-records")||"{}") }catch{return {}}});
  const [draft,setDraft] = useState("");
  const [draftNote,setDraftNote] = useState("");
  const [showAdd,setShowAdd] = useState(false);
  const [editingId,setEditingId] = useState(null);
  const [trialName,setTrialName] = useState("");
  const [trialCategory,setTrialCategory] = useState("");
  const [trialSlot,setTrialSlot] = useState("");
  const [adminPlayers,setAdminPlayers] = useState([]);
  const [adminLoading,setAdminLoading] = useState(false);
  const [adminError,setAdminError] = useState("");
  const [adminSearch,setAdminSearch] = useState("");
  const [adminDecisionBusy,setAdminDecisionBusy] = useState("");
  const [avatarPhoto,setAvatarPhoto] = useState("");
  const [avatarNumber,setAvatarNumber] = useState("10");
  const [avatarKit,setAvatarKit] = useState("home");
  const [avatarSaved,setAvatarSaved] = useState(false);
  const [avatarError,setAvatarError] = useState("");
  const [avatarConsent,setAvatarConsent] = useState(false);
  const [guardianConsent,setGuardianConsent] = useState(false);
  const [avatarBusy,setAvatarBusy] = useState(false);
  const [generatedAvatar,setGeneratedAvatar] = useState("");


  const isAdmin = role === "admin" || role === "staff";
  const normalizeIraqiPhone = value => {
    const digits = String(value || "").replace(/[^0-9+]/g, "");
    if (digits.startsWith("+")) return digits;
    if (digits.startsWith("00964")) return `+${digits.slice(2)}`;
    if (digits.startsWith("964")) return `+${digits}`;
    if (digits.startsWith("07")) return `+964${digits.slice(1)}`;
    if (digits.startsWith("7")) return `+964${digits}`;
    return digits;
  };
  const completePlayerProfile = async (user, profile) => {
    if (profile?.role !== "player") return;
    const meta = user?.user_metadata || {};
    const { data: existing, error: lookupError } = await supabase.from("players").select("id").eq("profile_id", user.id).maybeSingle();
    if (lookupError) throw lookupError;
    if (existing) return;
    const age = Number(meta.age);
    let birthDate = null;
    if (Number.isFinite(age) && age >= 3 && age <= 100) {
      const d = new Date();
      d.setFullYear(d.getFullYear() - age);
      birthDate = d.toISOString().slice(0, 10);
    }
    const { error } = await supabase.from("players").insert({
      profile_id: user.id,
      full_name: meta.display_name || profile.display_name || "لاعب عشتار",
      birth_date: birthDate,
      position: meta.position || null,
      emergency_contact_name: meta.father_name || null,
      emergency_contact_phone: meta.guardian_phone || user.phone || null,
      status: "approved",
      joined_at: new Date().toISOString().slice(0, 10)
    });
    if (error) throw error;
  };
  const applyAuthUser = async user => {
    if (!user) { setSession(null); setRole("player"); return; }
    const { data: profile, error } = await supabase.from("profiles").select("id,role,display_name,status,preferred_language").eq("id", user.id).single();
    if (error) throw error;
    if (!profile || !["player","parent","coach","staff","admin"].includes(profile.role)) throw new Error("تعذر التحقق من صلاحية الحساب من قاعدة البيانات.");
    await completePlayerProfile(user, profile);
    if (managerMode && !["admin","staff"].includes(profile.role)) throw new Error("هذا الحساب ليس لديه صلاحية دخول الإدارة.");
    const next = { id:user.id, role:profile.role, name:profile.display_name || user.phone || "مستخدم عشتار", phone:user.phone };
    setSession(next); setRole(profile.role); setActive("overview");
  };
  useEffect(() => {
    let alive = true;
    const boot = async () => {
      if (!isBackendConfigured) { if (alive) setAuthLoading(false); return; }
      const { data, error } = await supabase.auth.getSession();
      if (error) { if (alive) setLoginError(error.message); }
      if (alive && data.session?.user) {
        try { await applyAuthUser(data.session.user); }
        catch (err) { await supabase.auth.signOut(); if (alive) setLoginError(err.message || "تعذر تحميل الحساب."); }
      }
      if (alive) setAuthLoading(false);
    };
    boot();
    const { data: listener } = supabase?.auth.onAuthStateChange((_event, authSession) => {
      if (!alive) return;
      if (!authSession?.user) { setSession(null); setRole("player"); }
    }) || { data: { subscription: null } };
    return () => { alive = false; listener?.subscription?.unsubscribe(); };
  }, []);
  const login = async e => {
    e.preventDefault(); setLoginError("");
    if (!isBackendConfigured) { setLoginError("اتصال قاعدة البيانات غير مضبوط في نسخة التطبيق هذه."); return; }
    try {
      const loginValue = loginUser.trim().toLowerCase();
      const isPhoneLogin = /^[+0-9() -]+$/.test(loginValue) && loginValue.replace(/\D/g,"").length >= 7;
      if (!isPhoneLogin && !/^[a-z0-9][a-z0-9._]{3,23}$/.test(loginValue)) throw new Error("تأكد من اسم المستخدم.");
      const credentials = isPhoneLogin
        ? { phone:normalizeIraqiPhone(loginValue), password:loginPass }
        : { email:`${loginValue}@users.ishtar.invalid`, password:loginPass };
      const { data, error } = await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      await applyAuthUser(data.user);
    } catch (err) { setLoginError(err.message || "تعذر تسجيل الدخول. تحقق من الرقم وكلمة المرور."); }
  };
  const register = async e => {
    e.preventDefault(); setLoginError("");
    if (!isBackendConfigured) { setLoginError("اتصال قاعدة البيانات غير مضبوط في نسخة التطبيق هذه."); return; }
    try {
      const username = registerUsername.trim().toLowerCase();
      if (username === "ishtar") throw new Error("اسم المستخدم Ishtar محجوز للمدير العام ولا يمكن تسجيله كلاعب.");
      if (!/^[a-z0-9][a-z0-9._]{3,23}$/.test(username)) throw new Error("اسم المستخدم غير صحيح. استخدم الحروف الإنجليزية والأرقام والنقطة والشرطة السفلية.");
      if (loginPass.length < 8) throw new Error("كلمة المرور يجب أن تكون 8 خانات على الأقل.");
      const phone = normalizeIraqiPhone(registerGuardianPhone);
      if (!/^\+9647[0-9]{9}$/.test(phone)) throw new Error("اكتب رقم ولي الأمر العراقي بصيغة 07xxxxxxxxx.");
      const { data, error } = await supabase.auth.signUp({
        email:`${username}@users.ishtar.invalid`, password:loginPass,
        options:{ data:{ ishtar_registration:true, username, display_name:registerName.trim(), father_name:registerFather.trim(), guardian_phone:phone, player_phone:normalizeIraqiPhone(registerPhone), age:Number(registerAge), position:registerPosition } }
      });
      if (error) throw error;
      if (data.session?.user) {
        await applyAuthUser(data.session.user);
        setRegisterMode(false);
        notify("تم إنشاء حسابك بنجاح! أهلاً بيك بأكاديمية عشتار.");
      } else {
        setLoginError("الحساب انعمل، لكن تأكيد البريد الإلكتروني مفعّل في إعدادات Supabase. عطّله حتى يكتمل التسجيل بدون رمز.");
      }
    } catch (err) { setLoginError(err.message || "تعذر إرسال طلب التسجيل."); }
  };
  const logout = async () => {
    setLoginError("");
    try {
      if (supabase && isBackendConfigured) {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      setSession(null);
      setRole("player");
      setLoginUser("");
      setLoginPass("");
      setRegisterUsername("");
      setRegisterName("");
      setRegisterPhone("");
      setRegisterFather("");
      setRegisterGuardianPhone("");
      setRegisterAge("");
      setRegisterPosition("");
      setActive("overview");
      setMobileOpen(false);
      setRegisterMode(true);
      setLoginError("");
    } catch (err) {
      setLoginError(err?.message || "تعذر تسجيل الخروج. حاول مرة ثانية.");
      notify("ما قدرنا نسجل خروجك؛ حاول مرة ثانية.");
    }
  };
  const loadAdminPlayers = async () => {
    if (!isAdmin || !session?.id || !isBackendConfigured) return;
    setAdminLoading(true); setAdminError("");
    try {
      const { data: players, error } = await supabase.from("players")
        .select("id,profile_id,full_name,birth_date,position,emergency_contact_name,emergency_contact_phone,status,created_at,player_code,team_name")
        .order("created_at", { ascending:false }).limit(500);
      if (error) throw error;
      const profileIds = [...new Set((players||[]).map(p=>p.profile_id).filter(Boolean))];
      let profiles = [];
      if (profileIds.length) {
        const { data, error: profileError } = await supabase.from("profiles")
          .select("id,phone,display_name,status,role,created_at").in("id",profileIds);
        if (profileError) throw profileError;
        profiles = data || [];
      }
      const byId = Object.fromEntries(profiles.map(p=>[p.id,p]));
      setAdminPlayers((players||[]).map(p=>({...p,profile:byId[p.profile_id]||null})));
    } catch (err) {
      setAdminError(err.message || "تعذر تحميل بيانات اللاعبين من قاعدة البيانات.");
    } finally { setAdminLoading(false); }
  };
  useEffect(() => {
    if (isAdmin && ["users","admin","overview"].includes(active)) loadAdminPlayers();
  }, [isAdmin,active,session?.id]);
  const reviewPlayer = async (player, decision) => {
    const key = player.id + ":" + decision;
    setAdminDecisionBusy(key); setAdminError("");
    try {
      const { error } = await supabase.rpc("admin_review_player_registration", {
        target_player_id: player.id, decision
      });
      if (error) throw error;
      notify(decision==="approved" ? "تمت الموافقة على تسجيل اللاعب وتفعيل ملفه." : "تم رفض طلب تسجيل اللاعب.");
      await loadAdminPlayers();
    } catch (err) {
      setAdminError(err.message || "تعذر تحديث حالة اللاعب.");
    } finally { setAdminDecisionBusy(""); }
  };
  const roleAllowed = useMemo(()=>{
    const common = new Set(["overview","discover","profile","training","attendance","performance","matches","achievements","videos","messages"]);
    const playerOnly = new Set(["challenges","ai","trial","subscriptions","store"]);
    const parentOnly = new Set(["subscriptions"]);
    const coachOnly = new Set(["challenges","teams"]);
    return navGroups.map(g=>({...g,items:g.items.filter(i=>{
      const id=i[0];
      if(isAdmin) return true;
      if(role==="parent") return common.has(id)||parentOnly.has(id);
      if(role==="coach") return common.has(id)||coachOnly.has(id);
      return common.has(id)||playerOnly.has(id);
    })})).filter(g=>g.items.length);
  },[role,isAdmin]);
  useEffect(()=>{
    if(!session?.id) return;
    try {
      const saved=JSON.parse(localStorage.getItem("ishtar-avatar-"+session.id)||"null");
      if(saved){setAvatarPhoto(saved.photo||"");setAvatarNumber(saved.number||"10");setAvatarKit(saved.kit||"home");setAvatarSaved(true);}
    } catch {}
  },[session?.id]);
  useEffect(() => {
    let cancelled = false;
    const restoreGeneratedAvatar = async () => {
      if (!session?.id || !isBackendConfigured) return;
      try {
        const { data: jobs, error } = await supabase
          .from("ai_character_jobs")
          .select("id,result_path,created_at")
          .eq("requested_by", session.id)
          .eq("status", "generated")
          .not("result_path", "is", null)
          .order("created_at", { ascending: false })
          .limit(1);
        if (error) throw error;
        const latest = jobs?.[0];
        if (!latest?.result_path) return;
        const { data: signed, error: signedError } = await supabase.storage
          .from("player-private")
          .createSignedUrl(latest.result_path, 60 * 60);
        if (signedError) throw signedError;
        if (!cancelled && signed?.signedUrl) setGeneratedAvatar(signed.signedUrl);
      } catch (error) {
        console.warn("Could not restore saved player character:", error?.message || error);
      }
    };
    restoreGeneratedAvatar();
    return () => { cancelled = true; };
  }, [session?.id]);

  const uploadAvatarPhoto = event => {
    const file=event.target.files?.[0];
    setAvatarError(""); setAvatarSaved(false);
    if(!file) return;
    if(!file.type.startsWith("image/")) {setAvatarError("اختار صورة بصيغة صورة فقط.");return;}
    if(file.size>5*1024*1024) {setAvatarError("حجم الصورة لازم ما يتجاوز 5 ميگابايت.");return;}
    const reader=new FileReader();
    reader.onload=()=>setAvatarPhoto(String(reader.result||""));
    reader.onerror=()=>setAvatarError("ما گدرنا نقرأ الصورة، جرّب صورة ثانية.");
    reader.readAsDataURL(file);
  };
  const saveAvatarDraft = () => {
    if(!avatarPhoto){setAvatarError("ارفع صورتك أولاً حتى نجهز شخصيتك.");return;}
    try {
      localStorage.setItem("ishtar-avatar-"+(session?.id||"guest"),JSON.stringify({photo:avatarPhoto,number:avatarNumber,kit:avatarKit,savedAt:new Date().toISOString()}));
      setAvatarSaved(true); setAvatarError(""); notify("انحفظت معاينة شخصيتك على هذا الجهاز.");
    } catch {setAvatarError("مساحة التخزين بالجهاز ممتلئة؛ اختار صورة أصغر.");}
  };
  const downloadGeneratedAvatar = async () => {
    if (!generatedAvatar) return;
    try {
      const response = await fetch(generatedAvatar);
      if (!response.ok) throw new Error("تعذر تنزيل صورة الشخصية.");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "ishtar-my-player.png";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
      notify("بدأ تنزيل صورة شخصيتك على جهازك.");
    } catch (err) {
      const link = document.createElement("a");
      link.href = generatedAvatar;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.download = "ishtar-my-player";
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify("فتحنا صورة الشخصية؛ استخدم حفظ الصورة من المتصفح.");
    }
  };
  const shareGeneratedAvatar = async () => {
    if (!generatedAvatar) return;
    try {
      const response = await fetch(generatedAvatar);
      if (!response.ok) throw new Error("تعذر تجهيز الصورة للمشاركة.");
      const blob = await response.blob();
      const file = new File([blob], "ishtar-my-player.png", { type: blob.type || "image/png" });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: "شخصيتي الرياضية", text: "شخصيتي في أكاديمية عشتار", files: [file] });
      } else if (navigator.share) {
        await navigator.share({ title: "شخصيتي الرياضية", text: "شخصيتي في أكاديمية عشتار", url: generatedAvatar });
      } else {
        await navigator.clipboard.writeText(generatedAvatar);
        notify("نسخنا رابط الشخصية؛ تگدر تلزگه بالمنصة اللي تريدها.");
      }
    } catch (err) {
      if (err?.name !== "AbortError") setAvatarError(err?.message || "تعذرت مشاركة الشخصية من هذا المتصفح.");
    }
  };
  const generateAvatar = async () => {
    if(!session?.id || !isBackendConfigured){setAvatarError("سجّل دخولك أولاً حتى ننشئ شخصيتك بحسابك.");return;}
    if(!avatarPhoto){setAvatarError("ارفع صورتك أولاً.");return;}
    if(!avatarConsent){setAvatarError("لازم توافق على استخدام صورتك لإنشاء الشخصية.");return;}
    setAvatarBusy(true);setAvatarError("");
    try {
      // FLUX.2 Klein reference images must be no larger than 512×512.
      // Normalize the player's photo before upload while preserving its aspect ratio.
      const sourceImage = new Image();
      await new Promise((resolve,reject)=>{
        sourceImage.onload=resolve;
        sourceImage.onerror=()=>reject(new Error("تعذر فتح الصورة المختارة. جرّب صورة ثانية."));
        sourceImage.src=avatarPhoto;
      });
      const sourceWidth=sourceImage.naturalWidth;
      const sourceHeight=sourceImage.naturalHeight;
      if(!sourceWidth||!sourceHeight) throw new Error("الصورة المختارة غير صالحة.");
      const scale=Math.min(1,511/Math.max(sourceWidth,sourceHeight));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(sourceWidth*scale));
      canvas.height=Math.max(1,Math.round(sourceHeight*scale));
      const context=canvas.getContext("2d");
      if(!context) throw new Error("تعذر تجهيز الصورة على هذا الجهاز.");
      context.fillStyle="#ffffff";
      context.fillRect(0,0,canvas.width,canvas.height);
      context.drawImage(sourceImage,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.9));
      if(!blob) throw new Error("تعذر ضغط الصورة وإعدادها للتوليد.");
      const path=session.id+"/avatar-source-"+crypto.randomUUID()+".jpg";
      const {error:uploadError}=await supabase.storage.from("player-private").upload(path,blob,{contentType:"image/jpeg",upsert:false});
      if(uploadError) throw uploadError;
      const {data,error}=await supabase.functions.invoke("ai-character",{body:{source_photo_path:path,consent:true,guardian_consent:guardianConsent,jersey_number:Number(avatarNumber)||10,kit:avatarKit}});
      if(error) {
        let detail = error.message || "فشل طلب إنشاء الشخصية.";
        try {
          const response = error.context;
          if (response && typeof response.clone === "function") {
            const payload = await response.clone().json();
            if (payload?.error) detail = payload.error;
            if (payload?.code) detail += " (" + payload.code + ")";
          }
        } catch {}
        throw new Error(detail);
      }
      if(data?.error) throw new Error(data.error);
      if(!data?.image_url) throw new Error("ما وصلتنا صورة الشخصية من خدمة التوليد.");
      setGeneratedAvatar(data.image_url);setAvatarSaved(true);notify("تم إنشاء شخصيتك وحفظ طلبها بحسابك!");
    } catch(err) {setAvatarError(err?.message||"تعذر إنشاء الشخصية. جرّب مرة ثانية.");}
    finally {setAvatarBusy(false);}
  };

  const page = featureContent[active] || ["نظرة عامة","منصة أكاديمية عشتار لكرة القدم"];
  const filtered = useMemo(()=>roleAllowed.map(g=>({...g,items:g.items.filter(i=>i[1].includes(query)||i[0].includes(query))})).filter(g=>g.items.length),[query,roleAllowed]);
  const choose = id => {setActive(id);setMobileOpen(false);setShowAdd(false);setEditingId(null);setDraft("");setDraftNote("");};
  const searchDirectory = async e => {
    e.preventDefault();
    if (!directoryQuery.trim() || directoryQuery.trim().length < 2) return;
    setDirectoryLoading(true); setPublicPlayer(null);
    try {
      const { data, error } = await supabase.rpc("search_public_players", { search_text: directoryQuery.trim() });
      if (error) throw error;
      setDirectoryResults(data || []);
    } catch (err) { notify(err.message || "تعذر البحث حالياً."); }
    finally { setDirectoryLoading(false); }
  };
  const openPublicPlayer = async player => {
    setPublicPlayer({ loading:true });
    try {
      const { data, error } = await supabase.rpc("get_public_player_profile", { target_player_id: player.player_id });
      if (error) throw error;
      setPublicPlayer(data || null);
    } catch (err) { setPublicPlayer(null); notify(err.message || "تعذر فتح الملف."); }
  };
  const pageRecords = records[active] || [];
  const persistRecords = next => { setRecords(next); localStorage.setItem("ishtar-demo-records",JSON.stringify(next)); };
  const saveRecord = (e)=>{e.preventDefault();if(!draft.trim())return;const item={id:editingId||Date.now(),title:draft.trim(),note:draftNote.trim(),date:new Date().toLocaleDateString("ar-IQ"),status:"مسجل"};const rows=editingId?pageRecords.map(x=>x.id===editingId?{...x,...item}:x):[item,...pageRecords];persistRecords({...records,[active]:rows});setDraft("");setDraftNote("");setShowAdd(false);setEditingId(null);notify(editingId?"تم تحديث السجل في المعاينة":"تم حفظ السجل على هذا الجهاز في وضع المعاينة");};
  const startEdit = item => {setEditingId(item.id);setDraft(item.title);setDraftNote(item.note||"");setShowAdd(true);};
  const removeRecord = id=>{if(!window.confirm("متأكد تريد حذف هذا السجل من بيانات المعاينة؟"))return;persistRecords({...records,[active]:pageRecords.filter(x=>x.id!==id)});notify("تم حذف السجل من بيانات المعاينة");};
  const setRecordStatus = (module,id,status)=>{const rows=records[module]||[];persistRecords({...records,[module]:rows.map(x=>x.id===id?{...x,status}:x)});notify(`تم تحديث الحالة إلى: ${status}`);};
  const approvePlayerRegistration = id => {
    const request=(records.users||[]).find(x=>x.id===id);
    if(!request) return;
    if((records.players||[]).some(x=>x.sourceRegistrationId===id)){
      setRecordStatus("users",id,"مقبول — اللاعب موجود مسبقاً");
      return;
    }
    let info={}; try{info=JSON.parse(request.note||"{}")}catch{}
    const player={
      id:Date.now(), sourceRegistrationId:id, title:request.title,
      note:`اسم الأب: ${info.fatherName||"—"} · العمر: ${info.age||"—"} · المركز: ${info.position||"—"} · هاتف ولي الأمر: ${info.guardianPhone||"—"}`,
      date:new Date().toLocaleDateString("ar-IQ"), status:"لاعب مقبول — يحتاج تفعيل حساب آمن"
    };
    const next={...records,users:(records.users||[]).map(x=>x.id===id?{...x,status:"مقبول — بانتظار إنشاء بيانات الدخول"}:x),players:[player,...(records.players||[])]};
    persistRecords(next);
    notify("تم قبول الطلب وإضافة اللاعب إلى سجل اللاعبين في المعاينة");
  };
  const rejectPlayerRegistration = id => setRecordStatus("users",id,"مرفوض من الإدارة");
  const exportData = ()=>{const blob=new Blob([JSON.stringify({exportedAt:new Date().toISOString(),mode:"DEMO_LOCAL_ONLY",records},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="ishtar-demo-backup.json";a.click();URL.revokeObjectURL(url);notify("تم تنزيل نسخة بيانات المعاينة");};
  const submitTrial = e=>{e.preventDefault();if(!trialName.trim()||!trialCategory||!trialSlot)return;const next={...records,trial:[{id:Date.now(),title:trialName.trim(),note:`${trialCategory} · ${trialSlot}`,date:new Date().toLocaleDateString("ar-IQ"),status:"طلب تجريبي محلي"},...(records.trial||[])]};setRecords(next);localStorage.setItem("ishtar-demo-records",JSON.stringify(next));setTrialName("");setTrialCategory("");setTrialSlot("");notify("انحفظ طلب التجربة محلياً للمعاينة فقط");};
  const notify = msg => {setToast(msg);setTimeout(()=>setToast(""),2600);};
  const switchLang = ()=>{setLang(v=>v==="ar"?"en":"ar");document.documentElement.dir=lang==="ar"?"ltr":"rtl";document.documentElement.lang=lang==="ar"?"en":"ar";};
  if(authLoading) return <div className="login-screen" dir="rtl"><section className="login-card"><div className="login-intro"><h1>جاري التحقق من حسابك</h1><p>لحظة ونفتح لك منصة عشتار.</p></div></section></div>;
  if(!session) return <div className="login-screen" dir="rtl">
    <div className="login-backdrop"><span className="login-orbit orbit-one"/><span className="login-orbit orbit-two"/><span className="login-watermark">ISHTAR</span></div>
    <section className="login-card">
      <div className="login-brand"><img src={logo} alt="الشعار الرسمي لأكاديمية عشتار"/><div><b>ISHTAR</b><span>FOOTBALL ACADEMY</span><small>EST. 2018</small></div></div>
      <div className="login-intro"><span className="login-kicker">WELCOME TO ISHTAR</span><h1>{managerMode?"دخول إدارة الأكاديمية":registerMode?"إنشاء حساب لاعب":"مرحباً بك في عائلة عشتار"}</h1><p>{managerMode?"بوابة خاصة بإدارة أكاديمية عشتار.":"سجّل دخولك لمتابعة رحلتك الرياضية وخدمات الأكاديمية."}</p></div>
      {registerMode ? <form className="login-form" onSubmit={register}>
        <label>اسم المستخدم<input value={registerUsername} onChange={e=>setRegisterUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g,""))} placeholder="اسم مستخدم" autoComplete="username" minLength={4} maxLength={24} required/></label>
        <label>اسم اللاعب الكامل<input value={registerName} onChange={e=>setRegisterName(e.target.value)} placeholder="الاسم الثلاثي أو الكامل" required/></label>
        <label>اسم الأب<input value={registerFather} onChange={e=>setRegisterFather(e.target.value)} placeholder="اسم الأب" required/></label>
        <label>رقم هاتف اللاعب (إن وجد)<input value={registerPhone} onChange={e=>setRegisterPhone(e.target.value)} placeholder="07xxxxxxxxx" inputMode="tel"/></label>
        <label>رقم هاتف الأب / ولي الأمر<input value={registerGuardianPhone} onChange={e=>setRegisterGuardianPhone(e.target.value)} placeholder="07xxxxxxxxx" inputMode="tel" required/><small>للتواصل مع الأكاديمية فقط، بدون رمز تحقق.</small></label>
        <label>العمر<input type="number" min="3" max="70" value={registerAge} onChange={e=>setRegisterAge(e.target.value)} placeholder="العمر بالسنوات" required/></label>
        <label>المركز الرياضي<select value={registerPosition} onChange={e=>setRegisterPosition(e.target.value)} required><option value="">اختر المركز</option><option>حارس مرمى</option><option>مدافع</option><option>وسط</option><option>جناح</option><option>مهاجم</option><option>لا أعرف مركزي بعد</option></select></label>
        <label>كلمة المرور<input type="password" value={loginPass} onChange={e=>setLoginPass(e.target.value)} placeholder="أنشئ كلمة مرور" required minLength={8}/></label>
        {loginError&&<div className="login-error">{loginError}</div>}<button className="login-submit" type="submit">إنشاء الحساب والدخول مباشرة <ChevronLeft size={18}/></button>
        <button type="button" className="login-back" onClick={()=>{setRegisterMode(false);setLoginError("")}}>العودة إلى تسجيل الدخول</button>
      </form> : <form className="login-form" onSubmit={login}>
        <label>اسم المستخدم<input autoComplete="username" value={loginUser} onChange={e=>setLoginUser(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g,""))} placeholder="اسم المستخدم" required/></label>
        <label>كلمة المرور<div className="password-field"><input autoComplete="current-password" type={showPassword?"text":"password"} value={loginPass} onChange={e=>setLoginPass(e.target.value)} placeholder="أدخل كلمة المرور" required/><button type="button" onClick={()=>setShowPassword(v=>!v)}>{showPassword?"إخفاء":"إظهار"}</button></div></label>
        {loginError&&<div className="login-error">{loginError}</div>}
        <button className="login-submit" type="submit">تسجيل الدخول <ChevronLeft size={18}/></button>
        {!managerMode&&<button type="button" className="login-back" onClick={()=>{setRegisterMode(true);setLoginError("")}}>إنشاء حساب لاعب جديد</button>}
      </form>}
      <div className="login-footer"><span>{isBackendConfigured?"اتصال Supabase مُهيأ":"وضع المعاينة — قاعدة البيانات غير مهيأة"}</span><span>© 2026 ISHTAR FOOTBALL ACADEMY</span><span>منصة الأكاديمية الرسمية</span></div>
    </section>
    <aside className="login-side-note"><span>DISCIPLINE · PASSION · EXCELLENCE</span><h2>اصنع مستقبلك<br/><em>داخل الملعب.</em></h2><p>كل خطوة تصنع لاعباً أقوى. أهلاً بك في رحلتك مع أكاديمية عشتار.</p></aside>
  </div>;
  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" onClick={()=>setMobileOpen(false)} aria-label="إغلاق القائمة"/>}
    <aside className={`sidebar ${mobileOpen?"open":""}`}>
      <div className="brand">
        <img src={logo} alt="شعار أكاديمية عشتار"/>
        <div><strong>ISHTAR</strong><span>FOOTBALL ACADEMY</span></div>
        <button className="close-menu" onClick={()=>setMobileOpen(false)}><X size={18}/></button>
      </div>
      <div className="academy-tag"><span className="live-dot"/> منصة الأكاديمية</div>
      <div className="side-search"><Search size={16}/><input placeholder="ابحث في القائمة..." value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <nav>
        {filtered.map(group=><section className="nav-group" key={group.title}>
          <p>{group.title}</p>
          {group.items.map(([id,label,Icon])=><button key={id} className={`nav-item ${active===id?"active":""}`} onClick={()=>choose(id)}>
            <Icon size={18}/><span>{label}</span>{active===id&&<i/>}
          </button>)}
        </section>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="support-card"><div className="support-icon"><MessageCircle size={17}/></div><div><b>تحتاج مساعدة؟</b><span>تواصل مع إدارة الأكاديمية</span></div><ChevronLeft size={16}/></div>
        <button className="logout" onClick={logout}><LogOut size={17}/> تسجيل الخروج</button>
      </div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div className="top-left">
          <button className="mobile-menu" onClick={()=>setMobileOpen(true)}><Menu/></button>
          <div className="crumb"><span>الأكاديمية</span><ChevronLeft size={14}/><b>{page[0]}</b></div>
        </div>
        <div className="top-actions">
          <button className="icon-btn" onClick={switchLang} title="تغيير اللغة"><Languages size={18}/><small>{lang==="ar"?"EN":"عربي"}</small></button>
          <button className="icon-btn notification" onClick={()=>notify("لا توجد إشعارات جديدة")}><Bell size={19}/><i/></button>
          <div className="top-divider"/>
          <div className="user-mini"><div className="avatar">م</div><div><b>{session?.name || (isAdmin?"مدير الأكاديمية":role==="parent"?"ولي أمر اللاعب":role==="coach"?"مدرب الفريق":"محمد أحمد")}</b><span>{isAdmin?"مدير عام":role==="parent"?"ولي أمر":role==="coach"?"مدرب الفريق":"لاعب — فئة الناشئين"}</span></div></div>
          <button className="logout-top" onClick={logout} title="تسجيل الخروج"><LogOut size={17}/><span>تسجيل الخروج</span></button>
        </div>
      </header>
      <div className="content">
        <div className="welcome-row">
          <div><div className="eyebrow"><span/> ISHTAR FOOTBALL ACADEMY</div><h1>{active==="overview"?(isAdmin?"مرحباً بك في لوحة الإدارة":role==="parent"?"مرحباً بك في بوابة ولي الأمر":role==="coach"?"مرحباً كابتن، جاهز للحصة؟":"أهلاً محمد، جاهز للتدريب؟"):page[0]}</h1><p>{active==="overview"?"تابع رحلتك الرياضية وإنجازاتك مع أكاديمية عشتار.":page[1]}</p></div>
          <div className="welcome-actions"><button className="outline-btn" onClick={()=>notify("سيتم فتح دليل الاستخدام عند اكتمال ربط المحتوى")}><FileText size={16}/> دليل الاستخدام</button><button className="primary-btn" onClick={()=>choose(isAdmin?"users":"trial")}><Plus size={17}/>{isAdmin?"إضافة لاعب":"احجز تجربة"}</button></div>
        </div>

        {active==="discover" && <div className="admin-special-panel" style={{marginTop:24}}>
          <div className="admin-special-head"><div><h3>اكتشف لاعبي عشتار</h3><p>ابحث بالاسم أو اسم المستخدم لعرض الملف الرياضي والإنجازات المنشورة فقط.</p></div></div>
          <form onSubmit={searchDirectory} style={{display:"flex",gap:10,margin:"18px 0",flexWrap:"wrap"}}>
            <input value={directoryQuery} onChange={e=>setDirectoryQuery(e.target.value)} placeholder="اكتب اسم اللاعب أو اسم المستخدم" style={{flex:"1 1 220px",minWidth:0,padding:14,border:"1px solid #dce3ec",borderRadius:12}}/>
            <button className="primary-btn" type="submit" disabled={directoryLoading}>{directoryLoading?"جاري البحث...":"بحث"}</button>
          </form>
          {publicPlayer && (publicPlayer.loading ? <p>جاري فتح الملف...</p> : <section className="profile-info-card" style={{marginBottom:18}}>
            <button className="text-btn" onClick={()=>setPublicPlayer(null)}>رجوع إلى النتائج</button>
            <div className="profile-cover" style={{marginTop:12}}><div className="profile-avatar-large"><UserRound size={42}/></div><div><span>ملف لاعب</span><h2>{publicPlayer.display_name}</h2><p>@{publicPlayer.username}</p></div></div>
            <div className="profile-lower"><p><b>المركز:</b> {publicPlayer.position || "غير محدد"}</p><p><b>الفريق:</b> {publicPlayer.team_name || "غير محدد"}</p><p><b>رقم القميص:</b> {publicPlayer.jersey_number || "—"}</p></div>
            <h3>الإنجازات</h3>{(publicPlayer.achievements||[]).length ? (publicPlayer.achievements||[]).map((a,i)=><article className="record-row" key={i}><div className="record-mark"><Trophy size={18}/></div><div className="record-main"><b>{a.name}</b><span>{a.description||"إنجاز معتمد"}</span></div></article>) : <p>لا توجد إنجازات منشورة حالياً.</p>}
          </section>)}
          {!publicPlayer && directoryResults.length>0 && <div className="records-list">{directoryResults.map(player=><article className="record-row" key={player.player_id}>
            <div className="record-mark"><UserRound size={18}/></div><div className="record-main"><b>{player.display_name}</b><span>@{player.username} · {player.position||"لاعب عشتار"}</span><small>{player.team_name||"بدون فريق"} · {player.achievements_count||0} إنجاز</small></div><div className="record-actions"><button className="edit-record" onClick={()=>openPublicPlayer(player)}>عرض الملف</button></div>
          </article>)}</div>}
          {!publicPlayer && directoryQuery.length>=2 && !directoryLoading && directoryResults.length===0 && <div className="admin-empty">ما لقينا لاعبين مطابقين. تأكد أن اللاعب وافقت الإدارة على نشر ملفه.</div>}
          <small style={{display:"block",marginTop:14,color:"#667085"}}>رقم الأب وبيانات الاتصال والبيانات الخاصة ما تظهر بالبحث العام.</small>
        </div>}

        {active==="overview" ? <>
          <div className="hero-banner">
            <div className="hero-copy"><span className="hero-kicker">{isAdmin?"ISHTAR MANAGEMENT PORTAL":role==="coach"?"COACH PERFORMANCE CENTER":role==="parent"?"FAMILY & PLAYER PORTAL":"YOUR JOURNEY. YOUR GAME."}</span><h2>{isAdmin?"إدارة الأكاديمية":role==="coach"?"قُد الفريق نحو":role==="parent"?"تابع رحلة ابنك":"اصنع مستقبلك"}<br/><em>{isAdmin?"بكل تفاصيلها.":role==="coach"?"التميّز.":role==="parent"?"خطوة بخطوة.":"داخل الملعب."}</em></h2><p>{isAdmin?"مركز الإدارة لمتابعة اللاعبين والفرق والاشتراكات والعمليات اليومية.":role==="coach"?"تابع لاعبيك وحضورهم وتقييماتهم وخططهم التدريبية.":role==="parent"?"تابع التدريبات والحضور والتطور الرياضي والاشتراكات لأبنائك.":"كل تدريب يقربك من هدفك. تابع تطورك وكن جزءاً من عائلة عشتار."}</p><button onClick={()=>choose(isAdmin?"users":role==="coach"?"teams":role==="parent"?"profile":"training")}>{isAdmin?"إدارة اللاعبين":role==="coach"?"عرض الفرق المسندة":role==="parent"?"متابعة اللاعبين":"استكشف جدولك التدريبي"} <ArrowUpLeft size={16}/></button></div>
            <div className="hero-mark"><img src={logo} alt="شعار الأكاديمية"/></div>
            <div className="hero-watermark">ISHTAR</div>
          </div>
          <div className="section-heading"><div><h3>{isAdmin?"ملخص الأكاديمية":"ملخص أدائك"}</h3><p>نظرة سريعة على آخر مستجداتك</p></div><button className="text-btn" onClick={()=>choose("performance")}>عرض التفاصيل <ChevronLeft size={15}/></button></div>
          <div className="stats-grid">{stats.map((s,i)=><div className="stat-card" key={s.label}><div className={`stat-icon ${s.tone}`}><s.icon size={19}/></div><span>{isAdmin?["اللاعبون النشطون","حصص هذا الأسبوع","طلبات التجربة","الاشتراكات النشطة"][i]:role==="coach"?["اللاعبون المسندون","حصص هذا الأسبوع","نسبة الحضور","تقييمات معلّقة"][i]:role==="parent"?["اللاعبون المرتبطون","حصص هذا الأسبوع","نسبة الحضور","الاشتراكات"][i]:s.label}</span><strong>{isAdmin?[String((records.users||[]).length),String((records.training||[]).length),String((records.trial||[]).length),String((records.payments||[]).length)][i]:role==="coach"?["24","12","94%","06"][i]:role==="parent"?["02","06","92%","نشطة"][i]:s.value}</strong><small>{isAdmin?["سجلات محلية تجريبية","سجلات التدريبات","طلبات تجربة محفوظة","سجلات دفعات تجريبية"][i]:role==="coach"?["ضمن الفرق المسندة","حصص مجدولة","للاعبي فرقك","تحتاج مراجعتك"][i]:role==="parent"?["بحسابك","مواعيد قادمة","آخر 30 يوماً","حالة الدفع"][i]:s.detail}</small></div>)}</div>
          {isAdmin ? <>
            <div className="admin-command-bar"><div><span className="eyebrow">GLOBAL ACADEMY CONTROL CENTER</span><h2>مركز قيادة الأكاديمية</h2><p>إدارة العمليات والبيانات من مكان واحد. الأرقام أدناه محسوبة من سجلات المعاينة على هذا الجهاز فقط.</p></div><button className="outline-btn" onClick={exportData}><Download size={16}/> تصدير نسخة بيانات</button></div>
            <div className="admin-module-grid">{[["users","اللاعبون والمستخدمون",Users],["parents","أولياء الأمور",UserRound],["coaches","المدربون والموظفون",Dumbbell],["teams","الفرق والفئات",Trophy],["training","الجداول والحصص",CalendarDays],["attendance","الحضور والانصراف",QrCode],["trial","طلبات التجربة",CalendarCheck],["payments","المالية والاشتراكات",CreditCard],["inventory","المتجر والمخزون",Package],["orders","الطلبات",ShoppingBag],["reports","التقارير والتحليلات",ChartNoAxesCombined],["settings","إعدادات المنصة",Settings]].map(([id,label,Icon])=><button className="admin-module-card" key={id} onClick={()=>choose(id)}><span><Icon size={19}/></span><b>{label}</b><small>فتح مساحة الإدارة <ChevronLeft size={13}/></small></button>)}</div>
            <div className="admin-bottom-grid"><section className="panel"><div className="panel-head"><div><h3>آخر السجلات المضافة</h3><p>أحدث البيانات المحفوظة محلياً</p></div></div>{Object.entries(records).flatMap(([key,items])=>(items||[]).map(item=>({...item,group:key}))).sort((a,b)=>b.id-a.id).slice(0,6).length?Object.entries(records).flatMap(([key,items])=>(items||[]).map(item=>({...item,group:key}))).sort((a,b)=>b.id-a.id).slice(0,6).map(item=><div className="admin-activity-row" key={`${item.group}-${item.id}`}><span><FileText size={15}/></span><div><b>{item.title}</b><small>{featureContent[item.group]?.[0]||item.group} · {item.date}</small></div><em>{item.status}</em></div>):<div className="admin-empty">لا توجد عمليات مسجلة بعد. ابدأ بإضافة لاعب أو فريق أو حصة.</div>}</section><section className="panel"><div className="panel-head"><div><h3>إجراءات سريعة</h3><p>اختصارات للمهام اليومية</p></div></div><div className="admin-action-list"><button onClick={()=>choose("users")}><UserPlus size={17}/> تسجيل لاعب جديد <ChevronLeft size={15}/></button><button onClick={()=>choose("training")}><CalendarDays size={17}/> إنشاء حصة تدريبية <ChevronLeft size={15}/></button><button onClick={()=>choose("trial")}><ClipboardList size={17}/> مراجعة طلبات التجربة <ChevronLeft size={15}/></button><button onClick={()=>choose("payments")}><Wallet size={17}/> متابعة الدفعات <ChevronLeft size={15}/></button></div></section></div>
          </> : <>
          <div className="dashboard-grid">
            <section className="panel schedule-panel"><div className="panel-head"><div><h3>الحصة التدريبية القادمة</h3><p>لا تفوّت موعدك القادم</p></div><span className="status-pill"><i/> مؤكدة</span></div><div className="session"><div className="date-tile"><b>14</b><span>ديسمبر</span></div><div className="session-info"><b>التدريب الجماعي — مهارات هجومية</b><span><Clock3 size={14}/> 04:30 م — 06:00 م</span><span><MapPin size={14}/> الملعب الرئيسي</span></div><button className="round-arrow" onClick={()=>choose("training")}><ChevronLeft/></button></div><div className="coach-line"><div className="coach-avatar">م</div><div><b>الكابتن المسؤول</b><span>مدرب الفريق</span></div><span className="coach-note">استعد جيداً للحصة</span></div></section>
            <section className="panel progress-panel"><div className="panel-head"><div><h3>مؤشر الحضور</h3><p>هذا الشهر</p></div><MoreHorizontal size={20}/></div><div className="progress-wrap"><div className="progress-ring"><div><b>92%</b><span>نسبة الحضور</span></div></div><div className="progress-legend"><span><i className="green-dot"/> حضور <b>18</b></span><span><i className="gray-dot"/> غياب <b>02</b></span></div></div></section>
          </div>
          <div className="section-heading lower"><div><h3>الوصول السريع</h3><p>الخدمات الأكثر استخداماً</p></div></div>
          <div className="quick-grid">
            {[["attendance","تسجيل الحضور",QrCode,"blue"],["performance","تطوري الرياضي",TrendingUp,"green"],["ai","شخصيتي الذكية",Sparkles,"gold"],["store","متجر الأكاديمية",ShoppingBag,"navy"]].map(([id,label,Icon,tone])=><button className="quick-card" key={id} onClick={()=>choose(id)}><div className={`quick-icon ${tone}`}><Icon size={20}/></div><b>{label}</b><ChevronLeft size={16}/></button>)}
          </div>
          </>}</> : <section className="module-panel">
          <div className="module-icon"><ClipboardList size={24}/></div><div className="module-copy"><span className="eyebrow">ISHTAR ACADEMY MODULE</span><h2>{page[0]}</h2><p>{page[1]}</p></div>
          {active==="attendance" && (isAdmin ? <div className="admin-special-panel"><div className="admin-special-head"><div><h3>مراقبة الحضور والانصراف</h3><p>إدارة سجلات الحضور التجريبية. التحقق الفعلي من QR يحتاج خادماً متصلاً.</p></div><button className="primary-btn" onClick={()=>{setDraft("");setDraftNote("");setShowAdd(true)}}><Plus size={16}/> تسجيل حضور يدوياً</button></div>{showAdd&&<form className="form-card" onSubmit={saveRecord}><label>اسم اللاعب<input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="اسم اللاعب" required/></label><label>الحصة / التاريخ<input value={draftNote} onChange={e=>setDraftNote(e.target.value)} placeholder="مثال: تدريب الثلاثاء"/></label><button className="primary-btn" type="submit">حفظ سجل الحضور</button></form>}<div className="records-list">{pageRecords.length?pageRecords.map(item=><article className="record-row" key={item.id}><div className="record-mark"><QrCode size={18}/></div><div className="record-main"><b>{item.title}</b><span>{item.note}</span><small>{item.date} · {item.status}</small></div><div className="record-actions"><button className="edit-record" onClick={()=>setRecordStatus("attendance",item.id,"حاضر")}>حاضر</button><button className="delete-record" onClick={()=>setRecordStatus("attendance",item.id,"غائب")}>غائب</button></div></article>):<div className="admin-empty">لا توجد سجلات حضور بعد.</div>}</div></div> : <div className="feature-box"><QrCode size={40}/><h3>مسح رمز الحضور</h3><p>امسح رمز QR الذي يعرضه المدرب عند بدء الحصة.</p><button className="primary-btn" onClick={()=>notify("قارئ QR يحتاج تفعيل الكاميرا وربطه بخادم التحقق")}><QrCode size={17}/> فتح قارئ QR</button></div>)}
          {active==="trial" && isAdmin && <div className="admin-special-panel"><div className="admin-special-head"><div><h3>طلبات الانضمام والتجربة</h3><p>راجع الطلبات التجريبية وغيّر حالتها لمتابعة دورة القبول.</p></div><span className="status-pill">{pageRecords.length} طلب</span></div>{pageRecords.length?pageRecords.map(item=><article className="record-row" key={item.id}><div className="record-mark"><UserPlus size={18}/></div><div className="record-main"><b>{item.title}</b><span>{item.note}</span><small>{item.date} · {item.status}</small></div><div className="record-actions"><button className="edit-record" onClick={()=>setRecordStatus("trial",item.id,"مقبول مبدئياً")}>قبول</button><button className="delete-record" onClick={()=>setRecordStatus("trial",item.id,"مرفوض")}>رفض</button></div></article>):<div className="admin-empty">لا توجد طلبات حالياً. الطلبات التي يرسلها اللاعبون ستظهر هنا بعد الربط بقاعدة بيانات حقيقية.</div>}</div>}
          {active==="trial" && !isAdmin && <form className="form-card" onSubmit={submitTrial}><h3>طلب حجز تجربة</h3><label>اسم اللاعب<input value={trialName} onChange={e=>setTrialName(e.target.value)} placeholder="اكتب الاسم الكامل" required/></label><label>الفئة العمرية<select value={trialCategory} onChange={e=>setTrialCategory(e.target.value)} required><option value="">اختر الفئة</option><option>براعم</option><option>أشبال</option><option>ناشئين</option><option>شباب</option><option>تحديد الإدارة</option></select></label><label>موعد التجربة<select value={trialSlot} onChange={e=>setTrialSlot(e.target.value)} required><option value="">اختر موعداً تجريبياً</option><option>الفترة الصباحية</option><option>الفترة المسائية</option><option>يحدد لاحقاً</option></select></label><button className="primary-btn" type="submit">حفظ طلب المعاينة</button><small>هذا نموذج محلي للتجربة وليس حجزاً مؤكداً لدى الأكاديمية.</small></form>}
          {active==="ai" && <div className="avatar-viewer-section"><StaticAvatarViewer /></div>}
          {active==="ai" && <PhotoToAvatarBuilder />}
          {active==="ai" && <div className="player-feature-grid ai-feature-grid">
            <div className="character-stage ai-builder">
              <div className="avatar-preview-card">
                {generatedAvatar ? <img src={generatedAvatar} alt="شخصيتك الرياضية المنشأة"/> : avatarPhoto ? <img src={avatarPhoto} alt="معاينة صورة اللاعب"/> : <div className="avatar-empty"><UserRound size={58}/><span>صورتك هنا</span></div>}
                {!generatedAvatar&&<div className={`avatar-kit-overlay ${avatarKit}`}><b>{avatarNumber||"10"}</b><span>ISHTAR</span></div>}
                <span className="avatar-crest"><img src={logo} alt="شعار أكاديمية عشتار"/></span>
              </div>
              <span className="character-label">المولد السابق — صورة 2D فقط</span>
              <h3>{avatarPhoto?"صورتك جاهزة للمعاينة":"خلّي صورتك تصير شخصية ألعاب عشتار"}</h3>
              <p>ارفع صورتك، اختار الزي ورقم القميص، وننشئ لك شخصية رقمية بأسلوب ألعاب كرة القدم، خاصة بحسابك.</p>
              <label className="avatar-upload-btn"><UserRound size={17}/>{avatarPhoto?"تغيير الصورة":"اختيار صورة من الجهاز"}<input type="file" accept="image/*" onChange={uploadAvatarPhoto}/></label>
              {avatarError&&<div className="avatar-error">{avatarError}</div>}
              <div className="avatar-customize">
                <label>رقم القميص<input type="number" min="1" max="99" value={avatarNumber} onChange={e=>{setAvatarNumber(e.target.value);setAvatarSaved(false)}}/></label>
                <label>الزي الرياضي<select value={avatarKit} onChange={e=>{setAvatarKit(e.target.value);setAvatarSaved(false)}}><option value="home">الزي الأساسي – كحلي</option><option value="away">الزي الاحتياطي – أبيض</option><option value="gold">زي التميّز – ذهبي</option></select></label>
              </div>
              <label className="avatar-consent"><input type="checkbox" checked={avatarConsent} onChange={e=>setAvatarConsent(e.target.checked)}/> أوافق على إرسال صورتي لخدمة الذكاء الاصطناعي لإنشاء شخصيتي.</label>
              <label className="avatar-consent"><input type="checkbox" checked={guardianConsent} onChange={e=>setGuardianConsent(e.target.checked)}/> أؤكد موافقة ولي الأمر إذا كان اللاعب دون 18 سنة أو عمره غير محدد.</label>
              <button className="primary-btn avatar-save-btn" disabled title="تم إيقاف مولد الصور القديم لأنه لا ينتج مجسماً ثلاثي الأبعاد مطابقاً للاعب."><Sparkles size={17}/> توليد الشخصية 3D قيد التطوير — مولد الصور القديم متوقف</button>
              {generatedAvatar && <div className="avatar-export-actions">
                <button className="outline-btn avatar-export-btn" onClick={downloadGeneratedAvatar}><Download size={16}/> حفظ الصورة</button>
                <button className="primary-btn avatar-export-btn" onClick={shareGeneratedAvatar}><Share2 size={16}/> مشاركة الشخصية</button>
              </div>}
              <button className="outline-btn avatar-save-btn" onClick={saveAvatarDraft} disabled={!avatarPhoto}><CheckCircle2 size={16}/> حفظ إعدادات الزي</button>
              {avatarSaved&&<small className="avatar-saved"><CheckCircle2 size={14}/> محفوظة</small>}
            </div>
            <div className="feature-details"><h3>من صورتك إلى نجم عشتار</h3>
              <div className="feature-step"><b>01</b><div><strong>ارفع صورتك</strong><span>صورة واضحة للوجه، بحد أقصى 5 ميگابايت.</span></div></div>
              <div className="feature-step"><b>02</b><div><strong>خصص زيّك</strong><span>اختار الزي ورقم القميص مع شعار الأكاديمية الأصلي.</span></div></div>
              <div className="feature-step"><b>03</b><div><strong>راجع ووافق</strong><span>ما تننشر أي شخصية قبل موافقتك الصريحة.</span></div></div>
              <div className="privacy-note"><ShieldCheck size={18}/> صورتك الأصلية تبقى في مساحة خاصة بحسابك، وما تُرسل لخدمة التوليد إلا بعد موافقتك الصريحة.</div>
              <div className="avatar-ai-note"><Sparkles size={18}/><div><b>الهدف: مجسم لاعب ثابت ثلاثي الأبعاد</b><span>المولد السابق ينتج صورة مسطحة فقط، لذلك أوقفناه. نعمل على بناء مجسم GLB حقيقي مع كاميرا تدور حول اللاعب دون أن يتحرك.</span></div></div>
            </div>
          </div>}
          {active==="profile" && <div className="player-profile-view"><div className="profile-cover"><div className="profile-avatar-large"><UserRound size={54}/></div><div><span>ملف اللاعب</span><h2>{session?.name||"محمد أحمد علي"}</h2><p>رقم اللاعب #10 · فئة الناشئين · مهاجم</p></div><span className="verified-chip"><CheckCircle2 size={14}/> لاعب مسجل</span></div><div className="profile-metrics"><div><b>12</b><span>هدف</span></div><div><b>8</b><span>مباراة</span></div><div><b>92%</b><span>حضور</span></div><div><b>480 XP</b><span>نقاط التطور</span></div></div><div className="profile-lower"><section className="profile-info-card"><h3>معلوماتي الرياضية</h3><p><span>الفريق</span><b>فريق الناشئين</b></p><p><span>المركز</span><b>مهاجم</b></p><p><span>المدرب</span><b>الكابتن المسؤول</b></p><p><span>رقم القميص</span><b>#10</b></p></section><section className="profile-info-card"><h3>مستوى اللاعب</h3><div className="level-line"><b>المستوى 12</b><strong>80%</strong></div><div className="level-track"><i/></div><small>480 من 600 نقطة للوصول للمستوى التالي</small><button className="text-btn" onClick={()=>choose("performance")}>عرض تطوري الرياضي <ChevronLeft size={15}/></button></section></div></div>}
          {active==="store" && <div className="store-view"><div className="store-banner"><div><span>ISHTAR OFFICIAL COLLECTION</span><h2>جهّز نفسك<br/>بلباس الأبطال</h2><p>منتجات الأكاديمية الرسمية للاعبين والعائلة.</p><button className="gold-btn" onClick={()=>notify("المتجر في وضع المعاينة؛ إتمام الطلب يحتاج ربط المخزون والدفع")}>تصفح المجموعة <ChevronLeft size={16}/></button></div><div className="store-shirt"><ShieldCheck size={78}/><b>ISHTAR</b></div></div><div className="store-filters"><button className="selected">الكل</button><button>الأطقم</button><button>الملابس</button><button>الحقائب</button><button>الإكسسوارات</button></div><div className="product-grid"><article className="product-card"><div className="product-art shirt-art"><ShieldCheck size={54}/></div><b>قميص الأكاديمية الرسمي</b><span>كحلي · مقاسات متعددة</span><strong>20,000 د.ع</strong><button onClick={()=>notify("انضاف للسلة التجريبية")}>أضف إلى السلة <Plus size={14}/></button></article><article className="product-card"><div className="product-art bag-art"><Package size={54}/></div><b>حقيبة عشتار الرياضية</b><span>حقيبة تدريب متعددة الجيوب</span><strong>30,000 د.ع</strong><button onClick={()=>notify("انضاف للسلة التجريبية")}>أضف إلى السلة <Plus size={14}/></button></article><article className="product-card"><div className="product-art ball-art"><Trophy size={54}/></div><b>كرة تدريب عشتار</b><span>للتدريب اليومي</span><strong>18,000 د.ع</strong><button onClick={()=>notify("انضاف للسلة التجريبية")}>أضف إلى السلة <Plus size={14}/></button></article></div></div>}
          {active==="performance" && <div className="performance-view"><div className="performance-summary"><div><span>مؤشر الأداء العام</span><strong>86<small>/100</small></strong><em>+8 نقاط عن الشهر السابق</em></div><div className="performance-bars"><p><span>السرعة</span><b>88%</b><i><u style={{width:"88%"}}/></i></p><p><span>التمرير</span><b>82%</b><i><u style={{width:"82%"}}/></i></p><p><span>التسديد</span><b>91%</b><i><u style={{width:"91%"}}/></i></p><p><span>اللياقة</span><b>79%</b><i><u style={{width:"79%"}}/></i></p></div></div><div className="profile-info-card"><h3>آخر تقييم من المدرب</h3><p>التحكم بالكرة والتسديد من أفضل نقاط قوتك. ركّز بالفترة القادمة على التحمل والتمركز بدون كرة.</p><small>تقييم توضيحي للمعاينة — لا يمثل سجلاً رياضياً معتمداً.</small></div></div>}
          {active==="achievements" && <div className="achievement-grid">{[[Trophy,"هداف الفريق","12 هدفاً"],[Star,"أفضل لاعب","هذا الشهر"],[Medal,"ملتزم بالتدريب","18 حصة"],[Target,"صانع الفرص","7 تمريرات حاسمة"]].map(([Icon,title,desc])=><div className="achievement-card"><div><Icon size={30}/></div><b>{title}</b><span>{desc}</span></div>)}</div>}
          {active==="matches" && <div className="match-list"><article><div className="match-date">20 <small>ديسمبر</small></div><div className="match-teams"><b>أكاديمية عشتار</b><span>ضد نادي القوة</span><small>ملعب الأكاديمية · 5:00 مساءً</small></div><span className="match-status">قادمة</span></article><article><div className="match-date">14 <small>ديسمبر</small></div><div className="match-teams"><b>أكاديمية عشتار</b><span>ضد نادي المستقبل</span><small>مباراة سابقة</small></div><strong className="match-score">3 - 1</strong></article></div>}
          {active==="training" && <div className="training-list"><article><div className="training-day"><b>14</b><span>ديسمبر</span></div><div><b>تدريب المهارات الهجومية</b><span>السبت · 4:30 – 6:00 مساءً</span><small>الملعب الرئيسي · الكابتن المسؤول</small></div><span className="status-pill">مؤكد</span></article><article><div className="training-day"><b>17</b><span>ديسمبر</span></div><div><b>اللياقة والسرعة</b><span>الثلاثاء · 5:00 – 6:30 مساءً</span><small>الملعب الرئيسي · الكابتن المسؤول</small></div><span className="status-pill">مؤكد</span></article></div>}
          {active==="users" && isAdmin && <div className="admin-special-panel">
            <div className="admin-special-head"><div><h3>إدارة اللاعبين وطلبات التسجيل</h3><p>هذه البيانات تُقرأ مباشرة من Supabase، وقرارات القبول والرفض تُحفظ في قاعدة البيانات.</p></div><button className="outline-btn" onClick={loadAdminPlayers} disabled={adminLoading}><Download size={15}/> تحديث البيانات</button></div>
            <div className="admin-kpi-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:12,margin:"18px 0"}}>
              <div className="profile-info-card"><small>إجمالي اللاعبين</small><h2>{adminPlayers.length}</h2></div>
              <div className="profile-info-card"><small>طلبات بانتظار المراجعة</small><h2>{adminPlayers.filter(p=>p.status==="pending"||p.profile?.status==="pending").length}</h2></div>
              <div className="profile-info-card"><small>لاعبون مقبولون</small><h2>{adminPlayers.filter(p=>p.status==="approved").length}</h2></div>
              <div className="profile-info-card"><small>حسابات مرفوضة</small><h2>{adminPlayers.filter(p=>p.status==="rejected"||p.profile?.status==="rejected").length}</h2></div>
            </div>
            <input value={adminSearch} onChange={e=>setAdminSearch(e.target.value)} placeholder="ابحث باسم اللاعب أو اسم المستخدم أو رقم الهاتف" style={{width:"100%",padding:14,border:"1px solid #dce3ec",borderRadius:12,marginBottom:14}}/>
            {adminError&&<div className="login-error" role="alert">{adminError}</div>}
            {adminLoading?<div className="admin-empty">جاري تحميل بيانات اللاعبين من قاعدة البيانات...</div>:
              adminPlayers.filter(p=>[p.full_name,p.profile?.phone,p.emergency_contact_phone].some(v=>String(v||"").toLowerCase().includes(adminSearch.trim().toLowerCase()))).length
              ? adminPlayers.filter(p=>[p.full_name,p.profile?.username,p.player_phone,p.emergency_contact_phone].some(v=>String(v||"").toLowerCase().includes(adminSearch.trim().toLowerCase()))).map(player=><article className="record-row player-registration-row" key={player.id}>
                <div className="record-mark"><UserPlus size={18}/></div>
                <div className="record-main"><b>{player.full_name}</b>
                  <span>@{player.profile?.phone||"بدون رقم هاتف"} · العمر: {player.birth_date ? Math.max(0,Math.floor((Date.now()-new Date(player.birth_date).getTime())/31557600000)) : "—"} · المركز: {player.position||"—"}</span>
                  <span>ولي الأمر: {player.emergency_contact_name||"—"} · هاتف التواصل: {player.emergency_contact_phone||"—"}</span>
                  <small>حالة اللاعب: {player.status} · حالة الحساب: {player.profile?.status||"—"} · {new Date(player.created_at).toLocaleDateString("ar-IQ")}</small>
                </div>
                <div className="record-actions">
                  {player.status!=="approved"&&<button className="edit-record" disabled={adminDecisionBusy===player.id+":approved"} onClick={()=>reviewPlayer(player,"approved")}>{adminDecisionBusy===player.id+":approved"?"...":"موافقة"}</button>}
                  {player.status!=="rejected"&&<button className="delete-record" disabled={adminDecisionBusy===player.id+":rejected"} onClick={()=>reviewPlayer(player,"rejected")}>{adminDecisionBusy===player.id+":rejected"?"...":"رفض"}</button>}
                </div>
              </article>)
              :<div className="admin-empty">{adminPlayers.length?"ماكو نتائج تطابق البحث.":"ماكو لاعبين مسجلين بقاعدة البيانات حالياً."}</div>}
            <small style={{display:"block",marginTop:12,color:"#667085"}}>ملاحظة: أرقام التواصل تظهر للمدير المخوّل فقط ولا تدخل ضمن البحث العام.</small>
          </div>}
          {!(active==="ai" || active==="discover" || active==="users" || (active==="attendance" && !isAdmin) || (active==="trial" && !isAdmin) || active==="attendance" || active==="trial") && <div className="module-workspace">
            <div className="workspace-head"><div><span className="eyebrow">LOCAL PREVIEW WORKSPACE</span><h3>إدارة سجلات {page[0]}</h3><p>إضافة وتعديل وحذف السجلات في وضع المعاينة. البيانات محلية على هذا الجهاز وليست قاعدة بيانات الأكاديمية.</p></div><div className="workspace-actions"><button className="outline-btn" onClick={exportData} type="button"><Download size={15}/> نسخة احتياطية</button><button className="primary-btn" onClick={()=>{setEditingId(null);setDraft("");setDraftNote("");setShowAdd(v=>!v)}}><Plus size={17}/>{showAdd?"إلغاء":"إضافة سجل"}</button></div></div>
            {showAdd && <form className="form-card workspace-form" onSubmit={saveRecord}><h3>{editingId?"تعديل السجل":"إضافة سجل جديد"}</h3><label>العنوان أو الاسم<input value={draft} onChange={e=>setDraft(e.target.value)} placeholder="اكتب البيانات الأساسية" required/></label><label>التفاصيل<textarea value={draftNote} onChange={e=>setDraftNote(e.target.value)} placeholder="ملاحظات أو تفاصيل إضافية" rows="3"/></label><div className="form-actions"><button className="primary-btn" type="submit"><CheckCircle2 size={17}/> {editingId?"حفظ التعديلات":"حفظ في المعاينة"}</button><button className="outline-btn" type="button" onClick={()=>{setShowAdd(false);setEditingId(null);setDraft("");setDraftNote("")}}>إلغاء</button></div></form>}
            <div className="records-list">{pageRecords.length===0?<div className="empty-records"><ClipboardList size={28}/><b>ماكو سجلات مضافة بعد</b><span>استخدم زر إضافة سجل حتى تجرب إدارة هذه الوحدة.</span></div>:pageRecords.map(item=><article className="record-row" key={item.id}><div className="record-mark"><FileText size={18}/></div><div className="record-main"><b>{item.title}</b><span>{item.note||"بدون تفاصيل إضافية"}</span><small>{item.date} · {item.status}</small></div><div className="record-actions"><button className="edit-record" onClick={()=>startEdit(item)} aria-label="تعديل السجل"><Pencil size={16}/></button><button className="delete-record" onClick={()=>removeRecord(item.id)} aria-label="حذف السجل"><X size={17}/></button></div></article>)}</div>
          </div>}

        </section>}
        <footer className="footer"><span>© 2026 ISHTAR FOOTBALL ACADEMY</span><span>Built for the next generation <b>●</b></span></footer>
      </div>
    </main>
    {toast&&<div className="toast"><CircleAlert size={17}/>{toast}</div>}
  </div>
}
createRoot(document.getElementById("root")).render(<App/>);
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}