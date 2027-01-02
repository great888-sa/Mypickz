/* المحور ١ (ق١١-١٣-٠٥): معالج تبدّل حال الدخول صار دالة باسمها — محطة «الدخول الحقيقي» في الرحلة تشغّله هو نفسه (كان دالة بلا اسم داخل الإقلاع فلم يُمتحن قط؛ عيوب r119 الثلاثة خرجت من هذه اللحظة). لا تغيير في جسمه. */
async function mpAuthChanged(user){
  logTiming('onAuthStateChanged fired (auth state known) · ' + (user ? 'signed-in' : 'guest')); /* غ-١: الحدث يُسجَّل للزائر والمستخدم — الكلمة تميّزهما في السطر الأصفر (ق١٠-١٦-٠٣) */ document.body.classList.remove('auth-pending'); // r72s: الشاشات تظهر بعد معرفة الحالة — البوابة أولًا للزائر
  const __leave = !!currentUser && (!user || user.uid !== currentUser.uid); /* r121 (ب-١٠ج · ق١٢-٠١-٣٢): حساب كان داخلًا في هذه الصفحة خرج، أو حلّ غيره مكانه */ const __delEnd = __leave && !user && ((typeof mpDeleting !== 'undefined' && !!mpDeleting) || (typeof delCurStep !== 'undefined' && delCurStep === 3 && document.getElementById('delBackdrop').classList.contains('show'))); /* حذف الحساب في نهايته — يُقرأ قبل resetSessionState (تُسقط العلم) */
  if (!user || !currentUser || user.uid !== currentUser.uid) resetSessionState();
  if (__leave) try{ localStorage.removeItem('mp_tk_waiting'); sessionStorage.removeItem('mp_tk_resume'); sessionStorage.removeItem('mp_share_in'); }catch(_){} if (__leave) try{ tkImpWipe(); }catch(_){} /* r156 (المراجعة المستقلة الثانية ٣): رد الوكيل المحفوظ يمحى مع خروج الحساب بأي طريق — الخروج · حذف الحساب · حلول حساب آخر */ /* r121 (ب-١٠ج): ما يبقى بعد فتح الصفحة وهو لصاحبه — «أنتظر بريد Google» · استيراد لم يكتمل (المراجعة المستقلة ١ — قيس: كان يُعرض «Resume» لمن دخل بعده فيحفظ أماكن السابق بملاحظاتها) · نص شورك إلى التطبيق ولم يوضع */
  if (__leave) try{ mpDevForget(); }catch(_){} /* r121 (ب-١٤): سجل الجهاز لا يحمل سطور حساب خرج */
  if (__leave || (user && mpReloadDue)) mpLeaveReload(__delEnd); /* الصفحة تُفتح من أولها — وشاشة نهاية الحذف تُمهَل إلى إغلاقها أو أول دخول */
  if (!user) try{ mpTrack.forget(); }catch(_){} /* r121: خروج — مذكّرتا العدّ على الجهاز لا تبقيان */
  if (!user) try{ localStorage.removeItem('mp_dash_p'); localStorage.removeItem('mp_od_p'); }catch(_){} /* r121 (ق١٢-٠١-١٢ ٤ · المراجعة المستقلة ١ — كانت في resetSessionState فتُمسح مع كل فتح للتطبيق): أرقام اللوحتين المحفوظة على الجهاز تخرج عند الخروج وحذف الحساب فقط */
  if (!user) try{ localStorage.removeItem('mp_vp'); }catch(_){} /* r120 (المراجعة المستقلة ٥ — قيس: كانت تُمسح مع كل فتح للتطبيق فيجري الكنس كل مرة): ذاكرة «كُنس هذا الأسبوع» تُمسح عند الخروج وحذف الحساب فقط — فتح التطبيق بموقّع يُبقيها */ // r72n (ملاحظة المالك ٣): لا أثر لحساب سابق قبل تحميل الجديد
  if (!user) try{ localStorage.removeItem('mp_seen'); localStorage.removeItem('mp_vm'); /* r122 (ج٥): ومذكّرة مشاهد الأسبوع — كانت في resetSessionState فتُمسح مع كل فتح للتطبيق، فيُعاد طلب السجل كل مرة ويُرفض */ }catch(_){} /* r122 (المراجعة المستقلة ٤ — مقروء: كانت في resetSessionState فتُمسح مع كل فتح للتطبيق، فلا تمنع طلبًا قط): مذكّرة «ما عُددتُ عليه مشاهدًا» تُمسح عند الخروج وحذف الحساب فقط — وحساب آخر على الجهاز يبدأ مذكّرته هو (المذكّرة باسم صاحبها) */
  const __other = !!user && (!currentUser || currentUser.uid !== user.uid);
  currentUser = user; const __gen = mpSessionGen; if (user) mpHadUser = true; /* r115-ب */ try{ mpCardArrivalCount(); }catch(_){} /* r116-هـ: وصول برمز بطاقة يُعدّ الآن — بعد معرفة من الداخل وقبل أن يُستهلك الوصول */
  updateUserUI(); mpLeaveNoteShow(); /* r121 (ب-١٠ج): رسالة الخروج الذي فتح هذا التحميل */ if (__other) try{ delDialogForget(); }catch(_){} /* r120 (المراجعتان ٢٤ و٢٥ — قيس): نافذة حذف بقيت من حساب سابق لا تُعرض لمن دخل — وحدث دخول للحساب نفسه لا يغلق نافذته هو */
  if (__other || !user) try{ pwForget(); }catch(_){} /* r121 (ب-٧ · المراجعة المستقلة ١): كلمات مرور كُتبت في نافذة تغييرها لا تبقى لمن يدخل بعده، ولا لمن خرج */
  syncOwnerMode(); // وضع المالك يتحدد هنا حصرًا: تطابق uid مع settings/app.ownerUid
  const tasks = [loadUserList(), registerUserRecord(), loadUserTrips(), loadSharedCityLists()]; // v1.40: مفكرات الأماكن تأتي مع userLists (placeBookmarks)
  if (isOwner) tasks.push(linkOwnerUid());
  await Promise.all(tasks);
  if (__gen !== mpSessionGen || (currentUser ? currentUser.uid : null) !== (user ? user.uid : null)) return; /* r120: حدث دخول أحدث تولّى أثناء التحميل (خروج · حساب آخر · أو المستخدم نفسه بعد خروج) — هذا المعالج لا يكمل؛ الأحدث يكمل ويُعلن الجاهزية */
  await syncCitiesFromCityLists(); // ز-١-ج-٢: «مدني» يشمل كل مدينة لي فيها قائمة (مثل قوائم الدليل المهاجَرة بمعرّف المعجم)
  if (user) mpViewerPrune(); /* r120 (ق١١-١٤-٢٤): سجلات مشاهداتي الأقدم من أربعة أسابيع */
  if (user) mpStampHeal(); /* r122 (ج١١): تأريخ قوائمي ورحلاتي القديمة — مرة */
  if (user) mpPlaceMarkTidy(); /* r121 (قواعد v3.19 ٩): مطابقة سجلات تمييز الأماكن بالمفكرة — مرة في الأسبوع */
  logTiming('User data loaded (bookmarks, My List, Trips) — login features ready');
  resolveAuthReady();
  if (user){ try{ await mpSharerInit(); mpArrivalOpen(); }catch(_){} try{ mpShareInOpen(); }catch(_){} } /* r115-د (٥): رمز المشارك جاهز · والرابط يفتح محتواه بعد الدخول */
  try{ if (currentTab === 'Community') renderCommunityModal(); else if (currentTab === 'Curators') renderCuratorsBody(); else if (currentTab === 'Trips') renderTripsBody(); }catch(_){} try{ if (currentTab === 'Addresses') loadAddresses(true); }catch(_){} /* r120: العناوين تُحمَّل بفهرس الحساب الذي وصل */ /* r119: شاشة رُسمت قبل اكتمال تحميل الحساب تُعاد الآن بحاله (التمييز · الحفظ · المتابعة) */
  try{ if (typeof mpWarnCheck === 'function') Promise.resolve(mpWarnCheck()).then(function(){ try{ mpSuspNoticeOnce(); }catch(_){} }, function(){}); }catch(_){} /* r134 (المراجعة المستقلة ١): بعد جواب إنذار المحتوى تُعرض ورقة الإيقاف إن كانت تلك حسمتها */ /* r120 (ق١١-٢٤-١٥ و): إنذار المحتوى — مرة عند الفتح التالي، بلا انتظار */
  if (currentTab === 'Places') renderPlacesBody(); // خ٥/م٢-ج: أول تحميل واستعادة الجلسة والدخول والخروج — الوجهة الجديدة تتحدث مع كل تغيّر حالة
  enforceNickname(); // لا ننتظرها — تعمل فوق المحتوى الظاهر
}
(async function init(){
  await initFirebase();
  logTiming('Firebase SDK loaded + initialized');
  /* هـ-٥ (التحليل الجذري): مكتبة Firestore تغلق قناة الاستماع بعد ٦٠ ثانية بلا أهداف نشطة، وأول طلب بعدها يفتح قناة جديدة — وعلى iOS/Safari قد ينتظر فتحها ~٣٠ ثانية (اتصال ميت صامت). مستمع دائم على settings/app يُبقي هدفًا نشطًا فلا تُغلق القناة ولا تُعاد؛ كلفته قراءة واحدة بالجلسة */
  try{ mpData.settings.watchApp(function(d){ try{ mpNameSignInSet(d); }catch(_){} /* r122: مفتاح الدخول باسم المستخدم يصل من المستمع نفسه — بلا قراءة إضافية */ }, function(e){ if (typeof logTiming === 'function') logTiming('[NET] keep-alive listener error · ' + ((e && e.code) || e)); }); if (typeof logTiming === 'function') logTiming('[NET] keep-alive listener on settings/app'); }catch(e){ if (typeof logTiming === 'function') logTiming('[NET] keep-alive listener not started · ' + (e && e.message)); }
  // الطلبات دي مستقلة عن بعض — نشغلها بالتوازي بدل التتابع، يقلل وقت التحميل بشكل ملموس
  await Promise.all([
    loadOwnerUid(),
    loadCategoryTemplate(),
    tkGuideLoad() /* r120 (ق١١-٢٤-١٥): قوائم السماح والحجب — قراءة واحدة عند الإقلاع */
  ]); /* ر٧٣-أب (١): الدليل الموروث ومحمّلاته أُزيلت — المدن من المعجم بـ«مدني» */
  logTiming('Initial app data loaded (ownerUid, categories)');
  if (auth) {
    mpData.auth.onChange(mpAuthChanged);
  } else {
    resolveAuthReady(); // ما فيش Firebase أصلًا — منعرقلش أي حاجة
  }
  captureShareParam(); // r70q: اختصار iOS
  if (!introSeenLocally()){ helpView = null; openHelpModal(); } // ر٧٠س-٣ (أ-١٢-٢): النبذة عند أول فتح تُفتح فورًا لا بعد اكتمال المصادقة (كانت تتأخر)
  if (!mpHadUser) trackVisit(); // لا ننتظرها، ما نأخر تحميل الصفحة /* r121 (ب-١٠ج · المراجعة المستقلة ٤): تحميل فتحه الخروج ليس زيارة ولا وصولًا جديدًا */
  if (!mpHadUser){ mpTrack.captureSource(); try{ mpArrivalCapture(); }catch(_){} } try{ mpShareInCapture(); }catch(_){} /* r116-ز: بعد قراءة معاملات الوصول — يلتقط المشارَك وينظّف العنوان */ try{ mpTrack.carryLoad(); }catch(_){} /* r115-د (١): ما بقي من عدّ الاستيراد على الجهاز يُرسل الآن */
  logTiming('Main screen ready');
  // نافذة تسجيل مبكرة: تظهر تلقائيًا للزائر غير المسجّل، مع محتوى المدينة ظاهر بالخلفية كسياق تحفيزي
  authReadyPromise.then(() => {
    if (!currentUser) {
      // حارس: لو فتح الزائر النافذة بنفسه وبدأ الكتابة قبل اكتمال التحميل، لا نعيد فتحها (كانت تمسح الإيميل/كلمة السر المُدخَلة)
      if (!document.getElementById('authBackdrop').classList.contains('show')) openGate(); else if (document.getElementById('authBackdrop').classList.contains('gate-mode')) gateSeen(); // خ١-ب: البوابة (المشهد ١) · r115 (مراجعة مستقلة): بوابة فُتحت قبل معرفة حال الدخول (إغلاق النبذة مبكرًا) لم تكن تُعدّ
      if (document.getElementById('helpBackdrop').classList.contains('show') && !helpDemo) renderHelpModal(); /* r145 (المراجعة المستقلة ٢ — قيس): لا تُعاد الرسمة وعرضٌ جارٍ — كانت تفرغ مسرح الجولة لزائر بدأها قبل اكتمال المصادقة */ // ر٧٠س-٣: النبذة فُتحت مبكرًا — يُحدَّث زرها بحسب الحالة
    }
  });
})();
