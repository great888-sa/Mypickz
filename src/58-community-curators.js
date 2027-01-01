/* =========================================================
   تصفح قوائم المستخدمين الآخرين (Community Lists)
   ========================================================= */
let communityUsers = []; let communityLoadErr = null; /* r100-د */
let communityTab = 'places';            // ر٦١ (السوق): places | trips
let communityScreen = 'root';           // ر٦٦ (القرار ١١): root | source — كل مصدر شاشة مستقلة بزر عودة
const communityScreenState = { places: { city: '', marked: false, sort: 'recent' }, trips: { city: '', marked: false, sort: 'recent' } }; // r72u (قرار المالك): الافتراضي recent — الشريحة نفسها قائمة الترتيبات // حالة كل شاشة تُحفظ
let communityMarkedOnly = false;
let communitySort = 'recent';         // r122 (ق١٢-٠١-٤٧): recent | bookmarks | views (بعدد الحسابات المشاهِدة، كل حساب مرة) · r118-ز (ق١١-١٢-٠٢): عدد المرات الخام — المشاهدات رقم على البطاقة لا معيار ترتيب (أي حساب يزيدها بلا حدّ؛ التفضيل يُعدّ فيه كل شخص مرة) · r122: خيار copies زال مع النسخ
let communityCityFilter = '';   // 'city' | 'all'
// ر٥٣ (بيان الفرز · ق٠٢-٠٦ والمشهد ٦/د) · r118-ز · r122: الفرز بالأحدث وبالتفضيل
let viewingUserUid = null;
let viewingUserData = null;
let communityViewingCityId = null;

async function loadCommunityLists(fresh){ /* r109: من الباب الواحد — fresh للمسارات الإدارية التي غيّرت للتوّ (إيقاف · بطاقات الحالة) */
  try{
    if (fresh) cmMarket.users = null; const snap = await cmMarketGet('users');
    communityUsers = [];
    snap.forEach(doc => {
      const d = doc.data;
      if (!d.nickname) return;
      communityUsers.push({
        uid: doc.id,
        nickname: d.nickname,
        publicCityIds: Array.isArray(d.publicCityIds) ? d.publicCityIds : [],
        viewCount: d.viewCount || 0, seenCount: d.seenCount || 0
      });
    });
  }catch(e){ mpSwallow(e, 'community-lists'); communityLoadErr = e; } /* r100-د: أثر + تسجيل الخطأ، والقائمة السابقة تبقى — من يفتح المجتمع هو من يُخبر (المستدعون الثانويون: الإيقاف والمستخدمون — لا يغطّون toast نجاحهم) */
}

async function openCommunityModal(){ /* r155: حدث community_open أُوقف (ق١٢-٣١-٠٤) */
  if (!currentUser){ /* r118-ط (ص-٦ · مقيس R2-7o/7p): القواعد لا تقرأ المجتمع لغير المسجَّل — كان يرى «you don't have access» بعد تحميل فاشل. الآن طلب الدخول، بلا قراءة. */ document.getElementById('communityBody').innerHTML = '<div class="mp-empty"><div class="big">🌍</div>Sign in to browse what others share.<div style="margin-top:12px;"><button type="button" class="btn btn-brass" onclick="openAuthModal()">Sign in</button></div></div>'; showBackdropUnlessHosted('communityBackdrop', 'Community'); return; }
  if (!viewingUserUid) document.getElementById('communityBody').innerHTML = `<div class="mp-empty mini">Loading…</div>`; /* د-٥: لا تمحُ طبقة الشخص المرسومة توًّا (الفتح من قائمة مشارَكة) */
  showBackdropUnlessHosted('communityBackdrop', 'Community'); // خ١
  const __tl = performance.now(); communityLoadErr = null; await loadCommunityLists(); if (communityLoadErr) mpErrToast('Could not load the community', communityLoadErr); logTiming('[CM] community lists in ' + Math.round(performance.now() - __tl) + 'ms'); /* د-٥ · r100-د */
  // ر٦٩ي (N-043): ذاكرة آخر وضع — الجذر والتبويب والشاشة تبقى بين الزيارات (تُعاد عند الخروج فقط)
  if (typeof communityTab === 'undefined' || !communityTab) communityTab = 'places';
  renderCommunityModal();
}
function closeCommunityModal(){
  document.getElementById('communityBackdrop').classList.remove('show');
  viewingUserUid = null; personLayerOnly = null;
  if (HOSTED.Community && currentTab === 'Community') renderCommunityModal(); // خ١
}
// ر٦٩ح: switchCommunityTab حُذفت — الرأس القديم لشاشة المفكرة زال (N-040)

function cmHeadHtml(tabT, st, sortOpts, sortLbl){ /* r139: رأس شاشة المجتمع دالة مستقلة بلا أثر — يرسمه السوق والشرح المتحرّك من مصدر واحد */
  return '<div class="stickyhead"><div class="chipgrid c2"><button type="button" class="pl-src' + (!tabT ? ' on' : '') + '" onclick="cmPickTab(\'places\')">Places</button><button type="button" class="pl-src' + (tabT ? ' on' : '') + '" onclick="cmPickTab(\'trips\')">Trips</button></div>' // r72s: الصف الأول مبدّل المصدر (لا مدخل ولا زر عودة)
    + '<div id="cmCityRow">' + cmCityRowHtml() + '</div>' // ر٧٠هـ: الشريحة والحقل باللوحة المشتركة — تُملأ من محتوى السوق بعدّاده
    + (communityTab === 'places' ? '<div id="cmCatRow">' + cmCatRowHtml() + '</div>' : '') // ر٧٠ط (N-082): التصفية رئيسي ← فرعي على قوائم الآخرين
    + '<div class="chipgrid c2"><button type="button" class="chip drop" onclick="cmAllChip()">' + (st.marked ? escapeHtml(sortLbl) : 'All users <span class="srcsub">· ' + ({ recent: 'recent', bookmarks: 'bookmarked', views: 'most viewed' }[st.sort] || 'recent') + '</span>') /* r75d: الشريحة بسطر واحد — «All users · most viewed» (الوجهة معلومة من المبدّل فوقها؛ القائمة تحتفظ بالتسميات الكاملة) */ + ' <span class="srcsub">' + (cmSortOpen ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</span></button>' // r72w: بلا خفوت // r72u (قرار المالك): الشريحة نفسها قائمة منسدلة بالترتيبات (الافتراضي recent)
    + '<button type="button" class="chip drop' + (cmSearchOpen ? ' on' : '') + '" onclick="cmToggleSearch()">Search by username <span class="arr">' + (cmSearchOpen ? '⌃' : '⌄') + '</span></button></div><div id="cmSortPanel">' + (cmSortOpen ? pickerPanel({ id: 'cmSort', bare: true, onPick: 'cmPickSort', items: sortOpts.map(function(x){ return { id: x[0], name: x[1], count: cmSortCounts()[x[0]], selected: st.marked ? x[0] === 'mine' : st.sort === x[0] }; }) }) : '') + '</div>' + (cmSearchOpen ? '<div class="headrow"><input id="cmSearch" class="csel" style="flex:1;" placeholder="Type a username" onkeydown="if(event.key===\'Enter\')cmSearchGo()"><button type="button" class="actn primary hact" onclick="cmSearchGo()">Go</button></div>' : '')
    + '<div class="ctx" id="cmCtx"><b>Community · ' + (tabT ? 'Trips' : 'Places') + (st.marked ? ' · 🔖 mine' : '') + '</b> · ' + (st.city ? mpU((allCities().find(function(c){ return c.id === st.city; }) || {}).name || st.city) : 'All cities') + (!st.marked ? ' · <span class="dim">' + escapeHtml(sortLbl.toLowerCase()) + '</span>' : '') + '<span id="cmFresh" class="cm-fresh"></span></div></div>' /* r109: عمر صفوف السوق وزر ↻ — يُملآن بعد التحميل */;
}
function cmHeadModel(){ const tabT = communityTab === 'trips'; const st = communityScreenState[communityTab];
  const sortOpts = tabT ? [['recent', 'All · recent'], ['bookmarks', 'Users trips most bookmarked'], ['views', 'Users trips most viewed']] : [['recent', 'All · recent'], ['bookmarks', 'Most bookmarked lists'], ['views', 'Most viewed lists']]; /* r118-ز: خيار «most viewed» أُزيل من الوجهتين (المشاهدات الخام تقبل التضخيم) · r122 (ق١٢-٠١-٤٧): عاد بعدد الحسابات المشاهِدة — كل حساب مرة */ // r72s (قرار المالك): «All · recent» خيار بلا ترتيب يبقى متاحًا؛ Sort by على All users وحدها
  sortOpts.push(['mine', tabT ? 'My bookmarked trips from users' : 'My bookmarked from users']); // r75a-٢ (قرار المالك ب): «مفكرتي من المستخدمين» خيارٌ بآخر قائمة الشريحة لا شريحة منفردة
  const sortLbl = st.marked ? sortOpts[sortOpts.length - 1][1] : (sortOpts.find(function(x){ return x[0] === st.sort; }) || sortOpts[0])[1].replace(' · M4.26', '');
  return { tabT: tabT, st: st, sortOpts: sortOpts, sortLbl: sortLbl }; }
function renderCommunityModal(){
  const wrap = document.getElementById('communityBody');
  if (viewingUserUid){ renderCommunityUserList(wrap); return; }
  // ر٦٦ (القرار المؤسِّس ١١): الجذر مبدل ١×٢ + بحث الاسم؛ كل مصدر شاشة مستقلة بزر عودة تحفظ حالتها
  communityScreen = 'source'; cmLoadCitySummary(); // r72s (قرار المالك): لا شاشة مدخل — الشاشة الواحدة؛ الملخص لبطاقة المصادر
  const M = cmHeadModel(), tabT = M.tabT, st = M.st, sortOpts = M.sortOpts, sortLbl = M.sortLbl; /* r139: نموذج الرأس دالة مستقلة — يشاركه الشرح المتحرّك */
  communityMarkedOnly = st.marked; communitySort = st.sort; communityCityFilter = st.city;
  let html = cmHeadHtml(tabT, st, sortOpts, sortLbl)
    + '<div id="cmMarket"><div class="mp-empty mini">Loading…</div></div>';
  wrap.innerHTML = html;
  cmLoadMarket();
}
function cmPickTab(src){ communityTab = src; communityScreen = 'source'; renderCommunityModal(); } // r72s: مبدّل المصدر بالشاشة الواحدة
// ر٦٩ب (ميداني): Open يفتح أماكن القائمة مباشرة — طبقة الشخص بابٌ من الاسم لا ممرًّا إجباريًّا (N-008)
let cmDirect = false; // ر٦٩ذ: فُتحت القائمة من السوق مباشرة فالرجوع إليه
function cmLayerBack(){ communityUserTripsCity = ''; if (cmDirect){ cmDirect = false; viewingUserUid = null; communityUserLayer = null; } else { communityUserLayer = null; } renderCommunityModal(); }
let cmCarrier = false; /* r155 (ق١٢-٣١-٢٥ · ٢٦): طبقة الشخص تُحمَّل لتحمل قائمة أو رحلة فُتحت مباشرة (من السوق · من صفحة المنتقي) — فتح الحساب يعدّه فتح تلك القائمة أو الرحلة مرة واحدة، لا التحميل. يأخذها viewCommunityUser مرة */
let cmArriveDoor = null; /* r121 (أ-١٣): باب الفتح الذي يسبق تحميل الشخص — يأخذه viewCommunityUser مرة */
async function cmOpenList(owner, cityId, origin){ cmArriveDoor = mpDoorOf(origin); cmCarrier = true; /* r155 */ cmDirect = true; communityTab = 'places'; personLayerOnly = null; logTiming('[CM] open shared: person…'); await viewCommunityUser(owner); logTiming('[CM] open shared: person loaded · cities ' + (viewingUserCities || []).length); await cmEnsureSharedCity(owner, cityId); logTiming('[CM] open shared: list ' + ((viewingUserCities || []).some(function(c){ return c.id === cityId; }) ? 'ready' : 'MISSING')); if (currentTab !== 'Community') switchTab('Community'); logTiming('[CM] open shared: tab switched'); /* د-٢: الفتح من وجهة الأماكن كان يرسم في جسم المجتمع المخفي — الانتقال بعد تحميل الشخص */ openCommunityCityList(cityId, origin); }
async function cmEnsureSharedCity(uid, cityId){ if (currentUser && typeof tripsLoaded !== 'undefined' && !tripsLoaded){ try{ await loadUserTrips(); }catch(_){} } /* r103: الرحلات المشارَكة معي تحمل خطط اليوم للقائمة المشارَكة */ /* د-٢ (ملاحظة المالك ١٤ أكتوبر): القائمة المشارَكة معي بالاسم ليست عامة فلا تأتي مع مدن الشخص العامة — تُقرأ مستندها (القواعد تسمح لمن في sharedWith) وتُضاف إلى مدنه للجلسة */
  if ((viewingUserCities || []).find(function(c){ return c.id === cityId; })) return;
  try{ const d = await mpData.cityLists.get(uid, cityId); logTiming('[CM] shared doc arrived+composed · cats ' + (d && d.categories ? Object.keys(d.categories).length : 'none')); if (!d){ showToast('This shared list no longer exists'); return; } const meta = allCities().find(function(c){ return c.id === cityId; }); viewingUserCities.push({ id: cityId, name: (meta && meta.name) || d.cityName || cityId, categories: (function(){ const out = {}; Object.keys((d.categories && typeof d.categories === 'object') ? d.categories : {}).forEach(function(k){ const c = d.categories[k] || {}; out[k] = Object.assign({}, c, { active: c.active !== false }); }); return out; })(), _full: true, _shared: true, _fresh: true, /* active غير المكتوب = فعّال (كما تركّبه الطبقة) */ favoriteCount: d.favoriteCount || 0, bookmarkCount: d.bookmarkCount || 0, viewCount: d.viewCount || 0, seenCount: d.seenCount || 0 }); }catch(e){ mpSwallow(e, 'shared list'); showToast('Could not load this shared list · ' + ((e && (e.code || e.message)) || 'error')); } } /* د-٣: السبب يظهر رسالةً ليُشخَّص (إذن · فهرس · شبكة) */ // r72u: مصدر الأماكن دائمًا · ب-٢-١: المنشأ يُمرَّر إلى نقطة العدّ الواحدة
let cmSortOpen = false; // r72r-2
let cmSearchOpen = false; // r72s
let cmLastRows = []; // r72w: الصفوف المحمَّلة (بعد مرشِّح المدينة) — للأعداد بقائمة الترتيب
function cmSortCounts(){ const rows = cmLastRows || []; const tabT = communityTab === 'trips'; const m = cmMarket[tabT ? 'trips' : 'lists'], none = { recent: null, bookmarks: null, views: null }, nB = function(){ return rows.filter(function(r){ return ((tabT ? r.saveCount : r.bookmarkCount) || 0) > 0; }).length; }, nV = function(){ return rows.filter(function(r){ return (r.seenCount || 0) > 0; }).length; };
  /* r122 (المراجعة المستقلة ٤): العدد يُكتب حين يُعرف. عرض «الأحدث» المكتمل (كل ما في السوق أو المدينة) يعدّ الخيارات الثلاثة · فرز عدّاد مكتمل يضم ما له رقم وحده فيعدّ نفسه ولا يعدّ غيره · صفحة ناقصة أو لا صفوف: لا عدد (يُخفى) */
  if (!(m && m.rows) || m.next) return none; const srt = String(m.key || '').split('|')[0];
  if (srt === 'bookmarks') return { recent: null, bookmarks: nB(), views: null }; if (srt === 'views') return { recent: null, bookmarks: null, views: nV() };
  return { recent: rows.length, bookmarks: nB(), views: nV() }; }
function cmToggleSearch(){ cmSearchOpen = !cmSearchOpen; renderCommunityModal(); if (cmSearchOpen){ const el = document.getElementById('cmSearch'); if (el) el.focus(); } }
function cmAllChip(){ cmSortOpen = !cmSortOpen; renderCommunityModal(); } // r72u · r75a-٢: الشريحة = قائمة النطاق والترتيب (ومنها مفكرتي من المستخدمين)
function cmPickSort(id){ cmSortOpen = false; const st = communityScreenState[communityTab]; st.shared = false; if (id === 'mine'){ st.marked = true; } else { st.marked = false; st.sort = id; } renderCommunityModal(); } /* r75a-٢: «mine» نطاق لا ترتيب — يبقي الترتيب المحفوظ */ // r72t (M4.26 ٣): مشاهدات الرحلة عامة
function cmCityChanged(v){ communityScreenState[communityTab].city = v || ''; pickerRowClose('cmCity'); renderCommunityModal(); }
let __cmCityRows = []; const cmCitySeen = { places: {}, trips: {} }, cmCityAll = { places: null, trips: null }; /* r122: دليل مدن السوق للجلسة */
function cmCityLabel(id){ const r = cmSummaryRows().find(function(x){ return x.cityId === id; }); return (r && r.cityName) || (allCities().find(function(c){ return c.id === id; }) || {}).name || id; }
const __cmSummary = {}; // ر٧٠هـ-٢: ملخص السوق لكل مصدر (places · trips) للجلسة — صفوف المحتوى العام لغير المستخدم
function cmSummaryRows(){ return __cmSummary[communityTab] || __cmCityRows || []; }
async function cmLoadCitySummary(){
  const tab = communityTab;
  if (!__cmSummary[tab]){
    try{
      let rows = (tab === 'trips') ? (await cmPublicTripsCached()).filter(function(t){ return !(t && t.dayPlan); }) : await cmPublicListsCached(); /* r109 */ /* r103: خطة اليوم لا تدخل الخلاصة */
      if (tab !== 'trips') rows = (rows || []).filter(function(r){ return liveCountOf(r.categories) > 0; }); // ر٧٠ط-٢
      if (currentUser) rows = (rows || []).filter(function(r){ return (r.ownerId || (r.id || '').split('_')[0]) !== currentUser.uid; });
      __cmSummary[tab] = rows || [];
    }catch(e){ __cmSummary[tab] = []; }
  }
}
let cmFilterMain = '', cmFilterSub = ''; // ر٧٠ط (N-082)
function cmCatFilterHit(catId){ const c = catIdNew(catId); if (cmFilterSub) return c === cmFilterSub; if (cmFilterMain) return sectionIdOf(c) === cmFilterMain; return true; }
function cmApplyCatFilter(rows){
  if (!cmFilterMain && !cmFilterSub) return rows;
  return rows.map(function(r){ let n = 0; Object.keys(r.categories || {}).forEach(function(k){ if (cmCatFilterHit(k)) n += ((r.categories[k] || {}).places || []).length; }); return n > 0 ? Object.assign({}, r, { _matches: n }) : null; /* r109 (المراجعة): نسخة تحمل العدّ — الصفوف مشتركة في ذاكرة الجلسة فلا يُكتب عليها */ }).filter(Boolean);
}
function cmCatCountOf(catId){ let n = 0; cmSummaryRows().forEach(function(r){ Object.keys(r.categories || {}).forEach(function(k){ if (catIdNew(k) === catId) n += ((r.categories[k] || {}).places || []).length; }); }); return n; }
function cmPlaceNamesOf(catId){ const out = []; cmSummaryRows().forEach(function(r){ Object.keys(r.categories || {}).forEach(function(k){ if (catIdNew(k) === catId) ((r.categories[k] || {}).places || []).forEach(function(q){ if (q && q.name) out.push(q.name); }); }); }); return out; }
catPairRegister('cmFilter', function(v){ cmFilterMain = v || ''; cmFilterSub = ''; renderCommunityModal(); }, function(v){ cmFilterSub = v || ''; renderCommunityModal(); }); /* ر٧٣-أب (٢) — ملاحظة المالك: منتقي تصنيفات المجتمع لم يكن مسجَّلًا */
function cmCatRowHtml(){ return catPairRow({ id: 'cmFilter', main: cmFilterMain, sub: cmFilterSub, allowAll: true, allLabel: 'All categories', allSubLabel: 'All in this category', countOf: cmCatCountOf, placesOf: cmPlaceNamesOf, rerender: 'renderCommunityModal' }); }
function cmCityCount(kind){ /* r122: أعداد مدن السوق من عرض «كل المدن · الأحدث» حين يكتمل تحميله — من صفوف السوق نفسها بمصفاة العرض (لها مكان · ليست لي · ليست خطة يوم)، وتُحفظ للجلسة: تجديد السوق أو اختيار مدينة لا يمحوها، وتحميل مكتمل تالٍ يحدّثها */
  const m = cmMarket[kind]; if (!(m && m.rows && m.key === 'recent|' && !m.next)) return; cmCityCountRows(kind, m.rows); }
function cmCityCountRows(kind, rows){ const tab = kind === 'trips' ? 'trips' : 'places', c = {};
  (rows || []).forEach(function(r){ if (!r || !r.cityId) return; if (tab === 'places' ? !(liveCountOf(r.categories) > 0) : !!r.dayPlan) return; const o = r.ownerId || String(r.id || '').split('_')[0]; if (currentUser && o === currentUser.uid) return; c[r.cityId] = (c[r.cityId] || 0) + 1; }); cmCityAll[tab] = c; }
function cmCityItems(){ /* مدن منتقي السوق بأعدادها حين تُعرف — للرسم وللمحطات */
  const st = communityScreenState[communityTab]; const tab = communityTab === 'trips' ? 'trips' : 'places'; const seen = Object.assign({}, cmCitySeen[tab]);
  /* r122 (ق١٢-٠١-٧٠): السوق يُقرأ صفحةً بفرزها ومدينتها — فمدن المنتقي لا تؤخذ من الصفوف المعروضة وحدها (اختيار مدينة كان يُبقيها وحدها): ما رُئي في صفحات هذه الجلسة، ولقوائم الأماكن مدن الملفات العامة المقروءة (cmMarket.users — لكل صاحب قائمة واحدة في المدينة، فعددها عدد قوائمها).
     العدد يظهر حين يُعرف: من عرض «كل المدن · الأحدث» المكتمل (كل ما في السوق) ويُحفظ للجلسة، وإلا من الملفات، وإلا يُخفى — عدّ صفحة ناقصة أو فرز لا يضم إلا ما له رقم ليس عدد قوائم المدينة */
  const m = cmMarket[tab === 'trips' ? 'trips' : 'lists'], rows = (__cmCityRows && __cmCityRows.length) ? __cmCityRows : cmSummaryRows(); rows.forEach(function(r){ if (r && r.cityId && !seen[r.cityId]) seen[r.cityId] = r.cityName || r.cityId; });
  cmCityCount(tab === 'trips' ? 'trips' : 'lists');
  let cnt = cmCityAll[tab];
  if (tab === 'places' && cmMarket.users && cmMarket.users.rows){ const c2 = {}; cmMarket.users.rows.forEach(function(u){ if (!u || (currentUser && u.id === currentUser.uid)) return; ((u.data && u.data.publicCityIds) || []).forEach(function(id){ c2[id] = (c2[id] || 0) + 1; if (!seen[id]) seen[id] = (allCities().find(function(c){ return c.id === id; }) || {}).name || id; }); }); if (!cnt) cnt = c2; }
  const total = cnt ? Object.keys(cnt).reduce(function(a, k){ return a + cnt[k]; }, 0) : null;
  return { seen: seen, items: [{ id: '', name: 'All cities', count: total, selected: !st.city }].concat(Object.keys(seen).sort(function(a, b){ return mpByName({ name: seen[a] }, { name: seen[b] }) || String(a).localeCompare(String(b)); }) /* r153 (ق١٢-٢٩-٦٢ · المراجعة المستقلة ٧ — قيس): بترتيب الأسماء — كانت بترتيب المعرّفات، وبلا حدّ الثمانية تبدو عشوائية */.map(function(id){ return { id: id, name: seen[id], alt: pickerCityAlt(id) /* r149 */, u: true, count: cnt ? (cnt[id] || 0) : null, selected: st.city === id }; })) }; }
function cmCityRowHtml(){
  const st = communityScreenState[communityTab]; const dir = cmCityItems(), seen = dir.seen;
  const cur = st.city && seen[st.city] ? seen[st.city] : (st.city ? ((allCities().find(function(c){ return c.id === st.city; }) || {}).name || st.city) : 'Select city'); // ر٧٠و (N-078)
  return pickerRow({ id: 'cmCity', label: cur, labelU: !!st.city, placeholder: 'Type a city…', onPick: 'cmCityChanged',
    items: dir.items });
}
async function cmSearchGo(){
  const el = document.getElementById('cmSearch');
  const q = ((el && el.value) || '').trim().toLowerCase();
  if (!q) return;
  try{
    const d = await mpData.nicknames.get(q);
    if (d.exists && d.data().uid && !mpData.nicknames.isHeld(d.data())){ /* r121 (ب-٤): البحث لا يجد حسابًا باسمه المحجوز */
      const city = communityScreenState[communityTab].city; // ر٧٠و (N-079): المدينة مرشِّح اختياري للبحث
      if (city){
        const uid = d.data().uid; const inRows = cmSummaryRows().some(function(r){ return r.cityId === city && (r.ownerId || String(r.id || r.docId || '').split('_')[0]) === uid; });
        /* r122 (المراجعة المستقلة ٤): صفوف العرض صفحةٌ بفرزها — غياب صاحب الاسم عنها لا يثبت أنه بلا محتوى في المدينة. للقوائم يُسأل ملفه العام (مدنه العامة)؛ وللرحلات يُحكم حين العرض «الأحدث» لهذه المدينة مكتمل، وإلا يُفتح */
        const __u = (typeof communityUsers !== 'undefined' ? (communityUsers || []) : []).find(function(x){ return x && x.uid === uid; }), __m = cmMarket[communityTab === 'trips' ? 'trips' : 'lists'], __full = !!(__m && __m.rows && __m.key === 'recent|' + city && !__m.next);
        const has = inRows || (communityTab === 'trips' ? !__full : !!(__u && Array.isArray(__u.publicCityIds) && __u.publicCityIds.indexOf(city) >= 0));
        if (!has){ showToast('No public content by this user in ' + cmCityLabel(city) + '.'); return; }
      }
      viewCommunityUser(d.data().uid); return;
    }
  }catch(e){ mpSwallow(e, 'search'); mpErrToast('Could not search', e); return; } /* r100-هـ: الفشل ليس «غير موجود» */
  showToast("This name doesn't exist");
}
function cmFillCityPick(rows){ (arguments[0] || []).forEach(function(r){ if (r && r.cityId && r.cityName) rememberCity(r.cityId, r.cityName); }); // ز-١-ج-٢ // البند ٢: مدن المحدد من المحتوى الموجود فعلًا — ر٧٠هـ: بعدّاد القوائم/الرحلات لكل مدينة
  __cmCityRows = rows || []; __cmSummary[communityTab] = __cmCityRows; // ر٧٠هـ-٢: الملخص يتحدث مع كل تحميل للسوق
  { const tab = communityTab === 'trips' ? 'trips' : 'places'; __cmCityRows.forEach(function(r){ if (r && r.cityId) cmCitySeen[tab][r.cityId] = r.cityName || cmCitySeen[tab][r.cityId] || r.cityId; }); } /* r122: مدن ما رُئي في صفحات الجلسة */
  const host = document.getElementById('cmCityRow'); if (host) host.innerHTML = cmCityRowHtml();
}
async function renderSharedTripsInto(host){ // r72r-1: الرحلات المشارَكة معي — تُعرض بوجهة الرحلات (Show → Shared with me)
  await ensureTripSaves();
  for (const t of sharedTrips){ if (!t.ownerName && t.ownerId){ const known = (typeof communityUsers !== 'undefined' && communityUsers.find(function(u){ return u.uid === t.ownerId; })); if (known) t.ownerName = known.nickname; else { try{ const p = await mpData.profiles.get(t.ownerId); t.ownerName = (p && p.nickname) || 'user'; }catch(e){ t.ownerName = 'user'; } } } }
  const __shared = sharedTrips.filter(function(t){ return !t.dayPlan; }); /* r103 */
  host.innerHTML = __shared.length ? __shared.map(function(t){ return othersCard({ title: mpU(tripTitle(t)) + (t.ownerId ? ' — ' + ownerLink(t.ownerId, t.ownerName) : ''), sub: tripMetaLine(t) + ' · Shared with you by name', stat: mpViewStat(t), /* r120 (ق١١-١٤-١١): رقم المشاهدات للمشارَك معه على رحلة خاصة */ bmOn: tripSaveOn(t.id), cnt: t.saveCount || 0, bmHandler: "toggleTripSave('" + attrStr(t.id) + "')", reportKind: 'trip', reportKey: t.id, exportHandler: (t.public === true) ? "openExportPreview('otrip', '" + attrStr(t.id) + "')" : null /* r122 (ق١٢-٠١-٤٥): الخاص المشارَك بالاسم بلا 📤 */ /* r117-ج (وُجد بمحطته): كان exportOwnTripRow — مسار رحلتي أنا لرحلة ليست لي: لا يُرسل شيئًا ويترك شاشة Trips على «Loading…». الآن نصّها بقارئ رحلات الآخرين، كزر القوائم المشارَكة */, openHandler: "openSharedTripDetail('" + attrStr(t.id) + "')" }); }).join('') : '<div class="mp-empty">No trips shared with you yet.</div>';
}
async function renderSharedListsInto(host){ // r72r-1: القوائم المشارَكة معي — تُعرض بوجهة الأماكن (Show → Shared with me)
  await loadSharedCityLists(); await ensureListBookmarks(); // ر٦٩ج:
  for (const r of sharedCityLists){ const o = r.ownerId || String(r.docId || '').split('_')[0]; if (!r.ownerName){ const known = (typeof communityUsers !== 'undefined' && communityUsers.find(function(u){ return u.uid === o; })); if (known) r.ownerName = known.nickname; else { try{ const p = await mpData.profiles.get(o); r.ownerName = (p && p.nickname) || 'user'; }catch(e){ r.ownerName = 'user'; } } } } // ر٦٩ج: الاسم المستعار من ملف الصاحب المحمّل القائم (كان يخدم القسم المحذوف بالأماكن) يخدم الشريحة الآن
  host.innerHTML = sharedCityLists.length ? sharedCityLists.map(function(r){
    const owner = r.ownerId || String(r.docId || '').split('_')[0]; const cityId = r.cityId || String(r.docId || '').split('_').slice(1).join('_');
    const cityName = (allCities().find(function(x){ return x.id === cityId; }) || {}).name || cityId; const listId = owner + '_' + cityId;
    return othersCard({ title: mpU(cityName) + ' — ' + ownerLink(owner, r.ownerName), sub: 'Shared with you by name', stat: mpViewStat(r), /* r120 (ق١١-١٤-١١): للمشارَك معه على قائمة خاصة */ bmOn: listBmOn(listId), cnt: r.bookmarkCount || 0, bmHandler: "toggleListBookmark('" + attrStr(owner) + "', '" + attrStr(cityId) + "')", reportKind: 'list', reportKey: owner + '_' + cityId, exportHandler: (r.public === true) ? "cmShareOthersList('" + attrStr(owner) + "', '" + attrStr(cityId) + "')" : null /* r122 (ق١٢-٠١-٤٥) */, openHandler: "plOpenSharedList('" + attrStr(owner) + "', '" + attrStr(cityId) + "')" });
  }).join('') : '<div class="mp-empty">No lists shared with you yet.</div>';
}
function plOpenSharedList(owner, cityId){ /* r74b-٢: فتح قائمة مشارَكة معي من وجهة الأماكن — عدّاد open_app (§١٧-ج) انتقل هنا من نافذة My List المحذوفة (كان openSharedCityList يسجّله على الفتح نفسه) */
  cmOpenList(owner, cityId, 'app'); /* ب-٢-١: العدّ بنقطة واحدة (openCommunityCityList) بمنشأ app — كان يُعدّ هنا ثم يمرّ بالمجتمع فيُحتمل عدّه مرتين */
}
function cmGroupByOwner(rows, ownerOf, nameOf, cardOf, unit){ // r72r-3: مجموعة عاجية لكل مستخدم — رأسها كبسولته (الحرفان + الاسم) وتحته بطاقاته · r75c (ملاحظة المالك ١٢ أكتوبر): العدد بكلمته «· 2 cities» / «· 3 trips»
  const groups = []; const byO = {};
  rows.forEach(function(r){ const o = ownerOf(r) || ''; if (!byO[o]){ byO[o] = { owner: o, name: nameOf(r) || 'user', rows: [] }; groups.push(byO[o]); } byO[o].rows.push(r); });
  return groups.map(function(g){ const nm = g.name || 'user'; const head = '<button type="button" class="curpill cmpill" onclick="openCommunityUserFrom(\'' + attrStr(g.owner) + '\')">' + curMark(curKnown(g.owner)) + '<span class="curnm">' + mpU(nm) + '</span></button>';
    const n = g.rows.length, u = unit ? ' ' + (n === 1 ? unit.replace(/ies$/, 'y').replace(/s$/, '') : unit) : '';
    return '<div class="pgroup"><div class="pg-head">' + head + '<span class="pg-n">· ' + n + u + '</span></div>' + g.rows.map(cardOf).join('') + '</div>'; }).join('');
}
async function openCommunityUserFrom(uid){ cmDirect = false; await viewCommunityUser(uid); } // رأس المستخدم يفتح طبقة الشخص
async function cmLoadMarket(){
  const host = document.getElementById('cmMarket'); if (!host) return;
  const tabT = communityTab === 'trips';
  try{
    if (communityMarkedOnly){
      if (tabT) await renderBookmarkedTripsInto(host);
      else await renderBookmarkedLists(host, '');
      return;
    }
    if (communityScreenState[communityTab].shared){ // ر٦٩ (N-010) · r72r-1: المشارَك انتقل إلى الأماكن والرحلات — يبقى هنا حتى r72r-2
      if (tabT) await renderSharedTripsInto(host); else await renderSharedListsInto(host);
      return;
    }
    if (!tabT){
      let rows = (await cmPublicListsCached()).slice(); /* r109: من الباب الواحد */
      rows = rows.filter(function(r){ return liveCountOf(r.categories) > 0; }); // ر٧٠ط-٢: لا قائمة بلا مكان بالسوق (احترازي للموروث حتى يُفتح من صاحبه)
      if (currentUser) rows = rows.filter(function(r){ return (r.ownerId || (r.id || '').split('_')[0]) !== currentUser.uid; }); // ر٦٩ب: المجتمع سوق الآخرين — ملكك يسكن الأماكن (المبدأ الحاكم)
      cmFillCityPick(rows);
      if (communityCityFilter) rows = rows.filter(function(r){ return r.cityId === communityCityFilter; });
      rows = cmApplyCatFilter(rows); // ر٧٠ط: قوائم فيها مطابقة للتصنيف المختار (بعدّاد المطابقات)
      cmLastRows = rows.slice(); cmFreshPaint(); /* r109 */ // r72w: للأعداد بقائمة الترتيب
      if (communitySort === 'bookmarks') rows = rows.filter(function(r){ return (r.bookmarkCount || 0) > 0; }); if (communitySort === 'views') rows = rows.filter(function(r){ return (r.seenCount || 0) > 0; }); /* r122: «الأكثر مشاهدة» = ما شاهده حساب فعلًا */ // ر٦٩م (N-047): «الأكثر تمييزًا» = ما له تمييز فعلًا
      rows.sort(function(a, b){ return communitySort === 'bookmarks' ? (b.bookmarkCount || 0) - (a.bookmarkCount || 0) : communitySort === 'views' ? ((b.seenCount || 0) - (a.seenCount || 0)) || ((b.bookmarkCount || 0) - (a.bookmarkCount || 0)) : ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)); }); /* r118-ز: ما ليس مفكرةً ولا حفظًا = الأحدث · r122 (ج١١): بختم آخر حفظ updatedAt رقمًا — كان يقارن نصّ حقل لا يكتبه أحد */
      if (!rows.length){ host.innerHTML = '<div class="mp-empty">' + (communitySort === 'bookmarks' ? 'No bookmarked lists yet' : communitySort === 'views' ? 'No viewed lists yet' : 'No public lists yet') + (communityCityFilter ? ' in this city' : '') + '.</div>' + cmMoreHtml('lists'); return; }
      const __pop = communityCityFilter ? popularBoxHtml('cm', communityCityFilter, (rows[0] && rows[0].cityName) || communityCityFilter) : ''; /* r116-أ: «Popular in …» فوق قوائم المدينة المختارة */
      host.innerHTML = __pop + cmGroupByOwner(rows, function(r){ return r.ownerId || (r.id || '').split('_')[0]; }, function(r){ return r.nickname; }, function(r){ // r72r-3: التجميع بالمستخدم — كبسولته رأسًا وتحته قوائمه
        const owner = r.ownerId || (r.id || '').split('_')[0]; const cnt = r.bookmarkCount || 0; cmCache.lists[owner + '_' + r.cityId] = r; const mine = !!(currentUser && owner === currentUser.uid);
        const places = Object.values(r.categories || {}).reduce(function(a, e){ return a + ((e && e.places) || []).length; }, 0);
        if (cmFilterSub || cmFilterMain){ /* r75d (ملاحظة المالك ١٢ أكتوبر): بتصفية تصنيف تُعرض الأماكن المطابقة نفسها ببطاقاتها (لا بطاقة القائمة) — مجموعة لكل فرعي باسم المدينة والتصنيف وعددها و«Open list →» كما بالمفكرة */
          const groups = {}; Object.keys(r.categories || {}).forEach(function(k){ if (!cmCatFilterHit(k)) return; const c = catIdNew(k); ((r.categories[k] || {}).places || []).forEach(function(q){ if (!q || !q.name) return; (groups[c] = groups[c] || []).push(q); }); });
          const cityObj = { id: r.cityId, name: r.cityName || r.cityId }, who = { uid: owner, nickname: r.nickname || 'user' };
          return Object.keys(groups).map(function(c){ const cards = groups[c].map(function(q){ return othersPlaceRowHtml(q, who, cityObj, c, r.cityId, undefined, { lazyMap: true, onMap: "cmDirPlaceMap('" + attrStr(owner) + "', '" + attrStr(r.cityId) + "', '" + attrStr(q.id || q.url || '') + "', '" + attrStr(q.name || '') + "')" }); }).join(''); /* r134 (م-٦ — قياس المالك): صفوف الدليل تحمل الأماكن بلا إحداثيات فكان «Pin on map» معطَّلًا هنا ومفعَّلًا في قائمة المدينة نفسها */ return placeGroupHtml({ mpHtml: true, html: mpU(cityObj.name) + ' · ' + escapeHtml(catLabelOf(c)) }, groups[c].length, '<button type="button" class="go" onclick="cmOpenList(\'' + attrStr(owner) + '\', \'' + attrStr(r.cityId) + '\')">Open list →</button>', cards); }).join('');
        }
        return othersCard({ title: mpU(r.cityName || r.cityId), sub: 'Places · ' + places + (r._matches ? ' · matches · ' + r._matches : ''), subFixed: true, stat: mpViewStat(r), bmSelf: mine, bmOn: listBmOn(owner + '_' + r.cityId), /* r119 */ cnt: cnt, bmHandler: "toggleListBookmark('" + attrStr(owner) + "', '" + attrStr(r.cityId) + "')", reportKind: 'list', reportKey: owner + '_' + r.cityId, exportHandler: "openExportPreview('olist', '" + attrStr(owner + '_' + r.cityId) + "')", openHandler: "cmOpenList('" + attrStr(owner) + "', '" + attrStr(r.cityId) + "')" });
      }, 'cities') + cmMoreHtml('lists'); /* r75c: «Xxx · 2 cities» · r122: «Load more» حين في السوق صفحة تالية */
    } else {
      let rows = (await cmPublicTripsCached()).filter(function(t){ return !(t && t.dayPlan); }); /* r103 · r109 */
      if (currentUser) rows = rows.filter(function(t){ return t.ownerId !== currentUser.uid; }); // ر٦٩ب: رحلاتك تسكن الرحلات لا المجتمع
      cmFillCityPick(rows);
      if (communityCityFilter) rows = rows.filter(function(r){ return r.cityId === communityCityFilter; });
      cmLastRows = rows.slice(); cmFreshPaint(); /* r109 */ // r72w
            if (communitySort === 'bookmarks') rows = rows.filter(function(t){ return (t.saveCount || 0) > 0; }); if (communitySort === 'views') rows = rows.filter(function(t){ return (t.seenCount || 0) > 0; }); // ر٦٩م (N-047)
rows.sort(function(a, b){ return communitySort === 'recent' ? ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)) : communitySort === 'bookmarks' ? (b.saveCount || 0) - (a.saveCount || 0) : communitySort === 'views' ? ((b.seenCount || 0) - (a.seenCount || 0)) || ((b.saveCount || 0) - (a.saveCount || 0)) : ((Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0)); }); // r118-ز: بلا views
      if (!rows.length){ host.innerHTML = '<div class="mp-empty">' + (communitySort === 'bookmarks' ? 'No bookmarked trips yet' : communitySort === 'views' ? 'No viewed trips yet' : 'No public trips yet') + (communityCityFilter ? ' in this city' : '') + '.</div>' + cmMoreHtml('trips'); return; }
      const nick = {}; (communityUsers || []).forEach(function(u){ nick[u.uid] = u.nickname; });
      host.innerHTML = cmGroupByOwner(rows, function(t){ return t.ownerId || ''; }, function(t){ return t.ownerName || nick[t.ownerId]; }, function(t){ // r72r-3
        const cnt = t.saveCount || 0; const title = tripTitle(t) || 'Trip'; /* r120 (ع٤-٣ — قيس): كانت بطاقة السوق تكتب اسم المدينة وحده لرحلة سمّاها صاحبها */ t.ownerName = t.ownerName || nick[t.ownerId]; cmCache.trips[t.id] = t; const mine = !!(currentUser && t.ownerId === currentUser.uid);
        return othersCard({ title: mpU(title), sub: tripCardSub(t), subFixed: true, stat: mpViewStat(t), /* r120 (ق١١-١٤-١١): رقم المشاهدات على بطاقة الرحلة */ bmSelf: mine, bmOn: tripSaveOn(t.id) /* r119 */, cnt: cnt, bmHandler: "toggleTripSave('" + attrStr(t.id) + "')", reportKind: 'trip', reportKey: t.id, exportHandler: "openExportPreview('otrip', '" + attrStr(t.id) + "')", openHandler: "openCommunityTrip('" + attrStr(t.id) + "')" });
      }, 'trips') + cmMoreHtml('trips'); /* r75c: «Xxx · 3 trips» */
    }
  }catch(e){ mpSwallow(e, 'market'); host.innerHTML = '<div class="mp-empty">Could not load — try again. <button type="button" class="chip sm" onclick="cmMarketRefresh()">↻ Try again</button></div>'; }
}

let viewingUserCities = []; // تفاصيل المدن العامة الكاملة (فئات/أماكن) — تُحمَّل فقط لحظة فتح ملف شخص معيّن (Lazy)
const cmPersonCities = {}; /* r105-ب: مدن كل شخص فُتح في الجلسة (بفهرسها وما رُكِّب منها) — تُمسح عند الخروج */
/* ═══ r109 (ق١١-١٠-٠٣ — القياس: فتح المجتمع ١٢٧ قراءة لـ٦٣ قائمة · العودة إلى الجذر ٦٣ · مغادرة التبويب والعودة ٦٤ · Trips ثم Places ١٢٨ · الجلسة ٤١٤):
   قراءات السوق من باب واحد — (١) نداء واحد: الوعد نفسه لكل من يطلب في اللحظة نفسها (كانت الخلاصة والرسم يستعلمان معًا) · (٢) ذاكرة جلسة: الصفوف تبقى ما دامت أحدث من CM_MARKET_TTL،
   وتُجدَّد عند دخول التبويب بعد المهلة أو بزر ↻ أو عند تبدّل الحساب · (٣) سطر READS في الشريط لكل استعلام فعلي — والتدقيق §٣٨ يمنع أي نداء مباشر خارج هذا الباب، ومحطة الميزانية تعدّ القراءات شاشةً شاشة. ═══ */
const CM_MARKET_TTL = 10 * 60 * 1000;
const cmMarket = { lists: null, trips: null, users: null }; /* لكل نوع: { rows, at } أو { promise, at } والاستعلام في الطريق · users = ملفات من لهم محتوى عام (كانت تُقرأ كلها عند كل دخول للتبويب، بلا حدّ) */
const CM_FLIGHT_MAX = 30 * 1000; /* استعلام في الطريق يُشارَك ما دام حديثًا — المعلّق لا يحبس من بعده (المراجعة) */
/* r122 (ق١٢-٠١-٧٠ · ٧٧ — ج٨): سوق القوائم والرحلات يُقرأ صفحةً مرتّبة لكل (فرز · مدينة) — المفتاح «الفرز|المدينة». تغيّر المفتاح: العرض الحالي يُحفظ جانبًا لمهلته (العودة إليه بلا قراءة) وتُقرأ صفحة أولى للجديد. */
const cmMarketStash = { lists: {}, trips: {} };
function cmMarketKey(kind){ if (kind === 'users') return ''; const st = communityScreenState[kind === 'trips' ? 'trips' : 'places'] || {}; return (st.sort || 'recent') + '|' + (st.city || ''); }
function cmMarketForget(kind){ cmMarket[kind] = null; if (cmMarketStash[kind]) cmMarketStash[kind] = {}; }
function cmMoreHtml(kind){ const m = cmMarket[kind]; return (m && m.rows && m.next) ? '<button type="button" class="actn wide" data-more="' + kind + '" style="margin:10px 0 0;" onclick="cmMarketMore(\'' + kind + '\')">Load more</button>' : ''; }
let cmMoreBusy = false;
async function cmMarketMore(kind){ const m = cmMarket[kind]; if (!m || !m.rows || !m.next || cmMoreBusy) return; cmMoreBusy = true; const sort = String(m.key || '').split('|')[0] || 'recent', city = String(m.key || '').split('|')[1] || '';
  try{ const pg = await (kind === 'trips' ? mpData.trips.publicPage({ sort: sort, cityId: city, after: m.next }) : mpData.cityLists.publicPage({ sort: sort, cityId: city, after: m.next })); if (cmMarket[kind] !== m) return; /* تغيّر العرض أو جُدّد أثناء القراءة */
    const have = {}; m.rows.forEach(function(r){ have[r.id] = 1; }); (pg.rows || []).forEach(function(r){ if (r && !have[r.id]) m.rows.push(r); }); m.next = pg.next || null; m.at = Date.now(); /* المراجعة المستقلة (٥): العرض مُدّ الآن — مهلته تبدأ من هنا (كانت صفحة تُحمَّل على عرض تجاوز المهلة تُرمى مع إعادة الرسم) */ delete __cmSummary[kind === 'lists' ? 'places' : 'trips']; try{ logTiming('READS · market ' + kind + ' · next page · ' + (pg.rows || []).length + ' docs · 1 query'); }catch(_){}
  }catch(e){ mpSwallow(e, 'market more'); mpErrToast('Could not load more', e); } finally { cmMoreBusy = false; } renderCommunityModal(); }
function cmCityLists(cityId){ /* r122: قوائم مدينة العامة — استعلام واحد للمدينة يشاركه «Popular in» ومنشئ الرحلات لمهلة السوق */ const m = cmCityListsMem[cityId]; if (m && m.promise && Date.now() - m.at < CM_FLIGHT_MAX) return m.promise; if (m && m.rows && Date.now() - m.at < CM_MARKET_TTL) return Promise.resolve(m.rows);
  const p = mpData.cityLists.publicInCity(cityId).then(function(rows){ if (cmCityListsMem[cityId] && cmCityListsMem[cityId].promise === p) cmCityListsMem[cityId] = { rows: rows || [], at: Date.now() }; try{ logTiming('READS · city lists ' + cityId + ' · ' + (rows || []).length + ' docs · 1 query'); }catch(_){} return rows || []; }, function(e){ if (cmCityListsMem[cityId] && cmCityListsMem[cityId].promise === p) delete cmCityListsMem[cityId]; throw e; }); cmCityListsMem[cityId] = { promise: p, at: Date.now() }; return p; }
const cmCityListsMem = {};
function cmMarketGet(kind){ const key = cmMarketKey(kind); let m = cmMarket[kind];
  if (kind !== 'users' && m && m.key !== key){ if (m.rows) cmMarketStash[kind][m.key] = m; const old = cmMarketStash[kind][key]; delete cmMarketStash[kind][key]; m = cmMarket[kind] = (old && old.rows && Date.now() - old.at < CM_MARKET_TTL) ? old : null; }
  if (m && m.promise && Date.now() - m.at < CM_FLIGHT_MAX) return m.promise; if (m && m.rows && Date.now() - m.at < CM_MARKET_TTL) return Promise.resolve(m.rows);
  const __sort = key.split('|')[0], __city = key.split('|')[1] || ''; let __pg = null;
  const p = (kind === 'trips' ? mpData.trips.publicPage({ sort: __sort, cityId: __city }).then(function(pg){ __pg = pg; return pg.rows; }) : kind === 'users' ? mpData.communityProfiles.withPublic().then(async function(snap){ const out = []; snap.forEach(function(d){ out.push({ id: d.id, data: mpData.sane.profile(d.data()) }); }); await mpData.sane.names(out.map(function(o){ return { uid: o.id, obj: o.data }; })); /* r118-و */ return out; }) : mpData.cityLists.publicPage({ sort: __sort, cityId: __city }).then(function(pg){ __pg = pg; return pg.rows; })).then(function(rows){ if (cmMarket[kind] && cmMarket[kind].promise === p) cmMarket[kind] = { rows: rows || [], at: Date.now(), key: key, next: (__pg && __pg.next) || null, ordered: !__pg || __pg.ordered !== false }; try{ logTiming('READS · market ' + kind + ' · ' + (rows || []).length + ' docs · 1 query'); }catch(_){} return rows || []; }, function(e){ if (cmMarket[kind] && cmMarket[kind].promise === p) cmMarket[kind] = null; throw e; });
  cmMarket[kind] = { promise: p, at: Date.now(), key: key }; return p; }
function cmPublicListsCached(){ return cmMarketGet('lists'); }
function cmPublicTripsCached(){ return cmMarketGet('trips'); }
function cmMarketAt(kind){ const m = cmMarket[kind]; return (m && m.rows) ? m.at : 0; }
function cmPersonTrips(uid){ /* r109: رحلات شخص العامة — استعلام واحد لكل من يطلبها (صفحة الشخص · صفحة المنتقي · قائمة مدنه) وتبقى للمهلة نفسها */ const m = cmPersonTripsMem[uid]; if (m && m.promise && Date.now() - m.at < CM_FLIGHT_MAX) return m.promise; if (m && m.rows && Date.now() - m.at < CM_MARKET_TTL) return Promise.resolve(m.rows); const p = mpData.trips.publicByOwner(uid).then(function(rows){ if (cmPersonTripsMem[uid] && cmPersonTripsMem[uid].promise === p) cmPersonTripsMem[uid] = { rows: rows || [], at: Date.now() }; return rows || []; }, function(e){ if (cmPersonTripsMem[uid] && cmPersonTripsMem[uid].promise === p) delete cmPersonTripsMem[uid]; throw e; }); cmPersonTripsMem[uid] = { promise: p, at: Date.now() }; return p; }
const cmPersonTripsMem = {};
function cmMarketDrop(){ try{ Object.keys(cmDirMapMem).forEach(function(k){ delete cmDirMapMem[k]; }); }catch(_){} /* r134 (المراجعة المستقلة ٥): مع تجديد السوق والخروج */ cmMarketForget('lists'); cmMarketForget('trips'); cmMarket.users = null; Object.keys(cmCityListsMem).forEach(function(k){ delete cmCityListsMem[k]; }); popularDrop(); Object.keys(cmPersonTripsMem).forEach(function(k){ delete cmPersonTripsMem[k]; }); Object.keys(__cmSummary).forEach(function(k){ delete __cmSummary[k]; }); Object.keys(cmPersonCities).forEach(function(k){ delete cmPersonCities[k]; }); }
/* ═══ r116-أ (ق١١-١١-١٢ «رائج منذ البداية»): «الرائج في المدينة» = أكثر الأماكن حفظًا من القوائم العامة في المدينة، منذ البداية.
   القراءة من باب واحد: استعلام واحد للمدينة (placeMarks.inCity — مساواة على city، ≤ ١٠٠ مستند) يبقى للمهلة CM_MARKET_TTL، ومنه رقم «bookmarked by N» على كل بطاقة مكان للآخرين (لا قراءة لكل مكان).
   بطاقة الرائج بطاقة مكان كاملة: العدّاد يحمل الاسم والرابط فقط، فيُبحث عن الاسم في فهارس القوائم العامة للمدينة (لغيرك)، ثم يُتحقَّق بالرابط من مستند التصنيف نفسه — مكان لا يثبت رابطه في قائمة عامة لا يُعرض (قائمة أُخفيت أو مكان حُذف).
   السقف: MP_POPULAR_READS قراءة مستند لكل مدينة في المهلة، وتُحفظ في ذاكرة المدينة. ═══ */
const MP_POPULAR_MIN = 1;    /* r134 (ق١٢-٢١-٠٩): حساب واحد — عند الإطلاق الحسابات قليلة وبشرط اثنين يبقى الصندوق «Not enough views» في أغلب المدن؛ العدّ كمٌّ لا هوية وصاحب القائمة لا يُعدّ. كانت ٢ (r122 — ق١٢-٠١-٥٢). غير معايَرة: أقلّ عدد حسابات مشاهِدة ليُعدّ المكان «رائجًا» — يُراجَع حين تتوفّر بيانات حقيقية (سجلّ UNCALIBRATED ودَين thresholds في التدقيق §٤٢) */
function mpPopularMin(){ return (typeof window.__mpPopMin === 'number' && window.__mpPopMin > 0) ? window.__mpPopMin : MP_POPULAR_MIN; } /* r134: __mpPopMin باب امتحان (كـ__mpSheetAuto) — محطات الرائج مبنية على عتبة اثنين */
const MP_POPULAR_SHOW = 10;  /* أقصى ما يُعرض في المدينة */
const MP_POPULAR_READS = 12; /* أقصى قراءات التحقق (مستند تصنيف) لمدينة واحدة في المهلة */
const mpPopular = {};        /* cityId → { rows, at, catMem, cards } أو { promise, at, prev } والاستعلام في الطريق */
const mpMarkedN = {};        /* r122 (ق١٢-٠١-٤١): رابط المكان → عدد من فضّلوه (من المدن المحمَّلة) */
const mpSeenN = {};          /* r122 (ق١٢-٠١-٤٧): رابط المكان → عدد الحسابات التي شاهدته (من المدن المحمَّلة ومن عدّي أنا) */
const popularOpen = { cm: true, pl: false }; /* طيّ الصندوق للجلسة: مفتوح في المجتمع · مطويّ في الأماكن (يُحمَّل عند فتحه) */
/* r135 (ق١٢-٢١-١٤ · طلب المالك ٢١ ديسمبر): أماكن قائمة غيري المفتوحة تُرتَّب «By category» (الأقسام كما هي) أو «Most viewed» (سرد واحد بعدد الحسابات المشاهِدة، والتعادل بالتفضيل ثم الاسم — ترتيب «Popular in» نفسه). الأعداد أعداد المكان في المدينة وتُحمَّل أصلًا عند فتح القائمة (popularEnsure) — لا قراءة جديدة. مدينة خارج المعجم لا أعداد لها فلا شريحتين. الاختيار لهذه القائمة وحدها ويعود «By category» مع قائمة أخرى */
let cmListSort = 'cat', cmListSortKey = '';
function cmListSortFor(uid, cityId){ const k = (currentUser ? currentUser.uid : '') + '|' + String(uid || '') + '|' + String(cityId || ''); /* المراجعة المستقلة (٤): المفتاح يحمل حسابي — حساب آخر على الجهاز نفسه يبدأ «By category» */ if (cmListSortKey !== k){ cmListSortKey = k; cmListSort = 'cat'; } return popularCityOk(cityId) ? cmListSort : 'cat'; }
function cmListSortRank(a, b){ const ua = String(a.url || '').slice(0, 400), ub = String(b.url || '').slice(0, 400); return ((mpSeenN[ub] || 0) - (mpSeenN[ua] || 0)) || ((mpMarkedN[ub] || 0) - (mpMarkedN[ua] || 0)) || String(a.name || '').localeCompare(String(b.name || '')); }
function cmListSortHtml(cur){ const c = function(v, label){ return '<button type="button" class="chip sm' + (cur === v ? ' on' : '') + '" onclick="cmSetListSort(\'' + v + '\')"' + (cur === v ? ' aria-pressed="true"' : '') + '>' + label + '</button>'; }; return '<div class="chiprow cm-lsort">' + c('cat', 'By category') + c('views', 'Most viewed') + '</div>'; }
function cmSetListSort(v){ v = v === 'views' ? 'views' : 'cat'; if (cmListSort === v) return false; cmListSort = v; const city = communityViewingCityId; renderCommunityModal(); if (v === 'views') cmListSortLoad(city); return true; }
let cmListSortWait = ''; /* المراجعة المستقلة (٣): الأعداد تُطلب من الرسم نفسه أيضًا — قائمة أُعيد فتحها على «Most viewed» بعد تجديد السوق أو انقضاء مدة الأعداد كانت تُرسم بترتيب قديم وأرقام جديدة. طلب واحد لكل قائمة، وتعذُّر القراءة لا يعيد الرسم (فلا دوران) */
function cmListSortLoad(city){ if (!popularCityOk(city) || (mpPopular[city] && mpPopular[city].rows)) return false; const key = cmListSortKey; if (cmListSortWait === key) return false; cmListSortWait = key;
  popularCounts(city).then(function(){ if (cmListSortWait === key) cmListSortWait = ''; if (cmListSort === 'views' && cmListSortKey === key && communityViewingCityId === city && communityUserLayer === city) renderCommunityModal(); }).catch(function(e){ if (cmListSortWait === key) cmListSortWait = ''; mpSwallow(e, 'list sort counts'); }); return true; } /* الأعداد لم تصل بعد: يُرسم بالاسم ثم يُعاد حين تصل — على القائمة نفسها فقط */
function popularCityOk(id){ return /^(\d{3,9}|i_[a-z0-9_]{2,30})$/.test(String(id || '')); } /* مدينة المعجم أو الجزيرة — المدينة الخاصة بصاحبها لا رائج لها */
function popularDrop(){ Object.keys(mpPopular).forEach(function(k){ delete mpPopular[k]; }); Object.keys(mpMarkedN).forEach(function(k){ delete mpMarkedN[k]; }); Object.keys(mpSeenN).forEach(function(k){ delete mpSeenN[k]; }); [mpViewsN, mpViewsCity].forEach(function(o){ Object.keys(o).forEach(function(k){ delete o[k]; }); }); }
function popularCounts(cityId){ if (!popularCityOk(cityId)) return Promise.resolve([]); placeViewsLoad(cityId); /* r120: مشاهدات أماكن المدينة باستعلامها — مرة في الجلسة */ const m = mpPopular[cityId];
  if (m && m.promise && Date.now() - m.at < CM_FLIGHT_MAX) return m.promise; if (m && m.rows && Date.now() - m.at < CM_MARKET_TTL) return Promise.resolve(m.rows);
  const prev = (m && m.rows) || (m && m.prev) || [];
  const popOrder = function(a, b){ return (b.count - a.count) || ((mpMarkedN[b.url] || 0) - (mpMarkedN[a.url] || 0)) || a.name.localeCompare(b.name); }; /* r122 (ق١٢-٠١-٤٧): بعدد الحسابات المشاهِدة · التعادل يحسمه التفضيل ثم الاسم */
  const p = Promise.all([mpData.seen.inCity(cityId), mpData.placeMarks.inCity(cityId).catch(function(e){ mpSwallow(e, 'popular marks'); return []; })]).then(function(got){ const rows = got[0] || [], marks = got[1] || []; if (!mpPopular[cityId] || mpPopular[cityId].promise !== p) return rows;
    prev.forEach(function(r){ delete mpSeenN[r.url]; }); ((mpPopular[cityId] && mpPopular[cityId].prevMarks) || []).forEach(function(u){ delete mpMarkedN[u]; }); rows.forEach(function(r){ mpSeenN[r.url] = r.count; }); marks.forEach(function(r){ mpMarkedN[r.url] = r.count; }); rows.sort(popOrder);
    mpPopular[cityId] = { rows: rows, marks: marks.map(function(r){ return r.url; }), at: Date.now(), catMem: {} };
    try{ logTiming('READS · popular ' + cityId + ' · ' + rows.length + ' viewed · ' + marks.length + ' bookmarked · 2 queries'); }catch(_){} placeViewsPaint(); return rows;
  }, function(e){ if (mpPopular[cityId] && mpPopular[cityId].promise === p) delete mpPopular[cityId]; throw e; });
  mpPopular[cityId] = { promise: p, at: Date.now(), prev: prev, prevMarks: (m && m.marks) || (m && m.prevMarks) || [] }; return p; }
function popularEnsure(cityId){ /* لأي شاشة تعرض بطاقات أماكن الآخرين في مدينة: يحمّل الأعداد مرة ويلوّن الشرائح حين تصل — لا يحبس الرسم ولا يُسقطه إن تعذّر */ try{ popularCounts(cityId).catch(function(e){ mpSwallow(e, 'popular counts'); }); }catch(_){} }
/* r120 (ق١١-١٤-٠٧ · ٠٨ · ٠٩ · قواعد v3.18 ٤): «views» المكان بجوار «saved by» — لكل مكان حُفظ أم لم يُحفظ. مستنداته بالبصمة وحدها، فالرابط يُبصَم مرة (mpUrlHex) ليُقرأ رقمه */
const mpViewsN = {};          /* بصمة رابط المكان → مشاهداته (من المدن المحمَّلة ومن تفاعلي) */
const mpUrlHex = {};          /* رابط المكان → بصمته */
const mpViewsCity = {};       /* مدينة حُمّلت مشاهداتها في هذه الجلسة */
function sbRowText(u){ const a = mpSeenN[u] || 0, n = mpMarkedN[u] || 0, v = mpViewsN[mpUrlHex[u]] || 0; /* r122 (ق١٢-٠١-٥٠ · ٥٢ · ٥٣): الرقمان معًا — «Viewed by 12 accounts · 34 times» ثم التفضيل */ const times = v + (v === 1 ? ' time' : ' times'); return [a ? 'Viewed by ' + a + (a === 1 ? ' account' : ' accounts') + (v ? ' · ' + times : '') : (v ? 'Viewed ' + times : ''), n ? 'bookmarked by ' + n : ''].filter(Boolean).join(' · '); }
function placeViewsLoad(cityId){ if (!currentUser || !popularCityOk(cityId) || mpViewsCity[cityId]) return; mpViewsCity[cityId] = Date.now(); mpData.placeViews.byCity(cityId).then(function(m){ Object.keys(m).forEach(function(h){ mpViewsN[h] = m[h]; }); try{ logTiming('READS · place views ' + cityId + ' · ' + Object.keys(m).length + ' docs · 1 query'); }catch(_){} placeViewsPaint(); }).catch(function(e){ delete mpViewsCity[cityId]; mpSwallow(e, 'place views'); }); }
function placeViewsPaint(){ const urls = Array.prototype.map.call(document.querySelectorAll('.pc-sbrow[data-sburl]'), function(el){ return el.getAttribute('data-sburl'); }).filter(function(u){ return u && !mpUrlHex[u]; }); return Promise.all(urls.map(function(u){ return mpTrack.sha16(u).then(function(h){ if (h) mpUrlHex[u] = h; }); })).then(function(){ popularPaint(); }).catch(function(){}); }
function mpPlaceView(url, cityId, listId, name, o){ /* r155 (ق١٢-٣١-٠١ · ٢٢): نقطة «فتح المكان» الواحدة — أول تفاعل مع مكان غيري (بسط بطاقته · رابط خريطته من البطاقة أو الفقاعة · فقاعة دبوسه · محطة رحلة لغيري · إضافته إلى رحلة أو إلى المنشئ · إضافته للمفضلة)، مرة لكل مكان في كل دخول (mpScopeN). تكتب معًا: حدث التطبيق place_open · رقم صاحبه place_open ومدينة أسبوعه · مشاهدة المكان وسجلها. o = { cat, trip, tcity, noView } */ /* أول تفاعل مع مكان غيري في الجلسة (بسط بطاقته · فتحه في الخرائط · إضافته إلى رحلة) = مشاهدة واحدة · r120 (ق١١-١٤-١٢): ومن قائمة بعينها — مشاهدة لذلك المكان في تلك القائمة هذا الأسبوع (مرة في الجلسة لكل قائمة) */ try{ if (!currentUser || currentUserSuspended || !url) return; const u = String(url).slice(0, 400); o = o || {};
    if (listId && !o.noView) mpTrack.sha16(String(url)).then(function(h){ if (h) mpPlaceViewerMark(String(listId), h); }).catch(function(e){ mpSwallow(e, 'place viewer'); }); /* البصمة كبصمة stats_places وقارئ شاشة الأثر: الرابط كاملًا */
    if (!mpViewOnce('place', mpScopeN + '|' + u)) return;
    mpTrack.hit('place_open', { cat: o.cat || undefined, city: cityId || undefined }); /* حدث التطبيق */
    if (o.trip){ if (typeof mpTripPlaceOpen === 'function') mpTripPlaceOpen(o.trip, o.tcity || cityId || ''); } /* محطة رحلة لغيري: لصاحبها، ومدينته حين له قائمة عامة لها */
    else if (listId){ const own = String(listId).split('_')[0]; if (own && own !== currentUser.uid){ mpTrack.statsCurator(own, 'place_open'); mpTrack.statsCityWeek(String(listId)); } } /* لصاحب القائمة ومدينة أسبوعه */
    if (o.noView) return; /* رابط بلا علامة المشاهدة: يُعدّ فتحًا ولا يُكتب له سجل مشاهدة */
    if (popularCityOk(cityId)) mpSeenPlace(u, cityId, name); /* r122: وحسابي يُعدّ على المكان مرة (كل حساب مرة — قواعد v3.20 ١) في مدينة من المعجم — من أي مصدر لغيري: قائمة عامة · مشارَكة بالاسم · محطة رحلة (ق١٢-٠١-٥٨: المشاركة الخاصة تخصّ الاختيار لا المكان؛ العدّاد لا يحمل صاحب القائمة ولا من شاهد) */
    mpTrack.sha16(u).then(function(h){ if (!h) return; mpUrlHex[u] = h; return mpData.placeViews.add(h, cityId).then(function(ok){ if (ok){ mpViewsN[h] = (mpViewsN[h] || 0) + 1; popularPaint(); } }); }).catch(function(e){ mpSwallow(e, 'place view'); }); }catch(_){} }
function placeStatRowHtml(url){ if (!url) return ''; const u = String(url).slice(0, 400), t = sbRowText(u); return '<div class="pc-fromrow pc-sbrow" data-sburl="' + attrVal(u) + '"' + (t ? '' : ' style="display:none;"') + '><span class="pc-chip pc-markedby" title="Accounts that viewed this place · times it was viewed · people who bookmarked it">' + t + '</span></div>'; }
function popularPaint(){ try{ document.querySelectorAll('.pc-sbrow[data-sburl]').forEach(function(el){ const t = sbRowText(el.getAttribute('data-sburl')); el.style.display = t ? '' : 'none'; const c = el.querySelector('.pc-markedby'); if (c) c.textContent = t; }); }catch(_){} }
function popularResort(url){ Object.keys(mpPopular).forEach(function(k){ const x = mpPopular[k]; if (!x || !x.rows || !x.rows.some(function(q){ return q.url === url; })) return; x.rows = x.rows.filter(function(q){ return q.count > 0; }).sort(function(a, b){ return (b.count - a.count) || ((mpMarkedN[b.url] || 0) - (mpMarkedN[a.url] || 0)) || a.name.localeCompare(b.name); }); delete x.cards; }); }
function popularBump(url, delta, cityId, name){ /* r122: بعد تفضيلي أو سحبه — الرقم المعروف يتحرّك في مكانه بلا قراءة، والترتيب (التعادل بالتفضيل) يُعاد من الذاكرة · مكان غير معروف في مدينة محمَّلة ⇒ تُنسى ذاكرة المدينة لتُقرأ الحقيقة عند الرسم التالي (العدّاد قد يكون أقدم بلا مدينة) */
  const m = mpPopular[cityId]; const loaded = !!(m && m.rows);
  if (url in mpMarkedN){ const n = Math.max(0, mpMarkedN[url] + delta); if (n) mpMarkedN[url] = n; else delete mpMarkedN[url]; popularResort(url); }
  else if (loaded && delta > 0) delete mpPopular[cityId];
  popularPaint(); }
function popularSeenBump(url, cityId, created){ /* r122: حسابي عُدّ مشاهدًا لهذا المكان الآن — الرقم المعروف يتحرّك في مكانه بلا قراءة · عدّاد أنشأتُه أنا: واحد يقينًا · مكان غير معروف بعدّاد قائم: لا رقم يُكتب ولا قراءة تُطلب (عدّاده قد يكون أقدم في مدينة أخرى أو خارج سقف الاستعلام) — يظهر عند تجديد المدينة التالي */
  if (url in mpSeenN) mpSeenN[url] += 1; else if (created) mpSeenN[url] = 1; else return;
  Object.keys(mpPopular).forEach(function(k){ const x = mpPopular[k]; const r = x && x.rows && x.rows.find(function(q){ return q.url === url; }); if (r) r.count = mpSeenN[url]; });
  popularResort(url); popularPaint(); }
async function popularResolve(cityId){ /* → [{ p, owner:{uid,nickname}, catId, n }] مرتَّبة بالعدد — بطاقات تثبت في قائمة عامة لغيري */
  await popularCounts(cityId); const m = mpPopular[cityId]; if (!m || !m.rows) return []; if (m.cards) return m.cards; if (m.resolving) return m.resolving;
  const run = (async function(){ try{
    const cands = m.rows.filter(function(c){ return c.count >= mpPopularMin(); }); if (!cands.length) return (m.cards = []);
    const me = currentUser && currentUser.uid; const norm = function(x){ return String(x || '').trim().toLowerCase(); };
    const lists = (await cmCityLists(cityId)).filter(function(r){ return r && r.cityId === cityId && (r.ownerId || (r.id || '').split('_')[0]) !== me; }) /* r122 (ج٨): قوائم المدينة العامة نفسها — كانت أول مئة قائمة في التطبيق */.sort(function(a, b){ return (b.bookmarkCount || 0) - (a.bookmarkCount || 0); });
    const out = []; const failed = {}; let reads = Object.keys(m.catMem).length;
    for (const c of cands){ if (out.length >= MP_POPULAR_SHOW) break; const nm = norm(c.name); let hit = null;
      for (const r of lists){ if (hit) break; const owner = r.ownerId || (r.id || '').split('_')[0];
        for (const k of Object.keys(r.categories || {})){ const ps = ((r.categories[k] || {}).places || []); if (!ps.some(function(q){ return q && norm(q.name) === nm; })) continue;
          let real = null;
          if (!r._indexOnly) real = ps.find(function(q){ return q && String(q.url || '').slice(0, 400) === c.url; }) || null; /* قائمة موروثة غير مقسَّمة: أماكنها كاملة في الأم */
          else { const key = owner + '_' + k; if (failed[key]) continue; if (!(key in m.catMem)){ if (reads >= MP_POPULAR_READS) continue; reads++; try{ m.catMem[key] = await mpData.cityLists.catDoc(owner, cityId, k); }catch(e){ failed[key] = true; mpSwallow(e, 'popular cat'); } } /* r116 (المراجعة ٨): قراءة تعذّرت لا تُحفظ «غيابًا» للمهلة — تُعاد في الرسم التالي */
            const doc = m.catMem[key]; real = (doc && (doc.places || []).find(function(q){ return q && String(q.url || '').slice(0, 400) === c.url; })) || null; }
          if (real){ hit = { p: real, owner: { uid: owner, nickname: r.nickname || 'user' }, catId: k, n: c.count }; break; } } }
      if (hit) out.push(hit); }
    try{ logTiming('READS · popular ' + cityId + ' · verify · ' + reads + ' cat docs · ' + out.length + ' of ' + cands.length + ' shown'); }catch(_){}
    if (Object.keys(failed).length) return out; /* نتيجة ناقصة لا تُحفظ */ return (m.cards = out);
  } finally { delete m.resolving; } })();
  m.resolving = run; return run; }
function popularCardsHtml(surface, cityId, cityName, cards){ const shown = (surface === 'cm') ? cards.filter(function(c){ return cmCatFilterHit(c.catId); }) : cards;
  if (!shown.length) return '<div class="mp-empty mini">' + (cards.length ? 'No popular places in this category' : 'Not enough views in this city yet') + '</div>'; /* تصفية التصنيف أخفت الرائج كله ≠ مدينة بلا رائج */
  const cityObj = { id: cityId, name: cityName };
  return '<div class="dim popsub">Places most accounts viewed in public lists here</div>' + shown.map(function(c){ return othersPlaceRowHtml(c.p, c.owner, cityObj, c.catId, cityId, null, { onMap: "popularOnMap('" + attrStr(cityId) + "', '" + attrStr(c.p.id || c.p.url) + "')", extraLines: '<div class="pc-lab">From the list of</div><div class="pc-val" dir="auto">' + escapeHtml(c.owner.nickname) + '</div><div class="pc-lab">Category</div><div class="pc-val" dir="auto">' + escapeHtml(catLabelOf(c.catId)) + '</div>' }); }).join(''); }
function popularBoxWith(surface, cityId, cityName, body, n){ const open = !!popularOpen[surface];
  return '<div class="pgroup popbox' + (open ? '' : ' closed') + '" data-pop="' + surface + '" data-city="' + attrVal(cityId) + '" data-cname="' + attrVal(cityName) + '"><div class="pg-head"><span class="pg-title" onclick="popularToggle(\'' + surface + '\')" style="cursor:pointer;" title="' + (open ? 'Fold' : 'Show the most viewed places here') + '"><span class="pg-arrow">' + (open ? '▾' : '▸') + '</span> Popular in ' + mpU(cityName) + ((open && typeof n === 'number' && n > 0) ? ' <span class="pg-n">· ' + n + ' place' + (n === 1 ? '' : 's') + '</span>' : '') + '</span></div>' + (open ? '<div class="popbody">' + body + '</div>' : '') + '</div>'; }
function popularBoxHtml(surface, cityId, cityName){ /* متزامنة: من الذاكرة إن حضرت، وإلا «Loading…» ويُملأ بعد الرسم */
  if (!popularCityOk(cityId)) return ''; cityName = cityName || cityId; const m = mpPopular[cityId]; const ready = !!(m && m.rows && m.cards && Date.now() - m.at < CM_MARKET_TTL);
  if (!popularOpen[surface]) return popularBoxWith(surface, cityId, cityName, '', null);
  if (ready) return popularBoxWith(surface, cityId, cityName, popularCardsHtml(surface, cityId, cityName, m.cards), m.cards.length);
  setTimeout(function(){ popularFill(surface); }, 0); return popularBoxWith(surface, cityId, cityName, '<div class="mp-empty mini">Loading…</div>', null); }
async function popularFill(surface){ const sel = '.popbox[data-pop="' + surface + '"]'; const box = document.querySelector(sel); if (!box || box.classList.contains('closed')) return;
  const cityId = box.getAttribute('data-city'), cityName = box.getAttribute('data-cname'); let cards = null; try{ cards = await popularResolve(cityId); }catch(e){ mpSwallow(e, 'popular'); }
  const now = document.querySelector(sel); if (!now || now.getAttribute('data-city') !== cityId || !popularOpen[surface]) return; /* الشاشة تبدّلت أثناء القراءة */
  now.outerHTML = cards ? popularBoxWith(surface, cityId, cityName, popularCardsHtml(surface, cityId, cityName, cards), cards.length) : popularBoxWith(surface, cityId, cityName, '<div class="mp-empty mini">Could not load</div><button type="button" class="dash-door" onclick="popularRetry(\'' + surface + '\')"><span>↻ Retry</span><span></span></button>', null); }
function popularRetry(surface){ const box = document.querySelector('.popbox[data-pop="' + surface + '"]'); if (!box) return; const b = box.querySelector('.popbody'); if (b) b.innerHTML = '<div class="mp-empty mini">Loading…</div>'; popularFill(surface); }
function popularToggle(surface){ popularOpen[surface] = !popularOpen[surface]; const box = document.querySelector('.popbox[data-pop="' + surface + '"]'); if (!box) return; box.outerHTML = popularBoxHtml(surface, box.getAttribute('data-city'), box.getAttribute('data-cname')); }
function popularOnMap(cityId, focusId){ const m = mpPopular[cityId]; const cards = (m && m.cards) || []; const box = document.querySelector('.popbox[data-city="' + cssVal(cityId) + '"]'); const catOf = new Map(); cards.forEach(function(c){ catOf.set(c.p, c.catId); }); const srcOf = new Map(); cards.forEach(function(c){ if (currentUser && c.owner && c.owner.uid && c.owner.uid !== currentUser.uid) srcOf.set(c.p, { cityId: cityId, catId: c.catId, list: c.owner.uid + '_' + cityId }); }); /* r122 (ق١٢-٠١-٦٨): فقاعة الدبوس تعدّ كبطاقته */ openContextMap(cards.map(function(c){ return c.p; }), 'Popular in ' + mpUt((box && box.getAttribute('data-cname')) || cityId), focusId, catOf, srcOf); }
/* ═══ r109-ب (ق١١-١٠-٠٥ · البند ٦ «قراءة تحقق»): ما في ذاكرة الجلسة يُعرض بعد قراءة واحدة تتحقق أنه ما زال مفتوحًا لهذا الحساب — صاحبه أخفاه أو أُوقف حسابه؟ يختفي الآن لا بعد عشر دقائق. نقطة الفتح واحدة لكل نوع: openCommunityTrip · openSharedTripDetail · openCommunityCityList. فشل الشبكة يُغلق ولا يعرض (لا نعرف)، ويُعاد عند الفتح التالي. ═══ */
function cmOpenMark(cityId, o){ /* نقطة فتح مدينة شخص آخر (openCommunityCityList · curBrowse): محتواها في الذاكرة؟ تُعلَّم للتحقق. o.fresh: رُكّبت للتوّ بقراءة تمرّ بالقواعد · o.memory: محتواها آتٍ من ذاكرة صفحة المنتقي ولو لم تكتمل في هذه الطبقة بعد */ o = o || {}; const c = (viewingUserCities || []).find(function(x){ return x.id === cityId; }); if (!c || !viewingUserUid || (currentUser && viewingUserUid === currentUser.uid)) return; if (o.fresh || c._fresh){ c._fresh = false; return; } if ((c._full || o.memory || (c._src && c._src._full)) && !c._loading){ c._composed = c._full === true; /* المراجعة: مكتملة في هذه الطبقة؟ بعد التحقق تُعرض كما هي؛ وإلا تُركَّب بعده (كانت تُعلَّم مكتملة بلا تركيب فتظهر فارغة) */ c._full = false; c._recheck = true; } }
function cmStillOpen(d){ const me = currentUser ? currentUser.uid : null; if (d && typeof isOwner !== 'undefined' && isOwner === true) return true; /* المراجعة: مالك التطبيق يراجع المحتوى المبلَّغ عنه والمحتجز قبل رفع الإيقاف — القواعد تسمح له */ return !!d && d.suspended !== true && ((!!me && d.ownerId === me) || d.public === true || (!!me && Array.isArray(d.sharedWith) && d.sharedWith.indexOf(me) >= 0)); }
async function cmVerifyTrip(tripId){ /* { ok, trip } · { gone } · { err } */
  try{ const d = await mpData.trips.getDoc(tripId); if (d && d.exists){ const t = mpData.sane.trip(Object.assign({ id: d.id }, d.data())); /* r118-و */ if (cmStillOpen(t)){ try{ logTiming('READS · check · trip ' + tripId + ' · still open'); }catch(_){} return { ok: true, trip: t }; } } try{ logTiming('READS · check · trip ' + tripId + ' · gone'); }catch(_){} return { gone: true }; }
  catch(e){ if (e && e.code === 'permission-denied'){ try{ logTiming('READS · check · trip ' + tripId + ' · gone (denied)'); }catch(_){} return { gone: true }; } mpSwallow(e, 'check-trip'); return { err: e }; } }
function cmTripGone(tripId, ownerId){ const out = function(t){ return t.id !== tripId; }; communityUserTrips = (communityUserTrips || []).filter(out); communityUserDayPlans = (communityUserDayPlans || []).filter(out); if (typeof sharedTrips !== 'undefined' && Array.isArray(sharedTrips)) sharedTrips = sharedTrips.filter(out); delete cmCache.trips[tripId]; try{ delete resolvedTripCache['community_' + tripId]; delete resolvedTripCache[tripId]; }catch(_){} cmWrote('trips', tripId, true, ownerId || null); }
function cmCityGone(uid, c, why){ /* why: 'gone' أو خطأ الشبكة */
  if (why === 'gone'){ viewingUserCities = (viewingUserCities || []).filter(function(x){ return x !== c; }); delete cmCache.lists[uid + '_' + c.id]; cmWrote('lists', uid + '_' + c.id, true, uid); showToast('This list is no longer available'); }
  else mpErrToast('Could not open this list', why);
  if (viewingUserUid === uid && communityUserLayer === c.id){ communityViewingCityId = null; cmLayerBack(); } }
function cmWrote(kind, id, pub, ownerUid, delta){
  if (pub === 'count'){ /* r122 (المراجعة المستقلة ٦): تفضيل قائمة أو حفظ رحلة حرّك عدّاد صف واحد — يتحرّك في صفّه (بما عُدّ فعلًا: +١ · −١ · ٠) وصفحات السوق المحمَّلة تبقى؛ كان الباب يُسقط الذاكرة فتعود الصفحة الأولى وحدها وتختفي بطاقة من صفحة لاحقة. ذاكرة صاحبها تُسقط كما كانت، واستعلام في الطريق لا يُحفظ (قد يكون قرأ قبل الكتابة) */
    const fld = kind === 'trips' ? 'saveCount' : 'bookmarkCount', bump = function(m){ if (m && m.rows) m.rows.forEach(function(r){ if (r && r.id === id) r[fld] = Math.max(0, (Number(r[fld]) || 0) + (Number(delta) || 0)); }); };
    if (kind !== 'trips' && kind !== 'lists') return; if (cmMarket[kind] && cmMarket[kind].promise) cmMarket[kind] = null; bump(cmMarket[kind]); Object.keys(cmMarketStash[kind] || {}).forEach(function(k){ bump(cmMarketStash[kind][k]); });
    if (kind === 'trips') Object.keys(cmPersonTripsMem).forEach(function(k){ const pm = cmPersonTripsMem[k]; if (pm && (pm.promise || (pm.rows || []).some(function(r){ return r && r.id === id; }))) delete cmPersonTripsMem[k]; });
    else { const o = ownerUid || String(id || '').split('_')[0]; if (o && cmPersonCities[o]) delete cmPersonCities[o]; }
    return; }
  /* r109 (المراجعة · مانع): باب واحد — طبقة البيانات تنادي بعد كل كتابة ناجحة على ما يعرضه السوق (MP_MARKET_WRITES: حفظ · حذف · عام/خاص · تمييز · حفظ رحلة · نسخ · ملف المجتمع · إيقاف). تُسقط الذاكرة حين يكون المكتوب عامًّا الآن، أو كان بين الصفوف المحفوظة (كان عامًّا عند القراءة)، أو كان استعلام في الطريق — والرسم التالي يقرأ من الخادم. المشاهدات خارج الباب قصدًا (عدّادها يلحق مع القراءة التالية). */
  const hit = function(m){ return !!(m && (m.promise || (m.rows || []).some(function(r){ return r && r.id === id; }))); };
  if (kind === 'trips'){ if (pub || hit(cmMarket.trips) || Object.keys(cmMarketStash.trips).some(function(k){ return hit(cmMarketStash.trips[k]); })){ cmMarketForget('trips'); delete __cmSummary.trips; } Object.keys(cmPersonTripsMem).forEach(function(k){ if ((pub && k === ownerUid) || hit(cmPersonTripsMem[k])) delete cmPersonTripsMem[k]; }); }
  else if (kind === 'lists'){ if (pub || hit(cmMarket.lists) || Object.keys(cmMarketStash.lists).some(function(k){ return hit(cmMarketStash.lists[k]); })){ cmMarketForget('lists'); delete __cmSummary.places; } Object.keys(cmCityListsMem).forEach(function(k){ delete cmCityListsMem[k]; }); /* r122: قوائم المدن المحفوظة تُعاد بعد أي كتابة قائمة */ const o = ownerUid || String(id || '').split('_')[0]; if (o && cmPersonCities[o]) delete cmPersonCities[o]; }
  else if (kind === 'users') cmMarket.users = null;
  else cmMarketDrop(); }
function cmMarketFresh(){ const now = Date.now(); ['lists', 'trips', 'users'].forEach(function(k){ const m = cmMarket[k]; if (m && m.rows && now - m.at >= CM_MARKET_TTL){ if (k === 'users') cmMarket[k] = null; else cmMarketForget(k); if (k !== 'users') delete __cmSummary[k === 'lists' ? 'places' : 'trips']; } }); } /* دخول التبويب: يُجدَّد ما تجاوز المهلة وحده (كان كل دخول يقرأ السوق كله) */
let cmRefreshBusy = false;
async function cmMarketRefresh(){ if (cmRefreshBusy) return; cmRefreshBusy = true; /* ضغطتان = قراءة واحدة */ const __free = setTimeout(function(){ cmRefreshBusy = false; }, CM_FLIGHT_MAX); /* قراءة معلّقة لا تُميت الزر (المراجعة الثانية) */ try{ cmMarketDrop(); try{ logTiming('READS · market · refreshed by hand'); }catch(_){} try{ await loadCommunityLists(); }catch(_){} renderCommunityModal(); if (document.getElementById('cmMarket') && !communityMarkedOnly){ try{ await cmMarketGet(communityTab === 'trips' ? 'trips' : 'lists'); }catch(_){} } /* الانشغال يدوم حتى تصل الصفوف (الاستعلام نفسه الذي بدأه الرسم) */ } finally { clearTimeout(__free); cmRefreshBusy = false; } } /* ↻: القوائم وملفات أصحابها معًا */
function cmFreshPaint(){ const el = document.getElementById('cmFresh'); if (!el) return; const a = cmMarketAgeLabel(); el.innerHTML = a ? ' · <span class="dim">read ' + a + '</span> <button type="button" class="chip sm" onclick="cmMarketRefresh()" title="Read the market again now" aria-label="Refresh">↻</button>' : ''; }
function cmMarketAgeLabel(){ const at = cmMarketAt(communityTab === 'trips' ? 'trips' : 'lists'); if (!at) return ''; const min = Math.floor((Date.now() - at) / 60000); return min < 1 ? 'just now' : min + ' min ago'; }
function cmForgetSession(){ cmMarketDrop(); }

// ═══ ر٧٢-أ-١ (إعادة البناء من المسودة البصرية v2 — ١٦ سبتمبر): شبكة المنتقين · صفحة المنتقي · الشرائح الست · شاشة المدينة · حالة «أنا» — على القواعد الحية بلا نشرة
let curators = null, curFilterCity = '', curNameQ = '', curCityOpen = false, curShown = 30, curSort = 'updated'; // ر٧٢-أ-١و/ح: الترتيب (updated · views · following) — الافتراضي الأحدث تحديثًا
let curPage = null, curChip = null, curCity = null, curSearchQ = '', curArchiveOf = null, curCitiesOpen = false, curCitiesAuto = false;
const curData = {}; // uid → { cities:[{id,name,count,categories}], trips:[...], loaded }
const CUR_BADGE = 'Curator'; // نص الشارة (قرار المالك) — بالعربية «منتقٍ» حيث تُعرض
function curName(u){ return u.nickname || 'Curator'; } // r72q-1 (قرار المالك): الاسم من الحساب دائمًا — displayName أُلغي (يبقى بالقواعد بلا استعمال) والشعار حقل مستقل tagline
function curMark(on){ return on ? '<span class="curmk">' + curMedal(20) + '</span>' : ''; } /* r120 (ق١١-٢٥-٠٢): علامة المنتقي قبل اسمه — حلّت محل دائرة الحرفين بإطارها الزعفراني */
function curKnown(uid){ return !!uid && (curators || []).some(function(c){ return c.uid === uid; }); } /* بلا قراءة: من قائمة المنتقين إن كانت في الذاكرة — وإلا فلا علامة */
function curUpdatedAt(u){ const t = u.updatedAt; if (!t) return 0; if (typeof t === 'number') return t; if (t && typeof t.toMillis === 'function') return t.toMillis(); const d = Date.parse(t); return isNaN(d) ? 0 : d; }
function curAgo(u){ const t = curUpdatedAt(u); if (!t) return 'updated —'; const d = Math.max(0, Math.round((Date.now() - t) / 86400000)); return d === 0 ? 'updated today' : 'updated ' + d + 'd ago'; }
function curFollowers(u){ return (u.showFollowerCount !== false && typeof u.followerCount === 'number') ? u.followerCount : null; }
function curIsMe(u){ return !!(currentUser && u && u.uid === currentUser.uid); }
function curIsFollowing(uid){ const f = (userListData && Array.isArray(userListData.following)) ? userListData.following : []; return f.indexOf(uid) >= 0; }
function curSorted(){ // ر٧٢-أ-١و/ح (قرار المالك): مرشِّحات النشاط — الأحدث تحديثًا · الأكثر مشاهدة · المتابَعون؛ لا ترتيب بعدد المتابعين أبدًا؛ «You» أولًا
  let rows = (curators || []).slice();
  if (curSort === 'following') rows = rows.filter(function(u){ return curIsFollowing(u.uid); });
  const you = function(u){ return curIsMe(u) ? -1 : 0; };
  rows.sort(function(a, b){ const y = you(a) - you(b); if (y) return y;
    const t = curUpdatedAt(b) - curUpdatedAt(a); if (t) return t;
    return curName(a).localeCompare(curName(b)); });
  return rows;
}
function curSortLabel(){ return { updated: 'recently updated', following: 'following' }[curSort] || ''; }
async function curLoadContent(uid){ // مدنه وأماكنه ورحلاته العامة — المصدر الصحيح: مستندات قوائمه العامة نفسها (اسم المدينة وأماكنها)
  if (curData[uid] && curData[uid].loaded) return curData[uid];
  const u = (curators || []).find(function(x){ return x.uid === uid; }) || {}; const out = { cities: [], trips: [], loaded: false };
  try{
    let docs = []; let qErr = null;
    try{ docs = await mpData.cityLists.publicByOwner(uid); }catch(e){ qErr = (e && (e.code || e.message)) || 'query failed'; } /* خ-٦: الفهرس وحده (الأم) — المدينة تُركَّب كاملة عند فتحها (curEnsureCity) */
    const ids0 = Array.isArray(u.publicCityIds) ? u.publicCityIds : []; const have = {}; docs.forEach(function(d){ if (d && d.cityId) have[d.cityId] = true; });
    const extra = await Promise.all(ids0.filter(function(c){ return !have[c]; }).map(function(cid){ return mpData.cityLists.getIndex(uid, cid).catch(function(){ return null; }); })); // ر٧٢-أ-١و: المسار المثبَت بالمجتمع (مستندات الملف العام) يُضم إلى الاستعلام — لا تفاوت بين الواجهتين
    docs = docs.concat(extra.filter(Boolean)); const ids = docs.map(function(d){ return d.cityId; });
    logTiming('[CUR] content ' + uid.slice(0, 6) + ': query=' + (qErr ? 'ERR ' + qErr : (docs.length - extra.filter(Boolean).length)) + ' profile=' + ids0.length + ' union=' + docs.length);
    docs.forEach(function(d, i){ if (!d || d.public !== true) return; const cats = (d.categories && typeof d.categories === 'object') ? d.categories : {}; const n = Object.keys(cats).reduce(function(a, k){ return a + ((cats[k] && cats[k].places) || []).filter(function(p){ return p && (p.name || p.url); }).length; }, 0); if (!n) return; /* ر٧٢-أ-١د: مدينة بلا أماكن لا تُعرض */ out.cities.push({ id: d.cityId || ids[i], name: d.cityName || (allCities().find(function(c){ return c.id === (d.cityId || ids[i]); }) || {}).name || ids[i], count: n, categories: cats, _full: d._indexOnly !== true, _row: d }); }); /* r105-ب: صف الفهرس يُحفظ ليُركَّب منه بلا قراءة الأم ثانية */
    out.evCities = []; out._mine = !!(currentUser && currentUser.uid === uid); /* قبل قراءة الفعاليات: فشلها لا يحجب عن صاحب الصفحة مدنه */ try{ const __ev = await mpData.events.allOf(uid); __ev.forEach(function(x){ curEvCache[uid + '__' + x.cityId] = x.events; }); curEvAll[uid] = true; curData[uid] = out; __ev.forEach(function(x){ curEvCitySync(uid, x.cityId); }); }catch(e){ mpSwallow(e, 'events read'); } /* r126 (ق١٢-١٧-١٤ ٢): فعالياته في كل مدنه باستعلام واحد — ومدينة فيها فعاليات وليست بين قوائمه العامة تظهر بفعالياتها وحدها */
    try{ const __all = await cmPersonTrips(uid); out.trips = __all.filter(function(t){ return !(t && t.dayPlan); }); out.dayPlans = __all.filter(function(t){ return t && t.dayPlan; }); }catch(e){ out.trips = []; out.dayPlans = []; } /* r103: خطط اليوم جانبًا لشرائح مدنه */
  }catch(e){ mpSwallow(e, 'curator content'); }
  out.loaded = true; curData[uid] = out; return out;
}
function curPrimeLayerFromCurator(uid){ /* ر٧٣-أب (٢): طبقة المستخدم بالمجتمع من بيانات صفحة المنتقي المحمَّلة (لا قراءة جديدة) */ const d = curData[uid]; if (!d || !d.loaded) return false; const u = (curators || []).find(function(x){ return x.uid === uid; }) || (communityUsers || []).find(function(x){ return x.uid === uid; }); if (!u) return false;
  viewingUserUid = uid; viewingUserData = Object.assign({ publicCityIds: d.cities.map(function(c){ return c.id; }) }, u); viewingUserCities = d.cities.map(function(c){ return { id: c.id, name: c.name, categories: c.categories || {}, _full: c._full === true, _src: c, favoriteCount: 0, bookmarkCount: c.bookmarkCount || 0, viewCount: c.viewCount || 0, seenCount: c.seenCount || 0 }; }); communityUserTrips = (d.trips || []).slice(); communityUserDayPlans = (d.dayPlans || []).slice(); /* r103 */ communityUserLayer = null; communityViewingCityId = null; viewingCommunityTripId = null; vcuStep = 'done'; return true; }
async function curEnsureCity(uid, cityId){ /* خ-٦: تحميل المدينة عند فتحها — تركيب مستنداتها الفرعية مرة بالجلسة؛ قبلها الفهرس يكفي للعدّ والبطاقات */
  const d = curData[uid]; if (!d) return null; const c = (d.cities || []).find(function(x){ return x.id === cityId; }); if (!c || c._full) return c || null;
  try{ const full = (c._row && c._row.splitV === 1) ? await mpData.cityLists.composeRow(c._row) : await mpData.cityLists.get(uid, cityId); /* r105-ب: من صف الفهرس (قراءة الأم موفَّرة) */ if (full && full.categories && typeof full.categories === 'object'){ c.categories = full.categories; c._full = true; c._unreadable = full._unreadable === true; logTiming('[CUR] city composed ' + cityId + ' cats=' + Object.keys(full.categories).length + (c._unreadable ? ' · UNREADABLE (index has places)' : '')); } }catch(e){ mpSwallow(e, 'curator city'); } /* r104 */
  return c;
}
async function curHydrate(uid, items){ /* خ-٦: عناصر مختارة من الفهرس (مدينة · تصنيف · مكان) → تُقرأ مستندات التصنيفات المعنية فقط (مرة بالجلسة) وتُستبدل الأماكن الكاملة بمعرّفها */
  const d = curData[uid]; if (!d) return items; d.cats = d.cats || {}; const pairs = {};
  items.forEach(function(it){ if (!it.pl || it.pl._index !== true) return; pairs[it.city.id + '|' + it.cat] = it; });
  await Promise.all(Object.keys(pairs).map(async function(k){ if (k in d.cats) return; const it = pairs[k]; try{ d.cats[k] = await mpData.cityLists.catDoc(uid, it.city.id, it.cat); }catch(e){ d.cats[k] = null; mpSwallow(e, 'curator cat'); } }));
  if (Object.keys(pairs).length) logTiming('[CUR] hydrate ' + Object.keys(pairs).length + ' cat doc(s) for ' + items.length + ' place(s)');
  return items.map(function(it){ if (!it.pl || it.pl._index !== true) return it; const cd = d.cats[it.city.id + '|' + it.cat]; const full = cd && (cd.places || []).find(function(p){ return p && p.id === it.pl.id; }); return full ? Object.assign({}, it, { pl: full }) : (cd ? null : it); }).filter(Boolean); /* r120 (المراجعة ٣٨ ٣ — قيس): مستند التصنيف قُرئ والمكان ليس فيه (فهرس أقدم منه — أو مكان يُحجب عن غير صاحبه) ⇒ الصف يخرج؛ كان يبقى اسمًا بلا رابط. قراءة تعذّرت ⇒ يبقى كما كان */
}
function curTripsIn(uid, cityId){ const d = curData[uid]; if (!d) return []; return (d.trips || []).filter(function(t){ return tripHasCity(t, cityId); }); }
async function renderCuratorsBody(){
  const body = document.getElementById('curatorsBody'); if (!body) return;
  if (!currentUser){ body.innerHTML = '<div class="mp-empty"><div class="big">' + curMedal(30) + '</div>Sign in to see curators.</div>'; return; }
  if (curators === null){ body.innerHTML = '<div class="mp-empty mini">Loading…</div>'; try{ curators = curVisible(await mpData.profiles.curators(200)); }catch(e){ curators = []; mpSwallow(e, 'curators'); } }
  if (curPage){ await renderCuratorPage(body); return; }
  let rows = curNameRows(curSorted().filter(function(u){ return !curFilterCity || (u.publicCityIds || []).indexOf(curFilterCity) >= 0; })); /* r148 (ق١٢-٢٨-٠٤): البحث بالاسم يقبل العربية */
  const cityIds = {}; (curators || []).forEach(function(u){ (u.publicCityIds || []).forEach(function(c){ cityIds[c] = (cityIds[c] || 0) + 1; }); });
  const cityItems = Object.keys(cityIds).map(function(id){ const c = allCities().find(function(x){ return x.id === id; }) || cityListAllCities().find(function(x){ return x.id === id; }); return { id: id, name: (c && c.name) || id, alt: pickerCityAlt(c || id) /* r149 */, u: true, count: cityIds[id], selected: id === curFilterCity }; }).sort(mpByName); /* r120 (ق١١-٢٤-٠٣): بترتيب الأحرف (كان بعدد المنتقين) */
  let h = curListHeadHtml(rows.length, cityItems);
  if (!rows.length) h += '<div class="mp-empty mini">' + (curSort === 'following' ? 'You follow no curators yet' : (curFilterCity ? 'No curators in this city yet — try All cities' : 'No curators yet')) + '</div>';
  h += '<div class="curgrid2">' + rows.slice(0, curShown).map(curCellHtml).join('') + '</div>';
  if (rows.length > curShown) h += '<button type="button" class="actn wide" onclick="curShown += 30; renderCuratorsBody()">Show more (' + (rows.length - curShown) + ')</button>';
  body.innerHTML = h;
  curFillTripCounts(rows.slice(0, curShown)); // أعداد الرحلات تُقرأ بعد الرسم (قراءة لكل دائرة — بالعشرات مقبولة؛ حقل بالنشرة لاحقًا)
}
function curCellHtml(u){
  const d = curData[u.uid]; const nC = (d && d.loaded) ? d.cities.length : null; const nT = (d && d.loaded) ? (d.trips || []).length : null; // ر٧٢-أ-١هـ: الأعداد من المصدر الواحد (قوائمه العامة ذات الأماكن)
  const fc = curFollowers(u); const noPub = nC === 0 && nT === 0;
  return '<button type="button" class="curcell2" onclick="curOpen(\'' + attrStr(u.uid) + '\')">' + (curIsMe(u) ? '<span class="curyou">You</span>' : '') + '<span class="curpill">' + curMark(true) + '<span class="curnm">' + mpU(curName(u)) + '</span></span>' // r72q-1 (قرار المالك): كبسولة بشكل الرأس بألوان الشبكة
    + '<span class="curmeta">' + (nC === null ? '…' : (noPub ? '— no public content yet' : ('cities · ' + nC + ' · trips · ' + nT))) + '</span>'
    + '<span class="curmeta">' + (fc !== null ? 'followers · ' + fc + ' · ' : '') + curAgo(u) + '</span></button>';
}
async function curFillTripCounts(rows){ let changed = false; for (const u of rows){ if (curData[u.uid] && curData[u.uid].loaded) continue; try{ await curLoadContent(u.uid); changed = true; }catch(e){} } if (changed && !curPage && currentTab === 'Curators') renderCuratorsBody(); } // ر٧٢-أ-١هـ: الأعداد بالشبكة من المحتوى نفسه
function curListHeadHtml(n, cityItems){ /* r148 (ق١٢-٢٧-١١): رأس قائمة المنتقين (المدينة · البحث بالاسم · الترتيب · سطر الحال) دالة مستقلة ترسمها الشاشة والدليل من مصدر واحد (حين تكون لوحة المدينة مفتوحة curCityOpen تكتب حال اللوحة في __pk.curCity كما كانت تفعل في موضعها؛ الدليل يرسمها مغلقة) */
  const cityLabel = curFilterCity ? ((cityItems.find(function(x){ return x.id === curFilterCity; }) || {}).name || curFilterCity) : 'City';
  return '<div class="stickyhead"><div class="headrow"><button type="button" class="csel' + (curCityOpen ? ' on' : '') + '" onclick="curCityOpen = !curCityOpen; renderCuratorsBody()"><b>' + (curFilterCity ? mpU(cityLabel) : escapeHtml(cityLabel)) /* r123: الاسم يُعزل و«City» تُترجم */ + '</b> ' + (curCityOpen ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</button><input type="text" class="csel grow psearch" placeholder="Type a name…" value="' + attrVal(curNameQ) + '" oninput="curNameQ = this.value; curShown = 30; curRerender()" autocomplete="off"></div>'
    + (curCityOpen ? pickerPanel({ id: 'curCity', bare: true, items: [{ id: '', name: 'All cities', selected: !curFilterCity }].concat(cityItems), onPick: 'curPickCity', emptyText: 'No curator in any city yet' }) : '') /* r120 (ق١١-٢٤-٠٣): بلا قصّ */
    + '<div class="chipgrid c2"><button type="button" class="pl-src' + (curSort === 'updated' ? ' on' : '') + '" onclick="curSort = \'updated\'; curShown = 30; renderCuratorsBody()">Recently updated</button><button type="button" class="pl-src' + (curSort === 'following' ? ' on' : '') + '" onclick="curSort = \'following\'; curShown = 30; renderCuratorsBody()">Following</button></div>' /* r118-ز: «Most viewed» أُزيل — شريحتان */
    + '<div class="ctx"><b>Curators</b> · pick a curator · ' + n + ' · ' + curSortLabel() + '</div></div>';
}
function curPickCity(id){ curFilterCity = id || ''; curCityOpen = false; curShown = 30; renderCuratorsBody(); }
function curRerender(){ const body = document.getElementById('curatorsBody'); if (!body) return; const inp = body.querySelector('input.psearch'); const pos = inp ? inp.selectionStart : null; renderCuratorsBody().then(function(){ const i2 = document.querySelector('#curatorsBody input.psearch'); if (i2){ i2.focus(); if (pos !== null){ try{ i2.setSelectionRange(pos, pos); }catch(e){} } } }); }
async function curSharePage(uid){ /* r128 (ق١٢-١٨-٠٦): مشاركة صفحة المنتقي — رابط يفتحها عند من يستلمه (to=c.<uid>). كان الزر مرسومًا بوسم stage بلا فعل */ const u = (curators || []).find(function(x){ return x.uid === uid; }); if (!u) return false; const ok = await mpSendText(String(u.nickname || 'Curator') + ' · MyPickz\n' + mpShareUrl({ src: 'curator', ref: 'link', to: 'c.' + uid })); if (ok) mpShareCount('curator', uid, uid); /* r128 (ق١٢-١٨-٠٧): تُعدّ في «Shares sent» للمنتقي — المفتاح القائم export، بعد نجاح الإرسال، كمشاركة قوائمه ورحلاته */ return ok; }
async function curArriveOpen(uid){ try{ curators = curators || curVisible(await mpData.profiles.curators(200)); switchTab('Curators'); if (currentUser && currentUser.uid !== uid && (curators || []).some(function(x){ return x.uid === uid; })) mpAccountArrive(uid, 'link'); /* r128 (المراجعة المستقلة ١): باب الزيارة أولُ ما يُسجَّل — الوصول برابط يسبق باب المنتقي الذي تسجّله curOpen */ curOpen(uid); if (!curPage || curPage.uid !== uid) showToast('That curator page is not available'); return !!(curPage && curPage.uid === uid); }catch(e){ mpSwallow(e, 'arrival-open'); showToast('Could not load'); /* (٣) فشل التحميل يُقال */ return false; } }
function curEvReveal(){ /* r128 (المراجعة المستقلة ٢): الفعاليات صارت تحت الشرائح وقائمة «الأفضل» — فتحها من Spotlight أو من بلاغ يمرّر الصفحة إليها */ try{ const s0 = document.querySelector('#curatorsBody .evsec'); if (s0 && s0.scrollIntoView) s0.scrollIntoView({ block: 'start', behavior: 'smooth' }); return !!s0; }catch(_){ return false; } }
function curOpen(uid){ curPage = (curators || []).find(function(u){ return u.uid === uid; }) || null; if (!curPage) return; curCityQClear(); curHlOpen = false; curHlCard = null; curEvEnded = false; curEvFocus = null; /* r126: طيّ Spotlight وبطاقته المفتوحة لا ينتقلان من منتقٍ إلى آخر */ delete curData[uid]; if (currentUser && !curIsMe(curPage)) try{ /* r155 (المراجعة المستقلة ٦): الموقع وحده — كسائر العدادات؛ فتح بلا دخول كان يتراكم ويكتب بعد الدخول */ mpTrack.statsCurator(uid, 'page_view'); mpAccountArrive(uid, 'curator'); mpScopeNew(); mpTrack.hit('curator_open'); mpAccountOpened(uid); /* r155 (ق١٢-٣١-٢٢ · ٢٦): كل فتح لصفحة المنتقي يُعدّ في التطبيق كما في لوحته، وهو فتح لحسابه */ mpViewerMark('p', uid); /* r122 (ع٢): فتح صفحة المنتقي مشاهدةٌ لملفه ومشاهدٌ في أسبوعه — كانت لا تُعدّ إلا من طبقة المجتمع */ }catch(_){} /* r72p · r121 (أ-٧ · أ-٨ · أ-١٣ · أ-١٧) */ /* r72n: محتوى طازج بكل فتح (الأعداد بالشبكة تبقى من الذاكرة) */ curChip = null; curCity = null; curSearchQ = ''; renderCuratorsBody(); window.scrollTo(0, 0); }
function curBack(){ curPage = null; curCity = null; renderCuratorsBody(); }
function openConfirmModal(title, hint){ // ر٧٢-أ-٢ب: تأكيد بهوية التطبيق (قشرة نافذة الإدخال بلا حقل) — لا نوافذ المتصفح
  return new Promise(function(resolve){ modalResolve = function(v){ resolve(v !== null); }; inputModalFree = false; inputModalOptions = null;
    document.getElementById('inputModalTitle').textContent = title; const f = document.getElementById('inputModalField'); f.style.display = 'none'; f.value = 'ok';
    document.getElementById('inputModalSelect').style.display = 'none'; document.getElementById('inputModalList').style.display = 'none';
    document.getElementById('inputModalError').textContent = hint || ''; document.getElementById('inputBackdrop').classList.add('show'); });
}
async function curToggleFollow(uid, want){ // ر٧٢-أ-٢: متابعة/إلغاء ذرّيًّا؛ الإفصاح مرة عند أول متابعة؛ لا متابعة للذات
  if (!currentUser){ openAuthModal(); return; } if (!uid || uid === currentUser.uid) return;
  if (!mpAccountGate()) return; /* r140 (المراجعة المستقلة ٢ — قيس: متابعة والحساب لم يكتمل تحميله تعرض الإفصاح ولا تكتب الاسم): المتابعة كسائر الكتابات — بعد تحميل الحساب */
  if (!curIsFollowing(uid) && !(curators || []).some(function(c){ return c.uid === uid; }) && !(communityUsers || []).some(function(c){ return c.uid === uid; })){ let pr = null; try{ pr = await mpData.profiles.get(uid); }catch(_){} if (!pr){ showToast('User not found'); return; } } /* r100-ج: لا متابعة لمعرّف مجهول — قراءة واحدة فقط حين لا يكون في القوائم */
  const on = !curIsFollowing(uid);
  if (!mpTapAgrees(want, !on)){ renderCuratorsBody(); return; } /* r119: زر رُسم «Follow» وأنا متابع (رُسم قبل اكتمال التحميل) لا يلغي المتابعة */
  if (on && currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; } /* الدفعة ٢ (المراجعة المستقلة): الموقوف يسحب ولا يضيف — كان يرسل طلبات مرفوضة ثم «Could not follow» */
  if (on && !(userListData && userListData.followDisclosed)){ const ok = await openConfirmModal('Follow this curator?', 'The curator sees your username in their followers.'); /* r140 (ق١٢-٢٣-٣٨ · ٣٩): الاسم يُكتب في الملف العام لحظة المتابعة — لا «A member» بعدها */ if (!ok) return; userListData.followDisclosed = true; try{ await mpData.userLists.merge(currentUser.uid, { followDisclosed: true }); }catch(e){} }
  const u = (curators || []).find(function(c){ return c.uid === uid; }) || {}; let __fr = null; /* الدفعة ٢ (قواعد v3.17 ١١ · ق٣-١): المتابعة معدودة دائمًا ومن الباب الواحد — لا قرار «يُعدّ أم لا» من القائمة المحمَّلة */
  try{ __fr = await mpData.follows.set(currentUser.uid, uid, on); }catch(e){ mpSwallow(e, 'follow'); logTiming('[CUR] follow failed uid=' + String(uid).slice(0, 6) + ' on=' + on + ' err=' + ((e && (e.code + ' ' + e.message)) || e)); if (e && e.mpClosed) showToast('This user has no public content to follow yet'); else mpErrToast(on ? 'Could not follow' : 'Could not unfollow', e); /* r100-د */ return; } // ر٧٢-أ-٢ج: الرمز على الشاشة (قرار المالك)
  userListData.following = (userListData.following || []).filter(function(x){ return x !== uid; }); if (on) userListData.following.push(uid);
  if (__fr && __fr.counter) u.followerCount = Math.max(0, (typeof u.followerCount === 'number' ? u.followerCount : 0) + (on ? 1 : -1)); /* العدّاد المعروض يتبع ما تحرّك فعلًا */
  if (on) ensureCommunityNick(); /* r140 (ق١٢-٢٣-٣٨ — مقروء: قائمة متابعي المنتقي تقرأ الملف العام، وكان يُكتب عند أول مشاركة أو نشر فيظهر المتابع قبلها «A member»): اسم المستخدم يُكتب في الملف العام عند المتابعة — الكتابة نفسها التي تجريها نافذة المشاركة، مرة في الجلسة، وفشلها لا يمسّ المتابعة */
  if (on && __fr && __fr.counter) try{ mpTrack.statsCurator(uid, 'follow'); mpTrack.curatorDoor(uid, 'fol', mpTrack.door(uid)); mpTrack.hit('follow_add'); }catch(_){} /* r121 (أ-١٣ · أ-١٧ · ق١٢-٠١-٠٥): مصدر المتابع = باب أول وصول في الزيارة إلى محتوى المنتقي */ // r72p · الدفعة ٢: حين عُدّت فعلًا (سجل قائم لا يُعدّ في اليومي ثانيةً)
  showToast(on ? 'Following ✓' : (currentUserSuspended ? 'Unfollowed — can\'t follow again while suspended' : 'Unfollowed')); renderCuratorsBody();
}
async function curOpenFollowers(){ // للمنتقي عن نفسه: أسماء متابعيه (٥٠ ثم more)
  if (!currentUser) return; const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return;
  dashSet('👥 Followers', null); /* ب-٢-٢-أ٢ (v3): من الدرج يستلم Back إليه عبر mpOpenThen؛ من صفحة المنتقي بلا Back */
  body.innerHTML = '<div class="mp-empty mini">Loading…</div>'; bd.classList.add('show');
  let ids = []; try{ ids = await mpData.follows.followersOf(currentUser.uid, 51); }catch(e){ mpSwallow(e, 'followers'); }
  const rows = await Promise.all(ids.slice(0, 50).map(function(id){ return mpData.profiles.get(id).catch(function(){ return null; }); }));
  const names = rows.map(function(pr){ return (pr && (pr.displayName || pr.nickname)) || 'A member'; }); /* r120 (ع٥-٢١ · ق١١-١٨-٢٣ ٨): متابع بلا اسم عام (لم ينشر ولم يشارك فلا ملف عامًّا له) يظهر «A member» — كان يظهر معرّف حسابه الخام */
  body.innerHTML = '<div class="ctx" style="text-align:center;"><b>' + ids.length + (ids.length > 50 ? '+' : '') + '</b> ' + (ids.length === 1 ? 'person follows you' : 'people follow you') + '</div>' + (names.length ? names.map(function(n){ return '<div class="dash-door"><span>' + mpU(n) + '</span><span></span></div>'; }).join('') : '<div class="mp-empty mini">No followers yet — share your curator page</div>') + (ids.length > 50 ? '<div class="ctx" style="text-align:center;">… more</div>' : '');
}
// My profile — r72q-1 (قرار المالك): بقشرة نوافذ التطبيق · الشعار (tagline ≤ ٤٠) · About you (bio ≤ ٢٠٠) · Contact اختياري: رابط أو اسم حساب بنوعه (Instagram · X · Snapchat · Website؛ Email · Phone مع M4.26) · إظهار العدّاد · الحقل الفارغ لا يُرسل
let formOnSave = null; let profContactType = 'instagram';
function formSave(){ if (typeof formOnSave === 'function') formOnSave(); }
function contactToUrl(type, value){ const v = String(value || '').trim().replace(/^@/, ''); if (!v) return ''; if (/^https:\/\//i.test(v)) return v; if (/^http:\/\//i.test(v)) return 'https://' + v.slice(7);
  if (type === 'instagram') return 'https://instagram.com/' + v; if (type === 'x') return 'https://x.com/' + v; if (type === 'snapchat') return 'https://snapchat.com/add/' + v; return /^[\w.-]+\.[a-z]{2,}/i.test(v) ? 'https://' + v : ''; }
function contactHref(u){ const c = u && u.contact; if (c && c.value){ const v = String(c.value); if (c.type === 'email') return 'mailto:' + v; if (c.type === 'phone') return 'tel:' + v.replace(/[^+\d]/g, ''); if (c.type === 'whatsapp') return 'https://wa.me/' + v.replace(/[^\d]/g, ''); return contactToUrl(c.type, v); } return (u && u.contactUrl) || ''; } // r72t (M4.26 ٤)
function contactFromUrl(url){ const u = String(url || ''); let m; if ((m = u.match(/^https:\/\/(?:www\.)?instagram\.com\/([^/?#]+)/i))) return { type: 'instagram', value: '@' + m[1] }; if ((m = u.match(/^https:\/\/(?:www\.)?x\.com\/([^/?#]+)/i))) return { type: 'x', value: '@' + m[1] }; if ((m = u.match(/^https:\/\/(?:www\.)?snapchat\.com\/add\/([^/?#]+)/i))) return { type: 'snapchat', value: '@' + m[1] }; return { type: 'website', value: u }; }
function profPickType(t){ profContactType = t; document.querySelectorAll('.prof-ct').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-t') === t); }); }
async function openMyProfile(){
  if (!currentUser) return; const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return; /* ب-٢-٢-أ٢ (v3 · ٥): بالقشرة الليلية — من البطاقة بالدرج أو من صفحة المنتقي */
  dashSet('✎ My profile', null); body.innerHTML = '<div class="mp-empty mini">Loading…</div>'; bd.classList.add('show'); /* r74m (ق١٠-١٠-٠٦): القشرة تُعرض قبل قراءة الملف — وإلا لم تلتقطها آلية العودة من الدرج فغاب Back */
  let pr = null; try{ pr = await mpData.profiles.get(currentUser.uid); }catch(e){ mpReadFailed(e, 'my-profile', 'your profile'); body.innerHTML = '<div class="mp-empty mini">Could not load your profile — ' + escapeHtml(mpErrText(e)) + '<br><span class="dim">Nothing is changed until it loads.</span></div><button type="button" class="dash-door" onclick="openMyProfile()"><span>↻ Try again</span><span></span></button>'; return; } pr = pr || {}; /* r100-د: لا نموذج فارغ قابل للحفظ فوق ملف حقيقي */
  const ct = pr.contact ? { type: pr.contact.type, value: pr.contact.value } : contactFromUrl(pr.contactUrl || ''); profContactType = (pr.contact || pr.contactUrl) ? ct.type : 'instagram'; // r72t: contact{} أولًا ثم contactUrl انتقاليًّا
  body.innerHTML = '<div class="ctx" style="text-align:center;">What visitors see on your curator page</div><label class="flabel">Tagline <span class="dim">· one line under your name · ≤ 40</span></label><input type="text" id="mpTagline" class="modal-input" placeholder="e.g. Experiences I loved — you might too" value="' + attrVal(pr.tagline || '') + '">'
    + '<label class="flabel">About you <span class="dim">· ≤ 200</span></label><textarea id="mpBio" class="modal-input" rows="3" placeholder="e.g. Coffee first, then everything else.">' + escapeHtml(pr.bio || '') + '</textarea>'
    + '<label class="flabel">Contact <span class="dim">· a link or a social handle · optional</span></label><input type="text" id="mpContact" class="modal-input" placeholder="@yourname or https://…" value="' + attrVal((pr.contact || pr.contactUrl) ? ct.value : '') + '">'
    + '<div class="chiprow">' + [['instagram', 'Instagram'], ['x', 'X'], ['snapchat', 'Snapchat'], ['website', 'Website'], ['email', 'Email'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp']].map(function(t){ return '<button type="button" class="chip prof-ct' + (profContactType === t[0] ? ' on' : '') + '" data-t="' + t[0] + '" onclick="profPickType(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div>' // r72t (M4.26 ٤): الأنواع السبعة
    + '<label class="flabel">Follower count on my page</label><div class="chiprow"><button type="button" class="chip' + (pr.showFollowerCount !== false ? ' on' : '') + '" id="mpShowFc" onclick="this.classList.add(\'on\'); document.getElementById(\'mpHideFc\').classList.remove(\'on\')">Show</button><button type="button" class="chip' + (pr.showFollowerCount === false ? ' on' : '') + '" id="mpHideFc" onclick="this.classList.add(\'on\'); document.getElementById(\'mpShowFc\').classList.remove(\'on\')">Hide</button></div>';

  body.innerHTML += '<div style="display:flex; gap:8px; margin-top:14px;"><button type="button" class="btn btn-ghost" style="flex:1" onclick="dashBack()">Cancel</button><button type="button" class="btn btn-brass" style="flex:1" onclick="saveMyProfile()">Save</button></div>'; 
  mpLenWatch('mpTagline', MP_LIMITS.tagline); mpLenWatch('mpBio', MP_LIMITS.bio); mpLenWatch('mpContact', MP_LIMITS.contact); /* r100-ج: بعد اكتمال innerHTML (+= يعيد بناء العقد) */
}
async function saveMyProfile(){
  if (!(mpLenOk('mpTagline', MP_LIMITS.tagline) & mpLenOk('mpBio', MP_LIMITS.bio) & mpLenOk('mpContact', MP_LIMITS.contact))) return; /* r100-ج */
  const tag = (document.getElementById('mpTagline').value || '').trim().slice(0, 40), bio = (document.getElementById('mpBio').value || '').trim().slice(0, 200), cv = (document.getElementById('mpContact').value || '').trim();
  const isDirect = /^(email|phone|whatsapp)$/.test(profContactType); const val = cv.replace(/^@/, '').trim().slice(0, 120);
  if (cv && isDirect){ if (profContactType === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)){ showToast('Enter a valid email'); return; } if (profContactType !== 'email' && !/^\+?[\d\s-]{6,}$/.test(val)){ showToast('Enter a valid number with country code'); return; } }
  const url = isDirect ? '' : contactToUrl(profContactType, cv); if (cv && !isDirect && !url){ showToast('Contact must be a handle (@name) or a link'); return; }
  const patch = { showFollowerCount: !document.getElementById('mpHideFc').classList.contains('on') }; // الحقل الفارغ لا يُرسل (القاعدة ترفض النص الفارغ) — يُحذف إن كان موجودًا
  patch.tagline = tag ? tag : mpData.fieldDelete(); patch.bio = bio ? bio : mpData.fieldDelete(); patch.displayName = mpData.fieldDelete(); // r72u: تنظيف الاسم المعروض القديم
  patch.contact = cv ? { type: profContactType, value: isDirect ? val : (cv.trim().slice(0, 120)) } : mpData.fieldDelete(); patch.contactUrl = mpData.fieldDelete(); // r72t (M4.26 ٤): contact{} بدل contactUrl
  try{ await mpData.profiles.merge(currentUser.uid, patch); }catch(e){ mpSwallow(e, 'profile save'); mpErrToast('Could not save', e); return; }
  const me = (curators || []).find(function(c){ return c.uid === currentUser.uid; }); if (me){ me.tagline = tag; me.bio = bio; me.contact = cv ? patch.contact : null; me.contactUrl = ''; me.showFollowerCount = patch.showFollowerCount; }
  showToast('Profile saved ✓'); dashBack(); if (currentTab === 'Curators') renderCuratorsBody(); /* ب-٢-٢-أ٢: الحفظ يعود طبقة (الدرج أو الإغلاق) */
}
/* ═══ r126 · Spotlight / «تحت الضوء» (ق١٢-١٥-٠٤ · ق١٢-١٦-٢١ · ق١٢-١٧-٠٤…٠٦): لوحة إعلان في صفحة المنتقي الرئيسية يسلّط بها الضوء على جديدٍ أضافه — مكان في قوائمه، رحلة، فعالية. أربع خانات على الأكثر: عنوان ≤ 40 · نبذة قصيرة جدًّا ≤ 120 · رابط اختياري يفتح بطاقة المكان نفسه (تنفتح تحت الخانة في مكانها) أو الرحلة. بلا تاريخ. تظهر لكل زائر حين فيها خانة · خانتان ظاهرتان وMore للباقي.
   التخزين: حقل spotlight في communityProfiles/{uid} — بلا تغيير قواعد لهذا الحقل (ق١٢-١٦-٢٢): الخادم لا يحدّ العدد ولا الطول، فكل قراءة تمرّ بـcurHlSane (تقصّ إلى الأربع وإلى الحدّين وتُسقط ما ليس نصًّا). رابط الفعالية يُضاف مع Event، وعدّاد «فتحات من Spotlight» مع تغيير القواعد (ق١٢-١٧-٠٧). ═══ */
const HL_MAX = 4, HL_SHOWN = 2, HL_PICK_MAX = 40;
let curHlOpen = false, curHlCard = null, hlDraft = null, hlSaving = false; /* curRerenderPage تركّز خانة البحث (تُظهر لوحة المفاتيح) — More/Less يرسم بـrenderCuratorsBody */
function hlIdOk(v){ return typeof v === 'string' && !!v && v.length <= 80; }
function curHlSane(list){ return (Array.isArray(list) ? list : []).filter(function(x){ return x && typeof x === 'object' && typeof x.t === 'string' && mpStripBidi(x.t).trim(); }) /* عنوان من محارف اتجاه غير مرئية = فارغ */.slice(0, HL_MAX).map(function(x){ const k = x.link && typeof x.link === 'object' ? x.link : null;
    const l = !k ? null : (k.kind === 'trip' && hlIdOk(k.id)) ? { kind: 'trip', id: k.id } : (k.kind === 'place' && hlIdOk(k.id) && hlIdOk(k.city) && hlIdOk(k.cat)) ? { kind: 'place', id: k.id, city: k.city, cat: k.cat } : (k.kind === 'event' && hlIdOk(k.id) && hlIdOk(k.city)) ? { kind: 'event', id: k.id, city: k.city } : null;
    return { t: x.t.trim().slice(0, MP_LIMITS.hlTitle), b: (typeof x.b === 'string' ? x.b.trim() : '').slice(0, MP_LIMITS.hlBlurb), link: l }; }); }
function curHlPlaceItem(d, l){ if (!d || !l || l.kind !== 'place') return null; const c = (d.cities || []).find(function(x){ return x.id === l.city; }); const pl = c && c.categories && c.categories[l.cat] && (c.categories[l.cat].places || []).find(function(p){ return p && p.id === l.id; }); return pl ? { city: c, cat: l.cat, pl: pl } : null; }
function curHlLinkOk(d, l){ if (!l || !d) return false; if (l.kind === 'event') return !!curCityPub(d, l.city); /* بعين الزائر: مدينة «مدني الباقية» ليست رابطًا حيًّا */ /* الفعالية تُقرأ عند فتحها — يكفي هنا أن مدينتها عامة */ return l.kind === 'place' ? !!curHlPlaceItem(d, l) : (d.trips || []).some(function(t){ return t.id === l.id; }); } /* الرابط يعمل ما دام هدفه بين أماكن قوائمه العامة ورحلاته العامة المحمَّلة — صار خاصًّا أو حُذف = الخانة نص بلا رابط */
function curHlHtml(u, d, card){ /* card = عنصر المكان المفتوح بعد curHydrate (أو null) */
  const me = curIsMe(u), hl = curHlSane(u && u.spotlight); if (!hl.length && !me) return '';
  const cell = function(x, i){ const ok = curHlLinkOk(d, x.link); const place = ok && x.link.kind === 'place'; const open = place && curHlCard === i;
    const __cn = (ok && x.link.city) ? ((curCityPub(d, x.link.city) || {}).name || '') : ''; /* r127 (ق١٢-١٨-٠٣): مدينة الخانة المربوطة — من الرابط لا من يد المنتقي */
    const inner = '<b class="hl-t" dir="auto">' + mpU(x.t) + '</b>' + (x.b ? '<span class="hl-b" dir="auto">' + mpU(x.b) + '</span>' : '') + (__cn ? '<span class="hl-city">' + mpU(__cn) + '</span>' : '') + (ok ? '<span class="hl-go">' + (place ? (open ? 'Close <span class="arr">⌃</span>' : 'Show the place <span class="arr">⌄</span>') : x.link.kind === 'event' ? 'Open the event →' : 'Open trip →') + '</span>' : '');
    return (ok ? '<button type="button" class="hl-cell link' + (open ? ' on' : '') + '" onclick="curHlOpenLink(\'' + attrStr(u.uid) + '\', ' + i + ')">' + inner + '</button>' : '<div class="hl-cell">' + inner + '</div>')
      + (open ? '<div class="hl-card">' + (card ? othersPlaceRowHtml(card.pl, { uid: u.uid, nickname: u.nickname }, card.city, card.cat, card.city.id, me ? "curEditPlace('" + attrStr(card.city.id) + "', '" + attrStr(card.cat) + "', '" + attrStr(card.pl.id || '') + "')" : '', { onMap: "curPlaceMap('" + attrStr(u.uid) + "', '" + attrStr(card.city.id) + "', '" + attrStr(card.pl.id || card.pl.url) + "')" }) : '<div class="mp-empty mini">This place is no longer on the list.</div>') + '</div>' : ''); };
  const shown = curHlOpen ? hl : hl.slice(0, HL_SHOWN);
  return '<div class="hlboard"><div class="hl-head"><span class="hl-title">Spotlight</span>' + (me ? '<span class="hl-acts">' + (hl.length < HL_MAX ? '<button type="button" class="hl-btn" onclick="openHlEdit(true)">＋ Add</button>' : '') + (hl.length ? '<button type="button" class="hl-btn" onclick="openHlEdit()">✎ Edit</button>' : '') + '</span>' : '') + '</div>' /* r127 (ق١٢-١٨-٠٢ · ٠٤): رأس نحيف — «＋ Add» خارج التعديل ويختفي عند السقف */
    + (hl.length ? '<div class="hl-grid">' + shown.map(cell).join('') + '</div>' + (hl.length > HL_SHOWN ? '<button type="button" class="hl-more" onclick="curHlOpen = !curHlOpen; if (!curHlOpen && curHlCard >= HL_SHOWN) curHlCard = null; curHlRedraw()">' + (curHlOpen ? 'Less <span class="arr">⌃</span>' : 'More <span class="arr">⌄</span>') + '</button>' : '')
      : '<div class="mp-empty mini">Nothing under the spotlight yet — point visitors to something new you added.</div>') + '</div>';
}
async function curHlCardItem(u, d){ /* البطاقة المفتوحة: عنصر الفهرس ثم مستند تصنيفه (curHydrate — مرة بالجلسة) */ if (curHlCard == null) return null; const x = curHlSane(u && u.spotlight)[curHlCard]; const it = x && curHlPlaceItem(d, x.link); if (!it) return null; const r = await curHydrate(u.uid, [it]); return r[0] || null; }
let curEvFocus = null;
function mpSpotOpenCount(uid, link){ try{ if (!currentUser || currentUserSuspended || !uid || uid === currentUser.uid || !link) return false; mpTrack.statsCurator(uid, 'spot_open'); return true; /* r155 (ق١٢-٣١-٢٢): كل فتح يُعدّ — رُفع حارس «مرة في الزيارة» */ }catch(e){ mpSwallow(e, 'spot open count'); return false; } }
async function curHlRedraw(){ /* المراجعة المستقلة: اللوحة وحدها تُعاد — رسم الصفحة كلها يومض «Loading…» ويقفز بالتمرير */ const u = curPage, d = u && curData[u.uid]; const el = document.querySelector('#curatorsBody .hlboard'); if (!u || !d || !el){ renderCuratorsBody(); return; } const it = await curHlCardItem(u, d); if (curPage !== u) return; const now = document.querySelector('#curatorsBody .hlboard'); if (!now){ renderCuratorsBody(); return; } now.outerHTML = curHlHtml(u, d, it); }
async function curHlOpenLink(uid, i){
  const u = (curators || []).find(function(x){ return x.uid === uid; }) || curPage; const d = curData[uid]; const x = curHlSane(u && u.spotlight)[i]; if (!x || !curHlLinkOk(d, x.link)) return;
  if (!(x.link.kind === 'place' && curHlCard === i)) mpSpotOpenCount(uid, x.link); /* r126 (ق١٢-١٧-١١): فتح خانة مربوطة (لا إغلاقها) */
  if (x.link.kind === 'place'){ curHlCard = (curHlCard === i) ? null : i; await curHlRedraw(); return; }
  if (x.link.kind === 'event'){ curCity = x.link.city; curChip = 'cities'; curCitiesOpen = false; curEvFocus = x.link.id; await renderCuratorsBody(); curEvReveal(); return; } /* الفعالية في صفحة مدينتها: تُفتح المدينة وبطاقة الفعالية مبسوطة */ /* بطاقة المكان تنفتح تحت خانتها — لا انتقال إلى القائمة كلها */
  if ((await curBrowse(uid, 'trips')) !== true) return; /* تصفّح آخر جارٍ (حارس الضغطتين) = لا تُفتح الرحلة فوق طبقة لم تُجهَّز */ await openCommunityTrip(x.link.id, 'curator');
}
function hlPlaces(d, cityId){ const c = (d.cities || []).find(function(x){ return x.id === cityId; }); const out = []; if (c) Object.keys(c.categories || {}).forEach(function(cat){ ((c.categories[cat] && c.categories[cat].places) || []).forEach(function(p){ if (p && p.id && p.name) out.push({ cat: cat, id: p.id, name: p.name }); }); }); return out.sort(mpByName); }
function hlPlaceOptions(d, x){ /* أماكن المدينة المختارة — بالحروف المكتوبة، أربعون على الأكثر */ const q = mpSearchQ(x._q || ''); /* r148 (ق١٢-٢٨-٠٤ · المراجعة المستقلة): منتقي مكان «تحت الضوء» يبحث بالعربية أيضًا */ const all = hlPlaces(d, x._city); const hit = q ? all.filter(function(p){ return mpSearchHas(p.name, q); }) : all; const cur = (x.link && x.link.kind === 'place' && x.link.city === x._city) ? x.link.cat + '|' + x.link.id : '';
  let rows = hit.slice(0, HL_PICK_MAX); if (cur && !rows.some(function(p){ return p.cat + '|' + p.id === cur; })){ const keep = all.find(function(p){ return p.cat + '|' + p.id === cur; }); if (keep) rows = [keep].concat(rows); }
  return { html: '<option value="">' + (all.length ? 'Choose the place' : 'No places in this list') + '</option>' + rows.map(function(p){ const v = p.cat + '|' + p.id; return '<option value="' + attrVal(v) + '"' + (v === cur ? ' selected' : '') + '>' + mpU(p.name) + '</option>'; }).join(''), more: hit.length > rows.length ? hit.length : 0, shown: rows.length }; }
function hlPick(i){ if (!hlDraft || !hlDraft[i]) return; const x = hlDraft[i], sel = document.getElementById('hlP' + i); const m = sel ? /^([^|]+)\|(.+)$/.exec(sel.value || '') : null; x.link = (m && x._city) ? { kind: 'place', id: m[2], city: x._city, cat: m[1] } : null; if (x.link) (x._prev = x._prev || {}).place = x.link; } /* المراجعة المستقلة: الاختيار يدخل المسودة لحظته — كان يضيع عند أول حرف يُكتب بعده في خانة الحروف */
function hlPickFilter(i){ if (!hlDraft || !hlDraft[i]) return; const d = (currentUser && curData[currentUser.uid]) || { cities: [], trips: [] }; const q = document.getElementById('hlQ' + i), sel = document.getElementById('hlP' + i), more = document.getElementById('hlM' + i); if (!q || !sel) return; hlPick(i); hlDraft[i]._q = q.value; const o = hlPlaceOptions(d, hlDraft[i]); sel.innerHTML = o.html; if (more){ more.style.display = o.more ? '' : 'none'; more.textContent = o.more ? 'Showing ' + o.shown + ' of ' + o.more + ' — type more letters' : ''; } } /* لا إعادة رسم للنافذة — المؤشر يبقى في خانة الحروف */
function hlRead(){ if (!hlDraft) return; hlDraft.forEach(function(x, i){ const t = document.getElementById('hlT' + i), b = document.getElementById('hlB' + i), k = document.getElementById('hlK' + i); if (t) x.t = t.value; if (b) x.b = b.value; if (!k) return; x._kind = k.value;
    if (k.value === 'keep') return; /* رابط لم يعد عامًّا: يبقى كما هو ما لم يبدّله صاحبه */
    /* ما في الخانات المرسومة الآن يُقرأ أولًا (أيًّا كان النوع المختار) ويُتذكَّر لكل نوع — تبديل النوع والعودة لا يضيّع الاختيار */
    x._prev = x._prev || {}; const evs = document.getElementById('hlEv' + i); if (evs){ const me2 = /^([^|]+)\|(.+)$/.exec(evs.value || ''); x._prev.event = me2 ? { kind: 'event', id: me2[2], city: me2[1] } : null; } const tr = document.getElementById('hlTr' + i), c = document.getElementById('hlC' + i), p = document.getElementById('hlP' + i), q = document.getElementById('hlQ' + i);
    if (tr) x._prev.trip = tr.value ? { kind: 'trip', id: tr.value } : null;
    if (p){ if (c) x._city = c.value; if (q) x._q = q.value; const m = /^([^|]+)\|(.+)$/.exec(p.value || ''); x._prev.place = (m && x._city) ? { kind: 'place', id: m[2], city: x._city, cat: m[1] } : null; }
    if (k.value === 'event') x.link = x._prev.event || null;
    else if (k.value === 'trip') x.link = x._prev.trip || null;
    else if (k.value === 'place'){ x.link = x._prev.place || null; if (!p){ x._city = x.link ? x.link.city : ''; x._q = ''; } /* النوع تبدّل للتوّ وخانات المكان لم تُرسم بعد */ }
    else x.link = null; }); }
function hlLinkHtml(d, x, i){
  const ok = curHlLinkOk(d, x.link); const stale = !!x.link && !ok; const kind = x._kind || (stale ? 'keep' : (x.link ? x.link.kind : ''));
  if (kind === 'place' && !x._city) x._city = (x.link && x.link.kind === 'place' && ok) ? x.link.city : ((d.cities || [])[0] || {}).id || '';
  const opt = function(v, label, cur){ return '<option value="' + attrVal(v) + '"' + (v === cur ? ' selected' : '') + '>' + label + '</option>'; };
  let h = '<select id="hlK' + i + '" class="modal-input" onchange="hlKind(' + i + ')">' + opt('', 'No link', kind) + opt('place', 'A place on my public lists', kind) + opt('trip', 'One of my public trips', kind) + opt('event', 'One of my events', kind) + (stale ? opt('keep', 'No longer public — pick another', kind) : '') + '</select>';
  if (kind === 'place'){ const o = hlPlaceOptions(d, x);
    h += '<select id="hlC' + i + '" class="modal-input" onchange="hlKind(' + i + ')">' + (d.cities || []).slice().sort(mpByName).map(function(c){ return opt(c.id, mpU(c.name), x._city); }).join('') + '</select>'
      + '<input type="text" id="hlQ' + i + '" class="modal-input" placeholder="Type the first letters of the place" autocomplete="off" value="' + attrVal(x._q || '') + '" oninput="hlPickFilter(' + i + ')">'
      + '<select id="hlP' + i + '" class="modal-input" onchange="hlPick(' + i + ')">' + o.html + '</select><div class="ctx" id="hlM' + i + '" style="text-align:center;' + (o.more ? '' : ' display:none;') + '">' + (o.more ? 'Showing ' + o.shown + ' of ' + o.more + ' — type more letters' : '') + '</div>'; }
  else if (kind === 'event'){ const cur = (x.link && x.link.kind === 'event') ? x.link.city + '|' + x.link.id : ''; const all = []; (d.cities || []).concat(d.evCities || []).sort(mpByName).forEach(function(c){ (curEvCache[currentUser.uid + '__' + c.id] || []).forEach(function(p){ if (p && p.id && p.name) all.push({ v: c.id + '|' + p.id, label: mpU(p.name) + ' · ' + mpU(c.name) }); }); }); h += '<select id="hlEv' + i + '" class="modal-input">' + opt('', all.length ? 'Choose the event' : 'No events yet', cur) + all.map(function(e){ return opt(e.v, e.label, cur); }).join('') + '</select>'; }
  else if (kind === 'trip'){ const cur = (x.link && x.link.kind === 'trip') ? x.link.id : ''; h += '<select id="hlTr' + i + '" class="modal-input">' + opt('', (d.trips || []).length ? 'Choose the trip' : 'No public trips yet', cur) + (d.trips || []).map(function(t){ return opt(t.id, mpU(tripTitle(t) || 'Trip'), cur); }).join('') + '</select>'; }
  return h; }
function hlKind(i){ if (hlSaving || !hlDraft) return; const c0 = hlDraft[i] && hlDraft[i]._city; hlRead(); const x = hlDraft[i]; if (x && x._kind === 'place' && c0 && c0 !== x._city && document.getElementById('hlP' + i)){ x._q = ''; x.link = null; if (x._prev) delete x._prev.place; } /* المدينة تبدّلت: المكان المختار كان من المدينة السابقة (hlRead قرأه بمعرّف المدينة الجديدة) — يُمسح ليُختار من جديد */ hlEditRender(); }
function hlEditRender(){
  const body = document.getElementById('dashBody'); if (!body || !hlDraft) return; const d = (currentUser && curData[currentUser.uid]) || { cities: [], trips: [] };
  let h = '<div class="ctx" style="text-align:center;">Put something new under the spotlight. Up to four; the first two show.</div>';
  hlDraft.forEach(function(x, i){ h += '<div class="hl-ed"><div class="hl-ed-top"><label class="flabel" for="hlT' + i + '">Title <span class="dim">· ≤ 40</span></label>' /* ق١٢-١٧-٠٨: بلا «Spot 1 · Spot 2» — الخانة تبدأ بعنوانها مباشرة */
      + '<button type="button" class="actn ico" onclick="hlMove(' + i + ', -1)"' + (i === 0 ? ' disabled' : '') + ' title="Move up">▲</button><button type="button" class="actn ico" onclick="hlMove(' + i + ', 1)"' + (i === hlDraft.length - 1 ? ' disabled' : '') + ' title="Move down">▼</button><button type="button" class="actn ico" onclick="hlDel(' + i + ')" title="Remove this spot">✕</button></div>'
      + '<input type="text" id="hlT' + i + '" class="modal-input" placeholder="e.g. (…) opened a branch in Riyadh" value="' + attrVal(x.t || '') + '" autocomplete="off">'
      + '<label class="flabel">A very short word <span class="dim">· optional · ≤ 120</span></label><textarea id="hlB' + i + '" class="modal-input" rows="2" placeholder="One or two lines about it">' + escapeHtml(x.b || '') + '</textarea>'
      + '<label class="flabel">Link <span class="dim">· optional · opens the place card or the trip</span></label>' + hlLinkHtml(d, x, i) + '</div>'; });
  if (!hlDraft.length) h += '<div class="mp-empty mini">Nothing under the spotlight yet.</div>';
  h += (hlDraft.length < HL_MAX ? '<button type="button" class="dash-door" onclick="hlAdd()"><span>＋ Add a spot</span><span>' + hlDraft.length + ' / ' + HL_MAX + '</span></button>' : '<div class="ctx" style="text-align:center;">Four spots — the most the board holds.</div>')
    + '<div style="display:flex; gap:8px; margin-top:14px;"><button type="button" class="btn btn-ghost" style="flex:1" onclick="dashBack()">Cancel</button><button type="button" class="btn btn-brass" style="flex:1" id="hlSaveBtn" onclick="saveHl()">Save</button></div>';
  body.innerHTML = h; hlDraft.forEach(function(x, i){ mpLenWatch('hlT' + i, MP_LIMITS.hlTitle); mpLenWatch('hlB' + i, MP_LIMITS.hlBlurb); });
}
function hlAdd(){ if (hlSaving || !hlDraft) return; hlRead(); if (hlDraft.length >= HL_MAX) return; hlDraft.push({ t: '', b: '', link: null }); hlEditRender(); const el = document.getElementById('hlT' + (hlDraft.length - 1)); if (el) try{ el.focus(); }catch(_){} }
function hlDel(i){ if (hlSaving || !hlDraft) return; hlRead(); hlDraft.splice(i, 1); hlEditRender(); }
function hlMove(i, by){ if (hlSaving || !hlDraft) return; hlRead(); const j = i + by; if (j < 0 || j >= hlDraft.length) return; const x = hlDraft[i]; hlDraft[i] = hlDraft[j]; hlDraft[j] = x; hlEditRender(); }
async function openHlEdit(add){
  if (!currentUser) return; const body = document.getElementById('dashBody'), bd = document.getElementById('dashBackdrop'); if (!body || !bd) return;
  dashSet('✎ Spotlight', null); const __g = __dashGen; body.innerHTML = '<div class="mp-empty mini">Loading…</div>'; bd.classList.add('show'); hlDraft = null; hlSaving = false;
  let pr = null; try{ pr = await mpData.profiles.get(currentUser.uid); const __d = await curLoadContent(currentUser.uid); { const __ev = await mpData.events.allOf(currentUser.uid); __ev.forEach(function(x){ curEvCache[currentUser.uid + '__' + x.cityId] = x.events; curEvCitySync(currentUser.uid, x.cityId); }); } /* فعالياتي في مدني العامة — لخيار ربط «فعالية» · قراءة حديثة تَرمي عند الفشل (المراجعة المستقلة ٨): لا محرّر يُسقط رابط فعالية لأن قراءتها فشلت */ }catch(e){ if (__g !== __dashGen) return; mpReadFailed(e, 'my-spotlight', 'your Spotlight'); body.innerHTML = '<div class="mp-empty mini">Could not load your Spotlight — ' + escapeHtml(mpErrText(e)) + '<br><span class="dim">Nothing is changed until it loads.</span></div><button type="button" class="dash-door" onclick="openHlEdit()"><span>↻ Try again</span><span></span></button>'; return; } /* لا نموذج فارغ قابل للحفظ فوق خانات حقيقية (كنمط الملف r100-د) */
  if (__g !== __dashGen) return; /* نافذة أخرى فُتحت أثناء القراءة — لا يُرسم فوقها */ hlDraft = curHlSane((pr || {}).spotlight); hlEditRender(); if (add === true) hlAdd(); /* r127: «＋ Add» على اللوحة يفتح المحرّر على خانة جديدة */
}
async function saveHl(){
  if (!currentUser || !hlDraft || hlSaving) return; hlRead();
  let okLen = true; hlDraft.forEach(function(x, i){ if (!(mpLenOk('hlT' + i, MP_LIMITS.hlTitle) & mpLenOk('hlB' + i, MP_LIMITS.hlBlurb))) okLen = false; }); if (!okLen) return;
  const d0 = curData[currentUser.uid] || { cities: [], trips: [] }; hlDraft.forEach(function(x){ if (x.link && x._kind !== 'keep' && !curHlLinkOk(d0, x.link)) x.link = null; }); /* رابط لا هدف له بين العام المحمَّل لا يُكتب (عدا القديم الذي أبقاه صاحبه) */
  const rows = hlDraft.filter(function(x){ return mpStripBidi(x.t || '').trim() || String(x.b || '').trim() || x.link; }); /* خانة تُركت فارغة كلها تسقط بصمت — وخانة فيها رابط أو نبذة بلا عنوان تُسأل عنه */
  if (rows.some(function(x){ return !mpStripBidi(x.t || '').trim(); })){ showToast('Each spot needs a title'); return; }
  const list = curHlSane(rows).map(function(x){ const o = { t: x.t }; if (x.b) o.b = x.b; if (x.link) o.link = x.link; return o; });
  const btn = document.getElementById('hlSaveBtn'); if (btn) btn.disabled = true; hlSaving = true; /* أثناء الحفظ: لا إضافة ولا حذف ولا نقل ولا حفظ ثانٍ — ما يُكتب بعدها كان يضيع عند إغلاق النافذة */
  try{ await mpData.profiles.merge(currentUser.uid, { spotlight: list.length ? list : mpData.fieldDelete(), displayName: mpData.fieldDelete() /* القاعدة ترفض ملفًا فيه displayName القديم — كحفظ الملف (r72u) */ }); }catch(e){ hlSaving = false; if (btn) btn.disabled = false; mpSwallow(e, 'spotlight save'); mpErrToast('Could not save', e); return; }
  const me = (curators || []).find(function(c){ return c.uid === currentUser.uid; }); if (me) me.spotlight = list; if (curPage && curPage.uid === currentUser.uid) curPage.spotlight = list;
  hlDraft = null; hlSaving = false; curHlCard = null; showToast('Spotlight saved ✓'); dashBack(); if (currentTab === 'Curators') renderCuratorsBody();
}
function curHeadHtml(u, d){
  const me = curIsMe(u); const cities = d.cities.map(function(c){ return c.name; }); const fc = curFollowers(u); const bio = String(u.bio || '').trim();
  const nPlaces = d.cities.reduce(function(a, c){ return a + c.count; }, 0);
  return '<div class="curidn"><div class="curtop"><div class="curwho"><div class="curnm2">' + mpU(curName(u)) + ' <span class="curvb">' + curMedal(14) + ' ' + CUR_BADGE + '</span></div>' + (u.tagline ? '<div class="curtag2">' + mpU(u.tagline) + '</div>' : (me ? '<div class="curtag2 dim">Add a tagline in your profile</div>' : '')) + '</div>' // r72q-1: الشعار تحت الاسم · لا مدن بالرأس
    + (me ? '<button type="button" class="curfollow me" onclick="openMyStats()">📊 My dashboard</button>' : '<button type="button" class="curfollow' + (curIsFollowing(u.uid) ? ' on' : '') + '" onclick="curToggleFollow(\'' + attrStr(u.uid) + '\', ' + (curIsFollowing(u.uid) ? 0 : 1) + ')">' + (curIsFollowing(u.uid) ? 'Following ✓' : '＋ Follow') + '</button>') + '</div>'
    + (bio ? '<div class="curvoice">' + mpU(bio) + '</div>' : '')
    + '<div class="curstats"><span>Top places <b>· ' + curTopPlaces(u, d, null).length + '</b></span>' + (fc !== null ? '<span>followers <b>· ' + fc + '</b></span>' : '') + '' + (function(){ const nEv = d.cities.concat(d.evCities || []).reduce(function(a, c){ return a + (curEvCache[u.uid + '__' + c.id] || []).length; }, 0); return nEv ? '<span>events <b>· ' + nEv + '</b></span>' : ''; })() /* r126: عدد فعالياته */ + '<span>cities <b>· ' + (d.cities.length + (d.evCities || []).length) + '</b></span><span>views <b>· ' + (u.viewCount || 0) + '</b></span><span>' + curAgo(u) + '</span></div>'
    + '<div class="cursmall">' + (me ? '<button type="button" class="curic" onclick="curOpenFollowers()">👥 Followers' + (curFollowers(u) !== null ? ' (' + curFollowers(u) + ')' : '') + '</button><button type="button" class="curic" onclick="openMyProfile()">✎ Edit profile</button><button type="button" class="curic" onclick="curSharePage(\'' + attrStr(u.uid) + '\')">📤 Share</button>' + (contactHref(u) ? '' : '<button type="button" class="curic" onclick="openMyProfile()">✉ Contact <span class="stage">add in profile</span></button>') : ((contactHref(u) ? '<a class="curic" href="' + attrVal(mpSafeHref(contactHref(u))) + '" target="_blank" rel="noopener" onclick="mpTrack.statsCurator(\'' + attrStr(u.uid) + '\', \'contact_click\')">✉ Contact</a>' : '<span class="curic">✉ Contact <span class="stage">not set</span></span>') + '<button type="button" class="curic" onclick="curSharePage(\'' + attrStr(u.uid) + '\')">📤 Share</button><button type="button" class="curic flag" onclick="openReport(\'profile\', \'' + attrStr(u.uid) + '\')" title="Report this profile">⚑</button>')) + '</div></div>'
    ;
}
function curChipsHtml(u, d){ // r72q-1 (قرار المالك): الشرائح مشتقة من اسم الحساب والمدينة المختارة لحظة الرسم
  const nm = curName(u); const poss = '<span dir="auto" class="curnm">' + escapeHtml(nm) + '</span><span class="en-only" data-noar>' + (/s$/i.test(nm) ? '’' : '’s') + '</span>'; const allEn = '<span class="en-only" data-noar>All </span>'; /* r123 (ق١٢-١٠-٠٢): الاسم كتابة مستخدم لا تُترجم · «’s» و«All» جزء إنجليزي لا مقابل له — يختفي في العربية (.en-only) والسطر الثاني يقول «جميع …» */ const nPlaces = d.cities.reduce(function(a, c){ return a + c.count; }, 0);
  const chip = function(id, top, sub, on){ return '<button type="button" class="curchip' + (curChip === id ? ' on' : '') + '" onclick="' + on + '"><b>' + top + '</b>' + sub + '</button>'; };
  const cityNow = curCity ? (curCityAny(d, curCity) || {}).name : null; const __evC = (d.evCities || []);
  return '<div class="curchips">'
    + chip('latest', poss, 'Latest update places', "curPickChip('latest')")
    + chip('places', allEn + poss, 'places lists · ' + d.cities.length, "curBrowse('" + attrStr(u.uid) + "', 'places')")
    + chip('trips', allEn + poss, 'trips · ' + d.trips.length, "curBrowse('" + attrStr(u.uid) + "', 'trips')")
    + '</div><div class="curchips two">'
    + '<button type="button" class="curchip big' + (curChip === 'cities' ? ' on' : '') + '" onclick="curCitiesChip()">Cities · ' + (d.cities.length + __evC.length) + '<span class="s">' + (cityNow ? mpU(cityNow) + ' ' : '') + (curCitiesOpen ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</span></button>'
    + '<input type="text" class="csel psearch cursearch" placeholder="Search places…" value="' + attrVal(curSearchQ) + '" oninput="curSearchQ = this.value; curRerenderPage()" autocomplete="off"></div>'
    + (curCitiesOpen ? pickerPanel({ id: 'curCities', bare: true, search: (d.cities.length + __evC.length) > 8, query: ((d.cities.length + __evC.length) > 8 ? curCityQ() : ''), filterPlaceholder: 'Type a city…' /* r134 (م-٨ — اقتراح المالك): بحث باسم المدينة حين تكثر المدن؛ تصفية لما هو محمَّل، بلا قراءة */, items: d.cities.concat(__evC, curIsMe(u) ? curMyRest(d) : []).sort(mpByName).map(function(c){ const t = curTripsIn(u.uid, c.id).length; return { id: c.id, name: c.name, alt: pickerCityAlt(c) /* r149 */, html: c.rest ? mpU(c.name) + escapeHtml(' · not on your page yet') : c.evOnly ? mpU(c.name) + escapeHtml(' · Events') : mpU(c.name) + escapeHtml(' · ' + c.count + (c.count === 1 ? ' place' : ' places') + ' · ' + t + (t === 1 ? ' trip' : ' trips')) /* r123: الاسم معزول والعدّ يُترجم */, selected: curCity === c.id }; }), onPick: 'curPickCityFromChip', emptyText: 'No public cities yet' }) : ''); /* r120 (ق١١-٢٤-٠٣): كل مدنه وبترتيب الأحرف — كانت تُقصّ عند ٢٠ بسطر «type to narrow» ولا خانة بحث في اللوحة، فما بعدها لا طريق إليه (قيس) */
}
function curPickChip(id){ curCityQClear(); curChip = id; curCity = null; curSearchQ = ''; curCitiesOpen = false; renderCuratorsBody(); }
function curCityQ(){ try{ return (__pk.curCities && curCityQFor === (curPage && curPage.uid)) ? String(__pk.curCities.query || '') : ''; }catch(_){ return ''; } } /* المراجعة المستقلة (٤): المكتوب لصفحة منتقٍ لا ينتقل إلى صفحة غيره، ولا يبقى مصفِّيًا لوحةً بلا خانة */
function curCityQClear(){ try{ if (__pk.curCities) __pk.curCities.query = ''; }catch(_){} curCityQFor = (curPage && curPage.uid) || null; }
let curCityQFor = null;
function curPickCityFromChip(id){ curCitiesOpen = false; curCityQClear(); /* r134: البحث لا يبقى مكتوبًا للفتح التالي */ curOpenCity(id); }
function curCitiesChip(){ if (curChip !== 'cities'){ curChip = 'cities'; curCitiesAuto = true; } else { curCitiesOpen = !curCitiesOpen; } renderCuratorsBody(); } // ر٧٢-أ-١ح
function curRerenderPage(){ const body = document.getElementById('curatorsBody'); const inp = body && body.querySelector('input.cursearch'); const pos = inp ? inp.selectionStart : null; renderCuratorsBody().then(function(){ const i2 = document.querySelector('#curatorsBody input.cursearch'); if (i2){ i2.focus(); if (pos !== null){ try{ i2.setSelectionRange(pos, pos); }catch(e){} } } }); }
function curNameRows(rows){ /* r148: تصفية قائمة المنتقين بالاسم المكتوب (curNameQ) — دالة تُختبر */ const q = mpSearchQ(curNameQ); return q ? rows.filter(function(u){ return mpSearchHas(curName(u), q) || mpSearchHas(u.nickname || '', q); }) : rows; }
function curSearchOn(){ /* r148: هل في خانة بحث الصفحة ما يُبحث به — بوابة واحدة للصفحة وللدليل */ return !!mpSearchQ(curSearchQ); }
function curSearchItems(d){ const q = mpSearchQ(curSearchQ); /* r148 (ق١٢-٢٨-٠٤): يقبل العربية */ const items = []; d.cities.forEach(function(c){ Object.keys(c.categories).forEach(function(cat){ ((c.categories[cat] && c.categories[cat].places) || []).forEach(function(pl){ if (pl && pl.name && mpSearchHas(pl.name, q)) items.push({ city: c, cat: cat, pl: pl }); }); }); }); return items; } /* خ-٦: البحث بالاسم من الفهرس ثم curHydrate */
function curSearchHtml(u, d, items){ let h = '<div class="ctx"><b>Search</b> · public places · "' + mpU(curSearchQ) + '"</div>'; return items.length ? h + curTopCardsHtml(u, items, true) : h + '<div class="mp-empty mini">No place matches</div>'; } // ر٧٢-أ-١د: بصف الآخرين الموحَّد
async function renderCuratorPage(body){
  const u = curPage; body.innerHTML = '<div class="mp-empty mini">Loading…</div>'; const d = await curLoadContent(u.uid); if (curPage !== u) return;
  if (curChip === null){ const __stamped = (d.cities || []).some(function(c){ return Object.keys(c.categories || {}).some(function(k){ return ((c.categories[k] && c.categories[k].places) || []).some(function(pl){ return pl && pl.updatedAt; }); }); }); curChip = __stamped ? 'latest' : 'cities'; curCitiesAuto = (curChip === 'cities'); } // ر٧٢-أ-١ح: الافتراضي Latest 10 إن وُجدت مختارات، وإلا Cities
  if (curChip === 'cities' && curCitiesAuto){ curCitiesAuto = false; curCitiesOpen = !curCity && (d.cities.length + (d.evCities || []).length) > 0; } // ر٧٢-أ-١هـ: تُفتح تلقائيًّا مرة عند اختيار الشريحة، وإعادة الضغط تطويها
  let h = '<div class="headrow" style="margin:2px 0 8px;"><button type="button" class="backchip" onclick="curBack()">← Curators</button></div>';
  const __hc = await curHlCardItem(u, d); if (curPage !== u) return; h += curHeadHtml(u, d) + curHlHtml(u, d, __hc) + curChipsHtml(u, d); /* r128 (ق١٢-١٨-٠٥): السطر التوضيحي بصيغتيه حُذف */ /* r126: Spotlight تحت بطاقة الهوية وفوق الشرائح */
  if (curSearchOn()){ const __it = await curHydrate(u.uid, curSearchItems(d)); if (curPage !== u) return; h += curSearchHtml(u, d, __it); }
  else if (curCity){ await curEnsureCity(u.uid, curCity); await curLoadNotes(u.uid, curCity); const __c = curCity; const __evs = await curEvLoad(u.uid, __c); if (curPage !== u || curCity !== __c) return; /* r126 (المراجعة المستقلة ٩): رسمٌ قديم لا يضع فعاليات مدينة تحت أخرى */ h += curCityScreenHtml(u, d, curCity, true, __evs); } /* خ-٦: المدينة تُركَّب عند فتحها */ // ر٧٢-أ-١ح · r72p: الرأي يُقرأ قبل الرسم
  else if (curChip === 'latest'){ const __lt = await curHydrate(u.uid, curLatestItems(d)); if (curPage !== u) return; h += curLatestSecHtml(u, d, __lt); }
  else if (curChip === 'cities'){ h += '<div class="ctx"><b>Cities</b> · ' + (d.cities.length + (d.evCities || []).length) + ' · pick a city above</div>'; }
  body.innerHTML = h;
}
function curOpenCity(cityId){ curCity = cityId; curChip = 'cities'; curCitiesOpen = false; renderCuratorsBody(); }
function curTopPlaces(u, d, cityId){ // ر٧٢-أ-١د: العلامة داخل المكان بقائمته — تجميع بالفرعي
  const out = []; d.cities.forEach(function(c){ if (cityId && c.id !== cityId) return; Object.keys(c.categories).forEach(function(cat){ ((c.categories[cat] && c.categories[cat].places) || []).forEach(function(pl){ if (pl && pl.topPlace && (pl.name || pl.url)) out.push({ city: c, cat: cat, pl: pl }); }); }); }); return out;
}
function curTopCardsHtml(u, items, withCity){ // بطاقات مجمَّعة (المدينة · الفرعي · العدد · Open list →) وصف الآخرين بكل مكان (+ ✎ Edit لصاحبها)
  const groups = {}; items.forEach(function(it){ const k = it.city.id + '|' + it.cat; (groups[k] = groups[k] || { city: it.city, cat: it.cat, places: [] }).places.push(it.pl); });
  const me = curIsMe(u);
  return Object.values(groups).map(function(g){ const meta = plCatsAll().find(function(c){ return c.id === g.cat; }); const sub = (meta && meta.name) || g.cat;
    const right = '<button type="button" class="go" onclick="curBrowse(\'' + attrStr(u.uid) + '\', \'places\', \'' + attrStr(g.city.id) + '\')">Open list →</button>';
    const cards = g.places.map(function(pl){ return othersPlaceRowHtml(pl, { uid: u.uid, nickname: u.nickname }, g.city, g.cat, g.city.id, me ? "curEditPlace('" + attrStr(g.city.id) + "', '" + attrStr(g.cat) + "', '" + attrStr(pl.id || '') + "')" : '', { onMap: "curPlaceMap('" + attrStr(u.uid) + "', '" + attrStr(g.city.id) + "', '" + attrStr(pl.id || pl.url) + "')" }); }).join('');
    return placeGroupHtml({ mpHtml: true, html: withCity ? '<span>Subcategory:</span> <span>' + escapeHtml(sub) + '</span> · <span>City:</span> <span>' + mpU(g.city.name) + '</span>' : escapeHtml(sub) }, g.places.length > 1 ? g.places.length : null, right, cards); }).join(''); /* r126 (ق١٢-١٦-١٤): في «آخر الأماكن تحديثًا» الرأس يسمّي ما يعرضه — التصنيف الفرعي ثم المدينة */ // r72r-1: المجموعة الموحَّدة (لا ازدواج للعاجي)
}
function curLatestItems(d){ /* خ-٦: الاختيار من الفهرس (up = ختم التعديل وحده) — ثم curHydrate يقرأ مستندات التصنيفات المعنية فقط */ const items = []; (d.cities || []).forEach(function(c){ Object.keys(c.categories || {}).forEach(function(cat){ ((c.categories[cat] && c.categories[cat].places) || []).forEach(function(pl){ if (pl && (pl.name || pl.url) && pl.updatedAt) items.push({ city: c, cat: cat, pl: pl }); }); }); }); items.sort(function(a, b){ return (b.pl.updatedAt || 0) - (a.pl.updatedAt || 0); }); return items.slice(0, 10); }
function curLatestSecHtml(u, d, top){ /* r148: سطر الحال ثم البطاقات — دالة واحدة ترسمها الصفحة والدليل */ return '<div class="ctx"><b>Latest update places</b> · last 10 added or edited · all cities · newest first</div>' + curLatestHtml(u, d, top); }
function curLatestHtml(u, d, top){ /* قرار المالك (٢ أكتوبر): أحدث الأماكن المحدَّثة فعلًا بختمها الزمني (لا القوائم ولا Top) — الأماكن القديمة بلا ختم خارجها */ return top.length ? curTopCardsHtml(u, top, true) : '<div class="mp-empty mini">' + (curIsMe(u) ? 'Places you add or edit from now on appear here, newest first' : 'No recently updated places yet') + '</div>'; }
const curNotesCache = {}; // r72p: رأي المدينة — uid__cityId → note|null (يُقرأ مرة بالجلسة، ويُصفَّر عند الحفظ والخروج)
async function curLoadNotes(uid, cityId){ const k = uid + '__' + cityId; if (k in curNotesCache) return curNotesCache[k]; let n = null; try{ n = await mpData.cityNotes.get(uid, cityId); }catch(e){ mpSwallow(e, 'city notes'); } curNotesCache[k] = n; return n; }
const CUR_NOTE_FIELDS = [['bestTime', 'Best time of year', 40], ['love', 'What I prefer', 80], ['knownFor', 'Known for', 80], ['returns', 'I return', 0]]; /* r123 (ق١٢-٠٩-٢٩ · ٣٠): What I love ← What I prefer (المفتاح love باقٍ) · حقل Why I prefer it حُذف */
/* ═══ r126 · Event — قسم Events في صفحة المنتقي للمدينة (ق١٢-٠٩-١١…١٦): مطوي (الاسم · شريحة الحال · التاريخ · More) · الجارية ثم القادمة بالأقرب · المنتهية خلف سطر «Ended · N» · للمنتقي ＋ Add event وEdit · يختفي عند الزائر إن كان فارغًا ═══ */
let curEvEnded = false;
const curEvCache = {}; /* uid__cityId → قائمة الفعاليات (تُقرأ مرة بالجلسة؛ تُحدَّث عند الحفظ والحذف وتُمسح عند الخروج) */
let curEvAll = {}; /* uid ⇒ فعالياته كلها محمَّلة (curLoadContent) — مدينة بلا مدخل = بلا فعاليات، بلا قراءة */
function curMyRest(d){ /* r127 (ق١٢-١٨-٠١): لصاحب الصفحة — مدنه المنشأة التي ليست على صفحته بعد (بلا قائمة عامة ولا فعالية): يختارها من شريحة المدن ليضيف فعالية. الزائر لا يراها */ if (!d || !d._mine) return []; const shown = {}; (d.cities || []).concat(d.evCities || []).forEach(function(c){ shown[c.id] = true; }); return (typeof cityListAllCities === 'function' ? cityListAllCities() : []).filter(function(c){ return c && c.id && !shown[c.id] && !(typeof pendingCity !== 'undefined' && pendingCity && pendingCity.id === c.id); }).map(function(c){ return { id: c.id, name: c.name, count: 0, categories: {}, evOnly: true, rest: true, _full: true }; }); }
function curCityPub(d, id){ return (d && ((d.cities || []).find(function(x){ return x.id === id; }) || (d.evCities || []).find(function(x){ return x.id === id; }))) || null; } /* ما يراه الزائر من مدن الصفحة */
function curCityAny(d, id){ return (d && ((d.cities || []).find(function(x){ return x.id === id; }) || (d.evCities || []).find(function(x){ return x.id === id; }) || curMyRest(d).find(function(x){ return x.id === id; }))) || null; }
function curEvCitySync(uid, cityId){ /* مدن «الفعاليات وحدها» في صفحة المنتقي تتبع ما في الذاكرة: تدخل حين يكون للمدينة فعالية وليست بين قوائمه العامة، وتخرج حين تفرغ */ const d = curData[uid]; if (!d) return; d.evCities = d.evCities || []; const evs = curEvCache[uid + '__' + cityId] || []; const inLists = (d.cities || []).some(function(c){ return c.id === cityId; }); const at = d.evCities.findIndex(function(c){ return c.id === cityId; }); const want = evs.length > 0 && !inLists;
  if (want && at < 0){ const nm = (typeof cityNameOf === 'function') ? cityNameOf(cityId) : cityId; const cn = (evs.find(function(e){ return e && typeof e.cn === 'string' && e.cn; }) || {}).cn; d.evCities.push({ id: cityId, name: (nm && nm !== cityId) ? nm : (cn || cityId), count: 0, categories: {}, evOnly: true, _full: true }); } else if (!want && at >= 0){ d.evCities.splice(at, 1); if (!inLists && typeof curPage !== 'undefined' && curPage && curPage.uid === uid && curCity === cityId) curCity = null; /* مدينة الفعاليات وحدها فرغت: الصفحة تعود إلى اختيار المدينة لا إلى «City not found» */ } }
/* r134 (م-٦): «Pin on map» من بطاقة مكان في عرض التصنيف بالمجتمع — القائمة تُقرأ كاملة أولًا (قراءة واحدة، وتُحفظ للجلسة) ثم تُفتح الخريطة بأماكنها؛ مكان بلا دبوس فعلًا يُقال، ولا تُفتح خريطة فارغة */
const cmDirMapMem = {}; let cmDirMapBusy = false;
async function cmDirPlaceMap(owner, cityId, focusId, focusName){
  const key = owner + '_' + cityId; if (cmDirMapBusy){ showToast('One moment — the map is opening'); return false; } let cats = cmDirMapMem[key]; const __who = currentUser ? currentUser.uid : null, __gen = mpSessionGen, __tab = (typeof currentTab !== 'undefined') ? currentTab : null;
  if (!cats){ cmDirMapBusy = true; try{ const full = await mpData.cityLists.get(owner, cityId); /* المراجعة المستقلة (٥): قراءة عادت بلا تصنيفات (قائمة صارت خاصة أو محجوبة) أو ناقصة لا تُحفظ ولا تُعدّ «بلا دبوس» */ if (full && full.categories && typeof full.categories === 'object' && full._unreadable !== true && Object.keys(full.categories).length) cats = cmDirMapMem[key] = full.categories; }catch(e){ mpSwallow(e, 'community map'); } finally { cmDirMapBusy = false; } }
  if (__gen !== mpSessionGen || __who !== (currentUser ? currentUser.uid : null) || (__tab !== null && typeof currentTab !== 'undefined' && currentTab !== __tab)) return false; /* خرج أو بدّل الشاشة أثناء القراءة: لا خريطة فوق شاشة أخرى */
  if (!cats){ showToast('Could not open the map — open the list and try from there'); return false; }
  const catOf = new Map(), srcOf = new Map(), places = []; Object.keys(cats).forEach(function(k){ ((cats[k] || {}).places || []).forEach(function(p){ if (!p) return; places.push(p); catOf.set(p, k); if (currentUser && owner !== currentUser.uid) srcOf.set(p, { cityId: cityId, catId: k, list: key }); }); });
  const f = places.find(function(p){ return !!focusId && (p.id === focusId || p.url === focusId); }) || (focusName ? places.find(function(p){ return p.name === focusName; }) : null); /* صف فهرس بلا معرّف (قائمة قديمة): بالاسم */ if (!f || !(f.geo && typeof f.geo.lat === 'number')){ showToast('No pin for this place yet'); return false; }
  focusId = f.id || f.url; const r = (cmCache.lists && cmCache.lists[key]) || {}; await openContextMap(places, (r.nickname ? mpUt(r.nickname) : 'User') + ' · ' + mpUt(r.cityName || cityId), focusId, catOf, srcOf); try{ if (typeof ctxMap !== 'undefined' && ctxMap) mpCountListOpen(owner, cityId, 'community', mpListIsPublic(owner, cityId)); }catch(e){ mpSwallow(e, 'count map open'); } /* r135 (ق١٢-٢١-١٢): الخريطة تعرض أماكن القائمة كلها — فتحُها من فرز التصنيف فتحٌ للقائمة: يمرّ بنقطة العدّ الواحدة (مرة في الزيارة، فلا يُعدّ ثانية إن فُتحت القائمة بعدها). بعد نجاح القراءة ووجود الدبوس وقيام الخريطة فقط (المراجعة المستقلة ٦: خريطة لم تُحمَّل لا تُعدّ) */ return true; }
/* r134 (م-١٥): منتقٍ موقوف (held يكتبها الإيقاف على ملفه العام) لا يظهر في واجهة المنتقين ولا تفتح صفحته لغير مالك التطبيق */
function curVisible(list){ const own = (typeof isOwner !== 'undefined' && isOwner === true); return (list || []).filter(function(u){ return !!u && (own || u.held !== true); }); }
let curPlaceMapBusy = false; /* r132: ضغطة ثانية أثناء إكمال المدينة لا تفتح قراءة ثانية ولا خريطتين */
async function curPlaceMap(uid, cityId, focusId){ /* r131 (ملاحظة المالك ١٩ ديسمبر: «Pin on map» من بطاقة في صفحة المنتقي يفتح خريطة بلا دبوس): الأماكن من بيانات الصفحة المحمَّلة نفسها — كانت البلاطة تنادي cmOpenPersonCityMap، وهذه تقرأ viewingUserCities التي لا تُملأ إلا عند فتح «All places» وتُفرَّغ عند الرجوع */
  const d = curData[uid], c = d && (d.cities || []).find(function(x){ return x && x.id === cityId; }); if (!c){ showToast('Could not open the map — open the list and try from there'); return false; }
  if (c._full === false){ /* r132 (ملاحظة المالك ٢٠ ديسمبر: الدبوس لا يظهر من «Latest updates» إلا لمدينة سبق فتحها): المدينة تأتي من الفهرس الخفيف بلا إحداثيات حتى تُختار — تُكمَّل هنا أولًا (القراءة نفسها التي يجريها فتح المدينة، مرة بالجلسة) ثم تُفتح الخريطة؛ مدينة مكتملة تبقى بلا انتظار */
    if (curPlaceMapBusy) return false; curPlaceMapBusy = true; try{ await curEnsureCity(uid, cityId); }finally{ curPlaceMapBusy = false; }
    if (c._full !== true || curData[uid] !== d){ showToast('Could not open the map — open the list and try from there'); return false; } /* القراءة تعذّرت أو الصفحة أُعيد تحميلها أثناء الانتظار: يُقال، ولا تُفتح خريطة بلا دبابيس */ }
  const catOf = new Map(), srcOf = new Map(); const places = Object.keys(c.categories || {}).flatMap(function(k){ const ps = ((c.categories[k] || {}).places || []); ps.forEach(function(p){ catOf.set(p, k); }); return ps; });
  if (currentUser && uid !== currentUser.uid) places.forEach(function(p){ srcOf.set(p, { cityId: cityId, catId: catOf.get(p), list: uid + '_' + cityId }); });
  const u = (curators || []).find(function(x){ return x && x.uid === uid; }) || ((curPage && curPage.uid === uid) ? curPage : {}); openContextMap(places, (u.nickname ? mpUt(u.nickname) : 'User') + ' · ' + mpUt(c.name || ''), focusId, catOf, srcOf); return true; }
function curEvMap(uid, cityId, evId){ /* Pin on map لفعالية: خريطتنا على دبوسها وحده — ليست من أماكن المدينة */ const p = (curEvCache[uid + '__' + cityId] || []).find(function(x){ return x && x.id === evId; }); if (!p || !p.geo || typeof p.geo.lat !== 'number') return false; openContextMap([p], mpUt(p.name || 'Event'), p.id, new Map(), new Map()); return true; }
async function curEvLoad(uid, cityId, fresh){ const k = uid + '__' + cityId; if (!fresh && (k in curEvCache)) return curEvCache[k]; if (!fresh && curEvAll[uid]) return []; let list = []; try{ list = await mpData.events.get(uid, cityId); }catch(e){ mpSwallow(e, 'events read'); if (fresh) throw e; /* المحرّر لا يبني على قراءة فاشلة */ return []; /* ولا تُحفظ في الذاكرة — الفتح التالي يقرأ من جديد */ } curEvCache[k] = list; return list; }
function mpEvOpenCount(uid, evId){ /* r126 (ق١٢-١٧-١١): زائر فتح فعالية — مرة لكل فعالية في الجلسة، وصاحبها لا يُعدّ */ try{ if (!currentUser || currentUserSuspended || !uid || uid === currentUser.uid) return false; mpTrack.statsCurator(uid, 'event_open'); return true; /* r155 (ق١٢-٣١-٢٢): كل فتح يُعدّ */ }catch(e){ mpSwallow(e, 'event open count'); return false; } }
function curEvCardHtml(u, c, p, today){ const me = curIsMe(u); const chip = mpEvChip(p, today), k = mpEvState(p, today).k; const dates = mpEvDatesHtml(p);
  const picks = (p.picks || []).filter(function(x){ return x && x.name; }).map(function(x){ return '<div class="ev-item"><b>' + mpU(String(x.name)) + '</b>' + (typeof x.text === 'string' && x.text ? '<span>' + mpU(x.text) + '</span>' : '') + '</div>'; }).join('');
  const more = (p.about ? '<div class="pc-val" dir="auto">' + escapeHtml(p.about) + '</div>' : '') + (picks ? '<div class="pc-lab">Picks</div>' + picks : '') + (p.note ? '<div class="pc-note" dir="auto">' + escapeHtml(p.note) + '</div>' : ''); /* الترتيب خلف More: التعريف · Picks (الاسم ثم سطره) · الملاحظة */
  return othersPlaceRowHtml(Object.assign({}, p, { picks: [], note: '', nolist: true }), { uid: u.uid, nickname: u.nickname }, c, MP_EVENT_CAT, c.id, me ? "plEvOpen('" + attrStr(c.id) + "', '" + attrStr(p.id || '') + "')" : '', { ev: true, onMap: "curEvMap('" + attrStr(u.uid) + "', '" + attrStr(c.id) + "', '" + attrStr(p.id || '') + "')", noView: true, tileAttrs: me ? '' : ' data-mpev="' + attrVal(u.uid) + '" data-mpevid="' + attrVal(p.id || '') + '"', /* الفعالية خارج عدّادات الأماكن (لا data-mplist ولا data-mpview) ولها عدّادها event_open */ status: chip ? '<span class="ev-chip ' + k + '">' + chip + '</span>' : '', subLine: dates ? '<div class="ev-dates">' + dates + '</div>' : '', extraLines: more })
    + ((!me && typeof isOwner !== 'undefined' && isOwner) ? '<button type="button" class="evdel" onclick="curEvAdminDelete(\'' + attrStr(u.uid) + '\', \'' + attrStr(c.id) + '\', \'' + attrStr(p.id || '') + '\')">🗑 Remove event</button>' : ''); /* r126 (ق١٢-١٧-١٦ ٣): مالك التطبيق يحذف الفعالية من الخادم فعلًا — الحجب عند العرض لا يكفي لمخزن يقرؤه كل مسجَّل */ }
async function curEvAdminDelete(uid, cityId, evId){ if (!(typeof isOwner !== 'undefined' && isOwner) || !currentUser) return false; let list; try{ list = await mpData.events.raw(uid, cityId); }catch(e){ mpErrToast('Could not load', e); return false; } const obj = (list || []).find(function(p){ return p && p.id === evId; }); if (!obj){ showToast('That event is no longer there'); curEvCache[uid + '__' + cityId] = mpData.events._read(uid, cityId, { events: list || [] }); curEvCitySync(uid, cityId); renderCuratorsBody(); return false; }
  if (!(await mpConfirm('It is removed from the curator’s page for everyone. This cannot be undone.', { title: '🗑 Delete "' + (obj.name ? mpUt(obj.name) : 'this event') + '"?', ok: 'Delete', danger: true }))) return false;
  let next; try{ const now = await mpData.events.raw(uid, cityId); /* قراءة ثانية بعد التأكيد (المراجعة المستقلة): ما أضافه المنتقي والورقة مفتوحة لا يُمحى */ if (!now){ showToast('That event is no longer there'); delete curEvCache[uid + '__' + cityId]; curEvCitySync(uid, cityId); renderCuratorsBody(); return false; } next = now.filter(function(p){ return !(p && p.id === evId); }); await mpData.events.save(uid, cityId, next); }catch(e){ mpSwallow(e, 'event delete'); mpErrToast('Could not delete', e); return false; } curEvCache[uid + '__' + cityId] = mpData.events._read(uid, cityId, { events: next }); curEvCitySync(uid, cityId); showToast('Event deleted'); renderCuratorsBody(); return true; }
function curEvSectionHtml(u, c, evs){ const me = curIsMe(u); const today = mpEvToday(); const g = mpEvSort(evs, today); if (curEvFocus){ const f = curEvFocus; curEvFocus = null; if ((evs || []).some(function(p){ return p && p.id === f; })){ plCardOpen['others:' + f] = true; if (!me) mpEvOpenCount(u.uid, f); /* (١١) فتحها من Spotlight فتحٌ للفعالية أيضًا */ if (g.ended.some(function(p){ return p.id === f; })) curEvEnded = true; } } /* فُتحت من Spotlight: بطاقتها مبسوطة، والمنتهية يُكشف سطرها */ if (!g.live.length && !g.ended.length && !me) return '';
  let h = '<div class="evsec"><div class="pg-head"><span class="pg-title">Events' + (g.live.length ? ' <span class="pg-n">' + g.live.length + '</span>' : '') + '</span>' + (me ? '<button type="button" class="go" onclick="plEvOpen(\'' + attrStr(c.id) + '\')">＋ Add event</button>' : '') + '</div>';
  if (!g.live.length && !g.ended.length) h += '<div class="mp-empty mini">No events yet — add a bazaar, a festival, a season.</div>';
  h += g.live.map(function(p){ return curEvCardHtml(u, c, p, today); }).join('');
  if (g.ended.length) h += '<button type="button" class="hl-more" onclick="curEvEnded = !curEvEnded; renderCuratorsBody()"><span>Ended</span> · ' + g.ended.length + ' <span class="arr">' + (curEvEnded ? '⌃' : '›') + '</span></button>' + (curEvEnded ? g.ended.map(function(p){ return curEvCardHtml(u, c, p, today); }).join('') : '');
  return h + '</div>'; }
function curCityScreenHtml(u, d, cityId, inline, evs){ // r72q-1: الشرائح مشتقة من اسم المدينة · الرأي نصًّا ثم سطور «عنوان: قيمة» للمكتوب فقط · للزائر بلا رأي: الاسم فقط
  const c = curCityAny(d, cityId); if (!c) return '<div class="mp-empty mini">City not found</div>';
  const trips = curTripsIn(u.uid, cityId); const me = curIsMe(u); const tops = curTopPlaces(u, d, cityId); const cn = mpU(c.name);
  const n = curNotesCache[u.uid + '__' + cityId] || null; const has = !!(n && (n.text || CUR_NOTE_FIELDS.some(function(f){ return n[f[0]]; })));
  const retLabel = { yes: 'Yes — I keep coming back', sometimes: 'Sometimes', no: 'Not really' };
  const line = function(key, l){ const v = n && n[key]; if (!v) return ''; return '<div><b>' + l + '</b> ' + ((key === 'returns' && retLabel[v]) ? escapeHtml(retLabel[v]) : mpU(v)) /* r123: ما كتبه المنتقي يُعزل، وتسمية «I return» من الكود تُترجم */ + '</div>'; };
  return '<div class="curcitycard"><div class="cn">' + cn + (me ? '<button type="button" class="act curedit" onclick="openCityNotesEditor(\'' + attrStr(cityId) + '\')">✎ ' + (has ? 'Edit' : 'Write') + '</button>' : (has ? '<button type="button" class="act curedit flag" onclick="openReport(\'notes\', \'' + attrStr(u.uid + '__' + cityId) + '\')" title="Report these notes">⚑</button>' : '')) + '</div>' // r72t (M4.26 ٦): بلاغ على الرأي
    + ((has || me) ? ((has && n.text) ? '<div class="ci">' + mpU(n.text) + '</div>' : (me ? '<div class="ci dim">Your impression of the city — what you love and when to go</div>' : '')) + (has ? '<div class="curlines">' + CUR_NOTE_FIELDS.map(function(f){ return line(f[0], f[1]); }).join('') + '</div>' : '') : '') + '</div>'
    + (c.evOnly ? curEvSectionHtml(u, c, evs) /* مدينة بفعالياتها وحدها — لا مبدّل أماكن ورحلات لقائمة غير موجودة */ : '<div class="cursw3"><button type="button" class="c on"><small>' + cn + '</small>Top places · ' + tops.length + '</button><button type="button" class="c" onclick="curBrowse(\'' + attrStr(u.uid) + '\', \'places\', \'' + attrStr(cityId) + '\')"><small>' + cn + '</small>All places · ' + c.count + '</button><button type="button" class="c" onclick="curBrowse(\'' + attrStr(u.uid) + '\', \'trips\', \'' + attrStr(cityId) + '\')"><small>' + cn + '</small>All trips · ' + trips.length + '</button></div>' // r72q-2 (قرار المالك): سطران — اسم المدينة ثم الفعل بعدده بـ#
    + (tops.length ? curTopCardsHtml(u, tops, false) : '<div class="mp-empty mini">' + (me ? 'Mark places with ★ Top place in your list and they appear here.' : 'No top places in ' + cn + ' yet') + '</div>') + curEvSectionHtml(u, c, evs) /* r128 (ق١٢-١٨-٠٥): الفعاليات تحت شرائح المدينة وقائمة «الأفضل» */);
}
async function openCityNotesEditor(cityId){ // r72q-1: بقشرة نوافذ التطبيق — عنوان وسطر الغرض · كل حقل بعنوانه وحدّه وتلميح مثال · I return شرائح
  if (!currentUser) return; const n = (await curLoadNotes(currentUser.uid, cityId)) || {}; const cname = (curData[currentUser.uid] && (curCityAny(curData[currentUser.uid], cityId) || {}).name) || cityNameOf(cityId);
  const ex = { bestTime: 'e.g. late September', love: 'e.g. breakfast houses · ferries at sunset', knownFor: 'e.g. fika · design' };
  document.getElementById('formTitle').textContent = '✎ ' + mpUt(cname) + ' — your notes'; document.getElementById('formSub').textContent = 'Shown to every visitor of your ' + mpUt(cname) + ' page · all optional'; /* r123: اسم المدينة معزول */
  document.getElementById('formBody').innerHTML = '<label class="flabel">Your impression <span class="dim">· ≤ 300</span></label><textarea id="cnText" class="modal-input" rows="3" placeholder="e.g. Quiet in May, alive in August.">' + escapeHtml(n.text || '') + '</textarea>'
    + CUR_NOTE_FIELDS.filter(function(f){ return f[0] !== 'returns'; }).map(function(f){ return '<label class="flabel">' + f[1] + ' <span class="dim">· ≤ ' + f[2] + '</span></label><input type="text" id="cn_' + f[0] + '" class="modal-input" placeholder="' + attrVal(ex[f[0]] || '') + '" value="' + attrVal(n[f[0]] || '') + '">'; }).join('')
    + '<label class="flabel">I return</label><div class="chiprow">' + ['yes', 'sometimes', 'no'].map(function(v){ return '<button type="button" class="chip cn-ret' + ((n.returns || '') === v ? ' on' : '') + '" data-v="' + v + '" onclick="cnPickReturns(this)">' + ({ yes: 'Yes', sometimes: 'Sometimes', no: 'Not really' })[v] + '</button>'; }).join('') + '</div>';
  mpLenWatch('cnText', MP_LIMITS.impression); CUR_NOTE_FIELDS.forEach(function(f){ if (f[0] !== 'returns') mpLenWatch('cn_' + f[0], f[2]); }); /* r100-ج */
  formOnSave = function(){ saveCityNotes(cityId); }; document.getElementById('formBackdrop').classList.add('show');
}
function cnPickReturns(btn){ document.querySelectorAll('.cn-ret').forEach(function(b){ b.classList.toggle('on', b === btn && !b.classList.contains('on')); }); }
async function saveCityNotes(cityId){
  if (!(CUR_NOTE_FIELDS.filter(function(f){ return f[0] !== 'returns'; }).map(function(f){ return mpLenOk('cn_' + f[0], f[2]); }).concat([mpLenOk('cnText', MP_LIMITS.impression)]).every(Boolean))) return; /* r100-ج: كل الخانات تُعلَّم ثم يُرفض الحفظ */
  const data = {}; const t = (document.getElementById('cnText').value || '').trim().slice(0, 300); if (t) data.text = t;
  CUR_NOTE_FIELDS.forEach(function(f){ if (f[0] === 'returns') return; const v = (document.getElementById('cn_' + f[0]).value || '').trim().slice(0, f[2]); if (v) data[f[0]] = v; });
  const r = document.querySelector('.cn-ret.on'); if (r) data.returns = r.getAttribute('data-v');
  try{ await mpData.cityNotes.save(currentUser.uid, cityId, data); }catch(e){ mpSwallow(e, 'notes save'); mpErrToast('Could not save', e); return; }
  delete curNotesCache[currentUser.uid + '__' + cityId]; showToast('Notes saved ✓'); closeModalById('formBackdrop'); if (currentTab === 'Curators') renderCuratorsBody();
}
async function curEditPlace(cityId, catId, placeId){ // ✎ Edit: نافذة المكان القائمة على مكاني بقائمتي (بعد تحميل المدينة)
  if (!currentUser) return; plSessionCity = cityId; try{ await selectCityListCity(cityId); if (myCityListLoadedFor !== cityId) await loadMyCityList(cityId); /* r117-ج (وُجد بمحطته): المدينة مختارة وقائمتها لم تُحمَّل بعد (selectCityListCity تعود فورًا) — كان Edit يقول «Place not found» لمكان موجود */ }catch(e){}
  switchTab('Places'); const entry = userGetEntry(catId); const idx = ((entry && entry.places) || []).findIndex(function(q){ return q && q.id === placeId; });
  if (idx < 0){ showToast('Place not found in your list'); return; } openPlPlaceModal(catId, idx);
}
let curBrowseBusy = false; let personLayerOnly = null; // ر٧٢-أ-٢د: من شريحة المنتقي تُعرض القوائم فقط أو الرحلات فقط
async function curBrowse(uid, what, cityId){ // All places / All trips / Open list → : طبقة الشخص القائمة بالمجتمع بشريط «Browsing … — read only» وزر العودة إلى صفحته
  if (curBrowseBusy) return false; curBrowseBusy = true; // ر٧٢-أ-١ط: حارس ضغطتين + إشعار فوري
  curArchiveOf = uid; if (!cityId) curChip = what; /* ر٧٣-أب (٢): مع مدينة محددة تبقى الشريحة العليا على Cities (لا تظليل مزدوج) */ communityTab = (what === 'trips') ? 'trips' : 'places'; communityScreen = 'source'; personLayerOnly = (what === 'trips') ? 'trips' : 'places';
  logTiming('[CUR] browse ' + what + ' uid=' + String(uid).slice(0, 6) + (cityId ? ' city=' + cityId : ''));
  let timedOut = false;
  const __mem = !!(cityId && what === 'places' && ((curData[uid] && (curData[uid].cities || []).some(function(c){ return c.id === cityId && c._full; })) || (viewingUserUid === uid && (viewingUserCities || []).some(function(c){ return c.id === cityId && (c._full || (c._src && c._src._full)); })))); /* r109-ب: المدينة مركَّبة في ذاكرة صفحة المنتقي من قبل — تُسلَّم بقراءة تحقق */
  if (cityId && what === 'places'){ try{ await curEnsureCity(uid, cityId); }catch(_){ } } /* خ-٦: المدينة المفتوحة تُركَّب كاملة قبل تسليمها لطبقة المجتمع · ب-٢-١: فتح من صفحة المنتقي يُعدّ open_curator · r122 (ع١): عدّه في نقطة العدّ الواحدة بعد تحميل الطبقة (أسفل) */
  const __loaded = (viewingUserUid === uid && viewingUserData && Array.isArray(viewingUserCities) && viewingUserCities.length) || curPrimeLayerFromCurator(uid); /* ر٧٣-أب (٢) — السبب الجذري للبطء: طبقة المجتمع كانت تعيد قراءة كل قوائم الشخص (قائمة + ٢٧ مستندًا لكل مدينة) رغم أن صفحة المنتقي حمّلتها؛ الآن تُبنى من بيانات المنتقي المحمَّلة بلا قراءة */
  try{ if (__loaded){ viewingCommunityTripId = null; try{ await ensureListBookmarks(); await ensureTripSaves(); }catch(_){} } else await Promise.race([(cmArriveDoor = 'curator', cmCarrier = true, viewCommunityUser(uid)) /* r121: الباب يُعلنه موضع الفتح */, new Promise(function(r){ setTimeout(function(){ timedOut = true; r(); }, 15000); })]); if (cityId){ communityViewingCityId = cityId; communityUserLayer = (what === 'places') ? cityId : null; communityUserTripsCity = (what === 'trips') ? cityId : ''; if (what === 'places'){ cmOpenMark(cityId, { fresh: !__mem, memory: __mem }); if (!timedOut) mpCountListOpen(uid, cityId, 'curator', mpListIsPublic(uid, cityId)); /* r122 (ع١): «Open list →» من صفحة المنتقي — كان يكتب الباب والحدث وحدهما، بلا رقم المرّات ولا مشاهد الأسبوع ولا عدّ الحساب */ } } else { communityUserLayer = null; communityUserTripsCity = ''; } }catch(e){ mpSwallow(e, 'curator browse'); mpErrToast('Could not open', e); try{ logTiming('[CM] open failed · step ' + vcuStep); }catch(_){} /* r100-د */ logTiming('[CUR] browse failed: ' + ((e && (e.code || e.message)) || e) + ' step=' + vcuStep); }
  if (timedOut){ showToast('Slow connection · stuck at step ' + vcuStep + ' — showing what loaded'); logTiming('[CUR] browse timeout step=' + vcuStep); } // ر٧٢-أ-٢ز: لا انتظار صامتًا
  try{ switchTab('Community'); if (cityId && HOSTED.Community) renderCommunityModal(); } finally { curBrowseBusy = false; }
  return true; /* r126: المنادي يعرف أن التصفح جرى فعلًا */
}
function curArchiveBannerHtml(){ if (!curArchiveOf || !viewingUserUid || viewingUserUid !== curArchiveOf) return ''; const u = (curators || []).find(function(x){ return x.uid === curArchiveOf; }); return '<div class="curbrowse">👁 Browsing ' + mpU(u ? curName(u) : 'a curator') + "'s " + (communityTab === 'trips' ? 'trips' : 'places') + ' — read only<button type="button" class="bk" onclick="curArchiveBack()">← Curator page</button></div>'; }
function curArchiveBack(){ const uid = curArchiveOf; curArchiveOf = null; personLayerOnly = null; viewingUserUid = null; viewingUserData = null; curPage = (curators || []).find(function(x){ return x.uid === uid; }) || null; switchTab('Curators'); } // r72r-1: تبقى الشريحة والمدينة كما كانتا
// لوحة My Dashboard (المرجع ٦/ز) — بطبقتيها؛ البلاطات المؤجلة بوسمها (الشكل كامل، التفعيل تدريجي)
/* ═══ ب-٢-٢-أ٢ (المسودة v3 · ٢): Settings — تدمج My account وPreferences في نافذة واحدة بالقشرة: Account (Nickname · Password · Email بحالتيه) · Preferences (Home screen · Export language موسومة) · Session (Log out) · Danger zone (Delete). Back = الدرج · الأبواب الخارجية تعود إليها عند الإغلاق ═══ */
function settingsDoor(icon, label, right, on, cls){ if (cls === 'plain') return '<div class="dash-door plain"><span>' + icon + ' ' + label + '</span><span>' + (right || '') + '</span></div>'; return '<button type="button" class="dash-door' + (cls ? ' ' + cls : '') + (on ? '' : ' dim') + '" ' + (on ? 'onclick="' + on + '"' : 'disabled') + '><span>' + icon + ' ' + label + '</span><span>' + (right || '') + '</span></button>'; }
function settingsOpen(fn){ /* باب خارج القشرة (Password · Delete): تُغلق القشرة ثم تُفتح النافذة وتعود إلى Settings عند إغلاقها (✕ يغلق الكل) */ closeModalById('dashBackdrop'); mpOpenThen(fn, openSettings); }
function openSettings(){
  if (!currentUser){ openAuthModal(); return; }
  const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return;
  const name = (userListData && userListData.nickname) || '—'; const email = currentUser.email || '—'; const verified = !!currentUser.emailVerified;
  let h = '<div class="gsec">Account</div>'
    + settingsDoor('👤', 'Nickname', mpU(name) + ' ›', 'settingsOpen(chooseNickname)')
    + settingsDoor('🔑', 'Password', 'change ›', "settingsOpen(openChangePassword)") /* r121 (ب-٧) */
    + (verified ? settingsDoor('✉️', 'Email<small class="dsub">' + mpU(email) + '</small>', '<span class="ok">✓ Verified</span>', null, 'plain') : settingsDoor('✉️', 'Email<small class="dsub">' + mpU(email) + '</small>', '<span class="no">Not verified · Resend ›</span>', 'resendVerification()'))
    + ((typeof mpWarnDoc !== 'undefined' && mpWarnDoc) ? settingsDoor('⚠️', 'Content warning' + (mpWarnDoc.count > 1 ? ' ×' + Number(mpWarnDoc.count) : '') + '<small class="dsub" dir="auto">' + escapeHtml(mpWarnLine(mpWarnDoc)) + '</small>', 'Content rules ›', "settingsOpen(function(){ openPolicyModal('rules'); })") : '') /* r120 (ق١١-٢٤-١٥ و): الإنذار يبقى سطرًا هنا */
    + '<div class="gsec">Preferences</div>'
    + settingsDoor('🏠', 'Home screen', escapeHtml(homePrefLabel()) + ' ›', 'openHomeScreen()')
    + settingsDoor('🌐', 'Export language', 'English', null) /* r121 (ب-٦ · ق١١-٢٦-٠٤): السطر يبقى «English» بلا وسم الوعد */
    + '<div class="gsec">Session</div><button type="button" class="btn btn-ghost wide" onclick="confirmLogout()">🚪 Log out</button>'
    + '<div class="gsec">Danger zone</div>' + settingsDoor('🗑', 'Delete account', 'permanent ›', 'settingsOpen(openDeletePreview)', 'danger');
  dashSet('⚙️ Settings', function(){ closeModalById('dashBackdrop'); openAccountModal(); }); body.innerHTML = h; bd.classList.add('show');
}
async function resendVerification(){ // r72p (١٠): نداء واحد لخدمة المصادقة
  if (!currentUser){ openAuthModal(); return; }
  try{ await mpData.auth.sendVerification(); showToast('Verification email sent — check your inbox'); }catch(e){ mpSwallow(e, 'verify'); mpErrToast('Could not send', e); }
}
function drSyncCurator(){ // ب-٢-٢-أ٢ (المسودة v3-ج): الدرج — للمنتقي الشارة بالاسم وبند Followers بعدده؛ لغيره «⭐ Become a curator» بحالته (request · Pending · Accepted · Declined) · سطر البطاقة «N followers · My profile ›»
  const item = document.getElementById('drCuratorItem'); const fitem = document.getElementById('drFollowersItem'); const av = document.getElementById('accountName'); const sub = document.getElementById('accountSub'); if (!item) return;
  const prof = currentUser ? ((curators || []).find(function(c){ return c.uid === currentUser.uid; }) || null) : null;
  const me = !!(currentUser && (prof || (userListData && userListData.curatorSelf)));
  const fc = prof && typeof prof.followerCount === 'number' ? prof.followerCount : null;
  item.style.display = me ? 'none' : ''; if (fitem){ fitem.style.display = me ? '' : 'none'; const fcEl = document.getElementById('drFollowersCount'); if (fcEl) fcEl.textContent = fc !== null ? String(fc) : ''; } /* r155 (ق١٢-٣١-٥٥): السهم صار من البند نفسه لا من نصه */
  if (av){ const nm0 = (userListData && userListData.nickname) || ''; /* r123: الاسم من البيانات لا من نص الصفحة (كان يُقرأ منها ويُعاد) · الشارة وسام وكلمة تُترجم */ av.innerHTML = mpU(nm0 || '—') + (me ? ' <span class="curvb">' + curMedal(14) + ' ' + CUR_BADGE + '</span>' : ''); } try{ mpChipCurator(); }catch(_){} /* r120: قائمة المنتقين وصلت — الشريحة تتبعها */
  if (sub) sub.textContent = (me && fc !== null ? fc + (fc === 1 ? ' follower' : ' followers') + ' · ' : '') + 'My profile ›';
  if (!me && currentUser){ const st = document.getElementById('drCuratorStatus'); if (st) mpData.requests.mine(currentUser.uid).then(function(r){ st.textContent = (r ? (({ pending: 'Pending', accepted: 'Accepted', declined: 'Declined' })[r.status] || r.status) : 'request'); }).catch(function(){}); }
}
/* ═══ ب-٢-٢-أ · My stats (المسودة v2-أ · ٣ و٣-ب) — القراءة مفردة عبر mpData.stats · الأرقام من اليوم الأول · Δ٪ من اليوم الثامن (قرار ١٠-٠٩-٠٧) · للمالك عرض أي منتقٍ (uid) ═══ */
function msUnit(n, one, many){ return n === 1 ? one : (many || one + 's'); } /* r120 (ع٥-٥ · ع٥-١١): اسم المعدود بصيغة المفرد لواحد */
function msSum(rows, key){ return (rows || []).reduce(function(a, r){ return a + (Number(r && r[key]) || 0); }, 0); }
function msDayLabel(d){ const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return ''; return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1] + ' ' + Number(m[3]); }
const MP_IMPACT_PLACES = 40;    /* أقصى أماكن تُقرأ عدّاداتها في «Places people opened» (قراءة مستند لكل مكان) */
let msLast = null; let msPeriod = 1; /* r120 (ق١١-١٨-٢٣): فترة لوحتي — ١ · ٤ · ١٢ أسبوعًا */
/* r120 (ق١١-٢٤-٠٤): تقارير الحساب والقائمة والمكان — من بيانات الشاشة نفسها (msLast)، فلا رقم في التقرير يخالف شاشته */
/* ═══ r121 · أ-٢٤ · أ-٢٥: نماذج التقارير الأربعة — من أرقام شاشاتها المقروءة (msLast)، بلا قراءة عند التصدير ═══ */
function msL(key){ return function(lang){ return MS_T[lang][key]; }; } function rpL(key){ return function(lang){ return RP_T[lang][key]; }; }
function rpAccountDoc(ms){ const D = ms.D, n = D.n, p = D.p; const dl = function(k){ return (p && typeof n[k] === 'number' && typeof p[k] === 'number') ? n[k] - p[k] : null; }; const vv = function(x){ return (x === null || x === undefined) ? '—' : x; };
  const t = function(k, hero){ return { id: k, l: msL(k), v: vv(n[k]), d: dl(k), p: p ? p[k] : null, hero: !!hero }; }; const perL = function(lang){ return D.K > 1 ? RP_T[lang].weeks(D.K) : MS_T[lang].perL[D.pi]; }; /* r121 (أ-٢٧): أرقام التقرير كلها بصورة واحدة — كانت «٤ أسابيع» بأرقام هندية بجانب «1 – 28 نوفمبر 2026» */
  const per = function(lang){ return (D.all ? rpDate(D.all.from, lang) + ' – ' + rpDate(D.all.to, lang) : D.pi === 0 ? rpWeeksSpan(1, 0, lang) : rpWeeksSpan(D.K, 1, lang)) /* ق١٢-٠١-١٢ (٢): الفترات الثلاث أسابيع كاملة تنتهي بالسبت الماضي */ + ' · ' + perL(lang); }; const sorted = function(rows){ return rows.slice().sort(function(a, b){ return b[1] - a[1]; }); };
  /* r155 (ق١٢-٣١-٧١ · ٧٢): التقرير بهيكل لوحتي — حسابي · طريقة الوصول · النشاط · التصفح · الأفعال (ومعها المتابعون الجدد وطريقهم، ومعدل التأثير، والمدن) · الترتيب */
  const secs = { now: { h: msL('gNow'), grid: [3], tiles: [{ id: 'followers', l: msL('fol'), v: D.followers }, { id: 'bmLN', l: msL('bmLN'), v: msBmNow(D, 'l') }, { id: 'bmTN', l: msL('bmTN'), v: msBmNow(D, 't') }].concat(ms.pm ? [{ id: 'bmPN', l: msL('bmPN'), v: ms.pm.n }] : []), blocks: [] },
    actv: { h: msL('actv'), grid: [2], tiles: [t('va', true)], blocks: [] },
    brow: { h: msL('brow'), grid: D.full ? [2, 2, 3] : [2, 3], tiles: [t('lo'), t('to'), t('po'), t('vt')].concat(D.full ? [t('cp'), t('eo'), t('so')] : [t('ci')]), blocks: [] },
    act: { h: msL('act'), grid: [3, 3], tiles: [t('lb'), t('tb'), t('pb')].concat(D.full ? [{ id: 'fN', l: msL('newF'), v: vv(n.fN), d: dl('fN'), p: p ? p.fN : null }, t('sent'), t('cl')] : []), blocks: [] },
    mine: { h: msL('mine'), off: true, grid: [3], tiles: [['cPlaces', 'places'], ['cCities', 'cities'], ['cTrips', 'trips'], ['cPlans', 'plans'], ['cPubL', 'pubL'], ['cPubT', 'pubT']].map(function(x){ return { id: 'mine_' + x[1], l: msL(x[0]), v: D.sum[x[1]] }; }), blocks: [] } };
  if (D.full){ const dy = D.daily || []; const wkB = function(k, id, off){ return { id: id, t: 'bars', nums: true, off: !!off, l: function(lang){ return k === 'va' ? MS_T[lang].wkVaT : MS_T[lang][k] + MS_T[lang].wkS; }, sub: function(lang){ return RP_T[lang].weeks(D.wk[k].length); }, vals: D.wk[k], left: function(lang){ return rpDate(D.wkLab[0], lang); }, right: function(lang){ return rpDate(D.wkLab[D.wkLab.length - 1], lang); }, has: D.wk[k].some(function(v){ return v > 0; }) }; }; /* ق١٢-٠١-١٢ (٣): الأعمدة الأسبوعية بأعدادها — الحسابات الزائرة مختارة، وبقية البطاقات بنود غير مختارة */
    if (D.K > 1 && D.wk && D.wk.va){ secs.actv.blocks.push(wkB('va', 'vpd')); secs.wks = { h: msL('wkH'), tiles: [], blocks: ['vt', 'lo', 'to', 'po', 'cp', 'ci', 'lb', 'tb', 'pb', 'cl'].filter(function(k){ return Array.isArray(D.wk[k]); }).map(function(k){ return wkB(k, 'wk_' + k, true); }) }; /* المراجعة المستقلة (٦): البطاقات الاختيارية في صفحتها — لا تُطيل صفحة حتى تخرج من لوح الرسم */ }
    else if (dy.length) secs.actv.blocks.push({ id: 'vpd', t: 'bars', l: rpL('vpd'), sub: function(lang){ return RP_T[lang].days(dy.length); }, vals: dy.map(function(x){ return x.v; }), left: function(lang){ return rpDate(dy[0].day, lang); }, right: function(lang){ return rpDate(dy[dy.length - 1].day, lang); }, has: dy.some(function(x){ return x.v > 0; }) });
    secs.arr = { h: msL('arrS'), tiles: [], blocks: [{ id: 'doors', t: 'funnel', l: msL('from'), head: msL('from'), rows: sorted([[msL('dC'), n.dC], [msL('dL'), n.dL], [msL('dP'), n.dP]]), note: n.arr === null ? null : function(lang){ return MS_T[lang].arr + ' · ' + n.arr + ' — ' + MS_T[lang].arrN; }, has: n.dC + n.dL + n.dP > 0 }] };
    secs.act.blocks.push({ id: 'srcs', t: 'funnel', l: msL('folW'), head: msL('folW'), rows: sorted([[msL('dC'), n.fC], [msL('dL'), n.fL], [msL('dP'), n.fP]]), has: n.fC + n.fL + n.fP > 0 });
    const I = D.impact, has = typeof I.den === 'number' && I.den > 0, rate = has ? I.num / I.den * 100 : 0, shown = (rate >= 10 || rate === 0) ? String(Math.round(rate)) : rate.toFixed(1);
    secs.act.blocks.push({ id: 'imp', t: 'ring', l: msL('imp'), sub: perL, val: has ? shown + '%' : '—', pct: has ? shown + '%' : '—', frac: has ? rate / 100 : 0, text: function(lang){ return has ? MS_T[lang].impN(I.num, I.den) : (I.den === null ? MS_T[lang].impFail : MS_T[lang].impNone); }, note: msL('impDef'), has: has });
    const tv = Array.isArray(n.topV) ? n.topV : []; secs.act.blocks.push({ id: 'top', t: 'rank', l: msL('mC'), sub: function(lang){ return MS_T[lang].mCs + ' · ' + perL(lang); }, rows: n.top.map(function(nm, k){ return [nm, null, Number(tv[k]) || 0]; }), has: n.top.length > 0 });
    const rank = function(rows){ return rows.filter(function(r){ return (Number(r.a) || 0) > 0; }).sort(function(a, b){ return (b.a - a.a) || String(a.name).localeCompare(String(b.name)); }).slice(0, 10).map(function(r){ return [r.name, r.plan ? rpL('plan') : null, r.a]; }); }; /* r122 (ق١٢-٠١-٦٥): بعدد الحسابات — كل الوقت */ const rl = rank(D.most.l), rt = rank(D.most.t);
    secs.most = { h: msL('gAll'), off: true, tiles: [], blocks: [{ id: 'mostL', t: 'rank', l: rpL('mostL'), sub: msL('all'), rows: rl, has: rl.length > 0 }, { id: 'mostT', t: 'rank', l: rpL('mostT'), sub: msL('all'), rows: rt, has: rt.length > 0 }] }; }
  return { kind: 'account', title: rpL('account'), who: '\u2066@' + D.nick + '\u2069' /* الاسم معزول الاتجاه (LRI…PDI) — لاتيني ولو كان التقرير عربيًّا */, sub: null, per: per, nick: D.nick, uid: ms.target, secs: secs, pages: D.full ? [['now', 'arr', 'actv', 'brow'], ['act']].concat(secs.wks ? [['wks']] : [], [['most', 'mine']]) : [['now', 'actv', 'brow', 'act', 'mine']], defs: function(lang){ const T = RP_T[lang]; return [T.d1, T.d2].concat(D.full ? [T.dImp, T.dArr] : [], [T.d3]); } }; }
function rpWeekBars(id, ws){ return { id: id, t: 'bars', l: rpL('opw'), sub: function(lang){ return RP_T[lang].weeks(ws.length); }, vals: ws.map(function(x){ return x.v; }), left: function(lang){ return rpDate(ws[0].week, lang); }, right: function(lang){ return rpDate(ws[ws.length - 1].week, lang); }, has: ws.some(function(x){ return x.v > 0; }) }; }
function rpListDoc(ms, o){ /* o = { id, name, vm, la, arr, places: [{ name, open, bm, sv, trip }], saves14, views } — ما رسمته شاشة القائمة */ const tot = o.vm.reduce(function(a, x){ return a + x.v; }, 0), pOpen = o.places.reduce(function(a, r){ return a + r.open; }, 0), pBm = o.places.reduce(function(a, r){ return a + (Number(r.add) || 0); }, 0); /* r155: مرات الإضافة من هذه القائمة — لا عداد المكان المشترك (يعد تفضيلات المكان من كل القوائم) */ const la = o.la || { bm: 0, doors: [['', 0], ['', 0], ['', 0]] };
  const acts = la.bm + pBm, has = o.views > 0, rate = has ? acts / o.views * 100 : 0, shown = (rate >= 10 || rate === 0) ? String(Math.round(rate)) : rate.toFixed(1); const top = o.places.filter(function(r){ return r.open > 0 || r.bm > 0; }).sort(function(a, b){ return (b.open - a.open) || (b.bm - a.bm) || String(a.name).localeCompare(String(b.name)); }).slice(0, 10); /* r155 (٤-٤): كما في شاشة القائمة */
  const secs = { brow: { h: msL('brow'), grid: [2], tiles: [{ id: 'opens', l: rpL('opens'), v: tot, hero: true }], blocks: o.vm.length ? [rpWeekBars('opw', o.vm)] : [] }, /* المراجعة المستقلة r121-أ٢ (١٠): أرقام الأسابيع الثمانية وحدها تحت سطر الفترة؛ وما هو «كل الوقت» في قسميه باسمه */
    from: { h: function(lang){ return MS_T[lang].from + ' · ' + MS_T[lang].all; }, tiles: [], blocks: o.la ? [{ id: 'doors', t: 'funnel', l: msL('from'), rows: [[msL('dC'), la.doors[0][1]], [msL('dL'), la.doors[1][1]], [msL('dP'), la.doors[2][1]]].sort(function(a, b){ return b[1] - a[1]; }), note: function(lang){ return RP_T[lang].arrN + ': ' + o.arr; }, has: la.doors[0][1] + la.doors[1][1] + la.doors[2][1] + o.arr > 0 }] : [] },
    act: { h: msL('act') /* r155 (ق٠١-٠١-١٣): بلا كلمة زمن — اسم كل خانة يكفي */, grid: [2], tiles: (o.la ? [{ id: 'bm', l: msL('liBmT') /* r155 (ق١٢-٣١-٩٨): الاسم نفسه الذي على شاشة القائمة — رقم «الآن» */, v: la.bm }, { id: 'pbm', l: rpL('pbm'), v: pBm }] : []).concat([{ id: 'pop', l: msL('po'), v: pOpen }]), blocks: o.la ? [{ id: 'imp', t: 'ring', l: msL('imp'), val: has ? shown + '%' : '—', pct: has ? shown + '%' : '—', frac: has ? rate / 100 : 0, text: function(lang){ return has ? MS_T[lang].impN(acts, o.views) : MS_T[lang].impNone; }, note: msL('impDef'), has: has }] : [] },
    places: { h: rpL('listPlaces'), tiles: [], blocks: [{ id: 'top', t: 'rank', l: rpL('top10'), sub: msL('all'), rows: top.map(function(r){ return [r.name, (r.bm || r.trip) ? function(lang){ return RP_T[lang].pm(r.bm, r.trip); } : null /* صف بلا تفصيل: لا فاصلة معلقة في النص */, r.open]; }), has: top.length > 0 }] } };
  return { kind: 'list', title: rpL('list'), who: o.name, sub: function(lang){ return RP_T[lang].by + ' \u2066@' + ms.D.nick + '\u2069'; }, per: function(lang){ return rpWeeksSpan(o.vm.length || 8, 0, lang) + ' · ' + RP_T[lang].weeks(o.vm.length || 8); }, nick: ms.D.nick, uid: ms.target, secs: secs, pages: [['brow', 'from', 'act', 'places']], defs: function(lang){ const T = RP_T[lang]; return [T.dOpen].concat(o.la ? [T.dImp, T.dArr] : [], [T.d3]); /* r155 (ق٠١-٠١-٠٨): أرقام المفضلة في تقرير القائمة كلها «الآن» — بلا سطر «مرات الإضافة» كما في تقرير الرحلة */ } /* كل تقرير يعرّف ما يظهر فيه وحده */ }; }
function rpPlaceDoc(ms, p){ /* p = { name, list, ws, all: { bm, sv, trip } } */ const tot = p.ws.reduce(function(a, x){ return a + x.v; }, 0), a = p.all || { bm: 0, trip: 0 };
  return { kind: 'place', title: rpL('place'), who: p.name, sub: function(lang){ return RP_T[lang].inList + ' ' + p.list + ' · \u2066@' + ms.D.nick + '\u2069'; }, per: function(lang){ return rpWeeksSpan(p.ws.length, 0, lang) + ' · ' + RP_T[lang].weeks(p.ws.length); }, nick: ms.D.nick, uid: ms.target,
    secs: { brow: { h: msL('brow'), grid: [2], tiles: [{ id: 'opens', l: rpL('opens'), v: tot, hero: true }], blocks: [rpWeekBars('opw', p.ws)] }, act: { h: msL('act') /* r155 (ق٠١-٠١-١٣): بلا كلمة زمن — اسم كل خانة يكفي */, grid: [2], tiles: [{ id: 'bm', l: msL('plBmT'), v: a.bm }, { id: 'trip', l: rpL('trips'), v: a.trip }], blocks: [] } }, pages: [['brow', 'act']], defs: function(lang){ const T = RP_T[lang]; return [T.dOpenP, T.d3]; } /* r155 (ق٠١-٠١-٠٨): رقم المكان عدد تفضيلاته الآن — سطر «times added» خرج */ }; }
function rpTripDoc(ms, o){ /* o = { name, plan, ws, st, arr, saves } */ const tot = o.ws.reduce(function(a, x){ return a + x.v; }, 0), dC = Number(o.st.open_community) || 0, dL = Number(o.st.open_app) || 0, dP = Number(o.st.open_curator) || 0;
  return { kind: 'trip', title: rpL('trip'), who: o.name, sub: function(lang){ return (o.plan ? RP_T[lang].plan + ' · ' : '') + RP_T[lang].by + ' \u2066@' + ms.D.nick + '\u2069'; }, per: function(lang){ return rpWeeksSpan(o.ws.length || 8, 0, lang) + ' · ' + RP_T[lang].weeks(o.ws.length || 8); }, nick: ms.D.nick, uid: ms.target,
    secs: { brow: { h: msL('brow'), grid: [2], tiles: [{ id: 'opens', l: rpL('opens'), v: tot, hero: true }], blocks: o.ws.length ? [rpWeekBars('opw', o.ws)] : [] }, from: { h: function(lang){ return MS_T[lang].from + ' · ' + MS_T[lang].all; }, tiles: [], blocks: [{ id: 'doors', t: 'funnel', l: msL('from'), rows: [[msL('dC'), dC], [msL('dL'), dL], [msL('dP'), dP]].sort(function(a, b){ return b[1] - a[1]; }), note: function(lang){ return RP_T[lang].arrN + ': ' + o.arr; }, has: dC + dL + dP + o.arr > 0 }] }, act: { h: msL('act') /* r155 (ق٠١-٠١-١٣): بلا كلمة زمن — اسم كل خانة يكفي */, grid: [2], tiles: [{ id: 'bm', l: msL('trBmT') /* r155 (ق١٢-٣١-٩٨) */, v: o.saves }], blocks: [] } }, pages: [['brow', 'from', 'act']], defs: function(lang){ const T = RP_T[lang]; return [T.dOpen, T.dArr, T.d3]; } /* r155 (ق٠١-٠١-٠١): سطر «Bookmarks: times added» خرج من تقرير الرحلة — رقمه عدد التفضيلات الآن لا مرات الإضافة */ }; }
async function openTripReport(tripId){ /* r121 (أ-٢٥): تقرير رحلة — للمستوى الكامل، بطلب صريح: ثمانية أسابيع الرحلة وإحصاء أبوابها ومستند بطاقتها (عشر قراءات) */
  const ms = msLast; if (!ms || !ms.D || !ms.D.full) return; const t = (ms.trips || []).find(function(x){ return x.id === tripId; }); if (!t || !t.pub) return; msLeave(); const body = document.getElementById('dashBody'); dashSet('📄 ' + RP_T[helpLang === 'ar' ? 'ar' : 'en'].trip, msShow); msDir(); if (body) body.innerHTML = '<div class="mp-empty mini">' + msT().load + '</div>'; const __g = __dashGen;
  try{ const r = await Promise.all([mpData.viewers.weeks('t', tripId, 8), mpData.stats.tripDoc(tripId), mpData.stats._get('stats_cards', ms.target + '__t_' + tripId)]); if (__g !== __dashGen || msLast !== ms) return;
    rpOpen(rpTripDoc(ms, { name: t.name, plan: t.plan, ws: r[0] || [], st: r[1] || {}, arr: Number((r[2] || {}).view_total) || 0, saves: t.saves }), msShow); }
  catch(e){ mpSwallow(e, 'trip report'); if (__g === __dashGen && body) body.innerHTML = '<div class="mp-empty mini">' + escapeHtml(msT().loadErr + mpErrText(e)) + '</div><button type="button" class="dash-door" onclick="openTripReport(\'' + attrStr(tripId) + '\')"><span>' + msT().retry + '</span><span></span></button>'; } }
function openAccountReport(){ if (!msLast || !msLast.D) return; msLeave(); rpOpen(rpAccountDoc(msLast), msShow); } /* r121 (أ-٢٤): ورقة «اختر ما يدخل» ثم صفحات التقرير — من نموذج اللوحة المرسوم */
async function openListReport(listId){ if (!msLast) return; if (!(msLast.listRep && msLast.listRep.id === listId)) await openListImpact(listId); const lr = msLast && msLast.listRep; if (!lr || lr.id !== listId) return; /* شاشة الأثر لم تُحمَّل (فشلت أو فُتحت شاشة أخرى) — لا تقرير بأرقام ناقصة */ rpOpen(rpListDoc(msLast, lr.o), function(){ openListImpact(listId); }); }
function msPlaceReport(listId, hex){ const p = msLast && msLast.placeW && msLast.placeW[hex]; if (!p || !msLast.D) return; rpOpen(rpPlaceDoc(msLast, { name: p.name, list: p.list, ws: p.ws, all: (msLast.placeAll || {})[hex] }), function(){ openListImpact(listId); }); } /* r121 (أ-٢٥): تقرير المكان من أسابيعه المعروضة وعدّاداته المقروءة في شاشة قائمته */
let msWkOpen = {};
function msDevGet(ck, w, sig){ /* ق١٢-٠١-١٢ (٤): ما حُفظ لهذا المشاهد لهذه الفترة — لأسبوع اليوم نفسه ولمعرّفات المحتوى العام نفسها، وإلا فلا شيء */ try{ const o = JSON.parse(localStorage.getItem('mp_dash_p') || 'null'); if (!o || !currentUser || o.uid !== currentUser.uid) return null; const c = (o.e || {})[ck]; return (c && c.v === 1 && c.w === w && c.sig === sig && Array.isArray(c.d) && Array.isArray(c.l) && Array.isArray(c.t) && Array.isArray(c.c) && Array.isArray(c.s)) ? c : null; /* المراجعة المستقلة (١٠): شكل المحفوظ يُفحص — ناقصٌ أو بإصدار آخر لا يُستعمل */ }catch(_){ return null; } }
function msDevPut(ck, c){ try{ if (!currentUser) return; let o = null; try{ o = JSON.parse(localStorage.getItem('mp_dash_p') || 'null'); }catch(_){} if (!o || o.uid !== currentUser.uid) o = { uid: currentUser.uid, e: {} }; Object.keys(o.e).forEach(function(k){ if ((o.e[k] || {}).w !== c.w) delete o.e[k]; }); /* أسابيع مضت تخرج */ o.e[ck] = c; localStorage.setItem('mp_dash_p', JSON.stringify(o)); }catch(_){ try{ localStorage.removeItem('mp_dash_p'); }catch(__){} } }
function msRefresh(){ if (!msLast) return; openMyStats(msLast.target === (currentUser && currentUser.uid) ? undefined : msLast.target, msLast.backFn || undefined, true); } /* المراجعة المستقلة (١١): «تحديث» وسيط للنداء لا علمًا يبقى إن انقطع الفتح */
function msWkToggle(k){ msWkOpen[k] = !msWkOpen[k]; msDraw(); }
function msShort(x){ const v = Number(x) || 0; return v >= 999500 ? (v / 1e6).toFixed(1) + 'M' : v >= 9950 ? Math.round(v / 1000) + 'k' : v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(v); }
function msWeekCard(D, k, label, T0){ /* بطاقة الأعمدة الأسبوعية: عمود لكل أسبوع وتحته عدده وتاريخ أحده — T0: نصوص لوحة المالك (إنجليزية دائمًا) */ const T = T0 || msT(), w = D.wk[k] || [], n = w.length, big = n > 6, m = Math.max.apply(null, w.concat([1])); const row = function(cls, inner){ return '<div class="ms-wk' + (big ? ' big' : '') + (cls ? ' ' + cls : '') + '" dir="' + (!T0 && helpLang === 'ar' ? 'rtl' : 'ltr') + '">' + inner + '</div>'; }; /* ق١٢-٠١-١٤: في العربية الأقدم يمينًا والأحدث يسارًا كصورة التقرير؛ الإنجليزية ولوحة المالك الأقدم يسارًا */
  return kcCard(k === 'va' ? T.wkVaT : label + T.wkS, T.wkFull[D.pi], row('bars', w.map(function(x, i){ return '<i' + (i === n - 1 ? ' class="last"' : '') + ' style="height:' + Math.max(4, Math.round(x / m * 100)) + '%"></i>'; }).join('')) + row('', w.map(function(x){ return '<b>' + msShort(x) + '</b>'; }).join('')) + row('', D.wkLab.map(function(d, i){ return '<span>' + ((big && (D.wkLab.length - 1 - i) % 2) ? '' : (+d.slice(8) + '/' + (+d.slice(5, 7)))) /* الأحدث يحمل تاريخه دائمًا */ + '</span>'; }).join('')) + '<div class="kc-note">' + (k === 'va' ? T.wkVa : k === 'ci' ? T.wkCi : T.wkN) + '</div>'); }
function msSetPeriod(k){ msPeriod = (k === 4 || k === 12 || k === 'L' || k === 'A') ? k : 1; if (msLast) openMyStats(msLast.target === (currentUser && currentUser.uid) ? undefined : msLast.target, msLast.backFn || undefined); } /* ما قرأته شاشة My stats للتوّ: { target, parents:[{ id, data }] } — «حصيلتي» وأثر القائمة يبنيان عليه */
/* r120 (ق١١-١٤-٠٢ · ع-٦): المثبَّت · بلا دبوس · من الآخرين تُعرض بلا ضغطة — من أعداد كل مدينة المخزَّنة في مستند المستخدم لحظة الحفظ (mpCityCountsPut). مدينة بلا عدّ مخزَّن (قائمة أقدم من هذا الإصدار) أو يخالف مخزَّنها فهرس القائمة تُقرأ مرة هنا ويُخزَّن عدّها، وبعدها بلا قراءة.
   عرض المالك لمستخدم آخر: مستند ذلك المستخدم لا يقرؤه غيره (القاعدة v3.17 ٢) فيبقى العدّ بزرّه وبقراءة كل مدينة، ولا يُخزَّن شيء. */
function msStored(p){ const u = userListData || {}; const a = (u.cityPlaceCounts || {})[p.cityId], pin = (u.cityPinCounts || {})[p.cityId], from = (u.cityFromCounts || {})[p.cityId]; return (typeof pin === 'number' && typeof from === 'number' && a === p.n && pin <= a && from <= a) ? { n: a, pin: pin, from: from } : null; }
function msTodo(){ return msLast.parents.filter(function(p){ return p.n > 0 && !(msLast.mine && msStored(p)); }); }
function msTilesHtml(all, pinned, from){ const T = msT(); return kpRow([msKp(T.pin, pinned, null, 'soft'), msKp(T.nopin, all - pinned, null, 'soft')]) + (all ? '<div class="kc" style="padding:10px 12px;">' + kcSplit([[T.pin, pinned, Math.round(pinned / all * 100) + '%'], [T.nopin, all - pinned, Math.round((all - pinned) / all * 100) + '%']]) + '</div>' : ''); }
function msStoredHtml(){ let all = 0, pinned = 0, from = 0; msLast.parents.forEach(function(p){ if (!(p.n > 0)) return; const c = msStored(p); all += c.n; pinned += c.pin; from += c.from; }); return msTilesHtml(all, pinned, from); }
function msWeekLbl(w){ /* معرّف الأسبوع تاريخ أحده (ق١١-١٤-١٤) — المحور يعرض أول يوم فيه، بلغة اللوحة */ if (helpLang !== 'ar') return ownerDashDayLabel(String(w || '')); const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(w || '')); return m ? (+m[3] + ' ' + ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][+m[2] - 1]) : ''; }
function msOpenBars(ws){ /* r121 (ق١١-٣٠-٠٦ · أ-٢٩): أسابيع المصدر بمرات تصفّحه وحدها — «الزوّار» الأسبوعي لا يُعرض في أي موضع ويستمر تسجيله */ const T = msT(); const tv = ws.reduce(function(a, x){ return a + x.v; }, 0);
  return '<div class="kc-note" style="margin-top:0;"><b>' + escapeHtml(T.inWeeks(tv, ws.length)) + '</b></div>' + kcBars(ws.map(function(x){ return x.v; }), msWeekLbl(ws[0].week), T.from8 + msWeekLbl(ws[ws.length - 1].week) + ' · ' + T.thisWeek); }
async function msPlaceWeeks(btn, listId, hex){ /* r120 (ق١١-١٤-١٢): ثمانية أسابيع لمكان واحد في قائمتي — ثماني قراءات بطلب صريح، مرة لكل مكان ما دامت الشاشة مفتوحة. حالة «مفتوح» على العنصر لا من نصّه: ضغطة أثناء التحميل تطوي، والقراءة التي تصل بعدها لا ترسم (المراجعة المستقلة · مقيس) */ const host = btn && btn.nextElementSibling; if (!host) return;
  if (host.__open){ host.__open = false; host.innerHTML = ''; return; } host.__open = true; const __g = __dashGen; const T = msT(); host.innerHTML = '<div class="mp-empty mini">' + T.load + '</div>'; const still = function(){ return __g === __dashGen && host.isConnected && host.__open === true; };
  try{ const ws = await (host.__pw || (host.__pw = mpData.placeViewers.weeks(listId, hex, 8))); if (!still()) return; host.innerHTML = ws.length ? '<div style="margin:6px 2px 10px;">' + msOpenBars(ws) + '<button type="button" class="dash-door" style="margin:8px 0 0;" onclick="msPlaceReport(\'' + attrStr(listId) + '\', \'' + attrStr(hex) + '\')"><span>' + T.liPRep + '</span><span>' + T.exp + '</span></button></div>' : '';
    if (ws.length && msLast){ msLast.placeW = msLast.placeW || {}; msLast.placeW[hex] = { name: mpUoff((btn.firstElementChild || {}).textContent || 'Place').trim(), list: msLast.listName || 'List', ws: ws }; } /* r120 (ق١١-٢٤-٠٤): تقرير المكان من أسابيعه المعروضة */ }
  catch(e){ host.__pw = null; mpSwallow(e, 'place weeks'); if (still()) host.innerHTML = '<div class="mp-empty mini">' + escapeHtml(T.loadErr + mpErrText(e)) + '</div>'; } }
async function msCountAll(){ /* r116-ج: المثبَّت وما حُفظ من الغير يعيشان في مستندات التصنيفات — استعلام واحد لكل مدينة تُقرأ · r120: تُقرأ المدن التي لا عدّ مخزَّنًا لها وحدها */
  const host = document.getElementById('msCount'); if (!host || !msLast) return; host.innerHTML = '<div class="mp-empty mini">' + msT().counting + '</div>'; const t = msLast.target, mine = msLast.mine, gen = mpSessionGen;
  const ms = msLast; try{ const live = ms.parents.filter(function(p){ return p.n > 0; }), todo = msTodo(); const kept = live.map(function(p){ return todo.indexOf(p) < 0 ? msStored(p) : null; }); /* المراجعة المستقلة ٨: المخزَّن يُلتقط قبل الانتظار — حفظٌ يقع أثناءه لا يُسقط العدّ */ const got = await Promise.all(todo.map(function(p){ return mpData.cityLists._compose(Object.assign({}, p.data), p.id); })); if (msLast !== ms) return;
    const keep = mine && mpSameUser(t, gen) && mpAccountReady() && !currentUserSuspended; /* الموقوف: القاعدة ترفض كتابته — يُعدّ ويُعرض، ولا تسبق ذاكرتُه الخادم */ let all = 0, pinned = 0, from = 0; const pairs = [];
    live.forEach(function(p, j){ const i = todo.indexOf(p); const c = i < 0 ? kept[j] : mpCityTally((got[i] || {}).categories); all += c.n; pinned += c.pin; from += c.from; if (i >= 0 && keep && p.cityId) pairs.push([p.cityId, c]); });
    if (pairs.length) mpCityCountsWrite(t, pairs); /* يُخزَّن مرة — الفتح التالي بلا قراءة · لا كتابة إن طابق المعدود المخزَّن (قائمة فهرسها يخالف تصنيفاتها تُقرأ كل فتح — بلا كتابة) */
    const now = document.getElementById('msCount'); if (now) now.innerHTML = msTilesHtml(all, pinned, from);
  }catch(e){ mpSwallow(e, 'my summary count'); const now = document.getElementById('msCount'); if (now) now.innerHTML = '<div class="mp-empty mini">' + escapeHtml(msT().countErr + mpErrText(e)) + '</div><button type="button" class="dash-door" onclick="msCountAll()"><span>' + msT().retry + '</span><span></span></button>'; }
}
async function openListImpact(listId){ /* r116-د: أثر القائمة العامة — بطلب صريح: مستند لكل مكان (≤ MP_IMPACT_PLACES) واستعلام تصنيفات القائمة (r122: بلا مستندات الأيام).
   r121 (أ-٢٢ · أ-٢٩ · ق١١-٢٧-٠٦): للمستوى الكامل وحده · أعلى عشرة أماكن بتمييزها وحفظها · مرات التصفّح وحدها («الزوّار» الأسبوعي لا يُعرض) · «وصل بالبطاقة» لهذه القائمة يُقرأ هنا لا في اللوحة · العودة بما قُرئ */
  const body = document.getElementById('dashBody'); if (!body || !msLast || !msLast.D || !msLast.D.full) return; const par = msLast.parents.find(function(x){ return x.id === listId; }); if (!par) return; const target = msLast.target; const T = msT();
  msLeave(); dashSet('📈 ' + mpUt(par.data.cityName || par.data.cityId || 'List'), msShow); msDir(); body.innerHTML = '<div class="mp-empty mini">' + T.load + '</div>'; const __g = __dashGen; /* ق١١-١٤-٠٤ (مقيس): Back أثناء التحميل — هذه الشاشة لا ترسم فوق اللوحة */
  try{ const list = (await mpData.cityLists._compose(Object.assign({}, par.data), listId)) || {}; /* r122: قراءة ١٤ يومًا كانت لمخطط حفظ الأماكن وحده — حُذفت معه */
    const places = []; Object.keys(list.categories || {}).forEach(function(k){ ((list.categories[k] || {}).places || []).forEach(function(q){ if (q && q.url && places.length < MP_IMPACT_PLACES) places.push(q); }); });
    const hexes = await Promise.all(places.map(function(q){ return mpTrack.sha16(q.url); })); const st = await mpData.stats.placesOf(listId, hexes.filter(Boolean)); const now = await msPlaceNow(target, hexes.filter(Boolean));
    const allP = places.map(function(q, i){ const d = st[hexes[i]] || {}; return { name: q.name || 'Place', hex: hexes[i], open: Number(d.open_total) || 0, trip: Number(d.trip_add) || 0, bm: Number(now[hexes[i]]) || 0 /* r155 (ق٠١-٠١-٠٨): عدد التفضيلات الآن */, add: Number(d.bm) || 0 /* مرات الإضافة من هذه القائمة — لخانة «Places bookmarked» ومعدل التأثير في تقريرها وحدهما (المراجعة المستقلة الثانية ١) */ }; }); const rows = allP.filter(function(r){ return r.open > 0 || r.bm > 0; /* r155 (المواصفة ٤-٤): كل مكان أضيف للمفضلة يظهر ولو لم يفتح في الخرائط · ما لا رقم له لا يدخل (ق١١-٢٧-٠٣) */ }).sort(function(a, b){ return (b.open - a.open) || (b.bm - a.bm) || a.name.localeCompare(b.name); }).slice(0, 10);
    if (__g !== __dashGen) return;
    const wk = await Promise.all([mpData.viewers.weeks('l', listId, 8).catch(function(e){ mpSwallow(e, 'viewers weeks'); return []; }), mpData.placeViewers.nowOf(listId, hexes.filter(Boolean)).catch(function(e){ mpSwallow(e, 'place viewers'); return null; }), mpData.stats._get('stats_cards', target + '__l_' + par.data.cityId)]); if (__g !== __dashGen) return;
    const vm = wk[0], vmAny = vm.some(function(x){ return x.v > 0; }); const un = function(v){ return v + ' ' + T.open1[v === 1 ? 0 : 1]; };
    const pw = wk[1] ? places.map(function(q, i){ const d = wk[1][hexes[i]] || {}; return { name: q.name || 'Place', hex: hexes[i], v: d.v || 0 }; }).filter(function(r){ return r.v > 0; }).sort(function(a, b){ return (b.v - a.v) || a.name.localeCompare(b.name); }) : null; /* r120 (ق١١-١٤-١٢): أماكن تُصفّحت هذا الأسبوع — الأكثر أولًا */
    const subOf = function(r, L){ return [r.bm ? L.liBm + ' ' + r.bm : '', r.trip ? L.liTrip + ' ' + r.trip : ''].filter(Boolean).join(' · '); };
    const la0 = msLast.listAll && msLast.listAll[listId]; /* ق١٢-٠١-٠٨ ٢: أرقام هذه القائمة على شاشتها — من إحصائها المقروء في اللوحة، بلا قراءة زائدة */
    body.innerHTML = (la0 ? kpRow([msKp(T.liBmT, la0.bm, null, 'soft')]) + '<div class="ms">' + kcCard(T.from, T.all, msFunnel([[T.dC, la0.doors[0][1]], [T.dL, la0.doors[1][1]], [T.dP, la0.doors[2][1]]]) + '<div class="kc-note">' + T.arr + ' · ' + (Number(wk[2].view_total) || 0) + ' — ' + T.arrN + '</div>') + '</div>' : '')
      + (vm.length ? kcCard(T.liWeek, T.liWeekS, vmAny ? msOpenBars(vm) : kcEmpty(T.none)) : '')
      + (pw ? kcCard(T.liNow, T.liNowS, pw.length ? pw.map(function(r){ return '<button type="button" class="dash-door" onclick="msPlaceWeeks(this, \'' + attrStr(listId) + '\', \'' + attrStr(r.hex) + '\')"><span dir="auto" style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">' + mpU(r.name) + '</span><span style="flex:none; margin-inline-start:8px;">' + un(r.v) + ' ›</span></button><div></div>'; }).join('') + '<div class="kc-note">' + T.liTap + '</div>' : kcEmpty(T.none)) : '')
      + kcCard(T.liTop, T.liTopS, rows.length ? rows.map(function(r, i){ return kcRank(i + 1, r.name, subOf(r, T), r.open, rows[0].open ? r.open / rows[0].open * 100 : 0); }).join('') : kcEmpty(T.none)) + (places.length >= MP_IMPACT_PLACES ? '<div class="kc-note" style="margin:0 2px 8px;">' + T.liCap(MP_IMPACT_PLACES) + '</div>' : '')
      + '<button type="button" class="dash-door" style="margin:6px 0 0;" onclick="openListReport(\'' + attrStr(listId) + '\')"><span>' + T.liRep + '</span><span>' + T.exp + '</span></button>';
    { /* r120 (ق١١-٢٤-٠٤) · r121 (أ-٢٥): تقرير القائمة من أرقام هذه الشاشة نفسها — نموذجه يُبنى عند طلبه */ const nm = par.data.cityName || par.data.cityId || 'List'; const pa = {}; allP.forEach(function(r){ if (r.hex) pa[r.hex] = { bm: r.bm, trip: r.trip }; });
      msLast.listRep = { id: listId, o: { id: listId, name: nm, vm: vm, la: la0 || null, arr: Number(wk[2].view_total) || 0, places: allP.slice().sort(function(a, b){ return (b.open - a.open) || a.name.localeCompare(b.name); }), views: Number(par.data.viewCount) || 0 } }; msLast.placeAll = pa; msLast.placeW = {}; msLast.listName = nm; }
  }catch(e){ mpSwallow(e, 'list impact'); if (__g !== __dashGen) return; /* المراجعة المستقلة r121-أ٢ (٥): خطأ يصل بعد Back لا يرسم فوق شاشة أخرى */ body.innerHTML = '<div class="mp-empty mini">' + escapeHtml(T.loadErr + mpErrText(e)) + '</div><button type="button" class="dash-door" onclick="openListImpact(\'' + attrStr(listId) + '\')"><span>' + T.retry + '</span><span></span></button>'; }
}
/* ═══ r121 · أ-٢ (ق١١-٢٧-٠٥ · ٠٦ · ق١١-٣٠-٠٦ · ٠٧ · ق١٢-٠١-٠٤): «لوحتي» بأربعة أقسام تحكي قصة واحدة — جاؤوا · من أين · ماذا فعلوا · من بقي.
   مستويان: الأرقام للجميع والتحليل للمنتقي (ومالك التطبيق يرى الكامل لأي حساب) · لغتان بمبدّل المساعدة نفسه (helpLang — اختيار واحد على الجهاز) · «ما لا يُعرض لا يُقرأ».
   «الزوّار» الأسبوعي لا يُعرض في أي موضع (ق١١-٣٠-٠٦) ويستمر تسجيله. الأسماء كما في النماذج المعتمدة dash-curator-ar-v11 · -en-v10 · dash-member-ar-v6. ═══ */
const MS_T = {
  en: { title: '📊 My dashboard', ctx: 'my public lists, trips and day plans', owner: ' · viewing as owner', per: ['This week', 'Last week', '4 weeks', '12 weeks', 'Total' /* ق١٢-٣١-٨٨: صيغة المالك */], perL: ['this week', 'last week', '4 weeks', '12 weeks', 'total'], perH: [' · this week', ' · last week', ' · last 4 weeks', ' · last 12 weeks', ' · total'], view: 'View', wkVaT: 'Visitors per week', wkS: ' · per week', wkFull: ['', '', '4 full weeks', '12 full weeks'], wkVa: 'Each bar is one week. Arrows compare with the same number of weeks before.', wkN: 'Each bar is one week, Sunday to Saturday.', wkCi: 'Cities with a place opened in each week — a city can count in more than one week.', wkH: 'Week by week', refresh: '↻ Refresh', devN: 'The numbers of finished weeks are kept on this device until a new week starts.', all: 'all time', none: 'Not enough data yet', load: 'Loading…', loadErr: 'Could not load — ', retry: '↻ Retry', err: 'Could not load your stats — ',
    actv: 'Activity', dActv: 'Visits to your content' /* ق١٢-٣١-٨٤: ما هو الرقم لا كيف يحسب */, brow: 'Browsing', dBrow: 'What visitors opened of your content', dFrom: 'How visitors reached your content', arrS: 'How visitors arrived', va: 'Daily visits' /* ق١٢-٣١-٨٤ */, vt: 'My account opened', lo: 'Lists opened', to: 'Trips opened', po: 'Places opened', eo: 'Events opened', so: 'Spotlight opened', cp: 'My curator page opened', ci: 'Cities browsed', ciT: 'Top 5 cities by visits',
    from: 'Opened via', fromS: 'my lists and trips', mC: 'Most active cities', mCs: 'places opened', mCn: 'Your five cities with the most places opened in the period.', dC: 'Community', dL: 'Shared link', dP: 'Curator page', sent: 'Shares sent', arr: 'Share card', arrN: 'Share card is counted inside “Shared link”.' /* ق١٢-٣١-٧٠: الاسم واحد في اللوحتين */,
    act: 'Actions', dAct: 'What visitors did with your content', lb: 'Lists bookmarked', tb: 'Trips bookmarked', pb: 'Places bookmarked', cl: 'Contact link taps',
    imp: 'Impact rate', impN: function(a, o){ return msCountWord(a, ['action', 'actions']) + ' out of ' + msCountWord(o, ['open', 'opens']); }, impNone: 'No opens in this period', impFail: 'Opens could not be read this time.', impDef: 'Bookmarks ÷ opens of lists and trips.', mostAll: 'All my lists and trips', liBmT: 'Bookmarks of this list', trBmT: 'Bookmarks of this trip', plBmT: 'Bookmarks of this place',
    fol: 'Followers', bmLN: 'Bookmarks of my lists', bmTN: 'Bookmarks of my trips', bmPN: 'Bookmarks of my places', allLine: 'Total since the start · through today', allBtn: 'Load the total', allReads: function(n){ return 'reads ' + n + ' ›'; }, allNote: 'Read once on this device. After that only the current month is read.', pmAt: function(hm){ return 'Updated ' + hm + ' · once a day'; }, pmWait: 'Reading…', pmErr: 'Could not be read this time' /* ق١٢-٣١-٧٦ (أ): رقم «الآن» يعكس الواقع — ينقص بالإزالة */, folA: 'followers', folN: 'new', folW: 'Followed via',
    most: 'Most…', top: 'top 10', nowL: 'now', types: { l: 'Lists', t: 'Trips', p: 'Places' }, meas: { a: 'Accounts that opened', v: 'Times opened', o: 'Opened in Maps', b: 'Bookmarks' /* r155 (ق٠١-٠١-٠٨): مقياس واحد للقوائم والرحلات والأماكن — عدد التفضيلات الآن */ }, plan: 'Day plan',
    mine: 'My content', tap: 'Tap a number for what it counts', gNow: 'My account', dNow: 'What you have at this moment', gAll: 'My content ranking', dAll: 'Ranked by the measure you pick. Its time is written on the card.' /* r155 (ق٠١-٠١-١٣): بلا شارة زمن — كل مقياس زمنه على بطاقته */, newF: 'New follows' /* ق١٢-٣١-٨١ */, rep: '📄 Account report', repSub: 'two pages · export ›', rep1: 'one page · export ›', week: 'Week = Sunday to Saturday.',
    more: 'Verified curators also see', moreL: 'how their visitors arrived · impact rate · their top 10 lists, trips and places · new followers and their sources · detailed reports for every list, place and trip',
    places: ['place', 'places'], cities: ['city', 'cities'], trips: ['trip', 'trips'],
    cPlaces: 'Places', cCities: 'Cities', cTrips: 'Trips', cPlans: 'Day plans', cPubL: 'Public lists', cPubT: 'Public trips', pin: 'Pinned', nopin: 'No pin yet', count: 'Count pinned places', countS: 'reads each city once ›', counting: 'Counting…', countErr: 'Could not count — ',
    myLists: 'My lists', myTrips: 'My trips', myPlans: 'My day plans', pub: 'public', priv: 'private', shared: function(n){ return 'shared with ' + n; }, noLists: 'No lists yet — add your first place', noTrips: 'No trips yet', goPlaces: 'Go to Places →', goTrips: 'Go to Trips →', detail: 'details ›', tripRep: '📄 report ›',
    liWeek: 'Opens per week', liWeekS: 'last 8 weeks', liNow: 'Places this week', liNowS: 'opens', liTap: 'Tap a place for its last 8 weeks.', liTop: 'Top 10 places', liTopS: 'opened in Maps · all time', liBm: 'bookmarks', liTrip: 'into a trip', liCap: function(n){ return 'Counted for the first ' + n + ' places with a link.'; }, liRep: '📄 Report for this list', liPRep: '📄 Report for this place', exp: 'export ›', today: 'today', open1: ['open', 'opens'], inWeeks: function(v, n){ return v + (v === 1 ? ' open' : ' opens') + ' in ' + n + ' weeks'; }, thisWeek: 'this week', from8: 'from ' },
  ar: { title: '📊 لوحة الإحصائيات', ctx: 'قوائمي ورحلاتي وخطط يومي العامة', owner: ' · عرض المالك', per: ['هذا الأسبوع', 'الأسبوع الماضي', '٤ أسابيع', '١٢ أسبوعاً', 'الإجمالي'], perL: ['هذا الأسبوع', 'الأسبوع الماضي', '٤ أسابيع', '١٢ أسبوعاً', 'الإجمالي'], perH: [' · هذا الأسبوع', ' · الأسبوع الماضي', ' لفترة ٤ أسابيع', ' لفترة ١٢ أسبوعاً', ' · الإجمالي'], view: 'عرض', wkVaT: 'الزوار في كل أسبوع', wkS: ' في كل أسبوع', wkFull: ['', '', '٤ أسابيع كاملة', '١٢ أسبوعاً كاملاً'], wkVa: 'كل عمود أسبوع. السهم مقابل العدد نفسه من الأسابيع قبلها.', wkN: 'كل عمود أسبوع، من الأحد إلى السبت.', wkCi: 'مدن تصفح فيها مكان في كل أسبوع — المدينة قد تحسب في أكثر من أسبوع.', wkH: 'أسبوعاً بأسبوع', refresh: '↻ تحديث', devN: 'أرقام الأسابيع المنتهية محفوظة على هذا الجهاز حتى يبدأ أسبوع جديد.', all: 'كل الوقت', none: 'لا توجد بيانات كافية بعد', load: 'جاري التحميل…', loadErr: 'تعذر التحميل — ', retry: '↻ أعد المحاولة', err: 'تعذر تحميل الأرقام — ',
    actv: 'النشاط', dActv: 'زيارات محتواك', brow: 'التصفح', dBrow: 'ما تصفحه الزوار من محتواك', dFrom: 'كيف وصل الزوار إلى محتواك', arrS: 'طريقة وصول الزوار', va: 'عدد الزيارات اليومية', vt: 'تصفح حسابي', lo: 'تصفح القوائم', to: 'تصفح الرحلات', po: 'تصفح الأماكن', eo: 'تصفح الفعاليات', so: 'تصفح «تحت الضوء»', cp: 'تصفح صفحتي', ci: 'تصفح المدن', ciT: 'أعلى 5 مدن زيارة',
    from: 'تصفحوا عن طريق' /* ق١٢-٣١-٧١ (أ): نسق واحد — فعل ثم «عن طريق» */, fromS: 'قوائمي ورحلاتي', mC: 'المدن الأكثر نشاطاً', mCs: 'تصفح الأماكن', mCn: 'مدنك الخمس الأكثر تصفحا لأماكنها في الفترة.', dC: 'المجتمع', dL: 'رابط مرسل', dP: 'صفحة المنتقي', sent: 'مشاركات مرسلة', arr: 'بطاقة مشاركة', arrN: 'بطاقة المشاركة محسوبة داخل «رابط مرسل».',
    act: 'الأفعال', dAct: 'ما فعله الزوار بمحتواك', lb: 'قوائم أضيفت للمفضلة', tb: 'رحلات أضيفت للمفضلة', pb: 'أماكن أضيفت للمفضلة', cl: 'عدد ضغطات روابط التواصل',
    imp: 'معدل التأثير', impN: function(a, o){ return msCountWord(a, ['فعل واحد', 'فعلان', 'أفعال', 'فعلاً']) + ' من ' + msCountWord(o, ['مرة تصفح واحدة', 'مرتي تصفح', 'مرات تصفح', 'مرة تصفح']); }, impNone: 'لا تصفح في هذه الفترة', impFail: 'تعذرت قراءة مرات التصفح هذه المرة.', impDef: 'مفضلة ÷ مرات تصفح القوائم والرحلات.', mostAll: 'كل قوائمي ورحلاتي', liBmT: 'عدد تفضيلات القائمة', trBmT: 'عدد تفضيلات الرحلة', plBmT: 'عدد تفضيلات المكان',
    fol: 'المتابعون', bmLN: 'عدد تفضيلات قوائمي', bmTN: 'عدد تفضيلات رحلاتي', bmPN: 'عدد تفضيلات أماكني', allLine: 'الإجمالي منذ البداية · حتى اليوم', allBtn: 'حمل الإجمالي', allReads: function(n){ return 'يقرأ ' + n + ' ›'; }, allNote: 'يقرأ مرة على هذا الجهاز. بعدها يقرأ الشهر الجاري وحده.', pmAt: function(hm){ return 'حدث ' + hm + ' · مرة في اليوم'; }, pmWait: 'تقرأ الآن…', pmErr: 'تعذرت القراءة هذه المرة' /* ق١٢-٣١-٧٨: صيغة المالك «ب» */, folA: 'متابعاً', folN: 'جدد', folW: 'تابعوا عن طريق',
    most: 'الأكثر…', top: 'أعلى 10', nowL: 'الآن', types: { l: 'القوائم', t: 'الرحلات', p: 'الأماكن' }, meas: { a: 'حسابات تصفحت', v: 'مرات التصفح', o: 'فتح في الخرائط', b: 'المفضلة' }, plan: 'خطة يوم',
    mine: 'محتواي', tap: 'اضغط الرقم لتعرف ما يحسبه', gNow: 'حسابي', dNow: 'ما عندك في هذه اللحظة', gAll: 'ترتيب محتواي', dAll: 'مرتب بالمقياس الذي تختاره، وزمنه مكتوب على البطاقة.', newF: 'عدد المتابعات الجديدة', rep: '📄 تقرير الحساب', repSub: 'صفحتان · صدر ›', rep1: 'صفحة واحدة · صدر ›', week: 'الأسبوع من الأحد إلى السبت.',
    more: 'المنتقي الموثق يرى أيضاً', moreL: 'طريقة وصول زواره · معدل التأثير · أعلى عشرة من قوائمه ورحلاته وأماكنه · متابعيه الجدد ومصدرهم · تقارير مفصلة لكل قائمة ومكان ورحلة',
    places: ['مكان واحد', 'مكانان', 'أماكن', 'مكاناً'], cities: ['مدينة واحدة', 'مدينتان', 'مدن', 'مدينة'], trips: ['رحلة واحدة', 'رحلتان', 'رحلات', 'رحلة'],
    cPlaces: 'الأماكن', cCities: 'المدن', cTrips: 'الرحلات', cPlans: 'خطط اليوم', cPubL: 'قوائم عامة', cPubT: 'رحلات عامة', pin: 'بدبوس', nopin: 'بلا دبوس', count: 'عد ما له دبوس', countS: 'تقرأ كل مدينة مرة ›', counting: 'جاري العد…', countErr: 'تعذر العد — ',
    myLists: 'قوائمي', myTrips: 'رحلاتي', myPlans: 'خطط يومي', pub: 'عامة', priv: 'خاصة', shared: function(n){ return 'مشاركة بالاسم مع ' + n; }, noLists: 'لا قوائم بعد — أضف أول مكان', noTrips: 'لا رحلات بعد', goPlaces: 'إلى Places ←', goTrips: 'إلى Trips ←', detail: 'التفاصيل ›', tripRep: '📄 تقريرها ›',
    liWeek: 'مرات التصفح في كل أسبوع', liWeekS: 'آخر 8 أسابيع', liNow: 'أماكن هذا الأسبوع', liNowS: 'مرات التصفح', liTap: 'اضغط مكاناً لترى أسابيعه الثمانية الأخيرة.', liTop: 'أعلى 10 أماكن', liTopS: 'فتح في الخرائط · كل الوقت', liBm: 'التفضيلات', liTrip: 'دخل رحلات', liCap: function(n){ return 'العد لأول ' + n + ' مكاناً له رابط.'; }, liRep: '📄 تقرير هذه القائمة', liPRep: '📄 تقرير هذا المكان', exp: 'صدر ›', today: 'اليوم', open1: ['مرة تصفح', 'مرات تصفح'], inWeeks: function(v, n){ return v + ' مرة تصفح في ' + n + ' أسابيع'; }, thisWeek: 'هذا الأسبوع', from8: 'من ' }
};
function msT(){ return MS_T[helpLang === 'ar' ? 'ar' : 'en']; }
function msCountWord(n, forms){ /* المعدود بصيغته: الإنجليزية مفرد وجمع · العربية ١ · ٢ · ٣–١٠ · ١١ فأكثر */ n = Number(n) || 0; if (forms.length === 2) return n + ' ' + forms[n === 1 ? 0 : 1]; const m = n % 100; return n === 1 ? forms[0] : n === 2 ? forms[1] : n + ' ' + ((m >= 3 && m <= 10) || n === 0 ? forms[2] : forms[3]); }
function msDir(){ const b = document.getElementById('dashBody'); if (!b) return; if (helpLang === 'ar'){ b.setAttribute('dir', 'rtl'); b.setAttribute('lang', 'ar'); } else { b.removeAttribute('dir'); b.removeAttribute('lang'); } }
function msSetLang(lang){ /* أ-٣٣: مبدّل المساعدة نفسه — المحفوظ على الجهاز واحد تتبعه المساعدة واللوحة · تبديل اللغة يعيد الرسم ولا يعيد القراءة */ helpLang = lang === 'ar' ? 'ar' : 'en'; try{ localStorage.setItem('mp_help_lang', helpLang); }catch(_){} if (msLast && msLast.D) msDraw(); mpLangApply(); /* r123 */ }
const MS_ALL_FROM = '2026-09-01', MS_ALL_KEY = 'mp_dash_all'; /* r155 (ق١٢-٣١-٨٧): «All time» — من أول شهر دخل فيه عداد الحساب اليومي الكود (سجل المستودع: ٣ سبتمبر ٢٠٢٦) إلى اليوم. الأشهر المكتملة لا تتغير فتحفظ على الجهاز (لحسابي وحده)؛ الشهر الجاري يقرأ كل مرة. القوائم والرحلات من عدادها التراكمي */
function msAllGet(uid){ try{ const o = JSON.parse(localStorage.getItem(MS_ALL_KEY) || 'null'); return (o && o.uid === uid && o.from === MS_ALL_FROM && o.m && typeof o.m === 'object') ? o.m : {}; }catch(_){ return {}; } }
function msAllMonths(today){ const out = []; let y = +MS_ALL_FROM.slice(0, 4), m = +MS_ALL_FROM.slice(5, 7); const cur = today.slice(0, 7); for (let i = 0; i < 240; i++){ const k = y + '-' + String(m).padStart(2, '0'); if (k >= cur) break; out.push(k); m++; if (m > 12){ m = 1; y++; } } if (+today.slice(8, 10) <= 2 && out.length) out.pop(); /* r155 (المراجعة المستقلة ٤): في أول يومين من الشهر ما زالت القاعدة تقبل كتابة متأخرة على آخر أيام الشهر السابق — فلا يعد مكتملا ولا يحفظ */ return out; } /* الأشهر المكتملة قبل الشهر الجاري، الأقدم أولا */
function msAllLiveFrom(months){ if (!months.length) return MS_ALL_FROM; const k = months[months.length - 1]; let y = +k.slice(0, 4), m = +k.slice(5, 7) + 1; if (m > 12){ m = 1; y++; } return y + '-' + String(m).padStart(2, '0') + '-01'; } /* أول يوم بعد آخر شهر مكتمل — ما بعده يقرأ كل مرة */
function msAllGo(){ if (!msLast) return; openMyStats(msLast.target === (currentUser && currentUser.uid) ? undefined : msLast.target, msLast.backFn || undefined, 'all'); }
async function msAllOpen(ms, o){ const today = mpDayKey(), mine = !o.asOwner, months = msAllMonths(today), have = mine ? msAllGet(o.target) : {}; const miss = months.filter(function(k){ return !have[k] || typeof have[k] !== 'object'; });
  const dayN = function(a, b){ return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000) + 1; }; const from = miss.length ? miss[0] + '-01' : msAllLiveFrom(months), reads = dayN(from, today);
  const nPlaces = o.lists.reduce(function(a, l){ return a + (l.n || 0); }, 0); const base = { K: 0, pi: 4, all: { from: MS_ALL_FROM, to: today }, last: false, wk: null, wkLab: [], dev: 0, daily: [], nick: o.nick, asOwner: o.asOwner, full: o.full, isCur: o.isCur, p: null, spark: [], followers: (o.prof && typeof o.prof.followerCount === 'number') ? o.prof.followerCount : 0,
    sum: { places: nPlaces, cities: o.lists.filter(function(l){ return l.n > 0; }).length, trips: o.realT.length, plans: o.plans.length, pubL: o.pubL.length, pubT: o.pubT.filter(function(t){ return !t.plan; }).length } };
  ms.lists = o.lists; ms.trips = o.trips; ms.listAll = {}; const mostOf = function(lv, tv){ return { l: o.pubL.map(function(l, i){ return { id: l.id, name: l.name, np: l.n, a: l.seen || 0, v: lv[i] || 0, b: l.bm }; }), t: o.pubT.map(function(t, i){ return { id: t.id, name: t.name, plan: t.plan, a: t.seen || 0, v: tv[i] || 0, b: t.saves }; }) }; };
  const lv = o.pubL.map(function(l){ return l.views || 0; }), tv = o.pubT.map(function(t){ return t.views || 0; });
  if (miss.length && !o.go){ ms.D = ms.rep = Object.assign(base, { n: null, allNeed: { reads: reads }, impact: { num: 0, den: null }, most: mostOf(lv, tv) }); msDraw(); ms.pmP = msPmLoad(o.fresh === true); /* المراجعة المستقلة الثانية ٢: ↻ Refresh في «Total» يعيد قراءة تفضيلات الأماكن كما في كل فترة */ return; } /* التاريخ لم يقرأ على هذا الجهاز: زر يذكر عدد القراءات قبل الضغط */
  let rows; const f0 = mpData.stats._fails || 0; try{ rows = await mpData.stats.curatorDays(o.target, reads, 0); }catch(e){ mpSwallow(e, 'all time'); rows = null; }
  if (o.gen !== __dashGen || msLast !== ms) return; const bad = !rows || (mpData.stats._fails || 0) !== f0; /* قراءة فشلت: لا تحفظ ولا تعرض أصفارا */
  const add = function(acc, r){ Object.keys(r || {}).forEach(function(k){ if (k !== 'day' && typeof r[k] === 'number' && isFinite(r[k])) acc[k] = (acc[k] || 0) + r[k]; }); return acc; }; const fresh = {}, tot = {};
  (rows || []).forEach(function(r){ const mk = String(r.day).slice(0, 7); add(tot, r); if (miss.indexOf(mk) >= 0) add(fresh[mk] = fresh[mk] || {}, r); });
  months.forEach(function(k){ if (miss.indexOf(k) < 0) add(tot, have[k]); });
  if (!bad && mine && miss.length){ const keep = {}; months.forEach(function(k){ keep[k] = miss.indexOf(k) >= 0 ? (fresh[k] || {}) : have[k]; }); try{ localStorage.setItem(MS_ALL_KEY, JSON.stringify({ uid: o.target, from: MS_ALL_FROM, m: keep, at: Date.now() })); }catch(_){} }
  const d = function(k){ return bad ? null : (tot[k] || 0); }, sumV = function(a){ return a.reduce(function(x, r){ return x + (r.views || 0); }, 0); }, lo = sumV(o.lists), to = sumV(o.trips);
  const n = { va: d('visitor_day'), vt: d('visit_day'), lo: lo, to: to, po: d('place_open'), eo: d('event_open'), so: d('spot_open'), cp: d('page_view'), ci: null, top: [], topV: [], lv: lv, tv: tv, dC: d('from_community') || 0, dL: d('from_link') || 0, dP: d('from_curator') || 0, sent: d('export'), arr: null,
    lb: d('bm_list'), tb: d('bm_trip'), pb: d('place_bm'), cl: d('contact_click'), fN: d('follow'), fC: d('fol_community') || 0, fL: d('fol_link') || 0, fP: d('fol_curator') || 0, bad: bad }; n.acts = bad ? 0 : n.lb + n.tb + n.pb; n.opens = bad ? null : lo + to;
  ms.D = ms.rep = Object.assign(base, { n: n, impact: { num: n.acts, den: n.opens }, most: mostOf(lv, tv) }); msDraw(); ms.pmP = msPmLoad(o.fresh === true); /* المراجعة المستقلة الثانية ٢: ↻ Refresh في «Total» يعيد قراءة تفضيلات الأماكن كما في كل فترة */ }
let msPmMem = null; const MS_PM_KEY = 'mp_pm_now', MS_PM_MAX = 500; /* r155 (ق١٢-٣١-٨٣): تفضيلات أماكني «الآن» — تقرأ مرة في يوم الرياض لكل جهاز وتحفظ عليه (لحسابي وحده)، مستند لكل مكان من قوائمي العامة، حتى MS_PM_MAX مكان */
function msPmGet(uid){ try{ const o = JSON.parse(localStorage.getItem(MS_PM_KEY) || 'null'); return (o && o.uid === uid && o.day === mpDayKey() && typeof o.n === 'number' && isFinite(o.n) && typeof o.at === 'number') ? o : null; }catch(_){ return null; } }
function msPmTile(){ const ms = msLast, T = msT(), pm = ms && ms.pm; const hm = function(ts){ const d = new Date(ts); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const note = pm ? T.pmAt(hm(pm.at)) : (ms && ms.pmErr ? T.pmErr : T.pmWait); return msOne(msKp(T.bmPN, pm ? (pm.cap ? pm.n + '+' /* المراجعة المستقلة ٨: فوق سقف القراءة الرقم حد أدنى */ : pm.n) : (ms && ms.pmErr ? '—' : '…'), null, null, '<div class="kc-note" style="margin-top:2px; font-size:11px; font-weight:600; letter-spacing:0;">' + note + '</div>')); }
async function msPmLoad(fresh){ const ms = msLast; if (!ms || !ms.D || ms.pmBusy) return; const mine = !!(currentUser && ms.target === currentUser.uid); const paint = function(){ if (msLast !== ms) return; const host = document.getElementById('msPm'); if (host) host.innerHTML = msPmTile(); };
  const hit = fresh ? null : mine ? msPmGet(ms.target) : ((msPmMem && msPmMem.uid === ms.target && msPmMem.day === mpDayKey()) ? msPmMem : null) /* r155 (المراجعة المستقلة ٨): المالك يعرض حسابا غيره — يحفظ في الذاكرة ليومه فلا يقرأ مع كل تبديل فترة */; if (hit){ ms.pm = { n: hit.n, at: hit.at, cap: hit.full === false }; paint(); return; }
  ms.pmBusy = true; ms.pmErr = false; paint();
  try{ const urls = []; let capped = false; for (const l of (ms.lists || [])){ if (!l.pub) continue; const par = (ms.parents || []).find(function(x){ return x.id === l.id; }); if (!par) continue; const list = (await mpData.cityLists._compose(Object.assign({}, par.data), l.id)) || {};
      Object.keys(list.categories || {}).forEach(function(k){ ((list.categories[k] || {}).places || []).forEach(function(q){ if (q && q.url){ if (urls.length < MS_PM_MAX) urls.push(q.url); else capped = true; } }); }); }
    const hexes = (await Promise.all(urls.map(function(u){ return mpTrack.sha16(u); }))).filter(Boolean), uniq = hexes.filter(function(h, i){ return hexes.indexOf(h) === i; }); const cnt = await mpData.placeMarks.countsOf(uniq);
    const n = uniq.reduce(function(a, h){ return a + (Number(cnt[h]) || 0); }, 0); const c = {}; uniq.forEach(function(h){ c[h] = Number(cnt[h]) || 0; }); /* r155 (ق٠١-٠١-٠٨): رقم كل مكان قرئ يحفظ مع المجموع ولو كان صفرا — منه «عدد التفضيلات» في ترتيب الأماكن وتفاصيل القائمة بلا قراءة زائدة */
    const memo = { uid: ms.target, day: mpDayKey(), n: n, at: Date.now(), c: c, full: !capped }; if (!mine) msPmMem = memo; else if (currentUser && currentUser.uid === ms.target) try{ localStorage.setItem(MS_PM_KEY, JSON.stringify(memo)); }catch(_){} /* المراجعة المستقلة الثانية ٤: القراءة المكتملة تحفظ ولو تبدلت اللوحة أثناءها — المحفوظ للحساب واليوم لا للشاشة */
    if (msLast !== ms) return; ms.pm = { n: n, at: memo.at, cap: capped }; }
  catch(e){ mpSwallow(e, 'place marks now'); ms.pmErr = true; }
  ms.pmBusy = false; paint(); }
function msPmMerge(target, hexes, got){ /* ما قرئ عند الطلب يدخل محفوظ اليوم — فلا يقرأ المكان نفسه ثانية في يومه */ const k = msPmKnown(target); if (!k) return; hexes.forEach(function(h){ k.c[h] = Number(got[h]) || 0; }); if (currentUser && target === currentUser.uid) try{ localStorage.setItem(MS_PM_KEY, JSON.stringify(k)); }catch(_){} }
function msPmKnown(target){ const mine = !!(currentUser && target === currentUser.uid); const h = mine ? msPmGet(target) : ((msPmMem && msPmMem.uid === target && msPmMem.day === mpDayKey()) ? msPmMem : null); return (h && h.c && typeof h.c === 'object') ? h : null; }
async function msPlaceNow(target, hexes){ /* r155 (ق٠١-٠١-٠٨): «عدد التفضيلات» للمكان الواحد الآن — من عداد المكان نفسه (placeMarkCounts، ±١، للتطبيق كله) الذي يقرؤه ترتيب المالك. من قراءة اليوم المحفوظة إن غطت المكان، وإلا مستند لكل مكان ناقص */
  const ml = msLast; if (ml && ml.target === target && ml.pmP) await ml.pmP; /* قراءة اليوم الجارية (أو ↻ Refresh) تنتظر — فلا يعرض الترتيب رقما أقدم من الخانة ولا يقرأ المكان مرتين */ const k = msPmKnown(target), out = {}, miss = []; (hexes || []).forEach(function(h){ if (!h || (h in out) || miss.indexOf(h) >= 0) return; if (k && (h in k.c)) out[h] = Number(k.c[h]) || 0; else miss.push(h); /* المحفوظ يحمل كل مكان قرئ ولو كان صفرا — وما ليس فيه لم يقرأ فيقرأ (المراجعة المستقلة الثانية ٣) */ });
  if (miss.length){ const got = await mpData.placeMarks.countsOf(miss); miss.forEach(function(h){ out[h] = Number(got[h]) || 0; }); msPmMerge(target, miss, got); } return out; }
function msBmNow(D, ty){ return ((D.most && D.most[ty]) || []).reduce(function(a, r){ return a + (Number(r.b) || 0); }, 0); } /* r155 (ق١٢-٣١-٧٦): ما في المفضلة الآن من قوائمي أو رحلاتي العامة — من عدّاد كل منها المقروء في اللوحة، بلا قراءة زائدة */
function msKp(label, n, d, cls, extra, prev, btn){ const dd = (typeof d === 'number' && d !== 0 && isFinite(d)) ? '<span class="kp-d ' + (d > 0 ? 'up' : 'down') + '" dir="ltr">' + (d > 0 ? '▲ ' : '▼ ') + Math.abs(d) + ((typeof prev === 'number' && prev > 0) ? ' · ' + Math.round(Math.abs(d) / prev * 100) + '%' : '') /* ق١٢-٠١-١٢ (١): الفرق عددًا ونسبة النمو — النسبة تُخفى حين السابق صفر */ + '</span>' : '';
  return '<div class="kp' + (cls ? ' ' + cls : '') + '"><div class="kp-l" style="' + (helpLang === 'ar' ? 'letter-spacing:0; white-space:normal; line-height:1.3; font-size:11px;' : 'white-space:normal; line-height:1.25;') + '">' + escapeHtml(label) + '</div><div class="kp-n">' + escapeHtml(String(n === null || n === undefined ? '—' : n)) + (extra || '') + '</div>' + dd + (btn || '') + '</div>'; }
function msTwo(a){ return '<div class="kp-row two" style="margin-bottom:6px; gap:6px;">' + a.join('') + '</div>'; }
function msOne(t){ return '<div class="kp-row" style="grid-template-columns:1fr; margin-bottom:6px;">' + t + '</div>'; }
const MS_KIND = { en: { now: 'Now', per: 'In the period' }, ar: { now: 'الآن', per: 'في الفترة' } }; /* r131 (ق١٢-١٩-٠٤): كل قسم نوع واحد من الأرقام، وشارته على عنوانه */
function msGrp(title, def, first, kind, lang){ const L = lang || (helpLang === 'ar' ? 'ar' : 'en'); return '<div style="margin:' + (first ? 4 : 16) + 'px 2px 6px;"><div class="ms-grp-t">' + escapeHtml(title) + (kind ? '<span class="ms-kind' + (kind === 'now' ? ' isnow' : '') + '">' + MS_KIND[L][kind] + '</span>' : '') + '</div><div class="kc-note kn-out" style="margin:1px 0 0;">' + escapeHtml(def) + '</div></div>'; }
function msSpark(vals){ if (!vals || vals.length < 2) return ''; const m = Math.max.apply(null, vals.concat([1])); return '<span class="ms-spark">' + vals.map(function(v){ return '<i style="height:' + Math.max(3, Math.round(v / m * 18)) + 'px;"></i>'; }).join('') + '</span>'; }
function msLangSeg(){ return '<div class="pseg" dir="ltr" style="margin:0 auto 8px; width:max-content;"><button type="button" class="chip' + (helpLang === 'ar' ? '' : ' on') + '" onclick="msSetLang(\'en\')">EN</button><button type="button" class="chip' + (helpLang === 'ar' ? ' on' : '') + '" onclick="msSetLang(\'ar\')">عربي</button></div>'; }
function msFoot(){ return '<div class="kc-note kn-out" style="margin:10px 2px 4px; text-align:center;">' + mpDayNote(undefined, helpLang === 'ar') + ' · ' + msT().week + '</div>'; }
function msFunnel(rows){ const r = rows.slice().sort(function(a, b){ return b[1] - a[1]; }); return r[0][1] ? kcFunnel(r) : kcEmpty(msT().none, true); }
let msMost = { type: 'l', meas: 'a' }; /* r122 (ق١٢-٠١-٦٥): القوائم والرحلات تُرتَّب أولًا بعدد الحسابات (a — كل حساب مرة، كل الوقت) · v مرّات الفترة · o فتح المكان في الخرائط */ /* «الأكثر…»: نوع واحد ومقياس واحد ظاهران · عشرة · الصف الذي رقمه صفر لا يدخل ترتيبًا (ق١١-٢٧-٠٣) */
const MS_MOST_MEAS = { l: ['a', 'v', 'b'], t: ['a', 'v', 'b'], p: ['o', 'b'] };
function msMostHtml(){ const ms = msLast, D = ms.D, T = msT(), ar = helpLang === 'ar'; const ty = MS_MOST_MEAS[msMost.type] ? msMost.type : 'l', defs = MS_MOST_MEAS[ty]; const me = defs.indexOf(msMost.meas) >= 0 ? msMost.meas : defs[0]; msMost = { type: ty, meas: me };
  const seg = '<div class="ms-seg">' + ['l', 't', 'p'].map(function(x){ return '<button type="button"' + (x === ty ? ' class="on"' : '') + ' onclick="msMostSet(\'' + x + '\', null)">' + T.types[x] + '</button>'; }).join('') + '</div>';
  const chips = '<div style="display:flex; margin:6px 0 10px; flex-wrap:wrap; gap:6px;">' + defs.map(function(x){ return '<button type="button" class="ms-chip' + (x === me ? ' on' : '') + '" onclick="msMostSet(null, \'' + x + '\')">' + T.meas[x] + '</button>'; }).join('') + '</div>';
  const src = ty === 'p' ? ms.mostP : D.most[ty]; let rows = '';
  if (ty === 'p' && !src) rows = ms.mostPErr ? '<div class="mp-empty mini">' + escapeHtml(T.err + ms.mostPErr) + '</div><button type="button" class="dash-door" onclick="msMostPlaces()"><span>' + T.retry + '</span><span></span></button>' : '<div class="mp-empty mini">' + T.load + '</div>';
  else { const key = me; const top = src.map(function(r){ return [r, Number(r[key]) || 0]; }).filter(function(x){ return x[1] > 0; }).sort(function(a, b){ return (b[1] - a[1]) || String(a[0].name).localeCompare(String(b[0].name)); }).slice(0, 10);
    rows = top.length ? top.map(function(x, i){ const r = x[0]; const row = kcRank(i + 1, r.name, r.plan ? T.plan : (typeof r.np === 'number' ? msCountWord(r.np, T.places) : (r.sub || '')), x[1], x[1] / top[0][1] * 100); return (ty === 'l' && r.id) ? '<div role="button" tabindex="0" style="cursor:pointer;" onclick="openListImpact(\'' + attrStr(r.id) + '\')">' + row + '</div>' : row; }).join('') : kcEmpty(T.none); }
  return kcCard(T.most, T.top + ' · ' + (me === 'v' ? T.perL[D.pi] : me === 'b' ? T.nowL /* r155 (ق٠١-٠١-١٠): مقياس «Bookmarks» رقم «الآن» — لا «all time» */ : T.all), seg + chips + rows + '<button type="button" class="dash-door" style="margin:8px 0 0;" onclick="openMyContent()"><span>' + T.mostAll + '</span><span>›</span></button>'); } /* ق١٢-٠١-٠٨: الترتيب اختصار لأعلى عشرة — وهذا السطر يفتح القوائم والرحلات كلها */
function msMostSet(type, meas){ if (!msLast || !msLast.D) return; if (type) msMost.type = type; if (meas) msMost.meas = meas; const host = document.getElementById('msMost'); if (host) host.innerHTML = msMostHtml(); if (msMost.type === 'p' && !msLast.mostP && !msLast.mostPBusy) msMostPlaces(); }
async function msMostPlaces(){ /* نوع «الأماكن» وحده يقرأ، وعند اختياره: تصنيفات كل قائمة عامة ومستند لكل مكان (≤ MP_IMPACT_PLACES لكل قائمة) — مرة ما دامت اللوحة مفتوحة */
  const ms = msLast; if (!ms || !ms.D || ms.mostPBusy) return; ms.mostPBusy = true; ms.mostPErr = ''; const paint = function(){ if (msLast !== ms) return; const host = document.getElementById('msMost'); if (host) host.innerHTML = msMostHtml(); }; paint();
  try{ const out = []; for (const l of ms.D.most.l){ if (msLast !== ms) return; /* لوحة أحدث: لا يكمل القراءة */ const par = ms.parents.find(function(x){ return x.id === l.id; }); if (!par) continue; const list = (await mpData.cityLists._compose(Object.assign({}, par.data), l.id)) || {}; const places = [];
      Object.keys(list.categories || {}).forEach(function(k){ ((list.categories[k] || {}).places || []).forEach(function(q){ if (q && q.url && places.length < MP_IMPACT_PLACES) places.push(q); }); });
      const hexes = await Promise.all(places.map(function(q){ return mpTrack.sha16(q.url); })); const st = await mpData.stats.placesOf(l.id, hexes.filter(Boolean)); const now = await msPlaceNow(ms.target, hexes.filter(Boolean));
      places.forEach(function(q, i){ const d = st[hexes[i]] || {}; out.push({ name: q.name || 'Place', sub: l.name, o: Number(d.open_total) || 0, b: Number(now[hexes[i]]) || 0 /* r155 (ق٠١-٠١-٠٨): عدد التفضيلات الآن — كان مرات الإضافة */ }); }); }
    ms.mostP = out; }catch(e){ mpSwallow(e, 'most places'); ms.mostPErr = mpErrText(e); }
  ms.mostPBusy = false; paint(); }
function msLeave(){ /* قبل شاشة فرعية: Back اللوحة كما هو الآن (إلى الدرج أو إلى من فتحها للمالك) يُحفظ ليعود معها */ const ms = msLast; if (ms && !ms.sub){ ms.back0 = __dashBack; ms.sub = true; } }
function msShow(){ /* العودة إلى اللوحة من شاشاتها الفرعية — بما قُرئ، بلا قراءة ثانية، وبـBack الذي كان لها */ const ms = msLast; if (!ms || !ms.D) return; const b = ms.sub ? ms.back0 : __dashBack; ms.sub = false; dashSet(msT().title, b || null); msDraw(); }
function msDrawHtml(){ /* r139: نص اللوحة دالة مستقلة بلا أثر — ترسمها اللوحة والشرح المتحرّك من مصدر واحد */ const ms = msLast; if (!ms || !ms.D) return ''; const D = ms.D, S = D.sum, T = msT(), ar = helpLang === 'ar', n = D.n, p = D.p, pi = D.pi;
  const dl = function(k){ return (p && typeof n[k] === 'number' && typeof p[k] === 'number') ? n[k] - p[k] : null; }; const wkOn = D.full && D.K > 1 && !!D.wk && Array.isArray(D.wk.va); const wb = function(k){ return (wkOn && Array.isArray(D.wk[k]) && k !== 'va') ? '<button type="button" class="ms-wkb' + (msWkOpen[k] ? ' on' : '') + '" onclick="msWkToggle(\'' + k + '\')">' + T.view + '</button>' : ''; }; /* ق١٢-٠١-١٢ (٣): زر «عرض» يفتح بطاقة أسابيع الرقم — للمستوى الكامل، في «٤» و«١٢» */
  const kp = function(lbl, k, cls, extra){ return msKp(lbl, n[k], dl(k), cls, extra, p ? p[k] : null, wb(k)); }; const wc = function(keys, labs){ return wkOn ? keys.map(function(k, i){ return (k === 'va' || msWkOpen[k]) ? msWeekCard(D, k, labs[i]) : ''; }).join('') : ''; };
  let h = '<div class="ms" data-defs="ms" onclick="mpTileDef(event)">' + msLangSeg() + '<div class="ctx" style="text-align:center;"><b>' + mpU(D.nick) + '</b> · ' + T.ctx + (D.asOwner ? T.owner : '') + '</div><div class="kc-note kn-out" style="text-align:center; margin:2px 2px 0;">' + T.tap + '</div>'
    + msGrp(T.gNow, T.dNow, true, 'now') + '<button type="button" class="dash-door mine-top" onclick="openMyContent()"><span>' + T.mine + '</span><span>' + msCountWord(S.cities, T.cities) + ' · ' + msCountWord(S.places, T.places) + ' ›</span></button>' + msOne(msKp(T.fol, D.followers)) + msTwo([msKp(T.bmLN, msBmNow(D, 'l')), msKp(T.bmTN, msBmNow(D, 't'))]) + '<div id="msPm">' + msPmTile() + '</div>' /* r131 (ق١٢-١٩-٠٤): «محتواي» أعلى اللوحة بارزًا بعدديه — كان بابًا في آخرها · المتابعون «الآن» معه · ثم شرائح الفترة */
    + '<div class="chiprow" style="margin:16px 0 10px; overflow:visible; flex-wrap:wrap; gap:3px; justify-content:center;">' + [1, 'L', 4, 12, 'A'].map(function(k, i){ return '<button type="button" class="chip' + (i === pi ? ' on' : '') + '" style="flex:none; font-size:11.5px; padding-inline:7px;" onclick="msSetPeriod(' + (typeof k === 'string' ? "'" + k + "'" : k) + ')">' + T.per[i] + '</button>'; }).join('') + '</div>' + (D.all ? '<div class="kc-note kn-out" style="text-align:center; margin:0 2px 8px;">' + T.allLine + '</div>' : '');
  if (D.allNeed) return h + '<button type="button" class="dash-door" onclick="msAllGo()"><span>' + T.allBtn + '</span><span>' + T.allReads(D.allNeed.reads) + '</span></button><div class="kc-note kn-out" style="margin:6px 2px 0; text-align:center;">' + T.allNote + '</div>' + msFoot() + '</div>'; /* r155: «All time» لم يقرأ على هذا الجهاز بعد */
  /* r155 (ق١٢-٣١-١٧ · ٦٩ · ٧١): الهيكل الواحد مع لوحة المالك — طريقة الوصول · النشاط · التصفح · الأفعال · معدل التأثير · المدن · الترتيب. الأسماء والمواضع واحدة في اللوحتين */
  if (D.full) h += msGrp(T.arrS + T.perH[pi], T.dFrom, true, 'per') + kcCard(T.from, T.fromS + ' · ' + T.perL[pi], (n.bad ? kcEmpty('—', true) /* r155 (المراجعة المستقلة ٧): قراءة فشلت — لا أصفار */ : msFunnel([[T.dC, n.dC], [T.dL, n.dL], [T.dP, n.dP]])) + (n.arr === null ? '' : '<div class="kc-note">' + T.arr + ' · <b>' + n.arr + '</b> — ' + T.arrN + '</div>'));
  h += msGrp(T.actv + T.perH[pi], T.dActv, !D.full, 'per') + msOne(kp(T.va, 'va', 'hero', D.full ? msSpark(D.spark) : '')) + wc(['va'], [T.va]);
  h += msGrp(T.brow + T.perH[pi], T.dBrow, false, 'per') + msTwo([kp(T.lo, 'lo'), kp(T.to, 'to')]) + wc(['lo', 'to'], [T.lo, T.to]) + msTwo([kp(T.po, 'po'), kp(T.vt, 'vt')]) + wc(['po', 'vt'], [T.po, T.vt]);
  if (D.full) h += msTwo([kp(T.cp, 'cp'), kp(T.eo, 'eo')]) + wc(['cp', 'eo'], [T.cp, T.eo]) + msOne(kp(T.so, 'so')) + wc(['so'], [T.so]); /* r126: الفعاليات وSpotlight — للمنتقي وحده */
  else if (!D.all) h += msOne(kp(T.ci, 'ci'));
  h += msGrp(T.act + T.perH[pi], T.dAct, false, 'per') + msTwo([kp(T.lb, 'lb'), kp(T.tb, 'tb')]) + wc(['lb', 'tb'], [T.lb, T.tb]);
  if (D.full){ const I = D.impact, has = typeof I.den === 'number' && I.den > 0, rate = has ? I.num / I.den * 100 : 0, shown = (rate >= 10 || rate === 0) ? String(Math.round(rate)) : rate.toFixed(1); /* ق١٢-٠١-٠٨ ٣: بالفترة، بلا حدّ أدنى، والعددان الحقيقيان مكتوبان — النسبة الحقيقية ولو جاوزت المئة، والحلقة تقف عندها */
    h += msTwo([kp(T.pb, 'pb'), kp(T.newF, 'fN')]) + wc(['pb'], [T.pb]) + kcCard(T.folW, T.newF + ' · ' + T.perL[pi], (n.bad ? kcEmpty('—', true) : msFunnel([[T.dC, n.fC], [T.dL, n.fL], [T.dP, n.fP]]))); /* r131: المتابعون الآن في «حسابي»؛ هنا الجدد في الفترة وطريقهم */
    h += msTwo([kp(T.sent, 'sent'), kp(T.cl, 'cl')]) + wc(['cl'], [T.cl]);
    h += kcCard(T.imp, T.perL[pi], '<div class="kc-big">' + kcRing(has ? Math.min(100, rate) : 0, has ? shown + '%' : '—') + '<div class="kf"><div style="font-size:12.5px; font-weight:700; line-height:1.45;">' + (has ? T.impN(I.num, I.den) : (I.den === null ? T.impFail : T.impNone)) + '</div><div class="kc-note" style="margin-top:4px;">' + T.impDef + '</div></div></div>');
    const tv = Array.isArray(n.topV) ? n.topV : [], tmx = Math.max.apply(null, tv.concat([1])); /* ق١٢-٣١-٧١ (٨): المدن بطاقة مستقلة بترتيب، كما في لوحة المالك */
    if (!D.all) h += kcCard(T.mC, T.mCs + ' · ' + T.perL[pi], (n.top.length ? n.top.map(function(nm, k){ const v = Number(tv[k]) || 0; return kcRank(k + 1, nm, '', v, v / tmx * 100); }).join('') : kcEmpty(T.none, true)) + '<div class="kc-note">' + T.mCn + '</div>');
    h += msGrp(T.gAll, T.dAll, false) + '<div id="msMost">' + msMostHtml() + '</div>'; }
  else { h += msTwo([kp(T.pb, 'pb')]) + wc(['pb'], [T.pb]);
    h += '<div style="height:10px;"></div><div class="kc ms-more"><b>✧ ' + T.more + '</b><span>' + T.moreL + '</span></div>'; }
  h += '<div style="height:10px;"></div><button type="button" class="dash-door" onclick="openAccountReport()"><span>' + T.rep + '</span><span>' + (D.full ? T.repSub : T.rep1) + '</span></button>' + ((D.K > 1 || D.all) ? '<button type="button" class="btn btn-ghost wide" style="margin:6px 0 0;" onclick="msRefresh()">' + T.refresh + '</button><div class="kc-note kn-out" style="margin:6px 2px 0; text-align:center;">' + T.devN + '</div>' : '') + msFoot() + '</div>';
  return h; }
function msDraw(){ const ms = msLast, body = document.getElementById('dashBody'); if (!ms || !ms.D || !body) return; const D = ms.D;
  const tt = document.getElementById('dashTitle'); if (tt) tt.textContent = msT().title; msDir();
  body.innerHTML = msDrawHtml(); if (D.full && !D.allNeed && msMost.type === 'p' && !ms.mostP && !ms.mostPBusy) msMostPlaces(); }
function openMyContent(){ /* «محتواي» (جدول القدرات §٤): قسم مستقل تحت الأداء — من مستندات الحساب المقروءة، والمثبَّت وما حُفظ من الغير من المخزَّن */
  const ms = msLast, body = document.getElementById('dashBody'); if (!ms || !ms.D || !body) return; const D = ms.D, T = msT(), S = D.sum; msLeave(); dashSet('📚 ' + T.mine, msShow); msDir();
  let h = '<div data-defs="ms" onclick="mpTileDef(event)">' + msTwo([msKp(T.cPlaces, S.places, null, 'hero'), msKp(T.cCities, S.cities)]) + msTwo([msKp(T.cTrips, S.trips), msKp(T.cPlans, S.plans)]) + msTwo([msKp(T.cPubL, S.pubL), msKp(T.cPubT, S.pubT)]) + '</div>'
    + (S.places ? '<div id="msCount">' + (ms.mine ? (msTodo().length ? '<div class="mp-empty mini">' + T.counting + '</div>' : msStoredHtml()) : '<button type="button" class="dash-door" onclick="msCountAll()"><span>' + T.count + '</span><span>' + T.countS + '</span></button>') + '</div>' : '');
  const tag = function(x){ return x.pub ? T.pub : (x.shared ? T.shared(x.shared) : T.priv); };
  h += '<div class="gsec"' + (helpLang === 'ar' ? ' style="letter-spacing:0; text-transform:none; font-size:11px;"' : '') + '>' + T.myLists + '</div>';
  if (!ms.lists.length) h += '<div class="mp-empty mini">' + T.noLists + '</div>' + (D.asOwner ? '' : '<button type="button" class="dash-door" onclick="mpCloseAll(\'dashBackdrop\'); switchTab(\'Places\')"><span>' + T.goPlaces + '</span><span></span></button>');
  else ms.lists.slice().sort(function(a, b){ return (b.pub - a.pub) || String(a.name).localeCompare(String(b.name)); }).forEach(function(l){ const sub = tag(l) + ' · ' + msCountWord(l.n, T.places);
    h += (D.full && l.pub) ? '<button type="button" class="dash-door" style="margin:0 0 6px;" onclick="openListImpact(\'' + attrStr(l.id) + '\')"><span dir="auto">' + escapeHtml(l.name) + '</span><span>' + sub + ' · ' + T.detail + '</span></button>' : '<div class="row rowblock"><div class="pn" dir="auto">' + escapeHtml(l.name) + '</div><div class="ps">' + sub + '</div></div>'; });
  const tr = function(t){ return (D.full && t.pub) ? '<button type="button" class="dash-door" style="margin:0 0 6px;" onclick="openTripReport(\'' + attrStr(t.id) + '\')"><span dir="auto">' + escapeHtml(t.name) + '</span><span>' + tag(t) + ' · ' + T.tripRep + '</span></button>' : '<div class="row rowblock"><div class="pn" dir="auto">' + escapeHtml(t.name) + '</div><div class="ps">' + tag(t) + '</div></div>'; }; /* r121 (أ-٢٥): تقرير الرحلة العامة — للمستوى الكامل */ const rt = ms.trips.filter(function(t){ return !t.plan; }), pl = ms.trips.filter(function(t){ return t.plan; }); const gs = (helpLang === 'ar' ? ' style="letter-spacing:0; text-transform:none; font-size:11px;"' : '');
  h += '<div class="gsec"' + gs + '>' + T.myTrips + '</div>' + (rt.length ? rt.map(tr).join('') : '<div class="mp-empty mini">' + T.noTrips + '</div>' + (D.asOwner ? '' : '<button type="button" class="dash-door" onclick="mpCloseAll(\'dashBackdrop\'); switchTab(\'Trips\')"><span>' + T.goTrips + '</span><span></span></button>'));
  if (pl.length) h += '<div class="gsec"' + gs + '>' + T.myPlans + '</div>' + pl.map(tr).join('');
  body.innerHTML = h + msFoot(); if (ms.mine && S.places && msTodo().length) msCountAll(); /* r120 (ع-٦): قوائم بلا عدّ مخزَّن تُعدّ مرة وتُخزَّن — صارت عند فتح «محتواي» لا مع كل فتح للّوحة */ }
async function openMyStats(uid, backFn, fresh){ /* ب-٢-٢-ب: للمالك backFn يعيد إلى قائمة المنتقين أو بطاقة المستخدم */
  if (!currentUser){ openAuthModal(); return; }
  const target = (typeof uid === 'string' && uid) ? uid : currentUser.uid; const asOwner = target !== currentUser.uid; if (asOwner && !isOwner) return;
  const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return;
  dashSet(msT().title, /* r120 (ق١١-١٣-٠٢ · ق١١-١٨-١٨): الاسم الذي طلبه المالك · r121: بلغة اللوحة */ asOwner ? (typeof backFn === 'function' ? backFn : adminBack) : null); /* ب-٢-٢-أ٢ (v3): من الدرج Back إليه عبر mpOpenThen · ب-٢-٢-ب: للمالك إلى من فتحها */
  msDir(); body.innerHTML = '<div class="mp-empty mini">' + msT().load + '</div>'; bd.classList.add('show'); const __g = __dashGen; /* شاشتي في الورقة — بعد كل انتظار: إن فُتحت شاشة أخرى لا أرسم */
  let prof = null, lists = [], trips = [];
  try{ let profErr = null; const r = await Promise.all([mpData.profiles.get(target).catch(function(e){ profErr = e; return null; }), mpData.cityLists.byOwner(target), mpData.trips.byOwner(target)]); if (__g !== __dashGen) return; if (profErr) throw profErr; /* المراجعة المستقلة r121-أ٢ (١٢): قراءة الملف فشلت ⇒ خطأ وزرّ إعادة — لا لوحة «عادي» لمنتقٍ موثَّق */
    prof = r[0]; msLast = { target: target, parents: [], backFn: (typeof backFn === 'function') ? backFn : null, mine: !asOwner && mpAccountReady() /* r120 (ع-٦): حسابي ومستنده محمَّل ⇒ الأعداد من المخزَّن */ }; r[1].forEach(function(d){ const x = d.data() || {}; msLast.parents.push({ id: d.id, data: x, cityId: x.cityId, n: (x.splitV === 1 && Array.isArray(x.index)) ? x.index.length : liveCountOf(x.categories) }); lists.push({ id: d.id, cityId: x.cityId, name: x.cityName || x.cityId || d.id, pub: x.public === true, shared: Array.isArray(x.sharedWith) ? x.sharedWith.length : 0, views: x.viewCount || 0, seen: x.seenCount || 0, bm: x.bookmarkCount || 0, n: (x.splitV === 1 && Array.isArray(x.index)) ? x.index.length : liveCountOf(x.categories) }); });
    r[2].forEach(function(d){ const x = d.data() || {}; trips.push({ id: d.id, plan: x.dayPlan === true, name: tripTitle(x) || 'Trip' /* r120 (ع٤-٣) */, pub: x.public === true, shared: Array.isArray(x.sharedWith) ? x.sharedWith.length : 0, views: x.viewCount || 0, seen: x.seenCount || 0, saves: x.saveCount || 0, cities: (Array.isArray(x.cities) && x.cities.length ? x.cities : (x.cityId ? [x] : [])).map(function(c){ return { id: c.cityId, name: c.cityName || c.cityId }; }) /* r121: مدن الرحلة لبلاطة «مدن» */ }); });
  }catch(e){ mpSwallow(e, 'my stats'); if (__g !== __dashGen) return; /* المراجعة المستقلة r121-أ٢ (٥) */ body.innerHTML = '<div class="mp-empty mini">' + escapeHtml(msT().err + mpErrText(e)) + '</div><button type="button" class="dash-door" onclick="openMyStats(' + (asOwner ? "'" + attrStr(target) + "'" : '') + ')"><span>' + msT().retry + '</span><span></span></button>'; return; }
  const isCur = !!(prof && prof.verified === true); const nick = (prof && prof.nickname) || (asOwner ? target.slice(0, 8) : ((userListData && userListData.nickname) || 'You'));
  const plans = trips.filter(function(t){ return t.plan; }), realT = trips.filter(function(t){ return !t.plan; }); /* r120 (ع٥-٣ · ق١١-١٨-٢٣ ٢): خطة اليوم تُعدّ وتُسرد وحدها — «Trips» للرحلات فقط */
  const pubL = lists.filter(function(l){ return l.pub || l.shared > 0; }), pubT = trips.filter(function(t){ return t.pub || t.shared > 0; }); /* r122 (ق١٢-٠١-٦٢): ما يفتحه غيري — العام والمشارَك بالاسم — يدخل اللوحة كاملًا (كان العام وحده: r121 «ما لا يُعرض لا يُقرأ») */
  const wasOpen = function(x){ return !(x.pub || x.shared > 0) && ((x.views || 0) > 0 || (x.seen || 0) > 0); }, xL = lists.filter(wasOpen), xT = trips.filter(wasOpen); /* r155 (ق١٢-٣١-٧٩ «ج»): ما صار خاصا بعد أن تصفحه غيري — أسابيعه تقرأ ليبقى تصفحه الماضي في رقم الفترة (الخاص يجمد الرقم ولا يسقطه). ما لم يتصفح قط لا يقرأ. المحذوف لا مستند له فلا يقرأ */
  const ms = msLast; /* r120 (المراجعة المستقلة): لوحة أحدث بدّلت msLast أثناء الانتظار ⇒ هذا الردّ لا يرسم ولا يعدّ بسياقها */
  const full = isCur || asOwner; /* r121 (ق١١-٢٧-٠٦ · أ-٣٢): التحليل للمنتقي — ومالك التطبيق يرى المستوى الكامل لأي حساب */
  if (msPeriod === 'A'){ await msAllOpen(ms, { target: target, asOwner: asOwner, full: full, isCur: isCur, nick: nick, prof: prof, lists: lists, trips: trips, pubL: pubL, pubT: pubT, plans: plans, realT: realT, go: fresh === 'all' || (fresh === true && asOwner), fresh: fresh === true, gen: __g }); return; } /* r155 (المواصفة ٥ · ق١٢-٣١-٨٧): «All time» حتى اليوم */
  /* r121 (ق١٢-٠١-٠٨ ١): أربع فترات — «هذا الأسبوع» من أحده إلى اليوم بلا سهم فرق (أسبوع ناقص لا يُقارَن بكامل) · «الأسبوع الماضي» كامل وسهمه مقابل الأسبوع الذي قبله · «٤ أسابيع» و«١٢ أسبوعًا» بلا سهم */
  /* r121 (ق١٢-٠١-١٢ · أ-٣٧): «الأسبوع الماضي» و«٤ أسابيع» و«١٢ أسبوعًا» أسابيع كاملة تنتهي بالسبت الماضي، وكلٌّ تُقارَن بالفترة التي قبلها بطولها (فرق ونسبة) — «هذا الأسبوع» وحده الجاري بلا مقارنة */
  const LW = msPeriod === 'L', K = msPeriod === 4 ? 4 : msPeriod === 12 ? 12 : 1, pi = LW ? 1 : K === 4 ? 2 : K === 12 ? 3 : 0, W1 = pi === 0;
  const dow = new Date(mpDayKey() + 'T00:00:00Z').getUTCDay(), off = W1 ? 0 : dow + 1, nCur = W1 ? dow + 1 : K * 7, WK = W1 ? 1 : 2 * K; /* off: أيام الأسبوع الجاري تُتخطّى للماضي بلا قراءة · WK: أسابيع المصدر المقروءة (للماضي: هو والذي قبله، والجاري يُتخطّى) */
  const wks = function(kind, id){ return mpData.viewers.weeks(kind, id, WK, W1 ? 0 : 1).catch(function(e){ mpSwallow(e, 'viewers'); return null; }); };
  const wkUse = []; for (let i = 0; i < WK; i++) wkUse.push(mpData.viewers.week(i + (W1 ? 0 : 1))); /* أسابيع الفترة (وسابقها للماضي) — الأحدث أولًا */
  /* r121 (أ-٣٠ · «ما لا يُعرض لا يُقرأ»): للجميع — المستندات اليومية للحساب، وأسابيع كل قائمة ورحلة عامة، ومستند أسبوع كل قائمة («مدن»: هل تُصفّح فيها مكان). للمستوى الكامل وحده — إحصاء كل قائمة (حفظ أماكنها وأبوابها) ومستند «وصل بالبطاقة» الأسبوعي.
     خرج من القراءة: السجل الأسبوعي للحساب («الزوّار» لا يُعرض) · مستند لكل بطاقة · إحصاء كل رحلة · أسابيع المشارَك بالاسم · ثلاثون يومًا للمنتقي */
  /* ق١٢-٠١-١٢ (٤): أسابيع «٤» و«١٢» كاملة فأرقامها لا تتغيّر — قراءات الفترة تُحفظ على الجهاز حتى يبدأ أسبوع جديد (زر «تحديث» يقرأ من جديد). إحصاء القائمة «كل الوقت» لا يُحفظ: يُقرأ كل مرة */
  const xSig = xL.map(function(l){ return l.id; }).concat(xT.map(function(t){ return t.id; })).join(','); const sig = pubL.map(function(l){ return l.id; }).concat(pubT.map(function(t){ return t.id; })).join(',') + (xSig ? '|' + xSig : '') /* المحفوظ على الجهاز لمعرفات ما يقرأ كله */, ck = target + '|' + K + '|' + (full ? 1 : 0), cw = mpWeekKey(); const dev = (K > 1 && fresh !== true) ? msDevGet(ck, cw, sig) : null; const f0 = mpData.stats._fails || 0;
  const st = await Promise.all([dev ? dev.d : mpData.stats.curatorDays(target, nCur + (W1 ? 0 : nCur), off), dev ? dev.l : Promise.all(pubL.map(function(l){ return wks('l', l.id); })), dev ? dev.t : Promise.all(pubT.map(function(t){ return wks('t', t.id); })),
    full ? Promise.all(pubL.map(function(l){ return mpData.stats.listDoc(l.id); })) : Promise.resolve([]), dev ? dev.c : (full ? Promise.all(wkUse.map(function(w){ return mpData.stats._get('stats_cards', target + '__w_' + w); })) : Promise.resolve([])),
    dev ? dev.s : Promise.all(pubL.map(function(l){ return Promise.all(wkUse.map(function(w){ return mpData.stats._get('stats_lists', l.id + '__w_' + w); })); })),
    (dev && Array.isArray(dev.x) && dev.x.length === 3) ? dev.x : Promise.all([Promise.all(xL.map(function(l){ return wks('l', l.id); })), Promise.all(xT.map(function(t){ return wks('t', t.id); })), Promise.all(xL.map(function(l){ return Promise.all(wkUse.map(function(w){ return mpData.stats._get('stats_lists', l.id + '__w_' + w); })); }))])]); /* ق١٢-٣١-٨١ (ز): ومستند أسبوع كل قائمة منها — لتبقى مدينتها في «المدن» بالمعيار نفسه (تصفح مكان فيها) */
  const xLw = st[6][0] || [], xTw = st[6][1] || [], xLs = st[6][2] || [], cityL = pubL.concat(xL), cityS = st[5].concat(xLs), allLw = st[1].concat(xLw), allTw = st[2].concat(xTw);
  if (__g !== __dashGen || msLast !== ms) return; /* r115-ب: لوحة أحدث (أو إغلاق) أثناء القراءة — لا رسم ولا عدّ */
  if (K > 1 && !dev && (mpData.stats._fails || 0) === f0 && !allLw.concat(allTw).some(function(x){ return x === null; })) msDevPut(ck, { v: 1, w: cw, sig: sig, at: Date.now(), d: st[0], l: st[1], t: st[2], c: st[4], s: st[5], x: [xLw, xTw, xLs] }); /* قراءة فشلت — أسابيع أو يوم أو مستند — لا تُحفظ (المراجعة المستقلة ٢: القارئ يعيد {} عند الفشل، فكانت الأصفار تُحفظ) */
  const days = st[0], curW = function(ws){ return W1 ? ws.slice(-1) : ws.slice(-K); }, prvW = function(ws){ return W1 ? [] : ws.slice(0, K); }, curN = function(a){ return a.slice(0, W1 ? 1 : K); }, prvN = function(a){ return W1 ? [] : a.slice(K, 2 * K); }; /* W: أسابيع المصدر، الأقدم أولًا · N: مستندات wkUse، الأحدث أولًا */
  const agg = function(rows, pickW, pickN){ const d = function(k){ return msSum(rows, k); }; const vOf = function(ws){ return ws ? msSum(pickW(ws), 'v') : null; };
    const lv = st[1].map(vOf), tv = st[2].map(vOf); const tot = function(a){ return a.some(function(x){ return x === null; }) ? null /* قراءة الأسابيع فشلت — تُعرض «—» لا صفرًا (المراجعة ٣٤) */ : a.reduce(function(s, x){ return s + x; }, 0); };
    const lvAll = lv.concat(xLw.map(vOf)); const top = []; cityL.forEach(function(l, i){ const pv = msSum(pickN(cityS[i] || []), 'place_open_w'); if (pv > 0) top.push({ name: l.name, v: pv }); }); /* مدن (ق١٢-٠١-٠٨ ٤): مدن قوائمي العامة التي تُصفّح فيها مكان في الفترة — من القائمة أو من رحلة لي. r155 (ق٠١-٠١-٠١): الرقم المعروض عدد تصفح أماكنها نفسه (كان عدد فتح القائمة فظهرت مدينة بصفر وغابت مدينة فتحت قائمتها) — الاختيار والترتيب والرقم شيء واحد */
    top.sort(function(a, b){ return (b.v - a.v) || String(a.name).localeCompare(String(b.name)); }); const lo = tot(lvAll), to = tot(tv.concat(xTw.map(vOf))); /* lv و tv بترتيب العام كما هما (للترتيب والمدن)؛ المجموع يضم ما صار خاصا */
    const o = { va: d('visitor_day'), vt: d('visit_day'), lo: lo, to: to, po: d('place_open'), eo: d('event_open'), so: d('spot_open') /* r126 (ق١٢-١٧-١٣): عدّادا الفعاليات وSpotlight */, cp: d('page_view'), ci: top.length, top: top.slice(0, 5).map(function(x){ return x.name; }), topV: top.slice(0, 5).map(function(x){ return x.v; }), lv: lv, tv: tv,
      dC: d('from_community'), dL: d('from_link'), dP: d('from_curator'), sent: d('export'), arr: pickN(st[4]).reduce(function(a, x){ return a + (Number(x && x.view_total) || 0); }, 0),
      lb: d('bm_list'), tb: d('bm_trip'), pb: d('place_bm'), cl: d('contact_click'), fN: d('follow'), fC: d('fol_community'), fL: d('fol_link'), fP: d('fol_curator') };
    o.acts = o.lb + o.tb + o.pb; o.opens = (lo === null || to === null) ? null : lo + to; return o; };
  const prvRows = W1 ? [] : days.slice(nCur, 2 * nCur), oldRows = prvRows.slice(-7) /* أقدم أسبوع في الفترة السابقة */, hasPrv = !W1 && (oldRows.some(function(r){ return Object.keys(r || {}).some(function(k){ return k !== 'day' && (Number(r[k]) || 0) > 0; }); }) || allLw.concat(allTw).some(function(ws){ return !!ws && (Number((prvW(ws)[0] || {}).v) || 0) > 0; })); /* المراجعة المستقلة (٤): السهم حين تكون الفترة السابقة مغطّاة من أسبوعها الأول — فترة بدأت أرقامها في وسطها تُظهر نموًّا كاذبًا */ /* قرار ١٠-٠٩-٠٧: الأرقام من اليوم الأول والفرق حين يكون للأسبوع السابق رقم — لا سهم يقارن بفراغ */
  const n = agg(days.slice(0, nCur), curW, curN), p = hasPrv ? agg(prvRows, prvW, prvN) : null;
  const spark = []; if (K === 1) days.slice(0, W1 ? dow + 1 : 7).reverse().forEach(function(r){ spark.push(Number(r.visitor_day) || 0); }); /* منحنى الأيام للأسبوع الواحد (يوم الأحد يوم واحد فلا منحنى)؛ الفترتان الأطول ببطاقة أعمدتهما الأسبوعية */
  const wk = {}, wkLab = []; if (K > 1){ const dk = { va: 'visitor_day', vt: 'visit_day', po: 'place_open', eo: 'event_open', so: 'spot_open', cp: 'page_view', lb: 'bm_list', tb: 'bm_trip', pb: 'place_bm', cl: 'contact_click' }; Object.keys(dk).concat(['lo', 'to', 'ci']).forEach(function(k){ wk[k] = []; }); /* ق١٢-٠١-١٢ (٣): مجموع كل أسبوع من أسابيع الفترة، الأقدم أولًا — من المقروء نفسه */
    for (let w = K - 1; w >= 0; w--){ const rows = days.slice(w * 7, w * 7 + 7), j = K - 1 - w; Object.keys(dk).forEach(function(k){ wk[k].push(msSum(rows, dk[k])); }); const sw = function(arr){ return arr.reduce(function(a, ws){ return a + (ws ? (Number((curW(ws)[j] || {}).v) || 0) : 0); }, 0); }; wk.lo.push(sw(allLw)); wk.to.push(sw(allTw));
      wk.ci.push(cityL.reduce(function(a, l, i){ return a + ((Number(((cityS[i] || [])[w] || {}).place_open_w) || 0) > 0 ? 1 : 0); }, 0)); wkLab.push(wkUse[w]); }
    if (allLw.some(function(x){ return x === null; })) delete wk.lo; if (allTw.some(function(x){ return x === null; })) delete wk.to; /* المراجعة المستقلة (٨): قراءة أسابيع فشلت — بلاطتها «—» فلا بطاقة أعمدة لها */ }
  const nPlaces = lists.reduce(function(a, l){ return a + (l.n || 0); }, 0);
  ms.lists = lists; ms.trips = trips; ms.listAll = {};
  if (full) pubL.forEach(function(l, i){ const sl = st[3][i] || {}; ms.listAll[l.id] = { bm: l.bm, doors: [['Community', Number(sl.open_community) || 0], ['Shared link', Number(sl.open_app) || 0], ['Curator page', Number(sl.open_curator) || 0]] }; }); /* r120 (ق١١-٢٤-٠٦): أرقام القائمة لشاشتها وتقريرها — مبدأ المستويين */
  ms.D = ms.rep = { K: K, pi: pi, last: LW, wk: wk, wkLab: wkLab, dev: dev ? dev.at : 0, daily: days.slice(0, nCur).reverse().map(function(r){ return { day: r.day, v: Number(r.visitor_day) || 0 }; }) /* مخطط «الحسابات الزائرة في كل يوم» في التقرير */, nick: nick, asOwner: asOwner, full: full, isCur: isCur, n: n, p: p, spark: spark, impact: { num: n.acts, den: n.opens } /* معدل التأثير (ق١٢-٠١-٠٨ ٣): أفعال الفترة ÷ مرات تصفّح القوائم والرحلات فيها — بلا حدّ أدنى، والعددان مكتوبان */, followers: (prof && typeof prof.followerCount === 'number') ? prof.followerCount : 0,
    sum: { places: nPlaces, cities: lists.filter(function(l){ return l.n > 0; }).length, trips: realT.length, plans: plans.length, pubL: pubL.length, pubT: pubT.filter(function(t){ return !t.plan; }).length },
    most: { l: pubL.map(function(l, i){ return { id: l.id, name: l.name, np: l.n, a: l.seen || 0, v: n.lv[i] || 0, b: l.bm }; }), t: pubT.map(function(t, i){ return { id: t.id, name: t.name, plan: t.plan, a: t.seen || 0, v: n.tv[i] || 0, b: t.saves }; }) } };
  msDraw(); if (msLast) msLast.pmP = msPmLoad(fresh === true); /* r155: رقم الأماكن الراهن بعد الرسم — من المحفوظ لليوم أو بقراءته */
}
/* ب-٢-٢-أ٢ (المسودة v3 · ٧): Become a curator نافذة مسماة بالقشرة الليلية — شرح مختصر · بلاطتا المحتوى العام · حقل السبب ≤ ٣٠٠ بعدّاد · الحالة بعد الإرسال في المكان نفسه (Pending · Accepted · Declined) */
function curReqHtml(r, nL, nT){ /* r139: نص نافذة «Become a curator» دالة مستقلة بلا أثر — ترسمها النافذة والشرح المتحرّك من مصدر واحد */
  let h = '<div class="ctx">A curator\'s page showcases their favorites. Curators are invited by MyPickz or apply here.</div>'
    + '<div class="admtiles" style="grid-template-columns:1fr 1fr;"><div class="admtile"><b>' + nL + '</b><span>public lists</span></div><div class="admtile"><b>' + nT + '</b><span>public trips</span></div></div>';
  if (r){ const st = String(r.status || 'pending'); const when = r.at ? mpDayKey(+new Date(r.at)) : ''; h += '<div class="dash-door plain"><span>' + (st === 'accepted' ? '✓ Accepted — your badge is on' : st === 'declined' ? 'Request declined' : 'Request sent · Pending') + '</span><span class="num">' + (when ? 'since ' + msDayLabel(when) : '') + '</span></div><div class="ctx">' + (st === 'pending' ? 'We\'ll notify you here.' : st === 'accepted' ? 'Your curator page is live.' : (curReqCanAgain(r) ? 'You can ask again now.' : 'You can ask again from ' + msDayLabel(new Date((Number(r.at) || Date.now()) + CUR_REQ_AGAIN_MS).toISOString().slice(0, 10)) + '.')) + '</div>'; }
  const again = !!(r && String(r.status) === 'declined' && curReqCanAgain(r)); /* r118-ط (ص-١٠): بعد أسبوع من تاريخ الطلب يعود النموذج — والإرسال يعدّل المستند نفسه */
  if (r && !again){ }
  else { h += '<label class="flabel">Tell us briefly why </label><textarea id="curReqText" class="modal-input" rows="3" placeholder="e.g. I document the cafés of Jeddah with what to order…"></textarea><button type="button" class="btn btn-brass wide" style="margin-top:12px;" id="curReqSend" onclick="sendCuratorRequest()">Send request</button>'; }
  return h; }
async function openCuratorRequest(){
  if (!currentUser){ openAuthModal(); return; }
  const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return;
  dashSet('⭐ Become a curator', null); bd.classList.add('show');
  if (currentUserSuspended){ body.innerHTML = '<div class="ctx" id="curReqHeld">' + MP_SUSPENDED_REQUEST + '</div>'; return; } /* r121 (ب-١٠ · ق١٢-٠١-٣٠ — قيس: الموقوف كان يكتب سببه ويضغط الإرسال فيرى «Could not send — you don\'t have access»): يُقال له عند الفتح، بلا حقل ولا زر */
  body.innerHTML = '<div class="mp-empty mini">Loading…</div>';
  let r = null, nL = 0, nT = 0; try{ const x = await Promise.all([mpData.requests.mine(currentUser.uid).catch(function(){ return null; }), mpData.cityLists.byOwner(currentUser.uid), mpData.trips.byOwner(currentUser.uid)]); r = x[0]; x[1].forEach(function(d){ const v = d.data() || {}; if (v.public === true) nL++; }); x[2].forEach(function(d){ const v = d.data() || {}; if (v.public === true) nT++; }); }catch(e){ mpSwallow(e, 'curator request'); }
  window.__curReqAgain = !!(r && String(r.status) === 'declined' && curReqCanAgain(r)); /* r118-ط (ص-١٠): بعد أسبوع من تاريخ الطلب يعود النموذج — والإرسال يعدّل المستند نفسه */
  const h = curReqHtml(r, nL, nT);
  body.innerHTML = h; mpLenWatch('curReqText', MP_LIMITS.request); /* r100-ج */
}
const CUR_REQ_AGAIN_MS = 7 * 86400000; /* ق١١-١٢-٠٥ (٣-٣): أسبوع — يطابق القاعدة */
function curReqCanAgain(r){ return !!r && typeof r.at === 'number' && Date.now() >= r.at + CUR_REQ_AGAIN_MS; }
async function sendCuratorRequest(){
  if (currentUserSuspended){ showToast(MP_SUSPENDED_REQUEST); return; } /* r121 (ب-١٠): لا طلب يُرسَل ليُرفض */
  const ta = document.getElementById('curReqText'); const text = String((ta && ta.value) || '').trim(); if (!text){ showToast('Tell us briefly why'); return; } if (!mpLenOk('curReqText', MP_LIMITS.request)) return; /* r100-ج */
  const btn = document.getElementById('curReqSend'); if (btn) btn.disabled = true;
  try{ if (window.__curReqAgain) await mpData.requests.again(currentUser.uid, text); else await mpData.requests.create(currentUser.uid, text); }catch(e){ mpSwallow(e, 'request'); mpErrToast('Could not send', e); if (btn) btn.disabled = false; return; }
  showToast('Request sent — pending'); const el = document.getElementById('drCuratorStatus'); if (el) el.textContent = 'Pending'; /* الحالة ببند الدرج */
  openCuratorRequest();
}
/* ب-٢-٢-أ٢ (المسودة v3 · ١٥): Report a problem نافذة مسماة — نوع المشكلة شرائح (يُخزَّن داخل النص لا حقلًا جديدًا بالقواعد) · الوصف ≤ ٢٠٠ بعدّاد · الشاشة الحالية ورقم البناء يُرفقان داخل النص */
let reportKind = 'broke', reportBackFn = null;
function reportPickKind(k){ reportKind = k; document.querySelectorAll('#repKinds .chip').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-k') === k); }); reportBody(); }
function reportAppProblem(backFn){ /* r121 (ب-١٦ · ق١٢-٠١-١٧): «Something broke» بلاغ يولّده التطبيق من حال هذا الجهاز — يرى صاحبه ما يُرسَل قبل إرساله؛ الأنواع الأخرى وصف يكتبه كما كانت · backFn: «Add a fault» من شاشة Fault analysis يعود إليها */
  if (!currentUser){ openAuthModal(); return; }
  if (mpSuspReportGate()) return;
  const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return;
  reportKind = 'broke'; reportBackFn = (typeof backFn === 'function') ? backFn : null;
  dashSet('⚑ Report a problem', reportBackFn);
  body.innerHTML = '<label class="flabel">What kind?</label><div class="chiprow" id="repKinds" style="flex-wrap:wrap;">' + [['broke', 'Something broke'], ['data', 'Wrong data'], ['idea', 'Suggestion'], ['other', 'Other']].map(function(t){ return '<button type="button" class="chip' + (t[0] === 'broke' ? ' on' : '') + '" data-k="' + t[0] + '" onclick="reportPickKind(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div><div id="repBody"></div>';
  bd.classList.add('show'); reportBody();
}
function reportBody(){ const el = document.getElementById('repBody'); if (!el) return; const acts = function(fn, on){ return '<div style="display:flex; gap:8px; margin-top:14px;"><button type="button" class="btn btn-ghost" style="flex:1" onclick="dashBack()">Cancel</button><button type="button" class="btn btn-brass" style="flex:1" id="repSend" onclick="' + fn + '"' + (on ? '' : ' disabled') + '>Send report</button></div>'; };
  if (reportKind === 'broke'){ if (!(faDraft && faDraft.gen === __dashGen)) faDraft = null; /* الورقة نفسها فُحصت: لا فحص ثانٍ */ el.innerHTML = '<div class="gsec">What we will send</div>' + repFaultBoxHtml() + '<label class="flabel">Add a note (optional)</label><textarea id="repNote" class="modal-input" rows="3" placeholder="e.g. It happened when I moved a stop to day 2…"></textarea>' + acts('sendFaultReport()', false); mpLenWatch('repNote', MP_LIMITS.report); faultPrepare(); return; }
  /* r136 (ق١٢-٢١-١٨ · ملاحظة المالك ٢١ ديسمبر: «تحديد النوع من المستخدم وقد لا يركّز فيه» — بلاغ بنوع آخر كان يصل نصًّا بلا حالة الجهاز وفي شاشة أخرى): كل نوع يحمل حالة الجهاز نفسها (faultReports) ونصّه ملاحظة مسبوقة بنوعه — النوع وسمٌ لا وجهة */
  el.innerHTML = '<label class="flabel">What went wrong? </label><textarea id="repText" class="modal-input" rows="3" placeholder="e.g. The map did not open after pasting a link…"></textarea>'
    + '<div class="gsec">What we will send with it</div>' + repFaultBoxHtml() + acts('sendAppReport()', !faSending); mpLenWatch('repText', repTextMax()); /* r100-ج */ faultPrepare();
}
const REP_KINDS = { broke: 'Something broke', data: 'Wrong data', idea: 'Suggestion', other: 'Other' };
const REP_WAIT_N = 40;
function repTag(){ return reportKind === 'broke' ? '' : '[' + (REP_KINDS[reportKind] || 'Other') + '] '; }
function repTextMax(){ return MP_LIMITS.report - repTag().length; } /* سقف القاعدة على note كلها (٢٠٠) — الوسم منها */
async function sendAppReport(){
  if (mpSuspReportGate()) return; if (faSending) return; /* المراجعة المستقلة (١): ضغطة ثانية والإرسال جارٍ — انتهاء فحص الجهاز كان يعيد تفعيل الزر — لا بلاغ ثانٍ */
  const ta = document.getElementById('repText'); const text = String((ta && ta.value) || '').replace(/\s+/g, ' ').trim(); if (!text){ showToast('Please describe the problem'); return; } if (!mpLenOk('repText', repTextMax())) return; /* r100-ج: رسالة قبل الحفظ */
  if (navigator.onLine === false){ showToast('You are offline — the report can’t be sent now'); return; }
  const btn = function(){ return document.getElementById('repSend'); }; const g = __dashGen, uid = currentUser.uid, gen = mpSessionGen, tag = repTag(), kindName = REP_KINDS[reportKind] || 'Other', tab = currentTab || 'Places'; faSending = true; if (btn()) btn().disabled = true;
  const free = function(){ faSending = false; if (g === __dashGen && btn()) btn().disabled = false; };
  if (!(faDraft && faDraft.gen === g && faDraft.rec)){ try{ await faultPrepare(); }catch(e){ mpSwallow(e, 'report prepare'); } for (let i = 0; i < REP_WAIT_N && faPrepGen === g && !(faDraft && faDraft.gen === g && faDraft.rec); i++) await new Promise(function(f){ setTimeout(f, 100); }); } /* الفحص لم ينتهِ بعد (مرسل سريع): يُنتظر حتى ينتهي — أربع ثوانٍ على الأكثر — ثم يُرسَل معه؛ وإن تعذّر فالنص وحده */
  if (!mpSameUser(uid, gen)){ faSending = false; return; } const d = (faDraft && faDraft.gen === g && faDraft.rec) ? faDraft : null;
  try{ let r = 'none'; if (d){ r = await faultSendRec(uid, gen, d, tag + text); if (r === 'left'){ faSending = false; return; } if (r === 'sent' && faDraft === d) faDraft = null; }
    if (r !== 'sent') await mpData.reports.create(uid, 'app', '', ('[' + kindName + ' · ' + tab + ' · ' + MP_BUILD + '] ' + text).slice(0, 260)); /* فحص الجهاز تعذّر، أو بلاغات الجهاز الخمسة لليوم استُنفدت (المراجعة المستقلة ٧: الأنواع النصية كانت بلا سقف): البلاغ لا يضيع — يُرسَل نصًّا كما كان */
  }catch(e){ mpSwallow(e, 'report'); mpErrToast('Could not report', e); free(); return; }
  faSending = false; showToast('Thanks — we will look into it'); if (g === __dashGen) dashBack();
}
let vcuStep = ''; // ر٧٢-أ-٢ز: آخر مرحلة بلغها فتح طبقة الشخص (للتشخيص على الجهاز)
let vcuSeq = 0; /* r109 (المراجعة الثانية): فتحان متداخلان (ضغطتان · شخص ثم آخر) — الأخير وحده يُكمل، والسابق يتوقف عند أول عودة من انتظار فلا يخلط مدن شخصين ولا يسكن ذاكرة الجلسة */
async function viewCommunityUser(uid){
  const __arr = cmArriveDoor; cmArriveDoor = null; /* r121 */ const __car = cmCarrier; cmCarrier = false; /* r155 */
  const __seq = ++vcuSeq; const __mine = function(){ return vcuSeq === __seq; };
  vcuStep = 'profile'; communityUserLayer = null;
  viewingUserUid = uid;
  viewingUserData = null; const __tp = performance.now(); let __pErr = null; let __vd = null; try{ __vd = await mpData.profiles.get(uid); }catch(e){ __pErr = e; mpSwallow(e, 'profile'); } if (!__mine()) return; viewingUserData = __vd; if (__vd && __vd.held === true && !(typeof isOwner !== 'undefined' && isOwner === true)){ viewingUserData = { uid: uid, nickname: 'user', publicCityIds: [], held: true }; showToast('This person is not available'); } /* r134 (م-١٥ · المراجعة الثانية ٥): صفحة شخص موقوف لا تعرض اسمه ولا نبذته ولا وسيلة تواصله لغير مالك التطبيق */ logTiming('[CM] person: profile in ' + Math.round(performance.now() - __tp) + 'ms'); /* د-٥ */ // r72r-1: الملف طازج بكل فتح (المدن الجديدة تظهر) — لا من ذاكرة المجتمع
  if (!viewingUserData) viewingUserData = communityUsers.find(u => u.uid === uid);
  if (!viewingUserData){ // ر٦٥: صاحب بطاقة لم يصل ملفه للقائمة (تحميل ناقص أو ملف حديث) — يُقرأ مفردًا بدل الانهيار
    let __vd2 = null; try{ __vd2 = await mpData.profiles.get(uid); }catch(e){ __pErr = e; mpSwallow(e, 'profile'); } if (!__mine()) return; viewingUserData = __vd2;
    if (!viewingUserData){ viewingUserData = { uid: uid, nickname: 'user', publicCityIds: [] }; if (__pErr) mpErrToast('Could not load this person', __pErr); } /* r100-د: الملف الوهمي «user» يُعلَن سببه */
  }
  communityViewingCityId = null;
  viewingCommunityTripId = null;
  document.getElementById('communityBody').innerHTML = `<div class="mp-empty mini">Loading…</div>`;
  if (currentUser && uid !== currentUser.uid && viewingUserData && (viewingUserData.hasAnyPublicContent === true || viewingUserData.verified === true)){ mpAccountArrive(uid, __arr || 'community'); } /* r155: حدث فتح الحساب acct_open انتقل إلى mpAccountOpened (أسفل) — مع كل دخول إلى صفحته، ولا يُعدّ حين الطبقة حاملة */ /* r121 (أ-٧ · أ-٨ · أ-١٣ · أ-١٧): زيارة الحساب ببابها وحدث تصفّحه — لحساب له محتوى عام وحده، وقبل عدّ المشاهدة لا بعده (فشل ذاك لا يُسقط هذا — المراجعة المستقلة ٤) */
  // ✅ يعمل الآن (المرحلة ٣) — الاستثناء الأمني الجديد يسمح بتحديث viewCount لملف عام
  try{
    const __bv = (!__car && viewingUserData && (viewingUserData.hasAnyPublicContent === true || viewingUserData.verified === true)) ? await mpAccountOpened(uid) : false; /* r155 (ق١٢-٣١-٢٢ · ٢٥ · ٢٦): كل دخول إلى صفحة الحساب يُعدّ له — الحدث ورقم الملف معًا */ /* r122 (المراجعة المستقلة ١): لحساب له ملف عام وحده — من يشارك بالاسم فقط لا ملف له يُحدَّث، فالطلب كان يُرسل ليُرفض */ /* r120 (ع-٣): مرة في الجلسة */
    if (currentUser && uid !== currentUser.uid && viewingUserData && (viewingUserData.hasAnyPublicContent === true || viewingUserData.verified === true)) mpViewerMark('p', uid); /* r120 (ق١١-١٤-٠٩ · ق١١-١٤-١١): مشاهد الأسبوع · r122: لحساب له محتوى عام وحده — من يشارك بالاسم فقط لا يفتح له القاعدة هذا السجل، فلا طلب يُرسل ليُرفض (كان خطأ عدّ الملف يقفز عنه) */
    if (__bv !== false && __mine()) viewingUserData.viewCount = (viewingUserData.viewCount||0) + 1; /* الدفعة ٢ (ك-١١): ملفي لا يُعدّ لي */
  }catch(e){}
  if (!__mine()) return;
  // تحميل كسول: فقط تفاصيل مدن هذا المستخدم المفتوح حاليًا، مو كل مستخدمي Community دفعة وحدة
  viewingUserCities = []; const __vc = [];
  const __pk = ((viewingUserData && Array.isArray(viewingUserData.publicCityIds)) ? viewingUserData.publicCityIds.slice().sort().join(',') : ''); const __pc = cmPersonCities[uid]; if (__pc && __pc.key === __pk && Date.now() - __pc.at < CM_MARKET_TTL){ viewingUserCities = __pc.cities.slice(); logTiming('[CM] person: cities from session (' + viewingUserCities.length + ')'); } /* r109: ذاكرة الجلسة صالحة ما دام ملفه (المقروء طازجًا) يذكر المدن نفسها وما دامت داخل المهلة */ /* r105-ب (قياس: زيارة الشخص ثانيةً كانت تعيد استعلام فهرسه وتركيب كل مدينة مفتوحة) — مرة بالجلسة كصفحة المنتقي */
  else try{
    let __qRows = []; try{ __qRows = await mpData.cityLists.publicByOwner(uid); }catch(e){ mpSwallow(e, 'public by owner'); } /* خ-٦: الفهرس وحده — مدينة الطبقة ٣ تُركَّب عند فتحها (cmEnsureCity) */ // r72s: اتحاد المصدرين كما بصفحة المنتقي · r72t: بالفرعية (الأماكن كاملة) — المدينة الجديدة تظهر ولو لم تصل إلى الملف العام بعد
    const __qIds = {}; __qRows.forEach(function(r){ __qIds[r.cityId || String(r.id || '').split('_').slice(1).join('_')] = r; });
    const __missing = (viewingUserData.publicCityIds || []).filter(function(cid){ return !__qIds[cid]; });
    const cityDocs = await Promise.all(__missing.map(cityId => mpData.cityLists.getIndex(uid, cityId).then(function(d){ return { exists: !!d, data: function(){ return d; } }; }).catch(function(){ return { exists: false }; }))); // r72t: عبر الطبقة (مركَّبة)
    if (!__mine()) return;
    const __all = __qRows.map(function(r){ return { exists: true, data: function(){ return r; } }; }).concat(cityDocs);
    __all.forEach(doc => {
      if (!doc.exists) return;
      const d = doc.data(); if (d.public !== true) return;
      const cityMeta = allCities().find(c => c.id === d.cityId);
      __vc.push({
        id: d.cityId,
        name: (cityMeta && cityMeta.name) || d.cityName || d.cityId,
        categories: (d.categories && typeof d.categories==='object') ? d.categories : {},
        _full: d._indexOnly !== true, _row: d, /* r105-ب */
        favoriteCount: d.favoriteCount || 0,
        bookmarkCount: d.bookmarkCount || 0,
        viewCount: d.viewCount || 0, seenCount: d.seenCount || 0
      });
    });
    viewingUserCities = __vc;
  }catch(e){}
  if (!__mine()) return;
  if (viewingUserCities.length && !(__pc && __pc.key === __pk && Date.now() - __pc.at < CM_MARKET_TTL)) cmPersonCities[uid] = { cities: viewingUserCities.filter(function(c){ return !c._shared; }), key: __pk, at: Date.now() }; /* r109 · المراجعة: مصفوفة الذاكرة غير مصفوفة العرض — القائمة المشارَكة بالاسم (cmEnsureSharedCity) تُضاف للعرض وحده ولا تسكن الذاكرة */
  logTiming('[CM] person: cities in ' + Math.round(performance.now() - __tp) + 'ms'); vcuStep = 'trips'; await loadCommunityUserTrips(uid); logTiming('[CM] person: trips in ' + Math.round(performance.now() - __tp) + 'ms');
  vcuStep = 'bookmarks'; await ensureListBookmarks();
  vcuStep = 'saves'; await ensureTripSaves(); logTiming('[CM] person: bookmarks+saves in ' + Math.round(performance.now() - __tp) + 'ms'); /* د-٥ */
  vcuStep = 'render'; renderCommunityModal(); vcuStep = 'done';
}
let communityUserLayer = null;
let communityUserTripsCity = ''; /* ر٧٣-أب (٢): «(City) All trips» من المنتقي → رحلات المستخدم مصفّاة بهذه المدينة */
// v1.40: فتح قائمة الشخص = دخول الطبقة ٣ + رفع عدّاد مشاهدات القائمة مرة واحدة بالجلسة (زائرًا لا صاحبًا)
function openCommunityCityList(cityId, origin){ /* ب-٢-١ (قرار ١٠-٠٩-٠٤): نقطة العدّ الواحدة لفتح قائمة شخص آخر — كل فتح يُعدّ بمنشئه: app (المشارَك معي) · community (الافتراضي) · curator (من صفحة المنتقي) */
  logTiming('[CM] open city list ' + cityId + ' · render…'); /* هـ-٨: علامة قبل الرسم */
  communityUserLayer = cityId; communityViewingCityId = cityId;
  popularEnsure(cityId); /* r116-أ: أعداد «saved by» للمدينة — استعلام واحد في المهلة، والشرائح تُلوَّن حين يصل */
  cmOpenMark(cityId); /* r109-ب: الفتح من الذاكرة يمرّ بقراءة التحقق — الرسم يعرض Loading حتى تعود */
  if (currentUser && viewingUserUid && viewingUserUid !== currentUser.uid) mpCountListOpen(viewingUserUid, cityId, origin, mpListIsPublic(viewingUserUid, cityId)); /* r122: نقطة العدّ الواحدة (50-ui) — r120 (ع-٣) · r121 (أ-٧ · أ-٨ · أ-١٠ · أ-١٧) */
  renderCommunityModal(); logTiming('[CM] open city list ' + cityId + ' · rendered'); /* هـ-٨ */
}
function listOpenKey(origin){ return origin === 'app' ? 'open_app' : origin === 'curator' ? 'open_curator' : 'open_community'; } // ب-٢-١: المفاتيح البيضاء لـstats_lists (§١٧-ج)
function mpIsVerified(uid){ /* ب-٢-١: أهو منتقٍ موثَّق بحسب ما حُمِّل بالجلسة (لا قراءة جديدة) — يحدد كتابة save/export بـstats_curators */
  if (!uid) return false; if ((curators || []).some(function(c){ return c.uid === uid; })) return true;
  const cu = (communityUsers || []).find(function(c){ return c.uid === uid; }); if (cu && cu.verified === true) return true;
  return !!(viewingUserData && viewingUserData.uid === uid && viewingUserData.verified === true);
}
let mpCardPublic = {}; /* r120 (المراجعة المستقلة ٣٤): ما تحقّقت القراءة لتوّها من أنه عام — «Shares sent» للمحتوى العام وحده */
function mpCardOwner(kind, id){ /* صاحب المحتوى **العام** المرسَل — قائمة أو رحلة أو مكان من قائمة، لي أو لغيري. المشارَك بالاسم ليس عامًّا. مفتاح مكان لا يحمل صاحبه (مكان من مفكرتي مثلًا) بلا صاحب يُعدّ له — ولا يُنسب إلى آخر من فُتحت صفحته (المراجعة ٣٤). */
  try{ if (!currentUser) return null;
    if (kind === 'olist') return mpCardPublic['olist:' + id] === true ? (String(id).split('_')[0] || null) : null;
    if (kind === 'otrip'){ const t = (cmCache.trips && cmCache.trips[id]) || (communityUserTrips || []).find(function(x){ return x.id === id; }) || (sharedTrips || []).find(function(x){ return x.id === id; }); return (t && t.public === true && t.ownerId) || null; }
    if (kind === 'oplace'){ const s = String(id); if (/^my_/.test(s)) return (myCityListData && myCityListData.public === true) ? currentUser.uid : null; /* مكاني من قائمتي العامة */
      return null; } /* مكان من قائمة غيري: يحسمه mpShareCount بقراءة قائمته لحظتها (المراجعة ٣٥) */
    if (kind === 'list') return (myCityListData && myCityListData.public === true) ? currentUser.uid : null;
    if (kind === 'trip'){ const t = (userTrips || []).find(function(x){ return x.id === id; }); return (t && t.public === true) ? currentUser.uid : null; }
  }catch(_){} return null; }
function mpShareCount(kind, id, known){ /* r120 (ق١١-٢٤-٠١ ٣): «Shares sent» — رقم واحد لصاحب المحتوى العام: بطاقة أو رسالة نص أو صفحة برنامج، أرسلها هو أو غيره. المفتاح اليومي القائم export (لا نصّ قاعدة). */
  try{ if (known === undefined && kind === 'oplace'){ const m = /^oid:([A-Za-z0-9]{20,40}):([^:]+):/.exec(String(id)); /* r120 (ق١١-٢٤-٠١ ٣ · المراجعة ٣٥): مكان من قائمة غيري — مفتاحه يحمل صاحب القائمة ومدينتها؛ القائمة تُقرأ الآن ويُعدّ له حين تكون عامة (ما في الذاكرة قد يكون من قبل أن تصير خاصة) */
      if (m){ if (!currentUser) return; mpData.cityLists.getIndex(m[1], m[2]).then(function(d){ if (d && d.public === true) mpTrack.statsCurator(m[1], 'export'); }).catch(function(e){ if (!(e && e.code === 'permission-denied')) mpSwallow(e, 'share owner'); }); return; } }
    const uid = known !== undefined ? known : mpCardOwner(kind, id); /* known: صاحب قرأه المنادي لتوّه من مستند المحتوى (null = ليس عامًّا) */ if (uid) mpTrack.statsCurator(uid, 'export'); }catch(_){} }
function mpCardSent(kind, id){ /* r120 (ق١١-١٨-٢١ · ق١١-١٨-٢٥ ج): البطاقة صورةً — حدث التطبيق share_card، ومعه عدّ صاحب المحتوى من الباب نفسه */
  try{ mpTrack.hit('share_card'); }catch(_){} mpShareCount(kind, id); }
function mpDayNote(offMin, ar){ /* r121 (أ-٣٣): بلغة اللوحة */ /* r120 (ق١١-٢٣-٠٢ · ق١١-٢٤-٠١ ١): تعريف اليوم كما يراه المستخدم — يوم الرياض، ومتى يبدأ بساعته هو إن اختلف توقيت جهازه (offMin للفحص وحده) */
  let s = ar ? 'اليوم = يوم الرياض (GMT+3)' : 'Day = Riyadh day (GMT+3)';
  try{ const off = typeof offMin === 'number' ? offMin : -new Date().getTimezoneOffset(); if (off !== 180){ const m = (((off - 180) % 1440) + 1440) % 1440; const h = Math.floor(m / 60), mm = m % 60, a = Math.abs(off);
      s += (ar ? ' · يبدأ الساعة ' : ' · starts ') + ((h % 12) || 12) + (mm ? ':' + String(mm).padStart(2, '0') : '') + (ar ? (h < 12 ? ' ص' : ' م') + ' بتوقيتك (GMT' : (h < 12 ? ' am' : ' pm') + ' your time (GMT') + (off < 0 ? '−' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + String(a % 60).padStart(2, '0') : '') + ')'; } }catch(_){}
  return s; }
let cmSecCollapsed = {}; /* خ-٦: حالة طيّ أقسام أماكن الآخرين بالجلسة — المفتاح uid|city|section · الافتراضي مغلق (قرار ٠٩-٢٩-٠٥) */
function cmSecIsClosed(k){ return cmSecCollapsed[k] === undefined ? true : !!cmSecCollapsed[k]; }
function cmToggleSection(k){ cmSecCollapsed[k] = !cmSecIsClosed(k); renderCommunityModal(); }
async function cmEnsureCity(uid, c){ /* خ-٦: تركيب مدينة الشخص كاملة مرة بالجلسة — من بيانات المنتقي إن كانت هي المصدر، وإلا قراءة مستنداتها الفرعية */
  /* هـ-١٠ (السبب الجذري لتجمّد Open من Shared with me — أُعيد إنتاجه في Chromium وأُوقف المنقّح على مكدسه): كان الاستدعاء الثاني أثناء التحميل يعود فورًا بوعد محلول، فيعيد renderCommunityUserList الرسم في .then، فيستدعي هذه الدالة فتعود فورًا… سلسلة مهام دقيقة (microtasks) لا تترك للخيط الرئيسي فرصة لمعالجة جواب القراءة الذي ينهي التحميل — تجمّد كامل حتى يقتل Safari الصفحة. مسار المشاركة يرسم مرتين أثناء التحميل دائمًا (openCommunityModal بعد تحميل قوائم المجتمع)، والفتح المباشر لا يرسم إلا مرة. الآن: الاستدعاء الثاني ينتظر الوعد الجاري نفسه؛ وبعد المحاولة تُعدّ المدينة مكتملة (بنجاح أو ببيانات الفهرس) فلا إعادة طلب ولا دوران */
  if (!c || c._full) return c; if (c._loading) return c._loading;
  c._loading = (async function(){
    if (c._recheck){ /* r109-ب: المدينة في الذاكرة بمحتواها — قراءة الأم وحدها تتحقق */ let why = 'gone'; try{ const d = await mpData.cityLists.getIndex(uid, c.id); if (cmStillOpen(d ? Object.assign({}, d, { ownerId: d.ownerId || uid }) : null)) why = ''; }catch(e){ if (!(e && e.code === 'permission-denied')){ mpSwallow(e, 'check-list'); why = e; } }
      try{ logTiming('READS · check · list ' + c.id + ' · ' + (why === '' ? 'still open' : why === 'gone' ? 'gone' : 'not checked')); }catch(_){} if (why !== ''){ c._loading = null; cmCityGone(uid, c, why); return c; } c._recheck = false; if (c._composed){ c._composed = false; c._full = true; c._loading = null; return c; } /* غير مركَّبة في هذه الطبقة: يكمل إلى التركيب أدناه والوعد الجاري نفسه باقٍ في _loading (هـ-١٠) */ }
    try{ if (c._src){ await curEnsureCity(uid, c.id); if (c._src._full){ c.categories = c._src.categories; c._unreadable = c._src._unreadable === true; } }
      else { const full = (c._row && c._row.splitV === 1) ? await mpData.cityLists.composeRow(c._row) : await mpData.cityLists.get(uid, c.id); /* r105-ب */ if (full && full.categories && typeof full.categories === 'object'){ c.categories = full.categories; c._unreadable = full._unreadable === true; logTiming('[CM] city composed ' + c.id + ' cats=' + Object.keys(full.categories).length + (c._unreadable ? ' · UNREADABLE (index has places)' : '')); } else showToast('Could not load this list'); } } /* r104 */
    catch(e){ mpSwallow(e, 'community city'); mpErrToast('Could not load this list', e); } /* r100-د */
    c._full = true; c._loading = null; return c;
  })();
  return c._loading;
}
function backToCommunityList(){
  viewingUserUid = null;
  communityUserLayer = null;
  renderCommunityModal();
}
// v1.37 · المجتمع بكيانيه — الأماكن: الأكثر تفضيلًا (عبر كل المدن اليوم — بطاقة المكان بلا حقل مدينة بالقواعد ٣٫٧؛ التصفية بالمدينة مع معرّف المكان بالمحطة الثالثة)
// ر٦١: عارض «الأماكن الأكثر حفظًا» تقاعد — السوق بشريحتيه حلّ محله (v1.41)


/* ر٥٧ · شريحة «Bookmarked lists» (بند ر٥١/٤ — نُفِّذ هنا بإقرار السقوط):
   سجلاتك هوية فقط ← الأصل الحي يعطي الاسم والعدّادات؛ تجميع دولة ← مدينة (روح المحدد بالمرجع)؛
   القائمة التي لم تعد عامة صف degraded بـ✕ — نمط Bookmarked trips نفسه */
async function removeDegradedListBookmark(listId){
  const __lm = listBmMap(); const r = __lm[listId]; if (!r) return; /* r119 */
  delete __lm[listId];
  renderCommunityModal();
  try{
    await mpData.bookmarks.toggleList(currentUser.uid, r.ownerUid, r.cityId, false); /* الدفعة ٢: الباب الواحد يحذف السجل وحده حين لا عدّاد يُنقص */
  }catch(e){ mpSwallow(e, 'bookmark remove'); __lm[listId] = r; renderCommunityModal(); mpErrToast('Could not remove bookmark', e); } /* كان الفشل صامتًا: الصف يختفي ويعود في الجلسة التالية (ك-٤) */
}
/* ═══ r131 (ق١٢-١٩-٠٦ — مبدأ المالك: «إذا حذف مستخدم مكانًا فلا يبقى ظاهرًا عند أي مستخدم»): المكان المميَّز من قائمة غيري يُتحقَّق من مصدره عند فتح المفكرة كما تُتحقَّق القائمة المميَّزة — كانت المفكرة تعرضه من نسختها المخزَّنة، فيبقى باسمه ورابطه بعد أن حذفه صاحبه أو جعل قائمته خاصة أو حذف حسابه.
   قائم = قائمته ما زالت مفتوحة لي وهو فيها بتصنيف ظاهر. زال ⇒ لا يُعرض، ويُحذف من مفكرتي وعدّاده ينقص (mpPlaceMarkSync). تعذّرت القراءة (شبكة) ⇒ لا يُعرض ولا يُحذف — لا حذف على ظنّ. ═══ */
function cmBmPlaceLive(b, d){ const me = currentUser ? currentUser.uid : null; if (!b || !d || d.suspended === true || !(d.public === true || (!!me && Array.isArray(d.sharedWith) && d.sharedWith.indexOf(me) >= 0))) return false; /* عامة أو مشارَكة معي بالاسم — بلا استثناء مالك التطبيق: مفكرته كمفكرة غيره */ const key = String(b.key || ''), ref = /^oid:/.test(key) ? key.split(':').pop() : '', u = String(b.url || '');
  return Object.keys(d.categories || {}).some(function(k){ const e = d.categories[k]; return !!e && e.active !== false /* غير المكتوب ظاهر، كبقية المسارات (المراجعة المستقلة ٣) */ && (e.places || []).some(function(p){ return !!p && ((!!ref && (p.id === ref || (!!p.url && hashUrl(p.url) === ref))) || (!!p.url && (p.url === u || p.url === key))); }); }); }
function cmBmSrcKnown(d){ /* المراجعة المستقلة (١): قراءة ناقصة ليست «المكان حُذف» — قائمة مقسَّمة عادت تصنيفاتها أقل مما يذكره فهرس أمّها (أو غير مقروءة) لا يُحكم منها؛ والحكم على قائمة غائبة أو غير مفتوحة لي من الأم وحدها فهو معلوم */ if (!d || d.suspended === true) return true; const me = currentUser ? currentUser.uid : null; if (!(d.public === true || (!!me && Array.isArray(d.sharedWith) && d.sharedWith.indexOf(me) >= 0))) return true; if (d._unreadable) return false; return !(d.splitV === 1 && Object.keys(d.categories || {}).length < mpData.cityLists._indexCats(d)); }
let cmBmDropping = Promise.resolve();
function cmBmDropGone(gone){ if (!gone.length || !currentUser || currentUserSuspended) return Promise.resolve(0); const uid = currentUser.uid, gen = mpSessionGen;
  cmBmDropping = cmBmDropping.then(async function(){ let n = 0; for (const b of gone){ if (!mpSameUser(uid, gen)) return n; const map = placeBmMap(), prev = map[b.pid]; if (!prev) continue; try{ await mpData.bookmarks.setPlace(uid, b.pid, null); }catch(e){ mpSwallow(e, 'bookmark gone'); continue; } if (!mpSameUser(uid, gen)) return n; delete map[b.pid]; userListData.placeBookmarks = map; n++; mpPlaceMarkSync(false, prev); }
    if (n) showToast('Places that are no longer available were removed from your bookmarks'); return n; });
  return cmBmDropping; }
async function renderBookmarkedLists(wrap, cityName){ // r72s (قرار المالك): مفكرتي من الآخرين مجمَّعة بالمستخدم — كبسولته رأسًا، وتحته قوائمه المميَّزة بطاقاتٍ ثم أماكنه المميَّزة بمجموعة رأسها اسم القائمة (المدينة · الفرعي)
  if (!currentUser){ wrap.innerHTML = '<div class="mp-empty">Sign in to see your bookmarked lists.</div>'; return; }
  wrap.innerHTML = '<div class="mp-empty mini">Loading…</div>'; const __me = currentUser.uid, __gen = mpSessionGen; /* r131 (المراجعة المستقلة ٤): الهوية تُلتقط قبل أول انتظار — حساب بُدّل أثناء القراءة لا يُحكم على مفكرته بمفكرة سابقه */
  await ensureListBookmarks(); if (!mpSameUser(__me, __gen)) return;
  const cityF = communityScreenState[communityTab].city || '';
  const __lm = listBmMap(); const recs = Object.keys(__lm).map(function(k){ return __lm[k]; }).filter(function(r){ return !cityF || r.cityId === cityF; });
  const pmap = placeBmMap(); let others = Object.keys(pmap).filter(function(k){ return pmap[k] && pmap[k].ownerUid; }).map(function(k){ return Object.assign({ pid: k }, pmap[k]); }).filter(function(b){ return !cityF || b.cityId === cityF; });
  const __none = '<div class="mp-empty">🔖<br>Lists and places you bookmark appear here. Owners see a count, not names.</div>'; if (!recs.length && !others.length){ wrap.innerHTML = __none; return; }
  const byOwner = {}; const order = [];
  const ownerOf = function(uid){ if (!byOwner[uid]){ byOwner[uid] = { uid: uid, lists: [], places: {} }; order.push(uid); } return byOwner[uid]; };
  const live = {};
  await Promise.all(recs.map(async function(r){ try{ const d = await mpData.cityLists.get(r.ownerUid, r.cityId); live[r.ownerUid + '_' + r.cityId] = (d && d.public === true) ? d : null; }catch(e){ live[r.ownerUid + '_' + r.cityId] = null; } }));
  recs.forEach(function(r){ const d = live[r.ownerUid + '_' + r.cityId]; ownerOf(r.ownerUid).lists.push({ r: r, d: d }); }); // d=null → متدهور (لم يعد عامًّا) يُعرض بـ✕
  const srcOf = {}, unk = {}; const off = (typeof navigator !== 'undefined' && navigator.onLine === false); /* r131: مصدر كل مكان مميَّز — قراءة لكل قائمة مصدر، والقائمة المميَّزة المقروءة أعلاه لا تُقرأ مرتين · بلا اتصال لا يُحكم على شيء (المراجعة المستقلة ٩: قراءة من الذاكرة قد تعود ناقصة بلا خطأ) */
  const chk = others.filter(function(b){ return b.ownerUid !== __me && !!b.cityId; }); /* مكاني المميَّز من صفحتي لا يُتحقَّق منه (المراجعة ٢) · مفكرة قديمة بلا مدينة لا مصدر يُقرأ لها: لا تُعرض ولا تُحذف (المراجعة ١٠) */
  if (!off) await Promise.all(chk.map(function(b){ return b.ownerUid + '_' + b.cityId; }).filter(function(k, i, a){ return a.indexOf(k) === i; }).map(async function(k){ const cut = k.indexOf('_'); let d = live[k] || null; if (!d){ try{ d = await mpData.cityLists.get(k.slice(0, cut), k.slice(cut + 1)); }catch(e){ if (e && e.code === 'permission-denied') d = null; /* صارت خاصة أو زالت: زالت عني */ else { unk[k] = true; mpSwallow(e, 'bookmark check'); return; } } } if (!cmBmSrcKnown(d)){ unk[k] = true; return; } srcOf[k] = d; }));
  if (!mpSameUser(__me, __gen)) return; const gone = []; let unkN = 0; others = others.filter(function(b){ if (b.ownerUid === __me) return true; if (!b.cityId) return false; const k = b.ownerUid + '_' + b.cityId; if (off || unk[k]){ unkN++; return false; } if (cmBmPlaceLive(b, srcOf[k])) return true; gone.push(b); return false; }); cmBmDropGone(gone);
  others.forEach(function(b){ const g = ownerOf(b.ownerUid); const key = b.cityId + '|' + (b.category || ''); (g.places[key] = g.places[key] || []).push(b); });
  const names = {};
  for (const uid of order){ const known = (communityUsers || []).find(function(u){ return u.uid === uid; }); if (known){ names[uid] = known.nickname; continue; } try{ const pr = await mpData.profiles.get(uid); names[uid] = (pr && pr.nickname) || 'user'; }catch(e){ names[uid] = 'user'; } }
  let html = '';
  order.forEach(function(uid){ const g = byOwner[uid]; const nm = names[uid] || 'user';
    const head = '<button type="button" class="curpill cmpill" onclick="openCommunityUserFrom(\'' + attrStr(uid) + '\')">' + curMark(curKnown(uid)) + '<span class="curnm">' + mpU(nm) + '</span></button>';
    let inner = '';
    g.lists.forEach(function(x){ const d = x.d, r = x.r; const c = allCities().find(function(z){ return z.id === r.cityId; });
      if (!d){ inner += '<div class="pcard degraded"><div class="pc-data"><div class="pc-name">' + mpU((c && c.name) || r.cityId) + '</div><div class="pc-val pc-area dim">No longer public</div></div><div class="pc-acts"><div class="pc-grid"><button type="button" class="pc-a" onclick="removeDegradedListBookmark(\'' + attrStr(uid + '_' + r.cityId) + '\')" title="Remove this bookmark">✕</button></div></div></div>'; return; }
      const cityNm = (c && c.name) || d.cityName || r.cityId;
      let n = 0; Object.keys(d.categories || {}).forEach(function(k){ const e = d.categories[k]; if (e && e.active === true && Array.isArray(e.places)) n += e.places.filter(function(pp){ return pp.url && pp.name; }).length; });
      cmCache.lists[uid + '_' + r.cityId] = Object.assign({ ownerId: uid, cityId: r.cityId, cityName: cityNm, nickname: nm }, d);
      inner += othersCard({ title: mpU(cityNm), sub: 'Places · ' + n, subFixed: true, stat: mpViewStat(d), bmOn: true, cnt: d.bookmarkCount || 0, bmHandler: "toggleListBookmark('" + attrStr(uid) + "', '" + attrStr(r.cityId) + "')", reportKind: 'list', reportKey: uid + '_' + r.cityId, exportHandler: "openExportPreview('olist', '" + attrStr(uid + '_' + r.cityId) + "')", openHandler: "cmOpenList('" + attrStr(uid) + "', '" + attrStr(r.cityId) + "')" }); });
    Object.keys(g.places).forEach(function(key){ const arr = g.places[key]; const cityId = key.split('|')[0], cat = key.split('|')[1]; const cityNm = (allCities().find(function(z){ return z.id === cityId; }) || {}).name || (arr[0] && arr[0].cityName) || cityId;
      const cards = arr.map(function(b){ const pl = { id: String(b.key || b.pid || '').split(':').pop(), name: b.name || 'Place', url: (b.url && !/^(id|oid):/.test(b.url)) ? b.url : '', area: b.area || '', nolist: true /* r115: من مفكرتي لا من قائمة مفتوحة — قائمته قد تكون زالت، فلا عدّاد «المكان × القائمة» */, listq: true /* r122 (ق١٢-٠١-٦١ — ع٧): إلا إن كانت قائمته ما زالت مفتوحة لي — تُتحقَّق عند فتحه */ }; return othersPlaceRowHtml(pl, { uid: uid, nickname: nm }, { id: cityId, name: cityNm }, cat, cityId); }).join('');
      inner += placeGroupHtml({ mpHtml: true, html: mpU(cityNm) + ' · ' + escapeHtml(cat ? catLabelOf(cat) : 'Places') }, arr.length, '<button type="button" class="go" onclick="cmOpenList(\'' + attrStr(uid) + '\', \'' + attrStr(cityId) + '\', \'curator\')">Open list →</button>', cards); });
    const nL = g.lists.length, nP = Object.keys(g.places).reduce(function(a, k){ return a + g.places[k].length; }, 0); /* r75c: العدد بكلمته */
    html += '<div class="pgroup"><div class="pg-head">' + head + '<span class="pg-n">' + (nL ? '· ' + nL + (nL === 1 ? ' list' : ' lists') : '') + (nP ? ' · ' + nP + (nP === 1 ? ' place' : ' places') : '') + '</span></div>' + inner + '</div>'; });
  wrap.innerHTML = (unkN ? '<div class="ctx">Some bookmarks could not be checked right now — open this again later.</div>' : '') + (html || (unkN ? '' : (cityF ? '<div class="mp-empty">No bookmarks in this city.</div>' : __none))); /* المراجعة المستقلة (٦): بلا فلتر مدينة الرسالة العامة */
}
// ر٦٩ح: openBookmarkedListInCommunity حُذفت — الرأس القديم لشاشة المفكرة زال (N-040)
function renderCommunityUserList(wrap){
  logTiming('[CM] render person · ' + (communityUserLayer ? 'layer 3 ' + communityUserLayer : 'layer 2')); /* هـ-٨ */
  if (viewingCommunityTripId){ renderCommunityTripDetail(wrap); return; }
  const __arch = curArchiveBannerHtml(); if (__arch){ wrap.innerHTML = __arch; const inner = document.createElement('div'); wrap.appendChild(inner); wrap = inner; } // ر٧٢-أ-١
  const u = viewingUserData; if (!u){ wrap.innerHTML = '<div class="mp-empty mini">Loading…</div>'; return; } /* د-٢: الملف لم يصل بعد (سباق فتح التبويب) */
  const cities = viewingUserCities;

  if (!communityViewingCityId || !cities.find(c => c.id === communityViewingCityId)){
    communityViewingCityId = cities[0] ? cities[0].id : null;
  }

  // v1.38 (المرجع ٦/د · القرارات ١ سبتمبر): الهرم — الطبقة ٢ بطاقات قوائم المدن (+ الرحلات العامة)، والطبقة ٣ أماكن القائمة المختارة
  if (!communityUserLayer){
    // v1.38ب — المشهد ٦/د٢: صفوف مدمجة بارتفاع صف المكان؛ العودة بأول الصفوف؛ سطر السياق يقول أين أنت
    let html = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;"><button type="button" class="backchip" onclick="backToCommunityList()"><i class="fa-solid fa-arrow-left"></i> Community</button></div>
    <div class="ctx" style="margin:0 0 8px;"><b>${mpU(u.nickname)}</b> · ${personLayerOnly === 'trips' ? 'Trips · ' + communityUserTrips.length : 'City lists · ' + cities.length}</div>`; // ر٧٢-أ-٢د
    if (!cities.length && !communityUserTrips.length){
      html += `<div class="mp-empty mini">No cities in this list yet</div>`;
      wrap.innerHTML = html; return;
    }
    if (personLayerOnly !== 'trips') html += cities.map(c => { // ر٧٢-أ-٢د: من شريحة الرحلات تُعرض الرحلات فقط
      let n = 0; Object.keys(c.categories || {}).forEach(k => { const e = c.categories[k]; if (e && e.active === true && Array.isArray(e.places)) n += e.places.filter(p => p && (p.name || p.url)).length; }); /* خ-٦: العدّ بالاسم أو الرابط (الفهرس بلا رابط) */
      const views = mpViewStat(c);
      const bmOn = listBmOn(u.uid + '_' + c.id);
      // v1.40 (٦/د٢): مفكرة القائمة أيقونة خطية بعدّاد على محتوى الآخرين (المبدأ التاسع)
      const mine = !!(currentUser && u.uid === currentUser.uid); // ر٧٢-أ-١هـ: بطاقة السوق نفسها (Open → · 📤 · مفكرة بعدّاد · Save بوسمه) — صف أفعال واحد بكل الواجهات
      return othersCard({ title: mpU(c.name), sub: n + (n === 1 ? ' place' : ' places'), stat: views, bmOn: bmOn, cnt: c.bookmarkCount || 0, bmSelf: mine, bmHandler: "toggleListBookmark('" + attrStr(u.uid) + "', '" + attrStr(c.id) + "')", reportKind: 'list', reportKey: u.uid + '_' + c.id, exportHandler: (c.public === true) ? "cmShareOthersList('" + attrStr(u.uid) + "', '" + attrStr(c.id) + "')" : null /* r122 */, openHandler: "openCommunityCityList('" + attrStr(c.id) + "'" + (curArchiveBannerHtml() ? ", 'curator'" : '') + ")" /* r122 (ع٤): قائمة فُتحت من تصفّح صفحة المنتقي بابها المنتقي — كانت تُنسب للمجتمع */ });
    }).join('');
    const __utrips = communityUserTripsCity ? communityUserTrips.filter(t => t.cityId === communityUserTripsCity || (Array.isArray(t.cities) && t.cities.indexOf(communityUserTripsCity) >= 0)) : communityUserTrips;
    if (personLayerOnly !== 'places' && __utrips.length){
      html += `<div class="pl-cathead"><span>🧳 Trips by ${mpU(u.nickname || 'user')} · ${__utrips.length}${communityUserTripsCity ? ' · ' + mpU((cities.find(c => c.id === communityUserTripsCity) || {}).name || '') : ''}</span></div>`
        + __utrips.map(t => {
          const tTitle = tripTitle(t) || 'Trip'; /* r120 (ع٤-٣) */
          const tOn = tripSaveOn(t.id);
          const tCnt = t.saveCount || 0;
          // v1.40 (٦/د٢): فعل الحفظ بعدّاده على رحلات الآخرين — «Saved ✓» يُفَك بضغطه + «تراجع»
          return othersCard({ title: mpU(tTitle), sub: tripCardSub(t), subFixed: true, stat: mpViewStat(t), /* r120 (ق١١-١٤-١١): رقم المشاهدات على بطاقة الرحلة */ bmOn: tOn, cnt: tCnt, bmSelf: !!(currentUser && u.uid === currentUser.uid), selfKind: 'trip', bmHandler: "toggleTripSave('" + attrStr(t.id) + "')", reportKind: 'trip', reportKey: t.id, exportHandler: (t.public === true) ? "openExportPreview('otrip', '" + attrStr(t.id) + "')" : null /* r122 */, openHandler: "openCommunityTrip('" + attrStr(t.id) + "'" + (curArchiveBannerHtml() ? ", 'curator'" : '') + ")" /* r121 (أ-١٠ · أ-١١): رحلة فُتحت من تصفّح صفحة المنتقي (شريطه ظاهر) بابها صفحته */ }); // ر٧٢-أ-٢ب/د · r72n: بطاقة رحلة السوق نفسها — صف أفعال واحد (Open → · 📤 · مفكرة · Save)
        }).join('');
    }
    wrap.innerHTML = html; return;
  }
  if (!cities.find(c => c.id === communityUserLayer)) { communityUserLayer = null; renderCommunityModal(); return; }
  communityViewingCityId = communityUserLayer;
  { const __c = cities.find(c => c.id === communityUserLayer); if (__c && !__c._full){ wrap.innerHTML = '<div class="mp-empty mini">Loading…</div>'; cmEnsureCity(u.uid, __c).then(function(){ if (viewingUserUid === u.uid && communityUserLayer === __c.id) renderCommunityModal(); }); return; } } /* خ-٦: تحميل المدينة عند فتحها */
  let html = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:2px;"><button type="button" class="backchip" onclick="cmLayerBack()"><i class="fa-solid fa-arrow-left"></i> ${cmDirect ? 'Community' : mpU(u.nickname) + "'s lists"}</button></div>
  <div class="ctx" style="margin:0 0 8px;"><b>${mpU(u.nickname)}</b> · ${mpU((cities.find(c => c.id === communityViewingCityId) || {}).name || '')}</div>` + dpViewerChipsHtml(u.uid, communityViewingCityId); /* r103: خطط اليوم لصاحب القائمة شرائح في صفحة مدينته */

  const cityObj = cities.find(c => c.id === communityViewingCityId);
  const cityLinks = cityObj ? cityObj.categories : {};
  let hasAnyPlace = false;
  const __ls = cmListSortFor(u.uid, communityViewingCityId), __flat = []; /* r135 */

  const secBlocks = []; // ر٧٠ج (N-081): عنوان القسم الرئيسي ثم فرعياته؛ والمطابق للمرشِّح أولًا
  DATA.forEach(section => {
    let sectionHtml = ''; let secPlaces = 0, secHit = false;
    section.items.forEach(item => {
      const entry = cityLinks[item.id] || cityLinks[Object.keys(CAT_ID_MAP_ONCE).find(function(k){ return CAT_ID_MAP_ONCE[k] === item.id && cityLinks[k]; })]; // معرّف قديم لم يُعد بعد
      if (!entry || entry.active !== true || !entry.places || !entry.places.length) return;
      const validPlaces = entry.places.filter(p => p.url && p.name);
      if (!validPlaces.length) return;
      const __hit = (cmFilterSub && item.id === cmFilterSub) || (cmFilterMain && !cmFilterSub && (section.id || section.title) === cmFilterMain); if ((cmFilterMain || cmFilterSub) && !__hit) return; /* ملاحظة المالك: مع التصفية لا يظهر غير المحدد */
      hasAnyPlace = true; secPlaces += validPlaces.length; if (__hit) secHit = true;
      if (__ls === 'views'){ validPlaces.forEach(function(p){ __flat.push({ p: p, cat: item.id }); }); return; } /* r135: سرد واحد — يُرتَّب ويُرسم بعد الأقسام */
      const __cards = validPlaces.map(p => othersPlaceRowHtml(p, { uid: u.uid, nickname: u.nickname }, cityObj, item.id, communityViewingCityId)).join(''); // ر٦٩ث (N-062) · ر٧٢-أ-١د · r72w: المجموعة العاجية بالفرعي بلا أيقونة
      sectionHtml += placeGroupHtml(displayName(item), validPlaces.length, '', __cards);
    });
    if (sectionHtml){ const __k = u.uid + '|' + communityViewingCityId + '|' + (section.id || section.title); const __closed = (cmFilterMain || cmFilterSub) ? !secHit : cmSecIsClosed(__k); secBlocks.push({ hit: secHit, html: secHeadHtml(sectionDisplay(section).name, secPlaces, __closed, "cmToggleSection('" + attrStr(__k) + "')") + (__closed ? '' : sectionHtml) }); } /* خ-٦ (قرار ١٠-٠٣-٠٢): الأقسام مطوية افتراضيًّا كشاشة الأماكن · الحالة بالجلسة · التصفية تفتح المطابق وحده */
  });
  if (hasAnyPlace && popularCityOk(communityViewingCityId)) html += cmListSortHtml(__ls); /* r135: الشريحتان فوق الأماكن — لمدن المعجم وحدها */
  if (__ls === 'views') cmListSortLoad(communityViewingCityId);
  if (__ls === 'views' && __flat.length){ __flat.sort(function(a, b){ return cmListSortRank(a.p, b.p); }); html += placeGroupHtml('Most viewed', __flat.length, '', __flat.map(function(x){ return othersPlaceRowHtml(x.p, { uid: u.uid, nickname: u.nickname }, cityObj, x.cat, communityViewingCityId); }).join('')); }
  secBlocks.sort(function(a, b){ return (b.hit ? 1 : 0) - (a.hit ? 1 : 0); }); html += secBlocks.map(function(x){ return x.html; }).join('');
  if ((cmFilterMain || cmFilterSub) && hasAnyPlace) html += '<div class="ctx" style="margin-top:8px;"><button type="button" class="act" onclick="cmFilterMain = \'\'; cmFilterSub = \'\'; renderCommunityModal()">Show all categories</button></div>';

  if (!hasAnyPlace) html += (cityObj && cityObj._unreadable && !(cmFilterMain || cmFilterSub)) ? `<div class="mp-empty mini" id="cmUnreadable">Couldn't read this list's places<br><small>It is repaired when the owner opens their list.</small></div>` : `<div class="mp-empty mini">No active places in this city yet</div>`; /* r104 (ق١١-٠٦-٠١ البند ٤): الصدق بدل «لا أماكن» حين تكون الأم غير فارغة والتصنيفات غير مقروءة */
  wrap.innerHTML = html;
}

