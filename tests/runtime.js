// MyPickz — tests/runtime.js
// يشغّل الصفحتين فعليًا بمتصفح حقيقي (Chrome بلا شبكة) ويتأكد أن:
//   ١) السكربت يُنفَّذ بلا أي خطأ غير مُلتقَط (pageerror)
//   ٢) التهيئة تكتمل وتصل للحالة المتوقَّعة بلا Firebase (بانر الفشل الرحيم + نافذة التسجيل)
//   ٣) كل معالج onclick بالـDOM يشير إلى دالة معرَّفة فعلًا على window
//   ٤) الدوال المفتاحية موجودة بالمستوى الأعلى (window)
// يعتمد على puppeteer-core + Chrome مثبَّت بالنظام (GitHub ubuntu-latest يوفّره).
// تشغيل محلي: CHROME_PATH=/path/to/chrome node tests/runtime.js
'use strict';
const path = require('path');
const fs = require('fs');

let puppeteer;
try { puppeteer = require('puppeteer-core'); }
catch (e) { console.log('FAIL  puppeteer-core not installed  →  npm i --no-save puppeteer-core'); process.exit(1); }

const ROOT = path.resolve(__dirname, '..');
/* r146 (ق١٢-٢٤-١٩ · ٢٣): صفحة الإنتاج مخرج بناء مختوم قد يتأخر دفعةً عن المصدر (تنتظر تجربة المالك). تُشغَّل هنا حين يساوي رقمها رقم المصدر — أي لحظة رفعها — وحين تتأخر تُترك: شُغّلت يوم كانت الحالية، وبصمتها يحرسها التدقيق §٢٣-ج */
const __buildOf = f => { try{ return (/\nconst MP_BUILD = '(r[0-9]{1,4}[a-z]?)';/.exec(fs.readFileSync(path.join(ROOT, f), 'utf8')) || [])[1] || ''; }catch(_){ return ''; } };
const __prodLags = fs.existsSync(path.join(ROOT, 'index.html')) && __buildOf('index.html') !== __buildOf('index-debug-test.html');
if (__prodLags) console.log('INFO  index.html is ' + __buildOf('index.html') + ', the source is ' + __buildOf('index-debug-test.html') + ' — sealed production build, not re-run here');
const FILES = ['index.html', 'index-debug-test.html'].filter(f => fs.existsSync(path.join(ROOT, f)) && !(f === 'index.html' && __prodLags)); // ر٧٣-ج (قرار المالك ٨ أكتوبر): الإنتاج القديم أُلغي حتى المرحلة د — يُفحص ما هو موجود
// ر٥٨ (٣ سبتمبر ٢٠٢٦): القائمة انفصلت مشتركًا وخاصًّا بكل ملف — الإنتاج قبل نموذج الأفعال (القرار ٠٩)
// ونسخة الاختبار بعده: loadFavorites تقاعدت بها وحلّت مداخل المفكرة والحفظ والمركّب الموقَّع.
// ر٧٣-أب (١): render وloadCity (شاشة الدليل الموروثة) تقاعدتا بنسخة الاختبار — بقيتا للإنتاج حتى ترقيته.
const KEY_COMMON = [
  'initFirebase', 'openAuthModal', 'closeAuthModal', 'doSignIn', 'doSignUp',
  'enforceNickname', 'syncOwnerMode', 'updateUserUI', 'loadUserList', 'loadUserTrips',
  'saveTrip', 'toggleSuspendUser', 'openUsersModal', 'closeTripPickerModal', 'withAuthRetry', 'trackVisit'
];
const KEY_PER_FILE = {
  'index.html': ['togglePlaceBookmark', 'toggleListBookmark', 'toggleTripSave', 'mpSendText', 'renderPlacesBody', 'openGeoStep', 'openAdminCustomCats', 'openMyStats', 'dashSet', 'dashBack', 'mpCloseAll'], /* r146: صفحة الإنتاج = المصدر نفسه بلا جزء التشخيص — المفاتيح نفسها (كانت قائمة ملف إنتاج قديم) */
  'index-debug-test.html': ['togglePlaceBookmark', 'toggleListBookmark', 'toggleTripSave', 'mpSendText', 'renderPlacesBody', 'openGeoStep', 'openAdminCustomCats', 'openMyStats', 'dashSet', 'dashBack', 'mpCloseAll'] // ب-٢-٢-أ: نافذة الإحصاءات والقشرة الموحَّدة
};

function findChrome(){
  const cands = [
    process.env.CHROME_PATH, process.env.PUPPETEER_EXECUTABLE_PATH,
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/opt/google/chrome/chrome'
  ].filter(Boolean);
  return cands.find(p => fs.existsSync(p));
}

let fails = 0;
const pass = n => console.log('PASS  ' + n);
const fail = (n, w) => { fails++; console.log('FAIL  ' + n + (w ? '  →  ' + w : '')); };

(async () => {
  const chrome = findChrome();
  if (!chrome) { fail('chrome executable', 'set CHROME_PATH'); return finish(); }
  const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
  try {
    for (const f of FILES) {
      const url = 'file://' + path.join(ROOT, f);
      const page = await browser.newPage();
      const pageErrors = [];
      page.on('pageerror', e => pageErrors.push(String(e && e.message || e)));
      // بلا شبكة: أي طلب خارجي يفشل فورًا (يحاكي انقطاع CDN) — التهيئة يجب أن تفشل برحمة لا بانهيار
      await page.setRequestInterception(true);
      page.on('request', r => r.url().startsWith('file:') ? r.continue() : r.abort());
      await page.goto(url, { waitUntil: 'load' });
      // ننتظر اكتمال محاولات تحميل SDK (٣ محاولات × ٨٠٠ مللي) + التهيئة
      await new Promise(r => setTimeout(r, 4500));

      pageErrors.length === 0 ? pass('no uncaught errors ' + f) : fail('no uncaught errors ' + f, pageErrors.slice(0, 3).join(' | '));

      const state = await page.evaluate((keys) => {
        const banner = document.getElementById('debugBanner');
        const auth = document.getElementById('authBackdrop');
        const missing = [];
        document.querySelectorAll('[onclick]').forEach(el => {
          const m = (el.getAttribute('onclick') || '').match(/^\s*([A-Za-z_$][\w$]*)\s*\(/);
          if (m && typeof window[m[1]] !== 'function') missing.push(m[1]);
        });
        const missingKeys = keys.filter(k => typeof window[k] !== 'function');
        return {
          bannerText: banner ? banner.textContent : null,
          bannerShown: banner ? banner.style.display === 'block' : false,
          authShown: auth ? auth.classList.contains('show') : false,
          onclickCount: document.querySelectorAll('[onclick]').length,
          missing: [...new Set(missing)],
          missingKeys
        };
      }, KEY_COMMON.concat(KEY_PER_FILE[f] || []));

      state.bannerShown && /Firebase load\/init failed/.test(state.bannerText || '')
        ? pass('graceful init fallback ' + f)
        : fail('graceful init fallback ' + f, 'banner=' + JSON.stringify(state.bannerText).slice(0, 80));
      state.authShown ? pass('auth gate opened for guest ' + f) : fail('auth gate opened for guest ' + f);
      state.missing.length === 0
        ? pass('all onclick handlers defined (' + state.onclickCount + ') ' + f)
        : fail('all onclick handlers defined ' + f, 'missing: ' + state.missing.join(', '));
      state.missingKeys.length === 0
        ? pass('key functions at top level ' + f)
        : fail('key functions at top level ' + f, 'missing: ' + state.missingKeys.join(', '));
      if (f === 'index-debug-test.html') {
        // r120 (ق١١-٢٥-٠٢): تخطيط حقيقي لا يقيسه jsdom — شريحة الاسم بأطول اسم مسموح (٢٤ حرفًا عريضًا) لا تمسّ كلمة MyPickz ولا تخرج عن العرض، بثلاثة عروض هواتف
        const lay = [];
        for (const vw of [360, 390, 430]) {
          await page.setViewport({ width: vw, height: 700 });
          lay.push(await page.evaluate((vw) => {
            try {
              const u0 = currentUser, d0 = userListData, s0 = currentUserSuspended; const out = [];
              [['WWWWWWWWWWWWWWWWWWWWWWWW', true, false], ['Daleel', true, true], ['Daleel', false, false], ['Abdullah', true, false]].forEach(function(c){
                currentUser = { uid: 'u_layout', email: 'a@b.c' }; userListData = { nickname: c[0], curatorSelf: c[1] }; currentUserSuspended = c[2]; updateUserUI();
                const chip = document.getElementById('accountChipBtn'), r = chip.getBoundingClientRect(), w = document.querySelector('.mp-wordmark').getBoundingClientRect(), l = document.getElementById('accountChipLabel');
                out.push({ gap: Math.round(r.left - w.right), right: Math.round(r.right), sw: document.documentElement.scrollWidth, cut: l.scrollWidth > l.clientWidth, w: Math.round(r.width), cur: chip.classList.contains('curator'), av: !!document.getElementById('accountChipAv'), tight: document.getElementById('mpTopbar').classList.contains('tb-tight'), word: getComputedStyle(document.querySelector('.mp-help-w')).display, fsz: [getComputedStyle(document.querySelector('.mp-wordmark')).fontSize, getComputedStyle(document.querySelector('.mp-help-w')).fontSize, getComputedStyle(l).fontSize].join('/') });
              });
              currentUser = u0; userListData = d0; currentUserSuspended = s0; updateUserUI();
              return { vw: vw, out: out };
            } catch (e) { return { vw: vw, err: String(e && e.message || e) }; }
          }, vw));
        }
        const badLay = lay.filter(x => x.err || x.out.some(o => o.gap < 0 || o.right > x.vw || o.sw > x.vw || o.av) || !x.out[0].cut || !x.out[0].cur || x.out[2].cut || x.out[2].cur || !x.out[0].tight || x.out[0].word !== 'none' || x.out.some(o => (o.cut && !o.tight) || (o.tight && o.word !== 'none') || o.fsz !== '12px/12px/12px') || (x.vw >= 390 && x.out[3].cut)); /* r151: الاسم أولا — اسم مقصوص والكلمة ظاهرة لا يجتمعان؛ MyPickz بحجم الكلمات؛ اسم من ثمانية أحرف مع الميدالية كاملٌ من 390 */
        badLay.length === 0 ? pass('name chip never covers the wordmark or leaves the screen (360 · 390 · 430; longest name is cut, a short one is whole; name first — the Guide word hides before a name is cut) ' + f) : fail('name chip layout ' + f, JSON.stringify(badLay).slice(0, 400));
      }
      if (f === 'index-debug-test.html') {
        // r123 (ق١٢-٠٩-١٠ … ١٨): لغة الواجهة في متصفح حقيقي — ما لا يقيسه فحص الرحلة (لا DOM حقيقي هناك): الاتجاه · المترجم والمراقب · العودة إلى الإنجليزية بلا أثر
        await page.setViewport({ width: 390, height: 844 });
        const lg = await page.evaluate(async () => { try {
          const wait = (ms) => new Promise(r => setTimeout(r, ms));
          const snap = () => { const out = []; document.querySelectorAll('.mp-topbar, .mp-tabbar, [id^="screen"], .modal-backdrop').forEach(function(root){ const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())){ const el = n.parentElement; if (!el || /SCRIPT|STYLE|TEMPLATE/.test(el.tagName)) continue; out.push(n.nodeValue); } root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function(e){ out.push([e.getAttribute('placeholder'), e.getAttribute('title'), e.getAttribute('aria-label')].join('|')); }); }); return out.join('\u0001'); };
          const left = () => { const out = []; document.querySelectorAll('.mp-topbar, .mp-tabbar').forEach(function(root){ const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())){ const el = n.parentElement, t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (!/[A-Za-z]{2}/.test(t) || /[\u0600-\u06FF]/.test(t) || t === 'MyPickz') continue; const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0) || el.closest('[data-noar],[dir="auto"]')) continue; out.push(t); } }); return out; };
          const keep = helpLang; let saved0 = null; try{ saved0 = localStorage.getItem('mp_help_lang'); }catch(_){ }
          mpLangSet('en'); await wait(200); const s0 = snap(); const en0 = { dir: document.documentElement.getAttribute('dir'), lang: document.documentElement.getAttribute('lang'), btn: document.getElementById('mpLangBtn').textContent, obs: mpTrObs === null };
          document.getElementById('mpLangBtn').click(); await wait(300); const tb = document.querySelector('.mp-topbar');
          const ar = { dir: document.documentElement.getAttribute('dir'), lang: document.documentElement.getAttribute('lang'), btn: document.getElementById('mpLangBtn').textContent, hl: helpLang, over: tb.scrollWidth - tb.clientWidth, sw: document.documentElement.scrollWidth, left: left(), tabs: Array.prototype.map.call(document.querySelectorAll('#mpTabbar .mp-tab'), function(t){ return t.textContent.trim(); }).join('|'), firstTabX: Math.round(document.querySelector('#mpTabbar .mp-tab').getBoundingClientRect().left) };
          const d = document.createElement('div'); d.id = '__lg'; d.innerHTML = '<span id="__a">Places</span><span id="__b" dir="auto">Places</span><span id="__c" data-noar>Places</span><input id="__d" placeholder="Search a place"><textarea id="__e">Places</textarea>'; document.body.appendChild(d); await wait(200);
          const a2 = document.getElementById('__a'); const dyn = [a2.textContent, document.getElementById('__b').textContent, document.getElementById('__c').textContent, document.getElementById('__d').getAttribute('placeholder'), document.getElementById('__e').value];
          a2.textContent = 'Trips'; await wait(150); dyn.push(a2.textContent); d.remove();
          document.getElementById('mpLangBtn').click(); await wait(300); const s1 = snap(); const en1 = { dir: document.documentElement.getAttribute('dir'), lang: document.documentElement.getAttribute('lang'), btn: document.getElementById('mpLangBtn').textContent, obs: mpTrObs === null };
          helpLang = keep; try{ if (saved0 == null) localStorage.removeItem('mp_help_lang'); else localStorage.setItem('mp_help_lang', saved0); }catch(_){ } mpLangApply();
          return { en0: en0, ar: ar, dyn: dyn, en1: en1, same: s0 === s1, n: s0.length };
        } catch (e) { return { err: String(e && e.message || e) }; } });
        const lgOk = !lg.err && lg.en0.dir === 'ltr' && lg.en0.lang === 'en' && lg.en0.btn === 'عربي' && lg.en0.obs
          && lg.ar.dir === 'rtl' && lg.ar.lang === 'ar' && lg.ar.btn === 'EN' && lg.ar.hl === 'ar' && lg.ar.over <= 0 && lg.ar.sw <= 390 && lg.ar.left.length === 0 && lg.ar.tabs === 'الأماكن|الرحلات|المنتقون|المجتمع|عناويني' && lg.ar.firstTabX > 195
          && lg.dyn.join('|') === 'الأماكن|Places|Places|ابحث عن مكان|Places|الرحلات'
          && lg.en1.dir === 'ltr' && lg.en1.lang === 'en' && lg.en1.btn === 'عربي' && lg.en1.obs && lg.same && lg.n > 500;
        lgOk ? pass('r123 language: Arabic turns the whole page right-to-left and translates the bars (no English left in them, first tab on the right, no overflow at 390); what is drawn later is translated, user content / data-noar / textarea are not; back to English is identical to before (' + lg.n + ' chars) with no observer left ' + f)
          : fail('r123 language ' + f, JSON.stringify(lg).slice(0, 700));
      }
      await page.close();
    }
  } catch (e) {
    fail('runtime harness', String(e && e.message || e));
  } finally {
    await browser.close();
  }
  finish();
})();

function finish(){
  console.log('\n' + (fails === 0 ? '✅ RUNTIME PASSED' : '❌ RUNTIME FAILED (' + fails + ')'));
  process.exit(fails === 0 ? 0 : 1);
}
