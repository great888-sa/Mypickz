// MyPickz — workers/signin/src/index.js
// الدخول باسم المستخدم (ق١١-٢٦-٢٨ · ق١٢-٠١-٧٣ · ٧٩ · ٨٠ · ق١٢-٠٩-٠١ · ٠٣): نقطة واحدة POST /signin
// الاسم ← معرّف الحساب ← بريده (داخل العامل فقط) ← تحقق كلمة المرور عند Google ← رمز دخول مخصّص.
// البريد لا يخرج في أي ردّ. كلمة المرور لا تُسجَّل ولا تُخزَّن. لا console.log في هذا الملف.
'use strict';

const PROJECT = 'mypickz-6f809';
const DOCS = 'https://firestore.googleapis.com/v1/projects/' + PROJECT + '/databases/(default)/documents';
const IDT = 'https://identitytoolkit.googleapis.com/v1';
const ALLOWED_ORIGINS = ['https://mypickz.app', 'https://test.mypickz.app'];
const MAX_FAILS = 10;            // محاولات فاشلة للاسم
const FAIL_WINDOW_S = 86400;     // خلال ٢٤ ساعة من أول فشل
const FLAG_TTL_MS = 60000;       // المفتاح يُحفظ دقيقة
const UPSTREAM_MS = 8000;        // مهلة كل نداء خارجي
const ALERTS_PER_DAY = 10;       // سقف إنذارات المالك في اليوم
const NAME_RE = /^[\p{L}\p{M}\p{N}_\-][\p{L}\p{M}\p{N}_.'\- ]*$/u; // يقبل ما يقبله التسجيل (قد يبدأ بـ_ أو -) وما يقبله تغيير الاسم

let saToken = null;              // { token, exp } — رمز حساب الخدمة، يُحفظ حتى قرب انتهائه
let flagMemo = null;             // { on, at }

function b64url(bytes){ let s = ''; const u = new Uint8Array(bytes); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function b64urlText(t){ return b64url(new TextEncoder().encode(t)); }
function pemToDer(pem){ const b = pem.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, ''); const bin = atob(b); const out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out.buffer; }
function serviceAccount(env){ const sa = JSON.parse(env.FIREBASE_SIGNIN_SA_KEY || '{}'); if (!sa.client_email || !sa.private_key) throw new Error('service account missing'); return sa; }

async function signJwt(sa, claims){
  const head = b64urlText(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' + b64urlText(JSON.stringify(claims));
  const key = await crypto.subtle.importKey('pkcs8', pemToDer(sa.private_key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(head));
  return head + '.' + b64url(sig);
}

function timed(url, init){ return fetch(url, Object.assign({ signal: AbortSignal.timeout(UPSTREAM_MS) }, init || {})); }

/* رمز وصول حساب الخدمة (قراءة Firestore + قراءة حساب بمعرّفه) */
async function accessToken(env){
  const now = Math.floor(Date.now() / 1000);
  if (saToken && saToken.exp - 60 > now) return saToken.token;
  const sa = serviceAccount(env);
  const jwt = await signJwt(sa, { iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/identitytoolkit', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const res = await timed('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + encodeURIComponent(jwt) });
  if (!res.ok) throw new Error('token ' + res.status);
  const j = await res.json(); if (!j.access_token) throw new Error('token empty');
  saToken = { token: j.access_token, exp: now + (Number(j.expires_in) || 3600) };
  return saToken.token;
}

/* مستند Firestore بصيغة REST، أو null إن لم يوجد */
async function getDoc(env, path){
  const res = await timed(DOCS + '/' + path, { headers: { Authorization: 'Bearer ' + await accessToken(env) } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('firestore ' + res.status);
  return res.json();
}

/* المفتاح الدائم: settings/app.usernameSignIn === true — غيابه أو أي قيمة أخرى = مطفأ */
async function switchOn(env){
  if (flagMemo && Date.now() - flagMemo.at < FLAG_TTL_MS) return flagMemo.on;
  const d = await getDoc(env, 'settings/app');
  const f = d && d.fields && d.fields.usernameSignIn;
  flagMemo = { on: !!(f && f.booleanValue === true), at: Date.now() };
  return flagMemo.on;
}

/* الاسم ← معرّف الحساب. المحجوز (heldAt) كغير الموجود */
async function uidOfName(env, key){
  const d = await getDoc(env, 'nicknames/' + encodeURIComponent(key));
  const f = d && d.fields; if (!f || f.heldAt || !f.uid || !f.uid.stringValue) return null;
  return f.uid.stringValue;
}

/* معرّف الحساب ← بريده (يبقى داخل العامل) */
async function emailOfUid(env, uid){
  const res = await timed(IDT + '/projects/' + PROJECT + '/accounts:lookup', { method: 'POST', headers: { Authorization: 'Bearer ' + await accessToken(env), 'Content-Type': 'application/json' }, body: JSON.stringify({ localId: [uid] }) });
  if (!res.ok) throw new Error('lookup ' + res.status);
  const j = await res.json(); const u = j && j.users && j.users[0];
  return (u && !u.disabled && u.email) ? u.email : null;
}

/* تحقق كلمة المرور عند Google: 'ok' · 'bad' (بيانات خاطئة أو حساب معطَّل) · 'busy' (Google تطلب التمهّل) — غير ذلك خطأ */
async function checkPassword(env, email, password, uid){
  const res = await timed(IDT + '/accounts:signInWithPassword?key=' + encodeURIComponent(env.FIREBASE_WEB_API_KEY), { method: 'POST', headers: { 'Content-Type': 'application/json', Referer: 'https://mypickz.app/' }, body: JSON.stringify({ email: email, password: password, returnSecureToken: false }) });
  if (res.ok){ const j = await res.json(); return j && j.localId === uid ? 'ok' : 'bad'; }
  let msg = ''; try{ msg = String(((await res.json()).error || {}).message || ''); }catch(_){}
  if (/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND|USER_DISABLED)/.test(msg)) return 'bad';
  if (/^TOO_MANY_ATTEMPTS_TRY_LATER/.test(msg)) return 'busy';
  throw new Error('verify ' + res.status);
}

/* عدّاد الفشل للاسم: { n, t0 } يزول بعد ٢٤ ساعة من أول فشل.
   تقريبي بقرار المالك (ق١٢-٠٩-٠٣): مخزن KV «آخر كتابة تغلب» ويتأخر بين المواقع، فطلبات متزامنة قد تتجاوز العشر — لا مخزن ذرّي لمطاردة ذلك */
async function failsOf(env, key){ const v = await env.SIGNIN_KV.get('f:' + key, 'json'); const now = Math.floor(Date.now() / 1000); return (v && v.t0 + FAIL_WINDOW_S > now) ? v : { n: 0, t0: now }; }
async function addFail(env, key){
  try{
    const v = await failsOf(env, key); v.n += 1; const now = Math.floor(Date.now() / 1000);
    // KV يرفض انتهاءً بعد أقل من ٦٠ ثانية: في آخر دقيقة من النافذة يُمدّ الانتهاء دقيقة (والنافذة نفسها تُحسب من t0)
    await env.SIGNIN_KV.put('f:' + key, JSON.stringify(v), { expiration: Math.max(v.t0 + FAIL_WINDOW_S, now + 60) });
    return v.n;
  }catch(_){ return 0; } // تعذّر العدّ لا يغيّر الردّ: المحاولة خاطئة في الحالين
}

/* إنذار للمالك عند قفل اسم — إلى العنوان الموثَّق وحده (كإنذار النبضة والنسخ). بلا بريد المستخدم. فشله لا يمسّ الدخول */
async function alertOwner(env, key){
  try{
    if (!env.EMAIL || !env.ALERT_TO) return;
    const day = new Date().toISOString().slice(0, 10); const k = 'a:' + day;
    const n = (Number(await env.SIGNIN_KV.get(k)) || 0) + 1; if (n > ALERTS_PER_DAY + 1) return;
    await env.SIGNIN_KV.put(k, String(n), { expirationTtl: 172800 });
    const more = n > ALERTS_PER_DAY;
    await env.EMAIL.send({ from: 'alerts@mypickz.app', to: env.ALERT_TO, subject: '[MyPickz] Username sign-in locked — ' + (more ? 'more today' : key), text: more ? 'More usernames were locked today. No further alerts until tomorrow (UTC).' : 'Username "' + key + '" reached ' + MAX_FAILS + ' failed sign-in attempts and is locked for username sign-in for 24 hours from the first failure. Email sign-in is not affected. Time (UTC): ' + new Date().toISOString() });
  }catch(_){}
}

function reply(status, body, origin){ return new Response(JSON.stringify(body), { status: status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } }); }

async function signin(request, env, ctx, origin){
  let body = null; try{ const t = await request.text(); if (t.length <= 2048) body = JSON.parse(t); }catch(_){}
  const name = body && typeof body.u === 'string' ? body.u.trim() : '';
  const pass = body && typeof body.p === 'string' ? body.p : '';
  if (name.length < 3 || name.length > 24 || !NAME_RE.test(name) || name.indexOf('@') >= 0 || pass.length < 1 || pass.length > 128) return reply(401, { error: 'credentials' }, origin);
  const key = name.toLowerCase();

  if (!(await switchOn(env))) return reply(503, { error: 'off' }, origin);

  const ip = request.headers.get('CF-Connecting-IP') || 'none';
  const okName = (await env.RL_NAME.limit({ key: 'n:' + key })).success;
  const okIp = (await env.RL_IP.limit({ key: 'ip:' + ip })).success;
  if (!okName || !okIp) return reply(429, { error: 'rate' }, origin);

  if ((await failsOf(env, key)).n >= MAX_FAILS) return reply(429, { error: 'locked' }, origin);

  const uid = await uidOfName(env, key);
  if (!uid) return reply(401, { error: 'credentials' }, origin);           // اسم غير موجود أو محجوز: لا عدّاد (لا كتابة لكل اسم مخترَع)
  const email = await emailOfUid(env, uid);
  const verdict = email ? await checkPassword(env, email, pass, uid) : 'bad';
  if (verdict === 'busy') return reply(429, { error: 'rate' }, origin);
  if (verdict !== 'ok'){
    const n = await addFail(env, key);
    if (n === MAX_FAILS) ctx.waitUntil(alertOwner(env, key));
    return reply(401, { error: 'credentials' }, origin);
  }

  ctx.waitUntil(env.SIGNIN_KV.delete('f:' + key));                           // دخول ناجح يصفّر العدّاد
  const sa = serviceAccount(env); const now = Math.floor(Date.now() / 1000);
  const token = await signJwt(sa, { iss: sa.client_email, sub: sa.client_email, aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 300, uid: uid });
  return reply(200, { token: token }, origin);
}

export default {
  async fetch(request, env, ctx){
    const origin = request.headers.get('Origin') || '';
    if (ALLOWED_ORIGINS.indexOf(origin) < 0) return new Response('Not found', { status: 404 });
    if (new URL(request.url).pathname !== '/signin') return new Response('Not found', { status: 404 });
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600', 'Vary': 'Origin' } });
    if (request.method !== 'POST') return new Response('Not found', { status: 404 });
    try{ return await signin(request, env, ctx, origin); }
    catch(_){ return reply(502, { error: 'upstream' }, origin); }
  }
};
