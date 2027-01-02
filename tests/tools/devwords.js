'use strict';
/* r121 (ب-١٤ · المراجعة المستقلة لمنظومة الأعطال ٢ — قيس: اسم كلماته من كلمات التطبيق كان يمرّ كله): مفردات سجل الجهاز.
   السجل لا يُبقي من سطر فعل إلا ما كتبه المطوِّر نصًّا ثابتًا في موضعه: «قِطَع» النصوص الثابتة داخل نداءات سطور الأفعال (frags)،
   وعناوين الأوراق الثابتة كاملةً (titles). ما بينها (اسم مكان · مدينة · رحلة · مستخدم · معرّف) يُحجب ولو طابق كلمةً من التطبيق.
   الاستعمال:  node tests/tools/devwords.js           → يطبع العدّين
               node tests/tools/devwords.js --write   → يكتبهما في src/66-fault.js بين علاماتهما
   الفحص الثابت يستدعي frags() و titles() ويقارنهما بما في المصدر: نص جديد في سطر فعل أو عنوان ورقة بلا تحديث = أحمر. */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'); const SRC = path.join(ROOT, 'src');
const CALLS = ['logTiming', 'cmLog', 'mpVisLine', 'mpSwallow', 'mpDevNote', 'mpDevClean']; /* ما يدخل السجل سطرًا: سطور الأفعال · مواضع الأخطاء المبتلَعة · ما يُكتب فيه مباشرة */
function argOf(s, i){ /* نص المعاملات من بعد القوس الفاتح إلى قوسه المطابق */ let depth = 1, j = i, q = null; while (j < s.length && depth > 0){ const ch = s[j]; if (q){ if (ch === '\\'){ j += 2; continue; } if (ch === q) q = null; } else { if (ch === "'" || ch === '"' || ch === '`') q = ch; else if (ch === '(') depth++; else if (ch === ')') depth--; } j++; } return s.slice(i, j - 1); }
function unesc(t){ return t.replace(/\\n/g, ' ').replace(/\\u([0-9a-fA-F]{4})/g, function(_, h){ return String.fromCharCode(parseInt(h, 16)); }).replace(/\\(.)/g, '$1'); }
function literals(arg){ const out = []; const re = /'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g; let m; while ((m = re.exec(arg))){ const raw = m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : (m[3] || '')); raw.split(/\$\{[^}]*\}/).forEach(function(x){ out.push(unesc(x)); }); } return out; }
function files(srcDir){ return fs.readdirSync(srcDir || SRC).filter(function(f){ return /\.js$/.test(f); }).sort().map(function(f){ return fs.readFileSync(path.join(srcDir || SRC, f), 'utf8'); }); }
function frags(srcDir){ const set = {};
  files(srcDir).forEach(function(s){ CALLS.forEach(function(name){ const re = new RegExp('(?:^|[^A-Za-z0-9_$.])' + name + '\\(', 'g'); let m; while ((m = re.exec(s))){ let arg = argOf(s, re.lastIndex);
      if (name === 'mpSwallow'){ /* المعامل الأول الخطأ نفسه — موضعه في الثاني */ let d = 0, q = null, k = -1; for (let i = 0; i < arg.length; i++){ const ch = arg[i]; if (q){ if (ch === '\\'){ i++; continue; } if (ch === q) q = null; } else if (ch === "'" || ch === '"' || ch === '`') q = ch; else if (ch === '(' || ch === '[' || ch === '{') d++; else if (ch === ')' || ch === ']' || ch === '}') d--; else if (ch === ',' && d === 0){ k = i; break; } } arg = k >= 0 ? arg.slice(k + 1) : ''; }
      const lits = literals(arg); if (name === 'logTiming' && lits.length && /^BUILD:/.test(lits[0])) continue; /* لافتة البناء لا تدخل السجل */
      lits.forEach(function(t){ const c = t.replace(/\s+/g, ' ').replace(/^[”"]+|[“"]+$/g, '').trim(); /* علامة اقتباس تفتح أو تغلق اسمًا ليست من القطعة — ما بينهما يُحجب قبل المطابقة · القطعة كما كُتبت بعلاماتها («uid=» · «· shared» · «(failed)») — العلامة سياق يثبّت الكلمة في موضعها */ if (/[A-Za-z]/.test(c)) set[c] = 1; }); } }); });
  return Object.keys(set).sort(function(a, b){ return b.length - a.length || (a < b ? -1 : (a > b ? 1 : 0)); }); }
function titles(srcDir, heads){ const set = {}; /* عنوان ورقة كُتب نصًّا واحدًا ثابتًا · heads: أول عنوان رُكِّب بعده شيء ('📍 Far pins · ' + n) — يُقبل إن كان ما بعده عددًا لا غير */
  files(srcDir).forEach(function(s){ const re = /(?:^|[^A-Za-z0-9_$.])(?:dashSet|tkAgentSheet)\(/g; /* r156: أوراق الوكيل تمر بـtkAgentSheet(title, …) — عنوانها الثابت يدخل القائمة */ let m; while ((m = re.exec(s))){ const arg = argOf(s, re.lastIndex); const a = /^\s*'((?:\\.|[^'\\])*)'\s*(,|$|\+)/.exec(arg) || /^\s*"((?:\\.|[^"\\])*)"\s*(,|$|\+)/.exec(arg); if (a && a[1] && (a[2] === '+') === !!heads) set[unesc(a[1])] = 1; } });
  return Object.keys(set).sort(); }
function heads(srcDir){ return titles(srcDir, true); }
module.exports = { frags: frags, titles: titles, heads: heads };
if (require.main === module){ const f = frags(), t = titles(), h = heads(); if (process.argv[2] === '--write'){ const p = path.join(SRC, '66-fault.js'); let s = fs.readFileSync(p, 'utf8'); const rf = /\/\*DEVFRAGS\*\/\[[^\n]*?\]\/\*END\*\//, rt = /\/\*DEVTITLES\*\/\[[^\n]*?\]\/\*END\*\//, rh = /\/\*DEVHEADS\*\/\[[^\n]*?\]\/\*END\*\//; if (!rf.test(s) || !rt.test(s) || !rh.test(s)){ console.error('markers not found in 66-fault.js'); process.exit(2); }
    s = s.replace(rf, function(){ return '/*DEVFRAGS*/' + JSON.stringify(f) + '/*END*/'; }).replace(rt, function(){ return '/*DEVTITLES*/' + JSON.stringify(t) + '/*END*/'; }).replace(rh, function(){ return '/*DEVHEADS*/' + JSON.stringify(h) + '/*END*/'; }); fs.writeFileSync(p, s); console.log('written · ' + f.length + ' fragments · ' + t.length + ' titles · ' + h.length + ' title heads'); } else console.log(f.length + ' fragments · ' + t.length + ' titles · ' + h.length + ' title heads'); }
