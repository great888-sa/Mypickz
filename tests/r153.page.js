(async function(){ /* r153 — جسم المحطتين (يجري داخل الصفحة): يعيد كل ما بدّله */
  const out = {}; const W = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
  const T = function(el){ return el ? el.textContent.replace(/\s+/g, ' ').trim() : null; }; const J = JSON.stringify;
  const ids = function(){ return TB ? TB.cities.map(function(c){ return c.cityId; }) : null; };
  const keep = { cc: userListData.customCities, bm: userListData.placeBookmarks, cpc: userListData.cityPlaceCounts, trips: userTrips, tab: currentTab, act: activeTripId, st: JSON.stringify(communityScreenState), ctab: communityTab, vu: viewingUserUid, vd: viewingUserData, layer: communityUserLayer, direct: cmDirect, auto: window.__mpSheetAuto, lang: helpLang, add: addCityListCity, shared: sharedCityLists, ready: userListLoadedFor, cur: curators, cu: (communityUsers || []).slice(), tao: tripAddOrigin, vuc: viewingUserCities, cvc: communityViewingCityId, lsLang: localStorage.getItem('mp_help_lang'), lsSeen: localStorage.getItem('mp_seen'), sec: Object.assign({}, (typeof cmSecCollapsed === 'object' && cmSecCollapsed) || {}), load: tbLoadPlaces, so: doSignOut, cmo: communityMarkedOnly, seen: cmCitySeen.places, pk: __pk.tbCity ? { open: __pk.tbCity.open, query: __pk.tbCity.query } : null, apk: __pk.addrModalCity ? { open: __pk.addrModalCity.open, query: __pk.addrModalCity.query } : null };
  const sheets = []; window.__mpSheetAuto = function(o){ sheets.push([o.title, o.ok, o.cancel]); return 'cancel'; };
  const tbd = document.getElementById('tripBuildBackdrop');
  const closeTB = function(){ try{ TB = null; tbd.classList.remove('show'); tbSessionClear(); }catch(_){} }; /* لا يُمسّ __pk.tbCity هنا: فتح المنشئ نفسه يطويها (يُقاس في أ-٤) */
  const rows = function(sel){ return Array.prototype.map.call(document.querySelectorAll(sel + ' .prow'), T); };
  const mk = function(n){ const a = []; for (let i = 0; i < n; i++) a.push({ id: 'q' + i, name: 'Item ' + String.fromCharCode(76 - i) }); return a; };
  const panel = function(){ return document.querySelector('#tbBody #pk_tbCity'); };
  const host = document.createElement('div'); document.body.appendChild(host); let kc;
  try{
    userTrips = []; activeTripId = null;
    /* أ-١) المكوّن المشترك: بلا حدّ افتراضي · الحد الصريح باقٍ */
    pickerRow({ id: 'r153x', items: mk(12), onPick: 'void' }); __pk.r153x.open = true; const hx = pickerRowPanel('r153x');
    pickerRow({ id: 'r153y', items: mk(12), onPick: 'void', limit: 5 }); __pk.r153y.open = true; const hy = pickerRowPanel('r153y');
    out.A1 = [(hx.match(/class="prow/g) || []).length, /more — type to narrow/.test(hx), (hy.match(/class="prow/g) || []).length, hy.indexOf('… 7 more — type to narrow') > 0]; delete __pk.r153x; delete __pk.r153y;
    /* أ-٢) منشئ الرحلة: مدني كلها بترتيب الأحرف · الكتابة تضيّق */
    const NAMES = ['Milan', 'athens', 'Zurich', 'Cairo', 'Berlin', 'Oslo', 'Lima', 'Doha', 'Rome', 'Baku', 'Kyiv', 'Nice'];
    userListData.customCities = NAMES.map(function(n, i){ return { id: 'k' + i, name: n, country: 'Xland' }; });
    closeTB(); await openTripBuilder(); await W(60);
    out.A2 = { open0: !!panel(), from: TB.from === undefined, src: TB.src, auto: TB.cityAuto === undefined };
    pickerToggle('tbCity'); out.A2.names = rows('#tbBody #pk_tbCity');
    pickerTypeOpen('tbCity', 'zzzz'); out.A2.none = rows('#tbBody #pk_tbCity'); pickerTypeOpen('tbCity', 'os'); out.A2.filter = rows('#tbBody #pk_tbCity'); pickerTypeOpen('tbCity', '');
    /* أ-٣) إضافة عنوان: المنتقي نفسه */
    addrModalRenderCityPanel(); if (!(__pk.addrModalCity && __pk.addrModalCity.open)) pickerToggle('addrModalCity'); out.A3 = rows('#addrModalCityHost #pk_addrModalCity'); pickerRowClose('addrModalCity'); addrModalRenderCityPanel();
    /* أ-٤) لا مدينة في الحساب: القائمة تُفتح بنفسها مرة واحدة */
    closeTB(); userListData.customCities = []; await openTripBuilder(); await W(60);
    out.A4 = [!!panel(), T(panel()), !!(panel() && panel().querySelector('.cta[onclick="tbAddCity()"]')), TB.cityAuto === true, !!document.getElementById('tbFromCity')];
    pickerToggle('tbCity'); out.A4.push(!!panel()); tbRender(); out.A4.push(!!panel());
    /* أ-٨) ورقة الخروج والمنشئ مفتوح (نموذج مفتوح) */
    let signedOut = false; doSignOut = function(){ signedOut = true; }; /* المحطة لا تُخرج المستخدم أبدًا */ sheets.length = 0; try{ await confirmLogout(); } finally { doSignOut = keep.so; } out.A8 = [sheets.length, J(sheets[0] || null), !!currentUser, signedOut];
    closeTB();
    /* أ-٤ب) القائمة التي فُتحت بنفسها وكُتب في خانتها لا تلحق الجلسة التالية · وحساب لم يُحمَّل لا يُقال له «No cities yet» */
    closeTB(); await openTripBuilder(); pickerTypeOpen('tbCity', 'zzq'); const leak0 = [__pk.tbCity.open, __pk.tbCity.query]; closeTB(); userListData.customCities = [{ id: 'k1', name: 'Rome', country: 'Xland' }, { id: 'k2', name: 'Oslo', country: 'Xland' }]; await openTripBuilder(); out.A4b = [leak0, !!panel(), __pk.tbCity.open, __pk.tbCity.query, TB.cityAuto === undefined];
    closeTB(); userListData.customCities = []; const ready0 = userListLoadedFor; userListLoadedFor = null; await openTripBuilder(); out.A4c = [mpAccountReady(), !!panel(), TB.cityAuto === undefined]; pickerToggle('tbCity'); out.A4c.push(T(panel())); closeTB(); userListLoadedFor = ready0; out.A4c.push(mpAccountReady());
    /* أ-٥) بطاقتا الطرق الأربع */
    const tg = tripsEmptyGuideHtml(); userListData.cityPlaceCounts = {}; const pg = plEmptyGuideHtml(); userListData.cityPlaceCounts = keep.cpc;
    const GO = /<span class="pl-guide-go">Tap here<\/span><\/button>/g;
    out.A5 = [tg.indexOf("<span>Choose the city — add it first if it is not in your cities — then days and places: yours, curators' or public lists. MyPickz drafts the days and you approve.</span>") > 0, tg.indexOf('Choose a city, days and places') < 0, (tg.match(GO) || []).length, (tg.match(/class="pl-guide-row"/g) || []).length, (pg.match(GO) || []).length, pg.indexOf('>Import</span></button>') > 0, (pg.match(/class="pl-guide-row"/g) || []).length];
    host.innerHTML = tg + pg; out.A5css = Array.prototype.map.call(host.querySelectorAll('.pl-guide-row'), function(r){ return getComputedStyle(r).getPropertyValue('border-color'); }).concat(Array.prototype.map.call(host.querySelectorAll('.pl-guide-go'), function(g){ const c = getComputedStyle(g); return c.getPropertyValue('display') + '|' + c.getPropertyValue('color'); })); host.innerHTML = ''; /* الإطار والعلامة كما يحسبهما القالب — لا مطابقة نص */
    /* أ-٦) «My bookmarked» فارغة: الدلالة على مفضلة أماكن غيري */
    userListData.placeBookmarks = {}; renderBookmarkedPlaces(host); const e0 = host.innerHTML;
    const others = { url: 'https://maps.app.goo.gl/zz1', key: 'oid:uR153Z:r153zc:z1', name: 'Zed Roast', category: 'coffee', cityId: 'r153zc', cityName: 'Zedville', area: '', ownerUid: 'uR153Z' };
    userListData.placeBookmarks = { b1: others, b2: { url: 'https://maps.app.goo.gl/own', key: 'id:own1', name: 'Own One', category: 'coffee', cityId: 'k0', cityName: 'Milan', area: '', ownerUid: null } }; renderBookmarkedPlaces(host); const e2 = host.innerHTML;
    userListData.placeBookmarks = { b1: others }; renderBookmarkedPlaces(host); const btn = host.querySelector('#plBmOthers button');
    out.A6 = [e0.indexOf('plBmOthers') < 0 && e0.indexOf('Bookmark places in your lists — they gather here by city.') > 0, e2.indexOf('plBmOthers') < 0 && e2.indexOf('Own One') > 0, host.innerHTML.indexOf('Bookmark places in your lists — they gather here by city.') > 0, T(host.querySelector('#plBmOthers')), btn ? btn.getAttribute('onclick') : null];
    userListData.placeBookmarks = { b3: { url: 'https://maps.app.goo.gl/legacy', key: 'https://maps.app.goo.gl/legacy', name: 'Legacy', cityId: 'k0', ownerUid: null } }; renderBookmarkedPlaces(host); out.A6.push(host.innerHTML.indexOf('plBmOthers') < 0); userListData.placeBookmarks = { b4: { url: 'https://maps.app.goo.gl/nocity', key: 'oid:uR153Z::z9', name: 'No City', cityId: '', ownerUid: 'uR153Z' }, b5: { url: 'https://maps.app.goo.gl/mine', key: 'oid:' + currentUser.uid + ':k0:m1', name: 'Mine From Page', cityId: 'k0', ownerUid: currentUser.uid } }; renderBookmarkedPlaces(host); out.A6.push(host.innerHTML.indexOf('plBmOthers') < 0); userListData.placeBookmarks = { b1: others }; /* مفكرة قديمة بلا صاحب وبلا مفتاح id: — ليست من أماكن غيري · ومفكرة بلا مدينة أو لمكاني من صفحتي لا تُدلّ */
    renderBookmarkedPlaces(host); const btn2 = host.querySelector('#plBmOthers button'); kc = { trip: viewingCommunityTripId, plo: personLayerOnly, arch: curArchiveOf, so: cmSortOpen, pk: __pk.cmCity ? { open: __pk.cmCity.open, query: __pk.cmCity.query } : null };
    viewingCommunityTripId = 'TX1'; personLayerOnly = 'places'; curArchiveOf = 'uR153Z'; cmSortOpen = true; __pk.cmCity = __pk.cmCity || { query: '', edit: false, open: false }; __pk.cmCity.open = true; __pk.cmCity.query = 'zed';
    viewingUserUid = 'uR153Z'; communityUserLayer = 'cities'; cmDirect = true; communityTab = 'trips'; communityScreenState.places.city = 'r153zc'; communityScreenState.places.shared = true; communityScreenState.places.marked = false;
    if (btn2){ (function(){ eval(btn2.getAttribute('onclick')); }).call(btn2); } out.A6st = [viewingCommunityTripId, personLayerOnly, curArchiveOf, cmSortOpen, __pk.cmCity.open, __pk.cmCity.query]; await W(1200);
    out.A6go = [currentTab, viewingUserUid, communityUserLayer, cmDirect, communityTab, communityScreenState.places.marked, communityScreenState.places.shared, communityScreenState.places.city, communityMarkedOnly, (T(document.getElementById('cmMarket')) || '').indexOf('Zed Roast') >= 0];
    /* أ-٧) منتقي مدن المجتمع: بترتيب الأسماء، «All cities» أولًا */
    const seen0 = cmCitySeen.places; cmCitySeen.places = Object.assign({}, seen0, { z9: 'Bern', a1: 'Zagreb', m5: 'amman' }); communityTab = 'places'; const ci = cmCityItems().items.map(function(x){ return x.name; }); cmCitySeen.places = seen0;
    (function(){ const had = document.getElementById('pk_cmCity'); const el = had || document.createElement('div'); if (!had){ el.id = 'pk_cmCity'; host.appendChild(el); } const c = getComputedStyle(el); out.A7css = [c.getPropertyValue('max-height'), c.getPropertyValue('overflow-y')]; if (!had) el.remove(); })(); /* القائمة داخل رأس لاصق: تُمرَّر داخلها */
    out.A7 = [ci[0], J(ci.slice(1)) === J(ci.slice(1).sort(function(a, b){ return a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true }); })), ci.indexOf('amman') < ci.indexOf('Bern') && ci.indexOf('Bern') < ci.indexOf('Zagreb'), ci.indexOf('amman') > 0];
    /* أ-٩) العربية · أ-١٠) الدليل */
    mpLangSet('ar');
    out.A9 = ["Choose the city — add it first if it is not in your cities — then days and places: yours, curators' or public lists. MyPickz drafts the days and you approve.", 'No cities yet — add your first one below', 'Places you bookmarked from other users are in Community.', 'No places of yours in this city yet. Choose another source above — Curators or Public lists — or add your places in Places first.', 'Stay logged in', 'Stay', 'Tap here', 'Public lists' /* خارج الجدول عمدًا: عربيتها في موضعها وحده */, 'This place is in ' + mpUt('Zedville') + ' — add it to your cities to continue.', mpUt('Zed Roast') + ' is picked. Tap Pick places to add more from the public lists, or switch the source at the top of the list.'].map(function(t){ return mpArOf(t); });
    mpLangSet(keep.lang);
    const fr = HELP_DEMOS.trips_build.build(); out.A10 = [fr.length, fr[0].en, fr[0].ar, fr[1].en, fr[1].ar];
    /* ══ ب) المنشئ من زر «Trip» على مكان لغيري ══ */
    userListData.placeBookmarks = {}; userListData.customCities = []; closeTB();
    communityScreenState.places.marked = false; if (currentTab !== 'Community') switchTab('Community'); await W(200); await cmOpenList('uR153Z', 'r153zc', 'community');
    const until = async function(fn, ms){ const t0 = Date.now(); while (!fn() && Date.now() - t0 < ms) await W(100); return !!fn(); };
    const tile = function(){ return Array.prototype.filter.call(document.getElementById('communityBody').querySelectorAll('.pc-tile'), function(x){ return /^cmAddOthersPlaceToTrip\(/.test(x.getAttribute('onclick') || ''); })[0] || null; };
    const secHead = function(){ return Array.prototype.filter.call(document.getElementById('communityBody').querySelectorAll('[onclick]'), function(x){ return /^cmToggleSection\(/.test(x.getAttribute('onclick') || ''); })[0] || null; }; /* محرّك المحدِّدات في عالم الرحلة لا يطابق قوسًا داخل قيمة السمة — يُرشَّح باليد */
    out.Bopen = [await until(secHead, 4000), !!tile()]; if (!tile() && secHead()){ const hd = secHead(); (function(){ eval(hd.getAttribute('onclick')); }).call(hd); out.Bopen.push(await until(tile, 3000)); }
    const press = async function(){ const t = tile(); (function(){ eval(t.getAttribute('onclick')); }).call(t); await W(1300); };
    out.B0 = [cityNameOf('r153zc'), tile() ? tile().getAttribute('onclick') : null];
    /* ب-١) لا مدينة عندي */
    await press();
    out.B1 = { open: tbd.classList.contains('show'), cities: ids(), from: TB.from ? J(TB.from) : null, line: T(document.getElementById('tbFromCity')), panel: T(panel()), picked: Object.keys(TB.picked.r153zc || {}), noPicked: !document.getElementById('tbFromPicked'), src: TB.src };
    /* ب-٢) أضاف المدينة (tbAddCity بنافذة الإضافة مستبدلة) */
    addCityListCity = async function(){ userListData.customCities.push({ id: 'r153zc', name: 'Zedville', country: 'France' }); return 'r153zc'; };
    await tbAddCity(); await W(100);
    out.B2 = { cities: ids(), lineGone: !document.getElementById('tbFromCity'), picked: T(document.getElementById('tbFromPicked')), door: T(document.querySelector('#tbBody .tb-door-n')), hostGone: !document.getElementById('tbCityHost') };
    /* ب-٣) «Pick places»: تبدأ بالقوائم العامة مرة واحدة */
    await tbOpenPick('r153zc'); await W(200);
    out.B3 = { src: TB.src, first: TB.from.first, chip: T(document.querySelector('#tbBody .tb-srcrow .csel')), picks: Array.prototype.map.call(document.querySelectorAll('#tbBody label.tb-pick'), function(l){ return T(l.querySelector('b')) + ':' + l.querySelector('input').checked; }) };
    mpLangSet('ar'); await W(60); out.B3.chipAr = T(document.querySelector('#tbBody .tb-srcrow .csel')); tbSrcToggle(); await W(60); out.B3.srcAr = rows('#tbBody #pk_tbSrc').map(function(x){ return x.replace(/[0-9]+$/, ''); }); tbSrcToggle(); mpLangSet(keep.lang); await W(60);
    tbTogglePick('uR153Z|coffee|z1', false, 'r153zc'); TB.pick = null; tbRender(); out.B3.unticked = [!document.getElementById('tbFromPicked'), T(document.querySelector('#tbBody .tb-door-n'))]; TB.pick = 'r153zc'; tbTogglePick('uR153Z|coffee|z1', true, 'r153zc'); TB.pick = null; tbRender(); out.B3.reticked = !!document.getElementById('tbFromPicked'); await tbOpenPick('r153zc');
    /* مدينة أخرى بعد التبديل الآلي: تعود إلى «My places» (والعودة لمدينة المكان لا تعيد التبديل) */ userListData.customCities.push({ id: 'k1', name: 'Rome', country: 'Xland' }); TB.pick = null; tbPickCity('k1'); await tbOpenPick('k1'); out.B3.otherCity = [TB.src, TB.from.auto]; TB.pick = null; tbRender(); await tbOpenPick('r153zc'); out.B3.otherCity.push(TB.src); TB.cities = TB.cities.filter(function(c){ return c.cityId !== 'k1'; }); TB.ci = 0; userListData.customCities = userListData.customCities.filter(function(c){ return c.id !== 'k1'; }); TB.pick = null; tbRender(); out.B3.otherCity.push(!document.getElementById('tbFromPicked') /* الجملة لا تعد بما لن يُفتح */);
    /* واختيار المستخدم للمصدر يبقى مع المدينة الأخرى */ TB.from.first = true; await tbOpenPick('r153zc'); await tbPickSrc('curators'); const ks = [TB.src, TB.from.auto]; TB.pick = null; TB.cities.push(tbNewCity({ id: 'k9', name: 'Lima' })); await tbOpenPick('k9'); ks.push(TB.src); out.B3.userSrc = ks; TB.cities = TB.cities.filter(function(c){ return c.cityId !== 'k9'; }); TB.ci = 0; TB.pick = null; tbRender(); await tbOpenPick('r153zc');
    await tbPickSrc('mine'); out.B3.mineEmpty = T(document.querySelector('#tbBody .mp-empty')); TB.pick = null; tbRender(); await tbOpenPick('r153zc'); out.B3.again = TB.src; await tbPickSrc('curators'); out.B3.otherEmpty = T(document.querySelector('#tbBody .mp-empty'));
    /* ب-٤) أضاف مدينة أخرى */
    closeTB(); userListData.customCities = []; await press();
    addCityListCity = async function(){ userListData.customCities.push({ id: 'r153ot', name: 'Otherton', country: 'France' }); return 'r153ot'; };
    await tbAddCity(); await W(100);
    out.B4 = { cities: ids(), lineGone: !document.getElementById('tbFromCity'), noPicked: !document.getElementById('tbFromPicked') }; await tbOpenPick('r153ot'); out.B4.src = TB.src; out.B4.first = TB.from.first; await tbPickSrc('curators'); userListData.customCities.push({ id: 'r153zc', name: 'Zedville', country: 'France' }); TB.pick = null; tbPickCity('r153zc'); await tbOpenPick('r153zc'); out.B4.userFirst = [TB.src, TB.from.first, TB.from.auto];
    addCityListCity = keep.add;
    /* ب-٥) المدينة عندي أصلًا: كما كان */
    closeTB(); userListData.customCities = [{ id: 'r153zc', name: 'Zedville', country: 'France' }]; await press();
    out.B5 = { cities: ids(), from: TB.from === undefined, noLines: !document.getElementById('tbFromCity') && !document.getElementById('tbFromPicked'), picked: Object.keys(TB.picked.r153zc || {}), panel: !!panel() }; await tbOpenPick('r153zc'); out.B5.src = TB.src;
    /* ب-٦) بقية أبواب المنشئ: لا أثر */
    closeTB(); await openTripBuilder(); out.B6a = [TB.from === undefined, TB.src, !!document.getElementById('tbFromCity'), !!panel(), ids()];
    const own = { sourceType: 'mylist', cityId: 'r153zc', subcatId: 'coffee', placeId: 'm1', sourceUid: null, name: 'Mine' };
    closeTB(); await openTripBuilder({ cityId: 'r153zc', preselect: own }); out.B6b = [TB.from === undefined, ids(), TB.src, !!document.getElementById('tbFromPicked')];
    closeTB(); await openTripBuilder({ cityId: 'r153zc', dayPlan: true }); out.B6c = [TB.from === undefined, !!TB.dayPlan, TB.src, ids()];
    closeTB(); userListData.customCities = []; await openTripBuilder({ cityId: 'r153zc', preselect: own }); out.B6d = [TB.from === undefined, !!document.getElementById('tbFromCity'), T(panel())];
    closeTB(); userListData.customCities = [{ id: 'k1', name: 'Rome', country: 'Xland' }]; await press(); out.B6e = [!!TB.from, T(document.getElementById('tbFromCity')), !!panel(), rows('#tbBody #pk_tbCity')];
    /* ب-٧) مكان من قائمة مشارَكة معي بالاسم (ليست عامة) ومدينتها ليست عندي */
    closeTB(); userListData.customCities = []; sharedCityLists = []; cmAddOthersPlaceToTrip('r153sc', 'coffee', 's1', 'uR153S', 'Shared One'); await W(1300); out.B7miss = [TB.from === undefined, Object.keys(TB.picked.r153sc || {}).length, !!TB_PLACES['r153sc|shared']]; /* المشارَك معي لم يُحمَّل: لا بحث ولا قراءة — كما كان */
    closeTB(); await loadSharedCityLists(); out.B7shared = (sharedCityLists || []).some(function(r){ return r.cityId === 'r153sc' && r.ownerId === 'uR153S'; }); cmAddOthersPlaceToTrip('r153sc', 'coffee', 's1', 'uR153S', 'Shared One'); await W(1500);
    out.B7 = { from: TB.from ? J(TB.from) : null, line: T(document.getElementById('tbFromCity')), picked: Object.keys(TB.picked.r153sc || {}) };
    addCityListCity = async function(){ userListData.customCities.push({ id: 'r153sc', name: 'Shareville', country: 'France' }); return 'r153sc'; }; await tbAddCity(); await W(100); addCityListCity = keep.add;
    out.B7.after = [T(document.querySelector('#tbBody .tb-door-n')), !document.getElementById('tbFromPicked')]; await tbOpenPick('r153sc'); out.B7.after.push(TB.src, T(document.querySelector('#tbBody .tb-srcrow .csel')), Array.prototype.map.call(document.querySelectorAll('#tbBody label.tb-pick'), function(l){ return T(l.querySelector('b')) + ':' + l.querySelector('input').checked; }));
    /* ب-١١) قائمة عامة وهي أيضًا مشارَكة معي: المكان يُؤخذ من «Public lists» ولا يُبحث عنه ثانية */
    closeTB(); userListData.customCities = []; cmAddOthersPlaceToTrip('r153zc', 'coffee', 'z1', 'uR153Z', 'Zed Roast'); await W(1300); out.B11 = [(sharedCityLists || []).some(function(r){ return r.cityId === 'r153zc' && r.ownerId === 'uR153Z'; }), TB.from ? TB.from.src : null, Object.keys(TB.picked.r153zc || {})];
    /* ب-٨) مكان لا يوجد في أي مصدر (قائمته لم تعد تُقرأ): لا علم ولا وعد */
    closeTB(); userListData.customCities = []; cmAddOthersPlaceToTrip('r153zc', 'coffee', 'gone9', 'uR153Z', 'Gone'); await W(1300); out.B8 = [TB.from === undefined, !document.getElementById('tbFromCity'), Object.keys(TB.picked.r153zc || {}).length, tbd.classList.contains('show') && T(document.getElementById('tbTitle')) /* المنشئ فُتح فعلًا ورُسم */];
    /* ب-٩) الحساب لم يُحمَّل: لا علم (مدن لم تُحمَّل ليست «ليست عندي») */
    closeTB(); userListData.customCities = []; const rdy = userListLoadedFor; userListLoadedFor = null; cmAddOthersPlaceToTrip('r153zc', 'coffee', 'z1', 'uR153Z', 'Zed Roast'); await W(1300); out.B9 = [TB ? TB.from === undefined : 'no builder', !document.getElementById('tbFromCity'), tbd.classList.contains('show')]; userListLoadedFor = rdy;
    /* ب-١٠) بحث بطيء يعود بعد أن فُتح منشئ آخر وعُدّل: لا يمسّه */
    closeTB(); userListData.customCities = [{ id: 'k1', name: 'Rome', country: 'Xland' }]; Object.keys(TB_PLACES).forEach(function(k){ if (/^r153zc\|/.test(k)) delete TB_PLACES[k]; });
    tbLoadPlaces = async function(c, src){ if (c === 'r153zc' && src === 'public') await W(500); return keep.load(c, src); };
    const slowP = openTripBuilder({ cityId: 'r153zc', preselect: { sourceType: 'community', cityId: 'r153zc', subcatId: 'coffee', placeId: 'z1', sourceUid: 'uR153Z', name: 'Zed Roast' } }); await W(60); await openTripBuilder({ cityId: 'k1' }); tbSetDays(5); const tb2 = TB; const d1 = tbDirty(); await slowP; tbLoadPlaces = keep.load;
    out.B10 = [TB === tb2, ids(), TB.cities[0].days, d1, tbDirty(), TB.from === undefined, Object.keys(TB.picked.r153zc || {}).length];
  }catch(e){ out.err = String((e && e.stack) || e).slice(0, 700); }
  finally { try{ addCityListCity = keep.add; cmCitySeen.places = keep.seen; userListLoadedFor = keep.ready; tbLoadPlaces = keep.load; doSignOut = keep.so; curators = keep.cur; communityUsers = keep.cu; tripAddOrigin = keep.tao; closeTB(); host.remove(); window.__mpSheetAuto = keep.auto; userListData.customCities = keep.cc; userListData.placeBookmarks = keep.bm; userListData.cityPlaceCounts = keep.cpc; userTrips = keep.trips; activeTripId = keep.act; pendingPlaceRef = null;
      const s0 = JSON.parse(keep.st); Object.keys(s0).forEach(function(k){ communityScreenState[k] = s0[k]; }); communityTab = keep.ctab; viewingUserUid = keep.vu; viewingUserData = keep.vd; communityUserLayer = keep.layer; cmDirect = keep.direct; communityViewingCityId = keep.cvc; viewingUserCities = keep.vuc; try{ Object.keys(cmSecCollapsed).forEach(function(k){ if (!(k in keep.sec)) delete cmSecCollapsed[k]; }); }catch(_){}
      if (__pk.tbCity && keep.pk){ __pk.tbCity.open = keep.pk.open; __pk.tbCity.query = keep.pk.query; } if (__pk.addrModalCity && keep.apk){ __pk.addrModalCity.open = keep.apk.open; __pk.addrModalCity.query = keep.apk.query; }
      delete CITY_NAMES.r153zc; delete CITY_NAMES.r153ot; delete CITY_NAMES.r153sc; try{ delete cmCache.lists.uR153S_r153sc; }catch(_){} Object.keys(TB_PLACES).forEach(function(k){ if (/^(r153zc|r153ot|r153sc|k1|k9)\|/.test(k)) delete TB_PLACES[k]; }); sharedCityLists = keep.shared; if (kc){ viewingCommunityTripId = kc.trip; personLayerOnly = kc.plo; curArchiveOf = kc.arch; cmSortOpen = kc.so; if (__pk.cmCity && kc.pk){ __pk.cmCity.open = kc.pk.open; __pk.cmCity.query = kc.pk.query; } else if (__pk.cmCity && !kc.pk){ __pk.cmCity.open = false; __pk.cmCity.query = ''; } } try{ delete cmCache.lists.uR153Z_r153zc; }catch(_){}
      if (helpLang !== keep.lang) mpLangSet(keep.lang); if (currentTab !== keep.tab) switchTab(keep.tab); await W(300); if (keep.lsLang === null) localStorage.removeItem('mp_help_lang'); else localStorage.setItem('mp_help_lang', keep.lsLang); if (keep.lsSeen === null) localStorage.removeItem('mp_seen'); else localStorage.setItem('mp_seen', keep.lsSeen); communityMarkedOnly = keep.cmo; [viewBumped, cmPersonCities, cmCityListsMem, cmPersonTripsMem].forEach(function(m){ try{ Object.keys(m).forEach(function(k){ if (/uR153|r153(zc|sc|ot)/.test(k)) delete m[k]; }); }catch(_){} }); try{ await mpTrack._flush(); }catch(_){} /* ما عُدّ في هذه المحطة يُرسل فيها — لا يبقى في الطابور لمحطة بعدها (المراجعة الثالثة) */
    }catch(e2){ out.errRestore = String(e2); } }
  return JSON.stringify(out); })()
