// ===== إلزامية الاسم المستعار ١٠٠٪ (أ-٢ الدفعة ٢) =====
// المصدر الوحيد للفحص: يُستدعى من onAuthStateChanged بعد تحميل userLists — يغطي تسجيل الدخول واستعادة الجلسة (تحديث الصفحة)
// معًا، فيسدّ ثغرة "سجّل ← حدّث الصفحة ← دخل بلا اسم". لا يعمل عند فشل الشبكة (يعود تلقائيًا بالتحميل التالي).
async function enforceNickname(){
  if (!currentUser) return;
  if (signUpInProgress){ logTiming('[NICK] skip: signUpInProgress'); return; }      // التسجيل يحجز الاسم بنفسه — لا نافذة زائفة أثناء ذلك
  if (userListLoadFailed){ logTiming('[NICK] skip: userLists read failed'); return; }
  if (!mpAccountReady()){ logTiming('[NICK] skip: account not loaded for this user'); return; } /* r120: معالج دخول سبقه حدث أحدث لا يسأل الداخل الآن عن اسم لم يُقرأ حسابه بعد */    // تعذّر التحقق شبكيًا — لا نحبس المستخدم بخطأ مؤقت
  if (userListData.nickname){ logTiming('[NICK] ok: nickname="' + userListData.nickname + '"'); updateUserUI(); if (!signUpInProgress) runOnboardingIfNeeded(); return; } // خ١: الشارة بعد الاسم · خ١-ب: النبذة والوجهة مرة واحدة
  if (nicknameFlowActive){ logTiming('[NICK] skip: flow already active'); return; }
  logTiming('[NICK] ⚠️ no nickname on server → prompting');
  nicknameFlowActive = true;
  try{
    showToast('Welcome — please choose a username to continue');
    let ok = false;
    while (!ok && currentUser){
      ok = await chooseNickname();
    }
  } finally { nicknameFlowActive = false; updateUserUI(); } // خ١: الشارة بعد اختيار الاسم
}

/* r122 (ق١٢-٠١-٧٣): المفتاح الدائم للدخول باسم المستخدم — settings/app.usernameSignIn === true. غيابه أو أي قيمة أخرى = مطفأ. يصل من المستمع القائم على settings/app (92-init) فيتبع تغييره والنافذة مفتوحة */
let mpNameSignIn = false;
let mpNameSignInKnown = false; /* المراجعة المستقلة (٨): «لم يصل حال المفتاح بعد» غير «مطفأ» — قبل أول لقطة من settings/app (قد تتأخر عند بدء بطيء) لا يُرفض الاسم محليًّا؛ يُسأل العامل، وهو المرجع */
let mpSignInBusy = false; /* المراجعة المستقلة (٧): طلب دخول في الطريق — ضغطة ثانية لا ترسل ثانيًا (كل محاولة خاطئة تُحسب على الاسم) */
function mpNameSignInSet(snap){ let on = false; try{ on = !!(snap && snap.exists && (snap.data() || {}).usernameSignIn === true); }catch(_){ on = false; } mpNameSignInKnown = true; if (on === mpNameSignIn) return; mpNameSignIn = on; mpAuthFieldPaint(); try{ adminNameSignInPaint(); }catch(_){} }
/* وضوح الوسيلة من الحقل نفسه (ق١٢-٠١-٧١ — لا ذكر في Help): «Email or username» والمفتاح مشغَّل في وضع الدخول · «Email» وهو مطفأ، وفي التسجيل دائمًا */
function mpAuthFieldPaint(){ try{ const el = document.getElementById('authEmail'), nk = document.getElementById('authNickname'); if (!el) return; const both = mpNameSignIn && !!nk && nk.style.display === 'none'; el.placeholder = both ? 'Email or username' : 'Email'; el.type = both ? 'text' : 'email'; el.setAttribute('inputmode', both ? 'text' : 'email'); }catch(_){} }
async function doSignIn(){
  if (mpSignInBusy) return;
  try{ authContactClose(); }catch(_){} /* r121 (ب-١٨ · المراجعة المستقلة ١٣): محاولة جديدة — رسالة التواصل تُبنى من جديد بخطئها لا بخطأ قبلها */
  const email = document.getElementById('authEmail').value.trim();
  const pass = document.getElementById('authPassword').value;
  const errEl = document.getElementById('authError');
  errEl.textContent = '';
  if (!email || !pass){
    errEl.textContent = mpNameSignIn ? 'Enter your email or username, and your password' : 'Enter email and password';
    return;
  }
  const byName = email.indexOf('@') < 0; /* r122: ما فيه @ بريد (المسار القائم) · وما ليس فيه اسم مستخدم (الاسم لا يقبل @) */
  if (byName && mpNameSignInKnown && !mpNameSignIn){ errEl.textContent = 'Username sign-in is unavailable right now. Use your email.'; return; } /* ق١٢-٠١-٧٣: مطفأ وكُتب اسم — بلا أي نداء */
  const btn = document.getElementById('authLoginBtn'); mpSignInBusy = true; if (btn) btn.disabled = true;
  try{
    if (byName) await mpData.auth.signInByName(email, pass); else await mpData.auth.signIn(email, pass);
    // فحص الاسم المستعار لم يعد هنا — صار موحَّدًا في onAuthStateChanged (يغطي الدخول واستعادة الجلسة معًا، أ-٢ الدفعة ٢)
    closeAuthModal(true);
    showToast('Welcome ✓');
  }catch(e){
    mpSwallow(e, 'sign-in'); /* r100-هـ */
    errEl.textContent = authErrorMessage(e);
  } finally { mpSignInBusy = false; if (btn) btn.disabled = false; }
}
function authErrorMessage(e){
  const code = e && e.code || '';
  if (code === 'name/credentials') return 'Incorrect username or password'; /* r122: ردود عامل الدخول بالاسم — رسالة واحدة لكل فشل في البيانات (اسم غير موجود · محجوز · كلمة مرور خاطئة) */
  if (code === 'name/locked') return 'Too many attempts for this username. Use your email, or try again tomorrow.'; /* ق١٢-٠١-٨٠ */
  if (code === 'name/rate') return 'Too many attempts — wait a bit and try again';
  if (code === 'name/unavailable') return 'Username sign-in is unavailable right now. Use your email.';
  if (code.includes('email-already-in-use')) return 'This email is already registered — try logging in';
  if (code.includes('invalid-email')) return 'Invalid email format';
  if (code.includes('wrong-password') || code.includes('user-not-found') || code.includes('invalid-credential')) return 'Incorrect email or password';
  if (code.includes('weak-password')) return 'Weak password — 8+ characters required'; /* r121 (ب-٧): كانت «6+» والتطبيق يشترط ٨ */
  if (code.includes('too-many-requests')) return 'Too many attempts — wait a bit and try again';
  return 'Something went wrong, try again';
}

/* r121 (ب-٧): تغيير كلمة المرور من داخل التطبيق — تأكيد الهوية بكلمة السر الحالية ثم التحديث؛ الجلسة تبقى، ولا شيء يُكتب في المخزن */
let pwBusy = false;
function pwClear(){ /* المراجعة المستقلة (١): ما كُتب لا يبقى في الصفحة — عند الفتح والإغلاق والخروج وتبدّل الحساب */ ['pwCurrent', 'pwNew', 'pwConfirm'].forEach(function(id){ const el = document.getElementById(id); if (el){ el.value = ''; el.type = 'password'; } }); const e = document.getElementById('pwError'); if (e) e.textContent = ''; }
function pwForget(){ pwClear(); try{ document.getElementById('pwBackdrop').classList.remove('show'); }catch(_){} } /* خروج أو حساب آخر: النافذة لا تبقى مفتوحة لمن دخل بعده */
function openChangePassword(){ pwClear(); openModalById('pwBackdrop'); }
function pwClose(all){ if (pwBusy) return; pwClear(); if (all) mpCloseAll('pwBackdrop'); else closeModalById('pwBackdrop'); }
function pwErrorMessage(e){ const code = String((e && e.code) || '');
  if (/wrong-password|invalid-credential|invalid-login-credentials/.test(code)) return 'Current password is incorrect';
  if (/weak-password|password-does-not-meet-requirements/.test(code)) return 'Weak password — 8+ characters required';
  if (code.includes('too-many-requests')) return 'Too many attempts — wait a bit and try again';
  if (code.includes('requires-recent-login')) return 'Sign out and in again, then change your password';
  if (code.includes('network-request-failed')) return 'No connection — try again';
  if (code.includes('user-disabled')) return 'This account is disabled';
  mpSwallow(e, 'change password'); return 'Could not change the password — try again'; }
async function doChangePassword(){
  if (pwBusy || !currentUser) return; const who = currentUser.uid;
  const cur = document.getElementById('pwCurrent').value, nw = document.getElementById('pwNew').value, cf = document.getElementById('pwConfirm').value;
  const errEl = document.getElementById('pwError'), btn = document.getElementById('pwSave'); errEl.textContent = '';
  if (!cur){ errEl.textContent = 'Enter your current password'; return; }
  if (nw.length < 8){ errEl.textContent = 'The new password needs at least 8 characters'; return; }
  if (nw !== cf){ errEl.textContent = 'The two new passwords do not match'; return; }
  if (nw === cur){ errEl.textContent = 'The new password is the same as the current one'; return; }
  pwBusy = true; btn.disabled = true; btn.textContent = 'Saving…'; let done = false;
  try{ await mpData.auth.reauthWithPassword(cur); if (!currentUser || currentUser.uid !== who) return; /* الحساب تبدّل أثناء التأكيد: لا تحديث */ await mpData.auth.updatePassword(nw); done = true; }
  catch(e){ errEl.textContent = pwErrorMessage(e); }
  finally{ pwBusy = false; btn.disabled = false; btn.textContent = 'Save new password'; }
  if (done){ pwClear(); closeModalById('pwBackdrop'); showToast('Password changed ✓'); } /* المراجعة المستقلة (٧): ما بعد النجاح خارج try — خطأ في الإغلاق لا يُعرض «لم تتغيّر» وقد تغيّرت */
}

async function doForgotPassword(){
  try{ authContactClose(); }catch(_){}
  const email = document.getElementById('authEmail').value.trim();
  const errEl = document.getElementById('authError');
  if (!email || email.indexOf('@') < 0){ /* r122: اسم مستخدم في الحقل ليس بريدًا — الاستعادة بالبريد وحده */
    errEl.className = 'errline'; /* r75c: الحالة صنفًا لا لونًا مضمَّنًا — تُقرأ على الليلي */
    errEl.textContent = 'Enter your email in the field above, then tap "Forgot password?"';
    return;
  }
  errEl.className = 'errline ok';
  errEl.textContent = 'Sending...';
  try{
    await mpData.auth.sendReset(email);
    errEl.className = 'errline ok';
    errEl.textContent = 'Reset link sent to your email ✓ Check your inbox (and spam)';
  }catch(e){
    mpSwallow(e, 'reset'); /* r100-هـ */
    errEl.className = 'errline';
    if ((e.code||'').includes('invalid-email')) errEl.textContent = 'Invalid email format';
    else errEl.textContent = 'Could not send — make sure the email is correct and try again';
  }
}
function doSignOut(){
  Promise.resolve().then(function(){ return mpLeaveFlush(); /* r121 (ب-١٠ج): العدّ المنتظِر يُرسل قبل الخروج */ }).then(function(){ return mpData.auth.signOut(); }).then(function(){ showToast('Logged out'); mpLeaveNote('Logged out'); /* r121 (ب-١٠ج): الصفحة تُفتح من أولها — الرسالة تُقال بعد الفتح */ }).catch(function(e){ mpSwallow(e, 'sign-out'); mpErrToast('Could not sign out', e); }); /* r100-هـ: رفض الخروج لم يعد بلا معالج — أثر ورسالة */
}



/* r120 (ق١١-٢٥-٠٢): دائرة الحرفين الملوّنة حُذفت من كل الأماكن (كانت موضع صورة لم تُبنَ) — الشريحة اسم وحده؛ المنتقي بإطار زعفراني وعلامة ✧ قبل اسمه، والموقوف بإطاره الأحمر */
// v1.37 — الشارة تعلن الإيقاف (القرار ٢٠٢٦-٠٨-٣١-٠٧): إطار خطر ليلي رفيع ونص الحالة؛ الحرفان باقيان
function refreshSuspendedBadge(){
  const chip = document.getElementById('accountChipBtn'), sus = document.getElementById('accountChipSus');
  if (!chip || !sus) return;
  const on = !!(currentUser && currentUserSuspended);
  chip.classList.toggle('suspended', on);
  sus.style.display = on ? '' : 'none';
  if (typeof mpTopbarFit === 'function') mpTopbarFit(); /* r151 */
}
function mpMeCurator(){ return !!(currentUser && ((typeof curators !== 'undefined' && (curators || []).some(function(c){ return c.uid === currentUser.uid; })) || (userListData && userListData.curatorSelf))); } /* بلا قراءة: من علم الحساب المحمَّل (curatorSelf) أو قائمة المنتقين إن كانت في الذاكرة */
function mpChipCurator(){ const chip = document.getElementById('accountChipBtn'), mk = document.getElementById('accountChipCur'); if (!chip || !mk) return; const on = mpMeCurator(); chip.classList.toggle('curator', on); mk.style.display = on ? '' : 'none'; mpTopbarFit(); }
function mpTopbarFit(){ /* r151 (ق١٢-٢٨-٢٥): الاسم أولا — يقاس اسم المستخدم في شريحته وكلمة «الدليل» ظاهرة؛ إن لم يتسع أُخفيت الكلمة (صنف tb-tight على الشريط) وبقي رمزها، وإن اتسع عادت. يُنادى بعد رسم الشريحة والميدالية، وعند تبديل اللغة، وتغيّر المقاس، وتحميل الخطوط */ const bar = document.getElementById('mpTopbar'), lb = document.getElementById('accountChipLabel'); if (!bar || !lb) return false; bar.classList.remove('tb-tight'); const cut = lb.scrollWidth > lb.clientWidth + 0.5; if (cut) bar.classList.add('tb-tight'); return cut; }
if (typeof window !== 'undefined' && window.addEventListener){ window.addEventListener('resize', function(){ mpTopbarFit(); }); try{ if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ mpTopbarFit(); }); }catch(_){} }
function updateUserUI(){ /* r74b-٣: الكتلة الخفية الموروثة (شاشة الدليل) حُذفت — كانت تحمل أيقونة الزر القديم ولافتته ولافتة الزائر التي اعتمد عليها شرط الخروج المبكر هنا؛ الشارة بالشريط العلوي هي الواجهة الوحيدة للحساب */
  const chipBtn = document.getElementById('accountChipBtn');
  if (currentUser){
    closeGate();
    const gchip = document.getElementById('guestChipBtn'); if (gchip) gchip.style.display = 'none';
    if (chipBtn){
      chipBtn.style.display = '';
      const nick = userListData.nickname || '';
      document.getElementById('accountChipLabel').textContent = nick ? mpUt(nick) : 'Account'; /* r123: اسمي لا يُترجم */
      refreshSuspendedBadge(); mpChipCurator(); /* وفيها mpTopbarFit */
    }
  } else {
    if (chipBtn) chipBtn.style.display = 'none';
    const gchip2 = document.getElementById('guestChipBtn'); if (gchip2) gchip2.style.display = '';
    addrLoaded = false; addrData = {}; addrCities = []; closeChipMenu();
    // الخروج يعيد البوابة ولا يترك بيانات الحساب السابق معروضة (البوابة إلزامية — القرار ٢٠٢٦-٠٨-١٦-٠٨)
    activeTripId = null; activeTripAdded = []; activeTripAddedRefs = [];
    const atb = document.getElementById('activeTripBar'); if (atb) atb.classList.remove('show');
    userTrips = []; sharedTrips = []; tripsLoaded = false; currentTripId = null;
    sharedCityLists = []; myCityListData = null; myCityListLoadedFor = null;
    listBookmarksMap = null; tripSavesMap = null; viewingUserUid = null; plPanel = null; addrPanel = null;
    mpSheetAbort(); /* r100-ب: ورقة معلّقة تُحسم فلا يبقى مفتاح انشغال محجوزًا بعد الخروج */
    if (typeof TB !== 'undefined' && TB){ TB = null; } try{ if (typeof tbSessionClear === 'function'){ tbSessionClear(); tbSessionOffered = false; } }catch(_){} /* r108: الخروج لا يترك نسخة التحرير على الجهاز */ /* r101-ب (المراجعة المستقلة): منشئ مفتوح لا يحفظ بعد الخروج */
    document.querySelectorAll('.modal-backdrop.show').forEach(function(b){ if (b.id !== 'authBackdrop' && !(b.id === 'delBackdrop' && typeof delCurStep !== 'undefined' && delCurStep === 3)) b.classList.remove('show'); }); /* r120: شاشة «Account deleted» تبقى فوق بوابة الدخول */
    openGate();
    if (typeof delCurStep !== 'undefined' && delCurStep === 3 && document.getElementById('delBackdrop').classList.contains('show')) openModalById('delBackdrop'); /* r120 (قيس في المتصفح): البوابة فُتحت بعد شاشة «Account deleted» فغطّتها — آخر ما يُفتح هو الأعلى، فتُرفع الشاشة فوق البوابة */
  }
}

