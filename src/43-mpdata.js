/* =========================================================
   0.8) mpData — نواة طبقة العزل · تأسيس ٢٥ أغسطس ٢٠٢٦
   كل نداء منصة جديد يمر من هنا؛ لا نوع من أنواع المزوّد يخرج من الوحدة.
   النطاق: المفكرات والحفوظ وعدّاداتها (v1.40 — القرار ٠٩) والمصادقة والقوائم والرحلات — يتسع بكل دفعة.
   الوحدة لا تعرف الواجهة ولا تعرض رسائل؛ الأخطاء تُرمى للمستدعي كما هي.
   ========================================================= */
/* r105-ج (ق١١-٠٦-٠١ · الاقتراح الثالث): سطر رؤية موحّد في الشريط — VIS · <city> · public|private · shared N · <event> — يصدر عند الختم (الحفظ) والإصلاح (التحميل) والتركيب عند المشاهد؛ هو السطر الذي كان سيكشف عطل مونترو من أول نظرة */
function mpVisLine(cityId, flags, event){ try{ logTiming('VIS · ' + cityId + ' · ' + (flags && flags.public === true ? 'public' : 'private') + ' · shared ' + ((flags && Array.isArray(flags.sharedWith)) ? flags.sharedWith.length : 0) + ' · ' + event); }catch(_){} }
const mpData = (function(){
  const inc = function(n){ return firebase.firestore.FieldValue.increment(n); };
  function listDerived(data, verified){ /* r118-ب (ك-١ · قرار ١١ أكتوبر r75a): ★ علامة على المكان لكل مستخدم؛ الحقل المشتق hasTop يُكتب صحيحًا فقط لمنتقٍ موثَّق على قائمة عامة — القاعدة لا تقبل غيره، وكان يُكتب لكل من وضع ★ فيُرفض حفظ مدينته كلها */ // r72m (M4.25): hasTop · geoSources · flagsUsed من أماكن القائمة — تُكتب مع الحفظ، وتُحدَّث كلما تغيّرت الأماكن
    const cats = (data && data.categories && typeof data.categories === 'object') ? data.categories : null; if (!cats) return {};
    let hasTop = false; const geo = {}, flags = {};
    Object.keys(cats).forEach(function(k){ ((cats[k] && cats[k].places) || []).forEach(function(pl){ if (!pl) return; if (pl.topPlace === true) hasTop = true; if (pl.geo && pl.geo.source) geo[pl.geo.source] = true; (pl.flags || []).forEach(function(f){ flags[f] = true; }); }); });
    return { hasTop: hasTop && data.public === true && verified === true, geoSources: Object.keys(geo), flagsUsed: Object.keys(flags) };
  }
  const del = function(){ return firebase.firestore.FieldValue.delete(); };
  const col = function(name){ return db.collection(name); };
  /* r122 (ق١٢-٠١-٥٩): «أعلى ١٠٠ في المدينة» — مساواة على city وترتيب تنازلي بحقل العدد: يحتاج فهرسًا مركّبًا في قاعدة البيانات (city ↑ ثم الحقل ↓) ينشئه المالك من الكونسول. الاحتياط: إن غاب الفهرس (لم يُنشأ · ما زال يُبنى · حُذف) تردّ القاعدة failed-precondition فيعود الاستعلام القديم «أي ١٠٠» بلا ترتيب (عيّنة لا القمة)، ويُتذكَّر الغياب في الجلسة فلا يُعاد الطلب المرفوض. غير ذلك من الأخطاء يُرمى كما هو. */
  const cityTopMiss = {};
  const cityTop = async function(name, field, cityId){ const base = col(name).where('city', '==', String(cityId));
    if (!cityTopMiss[name]){ try{ return await base.orderBy(field, 'desc').limit(100).get(); }catch(e){ if (!e || e.code !== 'failed-precondition') throw e; cityTopMiss[name] = String((e && e.message) || 'index missing').slice(0, 600); try{ mpSwallow(e, 'city index'); }catch(_){} } }
    return base.limit(100).get(); };
  /* r122 (ق١٢-٠١-٧٠ · ٧٧ — ج٨ · ج١١): صفحة من سوق Community — العام (ومدينة إن اختيرت) مرتّبًا بحقل الفرز، مئة في الصفحة، والتالية بعد آخر مستند. كان السوق يقرأ «أي ١٠٠» بلا ترتيب ويرتّبها في التطبيق: بعد المئة الأولى يصير عيّنة.
     الفهارس الاثنا عشر ينشئها المالك (public↑ [cityId↑] f↓). فهرس غائب ⇒ failed-precondition ⇒ يعود الاستعلام القديم «أي ١٠٠» بلا ترتيب ولا صفحة تالية، ويُسجَّل غيابه لبقية الجلسة. خطأ آخر يُرمى.
     مستند بلا حقل الترتيب لا يدخل النتيجة المرتّبة — وهو معنى «most bookmarked / most viewed» (ما له رقم)، ولـ«recent» يُختم updatedAt عند كل حفظ ويُؤرَّخ القديم مرة (stampHeal). */
  const MP_SIGNIN_URL = 'https://signin.mypickz.app/signin'; /* r122: عامل الدخول باسم المستخدم — نقطة واحدة */
const MP_MARKET_PAGE = 100, MP_OLD_STAMP = 1767225600000; /* ١ يناير ٢٠٢٦: تاريخ ما لا يُعرف له تاريخ — أقدم من كل ختم حقيقي */
  const MARKET_FIELD = { lists: { recent: 'updatedAt', bookmarks: 'bookmarkCount', views: 'seenCount' }, trips: { recent: 'updatedAt', bookmarks: 'saveCount', views: 'seenCount' } };
  const marketMiss = {};
  const marketPage = async function(name, field, cityId, after, n){ const N = n || MP_MARKET_PAGE; let base = col(name).where('public', '==', true); if (cityId) base = base.where('cityId', '==', String(cityId)); const k = name + '|' + (cityId ? 'city' : 'all') + '|' + field;
    if (!marketMiss[k]){ try{ let q = (field === 'updatedAt' ? base : base.where(field, '>', 0)).orderBy(field, 'desc'); /* المراجعة المستقلة (٧): الفرز بالعدّاد لما له رقم فعلًا — صفر لا يملأ الصفحة فيُعرض «Load more» على لا شيء (الفهرس نفسه يخدم المدى على حقل الترتيب) */ if (after) q = q.startAfter(after); const s = await q.limit(N).get(); return { docs: s.docs, next: s.docs.length >= N ? s.docs[s.docs.length - 1] : null, ordered: true }; }catch(e){ if (!e || e.code !== 'failed-precondition') throw e; marketMiss[k] = String((e && e.message) || 'index missing').slice(0, 600); try{ mpSwallow(e, 'market index'); }catch(_){} } }
    if (after) return { docs: [], next: null, ordered: false }; /* بلا فهرس لا صفحة تالية */
    const s = await base.limit(N).get(); return { docs: s.docs, next: null, ordered: false }; };
  /* r120 (ق١١-١٤-١١ · ق١١-١٤-١٢ · ق١١-١٤-١٤ · قواعد v3.18 ٣ و٥): الأسبوع كما تحسبه القاعدة — أسبوع التقويم الميلادي من الأحد إلى السبت بالتوقيت العالمي، ومعرّفه تاريخ أحده (YYYY-MM-DD). */
  function mpWeekIds(k){ /* آخر k أسبوعًا، الأقدم أولًا والحالي آخرًا — r120: أسبوع الرياض (mpWeekKey) */ const sun = +new Date(mpWeekKey() + 'T00:00:00Z'); const out = [];
    for (let i = (k || 1) - 1; i >= 0; i--) out.push(new Date(sun - i * 7 * 864e5).toISOString().slice(0, 10)); return out; }
  async function mpWeekMark(recName, cntName, uid, key, known){ /* key = المصدر والأسبوع بلا الحساب. known = الجهاز يعرف أن حسابي معدود هذا الأسبوع */
    const cnt = col(cntName).doc(key);
    const vOnly = async function(){ try{ await cnt.update({ v: inc(1) }); return 'seen'; }catch(e){ if (e && (e.code === 'permission-denied' || e.code === 'not-found')) return false; throw e; } };
    if (known) return vOnly();
    const b = db.batch(); b.set(col(recName).doc(uid + '__' + key), { uid: uid, at: firebase.firestore.FieldValue.serverTimestamp() }); b.set(cnt, { n: inc(1), v: inc(1) }, { merge: true });
    try{ await b.commit(); return 'new'; }catch(e){ if (!(e && e.code === 'permission-denied')) throw e; }
    return vOnly(); /* جهاز آخر عدّ حسابي هذا الأسبوع (السجل قائم): المشاهدة وحدها */ }
  async function mpWeekRead(cntName, srcKey, k, skip){ const sk = Math.max(0, Number(skip) || 0); const ws = mpWeekIds(k + sk).slice(0, k); /* r121 (ق١٢-٠١-٠٨ ١): skip = أسابيع أحدث تُتخطّى بلا قراءة — «الأسبوع الماضي» لا يقرأ الجاري */ const docs = await Promise.all(ws.map(function(w){ return col(cntName).doc(srcKey + '__' + w).get(); }));
    return ws.map(function(w, i){ const x = docs[i].exists ? (docs[i].data() || {}) : {}; return { week: w, n: Number(x.n) || 0, v: Number(x.v) || 0 }; }); }
  function mpRuleWeek(back){ /* r120 (المراجعة المستقلة ٣٤): أسبوع ساعة الخادم (UTC) كما تحسبه القاعدة v3.18 (٧) — للتنظيف وحده. أسبوع الإحصاء (الرياض) يسبقه ثلاث ساعات كل سبت، فتنظيف يُحسب به يطلب حذفًا ترفضه القاعدة ثم يُعلَّم «تمّ» */ const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - d.getUTCDay() * 864e5 - (back || 0) * 7 * 864e5).toISOString().slice(0, 10); }
  function mpWeekOld(w){ /* أسبوع خرج من الخمسة الأخيرة (الجاري وأربعة قبله) — بأسبوع القاعدة */ return /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(w)) && String(w) < mpRuleWeek(4); }
  async function mpWeekPruneMine(recName, uid){ /* r120 (ق١١-١٤-٢٤): سجلاتي التي مضى عليها أربعة أسابيع تُحذف وحدها — العدّادات باقية. يعيد عدد ما حُذف */ const snap = await col(recName).where('uid', '==', uid).get(); let n = 0;
    for (const d of snap.docs){ const w = String(d.id).split('__').pop(); if (!mpWeekOld(w)) continue; try{ await d.ref.delete(); n++; }catch(e){ mpSwallow(e, recName + '.pruneMine'); } } return n; }
  async function mpWeekRemoveMine(recName, cntName, uid){ const snap = await col(recName).where('uid', '==', uid).get(); let left = 0;
    for (const d of snap.docs){ const cnt = col(cntName).doc(String(d.id).split('__').slice(1).join('__'));
      try{ const b = db.batch(); b.delete(d.ref); b.update(cnt, { n: inc(-1) }); await b.commit(); }
      catch(e){ try{ await d.ref.delete(); }catch(e2){ left++; mpSwallow(e2, recName + '.removeMine'); } } }
    return left; }
  // القرار ١٢: رفض النقص عند الصفر (الأرضية بالقواعد ٣٫٦) يُبتلع — السحب تم والعدّاد صفر؛ غيره يُرمى
  /* ═══ r118-و (ك-٧ · ص-٩ · ك-١٦ · ق١١-١٢-٠٢ · ق١١-١٢-٠٧): مستند ليس لي يُطبَّع عند القراءة ═══
     القواعد تضمن نوع الحقول العليا (v3.17 ٧) ولا تمرّ على عناصر المصفوفات، والمستندات السابقة لها قد تحمل أي شيء؛ ومن يكتب مباشرة يكتب ما شاء.
     فالقارئ لا يثق: حقل بنوع خاطئ يُعامل غائبًا · مدخل معطوب يُتجاوز · والاسم المعروض لا يُعرض حتى يثبت أن سجله في nicknames لصاحب المستند (البند ١٤ سُحب من القواعد: lower() فيها لا يطابق toLowerCase هنا — فالتحقق كله هنا بتحويل واحد).
     مستند واحد مشوَّه كان يُسقط Community لكل المستخدمين (index:[null] · nickname:5 · plan.days:[{}] · picks:5). */
  const GEO_SRC_OK = ['user_pin', 'fsq', 'overture', 'osm', 'user_paste'];
  const isObj = function(x){ return !!x && typeof x === 'object' && !Array.isArray(x); };
  const strOrDrop = function(o, keys){ keys.forEach(function(k){ if (k in o && o[k] != null && typeof o[k] !== 'string') delete o[k]; }); };
  const sanePlace = function(p){ if (!isObj(p)) return null; const o = Object.assign({}, p); strOrDrop(o, ['id', 'name', 'url', 'area', 'note', 'phone', 'town', 'addr', 'openId']);
    if ('picks' in o && !Array.isArray(o.picks)) delete o.picks; if ('flags' in o){ if (!Array.isArray(o.flags)) delete o.flags; else o.flags = o.flags.filter(function(f){ return typeof f === 'string'; }); }
    if ('geo' in o){ const g = o.geo; if (!isObj(g) || typeof g.lat !== 'number' || typeof g.lng !== 'number' || (g.source != null && GEO_SRC_OK.indexOf(g.source) < 0)) delete o.geo; } /* مصدر غريب كان ينتقل إلى من يحفظ المكان فيُرفض حفظ مدينته (geoSourcesOk) */
    return (o.name || o.url) ? o : null; };
  const sanePlaces = function(list){ return (Array.isArray(list) ? list : []).map(sanePlace).filter(Boolean); };
  const saneParent = function(d){ if (!isObj(d)) return d; const o = Object.assign({}, d); strOrDrop(o, ['cityName', 'cityId', 'ownerId', 'country']); if ('nickname' in o && typeof o.nickname !== 'string') o.nickname = null;
    if ('index' in o) o.index = (Array.isArray(o.index) ? o.index : []).filter(function(e){ return isObj(e) && typeof e.catId === 'string' && !!e.catId; }).map(function(e){ return (typeof e.name === 'string' && (e.id == null || typeof e.id === 'string')) ? e : Object.assign({}, e, { name: typeof e.name === 'string' ? e.name : '', id: typeof e.id === 'string' ? e.id : '' }); });
    if ('sharedWith' in o && !Array.isArray(o.sharedWith)) o.sharedWith = []; if ('sharedWithNames' in o && !isObj(o.sharedWithNames)) o.sharedWithNames = {}; return o; };
  const saneTrip = function(t){ if (!isObj(t)) return t; const o = Object.assign({}, t); delete o.ownerName; /* اسم صاحب الرحلة من ملفه دائمًا — المخزَّن فيها يكتبه من شاء */
    strOrDrop(o, ['title', 'cityName', 'customLabel', 'cityId', 'ownerId']); if ('sharedWith' in o && !Array.isArray(o.sharedWith)) o.sharedWith = []; if ('cities' in o) o.cities = (Array.isArray(o.cities) ? o.cities : []).filter(isObj);
    if ('plan' in o && o.plan != null){ if (!isObj(o.plan)) delete o.plan; else { const p = Object.assign({}, o.plan); p.days = (Array.isArray(p.days) ? p.days : []).filter(isObj); if ('tray' in p && !Array.isArray(p.tray)) p.tray = []; o.plan = p; try{ if (typeof tripPlanNormalize === 'function') tripPlanNormalize(o.plan); }catch(_){ delete o.plan; } } }
    if ('dayRoutes' in o && !isObj(o.dayRoutes) && !Array.isArray(o.dayRoutes)) delete o.dayRoutes; return o; };
  const saneProfile = function(d){ if (!isObj(d)) return d; const o = Object.assign({}, d); if ('nickname' in o && typeof o.nickname !== 'string') o.nickname = null; strOrDrop(o, ['tagline', 'bio', 'contactUrl']);
    if ('contact' in o && !(isObj(o.contact) && typeof o.contact.type === 'string' && typeof o.contact.value === 'string')) delete o.contact; if ('spotlight' in o && !Array.isArray(o.spotlight)) delete o.spotlight; /* r126 */ if ('publicCityIds' in o) o.publicCityIds = (Array.isArray(o.publicCityIds) ? o.publicCityIds : []).filter(function(x){ return typeof x === 'string'; }); return o; };
  /* التحقق من الاسم المعروض (ق١١-١٢-٠٧): قراءة واحدة لكل اسم في الجلسة. غير المسجَّل لصاحب المستند يصير null (الواجهة تعرض «user»). فشل القراءة نفسها (شبكة) لا يُسقط الاسم — المتحايل لا يملك شبكة المشاهد. */
  const nickSeen = {};
  const nickOwner = function(name){ const key = String(name).trim().toLowerCase(); if (!key) return Promise.resolve(null); if (!nickSeen[key]) nickSeen[key] = col('nicknames').doc(key).get().then(function(d){ const x = d.exists ? (d.data() || {}) : null; return (x && !('heldAt' in x)) ? (x.uid || '') : ''; /* r121 (ب-٤): اسم محجوز لصاحبه القديم ليس اسمًا معروضًا لأحد — كغير الموجود */ }, function(){ delete nickSeen[key]; return null; }); return nickSeen[key]; };
  const saneNames = async function(items){ /* items: [{ uid, obj }] — obj.nickname يُتحقَّق منه */ const mine = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : null; let dropped = 0;
    await Promise.all((items || []).map(async function(it){ const o = it && it.obj; if (!o || typeof o.nickname !== 'string' || !o.nickname || !it.uid || it.uid === mine) return; const owner = await nickOwner(o.nickname); if (owner === null) return; if (owner !== it.uid){ o.nickname = null; o._nickUnverified = true; dropped++; } }));
    if (dropped) try{ logTiming('NAMES · ' + dropped + ' shown name(s) not registered to their owner — shown as user'); }catch(_){} return items; };
  /* r118-ج (ك-٢): عدّادات يحرّكها الآخرون — لا تُرسل في كتابة المالك أبدًا. كانت تُرسل كما حُمّلت، فإن تغيّر أحدها بفعل زائر رأت القاعدة أن المالك «غيّر العدّاد» ورفضت الحفظ كله حتى إعادة التحميل. */
  const OWNER_COUNTER_KEYS = ['favoriteCount', 'bookmarkCount', 'viewCount', 'saveCount', 'seenCount']; /* r122: + seenCount (عدد الحسابات المشاهِدة — لا يرسله حفظ صاحبه) */
  const HOLD_KEYS = ['suspended', 'sharedWithHeld', 'publicHeld']; /* r120 (ق١١-١٥-٠٦ — قيس: شاشة حُمّلت والحساب موقوف كانت تعيد كتابة «موقوف» بعد رفع الإيقاف): حقول الإيقاف يكتبها مالك التطبيق وحده (holdAll · holdOrRestore) — لا تُرسل في حفظ صاحب المحتوى */
  const stripCounters = function(d){ OWNER_COUNTER_KEYS.forEach(function(k){ delete d[k]; }); HOLD_KEYS.forEach(function(k){ delete d[k]; }); Object.keys(d).forEach(function(k){ if (k.charAt(0) === '_') delete d[k]; }); /* r120 (ق١١-١٥-٠٩ — قيس: مدير المدن كان يكتب _visStale في مستند القائمة): ما يبدأ بـ«_» حقل داخلي لذاكرة الشاشة — لا يُكتب من أي باب */ return d; };
  const LOADER_KEYS = ['_visStale', '_unreadable']; /* ما يضعه المحمِّل على ما يعيده */
  /* ═══ الدفعة ٢ (قواعد v3.17 ١١ · ك-٤ · ك-٥ · ص-٧ · ص-٨): باب واحد لكل سجل مربوط بعدّاده — المفكرة · حفظ الرحلة · نسخ القائمة والرحلة · المتابعة ═══
     القاعدة: السجل يُنشأ فقط مع +١ على عدّاده بالطلب نفسه، ويُحذف فقط مع −١ به، أو وحده حين لا عدّاد يُنقص (قواعد v3.18: المصدر حُذف · العدّاد عند الصفر — «المصدر لم يعد مفتوحًا لي» و«صاحب السجل موقوف» لم تعودا إطلاقًا: السجل يخرج بعدّاده).
     الباب يحاول الدفعة المربوطة أولًا. عند رفضها يقرأ ولا يخمّن: سجلي ثم المصدر؛ ثم −١ بلا المرآة (الموقوف لا يكتب مستنده · مصدر صار خاصًّا لا يُقرأ)، ثم إعادة بقيمة صريحة إن قُرئ العدّاد قائمًا (ظهور increment لقاعدة السجل مقيس على المحرّك الرسمي لا على الخادم الحي)، وإلا السجل وحده.
     ما ترفضه القاعدة بعد ذلك يُرمى للمستدعي كما هو. كان swallowFloor يعيد «نجح» على كل رفض نقص: يزول السجل من الشاشة وهو باقٍ على الخادم (ك-٤).
     s: { rec · src · field · data() · mirror(b, on) أو null · open(بيانات المصدر) ⇒ هل يُعدّ لي عليه }
     on ⇒ 'counted' · 'already' (سجلي قائم — لا عدّ ثانٍ). off ⇒ 'uncounted' · 'released' (السجل وحده) · 'none' (لا سجل لي). */
  const selfUid = function(){ return (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : null; };
  const denied = function(e){ return !!e && e.code === 'permission-denied'; };
  const soft = function(e){ return !!e && (e.code === 'permission-denied' || e.code === 'not-found'); }; /* رفض القاعدة، أو مصدر غاب بين القراءة والكتابة (العدّاد يُكتب بـupdate: لا يُنشئ مصدرًا غائبًا) */
  let ownerProbe = null; /* المراجعة الثانية: علم الصفحة isOwner يبقى false إن فشلت قراءة settings/app عند الإقلاع، والقواعد ما زالت تعامل الحساب مالكًا — حين لا يُعرف المالك يُسأل مرة في الجلسة */
  const bossNow = async function(){ try{ if (typeof isOwner !== 'undefined' && isOwner === true) return true; if (typeof ownerUid !== 'undefined' && ownerUid) return false; const me = selfUid(); if (!me) return false;
      if (!ownerProbe || ownerProbe.me !== me) ownerProbe = { me: me, p: col('settings').doc('app').get().then(function(d){ return d.exists ? ((d.data() || {}).ownerUid || null) : null; }) };
      return (await ownerProbe.p) === me; }catch(_){ ownerProbe = null; return false; } }; /* مالك التطبيق: القواعد تقبل كتاباته كلها (isOwner()) — فلا رفض يُبنى عليه؛ بابه يقرأ قبل أن يكتب (المراجعة المستقلة: كان يُنقص عدّادًا بلا سجل، وينزل به تحت الصفر، وينشئ ملفًّا شبحًا) */
  const kv = function(k, v){ const o = {}; o[k] = v; return o; };
  const pick = function(e, x){ return (x && !soft(x)) ? x : (e || x); }; /* خطأ لاحق غير الرفض (انقطاع) يُرمى هو — لا يُقال «لا صلاحية» لما تنفعه إعادة المحاولة (المراجعة الثانية) */
  const mirrorDirty = function(s){ try{ if (s.uid && typeof localStorage !== 'undefined' && localStorage) localStorage.setItem('mp_mirror_dirty_' + s.uid, '1'); }catch(_){ } }; /* المرآة لم تُكتب (الموقوف لا يكتب مستنده): علامة على الجهاز — تُطابَق عند التحميل (mpMirrorReconcile) */
  const mirrorAlone = async function(s, on){ if (!s.mirror) return; try{ const b = db.batch(); s.mirror(b, on); await b.commit(); }catch(_){ if (!on) mirrorDirty(s); } }; /* المرآة فهرس في مستندي — إصلاحها لا يُسقط الفعل */
  const recExists = function(s){ return s.exists ? s.exists() : s.rec.get().then(function(d){ return d.exists; }); };
  const srcRead = async function(s){ try{ const d = await s.src.get(); return d.exists ? (d.data() || {}) : null; }catch(e){ if (!denied(e)) throw e; return null; } }; /* null = غير موجود أو لا يُقرأ لي (حُذف · لم يعد عامًّا ولا مشارَكًا معي) — حالة إطلاق. غير الرفض (انقطاع) يُرمى: لا يُحكم على ما لم يُقرأ */
  const recAlone = async function(s){ /* السجل وحده: القاعدة تقبله في حالتَي الإطلاق فقط (v3.18: المصدر حُذف · العدّاد عند الصفر) — في غيرها ترفضه فيُرمى رفضها (السجل باقٍ والمستدعي يعرف) */
    try{ const b = db.batch(); b.delete(s.rec); if (s.mirror) s.mirror(b, false); await b.commit(); }
    catch(e){ if (!denied(e) || !s.mirror) throw e; await s.rec.delete(); mirrorDirty(s); } /* الموقوف لا يكتب مرآته: السجل بطلبه وحده (حق الانسحاب) */
    return 'released'; };
  const boundOn = async function(s){
    const put = function(v){ const b = db.batch(); b.set(s.rec, s.data()); b.update(s.src, kv(s.field, v)); if (s.mirror) s.mirror(b, true); return b.commit(); };
    const look = async function(e){ /* يقرأ ولا يخمّن: سجلي ثم المصدر. e = الرفض الأصلي (يُرمى هو إن لم تُجب القراءة) */
      let mine = false, src = null;
      try{ mine = await recExists(s); }catch(x){ throw pick(e, x); }
      if (mine){ await mirrorAlone(s, true); return { state: 'already' }; }
      try{ src = await srcRead(s); }catch(x){ throw pick(e, x); }
      if (!src) throw e || Object.assign(new Error('source not found'), { code: 'not-found' });
      if (!s.open(src)){ const x = e || Object.assign(new Error('source is not open'), { code: 'permission-denied' }); try{ x.mpClosed = true; }catch(_){ } throw x; } /* المصدر قائم لكنه لا يُعدّ لي عليه (ليس عامًّا · لا محتوى عامًّا لصاحب الملف) — المستدعي يقول ذلك بنصّه */
      return { n: Number(src[s.field]) || 0 }; };
    const twice = async function(n, e0){ try{ await put(n + 1); return 'counted'; }catch(x){ throw pick(e0, x); } }; /* إعادة واحدة بقيمة صريحة */
    if (await bossNow()){ const r0 = await look(null); if (r0.state) return r0.state; try{ await put(inc(1)); return 'counted'; }catch(e){ if (!soft(e)) throw e; return twice(r0.n, e); } } /* قاعدة إنشاء السجل بلا استثناء للمالك: الإعادة الصريحة له أيضًا */
    try{ await put(inc(1)); return 'counted'; }
    catch(e){ if (!soft(e)) throw e; const r = await look(e); if (r.state) return r.state; return twice(r.n, e); }
  };
  const boundOff = async function(s){
    const take = function(v){ const b = db.batch(); b.delete(s.rec); b.update(s.src, kv(s.field, v)); if (s.mirror) s.mirror(b, false); return b.commit(); };
    const look = async function(e){ /* ⇒ { state: 'none' } أو { n }: ما يُنقَص فعلًا على المصدر (٠ = لا عدّاد يُنقص: غائب · لا يُقرأ · لم يعد مفتوحًا لي · عند الصفر) */
      let mine = false; try{ mine = await recExists(s); }catch(x){ throw pick(e, x); }
      if (!mine){ await mirrorAlone(s, false); return { state: 'none' }; } /* لا سجل لي: المرآة وحدها تُصحَّح */
      const src = await srcRead(s);
      return { n: src ? Math.max(0, Number(src[s.field]) || 0) : 0 }; }; /* قواعد v3.18 (١): العدّاد يُنقَص ولو لم يعد المصدر مفتوحًا لي — n = ما على المصدر إن قُرئ (٠ = غائب · لا يُقرأ · عند الصفر) */
    const bare = async function(v){ const b = db.batch(); b.delete(s.rec); b.update(s.src, kv(s.field, v)); await b.commit(); await mirrorAlone(s, false); return 'uncounted'; }; /* السجل وعدّاده بلا المرآة: الموقوف لا يكتب مستنده، والمرآة تُصحَّح بعدها أو تُعلَّم */
    if (await bossNow()){ const r0 = await look(null); if (r0.state) return r0.state; if (r0.n > 0){ await take(inc(-1)); return 'uncounted'; } return recAlone(s); } /* حذف المالك تقبله القواعد دائمًا (isOwner() في قاعدتَي السجل والعدّاد) — لا إعادة تلزمه هنا، بخلاف الإنشاء */
    try{ await take(inc(-1)); return 'uncounted'; }
    catch(e){ if (!soft(e)) throw e; const r = await look(e); if (r.state) return r.state;
      /* قواعد v3.18 (١ · ق١١-١٤-٠٢): السجل يخرج بعدّاده دائمًا — مصدر صار خاصًّا لا يُقرأ لي، أو أنا موقوف (المرآة هي المرفوضة لا العدّاد): −١ بلا المرآة. كان السجل يخرج وحده فيبقى العدّاد زائدًا واحدًا */
      if (s.mirror){ try{ return await bare(inc(-1)); }catch(e2){ if (!soft(e2)) throw pick(e, e2); } } /* بلا مرآة هذه هي الدفعة الأولى نفسها — لا تُعاد (المراجعة المستقلة ١٦) */
      if (r.n > 0){ try{ return await bare(r.n - 1); }catch(e3){ if (!soft(e3)) throw pick(e, e3); } }
      return recAlone(s); } /* لم يبقَ إلا ما لا عدّاد فيه يُنقَص: المصدر حُذف أو عدّاده عند الصفر — القاعدة تقبل السجل وحده فيهما فقط */
  };
  const openDoc = function(uid){ return function(d){ return d.public === true || (Array.isArray(d.sharedWith) && d.sharedWith.indexOf(uid) >= 0); }; };
  const countable = function(d){ return d.hasAnyPublicContent === true || d.verified === true; };
  const tsNow = function(){ return firebase.firestore.FieldValue.serverTimestamp(); };
  const bmSpec = function(uid, listId, noMirror){ return { uid: uid, rec: col('listBookmarks').doc(uid + '__' + listId), src: col('userCityLists').doc(listId), field: 'bookmarkCount', data: function(){ return { at: tsNow() }; }, open: openDoc(uid),
    mirror: noMirror ? null : function(b, on){ const m = { listBookmarkIds: {} }; m.listBookmarkIds[listId] = on ? true : del(); b.set(col('userLists').doc(uid), m, { merge: true }); } }; }; /* ر٥٨: مرآة المعرّفات بمستندي — الاستعلام على السجلات غير مُثبَت بالقواعد قصدًا */
  const seenSpec = function(uid, kind, docKey){ return { rec: col('seen').doc(uid + '__' + docKey), src: col(kind === 'trip' ? 'trips' : 'userCityLists').doc(docKey), field: 'seenCount', data: function(){ return { uid: uid, kind: kind, docKey: docKey, at: tsNow() }; }, open: openDoc(uid), mirror: null }; }; /* r122: سجل المشاهد للقائمة والرحلة — بنية سجل النسخ في v3.19 بأسمائها الجديدة */
  const tsSpec = function(uid, tripId, noMirror){ return { uid: uid, rec: col('tripSaves').doc(uid + '__' + tripId), src: col('trips').doc(tripId), field: 'saveCount', data: function(){ return { at: tsNow() }; }, open: openDoc(uid),
    mirror: noMirror ? null : function(b, on){ const m = { tripSaveIds: {} }; m.tripSaveIds[tripId] = on ? true : del(); b.set(col('userLists').doc(uid), m, { merge: true }); } }; };
  const flSpec = function(uid, curatorUid, noMirror){ return { uid: uid, rec: col('follows').doc(uid + '_' + curatorUid), src: col('communityProfiles').doc(curatorUid), field: 'followerCount', data: function(){ return { followerUid: uid, curatorUid: curatorUid, at: tsNow() }; }, open: countable,
    exists: function(){ return col('follows').where('followerUid', '==', uid).where('curatorUid', '==', curatorUid).get({ source: 'server' }).then(function(q){ let n = 0; q.forEach(function(d){ if (d.id === uid + '_' + curatorUid) n++; }); return n > 0; }); }, /* سجل المتابعة الغائب لا يُقرأ بمعرّفه (قاعدته تقرأ بياناته)، ورفض القراءة لا يثبت الغياب: الوجود يُسأل باستعلام يثبته شرط القاعدة — مساواتان بلا فهرس مركَّب، من الخادم (استعلام بلا شبكة يعود فارغًا من الذاكرة). سجل بمعرّف خارج الصيغة ليس سجل هذا الباب (يُحذف عند حذف الحساب). */
    mirror: noMirror ? null : function(b, on){ b.set(col('userLists').doc(uid), { following: on ? firebase.firestore.FieldValue.arrayUnion(curatorUid) : firebase.firestore.FieldValue.arrayRemove(curatorUid) }, { merge: true }); } }; };
  return {
    sane: { place: sanePlace, places: sanePlaces, parent: saneParent, trip: saneTrip, profile: saneProfile, names: saneNames, forgetNames: function(){ Object.keys(nickSeen).forEach(function(k){ delete nickSeen[k]; }); } }, /* r118-و */
    // v1.40 · القرار  ٦٩: مفكرة المكان توثيقيًّا داخل مستند المستخدم الخاص (لا عدّاد) — حقل placeBookmarks بـuserLists
    bookmarks: {
      setPlace: function(uid, pid, data){
        const patch = { placeBookmarks: {} };
        patch.placeBookmarks[pid] = (data === null) ? del() : data;
        return col('userLists').doc(uid).set(patch, { merge: true });
      },
      // مفكرة القائمة — سجل listBookmarks/{uid}__{listId} + عدّاد bookmarkCount مربوطًا بدفعة ذرّية واحدة (قواعد ٣٫٨)
      // بطاقة المصفوفة: الحقل الوحيد at والهوية بالمعرّف {uid}__{listId} — لا حقول تُستعلم («كم لا مَن»)
      toggleList: function(uid, ownerUid, cityId, on, o){ /* الدفعة ٢: من الباب الواحد — يعيد حال ما جرى (counted · already · uncounted · released · none)؛ o.noMirror: حذف الحساب (المستند الأم يُحذف بعدها) */
        const s0 = bmSpec(uid, ownerUid + '_' + cityId, !!(o && o.noMirror)); return on ? boundOn(s0) : boundOff(s0);
      }
    },
    // حفظ الرحلة — سجل tripSaves/{uid}__{tripId} + عدّاد saveCount مربوطًا (قواعد ٣٫٨)
    tripSaves: {
      // بطاقة المصفوفة: «بنفس أحكام سجل المفكرة حرفيًّا» — الحقل الوحيد at
      toggle: function(uid, tripId, on, o){ /* الدفعة ٢: من الباب الواحد (كالمفكرة حرفيًّا) */
        const s0 = tsSpec(uid, tripId, !!(o && o.noMirror)); return on ? boundOn(s0) : boundOff(s0);
      },
      // ر٦١ (التسوية): مفكرة رحلتك الذاتية — خريطة بمستندك، بلا عدّاد وبلا سجل (نمط مفكرة المكان)
      setSelf: function(uid, tripId, on){
        const patch = { tripSelfBookmarks: {} };
        patch.tripSelfBookmarks[tripId] = on ? true : firebase.firestore.FieldValue.delete();
        return col('userLists').doc(uid).set(patch, { merge: true });
      }
    },
    /* r120 (ق١١-١٤-٠٩ · ق١١-١٤-١١ · قواعد v3.18 ٣): المشاهدون أسبوعيًّا — سجل لكل حساب لكل مصدر لكل أسبوع، ومستند أسبوعه بحقلين: n الحسابات (لا يتحرّك إلا بسجله، فلا يُضخَّم) و v المشاهدات (كل جلسة مرة).
       النوع: l قائمة · t رحلة · p ملف. السجل (من شاهد ماذا في أي أسبوع) يقرؤه صاحبه ومالك التطبيق؛ مستند الأسبوع يقرؤه صاحب المحتوى. */
    viewers: {
      week: function(back){ return mpWeekIds((back || 0) + 1)[0]; },
      ok: function(kind, srcId){ return /^[ltp]$/.test(String(kind)) && /^[A-Za-z0-9_-]{1,80}$/.test(String(srcId)) && String(srcId).indexOf('__') < 0; }, /* معرّف فيه «__» لا تقبله القاعدة (أربعة مقاطع) */
      mark: async function(uid, kind, srcId, known){ /* 'new' = حسابي عُدّ الآن في الأسبوع (n و v) · 'seen' = معدود من قبل، زادت المشاهدات وحدها (v) · false = المصدر لي أو ليس مفتوحًا لي (القاعدة ترفض) */
        if (!uid || !this.ok(kind, srcId)) return false; return mpWeekMark('viewers', 'viewerCounts', uid, kind + '__' + srcId + '__' + this.week(), known); },
      weeks: async function(kind, srcId, k, skip){ /* لصاحب المحتوى: آخر k أسبوعًا، الأقدم أولًا — قراءة مستند لكل أسبوع */
        if (!this.ok(kind, srcId)) return []; return mpWeekRead('viewerCounts', kind + '__' + srcId, k || 8, skip); },
      isOld: function(w){ return mpWeekOld(w); }, ruleWeek: function(){ return mpRuleWeek(0); }, pruneMine: function(uid){ return mpWeekPruneMine('viewers', uid); },
      removeMine: async function(uid){ return mpWeekRemoveMine('viewers', 'viewerCounts', uid); } /* حذف الحساب: كل سجل يخرج بـ n أسبوعه (−١)؛ v (مشاهدات وقعت) تبقى. يعيد عدد ما بقي */
    },
    /* r120 (ق١١-١٤-١٢ · قواعد v3.18 ٥): نموّ أسبوعي لكل مكان في قائمة صاحبه — بالشكل نفسه: سجل لكل حساب لكل مكان لكل قائمة لكل أسبوع، ومستند أسبوعه n و v. يقرؤه صاحب القائمة. */
    placeViewers: {
      ok: function(listId, hex){ return /^[A-Za-z0-9_-]{1,60}$/.test(String(listId)) && String(listId).indexOf('__') < 0 && /^[a-f0-9]{16}$/.test(String(hex)); },
      mark: async function(uid, listId, hex, known){ if (!uid || !this.ok(listId, hex)) return false; return mpWeekMark('placeViewers', 'placeViewerCounts', uid, listId + '__' + hex + '__' + mpWeekIds(1)[0], known); },
      weeks: async function(listId, hex, k){ if (!this.ok(listId, hex)) return []; return mpWeekRead('placeViewerCounts', listId + '__' + hex, k || 8); },
      nowOf: async function(listId, hexes){ /* هذا الأسبوع لأماكن القائمة — مستند لكل مكان */ const self = this, w = mpWeekIds(1)[0], out = {};
        await Promise.all((hexes || []).filter(function(h){ return self.ok(listId, h); }).map(function(h){ return col('placeViewerCounts').doc(listId + '__' + h + '__' + w).get().then(function(d){ const x = d.exists ? (d.data() || {}) : {}; out[h] = { n: Number(x.n) || 0, v: Number(x.v) || 0 }; }); })); return out; },
      pruneMine: function(uid){ return mpWeekPruneMine('placeViewers', uid); },
      removeMine: async function(uid){ return mpWeekRemoveMine('placeViewers', 'placeViewerCounts', uid); }
    },
    /* r122 (ق١٢-٠١-٤٧ · ق١٢-٠١-٥٢ · قواعد v3.20 ١): «المشاهدون» — كل حساب يُعدّ مرة: سجل seen/<الحساب>__<المفتاح> مربوط بعدّاده في الاتجاهين (القاعدة ترفض +١ بلا إنشاء السجل بالطلب نفسه، و−١ بلا حذفه).
       القائمة والرحلة: العدّاد حقل seenCount في مستندها، من الباب الواحد (boundOn) · المكان: عدّاد placeSeenCounts/<بصمة الرابط> باسمه ورابطه ومدينته. لا يُسحب إلا بحذف الحساب (removeMine).
       mark ⇒ 'counted' عُدّ الآن · 'already' سجلي قائم (الحساب الواحد لا يُعدّ مرتين). markPlace ⇒ true عُدّ الآن · false سجلي قائم. */
    seen: {
      cityIndexMiss: cityTopMiss, /* r122: أيّ المخازن الثلاثة ردّ «الفهرس غائب» في هذه الجلسة (للفحص وللمالك) */
      mark: function(uid, kind, docKey){ return boundOn(seenSpec(uid, kind, docKey)); },
      inCity: async function(cityId){ /* عدّادات مدينة واحدة — أعلى ١٠٠ بعدد الحسابات (cityTop: بفهرس، وبلا فهرس عيّنة) */
        const snap = await cityTop('placeSeenCounts', 'count', cityId);
        const rows = []; snap.forEach(function(doc){ const d = doc.data(); if (d && d.count > 0 && d.url) rows.push({ name: String(d.name || ''), url: String(d.url), count: d.count }); });
        rows.sort(function(a, b){ return (b.count - a.count) || a.name.localeCompare(b.name); }); return rows;
      },
      markPlace: async function(uid, docId, name, url, city){ /* → true (عُددتُ على عدّاد قائم) · 'created' (أنشأتُه: العدد ١) · false (معدود من قبل) */
        const rec = col('seen').doc(uid + '__p_' + docId), ref = col('placeSeenCounts').doc(docId);
        const put = function(fill){ const b = db.batch(); b.set(rec, { uid: uid, kind: 'place', docKey: 'p_' + docId, at: tsNow() }); fill(b); return b.commit(); };
        for (let round = 0; ; round++){
          try{ await put(function(b){ b.update(ref, { count: inc(1) }); }); return true; }
          catch(e){
            /* الدفعة تُرفض في حالين مشروعتين: سجلي قائم (عُددتُ من قبل) أو العدّاد غائب (المنصة تقيّم القاعدة قبل الوجود ⇒ permission-denied لا «غير موجود»). قراءتان معًا على مسار الفشل وحده. */
            const got = await Promise.all([rec.get(), ref.get()]);
            if (got[0].exists) return false;
            if (got[1].exists){ const n = Number((got[1].data() || {}).count) || 0; try{ await put(function(b){ b.update(ref, { count: n + 1 }); }); return true; }catch(e1){ throw e; } } /* العدّاد قائم ولا سجل لي: محاولة واحدة بقيمة صريحة ثم الخطأ الأصلي */
          }
          const withCity = (city && /^(\d{3,9}|i_[a-z0-9_]{2,30})$/.test(String(city))); /* العدّاد يحمل مدينته عند إنشائه (معرّف المعجم أو الجزيرة فقط) — مدينة خاصة بصاحبها لا تُكتب */
          try{ await put(function(b){ b.set(ref, withCity ? { name: name, url: url, count: 1, city: String(city) } : { name: name, url: url, count: 1 }); }); return 'created'; /* العدّاد أُنشئ بي: عدده واحد يقينًا */ }
          catch(e3){ if (round) throw e3; /* حساب آخر سبقني إلى إنشاء العدّاد بين قراءتي وكتابتي: جولة ثانية واحدة بالتحديث */ }
        }
      },
      unmarkPlace: async function(uid, docId){ /* لحذف الحساب وحده: سجلي يخرج بعدّاده (−١)، أو وحده حين لا عدّاد يُنقص */
        const rec = col('seen').doc(uid + '__p_' + docId), ref = col('placeSeenCounts').doc(docId);
        if (!(await rec.get()).exists) return false;
        const take = function(v){ const b = db.batch(); b.delete(rec); b.update(ref, { count: v }); return b.commit(); };
        if (await bossNow()){ const s0 = await ref.get(); if (!s0.exists || (Number((s0.data() || {}).count) || 0) <= 0){ await rec.delete(); return false; } } /* مالك التطبيق: القاعدة تقبل نقصه تحت الصفر — يُقرأ العدّاد قبل الكتابة */
        try{ await take(inc(-1)); return true; }
        catch(e){ if (!soft(e)) throw e;
          const snap = await ref.get(); const n = snap.exists ? (Number((snap.data() || {}).count) || 0) : 0;
          if (snap.exists && n > 0){ await take(n - 1); return true; } /* العدّاد قائم وفوق الصفر: محاولة واحدة بقيمة صريحة */
          await rec.delete(); return false; } /* العدّاد غائب أو عند الصفر: السجل يُحذف وحده (القاعدة تقبله) */
      },
      removeMine: async function(uid){ /* حذف الحساب: كل سجل يُطلق من بابه وبطلبه — سجل المكان (docKey = p_<بصمة>) بـunmarkPlace، وسجل القائمة والرحلة بالباب الواحد (−١ على مصدره، أو السجل وحده حين لا عدّاد يُنقص)؛ فرفض واحد لا يُسقط البقية. يعيد عدد ما بقي مرفوضًا. */
        const snap = await col('seen').where('uid', '==', uid).get(); const places = [], bound = [], plain = []; let left = 0;
        snap.forEach(function(d){ const x = d.data() || {}; const k = String(x.docKey || '');
          if (/^p_[a-f0-9]{16}$/.test(k) && d.id === uid + '__' + k) places.push(k.slice(2));
          else if ((x.kind === 'list' || x.kind === 'trip') && d.id === uid + '__' + k) bound.push({ kind: x.kind, key: k });
          else plain.push(d.id); });
        for (const id of places){ try{ await mpData.seen.unmarkPlace(uid, id); }catch(_){ left++; } }
        for (const r of bound){ try{ await boundOff(seenSpec(uid, r.kind, r.key)); }catch(_){ left++; } }
        for (let i = 0; i < plain.length; i += 15){ const b = db.batch(); plain.slice(i, i + 15).forEach(function(id){ b.delete(col('seen').doc(id)); }); try{ await b.commit(); }catch(_){ left += Math.min(15, plain.length - i); } }
        return left;
      }
    },
    /* r120 (ق١١-١٤-٠٩ · قواعد v3.18 ٤): «views» المكان — مستند لكل بصمة رابط، يُنشأ بأول مشاهدة (حُفظ المكان أم لم يُحفظ). عدّاد مفتوح للموقّعين: يقبل التضخيم ولا يدخل ترتيبًا. */
    placeViews: {
      add: async function(hex, cityId){ if (!/^[a-f0-9]{16}$/.test(String(hex))) return false; const d = col('placeViews').doc(String(hex));
        try{ await d.update({ n: inc(1) }); return true; }catch(e){ if (!(e && (e.code === 'not-found' || e.code === 'permission-denied'))) throw e; }
        const data = { n: 1 }; if (/^([0-9]{3,9}|i_[a-z0-9_]{2,30})$/.test(String(cityId || ''))) data.city = String(cityId); /* المدينة تتجمّد عند الإنشاء — مدينة خاصة لا تُكتب */
        try{ await d.set(data); return true; }catch(e2){ if (e2 && e2.code === 'permission-denied') return false; throw e2; } },
      byCity: async function(cityId){ const out = {}; const snap = await cityTop('placeViews', 'n', cityId); /* r122 (ق١٢-٠١-٥٩): أعلى ١٠٠ بعدد المرّات */ snap.docs.forEach(function(d){ out[d.id] = Number((d.data() || {}).n) || 0; }); return out; } /* سقف المئة كاستعلام «saved by» */
    },
    placeMarks: { /* r121 (ق١١-٢٧-٠٧ · قواعد v3.19 ٩ · أ-١٥): تمييز مكان في قائمة غيري بالطريقة المكتملة — سجل placeMarks/<الحساب>__<بصمة الرابط> مربوط بعدّاد placeMarkCounts/<البصمة> في الاتجاهين،: +١ فقط مع إنشاء السجل بالدفعة نفسها، و−١ فقط مع حذفه بها.
         bind ⇒ true: عُدّ الآن · false: سجلي قائم (المميِّز الواحد لا يُعدّ مرتين). unbind ⇒ true: نقص وحُذف سجلي · false: لا سجل لي أو لا عدّاد يُنقص. الحركة بـincrement أولًا، ثم مرة بقيمة صريحة إن رُفضت والعدّاد قائم (كما في «saved by»). */
      bind: async function(uid, hex, name, url, city){
        const rec = col('placeMarks').doc(uid + '__' + hex), ref = col('placeMarkCounts').doc(hex);
        const put = function(fill){ const b = db.batch(); b.set(rec, { uid: uid, at: firebase.firestore.FieldValue.serverTimestamp() }); fill(b); return b.commit(); };
        for (let round = 0; ; round++){
          try{ await put(function(b){ b.update(ref, { count: inc(1) }); }); return true; }
          catch(e){
            const got = await Promise.all([rec.get(), ref.get()]);
            if (got[0].exists) return false;
            if (got[1].exists){ const n = Number((got[1].data() || {}).count) || 0; try{ await put(function(b){ b.update(ref, { count: n + 1 }); }); return true; }catch(e1){ throw e; } }
          }
          const data = { name: name, url: url, count: 1 }; if (city && /^(\d{3,9}|i_[a-z0-9_]{2,30})$/.test(String(city))) data.city = String(city); /* المدينة عند الإنشاء وحده — للأكثر تمييزًا في مدينة */
          try{ await put(function(b){ b.set(ref, data); }); return true; }catch(e3){ if (round) throw e3; /* مميِّز آخر سبقني إلى إنشاء العدّاد: جولة ثانية واحدة بالتحديث */ }
        }
      },
      unbind: async function(uid, hex){
        const rec = col('placeMarks').doc(uid + '__' + hex), ref = col('placeMarkCounts').doc(hex);
        if (!(await rec.get()).exists) return false;
        const take = function(v){ const b = db.batch(); b.delete(rec); b.update(ref, { count: v }); return b.commit(); };
        if (await bossNow()){ const s0 = await ref.get(); if (!s0.exists || (Number((s0.data() || {}).count) || 0) <= 0){ await rec.delete(); return false; } } /* مالك التطبيق: القاعدة تقبل نقصه تحت الصفر — يُقرأ العدّاد قبل الكتابة */
        const soft = function(e){ return !!e && (e.code === 'permission-denied' || e.code === 'not-found'); };
        try{ await take(inc(-1)); return true; }
        catch(e){ if (!soft(e)) throw e;
          const snap = await ref.get(); const n = snap.exists ? (Number((snap.data() || {}).count) || 0) : 0;
          if (snap.exists && n > 0){ await take(n - 1); return true; }
          await rec.delete(); return false; } /* العدّاد غائب أو عند الصفر: السجل يُحذف وحده (القاعدة تقبله) */
      },
      countsOf: async function(hexes){ /* r155 (ق١٢-٣١-٨٣): العدد الراهن لكل مكان — مستند لكل بصمة؛ قراءة تفشل ترمي فلا يكتب صفر كاذب */ const out = {}; await Promise.all((hexes || []).filter(function(h){ return /^[a-f0-9]{16}$/.test(String(h)); }).map(function(h){ return col('placeMarkCounts').doc(h).get().then(function(d){ const x = d.exists ? (d.data() || {}) : {}; out[h] = Math.max(0, Number(x.count) || 0); }); })); return out; },
      top: async function(limit){ /* r121 (أ-٢٦): «الأكثر تمييزًا» للوحة مالك التطبيق — القاعدة تفتح القائمة له وحده (v3.19 ٩) */ const snap = await col('placeMarkCounts').orderBy('count', 'desc').limit(limit || 10).get(); const rows = []; snap.forEach(function(doc){ const x = doc.data(); if (x && x.count > 0) rows.push(x); }); return rows; },
      /* r122 (ق١٢-٠١-٤١ ١ · قواعد v3.20 ٥): «الأكثر تفضيلًا في المدينة» — عدّادات مدينة واحدة: مساواة على city بلا ترتيب في الاستعلام (لا فهرس جديد)، والترتيب بالعدد هنا. السقف ١٠٠ مستند: مدينة تجاوزته تعطي عيّنة لا القمة (حدّ معلن). القاعدة تفتح السرد لكل موقّع. */
      inCity: async function(cityId){
        const snap = await cityTop('placeMarkCounts', 'count', cityId); /* r122 (ق١٢-٠١-٥٩): أعلى ١٠٠ تفضيلًا */
        const rows = []; snap.forEach(function(doc){ const d = doc.data(); if (d && d.count > 0 && d.url) rows.push({ name: String(d.name || ''), url: String(d.url), count: d.count }); });
        rows.sort(function(a, b){ return (b.count - a.count) || a.name.localeCompare(b.name); }); return rows;
      },
      mineSet: async function(uid){ /* سجلاتي — بصمات ما ميّزتُه (استعلام واحد؛ للمطابقة الأسبوعية بالمفكرة) */ const snap = await col('placeMarks').where('uid', '==', uid).get(); const have = {}; snap.docs.forEach(function(d){ const hex = String(d.id).split('__')[1] || ''; if (d.id === uid + '__' + hex && /^[a-f0-9]{16}$/.test(hex)) have[hex] = 1; }); return have; },
      removeMine: async function(uid){ /* حذف الحساب وكنس بقاياه (أ-٣١): كل سجل يخرج بعدّاده من بابه؛ يعيد عدد ما بقي */
        let snap = null; try{ snap = await col('placeMarks').where('uid', '==', uid).get(); }catch(e){ if (e && e.code === 'permission-denied') return 0; /* قواعد v3.19 لم تُنشر بعد: لا قاعدة للمجموعة فلا سجل لي فيها — لا يُعدّ فشلًا في حذف الحساب (المراجعة المستقلة ٢). بعد النشر استعلامي عن سجلاتي مقبول دائمًا */ throw e; } let left = 0;
        for (const d of snap.docs){ const hex = String(d.id).split('__')[1] || ''; if (d.id !== uid + '__' + hex || !/^[a-f0-9]{16}$/.test(hex)){ left++; continue; } try{ await mpData.placeMarks.unbind(uid, hex); }catch(_){ left++; } }
        return left;
      }
    },
    mirrors: { /* الدفعة ٢ (ص-٧): مطابقة مرايا مستندي بسجلاتي — للموقوف الذي سحب ولم يستطع كتابة مرآته. قراءة بالمعرّف لكل مدخل؛ سجل المتابعة الغائب يُرفض (قاعدته تقرأ بياناته) فالرفض على معرّفي = غائب. */
      gone: async function(uid, ul){ /* قراءة بالمعرّف لكل مدخل مفكرة وحفظ (الغائب يُقرأ «غير موجود» لصاحب بادئته) · والمتابعات باستعلام واحد يثبته شرط القاعدة (سجلها الغائب لا يُقرأ بمعرّفه، ورفض القراءة لا يثبت الغياب). أي خطأ يُرمى: لا يُسقط مدخل لم يثبت غياب سجله. */
        const out = { lists: [], trips: [], follows: [] }; const ex = async function(c, id){ return (await col(c).doc(id).get()).exists; };
        const lids = Object.keys((ul && ul.listBookmarkIds) || {}).filter(function(id){ return ul.listBookmarkIds[id]; }), tids = Object.keys((ul && ul.tripSaveIds) || {}).filter(function(id){ return ul.tripSaveIds[id]; }), fol = (ul && Array.isArray(ul.following)) ? ul.following : [];
        const got = await Promise.all([Promise.all(lids.map(function(id){ return ex('listBookmarks', uid + '__' + id); })), Promise.all(tids.map(function(id){ return ex('tripSaves', uid + '__' + id); })),
          fol.length ? col('follows').where('followerUid', '==', uid).get({ source: 'server' }).then(function(q){ const have = {}; q.forEach(function(d){ const c = String(((d.data() || {}).curatorUid) || ''); if (d.id === uid + '_' + c) have[c] = true; }); return have; }) : Promise.resolve({})]);
        lids.forEach(function(id, i){ if (!got[0][i]) out.lists.push(id); }); tids.forEach(function(id, i){ if (!got[1][i]) out.trips.push(id); }); fol.forEach(function(c){ if (!got[2][c]) out.follows.push(c); });
        out.checked = lids.length + tids.length + fol.length; return out;
      },
      drop: function(uid, gone){ const m = {}; if (gone.lists.length){ m.listBookmarkIds = {}; gone.lists.forEach(function(id){ m.listBookmarkIds[id] = del(); }); } if (gone.trips.length){ m.tripSaveIds = {}; gone.trips.forEach(function(id){ m.tripSaveIds[id] = del(); }); }
        if (gone.follows.length) m.following = firebase.firestore.FieldValue.arrayRemove.apply(null, gone.follows); return col('userLists').doc(uid).set(m, { merge: true }); }
    },
    userLists: {
      remove: function(uid){ return col('userLists').doc(uid).delete(); },
      merge: function(uid, data){ return col('userLists').doc(uid).set(data, { merge: true }); },
      /* و-١: قراءة الهوية من الخادم حصرًا — حين تتعثّر القناة ترفض (unavailable) بدل أن تعود بمستند فارغ من الذاكرة (firestore_client.ts ٧٥٧–٧٩٤)، فلا يظهر المستخدم القائم كأنه جديد (نافذة الاسم · الدليل) */
      getServer: function(uid){ return col('userLists').doc(uid).get({ source: 'server' }); },
      // خ٢: فهرس المدن التي فيها عناوين خاصة — قراءة واحدة بدل مسح المدن كلها
      addPrivateCity: function(uid, cityId){ return col('userLists').doc(uid).set({ privateCities: firebase.firestore.FieldValue.arrayUnion(cityId) }, { merge: true }); }
    },
    users: {
      all: async function(){ const snap = await col('users').get(); const rows = []; snap.forEach(function(d){ rows.push({ uid: d.id, ...d.data() }); }); return rows; }, // ر٧٢-أ-١ب (المالك)
      remove: function(uid){ return col('users').doc(uid).delete(); }, // ر٥٩
      flag: function(uid, field){
        const d = {}; d[field] = true;
        return col('users').doc(uid).set(d, { merge: true });
      },
      merge: function(uid, data){ return col('users').doc(uid).set(data, { merge: true }); },
      get: function(uid){ return col('users').doc(uid).get(); } /* ر٧٣-أب (٢) */
    },
    lists: {
      // v1.40 · ق٣-٠٧: favoriteCount مجمّد بالقواعد ٣٫٨ — لا كاتب له بالكود
      // عدّاد مشاهدات القائمة (ق٠١-١٩ — فُتح بـ٣٫٨): زائر يفتح قائمة شخص
      bumpView: function(ownerUid, cityId){
        if (selfUid() === ownerUid) return Promise.resolve(false); /* الدفعة ٢ (ك-١١): صاحبها لا يُعدّ — القاعدة ترفضه، فلا يُرسل */
        return col('userCityLists').doc(ownerUid + '_' + cityId).update({ viewCount: inc(1) }).catch(function(){}); /* update: لا يُنشئ مستندًا غائبًا (القاعدة تقبل إنشاء مالك التطبيق — شقيق الملف الشبح) */
      },
      openToMe: function(listId){ /* r122 (ق١٢-٠١-٦١): هل قائمة غيري ما زالت مفتوحة لي؟ قراءة مستندها بمعرّفه — القاعدة تقبلها للعامة والمشارَكة معي وترفضها لغيرهما (الرفض = لا). خطأ آخر يُرمى: لا يُحكم بلا دليل */
        return col('userCityLists').doc(String(listId)).get().then(function(d){ if (!d.exists) return false; const x = d.data() || {}; return x.public === true || (Array.isArray(x.sharedWith) && x.sharedWith.indexOf(selfUid()) >= 0); }, function(e){ if (e && e.code === 'permission-denied') return false; throw e; });
      }
    },
    listDerived: listDerived, // r72m: مُصدَّرة للمحاكاة
    ownerForget: function(){ ownerProbe = null; }, /* تبدّل الحساب: سؤال «أأنا المالك؟» يُعاد */
    fieldInc: function(n){ return inc(n); }, /* ر٧٣-أب (٢) */
    fieldDelete: function(){ return firebase.firestore.FieldValue.delete(); }, // ر٧٢-أ-١ح: حذف حقل عبر الطبقة (تنظيف الآثار)
    profiles: {
      curators: async function(limit){ // ر٧٢-أ-١: الدليل — الملفات العامة الموثَّقة (verified يكتبه المالك حصرًا — M4.12)
        const snap = await col('communityProfiles').where('verified', '==', true).limit(limit || 200).get();
        const rows = []; snap.forEach(function(d){ rows.push(saneProfile({ uid: d.id, ...d.data() })); }); await saneNames(rows.map(function(r){ return { uid: r.uid, obj: r }; })); return rows; /* r118-و */
      },
      get: async function(uid){ const d = await col('communityProfiles').doc(uid).get(); if (!d.exists) return null; const r = saneProfile({ uid: uid, ...d.data() }); await saneNames([{ uid: uid, obj: r }]); return r; }, /* r118-و */ // ر٦٥: قراءة ملف واحد (صيد طبقة الشاشة)
      merge: function(uid, data){ return col('communityProfiles').doc(uid).set(data, { merge: true }); },
      touch: function(uid){ return col('communityProfiles').doc(uid).update({ updatedAt: Date.now() }); }, /* r152: ختم «آخر تحديث» وحده — update لا set: ملف غير موجود لا يُنشأ */
      remove: function(uid){ return col('communityProfiles').doc(uid).delete(); }
    },
    // ر٥٩ — الحذف التسلسلي: متابعاتي (القراءة بشرط حقل المتابع — استعلام قابل للإثبات)
    follows: {
      set: async function(followerUid, curatorUid, on, o){ /* الدفعة ٢ (قواعد v3.17 ١١ · ق٣-١): من الباب الواحد — المتابعة معدودة دائمًا: القاعدة تقبلها فقط لمن له محتوى عام أو موثَّق، والصفة تُقرأ من ملفه نفسه عند الرفض (كانت تُؤخذ من قائمة المنتقين المحمَّلة: من ليس فيها تُسجَّل متابعته بلا عدّ ولو كان ملفه عامًّا). يعيد { state, counter }: counter ⇒ العدّاد تحرّك الآن. */
        const s0 = flSpec(followerUid, curatorUid, !!(o && o.noMirror)); const state = on ? await boundOn(s0) : await boundOff(s0);
        return { state: state, counter: state === 'counted' || state === 'uncounted' };
      },
      followersOf: async function(curatorUid, limit){ const snap = await col('follows').where('curatorUid', '==', curatorUid).limit(limit || 50).get(); const ids = []; snap.forEach(function(d){ ids.push(d.data().followerUid); }); return ids; }, // للمنتقي عن نفسه (القواعد: الطرفان)
      mineSet: async function(uid){ /* r120 (ق١١-١٥-٠٤): من أتابعهم فعلًا — بسجلاتي، باستعلام واحد من الخادم (كما في مطابقة المرايا) */ const q = await col('follows').where('followerUid', '==', uid).get({ source: 'server' }); const have = {}; q.forEach(function(d){ const c = String(((d.data() || {}).curatorUid) || ''); if (d.id === uid + '_' + c) have[c] = true; }); return have; },
      releaseMine: async function(uid){ /* الدفعة ٢: حذف الحساب — كل متابعة تُطلق من الباب (−١ على عدّاد المتابَع، أو السجل وحده حين لا عدّاد يُنقص). كان يحذف السجلات وحدها: القاعدة v3.17 ترفضه والعدّاد فوق الصفر، فيبقى الحساب المحذوف معدودًا. يعيد عدد ما بقي مرفوضًا. */
        const snap = await col('follows').where('followerUid', '==', uid).get(); const ids = []; let left = 0;
        const stray = []; snap.forEach(function(d){ const c = String(((d.data() || {}).curatorUid) || ''); if (c && d.id === uid + '_' + c) ids.push(c); else stray.push(d.id); });
        for (const c of ids){ try{ await boundOff(flSpec(uid, c, true)); }catch(_){ left++; } }
        for (const id of stray){ try{ await col('follows').doc(id).delete(); }catch(_){ left++; } } /* سجل بمعرّف خارج الصيغة (قبل v3.17): لا عدّاد يُعرف له — يُحذف وحده إن قبلته القاعدة */
        return left;
      }
    },
    // ٢/أ (٢٦ أغسطس): المصادقة عبر النواة — لا نداء مصادقة مباشرًا خارجها (الحارس يعدّها بسقف صفر)
    cityNotes: { // r72p (M4.25 ٦): رأي المنتقي بالمدينة
      get: async function(uid, cityId){ const d = await col('curatorCityNotes').doc(uid + '__' + cityId).get(); return d.exists ? d.data() : null; },
      save: function(uid, cityId, data){ return col('curatorCityNotes').doc(uid + '__' + cityId).set(Object.assign({ uid: uid, cityId: cityId, updatedAt: Date.now() }, data)); },
      removeMine: async function(uid){ /* الدفعة ٢ (بقايا حذف الحساب): رأيي في المدن كان يبقى مقروءًا لكل مسجَّل بعد حذف حسابي */
        const snap = await col('curatorCityNotes').where('uid', '==', uid).get(); const ids = []; snap.forEach(function(d){ if (String(d.id).split('__')[0] === uid) ids.push(d.id); });
        for (let i = 0; i < ids.length; i += 15){ const b = db.batch(); ids.slice(i, i + 15).forEach(function(id){ b.delete(col('curatorCityNotes').doc(id)); }); await b.commit(); }
        return ids.length;
      }
    },
    requests: { // r72p (M4.25 ٧): طلب الصيرورة
      mine: async function(uid){ const d = await col('curatorRequests').doc(uid).get(); return d.exists ? d.data() : null; },
      create: function(uid, text){ return col('curatorRequests').doc(uid).set({ uid: uid, text: text, at: Date.now(), status: 'pending' }); },
      all: async function(){ const snap = await col('curatorRequests').get(); const rows = []; snap.forEach(function(d){ rows.push({ id: d.id, ...d.data() }); }); return rows; },
      setStatus: function(uid, status){ return col('curatorRequests').doc(uid).update({ status: status }); },
      removeMine: function(uid){ return col('curatorRequests').doc(uid).delete(); }, // r72t (M4.26 ٢)
      again: function(uid, text){ return col('curatorRequests').doc(uid).update({ status: 'pending', text: text, at: Date.now() }); } /* r118-ط (ص-١٠ · قواعد v3.17 ١٣): المرفوض يعيد طلبه بعد أسبوع بتعديل مستنده */
    },
    faults: { /* r121 (ب-١٦ · ب-١٧ · قواعد v3.19 ١١): بلاغ العطل المولَّد من حساب صاحبه — المعرّف {uid}__{اليوم}__{1..5}، ووقته وقت الخادم، ولا تعديل */
      mine: async function(uid){ const snap = await col('faultReports').where('by', '==', uid).get(); const rows = []; snap.forEach(function(d){ rows.push(Object.assign({ id: d.id }, d.data())); }); return rows; },
      create: function(uid, day, n, rec){ return col('faultReports').doc(uid + '__' + day + '__' + n).set(Object.assign({}, rec, { by: uid, at: tsNow() })); },
      all: async function(max){ const snap = await col('faultReports').orderBy('at', 'desc').limit(max || 200).get(); const rows = []; snap.forEach(function(d){ rows.push(Object.assign({ id: d.id }, d.data())); }); return rows; }, /* لمالك التطبيق — ترتيب بحقل واحد، بلا فهرس مركّب */
      remove: function(id){ return col('faultReports').doc(id).delete(); },
      removeMine: async function(uid){ const rows = await mpData.faults.mine(uid); for (let i = 0; i < rows.length; i += 15){ const b = db.batch(); rows.slice(i, i + 15).forEach(function(r){ b.delete(col('faultReports').doc(r.id)); }); await b.commit(); } return rows.length; } /* حذف الحساب يحذف بلاغاته */
    },
    reports: { // r72p (M4.25 ٧): البلاغات
      create: function(by, kind, docKey, reason){ const rec = { by: by, kind: kind, reason: reason || '', at: Date.now() }; if (kind !== 'app') rec.docKey = docKey; return col('reports').doc('r_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)).set(rec); }, // r72t: app بلا docKey
      all: async function(){ const snap = await col('reports').get(); const rows = []; snap.forEach(function(d){ rows.push({ id: d.id, ...d.data() }); }); return rows; },
      remove: function(id){ return col('reports').doc(id).delete(); },
      removeMine: async function(uid){ /* r72t (M4.26 ٢) · الدفعة ٢ (قواعد v3.17 ١٢ — القراءة لصاحب البلاغ: الاستعلام كان مرفوضًا فتبقى بلاغاتي كلها): دفعات ١٥ (القاعدة تقرأ لكل حذف) */
        const snap = await col('reports').where('by', '==', uid).get(); const ids = []; snap.forEach(function(d){ ids.push(d.id); });
        for (let i = 0; i < ids.length; i += 15){ const b = db.batch(); ids.slice(i, i + 15).forEach(function(id){ b.delete(col('reports').doc(id)); }); await b.commit(); }
        return ids.length;
      }
    },
    auth: {
      sendVerification: function(){ try{ auth.languageCode = (typeof helpLang !== 'undefined' && helpLang === 'ar') ? 'ar' : 'en'; }catch(_){} /* r123: الرسالة بلغة الواجهة — الضبط لا يمنع الإرسال */ return auth.currentUser ? auth.currentUser.sendEmailVerification() : Promise.reject(new Error('no user')); }, // r72p (١٠)
      signIn: function(email, pass){ return auth.signInWithEmailAndPassword(email, pass); },
      /* r122 (ق١١-٢٦-٢٨ · ق١٢-٠١-٧٩): الدخول باسم المستخدم — الاسم وكلمة المرور إلى عامل الدخول، فيتحقق ويعيد رمز دخول؛ بريد الحساب لا يصل إلى الهاتف. الخطأ يحمل code من أربعة: name/credentials · name/locked · name/rate · name/unavailable (كل ما عداها: العامل لا يُبلَغ، ردّ بلا رمز، رمز لم يُقبل) */
      signInByName: async function(name, pass){ const fail = function(kind){ const x = new Error('name sign-in · ' + kind); x.code = 'name/' + kind; return x; };
        let res = null, j = null; const ac = (typeof AbortController === 'function') ? new AbortController() : null; const tm = setTimeout(function(){ try{ if (ac) ac.abort(); }catch(_){} }, 15000);
        try{ res = await fetch(MP_SIGNIN_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ u: name, p: pass }), signal: ac ? ac.signal : undefined }); try{ j = await res.json(); }catch(_){ j = null; } }catch(e){ throw fail('unavailable'); } finally { clearTimeout(tm); }
        if (res && res.ok && j && typeof j.token === 'string' && j.token){ try{ return await auth.signInWithCustomToken(j.token); }catch(e){ try{ mpSwallow(e, 'name sign-in token'); }catch(_){} throw fail('unavailable'); } }
        const k = (j && j.error) || ''; throw fail(k === 'credentials' || k === 'locked' || k === 'rate' ? k : 'unavailable'); },
      signUp: function(email, pass){ return auth.createUserWithEmailAndPassword(email, pass); },
      sendReset: function(email){ try{ auth.languageCode = (typeof helpLang !== 'undefined' && helpLang === 'ar') ? 'ar' : 'en'; }catch(_){} /* r123: الرسالة بلغة الواجهة */ return auth.sendPasswordResetEmail(email); },
      signOut: function(){ return auth.signOut(); },
      refreshToken: function(){ return auth.currentUser ? auth.currentUser.getIdToken(true) : Promise.reject(new Error('no user')); }, /* r121 (ب-١١): Self-check — الجلسة تتجدّد؟ */
      deleteSelf: function(){ return auth.currentUser.delete(); }, // ر٥٩ — خاتمة التتالي (بعد إعادة التوثيق)
      onChange: function(cb){ return auth.onAuthStateChanged(cb); },
      // تأكيد الهوية بكلمة السر (المسار الأول) — المسار الثاني (المزوّد) يُضاف بـ٢/و
      reauthWithPassword: function(pass){
        const u = auth.currentUser;
        if (!u || !u.email) return Promise.reject(new Error('no-user'));
        const cred = firebase.auth.EmailAuthProvider.credential(u.email, pass);
        return u.reauthenticateWithCredential(cred);
      },
      updatePassword: function(pass){ const u = auth.currentUser; if (!u) return Promise.reject(new Error('no-user')); return u.updatePassword(pass); } /* r121 (ب-٧): بعد تأكيد الهوية بكلمة السر الحالية */
    },
    // v3.6 (القرار ٣-ب): المجموعة الخاصة — قراءتها وكتابتها لصاحبها وحده
    privatePlaces: {
      get: async function(uid, cityId){
        const d = await col('userPrivatePlaces').doc(uid + '_' + cityId).get();
        return d.exists ? (d.data().categories || {}) : {};
      },
      save: function(uid, cityId, categories){
        return col('userPrivatePlaces').doc(uid + '_' + cityId).set({ categories: categories, updatedAt: Date.now() }, { merge: true });
      },
      // خ٢: استبدال تصنيف كاملًا (لحذف عنوان) — الكتابة بمسار منقوط تستبدل المصفوفة لا تدمجها
      setCategory: function(uid, cityId, catId, entry){ /* r118-أ (خ-٣ — مقيس على المحرّك ١٢ نوفمبر: IS WIPED): كانت تكتب categories: {} بالدمج ثم تحدّث — والخريطة الفارغة في الدمج تستبدل الحقل كله، فتُمسح بقية التصنيفات الخاصة للمدينة.
           الآن كتابة واحدة بالدمج تحمل التصنيف المعنيّ وحده: مفتاحا مدخله (active · places) قيمتان ورقيتان فتُستبدلان، والمصفوفة تُستبدل ولا تُدمج — وما سواه لا يُمسّ. */
        const c = {}; c[catId] = { active: !(entry && entry.active === false), places: (entry && Array.isArray(entry.places)) ? entry.places : [] };
        return col('userPrivatePlaces').doc(uid + '_' + cityId).set({ categories: c, updatedAt: Date.now() }, { merge: true });
      },
      // خ٥/r18: حذف المستند الخاص لمدينة عند حذفها نهائيًا
      remove: function(uid, cityId){
        return col('userPrivatePlaces').doc(uid + '_' + cityId).delete();
      }
    },
    nicknames: { // خ٥/م٢-ب (هجرة انتهازية — التصور المعتمد): قراءة اسم مستعار للمشاركة بالاسم
      get: function(key){ return col('nicknames').doc(key).get(); },
      set: function(key, data){ return col('nicknames').doc(key).set(data); }, /* ر٧٣-أب (٢) */
      remove: function(key){ return col('nicknames').doc(key).delete(); }, // ر٥٩ (نشرة التنظيف: حذف ذاتي بحقل الهوية)
      keysOf: async function(uid){ const snap = await col('nicknames').where('uid', '==', uid).get(); const out = []; snap.forEach(function(d){ out.push(d.id); }); return out; }, /* r120 (ق١١-١٧-١٠ · قواعد v3.18 ١٢): المالك — حجوز حساب محذوف (السرد له وحده) */
      /* r121 (ب-٤ · ق١١-٢٧-٢١ · قواعد v3.19 ٨): الاسم القديم يُحجز ٣٠ يومًا لصاحبه بدل حذفه — heldAt = ساعة الخادم. المحجوز كغير الموجود لكل من يبحث عن حساب باسمه (isHeld عند المشاركة والمجموعات والبحث)؛ ولا يأخذه غير صاحبه قبل انتهاء حجزه (free). */
      HOLD_MS: 2592000000,
      isHeld: function(x){ return !!x && typeof x === 'object' && ('heldAt' in x); },
      holdOver: function(x){ const t = x && x.heldAt; const ms = !t ? 0 : (typeof t.toMillis === 'function' ? t.toMillis() : (typeof t === 'number' ? t : 0)); return ms > 0 && ms + 2592000000 < Date.now(); }, /* وقت لا يُقرأ (طابع خادم لم يصل بعد) = حجز لم ينتهِ */
      free: function(x, uid){ return !x || (!!uid && x.uid === uid) || (('heldAt' in x) && mpData.nicknames.holdOver(x)); }, /* متاح لي: غير موجود · لي (ومنه اسمي المحجوز — أعود إليه) · حجز لغيري انتهى */
      /* r120 (ق١١-١٤-٢٧): حجز الجديد وتحرير القديم وكتابة الاسم في مستند الحساب — طلب واحد: تنجح كلها معًا أو تفشل معًا، فلا حجز يتيم ولا اسم بلا حجزه.
         r121: opt.holdName (الاسم كما هو مكتوب في مستند القديم) ⇒ القديم يُحجز ولا يُحذف، ومؤشّره heldNick في مستند الحساب (يقرؤه صاحبه وحده)؛ opt.oldHeld ⇒ القديم محجوز لي أصلًا فيبقى؛ opt.dropHeld ⇒ الحجز الأسبق (opt.held) يُحذف — حجز واحد لكل حساب في الكود.
         طلب الحجز إن رُفض (المراجعة المستقلة ٢ · ٣ · ٤ — قيس: إعادة عمياء بالحذف كانت تمحو اسمًا حُجز لتوّه): يُعاد أولًا بلا حذف الأسبق؛ فإن رُفض قُرئ القديم ليُعرف لماذا —
         محجوز لي أصلًا (ضغطتان · جهاز آخر) يبقى كما هو · زال أو صار لغيري لا يُمسّ · فعّال لي ما زال ⇒ القواعد المنشورة لا تعرف الحجز: يُحذف كما كان قبل r121. وكل مسار غير الحجز يترك سطرًا في السجل.
         يعيد مؤشّر الحجز بعد الطلب (أو null إن لم يتغيّر). */
      swap: async function(newKey, data, oldKey, opt){ const o = opt || {}; const nk = col('nicknames'); const moving = !!(oldKey && oldKey !== newKey); const refused = function(e){ return !!e && e.code === 'permission-denied'; }; const note = function(m){ try{ logTiming('NICK · ' + m); }catch(_){} };
        const put = function(mode, drop){ /* mode: hold (القديم يُحجز) · keep (محجوز أصلًا — يبقى) · none (لا شيء لي فيه) · del (يُحذف) */ const b = db.batch(); b.set(nk.doc(newKey), data);
          if (moving && mode === 'hold') b.set(nk.doc(oldKey), { uid: data.uid, nickname: o.holdName, heldAt: firebase.firestore.FieldValue.serverTimestamp() }); else if (moving && mode === 'del') b.delete(nk.doc(oldKey));
          if (drop) b.delete(nk.doc(o.held));
          const acc = { nickname: data.nickname }; let ptr = null; if (moving && (mode === 'hold' || mode === 'keep')) ptr = oldKey; else if (o.held && o.held === newKey) ptr = ''; /* عدتُ إلى اسمي المحجوز بلا حجز جديد: لا محجوز لي */ if (ptr !== null) acc.heldNick = ptr;
          b.set(col('userLists').doc(data.uid), acc, { merge: true }); return b.commit().then(function(){ return ptr; }); };
        const drop = !!(o.dropHeld && o.held && o.held !== newKey && o.held !== oldKey);
        if (moving && o.oldHeld){ /* الاسم الذي أتركه محجوز لي أصلًا (حُجز من جهاز آخر): يبقى بوقته ويصير هو المؤشَّر إليه — لا يُحجز ثانية (القاعدة ترفض) ولا يُحذف */ try{ return await put('keep', drop); }catch(e){ if (!(drop && refused(e))) throw e; note('hold kept — the older held name could not be removed'); return put('keep', false); } }
        if (!(moving && o.holdName)) return put('del', false);
        try{ return await put('hold', drop); }catch(e){ if (!refused(e)) throw e; }
        if (drop){ try{ const p = await put('hold', false); note('hold kept — the older held name could not be removed'); return p; }catch(e){ if (!refused(e)) throw e; } }
        const od = await nk.doc(oldKey).get(); const ox = od.exists ? (od.data() || {}) : null;
        if (ox && ox.uid === data.uid && ('heldAt' in ox)){ note('the name left is already held — kept'); return put('keep', false); }
        if (!ox || ox.uid !== data.uid){ note('the name left is gone or not mine — not touched'); return put('none', false); }
        note('hold refused by the rules — the name left is deleted as before'); return put('del', false); },
      /* r118-و (ق١١-١٢-٠٧): سجل اسمي قائم وصحيح — القارئ عند غيري لا يعرض اسمًا بلا سجل لصاحبه، فحساب قديم نقص سجله يظهر «user» حتى يُكمَّل. يُنادى عند الدخول وعند إعادة حفظ الاسم نفسه.
         يعيد: ok (قائم لي) · created (كان غائبًا) · fixed (لي بحقل ناقص) · conflict (لغيري — لا يُمسّ؛ صاحب الحساب يختار اسمًا آخر) · held (محجوز لي — لا يُمسّ) · unheld (r121: محجوز لي والحساب يحمله — رُفع الحجز عند الدخول). */
      ensure: async function(uid, nickname, opt){ const name = String(nickname || '').trim(); if (!uid || !name) return 'none'; const key = name.toLowerCase(); const d = await col('nicknames').doc(key).get(); if (!d.exists){ await col('nicknames').doc(key).set({ uid: uid, nickname: name }); delete nickSeen[key]; return 'created'; } const x = d.data() || {}; if (x.uid !== uid) return 'conflict'; if ('heldAt' in x){ if (!(opt && opt.fresh)) return 'held'; /* r121 (ب-٤): إكمال السجل لا يمسّ اسمًا محجوزًا — كتابته تُسقط الحجز. إلا عند الدخول (المراجعة المستقلة ١ — قيس): الاسم قُرئ لتوّه من مستند الحساب على الخادم وسجله محجوز لي ⇒ حال متناقضة (جهاز قديم أعاد كتابة الاسم) كانت تُبقي الحساب بلا اسم عند غيره للأبد؛ الاسم الذي يحمله الحساب لا يكون محجوزًا، فيُرفع الحجز */ const b = db.batch(); b.set(col('nicknames').doc(key), { uid: uid, nickname: name }); if (opt.held === key) b.set(col('userLists').doc(uid), { heldNick: '' }, { merge: true }); await b.commit(); delete nickSeen[key]; return 'unheld'; } if (x.nickname !== name){ await col('nicknames').doc(key).set({ uid: uid, nickname: name }); return 'fixed'; } return 'ok'; }
    },
    events: { /* r126 (ق١٢-١٧-١٤ · قواعد v3.21): فعاليات المنتقي كيان مستقل بمخزنه — curatorEvents/{uid}_{cityId}: { ownerId, cityId, events, updatedAt }. عامة للقراءة، يكتبها صاحبها المنتقي وحده. لا علاقة لها بقائمة الأماكن: لا رؤية تُنسخ، ولا تُحذف بحذف القائمة — تُحذف مع المدينة نفسها أو الحساب */
      id: function(uid, cityId){ return uid + '_' + cityId; },
      _read: function(uid, cityId, c){ const list = (c && Array.isArray(c.events)) ? c.events : []; const mine = (typeof currentUser !== 'undefined' && currentUser && currentUser.uid === uid); if (mine) return list; const par = { ownerId: uid, cityId: cityId }; return sanePlaces(list).filter(function(p){ return !(typeof tkOthersHide === 'function' && tkOthersHide(par, p)); }); /* ما وسمه الفرز لا يراه غير صاحبه — كالأماكن */ },
      get: async function(uid, cityId){ const d = await col('curatorEvents').doc(mpData.events.id(uid, cityId)).get(); if (!d.exists) return []; return mpData.events._read(uid, cityId, d.data() || {}); },
      raw: async function(uid, cityId){ /* القائمة كما هي في الخادم بلا تنقية — لمن يعيد كتابتها (مالك التطبيق يحذف فعالية) */ const d = await col('curatorEvents').doc(mpData.events.id(uid, cityId)).get(); if (!d.exists) return null; const c = d.data() || {}; return Array.isArray(c.events) ? c.events : []; },
      allOf: async function(uid){ /* كل فعاليات المنتقي في كل مدنه باستعلام واحد على صاحبها */ const snap = await col('curatorEvents').where('ownerId', '==', uid).get(); const out = []; snap.forEach(function(d){ const c = d.data() || {}; if (typeof c.cityId !== 'string' || !c.cityId) return; out.push({ cityId: c.cityId, events: mpData.events._read(uid, c.cityId, c) }); }); return out; },
      save: async function(uid, cityId, events){ return col('curatorEvents').doc(mpData.events.id(uid, cityId)).set({ ownerId: uid, cityId: cityId, events: (events || []).filter(function(p){ return p && (p.name || p.url); }), updatedAt: Date.now() }); },
      remove: async function(uid, cityId){ /* حذف مستند غائب ترفضه القاعدة (تقرأ بياناته) — يُقرأ أولًا */ const ref = col('curatorEvents').doc(mpData.events.id(uid, cityId)); const d = await ref.get(); if (!d.exists) return false; await ref.delete(); return true; },
      removeAll: async function(uid){ const snap = await col('curatorEvents').where('ownerId', '==', uid).get(); const ids = []; snap.forEach(function(d){ ids.push(d.id); }); for (const id of ids) await col('curatorEvents').doc(id).delete(); return ids.length; }
    },
    cityLists: { // r72t (M4.26 · أ-١٤): التقسيم — الأم فهرسًا + مستند لكل تصنيف؛ الطبقة تعيد الشكل القديم (categories) لكل الواجهات · انتقالي: مستند قديم بلا splitV يُقرأ كما هو
      _compose: async function(parent, id){ // الأم (+ الفرعية إن كانت مقسَّمة) → مستند بالشكل القديم — r72u: الاستعلام يثبت شرط القراءة (قاعدة Firestore: لا استعلام على قوائم الآخرين بلا قيد public/sharedWith)
        if (!parent) return null; LOADER_KEYS.forEach(function(k){ delete parent[k]; }); /* r120 (ق١١-١٥-٠٩ — قيس): حقول المحمِّل الداخلية تُحسب من هذه القراءة وحدها — ما كُتب منها في مستند قديمًا لا يُصدَّق */ if (parent.cityId && parent.cityName) rememberCity(parent.cityId, parent.cityName, parent.country); if (parent.splitV !== 1){ if (parent.categories){ mpData.cityLists._legacyHide(parent); mpFixAreaPlaces(parent.categories); } return parent; } // ب-٦
        const me = currentUser && currentUser.uid; let q = col('userCityListCats').where('ownerId', '==', parent.ownerId).where('cityId', '==', parent.cityId);
        if (parent.ownerId !== me && !isOwner){ if (parent.public === true) q = q.where('public', '==', true); else if (me && (parent.sharedWith || []).indexOf(me) >= 0) q = q.where('sharedWith', 'array-contains', me); else return Object.assign({}, parent, { categories: {} }); }
        logTiming('[DATA] compose ' + parent.cityId + ' · cats query…'); const snap = await q.get(); logTiming('[DATA] compose ' + parent.cityId + ' · ' + snap.size + ' cats'); /* هـ-٨ */
        const cats = {}; const visStale = []; const pPub = parent.public === true, pShared = mpData.cityLists._sharedKey(parent.sharedWith);
        snap.forEach(function(d){ const c = d.data(); if (!c || typeof c.catId !== 'string') return; cats[c.catId] = { active: c.active !== false, places: parent.ownerId === me ? (c.places || []) : sanePlaces(c.places).filter(function(q){ return !tkOthersHide(parent, q); }) /* r118-و · r120 (ق١١-٢٤-١٥ · ق١١-٢٤-١٨): المحجوب — بقرار المالك أو بوسم الفرز — لا يظهر لغير صاحبه */ }; if (parent.ownerId === me && ((c.public === true) !== pPub || mpData.cityLists._sharedKey(c.sharedWith) !== pShared)) visStale.push(d.id); }); /* r104 (ق١١-٠٦-٠١): للمالك — التصنيفات التي يخالف علمها الأم تُعاد للمُحمِّل ليصلحها */
        const out = Object.assign({}, parent, { categories: mpFixAreaPlaces(cats) }); // ب-٦
        if (visStale.length) out._visStale = visStale;
        if (!snap.size && Array.isArray(parent.index) && parent.index.length) out._unreadable = true; /* r104: الأم تقول إن فيها أماكن والاستعلام عاد صفرًا — التصنيفات غير مقروءة لهذا الحساب (لا «لا أماكن») */
        if (parent.ownerId !== me) mpVisLine(parent.cityId, parent, 'viewer · ' + snap.size + '/' + mpData.cityLists._indexCats(parent) + ' cats' + (out._unreadable ? ' · UNREADABLE' : (snap.size < mpData.cityLists._indexCats(parent) ? ' · PARTIAL' : ''))); /* r105-ج */
        else if (visStale.length) mpVisLine(parent.cityId, parent, 'owner · ' + visStale.length + '/' + snap.size + ' cats out of step');
        return out;
      },
      _indexCats: function(parent){ const seen = {}; (parent && Array.isArray(parent.index) ? parent.index : []).forEach(function(e){ if (e && e.catId) seen[e.catId] = 1; }); return Object.keys(seen).length; }, /* r105-ج: عدد التصنيفات التي يذكرها الفهرس */
      composeRow: function(row){ /* r105-ب (قياس): صف الفهرس (من publicByOwner/getIndex) يحمل الأم كاملة — التركيب منه يوفّر قراءة الأم الثانية عند فتح المدينة */ if (!row || row.splitV !== 1 || !row.ownerId || !row.cityId) return null; const parent = Object.assign({}, row); delete parent.categories; delete parent._indexOnly; return mpData.cityLists._compose(parent, row.ownerId + '_' + row.cityId); },
      _indexOf: function(categories){ const ix = []; Object.keys(categories || {}).forEach(function(k){ (((categories[k] || {}).places) || []).forEach(function(p){ if (!p || !(p.name || p.url)) return; const o = { id: p.id || '', name: p.name || '', catId: k }; if (p.topPlace === true) o.top = true; if (p.topAt || p.updatedAt) o.at = p.topAt || p.updatedAt; if (p.updatedAt) o.up = p.updatedAt; /* خ-٦: ختم التعديل وحده — Latest يقرؤه من الفهرس (قرار r73y: المعدَّل لا Top) */ if (p.hold === 'guidelines') o.h = 1; /* r120 (ق١١-٢٤-١٨): وسم الفرز يصل قارئ الفهرس مع الفهرس نفسه — بلا قراءة زائدة */ ix.push(o); }); }); return ix; },
      _legacyHide: function(parent){ /* r120 (ق١١-٢٤-١٨): مستند قديم غير مقسَّم يحمل أماكنه في الأم — الحجب نفسه لغير صاحبه، في القراءة المركَّبة وقراءة الفهرس */ if (parent && parent.categories && !(currentUser && parent.ownerId === currentUser.uid)) Object.keys(parent.categories).forEach(function(k){ const c = parent.categories[k]; if (c && Array.isArray(c.places)) c.places = c.places.filter(function(q){ return !tkOthersHide(parent, q); }); }); return parent; },
      _fromIndex: function(parent){ // للشاشات الجماعية: categories مصغَّرة من الفهرس (اسم · معرّف · top · at) بلا قراءة فرعية
        parent = saneParent(parent); /* r118-و */ if (parent && parent.cityId && parent.cityName) rememberCity(parent.cityId, parent.cityName, parent.country);
        if (!parent || parent.splitV !== 1) return mpData.cityLists._legacyHide(parent); const cats = {}; (parent.index || []).forEach(function(e){ if (tkOthersHide(parent, e)) return; /* r120 (ق١١-٢٤-١٥ · ق١١-٢٤-١٨): ما حجبه المالك أو وسمه الفرز لا يظهر لغير صاحبه */ (cats[e.catId] = cats[e.catId] || { active: true, places: [] }).places.push({ id: e.id, name: e.name, topPlace: e.top === true, topAt: e.at, updatedAt: e.up, _index: true }); });
        return Object.assign({}, parent, { categories: cats, _indexOnly: true });
      },
      marketIndexMiss: marketMiss, /* r122: أيّ فهارس السوق ردّ «غائب» في هذه الجلسة (المفتاح: المجموعة|all أو city|الحقل) */
      publicPage: async function(o){ /* r122: صفحة السوق — o: { sort: recent | bookmarks | views, cityId, after } ⇒ { rows, next, ordered } */ o = o || {};
        const pg = await marketPage('userCityLists', MARKET_FIELD.lists[o.sort] || 'updatedAt', o.cityId || '', o.after || null); const rows = []; pg.docs.forEach(function(d){ try{ rows.push(mpData.cityLists._fromIndex({ id: d.id, ...d.data() })); }catch(e){ try{ logTiming('SANE · list ' + d.id + ' skipped · ' + e); }catch(_){} } }); await saneNames(rows.map(function(r){ return { uid: r.ownerId, obj: r }; })); return { rows: rows, next: pg.next, ordered: pg.ordered }; },
      publicInCity: async function(cityId){ // r122: قوائم مدينة العامة (حتى ١٠٠، بلا ترتيب — مساواتان لا تحتاجان فهرسًا مركّبًا) — لـ«Popular in» ومنشئ الرحلات: كانا يبحثان في أول مئة قائمة في التطبيق كله
        const snap = await col('userCityLists').where('public', '==', true).where('cityId', '==', String(cityId)).limit(100).get();
        const rows = []; snap.forEach(function(d){ try{ rows.push(mpData.cityLists._fromIndex({ id: d.id, ...d.data() })); }catch(e){ try{ logTiming('SANE · list ' + d.id + ' skipped · ' + e); }catch(_){} } }); await saneNames(rows.map(function(r){ return { uid: r.ownerId, obj: r }; })); return rows; /* r118-و: مستند لا يُقرأ يُتجاوز والباقي يُعرض · الاسم المعروض مُتحقَّق منه */
      },
      publicAll: async function(){ /* r120 (ق١١-٢٤-٠٨ ب): لوحة المالك — كل القوائم العامة بلا قصّ السوق عند ١٠٠ (قراءة لكل قائمة؛ النداء من ownerAccData وحده وبذاكرة عشر دقائق) */
        const snap = await col('userCityLists').where('public', '==', true).get(); const rows = []; snap.forEach(function(d){ try{ rows.push(mpData.cityLists._fromIndex({ id: d.id, ...d.data() })); }catch(e){ try{ logTiming('SANE · list ' + d.id + ' skipped · ' + e); }catch(_){} } }); return rows; },
      getIndex: async function(uid, cityId){ const d = await col('userCityLists').doc(uid + '_' + cityId).get(); return d.exists ? mpData.cityLists._fromIndex(d.data()) : null; }, /* خ-٦: الأم وحدها (الفهرس) — للشاشات الجماعية قبل فتح المدينة */
      catDoc: async function(uid, cityId, catId){ const d = await col('userCityListCats').doc(uid + '_' + cityId + '_' + catId).get(); if (!d.exists) return null; const c = d.data(); const mineC = (typeof currentUser !== 'undefined' && currentUser && currentUser.uid === uid); return { active: c.active !== false, places: mineC ? (c.places || []) : sanePlaces(c.places).filter(function(q){ return !tkOthersHide({ ownerId: uid, cityId: cityId }, q); }) /* r118-و · r120 (ق١١-٢٤-١٨ — قيس: هذا الطريق (Latest · Search · Popular) كان يعرض ما حجبه المالك أيضًا) */ }; }, /* خ-٦: مستند تصنيف واحد — Latest والبحث يقرآن المعنيّ فقط لا المدينة كلها */
      get: async function(uid, cityId){ const d = await col('userCityLists').doc(uid + '_' + cityId).get(); return d.exists ? mpData.cityLists._compose(d.data(), d.id) : null; },
      save: async function(uid, cityId, data, opts){ // r72m: المشتقات · r72t: الفرعية + الفهرس بدفعة ذرّية؛ الأم بلا categories · r100-أ: opts.onlyCats = مفاتيح الفرعية التي تُكتب (الأم تُكتب دائمًا بفهرسها الكامل)
        const id = uid + '_' + cityId; const cats = (data && data.categories) || null; const parent = stripCounters(Object.assign({}, data, listDerived(data, (typeof mpIsVerified === 'function') ? mpIsVerified(uid) === true : false))); /* r118-ب · r118-ج */ parent.updatedAt = Date.now(); /* r122 (ج١١): ختم آخر حفظ — «All · recent» في السوق كان يقرأ حقلًا لا يكتبه أحد */ const only = opts && Array.isArray(opts.onlyCats) ? opts.onlyCats : null;
        if (!cats){ return col('userCityLists').doc(id).set(parent, { merge: true }); }
        delete parent.categories; parent.index = mpData.cityLists._indexOf(cats); parent.splitV = 1;
        if (only && opts && Array.isArray(opts.indexBase)){ const mine = {}; only.forEach(function(k){ mine[k] = true; }); parent.index = opts.indexBase.filter(function(e){ return e && !mine[e.catId]; }).concat(parent.index.filter(function(e){ return mine[e.catId]; })); } /* r120 (ق١١-١٥-٠٩ — قيس): كاتبٌ يكتب تصنيفات بعينها ومعه فهرس الخادم الآن (indexBase) — مداخل ما لا يكتبه تبقى كما في الخادم، ومداخل ما يكتبه من عنده. كان الفهرس كله من نسخته، فيخرج منه ما أضافه جهاز آخر */
        const isPublic = data.public === true; const shared = data.sharedWith || [];
        /* r104 (ق١١-٠٦-٠١ · السبب الجذري لعطل مونترو): منذ r100-أ تُكتب التصنيفات المتغيّرة وحدها، و🌐/المشاركة لا يغيّران تصنيفًا — فبقيت نسخة شرط القراءة بالفرعية خاصة بينما الأم عامة (والعكس عند الإلغاء).
           opts.syncVis: مستندات التصنيفات القائمة التي لن تُكتب كاملة تأخذ العلمين في الدفعة نفسها (ذرّيًّا مع الأم) — قراءة واحدة بالاستعلام قبل الدفعة. */
        let visDocs = []; if (opts && opts.syncVis && only){ const vs = await col('userCityListCats').where('ownerId', '==', uid).where('cityId', '==', cityId).get(); vs.forEach(function(d){ if (only.indexOf(String(d.id).slice(id.length + 1)) < 0) visDocs.push(d.id); }); }
        const gone = { categories: del() }; LOADER_KEYS.forEach(function(k){ gone[k] = del(); }); /* ما كُتب منها قديمًا يُمحى مع أول حفظ */
        const b = db.batch(); b.set(col('userCityLists').doc(id), Object.assign({}, parent, gone), { merge: true });
        Object.keys(cats).forEach(function(k){ if (only && only.indexOf(k) < 0) return; const e = cats[k] || {}; b.set(col('userCityListCats').doc(id + '_' + k), { ownerId: uid, cityId: cityId, catId: k, public: isPublic, sharedWith: shared, active: e.active !== false, places: (e.places || []).filter(function(p){ return p && (p.name || p.url); }), updatedAt: Date.now() }); });
        visDocs.forEach(function(docId){ b.set(col('userCityListCats').doc(docId), { public: isPublic, sharedWith: shared }, { merge: true }); });
        const __wrote = Object.keys(cats).some(function(k){ return !only || only.indexOf(k) >= 0; }); await b.commit(); try{ if (__wrote && !(opts && opts.heal) && typeof cmUndoStale === 'function') cmUndoStale(cityId); }catch(_){} /* r120 (ق١١-٢٥-٠٥): أماكن هذه المدينة كُتبت — لقطة تراجع أقدم لم تعد تصف حالها · المراجعة ٤٠ (قيس): حفظٌ لم يكتب تصنيفًا (مغادرة المدينة بلا تعديل · تبديل الرؤية) لا يُسقطها، ولا تعبئة المعرّفات الآلية (heal) */ if (opts && opts.syncVis && only) mpVisLine(cityId, data, 'stamped · ' + (visDocs.length + only.length) + '/' + (visDocs.length + only.length) + ' cats'); return { visCats: visDocs.length }; /* r105-ج */
      },
      _sharedKey: function(arr){ return (Array.isArray(arr) ? arr.map(String).slice().sort() : []).join(','); }, /* r104: مقارنة sharedWith بلا اعتبار للترتيب */
      repairVisibility: async function(docIds, isPublic, shared){ /* r104: العلاج الذاتي عند تحميل قائمتي — المعرّفات جاءت من القراءة نفسها (لا قراءة إضافية) · دفعة واحدة */
        const b = db.batch(); (docIds || []).forEach(function(docId){ b.set(col('userCityListCats').doc(docId), { public: isPublic === true, sharedWith: Array.isArray(shared) ? shared : [] }, { merge: true }); }); return b.commit();
      },
      dropCategoryKeys: async function(uid, cityId, keys){ // ر٧٠ط · r72t: حذف الفرعيات القديمة
        /* r118-ط (ص-٤ · مقيس R2-10a): حذف مستند تصنيف غير موجود مرفوض (القاعدة تقرأ بياناته)، فكانت الدفعة كلها تسقط عند كل حفظ لقائمة قديمة لم تُقسَّم — «Not saved» كاذبة. يُحذف الموجود فقط (استعلام صاحبها عن تصنيفات المدينة — مقيس: مقبول). */
        const id = uid + '_' + cityId; const snap = await col('userCityListCats').where('ownerId', '==', uid).where('cityId', '==', cityId).get(); const b = db.batch(); let n = 0; snap.forEach(function(d){ if (keys.indexOf(String(d.id).slice(id.length + 1)) >= 0){ b.delete(col('userCityListCats').doc(d.id)); n++; } }); if (!n) return; return b.commit();
      },
      remove: async function(uid, cityId){ // خ٥/م٢-ب · r72t: الأم وفرعياتها بدفعة
        /* r118-ط (ص-٤ · مقيس R2-10b): حذف أم غير موجودة مرفوض — «Clear my list (0)» كان يدور بلا نهاية. تُقرأ الأم (قراءة الغائب لصاحب البادئة مسموحة) وتُحذف إن وُجدت؛ ولا شيء يُحذف = منجَز. */
        const id = uid + '_' + cityId; const snap = await col('userCityListCats').where('ownerId', '==', uid).where('cityId', '==', cityId).get(); const par = await col('userCityLists').doc(id).get(); const b = db.batch(); let n = 0; snap.forEach(function(d){ b.delete(col('userCityListCats').doc(d.id)); n++; }); if (par.exists){ b.delete(col('userCityLists').doc(id)); n++; } if (!n) return; return b.commit();
      },
      byOwner: function(uid){ return col('userCityLists').where('ownerId', '==', uid).get(); },
      removeOrphanCats: async function(uid){ /* الدفعة ٢ (بقايا حذف الحساب): مستندات تصنيف بقيت بعد حذف المدن المعروفة (مدينة زالت أمها · فهرس ناقص) — باستعلام صاحبها (مقيس: مقبول) */
        const snap = await col('userCityListCats').where('ownerId', '==', uid).get(); const ids = []; snap.forEach(function(d){ ids.push(d.id); });
        for (let i = 0; i < ids.length; i += 15){ const b = db.batch(); ids.slice(i, i + 15).forEach(function(id){ b.delete(col('userCityListCats').doc(id)); }); await b.commit(); }
        return ids.length;
      },
      holdAll: async function(uid, hold, opts){ /* r109-ب (ق١١-١٠-٠٥ — قياس: بعد الإيقاف القائمة الأم مخفية ومستند تصنيفها `public: true` واستعلام حساب آخر يعيد المكان): الإيقاف كامل — كل قائمة وكل مستند تصنيف تحتها في الكتابة نفسها. الأم تحفظ ما كان (publicHeld · sharedWithHeld) والتصنيفات تتبع الأم دائمًا (r104) فلا تحتاج حفظًا خاصًّا: عند الرفع تأخذ علمَي الأم المستعادَين. تكرار الإيقاف على موقوف لا يمحو المحفوظ. opts.onlyOutOfStep: يكتب ما يخالف وحده (علاج حساب أُوقف قبل هذه الدفعة). */
        const ps = await col('userCityLists').where('ownerId', '==', uid).get(); const cs = await col('userCityListCats').where('ownerId', '==', uid).get();
        let goneAcc = {}; if (!hold){ const heldIds = []; ps.forEach(function(doc){ const d = doc.data() || {}; if (d.suspended === true) (Array.isArray(d.sharedWithHeld) ? d.sharedWithHeld : (Array.isArray(d.sharedWith) ? d.sharedWith : [])).forEach(function(x){ heldIds.push(x); }); }); if (heldIds.length) goneAcc = await mpData.stats.accountsGone(heldIds); } /* r120 (ق١١-١٥-٠٤ — قيس: رفع الإيقاف كان يعيد إلى المشاركة حسابًا حُذف أثناءه): من لم يعد موجودًا لا يعود، واسمه يُمحى */
        const only = !!(opts && opts.onlyOutOfStep); const pOps = [], cOps = []; const flags = {}; let nL = 0, nC = 0;
        ps.forEach(function(doc){ const d = doc.data() || {}; const u = { suspended: hold }; let write = true;
          if (hold){ if (d.suspended === true){ flags[doc.id] = { public: false, sharedWith: [] }; write = d.public === true || (Array.isArray(d.sharedWith) && d.sharedWith.length > 0); if (write){ u.public = false; u.sharedWith = []; } else return; }
            else { u.sharedWithHeld = Array.isArray(d.sharedWith) ? d.sharedWith : []; u.sharedWith = []; u.publicHeld = d.public === true; u.public = false; flags[doc.id] = { public: false, sharedWith: [] }; } }
          else { if (d.suspended !== true){ flags[doc.id] = { public: d.public === true, sharedWith: Array.isArray(d.sharedWith) ? d.sharedWith : [] }; return; } /* المراجعة: الرفع على غير محتجز (إعادة بعد فشل جزئي · ضغطتان) لا يكتب «خاصة» فوق قائمة عادت — تصنيفاتها تتبع علمَيها الحاليين */
            u.sharedWith = (Array.isArray(d.sharedWithHeld) ? d.sharedWithHeld : (Array.isArray(d.sharedWith) ? d.sharedWith : [])).filter(function(x){ return !goneAcc[x]; }); { const dropN = Object.keys((d.sharedWithNames && typeof d.sharedWithNames === 'object') ? d.sharedWithNames : {}).filter(function(x){ return goneAcc[x]; }); if (dropN.length){ u.sharedWithNames = {}; dropN.forEach(function(x){ u.sharedWithNames[x] = del(); }); } } u.sharedWithHeld = del(); u.public = d.publicHeld === true; u.publicHeld = del(); flags[doc.id] = { public: u.public, sharedWith: u.sharedWith }; }
          nL++; pOps.push([col('userCityLists').doc(doc.id), u]); });
        cs.forEach(function(doc){ const d = doc.data() || {}; const f = flags[uid + '_' + d.cityId] || { public: false, sharedWith: [] }; /* تصنيف بلا أم يُخفى */
          const same = (d.public === true) === (f.public === true) && mpData.cityLists._sharedKey(d.sharedWith) === mpData.cityLists._sharedKey(f.sharedWith); if (only && same) return; nC++; cOps.push([col('userCityListCats').doc(doc.id), { public: f.public === true, sharedWith: f.sharedWith || [] }]); });
        const ops = hold ? cOps.concat(pOps) : pOps.concat(cOps); /* المراجعة: عند الإيقاف التصنيفات أولًا، وعند الرفع الأمهات أولًا — انقطاع بين دفعتين يترك تصنيفًا خاصًّا تحت أم عامة (لا يُقرأ؛ يعالجه تحميل صاحبها أو إعادة المحاولة) ولا يترك أبدًا تصنيفًا عامًّا تحت أم مخفية */
        for (let i = 0; i < ops.length; i += 400){ const b = db.batch(); ops.slice(i, i + 400).forEach(function(o){ b.set(o[0], o[1], { merge: true }); }); await b.commit(); }
        if (ops.length) try{ logTiming('VIS · account ' + uid + ' · ' + (hold ? 'held' : 'restored') + ' · ' + nL + ' lists · ' + nC + ' category docs' + (only ? ' (out of step only)' : '')); }catch(_){}
        return { lists: nL, cats: nC };
      },
      sharedWith: function(uid){ return col('userCityLists').where('sharedWith', 'array-contains', uid).get(); }, /* ر٧٣-أب (٢) */
      headNow: async function(uid, cityId){ /* r120 (ق١١-١٥-٠٩): مستند القائمة كما هو في الخادم الآن لكاتبٍ يكتب بعض تصنيفاتها — الرؤية والمشاركة · الفهرس · وهل هي مقسَّمة. لا مستند ⇒ exists:false (خاصة بلا مشاركة، فهرس فارغ) */ const d = await col('userCityLists').doc(uid + '_' + cityId).get(); if (!d.exists) return { exists: false, split: true, index: [], vis: { public: false, sharedWith: [], sharedWithNames: {} } }; const x = d.data() || {}; return { exists: true, split: x.splitV === 1, index: Array.isArray(x.index) ? x.index.slice() : [], vis: { public: x.public === true, sharedWith: Array.isArray(x.sharedWith) ? x.sharedWith.slice() : [], sharedWithNames: (x.sharedWithNames && typeof x.sharedWithNames === 'object') ? Object.assign({}, x.sharedWithNames) : {} } }; },
      visNow: async function(uid, cityId){ /* r120 (ق١١-١٥-٠٦): الرؤية والمشاركة كما هي في الخادم الآن — الحفظ يكتب فوقها ما غيّره صاحبها، لا ذاكرة شاشته. null = لا مستند */ const d = await col('userCityLists').doc(uid + '_' + cityId).get(); if (!d.exists) return null; const x = d.data() || {}; return { public: x.public === true, sharedWith: Array.isArray(x.sharedWith) ? x.sharedWith.slice() : [], sharedWithNames: (x.sharedWithNames && typeof x.sharedWithNames === 'object') ? Object.assign({}, x.sharedWithNames) : {} }; },
      leaveShares: async function(uid){ /* r120 (ق١١-١٤-٢١ · قواعد v3.18 ٩): حذف الحساب يُخرجني من قوائم شاركني فيها غيري — معرّفي من القائمة ومن مستندات تصنيفاتها، واسمي من خريطة الأسماء. يعيد عدد ما لم يخرج */
        const FV = firebase.firestore.FieldValue; let left = 0; const lists = await col('userCityLists').where('sharedWith', 'array-contains', uid).get();
        for (const d of lists.docs){ try{ const patch = { sharedWith: FV.arrayRemove(uid) }; patch['sharedWithNames.' + uid] = FV.delete(); await d.ref.update(patch); }catch(e){ left++; mpSwallow(e, 'leave list share'); } }
        const cats = await col('userCityListCats').where('sharedWith', 'array-contains', uid).get();
        for (const d of cats.docs){ try{ await d.ref.update({ sharedWith: FV.arrayRemove(uid) }); }catch(e){ left++; mpSwallow(e, 'leave cat share'); } }
        return left; },
      publicByOwnerRaw: function(uid){ return col('userCityLists').where('ownerId', '==', uid).where('public', '==', true).get(); },
      setNicknameAll: async function(uid, nickname){ const snap = await col('userCityLists').where('ownerId', '==', uid).get(); const b = db.batch(); snap.forEach(function(d){ b.update(d.ref, { nickname: nickname }); }); return b.commit(); }, /* ر٧٣-أب (٢) */
      publicByOwner: async function(uid){ const snap = await col('userCityLists').where('ownerId', '==', uid).where('public', '==', true).get(); const rows = []; snap.forEach(function(d){ try{ rows.push(mpData.cityLists._fromIndex(d.data())); }catch(e){ try{ logTiming('SANE · list ' + d.id + ' skipped · ' + e); }catch(_){} } }); await saneNames(rows.map(function(r){ return { uid: r.ownerId, obj: r }; })); return rows; }, // ر٧٢-أ-١هـ · r72t: بالفهرس · r118-و
    },
    geo: { // ز-١-ب/ج: عامل الأماكن (places.mypickz.app) — بلا مفتاح · لا إحداثيات من جوجل أبدًا (الثابت السابع) · مهلة ٦ ثوانٍ
      base: 'https://places.mypickz.app',
      health: async function(){ const ac = (typeof AbortController === 'function') ? new AbortController() : null; const t = ac ? setTimeout(function(){ ac.abort(); }, 5000) : null; try{ const r = await fetch(mpData.geo.base + '/health', Object.assign({ cache: 'no-store' }, ac ? { signal: ac.signal } : {})); if (!r.ok) throw new Error('geo ' + r.status); return (await r.text()).slice(0, 200); } finally { if (t) clearTimeout(t); } }, /* r121 (ب-١١): Self-check — العامل يجيب؟ */
      _get: async function(path){ const ac = (typeof AbortController === 'function') ? new AbortController() : null; const t = ac ? setTimeout(function(){ ac.abort(); }, 6000) : null; try{ const r = await fetch(mpData.geo.base + path, ac ? { signal: ac.signal } : {}); if (!r.ok) throw new Error('geo ' + r.status); return await r.json(); } finally { if (t) clearTimeout(t); } },
      resolve: function(url){ return mpData.geo._get('/resolve?url=' + encodeURIComponent(url)); },
      ccOf: function(cityId){ const c = allCities().find(function(x){ return x.id === cityId; }); return c && c.country ? plCountryCode(c.country) : ''; },
      match: function(cityId, name, addr, g){ return mpData.geo._get('/match?city=' + encodeURIComponent(cityId || '') + '&cc=' + encodeURIComponent(mpData.geo.ccOf(cityId)) + '&lat=' + (g ? g.lat : '') + '&lng=' + (g ? g.lng : '') + '&r=' + (g ? g.r : 12) + '&name=' + encodeURIComponent(name || '') + '&addr=' + encodeURIComponent(addr || '')); },
      area: async function(cityId, lat, lng){ const r = await mpData.geo.areaInfo(cityId, lat, lng); return r.area; }, // خ-٤: الحي من الموضع (حدود Overture بمخزننا)
      areaInfo: async function(cityId, lat, lng){ try{ const r = await mpData.geo._get('/area?cc=' + encodeURIComponent(mpData.geo.ccOf(cityId)) + '&lat=' + lat + '&lng=' + lng); return { area: (r && r.area) || '', type: (r && r.type) || '', chain: Array.isArray(r && r.chain) ? r.chain.map(String) : [], noData: !!(r && r.noData), err: false }; }catch(_){ return { area: '', type: '', chain: [], noData: false, err: true }; } }, /* r96 (ق١٠-٣٠-٠٣): السلسلة (حتى ثلاثة مستويات، الأصغر أولًا) تُمرَّر كما يعيدها العامل */ /* r87-4b: الجواب كاملًا — لتفريق «لا ملف حدود» عن «خارج كل مضلّع» عن الخطأ */
      matchBatch: async function(cityId, items, g){ const ac = (typeof AbortController === 'function') ? new AbortController() : null; const t = ac ? setTimeout(function(){ ac.abort(); }, 45000) : null; try{ const r = await fetch(mpData.geo.base + '/match-batch', Object.assign({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ city: cityId || '', cc: mpData.geo.ccOf(cityId), lat: g ? g.lat : null, lng: g ? g.lng : null, r: g ? g.r : 12, items: items }) }, ac ? { signal: ac.signal } : {})); if (!r.ok) throw new Error('geo ' + r.status); return await r.json(); } finally { if (t) clearTimeout(t); } } // خ-٢: دفعة حتى ٥٠ اسمًا بمهلة ٤٥ ثانية
    },
    identity: { // v3.11: سجل هوية الأماكن — موضع مصدَّق يتراكم (أول مثبِّت يخدم الباقين)
      keyOf: function(cityId, name){ /* r149 (ق١٢-٢٨-٠٩ — قرار المالك «أ»): مفتاح الاسم كان pickerNormalize وحده، وهو يُسقط كل حرف غير لاتيني — فكل الأسماء العربية في المدينة مفتاح واحد، وموضع أول مكان مثبَّت يُعرض «confirmed» لكل مكان عربي الاسم بعده (قيس). الآن: اسم بلا حروف عربية بمفتاحه كما كان حرفيًّا (السجلات القائمة تبقى)، واسم فيه حروف من الخط العربي بمفتاح جديد «ka…» من مفتاح الاسم المجمَّد (mpNameKey1 — لا يُغيَّر) بتجزئة أقوى، واسم لا يبقى منه شيء بلا مفتاح (null) فلا يُقرأ له ولا يُكتب */ const k = pickerNormalize(name || ''), a = mpNameKey1(name || ''); if (mpHasAr(a)) return 'ka' + mpHash53(String(cityId || '') + '|' + a); return k ? 'k' + hashUrl(String(cityId || '') + '|' + k) : null; },
      getMany: async function(keys){ /* ر٧٣-أب (١): ١٠ مفاتيح بقراءة واحدة · المجموعات بالتوازي · مهلة ٨ ث · إن فشل الاستعلام يعود إلى القراءة المفردة */ const out = {}; const ks = (keys || []).filter(Boolean); const chunks = []; for (let i = 0; i < ks.length; i += 10) chunks.push(ks.slice(i, i + 10));
        const withTimeout = function(p, ms){ return Promise.race([p, new Promise(function(_, rej){ setTimeout(function(){ rej(new Error('identity timeout')); }, ms); })]); };
        await Promise.all(chunks.map(async function(chunk){ try{ const snap = await withTimeout(col('placeIdentity').where(firebase.firestore.FieldPath.documentId(), 'in', chunk).get(), 8000); snap.forEach(function(d){ out[d.id] = d.data(); }); }catch(e){ mpSwallow(e, 'identity.getMany'); await Promise.all(chunk.map(async function(k){ try{ const d = await withTimeout(col('placeIdentity').doc(k).get(), 8000); if (d.exists) out[k] = d.data(); }catch(_){} })); } }));
        return out; },
      get: async function(key){ if (!key) return null; /* r149: بلا مفتاح لا قراءة (المنادون يحرسون أيضًا) */ const d = await col('placeIdentity').doc(key).get(); return d.exists ? d.data() : null; },
      put: function(key, rec){ /* r120 (ق١١-١٤-٢٢ · ق١١-١٥-٠١ · قواعد v3.18 ٦): الدبوس العامّ بلا معرّف كاتبه — ولا يُدوَّن في أي مخزن آخر */ if (!key) return Promise.resolve(); /* r149: بلا مفتاح لا كتابة */ const pub = Object.assign({}, rec); delete pub.by; return col('placeIdentity').doc(key).set(pub); },
      stripMine: async function(uid){ /* r120 (المراجعة المستقلة ٦ — قيس في سلسلة حذف الحساب): دبابيس ثبّتُّها قبل r120 ما زالت تحمل معرّفي في مستند يقرؤه الجميع — حذف الحساب ينزعه منها (الدبوس باقٍ في موضعه). يعيد عدد ما لم يُنزع */ const snap = await col('placeIdentity').where('by', '==', uid).get(); let left = 0; for (const d of snap.docs){ try{ await d.ref.update({ by: firebase.firestore.FieldValue.delete() }); }catch(e){ left++; mpSwallow(e, 'identity.stripMine'); } } return left; },
      stripBy: async function(limit){ /* r120 (ق١١-١٤-٢٢): دبابيس كُتبت قبل v3.18 تحمل معرّف كاتبها في مستند عامّ — مالك التطبيق ينزعه (الترتيب بالحقل لا يعيد إلا ما يحمله). يعيد عدد ما نُزع */ const snap = await col('placeIdentity').orderBy('by').limit(limit || 50).get(); let n = 0; for (const d of snap.docs){ await d.ref.update({ by: firebase.firestore.FieldValue.delete() }); n++; } return n; },
    },

    analytics: { /* ر٧٣-أب (٢): الزيارات · دفعة الزيادات (mpTrack) · قراءة مستند · أحداث يوم (الإدارة) */
      bumpVisits: function(){ return col('analytics').doc('visits').set({ count: inc(1) }, { merge: true }); },
      batchInc: function(entries){ const b = db.batch(); entries.forEach(function(e){ const seg = e[0].split('/'); b.set(col(seg[0]).doc(seg[1]), e[1], { merge: true }); }); return b.commit(); },
      getDoc: async function(id){ const d = await col('analytics').doc(id).get(); return d.exists ? d.data() : null; },
      byPrefix: function(prefix, limit){ return col('analytics').orderBy(firebase.firestore.FieldPath.documentId()).startAt(prefix).endAt(prefix + '\uf8ff').limit(limit || 50).get(); },
      /* r116-ب (لوحة المالك): مدى أيام لنوع واحد (events · hours · sources · sessions) باستعلام واحد على معرّف المستند — المعرّف يبدأ بالنوع ثم اليوم. يعيد [{ id, day, rest, data }] و partial حين بلغ السقف. للمالك وحده (القواعد). */
      range: async function(kind, fromDay, toDay, limit){ const cap = limit || 200; const snap = await col('analytics').orderBy(firebase.firestore.FieldPath.documentId()).startAt(kind + '_' + fromDay).endAt(kind + '_' + toDay + '\uf8ff').limit(cap).get();
        const rows = []; snap.forEach(function(doc){ const m = /^([a-z]+)_(\d{4}-\d{2}-\d{2})(?:__(.*))?$/.exec(doc.id); if (!m || m[1] !== kind) return; rows.push({ id: doc.id, day: m[2], rest: m[3] || '', data: doc.data() || {} }); }); rows.partial = snap.size >= cap; return rows; }
    },
    dailyStats: { bump: function(day, fields){ return col('dailyStats').doc(day).set(fields, { merge: true }); },
      /* r116-ب: أيام النشاط بمدى واحد على معرّف المستند (اليوم) — للمالك وحده */
      range: async function(fromDay, toDay, cap){ const snap = await col('dailyStats').orderBy(firebase.firestore.FieldPath.documentId()).startAt(fromDay).endAt(toDay).limit(cap || 40).get(); /* r121 (أ-٢٦): فترة اللوحة حتى اثني عشر أسبوعًا — مستند لكل يوم */ const out = {}; snap.forEach(function(doc){ if (/^\d{4}-\d{2}-\d{2}$/.test(doc.id) && doc.id >= fromDay && doc.id <= toDay) out[doc.id] = doc.data() || {}; }); return out; } },
    stats: { /* ب-٢-١ (My stats): قراءات مفردة متوازية — القواعد تثبت القراءة المفردة لصاحبها/المالك ولا تثبت الاستعلام بالمدى (القسمان ٤-هـ · ٤-ح) · الغائب = {} */
      _day: function(d){ return mpDayKey(+new Date(d)); }, /* r120: يوم الرياض */
      _days: function(n){ const out = []; const t = Date.now(); for (let i = 0; i < (n || 30); i++) out.push(mpData.stats._day(t - i * 86400000)); return out; }, // اليوم أولًا
      _get: async function(coll, id){ try{ const d = await col(coll).doc(id).get(); return d.exists ? (d.data() || {}) : {}; }catch(e){ mpData.stats._fails = (mpData.stats._fails || 0) + 1; /* r121 (المراجعة المستقلة ٢): قراءة فشلت تُعدّ — ما قُرئ ناقصًا لا يُحفظ على الجهاز */ mpSwallow(e, 'stats ' + coll); return {}; } },
      listDoc: function(listId){ return mpData.stats._get('stats_lists', listId); },
      tripDoc: function(tripId){ return mpData.stats._get('stats_trips', tripId); },
      curatorDays: async function(uid, n, off){ const o = Math.max(0, Number(off) || 0); const days = mpData.stats._days(n + o).slice(o); /* r121: off = أيام أحدث تُتخطّى بلا قراءة */ const rows = await Promise.all(days.map(function(d){ return mpData.stats._get('stats_curators', uid + '__' + d); })); return days.map(function(d, i){ return Object.assign({ day: d }, rows[i]); }); },
      /* r116-ح (ق١١-١١-١٣): كنس بقايا العدّ من جهة المالك — صفحة معرّفات مرتّبة تبدأ من مؤشّر · وجود المستند الأب بقراءة مفردة (الرفض يُرمى ولا يُقرأ «غائبًا») · حذف مستند عدّ واحد. القواعد: القراءة والحذف لمالك التطبيق. */
      idsWithPrefix: async function(coll, prefix, limit){ const snap = await col(coll).orderBy(firebase.firestore.FieldPath.documentId()).startAt(prefix).endAt(prefix + '\uf8ff').limit(limit || 100).get(); const ids = []; snap.forEach(function(d){ ids.push(d.id); }); return ids; }, /* r120 (المراجعة ٢٦ — قيس): معرّفات تبدأ ببادئة، بحدّ أعلى — pageIds بلا نهاية كانت تقرأ ستين مستندًا لغير المقصود في كل نداء */
      pageIds: async function(coll, fromId, limit){ let q = col(coll).orderBy(firebase.firestore.FieldPath.documentId()); if (fromId) q = q.startAt(fromId); const snap = await q.limit(limit || 100).get(); const ids = []; snap.forEach(function(d){ ids.push(d.id); }); return ids; },
      parentExists: async function(coll, id){ const d = await col(coll).doc(id).get(); return d.exists === true; },
      accountsGone: async function(uids){ /* r120 (ق١١-١٥-٠٤): لمالك التطبيق — أيّ هذه الحسابات لم يعد موجودًا (users/{uid} غائب). قراءة فشلت = لا يُعرف = ليس غائبًا */ const gone = {}; const list = (uids || []).filter(function(u, i, a){ return u && a.indexOf(u) === i; }); await Promise.all(list.map(async function(u){ try{ if (!(await col('users').doc(u).get()).exists) gone[u] = true; }catch(e){ mpSwallow(e, 'accountsGone'); } })); return gone; },
      remove: function(coll, id){ return col(coll).doc(id).delete(); },
      /* r116-ب: أيام مدينة واحدة بمدى واحد على معرّف المستند (المدينة__اليوم) — للمالك وحده */
      cityRange: async function(cityId, fromDay, toDay){ const pre = String(cityId) + '__'; const snap = await col('stats_cities').orderBy(firebase.firestore.FieldPath.documentId()).startAt(pre + fromDay).endAt(pre + toDay).limit(40).get(); const sum = { open: 0, place_added: 0, trip_built: 0 }; snap.forEach(function(doc){ if (doc.id.indexOf(pre) !== 0) return; const d = doc.data() || {}; Object.keys(sum).forEach(function(k){ if (typeof d[k] === 'number') sum[k] += d[k]; }); }); return sum; },
      placesOf: async function(listId, hexes){ const out = {}; await Promise.all((hexes || []).map(async function(h){ out[h] = await mpData.stats._get('stats_places', listId + '__' + h); })); return out; }
    },
    statsUsers: { bumpUsers: function(){ return col('stats').doc('users').set({ count: inc(1) }, { merge: true }); } }, /* ب-٢-١: كان المفتاح stats — انتقل ليحمل stats قرّاء الإحصاء (مفتاح مكرر بالكائن يطغى آخره) */
    communityProfiles: { set: function(uid, payload){ return col('communityProfiles').doc(uid).set(Object.assign({ displayName: del() }, payload), { merge: true }); }, /* r118-هـ (ك-٦ · مقيس R2-9a/9b): ملف قديم ما زال يحمل displayName تُرفض كل كتابة عليه (القاعدة تفحص صورة المستند كلها) — كتابة صاحبه تحذف الحقل في الطلب نفسه؛ على ملف لا يحمله الحذف بلا أثر */ bumpView: function(uid){ if (selfUid() === uid) return Promise.resolve(false); /* الدفعة ٢ (ك-١١ · قواعد v3.17 ٣): صاحب الملف لا يحرّك مشاهداته — كان الطلب يُرسل ويُرفض صامتًا */ return col('communityProfiles').doc(uid).update({ viewCount: inc(1) }); }, /* update: ملف غائب لا يُنشأ بمشاهدة (المراجعة الثانية: مالك التطبيق كان ينشئ ملفًّا شبحًا يحمل viewCount وحده) */ withPublic: function(){ return col('communityProfiles').where('hasAnyPublicContent', '==', true).get(); } },
    settings: { // ر٧٠ط-٢: قالب التصنيفات (المالك)
      app: async function(){ const d = await col('settings').doc('app').get(); return d.exists ? d.data() : null; }, /* ر٧٣-أب (٢) */
      mergeApp: function(data){ return col('settings').doc('app').set(data, { merge: true }); },
      watchApp: function(cb, err){ return col('settings').doc('app').onSnapshot(cb || function(){}, err || function(){}); }, /* هـ-٥: مستمع دائم يبقي قناة Firestore مفتوحة طوال الجلسة — بلا قراءات إضافية ما لم يتغير المستند */
      guidelines: async function(){ const d = await col('settings').doc('guidelines').get(); return d.exists ? d.data() : null; }, /* r120 (ق١١-٢٤-١٥): قوائم السماح والحجب — يقرؤها كل تطبيق، ويكتبها المالك وحده (قاعدة settings القائمة) */
      saveGuidelines: function(data){ return col('settings').doc('guidelines').set(data); },
      getCategoryTemplate: async function(){ const d = await col('settings').doc('category-template').get(); return d.exists ? d.data() : null; },
      rulesVersion: async function(){ const d = await col('settings').doc('app').get(); return d.exists ? (d.data().rulesVersion || '') : ''; }, // r72t (M4.26 ٧)
      saveCategoryTemplate: function(data){ return col('settings').doc('category-template').set(data, { merge: true }); }, /* ر٧٣-أب (١): الحفظ عبر الطبقة (كان نداءً مباشرًا) */
      resetCategoryTemplate: function(){ return col('settings').doc('category-template').set({ customItems: [], sectionOverrides: {}, itemOrder: {}, itemOverrides: {}, catsV: CATS_VERSION }); }
    },
    trips: {
      // ر٥٦: استفتاء الأصل الحي للرحلة المحفوظة (متصفح Bookmarked trips)
      getDoc: function(tripId){ return col('trips').doc(tripId).get(); },
      bumpView: function(tripId){ return col('trips').doc(tripId).update({ viewCount: inc(1) }); }, // r72t (M4.26 ٣): مشاهدة من غير المالك
      publicAll: async function(){ const snap = await col('trips').where('public', '==', true).get(); const rows = []; snap.forEach(function(d){ rows.push(saneTrip({ id: d.id, ...d.data() })); }); return rows; }, /* r120 (ق١١-٢٤-٠٨ ب): لوحة المالك — كل الرحلات العامة بلا قصّ */
      publicPage: async function(o){ /* r122: صفحة سوق الرحلات — كالقوائم */ o = o || {};
        const pg = await marketPage('trips', MARKET_FIELD.trips[o.sort] || 'updatedAt', o.cityId || '', o.after || null); const rows = []; pg.docs.forEach(function(d){ rows.push(saneTrip({ id: d.id, ...d.data() })); }); return { rows: rows, next: pg.next, ordered: pg.ordered }; /* r118-و */
      },
      stampHeal: async function(uid){ /* r122 (ق١٢-٠١-٧٧ — ج١١): قوائم هذا الحساب ورحلاته التي بلا ختم تأخذ تاريخًا مرة واحدة — القائمة تاريخ أحدث مكان فيها، وما لا يُعرف تاريخه يُعدّ الأقدم. يعيد عدد ما أُرِّخ */
        const todo = []; const ls = await col('userCityLists').where('ownerId', '==', uid).get();
        ls.forEach(function(d){ const x = d.data() || {}; if (typeof x.updatedAt === 'number') return; let t = 0; const see = function(v){ const u = Number(v) || 0; if (u > t && u < Date.now() + 86400000) t = u; }; (Array.isArray(x.index) ? x.index : []).forEach(function(e){ if (e){ see(e.up); see(e.at); } }); Object.keys(x.categories || {}).forEach(function(k){ (((x.categories[k] || {}).places) || []).forEach(function(p){ if (p) see(p.updatedAt); }); }); todo.push(['userCityLists', d.id, t || MP_OLD_STAMP]); });
        const ts = await col('trips').where('ownerId', '==', uid).get(); ts.forEach(function(d){ if (typeof (d.data() || {}).updatedAt === 'number') return; todo.push(['trips', d.id, MP_OLD_STAMP]); });
        /* المراجعة المستقلة (٢): مستندًا مستندًا لا دفعة — الدفعة ذرّية وكل كتابة فيها تستهلك قراءات قواعد (isOwner · isSuspended) فتُرفض كلها بعد نحو عشرين، ومستند واحد ترفضه القاعدة (قائمة بصيغة قديمة لم تُفتح بعد) كان يُسقط تأريخ الحساب كله. المرفوض يُعدّ ولا يوقف؛ يُختم يوم يُحفظ. خطأ آخر (شبكة) يُعدّ فشلًا فتُعاد المحاولة عند الفتح التالي */
        const out = { dated: 0, denied: 0, failed: 0 };
        for (let i = 0; i < todo.length; i += 5){ await Promise.all(todo.slice(i, i + 5).map(function(x){ return col(x[0]).doc(x[1]).update({ updatedAt: x[2] }).then(function(){ out.dated++; }, function(e){ if (e && e.code === 'permission-denied') out.denied++; else { out.failed++; try{ mpSwallow(e, 'stamp heal doc'); }catch(_){} } }); })); }
        return out; },
      remove: function(tripId){ /* r118-ط (ص-٤ · مقيس R2-10c): حذف رحلة غير موجودة مرفوض (وقراءتها كذلك). عند الرفض يُسأل استعلام رحلاتي: إن لم تكن فيه فهي غير موجودة = منجَز؛ وإن كانت فالرفض حقيقي ويُرمى. */
        return col('trips').doc(tripId).delete().catch(async function(e){ if (!(e && e.code === 'permission-denied') || typeof currentUser === 'undefined' || !currentUser) throw e; const snap = await col('trips').where('ownerId', '==', currentUser.uid).get(); let there = false; snap.forEach(function(d){ if (d.id === tripId) there = true; }); if (there) throw e; }); },
      byOwner: function(uid){ return col('trips').where('ownerId', '==', uid).get(); },
      sharedWith: function(uid){ return col('trips').where('sharedWith', 'array-contains', uid).get(); }, /* ر٧٣-أب (٢) */
      visNow: async function(tripId){ /* r120 (ق١١-١٥-٠٦): كما في القوائم — وقراءة مرفوضة لرحلتي = الرحلة لم تعد في الخادم (قاعدة الرحلات لا تميّز الغائب لصاحبه؛ رحلته القائمة يقرؤها دائمًا) ⇒ null */ let d; try{ d = await col('trips').doc(tripId).get(); }catch(e){ if (e && e.code === 'permission-denied') return null; throw e; } if (!d.exists) return null; const x = d.data() || {}; return { public: x.public === true, sharedWith: Array.isArray(x.sharedWith) ? x.sharedWith.slice() : [], sharedWithNames: (x.sharedWithNames && typeof x.sharedWithNames === 'object') ? Object.assign({}, x.sharedWithNames) : {} }; },
      leaveShares: async function(uid){ /* r120 (ق١١-١٤-٢١ · قواعد v3.18 ٩) */ const FV = firebase.firestore.FieldValue; let left = 0; const snap = await col('trips').where('sharedWith', 'array-contains', uid).get();
        for (const d of snap.docs){ try{ const patch = { sharedWith: FV.arrayRemove(uid) }; patch['sharedWithNames.' + uid] = FV.delete(); await d.ref.update(patch); }catch(e){ left++; mpSwallow(e, 'leave trip share'); } } return left; },
      save: function(trip, extra, omit){ const p = stripCounters(Object.assign({}, trip, extra || {})); (omit || []).forEach(function(k){ delete p[k]; }); /* r120 (ق١١-١٥-٠٦): حفظ عادي لا يرسل الرؤية والمشاركة — ما في الخادم يبقى */ p.updatedAt = Date.now(); /* r122 (ج١١): ختم آخر حفظ */ return col('trips').doc(trip.id).set(p, { merge: true }); }, /* r118-ج: الرحلة تُرسل بلا عدّاداتها */
      publicByOwner: async function(uid){ const snap = await col('trips').where('ownerId', '==', uid).where('public', '==', true).get(); const rows = []; snap.forEach(function(d){ rows.push(saneTrip({ id: d.id, ...d.data() })); }); return rows; } /* r118-و */ // ر٧٢-أ-١ (إعادة البناء): رحلاته العامة لصفحة المنتقي
    },
    suspensions: {
      allIds: async function(){ const snap = await col('suspensions').get(); const ids = new Set(); snap.forEach(function(d){ ids.add(d.id); }); return ids; }, // ر٧٢-أ-١ب (المالك)
      set: function(uid, data){ return col('suspensions').doc(uid).set(data); },
      get: function(uid){ return col('suspensions').doc(uid).get(); }, /* ر٧٣-أب (٢) */
      markDeleted: function(uid){ return col('suspensions').doc(uid).set({ deleted: true, at: Date.now() }); }, /* r120 (ق١١-١٧-١٠ · قواعد v3.18 ١١): شاهد حذف الحساب — يكتبه صاحبه قبل حذف حساب الدخول؛ بعده ترفض القواعد كل كتابة باسمه */
      deletedList: async function(limit){ const snap = await col('suspensions').where('deleted', '==', true).limit(limit || 20).get(); const out = []; snap.forEach(function(d){ out.push({ uid: d.id, at: Number((d.data() || {}).at) || 0 }); }); return out; }, /* المالك: الحسابات المحذوفة بشاهدها */
      remove: function(uid){ return col('suspensions').doc(uid).delete(); }
    },
    warnings: { /* r120 (ق١١-٢٤-١٥ هـ · قواعد v3.18 ١٣): إنذارات المحتوى — يكتبها مالك التطبيق بعد التحقق، ويقرؤها صاحبها وحده */
      get: async function(uid){ const d = await col('warnings').doc(uid).get(); return d.exists ? d.data() : null; },
      all: async function(){ const snap = await col('warnings').get(); const out = {}; snap.forEach(function(d){ out[d.id] = d.data(); }); return out; }, /* المالك */
      set: function(uid, data){ return col('warnings').doc(uid).set(data); },
      remove: function(uid){ return col('warnings').doc(uid).delete(); }
    },
    // القرار ١ (٢٦ أغسطس): الإيقاف احتجاز كامل (العام + المشاركة بالاسم)، والرفع استعادة كاملة — البوابة البشرية هي قرار الرفع
    holdOrRestore: async function(snap, hold){
      if (snap.empty) return;
      let goneAcc = {}; if (!hold){ const heldIds = []; snap.forEach(function(doc){ const d = doc.data() || {}; if (d.suspended === true) (Array.isArray(d.sharedWithHeld) ? d.sharedWithHeld : (Array.isArray(d.sharedWith) ? d.sharedWith : [])).forEach(function(x){ heldIds.push(x); }); }); if (heldIds.length) goneAcc = await mpData.stats.accountsGone(heldIds); } /* r120 (ق١١-١٥-٠٤): كما في القوائم */
      const ops = [];
      snap.forEach(doc => {
        const d = doc.data();
        if (!hold && !(d && d.suspended === true)) return; /* r109-ب (المراجعة): الرفع على غير محتجز لا يكتب «خاصة» فوق ما عاد */
        if (hold && d && d.suspended === true) return; /* r109-ب: تكرار الإيقاف على موقوف لا يمحو ما حُفظ للرفع (publicHeld · sharedWithHeld) */
        const u = { suspended: hold };
        if (hold){
          u.sharedWithHeld = Array.isArray(d.sharedWith) ? d.sharedWith : [];
          u.sharedWith = [];
          u.publicHeld = d.public === true;
          u.public = false;
        } else {
          u.sharedWith = (Array.isArray(d.sharedWithHeld) ? d.sharedWithHeld : (Array.isArray(d.sharedWith) ? d.sharedWith : [])).filter(function(x){ return !goneAcc[x]; });
          Object.keys((d.sharedWithNames && typeof d.sharedWithNames === 'object') ? d.sharedWithNames : {}).forEach(function(x){ if (goneAcc[x]) u['sharedWithNames.' + x] = del(); });
          u.sharedWithHeld = del();
          u.public = d.publicHeld === true;
          u.publicHeld = del();
        }
        ops.push([doc.ref, u]);
      });
      for (let i = 0; i < ops.length; i += 400){ const batch = db.batch(); ops.slice(i, i + 400).forEach(function(o){ batch.update(o[0], o[1]); }); await batch.commit(); } /* r109-ب: دفعات من ٤٠٠ (حدّ Firestore ٥٠٠) */
    }
  };
})();

let visitCount = null;

/* عرض ملاحظة المكان — بتضيف "More/Less" تلقائيًا لو النص طويل، وتعرضه كامل من غير أي زر لو قصير */
function mpFixAreaDot(s){ s = String(s == null ? '' : s); const m = /^([.,;:!])([^\s.,;:!].*)$/.exec(s); if (!m || /[\u0600-\u06FF]/.test(s)) return s; return m[2] + m[1]; } // ب-٦ (قرار المالك): حيٌّ مهاجر كُتب في حقل يميني فجاءت نقطته أولًا → تُنقل إلى آخره؛ الحيّ وحده، اللاتيني وحده، علامة واحدة
function mpFixAreaPlaces(cats){ Object.keys(cats || {}).forEach(function(k){ (((cats[k] || {}).places) || []).forEach(function(p){ if (p && typeof p.area === 'string'){ const f = mpFixAreaDot(p.area); if (f !== p.area) p.area = f; } }); }); return cats; }
function mpStripBidi(str){ return String(str == null ? '' : str).replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, ''); } // ب-٥: علامات الاتجاه الخفية (تأتي مع النص المستورد) تقلب «7th arr.» إلى «.7th arr»
/* r123 (ق١٢-١٠-٠٤ — «ما هو خارج الكود لا يُترجم»): نص من خارج الكود (كتابة مستخدم · اسم مدينة أو مكان · رمز) يُطبع بين علامتَي العزل U+2068 … U+2069 — المترجم (mpArOf) لا يترجم ما بينهما ولو طابق الجدول، والجملة حوله تُترجم. الفارغ يبقى فارغًا */
function mpU(str){ const s = escapeHtml(str); return s ? '\u2068' + s + '\u2069' : s; } /* لنص يدخل HTML */
function mpUt(str){ const s = mpStripBidi(str); return s ? '\u2068' + s + '\u2069' : s; } /* لنص يُكتب بـtextContent أو في رسالة عابرة — بلا تهريب؛ علامة اتجاه داخل الاسم لا تُغلق العزل قبل آخره */
function mpUh(str){ return String(str == null ? '' : str).split(/([\u2068\u2069])/).map(function(x){ return (x === '\u2068' || x === '\u2069') ? x : escapeHtml(x); }).join(''); } /* r124: نص عادي فيه أسماء معزولة بـmpUt يدخل HTML — التهريب يبقي علامتَي العزل (escapeHtml وحدها تنزعهما) */
function mpUoff(str){ return String(str == null ? '' : str).replace(/[\u2068\u2069]/g, ''); } /* لكل نص يُقرأ من الصفحة ليُخزَّن أو يُصدَّر */
function escapeHtml(str){
  return mpStripBidi(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
async function loadVisitCount(){
  try{
    const __v = await mpData.analytics.getDoc('visits');
    visitCount = __v ? (__v.count || 0) : 0;
  }catch(e){ visitCount = null; }
}


// يفحص كل الأماكن بكائن links ويولّد معرّفًا لأي مكان قديم بلا معرّف (بأثر رجعي) — يُرجع true لو أي تغيير صار
function backfillPlaceIds(linksObj){
  let changed = false;
  Object.keys(linksObj || {}).forEach(subcatId => {
    const entry = linksObj[subcatId];
    if (!entry || !Array.isArray(entry.places)) return;
    entry.places.forEach(p => {
      if (!p.id){ p.id = generatePlaceId(); changed = true; }
    });
  });
  return changed;
}







async function loadOwnerUid(){
  try{
    const __t0 = performance.now(); const __app = await mpData.settings.app(); if (typeof logTiming === 'function') logTiming('[NET] first Firestore read (settings/app) in ' + Math.round(performance.now() - __t0) + 'ms'); /* د-٥ */
    ownerUid = __app ? (__app.ownerUid || null) : null;
  }catch(e){ ownerUid = null; }
}

// ===== وضع المالك (إعادة تصميم أ-٢، ١٦ أغسطس ٢٠٢٦) =====
// الصلاحية = تطابق currentUser.uid مع settings/app.ownerUid فقط. لا كلمة مرور، لا إيماءة، لا ?key=.
// "Hide/Show Tools" تفضيل عرض محلي بحت (localStorage) — لا يمس isOwner ولا الصلاحية الفعلية،
// فالحَكَم الحقيقي هو قواعد Firestore على الخادم.
const OWNER_TOOLS_HIDDEN_KEY = 'mypickz_owner_tools_hidden';



// تُستدعى من onAuthStateChanged بعد معرفة currentUser
function syncOwnerMode(){
  const wasOwner = isOwner;
  isOwner = !!(currentUser && ownerUid && currentUser.uid === ownerUid);
  if (isOwner && categoryTemplateStale) resetStaleCategoryTemplate(); // ر٧٠ط-٢
  if (wasOwner !== isOwner && typeof renderPlacesBody === 'function' && currentTab === 'Places') renderPlacesBody(); /* ر٧٣-أب (١): لا دليل موروثًا — الشاشة الحية تُعاد وحدها */
}


// يربط حساب Firebase الحالي كمالك معتمد لو لم يكن settings/app.ownerUid مربوطًا بعد (شبكة أمان للربط الأولي)
async function linkOwnerUid(){
  if (!currentUser) return; const __who = currentUser.uid, __gen = mpSessionGen;
  try{
    const __app2 = await mpData.settings.app(); if (!mpSameUser(__who, __gen)) return; /* r120 */
    const savedUid = __app2 ? __app2.ownerUid : null;
    if (savedUid && savedUid !== __who) return; // مالك مربوط أصلًا بحساب آخر — لا نلمسه تلقائيًا
    /* r118-ح (ق١١-١٢-٠١): بريد المالك لا يُكتب في settings/app (مستند مقروء للجميع) — لا كود ولا قاعدة يقرؤه؛ والحقل القائم يُحذف عند أول دخول للمالك. الكتابة فقط عند الربط الأول أو لحذف الحقل. */
    if (savedUid && !(__app2 && ('ownerEmail' in __app2))){ ownerUid = __who; return; }
    await mpData.settings.mergeApp({ ownerUid: __who, ownerEmail: mpData.fieldDelete() });
    if (mpSameUser(__who, __gen)) ownerUid = __who;
  }catch(e){ /* صامت */ }
}

/* ═══ r109 (المراجعة · مانع): باب واحد للكتابات التي يعرضها السوق — بعد نجاح كل واحدة يُخبَر المجتمع (cmWrote) فيُسقط من ذاكرة جلسته ما لم يعد يُصدَّق. الجدول هو المرجع: كتابة جديدة على trips / userCityLists / userCityListCats / communityProfiles تُضاف هنا (تدقيق §38 يوقف البناء إن غابت). المشاهدات (bumpView ×3) وعدّاد المتابعين (follows.set) خارجه قصدًا: لا يغيّران ما يظهر ولا من يظهر، وعدّادهما يلحق مع القراءة التالية. ═══ */
const MP_MARKET_WRITES = [
  ['bookmarks', 'toggleList', function(a, v){ return ['lists', a[1] + '_' + a[2], 'count', a[1], v === 'counted' ? 1 : v === 'uncounted' ? -1 : 0]; }], /* r122 (المراجعة المستقلة ٦): عدّاد صف تحرّك — الصف يُحدَّث في مكانه وصفحات السوق المحمَّلة تبقى (كان التفضيل يُسقطها فتعود الصفحة الأولى وحدها) */
  ['tripSaves', 'toggle', function(a, v){ return ['trips', a[1], 'count', null, v === 'counted' ? 1 : v === 'uncounted' ? -1 : 0]; }],
  ['profiles', 'merge', function(a){ return ['users', a[0], true, a[0]]; }],
  ['profiles', 'touch', function(a){ return ['users', a[0], true, a[0]]; }], /* r152: ختم «آخر تحديث» — شبكة المنتقين تقرأ من جديد */
  ['profiles', 'remove', function(a){ return ['users', a[0], true, a[0]]; }],
  ['communityProfiles', 'set', function(a){ return ['users', a[0], true, a[0]]; }],
  ['cityLists', 'save', function(a){ return ['lists', a[0] + '_' + a[1], !!(a[2] && a[2].public === true), a[0]]; }],
  ['cityLists', 'repairVisibility', function(a){ return ['lists', '', false, String((a[0] || [])[0] || '').split('_')[0]]; }],
  ['cityLists', 'dropCategoryKeys', function(a){ return ['lists', a[0] + '_' + a[1], false, a[0]]; }],
  ['cityLists', 'remove', function(a){ return ['lists', a[0] + '_' + a[1], false, a[0]]; }],
  ['cityLists', 'removeOrphanCats', function(a){ return ['lists', '', false, a[0]]; }],
  ['cityLists', 'setNicknameAll', function(a){ return ['lists', '', true, a[0]]; }],
  ['trips', 'save', function(a){ return ['trips', a[0] && a[0].id, !!(a[0] && a[0].public === true), (a[1] && a[1].ownerId) || (a[0] && a[0].ownerId) || null]; }],
  ['trips', 'remove', function(a){ return ['trips', a[0], false, null]; }],
  ['', 'holdOrRestore', function(){ return ['all', '', true, null]; }],
  ['cityLists', 'holdAll', function(){ return ['all', '', true, null]; }]
];
MP_MARKET_WRITES.forEach(function(w){ const o = w[0] ? mpData[w[0]] : mpData, f = o && o[w[1]]; if (typeof f !== 'function') return;
  o[w[1]] = function(){ const a = arguments; return Promise.resolve(f.apply(this, a)).then(function(v){ try{ if (typeof cmWrote === 'function') cmWrote.apply(null, w[2](a, v)); }catch(_){} return v; }); }; });
