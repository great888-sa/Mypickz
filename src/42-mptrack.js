/* =========================================================
   0.7) mpTrack — وحدة القياس الميداني (أ-٣ الطبقة ٣-أ · A3-L3-r1)
   تجميع بالذاكرة ← دفعة واحدة كل ٦٠ث + عند الإخفاء/pagehide.
   القيود من قواعد v3.3.1 حرفيًا: زيادة ١..٥٠ لكل حقل (seconds ≤٧٢٠٠)،
   معرّفات lowercase، المدينة الحقيقية تُتحقق محليًا وإلا 'all'.
   الميزانية: تباطؤ بعد ١٥ كتابة · مقعد محجوز لإغلاق الجلسة · سقف صلب ٣٠.
   كل فشل صامت دائمًا ولا يُسجَّل بمصيدة الأخطاء (منع التضخيم الذاتي).
   ========================================================= */
/* r120 (ق١١-١٨-٢٠ · ٢٥ — المحور ٥): يوم الإحصاء واحد في كل كتابة وقراءة — **يوم الرياض (UTC+3، بلا توقيت صيفي)**. كان أربعة مواضع بيوم UTC وموضع بيوم الجهاز، فاليوم الواحد يُقرأ بتعريفين.
   القاعدة تقبل يوم الخادم أو ما قبله أو ما بعده (dayNear) وأسبوعه كذلك (weekNear) — ويوم الرياض داخلهما دائمًا (حُسب لـ٩٦٠٠ ساعة). تغيير المنطقة هنا وحده. */
const MP_STATS_TZ_MS = 3 * 3600000;
function mpDayKey(ms){ return new Date((typeof ms === 'number' ? ms : Date.now()) + MP_STATS_TZ_MS).toISOString().slice(0, 10); }
function mpWeekKey(ms){ /* معرّف الأسبوع = تاريخ أحده بيوم الرياض */ const d = new Date((typeof ms === 'number' ? ms : Date.now()) + MP_STATS_TZ_MS); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - d.getUTCDay() * 864e5).toISOString().slice(0, 10); }
const mpTrack = (function(){
  const FLUSH_MS = 60000, SLOW_AFTER = 15, HARD_CAP = 30, ERR_CAP = 20;
  const buf = new Map();
  let writesUsed = 0, errUsed = 0, slowFactor = 1, timer = null, busy = false;
  let sessStart = Date.now(), sessDepth = 0, closed = false;
  /* r121 (ق١٢-٠١-٠٥ · أ-٨ · أ-١٩): الزيارة — تبدأ بظهور التطبيق أول مرة أو بعد غياب ثلاثين دقيقة فأكثر؛ والعودة قبل ذلك من الزيارة نفسها (فتح مكان في خرائط جوجل يُخفي التطبيق — كانت كل عودة منه تُعدّ جلسة).
     بلا مؤقّت: لحظة الاختفاء تُحفظ على الجهاز (mp_visit) وتُقارَن بلحظة الظهور — فإغلاق التطبيق وفتحه خلال المهلة من الزيارة نفسها. c: عُدّت الزيارة للتطبيق · s: حسابات عُدّت لها زيارة · d: باب أول وصول إلى محتوى كل حساب (مصدر المتابعين — أ-١٣). */
  const VISIT_GAP_MS = 30 * 60000, VISIT_KEY = 'mp_visit', VISIT_MAX = 200; let visit = null;
  function visitRead(){ try{ const v = JSON.parse(localStorage.getItem(VISIT_KEY) || 'null'); return (v && typeof v === 'object' && v.t0 > 0) ? v : null; }catch(_){ return null; } }
  function visitKeep(){ try{ localStorage.setItem(VISIT_KEY, JSON.stringify(visit)); }catch(_){} }
  function visitOpen(){ const now = Date.now(), st = visitRead(), v = (st && (!visit || (st.h || 0) >= (visit.h || 0))) ? st : visit; const map = function(o){ return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; };
    if (v && v.h > 0 && now >= v.h && now - v.h < VISIT_GAP_MS) visit = { t0: v.t0, h: 0, c: (typeof v.c === 'string') ? v.c : '', u: String(v.u || ''), s: map(v.s), d: map(v.d) }; else { visit = { t0: now, h: 0, c: '', u: '', s: {}, d: {} }; try{ if (typeof mpVisitNew === 'function') mpVisitNew(); }catch(_){} /* ق١٢-٠١-٠٧ (أ-٣٤): زيارة جديدة — حارس «مرة لكل مصدر» يبدأ من جديد (عند الإقلاع لم يُعرَّف بعد وهو فارغ) */ }
    visitKeep(); return visit; }
  function visitAccount(uid, door){ /* وصول إلى محتوى حساب في هذه الزيارة ⇒ true أول مرة فيها · وبابه الأول يُحفظ */ try{ if (!visit) visitOpen(); const me = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : ''; if (visit.u !== me){ visit.u = me; visit.s = {}; visit.d = {}; } /* حساب آخر على الجهاز في الزيارة نفسها: زياراته وأبوابه له */ const D = (door === 'link' || door === 'curator') ? door : 'community'; if (!visit.d[uid] && Object.keys(visit.d).length < VISIT_MAX) visit.d[uid] = D; let first = false; if (!visit.s[uid] && Object.keys(visit.s).length < VISIT_MAX){ visit.s[uid] = 1; first = true; } visitKeep(); return first; }catch(_){ return false; } }
  function visitDoor(uid){ try{ const me = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : ''; return (visit && visit.u === me && visit.d[uid]) || 'curator'; }catch(_){ return 'curator'; } }
  function forget(){ /* خروج من الحساب: ما على الجهاز من «مَن زرتُ اليوم» و«ما عُدّ اليوم» لا يبقى بعدي (المراجعة المستقلة ٨) — بداية الزيارة ولحظة اختفائها تبقيان */ try{ localStorage.removeItem(ONCE_KEY); }catch(_){} try{ if (visit){ visit.u = ''; visit.s = {}; visit.d = {}; visitKeep(); } }catch(_){} }
  const ONCE_KEY = 'mp_once', ONCE_MAX = 400;
  function dayOnce(kind, id){ /* r121 (أ-٧ · أ-٢٠): مرة للجهاز والحساب في يوم الإحصاء — مذكّرة واحدة تُصفَّر بتبدّل اليوم أو الحساب؛ ما زاد على سقفها يُعدّ بلا تذكير */
    try{ const day = mpDayKey(), u = (typeof currentUser !== 'undefined' && currentUser) ? currentUser.uid : ''; let m = null; try{ m = JSON.parse(localStorage.getItem(ONCE_KEY) || 'null'); }catch(_){}
      if (!m || m.d !== day || m.u !== u || !m.s || typeof m.s !== 'object') m = { d: day, u: u, s: {} };
      const k = kind + ':' + id; if (m.s[k]) return false; if (Object.keys(m.s).length < ONCE_MAX){ m.s[k] = 1; try{ localStorage.setItem(ONCE_KEY, JSON.stringify(m)); }catch(_){} } return true; }catch(_){ return true; } }
  /* r121 (أ-٢١ — تحمّل قواعد v3.18 في الدقائق بين رفع البناء ونشر v3.19): مستند فيه مفتاح جديد ترفضه القواعد المنشورة كله، والرفض يحذفه من الطابور بما فيه من عدّ قائم.
     العلاج عند الرفض وحده (لا كلفة على الطريق السليم): المستند المرفوض الذي فيه مفتاح جديد يُعاد بمفاتيحه القديمة وحدها؛ فإن قُبل ثبت أن المانع هو المفتاح الجديد — يسقط وحده، وتتوقف المفاتيح الجديدة لبقية الجلسة (لا تدخل الطابور ولا تُرسل). الجلسة التالية تجرّب من جديد. */
  const NEW19 = { stats_curators: { bm_list: 1, bm_trip: 1, copy_list: 1, copy_trip: 1, from_community: 1, from_link: 1, from_curator: 1, place_open: 1, fol_community: 1, fol_link: 1, fol_curator: 1, place_bm: 1, visitor_day: 1, visit_day: 1 }, stats_trips: { open_app: 1, open_community: 1, open_curator: 1 }, stats_places: { save: 1, bm: 1 }, stats_lists: { place_open_w: 1 },
    events: { pub_list_open: 1, pub_trip_open: 1, acct_open: 1, curator_open: 1, list_bm: 1, trip_bm: 1, place_bm: 1, list_copy: 1, trip_copy: 1, place_save: 1, follow_add: 1 } };
  let newHold = false;
  function newGroup(path){ const m = /^(stats_curators|stats_trips|stats_places|stats_lists)\//.exec(path); return m ? m[1] : (/^analytics\/events_/.test(path) ? 'events' : ''); }
  function isNewKey(path, k){ const g = newGroup(path); return !!(g && NEW19[g][k]); }
  function newDrop(path){ const f = buf.get(path); if (!f) return; for (const k in f){ if (isNewKey(path, k)) delete f[k]; } if (!Object.keys(f).length) buf.delete(path); }
  function newHoldOn(){ newHold = true; Array.from(buf.keys()).forEach(newDrop); }
  async function oldOnly(w, okW){ /* ⇒ 1: المستند لا يُحذف من الطابور — قُبل قديمه وحده، أو لم يكن في حصّته إلا جديد فسقط الجديد وحده وبقي ما لم يُرسل من قديمه (المراجعة المستقلة ١) · 2: خطأ عابر: يبقى · 0: لا مفتاح جديد فيه، أو رُفض قديمه أيضًا (المانع غير المفتاح) */
    const path = w[0], olds = {}; let had = false; for (const k in w[1]){ if (isNewKey(path, k)) had = true; else olds[k] = w[1][k]; }
    if (!had) return 0;
    if (!Object.keys(olds).length){ if (/^analytics\/events_/.test(path)) newHoldOn(); /* مستند الأحداث لا شرط عليه غير القاعدة نفسها: رفض مفتاحه الجديد كافٍ للتوقف */ else newDrop(path); return 1; }
    const oi = {}; for (const k in olds) oi[k] = firebase.firestore.FieldValue.increment(olds[k]); /* إعادة للمستند نفسه — لا تُحسب من ميزانية الجلسة (المراجعة المستقلة ٩: كانت تأكل مقعد الإغلاق المحجوز) */
    try{ await mpData.analytics.batchInc([[path, oi]]); }catch(e3){ return (e3 && e3.code === 'permission-denied') ? 0 : 2; }
    okW.push([path, olds]); newHoldOn(); return 1; }
  let diag = null; /* يُسند بنسخة الاختبار فقط (أسفل الملف) */
  const dayStr = function(){ return mpDayKey(); }; /* r120: كان يوم الجهاز */
  const cityOkId = function(){ /* v3.13 (ر٧٣-ب): المدينة الحقيقية = معرّف المعجم أو الجزيرة من «مدني» (المدينة المفتوحة بالأماكن) — غيرها 'all' */
    const id = String(typeof cityListCityId !== 'undefined' && cityListCityId ? cityListCityId : '');
    if (!/^(\d{3,9}|i_[a-z0-9_]{2,30})$/.test(id)) return 'all';
    const mine = (typeof allCities === 'function') ? allCities() : [];
    return mine.some(function(c){ return c && c.id === id; }) ? id : 'all'; };
  const catSlug = function(s){ if (/^tk:/i.test(String(s || ''))) return 'all'; /* r115 (مراجعة مستقلة): تصنيف قائمة مستورَدة معرّفه «tk:اسم قائمة المستخدم في Google» — اسم خاص لا يدخل معرّف مستند القياس */ const v = String(s || 'all').toLowerCase().replace(/[^a-z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40); return v || 'all'; };
  function add(path, field, n){
    try{
      if (newHold && isNewKey(path, field)) return; /* r121 (أ-٢١): القواعد المنشورة لا تقبل المفاتيح الجديدة بعد */
      let f = buf.get(path); if (!f){ f = {}; buf.set(path, f); }
      f[field] = (f[field] || 0) + (n || 1);
      schedule();
    }catch(_){}
  }
  /* r115-د (١): حدث بعدد (استيراد N مكانًا). القاعدة تقبل ≤ ٥٠ للمفتاح في الكتابة الواحدة، و flush يرسل الباقي في الدورات التالية؛
     ما لم يُرسل قبل إغلاق الصفحة يبقى على الجهاز (mp_track_carry) ويُضاف عند الإقلاع التالي — فيُحسب في يوم إرساله. */
  /* r116-ح (دَين carry-tabs — المراجعة المستقلة): المحمول كان كائنًا واحدًا لكل التبويبات — تبويب ثانٍ يُفتح وفي الأول باقٍ لم يُرسل يتبنّاه ويعدّه مرة أخرى، وكل حفظ يكتب فوق حفظ الآخر.
     الآن حصّة لكل تبويب بمعرّفه: { <تبويب>: { مفتاح: عدد, t: آخر لمسة } } — الحفظ قراءة ثم تعديل حصّتي وحدها، والتبنّي عند الإقلاع لحصص توقّفت لمستها (تبويب أُغلق) لا لحصّة تبويب حيّ ما زال يرسلها. الصيغة القديمة (مفتاح ← عدد) تُتبنّى مرة. */
  const CARRY_KEY = 'mp_track_carry'; let carry = {}; const CARRY_SID = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); const CARRY_STALE_MS = 10 * 60 * 1000; /* حصّة لم تُلمس منذ عشر دقائق = تبويبها لم يعد يرسل (التبويب الحيّ يلمسها مع كل دورة إرسال) */
  const carryPath = function(){ return 'analytics/events_' + dayStr() + '__all__all'; };
  function carryRead(){ try{ const o = JSON.parse(localStorage.getItem(CARRY_KEY) || '{}'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; }catch(_){ return {}; } }
  function carryWrite(all){ try{ if (Object.keys(all).length) localStorage.setItem(CARRY_KEY, JSON.stringify(all)); else localStorage.removeItem(CARRY_KEY); }catch(_){} }
  function carrySave(){ const all = carryRead(); const mine = {}; Object.keys(carry).forEach(function(k){ if (carry[k] > 0) mine[k] = carry[k]; }); if (Object.keys(mine).length){ mine.t = Date.now(); all[CARRY_SID] = mine; carrySeen = true; } else { delete all[CARRY_SID]; carrySeen = false; } carryWrite(all); }
  function carryBeat(){ /* r116 (المراجعة المستقلة ٤): تبويب حيّ قد لا يرسل عشر دقائق (الإرسال يتباعد مع كثرة الكتابات، والمخفيّ يُبطَّأ) فتبدو حصّته متروكة فيتبنّاها تبويب آخر ثم يرسلها هو أيضًا. نبضة كل دقيقتين تلمس حصّة غير فارغة؛ وإن وُجدت حصّتي قد زالت من الجهاز (تبنّاها غيري وأنا مجمَّد) أُسقط ما في طابوري منها ولا أرسله. */
    try{ const has = Object.keys(carry).some(function(k){ return carry[k] > 0; }); if (!has) return 'empty'; const all = carryRead(); if (carrySeen && !all[CARRY_SID]){ buf.forEach(function(f, path){ if (!/\/events_[^/]*__all__all$/.test(path)) return; Object.keys(carry).forEach(function(k){ if (f[k] > 0){ f[k] = Math.max(0, f[k] - carry[k]); if (!f[k]) delete f[k]; } }); if (!Object.keys(f).length) buf.delete(path); }); carry = {}; carrySeen = false; return 'dropped'; } carrySave(); return 'beat'; }catch(_){ return 'err'; } }
  let carrySeen = false; /* حصّتي كُتبت على الجهاز مرة على الأقل — غيابها بعد ذلك يعني أن تبويبًا آخر تبنّاها */
  try{ setInterval(carryBeat, 120000); }catch(_){}
  function carryLoad(){ /* عند الإقلاع: ما تركه تبويب أُغلق يدخل طابوري وحصّتي مرة واحدة (حصّته تُمحى في الكتابة نفسها) — نداء ثانٍ لا يجد ما يتبنّاه */
    try{ const all = carryRead(); const take = {}; let changed = false;
      Object.keys(all).forEach(function(id){ if (id === CARRY_SID) return; const b = all[id];
        if (typeof b === 'number'){ if (CARRY_OK[id] && b > 0) take[id] = (take[id] || 0) + Math.round(b); delete all[id]; changed = true; return; } /* الصيغة القديمة — والمفتاح الغريب يُمحى */
        if (!b || typeof b !== 'object'){ delete all[id]; changed = true; return; }
        if (Date.now() - (+b.t || 0) < CARRY_STALE_MS) return; /* تبويب حيّ: حصّته له */
        Object.keys(b).forEach(function(k){ if (k !== 't' && CARRY_OK[k] && b[k] > 0) take[k] = (take[k] || 0) + Math.round(b[k]); }); delete all[id]; changed = true; });
      if (!changed) return; carryWrite(all); Object.keys(take).forEach(function(k){ carry[k] = (carry[k] || 0) + take[k]; add(carryPath(), k, take[k]); }); carrySave();
    }catch(_){} }
  function carryDrop(path){ /* مستند المحمول رفضته القواعد: لا يبقى على الجهاز ليعود مع كل إقلاع */ if (!/\/events_[^/]*__all__all$/.test(path)) return; for (const k in carry) delete carry[k]; carrySave(); }
  function carrySent(path, portions){ /* ما كُتب فعلًا يُطرح من المحمول */ if (!/\/events_[^/]*__all__all$/.test(path)) return; let ch = false; for (const k in portions){ if (carry[k] > 0){ carry[k] = Math.max(0, carry[k] - portions[k]); ch = true; } } if (ch) carrySave(); }
  const CARRY_OK = { import_place: 1, import_suggest_kept: 1, import_suggest_changed: 1 }; /* r115 (مراجعة مستقلة): ما يُحمل على الجهاز مفاتيح معلومة تقبلها القواعد — مفتاح غريب في ذاكرة الجهاز كان يدخل الطابور ويُرفض ويعود مع كل إقلاع */
  function count(event, n){ try{ n = Math.max(0, Math.round(+n || 0)); if (!n || !CARRY_OK[event]) return; carry[event] = (carry[event] || 0) + n; carrySave(); add(carryPath(), event, n); }catch(_){} }
  /* r117-أ (ق١١-١١-١٥ · قواعد v3.16): عدّاد «saved by» مربوط بسجل الحافظ — يُعدّ الشخص مرة لكل مكان مهما تعدّدت القوائم التي حفظه منها (كان: مرة لكل مصدر، وبكتابة حرّة تُزوَّر).
     savedBy ⇒ { id: معرّف العدّاد, counted: هل عُدّ الآن } — أو null إن تعذّر (بلا رابط · بلا مستخدم · فشل الكتابة). النسخة تحمل id علامةً (source.cnt) فيُعرف عدّادها عند حذفها ولو تغيّر رابطها.
     savedByDrop ⇒ true إن نقص العدّاد وحُذف السجل · false: لا سجل لي أو لا عدّاد يُنقص · null: خطأ عابر (المستدعي يعيد المحاولة لاحقًا). savedByBack ⇒ نسخة عادت إلى قائمتي بعلامتها (تراجع): تُعدّ من جديد إن لم يكن سجلي قائمًا.
     المدينة (cityId) تُحمل عند إنشاء العدّاد فقط — للرائج في المدينة (r116-أ). */
  function savedBy(uid, url, name, cityId){ const u = String(url || '').slice(0, 400), nm = String(name || 'Place').slice(0, 120); if (!uid || !url) return Promise.resolve(null);
    return sha16(String(url)).then(function(hex){ if (!hex) return null; return mpData.placeCounts.bind(uid, hex, nm, u, cityId).then(function(counted){ if (counted){ try{ if (typeof popularBump === 'function') popularBump(u, 1, cityId, nm); }catch(_){} } return { id: hex, counted: !!counted }; }); }).catch(function(){ return null; }); }
  function savedByDrop(uid, id, url, name, cityId){ if (!uid || !/^[a-f0-9]{16}$/.test(String(id || ''))) return Promise.resolve(false);
    return mpData.placeCounts.unbind(uid, String(id)).then(function(done){ if (done){ try{ if (typeof popularBump === 'function') popularBump(String(url || '').slice(0, 400), -1, cityId, String(name || 'Place').slice(0, 120)); }catch(_){} } return !!done; }).catch(function(){ return null; }); }
  function savedByBack(uid, id, url, name, cityId){ const u = String(url || '').slice(0, 400), nm = String(name || 'Place').slice(0, 120); if (!uid || !u || !/^[a-f0-9]{16}$/.test(String(id || ''))) return Promise.resolve(false);
    return mpData.placeCounts.has(uid, String(id)).then(function(mine){ if (mine) return false; return mpData.placeCounts.bind(uid, String(id), nm, u, cityId).then(function(counted){ if (counted){ try{ if (typeof popularBump === 'function') popularBump(u, 1, cityId, nm); }catch(_){} } return !!counted; }); }).catch(function(){ return false; }); }
  function portionsOf(fields){ /* ما يُرسل من مستند في كتابة واحدة: ≤ ٥٠ للمفتاح (٧٢٠٠ للثواني) و≤ ٦ مفاتيح — r115-ب: القاعدة تقبل تحديث ٦ مفاتيح على الأكثر، والسابع كان يُسقط الدفعة كلها صامتًا؛ الباقي للدورة التالية */
    const out = {}; let nk = 0; for (const k in fields){ if (nk >= 6) break; const portion = Math.min(fields[k], (k === 'seconds') ? 7200 : 50); if (portion >= 1){ out[k] = portion; nk++; } } return out; }
  function schedule(){
    if (timer) return;
    timer = setTimeout(function(){ timer = null; flush(false); }, FLUSH_MS * slowFactor);
  }
  async function flush(isFinal){
    if (busy) return; busy = true; carryBeat(); /* r116: قبل كل إرسال — حصّة تبنّاها تبويب آخر لا تُرسل من هنا */
    try{
      if (db && buf.size > 0){
        const maxAllowed = isFinal ? HARD_CAP : (HARD_CAP - 1); /* مقعد محجوز */
        let room = maxAllowed - writesUsed;
        if (room > 0){
          const __entries = []; const written = [];
          for (const entry of buf){
            if (room <= 0) break;
            const path = entry[0], fields = entry[1];
            if (/^stats_(lists|trips|places|curators)\//.test(path) && !(typeof currentUser !== 'undefined' && currentUser)) continue; /* r120 (ق١١-١٤-٠٥ · قواعد v3.18 ٢ — مقيس): هذه المخازن للموقّعين. عدٌّ في الطابور والمستخدم خرج يبقى حتى يعود موقّع — كان يُرسل فيُرفض فيُسقط */
            const portions = portionsOf(fields), inc = {}; let any = false;
            for (const k in portions){ inc[k] = firebase.firestore.FieldValue.increment(portions[k]); any = true; }
            if (!any){ buf.delete(path); continue; }
            __entries.push([path, inc]);
            written.push([path, portions]); room--;
          }
          if (written.length > 0){
            let okW = written;
            try{ await mpData.analytics.batchInc(__entries); writesUsed += written.length; }
            catch(e){ /* r115 (مراجعة مستقلة): الدفعة ذرّية — مستند واحد ترفضه القواعد كان يُسقطها كلها في كل دورة فيقف القياس لبقية الجلسة. عند رفض الصلاحية يُكتب كلٌّ وحده: المرفوض يُحذف من الطابور، وغيره يُكتب. وأي خطأ آخر (انقطاع) يبقى كما كان: يُعاد لاحقًا */
              if (!(e && e.code === 'permission-denied')) throw e;
              okW = [];
              for (let i = 0; i < __entries.length; i++){ writesUsed++; try{ if (__entries.length === 1) throw e; await mpData.analytics.batchInc([__entries[i]]); okW.push(written[i]); }catch(e2){ if (e2 && e2.code === 'permission-denied'){ if (await oldOnly(written[i], okW)) continue; /* r121 (أ-٢١): قُبل بقديمه وحده، أو خطأ عابر */ buf.delete(written[i][0]); carryDrop(written[i][0]); } } }
            }
            for (const w of okW){
              const f = buf.get(w[0]); if (!f) continue;
              for (const k in w[1]){ f[k] -= w[1][k]; if (f[k] <= 0) delete f[k]; }
              carrySent(w[0], w[1]);
              if (Object.keys(f).length === 0) buf.delete(w[0]);
            }
            if (writesUsed >= SLOW_AFTER && slowFactor < 32) slowFactor *= 2; /* تباطؤ تدريجي */
            if (diag) diag('[MP] flushed ' + written.length + ' doc(s) — session total ' + writesUsed + (slowFactor > 1 ? ' (slow x' + slowFactor + ')' : ''));
          }
        }
      }
    }catch(_){ /* صامت دائمًا */ }
    busy = false;
    if (buf.size > 0) schedule();
  }
  function hit(event, opts){
    try{
      opts = opts || {};
      const personal = !!opts.personal;
      const city = personal ? 'all' : ((opts.city && /^(\d{3,9}|i_[a-z0-9_]{2,30})$/.test(String(opts.city))) ? String(opts.city) : cityOkId()); /* v3.13: المدينة بالنمط وإلا all */
      const cat = personal ? 'all' : catSlug(opts.cat);
      add('analytics/events_' + dayStr() + '__' + city + '__' + cat, event, 1);
      if (!personal && opts.depth) sessDepth++; /* r121 (ق١٢-٠١-١٢ ٦): مخزن الساعات (analytics/hours_*) لا يُكتب — خرجت بطاقته فصار بلا قارئ */
    }catch(_){}
  }
  function statsCurator(uid, field){ // r72p (M4.25 ٩): إحصاء المنتقي — page_view · follow · contact_click · ref_social · ref_card · export · save (v3.14 · ب-٢-١: الحفظ بإسناد لمنتقٍ، يوميًّا)
    try{ if (!uid || !/^[A-Za-z0-9]{20,40}$/.test(uid)) return; const day = mpDayKey();
      if (field === 'page_view'){ const k = 'mp_cv_' + uid + '_' + day; try{ if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); }catch(_){} } // مرة لكل زائر يوميًّا
      add('stats_curators/' + uid + '__' + day, field, 1);
      if (field === 'page_view'){ const ref = (new URLSearchParams(location.search).get('ref') || '').toLowerCase(); if (/^(ig|tt|sc)$/.test(ref)) add('stats_curators/' + uid + '__' + day, 'ref_social', 1); else if (/^(card|qr|link)$/.test(ref)) add('stats_curators/' + uid + '__' + day, 'ref_card', 1); }
    }catch(_){}
  }
  function accountArrive(uid, door){ /* r121 (أ-٧ · أ-٨ · أ-١٣ · قواعد v3.19 ١): موقّع وصل إلى محتوى عام لحساب غيره — visit_day مرة للحساب في الزيارة · visitor_day مرة للجهاز في يومه · والباب الأول يُحفظ لمصدر المتابعين */
    try{ if (!uid || !/^[A-Za-z0-9]{20,40}$/.test(uid)) return; const p = 'stats_curators/' + uid + '__' + mpDayKey();
      if (visitAccount(uid, door)) add(p, 'visit_day', 1);
      if (dayOnce('vd', uid)) add(p, 'visitor_day', 1);
    }catch(_){}
  }
  function statsCard(uid, cardId){ /* r116-هـ (دَين stats_cards: قاعدة بلا كاتب): وصول برمز بطاقة المشاركة — المستند «صاحب البطاقة__البطاقة» والمفتاح view_total؛ مرة للجهاز في اليوم لكل بطاقة. القاعدة تقبل الكتابة بلا توقيع (الماسح زائر غالبًا). */
    try{ if (!/^[A-Za-z0-9]{20,40}$/.test(String(uid)) || !/^[A-Za-z0-9_-]{4,40}$/.test(String(cardId))) return false; const k = 'mp_cardv_' + uid + '_' + cardId, day = dayStr(); try{ if (localStorage.getItem(k) === day) return false; localStorage.setItem(k, day); }catch(_){} add('stats_cards/' + uid + '__' + cardId, 'view_total', 1); add('stats_cards/' + uid + '__w_' + mpWeekKey(), 'view_total', 1); /* r121 (أ-١٦ · قواعد v3.19 ٤): ومستند أسبوع صاحبها — «وصل بالبطاقة» بفترته */ return true; }catch(_){ return false; }
  }
  function statsCity(cityId, field){ // r72m (M4.25 ١١): مدينة × يوم — open · place_added · trip_built (مدن الدليل فقط: معرّف صغير بلا mylist_)
    try{ if (!cityId || /^mylist_/.test(cityId) || !/^[a-z0-9_-]{1,40}$/.test(cityId)) return; const day = mpDayKey(); add('stats_cities/' + cityId + '__' + day, field, 1); }catch(_){}
  }
  function statsList(listId, field, opts){
    try{
      if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(listId))) return;
      add('stats_lists/' + listId, field, 1); // r72m (M4.25 ٩): مفاتيح §١٧-ج — open_app · open_community · open_curator · copy_from (لا open_total)
      if (opts && opts.daily) add('stats_lists/' + listId + '__' + mpDayKey(), field, 1); // ب-٢-١: نسخة يومية للمفتاح (المعرّف اليومي مسموح بالقواعد منذ v3.3) — نمو الحفظ بالقائمة لـMy stats
    }catch(_){}
  }
  function statsCityWeek(listId){ /* r121 (ق١٢-٠١-٠٨ · قواعد v3.19 ١٠): مكان تُصفّح في مدينة هذه القائمة — على مستند أسبوعها، مرة للقائمة على الجهاز في اليوم (بلاطة «مدن» تسأل: هل تُصفّح فيها مكان؟ فلا يلزمها أكثر) */
    try{ if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(listId)) || String(listId).indexOf('__') >= 0) return; if (!dayOnce('cw', listId)) return; add('stats_lists/' + listId + '__w_' + mpWeekKey(), 'place_open_w', 1); /* المعرّف الأسبوعي «القائمة__w_تاريخ الأحد» — كمستند البطاقة الأسبوعي (المراجعة المستقلة ١: معرّف «القائمة__تاريخ الأحد» يومي في القاعدة ونافذته أمس · اليوم · غدًا) */ }catch(_){}
  }
  function statsTrip(tripId, field){
    try{
      if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(tripId))) return;
      add('stats_trips/' + tripId, field, 1); // r72m (M4.25 ٩): view_total فقط
    }catch(_){}
  }
  /* r121 (أ-١٠ · أ-١١ · أ-١٣ · قواعد v3.19 ١ و٢): مفاتيح الأبواب — جدول واحد حرفيّ (الفحص الثابت يطابقه بقائمة القواعد): from = «فُتح من» اليومي على مستند صاحب المحتوى · fol = مصدر المتابع · trip = باب الرحلة بمفاتيح القائمة نفسها */
  const DOOR_KEYS = { from: { community: 'from_community', link: 'from_link', curator: 'from_curator' }, fol: { community: 'fol_community', link: 'fol_link', curator: 'fol_curator' }, trip: { community: 'open_community', link: 'open_app', curator: 'open_curator' } };
  function doorKey(kind, door){ const t = DOOR_KEYS[kind] || {}; return t[door] || t.community || ''; }
  function curatorDoor(uid, kind, door){ const k = (kind === 'from' || kind === 'fol') ? doorKey(kind, door) : ''; if (k) statsCurator(uid, k); }
  function tripDoor(tripId, door){ try{ if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(tripId))) return; add('stats_trips/' + tripId, doorKey('trip', door), 1); }catch(_){} }
  const shaCache = {};
  async function sha16(url){
    try{
      if (shaCache[url]) return shaCache[url];
      const bytes = new TextEncoder().encode(String(url));
      const h = await crypto.subtle.digest('SHA-256', bytes);
      const hex = Array.from(new Uint8Array(h)).map(function(b){ return b.toString(16).padStart(2,'0'); }).join('').slice(0,16);
      shaCache[url] = hex; return hex;
    }catch(_){ return null; }
  }

  async function statsPlaceList(listId, url, field){
    try{
      if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(listId))) return;
      const hex = await sha16(url); if (!hex) return;
      const id = listId + '__' + hex;
      add('stats_places/' + id, (field === 'trip_add' || field === 'save' || field === 'bm') ? field : 'open_total', 1); // r72m (M4.25 ٩) · r121 (أ-١٤ · قواعد v3.19 ٣): + save · bm
    }catch(_){}
  }
  function trapError(kind){
    try{
      if (errUsed >= ERR_CAP) return; errUsed++;
      const p = 'analytics/errors_' + dayStr();
      add(p, kind, 1); add(p, 'total', 1);
    }catch(_){}
  }
  function classify(msg, error){
    const name = (error && error.name) || '';
    const m = String(msg || '');
    if (name === 'TypeError' || /TypeError/.test(m)) return 'TypeError';
    if (name === 'ReferenceError' || /ReferenceError/.test(m)) return 'ReferenceError';
    if (name === 'SyntaxError' || /SyntaxError/.test(m)) return 'SyntaxError';
    if (/network|fetch|Failed to load|ERR_/i.test(m)) return 'NetworkError';
    return 'Other';
  }
  function captureSource(){
    try{
      const q = new URLSearchParams(location.search);
      const srcParam = (q.get('src') || '').toLowerCase();
      const refParam = (q.get('ref') || '').toLowerCase();
      const SRC = { app:'src_app', ulist:'src_ulist', trip:'src_trip', community:'src_community', curator:'src_curator' };
      const REF = { ig:'ref_ig', tt:'ref_tt', sc:'ref_sc', card:'ref_card', qr:'ref_qr', link:'ref_link' };
      const p = 'analytics/sources_' + dayStr() + '__' + cityOkId();
      if (SRC[srcParam]) add(p, SRC[srcParam], 1);
      if (REF[refParam]) add(p, REF[refParam], 1);
      else if (!SRC[srcParam]) add(p, 'ref_direct', 1);
      hit('visit_source');
    }catch(_){}
  }
  function closeSession(){
    try{
      if (closed) return;
      if (!visit) visitOpen(); visit.h = Date.now();
      if (typeof currentUser !== 'undefined' && currentUser){ /* r121 (ق١٢-٠١-٠١ · أ-١٩): الجلسة للمسجّل وحده — من توقّف عند البوابة لا يُعدّ زيارة (القمع يعدّه) */
        const secs = Math.min(7200, Math.max(1, Math.round((Date.now() - sessStart) / 1000)));
        const p = 'analytics/sessions_' + dayStr() + '__' + cityOkId();
        if (visit.c !== currentUser.uid){ add(p, 'count', 1); visit.c = currentUser.uid; } /* ق١٢-٠١-٠٥: العدد مرة للزيارة ولحسابها (حساب آخر دخل في الزيارة نفسها يُعدّ له) — والثواني والعمق لكل مقطع ظهور، فوقت الغياب لا يدخل المدة */
        add(p, 'seconds', secs);
        if (sessDepth > 0) add(p, 'depth', Math.min(50, sessDepth));
      }
      visitKeep();
      closed = true;
      flush(true);
    }catch(_){}
  }
  document.addEventListener('visibilitychange', function(){
    if (document.visibilityState === 'hidden') closeSession();
    else { closed = false; sessStart = Date.now(); sessDepth = 0; visitOpen(); /* r121: ظهور — زيارة جديدة أو استمرار بحسب المهلة */ }
  });
  visitOpen(); /* r121: الإقلاع ظهور */
  window.addEventListener('pagehide', closeSession);
  window.addEventListener('unhandledrejection', function(){ trapError('UnhandledRejection'); });
  document.addEventListener('click', function(ev){
    try{
      const a = ev.target && ev.target.closest ? ev.target.closest('a[data-mpsrc]') : null; /* r115 (مراجعة مستقلة): الصنف place-link لا يحمله في الواجهة إلا رابط اسم المستخدم (ownerLink) — كان ضغط اسم مستخدم يُعدّ «فتح مكان». بلاطة الخريطة وحدها فتح مكان */ /* r115-د (٤): بلاطة الخريطة هي فتح المكان — كان الالتقاط ينتظر صنفًا لا تحمله أي بلاطة، فبقي بُعد التصنيف فارغًا */
      if (!a) return;
      const d = a.dataset || {};
      if (d.mppersonal === '1'){ hit('personal_place_open', { personal: true }); return; }
      hit('place_open', { cat: d.mpcat, city: d.mpcity });
      if (d.mpview && typeof mpPlaceView === 'function') mpPlaceView(a.getAttribute('href') || '', d.mpvcity, d.mplist); /* r120 (ق١١-١٤-٠٨): فتح مكان غيري في الخرائط = أول تفاعل */
      if (d.mplist){ statsPlaceList(d.mplist, a.getAttribute('href') || '', 'open_total'); const o = String(d.mplist).split('_')[0]; if (typeof currentUser !== 'undefined' && currentUser && o !== currentUser.uid) statsCurator(o, 'place_open'); /* r121 (أ-١٢ · قواعد v3.19 ١): ورقم الحساب اليومي بالتعريف نفسه */ if (typeof currentUser !== 'undefined' && currentUser && o !== currentUser.uid) statsCityWeek(d.mplist); }
      if (d.mptrip && typeof mpTripPlaceOpen === 'function') mpTripPlaceOpen(d.mptrip, d.mptcity || ''); /* r121 (ق١٢-٠١-٠٨): المكان الذي فُتح يُعدّ أيًّا كان الطريق إليه — ومنه محطة رحلة عامة لغيري */ /* r115-د (٣): فتح مكان من قائمة غيرك — المكان × القائمة التي فُتح منها */
    }catch(_){}
  }, true);
  return {
    hit: hit, count: count, savedBy: savedBy, savedByDrop: savedByDrop, savedByBack: savedByBack, sha16: sha16, /* r116-د: قارئ stats_places يحسب معرّف المكان بالدالة نفسها التي يكتب بها الكاتب */ carryLoad: carryLoad, statsList: statsList, statsTrip: statsTrip, statsPlaceList: statsPlaceList, statsCity: statsCity, statsCityWeek: statsCityWeek, statsCard: statsCard, statsCurator: statsCurator, accountArrive: accountArrive, curatorDoor: curatorDoor, tripDoor: tripDoor, once: dayOnce, door: visitDoor, forget: forget, newOk: function(){ return !newHold; }, /* r121 */
    trapError: trapError, classify: classify, captureSource: captureSource, closeSession: closeSession, flushNow: function(){ return flush(true); }, /* r121 (ب-١٠ج): قبل الخروج */
    set _diag(fn){ diag = fn; },
    get _buf(){ const o = {}; buf.forEach(function(f, path){ o[path] = Object.assign({}, f); }); return o; }, /* r115: لقطة قراءة لما ينتظر الإرسال — للتشخيص والمحطات */
    _sent: carrySent, _beat: carryBeat, _portions: portionsOf, _flush: function(fresh){ if (fresh){ writesUsed = 0; slowFactor = 1; } return flush(true); }, /* للمحطات: إرسال فوري (وبميزانية جلسة جديدة) */
    get _stats(){ return { writesUsed: writesUsed, errUsed: errUsed, buffered: buf.size, slowFactor: slowFactor, carry: Object.assign({}, carry), carrySid: CARRY_SID }; },
    get _visit(){ return visit ? JSON.parse(JSON.stringify(visit)) : null; }, _visitOpen: visitOpen, _hold: function(v){ if (v === false) newHold = false; return newHold; } /* r121: للمحطات */
  };
})();

