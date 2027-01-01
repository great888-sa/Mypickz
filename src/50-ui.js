/* =========================================================
   5) واجهة المستخدم
   ========================================================= */




// --- اسم/أيقونة التصنيف الفرعي (مشترك لكل المدن) ---
// ر٦٩ع (N-050): مُحلّ واحد للاسم والأيقونة — يقبل المعرّف أو الاسم المعروض القديم
function catLegacyHint(id){ const c = customItems.find(function(x){ return x.id === id; }); return (c && c.legacySection && isOwner) ? ' <span class="dim">· from ' + escapeHtml(c.legacySection) + '</span>' : ''; } // ز-١-ج-٣: أصل التصنيف المخصَّص اليتيم لصاحبه
/* r123 (ق١٢-١٠-١٢ — وسام المنتقي D+): شريطان وقرص بحلقة ونجمة؛ يحلّ محل ✧ قبل الاسم وفي الشارة وأيقونة التبويب. المقاس: 20 قبل الاسم وشريحة الحساب · 14 في الشارة · 30 في البطاقات */
const CUR_MEDAL_D = '<path d="M7.09 13.85 L5.6 22.5 l6.4 -3.2 l6.4 3.2 L16.91 13.85 A6.9 6.9 0 0 1 7.09 13.85 z"/><path fill-rule="evenodd" d="M12 1.5 a7.5 7.5 0 1 0 0 15 a7.5 7.5 0 1 0 0 -15 z M12 2.85 a6.15 6.15 0 1 0 0 12.3 a6.15 6.15 0 1 0 0 -12.3 z M12 3.95 a5.05 5.05 0 1 0 0 10.1 a5.05 5.05 0 1 0 0 -10.1 z M12 5.1 L12.97 7.67 L15.71 7.79 L13.57 9.51 L14.29 12.16 L12 10.65 L9.71 12.16 L10.43 9.51 L8.29 7.79 L11.03 7.67 z"/>';
function curMedal(size){ const n = size || 20; return '<svg class="cur-medal" viewBox="0 0 24 24" width="' + n + '" height="' + n + '" fill="currentColor" aria-hidden="true">' + CUR_MEDAL_D + '</svg>'; }
/* ═══ r126 · Event (ق١٢-٠٩-١١…١٦ · ق١٢-١٦-٢٣): فعالية = مكان له تاريخ بدء ونهاية يكتبه المنتقي وحده. تُخزَّن تصنيفًا ثابت المعرّف في قائمته للمدينة (userCityListCats) — بلا تغيير في نص القواعد. الحال تُحسب على الجهاز بتاريخ اليوم. ═══ */
const MP_EVENT_CAT = 'mp_events';
function mpEvYmdOk(s){ return typeof s === 'string' && tripDateAdd(s, 0) === s; }
function mpEvToday(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } /* تاريخ الجهاز — حدّ معلن: عند حافة اليوم قد يختلف عن مدينة الفعالية بيوم */
function mpEvState(p, today){ today = today || mpEvToday(); if (!p || !mpEvYmdOk(p.starts) || !mpEvYmdOk(p.ends)) return { k: 'none' }; if (today > p.ends) return { k: 'ended' }; if (today >= p.starts) return { k: 'on' }; return { k: 'soon', days: tripDateDiff(today, p.starts) }; }
function mpEvChip(p, today){ const s = mpEvState(p, today); return s.k === 'on' ? 'On now' : s.k === 'ended' ? 'Ended' : s.k === 'soon' ? (s.days === 1 ? 'Tomorrow' : 'In ' + s.days + ' days') : ''; }
function mpEvDay(ymd){ const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || '')); if (!m) return ''; return (+m[3]) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1] + ' ' + m[1]; }
function mpEvDatesHtml(p){ if (!p || !mpEvYmdOk(p.starts) || !mpEvYmdOk(p.ends)) return ''; return '<span>' + mpEvDay(p.starts) + '</span>' + (p.ends !== p.starts ? ' – <span>' + mpEvDay(p.ends) + '</span>' : ''); } /* كل تاريخ في عنصره ليُترجم وحده */
function mpEvSort(list, today){ /* الجارية (الأقرب نهايةً) · ثم القادمة بالأقرب · ثم ما بلا تاريخ صالح — والمنتهية وحدها (الأحدث نهايةً أولًا) */ today = today || mpEvToday(); const live = [], ended = []; (list || []).forEach(function(p){ if (!p || !(p.name || p.url)) return; (mpEvState(p, today).k === 'ended' ? ended : live).push(p); }); const rank = function(p){ const k = mpEvState(p, today).k; return k === 'on' ? 0 : k === 'soon' ? 1 : 2; }; live.sort(function(a, b){ const ra = rank(a), rb = rank(b); if (ra !== rb) return ra - rb; const ka = ra === 0 ? a.ends : (a.starts || ''), kb = rb === 0 ? b.ends : (b.starts || ''); return ka < kb ? -1 : ka > kb ? 1 : 0; }); ended.sort(function(a, b){ return a.ends < b.ends ? 1 : a.ends > b.ends ? -1 : 0; }); return { live: live, ended: ended }; }
function catLabelOf(idOrName){ if (idOrName === MP_EVENT_CAT) return 'Events'; const all = (typeof plCatsAll === 'function') ? plCatsAll() : []; const hit = all.find(function(x){ return x.id === idOrName; }) || all.find(function(x){ return x.name === idOrName; }); return hit ? hit.name : String(idOrName || ''); } // r72r-1: بلا أيقونة (قرار المالك: أيقونات الفرعي تُحذف من التطبيق كله)
function displayName(item){ const o = itemOverrides[item.id]; return (o && o.name) ? o.name : item.name; }

// --- تخصيص اسم/أيقونة القسم الرئيسي (مشترك لكل المدن) ---
// ر٧٠ط: المعرّفات القديمة — قراءة متسامحة للثلاثة غير المتعارضة، والرابع (shawarma→sandwich) بإعادة الكتابة لمرة واحدة فقط (لأن shawarma صار معرّفًا حيًّا للشاورما)
const CAT_ID_MAP = { coffee_bakery: 'coffee', fine_lebanese: 'lebanese', fine_italian: 'italian', fine_japanese: 'japanese', taco: 'other_cuisine' };
const CAT_ID_MAP_ONCE = Object.assign({ shawarma: 'sandwich' }, CAT_ID_MAP);
function catIdNew(id){ const v = CAT_ID_MAP[id] || id; return catKnown(v) ? v : 'others'; } // ر٧٠ل: المجهول → Others (منفذ الاستيراد)
function catKnown(id){ return DATA.some(function(sec){ return (sec.items || []).some(function(it){ return it.id === id; }); }) || customItems.some(function(c){ return c.id === id; }); }
function migrateCategoryKeys(categories, once){ // يعيد {categories, changed}
  const map = once ? CAT_ID_MAP_ONCE : CAT_ID_MAP; const out = {}; let changed = false;
  Object.keys(categories || {}).forEach(function(k){ let nk = map[k] || k; if (once && !catKnown(nk) && !isPrivateCategoryId(nk)) nk = 'others'; if (nk !== k) changed = true; // ر٧٠ل: المجهول → Others
    if (!out[nk]) out[nk] = categories[k]; else { out[nk] = Object.assign({}, out[nk], { places: (out[nk].places || []).concat(categories[k].places || []) }); } });
  return { categories: out, changed: changed };
}
const CATS_VERSION = 3; // ر٧٠ل: الشجرة v3
function sectionIdOf(catId){ const c = plCatsAll().find(function(x){ return x.id === catIdNew(catId); }); return c ? c.sectionId : null; }
function sectionDisplay(section){
  const o = sectionOverrides[section.title];
  return { name: (o && o.name) ? o.name : section.title, icon: (o && o.icon) ? o.icon : section.icon };
}

// --- ترتيب التصنيفات الفرعية داخل قسم (مشترك لكل المدن) ---

// يرجع مصفوفة المواقع لتصنيف معيّن (بيانات هذي المدينة بس)


// لصق رابط من حافظة الجهاز مباشرة بخانة رابط موقع معيّن


// يفتح خرائط Google بحث مباشر على اسم المدينة الحالية بتبويب جديد

// معرّف ثابت فريد لكل مكان (يُستخدم لاحقًا للربط الحي بميزة Add Trip) — بنفس نمط توليد معرّفات مدن My List المخصّصة
function generatePlaceId(){
  return "place_" + Date.now() + "_" + Math.random().toString(36).slice(2, 9);
}
let ownerNoteBackup = {}; // نسخة أصلية لكل ملاحظة (id#index) لحظة أول لمسة لها منذ آخر حفظ ناجح — لا يوجد زر "edit" منفصل لخانة الملاحظة بقائمة المالك (تُعدَّل مباشرة دائمًا بوضع Edit العام)


// --- إضافة/حذف تصنيف فرعي مخصص (مشترك لكل المدن) ---



// ===== حسابات المستخدمين والمفكرات (للزوار) =====
let currentUser = null;
let resolveAuthReady;
const authReadyPromise = new Promise(res => { resolveAuthReady = res; }); // يكتمل أول ما Firebase يتأكد من حالة تسجيل الدخول (بغض النظر لو فاضية أو حساب حقيقي)
/* v1.40 · دفعة الأفعال الأربعة (القرار المؤسِّس ٠٩): القلب تقاعد —
   مفكرة المكان (بلا عدّاد — حقل placeBookmarks بمستندك) · مفكرة القائمة (سجل + عدّاد) · حفظ الرحلة (سجل + عدّاد) */
let listBookmarksMap = null;   // {listId: record} — تُحمّل عند أول حاجة
let tripSavesMap = null;       // {tripId: record}
const viewBumped = {};         // مشاهدة القائمة تُحسب مرة بالجلسة
/* ── r121 (ب-٣ · ق١١-٢٧-١٢ · ق١١-٢٧-١٤ · ق١٢-٠١-٢٦): دعوة إنشاء أيقونة التطبيق على شاشة الجوال ──
   تظهر بعد حفظ مكان، مرة في الزيارة (زيارة الثلاثين دقيقة — mpVisitNew)، ولا تظهر لمن فتح من الأيقونة ولا على الحاسوب.
   ثلاثة خيارات: Show me the steps · Not now (تعود في الزيارة التالية) · Not interested (علامة واحدة على الجهاز: mp_install = no). بلا خادم ولا قاعدة.
   لغتها لغة الواجهة المحفوظة (helpLang). الصور الخمس لقطات المالك من آيفونه — ملفات في جذر الموقع تُحمَّل حين تُفتح البطاقة وحدها. */
const MP_INSTALL_KEY = 'mp_install'; const MP_INSTALL_STEPS = ['ios-step-0-bar.png', 'ios-step-1-share.png', 'ios-step-2-view-more.png', 'ios-step-3-add-to-home.png', 'ios-step-4-add.png'];
let mpInstallAsked = false, mpInstallEvt = null, mpInstallTimer = null;
try{ window.addEventListener('beforeinstallprompt', function(e){ try{ e.preventDefault(); }catch(_){} mpInstallEvt = e; }); /* أندرويد: المتصفح يعرض التثبيت — يُحفظ عرضه لزر Install؛ إن لم يعرضه بقيت خطوات القائمة وحدها */
  window.addEventListener('appinstalled', function(){ mpInstallDone(); }); }catch(_){}
function mpInstallDone(){ /* المتصفح ثبّت التطبيق: الدعوة وبطاقة خطواتها تُغلقان — وورقة أخرى مفتوحة في مكانها لا تُمسّ */ mpInstallEvt = null; mpInstallHide(); try{ if (document.querySelector('#dashBody .mpi-step')) closeModalById('dashBackdrop'); }catch(_){} }
function mpInstallOS(){ const ua = String(navigator.userAgent || ''); if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios'; return /Android/.test(ua) ? 'android' : ''; }
function mpInstalled(){ try{ return !!((window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true); }catch(_){ return false; } }
function mpInstallOff(){ try{ return localStorage.getItem(MP_INSTALL_KEY) === 'no'; }catch(_){ return false; } }
function mpInstallT(){ return helpLang === 'ar'
  ? { p1: 'أنشئ أيقونة MyPickz على شاشة الجوال', p2: 'تفتح التطبيق منها مباشرة، دون المتصفح.', how: 'أرني الخطوات', later: 'ليس الآن', no: 'غير مهتم', inst: 'ثبت', done: 'تم', ttl: '📲 شاشة الجوال', t: 'إنشاء أيقونة على شاشة الجوال', five: 'خمس خطوات في Safari', and: 'على أندرويد',
      ios: [['اضغط زر القائمة في شريط Safari', 'ثلاثة خطوط داخل خانة العنوان'], ['اضغط Share', 'في بعض إصدارات آيفون هذا الزر ظاهر في الشريط مباشرة'], ['اضغط View More', 'لتظهر بقية البنود'], ['اختر Add to Home Screen', 'أي: أضف إلى شاشة الجوال'], ['اضغط Add', 'تظهر الأيقونة على شاشة الجوال']],
      safari: 'تعمل من Safari. إن فتحت الرابط من داخل تطبيق آخر، افتحه في Safari أولاً.', a1: 'اضغط «ثبت»', a1b: 'يسألك المتصفح مرة واحدة', a2: 'أو من قائمة المتصفح ⋮', a2solo: 'افتح قائمة المتصفح ⋮', a2b: 'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»' }
  : { p1: 'Create a MyPickz icon on your phone screen', p2: 'Open the app from it directly, without the browser.', how: 'Show me the steps', later: 'Not now', no: 'Not interested', inst: 'Install', done: 'Done', ttl: '📲 Phone screen', t: 'Create an icon on your phone screen', five: 'Five steps in Safari', and: 'on Android',
      ios: [['Tap the menu button in the Safari bar', 'the three lines inside the address field'], ['Tap Share', 'on some iPhone versions this button is in the bar itself'], ['Tap View More', 'to see the rest of the list'], ['Choose Add to Home Screen', ''], ['Tap Add', 'the icon appears on your phone screen']],
      safari: 'Works from Safari. If you opened the link inside another app, open it in Safari first.', a1: 'Tap “Install”', a1b: 'your browser asks once', a2: 'Or from the browser menu ⋮', a2solo: 'Open the browser menu ⋮', a2b: 'choose “Install app” or “Add to Home screen”' }; }
/* ═══ r155 (ق١٢-٣١-٥٨ … ٦٣): علامة التطبيق — الشعار كما هو على كل سطح (قرار المالك: «٣ على جميع الأسطح»): مربعه الكحلي بلون الشريط · شبكة الخريطة · الدبوس الذهبي · علامة الاختيار الكحلية. لا يتبدل لون منها بتبدل السطح. مواضعه: الشريط العلوي (وحده، بلا كلمة) · رأس لوحة المالك · ذيل الرحلة المصدرة · بطاقة مشاركة الرحلة · رأس التقارير وذيل تقرير التطبيق. سمك خط الشبكة يحسب من حجم الرسم حتى لا ينزل عن بكسل. الاسم داخل الجمل يبقى نصا. المصدر: icon-source.svg (ذهبيه هناك متدرج؛ هنا لونه الأوسط — الرسم داخل الصفحة بلا معرفات). الألوان من الهوية وحدها ═══ */
const MP_MARK_PIN = 'M256 446C183.4 365.8 124 293.2 124 214A132 132 0 1 1 388 214C388 293.2 328.6 365.8 256 446Z', MP_MARK_TICK = '196,216 240,260 322,170', MP_MARK_GRID = [116, 396];
function mpMarkLine(px){ return Math.min(18, Math.max(8, Math.round(520 / Math.max(1, px)))); } /* سمك خط الشبكة بوحدات الرسم (٥١٢): بكسل واحد تقريبا في الأحجام الصغيرة */
function mpMarkCols(){ /* ألوان الشعار من الهوية (--bar · --mark-gold · --mark-line) — تقرأ للوح الرسم وللصفحة المصدرة التي لا تحمل أنماط التطبيق */ const cs = getComputedStyle(document.documentElement), v = function(k){ return String(cs.getPropertyValue(k) || '').trim(); }; return { bg: v('--bar'), gold: v('--mark-gold'), line: v('--mark-line') }; }
function mpMark(px, own){ /* own: الألوان تكتب في الرسم نفسه (صفحة مصدرة) — وإلا فمن أنماط الهوية (.mp-mark) */ const g = MP_MARK_GRID, c = own ? mpMarkCols() : null; return '<svg class="mp-mark" viewBox="0 0 512 512" width="' + px + '" height="' + px + '" aria-hidden="true" style="vertical-align:-' + Math.round(px * .28) + 'px;"><rect class="mk-bg" width="512" height="512" rx="112"' + (c ? ' fill="' + c.bg + '"' : '') + '/><g class="mk-g" fill="none" opacity=".7" stroke-width="' + mpMarkLine(px) + '"' + (c ? ' stroke="' + c.line + '"' : '') + '><line x1="' + g[0] + '" y1="0" x2="' + g[0] + '" y2="512"/><line x1="' + g[1] + '" y1="0" x2="' + g[1] + '" y2="512"/><line x1="0" y1="' + g[0] + '" x2="512" y2="' + g[0] + '"/><line x1="0" y1="' + g[1] + '" x2="512" y2="' + g[1] + '"/></g><path class="mk-pin" d="' + MP_MARK_PIN + '"' + (c ? ' fill="' + c.gold + '"' : '') + '/><polyline class="mk-tick" points="' + MP_MARK_TICK + '" fill="none"' + (c ? ' stroke="' + c.bg + '"' : '') + ' stroke-width="36" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
function mpMarkDraw(g, x, y, h){ /* على لوح رسم: (x, y) أعلى يسار مربع العلامة، h ضلعه — تعيد h */ const s = h / 512; try{ const c = mpMarkCols(); g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); const r = 112; g.moveTo(r, 0); g.arcTo(512, 0, 512, 512, r); g.arcTo(512, 512, 0, 512, r); g.arcTo(0, 512, 0, 0, r); g.arcTo(0, 0, 512, 0, r); g.closePath(); g.fillStyle = c.bg; g.fill(); g.clip(); g.globalAlpha = .7; g.strokeStyle = c.line; g.lineWidth = mpMarkLine(h); g.lineCap = 'butt'; g.beginPath(); MP_MARK_GRID.forEach(function(v){ g.moveTo(v, 0); g.lineTo(v, 512); g.moveTo(0, v); g.lineTo(512, v); }); g.stroke(); g.globalAlpha = 1; g.fillStyle = c.gold; g.beginPath(); g.moveTo(256, 446); g.bezierCurveTo(183.4, 365.8, 124, 293.2, 124, 214); g.arc(256, 214, 132, Math.PI, 0, false); g.bezierCurveTo(388, 293.2, 328.6, 365.8, 256, 446); g.closePath(); g.fill(); g.strokeStyle = c.bg; g.lineWidth = 36; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(196, 216); g.lineTo(240, 260); g.lineTo(322, 170); g.stroke(); g.restore(); }catch(e){ mpSwallow(e, 'mark draw'); } return Math.round(h); }
function mpInstallIcon(sz){ return '<img class="mpi-icon" src="icon-180.png" width="' + sz + '" height="' + sz + '" style="border-radius:' + Math.round(sz * .22) + 'px;" alt="">'; }
function mpInstallAfterSave(){ /* بعد حفظ مكان نجح — مرة في الزيارة */
  if (mpInstallAsked || !mpInstallOS() || mpInstallOff()) return; mpInstallAsked = true;
  clearTimeout(mpInstallTimer); mpInstallTimer = setTimeout(mpInstallShow, 900); /* بعد أن تُقرأ رسالة الحفظ */ }
function mpInstallShow(){ mpInstallHide(); if (mpInstalled()) return; /* فُتح من الأيقونة — يُسأل لحظة الظهور لا لحظة الحفظ */ const T = mpInstallT(); const el = document.getElementById('mpInstall'); if (!el) return; el.setAttribute('aria-label', T.p1); if (helpLang === 'ar'){ el.setAttribute('dir', 'rtl'); el.setAttribute('lang', 'ar'); } else { el.removeAttribute('dir'); el.removeAttribute('lang'); }
  el.innerHTML = '<div class="mpi-head">' + mpInstallIcon(52) + '<div class="mpi-txt"><div class="mpi-p1">' + T.p1 + '</div><div class="mpi-p2">' + T.p2 + '</div></div></div>'
    + '<div class="mpi-row"><button type="button" class="btn btn-ghost" onclick="mpInstallHide()">' + T.later + '</button><button type="button" class="btn mpi-main" onclick="mpInstallSteps()">' + T.how + '</button></div>'
    + '<div class="mpi-foot"><button type="button" class="mpi-no" onclick="mpInstallNo()">' + T.no + '</button></div>';
  el.hidden = false; }
function mpInstallHide(){ clearTimeout(mpInstallTimer); mpInstallTimer = null; const el = document.getElementById('mpInstall'); if (el){ el.hidden = true; el.innerHTML = ''; } }
function mpInstallNo(){ try{ localStorage.setItem(MP_INSTALL_KEY, 'no'); }catch(_){} mpInstallHide(); }
function mpInstallStep(n, a, b, tail){ return '<div class="mpi-step"><div class="mpi-sh"><span class="mpi-n">' + n + '</span><div class="mpi-st"><div class="mpi-a">' + a + '</div>' + (b ? '<div class="mpi-b">' + b + '</div>' : '') + '</div>' + (tail && tail.glyph ? '<span class="mpi-g">' + tail.glyph + '</span>' : '') + '</div>' + (tail && tail.img ? '<img class="mpi-shot" src="' + tail.img + '" loading="lazy" alt="' + a + '">' : '') + '</div>'; }
function mpInstallStepsHtml(os){ const T = mpInstallT();
  if (os === 'ios') return '<div class="mpi-top">' + mpInstallIcon(44) + '<div class="mpi-txt"><div class="mpi-t">' + T.t + '</div><div class="mpi-b">' + T.five + '</div></div></div>'
    + T.ios.map(function(x, i){ return mpInstallStep(i + 1, x[0], x[1], { img: MP_INSTALL_STEPS[i] }); }).join('')
    + '<div class="kc-note kn-out mpi-note">' + T.safari + '</div><button type="button" class="btn wide mpi-done" onclick="closeModalById(\'dashBackdrop\')">' + T.done + '</button>';
  const can = !!mpInstallEvt; const dots = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>';
  return '<div class="mpi-and">' + mpInstallIcon(64) + '<div class="mpi-name">MyPickz</div></div><div class="ctx mpi-ctx"><b>' + T.t + '</b> · ' + T.and + '</div>'
    + (can ? mpInstallStep(1, T.a1, T.a1b, { glyph: '<span class="mpi-word">' + T.inst + '</span>' }) + mpInstallStep(2, T.a2, T.a2b, { glyph: dots }) : mpInstallStep(1, T.a2solo, T.a2b, { glyph: dots }))
    + (can ? '<div class="mpi-row"><button type="button" class="btn btn-ghost" onclick="closeModalById(\'dashBackdrop\')">' + T.later + '</button><button type="button" class="btn mpi-main" onclick="mpInstallGo()">' + T.inst + '</button></div>'
           : '<button type="button" class="btn wide mpi-done" onclick="closeModalById(\'dashBackdrop\')">' + T.done + '</button>'); }
function mpInstallSteps(){ mpInstallHide(); const bd = document.getElementById('dashBackdrop'), body = document.getElementById('dashBody'); if (!bd || !body) return; const T = mpInstallT();
  dashSet(T.ttl, mpInstallBack); if (helpLang === 'ar'){ body.setAttribute('dir', 'rtl'); body.setAttribute('lang', 'ar'); } body.innerHTML = mpInstallStepsHtml(mpInstallOS() === 'ios' ? 'ios' : 'android'); bd.classList.add('show'); }
function mpInstallBack(){ /* r121 (ق١٢-٠١-٢٨): «← Back» في بطاقة الخطوات يعود إلى الدعوة نفسها بخياراتها الثلاثة */ closeModalById('dashBackdrop'); mpInstallShow(); }
async function mpInstallGo(){ const e = mpInstallEvt; if (!e || typeof e.prompt !== 'function') return; mpInstallEvt = null; /* عرض المتصفح يُستعمل مرة */
  try{ const ask = e.prompt; ask.call(e); /* عرض التثبيت الذي يملكه المتصفح (BeforeInstallPromptEvent) — ليس نافذة prompt */ const c = await e.userChoice; if (c && c.outcome === 'accepted'){ closeModalById('dashBackdrop'); return; } }catch(err){ mpSwallow(err, 'install prompt'); }
  if (document.getElementById('dashBackdrop').classList.contains('show')) mpInstallSteps(); /* رُفض أو لم يُعرض: البطاقة تُعاد بخطوات القائمة وحدها */ }
/* r122 (ق١٢-٠١-٧٧ — ج١١): قوائمي ورحلاتي التي بلا ختم تاريخ تُؤرَّخ مرة واحدة لهذا الحساب على هذا الجهاز — فتدخل «All · recent» في السوق (المرتّب لا يرى مستندًا بلا حقل الترتيب). فشلها لا يُكتب في الذاكرة: يُعاد عند الفتح التالي */
async function mpStampHeal(){ try{ if (!currentUser || currentUserSuspended) return 0; const uid = currentUser.uid, gen = mpSessionGen; const done = String(localStorage.getItem('mp_stamp') || '').split(',').filter(Boolean); if (done.indexOf(uid) >= 0) return 0; /* حتى ثمانية حسابات على الجهاز — حسابان يتبادلان لا يعيدان القراءة (المراجعة المستقلة ٩) */ const r = await mpData.trips.stampHeal(uid); if (!r.failed && gen === mpSessionGen && currentUser && currentUser.uid === uid){ try{ localStorage.setItem('mp_stamp', done.concat([uid]).slice(-8).join(',')); }catch(_){} } try{ if (r.dated || r.denied || r.failed) logTiming('STAMP · dated ' + r.dated + ' · not allowed ' + r.denied + ' · failed ' + r.failed); }catch(_){} return r.dated; }catch(e){ mpSwallow(e, 'stamp heal'); return 0; } }
function mpVisitNew(){ mpInstallAsked = false; /* r121 (ب-٣): دعوة الأيقونة مرة في الزيارة */ /* r121 (ق١٢-٠١-٠٧ · أ-٣٤): «مرة في الزيارة» بزيارة الثلاثين دقيقة — مع كل زيارة جديدة يُعدّ التصفّح والمشاهدة والباب لكل مصدر من جديد (كان: ما دام التطبيق مفتوحًا، ولو ساعات) */ Object.keys(viewBumped).forEach(function(k){ delete viewBumped[k]; }); Object.keys(mpListOpenMem).forEach(function(k){ delete mpListOpenMem[k]; }); /* r122 (ق١٢-٠١-٦١): و«القائمة ما زالت مفتوحة لي» يُتحقَّق منه من جديد */ }
function mpViewOnce(kind, id){ const k = kind + ':' + id; if (viewBumped[k]) return false; viewBumped[k] = true; return true; }
let mpScopeN = 0; function mpScopeNew(){ mpScopeN++; } /* r155 (ق١٢-٣١-٢٢): «دخول» جديد إلى ما يحوي أماكن غيري — قائمة · رحلة · خريطة · تبويب · منشئ الرحلة. المكان يُعدّ مرة في كل دخول (mpPlaceView) */ /* r120 (ق١١-١٤-٠٢ · ع-٣): تعريف واحد للمشاهدة — مرة لكل مصدر في الجلسة: الرحلة (بعدّاديها) والملف كالقائمة (كانت تُعدّ مع كل فتح، فالرقم «فتحات» لا «جلسات»). صفحة المنتقي page_view لها تعريفها الأضيق من قبل: مرة للجهاز في اليوم (mptrack) */
function placeBmMap(){ return (userListData && userListData.placeBookmarks && typeof userListData.placeBookmarks === 'object') ? userListData.placeBookmarks : {}; }
// ر٦٨: مفتاح مفكرة مكانك = هوية العنصر (المعرّف) لا بصمة الرابط — روابط متطابقة لا تتشارك الحالة (ع٣)
function isBookmarked(key){ return !!(key && placeBmMap()[hashUrl(key)]); } // المفتاح: رابط (محتوى الآخرين) أو 'id:…' (مكانك)
function bmKeyFor(pl){ return pl && pl.id ? ('id:' + pl.id) : (pl && pl.url ? pl.url : ''); }
function isBookmarkedPlace(pl){ return isBookmarked(bmKeyFor(pl)); }
// ر٧٠ج (N-066): رمز «مشاركة مع شخص» رسمة متجهة — شخص وزائد — بلون النص (حبر/زعفران عند on) لا رمزًا تعبيريًّا
function shareSvg(){
  return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M18 6v6M15 9h6"/></svg>';
}
function placeSearchKey(p, catId){ const c = plCatsAll().find(function(x){ return x.id === catId; }); return pickerNormalize([p.name, p.area, (p.picks || []).map(function(x){ return x.name; }).join(' '), c ? c.name + ' ' + c.section : ''].join(' ')); }
function flagsHtml(flags){ return (flags || []).indexOf('fine_dining') >= 0 ? '<span class="pl-flag">Fine dining</span>' : ''; } // ر٧٠ط: شارة العلامة
/* r120 (ق١١-١٤-٠٢ · ع-٦ · ع-٤): أعداد المدينة الثلاثة بباب واحد — كل كاتب لعدد الأماكن يكتب معه «المثبَّت» و«من الآخرين» بالتعريف نفسه، فلا تنجرف الثلاثة عن بعضها.
   mpCityTally يعدّ من التصنيفات · mpCityCountsPut يضع في الذاكرة وفي رقعة الدمج (t = null: المفاتيح تُحذف بعلامة الحذف — دمجٌ بلا علامة لا يحذف مفتاحًا) ولا يترك خريطة فارغة في الرقعة (خريطة فارغة في دمج تستبدل الحقل كله). يعيد true إن خالف ما في الذاكرة. */
/* r120 (ق١١-١٤-٠٩ · ق١١-١٤-١١ · ق١١-١٤-١٢ · قواعد v3.18 ٣ و٥): مشاهد الأسبوع — أول فتح لمصدر غيري في الجلسة يزيد مشاهدات أسبوعه (v)، وأول مرة لحسابي في الأسبوع يكتب معها سجلي وحسابات الأسبوع (n).
   مذكّرة على الجهاز (مفتاح واحد للأسبوع والحساب) تقول «حسابي معدود هذا الأسبوع» فتُكتب المشاهدة وحدها؛ جهاز آخر في الأسبوع نفسه: القاعدة ترفض تكرار السجل فتُكتب المشاهدة وحدها. */
const MP_VM_MAX = 400; /* أقصى مفاتيح المذكّرة في الأسبوع — ما زاد يُعدّ صحيحًا بلا تذكير (طلب مرفوض ثم المشاهدة وحدها) */
function mpVmMemo(uid, w){ let memo = null; try{ memo = JSON.parse(localStorage.getItem('mp_vm') || 'null'); }catch(_){} if (!memo || memo.w !== w || memo.u !== uid || !memo.s || typeof memo.s !== 'object') memo = { w: w, u: uid, s: {} }; return memo; }
function mpVmKeep(uid, w, key){ try{ if (!currentUser || currentUser.uid !== uid) return; /* خروجٌ والطلب في الطريق: المذكّرة مُسحت ولا تعود (المراجعة المستقلة · مقيس) */ const cur = mpVmMemo(uid, w); if (cur.s[key] || Object.keys(cur.s).length >= MP_VM_MAX) return; cur.s[key] = 1; localStorage.setItem('mp_vm', JSON.stringify(cur)); }catch(_){} }
/* r122 (ق١٢-٠١-٤٧ · ق١٢-٠١-٥٢ · قواعد v3.20 ١): «المشاهدون» — كل حساب يُعدّ مرة لكل قائمة ورحلة ومكان. مذكّرة الجهاز (mp_seen: ما عُدّ هذا الحساب عليه) تمنع إعادة الطلب؛ بلا مذكّرة (جهاز آخر · بعد خروج) يُجيب الباب «already» من سجلي ولا يُعدّ مرتين. الخطأ لا يُكتب في المذكّرة: يُعاد في زيارة تالية. */
const MP_SEEN_MAX = 1500; /* مفاتيح المذكّرة على الجهاز — ما زاد يُسقط الأقدم (يعود «already» من الخادم) */
const mpSeenBusy = {};
function mpSeenMemo(uid){ let m = null; try{ m = JSON.parse(localStorage.getItem('mp_seen') || 'null'); }catch(_){} if (!m || m.u !== uid || !m.k || typeof m.k !== 'object') m = { u: uid, k: {} }; return m; }
function mpSeenNote(uid, key){ try{ if (!currentUser || currentUser.uid !== uid) return; const m = mpSeenMemo(uid); if (m.k[key]) return; const ks = Object.keys(m.k); if (ks.length >= MP_SEEN_MAX) delete m.k[ks[0]]; m.k[key] = 1; localStorage.setItem('mp_seen', JSON.stringify(m)); }catch(_){} }
function mpSeen(kind, docKey, ownerUid){ /* kind: 'list' | 'trip' — فتحتُ قائمة أو رحلة لغيري. يعيد وعدًا بـ'counted' · 'already' · null (لم يُطلب أو تعذّر) */
  try{ if (!currentUser || currentUserSuspended || !docKey || !ownerUid || ownerUid === currentUser.uid) return Promise.resolve(null);
    const uid = currentUser.uid, key = (kind === 'trip' ? 't:' : 'l:') + docKey, gen = mpSessionGen; if (mpSeenMemo(uid).k[key] || mpSeenBusy[key]) return Promise.resolve(null); mpSeenBusy[key] = true;
    return mpData.seen.mark(uid, kind === 'trip' ? 'trip' : 'list', docKey).then(function(st){ if (gen === mpSessionGen) mpSeenNote(uid, key);
      return st; /* المراجعة المستقلة (١٠): لا +١ متفائل على نسخة الذاكرة — قراءة التحقق قد تكون حملت عدّي فيُحسب مرتين؛ الرقم يتجدّد مع قراءة المصدر التالية */
    }).catch(function(e){ mpSwallow(e, kind === 'trip' ? 'seen trip' : 'seen list'); return null; }).then(function(v){ delete mpSeenBusy[key]; return v; });
  }catch(_){ return Promise.resolve(null); } }
function mpViewStat(d){ /* r122 (ق١٢-٠١-٥٠ · ٥٢ · ٥٣): سطر البطاقة تحت «Viewed» — عدد الحسابات (كل حساب مرة) ثم عدد المرات: «by 12 accounts · 34 times» */ const a = Number(d && d.seenCount) || 0, v = Number(d && d.viewCount) || 0; return (a ? 'by ' + a + (a === 1 ? ' account' : ' accounts') + ' · ' : '') + v + (v === 1 ? ' time' : ' times'); }
function mpSeenPlace(url, cityId, name){ /* أول تفاعل لي مع مكان غيري (المنادي يتحقق من مدينة المعجم — ق١٢-٠١-٥٨: من أي مصدر؛ العدّاد يحمل اسم المكان ورابطه بلا صاحب القائمة ولا من شاهد): حسابي يُعدّ على المكان مرة. يعيد وعدًا بـtrue (عُدّ الآن) · false (معدود من قبل) · null */
  try{ const u = String(url || '').slice(0, 400); if (!currentUser || currentUserSuspended || !/^https?:\/\//.test(u)) return Promise.resolve(null); const uid = currentUser.uid, gen = mpSessionGen;
    return mpTrack.sha16(u).then(function(h){ if (!h) return null; const key = 'p:' + h; if (mpSeenMemo(uid).k[key] || mpSeenBusy[key]) return null; mpSeenBusy[key] = true;
      return mpData.seen.markPlace(uid, h, String(name || '').trim().slice(0, 120) /* r122 (ج٦): بلا اسم يُكتب فارغًا — كان يُكتب «Place» ويتجمّد اسمًا للمكان */, u, cityId).then(function(counted){ if (gen === mpSessionGen) mpSeenNote(uid, key); if (counted && typeof popularSeenBump === 'function') popularSeenBump(u, cityId, counted === 'created'); return counted; })
        .catch(function(e){ mpSwallow(e, 'seen place'); return null; }).then(function(v){ delete mpSeenBusy[key]; return v; }); });
  }catch(_){ return Promise.resolve(null); } }
function mpViewerMark(kind, srcId){ try{ if (!currentUser || currentUserSuspended || !mpData.viewers.ok(kind, srcId)) return; const uid = currentUser.uid, w = mpData.viewers.week(), key = kind + '__' + srcId;
    if (kind === 'p' && !mpViewOnce('vm-p', srcId)) return; /* الحساب: مرة في الجلسة (يقرأ منه عدد الحسابات وحده). r155 (ق١٢-٣١-٢٢ · المراجعة المستقلة ١): القائمة والرحلة مع كل فتح — مشاهدات الأسبوع (v) هي ما تعرضه «Lists opened · Trips opened» في فترات لوحة صاحبها */
    mpData.viewers.mark(uid, kind, srcId, !!mpVmMemo(uid, w).s[key]).then(function(r){ if (r) mpVmKeep(uid, w, key); /* طلب رُفض لا يُذكَّر: قد يكون السبب قواعد لم تُنشر بعد أو مصدرًا أُغلق — الجلسة التالية تعيد المحاولة (المراجعة المستقلة · مقيس) */ }).catch(function(e){ mpSwallow(e, 'viewer mark'); }); }catch(_){} }
/* r121 (ق١٢-٠١-٠٥ · أ-٧ · أ-٨ · أ-١٠ · أ-١٣): الباب الذي وصل منه الزائر — منشأ الفتح القائم (app = رابط أو مشارَك بالاسم · curator = صفحة المنتقي · غيرهما المجتمع) بأسماء المفاتيح الجديدة */
function mpDoorOf(origin){ return (origin === 'app' || origin === 'link') ? 'link' : origin === 'curator' ? 'curator' : 'community'; }
function mpAccountArrive(uid, door){ /* موقّع وصل إلى محتوى عام لحساب غيره: زيارة الحساب وحسابه الزائر اليومي، وبابه الأول في الزيارة */ try{ if (!currentUser || currentUserSuspended || !uid || uid === currentUser.uid) return; mpTrack.accountArrive(uid, door); }catch(_){} }
/* r122 (ق١٢-٠١-٣٧ · ٦٢ · ٦٤ · ٦٩ — ع١ · ع٢ · ع٣ · ع٤ · ع١٨): نقطة عدّ واحدة لكل فتح — القائمة والرحلة والملف — يمرّ بها كل باب (السوق · طبقة صاحبها · صفحة المنتقي · المشارَك بالاسم · الرابط · خطط اليوم). كانت موزّعة على مواضع الفتح فنقص بعضها رقمًا أو سجلًّا.
   مرة في الزيارة لكل مصدر (حارس واحد): رقم المرّات · عدّ الحساب · عدّاد الباب · باب صاحبه اليومي · حدث التصفّح. المشارَك بالاسم يُعدّ كالعام (ق١٢-٠١-٦٢ · ٦٩) — إلا سجل الحساب الأسبوعي (القاعدة تفتحه لمحتوى عام). */
function mpListIsPublic(owner, cityId){ try{ if (viewingUserData && viewingUserData.uid === owner && Array.isArray(viewingUserData.publicCityIds)) return viewingUserData.publicCityIds.indexOf(cityId) >= 0; const c = (typeof cmCache !== 'undefined' && cmCache.lists) ? cmCache.lists[owner + '_' + cityId] : null; if (c) return c.public === true; const u = (typeof curators !== 'undefined' && Array.isArray(curators)) ? curators.find(function(x){ return x.uid === owner; }) : null; return !!(u && Array.isArray(u.publicCityIds) && u.publicCityIds.indexOf(cityId) >= 0); }catch(_){ return false; } }
function mpCountProfileView(uid){ /* مشاهدة ملف غيري: r155 (ق١٢-٣١-٢٢) مع كل دخول — كانت مرة في الزيارة. يعيد وعدًا — false إن لم تُعدّ (ملفي · ملف غائب) */ try{ if (!currentUser || !uid || uid === currentUser.uid) return Promise.resolve(false); return Promise.resolve(mpData.communityProfiles.bumpView(uid)).catch(function(){ return false; }); }catch(_){ return Promise.resolve(false); } }
function mpAccountOpened(uid, pub){ /* r155 (ق١٢-٣١-٢٥ · ٢٦ · ٩٥): الحساب يُعدّ مفتوحًا مع كل دخول إلى صفحته أو صفحة المنتقي أو قائمة له أو رحلة له — نقطة واحدة تكتب خانة صاحبه (visit_day) وحدث التطبيق acct_open ورقم ملفه معًا. pub === false: محتوى مشارَك بالاسم — يُعدّ لصاحبه في لوحته (ق١٢-٠١-٦٩) بلا حدث التطبيق ولا رقم الملف (القاعدة لا تقبل عدّ ملف غير عام) */ try{ if (!currentUser || currentUserSuspended || !uid || uid === currentUser.uid) return Promise.resolve(false); mpTrack.accountOpened(uid); if (pub === false) return Promise.resolve(false); mpTrack.hit('acct_open'); return mpCountProfileView(uid); }catch(_){ return Promise.resolve(false); } }
function mpCountListOpen(owner, cityId, origin, isPublic){ /* origin: app (المشارَك معي · الرابط) · curator (صفحة المنتقي) · غيرهما المجتمع. r155: كل دخول يُعدّ — يعيد true إن عُدّ */
  try{ if (!currentUser || !owner || !cityId || owner === currentUser.uid) return false; const k = owner + '_' + cityId, door = mpDoorOf(origin);
    mpViewerMark('l', k); if (isPublic) mpViewerMark('p', owner); /* r120 (ق١١-١٤-٠٩ · ق١١-١٨-٢٢): مشاهد الأسبوع للقائمة، ولحسابه حين القائمة عامة */
    mpAccountArrive(owner, door); mpScopeNew(); /* r155 (ق١٢-٣١-٢٢): رُفع حارس «مرة في الزيارة» — كل دخول يُعدّ، ويبدأ عدّ أماكن القائمة من جديد */
    mpAccountOpened(owner, !!isPublic).then(function(v){ if (v !== false && viewingUserData && viewingUserData.uid === owner) viewingUserData.viewCount = (viewingUserData.viewCount || 0) + 1; }); /* r155: فتح قائمة الحساب العامة فتحٌ له */
    mpData.lists.bumpView(owner, cityId); mpSeen('list', k, owner);
    mpTrack.statsList(k, listOpenKey(origin)); mpTrack.curatorDoor(owner, 'from', door); mpTrack.hit('pub_list_open'); return true; }catch(_){ return false; } }
function mpCountTripOpen(tripId, trip, door){ /* بعد قراءة الرحلة لا قبلها. door: link · curator · غيرهما المجتمع. يعيد true إن عُدّ الفتح الآن */
  try{ if (!currentUser || !tripId || !trip || !trip.ownerId || trip.ownerId === currentUser.uid) return false; const o = trip.ownerId, D = (door === 'link' || door === 'curator') ? door : 'community';
    mpViewerMark('t', tripId); if (trip.public === true) mpViewerMark('p', o);
    mpAccountArrive(o, D); mpScopeNew(); /* r155: كل دخول يُعدّ، ويبدأ عدّ محطات الرحلة من جديد */
    mpAccountOpened(o, trip.public === true).then(function(v){ if (v !== false && viewingUserData && viewingUserData.uid === o) viewingUserData.viewCount = (viewingUserData.viewCount || 0) + 1; }); /* المراجعة المستقلة (١): للرحلة العامة وحدها — صاحب رحلة مشارَكة بالاسم قد لا يكون له ملف عام، فالطلب يُرفض · فتح رحلة شخص مشاهدةٌ لملفه (الدفعة ٢ ك-١١: الرقم المعروض بعد نجاح الكتابة) */
    mpData.trips.bumpView(tripId).catch(function(){}); mpSeen('trip', tripId, o);
    mpTrack.statsTrip(tripId, 'view_total'); mpTrack.tripDoor(tripId, D); mpTrack.curatorDoor(o, 'from', D); mpTrack.hit('pub_trip_open'); return true; }catch(_){ return false; } }
/* r122 (ق١٢-٠١-٦١ — ع٧): قائمة مكان من مفكرتي — تُعدّ لصاحبها ما دامت مفتوحة لي. البلاطة تحمل data-mplist (قائمة معروضة الآن) أو data-mplistq (من المفكرة: تُتحقَّق بقراءة واحدة للقائمة في الزيارة — لا من ذاكرة الجلسة: قائمة أُغلقت بعد تحميلها كانت تُعدّ · المراجعة المستقلة ٥). cb تُنادى بمعرّف القائمة أو '' */
const mpListOpenMem = {};
function mpListOpenToMe(listId){ try{ if (!currentUser) return Promise.resolve(false); const id = String(listId || ''), me = currentUser.uid; if (!/^[A-Za-z0-9]{20,40}_[A-Za-z0-9_-]{1,40}$/.test(id) || id.split('_')[0] === me) return Promise.resolve(false);
    
    const k = me + '|' + id; if (!mpListOpenMem[k]) mpListOpenMem[k] = mpData.lists.openToMe(id).catch(function(e){ mpSwallow(e, 'list open to me'); delete mpListOpenMem[k]; return false; }); return mpListOpenMem[k]; }catch(_){ return Promise.resolve(false); } }
function mpTileList(ds, cb){ try{ ds = ds || {}; if (ds.mplist){ cb(ds.mplist); return; } if (!ds.mplistq){ cb(''); return; } const gen = mpSessionGen; mpListOpenToMe(ds.mplistq).then(function(ok){ if (gen === mpSessionGen) cb(ok ? ds.mplistq : ''); }).catch(function(){}); }catch(_){} }
function mpPinOpened(p, src){ /* r122 (ق١٢-٠١-٦٨ — ع٥): فتح فقاعة دبوس لمكان غيري = مشاهدة للمكان، كبسط بطاقته */ try{ if (!p || !p.url || !src) return; mpTileList({ mplist: src.list || '', mplistq: src.listq || '' }, function(list){ if (typeof mpPlaceView === 'function') mpPlaceView(p.url, src.cityId || '', list, p.name || '', { cat: src.catId || '', trip: src.trip || '' }); }); }catch(_){} }
function mpPinAttrs(p, src){ /* سمات رابط الخرائط في فقاعة مكان غيري — يمرّ بباب فتح المكان نفسه (mptrack) */ if (!p || !src) return ''; return ' data-mpsrc="' + (src.trip ? 'trip' : 'community') + '"' + (src.catId ? ' data-mpcat="' + attrVal(src.catId) + '"' : '') + (p.url ? ' data-mpview="1"' + (src.cityId ? ' data-mpvcity="' + attrVal(src.cityId) + '"' : '') + (src.list ? ' data-mplist="' + attrVal(src.list) + '"' : src.listq ? ' data-mplistq="' + attrVal(src.listq) + '"' : '') + (src.trip ? ' data-mptrip="' + attrVal(src.trip) + '"' + (src.cityId ? ' data-mptcity="' + attrVal(src.cityId) + '"' : '') : '') : ''); }
function mpTripDoor(trip, origin){ return (origin === 'link' || origin === 'curator') ? origin : 'community'; } /* الباب يُعلنه موضع الفتح — لا يُستنتج من حال قد يكون قديمًا (المراجعة المستقلة ٥) */
function mpTripOf(tripId){ try{ return (typeof cmCache !== 'undefined' && cmCache.trips && cmCache.trips[tripId]) || (typeof communityUserTrips !== 'undefined' ? (communityUserTrips || []).find(function(x){ return x.id === tripId; }) : null) || (typeof communityUserDayPlans !== 'undefined' ? (communityUserDayPlans || []).find(function(x){ return x.id === tripId; }) : null) /* المراجعة المستقلة (٢): وخطة اليوم المفتوحة */ || (typeof sharedTrips !== 'undefined' ? (sharedTrips || []).find(function(x){ return x.id === tripId; }) : null) || null; }catch(_){ return null; } }
function mpTripOwnerOf(tripId){ const t = mpTripOf(tripId); return (t && t.ownerId) || ''; }
function mpTripTileMarks(tripId, readOnly, url, cityId){ /* r122 (ق١٢-٠١-٦٧ · ع٦ · المراجعة المستقلة ٢ و٧): علامات بلاطة خرائط في رحلة — رحلتي: مكاني (ولو عُرضت للقراءة) · رحلة غيري ومكان له رابط: مكان غيري، يحمل رحلته ومدينته. يستعملها عرض الخطة وبطاقة المحطة والبدائل */
  const o = (tripId && typeof mpTripOwnerOf === 'function') ? mpTripOwnerOf(tripId) : '', mineT = !!(tripId && typeof userTrips !== 'undefined' && (userTrips || []).some(function(t){ return t.id === tripId; }));
  const other = !!(readOnly && tripId && currentUser && o && o !== currentUser.uid && !mineT), own = !other && (!readOnly || mineT || !!(currentUser && o && o === currentUser.uid));
  return 'data-mpsrc="trip"' + (own ? ' data-mpown="1"' : '') + ((other && url) ? ' data-mpview="1"' + (cityId ? ' data-mpvcity="' + attrVal(cityId) + '"' : '') : '') + ((tripId && (other || (readOnly && !own))) ? ' data-mptrip="' + attrVal(tripId) + '"' + (cityId ? ' data-mptcity="' + attrVal(cityId) + '"' : '') : ''); }
function mpTripPlaceOpen(tripId, cityId){ /* r121 (ق١٢-٠١-٠٨): مكان فُتح من محطة رحلة لغيري (r122 · ق١٢-٠١-٦٢ · ٦٩ — ع٦: عامة أو مشارَكة معي بالاسم) — يُعدّ لصاحبها كالمفتوح من قائمته («تصفّح الأماكن»)؛ ومدينته تُعدّ حين له قائمة عامة لها (القاعدة لا تقبل العدّ على قائمة لا يراها الزائر — حدّ معلَن) */
  try{ if (!currentUser) return; const t = mpTripOf(tripId); if (!t || !t.ownerId || t.ownerId === currentUser.uid) return; mpTrack.statsCurator(t.ownerId, 'place_open');
    if (cityId && viewingUserData && viewingUserData.uid === t.ownerId && Array.isArray(viewingUserData.publicCityIds) && viewingUserData.publicCityIds.indexOf(cityId) >= 0) mpTrack.statsCityWeek(t.ownerId + '_' + cityId); }catch(_){} }
/* r121 (ق١١-٢٧-٠٧ · أ-١٤ · أ-١٥ · أ-٢٠ · قواعد v3.19 ٩): تمييز مكان في قائمة غيري يُعدّ بسجل وعدّاد مربوطين — بعد أن تثبت كتابة المفكرة. السجل واحد للشخص والمكان (بصمة رابطه) مهما تعدّدت القوائم التي ميّزه منها؛ والعدّادان المفتوحان لكل قائمة، مرة في يوم الجهاز.
   الحركات بالتتابع (تمييز ثم سحب سريع لا يتسابقان). ما لم يُكتب (شبكة · قواعد لم تُنشر) لا يُعاد لحظتها ولا يُظهر خطأ: المطابقة الأسبوعية (mpPlaceMarkTidy) تسوّي السجلات بالمفكرة في الاتجاهين. */
let mpMarkChain = Promise.resolve(); let mpMarkDenied = false; /* رفضت القواعد كتابة السجل في هذه الجلسة (لم تُنشر v3.19 بعد): لا محاولة مع كل ضغطة */
function mpMarkUrlOf(e){ const u = String((e && e.url) || ''); return (e && e.ownerUid && /^https?:\/\//.test(u)) ? u : ''; } /* مفكرة تُعدّ: مكان له صاحب ورابط */
function mpPlaceMarkSync(on, e){ if (!currentUser || !e || !e.ownerUid || e.ownerUid === currentUser.uid || mpMarkDenied || !mpTrack.newOk()) return Promise.resolve(); const u = mpMarkUrlOf(e); if (!u) return Promise.resolve(); const uid = currentUser.uid, gen = mpSessionGen;
  mpMarkChain = mpMarkChain.then(async function(){ if (!mpSameUser(uid, gen)) return; const hex = await mpTrack.sha16(u); if (!hex) return;
    if (!on){ const map = placeBmMap(); if (Object.keys(map).some(function(k){ const x = map[k]; return x && x.ownerUid !== uid && mpMarkUrlOf(x) === u; })) return; /* ما زال مميَّزًا عندي من قائمة أخرى: السجل واحد فيبقى (المراجعة المستقلة ٣-ج) */ if (await mpData.placeMarks.unbind(uid, hex)){ try{ if (typeof popularBump === 'function') popularBump(u.slice(0, 400), -1, e.cityId, String(e.name || 'Place').slice(0, 120)); }catch(_){} } /* r122 (ق١٢-٠١-٤١): «Popular» على التفضيل — الرقم المعروف يتحرّك في مكانه */ return; }
    if (await mpData.placeMarks.bind(uid, hex, String(e.name || 'Place').slice(0, 120), u.slice(0, 400), e.cityId)){ try{ if (typeof popularBump === 'function') popularBump(u.slice(0, 400), 1, e.cityId, String(e.name || 'Place').slice(0, 120)); }catch(_){} } /* r122 */
    if (e.cityId){ mpTrack.hit('place_bm'); mpTrack.statsCurator(e.ownerUid, 'place_bm'); mpTrack.statsPlaceList(e.ownerUid + '_' + e.cityId, u, 'bm'); } /* r155 (ق١٢-٣١-٢٢): كل إضافة تُعدّ — رُفع حارس «مرة في يوم الجهاز»؛ وحدث التطبيق من النقطة نفسها بعد ثبوت الكتابة */ }).catch(function(err){ if (err && err.code === 'permission-denied'){ mpMarkDenied = true; try{ logTiming('[MARK] record not written — rules (v3.19 not published yet?)'); }catch(_){} } else mpSwallow(err, 'place mark'); });
  return mpMarkChain; }
/* المطابقة الأسبوعية: مرة في الأسبوع لكل جهاز وحساب — سجلاتي (استعلام واحد) تُطابَق بمفكرتي: مميَّز بلا سجل يُربط (مفكرة أقدم من r121 · كتابة تعذّرت · قواعد لم تكن نُشرت)، وسجل بلا مميَّز يُطلق بعدّاده (سحبٌ تعذّر). بلا عدّاد مفتوح: ليست فعلًا اليوم. تعذّرها لا يكتب علامة الأسبوع فتُعاد في الجلسة التالية. */
const MP_MARK_TIDY_MAX = 30;
async function mpPlaceMarkTidy(){ try{ if (!currentUser || currentUserSuspended || mpMarkDenied || !mpTrack.newOk()) return null; const uid = currentUser.uid, gen = mpSessionGen, w = mpData.viewers.ruleWeek(); let st = null; try{ st = JSON.parse(localStorage.getItem('mp_pmt') || 'null'); }catch(_){} if (st && st.w === w && st.u === uid) return null;
    const map = placeBmMap(), want = {}; for (const k of Object.keys(map)){ const x = map[k]; if (!x || x.ownerUid === uid) continue; const u = mpMarkUrlOf(x); if (!u) continue; const hex = await mpTrack.sha16(u); if (hex && !want[hex]) want[hex] = { name: String(x.name || 'Place').slice(0, 120), url: u.slice(0, 400), city: x.cityId }; }
    let have = null; try{ have = await mpData.placeMarks.mineSet(uid); }catch(e){ if (e && e.code === 'permission-denied'){ mpMarkDenied = true; return null; } throw e; } if (!mpSameUser(uid, gen)) return null;
    const out = { bound: 0, released: 0 }; let n = 0;
    for (const hex of Object.keys(want)){ if (have[hex] || n >= MP_MARK_TIDY_MAX) continue; n++; await mpMarkChain; mpMarkChain = mpData.placeMarks.bind(uid, hex, want[hex].name, want[hex].url, want[hex].city).then(function(){ out.bound++; }, function(e){ mpSwallow(e, 'place mark tidy'); }); await mpMarkChain; if (!mpSameUser(uid, gen)) return null; }
    for (const hex of Object.keys(have)){ if (want[hex] || n >= MP_MARK_TIDY_MAX) continue; n++; await mpMarkChain; mpMarkChain = mpData.placeMarks.unbind(uid, hex).then(function(){ out.released++; }, function(e){ mpSwallow(e, 'place mark tidy'); }); await mpMarkChain; if (!mpSameUser(uid, gen)) return null; }
    if (n < MP_MARK_TIDY_MAX) try{ localStorage.setItem('mp_pmt', JSON.stringify({ w: w, u: uid })); }catch(_){} /* بقي ما لم يُسوَّ: الجلسة التالية تكمل */
    try{ if (out.bound || out.released) logTiming('[MARK] weekly tidy · bound ' + out.bound + ' · released ' + out.released); }catch(_){} return out; }catch(e){ mpSwallow(e, 'place mark tidy'); return null; } }
async function mpListVisNow(cityId){ /* r120 (ق١١-١٥-٠٨ — قيس: الاستيراد وتراجعه وتراجع مدير المدن و«أصلح» كانت تكتب الرؤية والمشاركة من ذاكرة الشاشة أو من نسخة أقدم — فيعود من خرج من المشاركة، وتعود «عامة» قائمةٌ جُعلت خاصة من جهاز آخر): مسار لا يقصد تغيير الرؤية ولا المشاركة يكتب ما في مستند القائمة في الخادم الآن منهما. لا مستند ⇒ خاصة بلا مشاركة. القراءة ترمي إن فشلت — لا كتابة بحالٍ لم تُعرف */ await plSaveWait(cityId); /* r120 (ق١١-١٦-٠٣ · القاعدة ٥ — قيس: «أصلح» وحفظٌ يُخرج مشاركًا في الطريق ⇒ يُختم التصنيف بمن خرج بعد أن كتب الحفظ خروجه): يقرأ بعد أن يفرغ طابور حفظ المدينة */ const v = await mpData.cityLists.visNow(currentUser.uid, cityId); return v || { public: false, sharedWith: [], sharedWithNames: {} }; }
async function mpListHeadNow(cityId){ /* r120 (ق١١-١٥-٠٩ — قيس: استيراد يُنفَّذ وحفظٌ للمدينة في الطريق ⇒ الحفظ يكتب فهرسه الأقدم بعده فيخرج المكان المستورَد من الفهرس): مستند القائمة كما هو في الخادم الآن — بعد أن يصل حفظ المدينة الجاري، كما يفعل مدير المدن (cmReadDoc) */ await plSaveWait(cityId); return mpData.cityLists.headNow(currentUser.uid, cityId); }
function mpVisResolve(mem, base, srv){ /* r120 (ق١١-١٥-٠٦ — قيس: حفظٌ من شاشة قديمة كان يعيد من خرج من المشاركة، ويعيد «عامة» قائمةً جُعلت خاصة من جهاز آخر): الرؤية والمشاركة لا تُكتبان من ذاكرة الشاشة — يُكتب ما غيّره صاحبها منذ آخر ما حُمّل أو كُتب (base) فوق ما في الخادم الآن (srv).
   يعيد { public, sharedWith, names (ما يبقى)، write (خريطة الأسماء كما تُكتب: ومعها علامة حذف لكل اسم في الخادم لا يبقى)، differs (الناتج يخالف الخادم) } */
  const arr = function(a){ return Array.isArray(a) ? a : []; }, obj = function(o){ return (o && typeof o === 'object') ? o : {}; };
  const mSw = arr(mem.sharedWith), bSw = arr(base.sharedWith), sSw = arr(srv.sharedWith), mN = obj(mem.sharedWithNames), sN = obj(srv.sharedWithNames);
  const added = mSw.filter(function(u){ return bSw.indexOf(u) < 0; }), removed = bSw.filter(function(u){ return mSw.indexOf(u) < 0; });
  const sw = sSw.filter(function(u){ return removed.indexOf(u) < 0; }); added.forEach(function(u){ if (sw.indexOf(u) < 0) sw.push(u); });
  const pub = ((mem.public === true) !== (base.public === true)) ? mem.public === true : srv.public === true;
  const names = {}; sw.forEach(function(u){ const n = (added.indexOf(u) >= 0 && mN[u]) ? mN[u] : ((u in sN) ? sN[u] : mN[u]); if (n) names[u] = n; });
  const write = Object.assign({}, names); Object.keys(sN).forEach(function(u){ if (!(u in names)) write[u] = mpData.fieldDelete(); });
  const key = function(a){ return a.slice().sort().join(','); };
  return { public: pub, sharedWith: sw, names: names, write: write, differs: pub !== (srv.public === true) || key(sw) !== key(sSw) }; }
function mpViewerPrune(){ /* r120 (ق١١-١٤-٢٤ · قواعد v3.18 ٧): سجلات مشاهداتي تبقى أربعة أسابيع — مرة في الأسبوع لكل جهاز وحساب يحذف التطبيق ما مضى عليه ذلك (العدّادات باقية). استعلامان عن سجلاتي أنا */
  try{ if (!currentUser || currentUserSuspended) return; const uid = currentUser.uid, w = mpData.viewers.ruleWeek(); /* r120 (المراجعة ٣٤): مرة في أسبوع القاعدة — التنظيف يحكمه ما تقبل القاعدة حذفه */ let st = null; try{ st = JSON.parse(localStorage.getItem('mp_vp') || 'null'); }catch(_){} if (st && st.w === w && st.u === uid) return;
    Promise.all([mpData.viewers.pruneMine(uid), mpData.placeViewers.pruneMine(uid), mpFollowMirrorTidy(uid)]).then(function(){ try{ if (currentUser && currentUser.uid === uid) localStorage.setItem('mp_vp', JSON.stringify({ w: w, u: uid })); }catch(_){} }).catch(function(e){ mpSwallow(e, 'viewer prune'); }); }catch(_){} }
async function mpFollowMirrorTidy(uid){ /* r120 (ق١١-١٥-٠٤ — قيس: «من أتابع» يبقى يحمل معرّف من حُذف حسابه): مرة في الأسبوع يُطابَق بسجلات متابعتي (استعلام واحد) — من لا سجل له يخرج. بلا متابَعين: بلا قراءة */
  { const fol = (userListData && Array.isArray(userListData.following)) ? userListData.following.slice() : []; if (!fol.length) return 0; const __gen = mpSessionGen; const have = await mpData.follows.mineSet(uid); if (!mpSameUser(uid, __gen)) return 0; const gone = fol.filter(function(c){ return !have[c]; }); if (!gone.length) return 0;
    await mpData.mirrors.drop(uid, { lists: [], trips: [], follows: gone }); if (!mpSameUser(uid, __gen)) return 0; userListData.following = (userListData.following || []).filter(function(c){ return gone.indexOf(c) < 0; }); return gone.length; } } /* فشلها يُرمى: ذاكرة «هذا الأسبوع» لا تُكتب فتُعاد عند الفتح التالي (المراجعة المستقلة ٧) */
function mpPlaceViewerMark(listId, hex){ /* أول تفاعل في الجلسة مع مكان في قائمة غيري — نموّ المكان الأسبوعي لصاحب القائمة */ try{ if (!currentUser || currentUserSuspended || !mpData.placeViewers.ok(listId, hex)) return; const uid = currentUser.uid, w = mpData.viewers.week(), key = 'q__' + listId + '__' + hex;
    if (!mpViewOnce('pv-' + listId, hex)) return;
    mpData.placeViewers.mark(uid, listId, hex, !!mpVmMemo(uid, w).s[key]).then(function(r){ if (r) mpVmKeep(uid, w, key); }).catch(function(e){ mpSwallow(e, 'place viewer mark'); }); }catch(_){} }
const MP_CITY_COUNT_FIELDS = ['cityPlaceCounts', 'cityPinCounts', 'cityFromCounts'];
function mpCityTally(categories){ let n = 0, pin = 0, from = 0; Object.keys(categories || {}).forEach(function(k){ if (k === MP_EVENT_CAT) return; /* r126 (ق١٢-١٦-٢٣): الفعاليات لا تدخل في عدّ الأماكن */ (((categories[k] || {}).places) || []).forEach(function(q){ if (!q || !(q.name || q.url)) return; n++; if (q.geo && typeof q.geo.lat === 'number') pin++; /* r122: لا نسخ من غيري — from يبقى صفرًا (بنية العدّ المحفوظة كما هي) */ }); }); return { n: n, pin: pin, from: from }; }
function mpCityCountsPut(patch, cityId, t){ const v = t ? [t.n, t.pin, t.from] : null; let changed = false;
  MP_CITY_COUNT_FIELDS.forEach(function(f, i){ const m = (userListData[f] && typeof userListData[f] === 'object') ? userListData[f] : (userListData[f] = {}); patch[f] = patch[f] || {};
    if (v){ if (m[cityId] !== v[i]) changed = true; m[cityId] = v[i]; patch[f][cityId] = v[i]; }
    else { if (cityId in m) changed = true; delete m[cityId]; patch[f][cityId] = mpData.fieldDelete(); } });
  return changed; }
function mpCityCountsNone(cityId){ return !MP_CITY_COUNT_FIELDS.some(function(f){ return !!(userListData[f] || {})[cityId]; }); } /* لا شيء معدودًا لهذه المدينة — صفرٌ لها لا يُكتب (مدينة جديدة فارغة لا تكلّف كتابة) */
/* الكتابة الواحدة لكل الكتّاب: pairs = [[cityId, t], …] (t = null يحذف). لا تُرسل إن لم يتغيّر شيء · وإن فشلت عادت الذاكرة إلى ما كانت — فالحفظ التالي يرى الفرق ويعيد المحاولة (كانت الذاكرة تسبق الخادم فلا يُعاد أبدًا) ·
   والإرجاع يمسّ كائن الجلسة التي بدأت الكتابة وحده (ملتقَط قبل الانتظار): تبدّل الحساب أثناءه لا يُكتب عليه شيء من حساب سابق (المراجعة المستقلة ١٠ · ١١). uid: صاحب المستند الملتقط عند النداء. */
async function mpCityCountsWrite(uid, pairs){ if (!uid || !pairs || !pairs.length) return false; const data = userListData; /* مستند هذه الجلسة — الإرجاع يُكتب فيه هو لا في ما صار userListData بعد الانتظار */ const was = pairs.map(function(x){ return MP_CITY_COUNT_FIELDS.map(function(f){ const m = data[f] || {}; return (x[0] in m) ? [m[x[0]]] : null; }); }); const patch = {}; let changed = false;
  pairs.forEach(function(x){ if (mpCityCountsPut(patch, x[0], x[1])) changed = true; }); if (!changed) return false;
  try{ await mpData.userLists.merge(uid, patch); return true; }
  catch(e){ pairs.forEach(function(x, j){ MP_CITY_COUNT_FIELDS.forEach(function(f, i){ const m = data[f]; if (!m || typeof m !== 'object') return; if (was[j][i]) m[x[0]] = was[j][i][0]; else delete m[x[0]]; }); }); mpSwallow(e, 'city counts'); return false; } }
function mpCityCountsSave(cityId, t){ if (!currentUser || !cityId) return Promise.resolve(false); return mpCityCountsWrite(currentUser.uid, [[cityId, t]]); }
function liveCountOf(categories){ return Object.values(categories || {}).reduce(function(a, e){ return a + ((e && e.places) || []).filter(function(q){ return q && (q.name || q.url); }).length; }, 0); }
function doc0Exists(data){ return !!(data && (data.ownerId || data.cityId || data.categories)); }
function bmkSvg(on){
  return on
    ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" stroke="none"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>'
    : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
}
/* r75a (البند ٤ — مسودة بطاقة المكان): طقم الأيقونات الخطّي الواحد — SVG داخل الصفحة بسماكة واحدة بلون النص؛ لا إيموجي ولا خدمة خارجية. يُستعمل بالبطاقة والفقاعة وIcons guide والنوافذ، وتنتقل إليه بقية الشاشات حين تُمس */
const MP_ICONS = {
  maps: '<path d="M7 17 17 7M9 7h8v8"/>',
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
  trip: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4M5 13v6h14v-6"/>',
  edit: '<path d="M4 20h4L18 10l-4-4L4 16z"/>',
  top: '<path d="m12 3 2.8 5.9 6.2.8-4.5 4.4 1.1 6.3L12 17.4 6.4 20.4l1.1-6.3L3 9.7l6.2-.8z"/>',
  pin: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  move: '<path d="M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11z"/><path d="M3 3l3 3M18 18l3 3"/>',
  navigate: '<path d="M21 3 3 10.5l8.5 2 2 8.5L21 3z"/>', /* r79-٢: سهم الملاحة — لزر Go في القريب وNavigate في مسار اليوم (كان يستعير دبوس السحب move) */
  check: '<path d="m5 12 4 4 10-10"/>',
  save: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  flag: '<path d="M5 21V4h11l-1.5 3.5L16 11H5"/>',
  locate: '<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  open: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  personPlus: '<circle cx="10" cy="8" r="3.5"/><path d="M3 20c0-4 3-6 7-6s7 2 7 6M19 8v6M16 11h6"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronUp: '<path d="m6 15 6-6 6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  list: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  map: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>'
};
function mpIcon(name, opt){ opt = opt || {}; const body = MP_ICONS[name]; if (!body) return ''; const sz = opt.size || 20; const fill = opt.fill ? 'currentColor' : 'none'; return '<svg class="mpi" data-ic="' + name + '" viewBox="0 0 24 24" width="' + sz + '" height="' + sz + '" fill="' + fill + '" stroke="currentColor" stroke-width="' + (opt.fill ? 1.5 : 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>'; }
// ر٥٨: الخريطتان من مرآة مستندك المحمَّل بالإقلاع — صفر استعلام (استعلام السجلات غير مُثبَت بالقواعد قصدًا)
/* ═══ r119 (ق١١-١٣-٠١ — بلاغ المالك من الهاتف): الخريطتان تُبنيان عند أول قراءة، من أي شاشة ═══
   كانتا تُبنيان فقط حين يستدعي أحدٌ ensure…؛ وسوق Community يرسم بطاقاته بلا استدعاء. فبعد دخول جديد تُرسم القائمة المميَّزة غير مضاءة وعدّادها ١،
   وعند الضغط تُبنى الخريطة فيجد التطبيق أن صاحبها مميِّز فيعدّ ضغطته إلغاءً: ضغطة على زر «غير مميَّز» تحذف التمييز وتصفّر العدّاد (مقيس في المحاكي، وللرحلات كذلك).
   البناء متزامن (من مرآة في الذاكرة — لا قراءة)، فلا سبب لتأجيله. كل شاشة تسأل listBmOn / tripSaveOn أو تأخذ الخريطة من listBmMap / tripSaveMap؛ لا قراءة مباشرة للمتغيّرين خارج هذا الملف (حارس التدقيق §37c). */
function listBmBuild(){ listBookmarksMap = {}; const ids = (userListData && userListData.listBookmarkIds) || {};
  Object.keys(ids).forEach(function(listId){ if (!ids[listId]) return; const cut = listId.indexOf('_');
    listBookmarksMap[listId] = { listId: listId, ownerUid: cut > 0 ? listId.slice(0, cut) : listId, cityId: cut > 0 ? listId.slice(cut + 1) : '' }; }); }
function tripSaveBuild(){ tripSavesMap = {}; const ids = (userListData && userListData.tripSaveIds) || {}; Object.keys(ids).forEach(function(tripId){ if (ids[tripId]) tripSavesMap[tripId] = { tripId: tripId }; }); }
function listBmMap(){ if (listBookmarksMap === null && currentUser) listBmBuild(); return listBookmarksMap || {}; } /* بلا دخول: خريطة فارغة لا تُحفظ */
function tripSaveMap(){ if (tripSavesMap === null && currentUser) tripSaveBuild(); return tripSavesMap || {}; }
function listBmOn(listId){ return !!listBmMap()[listId]; }
/* r119 (المراجعة المستقلة): «الضغطة تفعل ما يقوله الزر». الزر يحمل ما رُسم عليه (want: ١ = أضِف · ٠ = احذف). إن خالف المرسومُ الحالَ الآن (رُسمت الشاشة قبل اكتمال تحميل الحساب، أو تغيّرت الحال من جهاز آخر) لا يُكتب شيء — تُعاد الشاشة فتُظهر الحال الصحيحة.
   بلا want (Undo · نداء داخلي) يبدّل الحال كما كان. */
function mpTapAgrees(want, isOn){ return (want !== 0 && want !== 1) || (want === 1) === !isOn; }
function tripSaveOn(tripId){ return !!tripSaveMap()[tripId]; }
async function ensureListBookmarks(){ listBmMap(); } /* الاسمان القديمان باقيان لمن ينتظرهما — البناء نفسه */
async function ensureTripSaves(){ tripSaveMap(); }
/* ═══ الدفعة ٢ (ص-٧): مرايا الموقوف ═══
   المرايا الثلاث (listBookmarkIds · tripSaveIds · following) فهرس في مستندي، والحقيقة السجل. الموقوف يسحب سجله (حق الانسحاب) ولا يكتب مستنده، فتبقى مرآته تقول «ما زال».
   الباب نفسه يعلّم الجهاز حين لا تُكتب مرآة (mp_mirror_dirty_<uid> — طبقة البيانات، فلا مستدعٍ ينساها).
   عند التحميل: الموقوف — ومن سحب وهو موقوف ثم رُفع إيقافه على هذا الجهاز — تُطابَق مراياه بسجلاته (قراءة لكل مدخل مفكرة وحفظ، واستعلام واحد للمتابعات)؛ ما زال سجله يسقط من الذاكرة، ويُكتب التصحيح حين تُقبل الكتابة.
   حدّ معلن: من رُفع إيقافه وفتح من جهاز آخر يرى المدخل حتى ينقره (النقر يصحّحه: الباب يجد أن لا سجل). */
async function mpMirrorReconcile(){
  if (!currentUser || !userListData) return 0; const uid = currentUser.uid, __gen = mpSessionGen; let dirty = false; try{ dirty = localStorage.getItem('mp_mirror_dirty_' + uid) === '1'; }catch(_){ }
  if (!currentUserSuspended && !dirty) return 0;
  let gone = null; try{ gone = await mpData.mirrors.gone(uid, userListData); }catch(e){ mpSwallow(e, 'mirror reconcile'); return 0; } if (!mpSameUser(uid, __gen)) return 0; /* r120: مطابقة حساب لا تُطبَّق على ذاكرة غيره */
  const n = gone.lists.length + gone.trips.length + gone.follows.length; if (!n){ if (!currentUserSuspended && gone.checked > 0) try{ localStorage.removeItem('mp_mirror_dirty_' + uid); }catch(_){ } return 0; } /* العلامة تُمحى بعد مطابقة فعلية فقط — تحميل فشل (مرايا فارغة) لا يمحوها (المراجعة المستقلة)؛ وبمرايا فارغة حقًّا تبقى بلا كلفة */
  gone.lists.forEach(function(id){ delete userListData.listBookmarkIds[id]; if (listBookmarksMap) delete listBookmarksMap[id]; });
  gone.trips.forEach(function(id){ delete userListData.tripSaveIds[id]; if (tripSavesMap) delete tripSavesMap[id]; });
  if (gone.follows.length) userListData.following = (userListData.following || []).filter(function(x){ return gone.follows.indexOf(x) < 0; });
  if (!currentUserSuspended){ try{ await mpData.mirrors.drop(uid, gone); localStorage.removeItem('mp_mirror_dirty_' + uid); }catch(e){ mpSwallow(e, 'mirror reconcile write'); } }
  try{ logTiming('MIRROR · ' + n + ' entr' + (n === 1 ? 'y' : 'ies') + ' without a record dropped' + (currentUserSuspended ? ' (in memory — suspended)' : ' (written)')); }catch(_){ }
  return n;
}

// معرّف آمن ومختصر لأي رابط (Firestore ما يقبل / بمعرّف المستند)

// ═══ ر٦٨ — عقد العنصر المؤجل (ق٠٨-٣٠-٠٦ · ق٠٩-٠٦-١٩): المؤجل يُرسم بوسمه الظاهر ويستجيب برسالة خطوته — لا disabled ولا تلميح
/* r121 (ب-٦ · ق١١-٢٦-٠٤): بانيا وسم Soon (showSoon · soonChip) خرجا — لا عنصر مؤجَّلًا يعد بميزة في الواجهة */
// ═══ ر٦٨ — زر العودة دالة بناء واحدة (المواضع الستة تشترك بالصنف والقاعدة) ═══
function backChip(label, handler){ return '<button type="button" class="backchip" onclick="' + handler + '">' + escapeHtml(label) + '</button>'; }
// ═══ ر٦٨ — جدول الأسطح المسمّى (مصدر إبرة §٢٠: كل صنف بلون نص وخلفية موروثة يُحل سطحه هنا لا استنتاجًا) ═══
const SURFACES = { backchip: 'paper', 'pl-src': 'paper', chip: 'paper', csel: 'paper', ctx: 'paper', 'pl-cathead': 'paper', actn: 'paper', 'mp-empty': 'paper', 'bmk-btn': 'ivory-bright', 'pl-row': 'ivory-bright', 'pl-name': 'ivory-bright', 'pl-sub': 'ivory-bright', 'act-chip': 'ivory-bright', act: 'ivory-bright', modal: 'ivory', panel: 'bar', 'geo-note': 'ivory', 'help-attr': 'ivory', 'pl-search-x': 'ivory-bright', 'dr-item': 'ivory', 'acc-item': 'ivory', hdr: 'ivory', bk: 'ivory-bright', x: 'ivory-bright', gsec: 'ivory', num: 'ivory-bright', sheet: 'bar', 'sheet-txt': 'bar', 'sheet-cancel': 'bar', 'acc-sub': 'ivory-bright', 'dr-foot': 'bar', lnk: 'bar', ptext: 'bar', pmeta: 'bar', scap: 'bar', ok: 'surf', no: 'surf', dsub: 'surf', admcard: 'ivory-bright', urow: 'ivory-bright' }; /* ب-٢-٢-أ: أصناف القشرة الموحَّدة بسطوحها */
// ═══ ر٦٨ — القوالب المشتركة (المرجع v1.42: ٦/د٢ ولوحة الاختيار) — دالتا بناء بلا تركيب؛ يستهلكهما ر٦٩–ر٧١ ═══
const SOURCE_CHIPS = [['all','All'],['views','Most viewed'],['bookmarked','Most bookmarked'],['shared','Shared with you'],['mine','🔖 My bookmarked']];
function sourceScreen(spec){
  const chips = SOURCE_CHIPS.map(([id, label]) => '<button type="button" class="chip' + (spec.active === id ? ' on' : '') + '" onclick="' + (spec.onChip || 'void') + '(\'' + id + '\')">' + escapeHtml(label) + '</button>').join('');
  return '<div class="stickyhead"><div class="headrow">' + backChip(spec.backLabel || '← Back', spec.backHandler || 'void(0)') + '<span class="csel label"><b>' + escapeHtml(spec.title || '') + '</b></span></div>'
    + '<div class="headrow"><span class="csel" onclick="' + (spec.onCountry || 'void(0)') + '">' + escapeHtml(spec.countryLabel || '') + ' <span class="arr">⌄</span></span><span class="csel grow" onclick="' + (spec.onCity || 'void(0)') + '"><b>' + escapeHtml(spec.cityLabel || 'All cities') + '</b> <span class="arr">⌄</span></span></div>'
    + '<div class="chipgrid c3">' + chips + '</div>'
    + '<div class="ctx"><b>' + escapeHtml(spec.ctx || spec.title || '') + '</b></div></div>'
    + (spec.cards || []).join('');
}
// ر٧٠أ (N-011): لوحة الاختيار المشتركة — القالب الحي بسلوك المرجع v1.42 (ق٠٩-٠٧-٠٥):
//   حقل تصفية حي (بالتطبيع — الطبقة ١ من ق٠٩-١٠-٠٢) · عمود عدّاد ثابت · المختار زعفراني بنقطة · ضابط الدولة بالسطر نفسه ·
//   وضع تحرير بحذف حي على ما يملكه المستخدم · ＋ Add city أسفل النتائج لا بدلها · ذاكرة آخر اختيار لكل وجهة.
//   الحالة: __pk[id] = { spec, query, edit } — الرسم دالة نقية من الحالة؛ الواجهات تركّبها بالذيول ب–هـ.
const __pk = {};
// التطبيع (الطبقة ٢): أحرف صغيرة · إسقاط الحركات اللاتينية · إسقاط كل ما ليس حرفًا أو رقمًا — فتلتقي «Al-Khobar» و«Al Khobar» و«Alkhobar» على مفتاح واحد.
//   أداة التعريف لا تُحذف من المفتاح (حذفها يشوّه Alexandria وAthens) بل تُولَّد صيغة ثانية للبحث فقط حين تسبق فاصلًا.
function pickerNormalize(s){
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
}
const MP_AR_LET = '\u0620-\u064A\u066E\u066F\u0671-\u06D3\u06D5\u06EE\u06EF\u06FA-\u06FC\u06FF\u0750-\u077F\u0870-\u0887\u08A0-\u08C9'; /* r149 (المراجعة المستقلة الرابعة): حروف الخط العربي كلها — العربية والفارسية والأردية والكردية وملاحقها. كانت الفئة \u0621-\u064A\u0671-\u06D3 تُسقط بعضها («ە» الكردية)، وتوسيعها بعد أن تُخزَّن مفاتيح يُيتّم سجلاتها — فوُسّعت الآن قبل أول مفتاح */
const __mpArRe = new RegExp('[' + MP_AR_LET + ']'), __mpKeyStrip = new RegExp('[^a-z0-9' + MP_AR_LET + ']', 'g');
function mpHasAr(s){ /* في النص (أو المفتاح) حرف من الخط العربي */ return __mpArRe.test(String(s || '')); }
function mpNameKey1(s){ /* ⚠ **مفتاح مخزَّن — لا يُغيَّر**: معرّف مستند سجل هوية الأماكن للاسم العربي («ka…» في mpData.identity.keyOf) يُحسب منه، فأي تعديل هنا ينقل كل مفتاح عربي بصمت وييتّم سجلاته (المراجعة المستقلة الرابعة). لتغيير سلوك البحث عدّل mpSearchKey وحدها، ولتغيير المفتاح المخزَّن أنشئ mpNameKey2 بسابقة مفتاح جديدة. محطة r149 تثبّت مفاتيح محسوبة حرفيًّا.
   التطبيع: اللاتيني كما في pickerNormalize، ومعه العربية: أشكال العرض (ﻻ وأخواتها) تُرد إلى حروفها، ثم التفكيك (NFD) يفصل الهمزات عن حروفها فتتوحد (أ إ آ ٱ ← ا · ؤ ← و · ئ ← ي) ويسقط التشكيل والتطويل، ثم ة ← ه · ى ← ي · ک ← ك · ی ← ي · ە ← ه (الهاء الفارسية بهمزتها «ۀ» يفككها NFD إلى «ە»، فتُرد إلى الهاء كما تُرد أ إلى ا — تأكيد المراجعة المستقلة الرابعة)، والأرقام العربية والفارسية ← لاتينية */
  return String(s || '').replace(/[\uFB50-\uFDFF\uFE70-\uFEFC]/g, function(c){ return c.normalize('NFKD'); }).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064B-\u065F\u0670\u0640]/g, '').replace(/ٱ/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/ە/g, 'ه').replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x0660); }).replace(/[\u06F0-\u06F9]/g, function(c){ return String(c.charCodeAt(0) - 0x06F0); }).replace(__mpKeyStrip, '');
}
function mpSearchKey(s){ /* r148 (ق١٢-٢٨-٠٤): مفتاح البحث — اليوم هو مفتاح الاسم نفسه (mpNameKey1). pickerNormalize باقية كما هي لمفاتيح البيانات والتطابقات اللاتينية (قيس: كانت تُسقط العربية كلها فلا يصفّي البحث شيئًا) */ return mpNameKey1(s); }
const __mpArG = new RegExp('[' + MP_AR_LET + ']', 'g');
function mpNameParts(s){ /* r150 (ق١٢-٢٨-١١): جزءا الاسم للمقارنة — اللاتيني والعربي. اسم بلا حروف عربية: جزؤه اللاتيني pickerNormalize حرفيًّا (فمقارنة الأسماء اللاتينية كما كانت)، واسم فيه حروف عربية: حروفه العربية جزء، ولاتينيّه وأرقامه جزء (الأرقام العربية تُرد لاتينية) */ const k = mpNameKey1(s); if (!mpHasAr(k)) return { l: pickerNormalize(s), a: '' }; return { l: k.replace(__mpArG, ''), a: k.replace(/[a-z0-9]/g, '') }; }
function mpPartsSame(x, y){ /* اسمان متطابقان: كما كان بالجزء اللاتيني (متساويان وغير فارغين) — إلا إذا اختلف جزآهما العربيان؛ والاسمان بلا جزء لاتيني يتطابقان إذا تساوى جزآهما العربيان. كانت المقارنة بالجزء اللاتيني وحده: «مطعم 5» = «مقهى 5»، واسمان عربيان متطابقان لا يتطابقان (قيس على r149). لا تطابق بين اسم عربي واسمه مع رقم أو كلمة لاتينية («بوابة 3» ≠ «بوابة» كما «Gate 3» ≠ «Gate» — المراجعة المستقلة) */ if (!x || !y) return false; if (x.a && y.a && x.a !== y.a) return false; if (x.l || y.l) return x.l === y.l; return !!x.a && x.a === y.a; }
function mpNameSame(a, b){ return mpPartsSame(mpNameParts(a), mpNameParts(b)); }
function mpNameSameOrText(a, b){ /* كالمطابقة، ولاسمين بلا أي جزء (حروف أخرى: 東京) بالنص نفسه — لمواضع كانت تعدّ كل اسمين بلا مفتاح متساويين */ const x = mpNameParts(a), y = mpNameParts(b); if (x.l || x.a || y.l || y.a) return mpPartsSame(x, y); const t = String(a == null ? '' : a).trim().toLowerCase(); return !!t && t === String(b == null ? '' : b).trim().toLowerCase(); }
function mpSearchQ(q){ /* مفتاح السؤال: كلماته المكتوبة بمفاتيحها، بينها مسافة — نص فارغ إن لم يبق ما يُبحث به */ return String(q || '').split(/\s+/).map(mpSearchKey).filter(Boolean).join(' '); }
function mpSearchHas(text, qKey){ /* كل كلمة من السؤال موجودة في النص (بأي ترتيب) — فالاسم «Al Baik البيك Jeddah» يجده «baik jeddah» كما يجده «البيك» (المراجعة المستقلة ٢٨ ديسمبر: المفتاح الواحد المتصل كان يفصل اللاتيني بالعربي) */ const hay = mpSearchKey(text); return String(qKey || '').split(' ').every(function(t){ return hay.indexOf(t) >= 0; }); }
function pickerKeys(s){
  const full = pickerNormalize(s);
  const stripped = pickerNormalize(String(s || '').toLowerCase().replace(/^(al|ar|el|as|ad|an|az|at|ash|ath)[\s'-]+/, ''));
  return stripped && stripped !== full ? [full, stripped] : [full];
}
// الطبقة ٣ (ق٠٩-١٠-٠٢): أقرب اسم بمسافة تحرير ≤ ٢ على المفتاح المطبَّع — لسؤال «هل تقصد؟» قبل الإنشاء الحر
function pickerNearest(name, candidates){
  const key = pickerNormalize(name); if (key.length < 4) return null;
  const lev = (a, b) => { const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3; let prev = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++){ const cur = [i]; for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; } return prev[n]; };
  let best = null, bd = 3;
  (candidates || []).forEach(c => { const ks = pickerKeys(c.name).concat((c.alt || []).map(pickerNormalize)); ks.forEach(k => { if (k === key) return; const d = lev(key, k); if (d < bd){ bd = d; best = c; } }); });
  return bd <= 2 ? best : null;
}
function mpByName(a, b){ /* r120 (ق١١-٢٤-٠٣): قوائم المدن بترتيب الأحرف — بلا فرق بين حرف كبير وصغير ولا بحركة */ return String((a && a.name) || '').localeCompare(String((b && b.name) || ''), 'en', { sensitivity: 'base', numeric: true }); }
const __pkAr = Object.create(null); /* اسم العنصر ← ترجمته المعروضة في الواجهة العربية (مرة واحدة لكل اسم) */
function pickerArName(name){ const k = String(name || ''); if (__pkAr[k] === undefined) __pkAr[k] = (typeof mpArOf === 'function' && mpArOf(k)) || ''; return __pkAr[k]; }
function pickerSameName(a, b){ /* r149: تطابق اسمين في لوحات الاختيار — اللاتيني كما كان (مفتاح pickerNormalize)، والعربي بمفتاح البحث، وما لا مفتاح له (حروف أخرى) بنصه (كان مفتاحا الاسمين فارغين فيتطابق أي اسمين) */ const x = mpSearchKey(a), y = mpSearchKey(b); if (x || y) return x === y; const p = String(a == null ? '' : a).trim().toLowerCase(); return !!p && p === String(b == null ? '' : b).trim().toLowerCase(); }
function pickerCityAlt(c){ /* r149: الاسم العربي المحفوظ للمدينة (من المعجم) بديلًا تبحث به لوحات المدن — من العنصر نفسه إن حمله، وإلا من «مدني» بمعرّفه (مدن الآخرين التي ليست في مدني بلا اسم عربي هنا) */ const id = (c && typeof c === 'object') ? c.id : c; let ar = (c && typeof c === 'object' && c.nameAr) || ''; if (!ar && id != null && id !== '' && typeof cityListAllCities === 'function'){ const o = cityListAllCities().find(function(x){ return x && x.id === id; }); ar = (o && o.nameAr) || ''; } return (ar && mpHasAr(ar)) ? [ar] : undefined; /* اسم «عربي» في المعجم بحروف لاتينية (Aţ Ţūr) لا يُحمل بديلًا — فالسؤال اللاتيني نتيجته كما كانت */ }
const __pkHay = (typeof WeakMap === 'function') ? new WeakMap() : null; /* عنصر اللوحة ← مفتاح بحثه (اسمه · ترجمته المعروضة · بدائله) — يُحسب مرة لا مع كل حرف */
function pickerHayKey(it, tr){ if (!it) return ''; const want = !!(tr && !it.u); /* u: نص مستخدم يُعرض بلا ترجمة فلا يُطابَق بترجمة */ const c = __pkHay && __pkHay.get(it); if (c && c.t === want) return c.k; const k = [it.name, want ? pickerArName(it.name) : ''].concat(it.alt || []).map(mpSearchKey).filter(Boolean).join('|'); /* «|» بين الأجزاء: كلمة السؤال لا تُطابق عبر حدّ اسمين */ if (__pkHay && it && typeof it === 'object') __pkHay.set(it, { t: want, k: k }); return k; }
function pickerFilterItems(items, q){
  const n = pickerNormalize(q); const a = mpSearchQ(q);
  if (mpHasAr(a)){ /* r149 (ق١٢-٢٨-٠٧): سؤال فيه حروف عربية — يطابق بكلماته اسم العنصر، وبدائله (أسماء المعجم العربية · الاسم العربي للمدينة)، واسمه كما يظهر بالعربية في الواجهة (للقوائم القصيرة: التصنيفات والأقسام). كان السؤال العربي لا يصفّي شيئًا. وإن لم يطابق شيئًا فالنتيجة ما كانت قبل r149 حرفيًّا (المراجعة المستقلة الرابعة): سؤال عربي خالص ← القائمة كلها (لوحة بلا أسماء عربية لا تقول «لا يوجد» لما هو موجود باسمه اللاتيني)، وسؤال فيه لاتيني ← المسار اللاتيني أدناه */
    const list = items || [], tr = list.length <= 400, ws = a.split(' '); const hit = list.filter(function(it){ const h = pickerHayKey(it, tr); return !!h && ws.every(function(w){ return h.indexOf(w) >= 0; }); }); if (hit.length) return hit; }
  if (!n) return (items || []).slice();
  const qs = pickerKeys(q); // ر٧٠ب-٢: أداة التعريف تُسقَط من السؤال أيضًا — «al riy» يجد Riyadh
  const hit = v => pickerKeys(v).some(k => qs.some(x => k.indexOf(x) >= 0));
  return (items || []).filter(it => hit(it.name) || (it.alt || []).some(hit));
}
const pickerMemory = {
  key(k){ return 'mp_pick_' + String(k || ''); },
  get(k){ try{ return localStorage.getItem(this.key(k)); }catch(e){ return null; } },
  set(k, v){ try{ if (v == null) localStorage.removeItem(this.key(k)); else localStorage.setItem(this.key(k), String(v)); }catch(e){ /* صامت */ } }
};
function pickerPanel(spec){
  spec = spec || {};
  const id = spec.id || 'pk';
  const st = __pk[id] || (__pk[id] = { query: '', edit: false });
  st.spec = spec;
  if (typeof spec.query === 'string') st.query = spec.query;
  if (typeof spec.edit === 'boolean') st.edit = spec.edit;
  const items = pickerFilterItems(spec.items, st.query);
  const rows = (spec.limit ? items.slice(0, spec.limit) : items).map(it =>
    '<div class="prow' + (it.selected ? ' sel' : '') + (it.off ? ' off' : '') + '"' + (it.country ? ' data-country="' + attrVal(String(it.country).toLowerCase()) + '"' : '')
    + (it.off ? '' : ' onclick="' + (spec.onPick || 'void') + '(\'' + attrStr(it.id) + '\')"') + '><span class="nm">' /* r105-٣: it.off = معروض بلا اختيار (السبب في sub) */ + (it.selected ? '<span class="dot"></span>' : '') + (it.icon ? escapeHtml(it.icon) + ' ' : '') + (it.html != null ? it.html : it.u ? mpU(it.name) : escapeHtml(it.name)) /* r123: u = الاسم من خارج الكود فيُعزل · html = سطر جاهز عزل المنادي اسمه · بلا علامة = تسمية تُترجم */ + (it.sub ? '<br><span class="dim mini">' + escapeHtml(it.sub) + '</span>' : '') + '</span>'
    + '<span>' + (it.count == null ? '' : '<span class="cnt-num">' + escapeHtml(String(it.count)) + '</span>')
    + ((st.edit && it.custom) ? ' <button type="button" class="del" onclick="event.stopPropagation();' + (spec.onDelete || 'void') + '(\'' + attrStr(it.id) + '\')" title="Delete">🗑</button>' : '')
    + '</span></div>').join('');
  const empty = items.length ? '' : '<div class="prow dim label">' + escapeHtml(spec.emptyText || 'No match') + '</div>';
  const more = (spec.limit && items.length > spec.limit) ? '<div class="prow dim label">' + escapeHtml('… ' + (items.length - spec.limit) + ' more — type to narrow') + '</div>' : '';
  const head = '<div class="phead"><span>' + escapeHtml(spec.title || '') + '</span><span>'
    + (spec.editable ? '<span class="edit' + (st.edit ? ' on' : '') + '" onclick="pickerToggleEdit(\'' + attrStr(id) + '\')">' + (st.edit ? 'Done' : '✏️ Edit') + '</span> ' : '')
    + (spec.noClose ? '' : '<span class="x" onclick="' + (spec.onClose || 'void(0)') + '">✕</span>') + '</span></div>';
  const filter = '<div class="pline">'
    + (spec.countryLabel ? '<span class="csel" onclick="' + (spec.onCountry || 'void(0)') + '">' + escapeHtml(spec.countryLabel) + ' <span class="arr">⌄</span></span>' : '')
    + '<input type="text" class="search psearch" placeholder="' + attrVal(spec.filterPlaceholder || 'Type to filter…') + '" value="' + attrVal(st.query) + '" oninput="pickerFilterInput(\'' + attrStr(id) + '\', this.value)" autocomplete="off"></div>';
  const bareSearch = (spec.bare && spec.search) ? '<div class="pline"><input type="text" class="search psearch" placeholder="' + attrVal(spec.filterPlaceholder || 'Type to filter…') + '" value="' + attrVal(st.query) + '" oninput="pickerFilterInput(\'' + attrStr(id) + '\', this.value)" autocomplete="off"></div>' : '';
  return '<div class="panel' + (spec.bare ? ' bare' : '') + '" id="pk_' + attrVal(id) + '">' + (spec.bare ? bareSearch : head + filter) + rows + empty + more
    + (spec.canAdd ? '<button type="button" class="cta" onclick="' + (spec.onAdd || 'void(0)') + '">' + escapeHtml(spec.addLabel || '＋ Add city') + '</button>' : '') + '</div>';
}
// ر٧٠هـ (N-074 · N-075 · قرار المالك): الصيغة الموحَّدة بالصفوف والنوافذ — شريحة يسارًا (المختارة أو «Choose a city ⌄») وحقل «Type a city…» يمينًا؛
//   الضغط على الشريحة يفتح اللوحة كاملة (مجرَّدة: بلا رأس ولا حقل داخلي)، والكتابة بالحقل تفتحها مرشَّحة، والاختيار يكتب بالشريحة ويطويها.
//   spec.rowId · label · placeholder · items · onPick · canAdd/onAdd · limit — الحالة بـ__pk[rowId] {open, query}
function pickerRow(spec){
  const id = spec.id; const st = __pk[id] || (__pk[id] = { query: '', edit: false, open: false });
  st.rowSpec = spec;
  return '<div class="headrow pkrow"><button type="button" class="csel grow' + (st.open ? ' on' : '') + '" onclick="pickerToggle(\'' + attrStr(id) + '\')"><b>' + (spec.labelU ? mpU(spec.label) : escapeHtml(spec.label || 'Choose a city')) + '</b> ' + (st.open ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</button>'
    + '<input type="text" class="csel grow psearch" placeholder="' + attrVal(spec.placeholder || 'Type a city…') + '" value="' + attrVal(st.query) + '" oninput="pickerTypeOpen(\'' + attrStr(id) + '\', this.value)" autocomplete="off"></div>'
    + '<div id="pk_' + attrVal(id) + '_host">' + pickerRowPanel(id) + '</div>';
}
function pickerRowPanel(id){
  const st = __pk[id]; if (!st || !st.rowSpec || !st.open) return '';
  const sp = st.rowSpec;
  return pickerPanel({ id: id, bare: true, query: st.query, items: sp.items, onPick: sp.onPick, canAdd: sp.canAdd, onAdd: sp.onAdd, addLabel: sp.addLabel, emptyText: sp.emptyText, limit: sp.limit }); /* r153 (ق١٢-٢٩-٦٢ — ملاحظة المالك): بلا حدّ — كل المدن تُعرض (كانت ثمانيًا ثم «… N more — type to narrow»، والخانة بجانب الشريحة لا في اللوحة) */
}
function pickerRowRefresh(id){ const h = document.getElementById('pk_' + id + '_host'); if (h) h.innerHTML = pickerRowPanel(id); }
function pickerRowChip(id){ const st = __pk[id]; const h = document.getElementById('pk_' + id + '_host'); const row = h && h.previousElementSibling; const b = row && row.querySelector ? row.querySelector('.csel') : null; if (b && b.classList) b.classList.toggle('on', !!(st && st.open)); }
function pickerToggle(id){ const st = __pk[id]; if (!st) return; st.open = !st.open; pickerRowRefresh(id); pickerRowChip(id); }
function pickerTypeOpen(id, q){ const st = __pk[id]; if (!st) return; st.query = String(q || ''); st.open = true; pickerRowRefresh(id); pickerRowChip(id); }
function pickerRowClose(id){ const st = __pk[id]; if (!st) return; st.open = false; st.query = ''; }
// ر٧٠ط (N-082 · قرار المالك): صف التصنيف بشريحتين — الرئيسي يسارًا ← الفرعي يمينًا — على اللوحة المشتركة المجرَّدة؛ حقل التصفية داخل لوحة الفرعي يبحث بأسماء الفرعيات وأسماء الأماكن
//   spec: id · main · sub · onMain(fn name) · onSub(fn name) · countOf(catId)→n (اختياري) · placesOf(catId)→[names] (اختياري) · allLabel (مثل «All categories») · allowAll
const __cp = {};
function catPairRow(spec){
  const id = spec.id; const st = __cp[id] || (__cp[id] = { open: null }); st.spec = spec;
  const secs = catSections(); const main = secs.find(function(x){ return x.id === spec.main; });
  const sub = spec.sub ? plCatsAll().find(function(c){ return c.id === spec.sub; }) : null;
  return '<div class="headrow cprow">' + (spec.lead || '') + '<button type="button" class="csel grow' + (st.open === 'main' ? ' on' : '') + '" onclick="catPairToggle(\'' + attrStr(id) + '\', \'main\')"><b' + (!main && spec.allLabel === 'All categories' ? ' data-arshort="التصنيفات"' : '') + '>' + escapeHtml(main ? main.name : (spec.allLabel || 'Category')) + '</b> ' + (st.open === 'main' ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</button>'
    + '<button type="button" class="csel grow' + (st.open === 'sub' ? ' on' : '') + '" onclick="catPairToggle(\'' + attrStr(id) + '\', \'sub\')"' + (main ? '' : ' disabled') + '><b>' + escapeHtml(sub ? sub.name : (spec.subLabel || 'Sub-category')) + '</b> ' + (st.open === 'sub' ? '<span class="arr">⌃</span>' : '<span class="arr">⌄</span>') + '</button></div>'
    + (spec.noHost ? '' : catPairHost(id)); // r74m: lead = عنصر يسبق الشريحتين بالصف (مبدّل العرض) · noHost = اللوحة تُرسم في موضع آخر (خارج الرأس الثابت)
}
function catPairHost(id){ return '<div id="cp_' + attrVal(id) + '_host">' + catPairPanel(id) + '</div>'; }
function catSections(){ const out = []; DATA.forEach(function(sec){ const d = sectionDisplay(sec); out.push({ id: sec.id || sec.title, name: d.name }); }); return out; }
function catPairPanel(id){
  const st = __cp[id]; if (!st || !st.spec || !st.open) return ''; const sp = st.spec; const cnt = sp.countOf || function(){ return undefined; };
  if (st.open === 'main'){ const items = (sp.allowAll ? [{ id: '', name: sp.allLabel || 'All categories', selected: !sp.main }] : []).concat(catSections().map(function(sc){ const n = plCatsAll().filter(function(c){ return c.sectionId === sc.id; }).reduce(function(a, c){ return a + (cnt(c.id) || 0); }, 0); return { id: sc.id, name: sc.name, count: sp.countOf ? n : undefined, selected: sc.id === sp.main }; }).filter(function(it){ return !sp.allowAll || !sp.countOf || it.count > 0 || it.id === sp.main; })); // ر٧٠ل: بالتصفية تُخفى الأقسام ذات الصفر (كما تخفيها الشاشة)؛ بالإدخال تُعرض كلها
    const noContent = sp.allowAll && sp.countOf && items.length <= 1; // ر٧٠ل-٢: لا قسم له محتوى بعد — تُقال صراحة بدل صف وحيد يبدو كأن القائمة لم تُفتح
    return pickerPanel({ id: id + '_m', bare: true, items: items, onPick: 'catPairPickMain_' + id, limit: 20 }) + (noContent ? '<div class="prow dim label">No places in any category yet — add a place first</div>' : ''); }
  const subs = plCatsAll().filter(function(c){ return c.sectionId === sp.main; }).map(function(c){ return { id: c.id, name: c.name, count: sp.countOf ? (cnt(c.id) || 0) : undefined, selected: c.id === sp.sub, alt: sp.placesOf ? (sp.placesOf(c.id) || []) : [] }; });
  const items = (sp.allowAll ? [{ id: '', name: sp.allSubLabel || 'All in this category', selected: !sp.sub }] : []).concat(subs);
  return pickerPanel({ id: id + '_s', bare: true, search: true, query: st.query || '', filterPlaceholder: 'Type a sub-category or a place…', items: items, onPick: 'catPairPickSub_' + id, limit: 20 });
}
function catPairRefresh(id){ const h = document.getElementById('cp_' + id + '_host'); if (h) h.innerHTML = catPairPanel(id); }
function catPairToggle(id, which){ const st = __cp[id]; if (!st) return; st.open = (st.open === which) ? null : which; st.query = ''; if (st.open && st.spec && st.spec.onOpen && typeof window[st.spec.onOpen] === 'function') window[st.spec.onOpen](); /* r98b: خطّاف الفتح (plFilter يعيد إلى أعلى) */ if (st.spec && st.spec.rerender) window[st.spec.rerender](); else catPairRefresh(id); }
function catPairClose(id){ const st = __cp[id]; if (st){ st.open = null; st.query = ''; } }
function catPairRegister(id, onMain, onSub){ window['catPairPickMain_' + id] = function(v){ catPairClose(id); onMain(v); }; window['catPairPickSub_' + id] = function(v){ catPairClose(id); onSub(v); }; }
function pickerRender(id){
  const st = __pk[id]; if (!st || !st.spec) return;
  const el = document.getElementById('pk_' + id); if (!el) return;
  const active = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('psearch');
  el.outerHTML = pickerPanel(Object.assign({}, st.spec, { query: st.query, edit: st.edit }));
  if (active){ const i = document.querySelector('#pk_' + id + ' .psearch'); if (i){ i.focus(); try{ i.setSelectionRange(i.value.length, i.value.length); }catch(e){ /* صامت */ } } }
}
function pickerFilterInput(id, q){ const st = __pk[id]; if (!st) return; st.query = String(q || ''); pickerRender(id); }
function pickerToggleEdit(id){ const st = __pk[id]; if (!st) return; st.edit = !st.edit; pickerRender(id); }
window.__mpTemplates = { sourceScreen, pickerPanel, pickerFilterItems, pickerNormalize, pickerKeys, pickerNearest, pickerMemory, gazLoad, gazCityOptions, pickerToggleEdit, pickerFilterInput, SOURCE_CHIPS, SURFACES };
function mpHash53(str){ /* r149: تجزئة ٥٣ بتًّا جيدة الخلط (cyrb53) لمفاتيح الأسماء العربية — hashUrl (×31 في ٣٢ بتًّا) تعطي اسمين عربيين متقاربي الحروف التجزئة نفسها («المندي» = «النادي» — قيس في المراجعة المستقلة) */ let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0, ch; i < str.length; i++){ ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); }
function hashUrl(str){
  let hash = 0;
  for (let i = 0; i < str.length; i++){
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return 'p' + Math.abs(hash).toString(36);
}

// مفكرة المكان — على مكانك بقائمتك بلا أي عدّاد (المبدأ التاسع)؛ الفك بضغط المصمتة نفسها + «تراجع»
async function togglePlaceBookmark(url, name, category, cityId, area, ownerUid, mapsUrl, want){
  if (!currentUser){ openAuthModal(); return; }
  if (currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; }
  if (!url || !cityId || !(/^(id|oid):./.test(url) || isGoogleMapsUrl(url))) return; /* r100-ج: المفتاح id:/oid: أو رابط Google ومدينة؛ ناقص أو غريب (javascript:) → لا كتابة — الاسم والتصنيف قد يغيبان في مفكرة قديمة فلا يُشترطان */
  const pid = hashUrl(url);
  const map = placeBmMap();
  const was = !!map[pid];
  if (!mpTapAgrees(want, was)){ if (currentTab === 'Places') renderPlacesBody(); if (currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Curators') renderCuratorsBody(); return; } /* r119 */
  const prev = map[pid];
  if (was){ delete map[pid]; }
  else {
    map[pid] = { url: mapsUrl || url, key: url, name: name || 'Place', category: category || '', cityId: cityId || '', cityName: (typeof cityNameOf === 'function' ? (cityNameOf(cityId) || '') : ''), area: area || '', ownerUid: ownerUid || null }; // r72r-1: اسم المدينة للمفكرة // ر٦٩خ: المفتاح هوية، والرابط للخريطة
    mpData.users.flag(currentUser.uid, 'hasBookmarked').catch(()=>{}); /* r155: حدثا bookmark_add و place_bm خرجا من هنا — العدّ بعد ثبوت الكتابة في mpPlaceMarkSync */
  }
  userListData.placeBookmarks = map;
  
  if (currentTab === 'Places') renderPlacesBody();
  if (currentTab === 'Community') renderCommunityModal(); // ر٦٩ذ (N-062): إعادة الرسم عبر المدخل الموحَّد (يعيد الطبقة المفتوحة بحاويتها)
  if (currentTab === 'Curators') renderCuratorsBody(); // r72r-1: حالة المفكرة تتحدث فورًا بصفحة المنتقي
  try{
    await mpData.bookmarks.setPlace(currentUser.uid, pid, was ? null : map[pid]);
  }catch(e){ mpSwallow(e, 'bookmark'); /* r100-هـ */
    if (was) map[pid] = prev; else delete map[pid];   // ر٦٠: تراجع تفاؤلي — لا حالة شبح
    userListData.placeBookmarks = map;
     if (currentTab === 'Places') renderPlacesBody();
    mpErrToast('Could not update bookmark', e); return;
  }
  mpPlaceMarkSync(!was, was ? prev : map[pid]); /* r121: المفكرة ثبتت — السجل وعدّاده يتبعانها */
  if (!was && ownerUid && ownerUid !== currentUser.uid && isGoogleMapsUrl(mapsUrl || url)) mpTileList({ mplistq: ownerUid + '_' + cityId }, function(list){ if (typeof mpPlaceView === 'function') mpPlaceView(mapsUrl || url, cityId, list, name || '', { cat: category || '' }); }); /* r155 (ق١٢-٣١-٠١ · ٢٢): إضافة مكان غيري للمفضلة أول تفاعل معه — تمرّ بنقطة فتح المكان */
  if (was) showUndoToast('Removed from your bookmarks', function(){ togglePlaceBookmark(url, name, category, cityId, area, ownerUid, mapsUrl); });
}
// مفكرة القائمة — على قائمة مدينة لشخص بعدّاد (المبدأ التاسع) — سجل + عدّاد بدفعة ذرّية واحدة (قواعد ٣٫٨)
async function toggleListBookmark(ownerUid, cityId, want){
  if (!currentUser){ openAuthModal(); return; }
  if (!ownerUid || !cityId) return; /* r100-ج */
  if (ownerUid === currentUser.uid){ showToast('This is your list — bookmarks count others, not you'); return; } // ر٦٠: المبدأ التاسع بالواجهة كما بالقواعد
  const listId = ownerUid + '_' + cityId;
  const on = !listBmMap()[listId];
  if (!mpTapAgrees(want, !on)){ renderCommunityModal(); return; } /* r119: المرسوم خالف الحال — لا كتابة، إعادة رسم */
  if (on && currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; } /* الدفعة ٢ (ص-٧): الموقوف لا يضيف — لكنه يسحب ما وضعه (القاعدة تقبل حذف سجله وحده؛ كان التطبيق يمنع السحب أيضًا) */
  if (on){
    listBmMap()[listId] = { listId: listId, ownerUid: ownerUid, cityId: cityId };
    if (userListData){ userListData.listBookmarkIds = userListData.listBookmarkIds || {}; userListData.listBookmarkIds[listId] = true; } // ر٦٩ط: المرآة محليًّا فورًا
    /* r155: العدّ وعلامة «أضاف للمفضلة مرة» بعد ثبوت الكتابة (أسفل) */
  } else { delete listBmMap()[listId]; if (userListData && userListData.listBookmarkIds) delete userListData.listBookmarkIds[listId]; }
  const c = (typeof viewingUserCities !== 'undefined' && viewingUserCities && typeof viewingUserUid !== 'undefined' && viewingUserUid === ownerUid) ? viewingUserCities.find(function(x){ return x.id === cityId; }) : null; /* المراجعة الثانية: الصف المعروض لصاحب القائمة نفسها — كان يُؤخذ بمعرّف المدينة وحده فيتحرّك عدّاد مدينة شخص آخر مفتوحة صفحته */
  const c0 = c ? (c.bookmarkCount || 0) : 0; /* الدفعة ٢ (المراجعة المستقلة): العدّاد المعروض يُحسب من قيمته قبل الفعل — كان يُقصّ عند الصفر ثم يُعاد +١، فيعرض ١ والخادم ٠ */
  if (c) c.bookmarkCount = Math.max(0, c0 + (on ? 1 : -1));
  renderCommunityModal();
  try{
    const __me = currentUser.uid; const __st = await mpData.bookmarks.toggleList(__me, ownerUid, cityId, on);
    if (on) mpData.users.flag(__me, 'hasBookmarked').catch(()=>{}); /* r155 (المراجعة المستقلة الثانية ٩): العلامة بعد ثبوت الكتابة — كما في الرحلة */
    if (__st === 'counted'){ mpTrack.hit('list_bm'); mpTrack.statsCurator(ownerUid, 'bm_list'); } /* r155 (ق١٢-٣١-٢٢): نقطة واحدة للتطبيق ولصاحب القائمة — حين عُدّ السجل فعلًا، وكل إضافة تُعدّ */
    if (c) c.bookmarkCount = __st === 'counted' ? c0 + 1 : __st === 'uncounted' ? Math.max(0, c0 - 1) : c0; /* يتبع ما تحرّك فعلًا: already · released · none لم تحرّك عدّادًا */
    logTiming('BOOKMARK list ' + listId + ' on=' + on + ' → OK (' + __st + ')'); // ر٦٩ن: تشخيص ميداني
  }catch(e){
    mpSwallow(e, 'bookmark-list'); logTiming('BOOKMARK list ' + listId + ' on=' + on + ' → ERROR ' + ((e && (e.code + ' ' + (e.message || ''))) || e)); // ر٦٩ن · r100-هـ
    if (on) delete listBmMap()[listId]; else listBmMap()[listId] = { listId: listId, ownerUid: ownerUid, cityId: cityId }; /* r119: من الباب — الخريطة قد تُعاد أثناء الكتابة (كان يرمي TypeError فلا ارتداد ولا رسالة) */
    if (userListData){ userListData.listBookmarkIds = userListData.listBookmarkIds || {}; if (on) delete userListData.listBookmarkIds[listId]; else userListData.listBookmarkIds[listId] = true; } /* المرآة المحلية ترتدّ مع الصف (كانت تبقى على التفاؤل) */
    if (c) c.bookmarkCount = c0;
    renderCommunityModal();
    mpErrToast('Could not update bookmark', e); return;
  }
  renderCommunityModal(); // ر٦٩ط: العدّاد من الخادم بعد اكتمال الكتابة (كان يُقرأ قبلها فيبدو غير مستقر)
  if (!on){ if (currentUserSuspended) showToast('Removed — can\'t be added back while suspended'); else showUndoToast('Removed from your bookmarks', function(){ toggleListBookmark(ownerUid, cityId); }); } /* الدفعة ٢ (المراجعة المستقلة): لا Undo لا يعمل — الموقوف لا يضيف */
}
// حفظ الرحلة — على رحلات الآخرين بعدّاده؛ المحفوظة مؤشر لأصل حي (التملك بالنسخ — المحطة ٤)
function isSelfTripBookmarked(id){ return !!(userListData && userListData.tripSelfBookmarks && userListData.tripSelfBookmarks[id]); }
function addrModalDelete(){ if (!addrEditRef) return; const r = addrEditRef; closeModalById('addrBackdrop'); deleteAddr(r.cityId, r.catId, r.index); } /* r98 (ما كشفته محطة الزر): كان يستدعي closeAddrModal() وهي غير معرَّفة في أي جزء — زر Delete في نافذة العنوان كان يرمي خطأً ولا يفعل شيئًا */
/* r100-أ (ق١١-٠٣-٠٤ · مصفوفة الإفشال — العائلة ١): الحفظ الصادق — عند فشل الحفظ لا تبقى الشاشة تدّعي النجاح:
   ورقة «Not saved» بخيارين: Retry (مرة واحدة تلقائيًّا) أو Discard (استعادة آخر حفظ)؛ وإن أُبقي التعديل يُوسم «Unsaved» في سطر السياق وفي window.__mpUnsaved (عقد Diag/المصفوفة) حتى ينجح حفظ */
/* r134 (م-١٢ · م-١٣ · م-١٤ · ق١٢-٢١-٠٥ … ٠٧): الحساب الموقوف — ورقة بارزة بنص واحد معتمد: مرة بعد الدخول، وعند كل باب فعل يرفضه (بدل سطر صغير يمرّ). الدخول والتصفح كما هما، ولا تغيير في القواعد.
   الأبواب نحو ثلاثين وكلها ترفض بجملة تبدأ بـ«Your account is suspended» — فالتحويل في showToast نفسه: باب واحد لا ثلاثون تعديلًا. ورقة قائمة تنتظر جوابًا لا تُقطع (mpSheet يحسم المعلّقة بـnull): يبقى السطر الصغير */
const MP_SUSP_TITLE = 'Your account is suspended'; const MP_SUSP_TXT = 'To object or ask for your account to be deleted, write to support@mypickz.app.';
let mpSuspShownGen = -1, mpSuspOpening = -1;
/* ═══ r136 (ق١٢-٢١-١٦ · قياس المالك ٢١ ديسمبر: «Print · PDF» على iPhone خرج نصًّا لا تقريرًا — Safari يعلن نهاية الطباعة فور فتح ورقتها فتُفرَّغ الحاوية ويُطبع التطبيق نفسه): ملف PDF حقيقي يُصنع هنا من صور الصفحات نفسها — بلا طباعة المتصفح وبلا مكتبة. كل صفحة بمقاس صورتها (عرض A4 والطول بنسبتها) فلا تنقسم صفحة على ورقتين. الصورة JPEG على أرضية بيضاء (JPEG بلا شفافية). ═══ */
const MP_PDF_W = 595.28, MP_PDF_Q = 0.92;
function mpPdfAscii(s){ const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
function mpPdfBytes(pages){ /* pages = [{ jpg: Uint8Array, w, h }] ← Uint8Array (PDF 1.4) · null إن لم تكن صفحة صالحة */
  const ok = (pages || []).filter(function(p){ return p && p.jpg && p.jpg.length > 3 && p.w > 0 && p.h > 0 && p.jpg[0] === 255 && p.jpg[1] === 216; }); if (!ok.length || ok.length !== (pages || []).length) return null;
  const parts = [], offs = []; let len = 0; const push = function(x){ const b = (typeof x === 'string') ? mpPdfAscii(x) : x; parts.push(b); len += b.length; }; const obj = function(n, body){ offs[n] = len; push(n + ' 0 obj\n' + body + '\nendobj\n'); };
  const N = ok.length, num = function(v){ return String(Math.round(v * 100) / 100); }; push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Count ' + N + ' /Kids [' + ok.map(function(_, i){ return (3 + i * 3) + ' 0 R'; }).join(' ') + '] >>');
  ok.forEach(function(p, i){ const pg = 3 + i * 3, ct = pg + 1, im = pg + 2, W = MP_PDF_W, H = MP_PDF_W * p.h / p.w, cs = 'q ' + num(W) + ' 0 0 ' + num(H) + ' 0 0 cm /Im0 Do Q';
    obj(pg, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(W) + ' ' + num(H) + '] /Resources << /XObject << /Im0 ' + im + ' 0 R >> >> /Contents ' + ct + ' 0 R >>');
    obj(ct, '<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream');
    offs[im] = len; push(im + ' 0 obj\n<< /Type /XObject /Subtype /Image /Width ' + Math.round(p.w) + ' /Height ' + Math.round(p.h) + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpg.length + ' >>\nstream\n'); push(p.jpg); push('\nendstream\nendobj\n'); });
  const total = 2 + N * 3, xref = len; let x = 'xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n'; for (let n = 1; n <= total; n++) x += ('0000000000' + offs[n]).slice(-10) + ' 00000 n \n';
  push(x + 'trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n'); const out = new Uint8Array(len); let at = 0; parts.forEach(function(b){ out.set(b, at); at += b.length; }); return out; }
function mpPdfJpeg(cv){ /* لوحة ← { jpg, w, h } على أرضية بيضاء · null إن تعذّر */ try{ const w = cv.width || 0, h = cv.height || 0; if (!(w > 0) || !(h > 0)) return null; const flat = document.createElement('canvas'); flat.width = w; flat.height = h; const x = flat.getContext('2d'); if (!x) return null; x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.drawImage(cv, 0, 0);
    const url = String(flat.toDataURL('image/jpeg', MP_PDF_Q) || ''), i = url.indexOf('base64,'); try{ flat.width = 0; flat.height = 0; }catch(_){} /* المراجعة المستقلة (١٠): اللوحة المؤقتة تُحرَّر — عشر صفحات كانت تبقى في الذاكرة */ if (url.indexOf('data:image/jpeg') !== 0 || i < 0) return null; const bin = atob(url.slice(i + 7)); return { jpg: mpPdfAscii(bin), w: w, h: h }; }catch(e){ try{ mpSwallow(e, 'pdf page'); }catch(_){} return null; } }
function mpPdfFile(cvs, name){ /* لوحات ← File (application/pdf) · null إن تعذّرت صفحة — لا ملف ناقص */ const pages = []; for (let i = 0; i < (cvs || []).length; i++){ const p = mpPdfJpeg(cvs[i]); if (!p) return null; pages.push(p); } const bytes = mpPdfBytes(pages); if (!bytes) return null; try{ return new File([bytes], name, { type: 'application/pdf' }); }catch(e){ try{ mpSwallow(e, 'pdf file'); }catch(_){} return null; } }
async function mpPdfSend(file, title){ /* ورقة المشاركة إن قبلت الملف، وإلا تنزيله · يعيد 'shared' | 'saved' | 'cancel' */ const pay = { files: [file], title: title || 'MyPickz' };
  try{ if (navigator.canShare && navigator.canShare({ files: [file] })){ try{ await navigator.share(pay); return 'shared'; }catch(e){ if (e && e.name === 'AbortError') return 'cancel'; if (!e || e.name !== 'NotAllowedError') throw e;
        /* المراجعة المستقلة (١١): صنع الملف أخذ وقتًا فسقط إذن الضغطة — ورقة «جاهز» تعطي ضغطة جديدة ثم تُفتح المشاركة */ const go = await mpSheet({ title: 'PDF ready', text: 'Tap Share to send or save the file.', ok: 'Share' }); if (go !== 'ok') return 'cancel'; try{ await navigator.share(pay); return 'shared'; }catch(e2){ if (e2 && e2.name === 'AbortError') return 'cancel'; throw e2; } } } }catch(e){ try{ mpSwallow(e, 'pdf share'); }catch(_){} }
  const a = document.createElement('a'), u = URL.createObjectURL(file); a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); try{ setTimeout(function(){ try{ URL.revokeObjectURL(u); }catch(_){} }, 60000); }catch(_){} return 'saved'; }
/* r136 (ق١٢-٢١-١٧ · قرار المالك ٢١ ديسمبر) · r137 (ق١٢-٢١-٢١: ونص مكان واحد ورابط صفحة منتقٍ وعنوان — تقرير لوحته هو يبقى له، «لا ضرر»): الموقوف لا يُخرج بطاقة ولا نصًّا من التطبيق — قائمته أو قائمة غيره — ولا يرسل بلاغًا (القاعدة ترفضه أصلًا): يُقال عند الباب بورقة الإيقاف (showToast يحوّل ما يبدأ بـ«Your account is suspended» إلى الورقة) */
function mpSuspSendGate(){ if (!currentUser || currentUserSuspended !== true) return false; showToast('Your account is suspended — sending is turned off'); return true; }
function mpSuspReportGate(){ if (!currentUser || currentUserSuspended !== true) return false; showToast('Your account is suspended — a report can’t be sent while it is.'); return true; }
function mpSuspSheet(){ try{ if (typeof __sheetResolve !== 'undefined' && __sheetResolve) return false; return mpSheet({ title: MP_SUSP_TITLE, text: MP_SUSP_TXT, ok: 'OK', noCancel: true }) || true; }catch(_){ return false; } }
/* المراجعة المستقلة (١ · ٩): الورقة مرة بعد الدخول «تُحسب» حين يجيب عنها المستخدم لا حين تُفتح — ورقة تنتظر جوابًا تؤجّلها، وورقة أخرى تفتح فوقها (إنذار المحتوى عند الدخول يحسمها بـnull) لا تستهلكها: تُعاد بعد جواب تلك (92-init) */
function mpSuspNoticeOnce(){ if (!currentUser || currentUserSuspended !== true) return false; const gen = mpSessionGen; if (mpSuspShownGen === gen || mpSuspOpening === gen) return false; const p = mpSuspSheet(); if (!p) return false; mpSuspOpening = gen; Promise.resolve(p).then(function(v){ if (mpSuspOpening === gen) mpSuspOpening = -1; if (v !== null && v !== undefined && v !== true) mpSuspShownGen = gen; }, function(){ if (mpSuspOpening === gen) mpSuspOpening = -1; }); return true; }
function mpSuspToast(msg){ return currentUserSuspended === true && /^Your account is suspended/.test(String(msg || '')) && !!mpSuspSheet(); }
const MP_NOT_SAVED_TXT = 'Save again when you’re back online, or the change may be lost.';
const mpUnsaved = { places: false, trips: false, addresses: false }; const mpSaveStreak = { places: 0, trips: 0, addresses: 0 };
function mpUnsavedSet(k, on){ mpUnsaved[k] = !!on; window.__mpUnsaved = !!(mpUnsaved.places || mpUnsaved.trips || mpUnsaved.addresses); mpUnsavedPaint(); /* r134 */ }
function mpSaveOk(k){ mpSaveStreak[k] = 0; mpUnsavedSet(k, false); }
/* r134 (م-٢ — قياس المالك: بعد «Keep» في حقل Picks ببطاقة مكان لم يرَ علامة): الوسم الصغير في سطر السياق أعلى القائمة يغيب عن العين حين يكون المكان المعدَّل أسفلها — شريط يبقى ظاهرًا مع التمرير ما دام على الشاشة ما لم يُحفظ */
function mpUnsavedBar(k){ return (mpUnsaved[k] && currentUserSuspended !== true) ? '<div class="warnline unsv-bar" id="mpUnsavedBar">Not saved yet — save it again.</div>' : ''; } /* المراجعة المستقلة (٣ · ٨): في رأس الأماكن الثابت لا في القائمة (القائمة تمرّ تحت الرأس) · والموقوف لا يُقال له «احفظ من جديد» — سطر الإيقاف يكفيه */
function mpUnsavedPaint(){ try{ const h = document.getElementById('plUnsavedHost'); if (h) h.innerHTML = mpUnsavedBar('places'); }catch(_){} }
function mpUnsavedTag(k){ return mpUnsaved[k] ? ' · <span class="unsaved" title="This change is not saved yet — save again or discard it">Unsaved</span>' : ''; }
async function mpSaveFailed(k, e, retry, discard){ /* يعيد 'retry' | 'discard' | 'keep' */
  mpSwallow(e, 'save-' + k); mpSaveStreak[k]++; const canRetry = mpSaveStreak[k] < 2;
  const v = await mpSheet({ title: 'Not saved', text: MP_NOT_SAVED_TXT, ok: canRetry ? 'Retry' : 'Keep', alt: 'Discard', cancel: 'Keep' }); /* r134 (م-١ · م-٣ · ق١٢-٢١-٠٩): نص واحد يقول ما يفعله المستخدم وما يضيع التعديل، والزر «Keep» / «إبقاء» (كان «Keep on screen» — لا يدل؛ و«Stay» محجوزة للإقامة في الرحلات فلا تحتمل ترجمتين). لا حفظ تلقائي عند عودة الاتصال: يُكتب مع أول حفظ ناجح بعدها */
  if (v === 'alt'){ mpSaveOk(k); try{ await discard(); }catch(e2){ mpSwallow(e2, 'discard-' + k); } return 'discard'; }
  if (v === 'ok' && canRetry){ await retry(); return 'retry'; }
  mpUnsavedSet(k, true); return 'keep';
}
/* ═══ r100-ج (ق١١-٠٣-٠٦): حدود الطول — عدّاد يظهر عند الاقتراب (آخر ١٠٪) ورفض قبل الحفظ بسطر «N / limit characters — shorten to save»؛ لا maxlength (يقتطع اللصق صامتًا) ═══ */
/* r121 (ب-١٠ · ق١٢-٠١-٣٠): ما يُقال للحساب الموقوف عند فتح بابَي الدرج — قبل أن يكتب أو يختار ملفًا */
/* ═══ r121 (ب-١٠ج · ق١٢-٠١-٣٢ — قيس: بعد خروج حساب ودخول آخر في الصفحة نفسها يجد التالي خطة استيراد السابق ويحفظ أماكنها بملاحظاتها، ونص بحثه قائمًا يخفي أماكنه، و١٤٥ من ٢١١ متغيّرًا تبقى): متى خرج حساب كان داخلًا في هذه الصفحة أو حلّ غيره مكانه، الصفحة تُفتح من أولها — ذاكرتها كلها وما رُسم فيها يذهبان دفعة واحدة، ما عُدَّ وما لم يُعدّ. resetSessionState باقية قبلها كما هي (تعمل إن لم تُفتح الصفحة). شاشة «Account deleted» لا تُقطع: الفتح ينتظر إغلاقها، أو أول دخول بعدها. ═══ */
const MP_RELOAD_MS = 300, MP_LEAVE_FLUSH_MS = 1500, MP_LOAD_T0 = Date.now(); let mpReloadDue = false, mpReloadT = null, mpReloadHold = false; /* Hold: الفتح مُمهَل لشاشة نهاية الحذف */
function mpPageReload(){ try{ if (typeof location.replace === 'function') location.replace(location.pathname); /* تنقّل جديد إلى العنوان نفسه لا «إعادة تحميل»: المتصفح لا يعيد ما كُتب في الخانات · وبلا معاملات العنوان: معاملات الوصول (src · ref · by · to) التُقطت في التحميل الأول — بقاؤها كان ينسب تسجيل مَن بعده إلى مُشارِك السابق (المراجعة المستقلة ٤ — قيس) */ else if (typeof location.reload === 'function') location.reload(); }catch(_){} }
function mpLeaveReload(wait){ mpReloadDue = true; try{ sessionStorage.setItem('mp_had_user', '1'); }catch(_){} /* البوابة بعد الفتح ليست «زائرًا رأى البوابة» (r115-ب) */ if (wait){ mpReloadHold = true; return; } mpReloadHold = false; if (mpReloadT) return; mpReloadT = setTimeout(function(){ mpReloadT = null; if (typeof navigator !== 'undefined' && navigator.onLine === false) return; /* بلا شبكة: فتح الصفحة يترك صفحة خطأ المتصفح — يبقى مستحقًّا إلى عودتها (المراجعة المستقلة ٧) */ mpPageReload(); }, MP_RELOAD_MS); /* مهلة قصيرة: رسالة الخروج تُسجَّل قبل أن تذهب الصفحة */ }
function mpReloadWhenOnline(){ if (mpReloadDue && !mpReloadHold) mpLeaveReload(false); } try{ window.addEventListener('online', mpReloadWhenOnline); }catch(_){}
function mpLeaveAfterDelete(){ if (!mpReloadDue || !mpReloadHold) return; try{ if (delCurStep === 3 && document.getElementById('delBackdrop').classList.contains('show')) return; }catch(_){} mpLeaveReload(false); } /* المراجعة المستقلة ٢ (قيس): خروج وصل والحذف جارٍ فتُركت السلسلة — لا شاشة نهاية تُغلق، فالفتح كان ينتظر دخولًا قادمًا */
function mpLeaveFlush(){ try{ return Promise.race([Promise.resolve(mpTrack.flushNow()), new Promise(function(z){ setTimeout(z, MP_LEAVE_FLUSH_MS); })]).catch(function(){}); }catch(_){ return Promise.resolve(); } } /* المراجعة المستقلة ٥ (قيس): عدّ في الطابور لمحتوى غيره يُرسل قبل الخروج — فتح الصفحة يمحو الطابور، وبعد الخروج لا يُرسل */
function mpLeaveNote(m){ try{ sessionStorage.setItem('mp_leave_note', JSON.stringify({ m: String(m), at: Date.now() })); }catch(_){} } /* ما قيل عند الخروج يُقال مرة بعد الفتح («Logged out» · «Your account was deleted») */
let mpLeaveNoteDone = false;
function mpLeaveNoteShow(){ if (mpLeaveNoteDone) return; mpLeaveNoteDone = true; /* مرة في التحميل — عند أول معرفة بحال الدخول */ try{ const j = JSON.parse(sessionStorage.getItem('mp_leave_note') || 'null'); sessionStorage.removeItem('mp_leave_note'); if (j && j.m && MP_LOAD_T0 - j.at < 20000) showToast(String(j.m)); /* عمرها يُحسب إلى بدء هذا التحميل لا إلى لحظة العرض — تحميل بطيء لا يُسقطها (المراجعة المستقلة ٦) */ }catch(_){} }
function mpHadUserBoot(){ try{ const v = sessionStorage.getItem('mp_had_user') === '1'; sessionStorage.removeItem('mp_had_user'); return v; }catch(_){ return false; } } /* تُقرأ مرة وتُمسح: للتحميل الذي يلي الخروج وحده */
const MP_SUSPENDED_REQUEST = 'Your account is suspended — a curator request can’t be sent while it is.';
const MP_SUSPENDED_IMPORT = 'Your account is suspended — an import can’t be saved.';
const MP_SHARE_MAX = 200; /* r121 (ب-٥ · قواعد v3.19 ٧): قائمة أو رحلة تُشارَك بالاسم مع ٢٠٠ على الأكثر — القاعدة ترفض ما زاد، فالرسالة قبل الطلب لا بعد رفضه */
function mpShareFullMsg(kind){ return 'A ' + kind + ' can be shared with up to ' + MP_SHARE_MAX + ' people — remove someone first'; }
const MP_LIMITS = { name: 120, area: 80, note: 2000, pick: 200, picks: 20, report: 200, request: 300, nickname: 24, phone: 40, tripName: 80, stay: 120, tagline: 40, bio: 200, contact: 300, impression: 300, stopName: 120, stopAbout: 500, legNote: 200, sheet: 60, hlTitle: 40, hlBlurb: 120, evAbout: 120, evPickText: 200 };
function mpLenLine(el){ let c = el.nextElementSibling; if (!(c && c.classList && c.classList.contains('lencount'))){ c = document.createElement('div'); c.className = 'lencount'; el.insertAdjacentElement('afterend', c); } return c; }
function mpLenShow(el, limit, atSave, capMode){ const n = String(el.value || '').length; const c = mpLenLine(el); const over = n > limit; const near = n >= Math.ceil(limit * 0.9);
  if (!over && !near){ c.textContent = ''; c.className = 'lencount'; el.classList.remove('overlimit'); return true; }
  c.textContent = n.toLocaleString('en') + ' / ' + limit.toLocaleString('en') + ' characters' + (over ? (capMode ? ' — only the first ' + limit + ' are kept' : ' — shorten to save') : ''); c.className = 'lencount' + (over ? ' over' : ''); el.classList.toggle('overlimit', over);
  if (over && atSave){ const ae = document.activeElement; if (!(ae && ae.classList && ae.classList.contains('overlimit'))){ try{ el.focus(); el.scrollIntoView({ block: 'center' }); }catch(_){} } } return !over; } /* capMode: خانة تُحفظ تلقائيًا بسقف صلب — الرسالة تصدق؛ التركيز على أول خانة متجاوزة فقط */
function mpLenWatch(id, limit){ const el = document.getElementById(id); if (!el) return; if (el.__lenLimit !== limit){ el.__lenLimit = limit; el.addEventListener('input', function(){ mpLenShow(el, limit, false); }); } mpLenShow(el, limit, false); }
function mpLenOk(id, limit){ const el = document.getElementById(id); return el ? mpLenShow(el, limit, true) : true; } /* عند الحفظ: false = تجاوز، والسطر ظاهر والخانة مميّزة */
function mpLinesShow(el, maxLines, maxPerLine, atSave){ const lines = String(el.value || '').split('\n'); const c = mpLenLine(el); const long = lines.findIndex(function(l){ return l.length > maxPerLine; }); const nLines = lines.filter(function(l){ return l.trim(); }).length; let msg = '';
  if (nLines > maxLines) msg = nLines + ' / ' + maxLines + ' lines — shorten to save'; else if (long >= 0) msg = 'Line ' + (long + 1) + ' is ' + lines[long].length + ' characters — max ' + maxPerLine;
  c.textContent = msg; c.className = 'lencount' + (msg ? ' over' : ''); el.classList.toggle('overlimit', !!msg);
  if (msg && atSave){ const ae = document.activeElement; if (!(ae && ae.classList && ae.classList.contains('overlimit'))){ try{ el.focus(); el.scrollIntoView({ block: 'center' }); }catch(_){} } } return !msg; }
function mpLinesWatch(id, maxLines, maxPerLine){ const el = document.getElementById(id); if (!el) return; if (el.__linesLimit !== maxLines){ el.__linesLimit = maxLines; el.addEventListener('input', function(){ mpLinesShow(el, maxLines, maxPerLine, false); }); } mpLinesShow(el, maxLines, maxPerLine, false); }
function mpLinesOk(id, maxLines, maxPerLine){ const el = document.getElementById(id); return el ? mpLinesShow(el, maxLines, maxPerLine, true) : true; }
function mpStripTags(s){ return String(s || '').replace(/<[^>]*>/g, ''); } /* الأسماء نص لا وسوم */
/* ═══ r100-ب (ق١١-٠٣-٠٥): حارس الانشغال بالمفتاح — النقرة الثانية أثناء الحفظ تُتجاهل، والزر المعني يتعطّل ويقول «Saving…» إن طال؛ لا قفل عام ═══ */
const mpBusy = {}; window.__mpBusy = mpBusy;
async function mpBusyRun(key, fn, btn){ /* يعيد 'busy' إن كان المفتاح مشغولًا، وإلا نتيجة fn — المفتاح يُحرَّر في finally مهما حدث */
  if (mpBusy[key]) return 'busy';
  mpBusy[key] = Date.now();
  const els = btn ? (typeof btn === 'string' ? [].slice.call(document.querySelectorAll(btn)) : [btn]) : []; const lang0 = (typeof helpLang !== 'undefined') ? helpLang : 'en'; const labels = els.map(function(e){ e.disabled = true; return [].slice.call(e.childNodes); }); /* r123 (المراجعة المستقلة ٣): عُقد الزر نفسها تُحفظ وتعود — كان innerHTML يعيد نصًّا مترجمًا في عقدة جديدة لا يعرفها المترجم، فيبقى عربيًّا بعد العودة إلى الإنجليزية */
  const slow = setTimeout(function(){ if (els[0] && mpBusy[key]) els[0].textContent = 'Saving…'; }, 400);
  try{ return await fn(); }
  finally{ clearTimeout(slow); delete mpBusy[key]; els.forEach(function(e, i){ e.textContent = ''; labels[i].forEach(function(n){ e.appendChild(n); }); e.disabled = false; }); if (els.length && typeof helpLang !== 'undefined' && helpLang !== lang0 && typeof mpLangApply === 'function'){ try{ mpLangApply(); }catch(_){} } /* اللغة تبدّلت أثناء الحفظ: العقد العائدة تتبعها */ }
}
/* ═══ r100-د (ق١١-٠٣-٠٧): رسالة مفهومة بدل الرمز الخام · قراءة تفشل = toast + أثر + ما على الشاشة يبقى ═══ */
const MP_QUOTA_MSG = 'MyPickz is busy today — back at 11:00 Riyadh'; /* Spark: الحصة تعود منتصف الليل بتوقيت المحيط الهادئ = ١١:٠٠ الرياض شتاءً و١٠:٠٠ صيفًا (PDT) */
function mpQuotaMsg(){ let pdt = false; try{ pdt = /PDT/.test(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', timeZoneName: 'short' }).format(new Date())); }catch(_){} return pdt ? MP_QUOTA_MSG.replace('11:00', '10:00') : MP_QUOTA_MSG; }
function mpErrText(e){ const c = String((e && e.code) || '').replace(/^firestore\//, '').replace(/^auth\//, ''); const m = String((e && e.message) || '');
  if (c === 'unavailable' || c === 'network-request-failed' || /offline|network/i.test(m)) return 'check your connection';
  if (c === 'permission-denied' || c === 'unauthenticated') return "you don't have access";
  if (c === 'resource-exhausted') return mpQuotaMsg();
  if (c === 'deadline-exceeded' || c === 'aborted' || c === 'cancelled') return 'it took too long — try again';
  if (c === 'not-found') return 'it no longer exists';
  if (c === 'failed-precondition') return 'the app needs a refresh — reload the page';
  if (c === 'too-many-requests') return 'too many attempts — wait a few minutes';
  if (c === 'invalid-argument') return 'it is too large to save';
  if (c === 'already-exists') return 'it already exists';
  if (c === 'wrong-password' || c === 'invalid-credential' || c === 'user-not-found' || c === 'invalid-login-credentials') return 'the email or password is wrong';
  if (c === 'email-already-in-use') return 'this email already has an account';
  if (c === 'weak-password') return 'the password is too short';
  if (c === 'invalid-email') return 'the email looks wrong';
  return 'try again'; }
let __mpLastToast = { t: '', at: 0 };
function mpErrToast(prefix, e){ const t = mpErrText(e); const msg = (t.indexOf('MyPickz is busy today') === 0) ? prefix + ' · ' + t : prefix + ' — ' + t; const now = Date.now(); if (__mpLastToast.t === msg && now - __mpLastToast.at < 1500) return; __mpLastToast = { t: msg, at: now }; showToast(msg); } /* الحصة تبقى مع فعلها (المستخدم يعرف ما لم يتم) · الرسالة نفسها لا تتكرر خلال ١٫٥ ث (تحميل مزدوج) */
function mpReadFailed(e, ctx, what){ mpSwallow(e, ctx); mpErrToast('Could not load ' + what, e); } /* القراءة الفاشلة: أثر + رسالة؛ المستدعي يُبقي ما على الشاشة */
function mpSwallow(e, ctx){ // ر٦٤: بديل الابتلاع الصامت — يعدّ بعدّاد الأخطاء القائم (Other) ويطبع بوضع التصحيح
  try{ if (typeof mpTrack !== 'undefined' && mpTrack.trapError) mpTrack.trapError('Other'); }catch(_){}
  try{ console.warn('[MyPickz][swallowed]', ctx || '', (e && e.code) || (e && e.message) || e); }catch(_){}
  try{ if (typeof logTiming === 'function') logTiming('[SWALLOWED] ' + (ctx || '') + ': ' + ((e && (e.code || e.message)) || String(e)).slice(0, 160)); }catch(_){} /* د-٤ */
  try{ mpDevErr(/read|load|get|fetch|status|version|hydrate|browse|open/i.test(String(ctx || '')) ? 'ReadFailed' : 'Other', (e && (e.code || e.message)) || String(e), ctx, (typeof mpDevHold === 'number' && mpDevHold > 0) || /^(fault|contact) /.test(String(ctx || ''))); }catch(_){} /* r121 (ب-١٤): خطأ التُقط ولم يُعرض — يدخل سجل الجهاز بموضعه ورمزه */
}
async function toggleTripSelfBookmark(tripId, want){
  if (!currentUser){ openAuthModal(); return; }
  if (currentUserSuspended){ showToast("Your account is suspended — you can't save changes"); return; }
  const map = (userListData.tripSelfBookmarks = userListData.tripSelfBookmarks || {});
  const was = !!map[tripId];
  if (!mpTapAgrees(want, was)){ renderTripsBody(); return; } /* r119 */
  if (was) delete map[tripId]; else map[tripId] = true;
  renderTripsBody();
  try{ await mpData.tripSaves.setSelf(currentUser.uid, tripId, !was); if (!was) mpData.users.flag(currentUser.uid, 'hasBookmarked').catch(()=>{}); /* r155: علامة «أضاف للمفضلة مرة» تشمل الرحلة · حدث bookmark_add أُوقف */ }
  catch(e){ mpSwallow(e, 'bookmark-trip'); if (was) map[tripId] = true; else delete map[tripId]; renderTripsBody(); mpErrToast('Could not update bookmark', e); return; } /* r100-هـ */
  if (was) showUndoToast('Removed from your bookmarks', function(){ toggleTripSelfBookmark(tripId); });
}
function exportOwnTripRow(id){ currentTripId = id; viewingSharedTrip = false; openTripDetail(id).then(function(){ exportTripText(); }).catch(function(){ exportTripText(); }); }
// ر٦١ · التصدير على العام: نسبة المصدر باسم صاحبه ثم توقيع التطبيق — المركّب الموقَّع نفسه
async function cmShareOthersList(ownerUid, cityId){ /* r122 (ق١٢-٠١-٤٤ ب · ق١٢-٠١-٤٥): 📤 على قائمة غيري العامة من طبقة الشخص ومن Shared with me — البطاقة والرابط. المعاينة تُبنى من ذاكرة السوق، وهاتان الشاشتان لا تملآنها: تُقرأ القائمة مرة وتوضع فيها، ثم تمرّ المعاينة بقراءة التحقق نفسها. غير العام لا يوضع (لا 📤 عليه أصلًا) */
  const id = ownerUid + '_' + cityId;
  try{ const d = await mpData.cityLists.get(ownerUid, cityId); if (d && d.public === true) cmCache.lists[id] = Object.assign({}, cmCache.lists[id] || {}, d, { ownerId: ownerUid, cityId: cityId }); }catch(e){ if (!(e && e.code === 'permission-denied')) mpSwallow(e, 'share list read'); }
  openExportPreview('olist', id);
}
async function toggleTripSave(tripId, want){
  if (!currentUser){ openAuthModal(); return; }
  const on = !tripSaveMap()[tripId];
  if (!mpTapAgrees(want, !on)){ if (currentTab === 'Community') renderCommunityModal(); if (currentTab === 'Trips') renderTripsBody(); return; } /* r119 */
  if (on && currentUserSuspended){ showToast('Your account is suspended — you can\'t save changes'); return; } /* الدفعة ٢ (ص-٧): الموقوف يسحب ولا يضيف */
  if (on){
    tripSaveMap()[tripId] = { tripId: tripId };
    if (userListData){ userListData.tripSaveIds = userListData.tripSaveIds || {}; userListData.tripSaveIds[tripId] = true; }
    /* r155: العلامة تشمل الرحلة — تكتب بعد ثبوت الكتابة (أسفل، المراجعة المستقلة ٥) · حدث trip_save أُوقف */
  } else { delete tripSaveMap()[tripId]; if (userListData && userListData.tripSaveIds) delete userListData.tripSaveIds[tripId]; }
  if (currentTab === 'Community') renderCommunityModal();
  if (currentTab === 'Trips') renderTripsBody();
  try{
    const __me = currentUser.uid; const __st = await mpData.tripSaves.toggle(__me, tripId, on); /* المعرف يلتقط قبل الانتظار — خروج أثناء الكتابة لا يرمي */
    if (on) mpData.users.flag(__me, 'hasBookmarked').catch(()=>{});
    if (__st === 'counted'){ const __o = mpTripOwnerOf(tripId); if (__o && __o !== __me){ mpTrack.hit('trip_bm'); mpTrack.statsCurator(__o, 'bm_trip'); } } /* r155 (ق١٢-٣١-٢٢): نقطة واحدة للتطبيق ولصاحب الرحلة، وكل إضافة تُعدّ */
    logTiming('SAVE trip ' + tripId + ' on=' + on + ' → OK (' + __st + ')'); // ر٦٩ن
  }catch(e){
    mpSwallow(e, 'trip-save'); logTiming('SAVE trip ' + tripId + ' on=' + on + ' → ERROR ' + ((e && (e.code + ' ' + (e.message || ''))) || e)); // ر٦٩ن · r100-هـ
    if (on) delete tripSaveMap()[tripId]; else tripSaveMap()[tripId] = { tripId: tripId };
    if (userListData){ userListData.tripSaveIds = userListData.tripSaveIds || {}; if (on) delete userListData.tripSaveIds[tripId]; else userListData.tripSaveIds[tripId] = true; } /* المرآة المحلية ترتدّ مع الصف */
    if (typeof viewingUserUid !== 'undefined' && viewingUserUid) renderCommunityModal();
    if (currentTab === 'Trips') renderTripsBody();
    mpErrToast('Could not update bookmark', e); return;
  }
  if (currentTab === 'Community') renderCommunityModal(); // العدّاد من الخادم بعد الكتابة
  if (!on){ if (currentUserSuspended) showToast('Removed — can\'t be added back while suspended'); else showUndoToast('Removed from your bookmarked trips', function(){ toggleTripSave(tripId); }); }
}

