// MyPickz — tests/r115.page.js (r115 · ١١ نوفمبر ٢٠٢٦): جسم محطات r115 — يُنفَّذ داخل الصفحة (تقرؤه tests/journey.js)
// كل ضغطة بنصّ المعالج المرسوم على العنصر (press) كما في tests/r110-review.page.js. المتطلّب: مدينة الاختبار r110p محمَّلة. يعيد JSON واحدًا.
(async function(){
  var wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
  var toasts = []; var st0 = showToast; showToast = function(m){ toasts.push(String(m)); };
  var a0 = window.__mpSheetAuto; var sheets = []; window.__mpSheetAuto = function(s){ sheets.push(String((s && s.title) || '')); return (s && s.input) ? null : 'ok'; };
  var o = {}; var body = function(){ return document.getElementById('tbBody'); };
  var pick = function(keys){ keys.forEach(function(k){ tbTogglePick(k, true, 'r110p'); }); };
  var mkEv = function(init){ var ev = { defaultPrevented: false, preventDefault: function(){ this.defaultPrevented = true; }, stopPropagation: function(){} }; Object.keys(init || {}).forEach(function(k){ ev[k] = init[k]; }); return ev; };
  var press = function(el, type, ev){ if (!el || el.disabled) return false; var code = el.getAttribute('on' + (type || 'click')); if (!code) return false; var event = ev || mkEv(); (function(){ eval(code); }).call(el); return true; };
  var rowBtn = function(id, label){ var r = Array.prototype.find.call(body().querySelectorAll('.tb-acts'), function(a){ return (a.innerHTML || '').indexOf(id) >= 0; }); return r ? (Array.prototype.find.call(r.querySelectorAll('button'), function(b){ return b.textContent === label; }) || null) : null; };
  var sheetBtn = function(re){ return Array.prototype.find.call(document.querySelectorAll('#tmBody button'), function(b){ return re.test(b.textContent); }) || null; };
  var freeCells = function(){ return document.querySelectorAll('#tmBody .tm-c:not([disabled]):not(.tm-route)').length; };

  /* ── (ج) فتح القفل: مكان مكتوب في مسار خطّي داخل رحلة متعددة الأيام يتحرّك كأي مكان ── */
  try{
    await openTripBuilder({ cityId: 'r110p', dayPlan: true, dayTrip: true }); await tbOpenPick('r110p'); pick(['me|coffee|c2', 'me|bakery|b1']); tbPickDone(); await tbBuild(); await wait(30); tbSetTripName('R115 route');
    await tbStopSheet(); tbStopDraft.name = 'Typed peak'; tbStopDraft.url = 'https://maps.app.goo.gl/peak'; tbStopDraft.kind = 'peak'; tbStopDraft.geo = { lat: 46.46, lng: 6.95 }; tbStopDraft.about = 'Cable car up'; tbStopDraft.optional = true; tbStopDraft.fixedAt = '11:30'; tbStopSave(); await wait(10);
    await tbStopSheet(); tbStopDraft.name = 'Second typed'; tbStopDraft.kind = 'water'; tbStopDraft.geo = { lat: 46.47, lng: 6.96 }; tbStopSave(); await wait(10);
    await tbSaveNow(); o.idLin = tbTrip().id; await tbApprove(); try{ closeModalById('dashBackdrop'); }catch(_){} await wait(60);
    await openTripBuilder({ cityId: 'r110p' }); await tbOpenPick('r110p'); pick(['me|coffee|c1', 'me|museums|m1']); tbPickDone(); tbSetDays(2); tbBuildGo(); await wait(30); await tbSaveNow(); o.idMulti = tbTrip().id; await tbApprove(); await wait(120);
    await dpAddToTripRun(o.idLin, o.idMulti, { mode: 'new' }); await wait(150);
    await openTripBuilder({ tripId: o.idMulti, stage: 2 }); var li = TB.plan.days.findIndex(function(d){ return d.mode === 'daytrip'; }); TB.daySel = li; tbRender();
    var ts = TB.plan.days[li].stops.find(function(e){ return e.name === 'Typed peak'; }); var t2 = TB.plan.days[li].stops.find(function(e){ return e.name === 'Second typed'; });
    o.lockDays = TB.plan.days.map(function(d){ return (d.mode || 'city') + ':' + tripDayEntries(d).length; }); o.lockLinear = li;
    var routeKey = String(TB.plan.days[li].n); var ix = TB.plan.days[li].stops.findIndex(function(e){ return e.id === ts.id; }); var rr = tbDTRoute(); rr.legs = rr.legs || {}; rr.legs[TB.plan.days[li].stops[ix - 1].id + '>' + ts.id] = { mode: 'walk', minutes: 12 }; /* رِجل مكتوبة إلى المكان — تُقلَّم بعد نقله */ var legs0 = Object.keys(((tbTrip().dayRoutes || {})[routeKey] || {}).legs || {}).filter(function(k){ return k.indexOf(ts.id) >= 0; }).length;
    var bm = rowBtn(ts.id, 'Move'); press(bm); await wait(10);
    o.lockSheet = [!!bm, freeCells(), !!sheetBtn(/No day yet/), !!sheetBtn(/Make it an alternative of/)];
    /* إلى فترة في يوم مدينة بخليتها المرسومة */
    press(document.querySelector('#tmBody .tm-c:not([disabled]):not(.tm-route)')); await wait(10); if (__tm && __tm.step === 'pos'){ press(document.querySelector('#tmBody .tm-list .btn.on')); await wait(10); }
    var f1 = tripFindEntry(TB.plan, ts.id); var e1 = f1 ? f1.entry : {};
    o.lockMoved = [f1 && f1.where, tripIsStop(e1), e1.url, e1.about, e1.optional === true, e1.fixedAt, e1.ref && e1.ref.kind, TB.plan.days[li].stops.some(function(x){ return x.id === ts.id; })];
    /* المكان الثاني: إلى الصينية ثم بديلًا للأول */
    TB.daySel = li; tbRender(); press(rowBtn(t2.id, 'Move')); await wait(10); press(sheetBtn(/No day yet/)); await wait(10); var f2 = tripFindEntry(TB.plan, t2.id);
    tbMove(t2.id); press(sheetBtn(/Make it an alternative of/)); await wait(10); var host = sheetBtn(/Typed peak/); press(host); await wait(10); try{ if (__tm) tripMoveDone(null); }catch(_){}
    var f3 = tripFindEntry(TB.plan, t2.id); o.lockTrayAlt = [f2 && f2.where, !!host, f3 && f3.where, f3 && f3.host && f3.host.id === ts.id];
    /* الحفظ: الحارس لا يرفض، والأرجل القديمة للمكان المنقول تُقلَّم */
    var nS = sheets.length; await tbApprove(); await wait(150); var saved = JSON.parse(tripSavedJson[o.idMulti] || '{}');
    var legs1 = Object.keys((((saved.dayRoutes || {})[routeKey]) || {}).legs || {}).filter(function(k){ return k.indexOf(ts.id) >= 0; }).length; var fs = saved.plan ? tripFindEntry(saved.plan, ts.id) : null;
    o.lockSaved = [sheets.slice(nS).filter(function(t){ return /Not saved/.test(t); }).length, legs0 > 0, legs1, fs && fs.where, !TB];
  }catch(e){ o.errC = String(e && e.stack || e); }
  try{ if (__tm) tripMoveDone(null); }catch(_){}
  try{ if (TB) tbCloseNow(false); }catch(_){}

  /* ── (د) الوصل: بلاطة الخريطة · فتح المكان · saved by · دخول رحلة · العدّ بعدد ── */
  try{
    var bufSum = function(re, field){ var b = mpTrack._buf, n = 0, path = ''; Object.keys(b).forEach(function(k){ if (re.test(k) && b[k][field]){ n += b[k][field]; path = k; } }); return { n: n, path: path }; };
    var oth = { id: 'x1', name: 'Other Cafe', url: 'https://maps.app.goo.gl/oth1', area: 'Old town', geo: { lat: 46.432, lng: 6.913 } };
    var rowHtml = othersPlaceRowHtml(oth, { uid: 'uOTH', nickname: 'oth' }, { id: 'r110p', name: 'Parityville', country: 'Testland' }, 'coffee', null, {});
    var box = document.createElement('div'); box.innerHTML = rowHtml; document.body.appendChild(box); var tile = box.querySelector('a[data-mpsrc="community"]');
    o.tileOthers = tile ? [tile.getAttribute('data-mpsrc'), tile.getAttribute('data-mpcat'), tile.getAttribute('data-mplist')] : null;
    var mineActs = plMineActions('r110p', { id: 'coffee' }, { id: 'c1', name: 'Bean One', url: 'https://maps.app.goo.gl/c1' }, 0, null); o.tileMine = [/data-mpsrc="mine"/.test(mineActs[0].attrs || ''), /data-mpcat="coffee"/.test(mineActs[0].attrs || '')];
    var c0 = bufSum(/^analytics\/events_.*__coffee$/, 'place_open').n, s0 = bufSum(/^stats_places\/uOTH_r110p__/, 'open_total').n;
    var evc = document.createEvent('Event'); evc.initEvent('click', true, true); if (tile){ tile.addEventListener('click', function(e){ e.preventDefault(); }); tile.dispatchEvent(evc); } await wait(60);
    var sp = bufSum(/^stats_places\/uOTH_r110p__/, 'open_total'); o.click = { cat: bufSum(/^analytics\/events_.*__coffee$/, 'place_open').n - c0, openTotal: sp.n - s0, path: sp.path }; box.remove();
    /* دخول رحلة */
    var ta0 = bufSum(/^stats_places\/uOTH_r110p__/, 'trip_add').n; cmAddOthersPlaceToTrip('r110p', 'coffee', 'x1', 'uOTH', 'Other Cafe'); await wait(20); try{ document.getElementById('tripPickerBackdrop').classList.remove('show'); }catch(_){}
    if (o.idMulti){ await tripAddContinue(o.idMulti); await wait(120); } var ta = bufSum(/^stats_places\/uOTH_r110p__/, 'trip_add'); var tmm = userTrips.find(function(x){ return x.id === o.idMulti; });
    o.tripAdd = { n: ta.n - ta0, samePath: ta.path === sp.path, placed: !!tmm && tripPlanEntries(tmm.plan).concat(tmm.plan.tray || []).some(function(e){ return e.name === 'Other Cafe'; }) };
    /* العدّ بعدد وحمله على الجهاز */
    try{ localStorage.removeItem('mp_track_carry'); }catch(_){}
    var cr = function(){ return mpTrack._stats.carry.import_place || 0; }; var ls = function(){ try{ var all = JSON.parse(localStorage.getItem('mp_track_carry') || '{}') || {}; return ((all[mpTrack._stats.carrySid] || {}).import_place) || 0; /* r116-ح: حصّة هذا التبويب */ }catch(_){ return -1; } };
    var bq = function(){ return bufSum(/^analytics\/events_.*__all__all$/, 'import_place'); }; mpTrack.count('import_place', 0); var k0 = cr(), b0 = bq().n;
    mpTrack.count('import_place', 120); var a1 = [cr() - k0, ls() - k0]; mpTrack._sent(bq().path, { import_place: 50 }); var a2 = [cr() - k0, ls() - k0];
    var stored = JSON.parse(localStorage.getItem('mp_track_carry') || '{}'); stored.sOLDTAB = { import_place: 30, t: Date.now() - 20 * 60 * 1000 }; localStorage.setItem('mp_track_carry', JSON.stringify(stored)); /* بقية جلسة سابقة على الجهاز — r116-ح: حصّة تبويب أُغلق (لم تُلمس منذ عشرين دقيقة) */
    mpTrack.carryLoad(); mpTrack.carryLoad(); o.carry = a1.concat(a2).concat([cr() - k0, bq().n - b0]);
    mpTrack._sent(bq().path, { import_place: cr() }); /* لا يُترك محمول اختباري */
  }catch(e){ o.errD = String(e && e.stack || e); }

  /* ── (ب) قياس البوابة: رؤية البوابة مرة للجهاز في اليوم · حدّ الستة مفاتيح · سطر Gate today ── */
  try{
    var gate = function(){ var b = mpTrack._buf, n = 0; Object.keys(b).forEach(function(k){ if (/^analytics\/events_.*__all__all$/.test(k)) n += b[k].reserved_3 || 0; }); return n; };
    var cu = currentUser, hu = mpHadUser, pend = document.body.classList.contains('auth-pending'); var g0 = gate(); var res = [];
    try{
      localStorage.removeItem('mp_gate_seen'); mpHadUser = false; document.body.classList.remove('auth-pending');
      res.push(gateSeen());                                             /* مسجَّل: لا تُعدّ */
      currentUser = null; globalThis.__actorSync(currentUser); document.body.classList.add('auth-pending'); res.push(gateSeen()); document.body.classList.remove('auth-pending'); /* حال الدخول لم تُعرف بعد: لا تُعدّ */
      res.push(gateSeen()); res.push(gate() - g0);                       /* زائر: تُعدّ مرة */
      res.push(gateSeen()); res.push(gate() - g0);                       /* مرة ثانية في اليوم: لا */
      localStorage.removeItem('mp_gate_seen'); mpHadUser = true; res.push(gateSeen()); res.push(gate() - g0); mpHadUser = false; /* خرج في هذا التحميل: لا */
      var chip = document.getElementById('guestChipBtn'); var code = chip ? chip.getAttribute('onclick') : ''; press(chip); res.push(code); res.push(gate() - g0); res.push(document.getElementById('authBackdrop').classList.contains('show')); /* بزر الزائر المرسوم: openGate تعدّ */
      press(chip); res.push(gate() - g0);
    } finally { currentUser = cu; globalThis.__actorSync(currentUser); mpHadUser = hu; document.body.classList.toggle('auth-pending', pend); try{ closeGate(); }catch(_){} try{ localStorage.removeItem('mp_gate_seen'); }catch(_){} }
    o.gate = res;
    var por = mpTrack._portions({ a: 1, b: 120, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, seconds: 9000 }); o.portions = [Object.keys(por).length, por.b, por.a, ('g' in por), mpTrack._portions({ seconds: 9000 }).seconds];
    var bp0 = mpData.analytics.byPrefix; mpData.analytics.byPrefix = async function(){ return { size: 1, forEach: function(fn){ fn({ data: function(){ return { reserved_3: 4, signup_start: 2, signup_done: 1, reserved_2: 3, visit_source: 9 }; } }); } }; };
    try{ var card = sysCard(await sysEvents()); o.gateLine = [card.indexOf('Gate today: seen 4 · started 2 · signed up 1 · 25%') >= 0, card.indexOf('gate seen: 4') >= 0, card.indexOf('published publicly: 3') >= 0, card.indexOf('reserved_3') < 0]; } finally { mpData.analytics.byPrefix = bp0; }
    mpData.analytics.byPrefix = async function(){ return { size: 0, forEach: function(){} }; }; try{ var card0 = sysCard(await sysEvents()); o.gateEmpty = card0.indexOf('Gate today: seen 0 · started 0 · signed up 0 · —') >= 0; } finally { mpData.analytics.byPrefix = bp0; }
  }catch(e){ o.errB = String(e && e.stack || e); }

  /* ── (هـ) مخطط العنوان الواحد: التوسيم · رمز المشارك · التقاط الوصول · فتح الوجهة بعد الدخول ── */
  var q0 = location.search; var setQ = function(q){ location.search = q; }; /* محاكي الرحلة يقدّم location كائنًا بسيطًا — عنوان الوصول يُضبط فيه مباشرة */
  try{
    await mpSharerInit(); var code = mpSharer; var me = currentUser.uid;
    var sf0 = mpSharerFor; mpSharerFor = 'someone-else'; o.shareStale = mpShareUrl({ src: 'app' }); mpSharerFor = sf0; /* رمز حُسب لمستخدم آخر (تبديل حساب قبل اكتمال الحساب الجديد) لا يُلصق */
    o.share = [/^[0-9a-f]{10}$/.test(code), mpShareUrl({ src: 'app', ref: 'qr' }) === 'https://mypickz.app/?src=app&ref=qr&by=' + code, mpShareUrl({ src: 'ulist', to: 'l.' + me + '_r110p' }) === 'https://mypickz.app/?src=ulist&ref=link&by=' + code + '&to=l.' + me + '_r110p', mpShareUrl({ src: 'bad', ref: 'zz', to: 'javascript:alert(1)' }) === 'https://mypickz.app/?ref=link&by=' + code];
    var got = null; var nc = navigator.clipboard; var w0 = nc && nc.writeText; try{ nc.writeText = function(t){ got = t; return Promise.resolve(); }; copyLink(); await wait(10); }catch(_){ got = 'clipboard not stubbable'; } finally { try{ nc.writeText = w0; }catch(_){} }
    o.copy = got === 'https://mypickz.app/?src=app&ref=link&by=' + code ? true : got;
    var srcSum = function(f){ var b = mpTrack._buf, n = 0; Object.keys(b).forEach(function(k){ if (/^analytics\/sources_/.test(k)) n += b[k][f] || 0; }); return n; };
    localStorage.removeItem('mp_arrival'); setQ('?src=ulist&ref=qr&by=0123456789&to=l.uOTH_r110p&x=1');
    var s0 = [srcSum('src_ulist'), srcSum('ref_qr'), srcSum('ref_direct')]; var arr = mpArrivalCapture(); mpTrack.captureSource();
    o.arrival = [arr && arr.src, arr && arr.ref, arr && arr.by, arr && arr.to, (mpArrivalRead() || {}).to, srcSum('src_ulist') - s0[0], srcSum('ref_qr') - s0[1], srcSum('ref_direct') - s0[2]];
    o.fields = mpArrivalFields();
    setQ('?by=' + code); mpArrivalCapture(); o.selfBy = ('refBy' in mpArrivalFields());
    localStorage.removeItem('mp_arrival'); setQ('?src=zz&to=..%2F..&by=XYZ'); o.badArr = mpArrivalCapture();
    setQ('?src=curator&ref=ig&to=l.uOTH_r110p'); mpArrivalCapture();
    var c0f = cmOpenList, t0f = openSavedTripInCommunity; var calls = []; cmOpenList = function(a, b, c){ calls.push(['l', a, b, c]); }; openSavedTripInCommunity = function(a, b){ calls.push(['t', a, b]); };
    try{ var cuu = currentUser; currentUser = null; globalThis.__actorSync(currentUser); var r0 = mpArrivalOpen(); currentUser = cuu; globalThis.__actorSync(currentUser); var r1 = mpArrivalOpen(), r2 = mpArrivalOpen(); setQ('?src=trip&to=t.uOTHER1.trip_abc123'); mpArrivalCapture(); var r3 = mpArrivalOpen(); } finally { cmOpenList = c0f; openSavedTripInCommunity = t0f; }
    o.open = [r0, r1, r2, r3, calls];
  }catch(e){ o.errE = String(e && e.stack || e); }
  try{ location.search = q0; localStorage.removeItem('mp_arrival'); sessionStorage.removeItem('mp_arrival_opened'); }catch(_){}

  /* ── (و) الشرح المتحرّك: عرض Trips من دوال الشاشة الحقيقية — بلا أثر في حالة المستخدم · كل خطوة تجد زرّها · الأزرار بنصّها المرسوم ── */
  try{
    var tb0 = TB, n0 = (userTrips || []).length, ids0 = (userTrips || []).map(function(t){ return t.id; }).join(','), ls0 = Object.keys(localStorage).sort().join(','), cur0 = currentTripId;
    /* r139 (ق١٢-٢٢-٠٩ … ق١٢-٢٣-٣٢): ثلاثة وعشرون عرضًا في خمس وجهات — كلها تُقاس من الصفحة المرسومة، باللغتين */
    var hl0 = helpLang; helpLang = 'en';
    var SNAP = ['CITY_NAMES', 'TB', '__cmCityRows', '__cmSummary', '__cp', 'cityListCityId', 'cmCityAll', 'cmCitySeen', 'cmFilterMain', 'cmFilterSub', 'cmLastRows', 'cmMarket', 'cmSearchOpen', 'cmSortOpen', 'communityTab', 'communitySort', 'curData', 'curNotesCache', 'currentTripId', 'currentUser', 'currentUserSuspended', 'mpPopular', 'mpShareGroups', 'msLast', 'myCityListData', 'plCardOpen', 'plNearby', 'plPinMove', 'plSuggestCache', 'popularOpen', 'resolvedTripCache', 'tripSavedJson', 'userTrips', 'userListData', 'tkState', '__pk', 'exportLang', 'communityScreenState', 'popularOpen', 'msMost', '__xcFmt', 'plFilterMain', 'plFilterSub', 'plView', 'plMapKeyOpen', 'plMapSec', 'plMapSub', 'plTownSel', 'plPanel', 'cityListCountry', 'helpMode'];
    var fp = function(v){ try{ if (v && typeof v === 'object' && typeof v.size === 'number' && typeof v.forEach === 'function'){ var a = []; v.forEach(function(x, k){ a.push(String(k)); }); return 'coll:' + a.sort().join(','); } var j = JSON.stringify(v); return j === undefined ? String(v) : j.length + ':' + j.slice(0, 6000); }catch(_){ return 'unserialisable'; } };
    var snap = function(){ var r = {}; SNAP.forEach(function(n){ var v; try{ v = eval(n); }catch(_){ r[n] = ['undeclared', '']; return; } r[n] = [v, fp(v)]; }); r.__ls = ['', Object.keys(localStorage).sort().filter(function(k){ return k !== 'mp_visit' && k !== 'mp_hb'; /* عدّاد الزيارة ونبض السجل يتحرّكان بالوقت */ }).map(function(k){ return k + '=' + localStorage.getItem(k); }).join('|')]; r.__ss = ['', Object.keys(sessionStorage).sort().filter(function(k){ return k !== 'mp_hb'; }).map(function(k){ return k + '=' + sessionStorage.getItem(k); }).join('|')]; r.__fields = ['', document.getElementById('plUrl').value + '|' + document.getElementById('addrName').value]; return r; };
    /* المراجعة المستقلة (١): خطة استئناف استيراد لصاحب الحساب تبقى بعد العروض كلها (تبديل الحساب للرسم كان يمحوها) · (٢): منتقي مدينة حقيقي بوصفه يبقى بوصفه */
    var rk0 = sessionStorage.getItem(tkResumeKey()); sessionStorage.setItem(tkResumeKey(), JSON.stringify({ uid: (currentUser || {}).uid || 'uNOBODY', importId: 'impHELPTEST', cities: [] })); var pk0 = __pk.cmCity; __pk.cmCity = { query: '', edit: false, open: false, rowSpec: { id: 'cmCity', items: [{ id: 'realcity', name: 'Real City' }] } }; var xlS = exportLang, ctS = communityScreenState.trips.sort, xfS = __xcFmt; exportLang = 'ar'; communityScreenState.trips.sort = 'viewed'; __xcFmt = 'pdf'; var pvS = plView, pkS = plMapKeyOpen, pfS = plFilterMain, ptS = plTownSel, ppS = plPanel, pcS = cityListCountry; plView = 'list'; plMapKeyOpen = true; plFilterMain = 'cafes_sweets'; plTownSel = 'Realtown'; plPanel = 'cats'; cityListCountry = 'Realland'; /* r141: مشهدا الجولة يبدّلان التصفية والعرض (ينتهيان على خريطة بلا تصفية) — عرض القائمة وتصفية قسم ومفتاح مفتوح يعودون كما كانوا */ /* (٤): لغة إرسال وترتيب رحلات غير الافتراضيين — يعودان كما كانا */
    var s0 = snap();
    var ALL = []; Object.keys(HELP_DEMO_SETS).forEach(function(d){ HELP_DEMO_SETS[d].forEach(function(id){ ALL.push([d, id]); }); }); ALL.push(['tour', 'tour']); /* r141: الجولة المختصرة — شريحتها أعلى الإرشاد، خارج الوجهات */
    var attrHas = function(x, fn){ if (!x || !x.getAttribute) return false; var re = new RegExp('(^|[^\\w$])' + fn.replace(/\$/g, '\\$') + '([^\\w$]|$)'); return ['onclick', 'onchange', 'oninput'].some(function(a){ return re.test(x.getAttribute(a) || ''); }); };
    o.demoAll = {}; o.demoKinds = {}; o.demoWhere = {};
    ['en', 'ar'].forEach(function(lg){ helpLang = lg; ALL.forEach(function(p){ var id = p[1]; var fs2 = HELP_DEMOS[id].build(); var bx = document.createElement('div');
      o.demoAll[lg + ':' + id] = fs2.map(function(f){ bx.innerHTML = f.html; var el = null; try{ el = bx.querySelector(f.point); }catch(_){}
        var kind = f.ext ? 'ext' : f.done ? 'done' : f.fn ? 'fn' : 'none'; var where = '';
        if (kind === 'fn' && el){ if (attrHas(el, f.fn)) where = 'self'; else { var a = el.parentElement; while (a && a !== bx){ if (attrHas(a, f.fn)){ where = 'ancestor'; break; } a = a.parentElement; } if (!where && Array.prototype.some.call(el.querySelectorAll('*'), function(x){ return attrHas(x, f.fn); })) where = 'inside'; if (!where && f.nav && (el.tagName === 'A' ? el.getAttribute('href') : el.querySelector('a[href]'))) where = 'link'; if (!where && f.read) where = 'read'; } }
        if (lg === 'en'){ o.demoKinds[kind] = (o.demoKinds[kind] || 0) + 1; if (kind === 'fn') o.demoWhere[where || 'none'] = (o.demoWhere[where || 'none'] || 0) + 1; }
        var fnOk = true; if (f.fn){ try{ fnOk = eval('typeof ' + f.fn) === 'function'; }catch(_){ fnOk = false; } }
        var pointOk = (kind === 'done' && f.point === '.hdm-none') ? !el : !!el;
        var ok = pointOk && kind !== 'none' && (kind !== 'fn' ? (!f.fn && !f.ui) : (!!where && fnOk && !!f.ui && (lg === 'ar' || f.html.indexOf(f.ui) >= 0) /* اسم الزر الإنجليزي يُطلب في الشاشة الإنجليزية: لوحة الإحصائيات تُرسم بلغتها */)) && !!f.en && !!f.ar && /[\u0600-\u06FF]/.test(f.ar) && !/[\u0600-\u06FF]/.test(f.en) && (!!f.wrap || p[0] === 'trips' || p[0] === 'tour' /* شاشات المحرّر بحاويتها الافتراضية — والجولة تأخذ بعضها */);
        return ok ? 1 : [kind, f.point, f.fn || '', f.ui || '', pointOk, where, fnOk, !!f.wrap]; }); }); });
    o.demoKept = [/impHELPTEST/.test(sessionStorage.getItem(tkResumeKey()) || ''), !!(__pk.cmCity && __pk.cmCity.rowSpec && __pk.cmCity.rowSpec.items.length === 1 && __pk.cmCity.rowSpec.items[0].id === 'realcity')];
    helpLang = 'en'; var s1 = snap(); o.demoClean = Object.keys(s0).filter(function(n){ return (n !== 'msMost' && s0[n][0] !== s1[n][0]) || s0[n][1] !== s1[n][1]; /* msMost يُعاد إنشاؤه بمحتواه نفسه عند كل رسم للوحة — يُقارن محتواه */ });
    o.demoReal = (function(){ var fr = HELP_DEMOS.trips_build.build(); var all = fr.map(function(f){ return f.html; }).join('\n'); return [fr.length, /class="chiprow tb-acts"/.test(all), /≈/.test(all)]; })(); /* شاشات المحرّر الحقيقية: شريط أفعال المسودة وتقدير الوقت */
    /* المشغّل بأزراره المرسومة — أول شريحة في بطاقة Trips */
    helpView = null; helpOpenTopic = ''; openHelpModal(); helpOpenGroup('trips', 'how'); helpDemoClose(); /* r145: شرائح العروض في الصفحة المصورة للقسم */ await wait(20); var showBtn = document.querySelector('#help_card_trips .help-demos button[onclick^="helpDemoOpen"]');
    var oc1 = showBtn ? showBtn.getAttribute('onclick') : ''; press(showBtn); await wait(20); var host = document.getElementById('helpDemoHost_trips');
    var cap = function(){ return [helpDemo ? helpDemo.i : -1, (document.getElementById('hdN') || {}).textContent || '', ((document.getElementById('hdCap') || {}).textContent || '').slice(0, 24), helpDemo ? helpDemo.found : null, (document.getElementById('hdPtr') || {}).textContent || '']; };
    var c1 = cap(); press(host.querySelector('button[aria-label="Next step"]')); var c2 = cap(); press(host.querySelector('button[aria-label="Previous step"]')); press(host.querySelector('button[aria-label="Previous step"]')); var c3 = cap(); press(host.querySelector('button[aria-label="Replay"]')); var c4 = cap();
    helpLang = 'ar'; helpDemoGo(1, true); var capAr = (document.getElementById('hdCap') || {}).textContent || ''; helpLang = 'en';
    press(host.querySelector('button[aria-label="Close"]')); o.demoPlay = [oc1, c1, c2, c3, c4, /[؀-ۿ]/.test(capAr), host.innerHTML === '' && helpDemo === null];
    /* التقدّم التلقائي يقف مع «تقليل الحركة» */
    var mm0 = window.matchMedia; window.matchMedia = function(){ return { matches: true }; }; helpDemoOpen('trips_build'); var noTimer = helpDemo && helpDemo.timer === null; helpDemoClose(); window.matchMedia = function(){ return { matches: false }; }; helpDemoOpen('trips_build'); var hasTimer = helpDemo && helpDemo.timer !== null; helpDemoClose(); window.matchMedia = mm0; o.demoMotion = [noTimer, hasTimer];
    /* كل عرض يُفتح بشريحته المرسومة في بطاقة وجهته، ويمرّ المشغّل بكل خطوة: المؤشّر يجد هدفه ويحمل رقم الخطوة (ترقيم مستمر) — وخطوة النتيجة بلا مؤشّر · والمسرح بلا معرّفات · و✕ يُفرغه */
    window.matchMedia = function(){ return { matches: true }; }; helpView = null; openHelpModal();
    o.demoOpenAll = ALL.map(function(p){ helpOpenGroup(p[0], 'how'); helpDemoClose(); var b = document.querySelector('#help_card_' + p[0] + ' .help-demos button[onclick="helpDemoOpen(\'' + p[1] + '\')"]'); if (!b) return [p[1], 'no chip']; press(b); var hostX = document.getElementById('helpDemoHost_' + p[0]); var n = helpDemo ? helpDemo.frames.length : 0; var bad = [];
      for (var i = 0; i < n; i++){ helpDemoGo(i, true); var f = helpDemo.frames[i]; var want = !(f.done && f.point === '.hdm-none'); var ptr = document.getElementById('hdPtr'); if (helpDemo.found !== want) bad.push('p' + (i + 1)); else if (want && (f.sc ? (ptr.style.display !== 'none' || document.getElementById('hdRing').style.display === 'none') : (ptr.textContent !== String(i + 1) || ptr.style.display === 'none'))) bad.push('n' + (i + 1)); /* r143: مقتطف الجولة بإطاره وحده بلا رقم خطوة */ else if (!want && ptr.style.display !== 'none') bad.push('x' + (i + 1)); if ((document.getElementById('hdN') || {}).textContent !== (f.sc ? f.sc + ' / ' + f.of : (i + 1) + ' / ' + n)) bad.push('c' + (i + 1)); }
      var r2 = [p[1], !!(helpDemo && helpDemo.id === p[1]), n, bad.join(','), document.querySelectorAll('.hdm').length, document.querySelectorAll('#hdIn [id]').length]; press(hostX.querySelector('button[aria-label="Close"]')); r2.push(hostX.innerHTML === ''); return r2; });
    helpOpenGroup('places', 'how'); helpDemoClose(); press(document.querySelector('#help_card_places .help-demos button[onclick="helpDemoOpen(\'places_import\')"]')); helpDemoGo(7, true); var idsAll = Array.prototype.map.call(document.querySelectorAll('[id]'), function(e){ return e.id; }); o.demoDupIds = idsAll.length - idsAll.filter(function(x, i){ return idsAll.indexOf(x) === i; }).length; helpDemoClose(); window.matchMedia = mm0;
    /* وخطوة «اختر ملف Takeout» تجد زرها ولو كان الناظر زائرًا لم يدخل (قيس في r139: كانت تُرسم «Sign in to import» فلا مؤشّر) — والحساب لا يتبدّل بعدها */
    var cuV = currentUser, csV = currentUserSuspended; try{ currentUser = null; var fv = HELP_DEMOS.places_import.build()[7]; var bxv = document.createElement('div'); bxv.innerHTML = fv.html; var afterV = currentUser; currentUserSuspended = true; currentUser = cuV; var fsu = HELP_DEMOS.places_import.build()[7]; var bxs = document.createElement('div'); bxs.innerHTML = fsu.html; o.demoVisitor = [!!bxv.querySelector(fv.point), afterV === null, !!bxs.querySelector(fsu.point), currentUserSuspended === true && currentUser === cuV]; } finally { currentUser = cuV; currentUserSuspended = csV; }
    /* r141 (ق١٢-٢٣-٣٧ … ٤٩): الجولة المختصرة · صفحة «أقسام المساعدة» · فتح قسم يبدأ أول عروضه */
    helpLang = 'en'; helpView = null; openHelpModal(); helpOpenGroup('tour'); helpDemoClose(); var tb1 = Array.prototype.map.call(document.querySelectorAll('#help_card_tour button'), function(b){ return [b.getAttribute('onclick'), b.textContent]; }); var tfr = HELP_DEMOS.tour.build();
    press(document.querySelector('#help_card_tour .help-demos button[onclick="helpDemoOpen(\'tour\')"]')); var tcap = document.getElementById('hdCap'); var tc1 = [helpDemo ? helpDemo.id : '', !!document.querySelector('#helpDemoHost_tour .hdm'), tcap.querySelector('b') ? tcap.querySelector('b').textContent : '', tcap.textContent.indexOf(tfr[0].en) >= 0, (document.getElementById('hdN') || {}).textContent]; helpDemoClose();
    var tsc = tfr.filter(function(f, i){ return !i || tfr[i - 1].sc !== f.sc; }); /* r143: المشهد مقتطف أو أكثر */ o.tour = { btns: tb1, n: tsc.length, parts: tfr.length, rings: tfr.map(function(f, i){ return f.point !== '.hdm-none' ? i + 1 : 0; }).filter(Boolean), pace: tfr.every(function(f, i){ var last = i + 1 === tfr.length || tfr[i + 1].sc !== f.sc; return f.of === tsc.length && (last ? !f.ms : f.ms > 0 && f.ms < 3200); }), heads: tsc.map(function(f){ return [f.hen, f.har]; }), all: tfr.every(function(f){ return f.done === true && !f.fn && !!f.html && f.html.length > 200 && /[\u0600-\u06FF]/.test(f.ar) && !/[\u0600-\u06FF]/.test(f.en); }), play: tc1, titles: [HELP_DEMOS.tour.title.en, HELP_DEMOS.tour.title.ar] };
    var ixOf = function(){ return [((document.querySelector('#helpSections .help-group-h') || {}).textContent || ''), Array.prototype.filter.call(document.querySelectorAll('#helpSections .help-topic'), function(d){ return !!d.querySelector('.help-ix-d'); }).map(function(d){ return d.id + '|' + d.querySelector('.help-ix-n').textContent; }), document.querySelectorAll('#helpSections .help-card').length, Array.prototype.map.call(document.querySelectorAll('#helpSections .help-topic .help-ix-d'), function(d){ return d.textContent.length; }), Array.prototype.map.call(document.querySelectorAll('#helpSections .help-part-h'), function(d){ return d.textContent; }), Array.prototype.map.call(document.querySelectorAll('#helpSections .help-how-row button'), function(b){ return b.getAttribute('onclick') + ' | ' + b.textContent; }), (document.querySelector('#help_ix_tour button') || { getAttribute: function(){ return ''; } }).getAttribute('onclick')]; }; /* r145 (ق١٢-٢٤-١٣): صفحة الأقسام بثلاثة أقسام — عناوينها · شريط الوجهات الخمس · صف الجولة */ /* r143 (ق١٢-٢٤-٠٤): تحت كل عنوان سطر تعريفه */
    helpOpenGroup(''); var ixEn = ixOf(); press(document.getElementById('help_how_trips')); var ixHow = [helpView, helpMode, helpDemo ? helpDemo.id : '', (document.querySelector('#helpSections .help-part-h') || {}).textContent, document.querySelectorAll('#helpSections .help-topic').length]; press(document.querySelector('.help-back')); press(document.querySelector('#help_ix_tour button')); var ixTour = [helpView, helpDemo ? helpDemo.id : '', (document.querySelector('#helpSections .help-part-h') || {}).textContent]; press(document.querySelector('.help-back')); press(document.querySelector('#help_ix_trips button')); var ixGo = [helpView, helpMode, helpDemo ? helpDemo.id : '', (document.querySelector('.help-back') || { getAttribute: function(){ return ''; } }).getAttribute('onclick')]; press(document.querySelector('.help-back')); var ixBack = [helpView, helpDemo === null, document.querySelectorAll('#helpSections .help-topic').length];
    helpLang = 'ar'; helpOpenGroup(''); var ixAr = ixOf(); helpLang = 'en'; helpOpenGroup(''); o.helpIx = { en: ixEn, ar: ixAr, go: ixGo, back: ixBack, how: ixHow, tour: ixTour };
    helpOpenGroup('places', 'how'); var hst1 = document.getElementById('helpDemoHost_places'); var au1 = [helpView, helpMode, helpDemo ? helpDemo.id : '', (document.querySelector('.help-back') || { getAttribute: function(){ return ''; } }).getAttribute('onclick'), document.querySelectorAll('#help_card_places .help-demos button[onclick^="helpDemoOpen"]').length, !!hst1 && hst1.children.length === 0]; press(document.querySelector('#help_card_places .help-demos button[onclick^="helpDemoOpen"]')); au1.push(helpDemo ? helpDemo.id : ''); /* r146 (ق١٢-٢٤-٢٥): الصفحة المصورة تفتح على الشرائح بلا عرض جارٍ، والضغط على شريحة يبدأ عرضها */ helpOpenGroup('places'); var au1b = [helpMode, helpDemo === null, document.querySelectorAll('#helpSections .help-topic').length > 5]; helpOpenGroup('privacy'); var au2 = [helpView, helpDemo === null]; helpOpenGroup('howto'); var au3 = [helpView, helpDemo === null, helpOpenTopic !== '']; helpOpenGroup('curators', 'how'); var au4 = [helpDemo ? helpDemo.id : '', helpOpenTopic, document.querySelectorAll('#help_card_curators .help-demos button[onclick^="helpDemoOpen"]').length]; helpOpenGroup('addresses', 'how'); au4.push(helpDemo ? helpDemo.id : '', document.querySelectorAll('#help_card_addresses .help-demos button[onclick^="helpDemoOpen"]').length); /* r146: حتى القسم ذو العرض الواحد لا يبدأ وحده */ helpOpenGroup('import', 'how'); var au4b = [helpMode, helpDemo === null]; /* r145: قسم بلا عروض لا صفحة مصورة له */ helpOpenGroup('curators', 'how'); openHelpFor('Places'); var au5 = [helpView, helpMode, helpDemo === null]; /* r145 (ق١٢-٢٤-١٤ — أ): «؟» يفتح صفحة الأقسام دائمًا */ helpOpenGroup(''); o.helpAuto = [au1, au1b, au2, au3, helpDemo === null, au4, au4b, au5];
    /* عناوين الشرائح بترتيبها — المعتمد حرفًا، باللغتين */
    var chipsOf = function(){ var r = {}; Object.keys(HELP_DEMO_SETS).forEach(function(d){ helpOpenGroup(d, 'how'); helpDemoClose(); r[d] = Array.prototype.map.call(document.querySelectorAll('#help_card_' + d + ' .help-demos button'), function(b){ return b.textContent; }); }); return r; };
    helpLang = 'en'; helpView = null; openHelpModal(); o.demoChipsEn = chipsOf(); helpLang = 'ar'; helpView = null; openHelpModal(); o.demoChipsAr = chipsOf(); helpLang = 'en'; helpOpenGroup(''); /* r145: يعيد صفحة الأقسام ونوع الصفحة */ openHelpModal();
    var s2 = snap(); o.demoAllClean = Object.keys(s0).filter(function(n){ return (n !== 'msMost' && s0[n][0] !== s2[n][0]) || s0[n][1] !== s2[n][1]; });
    exportLang = xlS; communityScreenState.trips.sort = ctS; __xcFmt = xfS; plView = pvS; plMapKeyOpen = pkS; plFilterMain = pfS; plTownSel = ptS; plPanel = ppS; cityListCountry = pcS; if (rk0 === null) sessionStorage.removeItem(tkResumeKey()); else sessionStorage.setItem(tkResumeKey(), rk0); if (pk0 === undefined) delete __pk.cmCity; else __pk.cmCity = pk0;
    /* والعرض في المستوى الثاني أيضًا — الشرائح قبل المواضيع (طبقتان) · وإعادة رسم الإرشاد تغلق العرض بمؤقّته */
    helpOpenGroup('places', 'how'); helpDemoClose(); var dm = document.querySelector('#help_card_places .help-demos'); var before = !!dm && !document.querySelector('#helpSections .help-topic'); /* r145: الصفحة المصورة عروض بلا مواضيع */ press(document.querySelector('#help_card_places .help-demos button[onclick^="helpDemoOpen"]')); var inView = !!(helpDemo && helpDemo.id === 'places_import' && document.querySelector('#helpDemoHost_places .hdm')); press(document.querySelector('#help_card_places .help-card-a button')); /* «التفاصيل ›» */ o.demoInView = [inView, helpDemo === null, helpView === 'places' && helpMode === 'det' && document.querySelectorAll('#helpSections .help-topic').length > 5, before]; helpOpenGroup('');
    /* r145 (المراجعة المستقلة): (١) كل باب يفتح صفحة الأقسام مهما كانت آخر صفحة (٢) تبديل اللغة يعيد العرض الجاري بلغته على لقطته نفسها (الموقوف يبقى موقوفًا) — لا مسرح فارغ — والمغلق يبقى مغلقًا (٣) زر اللغة في الشريط العلوي والمساعدة مفتوحة يعيد رسمها */
    var lsR = localStorage.getItem('mp_help_lang');
    var stg = function(){ var hst = document.querySelector('#helpSections [id^="helpDemoHost_"]'); return [helpView, helpMode, helpDemo ? helpDemo.id : '', !!hst && hst.children.length > 0, helpLang]; };
    helpOpenGroup('places', 'how'); helpDemoClose(); document.getElementById('helpBackdrop').classList.remove('show'); openHelpFor(); var d1 = [helpView, helpMode, document.querySelectorAll('#helpSections .help-part-h').length, document.getElementById('helpBackdrop').classList.contains('show')];
    helpOpenGroup('tour'); press(document.getElementById('helpLangArBtn')); var d2 = stg();
    helpOpenGroup('places', 'how'); helpDemoOpen(HELP_DEMO_SETS.places[1]); helpDemoGo(2, true); /* موقوف على اللقطة الثالثة */ press(document.getElementById('helpLangEnBtn')); var d3 = stg(); d3[2] = d3[2] === HELP_DEMO_SETS.places[1]; d3.push(helpDemo ? helpDemo.i : -1, !!(helpDemo && helpDemo.timer));
    helpDemoClose(); press(document.getElementById('helpLangArBtn')); var d4 = stg();
    helpOpenGroup(''); mpLangSet('en'); var d5 = [document.querySelector('#helpSections .help-part-h').textContent, document.getElementById('helpSections').style.direction, document.getElementById('helpLangEnBtn').classList.contains('on')];
    helpOpenGroup('');
    o.helpR145 = [d1, d2, d3, d4, d5]; if (lsR === null) localStorage.removeItem('mp_help_lang'); else localStorage.setItem('mp_help_lang', lsR);
    helpLang = hl0; try{ closeHelpModal(); }catch(_){}
    o.demoCleanAfter = [TB === tb0, (userTrips || []).length === n0, Object.keys(localStorage).sort().join(',') === ls0];
  }catch(e){ o.errF = String(e && e.stack || e); }

  /* ── (ز) بطاقات الوجهات: زر الفعل المرسوم ينفّذ ما تصفه البطاقة ويغلق الإرشاد · الزائر بلا أفعال · لغة الإرشاد تُحفظ على الجهاز ── */
  try{
    /* r145 (ق١٢-٢٤-١٤ — المالك: «يحذف»): زر الفعل حُذف — لا زر فعل في صفحات التفاصيل الخمس لمستخدم ولا لزائر، وفي بطاقة كلٍّ منها زر واحد (الدليل المصور) */
    var noAct = function(){ return HELP_DESTS.map(function(id){ helpOpenGroup(id); return document.querySelectorAll('#helpSections [onclick^="helpAct"]').length + ':' + document.querySelectorAll('#help_card_' + id + ' .help-card-a button').length; }).join(' '); };
    helpView = null; helpOpenTopic = ''; openHelpModal(); o.actNone = [noAct(), typeof helpAct, typeof HELP_ACT];
    var cu7 = currentUser; currentUser = null; globalThis.__actorSync(currentUser); helpView = null; openHelpModal(); o.actGuest = [noAct(), document.querySelectorAll('#helpSections .help-card').length, document.getElementById('helpCloseBtn').textContent]; currentUser = cu7; globalThis.__actorSync(currentUser); document.getElementById('helpBackdrop').classList.remove('show');
    /* اللغة: زر «عربي» المرسوم يحفظها · والعناوين والمواضيع بالعربية · وأسماء الأزرار تبقى كما في الشاشة */
    var hl7 = helpLang, ls7 = localStorage.getItem('mp_help_lang'); helpView = null; openHelpModal(); press(document.getElementById('helpLangArBtn')); var lsAr = localStorage.getItem('mp_help_lang');
    press(document.querySelector('#help_ix_trips button')); var arHeads = Array.prototype.map.call(document.querySelectorAll('#helpSections .help-topic-h span:first-child'), function(x){ return x.textContent; });
    o.lang = [lsAr, document.getElementById('helpSections').style.direction, arHeads.length === helpTopicsOf('trips').length, arHeads[0], (document.querySelector('#help_card_trips .help-card-a button') || {}).textContent, (document.querySelector('.help-back') || {}).textContent];
    press(document.getElementById('helpLangEnBtn')); o.lang.push(localStorage.getItem('mp_help_lang'), helpView);
    helpLang = hl7; if (ls7 === null) localStorage.removeItem('mp_help_lang'); else localStorage.setItem('mp_help_lang', ls7); helpView = null; helpMode = 'det'; helpOpenTopic = ''; document.getElementById('helpBackdrop').classList.remove('show');
    /* الجدول: كل موضوع بلغتيه · لا وسم بناء في نص ظاهر · أسماء ui في اللغتين */
    var tagRe = /\br\d{2,3}[a-z]?(-[\u0600-\u06FF]+)?\b/; o.table = [HELP_TOPICS.length, HELP_TOPICS.filter(function(t){ return !(t.en && t.en.h && t.en.b && t.ar && t.ar.h && t.ar.b); }).map(function(t){ return t.id; }), HELP_TOPICS.filter(function(t){ return tagRe.test(t.en.h + t.en.b + t.ar.h + t.ar.b); }).map(function(t){ return t.id; }), HELP_TOPICS.filter(function(t){ return t.ui.some(function(n){ return t.en.b.indexOf(n) < 0 || t.ar.b.indexOf(n) < 0; }); }).map(function(t){ return t.id; }), HELP_TOPICS.reduce(function(a, t){ return a + t.tags.length; }, 0), HELP_TOPICS.reduce(function(a, t){ return a + t.ui.length; }, 0)];
    openSymbols(); var sy7 = document.getElementById('dashBody').innerHTML; openIconsGuide(); var ig7 = document.getElementById('dashBody').innerHTML; closeModalById('dashBackdrop');
    o.oneSource = [CARD_ACTIONS.length, CARD_ACTIONS.every(function(a){ return sy7.indexOf(a[2]) >= 0 && ig7.indexOf(a[2]) >= 0 && sy7.indexOf('<span class="ig-nm">' + a[1] + '</span>') >= 0 && ig7.indexOf('<span class="ig-nm">' + a[1] + '</span>') >= 0; }), tagRe.test(sy7.replace(/<[^>]+>/g, ' ')), /Add from My places|Save this day/.test(sy7)];
  }catch(e){ o.errG = String(e && e.stack || e); }

  /* ── (ح) ما وجدته المراجعة المستقلة (١١ نوفمبر) — كل بند بقياسه ── */
  try{ /* الوصول: يسقط بعد أسبوع · ويُستهلك عند أول دخول مكتمل — فلا يعيد فتح الوجهة في جلسة لاحقة · وسجل المستخدم الجديد يأخذ حقوله عبر registerUserRecord نفسها */
    var c0g = cmOpenList; var opened = []; cmOpenList = function(a, b, c){ opened.push([a, b, c]); };
    try{
      localStorage.setItem('mp_arrival', JSON.stringify({ src: 'ulist', to: 'l.uOTH_r110p', at: Date.now() - 8 * 86400000 })); o.arrOld = [mpArrivalRead() === null, localStorage.getItem('mp_arrival') === null];
      sessionStorage.removeItem('mp_arrival_opened'); localStorage.setItem('mp_arrival', JSON.stringify({ src: 'ulist', to: 'l.uOTH_r110p', at: Date.now() })); var ro1 = mpArrivalOpen(); var gone = localStorage.getItem('mp_arrival') === null; sessionStorage.removeItem('mp_arrival_opened'); var ro2 = mpArrivalOpen(); o.arrOnce = [ro1, gone, ro2, opened.length];
      localStorage.setItem('mp_arrival', JSON.stringify({ src: 'ulist', ref: 'qr', at: Date.now() })); var ro3 = mpArrivalOpen(); o.arrNoTo = [ro3, localStorage.getItem('mp_arrival') === null];
      var cuX = currentUser, bump0 = mpData.dailyStats.bump; mpData.dailyStats.bump = async function(){};
      try{ currentUser = { uid: 'uNEWUSERNEWUSERNEWUSER01', email: 'new@x' }; globalThis.__actorSync(currentUser); localStorage.setItem('mp_arrival', JSON.stringify({ src: 'ulist', ref: 'qr', by: '0123456789', to: 'l.uOTH_r110p', at: Date.now() })); await registerUserRecord(); var ud = await mpData.users.get('uNEWUSERNEWUSERNEWUSER01'); var dd = (ud && ud.exists) ? ud.data() : {}; o.regRef = [dd.refBy, dd.refSrc, dd.refCh, dd.refTo, dd.email, mpSharerFor === 'uNEWUSERNEWUSERNEWUSER01']; try{ await db.collection('users').doc('uNEWUSERNEWUSERNEWUSER01').delete(); }catch(_){} }
      finally { currentUser = cuX; globalThis.__actorSync(currentUser); mpData.dailyStats.bump = bump0; localStorage.removeItem('mp_arrival'); sessionStorage.removeItem('mp_arrival_opened'); await mpSharerInit(); }
    } finally { cmOpenList = c0g; }
  }catch(e){ o.errH2 = String(e && e.stack || e); }
  try{ /* الطابور: مستند ترفضه القواعد (عدّاد لقائمة غير موجودة) لا يُسقط الدفعة — المقبول يُكتب والمرفوض يخرج · واسم قائمة مستورَدة لا يدخل معرّف مستند · والمحمول مفاتيحه معلومة */
    for (var dr = 0; dr < 20; dr++){ await mpTrack._flush(true); await wait(20); if (!Object.keys(mpTrack._buf).length) break; } /* r116: حتى يفرغ الطابور كله — مستند فيه أكثر من ستة مفاتيح يُكتب على دورات (≤ ٦ في الكتابة)، فكان «ثبات عدد المستندات» يتوقف وفيه مفاتيح تنتظر فتؤخّر share_link دورة */ /* يُصرَّف ما ينتظر (٣٠ مستندًا في الدورة) حتى يثبت الطابور — ليكون ما يُضاف بعده في دفعة واحدة */
    var dayP = Object.keys(mpTrack._buf)[0]; mpTrack.hit('share_link', { personal: true }); var evPath = Object.keys(mpTrack._buf).filter(function(k){ return /^analytics\/events_.*__all__all$/.test(k); })[0] || ''; var evId = evPath.split('/')[1];
    var rd = async function(){ var sn = globalThis.__storeGet('analytics/' + evId); return (sn && sn.share_link) || 0; }; /* المحور ١: مستند القياس لا يقرؤه غير مالك التطبيق (القاعدة) — الحكم من المخزن لا بقراءة الصفحة */ var sl0 = await rd();
    mpTrack.statsPlaceList('uGHOSTGHOSTGHOSTGHOST00_nolist', 'https://maps.app.goo.gl/ghost', 'open_total');
    var q1 = []; for (var gq = 0; gq < 30; gq++){ q1 = Object.keys(mpTrack._buf); if (q1.some(function(k){ return /^stats_places\/uGHOST/.test(k); })) break; await wait(2); } /* r129: كانت تنتظر ٦٠ مللي ثانية ثم تلتقط الطابور — مؤقّت التصريف التلقائي قد يسبق اللقطة فتفشل المحطة مرة من ثلاث. الآن تلتقطه لحظة دخوله */ await mpTrack._flush(true); await wait(30); var q2 = Object.keys(mpTrack._buf); var sl1 = await rd();
    mpTrack.hit('share_link', { personal: true }); await mpTrack._flush(true); await wait(30); var sl2 = await rd();
    o.flushDrop = [q1.some(function(k){ return /^stats_places\/uGHOST/.test(k); }), q2.some(function(k){ return /^stats_places\/uGHOST/.test(k); }), sl1 - sl0, sl2 - sl1]; /* الطابور قد يحمل بقية المحمول (٥٠ في الكتابة) — لا يُشترط فراغه */
    mpTrack.hit('place_open', { cat: 'tk:Exes secret spots' }); var tkPaths = Object.keys(mpTrack._buf); o.tkSlug = [tkPaths.some(function(k){ return /tk_|exes|secret/i.test(k); }), tkPaths.some(function(k){ return /^analytics\/events_.*__all$/.test(k); })]; await mpTrack._flush(true);
    var cs0 = localStorage.getItem('mp_track_carry'); var allC = JSON.parse(cs0 || '{}') || {}; allC.evil_key = 5; /* الصيغة القديمة بمفتاح غريب */ allC.sEVILTAB = { evil_key: 9, t: 0 }; /* r116-ح: وحصّة تبويب أُغلق بمفتاح غريب */ localStorage.setItem('mp_track_carry', JSON.stringify(allC)); mpTrack.carryLoad(); mpTrack.count('evil_key', 3);
    o.carryOk = [('evil_key' in mpTrack._stats.carry), /evil_key/.test(localStorage.getItem('mp_track_carry') || ''), Object.keys(mpTrack._buf).some(function(k){ return 'evil_key' in mpTrack._buf[k]; })];
    if (cs0 === null) localStorage.removeItem('mp_track_carry'); else localStorage.setItem('mp_track_carry', cs0);
  }catch(e){ o.errH3 = String(e && e.stack || e); }
  try{ /* ضغط اسم مستخدم (ownerLink) ليس «فتح مكان» */
    var vcu0 = viewCommunityUser; viewCommunityUser = function(){}; var sumPO = function(){ var b = mpTrack._buf, n = 0; Object.keys(b).forEach(function(k){ n += b[k].place_open || 0; }); return n; };
    try{ var hold = document.createElement('div'); hold.innerHTML = ownerLink('uOTH', 'oth'); document.body.appendChild(hold); var po0 = sumPO(); var ev1 = document.createEvent('Event'); ev1.initEvent('click', true, true); hold.querySelector('a').dispatchEvent(ev1); var po1 = sumPO(); /* r145: القراءة فور الضغط — الالتقاط متزامن، والانتظار كان يفتح نافذة لإرسال دوري يفرغ الطابور بين الضغط والقراءة (وقع مرة: [true,0,0]) */ await wait(20); var tile = document.createElement('div'); tile.innerHTML = '<a data-mpsrc="community" data-mpcat="coffee" href="https://maps.app.goo.gl/x" onclick="return false">t</a>'; document.body.appendChild(tile); var ev2 = document.createEvent('Event'); ev2.initEvent('click', true, true); tile.querySelector('a').addEventListener('click', function(e){ e.preventDefault(); }); var po2 = sumPO(); tile.querySelector('a').dispatchEvent(ev2); var po3 = sumPO(); await wait(20); o.ownerClick = [/class="place-link/.test(hold.innerHTML), po1 - po0, po3 - po2]; hold.remove(); tile.remove(); }
    finally { viewCommunityUser = vcu0; }
  }catch(e){ o.errH5 = String(e && e.stack || e); }
  try{ /* قائمة المصدر على البلاطة: لصف من قائمة مفتوحة وبرابط · لا لصف من المفكرة ولا لمحطة رحلة · والمسرح خامل وبلا معرّفات · ويُغلق مع الإرشاد · والنسخة تعود لحال الإضافة */
    var rowOf = function(pp){ var d7 = document.createElement('div'); d7.innerHTML = othersPlaceRowHtml(pp, { uid: 'uOTH', nickname: 'oth' }, { id: 'r110p', name: 'Parityville' }, 'coffee', null); var a7 = d7.querySelector('a[data-mpsrc]'); return a7 ? a7.getAttribute('data-mplist') : 'no tile'; };
    o.mplist = [rowOf({ id: 'x1', name: 'A', url: 'https://maps.app.goo.gl/oth1' }), rowOf({ id: 'x1', name: 'A', url: 'https://maps.app.goo.gl/oth1', nolist: true }), rowOf({ id: 'x9', name: 'Typed stop', url: '' })];
    var ttl = document.getElementById('plPlaceTitle'), del = document.getElementById('plDeleteBtn'); var t0x = ttl.textContent, d0x = del.style.display; ttl.textContent = '✏️ Edit place'; del.style.display = '';
    var fr9 = HELP_DEMOS.places.build().filter(function(f){ return /plPlaceTitle/.test(f.html); })[0].html; /* r139: أول خطوة تعرض نافذة المكان (قبلها شاشات Google Maps) */ var b9 = document.createElement('div'); b9.innerHTML = fr9; o.cloneFresh = [(b9.querySelector('[data-hid="plPlaceTitle"]') || {}).textContent, (b9.querySelector('[data-hid="plDeleteBtn"]') || { style: {} }).style.display, ttl.textContent === '✏️ Edit place']; ttl.textContent = t0x; del.style.display = d0x;
    helpView = null; openHelpModal(); helpOpenGroup('trips', 'how'); helpDemoClose(); press(document.querySelector('#help_card_trips .help-demos button[onclick^="helpDemoOpen"]')); var stg = document.getElementById('hdStage');
    o.stage = [stg.hasAttribute('inert'), stg.getAttribute('aria-hidden'), document.querySelectorAll('#hdIn [id]').length, Array.prototype.every.call(document.querySelectorAll('#hdIn a, #hdIn button, #hdIn input, #hdIn select, #hdIn textarea'), function(x){ return x.getAttribute('tabindex') === '-1'; }), document.querySelectorAll('#hdIn button').length > 3];
    closeHelpModal(); o.stageClosed = [helpDemo === null, document.getElementById('helpDemoHost_trips') ? document.getElementById('helpDemoHost_trips').innerHTML === '' : true, document.getElementById('helpBackdrop').classList.contains('show')];
    var ce = HELP_TOPICS.find(function(t){ return t.id === 'cards.export'; }), tb9 = HELP_TOPICS.find(function(t){ return t.id === 'trips.both'; }), tk9 = HELP_TOPICS.find(function(t){ return t.id === 'trips.kinds'; }), ts9 = HELP_TOPICS.find(function(t){ return t.id === 'trips.saved'; });
    o.helpFix = [/beside each place that opens it in Google Maps/.test(ce.en.b) && /one larger code in its footer/.test(ce.en.b), /بجانب كل مكان يفتحه في Google Maps/.test(ce.ar.b) && /رمزاً أكبر في تذييلها/.test(ce.ar.b), /* r116-هـ: رمز المكان ما زال يفتح خرائط جوجل — ورمز التذييل الجديد هو الذي يفتح القائمة في MyPickz */ !/＋ Places|✎ Not in My places/.test(tb9.en.b + tb9.ar.b), /inside this plan/.test(tk9.en.b) && /داخل هذه الخطة/.test(tk9.ar.b), /chip in Places/.test(ts9.en.b) && /شريحتها في Places/.test(ts9.ar.b)];
  }catch(e){ o.errH4 = String(e && e.stack || e); }

  try{ [o.idLin, o.idMulti].forEach(function(id){ if (!id) return; userTrips = (userTrips || []).filter(function(x){ return x.id !== id; }); delete resolvedTripCache[id]; delete tripSavedJson[id]; }); currentTripId = null; }catch(_){}
  window.__tbCloseReal = false; showToast = st0; window.__mpSheetAuto = a0; o.toasts = toasts.slice(-6);
  return JSON.stringify(o);
})()
