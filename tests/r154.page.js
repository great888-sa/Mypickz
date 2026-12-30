async function(W, out){ /* r154 — جسم المحطة: يجري داخل عالم __r152Base (باريس بمركزها · حافظة · رسائل) ويعيده W.done كما كان. المعجم هنا: Paris · Innerbourg (١٠ كم — داخل نطاق المدينة) · Nearby (٤٩ كم) · Farville (١١٦ كم) · Midtown (١٩٤ كم) · Twinville (٥٤٠ كم — سميّة بعيدة) */
  var c = W.c, CITY = W.CITY, J = JSON.stringify; var r1 = function(x){ return Math.round(x * 100) / 100; };
  var GZ = [{ id: CITY, n: 'Paris', lat: 48.8566, lng: 2.3522, p: 2000000 }, { id: 'inb', n: 'Innerbourg', lat: 48.95, lng: 2.35, p: 20000 }, { id: 'nrb', n: 'Nearby', lat: 49.30, lng: 2.35, p: 9000 }, { id: 'farv', n: 'Farville', lat: 49.90, lng: 2.30, p: 50000 }, { id: 'midt', n: 'Midtown', lat: 50.60, lng: 2.35, p: 30000 }, { id: 'twin', n: 'Twinville', lat: 44.00, lng: 2.35, p: 800 }];
  gazLoad = async function(){ return GZ; }; /* W.done يعيد الأصل */
  var ms0 = mpSheet, asked = [], ans = 'ok'; /* الزر البارز (ok): فوق ٣٠٠ كم «Near مدينتك» ودونه «In البلدة · المسافة» — والآخر alt */ mpSheet = async function(o){ asked.push([__off(String(o.title)), __off(String(o.text)), __off(String(o.ok)), __off(String(o.alt)), o.alt2 === undefined]); return ans; };
  var P = { tw: [48.70, 2.45], mid: [50.55, 2.40], in1: [48.86, 2.36], in2: [48.85, 2.34], in3: [48.87, 2.33], in4: [48.84, 2.37], tag: [48.72, 2.20] };
  try{
    /* (أ) محلِّل بلدة الوكيل */
    var ctx = await tkAgentCtx(); var tw = function(parts){ var t = tkAgentTown(ctx, parts); return [t.town ? 'town' : t.unknown ? 'unknown' : t.self ? 'self' : t.none ? 'none' : '?', t.name || '', t.twin || 0, t.town ? r1(t.lat) : null]; };
    out.A = [tw(['Twinville']), tw(['Midtown']), tw(['Farville']), tw(['Nearby']), tw(['Paris']), tw([]), tw(['Nowhereville']), tw(['Le Marais', 'Twinville'])]; out.A2 = tw(['Smallville', 'Ile-de-Nowhere']); /* المراجعة المستقلة ٨: بلدة مجهولة تُسمّى بأول جزء */
    /* (ب) رد الوكيل: سبعة أماكن */
    c['tk:Agent'] = { active: true, places: [W.mk('ag1', 'Twin Park'), W.mk('ag2', 'Mid Museum'), W.mk('ag3', 'NoTown Cafe'), W.mk('ag4', 'Backed Cafe'), W.mk('ag5', 'City Named'), W.mk('ag6', 'Full Code'), W.mk('ag7', 'Tagged Twin', { town: 'Twinville' })] }; await saveMyCityList(); renderPlacesMine(); await new Promise(function(r){ setTimeout(r, 300); });
    tkAgentOpen('unpinned'); var N = function(id){ return tkAgent.keys.indexOf(W.K(id)) + 1; }; var code = tkAgent.code;
    plSuggestCache[W.K('ag4')] = { strong: true, lat: P.in2[0], lng: P.in2[1] };
    var f0 = tkPlusEncode(P.in4[0], P.in4[1]); var full = f0.slice(0, 8) + '+' + f0.slice(8); /* رمز كامل: لا مرجع له فلا يُسأل عن بلدته */
    W.clip = [code, N('ag1') + ' | ' + W.code(P.tw[0], P.tw[1]) + ' Twinville | cafe', N('ag2') + ' | ' + W.code(P.mid[0], P.mid[1]) + ' Midtown | cafe', N('ag3') + ' | ' + W.code(P.in1[0], P.in1[1]) + ' | cafe', N('ag4') + ' | ' + W.code(P.in2[0], P.in2[1]) + ' | cafe', N('ag5') + ' | ' + W.code(P.in3[0], P.in3[1]) + ' Paris | cafe', N('ag6') + ' | ' + full + ' | cafe', N('ag7') + ' | ' + W.code(P.tag[0], P.tag[1]) + ' | cafe'].join('\n');
    await tkAgentPaste(); await new Promise(function(r){ setTimeout(r, 100); });
    var row = function(id){ var r = tkAgent.rows[W.K(id)]; return r ? [r1(r.lat), r1(r.lng), r.flags.map(function(f){ return f.t + (f.km != null ? ':' + f.km : ''); }).join(','), r.out || '', r.ref || ''] : null; };
    out.B = { ag1: row('ag1'), ag2: row('ag2'), ag3: row('ag3'), ag4: row('ag4'), ag5: row('ag5'), ag6: row('ag6'), ag7: row('ag7') };
    var list = tkAgentList(); out.Border = list.map(function(x){ return x.p.id + (x.sg.flags.length ? '!' : ''); }).join(' ');
    var d = W.dash(); out.Bsheet = [d.indexOf('✓ From your agent · 3 · ticked') >= 0, d.indexOf('~ To review and confirm · 4 · tick ☐ to pin') >= 0, d.indexOf('⚠ No town name with the code') >= 0, d.indexOf('⚠ Outside Paris (') >= 0, (d.match(/⚠ Outside Paris(?! \()/g) || []).length];
    var why = tkAgentWhy(tkAgent.rows[W.K('ag3')]); var l0 = helpLang; out.Bwhy = __off(why);
    mpLangSet('ar'); out.Bar = [mpArOf('No town name with the code'), mpArOf('This reply is not for the last command you copied — copy the command again'), mpArOf('Where is this place?'), mpArOf('~ To review and confirm · 4 · tick ☐ to pin'), mpArOf('To review and confirm · 4')]; mpLangSet(l0);
    closeModalById('dashBackdrop'); tkAgentDrop();
    /* (ج) المسار اليدوي */
    var ref = async function(name, o){ var g = await tkTownRef(name, o); return g ? (g.cancel ? 'cancel' : [g.town ? 'town' : g.self ? (g.near ? 'near' : 'self') : '?', __off(String(g.name || '')), r1(g.lat)]) : null; };
    out.C0 = [await ref('Twinville'), await ref('Midtown'), await ref('Farville'), await ref('Nearby'), asked.length];
    Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; });
    ans = 'ok'; var c1 = await ref('Twinville', { ask: true }); var n1 = asked.length; var c1b = await ref('Twinville', { ask: true }); var n1b = asked.length; /* الجواب يُعاد مرة واحدة */
    ans = 'alt'; var c2 = await ref('Twinville', { ask: true }); ans = 'x'; Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; }); var c3 = await ref('Twinville', { ask: true });
    out.C1 = [c1, n1, c1b, n1b, c2, c3, asked[0]];
    Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; }); asked.length = 0; ans = 'ok';
    out.C2 = [await ref('Midtown', { ask: true }), asked.length, asked[0] && asked[0][2], asked[0] && asked[0][3], await ref('Nearby', { ask: true }), asked.length];
    Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; }); asked.length = 0; ans = 'ok';
    var pp = await tkPlusPoint(W.code(P.tw[0], P.tw[1]) + ' Twinville', null); out.C3 = [pp && !pp.err ? [r1(pp.lat), r1(pp.lng)] : (pp && __off(pp.err)), asked.length];
    Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; }); asked.length = 0; ans = 'alt';
    var pq = await tkPlusPoint(W.code(43.95, 2.40) + ' Twinville', null); out.C4 = [pq && !pq.err ? [r1(pq.lat), r1(pq.lng)] : (pq && __off(pq.err)), asked.length];
    /* مرجع لين (ورقة محطة الرحلة): السؤال بمدينة الرحلة */
    Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; }); asked.length = 0; ans = 'ok';
    var ps = await tkPlusPoint(W.code(P.tw[0], P.tw[1]) + ' Twinville', { lat: 48.8566, lng: 2.3522, name: 'Paris', soft: true, cc: 'FR', id: CITY }); out.C5 = [ps && !ps.err ? [r1(ps.lat), r1(ps.lng)] : (ps && __off(ps.err)), asked.length, asked[0] && asked[0][2]];
    /* العربية: قالب الجملة الجديدة */
    mpLangSet('ar'); out.Car = [mpArOf('The code came with “' + mpUt('Twinville') + '”. The ' + mpUt('Twinville') + ' we know is 540 km from ' + mpUt('Paris') + ' — it may be another town with the same name.'), mpArOf('In ' + mpUt('Twinville') + ' · 540 km'), mpArOf('Near ' + mpUt('Paris'))].map(function(s){ return __off(s); }); mpLangSet(l0);
    /* (هـ) القاعدة الواحدة (ق١٢-٣٠-٢٢): حيّ داخل النطاق · بلدة قريبة · بلدة لا يعرفها المعجم · صف بعيد بلا بلدة — وشريحة «Outside the city» */
    var ctx2 = await tkAgentCtx(); var cl = function(n){ var t = tkAgentTown(ctx2, [n]); return [t.town ? t.cls : (t.unknown ? 'unknown' : '?')]; }; out.E0 = [Math.round(ctx2.rr * 10) / 10, cl('Innerbourg'), cl('Nearby'), cl('Farville'), cl('Twinville'), ['Innerbourg', 'Nearby', 'Farville'].map(function(n){ var r = GZ.filter(function(x){ return x.n === n; })[0]; return plTownClassOf(ctx2.cur, ctx2.curRow, ctx2.cc, ctx2.g, r).k; }).join(',')];
    var PE = { inb: [48.95, 2.36], nrb: [49.31, 2.36], unk: [48.74, 2.21], far: [49.33, 2.35], farther: [49.75, 2.35] }; var fullOf = function(a){ var f = tkPlusEncode(a[0], a[1]); return f.slice(0, 8) + '+' + f.slice(8); };
    c['tk:Agent2'] = { active: true, places: [W.mk('ae1', 'In District'), W.mk('ae2', 'Near Town'), W.mk('ae3', 'Unknown Town'), W.mk('ae4', 'Far No Town'), W.mk('ae5', 'Farther No Town'), W.mk('ae6', 'Tagged Before', { town: 'OldTag' })] }; await saveMyCityList(); renderPlacesMine(); await new Promise(function(r){ setTimeout(r, 300); });
    tkAgentOpen('unpinned'); var N2 = function(id){ return tkAgent.keys.indexOf(W.K(id)) + 1; }; var code2 = tkAgent.code;
    W.clip = [code2, N2('ae1') + ' | ' + W.code(PE.inb[0], PE.inb[1]) + ' Innerbourg | cafe', N2('ae2') + ' | ' + W.code(PE.nrb[0], PE.nrb[1]) + ' Nearby | cafe', N2('ae3') + ' | ' + W.code(PE.unk[0], PE.unk[1]) + ' Nowhereville | cafe', N2('ae4') + ' | ' + fullOf(PE.far) + ' | cafe', N2('ae5') + ' | ' + fullOf(PE.farther) + ' | cafe', N2('ae6') + ' | ' + fullOf([49.36, 2.39]) + ' | cafe'].join('\n');
    await tkAgentPaste(); await new Promise(function(r){ setTimeout(r, 100); });
    var rw = function(id){ var r = tkAgent.rows[W.K(id)]; return r ? [r.flags.map(function(f){ return f.t + (f.km != null ? ':' + f.km : ''); }).join(','), r.out || '', r.area || '', r.outOn === true, tkAgentOutOn(r)] : null; };
    out.E1 = { ae1: rw('ae1'), ae2: rw('ae2'), ae3: rw('ae3'), ae4: rw('ae4'), ae5: rw('ae5'), ae6: rw('ae6') };
    var d2 = W.dash(); var chipOf = function(id){ var m = d2.match(new RegExp('<button type="button" class="chip tog( on)?" data-agent-out="' + W.K(id).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"[^>]*aria-pressed="(true|false)">(.*?)</button>')); return m ? [!!m[1], m[2], __off(m[3].replace(/<[^>]+>/g, ''))] : null; };
    out.E2 = [chipOf('ae1'), chipOf('ae2'), chipOf('ae3'), chipOf('ae4'), chipOf('ae5'), chipOf('ae6'), d2.split('data-agent-out=').length - 1, tkAgentList().map(function(x){ return x.p.id + (tkConfirmSkip[W.K(x.p.id)] ? '-' : '+'); }).join(' ')];
    /* التبديل: البلدة القريبة تُطفأ · البلدة المجهولة تُضاء · ثم يُختار الثلاثة ويُثبَّتون */
    tkAgentOutTick(W.K('ae2')); tkAgentOutTick(W.K('ae3')); tkAgentOutTick(W.K('ae1')) /* صف بلا شريحة: لا أثر */; var d3 = W.dash(); d2 = d3; out.E3 = [tkAgentOutOn(tkAgent.rows[W.K('ae2')]), tkAgentOutOn(tkAgent.rows[W.K('ae3')]), tkAgentOutOn(tkAgent.rows[W.K('ae1')]), chipOf('ae2'), chipOf('ae3')];
    var af1 = tkAreaFor, arm1 = tkAreasRefreshMany; tkAreaFor = async function(){ return { area: '' }; }; tkAreasRefreshMany = async function(){ return { set: 0, cleared: 0 }; };
    try{ tkConfirmTick(W.K('ae2')); tkConfirmTick(W.K('ae3')); tkConfirmTick(W.K('ae4')); await tkConfirmGo(); await new Promise(function(r){ setTimeout(r, 250); });
      var pl2 = function(id){ var q = W.find(id).p; return [!!q.geo, 'town' in q ? q.town : null, q.area || '', q.areaBy || '']; };
      out.E4 = { ae1: pl2('ae1'), ae2: pl2('ae2'), ae3: pl2('ae3'), ae4: pl2('ae4'), ae5: pl2('ae5'), net: String((W.net().match(/AGENT PINS · [^⏱]*/g) || []).pop() || '').replace(/: [0-9.]+s\s*$/, '') };
      closeModalById('dashBackdrop'); await tkUndoConfirm(); out.E5 = ['ae1', 'ae2', 'ae3', 'ae4'].map(function(id){ var q = W.find(id).p; return [!q.geo, 'town' in q, 'area' in q]; });
    } finally { tkAreaFor = af1; tkAreasRefreshMany = arm1; }
    try{ closeModalById('dashBackdrop'); tkAgentDrop(); }catch(_){}
    /* (و) «إضافة مكان» بسطر الوكيل: بلدة قريبة معروفة تضيء «Outside the city» في النافذة · حيّ داخل النطاق وبلدة مجهولة لا يضيئانه */
    var addFill = async function(line){ openPlPlaceModal(); await new Promise(function(r){ setTimeout(r, 60); }); plParseShare('MP-ADD\n1 | T | ' + line + ' | coffee |'); await new Promise(function(r){ setTimeout(r, 350); }); var r = [plModalTown === true, document.getElementById('plArea').value, !!(plTownGeo && Math.abs(plTownGeo.lat - 49.30) < 0.01)]; closePlPlaceModal(); return r; };
    out.F = [await addFill(W.code(PE.nrb[0], PE.nrb[1]) + ' Nearby, France'), await addFill(W.code(PE.inb[0], PE.inb[1]) + ' Innerbourg, France'), await addFill(W.code(PE.unk[0], PE.unk[1]) + ' Nowhereville, France')];
    { var cg1 = cityGeoOf, rej = []; var onRej = function(ev){ rej.push(String(ev && ev.reason)); }; window.addEventListener('unhandledrejection', onRej); cityGeoOf = async function(){ return null; }; try{ out.F2 = await addFill(W.code(PE.nrb[0], PE.nrb[1]) + ' Nearby, France'); } finally { cityGeoOf = cg1; window.removeEventListener('unhandledrejection', onRej); } out.F2.push(rej.length); } /* المراجعة المستقلة ٤: مدينة بلا مركز معروف — السطر يُقرأ ولا خطأ، والمفتاح لا يضاء (لا مسافة تُحسب) */
    /* (د) الدليل: نصوص اللقطات المنقولة */
    var hl0 = helpLang; helpLang = 'en'; var pin = HELP_DEMOS.places_pin.build(), pl = HELP_DEMOS.places.build(), im = HELP_DEMOS.places_import.build(); helpLang = hl0;
    out.D = [pin[7].en, pin[7].ar, pin[8].en, pin[8].ar, pl[8].ar, pl[7].done === true && pl[9].fn === 'plPasteUrl', im[9].en.indexOf('When an import ends') === 0 && im[8].en.indexOf('Pick the .zip') === 0 && im[14].en.indexOf('Places that got no category') === 0, pin[6].en.indexOf('Pin a little off?') === 0 && pin[9].fn === 'cmFarFix', typeof HELP_DEMOS.places_agent, HELP_DEMOS.tour.build().some(function(t){ return t.html === im[15].html; })];
    out.consts = [GAZ_ALIAS_KM, GAZ_NAMESAKE_KM, TK_PLUS_FAR_KM];
  } finally { Object.keys(c).forEach(function(k){ if (c[k] && Array.isArray(c[k].places)) c[k].places = c[k].places.filter(function(p){ return !/^ae\d+$/.test(String(p && p.id)); }); }); /* أماكن الجزء (هـ) تخرج مع المحطة — W.done يزيل ag وحدها، فكانت الستة تبقى في قائمة باريس وتدخل محطات لاحقة (كشفته الرحلة الكاملة) */ mpSheet = ms0; Object.keys(tkTownAsked).forEach(function(k){ delete tkTownAsked[k]; }); delete plSuggestCache[W.K ? (function(){ try{ return W.K('ag4'); }catch(_){ return ''; } })() : '']; }
}
