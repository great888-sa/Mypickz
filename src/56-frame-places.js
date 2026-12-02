// ===== خ١ (٢٧ أغسطس ٢٠٢٦): الإطار — الوجهات الخمس والاستضافة بنقل العنصر =====
// الاستضافة: جسم النافذة القائمة (بمعرّفه) يُنقل مرة واحدة إلى حاوية الوجهة، فتعمل كل دوال العرض القائمة بلا تغيير.
const HOSTED = { Trips: false, Community: false };
let currentTab = 'Places';
function hostBody(bodyId, hostId){
  const body = document.getElementById(bodyId), host = document.getElementById(hostId);
  if (body && host && body.parentNode !== host) host.appendChild(body);
}
// النافذة المنبثقة تُعرض فقط إن لم يكن جسمها مستضافًا بوجهة (يحفظ الدوال القائمة كما هي)
function showBackdropUnlessHosted(backdropId, tab){
  if (HOSTED[tab]) { if (currentTab !== tab) switchTab(tab); return; } // يكسر الاستدعاء المتبادل: الوجهة مستضيفة والحارس لا يعيد النداء
  document.getElementById(backdropId).classList.add('show');
}
function switchTab(tab){
  if (tab === 'Community' && currentTab !== 'Community' && typeof cmMarketFresh === 'function') cmMarketFresh(); /* r109: دخول التبويب يجدّد ما تجاوز مهلة العشر دقائق وحده */
  currentTab = tab; try{ mpDevNote('screen · ' + tab); }catch(_){} /* r121 (ب-١٤) */
  ['Places','Trips','Curators','Community','Addresses'].forEach(t => {
    const sc = document.getElementById('screen' + t); if (sc) sc.classList.toggle('on', t === tab);
  });
  document.querySelectorAll('.mp-tab').forEach(b => b.classList.toggle('on', b.getAttribute('data-tab') === tab));
  window.scrollTo(0, 0);
  if (tab === 'Places'){
    renderPlacesBody(); // خ٥/م٢: وجهة الأماكن الجديدة
  } else if (tab === 'Trips'){
    if (!HOSTED.Trips){ hostBody('myTripsBody', 'tripsHost'); HOSTED.Trips = true; }
    if (tripsSource === 'saved'){ renderTripsBody(); } else { openMyTripsModal(); }
  } else if (tab === 'Curators'){
    renderCuratorsBody(); // ر٧٢-أ-١
  } else if (tab === 'Community'){
    if (!HOSTED.Community){ hostBody('communityBody', 'communityHost'); HOSTED.Community = true; }
    openCommunityModal();
  } else if (tab === 'Addresses'){
    if (currentUser) mpTrack.hit('personal_open', { personal: true }); /* r116-ح: فتح العناوين الشخصية — بلا مدينة ولا تصنيف */
    loadAddresses(); // خ٢
  }
}
/* ═════ خ٥/م٢ — وجهة الأماكن الجديدة (المشهد ٦/أ v1.25) ═════
   تبني فوق دوال قائمتي القائمة حصرًا (التحميل · الحفظ · النشر · المشاركة · المدن) — لا نداء منصة جديدًا.
   إبر القياس: لا إبرة جديدة بهذه المرحلة عمدًا — النقل من النافذة القديمة والتثبيت بالحارس بالمرحلة ٦. */
let pendingCity = null; // r18 — الحفظ الصريح: مدينة جديدة تبقى بالذاكرة وتُخلَّد مع أول حفظ فعلي تحتها؛ الإلغاء يبخّرها
async function commitPendingCityIfNeeded(cityId){
  if (pendingCity && pendingCity.id === cityId){
    if (!Array.isArray(userListData.customCities)) userListData.customCities = [];
    userListData.customCities.push({ id: pendingCity.id, name: pendingCity.name, country: pendingCity.country });
    pendingCity = null;
    await saveUserListGeneral();
  }
}
let placesSource = 'mine';
let plEdit = null;       // null = إضافة · {catId, index} = تحرير (تغيير التصنيف بالنافذة = النقل بين التصنيفات)
let plEditHold = null; /* r120 (ب-١٨ · ب-١٩ · ق١١-١٧-١٧ — المراجعة ٢٩): المكان الذي يشير إليه plEdit، بهويته — يُمسك لحظة فتح النافذة أو الباب؛ الترتيب قد يتبدّل قبل أن يُضغط Save */
function plWhere(obj){ if (!obj) return null; const cats = (myCityListData && myCityListData.categories) || {}; const ks = Object.keys(cats); for (let i = 0; i < ks.length; i++){ const ix = (cats[ks[i]].places || []).indexOf(obj); if (ix >= 0) return { catId: ks[i], index: ix }; } if (obj.id){ for (let i = 0; i < ks.length; i++){ const ix = (cats[ks[i]].places || []).findIndex(function(q){ return q && q.id === obj.id; }); if (ix >= 0) return { catId: ks[i], index: ix }; } } return null; } /* أين هذا المكان الآن؟ بهوية الكائن، ثم بمعرّفه (بعد إعادة تحميل) — في أي تصنيف كان */
function plEditSet(catId, index){ plEdit = { catId: catId, index: index }; const o = ((((myCityListData || {}).categories || {})[catId] || { places: [] }).places || [])[index] || null; plEditHold = o ? { ref: plEdit, obj: o } : null; }
function plEditGone(){ showToast('That place is no longer in the list'); closePlPlaceModal(); try{ renderPlacesMine(); }catch(_){} }
function plEditNow(){ if (!plEdit) return null; if (plEditHold && plEditHold.ref === plEdit) return plWhere(plEditHold.obj) || false; return { catId: plEdit.catId, index: plEdit.index }; } /* null = إضافة · false = المكان زال · وإلا موضعه الآن */
let plModalCat = null;   // التصنيف المختار داخل النافذة

const PL_SOURCES = [['mine', 'My places'], ['bookmarked', 'My bookmarked'], ['curators', 'Saved from Curators'], ['community', 'Saved from Community'], ['shared', 'Shared with me']]; // r72r-1 (قرار المالك): الصف الأول = العنوان بعدده + Show ⌄
let plShowOpen = false, plLastCount = null;
function plSourceCounts(){ // r72w: عدد الأماكن لكل مصدر (من الذاكرة — لا قراءة)
  const mine = myCityListData ? liveCountOf(myCityListData.categories) : 0; const bm = Object.keys(placeBmMap()).filter(function(k){ const b = placeBmMap()[k]; return b && !b.ownerUid && /^id:/.test(String(b.key || b.url || '')); }).length;
  const shared = (sharedCityLists || []).reduce(function(a, r){ return a + liveCountOf(r.categories); }, 0);
  return { mine: mine, bookmarked: bm, curators: 0, community: 0, shared: shared }; }
function plToggleShowPanel(){ plShowOpen = !plShowOpen; if (plShowOpen) plTopIfBelow(); /* r98b */ plSetSrcTitle(plLastCount); const el = document.getElementById('plShowPanel'); if (!el) return; const cnt = plSourceCounts(); el.innerHTML = plShowOpen ? pickerPanel({ id: 'plShow', bare: true, onPick: 'plPickSource', items: PL_SOURCES.map(function(x){ return { id: x[0], name: x[1], count: cnt[x[0]], selected: placesSource === x[0] }; }) }) : ''; }
function plPickSource(id){ plShowOpen = false; const el = document.getElementById('plShowPanel'); if (el) el.innerHTML = ''; selectPlacesSource(id); } // r74m (ق١٠-١٠-١٣): بابا «Saved from Curators / Community» مفتوحان — الراسم حي منذ ز-١-ب وكان القفل وسمًا قديمًا
function plSourceLabel(){ return (PL_SOURCES.find(function(x){ return x[0] === placesSource; }) || PL_SOURCES[0])[1]; }
function plSetSrcTitle(n){ if (typeof n === 'number') plLastCount = n; else n = plLastCount; const t = document.getElementById('plSrcTitle'); if (t) t.innerHTML = '<b>' + escapeHtml(plSourceLabel()) + '</b>' + (typeof n === 'number' ? ' <span class="cnt">· ' + n + '</span>' : '') + ' <span class="arr">' + (plShowOpen ? '⌃' : '⌄') + '</span>'; } // r72v (قرار المالك): الشريحة نفسها قائمة المصادر — كامل الصف
function selectPlacesSource(src){
  placesSource = src;
  if (currentUser && userListData && userListData.placesSource !== src){ userListData.placesSource = src; mpData.userLists.merge(currentUser.uid, { placesSource: src }).catch(function(){}); } // ر٦٩ع (N-052)
  plSetSrcTitle(); plSetCtx();
  renderPlacesBody();
}
// v1.37 — سطر السياق الحي: المصدر · المدينة (يتبدل بتبدلهما)
function plSetCtx(){
  const el = document.getElementById('plCtx'); if (!el) return;
  const label = plSourceLabel();
  if (placesSource === 'bookmarked' || placesSource === 'shared'){ el.innerHTML = ''; el.style.display = 'none'; return; } // ر٦٠ (قرار المالك): العرض لكل المدن — السطر يُلغى
  el.style.display = '';
  const city = plCityName() || '';
  el.innerHTML = '<b>' + escapeHtml(label) + '</b>' + (city ? ' · ' + escapeHtml(city) : '');
}
async function renderPlacesBody(){
  const body = document.getElementById('plBody'); if (!body) return;
  if (!currentUser){ plHeadSet('other'); body.innerHTML = '<div class="mp-empty" style=""><div class="big">📍</div>Sign in to build your places.</div>'; return; }
  if (placesSource !== 'mine') plHeadSet('other'); // r74m: المصادر الأخرى بلا صفَّي السياق والتصفية
  if (placesSource === 'bookmarked'){ renderBookmarkedPlaces(body); return; }
  if (placesSource === 'shared'){ body.innerHTML = '<div class="mp-empty mini">Loading…</div>'; await renderSharedListsInto(body); plSetSrcTitle(sharedCityLists.length); return; } // r72r-1
  if (placesSource === 'curators' || placesSource === 'community'){ await renderSavedFromInto(body, placesSource === 'curators'); return; } // ز-١-ب: حي · r74m: الفرع الميت «opens in stage 3» حُذف
  if (!cityListCityId){ // أ-١٢-١ (قرار المالك): لا مدينة تُفرض — انظر plInitialCityPick
    const pick = plInitialCityPick(); cityListCityId = pick ? pick.id : null; cityListCountry = pick ? pick.country : null;
  }
  if (!cityListCountry && cityListCityId){ const c0 = cityListAllCities().find(x => x.id === cityListCityId); cityListCountry = c0 ? c0.country : (cityListAllCountries()[0] || null); }
  body.innerHTML = '<div class="mp-empty">Loading…</div>';
  await loadMyCityList(cityListCityId);
  plSetCtx();
  renderPlacesMine();
}
function plEmptyGuideHtml(){ // أ-١٢-٢ (قرار المالك): عرض الحالة الفارغة نفسه — أربعة أبواب تظهر بكل دخول حتى أول مكان؛ لا علم ولا إغلاق
  if (totalMyPlaces() > 0) return '<div class="mp-empty mini">Pick a city — or add one — to start your places</div>';
  return '<div class="pl-guide">'
    + '<div class="pl-guide-h">Start here — four ways to fill MyPickz</div>'
    + '<button type="button" class="pl-guide-row" style="border-color:var(--saffron); border-width:2px;" onclick="tkOpenImport()"><b style="font-size:14px;">📥 1 · Bring everything you saved in Google Maps</b><span>' + (tkWaiting() ? '⏳ Waiting for your Takeout file — tap when Google\'s email arrives.' : 'One file from Google Takeout · your lists become cities and places here, on your phone · nothing is sent to Google.') + '</span><span style="display:inline-block; margin-top:4px; padding:4px 10px; border-radius:999px; background:var(--saffron); color:var(--ink); font-weight:800; font-size:12px; align-self:flex-start;">Import</span></button>' /* r86-3 (البند ٥ · قرار المالك): الاستيراد الباب الأول وبطاقة بارزة */
    + '<button type="button" class="pl-guide-row" onclick="plAddCity()"><b>2 · Add a place by hand</b><span>＋ City, then ＋ Add place → Paste from Maps. In Google Maps: open the place → Share → Copy.</span></button>'
    + '<button type="button" class="pl-guide-row" onclick="switchTab(\'Community\')"><b>3 · Explore the Community</b><span>Other users\' public lists and trips by city — save what you like.</span></button>'
    + '<button type="button" class="pl-guide-row" onclick="switchTab(\'Curators\')"><b>4 · Follow Curators</b><span>Active members whose favorites you may like.</span></button>'
    + '</div>';
}
function plImportNudgeHtml(){ if (!currentUser) return ''; const n = totalMyPlaces(); if (!(n > 0 && n < 10)) return ''; try{ if (JSON.parse(localStorage.getItem('mp_import_runs') || '{}').runs) return ''; }catch(_){} return '<button type="button" class="chip" style="margin:6px 0 2px; white-space:normal; text-align:left; line-height:1.3;" onclick="tkOpenImport()">📥 Have lists in Google Maps? Import them →</button>'; } /* r86-3 (البند ٥ · قرار المالك): تذكير بعد أول مكان ما دام < ١٠ أماكن ولا استيراد على هذا الجهاز — يختفي بالقاعدة لا بزر */
function plInitialCityPick(){ // r70r (قرار المالك ٣): آخر مدينة كانت محددة ← وإلا (ر٧٢-أ-١ح) الأكثر محتوًى ← لا شيء — وسم «مدينتي» أُلغي (قرار المالك ١٦ سبتمبر)
  const all = cityListAllCities(), saved = userListData && userListData.listCity;
  const bySaved = saved && all.find(function(c){ return c.id === saved; }); if (bySaved) return bySaved;
  const cpc = (userListData && userListData.cityPlaceCounts) || {}; let best = null, n = 0; all.forEach(function(c){ const k = Number(cpc[c.id]) || 0; if (k > n){ n = k; best = c; } });
  return best || null;
}
/* v1.40 · الشريحة الرابعة «Bookmarked places» — عرض داخلي: دولة ← مدينة ← تصنيف (القرار ٠٣-٠٥)
   ضغط المصمتة يفكّ التمييز فيخرج المكان من العرض ويبقى بقائمتك — برسالة «تراجع» */
function renderBookmarkedPlaces(body){
  const map = placeBmMap(); plSetSrcTitle(Object.keys(map).filter(function(k){ const b = map[k]; return b && !b.ownerUid && /^id:/.test(String(b.key || b.url || '')); }).length); // r72r-1: العنوان بعدده
  const pids = Object.keys(map).filter(function(k){ const b = map[k]; return b && !b.ownerUid && /^id:/.test(String(b.key || b.url || '')); }); // ر٦٩ذ (ق٠٩-٠٩-٠١): عالمك = أماكنك (مفتاح id:) فقط
  if (!pids.length){
    body.innerHTML = '<div class="mp-empty">🔖<br>Bookmark places in your lists — they gather here by city.</div>';
    return;
  }
  const meta = {}; allCities().forEach(function(c){ meta[c.id] = c; });
  const byCity = {};
  pids.forEach(function(pid){
    const b = map[pid]; const cid = b.cityId || '_';
    (byCity[cid] = byCity[cid] || []).push(Object.assign({ pid: pid }, b));
  });
  let html = '';
  Object.keys(byCity).sort(function(a, bK){
    const ca = meta[a], cb = meta[bK];
    return String((ca && ca.country) || '') .localeCompare(String((cb && cb.country) || '')) || String((ca && ca.name) || a).localeCompare(String((cb && cb.name) || bK));
  }).forEach(function(cid){
    const c = meta[cid];
    const anyRec = byCity[cid][0] || {}; const head = c ? ((c.country ? c.country + ' · ' : '') + c.name) : (anyRec.cityName || (cityListAllCities().find(function(x){ return x.id === cid; }) || {}).name || 'Other places'); // r72r-1: اسم المدينة من السجل أو من مدني الخاصة
    html += '<div class="pl-sechead"><span>' + escapeHtml(head) + '</span><span class="seccnt">· ' + byCity[cid].length + (byCity[cid].length === 1 ? ' place' : ' places') + '</span></div>';
    const byCat = {};
    byCity[cid].forEach(function(b){ (byCat[b.category || ''] = byCat[b.category || ''] || []).push(b); });
    Object.keys(byCat).sort().forEach(function(cat){
      let __bmCards = ''; // r72r-1: مجموعة عاجية بالفرعي (بلا أيقونة) تضم البطاقات
      byCat[cat].forEach(function(b){ // r72q-2 (وضع bookmark): Maps · 🔖 · 🧳 · 📤
        const q = attrStr; /* r116 (المراجعة المستقلة ١): المرمِّز الواحد */
        const actions = [
          mpMapsTile(b, b.cityId), /* غ-١ · r75a-٢: الطقم بالمفكرة — أربع بلاطات (لا On map: المفكرة لا تحمل إحداثيات) */
          { cls: 'bmk on', icon: 'bookmark', fill: true, label: 'Bookmark', on: "togglePlaceBookmark('" + q(b.url) + "', '" + q(b.name || 'Place') + "', '" + q(b.category) + "', '" + q(b.cityId) + "', '" + q(b.area) + "', undefined, undefined, 0)", title: 'Bookmarked — tap to remove' },
          { icon: 'trip', label: 'Trip', on: "plAddToTripFor('" + q(b.cityId) + "', '" + q(b.category) + "', '" + q(String(b.pid || '').replace(/^id:/, '')) + "', '" + q(b.name || 'Place') + "')", title: 'Add to a trip' },
          { icon: 'share', label: 'Share', on: "mpSendText('📍 ' + " + JSON.stringify(escapeHtml(b.name || 'Place')) + " + ('" + q(b.url) + "' ? '\\n' + '" + q(b.url) + "' : ''))", title: 'Send' }
        ];
        __bmCards += placeCardHtml({ id: b.pid || b.url, name: b.name || 'Place', url: b.url, area: b.area, picks: b.picks, note: b.note }, 'bookmark', { actions: actions });
      });
      html += placeGroupHtml(cat ? catLabelOf(cat) : 'Places', byCat[cat].length, '', __bmCards);
    });
  });
  body.innerHTML = html;
}
function plCatsAll(){ // كل التصنيفات العامة المتاحة بقسمها — للنافذة الموحدة
  const out = [];
  DATA.forEach(section => {
    const items = section.items.concat(customItems.filter(c => c.section === section.title));
    items.forEach(item => { if (!isPrivateCategoryId(item.id)) out.push({ id: item.id, icon: '', name: displayName(item), section: sectionDisplay(section).name, sectionId: section.id || section.title }); });
  });
  return out;
}
function plCityName(){ const c = cityListAllCities().find(x => x.id === cityListCityId); return c ? c.name : ''; }
function plCountryCode(name){
  const c = WORLD_COUNTRIES.find(x => x.name === name);
  return c ? c.code : String(name || '').slice(0, 2).toUpperCase();
}
let plPanel = null;                       // 'cities' | 'cats' | null — حالة عرض بحتة
// ر٦٩ع (N-054): رؤوس الأقلام — نص خام، النقطة تُدرج في بداية السطر الحالي
function plNoteBullet(){ const t = document.getElementById('plNote'); if (!t) return; const v = t.value, pos = t.selectionStart || v.length; const lineStart = v.lastIndexOf('\n', pos - 1) + 1; const line = v.slice(lineStart, pos); const ins = (line.trim() === '' ? '' : '\n') + '• '; t.value = v.slice(0, lineStart + (line.trim() === '' ? 0 : line.length)) + ins + v.slice(lineStart + (line.trim() === '' ? 0 : line.length)); t.focus(); const np = lineStart + (line.trim() === '' ? 0 : line.length) + ins.length; t.setSelectionRange(np, np); }
function plTopIfBelow(){ try{ if (window.scrollY > 0) window.scrollTo(0, 0); }catch(e){} } /* r98b (ق١١-٠٣-٠١ · ملاحظة المالك ٢): لوحات الصفوف العليا تُفتح أول الجسم — من عمق القائمة لا تُرى؛ الفتح أو تغيير التصفية يعيد إلى أعلى (الإغلاق لا) */
function plTogglePanel(which){ plPanel = (plPanel === which) ? null : which; if (plPanel === 'cats'){ plAddMain = ''; __cp.plAdd = { open: 'main' }; } if (plPanel) plTopIfBelow(); renderPlacesMine(); }
let plFilterMain = '', plFilterSub = ''; // ر٧٠ط (N-082)
catPairRegister('plFilter', function(v){ plFilterMain = v || ''; plFilterSub = ''; plTopIfBelow(); renderPlacesMine(); }, function(v){ plFilterSub = v || ''; plTopIfBelow(); renderPlacesMine(); }); /* r98b */
function plPlaceNamesOf(catId){ const e = (myCityListData && myCityListData.categories || {})[catId]; return ((e && e.places) || []).map(function(q){ return q && q.name ? q.name : ''; }).filter(Boolean); }
function secHeadHtml(name, count, closed, onclick){ /* خ-٦: رأس القسم الرئيسي المطوي — مكوّن واحد لشاشة الأماكن ولأماكن الآخرين (المنتقون والمجتمع) */ return '<div class="pl-sechead' + (closed ? ' closed' : '') + '" onclick="' + onclick + '"><span>' + escapeHtml(name) + '</span><span class="seccnt">· ' + count + (count === 1 ? ' place' : ' places') + ' ' + (closed ? '<span class="arr">⌄</span>' : '<span class="arr">⌃</span>') + '</span></div>'; }
let plSecCollapsed = {}; // ر٧٠ج: حالة طي الأقسام للجلسة · ز-١-ج-٣ (قرار المالك): مغلقة افتراضيًّا؛ القيمة false تعني فتحها المستخدم
function plToggleSection(id){ plSecCollapsed[id] = !plSecIsClosed(id); renderPlacesMine(); }
let plSearchQ = ''; let plSearchTimer = null; // خ-٣ (قرار المالك): بحث بالاسم بالصف الأول — يصفّي القائمة والخريطة ويفتح الأقسام التي فيها نتائج
function plSearchInput(v){ clearTimeout(plSearchTimer); plSearchTimer = setTimeout(function(){ plSearchQ = pickerNormalize(String(v || '').trim()); const x = document.getElementById('plSearchX'); if (x) x.style.display = plSearchQ ? '' : 'none'; renderPlacesMine(); }, 160); }
function plSearchClear(){ plSearchQ = ''; const i = document.getElementById('plSearch'); if (i) i.value = ''; const x = document.getElementById('plSearchX'); if (x) x.style.display = 'none'; renderPlacesMine(); }
let plSearchOpen = false; /* ملاحظة المالك: شريحة بسهم تفتح حقل البحث وتغلقه بإعادة الضغط */
function plSearchToggle(){ plSearchOpen = !plSearchOpen; const row = document.getElementById('plSearchRow'), arr = document.getElementById('plSearchArr'), chip = document.getElementById('plSearchChip'); if (row) row.style.display = plSearchOpen ? '' : 'none'; if (arr) arr.textContent = plSearchOpen ? '⌃' : '⌄'; if (chip) chip.classList.toggle('on', plSearchOpen); if (plSearchOpen){ const i = document.getElementById('plSearch'); if (i) setTimeout(function(){ i.focus(); }, 30); } else { plSearchClear(); } }
let plTownSel = ''; /* r93 (ق١٠-٢٩-٠٢): التصفية بالبلدة المضمومة — تعمل مع التصنيف والبحث معًا */
function plTownHit(p){ return !plTownSel || String((p && p.town) || '').trim() === plTownSel; }
function plTowns(){ return (typeof cmTownsOf === 'function' && myCityListData) ? cmTownsOf(myCityListData.categories || {}) : []; }
function plTownBoxN(town){ const cats = (myCityListData && myCityListData.categories) || {}; const known = plKnownCatIds(); let n = 0; Object.keys(cats).forEach(function(k){ if (known[k]) return; /* tk:* والتصنيف القديم ليسا في الشجرة */ ((cats[k] || {}).places || []).forEach(function(p){ if (p && (p.name || p.url) && String(p.town || '').trim() === town) n++; }); }); return n; } /* r96 (ق١٠-٣٠-٠١): كم من أماكن البلدة في الصندوق (بلا تصنيف / تصنيف قديم) */
function plTownPick(t){ plTownSel = (t && t === plTownSel) ? '' : String(t || ''); const r = document.getElementById('plRow3'); if (r) r.innerHTML = plRow3Html(); plTopIfBelow(); renderPlacesMine(); } /* r98b */
function plTownRowHtml(){ const towns = plTowns(); if (!towns.length){ if (plTownSel) plTownSel = ''; return ''; } if (plTownSel && !towns.some(function(t){ return t.town === plTownSel; })) plTownSel = ''; return '<div class="chiprow" id="plTownRow" style="margin:4px 0 0; gap:6px; align-items:center;"><span class="dim" style="flex:none; font-size:12px; font-weight:700; margin-left:6px;">Places outside ' + escapeHtml(plCityName() || 'this city') + ':</span>' + towns.map(function(t){ return '<button type="button" class="chip' + (plTownSel === t.town ? ' on' : '') + '" style="flex:none;" onclick="plTownPick(\'' + attrStr(t.town) + '\')" title="' + (plTownSel === t.town ? 'Tap again to show the whole city' : 'Only the places in ' + attrVal(t.town) + ' — a nearby town kept under this city') + '">' + escapeHtml(t.town) + ' <span class="dim">· ' + t.n + (plTownBoxN(t.town) ? ' <span title="Some of these are in the box above the list — not categorised yet">(' + plTownBoxN(t.town) + ' in the box)</span>' : '') + '</span></button>'; }).join('') + '</div>'; } /* r93 (ق١٠-٢٩-٠٢) · r94 (ق١٠-٢٩-٠٥ — سؤال المالك ١٥:٥٩): عنوان لا يُضغط وشرائح البلدات بعدّها؛ الشريحة المضاءة تُعاد بالضغط ثانيةً — لا «All of» */
function plSearchHit(p){ if (!plTownHit(p)) return false; if (!plSearchQ) return true; const hay = pickerNormalize([p.name, p.area, p.note, p.tags].filter(Boolean).join(' ')); return hay.indexOf(plSearchQ) >= 0; }
let plSecDefaultClosed = true; // ز-١-ج-٣ (قرار المالك): الأقسام الرئيسية تُفتح مغلقة (قابل للتفضيل لاحقًا)
let plGroupDefaultClosed = true; /* r89 (قرار المالك ٢٧ أكتوبر ١٦:٠٧): التصنيف الفرعي يُفتح مطويًّا — إلا البحث والبطاقة النشطة والقسم بفرعي واحد */
function plSecIsClosed(id){ return plSecCollapsed[id] === undefined ? plSecDefaultClosed : !!plSecCollapsed[id]; }
function plCatCount(catId){
  const e = (myCityListData && myCityListData.categories) || {};
  const p = (e[catId] && e[catId].places) || [];
  return p.filter(q => q && (q.name || q.url)).length;
}
// البند ٩ (ر٥٢): إرسال قائمة المدينة نصًّا — التصنيفات بأماكنها سطرًا سطرًا بتوقيع sendAddr نفسه
/* ═══ r116-ل (ملاحظة المالك ١١ نوفمبر ١٦:٣٦ · ق١١-١١-١٢ بند ٥): «Export يصدّر القائمة كاملة بلا اختيار» — خطوة «اختر الأماكن» قبل المعاينة: علامة لكل مكان وعلامة لكل تصنيف و All / None.
   التصفية الجارية في القائمة (قسم · فرعي · بحث · بلدة) تحدّد ما يُعلَّم مسبقًا؛ بلا تصفية يُعلَّم الكل. الاختيار يسري على الصورة والنص معًا، ويُبنى من جديد كل مرة يُفتح Export. ═══ */
let plExportSel = null; /* null = كل الأماكن (لا اختيار جارٍ) · وإلا { 'تصنيف|مكان': true } */
function plExportKey(catId, p){ return catId + '|' + plPlaceKey(p); }
function plExportPicked(catId, p){ return !plExportSel || plExportSel[plExportKey(catId, p)] === true; }
function plExportGroups(){ const out = []; if (!myCityListData) return out; plCatsAll().forEach(function(c){ const live = (((myCityListData.categories || {})[c.id] || {}).places || []).filter(function(p){ return p && (p.name || p.url); }); if (live.length) out.push({ cat: c, places: live }); }); return out; }
function plExportCount(){ let n = 0, all = 0; plExportGroups().forEach(function(g){ g.places.forEach(function(p){ all++; if (plExportPicked(g.cat.id, p)) n++; }); }); return [n, all]; }
function plExportOpen(){ const groups = plExportGroups(); if (!groups.length){ showToast('No places in this city yet'); return; }
  const filtered = !!(plFilterMain || plFilterSub || plSearchQ || plTownSel); plExportSel = {};
  groups.forEach(function(g){ const catOk = (!plFilterMain || g.cat.sectionId === plFilterMain) && (!plFilterSub || g.cat.id === plFilterSub); g.places.forEach(function(p){ if (!filtered || (catOk && plSearchHit(p))) plExportSel[plExportKey(g.cat.id, p)] = true; }); });
  plExportRender(filtered); }
function plExportRender(fromFilter){ const bd = document.getElementById('tripShareBackdrop'); if (!bd) return; shareModalKind = 'export'; if (!plExportSel) plExportSel = {}; const c = plExportCount();
  bd.innerHTML = '<div class="modal night"><div class="hdr"><button type="button" class="bk hidden">← Back</button><span class="ttl">📤 Export · choose places</span><button type="button" class="x" onclick="closeExportPreview()" aria-label="Close">✕</button></div>'
    + '<div class="ctx" style="text-align:center;"><span id="plExportCtx"><b>' + c[0] + '</b> of ' + c[1] + ' selected</span>' + (fromFilter ? '<br><span class="dim">Ticked to match the filter on your list — change any tick.</span>' : '') + '</div>'
    + '<div class="chiprow" style="justify-content:center; margin:0 0 8px;"><button type="button" class="chip" onclick="plExportSetAll(true)">All</button><button type="button" class="chip" onclick="plExportSetAll(false)">None</button></div>'
    + '<div class="xp-list">' + plExportGroups().map(function(g){ const on = g.places.filter(function(p){ return plExportPicked(g.cat.id, p); }).length;
        return '<label class="xp-cat"><input type="checkbox" data-xcat="' + attrVal(g.cat.id) + '"' + (on === g.places.length ? ' checked' : '') + ' onchange="plExportSetCat(\'' + attrStr(g.cat.id) + '\', this.checked)"><span>' + escapeHtml(g.cat.name) + ' <span class="pg-n" data-xcount="' + attrVal(g.cat.id) + '">· ' + on + ' of ' + g.places.length + '</span></span></label>'
          + g.places.map(function(p){ const k = plExportKey(g.cat.id, p); return '<label class="tb-pick"><input type="checkbox" data-xin="' + attrVal(g.cat.id) + '"' + (plExportSel[k] ? ' checked' : '') + ' onchange="plExportToggle(\'' + attrStr(k) + '\', this.checked)"><span class="tb-pick-t"><b dir="auto">' + escapeHtml(p.name || 'Place') + '</b>' + (p.area ? '<span dir="auto">' + escapeHtml(p.area) + '</span>' : '') + '</span></label>'; }).join(''); }).join('') + '</div>'
    + '<button type="button" class="cta wide" id="plExportGo" style="margin-top:12px" onclick="plExportContinue()"' + (c[0] ? '' : ' disabled') + '>Continue · ' + c[0] + ' place' + (c[0] === 1 ? '' : 's') + '</button>'
    + '<button type="button" class="btn btn-ghost" onclick="closeExportPreview()">Cancel</button></div>';
  bd.classList.add('show'); }
function plExportRefresh(){ /* بعد كل علامة: العدّ والزر وعلامات التصنيفات تتحدّث في مكانها — القائمة الطويلة لا تقفز */ const c = plExportCount(); const ctx = document.getElementById('plExportCtx'); if (ctx) ctx.innerHTML = '<b>' + c[0] + '</b> of ' + c[1] + ' selected'; const go = document.getElementById('plExportGo'); if (go){ go.disabled = !c[0]; go.textContent = 'Continue · ' + c[0] + ' place' + (c[0] === 1 ? '' : 's'); }
  plExportGroups().forEach(function(g){ const on = g.places.filter(function(p){ return plExportPicked(g.cat.id, p); }).length; const box = document.querySelector('input[data-xcat="' + cssVal(g.cat.id) + '"]'); if (box) box.checked = on === g.places.length; const cnt = document.querySelector('[data-xcount="' + cssVal(g.cat.id) + '"]'); if (cnt) cnt.textContent = '· ' + on + ' of ' + g.places.length; }); }
function plExportToggle(key, on){ if (!plExportSel) plExportSel = {}; if (on) plExportSel[key] = true; else delete plExportSel[key]; plExportRefresh(); }
function plExportSetCat(catId, on){ if (!plExportSel) plExportSel = {}; plExportGroups().forEach(function(g){ if (g.cat.id !== catId) return; g.places.forEach(function(p){ const k = plExportKey(catId, p); if (on) plExportSel[k] = true; else delete plExportSel[k]; }); }); document.querySelectorAll('input[data-xin="' + cssVal(catId) + '"]').forEach(function(el){ el.checked = !!on; }); plExportRefresh(); }
function plExportSetAll(on){ plExportSel = {}; if (on) plExportGroups().forEach(function(g){ g.places.forEach(function(p){ plExportSel[plExportKey(g.cat.id, p)] = true; }); }); document.querySelectorAll('.xp-list input[data-xin]').forEach(function(el){ el.checked = !!on; }); plExportRefresh(); }
function plExportContinue(){ if (!plExportCount()[0]){ showToast('Tick at least one place'); return; } openExportPreview('list'); }
function plExportCityList(){
  if (!myCityListData) return;
  const cats = plCatsAll();
  let out = '📍 ' + plCityName() + ' — my MyPickz list\n';
  let any = false;
  cats.forEach(cat => {
    const entry = (myCityListData.categories || {})[cat.id];
    const all = ((entry && entry.places) || []).filter(p => p && (p.name || p.url) && plExportPicked(cat.id, p)); /* r116-ل: المختار وحده */
    if (!all.length) return;
    any = true;
    out += '\n' + cat.name + '\n'; // r72r-1
    all.forEach(p => { out += '• ' + (p.name || 'Place') + (p.area ? ' — ' + p.area : '') + (p.url ? '\n  ' + p.url : '') + '\n'; });
  });
  if (!any){ showToast('No places in this city yet'); return; }
  out += '\nSent via MyPickz · ' + mpShareUrl({ src: 'ulist', to: (currentUser && typeof myCityListData !== 'undefined' && myCityListData && myCityListData.public === true && cityListCityId) ? 'l.' + currentUser.uid + '_' + cityListCityId : '' }); /* r115-د (٥): الوجهة للقائمة العامة وحدها */
  { const __own = mpCardOwner('list'); Promise.resolve(mpSendText(out)).then(function(ok){ if (ok) mpShareCount('list', null, __own); }); } /* Promise.resolve: دالة إرسال مستعارة في محطة تعيد لا شيء — لا رمي */ /* r120 (ق١١-٢٤-٠١ ٣ · المراجعة ٣٥) */
}
function plRow1Html(){ /* r74m (قرار المالك ١١ أكتوبر): الصف الأول الثابت — الدولة · المدينة · ＋ City؛ بلا مدينة محددة تظهر «Select city» (أ-١٢-١) */
  return '<div class="headrow"><button type="button" class="csel" onclick="plTogglePanel(\'countries\')">' + (cityListCountry ? ((countryFlag(cityListCountry) ? countryFlag(cityListCountry) + ' ' : '') + plCountryCode(cityListCountry)) : 'Country') + ' ' + (plPanel === 'countries' ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</button>' // ر٧٠ج (N-067): العلم بواجهة الشاشة
    + '<button type="button" class="csel grow" onclick="plTogglePanel(\'cities\')"><b>' + (cityListCityId ? escapeHtml(plCityName()) : 'Select city') + '</b> ' + (plPanel === 'cities' ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</button>'
    + '<button type="button" class="actn primary hact" onclick="plAddCity()"><b>＋</b> City</button></div>'; // ر٧٠ج (N-068): فعل رئيس بحيز أوضح — النص كما بالمرجع ٦/أ (إبرة §٢١)
}
function plViewSegHtml(){ return '<div class="pseg plseg"><button type="button" class="chip' + (plView !== 'map' ? ' on' : '') + '" onclick="plSetView(\'list\')">☰ List</button><button type="button" class="chip' + (plView === 'map' ? ' on' : '') + '" onclick="plSetView(\'map\')">🗺 Map</button></div>'; } // r74m: مبدّل العرض بحالتين — المفعَّلة مظللة
function plSetView(v){ if (plView === v) return; const fromMap = plView === 'map'; plView = v; plPinMove = null; if (v === 'list' && fromMap && plActiveKey) plScrollActive = true; renderPlacesMine(); } /* r87-2: العودة من الخريطة تمرّر إلى البطاقة النشطة */
let plActiveKey = null, plScrollActive = false; /* r87-2 (اقتراح المالك ١١:٤٩ · ١٢:٥٥): البطاقة النشطة — أي زر من صف الأفعال ينشّطها، إطار نحاسي يبقى حتى تُنشَّط غيرها */
function plCardActivate(key){ plActiveKey = key || null; try{ document.querySelectorAll('.pcard.active').forEach(function(el){ el.classList.remove('active'); }); if (key){ const el = document.querySelector('.pcard[data-key="' + cssVal(key) + '"]'); if (el) el.classList.add('active'); } }catch(_){} }
function plScrollToActive(){ if (!plScrollActive || !plActiveKey) return; plScrollActive = false; try{ const el = document.querySelector('.pcard.active'); if (el) setTimeout(function(){ try{ el.scrollIntoView({ block: 'center' }); }catch(_){} }, 30); }catch(_){} }
/* r98b (ق١١-٠٣-٠١ · ملاحظة المالك ٣): سطرا الحالة تحت My places (r87-2: سطر الملف وسطر On map) أُزيلا — الأول في ⓘ Diag (tkImportLine) وسطر NET IMPORT؛ والثاني مكرَّر: الصندوق يحمل شريحة «N not pinned yet ›» ما دام شيء غير مثبَّت (r89) */ /* r75b: الخروج من عرض الخريطة ينهي وضع النقل */
function plRow3Html(){ return plTownRowHtml() + catPairRow({ id: 'plFilter', main: plFilterMain, sub: plFilterSub, allowAll: true, allLabel: 'All categories', allSubLabel: 'All in this category', countOf: plCatCount, placesOf: plPlaceNamesOf, rerender: 'renderPlacesMine', onOpen: 'plTopIfBelow', lead: plViewSegHtml(), noHost: true }); } // ر٧٠ط (N-082): التصفية رئيسي ← فرعي · r74m: مع مبدّل العرض أقصى اليسار، ولوحتها خارج الرأس الثابت
function plHeadSet(mode){ /* r74m: الرأس الثابت — 'city' الصفوف الثلاثة · 'nocity' الصف الأول فقط · 'other' (المفكرة · المشارَك · المنسوخ) بلا صفَّي السياق والتصفية ولا زر الإضافة */
  const r1 = document.getElementById('plRow1'), r3 = document.getElementById('plRow3'), add = document.getElementById('plAddBtn'), row = document.getElementById('plSrcRow');
  if (r1) r1.innerHTML = mode === 'other' ? '' : plRow1Html();
  if (r3) r3.innerHTML = mode === 'city' ? plRow3Html() : '';
  if (add) add.style.display = mode === 'city' ? '' : 'none';
  if (row){ row.classList.toggle('c3', mode === 'city'); row.classList.toggle('c2', mode !== 'city'); }
}
function plRow4Refresh(){ const el = document.querySelector('#plBody .plrow4'); if (!el) return; const old = document.querySelector('#plBody .pl-dpnudge'); if (old) old.remove(); const oldc = document.querySelector('#plBody .pl-dpchips'); if (oldc) oldc.remove(); const t = document.createElement('div'); t.innerHTML = plRow4Html() + plDayPlanChipsHtml() + plDayPlanNudgeHtml(); const nodes = Array.from(t.childNodes); if (nodes.length) el.replaceWith.apply(el, nodes); } /* r101-ب: سطر الإرشاد يتبع الصف */
function plDayPlanChipsHtml(){ if (!currentUser || typeof tripsLoaded === 'undefined' || !tripsLoaded || typeof plDayPlansSaved !== 'function' || !cityListCityId) return ''; const saved = plDayPlansSaved(); if (!saved.length) return ''; return '<div class="chiprow pl-dpchips" style="margin:0 0 6px; flex-wrap:wrap; overflow:visible; gap:6px;">' + saved.map(function(t){ const dt = tripIsDayTrip(t); const draft = t.status === 'draft'; const on = draft ? "openTripBuilder({ tripId: '" + attrStr(t.id) + "', stage: 2 })" : "dpOpenPlan('" + attrStr(t.id) + "')"; return '<button type="button" class="chip" style="flex:none;" onclick="' + on + '" title="' + (draft ? 'Continue this draft' : 'Open this day plan') + '">' + (dt ? '🚞 ' : '🏙 ') + escapeHtml(tripTitle(t)) + (draft ? ' <span class="dim">· draft</span>' : '') + '</button>'; }).join('') + '</div>'; } /* r102-د (ق١١-٠٥-٠١ · ملاحظة المالك): الخطط المحفوظة لهذه المدينة شرائح تفتح مباشرة — كشرائح المدن القريبة */
function plDayPlanNudgeHtml(){ if (!currentUser || typeof tripsLoaded === 'undefined' || !tripsLoaded || typeof plDayPlansSaved !== 'function' || !cityListCityId) return ''; const n = Number(((userListData || {}).cityPlaceCounts || {})[cityListCityId]) || 0; if (n < 3 || plDayPlansSaved().length) return ''; return '<button type="button" class="chip pl-dpnudge" style="margin:0 0 6px; white-space:normal; text-align:left; line-height:1.3;" onclick="plDayPlanOpen()">🗓 You have ' + n + ' places here — plan a day →</button>'; } /* r101-ب (ق١١-٠٤-٠٢ · ملاحظة المالك ٥): سطر واحد فوق My places حين تملك المدينة ٣ أماكن فأكثر ولا خطة يوم فيها — يختفي بأول خطة لا بزر */ /* r98b: الرحلات قد تُحمَّل بعد رسم الصف — يُعاد رسم الصف وحده */
function plRow4Html(){ /* r74m: الصف الرابع (غير ثابت) — تخطيط اليوم (بابه هنا وجسمه بحزمة الرحلات) · التصدير · العلنية · المشاركة بالاسم */
  const d = myCityListData || {}; const nShared = (d.sharedWith || []).length;
  return '<div class="plrow4">'
    + '<button type="button" class="actn" onclick="plDayPlanOpen()" title="Plan a day in this city — in the city, or a day trip out of it">🗓 Day plan</button>' /* r102-د (ق١١-٠٥-٠١): العدّاد سقط — الخطط المحفوظة شرائح تحت الصف */ /* r98b (ق١١-٠٣-٠١ · ملاحظة المالك ٤): عدّاد الخطط المحفوظة لهذه المدينة */ /* r77 (اللوحة ٩): باب خطة اليوم حي · r92 (ق١٠-٢٨-٠١): الزر يسأل عن النوع ويعرض الخطط المحفوظة */
    + '<button type="button" class="actn' + (plNearby ? ' on' : '') + '" onclick="plNearbyOpen()" title="Sort this city\'s places by distance from where you are — location is asked now and never stored">📍 Nearby</button>' /* r79 (ج · القراران ٧ و٨): باب القريب مني بجوار Day plan */
    + '<button type="button" class="actn wide2" onclick="plExportOpen()" title="Choose places, preview and send">📤 Export</button>'
    + '<button type="button" class="actn ico' + (d.public ? ' on' : '') + (plVisWarn() ? ' viswarn' : '') + '" id="plPublicBtn" onclick="plTogglePublic()" title="' + (plVisWarn() ? 'Not fully visible yet — ' + plVisWarnText() : (d.public ? 'Public — tap to make private' : 'Private — tap to allow others to view')) + '">🌐' + (plVisWarn() ? '<i class="visdot" aria-label="Not fully visible yet"></i>' : '') + '</button>' /* r105-أ (ق١١-٠٦-٠١ · الاقتراح الأول): نقطة على 🌐 حين بقيت تصنيفات بعلم يخالف الأم بعد التحميل (إصلاح فشل · حساب موقوف) — يُكتشف من شاشتك لا من حساب آخر */
    + '<button type="button" class="actn ico' + (nShared ? ' on' : '') + '" id="plShareBtn" onclick="openShareModal(\'list\')" title="' + (nShared ? 'Shared with ' + nShared + ' — tap to manage' : 'Share my list with…') + '">' + shareSvg() + '</button>' // ر٦٩ص (N-055): زعفراني حين تكون مشارَكة
    + '<button type="button" class="actn ico" id="plCityBtn" onclick="cmOpen()" title="This city: merge into another city · split out a town · undo">⚙</button>' /* r91 (قرار المالك ٢٨ أكتوبر ٠٥:٢٠): باب إدارة المدينة بعد الاستيراد */
    + '</div>';
}
/* غ-١ (ت٥ · ق١٠-١٦-٠٧): بلاطة Google Maps لا تتعطّل — مكان بلا رابط ملصوق يُفتح بحثًا رسميًّا في خرائط جوجل باسمه وحيّه ومدينته ودولته (نص بحث لا إحداثيات؛ يُبنى عند العرض ولا يُخزَّن؛ خروج فقط بلا قراءة). المدينة تُعرَف بمعرّفها أو بكائن يحمل id/cityId أو name/country */
function mpMapsCity(ref){ if (!ref) return null; const id = (typeof ref === 'object') ? (ref.cityId || ref.id || '') : String(ref); let c = null; try{ c = cityListAllCities().find(function(x){ return x.id === id; }) || null; }catch(_){} if (!c){ try{ c = allCities().find(function(x){ return x.id === id; }) || null; }catch(_){} } if (!c && typeof ref === 'object' && ref.name) c = { id: id, name: ref.name, country: ref.country || '' }; return c; }
function mpMapsHref(p, cityRef, geo){ if (p && p.url) return p.url; const name = String((p && p.name) || '').trim(); if (!name) return ''; const hasGeo = !!(geo && typeof geo.lat === 'number' && typeof geo.lng === 'number'); const c = hasGeo ? null : mpMapsCity(cityRef); const query = hasGeo ? ((+geo.lat).toFixed(5) + ',' + (+geo.lng).toFixed(5)) : [name, String((p && p.area) || '').trim(), (c && c.name) || '', (c && c.country) || ''].filter(Boolean).join(', '); return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query); } /* غ-١: الدالة الواحدة · r86-1 (البند ١٣): إحداثية معلومة → النقطة نفسها بالصيغة الرسمية ذاتها */
function mpMapsTile(p, cityRef, attrs){ const href = mpMapsHref(p, cityRef); if (!href) return { icon: 'maps', label: 'Google Maps', disabled: true, title: 'No name for this place' }; const t = { icon: 'maps', label: 'Google Maps', href: href, title: (p && p.url) ? 'Open in Google Maps' : 'Search in Google Maps' }; if (attrs) t.attrs = attrs; return t; }
function plMineActions(cityId, cat, pl, i, bm){ /* r72q-2 · r74m-٢ · r75a (اللوحة ١ — قرار المالك ١١ أكتوبر): ستة أفعال ثابتة للجميع بأسمائها — Maps ↗ · Bookmark · Trip · Share · Edit · Top؛ لا زر تثبيت بالبطاقة (التثبيت والنقل بفقاعة الخريطة) */
  const st = plPlaceStatus(pl); const need = st.kind === 'suggested' || st.kind === 'probable' || st.kind === 'notFound';
  return [
        mpMapsTile(pl, cityId, 'data-mpsrc="mine" data-mpcat="' + attrVal((cat && cat.id) || '') + '"'), /* غ-١: رابط ملصوق أو بحث مبنيّ · r115-د (٤): فتح مكاني يُسجَّل بتصنيفه */
        (st.kind === 'pinned' ? { cls: 'onmap', icon: 'map', label: 'On map', on: "plGoToPin('" + cat.id + "', " + i + ")", title: 'Show on our map' } : { cls: 'onmap need', icon: 'pin', label: 'Pin', dot: true, on: "tkPinFromGoogleOpen('" + attrStr(plSugKey(pl)) + "')", title: 'Pin from Google Maps — paste its Plus code (one exact pin), or move the map' }), /* r87: غير المثبَّت → «Pin» يفتح ورقة Pin from Google Maps */ // r75a-٢ (قرار المالك): خريطتنا بلاطةً بنقطة حين يلزم تثبيت — لا شريحة بالرأس
        { cls: 'bmk' + (bm ? ' on' : ''), icon: 'bookmark', fill: bm, label: 'Bookmark', on: "plToggleBm('" + cat.id + "', " + i + ")", title: bm ? 'Bookmarked — tap to remove' : 'Bookmark' },
        (activeTripId && pl.id) ? { icon: 'trip', label: 'Trip', on: "addPlaceToTrip('mylist', '" + cityId + "', '" + cat.id + "', '" + pl.id + "', null, '" + attrStr(pl.name) + "')", title: 'Add to active trip' } : (pl.id ? { icon: 'trip', label: 'Trip', on: "plAddToTripFor('" + cityId + "', '" + cat.id + "', '" + pl.id + "', '" + attrStr(pl.name) + "')", title: 'Add to a trip' } : { icon: 'trip', label: 'Trip', disabled: true, title: 'Save this place first' }),
        { icon: 'share', label: 'Share', on: "plSendPlace('" + cat.id + "', " + i + ")", title: 'Send this place' },
        { icon: 'edit', label: 'Edit', on: "openPlPlaceModal('" + cat.id + "', " + i + ")", title: 'Edit — name, area, note, category, delete' },
        { cls: 'star' + (pl.topPlace ? ' on' : ''), icon: 'top', fill: !!pl.topPlace, label: 'Top', on: "plToggleTopRow('" + cat.id + "', " + i + ")", title: pl.topPlace ? 'Top place — tap to remove' : 'Mark among your top places' }
  ];
}
/* r75a (اللوحة ٣): شريحة حالة الموضع على البطاقة — بلا فعل؛ الضغط ينقل إلى الخريطة وفقاعة المكان مفتوحة. الحالة من الدبوس المحفوظ أو من ذاكرة الاقتراحات بالجلسة (تمتلئ عند فتح الخريطة) */
function plPlaceStatus(p){
  if (p && p.geo && typeof p.geo.lat === 'number') return { kind: 'pinned' };
  const k = plSugKey(p); if (!(k in plSuggestCache)) return { kind: 'unknown' };
  const sg = plSuggestCache[k]; if (!sg) return { kind: 'notFound' };
  return sg.probable ? { kind: 'probable', n: sg.n || 1 } : { kind: 'suggested' };
}
let plMapOpenKey = null; /* r75a: مفتاح المكان الذي تُفتح فقاعته بعد رسم الخريطة (من شريحة الحالة) */
function plGoToPin(catId, i){
  const p = (((myCityListData || {}).categories || {})[catId] || { places: [] }).places[i]; if (!p) return;
  const st = plPlaceStatus(p); const sg = plSuggestCache[plSugKey(p)];
  if (st.kind === 'pinned') plMapFocus = { lat: p.geo.lat, lng: p.geo.lng }; else if (sg && typeof sg.lat === 'number') plMapFocus = { lat: sg.lat, lng: sg.lng }; else plMapFocus = null;
  plMapOpenKey = plPlaceKey(p); plView = 'map'; renderPlacesMine();
}
function renderPlacesMine(){
  if (placesSource === 'curators' || placesSource === 'community' || placesSource === 'bookmarked' || placesSource === 'shared'){ renderPlacesBody(); return; } /* r74m-٢: أي فعل يعيد الرسم وعرضٌ آخر فعّال (النسخ · المفكرة · المشارَك) يعيد ذلك العرض لا قائمة المدينة */
  try{ plSetSrcTitle(myCityListData ? liveCountOf(myCityListData.categories) : 0); }catch(_){} // r72r-1: العنوان بعدده
  const body = document.getElementById('plBody'); if (!body) return;
  try{ const r3 = document.getElementById('plRow3'); if (r3){ const cur = document.getElementById('plTownRow'); const th = plTownRowHtml(); if (cur){ if (th) cur.outerHTML = th; else cur.remove(); } else if (th) r3.insertAdjacentHTML('afterbegin', th); } }catch(_){} /* r93 (ق١٠-٢٩-٠٢): صف البلدات يتبع المستند (يظهر بعد الدمج ويختفي بعد الفصل) */
  if (!cityListCityId){ // أ-١٢-١: بلا مدينة محددة — صف الرأس بشريحة «Select city» وإرشاد قصير؛ لا مدينة تُفرض
    plHeadSet('nocity'); let h = '';
    if (plPanel === 'countries'){ h += pickerPanel({ id: 'plCountries', title: 'Browse countries', filterPlaceholder: 'Type a country…', onPick: 'plPickCountry', onClose: 'plTogglePanel(null)', items: cityListAllCountries().map(function(k){ return { id: k, name: k, icon: countryFlag(k) || '', count: cityListAllCities().filter(function(c){ return c.country === k; }).length }; }) }); }
    else if (plPanel === 'cities'){ const inC = cityListAllCities().filter(function(c){ return !cityListCountry || c.country === cityListCountry; }).sort(mpByName); /* r120 (ق١١-٢٤-٠٣): بترتيب الأحرف */ h += pickerPanel({ id: 'plCities', title: 'Browse cities' + (cityListCountry ? ' · ' + cityListCountry : ''), filterPlaceholder: 'Type a city…', onPick: 'plPickCity', onClose: 'plTogglePanel(null)', editable: true, onDelete: 'plRemoveCity', canAdd: true, onAdd: 'plAddCity()', emptyText: 'No city matches — add it below', items: inC.map(function(c){ const n = (userListData && userListData.cityPlaceCounts) ? userListData.cityPlaceCounts[c.id] : undefined; return { id: c.id, name: c.name, count: (typeof n === 'number') ? n : 0, custom: true }; }) }); }
    h += plEmptyGuideHtml();
    body.innerHTML = h; return;
  }
  if (myCityListLoading){ plHeadSet('city'); body.innerHTML = '<div class="mp-empty mini">Loading ' + escapeHtml(plCityName() || '') + '…</div>'; return; } /* r74m-٣: بيانات مدينة أخرى لا تُرسم تحت اسم هذه المدينة — انتظار التحميل */
  if (!myCityListData) return;
  const cats = plCatsAll();
  const inCountry = cityListAllCities().filter(c => c.country === cityListCountry);
  const countriesAll = cityListAllCountries();
  plHeadSet('city'); /* الصفوف ١–٣ بالرأس الثابت */
  { const __own = []; Object.keys(myCityListData.categories || {}).forEach(function(k){ ((myCityListData.categories[k] || {}).places || []).forEach(function(p){ if (p && p.source && p.source.ownerId && !(p.source.ownerId in plOwnerCache)) __own.push(p.source.ownerId); }); }); if (__own.length) plEnsureOwners(__own).then(function(did){ if (did && placesSource === 'mine') renderPlacesMine(); }); } /* r74m-٢: سطر From بالاسم الحي — يُجلب مرة ثم يُعاد الرسم */
  const __pm = !!(plView === 'map' && plPinMove && plPinMovePlace()); let outerHtml = catPairHost('plFilter') + (__pm ? '' : plRow4Html() + plDayPlanChipsHtml() + plDayPlanNudgeHtml() + '<div class="ctx" id="plCtx"><b>My places</b>' + mpUnsavedTag('places') + '</div>' + plImportNudgeHtml()); /* r87-2 (كلمة المالك ١٢:٥٥): سطران — الملف · On map */ /* r75b: بوضع النقل لا صف رابع ولا سطر سياق — التركيز على الخريطة */

  /* ر٧٠ب (N-011 · ق٠٩-٠٧-٠٥): اللوحات الثلاث بلوحة الاختيار المشتركة — الدول (بعلمها N-067) · المدن (عدّاد ثابت · المختارة بنقطة · الحذف بوضع التحرير على مدني الخاصة · ＋ Add city أسفل النتائج) · التصنيفات (＋ على كل تصنيف بما فيه الفارغ) */
  if (plPanel === 'countries'){
    outerHtml += pickerPanel({ id: 'plCountries', title: 'Browse countries', filterPlaceholder: 'Type a country…', onPick: 'plPickCountry', onClose: 'plTogglePanel(null)',
      items: [{ id: '__all__', name: 'All countries', icon: '🌍', count: cityListAllCities().length, selected: plCityPanelAll }].concat(countriesAll.map(c => ({ id: c, name: c, icon: countryFlag(c) || '', country: c, count: cityListAllCities().filter(x => x.country === c).length, selected: !plCityPanelAll && c === cityListCountry }))) }); /* r120 (ق١١-٢٤-١٣ — قيس): بعد اختيار دولة لم يكن من طريق للعودة إلى كل المدن إلا إعادة تحميل الصفحة */
  } else if (plPanel === 'cities'){
    const __allMine = cityListAllCities(); const __panelCities = (plCityPanelAll ? __allMine : inCountry).slice().sort(mpByName); /* r120 (ق١١-٢٤-٠٣): مدني بترتيب الأحرف (كانت بترتيب الإضافة) */ // r72r-1 (قرار المالك): اللوحة تعرض كل المدن عبر الدول حين يُكتب أو يُطلب، والدولة تتبع المدينة المختارة
    outerHtml += pickerPanel({ id: 'plCities', title: 'Browse cities · ' + (plCityPanelAll ? 'all countries' : (cityListCountry || '')), countryLabel: (countryFlag(cityListCountry) ? countryFlag(cityListCountry) + ' ' : '') + plCountryCode(cityListCountry), onCountry: "plTogglePanel('countries')", filterPlaceholder: 'Type a city…',
      onPick: 'plPickCity', onClose: 'plTogglePanel(null)', editable: true, onDelete: 'plRemoveCity', canAdd: true, onAdd: 'plAddCity()', emptyText: 'No city matches — add it below',
      items: __panelCities.map(c => { const n = (userListData && userListData.cityPlaceCounts) ? userListData.cityPlaceCounts[c.id] : undefined;
        return { id: c.id, name: c.name, sub: (plCityPanelAll && c.country) ? c.country : '', count: (typeof n === 'number') ? n : 0, selected: c.id === cityListCityId, custom: true }; }) }); // ز-١-ج-٢: كل مدني قابل للحذف
  } else if (plPanel === 'cats'){ // ر٧٠ط-٢: «＋ Add place» بالمستويين — الرئيسي ثم فرعياته بعدّادها؛ اختيار الفرعي يفتح نافذة الإضافة عليه
    outerHtml += '<div class="panel"><div class="phead"><span>Pick a category to add a place</span><span><span class="x" onclick="plTogglePanel(null)">✕</span></span></div>'
      + catPairRow({ id: 'plAdd', main: plAddMain, sub: '', countOf: plCatCount, placesOf: plPlaceNamesOf, rerender: 'renderPlacesMine', subLabel: 'Pick a sub-category' }) + '</div>';
  }


  /* التصنيفات التي فيها أماكن — بعدّادها و＋ · ثم صف المكان بأفعاله · r74m: القائمة تُجمَّع بمتغيّر مستقل فلا تُقتطع بتعبير نمطي (علة الخريطة مع الأقسام المطوية) */
  let any = false;
  const secOrder = catSections(); const secHtml = {}, secCount = {}; // ر٧٠ج (N-081 أ): التدرج — القسم الرئيسي عنوانًا قابلًا للطي وتحته فرعياته بأماكنها
  const __secCatN = {}; cats.filter(cat => (!plFilterMain || cat.sectionId === plFilterMain) && (!plFilterSub || cat.id === plFilterSub)).forEach(cat => { const e0 = (myCityListData.categories || {})[cat.id]; if (((e0 && e0.places) || []).some(function(q){ return q && (q.name || q.url) && plSearchHit(q); })) __secCatN[cat.sectionId] = (__secCatN[cat.sectionId] || 0) + 1; }); /* r89: عدّ الفرعيات الظاهرة في كل قسم — قسم بفرعي واحد يبقى مفتوحًا */
  cats.filter(cat => (!plFilterMain || cat.sectionId === plFilterMain) && (!plFilterSub || cat.id === plFilterSub)).forEach(cat => { // ر٧٠ط: التصفية
    const entry = (myCityListData.categories || {})[cat.id];
    const all = (entry && entry.places) || [];
    const visible = all.map((q, realIdx) => ({ q: q, realIdx: realIdx })).filter(x => x.q && (x.q.name || x.q.url) && plSearchHit(x.q));
    if (!visible.length) return;
    any = true;
    if (plSecIsClosed(cat.sectionId) && !plSearchQ){ secHtml[cat.sectionId] = secHtml[cat.sectionId] || ' '; secCount[cat.sectionId] = (secCount[cat.sectionId] || 0) + visible.length; return; } // خ-٢: الرسم عند الفتح — القسم المغلق يُعدّ ولا تُبنى بطاقاته
    let html = ''; // يُجمَّع تحت قسمه
    const __catRight = '<button type="button" class="pg-add go" onclick="openPlPlaceModal(\'' + cat.id + '\', null)" title="Add a place under ' + escapeHtml(cat.name) + '">' + mpIcon('plus', { size: 13 }) + ' Add place</button>'; let __cards = ''; // r72r-1 · r75a (قرار المالك): «+ Add place» بالاسم الكامل — يفتح النموذج والتصنيف الفرعي مختارًا سلفًا
    visible.forEach(vx => {
      const pl = vx.q, i = vx.realIdx;
      const bm = isBookmarkedPlace(pl); // ر٦٨: المفتاح هوية العنصر (ر٦٤ كان بصمة الرابط)
      const actions = plMineActions(cityListCityId, cat, pl, i, bm); // r74m-٢: باني الأفعال الواحد (يخدم النسخ بعرض Saved from أيضًا)
      __cards += placeCardHtml(pl, 'mine', { actions: actions, fallbackName: cat.name }); // r75a-٢: الحالة على بلاطة On map
    });
    const __hasActive = !!(plActiveKey && visible.some(function(vx){ return ('mine:' + (vx.q.id || hashUrl(vx.q.url || '') || vx.q.name)) === plActiveKey; })); if (__hasActive) plGroupClosed[cat.id] = false; html += placeGroupHtml(cat.name + catLegacyHint(cat.id), visible.length, __catRight, __cards, 'place', { key: cat.id, closed: (plGroupClosed[cat.id] === undefined ? (plGroupDefaultClosed && (__secCatN[cat.sectionId] || 0) > 1) : !!plGroupClosed[cat.id]) && !plSearchQ }); /* r89 (قرار المالك ١٦:٠٧): الفرعي مطويّ افتراضيًّا · يُفتح: البحث · البطاقة النشطة · القسم بتصنيف واحد */ /* r88: الفرعي مطويّ بضغطة · البحث يفتح الكل · البطاقة النشطة تفتح مجموعتها */
    secHtml[cat.sectionId] = (secHtml[cat.sectionId] || '') + html; secCount[cat.sectionId] = (secCount[cat.sectionId] || 0) + visible.length;
  });
  let listHtml = '';
  secOrder.forEach(function(sc){ if (!secHtml[sc.id]) return; const closed = plSecIsClosed(sc.id);
    listHtml += secHeadHtml(sc.name, secCount[sc.id], closed, "plToggleSection('" + attrStr(sc.id) + "')"); // ر٧٠ل-٣: العدّاد بارز
    if (!closed) listHtml += secHtml[sc.id]; });
  if (!any && !myCityListLoadFailed) listHtml += (totalMyPlaces() > 0 ? ('<div class="mp-empty">No places in ' + escapeHtml(plCityName()) + ' yet<br>'
    + '<button type="button" class="cta" onclick="plTogglePanel(\'cats\')"><b>＋</b> Add place</button>'
    + '<button type="button" class="actn" onclick="selectPlacesSource(\'community\')">Browse curators &amp; community</button></div>') : plEmptyGuideHtml()); // أ-١٢-٢: بلا مكان بالحساب كله تُعرض لوحة الأبواب الأربعة
  let __mapPlaces = null;
  if (plView === 'map'){ const __catOk = function(k){ if (!plFilterMain && !plFilterSub) return true; const cat = plCatsAll().find(function(c){ return c.id === k; }); if (!cat) return false; return (!plFilterMain || cat.sectionId === plFilterMain) && (!plFilterSub || cat.id === plFilterSub); }; /* r88 (اقتراح المالك ٢٦ أكتوبر ٢٣:٣٥): فلتر التصنيف يعمل على الخريطة أيضًا — الدبابيس والمقترحات وسطر العدّ؛ لوحة Pins تبقى على كل المدينة */ __mapPlaces = Object.keys(myCityListData.categories || {}).filter(__catOk).flatMap(function(k){ return ((myCityListData.categories[k] || {}).places || []).filter(function(q){ return q && (q.name || q.url) && plSearchHit(q); }); });
    const __mv = !!(plPinMove && plPinMovePlace()); /* r75b: وضع الدبوس الثابت — الشريط فوق الخريطة والدبوس بمنتصفها والأزرار تحتها؛ سطر الأعداد والمفتاح مخفيان */
    outerHtml += (__mv ? plPinMoveBarHtml() : (typeof tkMapPanelHtml === 'function' ? tkMapPanelHtml() : '')) + '<div class="ctx" id="plMapLine" style="text-align:center;' + (__mv ? ' display:none;' : '') + '">' + __mapPlaces.length + ' places: finding suggestions…</div><div class="pinkeys" id="plMapKey" style="display:none;"></div><div id="plMapInline" class="geo-map' + (__mv ? ' pinmove' : '') + '">' + (__mv ? '<div class="pinmove-cross" aria-hidden="true"><span class="pinmove-ring"></span><span class="pinmove-dot"></span><span class="pinmove-pin">' + mpIcon('pin', { size: 34, fill: true }) + '</span></div>' : '') + '</div>' + (__mv ? plPinMoveFootHtml() : ''); } // ز-١-ب: عرض الخريطة بدل القائمة · r87-2: لوحة Pins فوق الخريطة (تُرى قبل التمرير) · تختفي في وضع نقل الدبوس
  else if (plNearby) outerHtml += plNearbyHtml(); /* r79: شاشة القريب مني بدل القائمة */
  else outerHtml += plUnsortedPanelHtml() + listHtml + ((typeof popularBoxHtml === 'function' && cityListCityId) ? popularBoxHtml('pl', cityListCityId, plCityName()) : ''); /* r116-أ: «Popular in …» تحت قائمة المدينة — مطويّ حتى يُفتح */ /* r87-2 (١٣:٠٧ · ١٣:١٤): صندوق التصنيف في أعلى القائمة — نقل الملف والتصنيف فقط */
  if (currentUserSuspended){
    outerHtml += '<div class="warnline">🚫 <span><b>Account Suspended</b><br>You can browse everything, but saving, publishing and sharing are turned off.</span></div>';
  }
  if (myCityListLoadFailed){
    outerHtml += '<div class="warnline">⚠️ <span><b>Could not load this city</b><br>Nothing is saved until it loads, so your places stay safe. <span class="dim">(' + escapeHtml(myCityListLoadError) + ')</span></span></div>'
      + '<button type="button" class="cta wide" onclick="retryLoadCity()">Try again</button>';
  }
  body.innerHTML = outerHtml;
  if (__mapPlaces) renderInlineMap('plMapInline', __mapPlaces, null); else plScrollToActive(); /* r87-2 */
  plBoxSheetRefresh(); /* r89: ورقة الصندوق أو بطاقتها المفتوحة تُعاد بعد كل رسم (نقل · Bookmark · Top · Edit) */
}

async function plPickCountry(v){ if (v === '__all__'){ plCityPanelAll = true; plPanel = 'cities'; renderPlacesMine(); return; } /* r120 (ق١١-٢٤-١٣): «All countries» يعيد قائمة المدن كاملة ويفتحها — المدينة والدولة المختارتان كما هما */ if (pendingCity) pendingCity = null; plCityPanelAll = false; /* r72r-1: اختيار دولة يضيّق اللوحة إلى مدنها */ await selectCityListCountry(v); plPanel = null; renderPlacesMine(); } // r74m (قرار المالك): اللوحة تُغلق بعد الاختيار
let plSessionCity = null; // أ-١٢-١: المدينة التي اختارها المستخدم بهذه الجلسة (تبقى محددة ولو بلا محتوى)
let plCityPanelAll = true; // r72r-1: اللوحة عبر الدول افتراضيًّا؛ شريحة الدولة تضيّقها اختياريًّا
async function plPickCity(id){ if (pendingCity && pendingCity.id !== id) pendingCity = null; plSessionCity = id; const __c = cityListAllCities().find(function(x){ return x.id === id; }); if (__c && __c.country && __c.country !== cityListCountry) await selectCityListCountry(__c.country); /* r72r-1: الدولة تتبع المدينة */ await selectCityListCity(id); plPanel = null; renderPlacesMine(); try{ mpTrack.statsCity(id, 'open'); }catch(_){} } // r72m · r74m (قرار المالك): لوحة المدن تُغلق بعد الاختيار
async function plAddCity(){ await addCityListCity(); plSessionCity = cityListCityId; await loadMyCityList(cityListCityId); renderPlacesMine(); }
let plAddMain = ''; // ر٧٠ط-٢: القسم المختار بلوحة «＋ Add place»
catPairRegister('plAdd', function(v){ plAddMain = v || ''; if (v){ const st = __cp.plAdd; if (st) st.open = 'sub'; } renderPlacesMine(); }, function(v){ if (v){ plPanel = null; openPlPlaceModal(v, null); } else renderPlacesMine(); });
async function plRemoveCity(cityId){
  if (pendingCity && pendingCity.id === cityId){ await removeCityListCity(cityId); renderPlacesBody(); return; } // معلقة: فورية
  openCityDeleteChooser(cityId, 'places');
}
function plVisWarn(){ const v = (typeof plVisState !== 'undefined' && cityListCityId && currentUser && myCityListData && myCityListLoadedFor === cityListCityId) ? plVisState[cityListCityId] : null; return !!(v && v.stale && !v.repaired); } /* r109 (المراجعة الثانية): للمدينة المحمَّلة وحدها — أثناء الانتقال إلى مدينة لم تصل بعد لا نقطة ولا إصلاح بأعلام مدينة أخرى */ /* r105-أ */
function plVisWarnText(){ const v = plVisState[cityListCityId] || {}; return (v.failed === 'suspended' ? 'your account is suspended, so the app could not repair ' : 'the app could not repair ') + v.stale + ' of this list\'s sub-categories (' + (v.failed || 'error') + '). Others may not see them.'; }
function plVisWarnShort(){ const v = plVisState[cityListCityId] || {}; const why = v.failed === 'suspended' ? 'account suspended' : v.failed === 'permission-denied' ? 'write refused' : v.failed === 'unavailable' ? 'offline' : 'write failed'; return 'Not fully visible yet · ' + v.stale + ' sub-categor' + (v.stale === 1 ? 'y' : 'ies') + ' · ' + why; } /* r100-د: كلمات مفهومة لا رموز خام */ /* r105-أ: نص قصير للـtoast (السطر الواحد) — الكامل في عنوان الزر */
async function plTogglePublic(){ /* r105-أ: الضغط مع المؤشر يشرح ويعيد محاولة الإصلاح ولا يبدّل — التبديل فوق قائمة غير متسقة يخفي السبب */
  if (plVisWarn()){ const cid = cityListCityId, v = plVisState[cid]; if (currentUserSuspended){ showToast(plVisWarnShort()); return; }
    { const pre = currentUser.uid + '_' + cid + '_'; v.ids = (v.ids || []).filter(function(d){ const k = String(d).slice(pre.length); return String(d).indexOf(pre) === 0 && (!!(myCityListData.categories || {})[k] || (myCityListOldKeys || []).indexOf(k) >= 0 /* أُزيل من الذاكرة ومستنده لم يُحذف بعد — ما زال يُصلَح */); }); v.stale = v.ids.length; } /* r109 (المراجعة): تصنيف حُذف بعد التحميل لا يُصلَح — كتابة علمَيه على مستند غائب إنشاءٌ ناقص ترفضه القواعد فتسقط الدفعة كلها ويتكرر الفشل إلى إعادة التحميل */
    if (!v.ids.length){ delete plVisState[cid]; mpVisLine(cid, myCityListData, 'in step again · nothing left to repair'); showToast('Nothing left to repair ✓'); renderPlacesMine(); return; }
    try{ const srv = await mpListVisNow(cid); /* r120 (ق١١-١٥-٠٨ — قيس): الختم بما في مستند القائمة في الخادم الآن — كان بعلمَي الشاشة، فيُفتح التصنيف لمن خرج أو يبقى عامًّا تحت قائمة جُعلت خاصة. قراءة فشلت ⇒ لا كتابة والمؤشر باقٍ */ await mpData.cityLists.repairVisibility(v.ids, srv.public === true, srv.sharedWith); delete plVisState[cid]; plVisToScreen(cid, srv); mpVisLine(cid, srv, 'repaired on tap · ' + v.stale + ' cats'); /* السطر يقول ما خُتم به — لا ما على الشاشة */ showToast('Repaired — ' + v.stale + ' sub-categor' + (v.stale === 1 ? 'y' : 'ies') + ' now carr' + (v.stale === 1 ? 'ies' : 'y') + ' the list\'s mark ✓'); }
    catch(e){ v.failed = (e && (e.code || e.message)) || 'error'; mpSwallow(e, 'visibility-repair'); mpVisLine(cid, myCityListData, 'repair FAILED on tap · ' + v.failed + ' · ' + v.stale + ' cats out of step'); showToast(plVisWarnShort()); }
    renderPlacesMine(); return; }
  await toggleCityListPublic(); renderPlacesMine(); }
async function plShareWith(){ await shareCityListWithSomeone(); renderPlacesMine(); }
async function plRemoveShare(uid){ await removeCityListShare(uid); renderPlacesMine(); }
// البند ٨ (ر٥٢ — قرار المالك): إرسال المكان نصًّا موقَّعًا — نفس مركّب sendAddr
async function plSendPlace(catId, i){ // ر٧٠و (N-076): معاينة الإرسال بخيار البطاقة — البطاقة نفسها المستعملة لمكان الآخرين
  const e0 = userGetEntry(catId); const pl0 = (e0.places || [])[i]; if (!pl0) return;
  const key = 'my_' + catId + '_' + i; cmCache.places[key] = { name: pl0.name, url: pl0.url, owner: null, area: pl0.area, city: plCityName(), category: catId, picks: pl0.picks || [], note: pl0.note || '', flags: pl0.flags || [], myCat: catId, myIndex: i }; // ر٧٠ط-٢: العلامات والاختيارات والملاحظة كانت تسقط
  openExportPreview('oplace', key);
}
async function plSendPlaceText(catId, i){
  const e = userGetEntry(catId); const pl = (e.places || [])[i]; if (!pl) return;
  const cat = plCatsAll().find(c => c.id === catId);
  const text = (cat ? cat.name : '') + (pl.name ? ': ' + pl.name : '') + ' — ' + plCityName()
    + (pl.area ? ' · ' + pl.area : '') + (pl.note ? ' · ' + pl.note : '')
    + (pl.url ? '\n' + pl.url : '') + '\nSent via MyPickz · ' + mpShareUrl({ src: 'ulist' });
  const __own = mpCardOwner('list'); if (await mpSendText(text)) mpShareCount('list', null, __own); /* r120 (ق١١-٢٤-٠١ ٣ · المراجعة ٣٥): مكاني من قائمتي العامة — يُعدّ حين يُرسل فعلًا */
}
async function plToggleBm(catId, i){
  const e = userGetEntry(catId); const pl = (e.places || [])[i]; if (!pl || !pl.url) return;
  await togglePlaceBookmark(bmKeyFor(pl), pl.name, catId, cityListCityId, pl.area || ''); // ر٦٨: المفتاح هوية العنصر
  renderPlacesMine();
}
async function plDeleteRow(catId, i){
  const e = userGetEntry(catId); const pl = (e.places || [])[i]; if (!pl) return;
  return mpBusyRun('place-delete', async function(){ /* r100-ب: ورقة تأكيد واحدة · الحذف بهوية الكائن لا بالفهرس — نقرة ثانية بعد الحذف لا تجد شيئًا */
    if (!(await mpConfirm('', { title: '🗑 Delete "' + (pl.name || 'this place') + '"?', ok: 'Delete', danger: true }))) return; /* ب-٢-٢-أ٢: ورقة بدل confirm */
    const __w = removeUserPlaceObj(catId, pl); if (!__w){ showToast('Already removed'); renderPlacesMine(); return; }
    renderPlacesMine();
    plCityEmptyAsk(); /* r94 (ق١٠-٢٩-٠٩) */
    await __w; /* r100-ب: المفتاح يبقى حتى تنتهي الكتابة · r117-أ: «saved by» — حذف آخر نسخة تحمل علامة العدّاد يُنقصه ويحذف سجلي؛ يتولّاه الباب العام بعد الحفظ الناجح نفسه (savedBySaved في saveMyCityList)، فحفظ متخطًّى أو فاشل لا يُنقص شيئًا */
  });
}
async function plCityEmptyAsk(){ /* r94 (ق١٠-٢٩-٠٩ — ملاحظة المالك ١٦:٠٨): آخر مكان حُذف أو نُقل → سؤال لا حذف صامت */
  if (!currentUser || !cityListCityId || !myCityListData || (pendingCity && pendingCity.id === cityListCityId)) return; if (liveCountOf(myCityListData.categories) !== 0) return; const cityId = cityListCityId; const name = plCityName() || 'This city'; let nAddr = 0; try{ nAddr = await cityCountAddr(cityId); }catch(_){}
  const v = await mpSheet({ title: name + ' has no places now', text: nAddr ? 'Its ' + nAddr + ' address' + (nAddr === 1 ? '' : 'es') + ' stay in Addresses. Remove the empty list, or keep the city to add places later.' : 'Remove the city from your list, or keep it to add places later.', ok: 'Remove ' + name, alt: 'Keep it' }); if (v !== 'ok' || cityListCityId !== cityId) return;
  try{ await mpData.cityLists.remove(currentUser.uid, cityId); plListGone(cityId); }catch(e){ mpSwallow(e, 'empty-city'); } try{ await syncCommunityProfile(); }catch(_){} if (myCityListLoadedFor === cityId){ myCityListData = null; myCityListLoadedFor = null; } if (nAddr) await mpCityCountsSave(cityId, { n: 0, pin: 0, from: 0 }); /* r120 (ع-٤): المدينة باقية بعناوينها وقائمتها زالت ⇒ أعدادها صفر على الخادم (كانت تُحذف من الذاكرة وحدها) · وإن زالت المدينة فحذف مفاتيحها عند removeCityListCity */
  if (!nAddr) await removeCityListCity(cityId, { confirmed: true }); else if (cityListCityId === cityId){ const rem = cityListAllCities().filter(function(c){ return c.country === cityListCountry && c.id !== cityId; }); cityListCityId = rem.length ? rem[0].id : null; }
  try{ logTiming('EMPTY CITY REMOVED · ' + cityId + (nAddr ? ' · addresses kept' : '')); }catch(_){} showToast('Removed ' + name + (nAddr ? ' from My List' : '')); renderPlacesBody();
}
/* نافذة المكان الموحدة: إضافة · تحرير · نقل بين التصنيفات · لصق ما شاركته الخرائط */
/* r93-٣ (ق١٠-٢٩-٠١): «Enter manually» وصندوق نص المشاركة حُذفا — خانة الرابط أولًا وتقرأ نص المشاركة عند اللصق (plSetMethod زالت) */
function openPlPlaceModal(catId, index){
  if (mpBusy['place-save']){ showToast('One moment — still working on the previous place'); return false; } /* r120 (ب-١٧ · ق١١-١٧-١٦ — قيس): فتح النافذة يبدّل plEdit والنموذج؛ وحفظٌ جارٍ (بعد ✓ في خطوة الخريطة) يقرؤهما — فكان التأكيد يسقط بصمت */
  plResolvedAddr = ''; plGeoConfirmed = false; plGeoResult = null; // ز-١-ب
  if (catId != null && index != null){ plEditSet(catId, index); plModalCat = catId; } /* r100-أ: undefined كـnull — كان index غير المعرَّف يُعامل تحريرًا فيُكتب على places[undefined] ويضيع المكان مع toast «Saved» (كشفه المسار) */
  else { plEdit = null; plModalCat = catId; }
  if (!catId) plModalSec = null;
  const __pe = plEdit ? ((((myCityListData || {}).categories || {})[plEdit.catId] || { places: [] }).places[plEdit.index] || null) : null; plFillModal(!plEdit || !(__pe && __pe.geo && typeof __pe.geo.lat === 'number')); if (!plEdit && typeof mpShareInTake === 'function'){ const __sh = mpShareInTake(); if (__sh) plParseShare(__sh); } /* r116-ز: نص شاركته خرائط جوجل ينتظر — نافذة الإضافة تقرؤه كاللصق، مرة */ /* r86-8 (كلمة المالك ١٢:١٧): الإضافة تفتح على Paste from map · التحرير كذلك حين لا دبوس — والمثبَّت يفتح يدويًّا (اسمه وتصنيفه أولًا) */
}
function plFillModal(pasteMode){
  document.getElementById('plPlaceTitle').textContent = plEdit ? '✏️ Edit place' : '➕ Add a place';
  const delBtn = document.getElementById('plDeleteBtn'); if (delBtn) delBtn.style.display = plEdit ? '' : 'none'; // ر٦١: الحذف داخل التحرير
  plPasteBtnState(false); /* غ-٢ (١٠-١٦-٠٩) */ const __pf = document.getElementById('plPlusCode'); const __pp = plEdit ? ((((myCityListData || {}).categories || {})[plEdit.catId] || { places: [] }).places[plEdit.index] || null) : null; plPlusWas = (__pp && __pp.geo && typeof __pp.geo.lat === 'number' && typeof tkPlusOf === 'function') ? (tkPlusOf(__pp.geo) + ' ' + plCityName()).trim() : ''; if (__pf) __pf.value = plPlusWas; plUrlWas = __pp ? String(__pp.url || '') : ''; plAreaWas = __pp ? String(__pp.area || '') : ''; /* r87 · r87-3 (ملاحظة المالك ١٦:١٠ البند ١): المثبَّت يفتح ورمزه في الخانة — يُحفظ ما كان للمقارنة عند Save */
  document.getElementById('plModalCity').textContent = '🏙 ' + plCityName() + (plEdit ? '' : ' — adding here · for another city, close this and pick it first'); /* r84-4 (البند ٦): التحرير بلا تغيير مدينة · الإضافة بجملة صادقة */
  plModalMainId = null; if (plModalCat){ const c0 = plCatsAll().find(c => c.id === plModalCat); if (c0) plModalSec = c0.section; else if (plEdit) plModalSec = null; } /* r94: الرئيسي يُشتق من المستند لا من الجلسة السابقة */
  const __ul = document.getElementById('plUrlLine'); if (__ul) __ul.textContent = ''; plAreaAuto = ''; // خ-٤
  plPlusErrShow(''); /* r94 */
  const pl = plEdit ? ((userGetEntry(plEdit.catId).places || [])[plEdit.index] || {}) : {};
  document.getElementById('plName').value = pl.name || '';
  document.getElementById('plUrl').value = pl.url || '';
  document.getElementById('plArea').value = pl.area || '';
  document.getElementById('plNote').value = pl.note || '';
  document.getElementById('plPicks').value = (pl.picks || []).map(function(x){ return x && x.name ? x.name : ''; }).filter(Boolean).join('\n'); // ر٧٠ح
  plModalFine = (pl.flags || []).indexOf('fine_dining') >= 0; plModalTop = !!pl.topPlace; plMoveMode = false; catPairClose('plModal'); // ر٧٠ط
  plModalTown = !!pl.town; plTownChipRender(); plTownGeo = null; plTownFound = null; plTownSeq++; /* r84-2: مفتاح «Outside the city» · r84-3: لا مركز بلدة من نافذة سابقة */
  plRenderModalCats(); /* r98b (ق١١-٠٣-٠١ · ملاحظة المالك ١): الشرائح تُرسم بعد قراءة علامات المكان — كانت تُرسم قبلها فتبقى Fine dining/⭐/Outside مضاءة من النافذة السابقة */
  plPasted = null; const ch = document.getElementById('plCityHint'); if (ch){ ch.style.display = 'none'; ch.innerHTML = ''; ch.dataset.kind = ''; } // أ-١٢-٤
  document.getElementById('plDeleteBtn').style.display = plEdit ? '' : 'none';
  document.getElementById('plPlaceBackdrop').classList.add('show');
  mpLenWatch('plName', MP_LIMITS.name); mpLenWatch('plArea', MP_LIMITS.area); mpLenWatch('plNote', MP_LIMITS.note); mpLinesWatch('plPicks', MP_LIMITS.picks, MP_LIMITS.pick); /* r100-ج: العدّاد عند الاقتراب · picks يُنظَّف ويُراقَب */
  if (pasteMode && !plEdit) setTimeout(() => { const u = document.getElementById('plUrl'); if (u) u.focus(); }, 60); /* r93-٣: التركيز على خانة الرابط */
}
let plModalSec = null;   // r10: القسم المختار بالمرحلة الأولى
let plModalSecs = [];    // أسماء الأقسام بترتيبها (التمرير بالفهرس لا بالنص)
let plModalFine = false, plMoveMode = false, plModalTop = false;
async function plToggleTopRow(catId, i){ /* ★ بصف الأفعال — r75a (قرار المالك ١١ أكتوبر): للجميع؛ العلامة تُحفظ بالقائمة دائمًا ولا تُعرض عامًّا إلا لمنتقٍ بقائمة عامة — فلا ظهور ولا اختفاء مفاجئ عند منح الصفة أو سحبها */
  const entry = userGetEntry(catId); const pl = ((entry && entry.places) || [])[i]; if (!pl) return;
  const isCur = !!(userListData && userListData.curatorSelf), isPub = !!(myCityListData && myCityListData.public);
  let __msg = '';
  if (pl.topPlace){ delete pl.topPlace; delete pl.topAt; __msg = 'Removed from your top places'; } else { pl.topPlace = true; pl.topAt = Date.now(); __msg = (!isCur ? 'Marked as Top ★ — shown on your curator page once you are a curator' : (!isPub ? 'Marked as Top ★ — shows publicly when this list is public' : 'Added to your Top places ★')); }
  if (await saveMyCityList()) showToast(__msg); /* r100-أ: الرسالة بعد النجاح لا قبله */ renderPlacesMine();
}
function plToggleTop(){ // ر٧٢-أ-١د · r75a: العلامة داخل المكان بمستند قائمته — للجميع (قرار المالك ١١ أكتوبر)؛ تُعرض عامًّا لمنتقٍ بقائمة عامة فقط
  plModalTop = !plModalTop; plRenderModalCats();
  if (plModalTop && !(userListData && userListData.curatorSelf)) showToast('Marked as Top ★ — shown on your curator page once you are a curator'); else if (plModalTop && !(myCityListData && myCityListData.public)) showToast('Marked as Top ★ — shows publicly when this list is public');
} // ر٧٠ط: علامة Fine dining · وضع النقل من نافذة التعديل
catPairRegister('plModal', function(v){ plModalMainId = v; const cur = plCatsAll().find(function(c){ return c.id === plModalCat; }); if (!cur || cur.sectionId !== v) plModalCat = null; /* r94 (ق١٠-٢٩-٠٦): تصنيف قديم/مجهول يُمسح عند اختيار قسم */ const subs = plCatsAll().filter(function(c){ return c.sectionId === v; }); if (!plModalCat && subs.length === 1){ plModalCat = subs[0].id; if (plMoveMode){ plMoveMode = false; plMovePlaceTo(subs[0].id); return; } } /* r94: قسم بفرعي واحد يختار فرعيه */ plRenderModalCats(); }, function(v){ plModalCat = v; if (plMoveMode){ plMoveMode = false; plMovePlaceTo(v); return; } plRenderModalCats(); });
let plModalMainId = null;
function plRenderModalCats(){
  const cats = plCatsAll();
  const cur = cats.find(function(c){ return c.id === plModalCat; }); if (cur) plModalMainId = cur.sectionId; else if (!plModalMainId && plModalSec){ const sc = catSections().find(function(x){ return x.name === plModalSec; }); if (sc) plModalMainId = sc.id; }
  const isEdit = !!plEdit; const __chip = document.getElementById('plTownChip'); /* r93-٣: عقدة واحدة تُعاد إلى موضعها بعد كل رسم (replaceWith يعيد العقدة نفسها فتبقى مراجعها صالحة) */
  document.getElementById('plModalCats').innerHTML = catPairRow({ id: 'plModal', main: plModalMainId, sub: plModalCat, rerender: 'plRenderModalCats' })
    + '<div class="chiprow" style="margin-top:8px;"><button type="button" class="chip tog' + (plModalFine ? ' on' : '') + '" onclick="plModalFine = !plModalFine; plRenderModalCats()">Fine dining</button>'
    + '<button type="button" class="chip tog' + (plModalTop ? ' on' : '') + '" onclick="plToggleTop()">⭐ Top place</button>' // ر٧٢-أ-١د (قرار المالك): ظاهر للجميع، مفعّل للمنتقي
    + '<span id="plTownSlot"></span>' /* r84-2 · r93-٣: موضع شريحة Outside the city (العقدة الثابتة تُنقل إليه) */
    + (isEdit ? '<button type="button" class="chip" onclick="plMoveMode = true; catPairToggle(\'plModal\', \'main\')">Move to another category</button>' : '') + '</div>'
    + (isEdit ? '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;"><select class="modal-input" style="display:inline-block; width:auto; flex:1 1 150px; margin:0; padding:4px 8px; font-size:12px;" onchange="plEditToAddresses(this.value)" title="Move this place to your private Addresses"><option value="">🔒 To Addresses…</option>' + (typeof privateCategoryList === 'function' ? privateCategoryList() : []).map(function(it){ return '<option value="' + attrVal(it.id) + '">' + escapeHtml(it.name) + '</option>'; }).join('') + '</select>' + ((typeof cmOthers === 'function' && cmOthers(cityListCityId).length) ? '<select class="modal-input" style="display:inline-block; width:auto; flex:1 1 150px; margin:0; padding:4px 8px; font-size:12px;" onchange="plEditToCity(this.value)" title="Move this place to another of your cities — same category"><option value="">🏙 To another city…</option>' + cmOthers(cityListCityId).map(function(c){ return '<option value="' + attrVal(c.id) + '">' + escapeHtml(c.name) + '</option>'; }).join('') + '</select>' : '') + '</div>' : '') /* r91: القائمتان في سطرهما تحت الشرائح — لا تختفيان خلف تمرير الصف */
    + (plMoveMode ? '<div class="pl-sub" style="margin-top:4px;">Pick the new category — the place moves as soon as you choose a sub-category.</div>' : '');
  const __slot = document.getElementById('plTownSlot'); if (__slot && __chip){ __slot.replaceWith(__chip); plTownChipRender(); } /* r93-٣ */
}
async function plMovePlaceTo(catId){ // ر٧٠ط (N-083): نقل المكان المحرَّر إلى تصنيف آخر فورًا
  const __at = plEditNow(); if (__at === false){ plEditGone(); return; } /* r120 (ب-٢٢ · ق١١-١٧-٢٣ — قيس): أزرار النافذة تسأل أين مكانها الآن — كانت تقرؤه بترتيبه فتنقل أو تحذف جاره إن تبدّل الترتيب والنافذة مفتوحة */
  if (!__at || !catId || catId === __at.catId) { plRenderModalCats(); return; }
  if (!plCatsAll().some(function(c){ return c.id === catId; }) && !isPrivateCategoryId(catId)){ showToast('Pick a category from the list'); plRenderModalCats(); return; } /* r100-ج: التصنيف من الشجرة فقط — لا مستند لتصنيف وهمي */
  const from = userEnsurePlaces(__at.catId); const pl = (from.places || [])[__at.index]; if (!pl){ plRenderModalCats(); return; }
  from.places.splice(__at.index, 1); userEnsurePlaces(catId).places.push(pl); pl.searchKey = placeSearchKey(pl, catId); pl.updatedAt = Date.now(); delete pl.autoCat; /* r86: النقل بيدك يُؤرَّخ (Undo this import يُبقيه) ويمسح وسم الفرز الآلي */
  if (!(await saveMyCityList())) return; /* r100-أ */ const c = plCatsAll().find(function(x){ return x.id === catId; }); showToast('Moved to ' + (c ? c.name : catId) + ' ✓');
  closePlPlaceModal(); renderPlacesMine();
}
function closePlPlaceModal(){ document.getElementById('plPlaceBackdrop').classList.remove('show'); plEdit = null; }
async function plUseInferredCity(id){ closePlPlaceModal(); plSessionCity = id; try{ await selectCityListCity(id); }catch(e){} renderPlacesMine(); showToast('City set to ' + (cityListAllCities().find(function(c){ return c.id === id; }) || {}).name + ' — add the place again here'); }
function nameSim(a, b){ a = pickerNormalize(a); b = pickerNormalize(b); if (!a || !b) return 0; if (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return 1; const g = function(x){ const o = {}; for (let i = 0; i < x.length - 2; i++) o[x.substr(i, 3)] = 1; return Object.keys(o); }; const ga = g(a), gb = g(b); if (!ga.length || !gb.length) return 0; const sb = {}; gb.forEach(function(t){ sb[t] = 1; }); let n = 0; ga.forEach(function(t){ if (sb[t]) n++; }); return (2 * n) / (ga.length + gb.length); }
let plPasted = null; // أ-١٢-٤: ما جاء مع الرابط (الاسم · الرابط) لمطابقة الاسم ووسم الرابط
function parseMapsShare(raw){ // المحلّل بثلاث درجات: اسم+عنوان+رابط · اسم+رابط · رابط وحده — دالة واحدة (نقطة تحول نص المشاركة)
  raw = String(raw || '').trim(); const um = raw.match(/https?:\/\/\S+/); const url = um ? um[0] : '';
  let lines = raw.split(/\n+/).map(function(l){ return l.replace(/https?:\/\/\S+/g, '').replace(/^(check out|see)\s+/i, '').trim(); }).filter(Boolean);
  let name = '', address = '';
  if (lines.length >= 2){ name = lines[0]; address = lines.slice(1).join(', '); }
  else if (lines.length === 1){ const l = lines[0]; const i = l.indexOf(', '); if (i > 0 && i < 60){ name = l.slice(0, i); address = l.slice(i + 2); } else name = l; }
  name = name.replace(/[,·]+$/, '').trim();
  const parts = address.split(/[,،]\s*/).map(function(x){ return x.replace(/(^|\s)[\d٠-٩]{4,6}(?=\s|$)/g, ' ').trim(); }).filter(Boolean); /* r84-4: الفاصلة العربية تقطع كالإنجليزية · الرمز البريدي بالأرقام العربية يُزال أيضًا */
  const area = parts.length ? parts[0] : (parisArrFrom(address) || ''); // باريس: الدائرة من الرمز البريدي حين لا حي بالحروف
  return { url: url, name: name, address: address, area: area, parts: parts, grade: (name && address) ? 3 : (name ? 2 : (url ? 1 : 0)) };
}
function inferCityFrom(parts){ const cities = cityListAllCities(); for (let i = 0; i < parts.length; i++){ const k = pickerNormalize(parts[i]); if (!k) continue; const c = cities.find(function(x){ return pickerNormalize(x.name) === k || (x.alt || []).some(function(a){ return pickerNormalize(a) === k; }); }); if (c) return c; } return null; }
function plParseShare(text){ /* r93-٣: النص يأتي من اللصق في خانة الرابط أو من الحافظة — لا صندوق */
  const raw = String(text || '').trim(); if (!raw){ showToast('Paste what Google Maps shared first'); return; }
  const r = parseMapsShare(raw); plPasted = r.url ? { name: r.name, url: r.url } : null;
  const hadUrl = !!(plEdit && (document.getElementById('plUrl').value || '').trim() && r.url && (document.getElementById('plUrl').value || '').trim() !== r.url); /* غ-٢: في التحرير — الرابط الملصوق يحل محل القائم */
  if (r.url) document.getElementById('plUrl').value = r.url;
  if (r.url && (!r.name || !r.area)) plResolveLink(r.url); // ز-١-ب: العامل يكمل الاسم/العنوان من الرابط حين ينقصان (يعود فارغًا بأمان لروابط cid)
  if (r.name && !document.getElementById('plName').value) document.getElementById('plName').value = r.name;
  if (r.area && !document.getElementById('plArea').value) document.getElementById('plArea').value = r.area; // العنوان إلى المنطقة (الحي أو الشارع) لا إلى الملاحظة
  const hint = document.getElementById('plCityHint'); const c = inferCityFrom(r.parts);
  if (hint){ if (c && c.id !== cityListCityId){ hint.style.display = ''; hint.dataset.kind = 'mine'; hint.innerHTML = 'Looks like <b>' + escapeHtml(c.name) + '</b> — <button type="button" class="linklike" onclick="plUseInferredCity(\'' + attrStr(c.id) + '\')">switch city</button>'; } else { hint.style.display = 'none'; hint.innerHTML = ''; hint.dataset.kind = ''; if (r.parts.length) plTownDetect(r.parts); /* r84-3: بلدة مجاورة من أجزاء العنوان الملصوق */ } }
  if (r.url) plPasteBtnState(true); /* غ-٢: الزر يصير «Pasted ✓» معطَّلًا بعد القراءة من الصندوق أو الزر — فلا يُضغط مرتين */
  showToast(r.url ? (hadUrl ? 'Link replaced ✓' : (r.grade === 3 ? 'Read ✓ — name and area filled' : r.grade === 2 ? 'Read ✓ — name filled' : 'Link only — type the name')) : 'No link found in the pasted text');
}
let plModalTown = false; /* r84-2 (١٣:٢٠): مفتاح «Outside the city» في نافذة التحرير */
/* r84-3 → r84-4 (ق١٠-٢٠-٠٢ · ق١٠-٢٠-٠٣): البلدة المجاورة عند الإدخال اليدوي — أجزاء العنوان (الملصوق أو المحلول) تُقارن بمعجم دولة المدينة الحالية (ملف ثابت عندنا · لا نداء جديد)
   قراءة مستقلة عن الموضع: أي جزء يطابق مدينتك = المكان فيها (لا تلميح) · من المطابقات الباقية يسقط ما يقع داخل بصمة مطابقة أكبر (حيّ: Salamanca في مدريد) وما يبعد عن أكبرها > ١٠٠ كم (تشابه اسم: Centro)
   · قاعدة واحدة مع الاستيراد: حيّ = داخل نطاق المدينة والمدينة ≥ ١٠٠ ألف وأكبر ٣× (أو دولة-مدينة أو جزيرة) → Area فقط · بلدة = ما عداه → Area + «Outside the city» + القائمة (Keep under · Switch · Add) · أبعد من ٦٠ كم فجوةً = مدينة أخرى (Switch/Add) */
let plTownGeo = null, plTownFound = null, plTownSeq = 0, plTownLast = null; // مركز البلدة ونصف قطرها لخطوة الخريطة — بالجلسة فقط ولا يُكتب · plTownLast لسطر Diag
const PL_TOWN_HOMONYM_KM = 100;
function arNorm(s){ return String(s || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0600-\u06FF]/g, ''); } /* r84-4: تطبيع عربي (التشكيل · الهمزات · التاء المربوطة · الألف المقصورة) — pickerNormalize يُسقط العربية كلها */
function plTownKey(x){ const t = String(x || '').replace(/[\d٠-٩]+/g, ' ').trim(); return { en: pickerNormalize(t), ar: arNorm(t) }; }
function plTownIsDistrict(cur, curP, cc, d, rr, row){ if (d > rr) return false; const micro = (typeof TK_MICRO !== 'undefined') && TK_MICRO[cc] && pickerNormalize(cur.name) === pickerNormalize(TK_MICRO[cc][0]); return !!(micro || cur.island || (curP >= TK_BIG_P && curP >= TK_ABSORB_RATIO * (row.p || 0))); } /* القاعدة ٢: ما يذيبه الاستيراد حيًّا يكون حيًّا هنا */
function plTownNote(r){ plTownLast = r; }
async function plTownDetect(parts){ const hint = document.getElementById('plCityHint'); if (!hint || hint.dataset.kind === 'mine' || hint.dataset.kind === 'kept') return null;
  const cur = cityListAllCities().find(function(c){ return c.id === cityListCityId; }); if (!cur){ plTownNote({ city: '', parts: parts, result: 'no city' }); return null; }
  parts = (parts || []).map(function(x){ return String(x || '').trim(); }).filter(Boolean); if (!parts.length){ plTownNote({ city: cur.name, parts: [], result: 'no address' }); return null; }
  let cc = cur.country ? plCountryCode(cur.country) : ''; if (!/^[A-Z]{2}$/.test(cc)){ const last = parts[parts.length - 1]; const w = WORLD_COUNTRIES.find(function(x){ return pickerNormalize(x.name) === pickerNormalize(last); }); if (w){ cc = w.code; cur.country = w.name; try{ saveUserListGeneral(); }catch(_){} } } /* r84-4 (البند ٩): مدينة بلا دولة في سجلك — الدولة من آخر جزء في العنوان وتُحفظ */
  if (!/^[A-Z]{2}$/.test(cc)){ plTownNote({ city: cur.name, parts: parts, result: 'no country' }); return null; }
  const seq = ++plTownSeq; let rows = [], g = null; try{ rows = await gazLoad(cc); g = await cityGeoOf(cityListCityId); }catch(_){ return null; } if (seq !== plTownSeq) return null; if (!g || !(rows || []).length){ plTownNote({ city: cur.name, parts: parts, result: 'no gazetteer' }); return null; }
  const curRow = rows.find(function(r){ return String(r.id) === String(cityListCityId); }) || null; const curP = (curRow && curRow.p) || cur.p || 0; const rr = tkCityR({ p: curP || 200000, r: cur.r || (curRow && curRow.r) }); /* سكان مدينتك من معجمها لا الافتراض ٢٠٠ ألف (البند ٢) */
  const selfRow = gazCityRow(cur, curRow); /* r107-ب: المحلِّل الواحد */
  const ms = []; let inCity = false, inWeak = false; for (let i = 0; i < parts.length; i++){ const k = plTownKey(parts[i]); if (!k.en && !k.ar) continue;
    const self = gazNameRank(selfRow, parts[i]); if (self && self !== 2){ inCity = true; continue; } /* المكان في مدينتك — يبقى البحث عن حيّه */
    const rs = gazResolve(rows, parts[i], { near: g, skipId: cityListCityId }); if (self === 2){ inWeak = true; if (rs.ok.length && rs.ok[0].rank >= 3 && rs.ok[0].km > GAZ_ALIAS_KM) ms.push({ row: rs.ok[0].row, i: i }); continue; } /* «New York» ومدينتك New York City: مدينتك — إلا إن حملت مدينة أخرى الاسم أصلًا (يُعرض تلميحها) · البدائل البعيدة لا تُحسب */
    const cand = rs.best || (rs.far[0] && rs.far[0].row) || null; if (cand) ms.push({ row: cand, i: i }); } /* الصف الأقرب لمدينتك بين أصحاب الاسم الواحد (Salamanca الحيّ لا المدينة) */
  if (!ms.length){ plTownNote({ city: cur.name, parts: parts, result: (inCity || inWeak) ? 'same city' : 'no match' }); return null; }
  const big = ms.slice().sort(function(a, b){ return (b.row.p || 0) - (a.row.p || 0); })[0];
  const keep = ms.filter(function(m){ if (m !== big && plKm(m.row, big.row) > PL_TOWN_HOMONYM_KM) return false; /* تشابه اسم: Centro (لاس بالماس) في عنوان مدريد */
    return !ms.some(function(n){ return n !== m && (n.row.p || 0) >= (m.row.p || 0) && plKm(m.row, n.row) <= tkCityR(n.row); }); }); /* حيّ داخل بصمة مطابقة أكبر يسقط لصالحها */
  const pick = (keep.length ? keep : [big]).sort(function(a, b){ return a.i - b.i; })[0].row; /* الأخصّ (الأول في العنوان) ترجيحًا */
  const d = plKm(g, pick); const prr = tkCityR(pick); const ar = document.getElementById('plArea'); const fillArea = function(v){ if (ar && (!ar.value.trim() || ar.value === plAreaAuto)){ ar.value = v; plAreaAuto = v; } };
  if (plTownIsDistrict(cur, curP, cc, d, rr, pick)){ fillArea(pick.n); plTownNote({ city: cur.name, parts: parts, result: 'district ' + pick.n }); return { row: pick, km: Math.round(d), district: true }; }
  if (inCity){ plTownNote({ city: cur.name, parts: parts, result: 'same city' }); return null; } /* العنوان يسمّي مدينتك ولا حيّ معروف — لا تلميح */
  const gap = Math.max(0, d - rr - prr); const near = gap <= TK_NEAR_KM; const mineCity = cityListAllCities().find(function(c){ return String(c.id) === String(pick.id) || (plCountryCode(c.country || '') === cc && pickerNormalize(c.name) === pickerNormalize(pick.n)); });
  const found = { row: pick, km: Math.round(d), near: near, r: Math.round(prr), mine: mineCity || null }; plTownFound = found; plTownNote({ city: cur.name, parts: parts, result: (near ? 'town ' : 'far city ') + pick.n + ' · ' + found.km + ' km' });
  if (near) plTownApply(found); else { plModalTown = false; plTownGeo = null; plTownChipRender(); }
  hint.style.display = ''; hint.dataset.kind = 'town'; hint.innerHTML = plTownHintHtml(found, cur); return found; }
function plTownApply(f){ plModalTown = true; plTownGeo = { lat: f.row.lat, lng: f.row.lng, r: f.r }; plTownChipRender(); const ar = document.getElementById('plArea'); if (ar && (!ar.value.trim() || ar.value === plAreaAuto)){ ar.value = f.row.n; plAreaAuto = f.row.n; } } /* البلدة: الحي = البلدة · المفتاح مضاء · خطوة الخريطة حول البلدة */
function plTownHintHtml(f, cur){ const name = escapeHtml(f.row.n); const near = f.near; const swCities = cityListAllCities().filter(function(c){ return c.id !== cityListCityId && typeof c.lat === 'number' && plCountryCode(c.country || '') === plCountryCode(cur.country || '') && plKm(c, f.row) <= PL_TOWN_HOMONYM_KM; }).map(function(c){ return { c: c, km: Math.round(plKm(c, f.row)) }; }).sort(function(a, b){ return a.km - b.km; }); if (f.mine && !swCities.some(function(x){ return x.c.id === f.mine.id; })) swCities.unshift({ c: f.mine, km: Math.round(plKm(f.mine, f.row)) });
  if (plEdit && !near) return '📍 Looks like it’s in <b dir="auto">' + name + '</b> (' + f.km + ' km from ' + escapeHtml(cur.name) + ') — add it there, then delete it here.'; /* التحرير: لا نقل بين مدينتين (r86) */
  const opts = (near ? '<option value="">Keep under ' + escapeHtml(cur.name) + ' · outside</option>' : '<option value="" disabled selected>Choose…</option>') + swCities.map(function(x){ return '<option value="sw:' + attrVal(x.c.id) + '">Switch to ' + escapeHtml(x.c.name) + ' · ' + x.km + ' km</option>'; }).join('') + (f.mine ? '' : '<option value="add">Add ' + name + ' as a city</option>');
  return '📍 This place is in <b dir="auto">' + name + '</b> — ' + f.km + ' km from ' + escapeHtml(cur.name) + (near ? '' : ' · another city') + '<div style="margin-top:6px;"><span style="position:relative; display:inline-block; max-width:100%;"><select style="margin:0; width:auto; max-width:100%; font:inherit; font-size:12px; font-weight:600; padding:5px 26px 5px 9px; border-radius:10px; background:var(--surf); color:var(--ivory-bright); border:1px solid var(--line-strong); appearance:none; -webkit-appearance:none;" onchange="plTownChoose(this.value)">' + opts + '</select><span class="dim" style="position:absolute; right:9px; top:50%; transform:translateY(-55%); pointer-events:none;">⌄</span></span></div>'; }
function plTownChoose(v){ const f = plTownFound; if (!f) return; if (!v){ plTownApply(f); return; } if (v === 'add'){ plTownAdd(); return; } if (v.indexOf('sw:') === 0){ plUseInferredCity(v.slice(3)); } }
async function plTownAdd(){ const f = plTownFound; if (!f) return; const cur = cityListAllCities().find(function(c){ return c.id === cityListCityId; }); if (!Array.isArray(userListData.customCities)) userListData.customCities = []; if (!userListData.customCities.some(function(c){ return String(c.id) === String(f.row.id); })) userListData.customCities.push(gazEntryToCity(f.row, cur ? cur.country : '')); try{ await saveUserListGeneral(); }catch(e){ mpSwallow(e, 'town-add'); } await plUseInferredCity(String(f.row.id)); }
function plTownLine(){ const t = plTownLast; if (!t) return 'Nearby town: no check yet'; return 'Nearby town: last check — ' + (t.city || '?') + ' · [' + (t.parts || []).join(' | ') + '] → ' + t.result; } /* r84-4 (البند ٨): لسطر Diag */
async function plPlusRef(){ if (!plModalTown) return null; if (plTownGeo && typeof plTownGeo.lat === 'number') return { lat: plTownGeo.lat, lng: plTownGeo.lng, name: (plTownFound && plTownFound.row && plTownFound.row.n) || 'the town', town: true }; const ar = document.getElementById('plArea'); const cand = [String((ar && ar.value) || '').trim(), String((plEdit && ((((myCityListData || {}).categories || {})[plEdit.catId] || { places: [] }).places[plEdit.index] || {}).town) || '').trim()].filter(Boolean); for (const nm of cand){ const ref = await tkTownRef(nm); if (ref) return ref; } return null; } /* r102-أ (المراجعة): تحرير مكان موسوم Outside أو إضاءة الشريحة يدويًّا → البلدة من المعجم بالحي أو بوسم المكان */
function plTownChipRender(){ const b = document.getElementById('plTownChip'); if (b) b.classList.toggle('on', !!plModalTown); }
function plPasteBtnState(done){ const b = document.getElementById('plPasteBtn'); if (!b) return; b.disabled = !!done; b.textContent = done ? '✓ Pasted' : '📋 Paste'; } /* غ-٢ (١٠-١٦-٠٩): يعود عند فتح النافذة أو مسح الصندوق */
let plResolvedAddr = ''; // ز-١-ب: عنوان الرابط بعد حلّه (للمطابقة فقط)
let plAreaAuto = ''; // خ-٤: آخر حي مُلئ تلقائيًّا — يُستبدل فقط إن لم يغيّره المستخدم
const KNOWN_COUNTRIES = ['saudi arabia', 'السعودية', 'bahrain', 'البحرين', 'united arab emirates', 'uae', 'الإمارات', 'qatar', 'قطر', 'kuwait', 'oman', 'عمان', 'lebanon', 'لبنان', 'egypt', 'مصر', 'france', 'italy', 'spain', 'switzerland', 'greece', 'united kingdom', 'uk', 'united states', 'usa', 'sweden', 'turkey', 'jordan', 'الأردن'];
function areaNormalize(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064B-\u0652\u0640]/g, '').replace(/[^\p{L}\p{N}]/gu, ''); } /* r87-4b (قياس المالك ٢٦ أكتوبر ٢٣:٤٣: «الورود» تعود من الحدود وتُرمى): تطبيع يحفظ حروف كل الأبجديات — pickerNormalize تحذف ما ليس a–z فيصير الاسم العربي فارغًا */
function isCityOrCountry(x){ if (!String(x || '').trim()) return true; const n = areaNormalize(String(x || '').replace(/\d+/g, '').trim()); if (!n) return true; if (KNOWN_COUNTRIES.some(function(c){ return areaNormalize(c) === n; }) || WORLD_COUNTRIES.some(function(c){ return areaNormalize(c.name) === n; })) return true; return allCities().some(function(c){ return areaNormalize(c.name) === n || areaNormalize(c.nameAr || '') === n; }) || areaNormalize(plCityName()) === n; } // ز-١-ج-٢ · r87-4b
function parisArrFrom(addr){ if (cityListCityId !== 'paris') return ''; const m = String(addr || '').match(/\b750(\d{2})\b/); if (!m) return ''; const n = parseInt(m[1], 10); if (!n || n > 20) return ''; return n + (n === 1 ? 'er' : 'e') + ' arr.'; } // باريس: الحي بالرقم (الدائرة) من الرمز البريدي 750XX
async function plResolveLink(url){
  try{ const r = await mpData.geo.resolve(url); plResolveCount(r); if (!r) return; plResolvedAddr = r.addr || '';
    const nm = document.getElementById('plName'); if (r.name && nm && !nm.value.trim()){ nm.value = r.name; showToast('Name read from the link ✓'); }
    const line = document.getElementById('plUrlLine'); if (line) line.textContent = r.addr ? '📍 ' + r.addr : ''; // خ-٤: العنوان المحلول يُعرض للاطمئنان (لا يُخزَّن)
    const ar = document.getElementById('plArea'); let filled = false;
    if (r.addr && ar && !ar.value.trim()){ // خ-٤: تطابق سريع بالعنوان → الحي من الموضع (حدود الأحياء) يملأ Area
      try{ const g = await cityGeoOf(cityListCityId); const m = await mpData.geo.match(cityListCityId, (nm && nm.value) || r.name || '', r.addr, g); if (m && m.auto){ const a = (await tkAreaFor(cityListCityId, m.auto.lat, m.auto.lng)).area; if (a){ ar.value = a; plAreaAuto = a; filled = true; } } }catch(_){} /* r96: الدالة الواحدة */
      if (!filled){ const parts = r.addr.split(',').map(function(x){ return x.trim(); }).filter(Boolean).slice(0, -1); const known = allCities().map(function(c){ return pickerNormalize(c.name); }); const cand = parts.filter(function(x){ return !/\d/.test(x) && !/\b(rd|road|st|street|ave|avenue|rue|via|calle|شارع|طريق)\b/i.test(x) && known.indexOf(pickerNormalize(x)) < 0 && !isCityOrCountry(x); }); if (cand.length){ ar.value = cand[cand.length - 1]; plAreaAuto = ar.value; } else { const arr = parisArrFrom(r.addr); if (arr){ ar.value = arr; plAreaAuto = arr; } } } // ز-١-ب: الحي من نص العنوان احتياطًا
    }
    if (r.addr) await plTownDetect(r.addr.split(/[,،]/).map(function(x){ return x.trim(); }).filter(Boolean)); /* r84-3: البلدة المجاورة من العنوان المحلول (الأدقّ — يغلب الملصوق) · r84-4: بعد ملء الحي ليكون له القول الأخير · الفاصلة العربية */
  }catch(e){ mpSwallow(e, 'resolve'); }
}
function plOnPaste(ev){ /* ز-١-ج-٢ · r93-٣: اللصق في خانة الرابط يُقرأ كنص مشاركة كاملًا (الاسم · العنوان · الرابط · البلدة · المدينة) */
  try{ const t = ((ev.clipboardData || window.clipboardData) || {}).getData ? (ev.clipboardData || window.clipboardData).getData('text') : ''; if (!t || !t.trim()) return; ev.preventDefault(); plParseShare(t.trim()); }catch(_){}
}
async function plPastePlusCode(){ let t = ''; try{ t = await navigator.clipboard.readText(); }catch(e){ showToast('Could not read the clipboard — tap the Plus code in Google Maps first, or type it'); return; } const el = document.getElementById('plPlusCode'); if (el) el.value = String(t || '').trim().slice(0, 60); showToast(t ? 'Pasted ✓ — Save pins it exactly' : 'Clipboard is empty'); if (t) plPlusChanged(); } /* r87 */
async function plPasteUrl(){ /* r93-٣: 📋 Paste بجانب الرابط — الحافظة إلى المحلّل نفسه */
  try{ const t = await navigator.clipboard.readText(); if (!t || !t.trim()){ showToast('Clipboard is empty'); return; } plParseShare(t.trim()); }
  catch(e){ showToast('Could not access clipboard — paste into the link field'); }
}
function plUrlChanged(){ const u = String((document.getElementById('plUrl') || {}).value || '').trim(); const nm = document.getElementById('plName'); if (/^https?:\/\//.test(u) && nm && !nm.value.trim()) plResolveLink(u); } /* r93-٣: رابط كُتب يدويًّا بلا اسم → يُحلّ */
function plPlusErrShow(msg){ const el = document.getElementById('plPlusErr'); if (!el) return; el.textContent = msg || ''; el.style.display = msg ? '' : 'none'; const inp = document.getElementById('plPlusCode'); if (inp) inp.classList.toggle('err', !!msg); } /* r94 (ق١٠-٢٩-٠٨) */
async function plPlusChanged(){ plPlusErrShow(''); const code = String((document.getElementById('plPlusCode') || {}).value || '').trim(); const ar = document.getElementById('plArea'); if (!code || !ar || typeof tkPlusPoint !== 'function') return; if (ar.value.trim() && ar.value.trim() !== plAreaAuto) return; try{ const pt = await tkPlusPoint(code, await plPlusRef()); if (!pt || pt.err || typeof pt.lat !== 'number') return; const a = (await tkAreaFor(cityListCityId, pt.lat, pt.lng)).area; if (a){ ar.value = a; plAreaAuto = a; showToast('Area read from the pin ✓'); } }catch(e){ mpSwallow(e, 'plus-area'); } } /* r96: الدالة الواحدة */ /* r93-٣ (ق١٠-٢٩-٠١): الحي يُقرأ من موضع الرمز — لا يُستبدل ما كتبه المستخدم */
// ═══ ز-١-ب: خطوة الخريطة (Leaflet/OSM خلفيةً) — الدبوس على المرشَّح الأفضل، المرشَّحون مرقَّمون، سحب الدبوس، Skip · لا شيء يُكتب إلى OSM · لا إحداثيات من جوجل
let plGeoConfirmed = false, plGeoResult = null, geoMap = null, geoPin = null, geoPick = null, geoCands = [], geoBanned = false;
let plPlusWas = '', plUrlWas = '', plAreaWas = ''; /* r87-3: ما كان في الخانتين عند فتح التحرير */
function cityCenterOf(cityId){ const c = allCities().find(function(x){ return x.id === cityId; }); if (c && typeof c.lat === 'number') return [c.lat, c.lng]; const withGeo = myCityListData ? Object.values(myCityListData.categories || {}).flatMap(function(e){ return (e && e.places) || []; }).filter(function(p){ return p.geo && typeof p.geo.lat === 'number'; }) : []; return withGeo.length ? [withGeo[0].geo.lat, withGeo[0].geo.lng] : null; } // ز-١-ج-٢: المركز من المعجم
/* ═══ r107-ب: الدبوس البعيد — أبعد من فجوة الجوار (٦٠ كم بعد نطاق المدينة) وليس موسومًا Outside: إمّا رمز قصير فُكّ حول بلدة خطأ وإمّا مكان مدينة أخرى. لا يُحفظ صامتًا (plFarAsk) ويُعرض ما سبق حفظه في ⚙ City › Far pins ═══ */
async function plFarOf(geo){ if (!geo || typeof geo.lat !== 'number') return null; try{ await cityGeoOf(cityListCityId); }catch(_){} const c = allCities().find(function(x){ return x.id === cityListCityId; }); if (!c || typeof c.lat !== 'number') return null; /* مركز المدينة الحقيقي وحده (مدني أو المعجم) — لا «مركز» مشتق من أول مكان مثبَّت */ const g = c; const rr = tkCityR(c); const d = plKm(g, geo); return (d - rr > TK_NEAR_KM) ? { km: Math.round(d), city: c.name || 'this city' } : null; }
async function plFarAsk(geo){ const f = await plFarOf(geo); if (!f) return 'ok'; try{ logTiming('FAR PIN · ' + cityListCityId + ' · ' + f.km + ' km from ' + f.city + ' — asked before saving'); }catch(_){} const v = await mpSheet({ title: 'That pin is ' + f.km + ' km from ' + f.city, text: 'A pin this far is usually a short Plus code read around the wrong town, or a place that belongs to another city. Nothing is saved yet.', ok: 'Go back and fix it', alt: 'It is right — save it as outside ' + f.city }); return v === 'alt' ? 'outside' : 'stop'; }
async function cityGeoOf(cityId){ // مركز ونصف قطر المطابقة: «مدني» ← المعجم بالدولة ← أماكن القائمة · نصف القطر: الجزيرة r · وإلا بحسب السكان (٦–٢٥ كم)
  let c = allCities().find(function(x){ return x.id === cityId; });
  if (c && typeof c.lat !== 'number' && c.country){ try{ const rows = await gazLoad(plCountryCode(c.country)); const row = (rows || []).find(function(r){ return String(r.id) === String(cityId); }); if (row){ c.lat = row.lat; c.lng = row.lng; if (row.r) c.r = row.r; c.p = row.p; if (currentUser && (userListData.customCities || []).indexOf(c) >= 0){ try{ await saveUserListGeneral(); }catch(_){} } } }catch(_){} } // المركز يُحفظ بمدني مرة (المدن المهاجَرة جاءت بلا مركز)
  const center = (c && typeof c.lat === 'number') ? [c.lat, c.lng] : cityCenterOf(cityId); if (!center) return null;
  const r = (c && c.r) ? c.r : Math.max(6, Math.min(25, 6 + 19 * Math.log10(Math.max((c && c.p) || 200000, 10000) / 10000) / 3));
  return { lat: center[0], lng: center[1], r: Math.round(r) };
}
// ═══ خ-٢: وحدة الخريطة الواحدة mpMap — عقد ثابت تستعمله الشاشات الثلاث؛ المزوّد إعداد من قائمة بيضاء (التبديل إلى مزوّد مدفوع = محوّل جديد وسطر إعداد، لا إعادة بناء) · لا شيء يُكتب إلى أي خريطة
const MAP_PROVIDER = 'protomaps';
const MAP_PROVIDERS = { protomaps: { style: 'https://places.mypickz.app/tiles/style/light.json', attribution: '© OpenStreetMap contributors · Protomaps', lib: { js: 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.js', css: 'https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.min.css' } } };
const mpMap = (function(){
  const cfg = MAP_PROVIDERS[MAP_PROVIDER]; let loading = null;
  function load(){ if (window.maplibregl) return Promise.resolve(); if (loading) return loading; loading = new Promise(function(res, rej){ setTimeout(function(){ rej(new Error('map lib timeout')); }, 10000); const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = cfg.lib.css; document.head.appendChild(css); const sc = document.createElement('script'); sc.src = cfg.lib.js; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }); return loading; }
  function popupHtml(p, o){ o = o || {}; const loc = (o.mine && typeof plLocateInList === 'function') ? plLocateInList(p) : null; /* خ-٤ · r75b (اللوحات ٤–٦ · قرار المالك): الفقاعة الموحَّدة — الاسم · الحي · شريحة الحالة · الفعل الأساسي بحسب الحالة (لا شيء للمثبَّت · Confirm للمقترَح · Pick the right one للمحتمل · Place on map لغير الموجود) · الثانوية: Open card · Google Maps · Edit · Move pin */
    const pre = o.inList ? "closeModalById('dashBackdrop'); " : ''; // داخل القائمة الفرعية: تُغلق أولًا
    const st = loc ? plPlaceStatus(p) : { kind: '' }; const at = loc ? "'" + attrStr(loc.catId) + "', " + loc.index : '';
    const chip = st.kind === 'pinned' ? '<span class="geo-st st-pinned">' + mpIcon('check', { size: 11 }) + 'Pinned</span>' : st.kind === 'suggested' ? '<span class="geo-st st-suggested">Suggested</span>' : st.kind === 'probable' ? '<span class="geo-st st-probable"><span class="n">' + (st.n || 1) + '</span>look-alike' + (st.n === 1 ? '' : 's') + '</span>' : st.kind === 'notFound' ? '<span class="geo-st st-notfound">No match yet</span>' : '';
    const lead = st.kind === 'suggested' ? 'One match in our data. Is this the right spot?' : st.kind === 'probable' ? ((st.n || 1) + (st.n === 1 ? ' look-alike carries' : ' look-alikes carry') + ' this name — pick the right one, or pin it from Google Maps.') : st.kind === 'notFound' ? 'No match in our data — pin it on the map yourself.' : (o.note && !loc ? o.note : '');
    const primary = !loc ? '' : st.kind === 'suggested' ? '<button type="button" class="act pri" onclick="' + pre + 'plPinAccept(' + at + ')">' + mpIcon('check', { size: 14 }) + 'Confirm</button><button type="button" class="act alt" onclick="' + pre + 'plPinMoveStart(' + at + ')">Not here → Move pin</button>'
      : st.kind === 'probable' ? '<button type="button" class="act pri" onclick="' + pre + 'plConfirmPin(' + at + ')">Pick the right one</button><button type="button" class="act alt" onclick="' + pre + 'plPinMoveStart(' + at + ')">None of them → Move pin</button>'
      : st.kind === 'notFound' ? '<button type="button" class="act pri" onclick="' + pre + 'tkPinFromGoogleOpen(\'' + attrStr(plSugKey(p)) + '\')">' + mpIcon('pin', { size: 14 }) + 'Pin from Google Maps</button><button type="button" class="act alt" onclick="' + pre + 'plPinMoveStart(' + at + ')">Pin on map</button>'
      : st.kind === 'pinned' ? '<button type="button" class="act alt" onclick="' + pre + 'plPinMoveStart(' + at + ')">' + mpIcon('move', { size: 12 }) + 'Move pin</button>' : ''; /* r75b-٢: Move pin بصف الفعل الأساسي (بإطار) فتبقى الفقاعة صفّين */
    const secondary = (loc ? '<button type="button" class="act" onclick="' + pre + 'plOpenCardAt(' + at + ')">Open card</button>' : '')
      + (function(){ const mh = mpMapsHref(p, cityListCityId); return mh ? '<a class="act" href="' + attrVal(mh) + '" target="_blank" rel="noopener" title="' + (p.url ? 'Open in Google Maps' : 'Search in Google Maps') + '">Google Maps ' + mpIcon('maps', { size: 12 }) + '</a>' : ''; })() /* غ-١: الفقاعة تكسب الرابط للمكان بلا رابط */
      + (loc ? '<button type="button" class="act" onclick="' + pre + 'openPlPlaceModal(' + at + ')">' + mpIcon('edit', { size: 12 }) + 'Edit</button>' : '')
      ;
    return '<div class="geo-pop"><b dir="auto">' + escapeHtml(p.name || 'Place') + '</b><div class="geo-pop-meta">' + (p.area ? '<span class="dim" dir="auto">' + mpIcon('pin', { size: 11 }) + escapeHtml(p.area) + (p.town ? ' · outside ' + escapeHtml(plCityName() || 'the city') : '') + '</span>' : '') + chip + '</div>' + (lead ? '<div class="geo-pop-lead">' + escapeHtml(lead) + '</div>' : '') + (primary ? '<div class="geo-pop-acts pri-row">' + primary + '</div>' : '') + '<div class="geo-pop-acts">' + secondary + '</div></div>';
  }
  async function create(el, o){ // o: { center:[lat,lng], zoom }
    await load(); const map = new maplibregl.Map({ container: el, style: cfg.style, center: [o.center[1], o.center[0]], zoom: o.zoom || 13, attributionControl: false }); map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-left'); map.addControl(new maplibregl.AttributionControl({ compact: true })); // الإسناد من مصدر الأسلوب (لا تكرار)
    let errOnce = false; if (map.on) map.on('error', function(ev){ const msg = (ev && ev.error && ev.error.message) || 'map error'; const where = (ev && ev.error && ev.error.url) ? String(ev.error.url).replace(/^https?:\/\/[^/]+/, '') : (ev && ev.tile ? 'tile' : (ev && ev.sourceId ? ev.sourceId : '')); mpSwallow(ev && ev.error || new Error(msg), 'map'); if (!errOnce && !/AbortError|aborted/i.test(msg)){ errOnce = true; showToast('Map: ' + msg.slice(0, 60) + (where ? ' · ' + where.slice(0, 70) : '')); } }); // خ-٢: لا خريطة صمّاء — الخطأ يظهر مع موضعه
    const h = { map: map, markers: [],
      setView: function(latlng, zoom){ map.jumpTo({ center: [latlng[1], latlng[0]], zoom: zoom || map.getZoom() }); },
      fitBounds: function(points){ if (!points.length) return; const b = new maplibregl.LngLatBounds(); points.forEach(function(q){ b.extend([q[1], q[0]]); }); map.fitBounds(b, { padding: 40, maxZoom: 16, duration: 0 }); },
      marker: function(latlng, opt){ opt = opt || {}; let elm = null;
        if (opt.label !== undefined && opt.label !== '' && !opt.suggested){ elm = document.createElement('div'); elm.className = 'geo-num'; elm.innerHTML = '<b>' + escapeHtml(String(opt.label)) + '</b>'; }
        else if (opt.pin){ elm = plPinEl(opt.pin); } /* خ-٥ · r120 (ق١١-٢٤-٢٣): المؤكَّد بدرجة تصنيفه الفرعي من لون قسمه، ونقطته — بلا أيقونات (قرار سابق باقٍ) */
        else if (opt.suggested){ elm = document.createElement('div'); elm.className = 'geo-pin ' + (opt.prev ? 'geo-pin-prev' : (opt.probable ? 'geo-pin-prob' : 'geo-pin-sugg')); elm.innerHTML = '<svg viewBox="0 0 24 34" width="22" height="31" aria-hidden="true"><path d="M12 1C6 1 1.5 5.6 1.5 11.5c0 7.6 8.6 18.6 9.9 20.2a.8.8 0 0 0 1.2 0c1.3-1.6 9.9-12.6 9.9-20.2C22.5 5.6 18 1 12 1z"/><circle cx="12" cy="11.5" r="3.6"/></svg>' + (opt.probable && opt.count > 1 ? '<span class="geo-pin-n">' + opt.count + '</span>' : ''); } // مقترح: رمادي بإطار زعفراني · محتمل: رمادي أفتح + شارة رقم
        const m = elm ? new maplibregl.Marker({ element: elm, draggable: !!opt.draggable, anchor: (opt.suggested || opt.pin) ? 'bottom' : 'center' }) : new maplibregl.Marker({ draggable: !!opt.draggable, color: opt.color || '#c9963a' }); m.setLngLat([latlng[1], latlng[0]]).addTo(map); if (opt.popup) m.setPopup(new maplibregl.Popup({ offset: 18, maxWidth: '330px' }).setHTML(opt.popup)); /* r75b-٢ (ملاحظة المالك): أعرض وأقصر */ if (opt.onClick) m.getElement().addEventListener('click', function(ev){ ev.stopPropagation(); opt.onClick(); }); if (opt.onDrag) m.on('dragend', function(){ const ll = m.getLngLat(); opt.onDrag({ lat: ll.lat, lng: ll.lng }); }); h.markers.push(m);
        return { setLatLng: function(ll){ m.setLngLat([ll[1], ll[0]]); }, getLatLng: function(){ const ll = m.getLngLat(); return { lat: ll.lat, lng: ll.lng }; }, openPopup: function(){ try{ if (!m.getPopup().isOpen()) m.togglePopup(); }catch(_){} }, remove: function(){ m.remove(); } }; },
      resize: function(){ try{ map.resize(); }catch(_){} },
      featuresAt: function(latlng){ // خ-٤: أقرب مكان وشارع تحت الدبوس من البلاطات المرسومة (طبقتا pois وroads بأسلوب Protomaps) — بلا نداء
        try{ const pt = map.project([latlng[1], latlng[0]]); const box = [[pt.x - 24, pt.y - 24], [pt.x + 24, pt.y + 24]]; const feats = map.queryRenderedFeatures(box) || []; let poi = '', road = '';
          for (const f of feats){ const lid = String((f.layer && f.layer.id) || ''); const nm = (f.properties && (f.properties.name || f.properties['name:en'])) || ''; if (!nm) continue; if (!poi && /pois|places/.test(lid) && !/places_(country|region|locality|subplace)/.test(lid)) poi = nm; if (!road && /roads/.test(lid)) road = nm; if (poi && road) break; }
          return { poi: poi, road: road }; }catch(_){ return { poi: '', road: '' }; } },
      remove: function(){ try{ map.remove(); }catch(_){} } };
    return h;
  }
  return { create: create, load: load, popupHtml: popupHtml, provider: MAP_PROVIDER };
})();
let ctxMap = null; const ctxPins = {};
async function openContextMap(places, title, focusId){ // ز-١-ب: خريطة السياق — كقائمة جوجل المحفوظة: ما له إحداثيات فقط، سياق واحد
  const bd = document.getElementById('mapBackdrop'); if (!bd) return; const withGeo = (places || []).filter(function(p){ return p && p.geo && typeof p.geo.lat === 'number'; });
  document.getElementById('mapTitle').textContent = title || 'Map'; document.getElementById('mapCount').textContent = withGeo.length + ' of ' + (places || []).length + ' places have a pin';
  bd.classList.add('show'); if (!withGeo.length){ document.getElementById('mapCount').textContent = 'No pinned places yet — confirm places on the map when you add them.'; }
  const el = document.getElementById('ctxMap'); if (ctxMap){ ctxMap.remove(); ctxMap = null; }
  const focus = focusId ? withGeo.find(function(p){ return (p.id || p.url) === focusId; }) : null;
  const __g = await cityGeoOf(cityListCityId); const center = focus ? [focus.geo.lat, focus.geo.lng] : (withGeo.length ? [withGeo[0].geo.lat, withGeo[0].geo.lng] : (__g ? [__g.lat, __g.lng] : [24.7136, 46.6753]));
  try{ ctxMap = await mpMap.create(el, { center: center, zoom: focus ? 16 : 13 }); }catch(e){ document.getElementById('mapCount').textContent = 'Map could not load'; return; } // خ-٢: خرائطنا
  withGeo.forEach(function(p){ const m = ctxMap.marker([p.geo.lat, p.geo.lng], { popup: mpMap.popupHtml(p, { mine: !!(myCityListData && plLocateInList(p)) }) }); if (focus && p === focus) setTimeout(function(){ m.openPopup(); }, 120); });
  if (!focus && withGeo.length > 1) ctxMap.fitBounds(withGeo.map(function(p){ return [p.geo.lat, p.geo.lng]; }));
  setTimeout(function(){ ctxMap.resize(); }, 60);
}
let plNearby = null; // r79 (ج · القرار ٧): { lat, lng, range } — موقع اللحظة فقط، لا يُخزَّن ولا يُرسل
let plNearbyLastErr = ''; // r79-٢: آخر نتيجة لطلب الموقع (للتشخيص في Diag فقط — لا موقع)
function plNearbyOpen(){ if (plNearby){ plNearby = null; renderPlacesMine(); return; } if (!navigator.geolocation){ plNearbyLastErr = 'unsupported'; showToast('Location is not available on this device'); return; } showToast('Finding where you are…');
  const got = function(pos){ plNearbyLastErr = 'ok'; plNearby = { lat: pos.coords.latitude, lng: pos.coords.longitude, range: 3 }; plView = 'list'; plPinMove = null; try{ mpTripCount('nearby', 1); }catch(_){} renderPlacesMine(); };
  const fail = function(err){ const code = err && err.code; plNearbyLastErr = code === 1 ? 'denied' : code === 3 ? 'timeout' : 'unavailable';
    showToast(code === 1 ? 'Location is off for this site — allow it in the browser and in the phone\u2019s Location Services' : code === 3 ? 'Still looking… could not fix your location in time — try near a window' : 'Could not determine where you are right now'); };
  /* r79-٢: محاولتان — دقة عالية بمهلة قصيرة، فإن تأخرت أو تعذّرت (لا إن رُفضت) تُعاد بدقة عادية ومهلة أطول؛ الرسائل الثلاث مفرَّقة */
  navigator.geolocation.getCurrentPosition(got, function(err){ if (err && err.code === 1){ fail(err); return; } navigator.geolocation.getCurrentPosition(got, fail, { enableHighAccuracy: false, timeout: 20000, maximumAge: 300000 }); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); }
function plNearbyClose(){ plNearby = null; renderPlacesMine(); }
function plNearbyRange(r){ if (!plNearby) return; plNearby.range = r; renderPlacesMine(); }
function plNearbyCard(catId, index){ plNearby = null; /* كزر ← Places: الموقع يُمسح */ plOpenCardAt(catId, index); }
function plNearbyTodayMark(catId, placeId){ const today = tripTodayYmd(); for (const t of (userTrips || [])){ if (t.status !== 'approved' || !tripHasPlan(t)) continue; for (const d of t.plan.days){ if (d.date !== today) continue; for (const p of TRIP_PERIODS){ for (const e of (d.periods[p] || [])){ const hit = [e].concat(e.alts || []).find(function(x){ return x.ref && x.ref.sourceType === 'mylist' && x.ref.subcatId === catId && x.ref.placeId === placeId; }); if (hit) return 'today · Day ' + d.n + ' · ' + TRIP_PERIOD_LABEL[p]; } } } } return ''; } // علامة «في مسار اليوم»
function plNearbyHtml(){ const me = plNearby; const rows = []; Object.keys(myCityListData.categories || {}).forEach(function(k){ (((myCityListData.categories[k] || {}).places) || []).forEach(function(p, i){ if (!p || !(p.name || p.url) || !plSearchHit(p)) return; const g = (p.geo && typeof p.geo.lat === 'number') ? p.geo : null; rows.push({ p: p, catId: k, index: i, km: g ? tripKm(me, g) : null }); }); });
  rows.sort(function(a, b){ if (a.km === null && b.km === null) return 0; if (a.km === null) return 1; if (b.km === null) return -1; return a.km - b.km; });
  const inRange = rows.filter(function(r){ return r.km === null || me.range === 99 || r.km <= me.range; }); const pinned = rows.filter(function(r){ return r.km !== null; }).length;
  let h = '<div class="headrow near-head"><button type="button" class="backchip" onclick="plNearbyClose()">← Places</button><span class="csel label grow"><b>Nearby</b></span></div>';
  h += '<div class="chiprow near-chips"><button type="button" class="chip' + (me.range === 1 ? ' on' : '') + '" onclick="plNearbyRange(1)">≤ 1 km</button><button type="button" class="chip' + (me.range === 3 ? ' on' : '') + '" onclick="plNearbyRange(3)">≤ 3 km</button><button type="button" class="chip' + (me.range === 99 ? ' on' : '') + '" onclick="plNearbyRange(99)">Any</button></div>'; /* r121 (ب-٢ · ق١٢-٠١-٠٢): شريحة «Open now» حُذفت — ساعات العمل لا تُخزَّن */
  h += '<div class="ctx near-ctx">' + inRange.filter(function(r){ return r.km !== null; }).length + ' of ' + pinned + ' pinned places within range · straight-line distance from our pins · your location is not stored</div>';
  if (!inRange.length) h += '<div class="mp-empty mini">Nothing here yet — add places with pins to this city.</div>';
  inRange.forEach(function(r){ const p = r.p; const app = tripNavApp(); const mode = (r.km !== null && r.km * TRIP_RHYTHM.detour.walk <= TRIP_RHYTHM.walkKm) ? 'walk' : 'transit'; const nav = r.km !== null ? tripNavUrl(app, me, p.geo, mode) : null; const mark = plNearbyTodayMark(r.catId, p.id);
    const acts = [ nav ? { icon: 'navigate', label: 'Go', href: nav, title: 'Navigate with ' + tripNavAppLabel() } : { icon: 'navigate', label: 'Go', disabled: true, title: 'No pin yet' }, mpMapsTile(p, cityListCityId) /* غ-١ */, { icon: 'open', label: 'Open card', on: 'plNearbyCard(\'' + attrStr(r.catId) + '\', ' + r.index + ')', title: 'Open this place in your list' } /* r121 (ب-٢): من Nearby إلى بطاقة المكان في القائمة */ ];
    const status = r.km !== null ? '<span class="pc-chip">' + tripKmLabel(r.km) + '</span>' : '<span class="pc-chip warn">no pin</span>';
    h += placeCardHtml(p, 'nearby', { actions: acts, status: status, extraLines: (mark ? '<div class="pc-today">📅 ' + escapeHtml(mark) + '</div>' : '') + '<div class="pc-area">' + escapeHtml(catPathOf(r.catId)) + '</div>', open: !!mark }); });
  return h; }
let plView = 'list'; // r77: مبدّل الخريطة بالرحلة صار تبويبًا بعرض الرحلة (tripPickTab)
const inlineMaps = {};
const plSuggestDiagByCity = {}; /* r74m-٣ (ملاحظة المالك): سجل تشخيص لكل مدينة — النافذة لا تعرض إلا أرقام المدينة المفتوحة */
function plDiagNew(city){ return { err: [], index: '', slowest: 0, batches: 0, sent: '', city: city, asked: 0, known: 0, cachedBefore: 0, dropped: [], visits: 0, cachedVisit: 0, askedAt: 0 }; }
function plDiagOf(city){ const c = city || cityListCityId; return plSuggestDiagByCity[c] || (plSuggestDiagByCity[c] = plDiagNew(c)); }
let plSuggestDiag = plDiagNew(''); // خ-٢: تشخيص آخر بحث — r74m: لا يُصفَّر بإعادة الرسم (يُصفَّر عند سؤال العامل فقط) ويُقرأ من نافذة «ⓘ Diag» بنسخة الاختبار
const plSuggestCache = {}; // خ-٢ (قرار المالك): اقتراحات المواضع لأماكني بلا دبوس — بالجلسة، لا تُحفظ إلا بتأكيد صاحبها · r74m: المفتاح المدينة + المكان (كان المكان وحده فورث مكانٌ اقتراحَ مدينة أخرى)
/* r120 (ق١١-٢٤-١٨ ٣): plPlaceKey واحدة في 57-citylist.js (المعرّف ثم الرابط ثم فراغ) — نسخة كانت هنا (… ثم الاسم) مغلوبة منذ وُجدتا معًا فحُذفت؛ قيس: فتح المدينة يملأ المعرّف لكل مكان قديم، فلا مكان بلغه الفرق */
function plSugKey(p){ return cityListCityId + '|' + plPlaceKey(p); } // r74m
function plKm(a, b){ const R = 6371, t = function(x){ return x * Math.PI / 180; }; const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng); const q = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2); return 2 * R * Math.asin(Math.sqrt(q)); } // r74m: حارس المسافة بالعميل
let plMapKeyOpen = false; // r74m (قرار المالك): مفتاح الألوان مطوي افتراضيًّا خلف «Key ⌄» — الحالة بالجلسة
function plMapKeyToggle(){ plMapKeyOpen = !plMapKeyOpen; renderPlacesMine(); }
function plResolveCount(r){ /* r76 (دراسة التوافق — قياس قبل أي تعديل على قراءة الرابط): من أين جاء اسم المكان — path (مسار الرابط) · query · html (صفحة جوجل) · none — عدّاد دائم على الجهاز يظهر بـDiag */
  try{ const k = 'mp_resolve_via'; const c = JSON.parse(localStorage.getItem(k) || '{}'); const via = (r && r.via) ? String(r.via) : (r ? (r.name ? 'legacy' : 'none') : 'error'); c[via] = (c[via] || 0) + 1; c.total = (c.total || 0) + 1; localStorage.setItem(k, JSON.stringify(c)); }catch(_){}
}
function plResolveLine(){ try{ const c = JSON.parse(localStorage.getItem('mp_resolve_via') || '{}'); if (!c.total) return 'Link reads on this device: none yet'; return 'Link reads on this device: ' + c.total + ' · name from path ' + (c.path || 0) + ' · query ' + (c.query || 0) + ' · page ' + (c.html || 0) + ' · none ' + (c.none || 0) + (c.legacy ? ' · worker without via ' + c.legacy : '') + (c.error ? ' · errors ' + c.error : ''); }catch(_){ return 'Link reads: n/a'; } }
function plDiagText(){ const d = plDiagOf(cityListCityId); const lines = [(typeof tkImportLine === 'function' ? tkImportLine() : ''), plTownLine(), (typeof tkSortLine === 'function' ? tkSortLine() : ''), (typeof tkAreasLine === 'function' ? tkAreasLine() : ''), (typeof tkAreaChainLine === 'function' ? tkAreaChainLine() : ''), /* r96 */ (typeof tkAutoCatLine === 'function' ? tkAutoCatLine() : ''), 'City: ' + plCityName() + ' (' + cityListCityId + ') · opened ' + (d.visits || 0) + '× this session', 'This visit: ' + (d.cachedVisit ? 'no worker query — ' + d.cachedVisit + ' places served from this city\'s session cache' : (d.askedAt ? 'asked the worker' : '—')), 'Last worker query for this city: ' + (d.askedAt ? new Date(d.askedAt).toISOString().slice(11, 19) + ' UTC' : 'none'), 'Sent: ' + (d.sent || '—'), 'Index: ' + (d.index || '—'), 'Asked worker: ' + (d.asked || 0) + ' · batches ' + (d.batches || 0) + ' · slowest ' + ((d.slowest || 0) / 1000).toFixed(1) + 's', 'From session cache at that query: ' + (d.cachedBefore || 0) + ' · from pinned-before identity: ' + (d.known || 0), 'Dropped by distance (> 1.5 × radius): ' + (d.dropped || []).length].concat((d.dropped || []).map(function(x){ return '  ✗ ' + x.name + ' ← cached for ' + x.city + ' · ' + x.km + ' km away'; })); if (d.err && d.err.length) lines.push('ERR: ' + d.err.join(', ')); lines.push(plResolveLine(), mpTripCountersLine() + (plNearbyLastErr ? ' · nearby: ' + plNearbyLastErr : '')); lines.push('Build: ' + (window.__mpBuild || '')); return lines.join('\n'); } // r74m: التشخيص نصًّا قابلًا للنسخ
const PIN_SUB = {"coffee": "cafes_sweets", "cafe": "cafes_sweets", "tea": "cafes_sweets", "brunch": "cafes_sweets", "bakery": "cafes_sweets", "dessert": "cafes_sweets|1", "icecream": "cafes_sweets|1", "burger": "restaurants_dish", "pizza": "restaurants_dish", "sandwich": "restaurants_dish", "shawarma": "restaurants_dish", "falafel": "restaurants_dish", "fries": "restaurants_dish|1", "manaqish": "restaurants_dish|1", "chicken": "restaurants_dish|1", "grill": "restaurants_dish|1", "steak": "restaurants_dish|1", "seafood": "restaurants_dish|2", "sushi": "restaurants_dish|2", "fast_food": "restaurants_dish|2", "food_hall": "restaurants_dish|2", "saudi": "restaurants_cuisine", "lebanese": "restaurants_cuisine", "turkish": "restaurants_cuisine", "egyptian": "restaurants_cuisine", "italian": "restaurants_cuisine", "french": "restaurants_cuisine|1", "spanish": "restaurants_cuisine|1", "greek": "restaurants_cuisine|1", "indian": "restaurants_cuisine|1", "chinese": "restaurants_cuisine|1", "japanese": "restaurants_cuisine|2", "korean": "restaurants_cuisine|2", "thai": "restaurants_cuisine|2", "asian": "restaurants_cuisine|2", "mexican": "restaurants_cuisine|2", "american": "restaurants_cuisine|3", "other_cuisine": "restaurants_cuisine|3", "malls": "shopping_store", "department": "shopping_store", "shopping_streets": "shopping_store", "local_markets": "shopping_store", "outlet": "shopping_store", "fashion": "shopping_product", "shoes_bags": "shopping_product", "perfumes": "shopping_product", "jewelry": "shopping_product", "parks": "parks_gardens", "gardens": "parks_gardens", "squares": "squares_streets", "famous_streets": "squares_streets", "pedestrian": "squares_streets", "promenades": "squares_streets", "corniche": "corniche_marinas", "marina": "corniche_marinas", "harbours": "corniche_marinas", "viewpoint": "tower_bridge_views", "tower_views": "tower_bridge_views", "bridge_views": "tower_bridge_views", "mountains": "nature", "lakes": "nature", "waterfalls": "nature", "caves": "nature", "villages": "villages_towns", "beaches": "beaches", "landmarks": "landmarks", "palaces": "landmarks", "museums": "landmarks", "stadium_tours": "tours_venues", "factory_tours": "tours_venues", "boat_tours": "tours_venues", "day_outings": "tours_venues", "safari": "tours_venues", "other_activities": "tours_venues|1", "amusement": "theme_parks", "water_parks": "theme_parks", "game_zones": "theme_parks", "kids": "theme_parks", "zoo": "zoos_aquariums", "aquarium": "zoos_aquariums", "hotels": "stay", "apartments": "stay", "resorts": "stay", "airports": "transportation", "train_stations": "transportation", "bus_stations": "transportation", "ferry": "transportation", "parking": "transportation", "others": "others"}; /* r120 (ق١١-٢٤-٢٣ · الخيار ٢-هـ): التصنيف الفرعي ← قسمه | رقم نقطته (بلا رقم = بيضاء · 1 داكنة · 2 صفراء · 3 سماوية). لون كل تصنيف (--pin-<id>) ولون كل قسم (--pinsec-<id>) في كتلة الهوية: درجة من لون القسم، خمس درجات على الأكثر، وما زاد يكرّرها بنقطة. تُولَّد بسكربت القياس r120-measure/mapkey/ */
const PIN_SECS = {}; Object.keys(PIN_SUB).forEach(function(k){ PIN_SECS[PIN_SUB[k].split('|')[0]] = 1; });
function plPinSecColor(sec){ return 'var(--pinsec-' + (PIN_SECS[sec] ? sec : 'others') + ')'; }
let plMapSec = '', plMapSub = ''; /* مصفّيا الخريطة من المفتاح: قسم، ثم تصنيف فرعي داخله */
function plPinInfo(p){ /* لون الدبوس: درجة التصنيف الفرعي من لون قسمه ونقطته — تصنيف ليس في الجدول (مضاف بالقالب) يأخذ لون قسمه، وما لا قسم له رمادي Others */ const loc = plLocateInList(p); if (!loc) return null; const cat = plCatsAll().find(function(c){ return c.id === loc.catId; }); const t = String(PIN_SUB[loc.catId] || '').split('|'); const sec = t[0] || (cat && cat.sectionId) || 'others'; const d = DATA.find(function(x){ return (x.id || x.title) === sec; }); return { sec: sec, sub: loc.catId, color: PIN_SUB[loc.catId] ? 'var(--pin-' + loc.catId + ')' : plPinSecColor(sec), dot: t[1] ? 'var(--pind-' + t[1] + ')' : '', secName: d ? sectionDisplay(d).name : 'Others', subName: cat ? cat.name : (((d && d.items) || []).find(function(x){ return x.id === loc.catId; }) || { name: loc.catId }).name }; }
function plMapSecPick(sec){ plMapSec = plMapSec === sec ? '' : sec; plMapSub = ''; renderPlacesMine(); }
function plMapSubPick(sub){ plMapSub = plMapSub === sub ? '' : sub; renderPlacesMine(); }
function plPinEl(pin){ /* عنصر الدبوس المؤكَّد: جسمه بدرجة تصنيفه الفرعي ونقطته بلونها (بيضاء إن لم تُذكر) */ const elm = document.createElement('div'); elm.className = 'geo-pin geo-pin-fam'; elm.innerHTML = '<svg viewBox="0 0 24 34" width="22" height="31" aria-hidden="true"><path style="fill:' + escapeHtml(pin.color) + ';" d="M12 1C6 1 1.5 5.6 1.5 11.5c0 7.6 8.6 18.6 9.9 20.2a.8.8 0 0 0 1.2 0c1.3-1.6 9.9-12.6 9.9-20.2C22.5 5.6 18 1 12 1z"/><circle cx="12" cy="11.5" r="4.4"' + (pin.dot ? ' style="fill:' + escapeHtml(pin.dot) + '; stroke:var(--pind-1); stroke-width:.8;"' : '') + '/></svg>'; return elm; }
function plPinDot(color, dot){ return '<span class="pinkey-dot" style="background:' + escapeHtml(color) + ';">' + (dot ? '<i style="background:' + escapeHtml(dot) + ';"></i>' : '') + '</span>'; }
let plSuggestRun = null, plSuggestGen = 0, plSuggestRunCity = ''; /* ر٧٣-أب (١): تغيير المدينة يلغي البحث الجاري فورًا (كان ينتظره فتبدو الشاشة معلّقة)؛ المدينة نفسها تنتظر */
async function plSuggestFor(places){ if (plSuggestRun && plSuggestRunCity === cityListCityId) return plSuggestRun; /* المدينة نفسها: مشاركة البحث الجاري لا إلغاؤه (الخريطة تُرسم مرتين عند الفتح) */ const gen = ++plSuggestGen; plSuggestRunCity = cityListCityId; plSuggestRun = plSuggestRunOnce(places, gen); try{ return await plSuggestRun; } finally { if (plSuggestGen === gen) plSuggestRun = null; } }
function plSuggestProgress(txt){ const line = document.getElementById('plMapLine'); if (line) line.textContent = txt; }
async function plSuggestRunOnce(places, gen){ // يقين المطابق (أو سجل الهوية) فقط؛ غير ذلك → null (لا تخمين) · التشخيص يتراكم · يتوقف إن تغيّرت المدينة (gen)
  const alive = function(){ if (gen !== plSuggestGen){ plSuggestProgress('Cancelled — city changed'); return false; } return true; };
  const g = await cityGeoOf(cityListCityId); const noGeo = (places || []).filter(function(p){ return p && (p.name || p.url) && !(p.geo && typeof p.geo.lat === 'number'); }); const todo = noGeo.filter(function(p){ return !(plSugKey(p) in plSuggestCache); });
  if (!alive()) return [];
  { const dv = plDiagOf(cityListCityId); dv.visits = (dv.visits || 0) + 1; dv.cachedVisit = todo.length ? 0 : noGeo.length; }
  if (!todo.length){ plSuggestDiag = plDiagOf(cityListCityId); return noGeo.map(function(p){ return { p: p, s: plSuggestCache[plSugKey(p)] || null }; }); } /* r74m: كل شيء بالذاكرة — لا سؤال ولا تصفير */
  { const prev = plDiagOf(cityListCityId); plSuggestDiag = plSuggestDiagByCity[cityListCityId] = Object.assign(plDiagNew(cityListCityId), { index: prev.index || '', visits: prev.visits, cachedBefore: noGeo.length - todo.length, askedAt: Date.now(), sent: (g ? mpData.geo.ccOf(cityListCityId) + ' ' + (+g.lat).toFixed(3) + ',' + (+g.lng).toFixed(3) + ' r' + g.r : 'no centre') }); } /* ما يُرسل فعلًا للعامل (تشخيص) — سجل هذه المدينة */
  if (!g){ plSuggestDiag.err.push('no city centre'); }
  const rest = []; plSuggestProgress('Checking pinned-before places… ' + todo.length); const idKeys = todo.map(function(p){ return mpData.identity.keyOf(cityListCityId, p.name); }); const knownMap = await mpData.identity.getMany(idKeys); if (!alive()) return [];
  todo.forEach(function(p, k){ const known = knownMap[idKeys[k]]; if (known && typeof known.lat === 'number') plSuggestCache[plSugKey(p)] = { lat: known.lat, lng: known.lng, openId: known.openId || null, source: known.source === 'user_pin' ? 'user_pin' : 'overture', known: true, city: cityListCityId }; else rest.push(p); }); plSuggestDiag.known = todo.length - rest.length; plSuggestDiag.asked = rest.length;
  const chunks = []; for (let i = 0; i < rest.length; i += 40) chunks.push(rest.slice(i, i + 40)); const nb = chunks.length; let done = 0;
  const runChunk = async function(chunk){ const __t0 = Date.now(); try{ const r = await mpData.geo.matchBatch(cityListCityId, chunk.map(function(p){ return { name: p.name || '', addr: p.addr || p.area || '' }; }), g); if (!alive()) return; if (r && r.index) plSuggestDiag.index = r.index; if (r && r.noData) plSuggestDiag.err.push('noData'); (r && r.results || []).forEach(function(res, k){ const p = chunk[k]; if (!p) return; plSuggestCache[plSugKey(p)] = tkJudgeStore(tkJudge(p, res, tkFileLocOf(p))); }); /* r86: الحكم الواحد (r85) — موقع الملف (url2 للمترقّي) يرجّح ويمنح «قوي» · auto كما كان · لا دبوس يُكتب */ }catch(e){ plSuggestDiag.err.push(/abort/i.test(String(e)) ? 'timeout' : String((e && e.message) || e).slice(0, 24)); } plSuggestDiag.batches++; plSuggestDiag.slowest = Math.max(plSuggestDiag.slowest, Date.now() - __t0); done++; if (alive()) plSuggestProgress('Finding suggestions… ' + done + '/' + nb); };
  for (let i = 0; i < chunks.length; i += 2){ if (!alive()) return []; await Promise.all(chunks.slice(i, i + 2).map(runChunk)); } /* دفعتان بالتوازي */
  if (!alive()) return [];
  return noGeo.map(function(p){ return { p: p, s: plSuggestCache[plSugKey(p)] || null }; });
}
let plPinLists = { probable: [], notFound: [] };
let plMapFocus = null; // خ-٤ (قرار المالك): بعد تأكيد دبوس من عرض الخريطة تعود الخريطة إلى موضعه (لا ضمّ كل الدبابيس)
function plOpenPinList(kind){ // نافذة فرعية بأسماء المحتملة/غير الموجودة، لكل اسم زر التأكيد على الخريطة (قرار المالك: لا ازدحام بالسطر)
  const list = plPinLists[kind] || []; const body = document.getElementById('dashBody'); const bd = document.getElementById('dashBackdrop'); if (!body || !bd) return; bd.classList.add('show'); dashSet(kind === 'notFound' ? '🔍 Not found' : '❓ Probable', null); /* ب-٢-٢-أ: القشرة */
  body.innerHTML = '<div class="ctx" style="text-align:center;"><b>' + (kind === 'notFound' ? 'Not found in our data' : 'Probable — needs your confirmation') + '</b> · ' + list.length + '</div>' + (list.length ? list.map(function(p){ const sg = plSuggestCache[plSugKey(p)]; return '<div class="row rowblock pin-row">' + mpMap.popupHtml(p, { mine: true, confirm: true, inList: true, note: kind === 'notFound' ? 'Not found in our data — place the pin yourself' : (sg && sg.probable ? (sg.n === 1 ? '1 look-alike — name differs slightly' : sg.n + ' look-alikes') : 'Probable') }) + '</div>'; }).join('') : '<div class="mp-empty mini">Nothing here.</div>'); // قرار المالك: الصف = نافذة الدبوس نفسها
}
function plOpenCardAt(catId, index){ plPinMove = null; // خ-٤ · r75b: من نافذة الدبوس إلى بطاقة المكان بموضعها (القسم يُفتح والبطاقة تُوسَّع وتُمرَّر إليها)
  try{ closeModalById('mapBackdrop'); }catch(_){} const cat = plCatsAll().find(function(c){ return c.id === catId; }); if (cat) plSecCollapsed[cat.sectionId] = false; plView = 'list'; const p = ((myCityListData.categories || {})[catId] || { places: [] }).places[index]; const key = p ? ('mine:' + (p.id || hashUrl(p.url || '') || p.name)) : '';
  /* r116-ك (ملاحظة المالك ١١ نوفمبر ١٦:٣٦): الزر كان يفتح القسم الرئيسي وحده — والفرعي المطوي (افتراضًا منذ r89) لا يرسم بطاقاته، فلا بطاقة يُنتقل إليها. الآن: الفرعي يُفتح، وما يخفي المكان من تصفية أو بحث أو بلدة يُرفع، والبطاقة تُميَّز. ما يُظهره أصلًا يبقى */
  plGroupClosed[catId] = false;
  if (cat && plFilterMain && plFilterMain !== cat.sectionId){ plFilterMain = ''; plFilterSub = ''; } else if (plFilterSub && plFilterSub !== catId) plFilterSub = '';
  if (p && plTownSel && !plTownHit(p)) plTownSel = '';
  if (p && plSearchQ && !plSearchHit(p)){ plSearchQ = ''; const si = document.getElementById('plSearch'); if (si) si.value = ''; const sx = document.getElementById('plSearchX'); if (sx) sx.style.display = 'none'; }
  if (key){ plCardOpen[key] = true; plActiveKey = key; } renderPlacesMine();
  setTimeout(function(){ const el = key ? document.querySelector('.pcard[data-key="' + cssVal(key) + '"]') : null; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60);
}
function plLocateInList(p){ const cats = (myCityListData && myCityListData.categories) || {}; for (const k in cats){ const arr = (cats[k] && cats[k].places) || []; const i = arr.indexOf(p); if (i >= 0) return { catId: k, index: i }; } return null; }
async function plConfirmPin(catId, index){ // من البطاقة أو من الدبوس المقترح: خطوة الخريطة بالاقتراح جاهزًا → ✓ يحفظ الإحداثيات وحدها
  if (mpBusy['place-save']){ showToast('One moment — still working on the previous place'); return; } /* r120 (ب-١٣ · ق١١-١٧-١٥ — المراجعة ٢٧): بعد ✓ تُغلق الخريطة قبل أن يُكتب المكان؛ ضغطة على مكان ثانٍ في هذه اللحظة كانت تبدّل plEdit والنموذج تحت الحفظ الجاري فيسقط تأكيد الأول بصمت */
  const p = (((myCityListData || {}).categories || {})[catId] || { places: [] }).places[index]; if (!p) return;
  plEditSet(catId, index); plModalCat = catId;
  const __pst = plPasted; plFillModal(false); document.getElementById('plPlaceBackdrop').classList.remove('show'); plPasted = __pst; /* r120 (ق١١-١٧-١٤ — ملاحظة المالك ١٤ نوفمبر · قيس ١٧ نوفمبر): الحفظ يقرأ نموذج التحرير كله — فيُملأ كله من هذا المكان بالدالة التي تملؤه لنافذة التحرير، والنافذة لا تُعرض. كان يُملأ الاسم والرابط والحي وحدها، فيأخذ المكان ملاحظة واختيارات ووسوم (Top place · Fine dining · Outside the city) آخر مكان فُتح للتحرير، وتُمحى ملاحظته هو */
  if (!(mpLenOk('plName', MP_LIMITS.name) & mpLenOk('plArea', MP_LIMITS.area) & mpLenOk('plNote', MP_LIMITS.note) & mpLinesOk('plPicks', MP_LIMITS.picks, MP_LIMITS.pick))){ plEdit = null; showToast('This place has text over the length limit — open Edit, shorten it, then pin it'); return; } /* المراجعة ٢٧ (R2): نصّ المكان نفسه فوق حدّ النموذج — الحفظ يرفضه ورسالته في نافذة غير معروضة؛ فيُقال هنا */
  plResolvedAddr = p.area || ''; plGeoConfirmed = false; plGeoResult = null; plUrlWas = null; /* هذا الباب يفتح خطوة الخريطة دائمًا — مقارنة «الرابط لم يتغيّر» لنافذة التحرير (r87-3) لا تسري عليه */
  await savePlPlace(); // يفتح خطوة الخريطة أولًا (التأكيد دائمًا)
}
/* r75b (اللوحة ٧ · قرار المالك ١٢ أكتوبر): وضع الدبوس الثابت — الخريطة تتحرك تحت دبوس بمنتصفها؛ Save يقرأ مركز الخريطة ويكتبه موضعًا للمكان · يخدم Move pin (المثبَّت) وPlace on map (غير الموجود) و«Not here» / «None of them» · Remove pin رابطًا صغيرًا لمكان مثبَّت فقط بورقة تأكيد */
let plPinMove = null; // { catId, index }
const PL_PIN_MIN_ZOOM = 15; /* r86-11 */
function plPinMovePlace(){ if (!plPinMove || !myCityListData) return null; return (((myCityListData.categories || {})[plPinMove.catId] || { places: [] }).places || [])[plPinMove.index] || null; }
function plPinMoveStart(catId, index){ const p = (((myCityListData || {}).categories || {})[catId] || { places: [] }).places[index]; if (!p) return; const sg = plSuggestCache[plSugKey(p)]; plPinMove = { catId: catId, index: index }; if (p.geo && typeof p.geo.lat === 'number') plMapFocus = { lat: p.geo.lat, lng: p.geo.lng }; else if (sg && typeof sg.lat === 'number') plMapFocus = { lat: sg.lat, lng: sg.lng }; else if (typeof tkFileLocOf === 'function' && tkFileLocOf(p)) plMapFocus = tkFileLocOf(p); else plMapFocus = null; plView = 'map'; renderPlacesMine(); } /* r86-11: أفضل تخمين — المرشّح · وإلا خلية الرابط · وإلا المدينة */
function plPinMoveCancel(){ const p = plPinMovePlace(); plPinMove = null; if (p && p.geo && typeof p.geo.lat === 'number') plMapFocus = { lat: p.geo.lat, lng: p.geo.lng }; renderPlacesMine(); }
function plPinMoveCenter(){ const h = inlineMaps['plMapInline']; if (h && h.map && typeof h.map.getCenter === 'function'){ const c = h.map.getCenter(); return { lat: +(+c.lat).toFixed(5), lng: +(+c.lng).toFixed(5) }; } return plMapFocus ? { lat: plMapFocus.lat, lng: plMapFocus.lng } : null; }
async function plPinMoveSave(){ const p = plPinMovePlace(); const c = plPinMoveCenter(); if (!p || !c){ showToast('Move the map first'); return; } try{ const hz = inlineMaps['plMapInline']; if (hz && hz.map && typeof hz.map.getZoom === 'function' && hz.map.getZoom() < PL_PIN_MIN_ZOOM){ showToast('Zoom in a little more so the pin is exact, then Save'); return; } }catch(_){} /* r86-11: حارس التكبير — ضغطة على تكبير منخفض تنحرف ١٠٠–٢٠٠ م */
  p.geo = { lat: c.lat, lng: c.lng, source: 'user_pin' }; delete p.openId; delete plSuggestCache[plSugKey(p)];
  try{ await tkAreaRefresh(p); }catch(e){ mpSwallow(e, 'area'); } /* خ-٤ · r87-4: الحيّ من نقطة الدبوس يستبدل الآلي */
  plPinMove = null; plMapFocus = { lat: c.lat, lng: c.lng }; plMapOpenKey = plPlaceKey(p);
  try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ showToast('Pin saved ✓'); }catch(e){ mpSwallow(e, 'pin save'); showToast('Could not save the pin'); }
  renderPlacesMine(); if (!(typeof tkAfterPinCat === 'function' && tkAfterPinCat(plSugKey(p))) && typeof tkPinReturn === 'function') tkPinReturn(); } /* r90: العودة إلى الورقة الأصل إن جاء Move the map منها · r87-3 (البند ٢): بعد الدبوس — التصنيف إن كان المكان بلا تصنيف */
async function plPinRemove(){ const p = plPinMovePlace(); if (!p || !(p.geo && typeof p.geo.lat === 'number')) return;
  const ok = await mpConfirm('Remove the pin? The place stays in your list.', { title: 'Remove pin', ok: 'Remove', danger: true }); if (!ok) return;
  delete p.geo; delete p.openId; delete plSuggestCache[plSugKey(p)]; plPinMove = null; plMapFocus = null;
  try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ showToast('Pin removed'); }catch(e){ mpSwallow(e, 'pin remove'); showToast('Could not save'); }
  renderPlacesMine(); }
async function plPinAccept(catId, index){ /* r75b: Confirm للمقترَح — يقبل الموضع المقترَح مباشرة بلا نافذة */
  const p = (((myCityListData || {}).categories || {})[catId] || { places: [] }).places[index]; const sg = p ? plSuggestCache[plSugKey(p)] : null; if (!p || !sg || typeof sg.lat !== 'number'){ showToast('No suggestion to confirm'); return; }
  p.geo = (typeof tkPinGeo === 'function') ? tkPinGeo(p, sg) : { lat: +(+sg.lat).toFixed(5), lng: +(+sg.lng).toFixed(5), source: sg.source === 'user_pin' ? 'user_pin' : 'overture' }; if (sg.openId) p.openId = sg.openId; delete plSuggestCache[plSugKey(p)]; /* r86-5: الهوية من خريطتنا والموضع من ملفك (tkPinGeo) */
  try{ await tkAreaRefresh(p); }catch(e){ mpSwallow(e, 'area'); } /* r87-4 */
  plMapFocus = { lat: p.geo.lat, lng: p.geo.lng }; plMapOpenKey = plPlaceKey(p);
  try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ showToast('Pinned ✓'); }catch(e){ mpSwallow(e, 'pin accept'); showToast('Could not save the pin'); }
  if (typeof tkPinOrigin !== 'undefined') tkPinOrigin = ''; renderPlacesMine(); if (typeof tkAfterPinCat === 'function') tkAfterPinCat(plSugKey(p)); } /* r90: الفقاعة ليست من ورقة — لا أصل · r87-4 (البند ١): Confirm في الفقاعة — ثم التصنيف إن لزم */
function plPinMoveBarHtml(){ const p = plPinMovePlace(); if (!p) return ''; const pinned = !!(p.geo && typeof p.geo.lat === 'number');
  return '<div class="pinmove-bar"><div class="pinmove-k">' + (pinned ? 'Move pin' : 'Pin on map') + '</div><div class="pinmove-n" dir="auto">' + escapeHtml(p.name || 'Place') + '</div><div class="pinmove-t">Move the map until the pin sits on the place — zoom in for an exact spot — then Save.</div></div>'; }
function plPinMoveFootHtml(){ const p = plPinMovePlace(); if (!p) return ''; const pinned = !!(p.geo && typeof p.geo.lat === 'number');
  return '<div class="pinmove-foot"><button type="button" class="actn" onclick="plPinMoveCancel()">Cancel</button><button type="button" class="cta grow" onclick="plPinMoveSave()">' + mpIcon('check', { size: 16 }) + ' Save new spot</button></div>' + (pinned ? '<div class="pinmove-rm"><button type="button" class="linklike" onclick="plPinRemove()">Remove pin</button></div>' : ''); }
async function renderInlineMap(elId, places, labelOf){ // خريطة داخل الشاشة (لا نافذة): دبابيس ما له إحداثيات، بوسم اختياري (رقم اليوم)
  const el = document.getElementById(elId); if (!el) return; if (inlineMaps[elId]){ try{ inlineMaps[elId].remove(); }catch(_){} delete inlineMaps[elId]; }
  const withGeo = (places || []).filter(function(p){ return p && p.geo && typeof p.geo.lat === 'number'; });
  const __g = await cityGeoOf(cityListCityId); const __focus = (elId === 'plMapInline' && plMapFocus) ? plMapFocus : null; plMapFocus = null; const center = __focus ? [__focus.lat, __focus.lng] : (withGeo.length ? [withGeo[0].geo.lat, withGeo[0].geo.lng] : (__g ? [__g.lat, __g.lng] : [24.7136, 46.6753]));
  const __mv = (elId === 'plMapInline' && plPinMove) ? plPinMovePlace() : null; const __cross = __mv ? el.querySelector('.pinmove-cross') : null;
  let map; try{ map = await mpMap.create(el, { center: center, zoom: __mv ? 17 : (__focus ? 16 : 14) }); }catch(e){ el.innerHTML = '<div class="mp-empty mini">Map could not load</div>'; return; } inlineMaps[elId] = map; // خ-٢: خرائطنا
  if (__cross) el.appendChild(__cross); /* r75b: الدبوس الثابت فوق الخريطة */
  const __mine = elId === 'plMapInline' && !!myCityListData; const __fams = {};
  withGeo.forEach(function(p){ const lbl = labelOf ? labelOf(p) : ''; let fam = null; if (__mine && !lbl){ const info = plPinInfo(p); if (info){ fam = info; (__fams[info.sec] = __fams[info.sec] || { n: 0, name: info.secName, subs: {} }).n++; const __sb = (__fams[info.sec].subs[info.sub] = __fams[info.sec].subs[info.sub] || { n: 0, name: info.subName, color: info.color, dot: info.dot }); __sb.n++; if (plMapSec && info.sec !== plMapSec) return; if (plMapSub && info.sub !== plMapSub) return; } } const __mk = map.marker([p.geo.lat, p.geo.lng], { label: lbl || '', pin: fam ? { color: fam.color, dot: fam.dot } : undefined, popup: mpMap.popupHtml(p, { mine: __mine }) }); if (__mine && plMapOpenKey && plMapOpenKey === plPlaceKey(p)){ plMapOpenKey = null; setTimeout(function(){ __mk.openPopup(); }, 80); } }); /* r75a: من شريحة الحالة — فقاعة المكان تُفتح */
  if (__mine){ const key = document.getElementById('plMapKey'); if (key){ const order = DATA.map(function(x){ return x.id || x.title; }); const fams = Object.keys(__fams).sort(function(a, b){ return order.indexOf(a) - order.indexOf(b); }); if (plMapSec && !__fams[plMapSec]){ plMapSec = ''; plMapSub = ''; } const cur = plMapSec ? __fams[plMapSec] : null; const subOrder = cur ? (((DATA.find(function(x){ return (x.id || x.title) === plMapSec; }) || {}).items) || []).map(function(x){ return x.id; }) : [];
      key.innerHTML = fams.length ? fams.map(function(f){ return '<button type="button" class="chip pinkey' + (plMapSec === f ? ' on' : '') + '" onclick="plMapSecPick(\'' + attrStr(f) + '\')">' + plPinDot(plPinSecColor(f), '') + escapeHtml(__fams[f].name) + ' <span class="cnt"># ' + __fams[f].n + '</span></button>'; }).join('')
        + (cur ? '<div class="pinkey-subs">' + Object.keys(cur.subs).sort(function(a, b){ return subOrder.indexOf(a) - subOrder.indexOf(b); }).map(function(sb){ const o = cur.subs[sb]; return '<button type="button" class="chip pinkey' + (plMapSub === sb ? ' on' : '') + '" onclick="plMapSubPick(\'' + attrStr(sb) + '\')">' + plPinDot(o.color, o.dot) + escapeHtml(o.name) + ' <span class="cnt"># ' + o.n + '</span></button>'; }).join('') + '</div>' : '') : '';
      key.style.display = (fams.length && plMapKeyOpen) ? '' : 'none'; key.setAttribute('data-fams', String(fams.length)); } } /* خ-٥: مفتاح الألوان يصفّي الخريطة · r74m: مطوي خلف «Key ⌄» · r120 (ق١١-٢٤-٢٣): شريحة لكل قسم حاضر، وضغطها يفتح تصنيفاته الفرعية بدرجاتها */
  if (__mv){ if (__mv.geo && typeof __mv.geo.lat === 'number') map.marker([__mv.geo.lat, __mv.geo.lng], { suggested: true, prev: true }); setTimeout(function(){ map.resize(); }, 60); return; } /* r75b: بوضع النقل لا اقتراحات ولا سطر — الموضع السابق منقَّطًا */
  if (withGeo.length > 1 && !__focus) map.fitBounds(withGeo.map(function(p){ return [p.geo.lat, p.geo.lng]; }));
  setTimeout(function(){ map.resize(); }, 60);
  if (elId === 'plMapInline' && myCityListData){ const sugg0 = (await plSuggestFor(places)).filter(function(x){ return plSearchHit(x.p); }); const __lim = __g ? (__g.r || 12) * 1.5 : 0; const __dropped = []; const sugg = sugg0.map(function(x){ if (x.s && __g){ const km = plKm(__g, x.s); const fl = (typeof tkFileLocOf === 'function') ? tkFileLocOf(x.p) : null; if (km > __lim && !(fl && plKm(fl, x.s) <= 1)){ __dropped.push({ name: x.p.name || x.p.url || '', city: x.s.city || '?', km: Math.round(km) }); return { p: x.p, s: null }; } } return x; }); /* r86-5: موقع المكان في ملفه هو الحَكَم — مقترح قرب نقطته (≤ ١ كم) لا يُسقط ولو بعُد عن مركز المدينة (ماربيا بعد ضمّ الجارات · العاذرية) */ plDiagOf(cityListCityId).dropped = __dropped; /* r74m: حارس المسافة — اقتراح أبعد من ١٫٥ × نصف القطر لا يُعرض ويُعدّ not found ويُسمَّى بالتشخيص */
    const shown = sugg.filter(function(x){ return x.s; }), need = sugg.filter(function(x){ return !x.s; }); // خ-٢: المقترح (مجوَّف) والمحتاج لدبوس
    const sure = shown.filter(function(x){ return !x.s.probable; }), prob = shown.filter(function(x){ return x.s.probable; });
    shown.forEach(function(x){ const __mk = map.marker([x.s.lat, x.s.lng], { suggested: true, probable: !!x.s.probable, count: x.s.n || 0, popup: mpMap.popupHtml(x.p, { mine: true, confirm: true, note: (x.s.probable ? (x.s.n === 1 ? '1 look-alike — name differs slightly; tap Confirm to check' : x.s.n + ' look-alikes — tap Confirm and pick the right one') : 'Suggested') + (x.s.known ? ' · pinned before by users' : '') }) }); if (plMapOpenKey && plMapOpenKey === plPlaceKey(x.p)){ plMapOpenKey = null; const __ll = [x.s.lat, x.s.lng]; setTimeout(function(){ try{ map.setView(__ll, 16); }catch(_){} __mk.openPopup(); }, 80); } }); /* r75a: من شريحة الحالة */
    plPinLists = { probable: prob.map(function(x){ return x.p; }), notFound: need.map(function(x){ return x.p; }) }; // للنافذة الفرعية
    if (plMapOpenKey){ const __nf = need.some(function(x){ return plPlaceKey(x.p) === plMapOpenKey; }); plMapOpenKey = null; if (__nf) plOpenPinList('notFound'); } /* r75a: شريحة «Not found» تفتح قائمتها (لا دبوس لها) */
    const line = document.getElementById('plMapLine'); const __keyEl = document.getElementById('plMapKey'); const __nf = __keyEl ? +(__keyEl.getAttribute('data-fams') || 0) : 0;
    if (line) line.innerHTML = (places || []).length + ' places: ' + withGeo.length + ' pinned · ' + sure.length + ' suggested · ' + (prob.length ? '<button type="button" class="act" onclick="plOpenPinList(\'probable\')">' + prob.length + ' probable ›</button>' : '0 probable') + ' · ' + (need.length ? '<button type="button" class="act" onclick="plOpenPinList(\'notFound\')">' + need.length + ' not found ›</button>' : '0 not found')
      + (__nf ? ' · <button type="button" class="act" onclick="plMapKeyToggle()">Key ' + (plMapKeyOpen ? '⌃' : '⌄') + '</button>' : '') + ((plMapSec && !plMapKeyOpen) ? ' · <button type="button" class="act on" onclick="plMapSecPick(plMapSec)">' + escapeHtml((__fams[plMapSec] && ((plMapSub && __fams[plMapSec].subs[plMapSub] && __fams[plMapSec].subs[plMapSub].name) || __fams[plMapSec].name)) || plMapSec) + ' ✕</button>' : ''); /* r74m (قرار المالك): الأعداد الأربعة بكلمة places · المفتاح خلف Key ⌄ (المرشِّح الفعّال يبقى ظاهرًا) · r121 (ب-١٥ · ق١٢-٠١-١٧): زر ⓘ Diag خرج من الخريطة — سطوره قسم «This city» في 🩺 Fault analysis */
    const allPts = withGeo.map(function(p){ return [p.geo.lat, p.geo.lng]; }).concat(shown.map(function(x){ return [x.s.lat, x.s.lng]; })); if (allPts.length > 1 && !__focus) map.fitBounds(allPts); }
}
// ═══ ز-١-ج-٣: أماكن بتصنيف لا يعرضه التطبيق (هجرة الدليل · استيراد Takeout · نسخ) → صندوق بشاشة الأماكن يوطّنها صاحبها بنفسه بعدّ متطابق — ولا يختفي مكان أبدًا
const plUnsortedOpen = {}; // ز-١-ج-٣: الصفوف المفتوحة بالصندوق (للجلسة)
function plKnownCatIds(){ const ids = {}; DATA.forEach(function(sec){ (sec.items || []).forEach(function(it){ ids[it.id] = true; }); }); customItems.forEach(function(c){ if (c && c.id) ids[c.id] = true; }); return ids; }
function plUnknownCats(){ if (!myCityListData || !myCityListData.categories) return []; const known = plKnownCatIds(); return Object.keys(myCityListData.categories).filter(function(k){ const e = myCityListData.categories[k]; return !known[k] && e && Array.isArray(e.places) && e.places.some(function(q){ return q && (q.name || q.url) && plTownHit(q); }); }).map(function(k){ return { id: k, n: myCityListData.categories[k].places.filter(function(q){ return q && (q.name || q.url) && plTownHit(q); }).length }; }); }
function plCatOptionsHtml(withPrivate, sel){ return '<option value="">Choose a category…</option>' + DATA.map(function(sec){ return '<optgroup label="' + attrVal(sectionDisplay(sec).name) + '">' + (sec.items || []).filter(function(it){ return !isPrivateCategoryId(it.id); }).map(function(it){ return '<option value="' + attrVal(it.id) + '"' + (sel && it.id === sel ? ' selected' : '') + '>' + escapeHtml(catLabelOf(it.id)) + '</option>'; }).join('') + '</optgroup>'; }).join('') + (withPrivate ? '<optgroup label="🔒 Addresses (private — not on the map, not shared)">' + (typeof privateCategoryList === 'function' ? privateCategoryList() : []).map(function(it){ return '<option value="' + attrVal(it.id) + '">' + escapeHtml(it.name) + '</option>'; }).join('') + '</optgroup>' : ''); } /* r87-4d (قرار المالك ١٠:٢٠): مكان واحد يمكن أن يذهب إلى العناوين الخاصة — لا مجموعة كاملة ولا الفرز الآلي */ /* r87-3: قائمة التصنيفات الواحدة — الصندوق وخطوة ما بعد الدبوس */
async function plMoveOne(key, newId){ if (!newId || !myCityListData || !myCityListData.categories) return false; if (isPrivateCategoryId(newId)) return plMoveToAddresses(key, newId); const loc = (function(){ let f = null; Object.keys(myCityListData.categories).forEach(function(k){ ((myCityListData.categories[k] || {}).places || []).forEach(function(q, i){ if (q && plSugKey(q) === key) f = { catId: k, index: i, p: q }; }); }); return f; })(); if (!loc || loc.catId === newId) return false; const cats = myCityListData.categories; const before = Object.keys(cats).reduce(function(a, k){ return a + ((cats[k] || {}).places || []).length; }, 0); const src = cats[loc.catId].places; src.splice(loc.index, 1); const p = loc.p; if (typeof tkAutoFixLog === 'function') tkAutoFixLog(p, newId); if (!p.fromCat) p.fromCat = loc.catId; p.updatedAt = Date.now(); delete p.autoCat; p.searchKey = placeSearchKey(p, newId); const dst = userEnsurePlaces(newId); dst.active = true; dst.places.push(p); if (!src.length && !plKnownCatIds()[loc.catId]){ delete cats[loc.catId]; if (myCityListOldKeys.indexOf(loc.catId) < 0) myCityListOldKeys.push(loc.catId); } const after = Object.keys(cats).reduce(function(a, k){ return a + ((cats[k] || {}).places || []).length; }, 0); if (after !== before){ showToast('Count mismatch — nothing saved'); await loadMyCityList(cityListCityId); renderPlacesMine(); return false; } try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ showToast((p.name || 'Place') + ' → ' + catLabelOf(newId) + ' ✓'); }catch(e){ mpSwallow(e, 'move-one'); showToast('Could not save'); return false; } renderPlacesMine(); return true; } /* r87-3 (البند ٢): نقل مكان واحد بالعدّ — المجموعة الفارغة تُحذف كما في الصندوق */
async function plMoveToAddresses(key, catId){ if (!currentUser || !cityListCityId || !myCityListData || !isPrivateCategoryId(catId)) return false; if (currentUserSuspended){ showToast('Your account is suspended — you can’t save changes'); return false; } const p = (typeof tkPlaceByKey === 'function') ? tkPlaceByKey(key) : null; const loc = p ? plLocateInList(p) : null; if (!p || !loc) return false; const cats = myCityListData.categories; const before = liveCountOf(cats); let priv = {}; try{ priv = (await mpData.privatePlaces.get(currentUser.uid, cityListCityId)) || {}; }catch(e){ mpSwallow(e, 'addr-read'); showToast('Could not read your addresses'); return false; } const entry = priv[catId] || { active: true, places: [] }; entry.active = true; entry.places = entry.places || []; const copy = { id: p.id || ('p_' + Date.now().toString(36)), name: p.name || '', url: p.url || '', note: p.note || '', phone: '', area: p.area || '' }; if (p.geo && typeof p.geo.lat === 'number') copy.geo = { lat: p.geo.lat, lng: p.geo.lng, source: p.geo.source || 'user_pin' }; entry.places.push(copy); try{ await mpData.privatePlaces.setCategory(currentUser.uid, cityListCityId, catId, entry); await mpData.userLists.addPrivateCity(currentUser.uid, cityListCityId); }catch(e){ mpSwallow(e, 'addr-move'); showToast('Could not save to Addresses'); return false; } if (userListData){ userListData.privateCities = userListData.privateCities || []; if (userListData.privateCities.indexOf(cityListCityId) < 0) userListData.privateCities.push(cityListCityId); } try{ addrLoaded = false; if (typeof addrData === 'object' && addrData[cityListCityId]) addrData[cityListCityId][catId] = entry; }catch(_){} const src = cats[loc.catId].places; src.splice(loc.index, 1); if (!src.length && !plKnownCatIds()[loc.catId]){ delete cats[loc.catId]; if (myCityListOldKeys.indexOf(loc.catId) < 0) myCityListOldKeys.push(loc.catId); } if (liveCountOf(cats) !== before - 1){ showToast('Count mismatch — the address was saved; reloading the list'); await loadMyCityList(cityListCityId); renderPlacesMine(); return false; } try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ }catch(e){ mpSwallow(e, 'addr-move-save'); } /* r117-أ: نسخة معدودة صارت عنوانًا خاصًّا — لم تعد «حفظًا» يراه الناس: الباب العام (savedBySaved) يطلقها بعد الحفظ الناجح */ try{ logTiming('TO ADDRESSES · ' + cityListCityId + ' · 1 place · ' + catId); }catch(_){} showToast((p.name || 'Place') + ' → Addresses · ' + ((typeof privateCategoryList === 'function' ? privateCategoryList() : []).find(function(x){ return x.id === catId; }) || { name: catId }).name + ' ✓'); renderPlacesMine(); return true; } /* r87-4d (قرار المالك ١٠:١٩–١٠:٢٠): المكان ينتقل إلى المستند الخاص (واجهة Addresses) ويخرج من الأماكن كلها — الخريطة والقوائم والعدّ */
function plDayPlansSaved(){ return (userTrips || []).filter(function(t){ return t && t.dayPlan && !t.source && (t.cityId === cityListCityId || (t.cities || []).some(function(c){ return c.cityId === cityListCityId; })); }); } /* r92: خطط اليوم المحفوظة لهذه المدينة */
async function plDayPlanOpen(){ if (!currentUser){ openAuthModal(); return; } if (!tripsLoaded) await loadUserTrips(); const saved = plDayPlansSaved(); const bd = document.getElementById('dashBackdrop'); const body = document.getElementById('dashBody'); if (!bd || !body) return; bd.classList.add('show'); dashSet('🗓 Day plan · ' + (plCityName() || 'this city'), null);
  const door = function(on, icon, title, sub, arrow){ return '<button type="button" class="tb-door" style="margin-top:6px;" onclick="' + on + '"><span>' + icon + ' ' + escapeHtml(title) + (sub ? ' <span class="dim" style="font-weight:400; font-size:11.5px;">· ' + sub + '</span>' : '') + '</span><span>' + (arrow || '›') + '</span></button>'; };
  body.innerHTML = '<div id="plDayPlanBody"><div class="dim" style="font-size:12px; margin:0 0 4px;">＋ New — what kind of day?</div>'
    + door("closeModalById('dashBackdrop'); openTripBuilder({ cityId: cityListCityId, dayPlan: true })", '🏙', 'In the city', 'places from My places · morning → evening rhythm')
    + door("closeModalById('dashBackdrop'); openTripBuilder({ cityId: cityListCityId, dayPlan: true, dayTrip: true })", '🚞', 'Day trip', 'villages · peaks · lakes — a route with its transport')
    + (saved.length ? '<div class="dim" style="font-size:11.5px; font-weight:700; margin:14px 0 2px;">Saved · ' + saved.length + '</div>' + saved.map(function(t){ const dt = tripIsDayTrip(t); const n = tripPlaceCount(t); const d = tripFirstDate(t); const past = tripIsPast(t); return door(t.status === 'draft' ? "closeModalById('dashBackdrop'); openTripBuilder({ tripId: '" + attrStr(t.id) + "', stage: 2 })" : "dpOpenPlan('" + attrStr(t.id) + "')", dt ? '🚞' : '🏙', tripTitle(t), [dt ? 'Day trip' : 'In the city', n + (n === 1 ? ' stop' : ' stops'), d ? tripDateLabel(d) : '', past ? 'Past' : '', t.status === 'draft' ? 'draft' : ''].filter(Boolean).join(' · '), t.status === 'draft' ? 'Continue →' : 'Open →') + '<div class="chiprow" style="margin:2px 0 6px 8px; overflow:visible;">' + (tripHasPlan(t) ? '<button type="button" class="chip sm" onclick="dpAddToTripOpen(\'' + attrStr(t.id) + '\')" title="Copy this day into one of your trips">⧉ Copy into a trip…</button>' : '') + '<button type="button" class="chip sm" onclick="dpDeletePlan(\'' + attrStr(t.id) + '\')" title="Delete this day plan">🗑</button></div>'; }).join('') : '<div class="dim" style="font-size:12px; margin-top:12px;">No saved day plan in this city yet — they live here, not in My trips.</div>')
    + '<button type="button" class="btn btn-ghost" style="margin-top:12px; padding:7px 14px; font-size:12px;" onclick="closeModalById(\'dashBackdrop\')">Close</button></div>'; } /* r92 (ق١٠-٢٨-٠١ · ٠٣): زر Day plan بخيارين ثم الخطط المحفوظة */
async function plEditToCity(toId){ if (!toId || !plEdit) return; const __at = plEditNow(); if (__at === false){ plEditGone(); return; } const from = cityListCityId, catId = __at.catId, index = __at.index; const p = ((userGetEntry(catId).places || [])[index]) || null; if (!p) return; const live = (myCityListData && myCityListData.categories) || {}; const docIdx = ((live[catId] || {}).places || []).filter(function(q){ return q && (q.name || q.url); }).indexOf(p); if (docIdx < 0){ showToast('Place not found'); return; } closePlPlaceModal(); await cmMovePlace(from, catId, docIdx, toId); } /* r91: من نافذة التحرير — الموضع يُحسب على الأماكن الحيّة كما تُكتب في المستند */
async function plEditToAddresses(catId){ if (!catId || !plEdit) return; const __at = plEditNow(); if (__at === false){ plEditGone(); return; } const p = ((userGetEntry(__at.catId).places || [])[__at.index]) || null; if (!p) return; closePlPlaceModal(); await plMoveToAddresses(plSugKey(p), catId); } /* r87-4d: من نافذة التحرير */
const plBoxSheet = { kind: '', card: '', from: '' }; /* r89 (قرار المالك ٢٧ أكتوبر ١٦:٠٧): الصندوق شرائح تفتح ورقة لكل حال */
function plBoxRows(kind){ if (!myCityListData || !myCityListData.categories) return []; const cats = myCityListData.categories; const rows = []; Object.keys(cats).forEach(function(k){ if (!/^tk:/.test(k)) return; ((cats[k] || {}).places || []).forEach(function(p, i){ if (!p || !(p.name || p.url)) return; const pinned = !!(p.geo && typeof p.geo.lat === 'number'); if ((kind === 'pinned') === pinned && plTownHit(p)) rows.push({ p: p, k: k, i: i }); }); }); return rows; } /* r96 (ق١٠-٣٠-٠١ — قياس المالك ٣٠ أكتوبر ٠١:١٥): الصندوق يُصفّى بالبلدة كالقائمة */
function plBoxRowHtml(r, withPin){ const key = plSugKey(r.p); return '<div class="pl-unsorted-item"><span dir="auto" style="flex:1 1 150px; min-width:0;"><b class="linklike" onclick="plBoxCardOpen(\'' + attrStr(key) + '\')" title="Open its card">' + escapeHtml(r.p.name || r.p.url) + '</b> <span class="dim" style="font-size:11px;">· ' + escapeHtml(r.k.slice(3)) + '</span>' + (r.p.similar ? ' <span class="chip mini" data-label="1" title="Looks like a place you already have">similar</span>' : '') + (withPin ? tkPlaceBadges(r.p) : '') + '</span><select class="modal-input" style="flex:1 1 150px; margin:0; padding:5px 8px; font-size:12.5px;" onchange="plMoveOne(\'' + attrStr(key) + '\', this.value)">' + plCatOptionsHtml(true, (typeof tkCatDecide === 'function' ? tkCatDecide(r.p.name, '', null) : '')) + '</select>' + (withPin ? '<button type="button" class="chip" style="flex:none; padding:2px 8px; font-size:11px;" onclick="tkPinFromGoogleOpen(\'' + attrStr(key) + '\')" title="In Google Maps, under the address, tap the Plus code (Copied) — come back and paste it: one exact pin">Pin from Google Maps</button>' : '') + (r.p.url ? ' <a class="dim" style="flex:none; font-size:12px; text-decoration:underline;" href="' + attrVal(mpSafeUrl(r.p.url)) + '" target="_blank" rel="noopener">Maps ↗</a>' : '') + ' <button type="button" class="act" onclick="openPlPlaceModal(\'' + attrStr(r.k) + '\', ' + r.i + ')" title="Edit this place">✏️</button></div>'; } /* r88 الصف نفسه · r89: القائمة تقترح تصنيف الاسم (tkCatDecide) — تغييرك يُسجَّل تصحيحًا في plMoveOne */
function plBoxSheetOpen(kind){ plBoxSheet.kind = kind; plBoxSheetRender(); }
function plBoxSheetClose(){ plBoxSheet.kind = ''; plBoxSheet.card = ''; plBoxSheet.from = ''; closeModalById('dashBackdrop'); }
function plBoxSheetRender(){ const kind = plBoxSheet.kind; if (!kind) return; const rows = plBoxRows(kind); const bd = document.getElementById('dashBackdrop'); if (!bd) return; if (!rows.length){ plBoxSheet.kind = ''; bd.classList.remove('show'); showToast(kind === 'pinned' ? 'Every pinned place has a category ✓' : 'Nothing left here ✓'); return; } bd.classList.add('show'); const withPin = kind !== 'pinned'; dashSet((withPin ? '🏷️ Without a category & pin · ' : '🏷️ Without a category · ') + rows.length, null); const body = document.getElementById('dashBody'); if (!body) return; body.innerHTML = '<div id="plBoxSheetBody"><div style="font-size:13px; line-height:1.5;">' + (withPin ? 'Pick a category on each row — the place moves there at once; the pin is a separate step: <b>Pin from Google Maps</b> here, or the Map. The list on each row starts at the category the name suggests — change it if it is wrong.' : 'These are pinned already — pick a category on each row and the place moves there at once (✏️ for the full edit). The list starts at the category the name suggests — change it if it is wrong.') + '</div><div class="pl-unsorted-list" style="max-height:56vh; overflow:auto; margin:8px -4px; padding:0 4px;">' + rows.map(function(r){ return plBoxRowHtml(r, withPin); }).join('') + '</div><button type="button" class="btn btn-ghost" style="margin-top:8px; padding:7px 14px; font-size:12px;" onclick="plBoxSheetClose()">Close</button></div>'; }
function plBoxSheetRefresh(){ const bd = document.getElementById('dashBackdrop'); if (!bd || !bd.classList.contains('show')) return; if (plBoxSheet.card && document.getElementById('plBoxCardBody')){ if (tkPlaceByKey(plBoxSheet.card)) plBoxCardOpen(plBoxSheet.card); else plBoxCardBack(); return; } if (plBoxSheet.kind && document.getElementById('plBoxSheetBody')) plBoxSheetRender(); }
function plBoxGroupLabel(k){ return plKnownCatIds()[k] ? catLabelOf(k) : /^tk:/.test(k) ? k.slice(3) : plLegacyTitle(k); }
function plBoxCardOpen(key, from){ const p = tkPlaceByKey(key); const loc = p ? plLocateInList(p) : null; const bd = document.getElementById('dashBackdrop'); if (!p || !loc || !bd) return; if (!document.getElementById('plBoxCardBody')) plBoxSheet.from = from || (document.getElementById('plBoxSheetBody') ? 'box' : document.getElementById('tkUnpinnedBody') ? 'notpinned' : ''); /* r97 (ق١٠-٣٠-٠٦): من صف Duplicates في الصندوق المنشأ 'dups' — ← يغلق البطاقة إلى القائمة والصف في مكانه */ plBoxSheet.card = key; bd.classList.add('show'); dashSet(p.name || 'Place', plBoxCardBack); const body = document.getElementById('dashBody'); if (!body) return; const g = plBoxGroupLabel(loc.catId); const known = !!plKnownCatIds()[loc.catId]; const pinned = !!(p.geo && typeof p.geo.lat === 'number'); body.innerHTML = '<div id="plBoxCardBody"><div style="font-size:12.5px; line-height:1.5; margin:0 0 8px;">' + (plBoxSheet.from === 'dups' ? '<b>Duplicate</b> · ' + escapeHtml(g) + ' — ← goes back to the list; Keep this is on the Duplicates row.' : escapeHtml(g) + (known ? (pinned ? '' : ' · <b>not pinned yet</b> — Pin from Google Maps, or the Map') : ' · <b>not categorized yet</b> — Edit picks a category') + '; ← goes back to the list.') + '</div>' + placeCardHtml(p, 'mine', { actions: plMineActions(cityListCityId, { id: loc.catId, name: g }, p, loc.index, isBookmarkedPlace(p)), fallbackName: g, open: true }) + '</div>'; } /* r89 (المالك ١٧:٠٤ «كنافذة» · ١٧:١٦): بطاقة المكان غير المصنَّف تُفتح من اسمه في الورقة — البطاقة نفسها بأفعالها الستة، مفتوحةً فتظهر الملاحظة والحيّ من أول نظرة */
function plBoxCardBack(){ const from = plBoxSheet.from; plBoxSheet.card = ''; plBoxSheet.from = ''; if (from === 'box' && plBoxSheet.kind) plBoxSheetRender(); else if (from === 'notpinned' && typeof tkUnpinnedOpen === 'function' && tkUnpinnedList().length) tkUnpinnedOpen(); else plBoxSheetClose(); } /* بعد النقل: الورقة تُعاد بلا الصف · تُغلق حين تفرغ */
function plLegacyTitle(id){ const m = /^custom_(\d{13})$/.exec(id); if (!m) return escapeHtml(id); const d = new Date(+m[1]); if (isNaN(d.getTime())) return escapeHtml(id); const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return 'Old category from your directory (' + d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + ')'; } /* r89 (المالك ١٥:٥٨ «لا أدري مصدرها»): المعرّف الخام custom_<ms> هو ختم إنشاء التصنيف في الدليل القديم — يُعرض بتاريخه */
function plAreaRulesKey(){ return 'mp_area_rules_v2_' + String(cityListCityId || ''); }
function plAreaRulesBanner(){ if (!currentUser || !cityListCityId || !myCityListData) return ''; let seen = false; try{ seen = !!localStorage.getItem(plAreaRulesKey()); }catch(_){} if (seen) return ''; let n = 0; Object.values(myCityListData.categories || {}).forEach(function(e){ ((e && e.places) || []).forEach(function(p){ if (p && p.areaBy === 'auto' && p.geo && typeof p.geo.lat === 'number') n++; }); }); if (!n) return ''; return '<div class="chiprow" id="plAreaRules" style="margin:2px 0 6px; flex-wrap:wrap; overflow:visible; align-items:center; gap:6px;"><span class="dim" style="font-size:12px;">Areas follow new rules (r96)</span><button type="button" class="chip" style="flex:none; font-size:12px; padding:4px 10px;" onclick="plAreaRulesGo()">Re-read ' + n + ' pin' + (n === 1 ? '' : 's') + '</button><button type="button" class="chip" style="flex:none; font-size:12px; padding:4px 10px;" onclick="plAreaRulesDismiss()" title="Not now — the button stays in Map ▸ Pins">✕</button></div>'; } /* r96 (ق١٠-٣٠-٠٣) */
function plAreaRulesDismiss(){ try{ localStorage.setItem(plAreaRulesKey(), '1'); }catch(_){} renderPlacesMine(); }
async function plAreaRulesGo(){ try{ localStorage.setItem(plAreaRulesKey(), '1'); }catch(_){} if (typeof tkAreasReread === 'function') await tkAreasReread(); }
function plUnsortedPanelHtml(){
  const unk = plUnknownCats(); const orphans = isOwner ? customItems.map(function(c, i){ return { c: c, i: i }; }).filter(function(x){ return x.c && x.c.legacySection; }) : [];
  const legacy = unk.filter(function(x){ return !/^tk:/.test(x.id); });
  const pinnedN = plBoxRows('pinned').length, unpinnedN = plBoxRows('unpinned').length, notPinnedN = (typeof tkUnpinnedList === 'function') ? tkUnpinnedList().length : 0;
  const __rr = plAreaRulesBanner(); /* r96 (ق١٠-٣٠-٠٣): تنبيه مرة واحدة بالمدينة — القواعد الجديدة تحتاج Re-read للمثبَّت أصلًا */
  const dupsN = (typeof cmDupGroups === 'function' && myCityListData) ? cmDupGroups(myCityListData.categories || {}).length : 0; /* r97 (ق١٠-٣٠-٠٦ — المالك ١٥:٢٩): المكرَّر في الصندوق لا في ⚙ */
  if (!pinnedN && !unpinnedN && !notPinnedN && !legacy.length && !orphans.length && !dupsN && !(cmUndo && cmUndo.kind === 'dups')) /* r120 (المراجعة ٣٩ — قيس، قائم قبلها): بعد حسم آخر مجموعة والصندوق فارغ كان Undo لا يُرسم والرسالة تدلّ عليه */ return __rr ? '<div class="pl-ownerpanel" id="plUnsortedLite">' + __rr + '</div>' : ''; /* r87-2: لا لوحة دبابيس في القائمة — صارت في Map */
  const opts = plCatOptionsHtml();
  const legacyN = legacy.reduce(function(a, x){ return a + x.n; }, 0); let h = '<div class="pl-ownerpanel" id="plUnsorted">' + __rr; if (unk.length && typeof tkSortKick === 'function' && typeof tkSortNeeded === 'function' && tkSortNeeded()) tkSortKick(); /* r85: الفرز الآلي عند فتح المدينة لكل مجموعات الصندوق */
  if (pinnedN || unpinnedN || notPinnedN){ /* r89 (قرار المالك ١٦:٠٧): ثلاث شرائح — كل واحدة تفتح ورقة بصفوفها · «Not pinned yet» انتقلت من Map إلى هنا */
    h += '<div class="chiprow" id="plBoxChips" style="margin:2px 0 4px; flex-wrap:wrap; overflow:visible; align-items:center; gap:6px;">' + (pinnedN ? '<button type="button" class="chip" style="flex:none; font-size:12px; padding:4px 10px;" onclick="plBoxSheetOpen(\'pinned\')" title="Pinned already — pick a category on each row">' + pinnedN + ' without a category <span class="arr">›</span></button>' : '') + (unpinnedN ? '<button type="button" class="chip" style="flex:none; font-size:12px; padding:4px 10px;" onclick="plBoxSheetOpen(\'unpinned\')" title="Pick a category on each row — the pin is a separate step">' + unpinnedN + ' without a category &amp; pin <span class="arr">›</span></button>' : '') + (notPinnedN ? '<button type="button" class="chip" style="flex:none; font-size:12px; padding:4px 10px;" onclick="tkUnpinnedStart()" title="Every imported place is a card already — a pin is needed only for a day plan or the map">' + notPinnedN + ' not pinned yet <span class="arr">›</span></button>' : '') + '</div>';
  }
  if (legacy.length) h += '<b>' + legacyN + ' place' + (legacyN === 1 ? '' : 's') + ' without a category — choose one</b><div class="pl-sub">' + legacyN + ' place(s) came with a category the app does not know — open a group to see its places, then choose a category for all of them (or ✏️ to move one place on its own)</div>' + legacy.map(function(x){ const open = !!plUnsortedOpen[x.id]; const places = (myCityListData.categories[x.id].places || []).map(function(q, qi){ return { p: q, i: qi }; }).filter(function(x){ return !x.p || plTownHit(x.p); }); return '<div class="row rowblock"><div class="pn" onclick="plUnsortedOpen[\'' + attrStr(x.id) + '\'] = !plUnsortedOpen[\'' + attrStr(x.id) + '\']; renderPlacesMine()" style="cursor:pointer;">' + (open ? '▾' : '▸') + ' ' + plLegacyTitle(x.id) + ' <span class="dim">· ' + x.n + ' place' + (x.n === 1 ? '' : 's') + '</span></div>' + (open ? '<div class="pl-unsorted-list">' + places.map(function(x2){ const p = x2.p, i = x2.i; if (!p || !(p.name || p.url)) return ''; return '<div class="pl-unsorted-item"><span dir="auto" style="flex:1; min-width:0;">' + escapeHtml(p.name || p.url) + (p.similar ? ' <span class="chip mini" data-label="1" title="Looks like a place you already have">similar</span>' : '') + '</span>' + (p.url ? ' <a href="' + attrVal(mpSafeUrl(p.url)) + '" target="_blank" rel="noopener">Maps ↗</a>' : '') + ' <button type="button" class="act" onclick="openPlPlaceModal(\'' + attrStr(x.id) + '\', ' + i + ')" title="Move this place on its own">✏️</button></div>'; }).join('') + '</div>' : '') + '<select class="modal-input" onchange="plResortUnknown(\'' + attrStr(x.id) + '\', this.value)">' + opts + '</select></div>'; }).join('');
  if (orphans.length) h += '<div class="pl-sub">Custom categories whose section no longer exists — choose a section</div>' + orphans.map(function(x){ const c = x.c; return '<div class="row rowblock"><div class="pn">' + escapeHtml(c.icon || '🏷️') + ' ' + escapeHtml(c.name) + ' <span class="dim">· from ' + escapeHtml(c.legacySection) + '</span></div><select class="modal-input" onchange="customCatSetSection(' + x.i + ', this.value)">' + DATA.map(function(sec){ return '<option value="' + attrVal(sec.id || sec.title) + '"' + ((sec.id || sec.title) === c.sectionId ? ' selected' : '') + '>' + escapeHtml(sectionDisplay(sec).name) + '</option>'; }).join('') + '</select></div>'; }).join('');
  if (dupsN){ const open = !!plUnsortedOpen.dups; h += '<div class="row rowblock" id="plDupsRow"><div class="pn" onclick="plUnsortedOpen.dups = !plUnsortedOpen.dups; renderPlacesMine()" style="cursor:pointer;">' + (open ? '▾' : '▸') + ' Duplicates <span class="dim">· ' + dupsN + ' group' + (dupsN === 1 ? '' : 's') + '</span></div>' + (open ? cmDupsHtml() : '') + '</div>'; } else if (cmUndo && cmUndo.kind === 'dups'){ h += '<div class="row rowblock" id="plDupsUndo"><div class="chiprow" style="flex-wrap:wrap; overflow:visible;"><button type="button" class="chip on" onclick="cmUndoLast()">↶ ' + escapeHtml(cmUndo.label) + '</button></div></div>'; } /* r97 (ق١٠-٣٠-٠٦): صف مطوي «▸ Duplicates · N» · بعد آخر Keep يبقى ↶ Undo حتى فعل آخر */
  return h + '</div>';
}
async function plResortUnknown(oldId, newId){ // النقل بالعدّ: قبل = بعد، وإلا لا حفظ
  if (!newId || !myCityListData || !myCityListData.categories || !myCityListData.categories[oldId]) return;
  const before = Object.keys(myCityListData.categories).reduce(function(a, k){ return a + ((myCityListData.categories[k] || {}).places || []).length; }, 0);
  const src = myCityListData.categories[oldId].places || []; const dst = userEnsurePlaces(newId); dst.active = true; src.forEach(function(p){ if (p && (p.name || p.url)){ if (typeof tkAutoFixLog === 'function') tkAutoFixLog(p, newId); if (!p.fromCat) p.fromCat = oldId; p.updatedAt = Date.now(); delete p.autoCat; dst.places.push(p); } }); /* r86: اختيارك للتصنيف عملٌ بيدك — Undo this import يُبقيه */ // fromCat: أصل المكان لصاحبه (يزول عند التحرير)
  delete myCityListData.categories[oldId]; if (myCityListOldKeys.indexOf(oldId) < 0) myCityListOldKeys.push(oldId);
  const after = Object.keys(myCityListData.categories).reduce(function(a, k){ return a + ((myCityListData.categories[k] || {}).places || []).length; }, 0);
  if (after !== before){ showToast('Count mismatch — nothing saved'); await loadMyCityList(cityListCityId); renderPlacesMine(); return; }
  try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ showToast(src.length + ' place' + (src.length === 1 ? '' : 's') + ' → ' + catLabelOf(newId) + ' ✓'); }catch(e){ mpSwallow(e, 'resort'); mpErrToast('Could not save', e); }
  renderPlacesMine();
}
function placeCopyOf(ownerUid, cityId, catId, placeId){ // هل نسخت هذا المكان من قبل؟ (بحث بالذاكرة بقائمتي للمدينة المحمَّلة أو بسجل النسخ المحلي)
  const key = ownerUid + ':' + cityId + ':' + catId + ':' + placeId; if (myCopiedPlaces[key]) return true;
  if (myCityListData && cityListCityId === cityId){ const e = (myCityListData.categories || {})[catId]; return !!((e && e.places) || []).find(function(q){ return q.source && q.source.ownerId === ownerUid && q.source.placeId === placeId; }); } return false;
}
const myCopiedPlaces = {};
const myCopiedLists = {};
async function saveOthersList(ownerUid, cityId){ if (currentUser && !mpAccountGate()) return; /* r120 */ // ز-١-ب: نسخة القائمة كاملة بإسناد إلى مدينتي (تُدمج بالفرعيات؛ المكرر بالرابط يُتخطى) + سجل النسخ و copyCount على القائمة (القواعد جاهزة)
  if (!currentUser){ openAuthModal(); return; }
  let d = null; try{ d = await mpData.cityLists.get(ownerUid, cityId); }catch(e){ mpSwallow(e, 'copy list'); } if (!d || !d.categories){ showToast('Could not read this list'); return; }
  const cityName = d.cityName || cityId, ownerName = d.nickname || ((curators || []).find(function(c){ return c.uid === ownerUid; }) || {}).nickname || 'a user';
  if (!(await mpConfirm('Each place keeps its credit to ' + ownerName + '.', { title: '📋 Copy all places of ' + cityName + ' into your list?', ok: 'Copy to my list' }))) return; /* ب-٢-٢-أ٢ */
  if (!allCities().find(function(c){ return c.id === cityId; })){ if (!Array.isArray(userListData.customCities)) userListData.customCities = []; if (!userListData.customCities.find(function(c){ return c.id === cityId; })){ userListData.customCities.push({ id: cityId, name: cityName, country: '' }); try{ await saveUserListGeneral(); }catch(e){} } }
  const prevCity = cityListCityId; if (cityListCityId !== cityId){ cityListCityId = cityId; await loadMyCityList(cityId); }
  let n = 0; Object.keys(d.categories).forEach(function(catId){ const e = d.categories[catId]; if (!e || e.active === false) return; const dst = userEnsurePlaces(catId); (e.places || []).forEach(function(src){ if (!src || !(src.name || src.url)) return; if (src.url && (dst.places || []).some(function(q){ return q.url === src.url; })) return; dst.active = true; const copy = { id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: src.name || 'Place', url: src.url || '', area: src.area || '', picks: Array.isArray(src.picks) ? src.picks.slice(0, 6) : [], note: src.note || '', source: { ownerId: ownerUid, ownerName: ownerName, cityId: cityId, catId: catId, placeId: src.id || hashUrl(src.url || ''), at: Date.now() } }; if (src.geo && typeof src.geo.lat === 'number') copy.geo = { lat: src.geo.lat, lng: src.geo.lng, source: src.geo.source || 'overture' }; if (src.openId) copy.openId = src.openId; dst.places.push(copy); n++; }); });
  try{ if (!(await saveMyCityList())) throw Object.assign(new Error('not saved'), { code: 'not-saved' }); /* r100-أ */ }catch(e){ mpSwallow(e, 'save list copy'); mpErrToast('Could not save', e); return; }
  let __cst = null, __cerr = null; try{ __cst = await mpData.copies.record(currentUser.uid, 'list', ownerUid + '_' + cityId); }catch(e){ __cerr = e; mpSwallow(e, 'copy record'); } if (__cst === 'counted'){ try{ mpTrack.statsCurator(ownerUid, 'copy_list'); mpTrack.hit('list_copy'); }catch(_){} } /* r121 (أ-٩ · أ-١٧): نموّ النسخ اليومي لصاحب القائمة وحدثه — حين عُدّ السجل فعلًا */ /* الدفعة ٢: من الباب الواحد — نسخ ثانٍ للقائمة نفسها يعود 'already' بلا عدّ ثانٍ */
  myCopiedLists[ownerUid + '_' + cityId] = true; try{ /* r120 (ق١١-١٨-٢٣ ١): نسخ القائمة كاملة «Copy» وحده (copyCount بسجله) — لا يُعدّ «Place save» (كان يزيد copy_from و save واحدًا فيختلط المعنيان) */ }catch(_){} /* ب-٢-١: كان المفتاح 'copy' (خارج القائمة البيضاء → رُفض صامتًا) · save اليومي للمنتقي (v3.14) · الدفعة ٢: اليومي يتبع العدّ الفعلي (نسخ مكرَّر أو لم يُعدّ لا يزيده) */
  if (__cerr) mpErrToast('Copied ' + n + ' · not counted', __cerr); /* المراجعة المستقلة: كان فشل العدّ صامتًا تحت رسالة النجاح */
  else showToast('Copied ' + n + ' place' + (n === 1 ? '' : 's') + ' · ' + cityName + ' — with credit to ' + ownerName + ' ✓');
  if (prevCity !== cityId){ cityListCityId = prevCity; if (prevCity) await loadMyCityList(prevCity); }
  if (typeof renderCommunityModal === 'function' && currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Curators') renderCuratorsBody(); if (currentTab === 'Places') renderPlacesMine();
}
const plOwnerFailed = {}; /* r120 (ق١١-١٥-٠٤ — قيس: قراءة فاشلة كانت تُكتب null فيُعرض «ex-member» عن حساب قائم): ما فشلت قراءته لا يدخل الذاكرة (حاله غير معروف ⇒ الاسم المحفوظ) ولا يُعاد طلبه في الجلسة */
function plOwnerFailedNow(u){ return !!plOwnerFailed[u] && Date.now() - plOwnerFailed[u] < 60000; } /* تُعاد المحاولة بعد دقيقة — فشل عابر عند الإقلاع لا يثبّت الاسم القديم للجلسة كلها (المراجعة المستقلة ٧) */
const plOwnerCache = {}; /* r74m-٢: ملفات أصحاب الأصل (null = حساب لم يعد موجودًا) — بالجلسة */
function plOwnerName(uid, snapshot){ if (!uid || !(uid in plOwnerCache)) return snapshot || 'a user'; const pr = plOwnerCache[uid]; return pr ? (pr.nickname || pr.displayName || snapshot || 'a user') : 'ex-member'; } /* الاسم حيًّا من الملف العام؛ الحساب المحذوف → ex-member (قرار المالك) */
async function plEnsureOwners(uids){ const todo = (uids || []).filter(function(u){ return u && !(u in plOwnerCache) && !plOwnerFailedNow(u); }); if (!todo.length) return false; await Promise.all([...new Set(todo)].map(async function(u){ try{ plOwnerCache[u] = await mpData.profiles.get(u); }catch(e){ plOwnerFailed[u] = Date.now(); mpSwallow(e, 'owner name'); } })); return true; }
async function plSavedRun(cityId, fn){ if (cityId && cityId !== cityListCityId){ await selectCityListCity(cityId); plSessionCity = cityId; } return fn(); } /* r74m-٢: فعل على نسخة بمدينة أخرى — الانتقال إليها ثم الفعل القائم نفسه؛ إعادة الرسم تعود إلى عرض Saved from عبر renderPlacesMine */
async function renderSavedFromInto(body, fromCurators){ // ز-١-ب: الأماكن المنسوخة بإسناد بكل مدني — مجموعة لكل مدينة · بطاقة مكاني + سطر «From»
  body.innerHTML = '<div class="mp-empty mini">Loading…</div>';
  if (curators === null){ try{ curators = await mpData.profiles.curators(200); }catch(e){ curators = []; } } const curSet = {}; (curators || []).forEach(function(c){ curSet[c.uid] = true; });
  let rows = []; try{ const snap = await mpData.cityLists.byOwner(currentUser.uid); const parents = []; snap.forEach(function(d){ parents.push({ id: d.id, ...d.data() }); }); rows = await Promise.all(parents.map(function(r){ return mpData.cityLists._compose(r, r.id); })); }catch(e){ mpSwallow(e, 'saved from'); }
  const __owners = []; rows.forEach(function(list){ Object.keys(list.categories || {}).forEach(function(catId){ ((list.categories[catId] || {}).places || []).forEach(function(p){ if (p && p.source && p.source.ownerId) __owners.push(p.source.ownerId); }); }); }); await plEnsureOwners(__owners); /* r74m-٢: الاسم حيًّا · ex-member للمحذوف */
  let html = '', total = 0;
  rows.forEach(function(list){ const cards = []; const __cid = String(list.cityId || ''); Object.keys(list.categories || {}).forEach(function(catId){ ((list.categories[catId] || {}).places || []).forEach(function(p, i){ if (!p.source || !p.source.ownerId) return; const isCur = !!curSet[p.source.ownerId]; if (isCur !== fromCurators) return;
        const __cat = plCatsAll().find(function(c){ return c.id === catId; }) || { id: catId, name: catLabelOf(catId) }; const __acts = plMineActions(__cid, __cat, p, i, isBookmarkedPlace(p)).map(function(a){ if (!a || !a.on) return a; return Object.assign({}, a, { on: "plSavedRun('" + attrStr(__cid) + "', function(){ return " + a.on + "; })" }); }); /* r74m-٢ (قرار المالك ١١ أكتوبر): النسخة بأفعال مكاني كلها — كل فعل ينتقل إلى مدينتها أولًا */
        cards.push(placeCardHtml(p, 'mine', { cat: { id: catId }, index: i, actions: __acts, extraLines: '<div class="pc-lab">Category</div><div class="pc-val" dir="auto">' + escapeHtml(catLabelOf(catId)) + '</div>' })); }); });
    if (cards.length){ total += cards.length; html += placeGroupHtml(list.cityName || list.cityId, cards.length, '', cards.join('')); } });
  plSetSrcTitle(total);
  body.innerHTML = html || '<div class="mp-empty">' + (fromCurators ? '⭐<br>Places you save from curators land here — with credit.' : '🌍<br>Places you save from the community land here — with credit.') + '</div>';
}
/* ═══ r117-أ (قواعد v3.16): «saved by» — سجلي copies/<uid>__p_<عدّاد> يطابق علامات نسخي (source.cnt = معرّف العدّاد، لا الرابط: نسخة عُدّل رابطها تبقى على عدّادها) ═══
   الباب العام savedBySaved يُنادى بعد كل حفظ ناجح لقائمة مدينة (saveMyCityList) بمعرّف المدينة وعلاماتها كما كُتبت — يلتقطهما الحفظ قبل الكتابة، فتبديل المدينة والحفظ جارٍ لا يخلط مدينتين (المراجعة المستقلة الثانية) —
   ويقارنها بأساس تلك المدينة (savedByBases[مدينة]: علاماتها عند آخر تحميل أو حفظ):
     علامة غابت عن القائمة ⇒ −١ وحذف سجلي (حذف مكان · حذف بلدة · إزالة مكرّرات · نقل إلى Addresses · استبدال … كل مسار يمرّ بالحفظ، ما وُجد منه وما سيُكتب — المراجعة الأولى وجدت سبعة مسارات بلا إطلاق)؛
     علامة ظهرت (تراجع أعاد نسخة · دمج جهاز آخر) ⇒ تُعدّ من جديد إن لم يكن سجلي قائمًا. ما عدّته saveOthersPlace للتوّ (savedByFresh) لا يُفحص ثانية.
   الحفظ الفاشل أو المتخطّى لا يطابق شيئًا. كل عمل على العدّادات (عدّ · إطلاق · إعادة) يجري على طابور واحد (savedByQueue) فلا يتسابق اثنان على المكان نفسه. فشل عابر في الإطلاق يبقى معلّقًا للحفظ التالي في الجلسة (savedByPending).
   أدوات المدينة (دمج · فصل · نقل مكان) تكتب القائمتين مباشرة ثم تعيد التحميل: الأساس يُعاد بلا مطابقة (النسخ انتقلت والسجل واحد)؛ والتراجع عنها يمرّ بـsavedByRecount (ما أعاده التراجع بعد حذف يُعدّ من جديد).
   حدّ معلن: المطابقة لقائمة المدينة الواحدة — الرابط نفسه محفوظًا في مدينتين يُطلَق سجله الواحد بخروجه من إحداهما. */
const savedByFresh = {}; const savedByPending = {}; const savedByBases = {}; let savedByChain = Promise.resolve();
function savedByMarks(cats){ const out = {}; Object.keys(cats || {}).forEach(function(k){ ((cats[k] || {}).places || []).forEach(function(q){ const id = q && q.source && q.source.cnt; if (typeof id === 'string' && /^[a-f0-9]{16}$/.test(id) && !out[id]) out[id] = { url: q.url || '', name: q.name || '', cityId: (q.source && q.source.cityId) || '' }; }); }); return out; }
function savedByQueue(fn){ const p = savedByChain.then(fn); savedByChain = p.catch(function(e){ mpSwallow(e, 'saved-by'); }); return p; } /* الطابور الواحد: يعيد وعد العمل نفسه؛ خطأ عمل لا يوقف ما بعده */
function savedByReset(){ Object.keys(savedByBases).forEach(function(k){ delete savedByBases[k]; }); Object.keys(savedByFresh).forEach(function(k){ delete savedByFresh[k]; }); Object.keys(savedByPending).forEach(function(k){ delete savedByPending[k]; }); } /* حساب آخر في التبويب نفسه: لا أساس ولا معلَّق من سابقه */
function savedByRebase(cityId, cats){ if (cityId) savedByBases[cityId] = savedByMarks(cats); } /* عند اكتمال تحميل القائمة: الأساس علاماتها كما في المخزن — لا مطابقة */
function savedBySaved(cityId, marks){ const prev = savedByBases[cityId] || null; savedByBases[cityId] = marks || {}; return prev ? savedBySync(prev, savedByBases[cityId]) : savedByChain; }
function savedByDropAll(uid, items){ /* items: { id: { url, name, cityId } } — بالتتابع؛ يعيد عدد ما نقص. خطأ عابر (null) يبقى معلّقًا للحفظ التالي */ let n = 0; let ch = Promise.resolve(); Object.keys(items).forEach(function(id){ const it = items[id]; ch = ch.then(function(){ return mpTrack.savedByDrop(uid, id, it.url, it.name, it.cityId).then(function(done){ if (done === null) savedByPending[id] = it; else { delete savedByPending[id]; if (done) n++; } }); }); }); return ch.then(function(){ return n; }); }
function savedByBackAll(uid, items){ let n = 0; let ch = Promise.resolve(); Object.keys(items).forEach(function(id){ const it = items[id]; ch = ch.then(function(){ return mpTrack.savedByBack(uid, id, it.url, it.name, it.cityId).then(function(done){ if (done) n++; }); }); }); return ch.then(function(){ return n; }); }
function savedBySync(b, a){ /* b · a: خريطتا علامات (savedByMarks) قبل وبعد */ if (!currentUser || !b) return savedByChain; const uid = currentUser.uid; a = a || {};
  const gone = {}; Object.keys(b).forEach(function(id){ if (!a[id]) gone[id] = b[id]; }); Object.keys(savedByPending).forEach(function(id){ if (!a[id] && !gone[id]) gone[id] = savedByPending[id]; else if (a[id]) delete savedByPending[id]; });
  const back = {}; Object.keys(a).forEach(function(id){ if (!b[id] && !savedByFresh[id]) back[id] = a[id]; }); Object.keys(savedByFresh).forEach(function(id){ if (a[id]) delete savedByFresh[id]; });
  if (!Object.keys(gone).length && !Object.keys(back).length) return savedByChain;
  return savedByQueue(function(){ return savedByDropAll(uid, gone).then(function(){ return savedByBackAll(uid, back); }); }).catch(function(){}); }
/* قائمة مدينة حُذف مستندها كله (Clear my list · حذف المدينة · حذف الحساب): نسخها المعلَّمة تُطلق صراحةً — لا حفظ يمرّ به الباب العام. يعيد عدد ما نقص. */
function savedByRelease(gone){ if (!currentUser) return Promise.resolve(0); const uid = currentUser.uid; const items = savedByMarks({ x: { places: (gone || []).filter(Boolean) } }); return savedByQueue(function(){ return savedByDropAll(uid, items); }).catch(function(){ return 0; }); }
/* تراجع أدوات المدينة أعاد مستندات كما كانت (cmUndoLast): كل علامة فيها يُتحقَّق سجلها — القائم يبقى (دمج · فصل · نقل: النسخ لم تُطلق) والغائب يُعدّ من جديد (حذف بلدة · إزالة مكرّرات: أُطلقت عند الحذف). */
function savedByRecount(docs){ if (!currentUser) return Promise.resolve(0); const uid = currentUser.uid; const items = {}; Object.keys(docs || {}).forEach(function(k){ const m = savedByMarks((docs[k] || {}).categories); Object.keys(m).forEach(function(id){ if (!items[id]) items[id] = m[id]; }); }); if (!Object.keys(items).length) return Promise.resolve(0); return savedByQueue(function(){ return savedByBackAll(uid, items); }).catch(function(){ return 0; }); }
/* نسخ مدينة كاملة تحمل علامة — تُجمع قبل حذف قائمتها (من الذاكرة إن كانت هي المحمَّلة، وإلا بقراءة واحدة) وتُطلق بعد نجاح الحذف */
async function savedByGather(cityId){ if (!currentUser) return []; let cats = null; try{ cats = (myCityListLoadedFor === cityId && myCityListData) ? myCityListData.categories : ((await mpData.cityLists.get(currentUser.uid, cityId)) || {}).categories; }catch(e){ mpSwallow(e, 'saved-by gather'); }
  const out = []; Object.keys(cats || {}).forEach(function(k){ ((cats[k] || {}).places || []).forEach(function(q){ if (q && q.source && q.source.cnt) out.push(q); }); }); return out; }
/* حذف الحساب: نسخ كل مدينة تحمل علامة تُطلق من قوائمي نفسها (قراءة مستند بمعرّفه — لا استعلام)، قبل حذف القوائم. شبكة ثانية بجانب copies.removeMine: تلك تعتمد استعلامًا على سجلاتي لم يُقَس على الخادم الحي؛ وما أطلقته إحداهما لا تجده الأخرى (السجل حُذف) فلا نقص مرتين. يعيد عدد ما نقص. */
async function savedByReleaseCities(cityIds){ let n = 0; for (const cid of (cityIds || [])){ try{ n += await savedByRelease(await savedByGather(cid)); }catch(e){ mpSwallow(e, 'saved-by cascade'); } } return n; }
async function saveOthersPlace(ownerUid, cityId, catId, placeId){ if (currentUser && !mpAccountGate()) return; /* r120: النسخ يكتب في قائمتي ومدني — قبل أي سجل */ // ز-١-ب: نسخة بإسناد إلى قائمتي — المدينة نفسها (قياسية أو خاصة تُنشأ باسمها) · الفرعي نفسه · الاسم والرابط والمنطقة وPicks/Note والهوية إن وُجدت
  if (!currentUser){ openAuthModal(); return; }
  if (currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; } /* r117 (المراجعة المستقلة): كان الموقوف يمرّ بكتابات مرفوضة كلها قبل أن يفشل الحفظ */
  let src = null, cityName = cityId, ownerName = 'a user', srcPublic = false; try{ const d = await mpData.cityLists.get(ownerUid, cityId); srcPublic = !!(d && d.public === true); /* r115 (مراجعة مستقلة): عدّاد «saved by» مقروء للجميع باسم المكان ورابطه — لا يُكتب إلا لمكان من قائمة عامة (قائمة مشارَكة بالاسم تبقى بين صاحبها ومن شاركه) */ cityName = (d && d.cityName) || cityId; ownerName = (d && d.nickname) || ((curators || []).find(function(c){ return c.uid === ownerUid; }) || {}).nickname || 'a user'; src = ((((d || {}).categories || {})[catId] || {}).places || []).find(function(q){ return (q.id || hashUrl(q.url || '')) === placeId; }); }catch(e){ mpSwallow(e, 'copy place'); }
  if (!src){ showToast('Could not read this place'); return; }
  if (!allCities().find(function(c){ return c.id === cityId; })){ if (!Array.isArray(userListData.customCities)) userListData.customCities = []; if (!userListData.customCities.find(function(c){ return c.id === cityId; })){ userListData.customCities.push({ id: cityId, name: cityName, country: '' }); try{ await saveUserListGeneral(); }catch(e){} } } // مدينة خاصة عند صاحبها → تُنشأ عندي بالاسم نفسه
  const prevCity = cityListCityId; if (cityListCityId !== cityId){ cityListCityId = cityId; await loadMyCityList(cityId); }
  if (Object.keys((myCityListData && myCityListData.categories) || {}).some(function(k){ return ((myCityListData.categories[k] || {}).places || []).some(function(q){ return q && q.source && q.source.ownerId === ownerUid && q.source.placeId === placeId && (q.source.cityId || cityId) === cityId; }); })){ /* بصاحبه ومدينته ومكانه — لا بتصنيفه: صاحبه قد ينقله إلى تصنيف آخر (المراجعة المستقلة ٢٠ — قيس: شرط التصنيف خزّنه مرتين) */ myCopiedPlaces[ownerUid + ':' + cityId + ':' + catId + ':' + placeId] = true; showToast('Already in My List · ' + cityName); if (prevCity !== cityId){ cityListCityId = prevCity; if (prevCity) await loadMyCityList(prevCity); } if (typeof renderCommunityModal === 'function' && currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Curators') renderCuratorsBody(); if (currentTab === 'Places') renderPlacesMine(); return; } /* r120 (ق١١-١٧-٠٣ · المراجعة المستقلة ١٨ — قيس): النسخة في قائمتي من قبل (بقيت «Unsaved» ثم حُفظت · أو نُسخت في جلسة سابقة و«قائمتي» على مدينة أخرى) — ضغطة ثانية كانت تخزّن المكان مرتين */
  const dst = userEnsurePlaces(catId); dst.active = true;
  const __sb = (srcPublic && src.url) ? await savedByQueue(function(){ return mpTrack.savedBy(currentUser.uid, src.url, src.name || 'Place', cityId); }) : null; /* r115-د (٢) · r117-أ: «saved by» — من قائمة عامة ولمكان برابط؛ يُعدّ قبل الحفظ ليحمل الحفظ نفسه علامته، ويُعاد إن فشل الحفظ. السجل المربوط بالعدّاد هو الحكم: حافظ واحد = واحد مهما تعدّدت مصادره */
  const copy = { id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: src.name || 'Place', url: src.url || '', area: src.area || '', picks: Array.isArray(src.picks) ? src.picks.slice(0, 6) : [], note: src.note || '', source: { ownerId: ownerUid, ownerName: ownerName, cityId: cityId, catId: catId, placeId: placeId, at: Date.now() } };
  if (src.geo && typeof src.geo.lat === 'number') copy.geo = { lat: src.geo.lat, lng: src.geo.lng, source: src.geo.source || 'overture' }; if (src.openId) copy.openId = src.openId;
  if (__sb){ copy.source.cnt = __sb.id; savedByFresh[__sb.id] = 1; } /* النسخة تحمل معرّف عدّادها (عُدّت الآن أو يغطّيها سجلي القائم) — حذف آخر نسخة تحمله يُنقص العدّاد واحدًا · savedByFresh: عُدّت للتوّ فلا يفحصها الباب العام ثانية */
  dst.places.push(copy);
  const __r = await plSaveAsk(); /* r120 (ق١١-١٧-٠٣ · أ-٣ · أ-٤ — قيس): الباب السادس. كان كل فشل يسحب النسخة: بعد «Keep» تزول والعلامة «Unsaved» مضاءة، وبرسالة ثانية بعد الورقة؛ و«قائمتي» تبقى على مدينة النسخة (والنجاح يعيدها إلى حيث كنت)؛ وسجل النسخة يُكتب قبل الحفظ فيبقى بلا نسخة */
  if (__r !== 'saved'){ const __draw = function(){ if (typeof renderCommunityModal === 'function' && currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Curators') renderCuratorsBody(); if (currentTab === 'Places') renderPlacesMine(); }; const __undoCount = function(){ if (!__sb) return; delete savedByFresh[__sb.id]; if (__sb.counted){ const __it = {}; __it[__sb.id] = { url: copy.url, name: copy.name, cityId: cityId }; const __u = currentUser.uid; savedByQueue(function(){ return savedByDropAll(__u, __it); }).catch(function(){}); } }; /* r117-أ: العدّ يُعاد حين لا تبقى النسخة */
    if (__r === 'away'){ __undoCount(); return; } /* الشاشة صارت مدينة أخرى: النسخة ليست عليها */
    if (__r === 'kept'){ __draw(); return; } /* «Keep»: النسخة باقية على الشاشة «Unsaved» بعلامتها وعدّها — والشاشة تبقى على مدينتها: الحفظ التالي يحملها */
    if (__r === 'none'){ const __i = dst.places.indexOf(copy); if (__i >= 0) dst.places.splice(__i, 1); showToast('Could not save'); } /* لم يبدأ الحفظ: النسخة تخرج · «Discard»: الورقة أعادت آخر محفوظ */
    __undoCount(); if (prevCity !== cityId && cityListCityId === cityId){ cityListCityId = prevCity; if (prevCity) await loadMyCityList(prevCity); } /* أ-٤: النسخة لم تبقَ — «قائمتي» تعود إلى حيث كنت، كما يفعل النجاح */
    __draw(); return; }
  try{ await mpData.copies.recordOnly(currentUser.uid, 'place', ownerUid + '_' + cityId + ':' + catId + ':' + placeId); }catch(e){ mpSwallow(e, 'copy record'); } /* سجل النسخة بمصدرها (القاعدة ترفض إنشاءه مرتين — نسخة ثانية من المصدر نفسه لا تسجَّل) */ /* أ-٣: بعد حفظ ناجح — لا سجل بلا نسخة */
  myCopiedPlaces[ownerUid + ':' + cityId + ':' + catId + ':' + placeId] = true;
  try{ mpTrack.statsList(ownerUid + '_' + cityId, 'copy_from', { daily: true }); mpTrack.statsCurator(ownerUid, 'save'); if (src.url) mpTrack.statsPlaceList(ownerUid + '_' + cityId, src.url, 'save'); mpTrack.hit('place_save'); }catch(_){} /* r121 (أ-١٤ · أ-١٧ · أ-١٨): الحفظ اليومي لكل حساب لا للموثَّق وحده · ومفتاح الحفظ على مستند المكان في قائمته · وحدثه */ /* ب-٢-١ (قرار ١٠-٠٩-١١ أ): نسخ مكان يُعدّ على قائمته الأم copy_from — كان يستدعي mpTrack.statsPlace غير الموجودة فلا يكتب شيئًا */
  showToast('Saved to My List · ' + cityName + ' — with credit to ' + ownerName + ' ✓');
  mpInstallAfterSave(); /* r121 (ب-٣): وحفظ مكان من قائمة غيري حفظُ مكان */
  if (prevCity !== cityId){ cityListCityId = prevCity; if (prevCity) await loadMyCityList(prevCity); }
  if (typeof renderCommunityModal === 'function' && currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Curators') renderCuratorsBody(); if (currentTab === 'Places') renderPlacesMine();
}
function cmOpenPersonCityMap(cityId, focusId){ const c = (viewingUserCities || []).find(function(x){ return x.id === cityId; }); const places = c ? Object.keys(c.categories || {}).flatMap(function(k){ return ((c.categories[k] || {}).places || []); }) : []; openContextMap(places, ((viewingUserData && viewingUserData.nickname) || 'User') + ' · ' + (c ? c.name : ''), focusId); }
async function openGeoStep(place){
  if (window.__geoAuto){ plGeoResult = window.__geoAuto === 'confirm' ? { geo: { lat: 24.7, lng: 46.7, source: 'user_pin' }, openId: null } : { geo: null, openId: null }; plGeoConfirmed = true; return; } /* r100-ب: لا نداء متداخل — المستدعي يكمل */ // قناة المحاكاة (لا واجهة)
  const bd = document.getElementById('geoBackdrop'); if (!bd) { plGeoConfirmed = true; return; } /* r100-ب */
  document.getElementById('geoTitle').textContent = place.name || 'Place'; document.getElementById('geoStatus').textContent = 'Finding it on the map…'; document.getElementById('geoCands').innerHTML = ''; geoPick = null; geoCands = [];
  bd.classList.add('show');
  const g = plTownGeo || await cityGeoOf(cityListCityId); // ز-١-ج-٢: مركز المدينة ونصف قطرها من المعجم · r84-3: أو مركز البلدة المجاورة حين اختار «keep under · outside» (المكان خارج نطاق المدينة فلا يُطابَق بمركزها)
  let res = { candidates: [] }, timedOut = false; try{ res = await mpData.geo.match(cityListCityId, place.name, plResolvedAddr || place.area || '', g); }catch(e){ timedOut = true; mpSwallow(e, 'match'); }
  let known = null; const idKey = mpData.identity.keyOf(cityListCityId, place.name); try{ known = await mpData.identity.get(idKey); }catch(_){} // سجل الهوية: موضع مصدَّق سابقًا
  if (known && typeof known.lat === 'number'){ const kc = { id: known.openId || ('mp:' + idKey), name: place.name + ' · confirmed', addr: '', lat: known.lat, lng: known.lng, score: 1, known: true }; res.candidates = [kc].concat((res.candidates || []).filter(function(c){ return !(Math.abs(c.lat - kc.lat) < 0.0005 && Math.abs(c.lng - kc.lng) < 0.0005); })); if (!res.auto) res.auto = kc; }
  geoBanned = (typeof tkGeoBanned === 'function') && tkGeoBanned(res); if (geoBanned){ res.auto = null; } /* r85 (ضوابط المحتوى §١): مرشَّح أكيد بفئة ممنوعة → لا اقتراح يُثبَّت؛ Skip يبقى (ليس هذا المكان) */
  geoCands = (res.candidates || []).slice(0, 3); const auto = res.auto || null; geoPick = (place.geo && typeof place.geo.lat === 'number') ? { lat: place.geo.lat, lng: place.geo.lng, id: place.openId || null, name: place.name, addr: place.area || '', keep: true } : (auto || geoCands[0] || null);
  const center = geoPick ? [geoPick.lat, geoPick.lng] : (g ? [g.lat, g.lng] : [24.7136, 46.6753]);
  if (geoBanned){ geoPick = null; } document.getElementById('geoStatus').textContent = geoBanned ? tkGuidelineMsg() : (geoPick && geoPick.keep) ? 'Your saved pin — drag to move (Remove pin lives in Move pin on the map).' : (auto && auto.known) ? 'Pinned before by MyPickz users — confirm or drag.' : auto ? 'Is this the place? Confirm or drag the pin.' : (geoCands.length ? 'Pick the right one, or drag the pin.' : (res.noData ? 'No place suggestions for this city yet — drop the pin.' : (timedOut ? 'Suggestions are slow right now — drop the pin, or skip.' : 'Not found in our data — drag the pin to where it is, or skip.')));
  document.getElementById('geoCands').innerHTML = geoCands.map(function(c, i){ return '<button type="button" class="chip geo-cand' + (geoPick && geoPick.id === c.id ? ' on' : '') + '" onclick="geoChoose(' + i + ')">' + (i + 1) + ' · ' + escapeHtml(c.name) + (c.addr ? ' <span class="dim">' + escapeHtml(c.addr) + '</span>' : '') + '</button>'; }).join('');
  const el = document.getElementById('geoMap'); if (geoMap){ geoMap.remove(); geoMap = null; }
  try{ geoMap = await mpMap.create(el, { center: center, zoom: geoPick ? 16 : 14 }); }catch(e){ document.getElementById('geoStatus').textContent = 'Map could not load — you can skip.'; return; } // خ-٢: خرائطنا
  geoCands.forEach(function(c, i){ geoMap.marker([c.lat, c.lng], { label: i + 1, onClick: function(){ geoChoose(i); } }); });
  geoPin = geoMap.marker(center, { draggable: true, onDrag: function(ll){ geoPick = { lat: ll.lat, lng: ll.lng, id: null, name: place.name, addr: '', dragged: true }; document.getElementById('geoStatus').textContent = 'Pin placed by you.'; document.querySelectorAll('.geo-cand').forEach(function(b){ b.classList.remove('on'); }); geoShowArea(ll.lat, ll.lng, 'Pin placed by you'); } }); // خ-٤: ما تحت الدبوس والحي يظهران فور السحب
  setTimeout(function(){ geoMap.resize(); }, 60);
}
function geoChoose(i){ const c = geoCands[i]; if (!c) return; geoPick = Object.assign({}, c); if (geoPin) geoPin.setLatLng([c.lat, c.lng]); if (geoMap) geoMap.setView([c.lat, c.lng], 16); document.querySelectorAll('.geo-cand').forEach(function(b, k){ b.classList.toggle('on', k === i); }); document.getElementById('geoStatus').textContent = 'Selected ' + (i + 1) + ' — confirm or drag.'; geoShowArea(c.lat, c.lng, 'Selected ' + (i + 1) + ' — confirm or drag'); }
async function geoConfirm(){ return mpBusyRun('place-save', geoConfirmRun, '#plSaveBtn, #plDeleteBtn'); } /* r100-ب: التأكيد والبحث عن الحي والهوية والحفظ تحت مفتاح واحد — Save أثناءها يُتجاهل */
async function geoConfirmRun(){
  if (geoBanned && !(geoPick && geoPick.dragged)){ showToast(tkGuidelineMsg()); return; } /* r85: لا تثبيت على مرشَّح ممنوع — إلا دبوسًا سحبه المستخدم بنفسه */
  if (!geoPick){ showToast('Drag the pin to the place, or skip'); return; }
  const src = geoPick.dragged ? 'user_pin' : (geoPick.keep ? ((myCityListData && plEdit && (userGetEntry(plEdit.catId).places || [])[plEdit.index] || {}).geo || {}).source || 'user_pin' : 'overture');
  plGeoResult = { geo: { lat: +geoPick.lat.toFixed(5), lng: +geoPick.lng.toFixed(5), source: src }, openId: geoPick.dragged ? null : (geoPick.id || null), rv: (!geoPick.dragged && geoPick.cat && typeof tkCatWatch === 'function' && tkCatWatch(geoPick.cat)) ? String(geoPick.cat) : '' }; /* r120 (ق١١-٢٤-١٥): تثبيت يدوي على مطابقة تصنيفها ملتبس — يُثبَّت، ويُرسل تنبيهه عند الحفظ */
  plGeoConfirmed = true; closeModalById('geoBackdrop'); if (plGeoResult && plGeoResult.geo && plView === 'map') plMapFocus = { lat: plGeoResult.geo.lat, lng: plGeoResult.geo.lng };
  try{ if (plGeoResult && plGeoResult.geo){ const ar = document.getElementById('plArea'); if (ar && (!ar.value.trim() || ar.value === plAreaAuto)){ const a = (await tkAreaFor(cityListCityId, plGeoResult.geo.lat, plGeoResult.geo.lng)).area; if (a){ ar.value = a; plAreaAuto = a; } } } }catch(e){ mpSwallow(e, 'area'); } /* r96: الدالة الواحدة */ // خ-٤: الحي من الموضع — لا يستبدل ما كتبه المستخدم
  try{ if (currentUser && plGeoResult && plGeoResult.geo){ const nm = (document.getElementById('plName') || {}).value || ''; const key = mpData.identity.keyOf(cityListCityId, nm); let prev = null; try{ prev = await mpData.identity.get(key); }catch(_){} const far = prev && typeof prev.lat === 'number' && geoDistM(prev, plGeoResult.geo) > 1000; if (!far){ const rec = { lat: plGeoResult.geo.lat, lng: plGeoResult.geo.lng, source: plGeoResult.geo.source === 'user_pin' ? 'user_pin' : 'overture', n: nm.slice(0, 120), cityId: String(cityListCityId || '').slice(0, 40), at: Date.now() }; if (plGeoResult.openId && /^ovt:/.test(plGeoResult.openId)) rec.openId = plGeoResult.openId.slice(0, 80); await mpData.identity.put(key, rec); } } }catch(e){ mpSwallow(e, 'identity'); } // v3.11: آخر مؤكِّد يفوز — إلا إن ابتعد > ١ كم عن المسجَّل
  await savePlPlaceRun(true);
}
function geoDistM(a, b){ const R = 6371000, t = function(x){ return x * Math.PI / 180; }; const dLat = t(b.lat - a.lat), dLng = t(b.lng - a.lng); const q = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(t(a.lat)) * Math.cos(t(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2); return 2 * R * Math.asin(Math.sqrt(q)); }
let geoAreaSeq = 0;
async function geoShowArea(lat, lng, prefix){ // خ-٤: ما تحت الدبوس (أقرب مكان · الشارع من بلاطاتنا) + الحي من حدود الأحياء — يُعرض بسطر الحالة قبل التأكيد
  const seq = ++geoAreaSeq; const near = (geoMap && geoMap.featuresAt) ? geoMap.featuresAt([lat, lng]) : { poi: '', road: '' }; const st = document.getElementById('geoStatus');
  const parts = []; if (near.poi) parts.push('near ' + near.poi); if (near.road) parts.push(near.road); if (st) st.textContent = prefix + (parts.length ? ' · ' + parts.join(' · ') : '') + '.';
  const a = (await tkAreaFor(cityListCityId, lat, lng)).area; if (seq !== geoAreaSeq) return; if (a) parts.push('📍 ' + a); /* r96 */ if (st) st.textContent = prefix + (parts.length ? ' · ' + parts.join(' · ') : '') + '.';
}
function geoHere(){ // ز-١-ج-٢: موضع الجهاز بإذن المتصفح → دبوس user_pin (لا طرف ثالث)
  if (!navigator.geolocation){ showToast('Location is not available on this device'); return; }
  navigator.geolocation.getCurrentPosition(function(pos){ const ll = [pos.coords.latitude, pos.coords.longitude]; geoPick = { lat: ll[0], lng: ll[1], id: null, dragged: true }; if (geoPin) geoPin.setLatLng(ll); if (geoMap) geoMap.setView(ll, 17); document.getElementById('geoStatus').textContent = 'Pinned at your location — confirm.'; document.querySelectorAll('.geo-cand').forEach(function(b){ b.classList.remove('on'); }); geoShowArea(ll[0], ll[1], 'Pinned at your location — confirm'); }, function(){ showToast('Location permission denied — drag the pin instead'); }, { enableHighAccuracy: true, timeout: 8000 });
}
function geoBack(all){ /* r75c (البند ١٠): Back يغلق خطوة الخريطة ويعود إلى النموذج بلا حفظ · ✕ (all) يلغي النموذج كله — زر Remove pin القديم زال: الإزالة بوضع الدبوس الثابت (plPinRemove · r75b) */
  closeModalById('geoBackdrop'); plGeoConfirmed = false; plGeoResult = null; if (geoMap){ try{ geoMap.remove(); }catch(_){} geoMap = null; }
  const form = document.getElementById('plPlaceBackdrop'); if (all || !(form && form.classList.contains('show'))) closePlPlaceModal();
}
async function geoSkip(){ return mpBusyRun('place-save', geoSkipRun, '#plSaveBtn, #plDeleteBtn'); } /* r100-ب */
async function geoSkipRun(){ if (plView === 'map'){ const c = geoPick || null; if (c) plMapFocus = { lat: c.lat, lng: c.lng }; else if (geoMap && geoMap.map && geoMap.map.getCenter){ try{ const ce = geoMap.map.getCenter(); plMapFocus = { lat: ce.lat, lng: ce.lng }; }catch(_){} } } /* خ-٤: Skip يبقي الخريطة على موضع الدبوس كما ✓ */ plGeoResult = { geo: null, openId: null }; plGeoConfirmed = true; closeModalById('geoBackdrop'); await savePlPlaceRun(); }
async function savePlPlace(){ return mpBusyRun('place-save', savePlPlaceRun, '#plSaveBtn, #plDeleteBtn'); } /* r100-ب: المفتاح يغطي الحفظ كله — نقرة ثانية تُتجاهل وزرا الحفظ والحذف معطَّلان */
let plSaveTgt = null; /* r120 (ب-١٨ · ب-١٩ · ق١١-١٧-١٧ — المراجعة ٢٨): المكان الذي يحرّره الحفظ الجاري، بهويته — يُمسك قبل خطوة الخريطة ويُحلّ من جديد بعدها */
async function savePlPlaceRun(cont){
  if (currentUserSuspended){ showToast("Your account is suspended — you can't save changes"); return; }
  const name = mpStripBidi(document.getElementById('plName').value).trim(); // ب-٥
  if (mpStripTags(name) !== name){ showToast("Names can't contain < or > tags"); return; } /* r100-ج: رفض لا تعديل صامت */
  const url = document.getElementById('plUrl').value.trim();
  if (!plModalCat){ showToast('Pick a sub-category first'); try{ catPairToggle('plModal', 'sub'); }catch(_){} return; } /* r94 (ق١٠-٢٩-٠٦): بعد اختيار قسم لمكان بتصنيف قديم يُمسح القديم — فالحفظ يطلب الفرعي ويفتحه (تحرير الحقول بلا مساس بالتصنيف يبقى ممكنًا) */
  if (!name || !url){ showToast('Name and Google Maps link are required'); return; }
  if (!isGoogleMapsUrl(url)){ showToast('Only Google Maps links are allowed'); return; } /* r100-ج: كان الرابط غير الصالح يُحذف مع المكان كله عند الحفظ */
  if (!(mpLenOk('plName', MP_LIMITS.name) & mpLenOk('plArea', MP_LIMITS.area) & mpLenOk('plNote', MP_LIMITS.note) & mpLinesOk('plPicks', MP_LIMITS.picks, MP_LIMITS.pick))) return; /* r100-ج: رسالة قبل الحفظ — لا اقتطاع صامت (& لا && كي تُعلَّم كل الخانات المتجاوزة) */
  // عقد المكان الجديد بحقوله الفارغة — الحقول حاضرة دائمًا ولو فارغة
  const __gone = function(){ plGeoConfirmed = false; plGeoResult = null; plSaveTgt = null; showToast('That place is no longer in the list — nothing was saved'); closePlPlaceModal(); renderPlacesMine(); };
  let ed = null; /* r120 (ب-١٨ · ب-١٩): هدف هذا الحفظ نسخة محلية محلولة بهوية المكان — ✕ على النافذة (plEdit = null) أو ترتيب يتبدّل (حذف بطاقة فوقه · نقل تصنيف) لا يبدّلانه */
  if (cont === true){ const h = plSaveTgt; if (h){ ed = plWhere(h.obj); if (!ed){ __gone(); return; } } } /* تتمة بعد خطوة الخريطة: المكان الذي أُمسك عند فتحها، حيث هو الآن — كان يُقرأ بترتيبه القديم فيُكتب على مكان آخر (قيس)، أو يصير الحفظ إضافة مكرّرة بعد ✕ (قيس) */
  else { const w = plEditNow(); if (w === false){ __gone(); return; } ed = w; }
  const orig = ed ? ((userGetEntry(ed.catId).places || [])[ed.index] || null) : null; const __was = !!orig;
  const place = orig ? Object.assign({}, orig) : {}; /* r120 (ب-٢١ · ق١١-١٧-٢٣ — قيس · المراجعة ٢٩): الحفظ يعدّل نسخة، وتوضع مكان الأصل عند الكتابة وحدها — كان يكتب الاسم والرابط والحي في المكان الحيّ قبل خطوة الخريطة، فإلغاؤها يترك ما أُلغي في الذاكرة ويخزّنه أول حفظ لاحق */
  if (cont !== true) plSaveTgt = __was ? { obj: orig } : null;
  place.id = place.id || ('place_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8));
  place.name = name; place.url = url;
  const __arWas = String(place.area || '').trim();
  place.area = mpFixAreaDot(mpStripBidi(document.getElementById('plArea').value).trim()); // ب-٦
  if (place.area !== (ed ? plAreaWas : '')){ if (place.area) place.areaBy = 'user'; else delete place.areaBy; } /* r87-4 (البند ٤): ما كتبه المستخدم في Area يُوسم فلا يستبدله الدبوس · تفريغها يعيدها للآلي */
  const __plus = String((document.getElementById('plPlusCode') || {}).value || '').trim(); const __hadPin = !!(ed && place.geo && typeof place.geo.lat === 'number'); const __plusSame = __hadPin && __plus.replace(/\s+/g, ' ').trim().toUpperCase() === String(plPlusWas || '').replace(/\s+/g, ' ').trim().toUpperCase(); if (__hadPin && !plGeoConfirmed && url === plUrlWas && (__plusSame || !__plus)){ plGeoConfirmed = true; plGeoResult = null; } /* r87-3 (ملاحظة المالك ١٦:١٠ البند ٣): تحرير مكان مثبَّت بلا تغيير الرابط ولا الرمز → لا خطوة دبوس ولا مساس به */ if (__plus && !plGeoConfirmed && !__plusSame){ const __pt = await tkPlusPoint(__plus, await plPlusRef()); /* r102-أ: مكان خارج المدينة → مرجع الرمز القصير بلدته لا المدينة */ if (!__pt || __pt.err){ const __msg = (__pt && __pt.err) || 'Plus code not recognised'; showToast(__msg); plPlusErrShow(__msg + ' — nothing was saved. Fix the code or clear the field.'); return; } plPlusErrShow(''); plGeoResult = { geo: Object.assign({ lat: +(+__pt.lat).toFixed(5), lng: +(+__pt.lng).toFixed(5), source: 'user_paste', via: __pt.how }, (__pt.how === 'code' && __pt.ref) ? { ref: String(__pt.ref).slice(0, 60) } : {}), openId: null }; /* r107-ب: رمز قصير — نحفظ حول أي بلدة فُكّ */ plGeoConfirmed = true; try{ logTiming('PLUS CODE PIN · ' + cityListCityId + ' · 1 pins · source user_paste via ' + __pt.how + ' · add place · your account only'); }catch(_){} } /* r87: خانة Plus code في الإضافة/التحرير → نقطة دقيقة بلا خطوة الخريطة */
  if (!plGeoConfirmed){ if (!ed && typeof TK_NAME_WARN !== 'undefined' && TK_NAME_WARN.test(name)) showToast('Heads-up: bars, nightlife, alcohol, hookah and gambling places are outside the content guidelines'); plGeoConfirmed = false; await openGeoStep(place); if (!plGeoConfirmed) return; } /* r100-ب: الخريطة مفتوحة → geoConfirm/geoSkip يعودان بنداء جديد؛ القناة الآلية تضع العلم ونكمل هنا */ /* r85: تحذير بالاسم بلا منع */ // ز-١-ب: خطوة الخريطة بملء الشاشة — تعود إلى الحفظ بعد التأكيد/التخطي
  let __farOut = false; if (plGeoResult && plGeoResult.geo && !plModalTown){ const __far = await plFarAsk(plGeoResult.geo); if (__far === 'stop'){ plGeoConfirmed = false; plGeoResult = null; return; } __farOut = __far === 'outside'; } /* r107-ب (ق١١-١٠-٠٢): دبوس بعيد عن مدينته بلا «Outside the city» لا يُحفظ صامتًا — يُسأل، وقبل حارس التكرار (فلا يُسقط مكرَّر ثم يُتراجع)؛ والوسم يوضع بعد أن يمرّ حارس التكرار */
  if (plGeoResult && plGeoResult.geo && typeof tkDupOf === 'function'){ const __d = tkDupOf(plGeoResult.openId || null, plGeoResult.geo, ed ? orig : null); if (__d){ const v = await tkDupSheet(__d, name); if (!v){ plGeoConfirmed = false; return; } if (v === 'mine'){ plGeoConfirmed = false; plGeoResult = null; showToast('Kept “' + (__d.p.name || '') + '” — nothing added'); closePlPlaceModal(); return; } if (v === 'replace'){ tkDupDrop(__d.p); } else if (v === 'both') tkDupBoth(place, __d); } } /* r96 (ق١٠-٣٠-٠٢): حارس التكرار في الإضافة والتحرير (الرمز · خطوة الخريطة) · r120 (ق١١-٢٥-٠٤) */
  if (__farOut){ plModalTown = true; try{ plTownChipRender(); }catch(_){} }
  plGeoConfirmed = false; try{ if (typeof tkReviewSend === 'function'){ const __w = TK_NAME_ALERT.exec(String(place.name || '')); if (__w && !tkPlaceAllowed(place, cityListCityId)) tkReviewSend('name', place, cityListCityId, '', 'name: ' + __w[0]); if (plGeoResult && plGeoResult.rv && !tkPlaceAllowed(place, cityListCityId, plGeoResult.openId)) tkReviewSend('wait', place, cityListCityId, '', plGeoResult.rv, plGeoResult.openId); } }catch(e){ mpSwallow(e, 'review alert'); } /* r120 (ق١١-٢٤-١٥): الإضافة اليدوية تنبّه كالفرز — بالاسم وبتصنيف المطابقة */ if (plGeoResult){ if (plGeoResult.geo){ place.geo = plGeoResult.geo; if (plGeoResult.openId) place.openId = plGeoResult.openId; else delete place.openId; } else if (!__hadPin){ delete place.geo; delete place.openId; } plGeoResult = null; } /* r87-3: Skip على مكان مثبَّت يُبقي دبوسه وهويته — الإزالة لها «Remove pin» وحده */
  place.updatedAt = Date.now(); /* ر٧٣-أب (٢) — قرار المالك: «Latest update places» بختم زمني لكل مكان من الآن */
  place.note = document.getElementById('plNote').value.trim();
  place.picks = String(document.getElementById('plPicks').value || '').split('\n').map(function(l){ return l.trim(); }).filter(Boolean).slice(0, MP_LIMITS.picks).map(function(n){ return { name: n }; }); // ر٧٠ح: البنية النهائية picks:[{name}] · r100-ج: ٢٠ سطرًا كالحدّ المعلن
  if (!place.picks.length) delete place.picks;
  place.flags = plModalFine ? ['fine_dining'] : []; if (!place.flags.length) delete place.flags; // ر٧٠ط: العلامات
  if (plModalTown){ const __tw = String(place.town || '').trim(); place.town = (__tw && __arWas && __tw !== __arWas) ? __tw : (place.area || __tw || name); } else { delete place.town; } /* r84-2 (١٣:٢٠): «Outside the city» — town = الحي (أو اسم المكان بلا حي) · إطفاؤه يمسح الوسم · r120 (ب-١٥ · ق١١-١٧-١٦ — قيس · المراجعة ٢٨): بلدة قائمة تخالف حيّ المكان (كما كان قبل هذا الحفظ) تبقى — هذا شكل «Merge into another city» (البلدة اسم المدينة والحي حيّ المكان)، وكان كل حفظ يكتبها من الحي فيخرج المكان من بلدته. وبلدة تطابق الحي (أُخذت منه) تتبعه كما كانت: تصحيح الحي يصحّح البلدة */
  if (plModalTop){ if (!place.topPlace || !place.topAt) place.topAt = Date.now(); place.topPlace = true; } else { delete place.topPlace; delete place.topAt; } // ر٧٢-أ-١د
  if (!ed) try{ mpTrack.statsCity(cityListCityId, 'place_added'); }catch(_){} // r72m (M4.25 ١١): إضافة لا تعديل: Top place بطابع مخزَّن للفرز (لا يُعرض)
  const verified = !!(plPasted && plPasted.url === url && plPasted.name); // أ-١٢-٤: الرابط متحقَّق حين جاء الاسم مع الرابط نفسه
  if (verified && nameSim(name, plPasted.name) < 0.45) showToast("Name doesn't match what came with the link"); // تنبيه لا منع
  if (!verified) place.linkUnverified = true; else delete place.linkUnverified;
  place.searchKey = placeSearchKey(place, plModalCat); // ر٧٠ط: مفتاح البحث المطبَّع
  if (__was){ const w2 = plWhere(orig); if (!w2){ __gone(); return; } ed = w2; } const __ix = ed ? ed.index : -1; /* r120 (ب-١٨ · المراجعة ٢٩): الموضع يُحلّ من جديد لحظة الكتابة — بهوية الكائن، ثم بمعرّفه إن أُعيد تحميل القائمة والحفظ ينتظر */
  if (ed && ed.catId !== plModalCat){
    if (typeof tkAutoFixLog === 'function') tkAutoFixLog(place, plModalCat); delete place.autoCat; /* r88 */
    userEnsurePlaces(ed.catId).places.splice(__ix, 1); // النقل بين التصنيفات
    const dst = userEnsurePlaces(plModalCat); dst.active = true; dst.places.push(place);
  } else if (ed){
    userEnsurePlaces(ed.catId).places[__ix] = place;
  } else {
    const dst = userEnsurePlaces(plModalCat); dst.active = true; dst.places.push(place);
  }
  plSaveTgt = null;
  if (!(await saveMyCityList())){ closePlPlaceModal(); renderPlacesMine(); return; } /* r100-أ: الورقة قالت كلمتها (Keep → في القائمة موسومًا Unsaved · Discard → عاد القديم) — لا toast نجاح */
  closePlPlaceModal();
  renderPlacesMine();
  showToast('Saved to My List · ' + plCityName() + ' ✓');
  if (!ed) mpInstallAfterSave(); /* r121 (ب-٣): بعد حفظ مكان جديد */
}
function deletePlPlaceFromModal(){ // ر٦٣: مسار حذف واحد — الحذف داخل التحرير يمر بمسار الصف نفسه (تأكيد واحد)
  if (!plEdit) return;
  const __at = plEditNow(); if (__at === false){ plEditGone(); return; } const c = __at.catId, i = __at.index;
  closePlPlaceModal();
  plDeleteRow(c, i);
}

// r15: نقل خلفيات النوافذ كلها لذيل الجسم عند الجاهزية — يفكّ أي محاصرة سياق تراص محتملة من الحاويات
document.addEventListener('DOMContentLoaded', function(){
  document.querySelectorAll('.modal-backdrop').forEach(function(b){ document.body.appendChild(b); });
});

// شاشة السياسة (باب مغلق): النص من مسودة v2 والضوابط v1 — يُدرج بـ٢/هـ نصًّا كاملًا؛ الآن هيكل الشاشة بعناوين البنود
let __policyBack = false;
function openPolicyModal(kind){ /* ب-٢-٢-أ٢ (المسودة v3 · ١٦): سطح ليلي بالقشرة — رأس (Back · العنوان · ✕) ومبدّل داخلي بين السياسة والضوابط */
  const body = document.getElementById('policyBody'); const isRules = kind === 'rules';
  const ttl = document.getElementById('policyTitle'); if (ttl) ttl.textContent = isRules ? '📏 Content rules' : '📄 Privacy & Terms';
  const sp = document.getElementById('policySegPolicy'), sr = document.getElementById('policySegRules'); if (sp) sp.classList.toggle('on', !isRules); if (sr) sr.classList.toggle('on', isRules);
  if (!document.getElementById('policyBackdrop').classList.contains('show')) __policyBack = !!window.__mpFromDrawer; /* Back يظهر فقط حين تُفتح من الدرج (من البوابة لا طبقة خلفها) */
  const bk = document.getElementById('policyBackBtn'); if (bk) bk.classList.toggle('hidden', !__policyBack);
  if (kind === 'rules'){
    body.innerHTML = `<p class="pmeta">Last updated: August 2026 · draft, not published</p>
      <h4>1. Prohibited places</h4><p>Nightclubs and beach clubs · venues serving alcohol · shisha lounges · gambling · adult content.</p>
      <h4>2. Prohibited practices</h4><p>Link not matching the place · fake or closed places · other people's private addresses · offensive or misleading text · disguised advertising · counter inflation.</p>
      <h4>3. On violations</h4><p>Our usual actions in the Terms apply, at our discretion.</p>`;
  } else {
    body.innerHTML = `      <div class="help-attr" id="dataAttribution"><b>Data &amp; maps attribution</b><br>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> (ODbL) · Map tiles by <a href="https://protomaps.com" target="_blank" rel="noopener">Protomaps</a><br>Place suggestions from <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noopener">Overture Maps Foundation</a> — CDLA Permissive 2.0; records sourced from Foursquare are Apache 2.0 (© Foursquare Labs, Inc.; transformed to the Overture schema)<br>City index from <a href="https://www.geonames.org" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0)<br>Pins you place are yours. Google Maps links open in Google Maps; no Google Maps data is stored. MyPickz is not affiliated with, endorsed by, or sponsored by Google; Google Maps is a trademark of Google LLC.</div><p style="font-size:11px;color:var(--ink-soft);text-align:center;">Last updated: August 2026 · draft, not published</p>
      <h4>Privacy</h4><ol style="padding-left:18px;"><li>Who we are</li><li>Data we collect</li><li>Why we collect it</li><li>What others can see</li><li>Your rights</li><li>Security</li></ol>
      <h4>Terms</h4><ol style="padding-left:18px;"><li>Your account</li><li>Content you add (Content Rules apply)</li><li>Our usual actions on violations</li><li>Limitation of liability</li><li>Changes</li></ol>
      <p class="pmeta" id="policyFaults">Problem reports: when you send “Something broke”, the app attaches a check of this device, the last error and the last actions on this device with names masked — no email and no text from your lists. You see it before it is sent. It is kept with your account, read only by you and the app owner, and deleted with the account.</p>
      <p class="pmeta">Full text is pasted here in batch ٢/هـ from the approved draft.</p>
      <p class="pmeta">City names: © <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a>, CC BY 4.0.</p>`;
  }
  document.getElementById('policyBackdrop').classList.add('show');
}
function closePolicyModal(){ document.getElementById('policyBackdrop').classList.remove('show'); }

// قرار المالك ٢٧ أغسطس: قائمة الشارة (حسابي · خروج) وتأكيد الخروج
function toggleChipMenu(){ document.getElementById('chipMenu').classList.toggle('show'); }
function closeChipMenu(){ document.getElementById('chipMenu').classList.remove('show'); }
document.addEventListener('click', (ev) => { const m = document.getElementById('chipMenu'); if (m && m.classList.contains('show') && !ev.target.closest('#chipMenu') && !ev.target.closest('#accountChipBtn')) m.classList.remove('show'); });
function resetSessionState(){ try{ mpDelRun++; mpDelFlag(false); __delReauthAt = 0; __delReauthFor = ''; }catch(_){} try{ cmUndo = null; }catch(_){} /* r120 (ق١١-٢٥-٠٦ — المراجعة ٤١، قيس): خانة Undo لا تنتقل إلى من يدخل بعده */ try{ tkUndoLast = null; }catch(_){} try{ cmFarUndo = null; }catch(_){} /* r121 (ب-١٠ — قيس): والخانتان الأخريان كذلك */ try{ tkRemovedLast = null; Object.keys(tkRemovedAway).forEach(function(c){ delete tkRemovedAway[c]; }); }catch(_){} /* r121 (ب-١٠ · ق١٢-٠١-٣١ — قيس): وذاكرة «Restore removed» — المدينة المفتوحة والمدن الأخرى */ /* r120 (المراجعة ٢٣ — قيس): سلسلة حذف تنتظر خطوة لا تُبقي علمها على من يدخل بعدها، ولا نافذة التأكيد */ try{ Object.keys(tripCopyPending).forEach(function(k){ delete tripCopyPending[k]; }); Object.keys(tripCopyUncounted).forEach(function(k){ delete tripCopyUncounted[k]; }); }catch(_){} /* الدفعة ٢: انتظار نسخ الحساب السابق لا ينتقل */ try{ mpData.ownerForget(); }catch(_){} try{ Object.keys(mpListOpened).forEach(function(k){ delete mpListOpened[k]; }); }catch(_){} /* r116-ح */ try{ msLast = null; plExportSel = null; }catch(_){} /* r116 (المراجعة ٩): لا أثر لحساب سابق */ try{ savedByReset(); }catch(_){} try{ mpData.sane.forgetNames(); }catch(_){} /* r118-و: الأسماء المتحقَّق منها تُنسى بتبدّل الحساب */ /* r117-أ: أساس علامات «saved by» وما عُلّق منها لحساب سابق لا يُطابَق عليه حساب آخر */ // r72n: كل ما يحمل بيانات حساب بالذاكرة يُصفَّر — يُستدعى عند الخروج وعند تبدّل المصادقة
  try{
    userListData = { customCities: [], customCountries: [], nickname: null, cityPlaceCounts: {}, cityPinCounts: {}, cityFromCounts: {}, following: [], placeBookmarks: {} }; cityListCityId = null; cityListCountry = null; myCityListData = null; myCityListLoadedFor = null; myCityListOldKeys = [];
    try{ localStorage.removeItem('mp_vm'); }catch(_){} /* r120 (ق١١-١٤-٠٩ · مقيس): مذكّرة «ما شاهدتُ هذا الشهر» لا تبقى على الجهاز بعد الخروج أو حذف الحساب */ Object.keys(viewBumped).forEach(function(k){ delete viewBumped[k]; }); /* r120 (ع-٣): مشاهد جديد = جلسة جديدة */ userListLoadedFor = null; mpSessionGen++; userListLoadFailed = false; __cmNickSynced = false; /* r120: جلسة جديدة — قراءات السابقة تُهمل · وعلم الفشل وعلم «اسمي كُتب في ملفي» لا ينتقلان */
    addrLoaded = false; addrData = {}; addrCities = []; sharedTrips = []; tripsLoaded = false; activeTripId = null; activeTripAdded = []; activeTripAddedRefs = []; mpShareGroups = []; mpShareGroupsLoaded = false; mpShareGroupsFor = null; __sgEnsureTried = false; if (typeof TB !== 'undefined' && TB) TB = null; /* المراجعة المستقلة (٣ · ٤): ما يخصّ الحساب يُمسح مع كل تبدّل — كان يُمسح عند الخروج وحده، فتبدّلٌ مباشر من حساب إلى آخر يُبقي عناوين الأول ومجموعاته للثاني */
    userTrips = []; currentTripId = null; tripSavesMap = {}; listBookmarksMap = {}; sharedCityLists = []; Object.keys(myCopiedLists).forEach(function(k){ delete myCopiedLists[k]; }); Object.keys(myCopiedPlaces).forEach(function(k){ delete myCopiedPlaces[k]; }); /* r119 (المراجعة المستقلة): «نسختُه» لا ينتقل من حساب إلى الذي يليه على الصفحة نفسها */
    if (typeof cmForgetSession === 'function') cmForgetSession(); /* r109: تبدّل الحساب يمسح ذاكرة الجلسة */ if (typeof plVisState !== 'undefined') Object.keys(plVisState).forEach(function(k){ delete plVisState[k]; });
    communityUsers = []; viewingUserUid = null; viewingUserData = null; viewingUserCities = []; communityUserTrips = []; communityViewingCityId = null;
    curators = null; curPage = null; curCity = null; curArchiveOf = null; personLayerOnly = null; Object.keys(curData).forEach(function(k){ delete curData[k]; }); cmSecCollapsed = {}; /* خ-٦ */
    allUsersCache = []; Object.keys(cmCache.lists || {}).forEach(function(k){ delete cmCache.lists[k]; }); Object.keys(cmCache.trips || {}).forEach(function(k){ delete cmCache.trips[k]; }); Object.keys(cmCache.places || {}).forEach(function(k){ delete cmCache.places[k]; }); /* r109 (المراجعة الثانية): رحلات السوق وأماكنه المحمَّلة لحساب لا تبقى لحساب بعده */ Object.keys(curNotesCache).forEach(function(k){ delete curNotesCache[k]; }); // r72p
    ['plBody', 'myTripsBody', 'communityBody', 'curatorsBody'].forEach(function(id){ const el = document.getElementById(id); if (el) el.innerHTML = '<div class="mp-empty mini">Loading…</div>'; });
  }catch(e){ mpSwallow(e, 'reset session'); }
}
async function confirmLogout(){ /* ب-٢-٢-أ٢ (المسودة v2-أ · ١١): ورقة سفلية بالشرط القائم نفسه */
  const formOpen = !!document.querySelector('.modal-backdrop.show:not(#dashBackdrop):not(#accountBackdrop):not(#sheetBackdrop), #placeModalBackdrop.show') || /* ب-٢-٢-أ٢: Settings والدرج والورقة ليست نماذج */ (typeof currentTripId !== 'undefined' && !!currentTripId && typeof tripViewMode !== 'undefined' && tripViewMode === false); // ر٦٩ف (N-049): التأكيد فقط حين توجد نافذة مفتوحة أو رحلة مفتوحة في وضع التعديل
  if (!formOpen || await mpConfirm('You have an open form — unsaved changes will be lost.', { title: '🚪 Log out?', ok: 'Log out', cancel: 'Stay' })){ closeAccountModal(); doSignOut(); }
}

// ٢/أ: نافذة الحساب — صارت الجزء الأعلى من الدرج (خ١)؛ تُملأ من الذاكرة (لا قراءة إضافية)
function openAccountModal(){ /* ب-٢-٢-أ٢ (المسودة v3-ج): الدرج الليلي — البطاقة باب My profile وفيها سطر الأرقام · Followers/Become a curator عبر drSyncCurator · التذييل يحمل رقم البناء */
  if (!currentUser){ openAuthModal(); return; }
  const nick = userListData.nickname || '';
  document.getElementById('accountName').textContent = nick || '—';
  document.getElementById('accountEmail').textContent = currentUser.email || '—';
  try{ if (curators === null && currentUser) mpData.profiles.curators(200).then(function(r){ curators = r; drSyncCurator(); }).catch(function(){}); else drSyncCurator(); }catch(e){} // ر٧٢-أ-١ · r120 (ق١١-٢٥-٠٢ — قيس): بعد كتابة الاسم لا قبلها — كان الاسم يُكتب فوق شارة «✧ Curator» من الفتح الثاني (قائمة المنتقين في الذاكرة فتجري المزامنة فورًا ثم يُمحى أثرها)
  const dro = document.getElementById('drawerOwner'); if (dro) dro.style.display = isOwner ? '' : 'none';
  const bl = document.getElementById('drBuild'); if (bl){ const m = String(window.__mpBuild || '').match(/M2-ID-(r\d+[a-z]?)/); bl.textContent = m ? m[1] : ''; }
  document.getElementById('accountBackdrop').classList.add('show');
}
function closeAccountModal(){
  document.getElementById('accountBackdrop').classList.remove('show');
}
function closeAccountModalOnBackdrop(ev){ if (ev && ev.target && ev.target.id === 'accountBackdrop') closeAccountModal(); }

// ٢/أ: تأكيد الهوية كوعد — يُستدعى من ٢/ب و٢/د: const ok = await requestReauth();
let reauthResolver = null;
function requestReauth(){
  return new Promise(resolve => {
    reauthResolver = resolve;
    document.getElementById('reauthPassword').value = '';
    document.getElementById('reauthError').textContent = '';
    document.getElementById('reauthBackdrop').classList.add('show'); sheetBarsHide(true); /* ب-٢-٢-أ٢ · r75d-٢: ورقة سفلية — الأشرطة تختفي */
    setTimeout(() => document.getElementById('reauthPassword').focus(), 50);
  });
}
function reauthBackdropTap(ev){ if (ev && ev.target && ev.target.id === 'reauthBackdrop') closeReauthModal(false); } /* ب-٢-٢-أ٢: النقر خارج الورقة = إلغاء */
function closeReauthModal(result){
  document.getElementById('reauthBackdrop').classList.remove('show'); sheetBarsHide(false);
  const r = reauthResolver; reauthResolver = null;
  if (r) r(result === true);
}
async function doReauthContinue(){
  const pass = document.getElementById('reauthPassword').value;
  const errEl = document.getElementById('reauthError');
  errEl.textContent = '';
  if (!pass){ errEl.textContent = 'Enter your current password'; return; }
  try{
    await mpData.auth.reauthWithPassword(pass);
    closeReauthModal(true);
  }catch(e){
    mpSwallow(e, 'reauth'); /* r100-هـ */
    const code = (e && e.code) || '';
    if (code.includes('wrong-password') || code.includes('invalid-credential') || code.includes('invalid-login-credentials')) errEl.textContent = 'Incorrect password';
    else if (code.includes('too-many-requests')) errEl.textContent = 'Too many attempts — try again later';
    else errEl.textContent = 'Could not confirm — try again';
  }
}

// ٢/أ: عين إظهار كلمة المرور
function togglePasswordVisibility(inputId, btn){
  const el = document.getElementById(inputId);
  if (!el) return;
  const show = el.type === 'password';
  el.type = show ? 'text' : 'password';
  if (btn) btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
}

