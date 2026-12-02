/* ===== My Trips — القائمة + إنشاء رحلة + تفاصيل رحلة ===== */
async function openMyTripsModal(){
  mpTrack.hit('trip_open', { depth: 1 });
  if (!currentUser){ openAuthModal(); return; }
  showBackdropUnlessHosted('myTripsBackdrop', 'Trips'); // خ١
  if (!tripsLoaded) await loadUserTrips();
  currentTripId = null;
  viewingSharedTrip = false;
  renderMyTripsModal();
}
function closeMyTripsModal(){
  document.getElementById('myTripsBackdrop').classList.remove('show');
  tripRouteFlush(); currentTripId = null; // r78: ما كُتب في المسار يُحفظ قبل المغادرة
  if (HOSTED.Trips && currentTab === 'Trips') renderMyTripsModal(); // خ١: بالوجهة "الإغلاق" = العودة لقائمة الرحلات
}
/* r117 (المراجعة المستقلة الثانية): رابط من بيانات يكتبها مستخدم (رابط مكان · رابط عدّاد · رابط تواصل قديم) لا يصير href إلا إن كان http(s) — غيره يصير '#'.
   والشبكة العامة تحته: نقرة على أي رابط في الصفحة ليس http(s) · mailto · tel · داخليًّا تُلغى قبل أن تصل المتصفح — تحمي كل موضع يرسم رابطًا، ما وُجد منها وما سيُكتب. */
function mpSafeUrl(u){ const s = String(u == null ? '' : u).trim(); return /^https?:\/\//i.test(s) ? s : '#'; }
function mpSafeHref(h){ const s = String(h == null ? '' : h).trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(s) ? s : '#'; } /* لأزرار البطاقة وروابط التواصل: يُضاف الاتصال والبريد */
function mpLinkGuard(ev){ try{ const t = ev && ev.target; const a = t && t.closest ? t.closest('a[href]') : null; if (!a) return; const h = String(a.getAttribute('href') || '').replace(/[\u0000-\u0020]/g, ''); if (/^(https?:|mailto:|tel:|blob:|#|\/|\.\/|\?)/i.test(h) || !/^[a-z][a-z0-9+.-]*:/i.test(h)) return; ev.preventDefault(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); else ev.stopPropagation(); }catch(_){} }
try{ document.addEventListener('click', mpLinkGuard, true); document.addEventListener('auxclick', mpLinkGuard, true); }catch(_){}
function attrVal(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); } /* r110 (المراجعة المستقلة ٥ — وأشقاؤها ٣٢ موضعًا): قيمة سمة value/placeholder تُرمَّز HTML — attrStr ترميز نصّ JS داخل onclick، وفي value كانت تُظهر الفاصلة العليا «\'» وتحفظها عند أول تعديل */
function cssVal(s){ return String(s == null ? '' : s).replace(/["\\]/g, '\\$&'); } /* قيمة داخل محدِّد CSS بين علامتَي تنصيص — تقابل attrVal في السمة (المراجعة المستقلة ب: السمة كانت تُكتب بـattrStr فلا يطابقها المحدِّد لاسم فيه فاصلة عليا) */
function attrStr(s){                       // ترميز آمن داخل سمة onclick: escapeHtml يفكّ &#39; فيكسر الشيفرة
  /* r116 (المراجعة المستقلة ١ — ثغرة): السمة يفكّها محلِّل HTML قبل أن تُقرأ شيفرةً، فنصّ يحمل &#39; أو &quot; كان يعود فاصلةً فيقطع النص ويُنفَّذ ما بعده. الآن: ترميز الشيفرة أولًا (\\ و ') ثم ترميز HTML (& < > ") — فلا كيان يُفكّ إلى فاصلة. */
  return jsStr(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function jsStr(s){ return String(s || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/[\r\n]/g, ' '); } /* نص داخل شيفرة بين فاصلتين — وحده حين تُكتب الشيفرة بـsetAttribute (لا محلِّل HTML يفكّها: showActionToast)؛ داخل سمة في نص HTML يُستعمل attrStr */
let tripStatusFilter = 'all'; // r77 (القرار ١٣): «الكل · قادمة · ماضية» بدل نوع الرحلة
function pickTripStatus(id){ tripStatusFilter = id; document.querySelectorAll('#tripTypeRow .chip').forEach(x => x.classList.toggle('on', x.getAttribute('data-ttype') === id)); const ctx = document.getElementById('tripCtx'); if (ctx) ctx.innerHTML = '<b>My trips</b> · ' + (id === 'upcoming' ? 'Upcoming' : id === 'past' ? 'Past' : 'All'); renderTripsBody(); }
function tripLastDate(t){ let last = null; (tripHasPlan(t) ? t.plan.days : []).forEach(function(d){ if (d.date && (!last || d.date > last)) last = d.date; }); return last; }
function tripFirstDate(t){ let first = null; (tripHasPlan(t) ? t.plan.days : []).forEach(function(d){ if (d.date && (!first || d.date < first)) first = d.date; }); return first; }
function tripTodayYmd(){ return new Date().toISOString().slice(0, 10); }
function tripIsPast(t){ const l = tripLastDate(t); return !!(l && l < tripTodayYmd()); }
function tripBadge(t){ if (t.status !== 'approved') return { cls: 'draft', text: 'draft' }; if (tripIsPast(t)) return { cls: 'done', text: 'done' }; const f = tripFirstDate(t); if (!f) return { cls: '', text: 'no dates' }; const n = tripDateDiff(tripTodayYmd(), f); if (n === null) return { cls: '', text: '' }; if (n < 0) return { cls: 'now', text: 'on the trip' }; if (n === 0) return { cls: 'now', text: 'today' }; return { cls: 'soon', text: 'in ' + n + (n === 1 ? ' day' : ' days') }; }
/* v1.40 · شريحة «Bookmarked trips» (القرار ٠٩): المتصفح يقرأ سجلاتك ثم يستفتي الأصل الحي —
   المتدهور («لم تعد متاحة») وحده يحمل ✕ · «Saved ✓» يُفَك بضغطه + «تراجع» */
let tripsSource = 'mine';
let tripCityFilter = '';             // ر٦٦ (القرار ١١ · البند ٣): المحدد بالرحلات — مدنه من رحلاتك
const TRIP_SOURCES = [['mine', 'My trips'], ['saved', 'My bookmarked'], ['savedCur', 'Saved from Curators'], ['savedCom', 'Saved from Community'], ['shared', 'Shared with me']]; // r72r-1
let tripShowOpen = false;
function tripSourceCounts(){ // r72w: عدد الرحلات لكل مصدر
  const mine = (userTrips || []).filter(function(t){ return !t.source && !t.dayPlan; }).length; const saved = Object.keys(tripSaveMap()).length; /* r119 */
  const curSet = {}; (curators || []).forEach(function(c){ curSet[c.uid] = true; }); const cur = (userTrips || []).filter(function(t){ return t.source && curSet[t.source.ownerId]; }).length; const com = (userTrips || []).filter(function(t){ return t.source && !curSet[t.source.ownerId]; }).length; // كمعيار renderSavedOthersTrips
  return { mine: mine, saved: saved, savedCur: cur, savedCom: com, shared: (sharedTrips || []).filter(function(t){ return !t.dayPlan; }).length }; } /* r103: خطة اليوم المشارَكة تُفتح من صفحة مدينة صاحبها لا من هنا */
function tripToggleShowPanel(){ tripShowOpen = !tripShowOpen; tripSetSrcTitle(); const el = document.getElementById('tripShowPanel'); if (!el) return; const cnt = tripSourceCounts(); el.innerHTML = tripShowOpen ? pickerPanel({ id: 'tripShow', bare: true, onPick: 'tripPickSource', items: TRIP_SOURCES.map(function(x){ return { id: x[0], name: x[1], count: cnt[x[0]], selected: tripsSource === x[0] }; }) }) : ''; }
function tripPickSource(id){ tripShowOpen = false; const el = document.getElementById('tripShowPanel'); if (el) el.innerHTML = ''; selectTripsSource(id); }
function tripSourceLabel(){ return (TRIP_SOURCES.find(function(x){ return x[0] === tripsSource; }) || TRIP_SOURCES[0])[1]; }
let tripLastCount = null;
function tripSetSrcTitle(n){ if (typeof n === 'number') tripLastCount = n; else n = tripLastCount; const t = document.getElementById('tripSrcTitle'); if (t) t.innerHTML = '<b>' + escapeHtml(tripSourceLabel()) + '</b>' + (typeof n === 'number' ? ' <span class="dim">· ' + n + '</span>' : '') + ' ' + (tripShowOpen ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>'); } // r72v
function selectTripsSource(src){
  tripsSource = src; tripSetSrcTitle();
  const ctx = document.getElementById('tripCtx');
  if (ctx) ctx.innerHTML = '<b>' + escapeHtml(tripSourceLabel()) + '</b>' + ((src === 'savedCur') ? ' · trips by curators' : (src === 'savedCom') ? ' · trips by other members' : (src === 'shared') ? ' · shared with you by name' : ' · All');
  const typeRow = document.getElementById('tripTypeRow');
  if (typeRow) typeRow.style.display = (src === 'mine') ? '' : 'none';
  renderTripsBody();
}
let tripCityPanelOpen = false; // ر٧٠ج (N-011): محدد مدينة الرحلات لوحة اختيار مشتركة لا منسدلة أصلية
function pickTripCity(v){ tripCityFilter = v || ''; tripCityPanelOpen = false; renderTripsBody(); }
function tripToggleCityPanel(open){ tripCityPanelOpen = (typeof open === 'boolean') ? open : !tripCityPanelOpen; refreshTripCityPick(); }
function refreshTripCityPick(){ // المحدد يُملأ من رحلاتك فقط (لا مدن فارغة) — بعدّاد رحلات كل مدينة
  const btn = document.getElementById('tripCityPick'), host = document.getElementById('tripCityPanel'); if (!btn || !host) return;
  const seen = {}, cnt = {}; (userTrips || []).forEach(function(t){ if (!t.cityId || t.dayPlan) return; if (!seen[t.cityId]) seen[t.cityId] = t.cityName || t.cityId; cnt[t.cityId] = (cnt[t.cityId] || 0) + 1; });
  const cur = tripCityFilter && seen[tripCityFilter] ? seen[tripCityFilter] : 'All trips'; // ر٧٠و (N-077)
  btn.innerHTML = '<b>' + escapeHtml(cur) + '</b> ' + (tripCityPanelOpen ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>');
  host.innerHTML = tripCityPanelOpen
    ? pickerPanel({ id: 'tripCity', title: 'Filter by city', filterPlaceholder: 'Type a city…', onPick: 'pickTripCity', onClose: 'tripToggleCityPanel(false)',
        items: [{ id: '', name: 'All trips', count: (userTrips || []).filter(function(t){ return !t.dayPlan; }).length, selected: !tripCityFilter }]
          .concat(Object.keys(seen).map(function(id){ return { id: id, name: seen[id], count: cnt[id], selected: tripCityFilter === id }; })) })
    : '';
}
function renderTripsBody(){
  refreshTripCityPick(); try{ const __t = document.getElementById('tripSrcTitle'); if (__t){ const __u = __t.querySelector('.unsaved'); if (mpUnsaved.trips && !__u) __t.insertAdjacentHTML('beforeend', mpUnsavedTag('trips')); else if (!mpUnsaved.trips && __u) __u.previousSibling && __u.previousSibling.nodeType === 3 ? (__u.previousSibling.remove(), __u.remove()) : __u.remove(); } }catch(_){} /* r100-أ: وسم Unsaved على عنوان المصدر */
  if (tripsSource === 'saved'){ renderSavedTrips(); return; }
  if (tripsSource === 'savedCur' || tripsSource === 'savedCom'){ renderSavedOthersTrips(tripsSource === 'savedCur'); return; } // ر٧٢-أ-٢: رحلات الآخرين المحفوظة بمصدرها
  if (tripsSource === 'shared'){ const w = document.getElementById('myTripsBody'); if (w){ w.innerHTML = '<div class="mp-empty mini">Loading…</div>'; renderSharedTripsInto(w).then(function(){ tripSetSrcTitle(sharedTrips.filter(function(t){ return !t.dayPlan; }).length); }); } return; } // r72r-1
  renderMyTripsModal();
}
async function renderSavedTrips(){ // ر٦٤ (النموذج المستقر): شريحة المفكرة بوجهة الرحلات = رحلاتك التي ميّزتها أنت؛ مؤشراتك على رحلات الآخرين تسكن السوق
  const wrap = document.getElementById('myTripsBody'); if (!wrap) return;
  if (!currentUser){ wrap.innerHTML = '<div class="mp-empty">Sign in to see your bookmarked trips.</div>'; return; }
  const mine = (userTrips || []).filter(t => isSelfTripBookmarked(t.id));
  if (!mine.length){ wrap.innerHTML = '<div class="mp-empty">🔖<br>Trips you bookmarked appear here — tap the bookmark on any of your trips.<br><span class="dim">Bookmarks on other people\'s trips live in Community → Trips → 🔖 Bookmarked.</span></div>'; return; }
  wrap.innerHTML = mine.map(function(t){
    return '<div class="row rowblock"><div class="pn" dir="auto">' + escapeHtml(tripTitle(t)) + '</div>'
      + '<div class="ps">' + tripMetaLine(t) + '</div>'
      + '<div class="rowacts"><button type="button" class="act" onclick="openTripDetail(\'' + t.id + '\')">View trip →</button>'
      + '<button type="button" class="bmk-btn on" onclick="toggleTripSelfBookmark(\'' + t.id + '\', 0)" title="Bookmarked — tap to remove">' + bmkSvg(true) + '</button>'
      + '<button type="button" class="act" onclick="openExportPreview(\'trip\', \'' + t.id + '\')" title="Preview and send">📤</button>'
      + '<button type="button" class="act' + (t.public ? ' on' : '') + '" onclick="toggleTripPublicFor(\'' + t.id + '\')" title="' + (t.public ? 'Public — tap to make private' : 'Private — tap to make public') + '">' + '🌐' + '</button>'
      + '<button type="button" class="act' + (((t.sharedWith || []).length) ? ' on' : '') + '" onclick="shareTripFor(\'' + t.id + '\')" title="Share with someone by name">' + shareSvg() + '</button></div></div>'; // ر٦٩ش (N-061): صف ملكك ناقص التعديل
  }).join('');
}
let tripSourceFilter = null; // ر٧٢-أ-٢د: مرشِّح مصدر رحلاتي المنسوخة (منتقٍ / مجتمع)
function tripSourceName(t){ const id = t.source && t.source.ownerId; const hit = ((curators || []).find(function(c){ return c.uid === id; }) || (communityUsers || []).find(function(c){ return c.uid === id; })); if (hit && hit.nickname) return hit.nickname; if (id && (id in plOwnerCache)){ const pr = plOwnerCache[id]; if (!pr) return 'ex-member'; /* r120 (ق١١-١٥-٠٤ · الخيار ٢): صاحب الأصل لم يعد موجودًا — كما في بطاقة المكان، لا اسمه القديم */ if (pr.nickname || pr.displayName) return pr.nickname || pr.displayName; } const sn = t.source && t.source.ownerName; return (sn && sn !== 'a member') ? sn : 'a member'; } // ر٧٢-أ-٢و · r72u: اسم الحساب أولًا
async function openReport(kind, docKey){ // r72p (٤): البلاغ — سبب قصير ← reports (لا على محتواي) · r72t (M4.26 ٦): notes · app
  if (!currentUser){ openAuthModal(); return; }
  const reason = await openInputModal(kind === 'app' ? 'Report a problem' : 'Report this ' + kind, kind === 'app' ? 'What went wrong? (≤ 200)' : 'What is wrong? (optional, ≤ 200)', '', null, { allowFree: true, maxLen: MP_LIMITS.report }); if (reason === null) return;
  if (kind === 'app' && !String(reason || '').trim()){ showToast('Please describe the problem'); return; }
  try{ await mpData.reports.create(currentUser.uid, kind, kind === 'app' ? '' : String(docKey).slice(0, 120), String(reason || '').slice(0, 200)); }catch(e){ mpSwallow(e, 'report'); mpErrToast('Could not report', e); return; }
  showToast(kind === 'app' ? 'Thanks — we will look into it' : 'Thanks — reported');
}
async function removeMyTripCopy(srcTripId){ // r72n (٢): Saved ✓ ← تأكيد ← حذف نسختي (العدّاد على المصدر لا ينقص — بالعقد)
  const c = tripCopyOf(srcTripId); if (!c) return;
  const ok = await openConfirmModal('Remove your copy from My trips?', 'The original stays with its owner. Your edits on the copy are lost.'); if (!ok) return;
  try{ await mpData.trips.remove(c.id); }catch(e){ mpSwallow(e, 'remove copy'); mpErrToast('Could not remove', e); return; }
  const __rel = await tripCopyRelease(c); // r72t · r72w: الفشل يُرى · الدفعة ٢: من الباب الواحد
  userTrips = userTrips.filter(function(t){ return t.id !== c.id; }); if (__rel) showToast('Copy removed'); /* رسالة الفشل لا تُغطّى برسالة نجاح (المراجعة المستقلة) */
  if (HOSTED.Community && currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Trips') renderTripsBody();
}
/* ═══ الدفعة ٢ (ص-٨ · قواعد v3.17 ١١): سجل نسخ الرحلة يتبع نسختي — يُكتب حين تُحفظ النسخة فعلًا، ويُطلق حين تُحذف من أي طريق ═══
   tripCopyPending: نسخة وُضعت على الشاشة ولم يثبت حفظها بعد (ذاكرة الجلسة). saveTrip يعدّها عند أول حفظ ناجح لها — الآن أو بعد «Keep on screen» ثم حفظ لاحق؛ والتخلي عنها يُسقطها بلا عدّ.
   كان السجل و copyCount على المصدر يُكتبان بعد saveTrip مهما عاد به (هو لا يرمي: يعيد 'failed')، وكان حذف النسخة من «Delete trip» يُبقي سجلها فلا تُعدّ نسخة ثانية أبدًا. */
const tripCopyPending = {}; const tripCopyUncounted = {};
async function tripCopyCount(trip){ const p = tripCopyPending[trip.id]; if (!p || !currentUser) return; delete tripCopyPending[trip.id]; let st = null;
  try{ st = await mpData.copies.record(currentUser.uid, 'trip', p.src); }catch(e){ tripCopyUncounted[trip.id] = true; mpSwallow(e, 'copy record'); mpErrToast('Saved — copy not counted', e); }
  try{ if (st === 'counted' && p.owner){ mpTrack.statsCurator(p.owner, 'copy_trip'); mpTrack.hit('trip_copy'); } }catch(_){} /* r121 (أ-٩ · أ-١٧): نموّ النسخ اليومي وحدثه — حين عُدّ السجل فعلًا · ق١٢-٠١-٠٧ (أ-٣٥): نسخ الرحلة نسخٌ وحده — لا يُعدّ في «حفظ الأماكن» (كان يزيد save للمنتقي فيدخل معدل التأثير مرتين؛ كما أُزيل عن نسخ القائمة في r120) */ /* ب-٢-١: save اليومي للمنتقي (v3.14) — حين عُدّت فعلًا (سجل قائم لا يُعدّ في اليومي مرة ثانية) */ }
async function tripCopyRelease(trip){ /* ⇒ false حين فشل الإطلاق (رسالته ظهرت — المستدعي لا يغطّيها برسالة نجاح) */ if (!trip || !trip.source || !trip.source.tripId || !currentUser) return true; if (tripCopyPending[trip.id]){ delete tripCopyPending[trip.id]; return true; } /* لم تُعدّ بعد */
  try{ await mpData.copies.unrecord(currentUser.uid, 'trip', trip.source.tripId); return true; }catch(e){ mpSwallow(e, 'unrecord'); mpErrToast('Copy removed — counter not updated', e); return false; } }
function tripNamedMember(t){ return !!(currentUser && t && Array.isArray(t.sharedWith) && t.sharedWith.indexOf(currentUser.uid) >= 0); } /* r120 (المحور ٤ — ق١١-١٨-٠٥): من سمّاه صاحب الرحلة في «Shared with» — يراها كما يراها صاحبها (قراءة فقط) ونسخته تحتفظ بإقامته؛ المشاهد العام لا */
function tripOwnerNickOf(uid){ if (!uid) return ''; if (viewingUserData && viewingUserData.uid === uid && viewingUserData.nickname) return viewingUserData.nickname; const h = (curators || []).find(function(c){ return c.uid === uid; }) || (communityUsers || []).find(function(c){ return c.uid === uid; }); return (h && h.nickname) || ''; } /* r120 (ع٤-٤): اسم صاحب الرحلة مما حُمّل من أسماء — لا قراءة جديدة */
function tripCopyStripTimes(copy){ /* r120 (المراجعة المستقلة ٣١ — قيس): ما لا تعرضه شاشة المشاهد العام لا تسلّمه نسخته — وقت الوصول والمغادرة (التاريخ يبقى)، الاستراحات، وقت المحطة الثابت، ملاحظة النقل. كانت تُنسخ فتعرضها شاشة النسخة */ (copy.cities || []).forEach(function(c){ if (!c) return; ['arrival', 'departure'].forEach(function(k){ if (c[k] && typeof c[k] === 'object' && c[k].time) c[k] = Object.assign({}, c[k], { time: null }); }); }); const un = function(e){ if (e && e.fixedAt) e.fixedAt = null; ((e && e.alts) || []).forEach(un); }; ((copy.plan && copy.plan.days) || []).forEach(function(d){ if (!d) return; if (d.rests && Object.keys(d.rests).length) d.rests = {}; if (d.transportNote) delete d.transportNote; (d.stops || []).forEach(un); Object.keys(d.periods || {}).forEach(function(p){ (d.periods[p] || []).forEach(un); }); }); }
function tripCopyOf(tripId){ return (userTrips || []).find(function(t){ return t.source && t.source.tripId === tripId; }) || null; } // نسختي من رحلة الآخرين إن وُجدت
async function copyOthersTrip(tripId){ // ر٧٢-أ-٢د (ق٠٩-١٥-٠٥): Save = نسخة بإسناد إلى رحلاتي — لا نسخ للعدّادات ولا للمشاركة
  if (!currentUser){ openAuthModal(); return; } if (tripCopyOf(tripId)){ showToast('Already in your trips'); return; }
  if (currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; } /* الدفعة ٢: saveTrip يعود بلا كتابة للموقوف — كان السجل والعدّاد يُكتبان بعده لنسخة لم تُحفظ */
  let src = null; try{ const d = await mpData.trips.getDoc(tripId); if (d && d.exists) src = mpData.sane.trip(Object.assign({ id: d.id }, d.data())); /* r118-و */ }catch(e){ mpSwallow(e, 'trip copy read'); }
  if (!src){ showToast('Could not read this trip'); return; }
  let ownerName = (viewingUserData && viewingUserData.uid === src.ownerId && viewingUserData.nickname) || ((curators || []).find(function(c){ return c.uid === src.ownerId; }) || {}).nickname || ((communityUsers || []).find(function(c){ return c.uid === src.ownerId; }) || {}).nickname || '';
  if (!ownerName && src.ownerId){ try{ const pr = await mpData.profiles.get(src.ownerId); ownerName = (pr && pr.nickname) || ''; }catch(e){} } // ر٧٢-أ-٢و · r72u: اسم الحساب فقط (لا displayName القديم ولا الشعار)
  ownerName = ownerName || 'a member';
  if (!tripHasPlan(src)){ showToast('This trip uses the old format and cannot be saved'); return; }
  const copy = { id: 'trip_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8), title: src.title || '', cityId: src.cityId || null, cityName: src.cityName || '', cities: JSON.parse(JSON.stringify(src.cities || [])), customLabel: src.customLabel || '', public: false, sharedWith: [], sharedWithNames: {},
    plan: tripPlanNormalize(JSON.parse(JSON.stringify(src.plan))), version: src.version || 'balanced', status: 'approved', source: { tripId: src.id, ownerId: src.ownerId, ownerName: ownerName, at: Date.now() } }; // r77: النسخة تحمل الخطة والمدن
  try{ const n0 = tripPlanEntries(copy.plan).length + (copy.plan.tray || []).length; tkTripStrip(copy.plan, function(e){ return tkTripHidden(copy, e); }); if (n0 && !(tripPlanEntries(copy.plan).length + (copy.plan.tray || []).length)){ showToast('Nothing to save — the places of this trip are no longer available'); return; } /* كل سطورها محجوبة: لا نسخة فارغة بـ«Saved ✓» (المراجعة ٣٨ ٥ — قيس) */ }catch(e){ mpSwallow(e, 'trip copy strip'); } /* r120 (ق١١-٢٤-١٨ ٢): سطور حجبها المالك عند صاحب الأصل لا تدخل النسخة (كان الناسخ يرى الاسم في محرّر نسخته) — وبديلها يأخذ موضعها */
  if (!tripNamedMember(src)){ (copy.cities || []).forEach(function(c){ if (c) delete c.stay; }); ((copy.plan && copy.plan.days) || []).forEach(function(d){ if (d && d.start) d.start = null; }); tripCopyStripTimes(copy); } /* r120 (ع٤-١ — قيس · ق١١-١٨-٠٥): نسخة المشاهد العام تولد بلا إقامة صاحب الأصل وبلا نقطة انطلاق أيامه (كانت تُنسخ فتعرضها شاشة النسخة: رأس الرحلة وDay route) — الشاشة تحجبهما عنه فلا تسلّمهما النسخة. من سمّاه صاحبها تبقيان له */
  userTrips.push(copy); tripCopyPending[copy.id] = { src: src.id, owner: src.ownerId || null }; let __cp; try{ __cp = await saveTrip(copy); }catch(e){ delete tripCopyPending[copy.id]; userTrips = userTrips.filter(function(t){ return t.id !== copy.id; }); mpSwallow(e, 'trip copy'); mpErrToast('Could not save', e); return; }
  if (__cp || tripCopyPending[copy.id] || !userTrips.some(function(t){ return t.id === copy.id; })){ if (!userTrips.some(function(t){ return t.id === copy.id; })) delete tripCopyPending[copy.id]; return; } /* النجاح = النسخة باقية على الشاشة وانتظارها انتهى بالعدّ. saveTrip يعيد undefined أيضًا بعد Retry ثم Discard (المراجعة المستقلة: كانت «Saved ✓» تظهر لنسخة تُخلّي عنها) */ /* الدفعة ٢: لم تُحفظ (ورقة «Not saved» قالت ذلك) — لا سجل ولا عدّ الآن؛ إن أُبقيت على الشاشة تُعدّ حين تُحفظ */ // r72m (M4.25 ٤) · r72p (١١): سجل النسخ + copyCount على المصدر بدفعة واحدة — من saveTrip عند نجاح الحفظ
  if (tripCopyUncounted[copy.id]) delete tripCopyUncounted[copy.id]; else showToast('Saved to my trips ✓ — from ' + ownerName); /* رسالة «لم تُعدّ» لا تُغطّى */ if (HOSTED.Community && currentTab === 'Community') renderCommunityModal();
}
async function renderSavedOthersTrips(fromCurators){ // ر٧٢-أ-٢د: رحلاتي المنسوخة بإسناد، مصفّاة بمصدرها (منتقٍ / مجتمع)
  if (curators === null){ try{ curators = await mpData.profiles.curators(200); }catch(e){ curators = []; } }
  const curSet = {}; (curators || []).forEach(function(c){ curSet[c.uid] = true; });
  tripSourceFilter = function(t){ return !!(t.source && t.source.ownerId) && (fromCurators ? !!curSet[t.source.ownerId] : !curSet[t.source.ownerId]); };
  try{ renderMyTripsModal(); } finally { tripSourceFilter = null; }
}
async function renderBookmarkedTripsInto(wrap){ // ر٦١: القالب المشترك — وجهة الرحلات وشريحة السوق
  if (!currentUser){ wrap.innerHTML = '<div class="mp-empty">Sign in to see your bookmarked trips.</div>'; return; }
  wrap.innerHTML = '<div class="mp-empty mini">Loading…</div>';
  await ensureTripSaves();
  const __tm = tripSaveMap(); const recs = Object.keys(__tm).map(k => __tm[k]);
  if (!recs.length){
    wrap.innerHTML = '<div class="mp-empty">🔖<br>Trips you save from curators and community appear here — your own trips live in My trips.</div>';
    return;
  }
  // استفتاء الأصل الحي: المحفوظة مؤشر — تتدهور عند الغياب أو الإخفاء أو إيقاف صاحبها
  const live = {};
  await Promise.all(recs.map(async r => {
    try{
      const d = await mpData.trips.getDoc(r.tripId); // ر٥٦: هجرة — الإبرة أمسكت النداء المباشر قبل تثبيت القائمة
      live[r.tripId] = (d.exists && (d.data().public === true || (Array.isArray(d.data().sharedWith) && currentUser && d.data().sharedWith.includes(currentUser.uid)))) ? mpData.sane.trip(Object.assign({ id: d.id }, d.data())) /* r118-و */ : null; // ر٦٩ل (N-045)
    }catch(e){ live[r.tripId] = null; }
  }));
  let html = '';
  recs.forEach(r => {
    const t = live[r.tripId];
    if (t){
      const title = tripTitle(t) || 'Trip'; /* r120 (ع٤-٣ — قيس): الاسم الذي سمّاها به صاحبها، كما في شاشتها */
      html += othersCard({ title: escapeHtml(title), sub: tripCardSub(t), stat: (t.viewCount || 0) + ' views', /* r120 (ق١١-١٤-١١): رقم المشاهدات على بطاقة الرحلة */ bmOn: true, cnt: t.saveCount || 0, bmHandler: "toggleTripSave('" + attrStr(r.tripId) + "')", saveHandler: "copyOthersTrip('" + attrStr(r.tripId) + "')", savedOn: !!tripCopyOf(r.tripId), unsaveHandler: "removeMyTripCopy('" + attrStr(r.tripId) + "')", reportKind: 'trip', reportKey: r.tripId, exportHandler: "exportOtherTrip('" + attrStr(r.tripId) + "')", openHandler: "openSavedTripInCommunity('" + attrStr(t.ownerId || '') + "', '" + attrStr(r.tripId) + "')" });
    } else {
      // الصف المتدهور — وحده يحمل ✕ (جولة ٢)
      html += '<div class="row rowblock" style="opacity:.55;"><div class="pn" dir="auto">Bookmarked trip</div>'
        + '<div class="ps">No longer available — hidden by its owner, or the account was suspended</div>'
        + '<div class="rowacts"><span class="act" onclick="removeDegradedTripSave(\'' + r.tripId + '\')">✕ Remove</span></div></div>';
    }
  });
  wrap.innerHTML = html;
}
// فتح المحفوظة على عرضها المجتمعي (طبقة صاحبها)
function openSavedTripInCommunity(ownerUid, tripId, origin){
  if (!tripId){ showToast('Could not open this trip'); return; }
  switchTab('Community');
  viewingUserUid = null; viewingUserData = null; communityUserLayer = null; viewingCommunityTripId = null; /* r120 (المراجعة المستقلة ٣١ — قيس): صاحب الرحلة يؤخذ من مستندها لا من الرابط — رابط يسمّي شخصًا آخر كان يفتحها تحت صفحته، وأفعال أماكنها (Save · Report) تُنسب إليه */
  Promise.resolve(openCommunityTrip(tripId, origin ? mpDoorOf(origin) : undefined)).catch(function(){ showToast('Could not open this trip'); }); /* r120 (ع٤-١٥ — قيس): كان النداء على دالة غير معرَّفة — رمز بطاقة الرحلة و«Open →» على رحلة معلَّمة لا يفتحان شيئًا، والخطأ يُبتلع. openCommunityTrip تتحقق من الخادم وتضع طبقة صاحبها */
}
// إزالة سجل رحلة متدهورة: نحاول الدفعة المربوطة أولًا، وعند رفضها (الأصل غائب) نحذف السجل وحده
async function removeDegradedTripSave(tripId){
  const __tm = tripSaveMap(); const r = __tm[tripId]; if (!r) return; /* r119 */
  delete __tm[tripId];
  renderTripsBody();
  try{
    await mpData.tripSaves.toggle(currentUser.uid, tripId, false); /* الدفعة ٢: الباب الواحد يحذف السجل وحده حين لا عدّاد يُنقص */
  }catch(e){ mpSwallow(e, 'trip-save remove'); __tm[tripId] = r; renderTripsBody(); mpErrToast('Could not remove bookmark', e); } /* كان الفشل صامتًا: الصف يختفي ويعود في الجلسة التالية (ك-٤) */
}
function renderMyTripsModal(){
  const wrap = document.getElementById('myTripsBody');
  const sc = document.getElementById('screenTrips'); if (sc) sc.classList.toggle('trip-open', !!currentTripId); // r77: رأس القائمة الثابت يختفي ما دامت رحلة مفتوحة
  if (currentTripId){ renderTripDetail(wrap); return; }
  { const __own = (userTrips || []).map(function(t){ return t && t.source && t.source.ownerId; }).filter(function(u){ return u && !(u in plOwnerCache) && !plOwnerFailedNow(u); }); if (__own.length) plEnsureOwners(__own).then(function(did){ if (did && !currentTripId && document.getElementById('myTripsBody')) renderMyTripsModal(); }); } /* r120 (ق١١-١٥-٠٤): سطر From في الرحلة المنسوخة بالاسم الحيّ — يُجلب مرة ثم يُعاد الرسم (كما في الأماكن) */
  let html = '';
  const mineOnly = userTrips.filter(t => !t.source && !t.dayPlan); // ر٧٢-أ-٢هـ: «My trips» لما أنشأته أنا · r92 (ق١٠-٢٨-٠٦): خطط اليوم موطنها Places لا هنا
  try{ if (tripsSource === 'mine') tripSetSrcTitle(mineOnly.filter(function(t){ return !tripIsOld(t); }).length); else if (tripSourceFilter) tripSetSrcTitle(userTrips.filter(tripSourceFilter).length); }catch(_){}
  const byStatus0 = (tripStatusFilter === 'all') ? mineOnly : mineOnly.filter(function(t){ return tripIsOld(t) ? false : (tripStatusFilter === 'past' ? tripIsPast(t) : !tripIsPast(t)); }); const byType = tripSourceFilter ? userTrips.filter(tripSourceFilter) : byStatus0;
  const shownTrips = tripCityFilter ? byType.filter(t => tripHasCity(t, tripCityFilter)) : byType; // ر٦٦ · r77: الرحلة متعددة المدن تظهر تحت كل مدينة من مدنها (الاختيار ١٦)
  if (tripSourceFilter && !shownTrips.length){
    html += '<div class="mp-empty">🔖<br>' + (tripsSource === 'savedCur' ? 'Trips you save from curators appear here.' : 'Trips you save from other members appear here.') + '</div>';
  } else if (!mineOnly.filter(function(t){ return !tripIsOld(t); }).length && !tripSourceFilter){
    html += tripsEmptyGuideHtml();
    mineOnly.filter(tripIsOld).forEach(function(t){ html += tripOldRowHtml(t); });
  } else if (!shownTrips.length){
    html += '<div class="mp-empty mini">No ' + (tripStatusFilter === 'past' ? 'past' : tripStatusFilter === 'upcoming' ? 'upcoming' : '') + ' trips here — All shows everything.</div>';
  } else {
    const groups = {}; const order = []; const single = function(t){ return (t.cities || []).length <= 1; };
    shownTrips.forEach(function(t){ const k = tripIsOld(t) ? 'Old format' : (single(t) ? ((t.cities[0] && t.cities[0].cityName) || t.cityName || 'Trips') : 'Several cities'); if (!groups[k]){ groups[k] = []; order.push(k); } groups[k].push(t); });
    order.forEach(function(k){ const cards = groups[k].map(function(t){ return tripIsOld(t) ? tripOldRowHtml(t) : tripCardHtml(t); }).join(''); html += placeGroupHtml(k, groups[k].length, '', cards, 'trip'); });
  }
  if (currentUserSuspended){
    html += '<div class="warnline">🚫 <span><b>Account Suspended</b><br>Your account has been suspended and can no longer create trips or add places.</span></div>';
  }
  wrap.innerHTML = html;
}
function tripOldRowHtml(t){ return '<div class="pcard open trip-old"><div class="pc-data"><div class="pc-name" dir="auto">' + escapeHtml(t.cityName || 'Trip') + (t.customLabel ? ' — ' + escapeHtml(t.customLabel) : '') + '</div><div class="pc-lab">Old format</div><div class="pc-val pc-area">Made before the trip builder — it can only be deleted</div></div><div class="pc-acts"><div class="pc-grid"><button type="button" class="pc-a flag" onclick="deleteTripById(\'' + attrStr(t.id) + '\')" title="Delete">🗑 Delete</button></div></div></div>'; } // القرار ١٤ · الاختيار ١٢: حارس التنسيق القديم
function tripIsDayTrip(t){ return !!(t && tripHasPlan(t) && t.plan.days.length === 1 && t.plan.days[0].mode === 'daytrip'); } /* r92 · r107 (المراجعة المستقلة): رحلة يوم = خطة يوم واحد خطّي — رحلة متعددة الأيام يومها الأول خطّي ليست رحلة يوم */
function dpKindLineHtml(t){ /* r106-٣: رأس خطة اليوم — 🏙 In the city | 🚞 Day trip · المدينة · N stops · من رتّبها */ const dt = tripIsDayTrip(t); const d0 = (t.plan && t.plan.days && t.plan.days[0]) || null; const n = d0 ? tripDayEntries(d0).length : 0; const city = (t.cities && t.cities[0] && t.cities[0].cityName) || t.cityName || ''; const who = dt ? 'in your order' : 'in periods'; /* المراجعة: وصف البنية — لا علم محفوظ لمن رتّب */ return '<div class="tb-note">' + (dt ? '🚞 <b>Day trip</b>' : '🏙 <b>In the city</b>') + ' · ' + escapeHtml(city) + ' · ' + n + (n === 1 ? ' stop' : ' stops') + ' · <span class="dim">' + who + '</span></div>'; }
function tripCardHtml(t){ // r77 (اللوحة ٧): بطاقة الرحلة — الشارة · التواريخ · رقاقات المدن بأيامها · الأماكن · الصينية
  const b = tripBadge(t); const f = tripFirstDate(t), l = tripLastDate(t); const nd = tripDayCount(t), np = tripPlaceCount(t), nc = (t.cities || []).length;
  const acts = t.status === 'draft' ? [
      { html: 'Continue →', on: "openTripBuilder({ tripId: '" + attrStr(t.id) + "', stage: 2 })", title: 'Continue the draft' },
      { cls: 'flag', html: '🗑', on: "deleteTripById('" + attrStr(t.id) + "')", title: 'Delete this draft' }
    ] : [
      { html: 'Open →', on: "openTripDetail('" + attrStr(t.id) + "')", title: 'View trip' },
      { cls: 'bmk' + (isSelfTripBookmarked(t.id) ? ' on' : ''), html: bmkSvg(isSelfTripBookmarked(t.id)), on: "toggleTripSelfBookmark('" + attrStr(t.id) + "', " + (isSelfTripBookmarked(t.id) ? 0 : 1) + ")", title: isSelfTripBookmarked(t.id) ? 'Bookmarked — tap to remove' : 'Bookmark' },
      { html: '📤', on: "openExportPreview('trip', '" + attrStr(t.id) + "')", title: 'Preview and send' },
      { cls: (t.public ? 'on' : ''), html: '🌐', on: "toggleTripPublicFor('" + attrStr(t.id) + "')", title: t.public ? 'Public — tap to make private' : 'Private — tap to make public' },
      { cls: (((t.sharedWith || []).length) ? 'on' : ''), html: shareSvg(), on: "shareTripFor('" + attrStr(t.id) + "')", title: ((t.sharedWith || []).length) ? 'Shared with ' + t.sharedWith.length + ' — tap to manage' : 'Share with someone by name' },
      { html: '✏️', on: "openTripBuilder({ tripId: '" + attrStr(t.id) + "', stage: 2 })", title: 'Reopen the draft — move places, change the version' }
    ];
  const btn = function(a){ return '<button type="button" class="pc-a' + (a.cls ? ' ' + a.cls : '') + '" onclick="' + a.on + '" title="' + attrVal(a.title || '') + '">' + a.html + '</button>'; };
  const chips = (t.cities || []).map(function(c){ return '<span class="pc-chip">' + escapeHtml(c.cityName || c.cityId) + ' · ' + (c.days || 1) + (c.days === 1 ? ' day' : ' days') + '</span>'; }).join('') + '<span class="pc-chip">' + np + (np === 1 ? ' place' : ' places') + '</span>' + ((t.plan && t.plan.tray && t.plan.tray.length) ? '<span class="pc-chip warn">No day yet · ' + t.plan.tray.length + '</span>' : '') + tripRouteChipHtml(t); // r78 (البيان ٦-٤)
  return '<div class="pcard open"><div class="pc-data"><div class="pc-head"><div class="pc-name" dir="auto">' + escapeHtml(tripTitle(t)) + '</div>' + (b.text ? '<span class="trip-badge ' + b.cls + '">' + escapeHtml(b.text) + '</span>' : '') + '</div>' /* r92 (ق١٠-٢٨-٠١): شارة خطة اليوم — العلم dayPlan كان يُكتب ولا يُقرأ */
    + '<div class="pc-area">' + (f ? escapeHtml(tripDateLabel(f)) + (l && l !== f ? ' → ' + escapeHtml(tripDateLabel(l)) : '') + ' · ' : 'No dates yet · ') + nd + (nd === 1 ? ' day' : ' days') + ' · ' + nc + (nc === 1 ? ' city' : ' cities') + '</div>'
    + '<div class="pc-fromrow trip-chips">' + chips + '</div>'
    + (t.public ? '<div class="pc-lab">Saved by users</div><div class="pc-val pc-area">· ' + (t.copyCount || 0) + ((t.copyCount || 0) === 1 ? ' save' : ' saves') + '</div>' : '')
    + (t.source ? '<div class="pc-lab">From</div><div class="pc-val pc-area" dir="auto">' + escapeHtml(tripSourceName(t)) + '</div>' : '')
    + '</div><div class="pc-acts"><div class="pc-grid">' + acts.map(btn).join('') + '</div></div></div>';
}
async function deleteTripById(id){ if (!(await mpConfirm('This cannot be undone.', { title: '🗑 Delete this trip?', ok: 'Delete trip', danger: true }))) return; const __kept = userTrips.find(t => t.id === id); /* r100-أ: الحذف يُؤكَّد بالمخزن قبل أن يختفي من الشاشة؛ فشله → ورقة Retry/Discard (Discard يبقيها) */ let __done = false; tripDeleting[id] = true; /* r120 (المراجعة المستقلة ٣٠ — قيس): حفظ هذه الرحلة الذي لم يبلغ كتابته بعد لا يكتب */ const __attempt = async function(){ try{ if (typeof tripSaveWaitAll === 'function') await tripSaveWaitAll(); /* r120 (و-٤ · ق١١-١٧-٢٣ — قيس): الحذف ينتظر كتابة الرحلة الجارية — كانت تصل بعده فتعيد الرحلة */ await mpData.trips.remove(id); __done = true; return true; }catch(e){ await mpSaveFailed('trips', e, __attempt, async function(){}); return __done; } }; if (!(await __attempt())){ delete tripDeleting[id]; renderTripsBody(); return; } const __rel = await tripCopyRelease(__kept); /* الدفعة ٢ (ص-٨) */ userTrips = userTrips.filter(t => t.id !== id); delete resolvedTripCache[id]; if (currentTripId === id) currentTripId = null; if (activeTripId === id){ activeTripId = null; updateActiveTripBanner(); } renderTripsBody(); if (__rel) showToast('Trip deleted'); }
// ر٦٩هـ: ضابطا الرحلة من بطاقتها (المبدأ: الأفعال على الصف)
async function toggleTripPublicFor(id){ currentTripId = id; await toggleTripPublic(); currentTripId = null; tripViewMode = true; renderMyTripsModal(); } // ر٦٩و (N-030): تبديل الحالة بلا فتح العرض

// ═══ ر٦٩ي (N-042): باني بطاقة محتوى الآخرين — صف الأفعال نفسه بالوجهتين ناقص التعديل والمشاركتين وزائد Save ═══
// ═══ r72q-2 (قرار المالك ٢٢ سبتمبر): بطاقة المكان الموحَّدة — مكوّن واحد لأربعة أوضاع (mine · others · bookmark · trip)
// الإطار: عاجي خارجي (رأس القسم يرسمه المستدعي) · كريمي داخلي مقسوم: بيانات يسارًا (الاسم ثم Area · Picks · Note للمكتوب فقط) · Actions يمينًا (شبكة عمودين تلتف على الموجود)
// More/Less: المطوي = الاسم · Area · أول فعلين (Maps · 🔖)؛ الحالة تُذكر بالجلسة لكل بطاقة؛ تُفتح تلقائيًّا حيث مقترح منتقٍ (open:true)
const plCardOpen = {}; // key → true (ذاكرة الجلسة)
function placeGroupHtml(title, count, right, inner, unit, fold){ unit = unit || 'place'; const closed = !!(fold && fold.closed); const tog = fold && fold.key ? ' onclick="plGroupToggle(\'' + attrStr(fold.key) + '\')" style="cursor:pointer;" title="' + (closed ? 'Show its places' : 'Fold this category') + '"' : ''; return '<div class="pgroup' + (closed ? ' closed' : '') + '"' + (fold && fold.key ? ' data-group="' + attrVal(fold.key) + '"' : '') + '><div class="pg-head"><span class="pg-title"' + tog + '>' + (fold && fold.key ? '<span class="pg-arrow">' + (closed ? '▸' : '▾') + '</span> ' : '') + escapeHtml(title) + (count !== null && count !== undefined ? ' <span class="pg-n">· ' + count + ' ' + (count === 1 ? unit : unit + (unit === 'address' ? 'es' : 's')) + '</span>' : '') + '</span>' + (right || '') + '</div>' + (closed ? '' : inner) + '</div>'; } /* r88 (اقتراح المالك ٢٦ أكتوبر ٢٣:٣٥): رأس التصنيف الفرعي يُطوى بضغطة حين يُعطى مفتاح (fold) — مفتوح افتراضيًّا */
let plGroupClosed = {};
function plGroupToggle(key){ const el = document.querySelector('.pgroup[data-group="' + cssVal(key) + '"]'); plGroupClosed[key] = el ? !el.classList.contains('closed') : !plGroupClosed[key]; if (typeof renderPlacesMine === 'function') renderPlacesMine(); } /* r88: حالة طيّ الفرعي للجلسة · r89: الضغطة تعكس الحال المرسومة (المطويّ افتراضيًّا يُفتح) */ // r72r-1 · r75a (اللوحة ١): رأس التصنيف الفرعي سطرٌ على الليل لا صندوقًا عاجيًّا — العدّ بكلمة places؛ البطاقة وحدها عاجية
function plCardToggle(btn, key){ const card = btn.closest('.pcard'); if (!card) return; const open = !card.classList.contains('open'); if (open){ const __a = card.querySelector('a[data-mpview]'); if (__a && typeof mpPlaceView === 'function') mpPlaceView(__a.getAttribute('href') || '', (__a.dataset || {}).mpvcity, (__a.dataset || {}).mplist); } /* r120 (ق١١-١٤-٠٨): بسط بطاقة مكان غيري = أول تفاعل */ card.classList.toggle('open', open); plCardOpen[key] = open; btn.innerHTML = open ? 'Less <span class="arr">⌃</span>' : 'More <span class="arr">⌄</span>'; } /* ب-٢-٢-أ٢ (ملاحظة المالك ١٠-١٠): كان textContent فظهر الوسم نصًّا */
function placeCardHtml(p, mode, ctx){ /* r75a (اللوحات ١–٣): ثلاث درجات خط — الاسم وحده كبير · الحي سطرًا بدبوس · الملاحظة بشريط اقتباس خلف More · شريحة الحالة بلا فعل · صف الأفعال خارج الطيّ بأيقونات خطّية بأسمائها (pc-tile) — لا زر تثبيت بالبطاقة */
  ctx = ctx || {}; const key = mode + ':' + (p.id || hashUrl(p.url || '') || p.name); const open = ctx.open === true || plCardOpen[key] === true;
  const acts = (ctx.actions || []).filter(Boolean); // [{cls, icon, label, html, on, title, href}] — بترتيب ثابت للوضع
  const inner = function(a){ return a.label ? '<span class="pc-ico">' + (a.icon ? mpIcon(a.icon, { fill: !!a.fill }) : (a.html || '')) + '</span><span class="pc-lbl">' + escapeHtml(a.label) + '</span>' + (a.dot ? '<span class="pc-dot" aria-hidden="true"></span>' : '') : a.html; }; /* r75a-٢: نقطة الحالة على البلاطة (On map حين يلزم تثبيت) */
  const act = (mode === 'mine' && typeof plCardActivate === 'function') ? "plCardActivate('" + attrStr(key) + "'); " : ''; /* r87-2 (اقتراح المالك): أي زر من صف الأفعال ينشّط البطاقة */
  const btn = function(a){ const cls = (a.label ? 'pc-tile' : 'pc-a') + (a.cls ? ' ' + a.cls : ''); if (a.href) return '<a class="' + cls + '" ' + (a.attrs || '') + ' href="' + attrVal(mpSafeHref(a.href)) + '" target="_blank" rel="noopener"' + (act ? ' onclick="' + act + '"' : '') + ' title="' + attrVal(a.title || '') + '">' + inner(a) + '</a>'; return '<button type="button" class="' + cls + '"' + (a.disabled ? ' disabled' : '') + ' onclick="' + act + (a.on || '') + '" title="' + attrVal(a.title || '') + '">' + inner(a) + '</button>'; };
  const picks = (p.picks || []).map(function(x){ return x && x.name ? String(x.name) : (typeof x === 'string' ? x : ''); }).filter(Boolean).join(' · ');
  const hasMore = !!(picks || p.note || (ctx.extraLines || '') || (mode === 'mine' && p.geo && typeof p.geo.lat === 'number'));
  return '<div class="pcard' + (open ? ' open' : '') + (mode === 'mine' && typeof plActiveKey !== 'undefined' && plActiveKey === key ? ' active' : '') + '" data-key="' + attrVal(key) + '"><div class="pc-data">'
    + '<div class="pc-head"><div class="pc-name" dir="auto">' + escapeHtml(p.name || ctx.fallbackName || 'Place') + '</div>' + (ctx.status || '') + '</div>' + flagsHtml(p.flags)
    + (p.area ? '<div class="pc-area" dir="auto">' + mpIcon('pin', { size: 13 }) + escapeHtml(p.area) + (p.town ? ' <span class="dim">· outside ' + escapeHtml(ctx.cityName || (mode === 'mine' || mode === 'nearby' ? plCityName() : '') || 'the city') + '</span>' + (mode === 'mine' && typeof plTownPick === 'function' ? ' <button type="button" class="chip mini" data-label="1" onclick="plTownPick(\'' + attrStr(p.town) + '\')" title="Only the places in ' + attrVal(p.town) + '">' + escapeHtml(p.town) + ' ⤴</button>' : '') : '') + '</div>' : '') /* r84-2 (١٣:٠٠): بلدة ضُمّت في الاستيراد → «Estepona · outside Marbella» */
    + (p.phone ? '<div class="pc-phone" dir="ltr">' + mpIcon('phone', { size: 13 }) + escapeHtml(p.phone) + '</div>' : '') /* r75a-٢: الهاتف سطرًا بسماعة (العناوين) لا بسطر الحي */
    + ((p.source && p.source.ownerId) ? '<div class="pc-fromrow"><span class="pc-chip pc-from" dir="auto">From ' + escapeHtml(plOwnerName(p.source.ownerId, p.source.ownerName)) + '</span></div>' : '') // ز-١-ب · r74m-٢ · r75a: الإسناد شريحة صغيرة تحت الحي — ظاهرة دائمًا
    + ((mode === 'others' && p.url && typeof savedByRowHtml === 'function') ? savedByRowHtml(p.url) : '') /* r116-أ: «saved by N» — من استعلام المدينة الواحد؛ مخفية حتى يصل رقمها */
    + (picks ? '<div class="pc-lab pc-more">Picks</div><div class="pc-val pc-more" dir="auto">' + escapeHtml(picks) + '</div>' : '')
    + (p.note ? '<div class="pc-note pc-more" dir="auto">' + escapeHtml(p.note) + '</div>' : '')
    + ((mode === 'mine' && p.geo && typeof p.geo.lat === 'number' && typeof tkPlusOf === 'function') ? '<div class="pc-more"><div class="pc-lab">Plus code</div><div class="pc-val" dir="ltr">' + escapeHtml(tkPlusOf(p.geo)) + ' ' + escapeHtml(plCityName() || '') + '</div></div>' : '') /* r87 (كلمة المالك ٠٠:٤٦–٠٠:٥١): البطاقة تعرّف بالمكان لا بتاريخ نقله — «Old category» حُذفت؛ ورمز دبوسنا يُعرض حيث يعرضه Google (تحت العنوان، في المطوي) للمقارنة سطرًا بسطر */
    + (ctx.extraLines ? '<div class="pc-more">' + ctx.extraLines + '</div>' : '')
    + (hasMore ? '<button type="button" class="pc-toggle" onclick="plCardToggle(this, \'' + attrStr(key) + '\')">' + (open ? 'Less <span class="arr">⌃</span>' : 'More <span class="arr">⌄</span>') + '</button>' : '')
    + '</div>' + (acts.length ? '<div class="pc-acts"><div class="pc-grid">' + acts.map(btn).join('') + '</div></div>' : '') + '</div>';
}
function othersPlaceRowHtml(p, owner, cityObj, catId, tripCityId, extra, o){ o = o || {}; /* r116-أ: o.onMap = فعل «On map» حين لا تكون البطاقة داخل صفحة صاحبها (الرائج) · o.extraLines = سطور خلف More */ // ر٧٢-أ-١د · r72q-2: صف مكان الآخرين — يمرّ بالمكوّن الموحَّد (وضع others)
  const safeUrl = attrStr(p.url), safeName = attrStr(p.name); /* r116 (المراجعة المستقلة ١): كل نص يدخل onclick يمرّ بالمرمِّز الواحد attrStr — كانت هنا استبدالات يدوية للفاصلة وحدها (اسم فيه " يكسر السمة، و &#39; يقطع النص) */
  const safeCity = attrStr(cityObj ? cityObj.name : ''), safeArea = attrStr(p.area);
  const okey = 'oid:' + owner.uid + ':' + (cityObj ? cityObj.id : '') + ':' + (p.id || hashUrl(p.url || ''));
  const cat = attrStr(catId || ''), uidA = attrStr(owner.uid), okeyA = attrStr(okey); const mine = !!(currentUser && owner.uid === currentUser.uid);
  const actions = [ /* r75a: البلاطات بأيقونات الطقم وأسمائها (وضع others) */
    mpMapsTile(p, cityObj, 'data-mpsrc="community" data-mpcat="' + attrVal(catId || '') + '"' + ((!mine && !p.nolist && p.url && owner.uid && cityObj && cityObj.id) ? ' data-mplist="' + attrVal(owner.uid + '_' + cityObj.id) + '"' : '') + ((!mine && p.url) ? ' data-mpview="1"' + ((cityObj && cityObj.id) ? ' data-mpvcity="' + attrVal(cityObj.id) + '"' : '') : '') /* r120 (ق١١-١٤-٠٨): مكان غيري — تفاعلي معه يُعدّ مشاهدة (من قائمة أو من «Popular in») */), /* غ-١ · r115-د (٣): قائمة المصدر على البلاطة — لعدّاد «المكان × القائمة» */
    (p.geo && typeof p.geo.lat === 'number' && cityObj) ? { cls: 'onmap', icon: 'map', label: 'On map', on: o.onMap || ("cmOpenPersonCityMap('" + attrStr(cityObj.id) + "', '" + attrStr(p.id || p.url) + "')"), title: 'Show on our map' } : { cls: 'onmap', icon: 'map', label: 'On map', disabled: true, title: 'No pin for this place yet' }, // ز-١-ب · r75a-٢: خريطتنا بلاطةً ثانية بالصف (قرار المالك) — لا «Map» بآخره
    { cls: 'bmk' + (isBookmarked(okey) ? ' on' : ''), icon: 'bookmark', fill: isBookmarked(okey), label: 'Bookmark', on: "togglePlaceBookmark('" + okeyA + "', '" + safeName + "', '" + cat + "', '" + attrStr(cityObj ? cityObj.id : '') + "', '" + safeArea + "', '" + uidA + "', '" + safeUrl + "', " + (isBookmarked(okey) ? 0 : 1) + ")", title: isBookmarked(okey) ? 'Bookmarked — tap to remove' : 'Bookmark' },
    { icon: 'trip', label: 'Trip', on: "cmAddOthersPlaceToTrip('" + attrStr(tripCityId || (cityObj ? cityObj.id : '')) + "', '" + cat + "', '" + attrStr(p.id || '') + "', '" + uidA + "', '" + safeName + "')", title: 'Add to one of my trips' },
    { icon: 'share', label: 'Share', on: "cmExportOthersPlace('" + okeyA + "', '" + safeName + "', '" + safeUrl + "', '" + attrStr(owner.nickname || 'a user') + "', '" + safeArea + "', '" + safeCity + "', '" + cat + "')", title: 'Preview and send' },
    mine ? null : (placeCopyOf(owner.uid, (cityObj ? cityObj.id : ''), catId || '', p.id || hashUrl(p.url || '')) ? { cls: 'on', icon: 'check', label: 'Saved', on: "showToast('Already in your list — with credit')", title: 'In your list — with credit' } : { icon: 'save', label: 'Save', on: "saveOthersPlace('" + uidA + "', '" + attrStr(cityObj ? cityObj.id : '') + "', '" + cat + "', '" + attrStr(p.id || '') + "')", title: 'Copy into my list — with credit' }), // ز-١-ب: حي
    mine ? (extra ? { cls: 'edit', icon: 'edit', label: 'Edit', on: extra, title: 'Edit in my list' } : null) : { cls: 'flag', icon: 'flag', label: 'Report', on: "openReport('place', '" + attrStr(owner.uid + ':' + (cityObj ? cityObj.id : '') + ':' + (catId || '') + ':' + (p.id || '')) + "')", title: 'Report' } // r75a-٢: على مكاني Edit مكان Report
  ];
  return placeCardHtml(p, 'others', { actions: actions, open: !!(p.topPlace && (p.note || (p.picks || []).length)), extraLines: o.extraLines || '' });
}

function othersCard(o){ // ر٦٩ذ (N-062) · r72r-3: بطاقة القائمة/الرحلة بنمط بطاقة المكان — يسارًا الاسم وأزواج «عنوان/قيمة» · يمينًا Actions شبكة تلتف
  const acts = [];
  acts.push({ html: o.openLabel || 'Open →', on: o.openHandler, title: 'Open' });
  const bmTap = String(o.bmHandler || '').replace(/\)\s*$/, ', ' + (o.bmOn ? 0 : 1) + ')'); /* r119: الزر يحمل ما رُسم عليه — المعالج لا يكتب إن خالفه الحال (mpTapAgrees). موضع واحد لكل بطاقات القوائم والرحلات */
  if (!o.bmSelf) acts.push({ cls: 'bmk' + (o.bmOn ? ' on' : ''), html: bmkSvg(!!o.bmOn) + '<span class="bmk-cnt">' + (o.cnt || 0) + '</span>', on: bmTap, title: o.bmOn ? 'Bookmarked — tap to remove' : 'Bookmark' });
  if (o.exportHandler) acts.push({ html: '📤', on: o.exportHandler, title: 'Send' });
  if (!o.bmSelf && o.saveHandler){ acts.push(o.savedOn ? { cls: 'on', html: 'Saved ✓', on: o.unsaveHandler || '', title: 'In your trips — tap to remove your copy' } : { html: 'Save', on: o.saveHandler, title: 'Copy into my trips — with credit' }); } /* r74m: لا زر «Save 3» — بطاقة بلا معالج حفظ لا تعرض حفظًا */
  if (!o.bmSelf && o.reportKey) acts.push({ cls: 'flag', html: '⚑', on: "openReport('" + attrStr(o.reportKind || 'list') + "', '" + attrStr(o.reportKey) + "')", title: 'Report' });
  const btn = function(a){ return '<button type="button" class="pc-a' + (a.cls ? ' ' + a.cls : '') + '" onclick="' + (a.on || '') + '" title="' + attrVal(a.title || '') + '">' + a.html + '</button>'; };
  const lines = (o.lines || []).map(function(l){ return '<div class="pc-lab">' + escapeHtml(l[0]) + '</div><div class="pc-val">' + l[1] + '</div>'; }).join('');
  return '<div class="pcard open"><div class="pc-data"><div class="pc-name" dir="auto">' + o.title + '</div>' + (o.sub ? '<div class="pc-lab">Details</div><div class="pc-val pc-area" dir="auto">' + o.sub + '</div>' : '') + lines + (o.stat ? '<div class="pc-lab">Views</div><div class="pc-val pc-area">' + o.stat.replace(' views', '') + '</div>' : '') + (o.bmSelf ? '<div class="pc-lab" title="' + (o.selfKind === 'trip' ? 'Bookmarks on your trip — the counter counts others' : 'Bookmarks on your list — the counter counts others') + '">Bookmarks</div><div class="pc-val pc-area">' + (o.cnt || 0) + '</div>' : '') + '</div>'
    + '<div class="pc-acts"><div class="pc-grid">' + acts.map(btn).join('') + '</div></div></div>';
}
function ownerLink(uid, name){ return '<a class="place-link linklike" onclick="viewCommunityUser(\'' + attrStr(uid) + '\')">' + escapeHtml(name || 'user') + '</a>'; } // ر٦٩ذ (N-060): الاسم نصًّا؛ شريحة الرجوع في مفكرتي فقط
let shareModalKind = 'trip';
// ر٦٩ش (N-057): معاينة التصدير — بطاقة بهوية التطبيق تُراجع قبل الإرسال (نصًّا الآن، صورةً مع عرض الرحلة الجديد)
// MyPickz — مولّد QR صغير مضمَّن (نمط البايت · تصحيح L · الإصدارات ١–١٠ · الأقنعة الثمانية بتقييمها) — لا اعتماد خارجي
function mpQR(text){
  const EXP = new Array(256), LOG = new Array(256); let x = 1;
  for (let i = 0; i < 255; i++){ EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  EXP[255] = EXP[0];
  const gmul = (a, b) => (!a || !b) ? 0 : EXP[(LOG[a] + LOG[b]) % 255];
  // [بايتات البيانات الكلية, بايتات التصحيح لكل كتلة, كتل] للإصدارات ١–١٠ بمستوى L
  const V = [[19,7,1],[34,10,1],[55,15,1],[80,20,1],[108,26,1],[136,18,2],[156,20,2],[194,24,2],[232,30,2],[274,18,4]];
  const bytes = new TextEncoder().encode(String(text || ''));
  let ver = -1; for (let v = 0; v < V.length; v++){ if (V[v][0] - 2 - (v + 1 >= 10 ? 1 : 0) >= bytes.length){ ver = v; break; } }
  if (ver < 0) return null;
  const [totalData, ecPer, blocks] = V[ver]; const n = ver + 1; const size = 17 + 4 * n;
  // البتات
  const bits = []; const push = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
  push(4, 4); push(bytes.length, n >= 10 ? 16 : 8); bytes.forEach(b => push(b, 8));
  const cap = totalData * 8; for (let i = 0; i < 4 && bits.length < cap; i++) bits.push(0); while (bits.length % 8) bits.push(0);
  const pads = [0xEC, 0x11]; for (let i = 0; bits.length < cap; i++) push(pads[i % 2], 8);
  const data = []; for (let i = 0; i < bits.length; i += 8){ let b = 0; for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]; data.push(b); }
  // مولّد ريد–سولومون
  let gen = [1]; for (let i = 0; i < ecPer; i++){ const ng = new Array(gen.length + 1).fill(0); for (let j = 0; j < gen.length; j++){ ng[j] ^= gen[j]; ng[j + 1] ^= gmul(gen[j], EXP[i]); } gen = ng; }
  const rs = (msg) => { const res = msg.concat(new Array(ecPer).fill(0)); for (let i = 0; i < msg.length; i++){ const c = res[i]; if (!c) continue; for (let j = 0; j < gen.length; j++) res[i + j] ^= gmul(gen[j], c); } return res.slice(msg.length); };
  // الكتل (متساوية الحجم بهذه الإصدارات لمستوى L عدا ما يُوزَّع بالتناوب)
  const per = Math.floor(totalData / blocks), extra = totalData % blocks; const dBlocks = [], eBlocks = []; let p = 0;
  for (let b = 0; b < blocks; b++){ const len = per + (b >= blocks - extra ? 1 : 0); const d = data.slice(p, p + len); p += len; dBlocks.push(d); eBlocks.push(rs(d)); }
  const out = []; const maxD = Math.max(...dBlocks.map(d => d.length));
  for (let i = 0; i < maxD; i++) dBlocks.forEach(d => { if (i < d.length) out.push(d[i]); });
  for (let i = 0; i < ecPer; i++) eBlocks.forEach(e => out.push(e[i]));
  // المصفوفة
  const M = Array.from({ length: size }, () => new Array(size).fill(null)); // null = فارغ · 0/1 وظيفي أو بيانات
  const F = Array.from({ length: size }, () => new Array(size).fill(false)); // وظيفي
  const setF = (r, c, v) => { M[r][c] = v; F[r][c] = true; };
  const finder = (r0, c0) => { for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++){ const rr = r0 + r, cc = c0 + c; if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue; const on = (r >= 0 && r <= 6 && c >= 0 && c <= 6) && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)); setF(rr, cc, on ? 1 : 0); } };
  finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
  for (let i = 8; i < size - 8; i++){ setF(6, i, i % 2 === 0 ? 1 : 0); setF(i, 6, i % 2 === 0 ? 1 : 0); }
  const AL = [[],[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]][n];
  AL.forEach(r0 => AL.forEach(c0 => { if (F[r0][c0]) return; for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) setF(r0 + r, c0 + c, (Math.max(Math.abs(r), Math.abs(c)) !== 1) ? 1 : 0); }));
  setF(size - 8, 8, 1);
  for (let i = 0; i < 9; i++){ if (i !== 6){ if (!F[8][i]) setF(8, i, 0); if (!F[i][8]) setF(i, 8, 0); } }
  for (let i = size - 8; i < size; i++){ if (!F[8][i]) setF(8, i, 0); if (!F[i][8]) setF(i, 8, 0); }
  // وضع البيانات
  const bitsOut = []; out.forEach(b => { for (let i = 7; i >= 0; i--) bitsOut.push((b >> i) & 1); });
  let bi = 0, up = true;
  for (let col = size - 1; col > 0; col -= 2){ if (col === 6) col--; for (let k = 0; k < size; k++){ const r = up ? size - 1 - k : k; for (let dc = 0; dc < 2; dc++){ const c = col - dc; if (F[r][c]) continue; M[r][c] = bi < bitsOut.length ? bitsOut[bi++] : 0; } } up = !up; }
  // الأقنعة والتقييم
  const masks = [(r,c)=>(r+c)%2===0,(r,c)=>r%2===0,(r,c)=>c%3===0,(r,c)=>(r+c)%3===0,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2===0,(r,c)=>(r*c)%2+(r*c)%3===0,(r,c)=>((r*c)%2+(r*c)%3)%2===0,(r,c)=>((r+c)%2+(r*c)%3)%2===0];
  const fmtBits = (mask) => { const d = (1 << 3) | mask; let v = d << 10; const g = 0x537; for (let i = 14; i >= 10; i--) if (v & (1 << i)) v ^= g << (i - 10); return ((d << 10) | v) ^ 0x5412; };
  const apply = (mask) => { const G = M.map(r => r.slice()); for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!F[r][c] && masks[mask](r, c)) G[r][c] ^= 1;
    const f = fmtBits(mask); const bit = i => (f >> i) & 1;
    // الصيغة (المواصفة): النسخة الأولى حول المكتشف العلوي الأيسر، والثانية: ٧ بتات رأسيًّا أسفل اليسار (من الأسفل) و٨ أفقيًّا أعلى اليمين
    for (let i = 0; i < 6; i++) G[8][i] = bit(14 - i); G[8][7] = bit(8); G[8][8] = bit(7); G[7][8] = bit(6); for (let i = 0; i < 6; i++) G[5 - i][8] = bit(5 - i);
    for (let i = 0; i < 7; i++) G[size - 1 - i][8] = bit(14 - i); for (let i = 0; i < 8; i++) G[8][size - 8 + i] = bit(7 - i);
    G[size - 8][8] = 1; return G; };
  const penalty = (G) => { let s = 0; const run = (get) => { for (let i = 0; i < size; i++){ let cnt = 1; for (let j = 1; j < size; j++){ if (get(i, j) === get(i, j - 1)){ cnt++; if (cnt === 5) s += 3; else if (cnt > 5) s++; } else cnt = 1; } } };
    run((i, j) => G[i][j]); run((i, j) => G[j][i]);
    for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++){ const v = G[r][c]; if (v === G[r][c + 1] && v === G[r + 1][c] && v === G[r + 1][c + 1]) s += 3; }
    const pat = [1,0,1,1,1,0,1,0,0,0,0], pat2 = [0,0,0,0,1,0,1,1,1,0,1];
    const scan = (get) => { for (let i = 0; i < size; i++) for (let j = 0; j <= size - 11; j++){ let a = true, b = true; for (let k = 0; k < 11; k++){ const v = get(i, j + k); if (v !== pat[k]) a = false; if (v !== pat2[k]) b = false; } if (a) s += 40; if (b) s += 40; } };
    scan((i, j) => G[i][j]); scan((i, j) => G[j][i]);
    let dark = 0; for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += G[r][c]; const k = Math.abs(Math.round(dark * 100 / (size * size)) - 50); s += Math.floor(k / 5) * 10; return s; };
  let best = null, bestS = Infinity, bestMask = 0;
  for (let m = 0; m < 8; m++){ const G = apply(m); const sc = penalty(G); if (sc < bestS){ bestS = sc; best = G; bestMask = m; } }
  return { size: size, modules: best, version: n, mask: bestMask };
}

// ر٧٠ح (N-076 v2 — تصميم المالك): بطاقة المكان/القائمة/الرحلة بلغة تُختار عند التصدير، QR لرابط الموقع، الاختيارات والملاحظات، الأقسام الفارغة لا تظهر، الطويلة بطاقات متعددة
let exportLang = 'en';
const XC_T = { en: { place: 'Place card', list: 'List card', trip: 'Trip card', picks: 'Picks', notes: 'Notes', places: 'places', place1: 'place', day: 'Day', days: 'days', day1: 'day', from: 'from the list of', list: 'list', cont: '(cont.)', scan: 'Scan to open in MyPickz', morning: 'Morning', midday: 'Noon', afternoon: 'Afternoon', evening: 'Evening' },
               ar: { place: 'بطاقة مكان', list: 'بطاقة قائمة', trip: 'بطاقة رحلة', picks: 'الاختيارات', notes: 'ملاحظات', places: 'أماكن', place1: 'مكان', day: 'اليوم', days: 'أيام', day1: 'يوم', from: 'من قائمة', list: 'قائمة', cont: '(تتمة)', scan: 'امسح لفتحها في MyPickz', morning: 'صباح', midday: 'ظهيرة', afternoon: 'عصر', evening: 'مساء' } };
function catPathOf(catId){ const c = plCatsAll().find(function(x){ return x.id === catId; }); if (c) return (c.section ? c.section + ' › ' : '') + c.name; const pc = privateCategoryList().find(function(x){ return x.id === catId; }); return pc ? pc.name : (catId || ''); }
function xcEntry(p, extra){ return Object.assign({ name: p.name || p.placeName || 'Place', fine: (p.flags || []).indexOf('fine_dining') >= 0, area: p.area || '', url: p.url || '', picks: (p.picks || []).map(function(x){ return x && x.name ? x.name : ''; }).filter(Boolean), note: p.note || '' }, extra || {}); }
function exportCardModel2(kind, id){
  const me = (userListData && userListData.nickname) || ''; const m = { type: 'list', title: '', city: '', area: '', count: '', owner: me, groups: [], open: '' };
  const openOf = function(src, to){ const u = mpShareUrl({ src: src, ref: 'card', to: to }); return u.indexOf('to=') >= 0 ? u : ''; }; /* r116-هـ (ق١١-١١-١٢ بند ٣): رمز التذييل يفتح القائمة أو الرحلة نفسها في MyPickz — للعامة وحدها (رابط إلى خاصّ لا يفتح شيئًا)، موسومًا ref=card ليُعدّ */
  const lang = exportLang;
  if (kind === 'oplace'){ const p = cmCache.places[id] || {}; m.type = 'place'; m.title = ''; m.city = p.city || ''; m.area = p.area || ''; m.owner = p.owner || me; // ر٧٠ح-٢ (قرار المالك): الرأس المدينة – المنطقة فقط؛ الاسم بالصندوق مرة واحدة
    m.groups = [{ label: p.category ? catPathOf(p.category) : '', entries: [xcEntry(Object.assign({}, p, { area: '' }))] }]; return m; }
  if (kind === 'trip' || kind === 'otrip'){ const t = kind === 'trip' ? userTrips.find(function(x){ return x.id === id; }) : cmCache.trips[id]; if (!t) return m; m.type = 'trip';
    m.title = tripTitle(t); m.city = (t.cities || []).map(function(c){ return c.cityName; }).filter(Boolean).join(' · ') || t.cityName || ''; { const __o = kind === 'trip' ? (currentUser && currentUser.uid) : t.ownerId; if (t.public === true && __o && t.id) m.open = openOf('trip', 't.' + __o + '.' + t.id); } m.owner = kind === 'trip' ? me : (t.ownerName || tripOwnerNickOf(t.ownerId) || t.nickname || t.ownerNick || 'a user'); /* r120 (ع٤-٤ — قيس): بطاقة رحلة غيري كانت تكتب «a user» دائمًا — مستند الرحلة لا يحمل اسمًا */
    const nd = tripDayCount(t), np = tripPlaceCount(t);
    m.count = nd + ' ' + (nd === 1 ? XC_T[lang].day1 : XC_T[lang].days) + ' · ' + np + ' ' + (np === 1 ? XC_T[lang].place1 : XC_T[lang].places);
    const res = resolvedTripCache[kind === 'trip' ? t.id : ('community_' + t.id)] || null; const days = res ? res.days : (tripHasPlan(t) ? t.plan.days : []);
    days.forEach(function(d){ if (d.mode === 'daytrip'){ const arr = d.stops || []; if (!arr.length) return; m.groups.push({ label: XC_T[lang].day + ' ' + d.n + ' · ' + (lang === 'ar' ? 'رحلة يوم' : 'Day trip'), entries: arr.map(function(e){ return xcEntry(tripXcSrc(e)); }) }); return; } /* r92 */ TRIP_PERIODS.forEach(function(p){ const arr = d.periods[p] || []; if (!arr.length) return; const entries = []; arr.forEach(function(e){ entries.push(xcEntry(tripXcSrc(e))); (e.alts || []).forEach(function(a){ entries.push(xcEntry(Object.assign(tripXcSrc(a), { name: (lang === 'ar' ? 'أو ' : 'or ') + (a._p && a._p.name || a.name || 'Place') }))); }); });
      m.groups.push({ label: XC_T[lang].day + ' ' + d.n + ' · ' + (XC_T[lang][p] || TRIP_PERIOD_LABEL[p]), entries: entries }); }); }); return m; } // الصينية لا تُصدَّر (الاختيار ١٣)
  // القائمة: مكاني (افتراضي) أو قائمة الآخرين
  m.type = 'list'; let cats, r;
  if (kind === 'olist'){ r = cmCache.lists[id] || {}; m.owner = r.nickname || 'a user'; m.city = r.cityName || r.cityId || ''; cats = r.categories || {}; if (r.public === true && id) m.open = openOf('ulist', 'l.' + id); /* r116 (المراجعة ٧): العلنية المثبتة وحدها — «غير معلوم» ليس عامًّا */ }
  else { m.city = plCityName(); cats = (myCityListData.categories || {}); if (myCityListData.public === true && currentUser && cityListCityId) m.open = openOf('ulist', 'l.' + currentUser.uid + '_' + cityListCityId); }
  m.title = m.city + ' ' + XC_T[lang].list; let n = 0;
  plCatsAll().forEach(function(c){ const live = ((cats[c.id] || {}).places || []).filter(function(p){ return p && (p.name || p.url) && (kind === 'olist' || typeof plExportPicked !== 'function' || plExportPicked(c.id, p)); }); /* r116-ل: قائمتي بما اختاره المستخدم في خطوة «choose places» */ if (!live.length) return; n += live.length; m.groups.push({ label: catPathOf(c.id), entries: live.map(function(p){ return xcEntry(p); }) }); });
  m.count = n + ' ' + (n === 1 ? XC_T[lang].place1 : XC_T[lang].places); return m;
}
function tripXcSrc(e){ const p = (e && e._p) || {}; return { name: p.name || e.name || 'Place', area: p.area || '', url: p.url || '', picks: p.picks || [], note: e.alert || p.note || '', flags: p.flags || [] }; } // مدخل الخطة → مصدر بطاقة التصدير (التنبيه يحل محل الملاحظة)
function xcWrap(g, text, maxW, maxLines){ const words = String(text || '').split(/\s+/); const lines = []; let cur = ''; words.forEach(function(w){ const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur){ lines.push(cur); cur = w; } else cur = t; }); if (cur) lines.push(cur); if (lines.length > maxLines){ lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/.{3}$/, '…'); } return lines; }
function xcIsRtl(t){ return /[\u0600-\u06FF]/.test(String(t || '')); }
function exportCardCanvases(kind, id){
  const m = exportCardModel2(kind, id); const L = XC_T[exportLang]; const rtl = exportLang === 'ar';
  const W = 1080, pad = 64, QR = 132; const cs = getComputedStyle(document.documentElement); const C = function(v){ return (cs.getPropertyValue(v) || '').trim(); };
  const IVORY = C('--ivory'), IVB = C('--ivory-bright'), SAFF = C('--saffron'), INK = C('--ink'), INKS = C('--ink-soft'), NIGHT = C('--paper'), NIGHT2 = C('--night-2');
  const probe = document.createElement('canvas').getContext('2d');
  const entryH = function(e){ probe.font = '500 30px Cairo, sans-serif'; let h = 58; if (e.area) h += 38; if (e.picks.length) h += 52 + e.picks.length * 34; if (e.note) h += 52 + xcWrap(probe, e.note, W - pad * 2 - 40 - (e.url ? QR + 24 : 0), 3).length * 34; return Math.max(h, e.url ? QR + 40 : 0) + 16; }; // ر٧٠ك-٢: مسافات أوسع بين الاسم والاختيارات والملاحظات
  // التقسيم إلى صفحات بحسب الارتفاع (رأس ٣٠٠ · تذييل ١٨٠ · سقف ١٧٠٠ للجسم)
  const CAP = 1700; const pages = []; let page = [], used = 0;
  m.groups.forEach(function(gr){ let first = true, entries = gr.entries.slice(); while (entries.length){ let take = []; let h = gr.label ? 48 : 0; while (entries.length){ const eh = entryH(entries[0]); if (used + h + eh > CAP && (take.length || page.length)) break; take.push(entries.shift()); h += eh; }
      if (!take.length){ pages.push(page); page = []; used = 0; continue; } page.push({ label: gr.label ? (first ? gr.label : gr.label + ' ' + L.cont) : '', entries: take }); used += h; first = false; if (entries.length){ pages.push(page); page = []; used = 0; } } });
  if (page.length || !pages.length) pages.push(page); if (pages.length > 10) pages.length = 10;
  const out = [];
  pages.forEach(function(secs, pi){
    let body = 0; secs.forEach(function(sc){ body += (sc.label ? 48 : 0); sc.entries.forEach(function(e){ body += entryH(e); }); });
    const FQ = m.open ? 168 : 0, FH = FQ ? 204 : 140; /* r116-هـ: تذييل أعلى حين يحمل رمز الفتح */ const H = 300 + body + FH + 40 + 24; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    const tx = function(t, x, y, font, color, align){ g.font = font; g.fillStyle = color; const r = xcIsRtl(t) || (rtl && !/[A-Za-z]/.test(t)); g.direction = r ? 'rtl' : 'ltr'; g.textAlign = align || (rtl ? 'right' : 'left'); g.fillText(String(t), align ? x : (rtl ? W - x : x), y); };
    g.fillStyle = IVORY; g.fillRect(0, 0, W, H); g.fillStyle = IVB; g.beginPath(); g.roundRect(32, 32, W - 64, H - 64, 40); g.fill();
    g.fillStyle = SAFF; g.beginPath(); if (rtl) g.roundRect(W - 32 - 300, 32, 300, 64, [0, 40, 0, 24]); else g.roundRect(32, 32, 300, 64, [40, 0, 24, 0]); g.fill();
    tx(L[m.type], 60, 76, '800 26px Cairo, sans-serif', INK);
    if (m.title){ tx(m.title, pad, 176, '800 58px Cairo, sans-serif', INK); tx([m.city, m.area].filter(Boolean).join(' – ') + (m.count ? '  ·  ' + m.count : ''), pad, 226, '500 30px Cairo, sans-serif', INKS); }
    else tx([m.city, m.area].filter(Boolean).join(' – '), pad, 196, '800 44px Cairo, sans-serif', INK); // بطاقة المكان: المدينة – المنطقة عنوانًا
    g.fillStyle = SAFF; g.fillRect(pad, 254, W - pad * 2, 4);
    let y = 300, num = 0;
    const chip = function(text, x, yBase, font){ g.font = font; const w = g.measureText(text).width + 28; const cx = rtl ? (W - x - w) : x; g.fillStyle = SAFF; g.beginPath(); g.roundRect(cx, yBase - 26, w, 36, 18); g.fill(); g.fillStyle = INK; g.direction = 'ltr'; g.textAlign = 'left'; g.fillText(text, cx + 14, yBase); return w; }; // شريحة زعفرانية
    secs.forEach(function(sc){ if (sc.label){ tx(sc.label, pad, y + 30, '800 26px Cairo, sans-serif', INKS);
        if (m.type === 'place' && sc.entries.some(function(e){ return e.fine; })){ g.font = '800 26px Cairo, sans-serif'; const lw = g.measureText(sc.label).width; chip('Fine dining', pad + lw + 18, y + 30, '800 22px Cairo, sans-serif'); } // ر٧٠ك-٢: العلامة بجوار التصنيف الفرعي
        y += 48; }
      sc.entries.forEach(function(e){ const h = entryH(e); g.fillStyle = IVORY; g.beginPath(); g.roundRect(pad, y, W - pad * 2, h - 16, 18); g.fill();
        const textW = W - pad * 2 - 40 - (e.url ? QR + 24 : 0); let ty = y + 42; num++;
        tx((m.type === 'list' ? num + '. ' : '') + e.name, pad + 20, ty, '800 32px Cairo, sans-serif', INK);
        if (e.fine && m.type !== 'place'){ g.font = '800 32px Cairo, sans-serif'; const nw = g.measureText((m.type === 'list' ? num + '. ' : '') + e.name).width; chip('Fine dining', pad + 20 + nw + 16, ty, '800 20px Cairo, sans-serif'); } // القوائم والرحلات: بجوار الاسم
        if (e.area){ ty += 38; tx(e.area, pad + 20, ty, '500 28px Cairo, sans-serif', INKS); }
        if (e.picks.length){ ty += 52; tx(L.picks, pad + 20, ty, '800 24px Cairo, sans-serif', SAFF); e.picks.forEach(function(pk){ ty += 34; tx('• ' + pk, pad + 20, ty, '500 28px Cairo, sans-serif', INK); }); }
        if (e.note){ ty += 52; tx(L.notes, pad + 20, ty, '800 24px Cairo, sans-serif', SAFF); g.font = '500 28px Cairo, sans-serif'; xcWrap(g, e.note, textW, 3).forEach(function(ln){ ty += 34; tx(ln, pad + 20, ty, '500 28px Cairo, sans-serif', INK); }); }
        if (e.url){ const q = mpQR(e.url); if (q){ const qx = rtl ? pad + 20 : W - pad - 20 - QR, qy = y + 20, cell = QR / (q.size + 2); g.fillStyle = IVB; g.fillRect(qx, qy, QR, QR); g.fillStyle = INK; for (let r = 0; r < q.size; r++) for (let c = 0; c < q.size; c++) if (q.modules[r][c]) g.fillRect(qx + (c + 1) * cell, qy + (r + 1) * cell, cell + 0.5, cell + 0.5); } }
        y += h; }); });
    g.fillStyle = NIGHT; g.beginPath(); g.roundRect(32, H - 32 - FH, W - 64, FH, [0, 0, 40, 40]); g.fill();
    let fx = pad; if (FQ){ const q = mpQR(m.open); if (q){ const qx = pad, qy = H - 32 - FH + (FH - FQ) / 2, cell = FQ / (q.size + 4); /* هامش هادئ بوحدتين حول الرمز: رابطه أطول من رابط المكان */ g.fillStyle = IVB; g.beginPath(); g.roundRect(qx, qy, FQ, FQ, 10); g.fill(); g.fillStyle = INK; for (let r = 0; r < q.size; r++) for (let c = 0; c < q.size; c++) if (q.modules[r][c]) g.fillRect(qx + (c + 2) * cell, qy + (r + 2) * cell, cell + 0.5, cell + 0.5); fx = pad + FQ + 28; g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = 'left'; g.fillStyle = IVB; g.font = '700 24px Cairo, sans-serif'; g.fillText(L.scan, fx, H - 32 - FH + 60); } }
    g.direction = 'ltr'; g.textAlign = 'left'; g.fillStyle = SAFF; g.font = '800 40px Cairo, sans-serif'; g.fillText('MyPickz', fx, H - 96); g.fillStyle = NIGHT2; g.font = '500 24px Cairo, sans-serif'; g.fillText('mypickz.app' + (pages.length > 1 ? '  ·  ' + (pi + 1) + '/' + pages.length : ''), fx, H - 60);
    if (m.owner){ g.textAlign = 'right'; g.direction = rtl ? 'rtl' : 'ltr'; g.fillStyle = NIGHT2; g.font = '500 24px Cairo, sans-serif'; g.fillText(L.from, W - pad, H - 104); g.fillStyle = IVB; g.font = '800 36px Cairo, sans-serif'; g.direction = 'ltr'; g.fillText('@' + m.owner, W - pad, H - 60);
      const ox = W - pad - g.measureText('@' + m.owner).width - 56, oy = H - 74; g.strokeStyle = IVB; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.arc(ox + 12, oy - 12, 8, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(ox - 2, oy + 12); g.quadraticCurveTo(ox + 12, oy - 4, ox + 26, oy + 12); g.stroke(); g.beginPath(); g.moveTo(ox + 34, oy - 14); g.lineTo(ox + 34, oy + 2); g.moveTo(ox + 26, oy - 6); g.lineTo(ox + 42, oy - 6); g.stroke(); }
    out.push(cv); });
  return { canvases: out, model: m };
}
function exportCardHtml(kind, id){ // المعاينة = صورة البطاقة نفسها (الصفحة الأولى) + اختيار اللغة
  const chips = '<div class="chiprow" style="justify-content:center;margin:0 0 8px;"><button type="button" class="chip' + (exportLang === 'en' ? ' on' : '') + '" onclick="setExportLang(\'en\')">English</button><button type="button" class="chip' + (exportLang === 'ar' ? ' on' : '') + '" onclick="setExportLang(\'ar\')">العربية</button></div>';
  let r; try{ r = exportCardCanvases(kind, id); }catch(e){ return chips + '<div class="mp-empty mini">Could not draw the card</div>'; }
  const n = r.canvases.length; const src = r.canvases[0].toDataURL('image/png');
  return chips + '<img class="xc-img" src="' + src + '" alt="card">' + (n > 1 ? '<p class="mini dim" style="text-align:center;margin:6px 0 0;">You will send ' + n + ' cards</p>' : '');
}
let __xcLast = null;
function setExportLang(l){ exportLang = (l === 'ar') ? 'ar' : 'en'; if (__xcLast) openExportPreview(__xcLast.kind, __xcLast.id); }
async function sendExportCard(kind, id){
  try{ if (document.fonts && document.fonts.ready) await document.fonts.ready; }catch(e){}
  let r; try{ r = exportCardCanvases(kind, id); }catch(e){ showToast('Could not draw the card'); return; }
  const blobs = []; for (const cv of r.canvases){ const b = await new Promise(function(res){ cv.toBlob(res, 'image/png'); }); if (b) blobs.push(b); }
  if (!blobs.length){ showToast('Could not draw the card'); return; }
  const files = blobs.map(function(b, i){ return new File([b], 'mypickz-card' + (blobs.length > 1 ? '-' + (i + 1) : '') + '.png', { type: 'image/png' }); });
  try{ if (navigator.canShare && navigator.canShare({ files: files })){ await navigator.share({ files: files, title: r.model.title }); closeExportPreview(); mpCardSent(kind, id); /* r116-ح · r120: بطاقة أُرسلت صورةً — المستويان من الفعل نفسه */ return; } }catch(e){ if (e && e.name === 'AbortError') return; }
  files.forEach(function(f){ const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); });
  showToast(files.length > 1 ? files.length + ' cards saved as images' : 'Card saved as an image'); closeExportPreview(); mpCardSent(kind, id); /* r120: أو نُزّلت */
}
function openExportPreview(kind, id){ /* r109-ب (المراجعة): بطاقة رحلة أو قائمة غيري تُبنى من ذاكرة السوق — تمرّ بقراءة التحقق نفسها قبل أن تخرج من الجهاز */
  if (kind === 'otrip'){ cmVerifyTrip(id).then(function(v){ if (v.ok){ const __on = (cmCache.trips[id] || {}).ownerName; cmCache.trips[id] = __on ? Object.assign({ ownerName: __on }, v.trip) : v.trip; /* r120 (ع٤-٤): الاسم الذي حمّله السوق يبقى على ما عاد من قراءة التحقق */ openExportPreviewNow(kind, id); } else if (v.gone){ const t0 = cmCache.trips[id] || {}; cmTripGone(id, t0.ownerId); showToast('This trip is no longer available'); if (currentTab === 'Community') renderCommunityModal(); } else mpErrToast('Could not open this trip', v.err); }); return; }
  if (kind === 'olist'){ const __o = String(id).split('_')[0], __c = String(id).split('_').slice(1).join('_'); mpData.cityLists.getIndex(__o, __c).then(function(d){ if (cmStillOpen(d ? Object.assign({}, d, { ownerId: d.ownerId || __o }) : null)){ mpCardPublic['olist:' + id] = d.public === true; /* r120 (المراجعة ٣٤): البطاقة تُعدّ لصاحبها حين تكون قائمته عامة — من قراءة التحقق نفسها */ openExportPreviewNow(kind, id); } else { delete cmCache.lists[id]; cmWrote('lists', id, true, __o); showToast('This list is no longer available'); if (currentTab === 'Community') renderCommunityModal(); } }, function(e){ if (e && e.code === 'permission-denied'){ delete cmCache.lists[id]; cmWrote('lists', id, true, __o); showToast('This list is no longer available'); if (currentTab === 'Community') renderCommunityModal(); } else { mpSwallow(e, 'check-list'); mpErrToast('Could not open this list', e); } }); return; }
  openExportPreviewNow(kind, id); }
function openExportPreviewNow(kind, id){
  const bd = document.getElementById('tripShareBackdrop'); shareModalKind = 'export'; __xcLast = { kind: kind, id: id }; // ر٧٠ح
  bd.innerHTML = '<div class="modal night"><div class="hdr"><button type="button" class="bk hidden">← Back</button><span class="ttl">📤 Send</span><button type="button" class="x" onclick="closeExportPreview()" aria-label="Close">✕</button></div>' + exportCardHtml(kind, id) /* r75c (البند ١٠): معاينة الإرسال على القشرة الليلية */
    + ((kind === 'trip' || kind === 'otrip') /* r79 (ج · القرار ١) · r79-٢ (قرار المالك): للرحلة المخطط أولًا ممتلئًا ثم الصورة؛ لغيرها الصورة أولًا */
        ? '<button type="button" class="cta wide" style="margin-top:12px" onclick="sendTripItinerary(\'' + kind + '\', \'' + attrStr(id || '') + '\')">Send as itinerary</button><div class="xc-hint">a page that opens offline, with a map sketch and a QR code for every stop</div>'
          + '<button type="button" class="btn btn-ghost wide" onclick="sendExportCard(\'' + kind + '\', \'' + attrStr(id || '') + '\')">Send as image</button>'
        : '<button type="button" class="cta wide" style="margin-top:12px" onclick="sendExportCard(\'' + kind + '\', \'' + attrStr(id || '') + '\')">Send as image</button>')
    + '<button type="button" class="btn btn-ghost" onclick="closeExportPreview(); ' + (kind === 'trip' ? "exportOwnTripRow('" + attrStr(id) + "')" : kind === 'olist' ? "exportOtherList('" + attrStr(String(id).split('_')[0]) + "', '" + attrStr(String(id).split('_').slice(1).join('_')) + "')" : kind === 'otrip' ? "exportOtherTrip('" + attrStr(id) + "')" : kind === 'oplace' ? "cmSendCachedPlace('" + attrStr(id) + "')" : 'plExportCityList()') + '">Send as text</button>'
    + (kind === 'list' && typeof plExportRender === 'function' ? '<button type="button" class="btn btn-ghost" onclick="plExportRender(false)">← Choose places · ' + plExportCount().join(' of ') + '</button>' : '') /* r116-ل: العودة إلى الاختيار بما هو عليه */
    + '<button type="button" class="btn btn-ghost" onclick="closeExportPreview()">Cancel</button></div>';
  bd.classList.add('show');
}
// ر٦٩ث (N-057): البطاقة صورةً — تُرسم على لوحة رسم بهوية التطبيق وتُرسل عبر ورقة مشاركة النظام (أو تُنزَّل)
const cmCache = { lists: {}, trips: {}, places: {} }; // ر٦٩ذ (N-057): ما حُمِّل بالسوق يخدم بطاقة التصدير
function closeExportPreview(){ const bd = document.getElementById('tripShareBackdrop'); if (bd) bd.classList.remove('show'); }
/* ═══ r80 (الدفعة د · القرار ١١ في أ-٢): المجموعات المحفوظة للمشاركة — اسم + أعضاء (uid · اسم المستخدم) ملكٌ لصاحبها وحده في users/{uid}.shareGroups؛ لا يراها أعضاؤها ولا تُنشئ صلة بينهم.
   المشاركة مع مجموعة = لقطة: إضافة أعضائها الحاليين إلى sharedWith كما لو أُضيفوا واحدًا واحدًا؛ ما يُخزَّن في القائمة والرحلة لا يتغير. لا قراءة إضافية: تُلتقط من مستند المستخدم المقروء عند الدخول. الحدود: ١٠ مجموعات · ٣٠ عضوًا · اسم ≤ ٢٤ حرفًا ═══ */
const SG_MAX_GROUPS = 10, SG_MAX_MEMBERS = 30, SG_NAME_MAX = 24;
let mpShareGroups = []; let mpShareGroupsLoaded = false; let sgView = null; let __sgEnsureTried = false; /* د-٣: محاولة احتياط واحدة بالجلسة — لا إعادة فتح متكررة */ // sgView = معرّف المجموعة المفتوحة داخل نافذة Shared with
function sgNorm(list){ return (Array.isArray(list) ? list : []).filter(function(g){ return g && typeof g === 'object' && g.id && g.name; }).slice(0, SG_MAX_GROUPS).map(function(g){ const seen = {}; return { id: String(g.id), name: String(g.name).slice(0, SG_NAME_MAX), members: (Array.isArray(g.members) ? g.members : []).filter(function(m){ return m && m.uid && !seen[m.uid] && (seen[m.uid] = true); }).slice(0, SG_MAX_MEMBERS).map(function(m){ return { uid: String(m.uid), nickname: String(m.nickname || 'user').slice(0, 40) }; }) }; }); }
let mpShareGroupsFor = null; /* r120 (المراجعة المستقلة ٣): لمن حُمّلت المجموعات — كانت مجموعات الحساب السابق تبقى في الذاكرة وتُكتب في مستند التالي */
function sgLoadFrom(data){ mpShareGroups = sgNorm(data && data.shareGroups); mpShareGroupsLoaded = true; mpShareGroupsFor = currentUser ? currentUser.uid : null; } // تُستدعى بعد قراءة users/{uid} عند الدخول
async function sgEnsureLoaded(){ if (!currentUser || (mpShareGroupsLoaded && mpShareGroupsFor === currentUser.uid)) return; const __who = currentUser.uid, __gen = mpSessionGen; try{ const d = await mpData.users.get(__who); if (!mpSameUser(__who, __gen)) return; sgLoadFrom(d.exists ? d.data() : {}); }catch(e){ if (mpSameUser(__who, __gen)) mpShareGroupsLoaded = false; } }
async function sgSave(){ if (!currentUser) return false; if (!mpShareGroupsLoaded || mpShareGroupsFor !== currentUser.uid){ showToast('Your groups are still loading — try again in a moment'); return false; } /* r120: الحقل يُكتب كله من الذاكرة — لا يُكتب ما لم يُحمَّل لهذا المستخدم */ try{ await mpData.users.merge(currentUser.uid, { shareGroups: mpShareGroups }); return true; }catch(e){ mpSwallow(e, 'share-group-save'); mpErrToast('Could not save the group', e); return false; } /* r100-هـ */ }
function sgById(id){ return mpShareGroups.find(function(g){ return g.id === id; }) || null; }
function sgTarget(){ if (shareModalKind === 'trip') return userTrips.find(function(t){ return t.id === currentTripId; }) || null; return myCityListData || null; }
async function sgSaveTarget(target, kind, city){ /* r120: النوع يمرّره المستدعي (ما فُتحت له النافذة) — والقائمة تُتبعها خطط يومها كما في إضافة شخص وإزالته (كانت خطط اليوم تُبقي من أُخرج حتى الجلسة التالية) */ if ((kind || shareModalKind) === 'trip'){ const __tr = await saveTrip(target); return __tr === undefined ? 'saved' : (__tr === 'discarded' ? 'discarded' : 'kept'); /* r120 (و-٣ · ق١١-١٧-٢٣ — قيس): النتيجة من الحفظ نفسه — كانت «saved» دائمًا فيُقال «Shared with…» أو «No longer shared» والحفظ فشل */ } const __c = city || cityListCityId; /* ق١١-١٧-٠٣: قبل الانتظار */ const __r = await plSaveAsk(); if (__r === 'saved'){ try{ if (typeof dpSyncWithList === 'function') await dpSyncWithList(__c); }catch(e){ mpSwallow(e, 'dayplans-sync'); } } return __r; } /* r120 (ق١١-١٧-٠٣ · المراجعة المستقلة ١٨ — قيس): الباب الرابع للمشاركة — كان يقول «Shared with …» والحفظ فشل، ويزامن خطط اليوم بمشاركة لم تُحفظ حين لا يبدأ الحفظ */
function sgPresent(target, g){ const sw = (target && target.sharedWith) || []; return g.members.filter(function(m){ return sw.indexOf(m.uid) >= 0; }).length; }
function sgReopen(){ if (shareModalKind === 'trip') openShareModal('trip', currentTripId); else openShareModal('list'); }
function sgRowsHtml(target){
  const names = (target.sharedWith || []).length;
  let h = '<label class="flabel sg-lab">Groups <span class="dim">· share with several people in one tap</span></label><div class="chiprow sg-row">';
  mpShareGroups.forEach(function(g){ const all = g.members.length > 0 && sgPresent(target, g) === g.members.length; h += '<span class="sg-chip"><button type="button" class="chip' + (all ? ' on' : '') + '" onclick="sgShareWith(\'' + attrStr(g.id) + '\')" title="' + (all ? 'Everyone in this group already has access — tap to stop sharing with them' : 'Share with everyone in this group') + '">👥 ' + escapeHtml(g.name) + ' · ' + g.members.length + '</button><button type="button" class="chip ico sg-more" onclick="sgOpen(\'' + attrStr(g.id) + '\')" title="Members · rename · delete">⋯</button></span>'; });
  h += (mpShareGroups.length < SG_MAX_GROUPS ? '<button type="button" class="chip" onclick="sgNew()">＋ New group</button>' : '') + '</div>';
  if (names >= 2 && mpShareGroups.length < SG_MAX_GROUPS) h += '<button type="button" class="btn btn-ghost wide sg-savecur" onclick="sgSaveCurrent()">Save these ' + names + ' as a group</button>';
  return h;
}
function sgGroupHtml(g){
  let h = '<label class="flabel">👥 ' + escapeHtml(g.name) + ' — ' + g.members.length + (g.members.length === 1 ? ' member' : ' members') + ' <span class="dim">· only you see this group</span></label>';
  h += g.members.length ? g.members.map(function(m){ return '<div class="sharerow"><span>👤 ' + escapeHtml(m.nickname) + '</span><button type="button" class="btn btn-ghost" style="width:auto;margin:0;padding:5px 10px" onclick="sgRemoveMember(\'' + attrStr(g.id) + '\', \'' + attrStr(m.uid) + '\')" title="Remove from the group">✕</button></div>'; }).join('') : '<div class="mp-empty mini">No members yet — add people by their username.</div>';
  h += '<button type="button" class="cta wide" style="margin-top:12px"' + (g.members.length < SG_MAX_MEMBERS ? '' : ' disabled') + ' onclick="sgAddMember(\'' + attrStr(g.id) + '\')"><b>＋</b> Add by username</button>';
  h += '<div class="sheet-alts sg-acts"><button type="button" class="btn btn-ghost" onclick="sgRename(\'' + attrStr(g.id) + '\')">Rename</button><button type="button" class="btn btn-ghost sheet-danger" onclick="sgDelete(\'' + attrStr(g.id) + '\')">Delete group</button></div>';
  h += '<button type="button" class="btn btn-ghost wide" onclick="sgView = null; sgReopen()">← Back</button>';
  return h;
}
function sgOpen(id){ if (!sgById(id)) return; sgView = id; sgReopen(); }
async function sgNameAsk(initial){ const v = await openInputModal(initial ? 'Rename the group' : 'Name the group', 'e.g. Family, Trip crew', initial || ''); if (v === null) return null; const name = String(v || '').trim().slice(0, SG_NAME_MAX); if (!name){ showToast('Give the group a name'); return null; } if (mpShareGroups.some(function(g){ return g.name.toLowerCase() === name.toLowerCase() && g.name !== initial; })){ showToast('You already have a group with this name'); return null; } return name; }
async function sgNew(){ await sgEnsureLoaded(); if (mpShareGroups.length >= SG_MAX_GROUPS){ showToast('Groups are limited to ' + SG_MAX_GROUPS); return; } const name = await sgNameAsk(''); if (!name) return; const g = { id: 'g_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, members: [] }; mpShareGroups.push(g); if (await sgSave()){ sgView = g.id; } sgReopen(); }
async function sgSaveCurrent(){ await sgEnsureLoaded(); const target = sgTarget(); if (!target) return; if (mpShareGroups.length >= SG_MAX_GROUPS){ showToast('Groups are limited to ' + SG_MAX_GROUPS); return; } const name = await sgNameAsk(''); if (!name) return; const members = (target.sharedWith || []).filter(function(uid){ return uid !== currentUser.uid; }).slice(0, SG_MAX_MEMBERS).map(function(uid){ return { uid: uid, nickname: (target.sharedWithNames || {})[uid] || 'user' }; }); mpShareGroups.push({ id: 'g_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name, members: members }); if (await sgSave()) showToast('Group saved · ' + members.length); sgReopen(); }
async function sgRename(id){ const g = sgById(id); if (!g) return; const name = await sgNameAsk(g.name); if (!name) return; g.name = name; await sgSave(); sgReopen(); }
async function sgDelete(id){ const g = sgById(id); if (!g) return; if (!(await mpConfirm('Delete the group ' + g.name + '? Nothing already shared changes — only the shortcut goes.', { title: 'Delete group', ok: 'Delete', danger: true }))) return; mpShareGroups = mpShareGroups.filter(function(x){ return x.id !== id; }); sgView = null; await sgSave(); sgReopen(); }
async function sgRemoveMember(id, uid){ const g = sgById(id); if (!g) return; g.members = g.members.filter(function(m){ return m.uid !== uid; }); await sgSave(); sgReopen(); } // لا يمس ما شُورك مع العضو من قبل (اللقطة)
async function sgAddMember(id){ const g = sgById(id); if (!g) return; if (g.members.length >= SG_MAX_MEMBERS){ showToast('A group holds up to ' + SG_MAX_MEMBERS + ' people'); return; } const name = await openInputModal('Add to ' + g.name + ' (username)', 'Enter their exact username', ''); if (name === null) return; const key = String(name).trim().toLowerCase(); if (!key) return;
  try{ const doc = await mpData.nicknames.get(key); if (!doc.exists || mpData.nicknames.isHeld(doc.data())){ showToast('No user found with that username'); return; } /* r121 (ب-٤): الاسم المحجوز كغير الموجود */ const data = doc.data(); if (data.uid === currentUser.uid){ showToast("You can't add yourself"); return; } if (g.members.some(function(m){ return m.uid === data.uid; })){ showToast('Already in this group'); return; } g.members.push({ uid: data.uid, nickname: data.nickname || String(name).trim() }); await sgSave(); sgReopen(); }catch(e){ mpSwallow(e, 'share-group'); mpErrToast('Could not verify username', e); } /* r100-هـ */ }
let __sgBusy = false; /* r120 (المراجعة المستقلة ٧): الإضافة صارت تنتظر قراءات التحقق — ضغطة ثانية أثناءها كانت ستضيف الأعضاء مرتين */
async function sgShareWith(id){ if (__sgBusy) return; const g = sgById(id); const target = sgTarget(); if (!g || !target) return; if (!g.members.length){ showToast('This group has no members yet'); sgOpen(id); return; }
  const kind = shareModalKind, city = cityListCityId; /* النوع والمدينة يُلتقطان الآن: ما بعد الانتظار يكتب على ما فُتحت له النافذة */
  target.sharedWith = target.sharedWith || []; target.sharedWithNames = target.sharedWithNames || {};
  const missing = g.members.filter(function(m){ return m.uid !== currentUser.uid && target.sharedWith.indexOf(m.uid) < 0; });
  __sgBusy = true; try{
  if (!missing.length){ if (!(await mpConfirm('Stop sharing with ' + g.name + ' (' + g.members.length + ')? They lose access to this ' + (kind === 'trip' ? 'trip' : 'list') + '.', { title: 'Stop sharing', ok: 'Stop sharing', danger: true }))) return; const ids = g.members.map(function(m){ return m.uid; }); const __sw0 = target.sharedWith.slice(), __nm0 = Object.assign({}, target.sharedWithNames); target.sharedWith = target.sharedWith.filter(function(uid){ return ids.indexOf(uid) < 0; }); ids.forEach(function(u){ delete target.sharedWithNames[u]; }); /* r120 (ق١١-١٥-٠٤): الأسماء تخرج مع المعرّفات — والحفظ يمحوها من المستند */ const __r0 = await sgSaveTarget(target, kind, city); if (__r0 === 'away') return; if (__r0 === 'none'){ target.sharedWith = __sw0; target.sharedWithNames = __nm0; showToast('Could not save'); } else if (__r0 === 'discarded'){ (target.sharedWith || []).forEach(function(u){ if (__nm0[u] !== undefined && target.sharedWithNames && target.sharedWithNames[u] === undefined) target.sharedWithNames[u] = __nm0[u]; }); } else if (__r0 === 'saved') showToast('No longer shared with ' + g.name); sgReopen(); return; }
  /* r120 (ق١١-١٥-٠٤ — قيس: المجموعة كانت تضيف حسابًا لم يعد موجودًا بمعرّفه واسمه): كل عضو يُتحقَّق أنه ما زال موجودًا — ملفّه العامّ، أو حجز اسمه له. قراءة فشلت = لا يُعرف: لا شيء يُضاف ولا أحد يُسقَط */
  let alive = null; try{ alive = await Promise.all(missing.map(function(m){ return sgMemberAlive(m); })); }catch(e){ mpSwallow(e, 'share-group check'); mpErrToast('Could not check the group', e); return; }
  const live = missing.filter(function(m, i){ return alive[i] && target.sharedWith.indexOf(m.uid) < 0; }), gone = missing.filter(function(m, i){ return !alive[i]; });
  if (gone.length){ const goneIds = gone.map(function(m){ return m.uid; }); g.members = g.members.filter(function(m){ return goneIds.indexOf(m.uid) < 0; }); await sgSave(); }
  const goneTxt = gone.length ? ' · ' + gone.length + ' no longer exist' + (gone.length === 1 ? 's' : '') + ' — removed from the group' : '';
  if (!live.length){ showToast(gone.length ? 'Nobody to add' + goneTxt : 'Already shared with ' + g.name); sgReopen(); return; }
  { const room = MP_SHARE_MAX - target.sharedWith.length; if (live.length > room){ showToast(room > 0 ? 'Only ' + room + ' more ' + (room === 1 ? 'person fits' : 'people fit') + ' (limit ' + MP_SHARE_MAX + ') — this group would add ' + live.length : mpShareFullMsg(kind === 'trip' ? 'trip' : 'list')); sgReopen(); return; } } /* r121 (ب-٥): المجموعة تدخل كلها أو لا يدخل منها أحد — لا مشاركة مع نصف مجموعة */
  live.forEach(function(m){ target.sharedWith.push(m.uid); target.sharedWithNames[m.uid] = m.nickname; }); const __r = await sgSaveTarget(target, kind, city); ensureCommunityNick(); if (__r === 'away') return; if (__r !== 'saved'){ if (__r === 'none'){ live.forEach(function(m){ const i = target.sharedWith.indexOf(m.uid); if (i >= 0) target.sharedWith.splice(i, 1); delete target.sharedWithNames[m.uid]; }); showToast('Could not save'); } sgReopen(); return; } /* د-٢ */ mpTrack.hit('share_link'); /* r121 (ق١٢-٠١-١١ ٣): «Shares sent» — يُعدّ بعد النجاح لا عند ضغط الزر */ showToast('Shared with ' + g.name + ' · ' + live.length + ' added' + goneTxt); sgReopen();
  } finally { __sgBusy = false; } } // لقطة: من يُضاف إلى المجموعة لاحقًا لا يرى هذا
async function sgMemberAlive(m){ /* موجود إن كان له ملفّ عامّ، أو كان حجز اسمه المحفوظ في المجموعة له (حساب لم يبدّل اسمه ولم يُنشأ له ملفّ بعد). الخطأ يُرمى ولا يُعدّ غيابًا */ const pr = await mpData.profiles.get(m.uid); if (pr) return true; const key = String(m.nickname || '').trim().toLowerCase(); if (!key) return false; const nd = await mpData.nicknames.get(key); return !!(nd && nd.exists && (nd.data() || {}).uid === m.uid); } // لقطة: من يُضاف إلى المجموعة لاحقًا لا يرى هذا
function openShareModal(kind, id){ // ر٦٩ز: نافذة «Shared with» واحدة للقائمة والرحلة (N-031 · N-034) · r80: المجموعات المحفوظة داخلها
  const isTrip = kind === 'trip'; const target = isTrip ? userTrips.find(t => t.id === id) : myCityListData; if (!target) return; if (isTrip) currentTripId = id;
  const bd = document.getElementById('tripShareBackdrop'); shareModalKind = kind;
  const names = (target.sharedWith || []).map(function(uid){ return { uid: uid, name: (target.sharedWithNames || {})[uid] || 'user' }; });
  const title = isTrip ? tripTitle(target) : ((allCities().find(function(x){ return x.id === cityListCityId; }) || {}).name || 'My list');
  if (!mpShareGroupsLoaded && !__sgEnsureTried){ __sgEnsureTried = true; sgEnsureLoaded().then(function(){ if (mpShareGroupsLoaded && shareModalKind === kind && bd.classList.contains('show')) openShareModal(kind, id); }); } /* r80: تُلتقط عند الدخول؛ د-٣: احتياط مرة واحدة فقط، وإعادة الفتح عند النجاح وحده (كان يدور إن تعذّرت القراءة) */
  const gv = sgView ? sgById(sgView) : null; if (sgView && !gv) sgView = null; try{ ensureCommunityNick(); }catch(_){} /* د-٤: الاسم يُكتب عند فتح النافذة لا عند أول مشاركة فقط */
  bd.innerHTML = '<div class="modal night"><div class="hdr"><button type="button" class="bk' + (gv ? '' : ' hidden') + '" onclick="sgView = null; sgReopen()">← Back</button><span class="ttl">' + (gv ? '👥 Group' : '🔗 Shared with') + '</span><button type="button" class="x" onclick="closeTripShareModal()" aria-label="Close">✕</button></div>' /* أ-٢ · القرار ١٠: نافذة «Shared with» على القشرة الليلية */
    + (gv ? sgGroupHtml(gv) + '</div>' : '')
    + (gv ? '' : '<label class="flabel">' + escapeHtml(title) + ' — ' + (names.length ? names.length + ' ' + (names.length === 1 ? 'person' : 'people') : 'nobody yet') + '</label>'
    + (names.length ? names.map(function(n){ return '<div class="sharerow"><span>👤 ' + escapeHtml(n.name) + '</span><button type="button" class="btn btn-ghost" style="width:auto;margin:0;padding:5px 10px" onclick="removeShareFromModal(\'' + attrStr(n.uid) + '\')" title="Stop sharing">✕</button></div>'; }).join('') : '<div class="mp-empty mini">Share with someone by their username.</div>')
    + '<button type="button" class="cta wide" style="margin-top:12px" onclick="addShareFromModal()"><b>＋</b> Add by username</button>'
    + sgRowsHtml(target) /* r80 */
    + '<button type="button" class="btn btn-ghost" onclick="closeTripShareModal()">Done</button></div>');
  bd.classList.add('show');
}
function openTripShareModal(id){ openShareModal('trip', id); }
function closeTripShareModal(){ sgView = null; const bd = document.getElementById('tripShareBackdrop'); if (bd) bd.classList.remove('show'); if (shareModalKind === 'trip'){ currentTripId = null; tripViewMode = true; renderMyTripsModal(); } else { renderPlacesMine(); } }
async function addShareFromModal(){ if (shareModalKind === 'trip'){ const id = currentTripId; await shareTripWithSomeone(); openShareModal('trip', id); } else { await plShareWith(); openShareModal('list'); } }
async function removeShareFromModal(uid){ if (shareModalKind === 'trip'){ const id = currentTripId; await removeTripShare(uid); openShareModal('trip', id); } else { await plRemoveShare(uid); openShareModal('list'); } }
function shareTripFor(id){ openTripShareModal(id); }
async function openTripDetail(tripId, mode){ // ر٦٤: الافتراض عرضٌ (يظهر ✏️ Edit)؛ mode='edit' من الإنشاء
  tripTab = 'plan'; tripCitySel = null; tripDaySel = 0; const __t = userTrips.find(t => t.id === tripId); if (__t && __t.dayPlan && !tripIsDayTrip(__t)) tripTab = 'route'; /* r92 (ق١٠-٢٨-٠٦): خطة داخل المدينة تُفتح على Day route */ if (__t && tripHasPlan(__t)) tripDaySel = Math.max(0, __t.plan.days.findIndex(function(d){ return tripDayEntries(d).length; })); // r77: أول يوم فيه محطات
  currentTripId = tripId;
  viewingSharedTrip = false;
  tripViewMode = (mode !== 'edit');
  const trip = userTrips.find(t => t.id === tripId);
  document.getElementById('myTripsBody').innerHTML = `<div class="mp-empty mini">Loading…</div>`;
  resolvedTripCache[tripId] = await resolveTripPlaces(trip);
  renderMyTripsModal();
}
async function openSharedTripDetail(tripId){
  { const __t = (sharedTrips || []).find(function(t){ return t.id === tripId; }); if (__t && __t.dayPlan){ showToast('Day plans open from their owner\'s city page'); return; } } /* r103 (المراجعة): لا عرض كامل ولا نسخ لخطة يوم مشارَكة */
  if (mpViewOnce('tripstat', tripId)){ mpTrack.statsTrip(tripId, 'view_total'); mpTrack.tripDoor(tripId, 'link'); mpTripOpened((sharedTrips || []).find(function(t){ return t.id === tripId; }), 'link'); } /* r120 (ع-٣): مرة في الجلسة · r121 (أ-١٠ · أ-١١): المشارَك معي بالاسم بابه الرابط */
  let trip = sharedTrips.find(t => t.id === tripId);
  if (!trip){ showToast('This trip is no longer shared with you'); viewingSharedTrip = false; currentTripId = null; renderTripsBody(); return; } // ر٦٧: رابط مشاركة لرحلة سُحبت أو حُذفت
  { const __op = (cmTripOpening = tripId + '#' + Date.now() + Math.random()); const __v = await cmVerifyTrip(tripId); /* r109-ب: المشارَكة معي تُعرض من ذاكرة الجلسة — قراءة تحقق واحدة قبل العرض؛ حالة العرض تُضبط بعدها */ if (cmTripOpening !== __op) return;
    if (__v.gone){ cmTripGone(tripId, trip.ownerId); showToast('This trip is no longer shared with you'); viewingSharedTrip = false; currentTripId = null; renderTripsBody(); return; }
    if (__v.err){ mpErrToast('Could not open this trip', __v.err); return; }
    const __i = sharedTrips.findIndex(t => t.id === tripId); if (__i >= 0) sharedTrips[__i] = __v.trip; trip = __v.trip; }
  currentTripId = tripId;
  viewingSharedTrip = true;
  tripViewMode = true;
  document.getElementById('myTripsBody').innerHTML = `<div class="mp-empty mini">Loading…</div>`;
  resolvedTripCache[tripId] = await resolveTripPlaces(trip);
  renderMyTripsModal();
}
function backToTripsList(){ tripRouteFlush(); const __t = tripCurrent(); currentTripId = null; viewingSharedTrip = false; renderMyTripsModal(); if (__t && __t.dayPlan){ tripAddOrigin = null; dpBackToPlaces(__t); return; } /* r92 (ق١٠-٢٨-٠٦) */ if (tripAddOrigin){ const o = tripAddOrigin; tripAddOrigin = null; if (o.tab && o.tab !== 'Trips') switchTab(o.tab); } } // ر٧٠و: الرجوع للشاشة الأصل بعد الإضافة

async function toggleTripPublic(){
  const trip = userTrips.find(t => t.id === currentTripId);
  if (!trip) return;
  if (!trip.public && !mpAccountGate()) return; /* r120: «بلا اسم» يُحكم به على حساب محمَّل — أثناء التحميل كان صاحب اسم يُرسَل إلى «اختر اسمًا». سحب العلنية لا يحتاج الحساب فلا يُحجب (المراجعة المستقلة ٦) */
  if (!trip.public && !userListData.nickname){
    const ok = await chooseNickname();
    if (!ok) return;
  }
  if (currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; } /* r118-ج: قبل تبديل العلم في الذاكرة */
  trip.public = !trip.public;
  if (trip.public) mpTrack.hit('reserved_2'); // ر٦٣: نشر عام — reserved_1 خرج من قائمة M4.24؛ يُسمّى باسمه بنشرة م٣
  const __tp = await saveTrip(trip); /* r118-ج (ك-٢): الناتج يُقرأ — كان يُتجاهل فتظهر «Trip is now private» والخادم ما زال يعرضها عامة. أي ناتج غير فارغ = لم تُكتب (فشل · حارس · تخلٍّ): لا رسالة نجاح ولا مزامنة ملف */
  if (__tp){ renderMyTripsModal(); return; }
  await syncCommunityProfile(); // يضمن ظهور المستخدم بنتائج الاكتشاف حتى لو ما عنده أي مدينة My List عامة إطلاقًا
  showToast(trip.public ? 'Trip is now public 🌐' : 'Trip is now private');
  renderMyTripsModal();
}
async function shareTripWithSomeone(){
  const trip = userTrips.find(t => t.id === currentTripId);
  if (!trip) return;
  if ((trip.sharedWith || []).length >= MP_SHARE_MAX){ showToast(mpShareFullMsg('trip')); return; } /* r121 (ب-٥): قبل سؤال الاسم */
  const name = await openInputModal("Share with (username)", "Enter their exact username", "");
  if (name === null) return;
  const key = name.trim().toLowerCase();
  if (!key) return;
  try{
    const doc = await mpData.nicknames.get(key);
    if (!doc.exists || mpData.nicknames.isHeld(doc.data())){ showToast('No user found with that username'); return; } /* r121 (ب-٤) */
    const data = doc.data();
    const targetUid = data.uid;
    if (targetUid === currentUser.uid){ showToast("You can't share a trip with yourself"); return; }
    if (!trip.sharedWith) trip.sharedWith = [];
    if (!trip.sharedWithNames) trip.sharedWithNames = {};
    if (trip.sharedWith.includes(targetUid)){ showToast('Already shared with this user'); return; }
    trip.sharedWith.push(targetUid);
    trip.sharedWithNames[targetUid] = data.nickname || name.trim();
    const __ts = await saveTrip(trip); if (__ts){ renderMyTripsModal(); return; } /* r118-ج: «Shared ✓» بعد كتابة فعلية فقط */ ensureCommunityNick(); /* د-٢ */
    mpTrack.hit('share_link'); /* r121 (ق١٢-٠١-١١ ٣): «Shares sent» — يُعدّ بعد النجاح لا عند ضغط الزر */
    showToast('Shared ✓');
    renderMyTripsModal();
  }catch(e){ mpSwallow(e, 'share-trip'); mpErrToast('Could not verify username', e); } /* r100-هـ */
}
async function removeTripShare(uid){
  const trip = userTrips.find(t => t.id === currentTripId);
  if (!trip || !trip.sharedWith) return;
  trip.sharedWith = trip.sharedWith.filter(u => u !== uid); if (trip.sharedWithNames) delete trip.sharedWithNames[uid];
  await saveTrip(trip); /* r120 (ق١١-١٥-٠٤): الاسم خرج من الذاكرة — الحفظ يمحوه من المستند صراحةً (tripNameDrops) */
  renderMyTripsModal();
}

const SOURCE_LABELS = { owner: '📖 App guide', mylist: '📋 My List', community: '👤 Shared list' };

// البند ١٠ (ر٥٢): تقرير الرحلة نصًّا — الأيام فالتصنيفات فالأماكن بروابطها، بالتوقيع ذاته
function exportTripText(){
  const sourceList = viewingSharedTrip ? sharedTrips : userTrips;
  const trip = sourceList.find(t => t.id === currentTripId); if (!trip) return;
  const resolved = resolvedTripCache[currentTripId] || { days: [] };
  let out = '🧳 ' + tripTitle(trip) + '\n';
  (resolved.days || []).forEach(function(d){
    out += '\n' + tripDayLabel(d) + (d.date ? ' · ' + tripDateLabel(d.date) : '') + '\n';
    if (d.mode === 'daytrip'){ if (d.transportNote && !trip.dayPlan) out += d.transportNote + '\n'; (d.stops || []).forEach(function(e, i){ const pl = e._p || {}; out += (i + 1) + '. ' + (pl.name || e.name || 'Stop') + (e.optional ? ' (optional)' : '') + (e.about ? ' — ' + e.about : '') + (pl.url ? '\n  ' + pl.url : '') + '\n'; }); return; } /* r92 */
    const rests = tripRestsOf(d); TRIP_PERIODS.forEach(function(p){ const arr = d.periods[p] || []; if (arr.length){ out += TRIP_PERIOD_LABEL[p] + '\n';
      arr.forEach(function(e){ const pl = e._p || {}; out += '• ' + (pl.name || e.name || 'Place') + (pl.url ? '\n  ' + pl.url : '') + '\n'; (e.alts || []).forEach(function(a){ const ap = a._p || {}; out += '  or ' + (ap.name || a.name || 'Place') + (ap.url ? '\n  ' + ap.url : '') + '\n'; }); }); }
      if (rests[p] && tripRestSlotNext(d, p)) out += '— Rest · about ' + Math.round(rests[p].minutes / 60) + ' h\n'; }); // ب-٧
  });
  out += '\nSent via MyPickz · ' + mpShareUrl({ src: 'trip', to: (trip && trip.public === true && (trip.ownerId || (currentUser && currentUser.uid))) ? 't.' + (trip.ownerId || currentUser.uid) + '.' + trip.id : '' }); /* r115-د (٥): الوجهة للرحلة العامة وحدها */
  { const __own = mpCardOwner(viewingSharedTrip ? 'otrip' : 'trip', trip.id); Promise.resolve(mpSendText(out)).then(function(ok){ if (ok) mpShareCount('trip', trip.id, __own); }); } /* r120 (ق١١-٢٤-٠١ ٣ · المراجعة ٣٥): صاحبها يُحدَّد لحظة الإرسال، ويُعدّ له حين تُرسل فعلًا */
}
let tripDaySel = 0, tripTab = 'plan', tripCitySel = null; // r77: اليوم المختار · التبويب (خطة · مسار اليوم · خريطة) · المدينة المختارة بالمبدّل
const tripAltsOpen = {}; // معرّف المدخل → مفتوح (ذاكرة الجلسة)
function tripAltsToggle(id){ tripAltsOpen[id] = !tripAltsOpen[id]; renderMyTripsModal(); }
function tripPickCity(cityId){ tripCitySel = cityId; const r = resolvedTripCache[currentTripId]; if (r){ const i = r.days.findIndex(function(d){ return d.cityId === cityId; }); if (i >= 0) tripDaySel = i; } renderMyTripsModal(); }
function tripPickDay(i){ tripDaySel = i; renderMyTripsModal(); }
function tripPickTab(t){ tripTab = t; renderMyTripsModal(); } // r78: التبويبات الثلاثة حقيقية (خطة · مسار اليوم · خريطة)
function tripDayTripViewHtml(trip, day, city, readOnly){ const s = tripDaySchedule(trip, day, city); const tm = function(m){ return (typeof m === 'number') ? tripHHMMx(m) : ''; }; let h = ''; if (day.transportNote && !trip.dayPlan) h += '<div class="tb-note">🚞 ' + escapeHtml(day.transportNote) + '</div>'; let k = 0; /* r93-١: في الخطة الاسم في الرأس؛ داخل رحلة متعددة الأيام يحمل اليوم المنسوخ اسم خطته */
  s.steps.forEach(function(st){ if (st.leg){ const L = st.leg; h += '<div class="tr-leg"' + (st.kind === 'end' ? ' style="border-left-style:solid;"' : '') + '><span class="tr-leg-km">' + (L.km !== null ? tripKmLabel(L.km) : '—') + '</span><span class="tr-leg-m">' + (TRIP_MODE_ICON[L.mode] || '') + ' ' + escapeHtml(TRIP_MODE_LABEL[L.mode] || L.mode) + '</span><span class="tr-leg-m">' + tripLegMinLabel(L) + '</span>' + (function(){ const nav = tripNavUrl(tripNavApp(), L.fromGeo, L.toGeo, L.mode); return nav ? '<a class="actn sm tr-nav" href="' + attrVal(nav) + '" target="_blank" rel="noopener">' + mpIcon('navigate', { size: 12 }) + ' Navigate</a>' : ''; })() + (L.note ? '<span class="tr-sub" style="flex:1 1 100%; margin:2px 0 0;" dir="auto">✎ ' + escapeHtml(L.note) + '</span>' : '') + '</div>'; }
    if (st.kind === 'stay') h += '<div class="tr-stay"><span>🏨 <b dir="auto">' + escapeHtml(st.name) + '</b> <span class="dim">· start</span></span><span class="tr-time">' + (s.leave ? 'leave ' + escapeHtml(s.leave) : '') + '</span></div>';
    else if (st.kind === 'end') h += tripEndRowHtml(st, st.arrive !== null ? tm(st.arrive) : '', ''); /* r110-أ */
    else if (st.kind === 'stop'){ k++; const e = st.entry || {}; const pl = e._p || {}; const isStop = tripIsStop(e); const kind = isStop ? tripStopKind(e.ref.kind) : null; const name = pl.name || e.name || 'Stop';
      h += '<div class="tr-stop' + (e._available === false ? ' gone' : '') + '"><span class="pc-chip trip-num">' + k + '</span><div class="tr-stop-b"><b dir="auto">' + (isStop ? kind[1] + ' ' : '') + '<span class="linklike" onclick="tripStopCardOpen(\'' + attrStr(trip.id) + '\', \'' + attrStr(e.id) + '\')">' + escapeHtml(name) + '</span></b><span class="tr-sub">' + escapeHtml([isStop ? kind[2].toLowerCase() : tripStopCatLabel(e), isStop ? '' : (pl.area || ''), e.optional ? 'optional — if time allows' : '', e.fixedAt ? 'at ' + e.fixedAt : ''].filter(Boolean).join(' · ')) + '</span>' + ((isStop ? e.about : pl.note) ? '<span class="tr-sub" dir="auto" style="opacity:.9;">' + escapeHtml(isStop ? e.about : pl.note) + '</span>' : '') /* r102-ج (ق١١-٠٥-٠١): الاسم يفتح بطاقة المكان · الفرعي والحي · الملاحظة */ + (st.arrive !== null ? '<span class="tr-times">' + tm(st.arrive) + ' → ' + tm(st.depart) + '</span>' : '') + '</div><span class="tr-leg-m">' + st.minutes + ' min</span></div>'; } });
  if (!day.stops.length) h += '<div class="mp-empty mini">No stops this day.</div>'; return h; } /* r108: باب تحرير واحد — ✏️ Edit أسفل الرحلة (كانت هنا شريحة «✎ Edit the route») */ /* r92: عرض يوم الرحلة — للقراءة؛ التحرير في المنشئ */
function tripStopCatLabel(e){ const id = e && e.ref && e.ref.subcatId; if (!id) return 'My places'; const path = (typeof catPathOf === 'function') ? catPathOf(id) : ''; const leaf = String(path || '').split(' › ').pop(); return leaf || 'My places'; } /* r102-ج: الفرعي كما في المحرّر */
function tripStopCardOpen(tripId, entryId){ /* r102-ج (ق١١-٠٥-٠١): بطاقة المكان من مسار اليوم ورحلة اليوم — الاسم لم يعد رابطًا إلى Google Maps؛ الخريطة بلاطة داخل البطاقة */
  const res = resolvedTripCache[tripId] || resolvedTripCache['community_' + tripId] || null; let e = null; (res ? res.days : []).forEach(function(d){ tripDayEntries(d).forEach(function(x){ [x].concat(x.alts || []).forEach(function(y){ if (y.id === entryId) e = y; }); }); }); if (!e) (res && res.tray || []).forEach(function(y){ if (y.id === entryId) e = y; });
  const bd = document.getElementById('dashBackdrop'); const body = document.getElementById('dashBody'); if (!e || !bd || !body) return; if (e._blocked) return; /* r120 (ق١١-٢٤-١٦ ٢): لا بطاقة لسطر محجوب */
  const isStop = tripIsStop(e); const pl = e._p || {}; const name = pl.name || e.name || 'Place'; const url0 = String(pl.url || e.url || ''); const url = /^https?:\/\//i.test(url0) ? url0 : ''; /* المراجعة: http(s) فقط */
  const card = isStop ? { id: e.id, name: name, url: url, area: '', note: e.about || '' } : { id: e.id, name: name, url: url, area: pl.area || '', picks: pl.picks, note: pl.note || '', flags: pl.flags, town: pl.town };
  const lab = isStop ? tripStopKind(e.ref.kind)[1] + ' ' + tripStopKind(e.ref.kind)[2] : tripStopCatLabel(e); const cityName = ((e.ref && e.ref.cityName) || ''); 
  const acts = [ url ? { icon: 'maps', label: 'Google Maps', href: url, title: 'Open in Google Maps' } : { icon: 'maps', label: 'Google Maps', disabled: true, title: 'No link for this stop' } ];
  bd.classList.add('show'); dashSet(name, null);
  body.innerHTML = '<div id="tripStopCardBody">' + placeCardHtml(card, 'trip', { actions: acts, open: true, extraLines: '<div class="pc-lab">Category</div><div class="pc-val" dir="auto">' + escapeHtml(lab) + (cityName ? ' · ' + escapeHtml(cityName) : '') + '</div>' + (e._available === false ? '<div class="pc-lab warn">No longer in the list — the plan keeps its name and pin</div>' : '') }) + '</div>';
}
function tripEntryCardHtml(e, n, readOnly, tripId, ctxCity, pos){ // بطاقة مدخل الخطة: الرقم شريحةً · الاسم · الحي · التنبيه · بلاطات: Maps · Move · Alert · Remove
  const pl = e._p || {}; const name = pl.name || e.name || 'Place';
  if (!e._available) return '<div class="row triprow dim">⚠️ ' + escapeHtml(name) + (e._blocked ? '' : ' — no longer available') + '</div>'; /* r120 (ق١١-٢٤-١٦ ٢): المحجوب اسمه هو الجملة */
  const __tc = readOnly ? String((ctxCity && (ctxCity.cityId || ctxCity.id)) || (typeof ctxCity === 'string' ? ctxCity : '') || '') : ''; /* r121 (ق١٢-٠١-٠٨): محطة رحلة يشاهدها غير صاحبها تحمل رحلتها ومدينتها — ليُعدّ فتح مكانها لصاحب الرحلة */
  const acts = [ mpMapsTile(pl, ctxCity, 'data-mpsrc="trip"' + ((readOnly && tripId) ? ' data-mptrip="' + attrVal(tripId) + '"' + (__tc ? ' data-mptcity="' + attrVal(__tc) + '"' : '') : '')) /* غ-١ */ ];
  if (!readOnly){ acts.push({ icon: 'move', label: 'Move', on: "tripOpenMoveSheet('" + attrStr(tripId) + "', '" + attrStr(e.id) + "')", title: 'Move to another day or period' }); acts.push({ icon: 'edit', label: 'Alert', on: "tripViewAlert('" + attrStr(e.id) + "')", title: 'A short alert for this stop' }); acts.push({ cls: 'flag', icon: 'trash', label: 'Remove', on: "tripViewRemove('" + attrStr(e.id) + "')", title: 'Remove from this trip' }); }
  const status = ((!readOnly && pos) ? tripOrdHtml(e.id, pos.i, pos.n, 'tripViewNudge') : '') + ((typeof n === 'number') ? '<span class="pc-chip trip-num">' + n + '</span>' : ''); /* ج-٤: ▲ ▼ عند الرقم */
  const alertLine = e.alert ? '<div class="pc-alert" dir="auto">⚠ ' + escapeHtml(e.alert) + '</div>' : '';
  let html = placeCardHtml({ id: e.id, name: name, url: pl.url, area: pl.area, picks: pl.picks, note: pl.note }, 'trip', { actions: acts, status: status, extraLines: alertLine, open: !!e.alert }); // التنبيه سطرًا داخل البطاقة
  const alts = e.alts || [];
  if (alts.length){ const open = !!tripAltsOpen[e.id]; html += '<div class="trip-alts' + (open ? ' open' : '') + '"><button type="button" class="trip-alts-h" onclick="tripAltsToggle(\'' + attrStr(e.id) + '\')"><span>Option 2 · ' + escapeHtml((alts[0]._p && alts[0]._p.name) || alts[0].name || 'Place') + (alts.length > 1 ? ' · +' + (alts.length - 1) + ' more' : '') + '</span><span class="arr">' + (open ? '⌃' : '⌄') + '</span></button>'
    + (open ? alts.map(function(a){ const ap = a._p || {}; return '<div class="trip-alt"><span class="trip-alt-n" dir="auto">' + escapeHtml(ap.name || a.name || 'Place') + (ap.area ? ' <span class="dim">· ' + escapeHtml(ap.area) + '</span>' : '') + '</span>' + (ap.url ? '<a class="act" href="' + attrVal(mpSafeUrl(ap.url)) + '" target="_blank" rel="noopener" data-mpsrc="trip">Maps ↗</a>' : '') + (readOnly ? '' : '<button type="button" class="act" onclick="tripViewPromote(\'' + attrStr(e.id) + '\', \'' + attrStr(a.id) + '\')" title="Make it option 1">⇄ Option 1</button><button type="button" class="act flag" onclick="tripViewRemove(\'' + attrStr(a.id) + '\')" title="Remove">✕</button>') + '</div>'; }).join('') : '') + '</div>'; }
  return html;
}
function tripStayCardHtml(trip, city, readOnly){ const c = city || {}; const stay = c.stay && c.stay.name ? escapeHtml(c.stay.name) : 'No stay set'; const when = (c.arrival && c.arrival.date ? tripDateLabel(c.arrival.date) + (c.arrival.time ? ' ' + c.arrival.time : '') : '') + (c.departure && c.departure.date ? ' → ' + tripDateLabel(c.departure.date) + (c.departure.time ? ' ' + c.departure.time : '') : ''); const mode = c.fallback === 'car' ? 'car' : 'walk & metro';
  return '<div class="trip-stay"><span class="trip-stay-t"><b dir="auto">' + stay + '</b><span class="dim">' + escapeHtml([when, mode].filter(Boolean).join(' · ')) + '</span></span>' + '</div>'; } /* r108: الإقامة تُحرَّر من Setup داخل جلسة ✏️ Edit — لا زر Edit ثانٍ هنا */
const tripResolving = {};
function tripResolveHeal(trip){ const id = trip.id; if (tripResolving[id]) return; tripResolving[id] = true; resolveTripPlaces(trip).then(function(r){ delete tripResolving[id]; if (currentTripId !== id || viewingSharedTrip || resolvedTripCache[id] || !(userTrips || []).some(function(t){ return t.id === id; })) return; resolvedTripCache[id] = r; try{ renderMyTripsModal(); }catch(_){} }).catch(function(e){ delete tripResolving[id]; mpSwallow(e, 'trip-resolve'); }); } /* مرة لكل رحلة في الوقت نفسه · لا يرسم إن حُلّت في الأثناء أو أُغلقت — فلا حلقة */
function renderTripDetail(wrap){
  const sourceList = viewingSharedTrip ? sharedTrips : userTrips;
  const trip = sourceList.find(t => t.id === currentTripId);
  if (!trip || !tripHasPlan(trip)){ currentTripId = null; renderMyTripsModal(); return; }
  if (!resolvedTripCache[currentTripId] && !viewingSharedTrip) tripResolveHeal(trip); /* المراجعة المستقلة ب (٤ — الصنف): عرض رحلتي بلا حلّ يحلّ نفسه ويُرسم — أيّ طريق مسح الذاكرة ولم يُعد حلّها */
  const resolved = resolvedTripCache[currentTripId] || { days: [], tray: [] };
  const readOnly = viewingSharedTrip || currentUserSuspended; // المُوقَف يُجبَر على القراءة
  const cities = trip.cities || []; if (!tripCitySel || !cities.some(function(c){ return c.cityId === tripCitySel; })) tripCitySel = cities.length ? cities[0].cityId : null;
  const days = resolved.days || []; const cityDays = []; days.forEach(function(d, i){ if (!tripCitySel || d.cityId === tripCitySel) cityDays.push(i); });
  if (cityDays.indexOf(tripDaySel) < 0) tripDaySel = cityDays.length ? cityDays[0] : 0;
  const np = tripPlaceCount(trip); const spec = tripSpec(trip); const warns = tripWarnings(trip.plan, spec);
  let html = '<div class="headrow"><button type="button" class="backchip" onclick="backToTripsList()">' + (trip.dayPlan ? '← Places' : '← Trips') + '</button><span class="csel label grow"><b dir="auto">' + escapeHtml(tripTitle(trip)) + '</b></span><button type="button" class="actn ico" onclick="openExportPreview(\'' + (viewingSharedTrip ? 'otrip' : 'trip') + '\', \'' + attrStr(currentTripId) + '\')" title="Preview and send">📤</button></div>';
  if (viewingSharedTrip) cmCache.trips[trip.id] = trip;
  if (cities.length > 1 || (!readOnly && !trip.dayPlan)) html += '<div class="chipgrid ' + (cities.length >= 3 ? 'c3' : 'c2') + '">' + cities.map(function(c){ return '<button type="button" class="chip' + (c.cityId === tripCitySel ? ' on' : '') + '" onclick="tripPickCity(\'' + attrStr(c.cityId) + '\')">' + escapeHtml(c.cityName || c.cityId) + ' · ' + (c.days || 1) + (c.days === 1 ? ' day' : ' days') + '</button>'; }).join('') + '</div>'; /* r108: إضافة مدينة من Setup داخل جلسة ✏️ Edit */ // رقاقات المدن مبدّل مصدر (القرار ٤)
  const __dtDay = !!(days[tripDaySel] && days[tripDaySel].mode === 'daytrip'); if (__dtDay && tripTab === 'route') tripTab = 'plan'; /* r92 (ق١٠-٢٨-٠٦): يوم الرحلة عرض واحد — لا تبويب Day route */
  html += '<div class="chipgrid ' + (__dtDay ? 'c2' : 'c3') + '"><button type="button" class="pl-src' + (tripTab === 'plan' ? ' on' : '') + '" onclick="tripPickTab(\'plan\')">' + (__dtDay ? 'Route' : 'Plan') + '</button>' + (__dtDay ? '' : '<button type="button" class="pl-src' + (tripTab === 'route' ? ' on' : '') + '" onclick="tripPickTab(\'route\')">Day route</button>') + '<button type="button" class="pl-src' + (tripTab === 'map' ? ' on' : '') + '" onclick="tripPickTab(\'map\')">Map</button></div>'; // r78: مسار اليوم (اللوحة ٦)
  if (trip.dayPlan && !readOnly && tripHasPlan(trip)) html += '<div class="chiprow" style="margin:4px 0; overflow:visible;"><button type="button" class="chip" onclick="dpAddToTripOpen(\'' + attrStr(trip.id) + '\')" title="Copy this day into one of your trips">⧉ Copy into a trip…</button></div>'; /* r92 (ق١٠-٢٨-٠٦) */
  if (trip.dayPlan && tripHasPlan(trip)) html += dpKindLineHtml(trip); /* r106-٣ (ق١١-١٠-٠١): السطر نفسه في المسارين بعد الحفظ */
  const city = cities.find(function(c){ return c.cityId === tripCitySel; }) || cities[0];
  if (city) html += tripStayCardHtml(trip, city, readOnly);
  if (currentUserSuspended) html += '<div style="border:1.5px dashed var(--danger); background:var(--ivory-bright); border-radius:10px; padding:10px 12px; margin-bottom:10px; text-align:center; font-size:11.5px; color:var(--danger); font-weight:700;">🚫 Suspended — can\'t add or edit places</div>';
  if (tripTab === 'map'){ const pts = []; days.forEach(function(d){ tripDayEntries(d).forEach(function(e){ const g = (e._p && e._p.geo) || e.geo; if (e._available !== false && g && typeof g.lat === 'number') pts.push(Object.assign({}, e._p || {}, { name: (e._p && e._p.name) || e.name, geo: g, _day: d.n })); }); });
    html += '<div class="ctx" style="text-align:center;">' + pts.length + ' of ' + np + ' places have a pin · numbers = day</div><div id="tripMapInline" class="geo-map"></div>'; wrap.innerHTML = html; renderInlineMap('tripMapInline', pts, function(p){ return p._day; }); return; }
  html += '<div class="chipgrid ' + (cityDays.length >= 3 ? 'c3' : 'c2') + '" id="tripDayGrid">' + cityDays.map(function(i){ const d = days[i]; const rs = tripDaySchedule(trip, d, tripCityOfDay(trip, d)); return '<button type="button" class="pl-src' + (i === tripDaySel ? ' on' : '') + '" onclick="tripPickDay(' + i + ')">Day ' + d.n + ((rs.exact || (rs.complete && rs.late)) ? ' <span class="tr-tick' + (rs.late ? ' late' : '') + '">' + (rs.late ? '!' : '✓') + '</span>' : '') /* r110-أ (المراجعة ٧): ✓ ليوم اكتمل بدقائق مكتوبة — التقدير وحده لا يضعها؛ والتأخر يُعلَّم ولو بالتقدير (سطر الحالة يقول approximate) */ + '<span class="s">' + escapeHtml(d.date ? tripDateLabel(d.date) : (typeof d.from === 'number' ? 'arrival' : typeof d.to === 'number' ? 'departure' : '')) + '</span></button>'; }).join('') + '</div>'; // r78: علامة اليوم المكتمل مساره (أو المتأخر)
  const day = days[tripDaySel];
  if (day){
    const es = tripDayEntries(day); const dw = warns.filter(function(w){ return w.dayIdx === tripDaySel; });
    if (dpUndo && dpUndo.tripId === trip.id && !readOnly) html += '<div class="chiprow" style="margin:4px 0; overflow:visible;"><button type="button" class="chip" onclick="dpUndoLast()">↶ ' + escapeHtml(dpUndo.label) + '</button></div>'; /* r92: التراجع عن يوم مُدرج من خطة */
    html += '<div class="ctx trip-ctx"><span>' + escapeHtml(tripDayLabel(day)) + (day.date ? ' · ' + escapeHtml(tripDateLabel(day.date)) : '') + ' — ' + es.length + (es.length === 1 ? ' stop' : ' stops') + (tripRestCount(day) ? ' · ' + tripRestCount(day) + (tripRestCount(day) === 1 ? ' rest' : ' rests') : '') + '</span></div>';
    dw.filter(function(w){ return w.kind !== 'longLeg'; }).forEach(function(w){ html += '<div class="trip-warn">⚠ ' + escapeHtml(w.text) + '</div>'; }); const legWarnOf = function(id){ return dw.find(function(w){ return w.kind === 'longLeg' && w.toId === id; }); }; // ب-٥
    if (tripTab === 'route'){ html += tripRouteTabHtml(trip, day, city, readOnly); }
    let n = 0; const avail = (tripTab === 'route' || day.mode === 'daytrip') ? [] : tripDayAvailable(day); const rests = tripRestsOf(day); const hasStay = !!(city && city.stay && city.stay.name); // r78: في تبويب المسار لا تُعرض الفترات
    if (day.mode === 'daytrip' && tripTab !== 'route'){ html += tripDayTripViewHtml(trip, day, city, readOnly); } /* r92 (ق١٠-٢٨-٠٣): يوم الرحلة مسار خطّي */
    avail.forEach(function(p){ const arr = day.periods[p] || []; if (!arr.length && readOnly && !rests[p]) return; let inner = '';
      arr.forEach(function(e, i){ n++; const lw = legWarnOf(e.id); if (lw) inner += tripLegWarnHtml(lw); inner += tripEntryCardHtml(e, n, readOnly, trip.id, city, { i: i, n: arr.length }); });
      if (!arr.length) inner += '<div class="trip-empty-p">— nothing here' + (readOnly ? '' : ' · move a place in') + '</div>';
      html += placeGroupHtml(TRIP_PERIOD_LABEL[p], arr.length, '', inner, 'stop'); if (tripRestSlotNext(day, p)){ if (rests[p]) html += tripRestRowHtml(city && city.stay && city.stay.name, rests[p].minutes, readOnly ? '' : "tripViewRestRemove('" + p + "')"); else if (!readOnly) html += tripRestAddHtml(hasStay, "tripViewRestAdd('" + p + "')"); } }); // ب-٧
    if (!es.length && readOnly && tripTab !== 'route') html += '<div class="mp-empty mini">No places this day.</div>';
  }
  const tray = resolved.tray || [];
  if (tripTab !== 'route' && (tray.length || !readOnly)) html += '<div class="trip-tray' + (tray.length ? '' : ' empty') + '"><div class="trip-tray-h"><b>No day yet · ' + tray.length + '</b>' + (readOnly ? '' : '<span class="dim">tap a place to give it a day</span>') + '</div>' + ((tray.length && !readOnly) ? '<div class="trip-tray-n">Places wait here when the program is full, when they have no pin, or when more than two of a kind were picked. Tap one to give it a day or make it an alternative; removing an alternative sends it back here.</div>' : '') + (function(){ let out = '', lastPath = null; tripTrayGrouped(tray).forEach(function(e){ const pl = e._p || {}; const path = tripEntryPath(e); if (path !== lastPath){ out += '<div class="pc-lab tray-lab" dir="auto">' + escapeHtml(path) + '</div>'; lastPath = path; } out += '<button type="button" class="trip-tray-i" ' + (readOnly ? 'disabled' : 'onclick="tripOpenMoveSheet(\'' + attrStr(trip.id) + '\', \'' + attrStr(e.id) + '\')"') + '><span dir="auto">' + escapeHtml(pl.name || e.name || 'Place') + '</span>' + (!e.geo ? '<span class="dim">no pin</span>' : '<span class="arr">›</span>') + '</button>'; }); return out; })() + '</div>'; /* ج-٥-ب: عناوين الفرعي في صينية العرض أيضًا */
  if (!readOnly){
    html += '<div class="trip-foot"><button type="button" class="btn btn-ghost" onclick="openTripBuilder({ tripId: \'' + attrStr(trip.id) + '\', stage: 2 })">✏️ Edit</button><button type="button" class="btn btn-ghost" onclick="openTripBuilder({ tripId: \'' + attrStr(trip.id) + '\', stage: 2, pick: true, daySel: tripDaySel })">＋ Add places</button></div>' /* r110-ب: السلوك نفسه الذي داخل Edit — التحرير والمنتقي مفتوح */ // أ-٢ · القرار ٨: زر Edit واحد يفتح المسودة
      + '<button type="button" class="actn danger wide" onclick="deleteTrip()">🗑️ Delete this trip</button>';
  }
  wrap.innerHTML = html;
}
function tripCurrent(){ return userTrips.find(t => t.id === currentTripId) || null; }
async function tripViewNudge(entryId, dir){ const trip = tripCurrent(); if (!trip || !tripHasPlan(trip)) return; if (!tripNudge(trip.plan, entryId, dir)) return; await tripViewSave(trip); } /* ج-٤ */
async function tripViewSave(trip){ await saveTrip(trip); resolvedTripCache[trip.id] = await resolveTripPlaces(trip); renderMyTripsModal(); }
async function tripViewRemove(entryId){ const trip = tripCurrent(); if (!trip) return; const f = tripFindEntry(trip.plan, entryId); if (!f) return; if (f.where === 'alt'){ if (!(await mpConfirm('Send ' + ((f.entry && f.entry.name) || 'this place') + ' back to the tray? You can give it a day or make it an alternative again.', { title: 'Back to the tray', ok: 'To tray' }))) return; const a = tripDetach(trip.plan, entryId); a.alts = []; trip.plan.tray.push(a); trip.plan.tray.sort(tripById); await tripViewSave(trip); return; } if (!(await mpConfirm('Remove ' + ((f.entry && f.entry.name) || 'this place') + ' from the trip?', { title: 'Remove from trip', ok: 'Remove', danger: true }))) return; const alts = (f.entry.alts || []).slice(); tripGuardAllow(trip.id, [entryId]); tripDetach(trip.plan, entryId); alts.forEach(function(a){ a.alts = []; trip.plan.tray.push(a); }); trip.plan.tray.sort(tripById); /* r107: كالمنشئ — بدائل المُزال تعود إلى «No day yet» (كانت تُحذف معه بلا سؤال) */ await tripViewSave(trip); }
async function tripViewPromote(hostId, altId){ const trip = tripCurrent(); if (!trip) return; const f = tripFindEntry(trip.plan, hostId); if (!f || f.where !== 'day') return; const host = f.entry; const k = (host.alts || []).findIndex(function(a){ return a.id === altId; }); if (k < 0) return; const alt = host.alts[k]; host.alts.splice(k, 1); const hostAlts = host.alts; host.alts = []; alt.alts = [host].concat(hostAlts); trip.plan.days[f.dayIdx].periods[f.period][f.index] = alt; if (trip.plan.days[f.dayIdx].excursion === host.id) trip.plan.days[f.dayIdx].excursion = alt.id; await tripViewSave(trip); } // التبديل: البديل يصير الخيار ١ والأول يعود إلى القائمة
async function tripViewAlert(entryId){ const trip = tripCurrent(); if (!trip) return; const f = tripFindEntry(trip.plan, entryId); if (!f) return; const v = await mpSheet({ title: 'Alert for ' + (f.entry.name || 'this stop'), text: 'A short note you want to see on the day — e.g. closes at dusk, book ahead.', ok: 'Save', input: { value: f.entry.alert || '', placeholder: 'e.g. closes at dusk' } }); if (v === null || v === undefined) return; f.entry.alert = String(v || '').trim().slice(0, 80); await tripViewSave(trip); }
async function tripViewRestRemove(p){ const trip = tripCurrent(); const d = trip && trip.plan.days[tripDaySel]; if (!d) return; d.rests = tripRestsOf(d); delete d.rests[p]; await tripViewSave(trip); } // ب-٧
async function tripViewRestAdd(p){ const trip = tripCurrent(); const d = trip && trip.plan.days[tripDaySel]; if (!d || TRIP_REST_SLOTS.indexOf(p) < 0 || !tripRestSlotNext(d, p)) return; d.rests = tripRestsOf(d); d.rests[p] = { minutes: TRIP_RHYTHM.rest.minutes }; await tripViewSave(trip); }
async function tripRestSetMinutes(p, v){ const trip = tripCurrent(); const d = trip && trip.plan.days[tripDaySel]; if (!d) return; d.rests = tripRestsOf(d); if (!d.rests[p]) return; const n = parseInt(v, 10); d.rests[p].minutes = (!isNaN(n) && n >= 0 && n <= 1440) ? n : TRIP_RHYTHM.rest.minutes; await tripViewSave(trip); } // ب-٧: مدة الراحة تُكتب من مسار اليوم وتُحفظ في الخطة
function tripOpenMoveSheet(tripId, entryId){ const trip = userTrips.find(t => t.id === tripId); if (!trip || !tripHasPlan(trip)) return; tripMoveSheet(trip.plan, tripSpec(trip), entryId, async function(changed){ if (!changed) return; await saveTrip(trip); delete resolvedTripCache[trip.id]; if (currentTab === 'Trips' && currentTripId === trip.id){ resolvedTripCache[trip.id] = await resolveTripPlaces(trip); renderMyTripsModal(); } }, null, function(id){ tripViewRemove(id); }); } /* ب-٨: Remove من الورقة */
async function deleteTrip(){ /* الدفعة ٢ (ك-٤ — شقيق وُجد بالقراءة): كان يبتلع فشل الحذف ويُسقط الرحلة من الشاشة، فتعود في الجلسة التالية. الآن من طريق بطاقتها نفسه: التأكيد · الحذف يثبت في المخزن أولًا · فشله بورقة Retry/Discard · نسختي تُطلق سجلها */
  const id = currentTripId; if (!id) return; await deleteTripById(id);
  if (!userTrips.some(function(t){ return t.id === id; })) renderMyTripsModal();
}
/* ═══ r92 (قرار المالك ٢٨ أكتوبر ١٤:٠٦ «نفذ ١»): إدراج خطة يوم محفوظة في رحلة قائمة — نسخة لا رابطة (يوم جديد بعد آخر أيام المدينة، أو بدل يوم) · Undo في عرض الرحلة ═══ */
let dpUndo = null; /* { tripId, before: json, label } */
/* ═══ r103 (ق١١-٠٥-٠٢ · «نفذ» ٥ نوفمبر ١٤:٤٧): خطط اليوم تتبع قائمة مدينتها — عامة مع القائمة العامة، ومشارَكة مع من شورِكت معهم بالاسم؛ لا علم يدوي · القاعدة: خطة اليوم لا تدخل خلاصات الرحلات ولا عدّاداتها، وتُرى من صفحة مدينتها وحدها · المشاهد يرى المحطات لا نقطة الانطلاق ولا الأوقات ═══ */
function dpListFlags(cityId){ if (!cityId || !myCityListData || myCityListLoadedFor !== cityId) return null; return { public: !!myCityListData.public, sharedWith: (myCityListData.sharedWith || []).slice(), sharedWithNames: Object.assign({}, myCityListData.sharedWithNames || {}) }; } // أعلام القائمة المحمَّلة لهذه المدينة
async function dpListFlagsNow(cityId){ /* r120 (المراجعة المستقلة ٨ — مقروء): أعلام القائمة من الخادم — اعتماد خطة يوم من شاشة قائمة قديمة كان يشاركها مع من خرج. بلا قائمة محمَّلة ⇒ null · لا مستند ⇒ خاصة */ const m = dpListFlags(cityId); if (!m || !currentUser) return m; const s = await mpData.cityLists.visNow(currentUser.uid, cityId); return s ? { public: s.public, sharedWith: s.sharedWith.slice(), sharedWithNames: Object.assign({}, s.sharedWithNames) } : { public: false, sharedWith: [], sharedWithNames: {} }; }
function dpNeeds(t, f){ if (!t || !f) return false; const ff = t.status === 'draft' ? { public: false, sharedWith: [] } : f; const key = function(a){ return (a || []).slice().sort().join(','); }; if ((!!t.public !== !!ff.public) || key(t.sharedWith) !== key(ff.sharedWith)) return true; try{ const sv = tripSavedJson[t.id] ? JSON.parse(tripSavedJson[t.id]) : null; if (sv && ((!!sv.public !== !!ff.public) || key(sv.sharedWith) !== key(ff.sharedWith))) return true; }catch(_){} return false; } /* r120 (د-٥): أتحتاج الخطة كتابة؟ بما على الشاشة، وبما كُتب آخر مرة (خطة أُبقي تعديلها «Unsaved» على الشاشة والخادم ما زال على القديم) */
function dpApplyListFlags(t, f){ if (!t || !f) return false; if (t.status === 'draft') f = { public: false, sharedWith: [], sharedWithNames: {} }; /* المراجعة: المسودة لا تخرج أبدًا — تتبع القائمة عند الاعتماد */ const sw = (t.sharedWith || []).slice().sort().join(','), nsw = f.sharedWith.slice().sort().join(','); const changed = (!!t.public !== f.public) || sw !== nsw; t.public = f.public; t.sharedWith = f.sharedWith.slice(); t.sharedWithNames = Object.assign({}, f.sharedWithNames); return changed; }
const dpSynced = {}; /* مدينة ← مزامنة توفيقية واحدة بالجلسة (خطط ما قبل r103 أو مزامنة مقطوعة) */
async function dpSyncWithList(cityId, flagsOverride){ if (!currentUser || !cityId) return 0; const f = flagsOverride || dpListFlags(cityId); if (!f) return 0; dpSynced[cityId] = true; if (!tripsLoaded){ try{ await loadUserTrips(); }catch(_){ return 0; } } let n = 0, left = 0, fails = 0, kept = false; for (const t of (userTrips || [])){ if (!t || !t.dayPlan || t.source || !(t.cityId === cityId || (t.cities || []).some(function(c){ return c.cityId === cityId; }))) continue; if (fails >= 2){ if (dpNeeds(t, f)) left++; continue; } /* عطل: خطتان فشلتا — لا محاولات متتالية تحته؛ الباقي يُعدّ ولا يُجرَّب */ const __need = dpNeeds(t, f); dpApplyListFlags(t, f); if (__need){ delete resolvedTripCache[t.id]; const __r = await saveTrip(t); if (__r !== undefined){ fails++; left++; if (__r === 'failed') kept = true; try{ logTiming('DAYPLANS · ' + cityId + ' · ' + (t.title || t.id) + ' not saved (' + __r + ')'); }catch(_){} continue; } n++; } } /* r120 (د-٥ · ق١١-١٧-٢٣ — قيس): الجولة تُكمل ما بعد خطة فشلت (كانت تتوقف عندها فتبقى الخطط التالية عامة لقائمة خاصة)، والنتيجة من الحفظ نفسه (Discard كان يُعدّ نجاحًا)، وما في الخادم يُقارن لا ما في الذاكرة وحدها */ if (kept) mpUnsavedSet('trips', true); /* المراجعة ٣٠ — قيس: خطة أُبقي تعديلها «Unsaved» وحفظُ الخطة التالية ناجحًا كان يطفئ الوسم وهي ما زالت على القديم في الخادم */ if (left){ delete dpSynced[cityId]; /* لم تكتمل: تُعاد عند تحميل المدينة التالي */ if (cityListCityId === cityId) showToast(left + (left === 1 ? ' day plan has' : ' day plans have') + ' not followed the list yet' + (f.public ? '' : ' — ' + (left === 1 ? 'it' : 'they') + ' may still be visible to others') + '. Open this city again to retry'); } if (n) try{ logTiming('DAYPLANS · ' + cityId + ' · ' + n + ' follow the list (public ' + f.public + ' · shared ' + f.sharedWith.length + ')'); }catch(_){} return n; } // بعد كل تبديل عام/خاص أو مشاركة/إلغاء على القائمة — كتابة لكل خطة تغيّر علمها فقط
function dpPrivatize(cityId){ return dpSyncWithList(cityId, { public: false, sharedWith: [], sharedWithNames: {} }); } // القائمة حُذفت أو دُمجت → خططها خاصة
async function dpReconcile(){ const c = cityListCityId; if (!c || dpSynced[c] || !tripsLoaded || !myCityListData || myCityListLoadedFor !== c) return 0; try{ return await dpSyncWithList(c); }catch(e){ mpSwallow(e, 'dayplans-sync'); return 0; } } // يُنتظر داخل التحميل الذي استدعاه — لا كتابة طافية بعد انتهاء التحميل // عند اكتمال القائمة والرحلات معًا — كتابة لما يختلف فقط
function dpCityPlansOf(uid, cityId){ const seen = {}; const out = []; const push = function(t){ if (!t || !t.dayPlan || t.source || t.status === 'draft' || t.ownerId !== uid || seen[t.id]) return; if (!(t.cityId === cityId || (t.cities || []).some(function(c){ return c.cityId === cityId; }))) return; seen[t.id] = true; out.push(t); }; (typeof communityUserDayPlans !== 'undefined' ? communityUserDayPlans : []).forEach(push); (typeof sharedTrips !== 'undefined' ? (sharedTrips || []) : []).forEach(push); return out; } // ما يراه المشاهد: العامة من ملف صاحبها + المشارَكة معي بالاسم
function dpViewerChipsHtml(uid, cityId){ if (!currentUser || !uid || uid === currentUser.uid) return ''; const plans = dpCityPlansOf(uid, cityId); if (!plans.length) return ''; return '<div class="chiprow pl-dpchips" style="margin:0 0 8px; flex-wrap:wrap; overflow:visible; gap:6px; align-items:center;"><span class="dim" style="flex:none; font-size:12px; font-weight:700;">🗓 Day plans:</span>' + plans.map(function(t){ return '<button type="button" class="chip" style="flex:none;" onclick="openCommunityTrip(\'' + attrStr(t.id) + '\')">' + (tripIsDayTrip(t) ? '🚞 ' : '🏙 ') + escapeHtml(tripTitle(t)) + '</button>'; }).join('') + '</div>'; } // شرائح خطط صاحب القائمة في صفحة مدينته
function dpViewerDayHtml(trip, day, cityOf){ /* عرض المشاهد ليوم خطة: المحطات بترتيبها ومسافاتها — بلا نقطة انطلاق ولا أوقات ولا دقائق · r120 (ع٤-١٨): cityOf = مدينة اليوم حين يُعرض يوم من رحلة متعددة المدن */ const city0 = cityOf || (trip.cities || [])[0] || {}; const city = Object.assign({}, city0, { stay: null }); const d = Object.assign({}, day, { start: null }); const s = tripDaySchedule(Object.assign({}, trip, { dayRoutes: dpViewerRoutes(trip) }), d, city); let h = ''; let k = 0; const nm = function(e, label){ return '<span class="linklike" onclick="tripStopCardOpen(\'' + attrStr(trip.id) + '\', \'' + attrStr(e.id) + '\')">' + label + '</span>'; }; /* r105-٢ (ق١١-٠٩-٠١): الاسم يفتح البطاقة عند المشاهد كما عند المالك */ s.steps.forEach(function(st){ if (st.leg && st.leg.km !== null) h += '<div class="tr-leg"><span class="tr-leg-km">' + tripKmLabel(st.leg.km) + '</span><span class="tr-leg-m">' + (TRIP_MODE_ICON[st.leg.mode] || '') + ' ' + escapeHtml(TRIP_MODE_LABEL[st.leg.mode] || st.leg.mode) + '</span>' + (st.leg.note ? '<span class="tr-leg-m" dir="auto">' + escapeHtml(st.leg.note) + '</span>' : '') + '</div>'; if (st.kind !== 'stop') return; k++; const e = st.entry || {}; const isStop = tripIsStop(e); const pl = e._p || {}; if (isStop){ const kind = tripStopKind(e.ref.kind); h += '<div class="tr-stop"><span class="pc-chip trip-num">' + k + '</span><div class="tr-stop-b"><b dir="auto">' + kind[1] + ' ' + nm(e, escapeHtml(e.name || 'Stop')) + '</b><span class="tr-sub">' + escapeHtml(kind[2].toLowerCase() + (e.optional ? ' · optional' : '')) + '</span>' + (e.about ? '<span class="tr-sub" dir="auto" style="opacity:.9;">' + escapeHtml(e.about) + '</span>' : '') + '</div></div>'; return; } if (e._available === false){ h += '<div class="row triprow dim">⚠️ This place is no longer available</div>'; return; } h += '<div class="tr-stop"><span class="pc-chip trip-num">' + k + '</span><div class="tr-stop-b"><b dir="auto">' + nm(e, escapeHtml(pl.name || e.name || 'Place')) + '</b><span class="tr-sub">' + escapeHtml([tripStopCatLabel(e), pl.area || '', e.optional ? 'optional' : ''].filter(Boolean).join(' · ')) + '</span>' + (pl.note ? '<span class="tr-sub" dir="auto" style="opacity:.9;">' + escapeHtml(pl.note) + '</span>' : '') + tripOptionsRowHtml(trip.id, e, true) + '</div></div>'; }); return h || '<div class="mp-empty mini">No stops in this plan.</div>'; }
function dpViewerRoutes(trip){ /* r105-١ (ق١١-٠٩-٠١): وسيلة كل رِجل وملاحظتها تصل إلى المشاهد كما اختارها المالك؛ الدقائق والانطلاق والعودة ومدد المحطات تبقى محجوبة (كان المستند يُمرَّر فارغًا فعاد المحرّك إلى الافتراضي بالمسافة: مشي عند المالك، سيارة عند المشاهد) */ const out = {}; const dr = (trip && trip.dayRoutes) || {}; Object.keys(dr).forEach(function(k){ const legs = {}; Object.keys((dr[k] && dr[k].legs) || {}).forEach(function(key){ const L = dr[k].legs[key] || {}; const o = {}; if (TRIP_MODE_LABEL[L.mode]) o.mode = L.mode; if (typeof L.note === 'string' && L.note) o.note = L.note.slice(0, 200); if (Object.keys(o).length) legs[key] = o; }); out[k] = { leave: null, backBy: null, legs: legs, stays: {} }; }); return out; }
function tripOptionsRowHtml(tripId, e, readOnly){ /* r105-٤ (ق١١-٠٩-٠١): صف الخيارات في المسار — Option 1 الحالي ✓ والبدائل؛ الضغط (للمالك) يجعل البديل المحطة الفعلية (tripViewPromote) فتُحسب الأرجل عليه */ const alts = (e && e.alts) || []; if (!alts.length) return ''; const pl = e._p || {}; let h = '<div class="tr-opts"><span class="tr-opt on">Option 1 · <span dir="auto">' + escapeHtml(pl.name || e.name || 'Place') + '</span> ✓</span>'; alts.forEach(function(a, i){ const ap = a._p || {}; const label = 'Option ' + (i + 2) + ' · <span dir="auto">' + escapeHtml(ap.name || a.name || 'Place') + '</span>'; h += readOnly ? '<span class="tr-opt">' + label + '</span>' : '<button type="button" class="tr-opt" onclick="tripRoutePromote(\'' + attrStr(tripId) + '\', \'' + attrStr(e.id) + '\', \'' + attrStr(a.id) + '\')">' + label + '</button>'; }); return h + '</div>'; }
async function tripRoutePromote(tripId, hostId, altId){ const t = tripCurrent(); if (!t || t.id !== tripId) return; await tripViewPromote(hostId, altId); } /* r105-٤: من المسار — البديل يصير الخيار ١ والأول يعود بديلًا؛ الحفظ كعرض الخطة */
function dpPlanById(id){ return (userTrips || []).find(function(t){ return t.id === id && t.dayPlan; }) || null; }
function dpCityOfPlan(p){ return (p && ((p.cities || [])[0] || {}).cityId) || (p && p.cityId) || null; }
function dpTargets(p){ const cid = dpCityOfPlan(p); return (userTrips || []).filter(function(t){ return t && t.id !== p.id && !t.dayPlan && !t.source && (t.cities || []).some(function(c){ return c.cityId === cid; }); }); }
async function dpAddToTripOpen(planId){ if (!tripsLoaded) await loadUserTrips(); const p = dpPlanById(planId); if (!p || !tripHasPlan(p)){ showToast('Build the day plan first'); return; } const bd = document.getElementById('dashBackdrop'); const body = document.getElementById('dashBody'); if (!bd || !body) return; const cid = dpCityOfPlan(p); const cname = cityNameOf(cid) || (p.cityName || ''); const list = dpTargets(p); bd.classList.add('show'); dashSet('Copy into a trip', null);
  body.innerHTML = '<div id="dpAddBody"><div style="font-size:13px; line-height:1.5;"><b dir="auto">' + escapeHtml(tripTitle(p)) + '</b> is copied into a trip of yours that has <b>' + escapeHtml(cname) + '</b> — the day plan itself stays as it is.</div>'
    + (list.length ? list.map(function(t){ const c = (t.cities || []).find(function(x){ return x.cityId === cid; }) || {}; const built = tripHasPlan(t); return '<button type="button" class="tb-door" style="margin-top:6px;' + (built ? '' : ' opacity:.55;') + '" ' + (built ? 'onclick="dpAddToTripWhere(\'' + attrStr(p.id) + '\', \'' + attrStr(t.id) + '\')"' : 'disabled') + '><span dir="auto">' + escapeHtml(tripTitle(t)) + ' <span class="dim" style="font-weight:400; font-size:11.5px;">· ' + tripDayCount(t) + (tripDayCount(t) === 1 ? ' day' : ' days') + ' · ' + escapeHtml(cname) + ' ' + (c.days || 0) + (c.days === 1 ? ' day' : ' days') + (t.status === 'draft' ? ' · draft' : '') + (built ? '' : ' · build the draft first') + '</span></span><span>' + (built ? '›' : '') + '</span></button>'; }).join('') : '<div class="dim" style="font-size:12px; margin-top:10px;">No trip of yours has ' + escapeHtml(cname) + ' yet — build one in Trips, then come back.</div>')
    + '<button type="button" class="btn btn-ghost" style="margin-top:12px; padding:7px 14px; font-size:12px;" onclick="closeModalById(\'dashBackdrop\')">Cancel</button></div>'; }
function dpAddToTripWhere(planId, tripId){ const p = dpPlanById(planId); const t = (userTrips || []).find(function(x){ return x.id === tripId; }); if (!p || !t || !tripHasPlan(t)) return; const cid = dpCityOfPlan(p); const cname = cityNameOf(cid) || ''; const days = t.plan.days.map(function(d, i){ return { d: d, i: i }; }).filter(function(x){ return x.d.cityId === cid; }); const body = document.getElementById('dashBody'); if (!body) return; dashSet('Where?', function(){ dpAddToTripOpen(planId); });
  body.innerHTML = '<div id="dpWhereBody"><div style="font-size:13px; line-height:1.5;"><b dir="auto">' + escapeHtml(tripTitle(t)) + '</b> · ' + escapeHtml(cname) + ' has ' + days.length + (days.length === 1 ? ' day' : ' days') + '.</div>'
    + '<button type="button" class="tb-door" style="margin-top:8px; border-color:var(--saffron);" onclick="dpAddToTrip(\'' + attrStr(planId) + '\', \'' + attrStr(tripId) + '\', { mode: \'new\' })"><span>＋ New day after ' + escapeHtml(cname) + ' day ' + (days.length ? days[days.length - 1].d.n : '') + '</span><span>›</span></button>'
    + '<div class="dim" style="font-size:11.5px; font-weight:700; margin:12px 0 2px;">Or replace a day</div>' + days.map(function(x){ const n = tripDayEntries(x.d).length; return '<button type="button" class="tb-door" style="margin-top:6px;" onclick="dpAddToTrip(\'' + attrStr(planId) + '\', \'' + attrStr(tripId) + '\', { mode: \'replace\', dayIdx: ' + x.i + ' })"><span>Day ' + x.d.n + (x.d.date ? ' · ' + escapeHtml(tripDateLabel(x.d.date)) : '') + ' <span class="dim" style="font-weight:400; font-size:11.5px;">· ' + (n ? 'has ' + n + (n === 1 ? ' stop' : ' stops') : 'empty') + '</span></span><span>' + (n ? '⚠' : '›') + '</span></button>'; }).join('') + '</div>'; }
async function dpAddToTrip(planId, tripId, where){ return mpBusyRun('trip-' + String(tripId || ''), function(){ return dpAddToTripRun(planId, tripId, where); }); } /* r100-ب: نقرة ثانية على الرحلة نفسها أثناء النسخ تُتجاهل */
async function dpAddToTripRun(planId, tripId, where){ if (!tripsLoaded) await loadUserTrips(); const p = dpPlanById(planId); const t = (userTrips || []).find(function(x){ return x.id === tripId; }); if (!p || !t || !tripHasPlan(t) || !tripHasPlan(p)) return; if (currentUserSuspended){ showToast('Your account is suspended — you can’t save changes'); return; } const cid = dpCityOfPlan(p); const cname = cityNameOf(cid) || ''; where = where || { mode: 'new' };
  if (where.mode === 'replace'){ const target = t.plan.days[where.dayIdx]; if (!target || target.cityId !== cid) return; const n = tripDayEntries(target).length; if (n && !(await mpConfirm('Day ' + target.n + ' has ' + n + (n === 1 ? ' stop' : ' stops') + ' — they are replaced by the day plan.', { title: 'Replace day ' + target.n + '?', ok: 'Replace', danger: true }))){ dpAddToTripWhere(planId, tripId); return; } }
  const before = JSON.stringify({ cities: t.cities, plan: t.plan, dayRoutes: t.dayRoutes || {} }); const srcDay = JSON.parse(JSON.stringify(tripPlanNormalize(JSON.parse(JSON.stringify(p.plan))).days[0])); const srcRoute = JSON.parse(JSON.stringify(((p.dayRoutes || {})['1']) || { leave: null, backBy: null, legs: {}, stays: {} })); const srcCity = (p.cities || [])[0] || {}; tripDayFreshIds(srcDay, srcRoute); /* r107: النسخة مدخلات جديدة بمعرّفاتها — وأرجل المسار المنسوخ ومدده تتبعها */
  const plan = tripPlanNormalize(t.plan); const oldDays = plan.days.slice(); const oldRoutes = t.dayRoutes || {}; let targetIdx;
  if (where.mode === 'new'){ const city = (t.cities || []).find(function(c){ return c.cityId === cid; }); if (!city) return; const beforeN = tripPlanDays(t.cities).length; city.days = (parseInt(city.days, 10) || 1) + 1; if (city.departure && city.departure.date) city.departure.date = tripDateAdd(city.departure.date, 1); const fresh = tripPlanDays(t.cities); if (fresh.length !== beforeN + 1){ city.days -= 1; if (city.departure && city.departure.date) city.departure.date = tripDateAdd(city.departure.date, -1); showToast('Could not add a day to ' + cname); return; }
    const used = {}; const map = {}; fresh.forEach(function(fd, fi){ const oi = oldDays.findIndex(function(od, k){ return !used[k] && od.cityId === fd.cityId; }); const lastOfCity = !fresh.slice(fi + 1).some(function(x){ return x.cityId === fd.cityId; }); if (fd.cityId === cid && lastOfCity){ targetIdx = fi; return; } if (oi >= 0){ used[oi] = true; map[fi] = oi; } }); /* أيام المدينة تحتفظ بترتيبها · اليوم الجديد آخرها · أيام المدن الأخرى تنزاح */
    const newRoutes = {}; fresh.forEach(function(fd, fi){ if (fi === targetIdx) return; const oi = map[fi]; if (oi === undefined) return; const od = oldDays[oi]; tripDayCarry(fd, od); /* r107: الناقل الواحد */ fd.off = od.off || []; if (oldRoutes[String(od.n)]) newRoutes[String(fd.n)] = oldRoutes[String(od.n)]; });
    plan.days = fresh; t.dayRoutes = newRoutes; }
  else { targetIdx = where.dayIdx; }
  const td = plan.days[targetIdx]; if (!td) return; if (where.mode === 'replace'){ const gone = []; tripDayEntries(td).forEach(function(e){ gone.push(e.id); (e.alts || []).forEach(function(a){ gone.push(a.id); }); }); tripGuardAllow(t.id, gone, true); } /* r107: الاستبدال فعلٌ معلن (سُئل عنه) */ td.mode = srcDay.mode; td.stops = srcDay.stops || []; td.transportNote = String(tripTitle(p) || srcDay.transportNote || '').slice(0, 200); /* r93-١: اسم الخطة يرافق اليوم المنسوخ */ td.start = srcDay.start || null; TRIP_PERIODS.forEach(function(q){ td.periods[q] = srcDay.periods[q] || []; }); td.rests = tripRestsOf(srcDay); td.excursion = srcDay.excursion || null; td.off = srcDay.off || []; if (!td.start && srcCity.stay && srcCity.stay.name && srcDay.mode === 'daytrip') td.start = { name: srcCity.stay.name, geo: srcCity.stay.geo || null }; /* نقطة انطلاق يوم الرحلة تأتي مع النسخة */
  t.dayRoutes = t.dayRoutes || {}; t.dayRoutes[String(td.n)] = srcRoute; t.plan = tripPlanNormalize(plan); tripRoutesPrune(t); delete resolvedTripCache[t.id];
  let __sv; try{ __sv = await saveTrip(t); }catch(e){ mpSwallow(e, 'dp-add'); } if (__sv === 'guard') return; /* r107: حفظٌ رفضه الحارس لا يُعلن نجاحًا */
  dpUndo = { tripId: t.id, before: before, label: 'Undo the added day · ' + tripTitle(p) }; try{ logTiming('DAYPLAN → TRIP · ' + t.id + ' · day ' + td.n + ' · ' + (where.mode === 'new' ? 'new' : 'replaced')); }catch(_){} showToast(tripTitle(p) + ' → ' + tripTitle(t) + ' · day ' + td.n + ' ✓'); closeModalById('dashBackdrop');
  try{ if (typeof switchTab === 'function') switchTab('Trips'); await openTripDetail(t.id); tripDaySel = targetIdx; renderMyTripsModal(); }catch(_){} }
async function dpUndoLast(){ const u = dpUndo; if (!u) return; const t = (userTrips || []).find(function(x){ return x.id === u.tripId; }); if (!t) return; dpUndo = null; const b = JSON.parse(u.before); tripGuardAllow(t.id, '*'); /* r107: التراجع يعيد حالة سابقة كاملة */ t.cities = b.cities; t.plan = b.plan; t.dayRoutes = b.dayRoutes; delete resolvedTripCache[t.id]; try{ await saveTrip(t); }catch(e){ mpSwallow(e, 'dp-undo'); } try{ logTiming('UNDO DAYPLAN → TRIP · ' + t.id); }catch(_){} showToast('Undone ✓'); tripDaySel = 0; renderMyTripsModal(); }
function dpBackToPlaces(t){ switchTab('Places'); const cid = dpCityOfPlan(t); if (cid && cid === cityListCityId && typeof plDayPlanOpen === 'function') plDayPlanOpen(); } /* r92 (ق١٠-٢٨-٠٦): ← Places يعيد إلى Places ويفتح ورقة Day plan إن كانت مدينتها هي المفتوحة */
async function dpOpenPlan(id){ const t = dpPlanById(id); if (!t) return; closeModalById('dashBackdrop'); tripAddOrigin = null; switchTab('Trips'); if (!tripsLoaded) await loadUserTrips(); await openTripDetail(id); } /* r92 (ق١٠-٢٨-٠٦): فتح خطة من Places — شاشة الرحلات مستعارة للعرض */
async function dpDeletePlan(id){ const t = dpPlanById(id); if (!t) return; await deleteTripById(id); if (typeof plRow4Refresh === 'function') plRow4Refresh(); /* r101-ب: سطر plan a day يعود بعد حذف آخر خطة */ if (!dpPlanById(id) && typeof plDayPlanOpen === 'function') plDayPlanOpen(); } /* r92 (ق١٠-٢٨-٠٦): حذف خطة من ورقة Places */
