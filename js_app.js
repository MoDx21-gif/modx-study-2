/* ==========================================================
   مودكس أكاديمي | Modx Academy v2.5 — Frontend + Supabase Cloud Sync
   Zero build step • Pure ES2020 • Local-first + IndexedDB TTS + Supabase
   ========================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'modx_academy_v2_state';
  const AUDIO_DB_NAME = 'modx_tts_cache_v2';
  const AUDIO_STORE = 'clips';
  const MAX_FILES = 15;
  const MAX_IMAGES = 30;
  const MAX_AUDIO = 8;

  // ---------------- Supabase Config ----------------
  const SUPABASE_URL = 'https://jmqpjszhjdtppomoasem.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_gvnyxgw6YKhBtUsEbAjExA_xhf5UeJE';
  let sbClient = null;
  let sbUser = null;
  let sbSyncBusy = false;

  // ---------------- Starter Sample Lecture (MIS / Databases) ----------------
  const DEFAULT_LECTURE = {
    id: 'lec_starter_mis_db',
    title: 'قواعد البيانات: خريطة ERD وأنواع بيانات SQL',
    subject: 'نظم ومعلومات (MIS)',
    summary: 'ملخص تطبيقي يشرح خطوات تصميم خريطة العلاقات بين الكيانات (ERD)، أنواع المفاتيح الأساسية والأجنبية، واختيار أنواع البيانات المناسبة في SQL.',
    sourceType: 'starter',
    createdAt: new Date().toISOString().slice(0, 10),
    completedPages: [],
    notes: {},
    pages: [
      {
        title: 'ليه بنبدأ بـ ERD قبل ما نكتب كود SQL؟',
        layout: 'diagram',
        paragraphs: [
          'خريطة العلاقات بين الكيانات (Entity-Relationship Diagram) هي المخطط الهندسي لأي قاعدة بيانات قبل ما تبني الجداول فعلياً.',
          'الفكرة ببساطة إنك تفصل البيانات لكيانات مستقلة زي الطالب والمادة والتسجيل عشان تمنع التكرار وتسهّل البحث والتحديث بعدين.'
        ],
        bullets: [
          'Entity (الكيان): جدول حقيقي في النظام زي Student أو Course.',
          'Attribute (الصفة): عمود بيوصف الكيان زي Name أو Email.',
          'Relationship (العلاقة): الرابط بين جدولين زي "الطالب بيسجّل في مادة".'
        ],
        codeBlock: '',
        table: null,
        diagramNodes: ['تحليل المتطلبات', 'تحديد الكيانات', 'رسم العلاقات (ERD)', 'بناء جداول SQL'],
        analogy: 'زي ما المهندس بيرسم خريطة الشقة على ورق الأول قبل ما يبني الطوب — الـ ERD هو خريطة قاعدة البيانات.',
        examTrap: 'خلي بالك: العلاقة Many-to-Many مينفعش تتنفذ مباشرة بين جدولين، لازم يتفكّوا بجدول وسيط (Junction Table).',
        spokenScript: 'أهلاً بيك في أول صفحة من مراجعة قواعد البيانات. خريطة العلاقات بين الكيانات أو الإي آر دي هي الرسمة الهندسية اللي بنخطط بيها الداتابيز قبل ما نكتب سطر إس كيو إل واحد. عندنا تلات حاجات أساسية: الكيان اللي هو الجدول، الصفة اللي هي العمود، والعلاقة اللي بتربط الجداول ببعض. وأهم مطب امتحان إن العلاقة متعدد لمتعدد لازم تتفك بجدول وسيط.'
      },
      {
        title: 'الفرق بين Primary Key و Foreign Key',
        layout: 'table',
        paragraphs: [
          'عشان الجداول تتكلم مع بعض من غير لخبطة، كل صف لازم يكون له بصمة مميزة غير مكررة اسمها المفتاح الأساسي (Primary Key).',
          'ولما نحب نربط جدول بجدول تاني بنحط المفتاح الأساسي بتاع الجدول الأول كـ Foreign Key جوه الجدول التاني.'
        ],
        bullets: [
          'المفتاح الأساسي مينفعش يتكرر ومينفعش يبقى فاضي (NOT NULL + UNIQUE).',
          'المفتاح الأجنبي ممكن يتكرر عادي طالما بيشاور على سجل موجود فعلاً.',
          'القيد Referential Integrity بيمنعك تحط رقم طالب مش موجود في جدول الطلبة.'
        ],
        codeBlock: '',
        table: {
          headers: ['الخاصية', 'Primary Key', 'Foreign Key'],
          rows: [
            ['التكرار', 'ممنوع تماماً', 'مسموح'],
            ['القيمة الفارغة NULL', 'ممنوعة دائماً', 'مسموحة (إلا لو NOT NULL)'],
            ['العدد في الجدول', 'مفتاح واحد (أو مركب)', 'ممكن أكتر من واحد'],
            ['الوظيفة', 'تمييز كل صف جوه جدوله', 'ربط جدول بجدول تاني']
          ]
        },
        diagramNodes: [],
        analogy: 'الرقم القومي بتاعك Primary Key في سجل المواطنين، ولما تكتبه في استمارة الجامعة بيبقى Foreign Key بيربط ملفك في الجامعة بملفك الحكومي.',
        examTrap: 'مش لازم جدول يكون فيه Foreign Key، لكن أي جدول منظم لازم يكون فيه Primary Key.',
        spokenScript: 'الفرق بين البرايمري كي والفورين كي من أكتر أسئلة الامتحان المضمونة. البرايمري كي زي رقمك القومي: وحيد ومينفعش يتكرر أو يسيبه فاضي. أما الفورين كي فزي لما تاخد رقمك القومي وتكتبه في استمارة الجامعة عشان يربط بين الجدولين، وهنا عادي يتكرر في أكتر من سجل أو طلب.'
      },
      {
        title: 'تطبيق عملي: كتابة أمر CREATE TABLE في SQL',
        layout: 'code',
        paragraphs: [
          'بعد ما بنرسم الـ ERD ونحدد المفاتيح، بنحوّل كل كيان لجدول حقيقي باستخدام أمر CREATE TABLE من مجموعة DDL.',
          'اختيار نوع البيانات الصح لكل عمود بيوفّر مساحة وبيمنع أخطاء إدخال البيانات، زي إنك متخزنش رقم تليفون أو كود بصفر على الشمال كـ INT.'
        ],
        bullets: [
          'INT مناسب للأعداد الصحيحة اللي هنعمل عليها عمليات حسابية.',
          'VARCHAR(n) مناسب للنصوص متغيرة الطول زي الاسم والإيميل.',
          'DATE لتخزين التاريخ بصيغة قياسية YYYY-MM-DD.'
        ],
        codeBlock: 'CREATE TABLE Students (\n  StudentID   INT PRIMARY KEY,\n  FullName    VARCHAR(100) NOT NULL,\n  Email       VARCHAR(120) UNIQUE,\n  BirthDate   DATE,\n  Phone       VARCHAR(20)\n);\n\nCREATE TABLE Enrollments (\n  EnrollID    INT PRIMARY KEY,\n  StudentID   INT NOT NULL,\n  CourseCode  VARCHAR(15) NOT NULL,\n  FOREIGN KEY (StudentID) REFERENCES Students(StudentID)\n);',
        table: null,
        diagramNodes: [],
        analogy: 'اختيار نوع البيانات زي اختيار علب التخزين: مش معقول تحط مية في مصفاة أو كتاب واحد في أوضة كاملة.',
        examTrap: 'رقم التليفون والكود اللي يبدأ بصفر يتخزن VARCHAR مش INT، لأن INT بيطير الصفر اللي على الشمال!',
        spokenScript: 'تعال نشوف الكود العملي. لما نكتب كرييت تيبل بنحدد اسم العمود وجنبه نوع البيانات والقيود. أهم غلطة بيقع فيها الطلبة هي إنهم يحطوا رقم التليفون كـ إنتجر، وده غلط لأن الإنتجر بيمسح الصفر اللي في أول الرقم. دايماً خزن أرقام التليفونات كـ فارشار، وسيب الإنتجر للأرقام اللي هتجمعها وتطرحها.'
      },
      {
        title: 'أشهر مطبات الامتحان في أنواع بيانات SQL',
        layout: 'trap',
        paragraphs: [
          'في أسئلة الاختيار من متعدد، الدكتور دايماً بيلعب على الفروق الصغيرة بين الأنواع المتشابهة في الاسم والأداء.',
          'راجع الجدول الذهني السريع ده قبل ما تدخل اللجنة.'
        ],
        bullets: [
          'CHAR(10) يحجز 10 خانات ثابتة دايماً حتى لو الكلمة حرفين — VARCHAR(10) يحجز على قد الكلمة بس.',
          'DECIMAL(10,2) أدق للفلوس والمرتبات من FLOAT اللي ممكن يطلع كسور تقريبية.',
          'DELETE تمسح صفوف بشرط WHERE ويمكن التراجع عنها — TRUNCATE تفرغ الجدول كله بسرعة.'
        ],
        codeBlock: '',
        table: {
          headers: ['النوع', 'الاستخدام الصح'],
          rows: [
            ['CHAR(n)', 'نصوص طولها ثابت (زي كود الدولة EG)'],
            ['VARCHAR(n)', 'نصوص طولها متغير (زي الاسم والعنوان)'],
            ['DECIMAL(p,s)', 'مبالغ مالية وأسعار بدقة كاملة'],
            ['DATE / DATETIME', 'تاريخ ميلاد أو وقت تسجيل العملية']
          ]
        },
        diagramNodes: [],
        analogy: 'CHAR زي صندوق مقاسه ثابت حتى لو فيه قلم واحد، وVARCHAR زي شنطة بتكبر وتصغر على قد الحاجة اللي جواها.',
        examTrap: 'سؤال شهير: ما الأنسب لحفظ سعر منتج بالدقة المالية؟ الإجابة الصحيحة DECIMAL مش FLOAT.',
        spokenScript: 'آخر صفحة هي خلاصة مطبات الامتحان. تشار طوله ثابت دايماً، لكن فارشار مرن وبيحجز على قد النص. وللفلوس والمرتبات اختار دايماً ديسيمال مش فلوت عشان مفيش تقريب يبوظ الحسابات. ولو هتفضي جدول بالكامل بدون شروط فالفرق الجوهري إن ديليت بتقبل وير وترانكيت بتمسح الكل دفعة واحدة.'
      }
    ],
    questions: [
      { difficulty: 'easy', q: 'ما هو الغرض الأساسي من خريطة ERD؟', options: ['تخطيط الكيانات والعلاقات قبل بناء الجداول', 'تسريع سرعة الإنترنت', 'تشفير كلمات المرور', 'تصميم ألوان الموقع'], correctIndex: 0, explanation: 'الـ ERD هي المخطط الهندسي للكيانات والصفات والعلاقات قبل تنفيذ أوامر SQL.' },
      { difficulty: 'easy', q: 'أي قيدين يجب توفرهما في Primary Key؟', options: ['UNIQUE و NOT NULL', 'DEFAULT و NULL', 'FLOAT و CHAR', 'INDEX و DROP'], correctIndex: 0, explanation: 'المفتاح الأساسي لازم يميز كل صف بدون تكرار (UNIQUE) وبدون قيمة فارغة (NOT NULL).' },
      { difficulty: 'easy', q: 'ما أفضل نوع بيانات لتخزين اسم الطالب؟', options: ['VARCHAR', 'INT', 'DATE', 'BIT'], correctIndex: 0, explanation: 'الأسماء نصوص متغيرة الطول، لذا VARCHAR هو الأنسب.' },
      { difficulty: 'medium', q: 'كيف يتم حل علاقة Many-to-Many بين جدولين؟', options: ['بإنشاء جدول وسيط (Junction Table)', 'بحذف المفتاح الأساسي', 'بدمج كل الجداول في عمود واحد', 'باستخدام نوع FLOAT'], correctIndex: 0, explanation: 'أي علاقة متعدد لمتعدد تتفك لعلاقتين One-to-Many عن طريق جدول وسيط.' },
      { difficulty: 'medium', q: 'ما السبب الأفضل لتخزين رقم التليفون كـ VARCHAR وليس INT؟', options: ['للحفاظ على الصفر الذي في البداية وعدم إجراء عمليات حسابية عليه', 'لأن INT لا يقبل أرقام موجبة', 'لأن VARCHAR يضرب الأرقام أسرع', 'لأن SQL تمنع الأرقام في INT'], correctIndex: 0, explanation: 'النوع INT يتجاهل الأصفار على اليسار ويخزن الأرقام لأغراض حسابية فقط.' },
      { difficulty: 'medium', q: 'الفرق الأساسي بين CHAR(10) و VARCHAR(10) هو:', options: ['CHAR ثابت الطول و VARCHAR متغير الطول', 'CHAR للأرقام فقط', 'VARCHAR أبطأ دائماً ولا يقبل إنجليزي', 'لا يوجد فرق بينهما'], correctIndex: 0, explanation: 'CHAR يحجز المساحة كاملة دائماً بينما VARCHAR يحجز على قدر النص الفعلي.' },
      { difficulty: 'hard', q: 'أي نوع بيانات يُفضّل لتخزين المبالغ المالية والرواتب بدقة؟', options: ['DECIMAL(10,2)', 'FLOAT', 'CHAR(10)', 'TEXT'], correctIndex: 0, explanation: 'FLOAT يعتمد على تمثيل ثنائي تقريبي قد يسبب فروق كسور، لذا DECIMAL أدق مالياً.' },
      { difficulty: 'hard', q: 'ما الخاصية التي تمنع إدخال Foreign Key لقيمة غير موجودة في الجدول الأصلي؟', options: ['Referential Integrity', 'Auto Increment', 'Normalization Only', 'Dynamic Sizing'], correctIndex: 0, explanation: 'التكامل المرجعي (Referential Integrity) يضمن صحة الربط بين الجداول.' },
      { difficulty: 'hard', q: 'أي عبارة صحيحة عن DELETE و TRUNCATE؟', options: ['DELETE تدعم WHERE بينما TRUNCATE تفرغ الجدول كاملاً', 'TRUNCATE تدعم WHERE فقط', 'DELETE أسرع وتلغي هيكل الجدول تماماً', 'كلاهما يحذف قاعدة البيانات نفسها'], correctIndex: 0, explanation: 'DELETE تسمح بحذف صفوف محددة بشرط WHERE، بينما TRUNCATE تمسح كل الصفوف دفعة واحدة.' }
    ]
  };

  const DEFAULT_STATE = {
    theme: 'gold-dark',
    lang: 'ar',
    profile: { name: 'محمد', age: '', track: 'نظم ومعلومات (MIS) • كلاس 12' },
    voiceGender: 'male',
    preferredProvider: 'auto',
    readerFontScale: 1.06,
    videoStyle: 'gold',
    lectures: [DEFAULT_LECTURE],
    activeLectureId: DEFAULT_LECTURE.id,
    nextLectureNum: 2,
    stats: {
      focusMinutes: 0,
      focusSessions: 0,
      streakDays: 1,
      lastStudyDate: new Date().toISOString().slice(0, 10),
      unlockedLevels: { easy: true, medium: true, hard: true }
    },
    chatHistory: []
  };

  let state = loadState();
  let currentView = 'dashboard';
  let currentPageIndex = 0;
  let bookSearchQuery = '';
  let uploadedItems = [];
  let pendingDeleteId = null;
  let lastHealth = null;
  let ttsPlaying = false;
  let currentAudioKey = null;
  let ttsRunId = 0;
  let mediaRecorder = null;
  let recordChunks = [];
  let recordStartTs = 0;
  let recordTimerInt = null;
  let speechRec = null;

  let quizDiff = 'easy';
  let quizQuestions = [];
  let quizIdx = 0;
  let quizScore = 0;
  let quizWrong = [];
  let quizAnswered = false;

  let focusPresetMins = 25;
  let focusRemainingSec = 25 * 60;
  let focusTimerInt = null;
  let focusRunning = false;
  let ambientCtx = null;
  let ambientNode = null;

  let videoSceneIdx = 0;
  let videoPlaying = false;
  let videoElapsed = 0;
  let videoDuration = 16;
  let videoRafId = null;
  let videoLastTs = 0;
  let videoAudioEl = null;
  let videoAudioReady = false;
  let videoAudioCtx = null;
  let videoAudioSource = null;
  let videoAudioDest = null;
  let videoExporting = false;
  let videoRecorder = null;
  let videoParticles = [];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isUuid = (s) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(s || ''));

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      const merged = {
        ...structuredClone(DEFAULT_STATE),
        ...parsed,
        profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
        stats: {
          ...DEFAULT_STATE.stats,
          ...(parsed.stats || {}),
          unlockedLevels: { ...DEFAULT_STATE.stats.unlockedLevels, ...(parsed.stats?.unlockedLevels || {}) }
        }
      };
      if (!Array.isArray(merged.lectures) || !merged.lectures.length) {
        merged.lectures = [structuredClone(DEFAULT_LECTURE)];
      }
      if (!merged.lectures.some((l) => l.id === merged.activeLectureId)) {
        merged.activeLectureId = merged.lectures[0].id;
      }
      const today = new Date().toISOString().slice(0, 10);
      if (merged.stats.lastStudyDate !== today) {
        const prev = new Date(merged.stats.lastStudyDate);
        const diffDays = Math.round((new Date(today) - prev) / 86400000);
        if (diffDays === 1) merged.stats.streakDays = (merged.stats.streakDays || 1) + 1;
        else if (diffDays > 1) merged.stats.streakDays = 1;
        merged.stats.lastStudyDate = today;
      }
      return merged;
    } catch (e) {
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('مساحة المتصفح ممتلئة — صدّر نسخة احتياطية من الإعدادات.', 'warn');
    }
  }

  function getActiveLecture() {
    return state.lectures.find((l) => l.id === state.activeLectureId) || state.lectures[0];
  }

  function toast(msg, type = 'ok') {
    const c = $('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3600);
  }

  // ---------------- Supabase Loader, Auth & Cloud Sync ----------------
  function loadSupabaseScript() {
    return new Promise((resolve, reject) => {
      if (window.supabase && window.supabase.createClient) return resolve(window.supabase);
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.async = true;
      s.onload = () => resolve(window.supabase);
      s.onerror = () => reject(new Error('تعذر تحميل مكتبة Supabase'));
      document.head.appendChild(s);
    });
  }

  async function initSupabase() {
    try {
      const lib = await loadSupabaseScript();
      sbClient = lib.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      const { data } = await sbClient.auth.getSession();
      sbUser = data?.session?.user || null;

      sbClient.auth.onAuthStateChange((_event, session) => {
        sbUser = session?.user || null;
        renderAuthUI();
      });

      injectAuthPanelIntoProfileModal();
      if (sbUser) {
        await pullFromSupabase(true);
      }
    } catch (e) {
      console.warn('[Modx Supabase] init skipped:', e.message);
    }
  }

  function injectAuthPanelIntoProfileModal() {
    const body = document.querySelector('#profileModal .modal-body');
    if (!body || $('modxCloudAuthBox')) return;
    const box = document.createElement('div');
    box.id = 'modxCloudAuthBox';
    box.style.cssText = 'margin-top:16px;padding:14px;border-radius:14px;border:1px solid rgba(224,178,84,0.32);background:rgba(224,178,84,0.06);';
    const footer = body.querySelector('.modal-footer-row');
    body.insertBefore(box, footer || null);
    renderAuthUI();
  }

  function renderAuthUI() {
    const box = $('modxCloudAuthBox');
    if (!box) return;
    if (sbUser) {
      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <strong style="display:block;font-size:0.9rem;">الحفظ السحابي (Supabase) مفعّل ✓</strong>
            <span class="muted-small" dir="ltr">${esc(sbUser.email || '')}</span>
          </div>
          <span class="status-tag ok">متصل</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="sbPushNowBtn">رفع الداتا للسحابة</button>
          <button type="button" class="btn btn-secondary btn-sm" id="sbPullNowBtn">تحديث من السحابة</button>
          <button type="button" class="btn btn-ghost btn-sm" id="sbLogoutBtn">تسجيل خروج</button>
        </div>`;
      $('sbPushNowBtn').onclick = () => syncAllToSupabase(false);
      $('sbPullNowBtn').onclick = () => pullFromSupabase(false);
      $('sbLogoutBtn').onclick = async () => {
        await sbClient.auth.signOut();
        sbUser = null;
        renderAuthUI();
        toast('تم تسجيل الخروج من الحفظ السحابي.');
      };
    } else {
      box.innerHTML = `
        <strong style="display:block;font-size:0.92rem;margin-bottom:6px;">الحفظ السحابي (Supabase)</strong>
        <p class="muted-small" style="margin:0 0 10px;">سجّل حساب أو ادخل بإيميلك عشان محاضراتك وملاحظاتك تتحفظ على السحابة وتفتحها من أي جهاز.</p>
        <div class="form-row-2" style="margin-bottom:10px;">
          <input type="email" class="form-input" id="sbEmailInput" placeholder="الإيميل" dir="ltr" />
          <input type="password" class="form-input" id="sbPassInput" placeholder="كلمة السر (6+ حروف)" dir="ltr" />
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="sbLoginBtn">تسجيل دخول</button>
          <button type="button" class="btn btn-secondary btn-sm" id="sbSignupBtn">إنشاء حساب جديد</button>
        </div>`;
      $('sbLoginBtn').onclick = handleSbLogin;
      $('sbSignupBtn').onclick = handleSbSignup;
    }
  }

  async function handleSbLogin() {
    if (!sbClient) return;
    const email = ($('sbEmailInput')?.value || '').trim();
    const password = $('sbPassInput')?.value || '';
    if (!email || !password) return toast('اكتب الإيميل وكلمة السر.', 'warn');
    const { data, error } = await sbClient.auth.signInWithPassword({ email, password });
    if (error) return toast(`خطأ دخول: ${error.message}`, 'err');
    sbUser = data.user;
    renderAuthUI();
    toast('تم تسجيل الدخول بنجاح!', 'ok');
    await pullFromSupabase(false);
  }

  async function handleSbSignup() {
    if (!sbClient) return;
    const email = ($('sbEmailInput')?.value || '').trim();
    const password = $('sbPassInput')?.value || '';
    if (!email || password.length < 6) return toast('اكتب إيميل صحيح وكلمة سر 6 حروف على الأقل.', 'warn');
    const { data, error } = await sbClient.auth.signUp({ email, password });
    if (error) return toast(`خطأ تسجيل: ${error.message}`, 'err');
    if (data?.session?.user) {
      sbUser = data.session.user;
      renderAuthUI();
      toast('تم إنشاء الحساب وتفعيله!', 'ok');
      await syncAllToSupabase(true);
    } else {
      toast('تم إنشاء الحساب! افتح إيميلك واضغط رابط التفعيل لو Supabase طلبه، وبعدها سجّل دخول.', 'ok');
    }
  }

  async function syncProfileToSupabase() {
    if (!sbClient || !sbUser) return;
    try {
      await sbClient.from('profiles').upsert({
        id: sbUser.id,
        full_name: state.profile.name || 'محمد',
        track: state.profile.track || 'نظم ومعلومات (MIS) • كلاس 12',
        theme: state.theme || 'gold-dark',
        streak_days: state.stats.streakDays || 1,
        updated_at: new Date().toISOString()
      });
    } catch (e) { console.warn('profile sync err', e); }
  }

  async function syncLectureToSupabase(lec) {
    if (!sbClient || !sbUser || !lec) return null;
    try {
      const meta = JSON.stringify({
        subject: lec.subject || '',
        summary: lec.summary || '',
        sourceType: lec.sourceType || 'local',
        createdAt: lec.createdAt || new Date().toISOString().slice(0, 10),
        questions: lec.questions || []
      });

      let lecId = lec.cloudId || (isUuid(lec.id) ? lec.id : null);
      if (lecId) {
        const { error } = await sbClient.from('lectures').update({
          title: lec.title,
          raw_text: meta
        }).eq('id', lecId).eq('user_id', sbUser.id);
        if (error) throw error;
      } else {
        const { data, error } = await sbClient.from('lectures').insert({
          user_id: sbUser.id,
          title: lec.title,
          raw_text: meta
        }).select('id').single();
        if (error) throw error;
        lecId = data.id;
        lec.cloudId = lecId;
        saveState();
      }

      // Sync pages cleanly
      await sbClient.from('lecture_pages').delete().eq('lecture_id', lecId).eq('user_id', sbUser.id);
      const rows = (lec.pages || []).map((p, idx) => ({
        lecture_id: lecId,
        user_id: sbUser.id,
        page_number: idx + 1,
        title: p.title || `صفحة ${idx + 1}`,
        content: JSON.stringify(p),
        note: (lec.notes && lec.notes[idx]) || '',
        is_studied: Array.isArray(lec.completedPages) && lec.completedPages.includes(idx)
      }));
      if (rows.length) {
        const { error: pErr } = await sbClient.from('lecture_pages').insert(rows);
        if (pErr) throw pErr;
      }
      return lecId;
    } catch (e) {
      console.warn('lecture sync err', e);
      return null;
    }
  }

  async function syncFocusToSupabase(minutes) {
    if (!sbClient || !sbUser || !minutes) return;
    try {
      await sbClient.from('focus_sessions').insert({ user_id: sbUser.id, minutes });
    } catch (e) { console.warn('focus sync err', e); }
  }

  async function syncQuizToSupabase(lec, difficulty, score, total) {
    if (!sbClient || !sbUser || !lec) return;
    try {
      const lecId = lec.cloudId || await syncLectureToSupabase(lec);
      if (!lecId) return;
      await sbClient.from('quiz_results').insert({
        lecture_id: lecId,
        user_id: sbUser.id,
        difficulty,
        score,
        total
      });
    } catch (e) { console.warn('quiz sync err', e); }
  }

  async function syncAllToSupabase(silent = false) {
    if (!sbClient || !sbUser || sbSyncBusy) return;
    sbSyncBusy = true;
    try {
      await syncProfileToSupabase();
      for (const lec of state.lectures) {
        await syncLectureToSupabase(lec);
      }
      saveState();
      if (!silent) toast('تم حفظ كل محاضراتك وإعداداتك على Supabase ✓', 'ok');
    } catch (e) {
      if (!silent) toast(`تعذر الرفع للسحابة: ${e.message}`, 'err');
    } finally {
      sbSyncBusy = false;
    }
  }

  async function pullFromSupabase(silent = false) {
    if (!sbClient || !sbUser || sbSyncBusy) return;
    sbSyncBusy = true;
    try {
      const { data: prof } = await sbClient.from('profiles').select('*').eq('id', sbUser.id).maybeSingle();
      if (prof) {
        if (prof.full_name) state.profile.name = prof.full_name;
        if (prof.track) state.profile.track = prof.track;
        if (prof.theme) { state.theme = prof.theme; applyTheme(prof.theme); }
        if (prof.streak_days) state.stats.streakDays = Math.max(state.stats.streakDays || 1, prof.streak_days);
      }

      const { data: lecs } = await sbClient.from('lectures').select('*').eq('user_id', sbUser.id).order('created_at', { ascending: false });
      if (Array.isArray(lecs) && lecs.length) {
        const { data: pgs } = await sbClient.from('lecture_pages').select('*').eq('user_id', sbUser.id).order('page_number', { ascending: true });
        const pagesByLec = Object.create(null);
        (pgs || []).forEach((r) => {
          if (!pagesByLec[r.lecture_id]) pagesByLec[r.lecture_id] = [];
          pagesByLec[r.lecture_id].push(r);
        });

        const cloudLectures = lecs.map((l) => {
          let meta = {};
          try { meta = JSON.parse(l.raw_text || '{}'); } catch {}
          const rawPages = pagesByLec[l.id] || [];
          const completedPages = [];
          const notes = {};
          const pages = rawPages.map((rp, idx) => {
            if (rp.is_studied) completedPages.push(idx);
            if (rp.note) notes[idx] = rp.note;
            try { return JSON.parse(rp.content); } catch {
              return { title: rp.title || `صفحة ${idx + 1}`, layout: 'concept', paragraphs: [rp.content || ''], bullets: [], codeBlock: '', table: null, diagramNodes: [], analogy: '', examTrap: '', spokenScript: rp.content || '' };
            }
          });
          return {
            id: l.id,
            cloudId: l.id,
            title: l.title,
            subject: meta.subject || state.profile.track || '',
            summary: meta.summary || '',
            sourceType: meta.sourceType || 'local',
            createdAt: meta.createdAt || (l.created_at || '').slice(0, 10),
            completedPages,
            notes,
            pages: pages.length ? pages : structuredClone(DEFAULT_LECTURE.pages),
            questions: Array.isArray(meta.questions) ? meta.questions : []
          };
        });

        state.lectures = cloudLectures;
        if (!state.lectures.some((x) => x.id === state.activeLectureId)) {
          state.activeLectureId = state.lectures[0].id;
        }
      }

      const { data: focusRows } = await sbClient.from('focus_sessions').select('minutes').eq('user_id', sbUser.id);
      if (Array.isArray(focusRows) && focusRows.length) {
        const totalMin = focusRows.reduce((s, r) => s + (Number(r.minutes) || 0), 0);
        state.stats.focusMinutes = Math.max(state.stats.focusMinutes || 0, totalMin);
        state.stats.focusSessions = Math.max(state.stats.focusSessions || 0, focusRows.length);
      }

      saveState();
      renderDashboard();
      renderStudioLectures();
      if (currentView === 'book') renderBook();
      renderFocusStats();
      if (!silent) toast('تم تحديث الداتا من Supabase ✓', 'ok');
    } catch (e) {
      if (!silent) toast(`تعذر التحميل من السحابة: ${e.message}`, 'err');
    } finally {
      sbSyncBusy = false;
    }
  }

  // ---------------- IndexedDB Audio Cache ----------------
  function openAudioDb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('no_idb'));
      const req = indexedDB.open(AUDIO_DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(AUDIO_STORE)) {
          req.result.createObjectStore(AUDIO_STORE, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function hashText(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `v2_${(h >>> 0).toString(16)}_${str.length}`;
  }

  async function getCachedAudio(key) {
    try {
      const db = await openAudioDb();
      return await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch { return null; }
  }

  async function putCachedAudio(key, blob, provider) {
    try {
      const db = await openAudioDb();
      await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, 'readwrite');
        tx.objectStore(AUDIO_STORE).put({ key, blob, provider, ts: Date.now() });
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
    } catch {}
  }

  async function updateCacheStats() {
    const el = $('cacheStatsText');
    if (!el) return;
    try {
      const db = await openAudioDb();
      const all = await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, 'readonly');
        const req = tx.objectStore(AUDIO_STORE).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      });
      const mb = (all.reduce((s, r) => s + (r.blob?.size || 0), 0) / (1024 * 1024)).toFixed(2);
      el.textContent = `كاش الصوت المحلي: ${all.length} مقطع (${mb} MB)`;
    } catch {
      el.textContent = 'كاش الصوت المحلي: غير متاح في هذا المتصفح';
    }
  }

  async function clearAudioCache() {
    try {
      const db = await openAudioDb();
      await new Promise((resolve) => {
        const tx = db.transaction(AUDIO_STORE, 'readwrite');
        tx.objectStore(AUDIO_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      });
      toast('تم مسح كاش الصوت بنجاح.');
      updateCacheStats();
    } catch {
      toast('تعذر مسح الكاش.', 'err');
    }
  }

  function stopMainAudio() {
    ttsRunId++;
    const a = $('ttsAudio');
    if (a) {
      a.pause();
      if (a.dataset.url) {
        URL.revokeObjectURL(a.dataset.url);
        a.dataset.url = '';
      }
    }
    if (videoAudioEl) videoAudioEl.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    ttsPlaying = false;
    currentAudioKey = null;
    updateAudioBtnLabels();
  }

  function updateAudioBtnLabels() {
    const welcome = $('welcomeAudioBtnText');
    if (welcome) welcome.textContent = (ttsPlaying && currentAudioKey === 'welcome') ? 'إيقاف الصوت' : 'اسمع ترحيب الدكتور';
    const bookBtn = $('bookPlayPageText');
    if (bookBtn) bookBtn.textContent = (ttsPlaying && currentAudioKey === 'book') ? 'إيقاف الشرح' : 'اشرح بالصوت';
  }

  function explainTtsError(errObj, status) {
    const code = errObj?.error?.code || '';
    const detail = String(errObj?.error?.detail || '');
    const env = errObj?.error?.vercelEnv || '';
    if (code === 'no_key') {
      return `مفيش مفتاح صوت واصل لبيئة (${env || 'غير معروفة'}) على Vercel. تأكد من تفعيل Production و Preview ثم اضغط Redeploy.`;
    }
    if (detail.includes(':429:') || detail.includes('RESOURCE_EXHAUSTED') || detail.includes('quota')) {
      return 'حصة Gemini TTS اليومية خلصت (429). استنى شوية أو أضف مفتاح Gemini تاني أو فعّل Azure Speech المجاني للمصري.';
    }
    if (detail.includes(':403:') || detail.includes(':401:') || detail.includes('API_KEY_INVALID')) {
      return 'المفتاح مرفوض (401/403). تأكد إنك نسخت المفتاح صح من غير مسافات أو أقواس، وإن الـ API مفعّل.';
    }
    if (detail.includes(':404:')) {
      return 'اسم الموديل غير متاح لهذا المفتاح (404). اضغط «فحص مفاتيح Vercel و Gemini الآن» عشان تشوف الموديلات المتاحة لحسابك.';
    }
    if (status === 404) {
      return 'مسار /api/tts غير موجود! تأكد إن ملف tts.js موجود جوه مجلد api/ على GitHub.';
    }
    return detail || `فشل الاتصال بخدمة الصوت (HTTP ${status || '؟'}).`;
  }

  async function fetchTtsBlob(text, opts = {}) {
    const gender = opts.gender || state.voiceGender;
    const provider = opts.provider || state.preferredProvider || 'auto';
    const cleanText = String(text || '').trim().slice(0, 1100);
    if (!cleanText) throw new Error('النص فارغ');

    const cacheKey = await hashText(`${provider}|${gender}|${state.lang}|${cleanText}`);
    if (!opts.skipCache) {
      const cached = await getCachedAudio(cacheKey);
      if (cached && cached.blob) {
        return { blob: cached.blob, provider: `${cached.provider} (cache)`, latencyMs: 0, fromCache: true };
      }
    }

    const t0 = performance.now();
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: cleanText,
        gender,
        provider,
        lang: state.lang,
        studentName: state.profile.name,
        studentAge: state.profile.age
      })
    });

    if (!res.ok) {
      let errObj = null;
      try { errObj = await res.json(); } catch {}
      const msg = explainTtsError(errObj, res.status);
      const err = new Error(msg);
      err.raw = errObj;
      err.status = res.status;
      throw err;
    }

    const blob = await res.blob();
    const prov = res.headers.get('X-TTS-Provider') || 'tts';
    const lat = Number(res.headers.get('X-TTS-Latency-Ms') || Math.round(performance.now() - t0));
    await putCachedAudio(cacheKey, blob, prov);
    return { blob, provider: prov, latencyMs: lat, fromCache: false };
  }

  async function playMainTts(text, keyTag, speedElId, noteElId) {
    if (ttsPlaying && currentAudioKey === keyTag) {
      stopMainAudio();
      return;
    }
    stopMainAudio();
    const myRunId = ttsRunId;
    const noteEl = noteElId ? $(noteElId) : null;
    if (noteEl) noteEl.textContent = 'جارٍ تجهيز الصوت...';

    try {
      const { blob, provider, latencyMs } = await fetchTtsBlob(text);
      if (myRunId !== ttsRunId) return;

      const url = URL.createObjectURL(blob);
      const a = $('ttsAudio');
      if (a.dataset.url) URL.revokeObjectURL(a.dataset.url);
      a.dataset.url = url;
      a.src = url;
      a.playbackRate = speedElId && $(speedElId) ? Number($(speedElId).value || 1) : 1;

      ttsPlaying = true;
      currentAudioKey = keyTag;
      updateAudioBtnLabels();

      if (noteEl) noteEl.textContent = `${provider}${latencyMs ? ` • ${latencyMs}ms` : ''}`;
      $('sidebarEngineTag').textContent = provider.split(':')[0];

      a.onended = () => { if (myRunId === ttsRunId) stopMainAudio(); };
      a.onerror = () => {
        if (myRunId !== ttsRunId) return;
        stopMainAudio();
        toast('المتصفح معرفش يشغل ملف الصوت — جرّب افتح فحص الصوت والـ API.', 'err');
      };
      await a.play();
    } catch (e) {
      if (myRunId !== ttsRunId) return;
      stopMainAudio();
      if (noteEl) noteEl.textContent = 'تعذر تشغيل صوت السيرفر';
      toast(e.message, 'err');
    }
  }

  async function checkHealth(deepGemini = false) {
    const url = deepGemini ? '/api/health?testGemini=1' : '/api/health';
    try {
      const r = await fetch(url, { cache: 'no-store' });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const d = await r.json();
      lastHealth = d;
      renderHealthIndicators(d);
      return d;
    } catch (e) {
      lastHealth = null;
      $('healthDot').className = 'status-dot is-err';
      $('healthStatusText').textContent = 'تعذر فحص السيرفر';
      $('sidebarEngineTag').textContent = 'offline';
      $('dashHealthSummary').innerHTML = `<div class="health-row"><span>الاتصال بـ /api/health</span><span class="status-tag err">فشل</span></div><p class="muted-small">تأكد إنك رافع مجلد <code>api/</code> على GitHub وناشر على Vercel.</p>`;
      return null;
    }
  }

  function renderHealthIndicators(d) {
    const dot = $('healthDot');
    const txt = $('healthStatusText');
    const sideTag = $('sidebarEngineTag');
    const p = d.providers || {};

    if (d.anyTtsConfigured) {
      dot.className = 'status-dot is-ok';
      txt.textContent = `الصوت جاهز (${d.vercelEnv})`;
      const firstReady = p.azureSpeech?.configured ? 'azure' : p.gemini?.configured ? 'gemini' : p.elevenlabs?.configured ? 'eleven' : p.openai?.configured ? 'openai' : 'fish';
      sideTag.textContent = firstReady;
      $('heroVoiceStatus').textContent = `بيئة ${d.vercelEnv} • الصوت متاح`;
    } else {
      dot.className = 'status-dot is-err';
      txt.textContent = `لا يوجد مفتاح صوت (${d.vercelEnv})`;
      sideTag.textContent = 'no_key';
      $('heroVoiceStatus').textContent = `تحذير: لا يوجد مفتاح TTS`;
    }

    const row = (label, ok, extra = '') =>
      `<div class="health-row"><span>${esc(label)}${extra ? ` <span class="muted-small" dir="ltr">${esc(extra)}</span>` : ''}</span><span class="status-tag ${ok ? 'ok' : 'warn'}">${ok ? 'مفعّل' : 'غير مضاف'}</span></div>`;

    $('dashHealthSummary').innerHTML = [
      row('بيئة Vercel الحالية', true, d.vercelEnv),
      row('Gemini AI & TTS', p.gemini?.configured, p.gemini?.keyCount ? `${p.gemini.keyCount} key` : ''),
      row('Azure Speech (صوت مصري)', p.azureSpeech?.configured, p.azureSpeech?.region || ''),
      row('ElevenLabs TTS', p.elevenlabs?.configured),
      row('Groq AI (سرعة فائقة)', p.groq?.configured),
      row('OpenRouter AI (احتياطي)', p.openrouter?.configured),
      row('OpenAI AI & TTS', p.openai?.configured)
    ].join('');
  }

  async function runFullHealthDiag() {
    const box = $('diagHealthResult');
    box.innerHTML = 'جارٍ فحص مفاتيح Vercel والاتصال المباشر بـ Google Gemini...';
    const d = await checkHealth(true);
    if (!d) {
      box.innerHTML = '<span class="status-tag err">فشل</span> تعذّر الوصول إلى <code>/api/health</code>. تأكد إن المشروع منشور على Vercel ومعاه مجلد <code>api/</code>.';
      return;
    }
    const g = d.geminiLiveCheck;
    let liveMsg = '';
    if (g) {
      if (g.ok) {
        liveMsg = `<div style="margin-top:8px"><span class="status-tag ok">مفتاح Gemini شغال (200 OK)</span> عدد الموديلات المتاحة: <strong>${g.totalModels}</strong></div>
        <div class="muted-small" style="margin-top:6px" dir="ltr">TTS models: ${esc((g.ttsModelsAvailable || []).join(', ') || 'none found')}</div>
        <div class="muted-small" dir="ltr">Flash models: ${esc((g.flashModelsAvailable || []).join(', ') || 'none')}</div>`;
      } else {
        liveMsg = `<div style="margin-top:8px"><span class="status-tag err">فحص Gemini فشل (${esc(g.status)})</span> ${esc(g.reason || '')}</div>`;
      }
    }
    box.innerHTML = `<strong>البيئة:</strong> <code dir="ltr">${esc(d.vercelEnv)}</code> • <strong>Node:</strong> <code dir="ltr">${esc(d.nodeVersion)}</code> • <strong>أي صوت متاح:</strong> ${d.anyTtsConfigured ? '<span class="status-tag ok">نعم</span>' : '<span class="status-tag err">لا — راجع Production/Preview</span>'}${liveMsg}<pre>${esc(JSON.stringify(d, null, 2))}</pre>`;
  }

  async function runAudioLiveTest() {
    const box = $('diagAudioResult');
    box.innerHTML = 'جارٍ إرسال جملة تجريبية إلى <code>/api/tts</code> وقياس الأداء...';
    const testText = `أهلاً يا ${state.profile.name || 'محمد'}، ده اختبار سريع لصوت مودكس أكاديمي عشان نطمن إنه واضح وشغال.`;
    try {
      const { blob, provider, latencyMs } = await fetchTtsBlob(testText, { skipCache: true });
      const url = URL.createObjectURL(blob);
      const a = $('ttsAudio');
      stopMainAudio();
      a.dataset.url = url;
      a.src = url;
      await a.play();
      box.innerHTML = `<span class="status-tag ok">الصوت اشتغل بنجاح!</span> <strong>المزود:</strong> <code dir="ltr">${esc(provider)}</code> • <strong>الزمن:</strong> <code dir="ltr">${latencyMs} ms</code> • <strong>الحجم:</strong> <code dir="ltr">${Math.round(blob.size / 1024)} KB</code>`;
    } catch (e) {
      box.innerHTML = `<span class="status-tag err">فشل تشغيل الصوت</span> <strong>التفسير:</strong> ${esc(e.message)}<pre>${esc(JSON.stringify(e.raw || { error: e.message }, null, 2))}</pre>`;
    }
  }

  const VIEW_TITLES = {
    ar: { dashboard: 'لوحة التحكم', studio: 'استوديو المحاضرات', book: 'الكتاب', video: 'الفيديو السينمائي', quiz: 'الامتحانات الذكية', focus: 'مؤقت التركيز' },
    en: { dashboard: 'Dashboard', studio: 'Lecture Studio', book: 'Book Reader', video: 'Cinematic Video', quiz: 'Smart Quizzes', focus: 'Focus Timer' }
  };

  function navigateTo(view) {
    if (!$(`view-${view}`)) return;
    stopMainAudio();
    if (currentView === 'video' && view !== 'video') pauseVideo();
    currentView = view;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('is-active'));
    $(`view-${view}`).classList.add('is-active');
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('is-active', b.dataset.view === view));
    $('pageHeading').textContent = (VIEW_TITLES[state.lang] || VIEW_TITLES.ar)[view] || view;
    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (view === 'dashboard') renderDashboard();
    if (view === 'studio') renderStudioLectures();
    if (view === 'book') renderBook();
    if (view === 'video') initVideoView();
    if (view === 'quiz') renderQuizView();
    if (view === 'focus') renderFocusStats();
  }

  function openMobileSidebar() {
    $('sidebar').classList.add('is-open');
    $('sidebarBackdrop').classList.add('is-open');
  }
  function closeMobileSidebar() {
    $('sidebar').classList.remove('is-open');
    $('sidebarBackdrop').classList.remove('is-open');
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('[data-set-theme]').forEach((b) => b.classList.toggle('is-active', b.dataset.setTheme === theme));
    saveState();
  }

  function cycleTheme() {
    const order = ['gold-dark', 'emerald-dark', 'blue-dark', 'paper-light'];
    applyTheme(order[(order.indexOf(state.theme) + 1) % order.length]);
    syncProfileToSupabase();
  }

  function applyLang(lang) {
    state.lang = lang;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    $('langLabel').textContent = lang === 'en' ? 'AR' : 'EN';
    const map = VIEW_TITLES[lang] || VIEW_TITLES.ar;
    document.querySelectorAll('.nav-item').forEach((b) => {
      const span = b.querySelector('span');
      if (span && map[b.dataset.view]) span.textContent = map[b.dataset.view];
    });
    $('pageHeading').textContent = map[currentView] || '';
    saveState();
  }

  function applyVoiceUI() {
    const isF = state.voiceGender === 'female';
    $('voiceMaleBtn').classList.toggle('is-active', !isF);
    $('voiceFemaleBtn').classList.toggle('is-active', isF);
    $('fabTutorLabel').textContent = isF ? 'دكتورة جيسي' : 'دكتور مودكس';
    $('tutorDrawerTitle').textContent = isF ? 'دكتورة جيسي' : 'دكتور مودكس';
  }

  function renderDashboard() {
    const lec = getActiveLecture();
    const name = state.profile.name || 'محمد';
    $('profileNameLabel').textContent = name;
    $('heroTrackBadge').textContent = state.profile.track || 'نظم ومعلومات (MIS) • كلاس 12';
    $('heroGreeting').textContent = `أهلاً يا ${name}، جاهز نكمل مذاكرتك النهاردة؟`;
    $('kpiLectures').textContent = String(state.lectures.length);
    const unlocked = Object.values(state.stats.unlockedLevels || {}).filter(Boolean).length;
    $('kpiLevels').textContent = `${unlocked}/3`;
    $('kpiMinutes').textContent = String(state.stats.focusMinutes || 0);
    $('kpiStreak').textContent = String(state.stats.streakDays || 1);

    if (lec) {
      $('activeLectureSpot').innerHTML = `
        <div>
          <span class="spot-label">المحاضرة النشطة الآن • ${lec.pages.length} صفحات • ${lec.questions?.length || 0} سؤال</span>
          <h3 class="spot-title">${esc(lec.title)}</h3>
          <p class="spot-summary">${esc(lec.summary || '')}</p>
        </div>
        <div class="spot-actions">
          <button type="button" class="btn btn-primary btn-sm" id="spotOpenBookBtn">افتح الكتاب</button>
          <button type="button" class="btn btn-secondary btn-sm" id="spotOpenVideoBtn">الفيديو السينمائي</button>
          <button type="button" class="btn btn-ghost btn-sm" id="spotOpenQuizBtn">الامتحان</button>
        </div>`;
      $('spotOpenBookBtn').onclick = () => { currentPageIndex = 0; navigateTo('book'); };
      $('spotOpenVideoBtn').onclick = () => navigateTo('video');
      $('spotOpenQuizBtn').onclick = () => navigateTo('quiz');
    }

    $('dashRecentLectures').innerHTML = state.lectures.slice(0, 4).map((l) => `
      <div class="recent-item">
        <div>
          <strong>${esc(l.title)}</strong>
          <span>${l.pages.length} صفحات • ${l.sourceType === 'ai' ? 'ذكاء اصطناعي' : l.sourceType === 'local' ? 'تقسيم ذكي محلي' : 'نموذج جاهز'} • ${esc(l.createdAt || '')}</span>
        </div>
        <button type="button" class="btn btn-outline-gold btn-sm" data-open-lec="${esc(l.id)}">افتح الكتاب</button>
      </div>`).join('');

    $('dashRecentLectures').querySelectorAll('[data-open-lec]').forEach((b) => {
      b.onclick = () => { state.activeLectureId = b.dataset.openLec; currentPageIndex = 0; saveState(); navigateTo('book'); };
    });
  }

  function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  function updateUploadCounters() {
    const f = uploadedItems.filter((i) => i.kind === 'file').length;
    const im = uploadedItems.filter((i) => i.kind === 'image').length;
    const au = uploadedItems.filter((i) => i.kind === 'audio').length;
    $('cntFiles').textContent = `${f}/${MAX_FILES}`;
    $('cntImages').textContent = `${im}/${MAX_IMAGES}`;
    $('cntAudio').textContent = `${au}/${MAX_AUDIO}`;
    $('barFiles').style.width = `${Math.min(100, (f / MAX_FILES) * 100)}%`;
    $('barImages').style.width = `${Math.min(100, (im / MAX_IMAGES) * 100)}%`;
    $('barAudio').style.width = `${Math.min(100, (au / MAX_AUDIO) * 100)}%`;

    const list = $('uploadedList');
    if (!uploadedItems.length) { list.hidden = true; list.innerHTML = ''; return; }
    list.hidden = false;
    list.innerHTML = uploadedItems.map((it) => `
      <div class="uploaded-item">
        <div class="uploaded-meta">
          <span class="type-tag">${esc(it.ext)}</span>
          <span class="uploaded-name" title="${esc(it.name)}">${esc(it.name)}</span>
          <span class="uploaded-size" dir="ltr">${formatSize(it.size)}</span>
        </div>
        <button type="button" class="icon-btn sm" data-rm-up="${esc(it.id)}" aria-label="حذف الملف">×</button>
      </div>`).join('');
    list.querySelectorAll('[data-rm-up]').forEach((b) => {
      b.onclick = () => { uploadedItems = uploadedItems.filter((x) => x.id !== b.dataset.rmUp); updateUploadCounters(); };
    });
  }

  function handleIncomingFiles(fileList) {
    const files = Array.from(fileList || []);
    for (const file of files) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      let kind = 'file';
      if (file.type.startsWith('image/')) kind = 'image';
      else if (file.type.startsWith('audio/')) kind = 'audio';
      const currentCount = uploadedItems.filter((i) => i.kind === kind).length;
      const limit = kind === 'file' ? MAX_FILES : kind === 'image' ? MAX_IMAGES : MAX_AUDIO;
      if (currentCount >= limit) { toast(`وصلت للحد الأقصى (${limit}) لنوع ${kind}.`, 'warn'); continue; }
      uploadedItems.push({ id: `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, kind, name: file.name, size: file.size, ext: (ext || kind).toUpperCase().slice(0, 5), file });
    }
    updateUploadCounters();
    if (!$('lectureTitleInput').value.trim() && uploadedItems.length) {
      const cleanName = uploadedItems[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (cleanName) $('lectureTitleInput').value = cleanName;
    }
  }

  async function extractTextFromFile(item) {
    const f = item.file;
    const ext = item.ext.toLowerCase();
    if (ext === 'pdf' && window.pdfjsLib) {
      try {
        if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }
        const buf = await f.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
        let out = '';
        const maxPages = Math.min(pdf.numPages, 30);
        for (let p = 1; p <= maxPages; p++) {
          const page = await pdf.getPage(p);
          const content = await page.getTextContent();
          out += `\n${content.items.map((x) => x.str).join(' ')}\n`;
        }
        return out.trim();
      } catch (e) { return ''; }
    }
    if (ext === 'docx' && window.JSZip) {
      try {
        const buf = await f.arrayBuffer();
        const zip = await JSZip.loadAsync(buf);
        const xmlFile = zip.file('word/document.xml');
        if (!xmlFile) return '';
        const xml = await xmlFile.async('text');
        return xml.replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      } catch { return ''; }
    }
    if (['txt', 'md', 'csv', 'sql', 'json', 'html'].includes(ext)) {
      try { return (await f.text()).trim(); } catch { return ''; }
    }
    return '';
  }

  function compressImageToDataUrl(file) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const maxDim = 1280;
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          const scale = maxDim / Math.max(w, h);
          w = Math.round(w * scale); h = Math.round(h * scale);
        }
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  function buildLocalSmartLecture(title, text) {
    const clean = String(text || '').replace(/\r/g, '').trim();
    const rawBlocks = clean.split(/\n{2,}/).map((b) => b.trim()).filter((b) => b.length > 20);
    const chunks = [];
    let acc = '';
    for (const blk of (rawBlocks.length ? rawBlocks : [clean])) {
      if ((acc + '\n\n' + blk).length > 900 && acc) { chunks.push(acc.trim()); acc = blk; }
      else acc = acc ? `${acc}\n\n${blk}` : blk;
    }
    if (acc.trim()) chunks.push(acc.trim());

    const pages = chunks.slice(0, 10).map((ch, idx) => {
      const lines = ch.split('\n').map((l) => l.trim()).filter(Boolean);
      const firstLine = lines[0] || `القسم ${idx + 1}`;
      const isCode = /\b(SELECT|CREATE TABLE|INSERT INTO|UPDATE|DELETE FROM|FROM|WHERE|JOIN|PRIMARY KEY)\b/i.test(ch);
      const pageTitle = firstLine.length < 75 ? firstLine.replace(/^[-•*#\d.]+\s*/, '') : `النقطة الرئيسية ${idx + 1}`;
      const bullets = lines.filter((l) => l.length > 12 && l.length < 180).slice(0, 5).map((l) => l.replace(/^[-•*#]+\s*/, ''));
      return {
        title: pageTitle || `صفحة ${idx + 1}`,
        layout: isCode ? 'code' : (idx === 0 ? 'diagram' : 'concept'),
        paragraphs: [ch.replace(/\n+/g, ' ').slice(0, 520)],
        bullets: bullets.slice(0, 4),
        codeBlock: isCode ? ch.slice(0, 800) : '',
        table: null,
        diagramNodes: idx === 0 ? bullets.slice(0, 4).map((b) => b.slice(0, 28)) : [],
        analogy: '',
        examTrap: '',
        spokenScript: ch.replace(/\s+/g, ' ').slice(0, 420)
      };
    });

    if (!pages.length) {
      pages.push({
        title,
        layout: 'concept',
        paragraphs: ['تم حفظ المحاضرة بنجاح، لكن النص المستخرج كان قصيراً. الصق نص المحاضرة أو ارفع ملف PDF نصي للحصول على تقسيم أغنى وأسئلة أدق.'],
        bullets: ['تأكد إن ملف PDF فيه نص قابل للنسخ وليس صور ممسوحة فقط.'],
        codeBlock: '',
        table: null,
        diagramNodes: [],
        analogy: '',
        examTrap: '',
        spokenScript: 'تم حفظ المحاضرة ولكن النص كان قصيراً.'
      });
    }

    const questions = pages.slice(0, 6).map((p, i) => ({
      difficulty: i < 2 ? 'easy' : i < 4 ? 'medium' : 'hard',
      q: `أي فكرة رئيسية تمت تغطيتها في صفحة "${p.title}"؟`,
      options: [(p.bullets[0] || p.paragraphs[0] || p.title).slice(0, 95), 'موضوع غير مرتبط بهذه المحاضرة', 'تصميم واجهات خارج نطاق المادة', 'إعدادات شبكة غير مذكورة'],
      correctIndex: 0,
      explanation: `هذه النقطة مأخوذة مباشرة من "${p.title}".`
    }));

    return { title, subject: state.profile.track || 'مادة دراسية', summary: (pages[0]?.paragraphs?.[0] || '').slice(0, 170), sourceType: 'local', pages, questions };
  }

  function setProgress(pct, text) {
    $('processProgressBox').hidden = false;
    $('processProgressBar').style.width = `${Math.max(0, Math.min(100, pct))}%`;
    $('processProgressPct').textContent = `${Math.round(pct)}%`;
    $('processProgressText').textContent = text;
  }

  async function processNewLecture() {
    const btn = $('processLectureBtn');
    const typedText = $('lectureTextInput').value.trim();
    const typedTitle = $('lectureTitleInput').value.trim();
    const imageItems = uploadedItems.filter((i) => i.kind === 'image');
    const docItems = uploadedItems.filter((i) => i.kind === 'file');

    if (!typedText && !uploadedItems.length) { toast('ارفع ملف أو صورة أو الصق نص المحاضرة الأول!', 'warn'); return; }

    btn.disabled = true;
    $('studioSuccessBanner').hidden = true;
    let combinedText = typedText;
    const baseImages = [];

    try {
      for (let i = 0; i < docItems.length; i++) {
        setProgress(8 + (i / Math.max(1, docItems.length)) * 32, `جارٍ قراءة الملف ${i + 1} من ${docItems.length}: ${docItems[i].name}`);
        const t = await extractTextFromFile(docItems[i]);
        if (t) combinedText += `\n\n--- ${docItems[i].name} ---\n${t}`;
      }
      for (let i = 0; i < Math.min(3, imageItems.length); i++) {
        setProgress(42 + i * 5, `جارٍ تجهيز الصورة ${i + 1}...`);
        const dUrl = await compressImageToDataUrl(imageItems[i].file);
        if (dUrl) baseImages.push(dUrl);
      }

      const fallbackTitle = typedTitle || (uploadedItems[0]?.name ? uploadedItems[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() : '') || `محاضرة ${state.nextLectureNum}`;
      let result = null;
      let usedFallbackReason = '';

      setProgress(62, 'جارٍ تحليل المحاضرة وتوليد الصفحات والأسئلة بالذكاء الاصطناعي...');
      try {
        const res = await fetch('/api/lecture', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'structure', title: fallbackTitle, text: combinedText.slice(0, 17500), images: baseImages, lang: state.lang })
        });
        if (res.ok) result = await res.json();
        else { const e = await res.json().catch(() => ({})); usedFallbackReason = e?.error?.detail || `HTTP ${res.status}`; }
      } catch (e) { usedFallbackReason = e.message; }

      if (!result || !Array.isArray(result.pages) || !result.pages.length) {
        setProgress(85, 'الذكاء الاصطناعي مشغول — جارٍ التقسيم الذكي المحلي من النص الحقيقي...');
        result = buildLocalSmartLecture(fallbackTitle, combinedText || `محتوى من ${uploadedItems.map((x) => x.name).join('، ')}`);
      }

      const newLec = {
        id: `lec_${Date.now()}_${state.nextLectureNum++}`,
        title: result.title || fallbackTitle,
        subject: result.subject || state.profile.track || '',
        summary: result.summary || '',
        sourceType: result.sourceType || 'local',
        createdAt: new Date().toISOString().slice(0, 10),
        completedPages: [],
        notes: {},
        pages: result.pages,
        questions: result.questions || []
      };

      state.lectures.unshift(newLec);
      state.activeLectureId = newLec.id;
      currentPageIndex = 0;
      saveState();
      syncLectureToSupabase(newLec);

      uploadedItems = [];
      updateUploadCounters();
      $('lectureTitleInput').value = '';
      $('lectureTextInput').value = '';

      setProgress(100, 'تم بنجاح!');
      setTimeout(() => { $('processProgressBox').hidden = true; }, 700);

      const banner = $('studioSuccessBanner');
      banner.hidden = false;
      $('successBannerTitle').textContent = `تم تجهيز "${newLec.title}" بنجاح!`;
      $('successBannerMeta').textContent = `${newLec.pages.length} صفحات • ${newLec.questions.length} أسئلة • ${newLec.sourceType === 'ai' ? 'تحليل ذكاء اصطناعي' : `تقسيم ذكي محلي${usedFallbackReason ? ` (${usedFallbackReason})` : ''}`}`;
      banner.scrollIntoView({ behavior: 'smooth', block: 'center' });

      renderStudioLectures();
      renderDashboard();
      toast('تم إنشاء المحاضرة — اضغط "افتح الكتاب الآن"!', 'ok');
    } catch (e) {
      toast(`حصل خطأ أثناء المعالجة: ${e.message}`, 'err');
      $('processProgressBox').hidden = true;
    } finally { btn.disabled = false; }
  }

  function renderStudioLectures() {
    $('lecturesCountBadge').textContent = String(state.lectures.length);
    const box = $('studioLecturesList');
    if (!state.lectures.length) { box.innerHTML = '<p class="muted-note">مفيش محاضرات لسه. ارفع ملفك الأول على اليمين!</p>'; return; }
    box.innerHTML = state.lectures.map((l) => {
      const isAct = l.id === state.activeLectureId;
      const done = (l.completedPages || []).length;
      return `
        <article class="lec-card ${isAct ? 'is-active' : ''}">
          <div class="lec-card-head">
            <div>
              <h4 class="lec-title">${esc(l.title)}</h4>
              <div class="lec-meta"><span>${l.pages.length} صفحات</span><span>• ${l.questions?.length || 0} سؤال</span><span>• تم ${done}/${l.pages.length}</span><span>• ${esc(l.createdAt || '')}</span></div>
            </div>
            ${isAct ? '<span class="pill-badge">نشطة</span>' : ''}
          </div>
          <p class="lec-summary">${esc(l.summary || l.pages[0]?.paragraphs?.[0] || '')}</p>
          <div class="lec-actions">
            <div class="lec-actions-main">
              <button type="button" class="btn btn-primary btn-sm" data-act="book" data-id="${esc(l.id)}">افتح الكتاب</button>
              <button type="button" class="btn btn-secondary btn-sm" data-act="video" data-id="${esc(l.id)}">فيديو</button>
              <button type="button" class="btn btn-secondary btn-sm" data-act="quiz" data-id="${esc(l.id)}">امتحان</button>
              ${!isAct ? `<button type="button" class="btn btn-ghost btn-sm" data-act="activate" data-id="${esc(l.id)}">تفعيل</button>` : ''}
            </div>
            <button type="button" class="delete-btn" data-act="delete" data-id="${esc(l.id)}" aria-label="حذف المحاضرة">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14H6L5 6"></path><path d="M10 11v6M14 11v6"></path></svg>
              <span>حذف</span>
            </button>
          </div>
        </article>`;
    }).join('');

    box.querySelectorAll('[data-act]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.id;
        const act = btn.dataset.act;
        if (act === 'delete') {
          const lec = state.lectures.find((x) => x.id === id);
          pendingDeleteId = id;
          $('confirmModalText').textContent = `هل أنت متأكد من حذف محاضرة "${lec?.title || ''}" نهائياً؟`;
          $('confirmModal').hidden = false;
          return;
        }
        state.activeLectureId = id;
        saveState();
        if (act === 'activate') { renderStudioLectures(); toast('تم تفعيل المحاضرة.'); return; }
        if (act === 'book') { currentPageIndex = 0; navigateTo('book'); }
        if (act === 'video') navigateTo('video');
        if (act === 'quiz') navigateTo('quiz');
      };
    });
  }

  function toggleAudioRecording() {
    const btn = $('recordAudioBtn');
    const label = $('recordBtnLabel');
    const timer = $('recordTimer');
    const hint = $('recordHint');

    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
      if (speechRec) { try { speechRec.stop(); } catch {} speechRec = null; }
      clearInterval(recordTimerInt);
      btn.classList.remove('is-recording');
      label.textContent = 'تسجيل صوتي مباشر';
      timer.hidden = true;
      hint.textContent = 'تم حفظ التسجيل وإضافته للمرفقات.';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('المتصفح لا يدعم تسجيل المايك في هذه الصفحة.', 'err'); return; }

    navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
      recordChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => { if (e.data.size) recordChunks.push(e.data); };
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordChunks, { type: 'audio/webm' });
        const file = new File([blob], `تسجيل_${new Date().toLocaleTimeString('en-GB').replace(/:/g, '-')}.webm`, { type: 'audio/webm' });
        handleIncomingFiles([file]);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorder.start();

      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          speechRec = new SR();
          speechRec.lang = state.lang === 'en' ? 'en-US' : 'ar-EG';
          speechRec.continuous = true;
          speechRec.interimResults = false;
          speechRec.onresult = (ev) => {
            let txt = '';
            for (let i = ev.resultIndex; i < ev.results.length; i++) {
              if (ev.results[i].isFinal) txt += ev.results[i][0].transcript + ' ';
            }
            if (txt.trim()) {
              const ta = $('lectureTextInput');
              ta.value = (ta.value ? ta.value + '\n' : '') + txt.trim();
            }
          };
          speechRec.start();
        } catch {}
      }
      recordStartTs = Date.now();
      btn.classList.add('is-recording');
      label.textContent = 'إيقاف التسجيل';
      timer.hidden = false;
      hint.textContent = SR ? 'جارٍ التسجيل والتفريغ التلقائي...' : 'جارٍ التسجيل...';
      recordTimerInt = setInterval(() => {
        const sec = Math.floor((Date.now() - recordStartTs) / 1000);
        timer.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      }, 500);
    }).catch(() => { toast('لم يتم السماح بالوصول للميكروفون.', 'err'); });
  }

  function populateLectureSelects() {
    ['bookLectureSelect', 'videoLectureSelect', 'quizLectureSelect'].forEach((id) => {
      const sel = $(id);
      if (!sel) return;
      sel.innerHTML = state.lectures.map((l) => `<option value="${esc(l.id)}" ${l.id === state.activeLectureId ? 'selected' : ''}>${esc(l.title)}</option>`).join('');
    });
  }

  function highlightMatch(rawText, q) {
    const s = String(rawText || '');
    if (!q) return esc(s);
    const safeQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(${safeQ})`, 'gi');
    return s.split(re).map((part, idx) => (idx % 2 === 1 ? `<mark>${esc(part)}</mark>` : esc(part))).join('');
  }

  function renderBook() {
    populateLectureSelects();
    const lec = getActiveLecture();
    if (!lec || !lec.pages.length) return;
    if (currentPageIndex >= lec.pages.length) currentPageIndex = 0;

    const doneSet = new Set(lec.completedPages || []);
    const pct = Math.round((doneSet.size / lec.pages.length) * 100);
    $('bookProgressText').textContent = `تمت مذاكرة ${doneSet.size} من ${lec.pages.length} صفحات (${pct}%)`;
    $('bookProgressFill').style.width = `${pct}%`;
    $('tocPageCount').textContent = `${lec.pages.length} ص`;

    const q = bookSearchQuery.trim();
    $('tocItems').innerHTML = lec.pages.map((p, idx) => {
      const isMatch = !q || JSON.stringify(p).toLowerCase().includes(q.toLowerCase());
      if (!isMatch) return '';
      const isDone = doneSet.has(idx);
      return `<button type="button" class="toc-item ${idx === currentPageIndex ? 'is-active' : ''} ${isDone ? 'is-done' : ''}" data-pg="${idx}"><span class="toc-num tabular">${isDone ? '✓' : idx + 1}</span><span class="toc-item-title">${esc(p.title)}</span></button>`;
    }).join('') || '<p class="muted-small">لا توجد نتائج مطابقة للبحث.</p>';

    $('tocItems').querySelectorAll('[data-pg]').forEach((b) => {
      b.onclick = () => { stopMainAudio(); currentPageIndex = Number(b.dataset.pg); renderBook(); };
    });

    const page = lec.pages[currentPageIndex];
    const isDone = doneSet.has(currentPageIndex);
    const savedNote = (lec.notes && lec.notes[currentPageIndex]) || '';
    const card = $('bookReaderCard');
    card.style.setProperty('--reader-size', `${state.readerFontScale}rem`);

    const parasHtml = (page.paragraphs || []).map((t) => `<p>${highlightMatch(t, q)}</p>`).join('');
    const bulletsHtml = (page.bullets && page.bullets.length) ? `<ul class="reader-bullets">${page.bullets.map((b) => `<li>${highlightMatch(b, q)}</li>`).join('')}</ul>` : '';
    const diagramHtml = (page.diagramNodes && page.diagramNodes.length) ? `<div class="diagram-flow">${page.diagramNodes.map((n, i) => `<div class="diagram-node">${esc(n)}</div>${i < page.diagramNodes.length - 1 ? '<span class="diagram-arrow">←</span>' : ''}`).join('')}</div>` : '';
    const codeHtml = page.codeBlock ? `<div class="code-card"><div class="code-card-head"><span>SQL / CODE</span><button type="button" class="btn btn-secondary btn-sm" id="copyCodeBtn">نسخ الكود</button></div><pre><code>${esc(page.codeBlock)}</code></pre></div>` : '';
    const tableHtml = (page.table && Array.isArray(page.table.headers) && Array.isArray(page.table.rows)) ? `<div class="reader-table-wrap"><table class="reader-table"><thead><tr>${page.table.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${page.table.rows.map((r) => `<tr>${r.map((c) => `<td>${highlightMatch(c, q)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const analogyHtml = page.analogy ? `<div class="callout-box"><strong>مثال من الواقع</strong><p>${highlightMatch(page.analogy, q)}</p></div>` : '';
    const trapHtml = page.examTrap ? `<div class="callout-box is-trap"><strong>مطب امتحان</strong><p>${highlightMatch(page.examTrap, q)}</p></div>` : '';

    card.innerHTML = `
      <div class="reader-head">
        <div>
          <span class="reader-kicker">${esc(lec.subject || 'محاضرة')} • صفحة ${currentPageIndex + 1} من ${lec.pages.length}</span>
          <h2 class="reader-title">${highlightMatch(page.title, q)}</h2>
        </div>
        <div class="reader-head-actions">
          <button type="button" class="btn ${isDone ? 'btn-outline-gold' : 'btn-secondary'} btn-sm" id="togglePageDoneBtn">${isDone ? '✓ تمت المذاكرة' : 'تحديد كمقروءة'}</button>
        </div>
      </div>
      <div class="reader-prose">${parasHtml}${diagramHtml}${bulletsHtml}${codeHtml}${tableHtml}${analogyHtml}${trapHtml}</div>
      <div class="notes-box">
        <label class="form-label" for="pageNoteTextarea">ملاحظاتي الشخصية على الصفحة دي (تُحفظ تلقائياً)</label>
        <textarea class="form-textarea" id="pageNoteTextarea" rows="2" placeholder="اكتب تلخيصك أو نقطة مهمة عايز تفتكرها قبل اللجنة...">${esc(savedNote)}</textarea>
      </div>
      <div class="reader-nav-footer">
        <button type="button" class="btn btn-secondary" id="prevPageBtn" ${currentPageIndex === 0 ? 'disabled' : ''}>→ الصفحة السابقة</button>
        <span class="muted-small tabular">${currentPageIndex + 1} / ${lec.pages.length}</span>
        <button type="button" class="btn btn-primary" id="nextPageBtn" ${currentPageIndex >= lec.pages.length - 1 ? 'disabled' : ''}>الصفحة التالية ←</button>
      </div>`;

    $('togglePageDoneBtn').onclick = () => {
      lec.completedPages = Array.isArray(lec.completedPages) ? lec.completedPages : [];
      if (lec.completedPages.includes(currentPageIndex)) lec.completedPages = lec.completedPages.filter((x) => x !== currentPageIndex);
      else lec.completedPages.push(currentPageIndex);
      saveState();
      syncLectureToSupabase(lec);
      renderBook();
    };
    const copyBtn = $('copyCodeBtn');
    if (copyBtn) copyBtn.onclick = () => navigator.clipboard?.writeText(page.codeBlock).then(() => toast('تم نسخ الكود!'));
    let noteSyncTimer = null;
    $('pageNoteTextarea').oninput = (e) => {
      lec.notes = lec.notes || {};
      lec.notes[currentPageIndex] = e.target.value;
      saveState();
      clearTimeout(noteSyncTimer);
      noteSyncTimer = setTimeout(() => syncLectureToSupabase(lec), 900);
    };
    $('prevPageBtn').onclick = () => { if (currentPageIndex > 0) { stopMainAudio(); currentPageIndex--; renderBook(); } };
    $('nextPageBtn').onclick = () => { if (currentPageIndex < lec.pages.length - 1) { stopMainAudio(); currentPageIndex++; renderBook(); } };
  }

  const VIDEO_THEMES = {
    gold: { bg1: '#0a0906', bg2: '#1d170c', accent: '#e6be53', accent2: '#f7d97e', text: '#f6f2e8', muted: '#c7bd9f', card: 'rgba(25,21,13,0.88)', line: 'rgba(230,190,83,0.28)', capBg: 'rgba(8,7,5,0.82)' },
    chalk: { bg1: '#0f1c18', bg2: '#182c25', accent: '#f3f0e4', accent2: '#f6c86b', text: '#f8faf8', muted: '#bcd0c8', card: 'rgba(20,38,31,0.88)', line: 'rgba(243,240,228,0.22)', capBg: 'rgba(8,15,12,0.84)' },
    cyber: { bg1: '#070c17', bg2: '#0f1b33', accent: '#38bdf8', accent2: '#a78bfa', text: '#f0f7ff', muted: '#a5b9d6', card: 'rgba(13,22,42,0.88)', line: 'rgba(56,189,248,0.26)', capBg: 'rgba(5,9,18,0.84)' },
    emerald: { bg1: '#050d0a', bg2: '#0d2119', accent: '#3ecf8e', accent2: '#9ae6b4', text: '#eefaf4', muted: '#a7cbb9', card: 'rgba(12,30,22,0.88)', line: 'rgba(62,207,142,0.26)', capBg: 'rgba(4,10,8,0.84)' },
    paper: { bg1: '#f4efe4', bg2: '#e7dfd0', accent: '#8e6109', accent2: '#2d2415', text: '#1d1810', muted: '#5a4f3b', card: 'rgba(255,252,246,0.92)', line: 'rgba(142,97,9,0.24)', capBg: 'rgba(29,24,16,0.88)' },
    sunset: { bg1: '#150a0c', bg2: '#2d1418', accent: '#fb923c', accent2: '#fbbf24', text: '#fff5ef', muted: '#d8b7ac', card: 'rgba(38,17,20,0.88)', line: 'rgba(251,146,60,0.28)', capBg: 'rgba(18,7,9,0.84)' }
  };

  function seedParticles() {
    videoParticles = Array.from({ length: 28 }, () => ({ x: Math.random() * 1280, y: Math.random() * 720, r: 1.5 + Math.random() * 3, vx: (Math.random() - 0.5) * 14, vy: -6 - Math.random() * 14, a: 0.08 + Math.random() * 0.22 }));
  }

  function initVideoView() {
    populateLectureSelects();
    const lec = getActiveLecture();
    if (!lec || !lec.pages.length) return;
    if (videoSceneIdx >= lec.pages.length) videoSceneIdx = 0;
    if (!videoParticles.length) seedParticles();
    renderSceneStrip(lec);
    drawVideoFrame(0);
    updateVideoMeta(lec);
  }

  function renderSceneStrip(lec) {
    $('videoSceneStrip').innerHTML = lec.pages.map((p, i) => `<button type="button" class="scene-thumb ${i === videoSceneIdx ? 'is-active' : ''}" data-sc="${i}"><span>مشهد ${i + 1} • ${esc(p.layout)}</span><strong>${esc(p.title)}</strong></button>`).join('');
    $('videoSceneStrip').querySelectorAll('[data-sc]').forEach((b) => {
      b.onclick = () => {
        const wasPlaying = videoPlaying;
        pauseVideo();
        videoSceneIdx = Number(b.dataset.sc);
        videoElapsed = 0;
        renderSceneStrip(lec);
        drawVideoFrame(0);
        updateVideoMeta(lec);
        if (wasPlaying) playVideo();
      };
    });
  }

  function fmtSec(s) {
    const n = Math.max(0, Math.floor(s));
    return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  }

  function updateVideoMeta(lec) {
    $('videoSceneBadge').textContent = `مشهد ${videoSceneIdx + 1} / ${lec.pages.length}`;
    $('videoTimeCurrent').textContent = fmtSec(videoElapsed);
    $('videoTimeTotal').textContent = fmtSec(videoDuration);
    $('videoScrubber').value = String(videoDuration > 0 ? Math.min(100, (videoElapsed / videoDuration) * 100) : 0);
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawVideoFrame(tSec) {
    const canvas = $('videoCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = 1280, H = 720;
    const lec = getActiveLecture();
    const page = lec?.pages?.[videoSceneIdx];
    if (!page) return;
    const th = VIDEO_THEMES[state.videoStyle] || VIDEO_THEMES.gold;
    const progress = videoDuration > 0 ? Math.min(1, tSec / videoDuration) : 0;

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, th.bg1);
    g.addColorStop(1, th.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = th.line;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.25;
    for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.globalAlpha = 1;

    if (!reducedMotion) {
      for (const p of videoParticles) {
        const px = (p.x + p.vx * tSec * 0.6 + W * 2) % W;
        const py = (p.y + p.vy * tSec * 0.6 + H * 2) % H;
        ctx.fillStyle = th.accent;
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const rad = ctx.createRadialGradient(W * 0.85, H * 0.14, 10, W * 0.85, H * 0.14, 340);
    rad.addColorStop(0, th.accent + '2b');
    rad.addColorStop(1, 'transparent');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, 0, W, 6);
    ctx.fillStyle = th.accent;
    ctx.fillRect(W - W * progress, 0, W * progress, 6);

    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.fillStyle = th.accent;
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText('MODX ACADEMY', W - 56, 56);

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = th.muted;
    ctx.font = '700 22px "Cairo", sans-serif';
    ctx.fillText(`${lec.subject || 'محاضرة'}  •  المشهد ${videoSceneIdx + 1} من ${lec.pages.length}`, W - 56, 104);

    ctx.globalAlpha = Math.min(1, tSec / 0.5 + 0.2);
    ctx.fillStyle = th.accent;
    drawRoundedRect(ctx, W - 56 - 110, 122, 110, 6, 3);
    ctx.fill();

    ctx.fillStyle = th.text;
    ctx.font = '800 44px "Cairo", sans-serif';
    const titleLines = wrapCanvasText(ctx, page.title, W - 130).slice(0, 2);
    titleLines.forEach((ln, idx) => ctx.fillText(ln, W - 56, 178 + idx * 54));
    ctx.globalAlpha = 1;

    const bodyTop = 178 + titleLines.length * 54 + 18;

    if (page.layout === 'code' && page.codeBlock) {
      drawRoundedRect(ctx, 72, bodyTop, W - 144, 300, 18);
      ctx.fillStyle = '#0c0f15'; ctx.fill();
      ctx.strokeStyle = th.accent; ctx.lineWidth = 2; ctx.stroke();
      ['#ef4444', '#f59e0b', '#10b981'].forEach((col, i) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(106 + i * 22, bodyTop + 26, 6, 0, Math.PI * 2); ctx.fill(); });
      ctx.direction = 'ltr'; ctx.textAlign = 'left'; ctx.fillStyle = '#e2e8f0'; ctx.font = '500 22px "JetBrains Mono", monospace';
      const codeLines = page.codeBlock.split('\n');
      const revealChars = Math.floor(page.codeBlock.length * Math.min(1, Math.max(0.25, progress * 1.45)));
      let used = 0;
      codeLines.slice(0, 9).forEach((ln, i) => {
        if (used >= revealChars) return;
        ctx.fillText(ln.slice(0, Math.max(0, revealChars - used)), 102, bodyTop + 72 + i * 28);
        used += ln.length + 1;
      });
    } else if (page.layout === 'diagram' && page.diagramNodes?.length) {
      const nodes = page.diagramNodes.slice(0, 4);
      const boxW = 240, boxH = 128, gap = 44;
      const totalW = nodes.length * boxW + (nodes.length - 1) * gap;
      const startX = (W + totalW) / 2 - boxW;
      const cy = bodyTop + 70;
      nodes.forEach((n, i) => {
        const a = Math.max(0, Math.min(1, (progress - i * 0.14) / 0.15 + 0.15));
        const x = startX - i * (boxW + gap);
        ctx.globalAlpha = a;
        drawRoundedRect(ctx, x, cy, boxW, boxH, 18);
        ctx.fillStyle = th.card; ctx.fill();
        ctx.strokeStyle = th.accent; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.direction = 'rtl'; ctx.textAlign = 'center';
        ctx.fillStyle = th.accent; ctx.font = '800 22px "Cairo", sans-serif';
        ctx.fillText(`${i + 1}`, x + boxW / 2, cy + 36);
        ctx.fillStyle = th.text; ctx.font = '700 24px "Cairo", sans-serif';
        wrapCanvasText(ctx, n, boxW - 28).slice(0, 2).forEach((ln, li) => ctx.fillText(ln, x + boxW / 2, cy + 74 + li * 30));
        if (i < nodes.length - 1) { ctx.fillStyle = th.accent; ctx.font = '800 34px "Cairo", sans-serif'; ctx.fillText('←', x - gap / 2, cy + boxH / 2 + 10); }
      });
      ctx.globalAlpha = 1;
    } else if (page.layout === 'table' && page.table?.headers?.length) {
      const cols = page.table.headers.length;
      const tblW = W - 144, colW = tblW / cols, rowH = 54;
      drawRoundedRect(ctx, 72, bodyTop, tblW, rowH * (1 + Math.min(4, page.table.rows.length)), 16);
      ctx.fillStyle = th.card; ctx.fill();
      ctx.strokeStyle = th.line; ctx.lineWidth = 2; ctx.stroke();
      ctx.direction = 'rtl'; ctx.textAlign = 'center';
      ctx.fillStyle = th.accent; ctx.font = '800 24px "Cairo", sans-serif';
      page.table.headers.forEach((h, ci) => ctx.fillText(String(h).slice(0, 24), W - 72 - ci * colW - colW / 2, bodyTop + 36));
      page.table.rows.slice(0, 4).forEach((r, ri) => {
        ctx.globalAlpha = Math.max(0.1, Math.min(1, (progress - ri * 0.1) / 0.14 + 0.15));
        const ry = bodyTop + rowH * (ri + 1);
        ctx.strokeStyle = th.line; ctx.beginPath(); ctx.moveTo(72, ry); ctx.lineTo(W - 72, ry); ctx.stroke();
        ctx.fillStyle = th.text; ctx.font = '600 21px "Cairo", sans-serif';
        r.slice(0, cols).forEach((c, ci) => ctx.fillText(String(c).slice(0, 30), W - 72 - ci * colW - colW / 2, ry + 35));
      });
      ctx.globalAlpha = 1;
    } else {
      const isTrap = page.layout === 'trap';
      drawRoundedRect(ctx, 72, bodyTop, W - 144, 290, 20);
      ctx.fillStyle = th.card; ctx.fill();
      ctx.strokeStyle = isTrap ? '#f5b041' : th.accent; ctx.lineWidth = isTrap ? 3 : 2; ctx.stroke();
      const items = (page.bullets && page.bullets.length ? page.bullets : page.paragraphs || []).slice(0, 4);
      ctx.direction = 'rtl'; ctx.textAlign = 'right';
      items.forEach((item, i) => {
        ctx.globalAlpha = Math.max(0.1, Math.min(1, (progress - i * 0.12) / 0.15 + 0.15));
        const iy = bodyTop + 56 + i * 62;
        ctx.fillStyle = isTrap ? '#f5b041' : th.accent;
        ctx.beginPath(); ctx.arc(W - 112, iy - 7, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = th.text; ctx.font = '600 25px "Cairo", sans-serif';
        ctx.fillText(wrapCanvasText(ctx, item, W - 260)[0] || '', W - 134, iy);
      });
      ctx.globalAlpha = 1;
    }

    if ($('videoCaptionsToggle')?.checked) {
      const script = page.spokenScript || page.paragraphs?.[0] || '';
      const words = script.split(/\s+/).filter(Boolean);
      const activeWordIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
      const startW = Math.max(0, Math.floor(activeWordIdx / 11) * 11);
      const chunk = words.slice(startW, startW + 11).join(' ');
      if (chunk) {
        drawRoundedRect(ctx, 90, H - 108, W - 180, 74, 16);
        ctx.fillStyle = th.capBg; ctx.fill();
        ctx.direction = 'rtl'; ctx.textAlign = 'center';
        ctx.fillStyle = state.videoStyle === 'paper' ? '#fff7e6' : th.text;
        ctx.font = '700 27px "Cairo", sans-serif';
        ctx.fillText(chunk, W / 2, H - 62);
      }
    }
  }

  function ensureVideoAudioRouting() {
    if (!videoAudioEl) { videoAudioEl = new Audio(); videoAudioEl.crossOrigin = 'anonymous'; }
    return videoAudioEl;
  }

  async function playVideo() {
    stopMainAudio();
    const lec = getActiveLecture();
    const page = lec?.pages?.[videoSceneIdx];
    if (!page) return;
    videoPlaying = true;
    $('videoPlayLabel').textContent = 'إيقاف مؤقت';

    const useAudio = $('videoAudioToggle').checked;
    videoAudioReady = false;
    $('videoAudioStatusBadge').textContent = useAudio ? 'صوت: جارٍ التحضير...' : 'صوت: مكتوم';

    if (useAudio) {
      const script = page.spokenScript || page.paragraphs?.join(' ') || page.title;
      try {
        const { blob, provider } = await fetchTtsBlob(script);
        if (!videoPlaying) return;
        const a = ensureVideoAudioRouting();
        if (a.dataset.url) URL.revokeObjectURL(a.dataset.url);
        const url = URL.createObjectURL(blob);
        a.dataset.url = url; a.src = url;
        a.playbackRate = Number($('videoSpeedSelect').value || 1);
        await new Promise((res) => { a.onloadedmetadata = () => res(); a.onerror = () => res(); setTimeout(res, 1800); });
        videoDuration = Number.isFinite(a.duration) && a.duration > 2 ? a.duration : 16;
        a.currentTime = Math.min(videoElapsed, Math.max(0, videoDuration - 0.5));
        await a.play();
        videoAudioReady = true;
        $('videoAudioStatusBadge').textContent = `صوت: ${provider.split(':')[0]}`;
      } catch (e) {
        videoAudioReady = false;
        videoDuration = Math.max(12, Math.min(28, ((page.spokenScript || '').split(/\s+/).length || 30) * 0.42));
        $('videoAudioStatusBadge').textContent = 'صوت: غير متاح (تشغيل بصري)';
      }
    } else {
      videoDuration = Math.max(10, Math.min(24, ((page.spokenScript || page.paragraphs?.[0] || '').split(/\s+/).length || 24) * 0.38));
    }

    videoLastTs = performance.now();
    const tick = (now) => {
      if (!videoPlaying) return;
      const spd = Number($('videoSpeedSelect').value || 1);
      if (videoAudioReady && videoAudioEl && !videoAudioEl.paused) videoElapsed = videoAudioEl.currentTime;
      else videoElapsed += ((now - videoLastTs) / 1000) * spd;
      videoLastTs = now;
      drawVideoFrame(videoElapsed);
      updateVideoMeta(lec);

      if (videoElapsed >= videoDuration) {
        if (videoSceneIdx < lec.pages.length - 1) {
          videoSceneIdx++; videoElapsed = 0; renderSceneStrip(lec);
          if (videoAudioEl) videoAudioEl.pause();
          playVideo(); return;
        } else {
          pauseVideo();
          if (videoExporting && videoRecorder && videoRecorder.state === 'recording') videoRecorder.stop();
          return;
        }
      }
      videoRafId = requestAnimationFrame(tick);
    };
    videoRafId = requestAnimationFrame(tick);
  }

  function pauseVideo() {
    videoPlaying = false;
    $('videoPlayLabel').textContent = 'تشغيل العرض';
    if (videoRafId) cancelAnimationFrame(videoRafId);
    if (videoAudioEl) videoAudioEl.pause();
  }

  async function toggleExportWebm() {
    if (videoExporting && videoRecorder?.state === 'recording') { videoRecorder.stop(); return; }
    const canvas = $('videoCanvas');
    if (!canvas.captureStream || !window.MediaRecorder) { toast('متصفحك لا يدعم تصدير فيديو WebM مباشرة.', 'err'); return; }
    const lec = getActiveLecture();
    const stream = canvas.captureStream(30);
    if ($('videoAudioToggle').checked) {
      try {
        const a = ensureVideoAudioRouting();
        if (!videoAudioCtx) {
          videoAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
          videoAudioSource = videoAudioCtx.createMediaElementSource(a);
          videoAudioDest = videoAudioCtx.createMediaStreamDestination();
          videoAudioSource.connect(videoAudioDest);
          videoAudioSource.connect(videoAudioCtx.destination);
        }
        if (videoAudioCtx.state === 'suspended') await videoAudioCtx.resume();
        videoAudioDest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      } catch {}
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus') ? 'video/webm;codecs=vp9,opus' : 'video/webm';
    const chunks = [];
    videoRecorder = new MediaRecorder(stream, { mimeType: mime });
    videoRecorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    videoRecorder.onstop = () => {
      videoExporting = false;
      $('exportVideoText').textContent = 'تحميل الفيديو (WebM)';
      const blob = new Blob(chunks, { type: 'video/webm' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `modx-video-${(lec?.title || 'lecture').replace(/[^\w\u0600-\u06FF]+/g, '_')}.webm`;
      a.click();
      toast('تم تحميل الفيديو السينمائي (.webm)!', 'ok');
    };
    videoExporting = true;
    $('exportVideoText').textContent = 'إيقاف وحفظ الفيديو...';
    videoSceneIdx = 0; videoElapsed = 0;
    videoRecorder.start();
    toast('جارٍ تسجيل كل المشاهد وحفظها كفيديو — لا تغلق التبويب!', 'ok');
    playVideo();
  }

  function renderQuizView() {
    populateLectureSelects();
    const lec = getActiveLecture();
    const allQ = lec?.questions || [];
    quizQuestions = allQ.filter((q) => q.difficulty === quizDiff);
    if (!quizQuestions.length) quizQuestions = allQ.slice(0, 5);
    quizIdx = 0; quizScore = 0; quizWrong = []; quizAnswered = false;
    drawQuizQuestion();
  }

  function drawQuizQuestion() {
    const stage = $('quizStage');
    if (!quizQuestions.length) { stage.innerHTML = '<p class="muted-note">لا توجد أسئلة متاحة لهذه المحاضرة بعد.</p>'; return; }
    if (quizIdx >= quizQuestions.length) {
      const pct = Math.round((quizScore / quizQuestions.length) * 100);
      syncQuizToSupabase(getActiveLecture(), quizDiff, quizScore, quizQuestions.length);
      stage.innerHTML = `
        <div class="quiz-score-box">
          <div class="quiz-score-num tabular">${quizScore} / ${quizQuestions.length}</div>
          <h3>نتيجتك: ${pct}%</h3>
          <p class="muted-note">${pct >= 80 ? 'ممتاز يا بطل! مستوى جاهز للامتحان.' : 'شغل حلو — راجع الأسئلة اللي غلطت فيها وجرب تاني!'}</p>
          <div style="margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            ${quizWrong.length ? '<button type="button" class="btn btn-primary" id="retryWrongBtn">أعد الأسئلة الخاطئة فقط</button>' : ''}
            <button type="button" class="btn btn-secondary" id="restartFullQuizBtn">إعادة الاختبار كامل</button>
          </div>
        </div>`;
      if ($('retryWrongBtn')) $('retryWrongBtn').onclick = () => { quizQuestions = [...quizWrong]; quizIdx = 0; quizScore = 0; quizWrong = []; quizAnswered = false; drawQuizQuestion(); };
      $('restartFullQuizBtn').onclick = renderQuizView;
      return;
    }
    const q = quizQuestions[quizIdx];
    stage.innerHTML = `
      <div class="quiz-q-meta"><span>سؤال ${quizIdx + 1} من ${quizQuestions.length}</span><span>المستوى: ${quizDiff === 'easy' ? 'أساسي' : quizDiff === 'medium' ? 'متوسط' : 'امتحان نهائي'}</span></div>
      <h3 class="quiz-q-text">${esc(q.q)}</h3>
      <div class="quiz-options">${q.options.map((opt, oi) => `<button type="button" class="quiz-opt" data-oi="${oi}">${esc(opt)}</button>`).join('')}</div>
      <div id="quizFeedbackSlot"></div>`;

    stage.querySelectorAll('.quiz-opt').forEach((btn) => {
      btn.onclick = () => {
        if (quizAnswered) return;
        quizAnswered = true;
        const picked = Number(btn.dataset.oi);
        stage.querySelectorAll('.quiz-opt').forEach((b, bi) => {
          b.disabled = true;
          if (bi === q.correctIndex) b.classList.add('is-correct');
          else if (bi === picked) b.classList.add('is-wrong');
        });
        if (picked === q.correctIndex) quizScore++;
        else quizWrong.push(q);
        $('quizFeedbackSlot').innerHTML = `<div class="quiz-explain"><strong>${picked === q.correctIndex ? 'إجابة صحيحة!' : 'راجع النقطة دي:'}</strong> ${esc(q.explanation || '')}</div><div style="margin-top:14px;display:flex;justify-content:flex-end"><button type="button" class="btn btn-primary" id="nextQuizBtn">${quizIdx >= quizQuestions.length - 1 ? 'عرض النتيجة' : 'السؤال التالي ←'}</button></div>`;
        $('nextQuizBtn').onclick = () => { quizIdx++; quizAnswered = false; drawQuizQuestion(); };
      };
    });
  }

  function renderFocusStats() {
    $('focusTotalMins').textContent = `${state.stats.focusMinutes || 0} دقيقة`;
    $('focusSessionsCount').textContent = String(state.stats.focusSessions || 0);
    $('focusStreakCount').textContent = `${state.stats.streakDays || 1} يوم`;
    const m = Math.floor(focusRemainingSec / 60);
    const s = focusRemainingSec % 60;
    $('focusTimeDisplay').textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    $('focusRingFg').style.strokeDashoffset = String(603.18 * (1 - focusRemainingSec / Math.max(1, focusPresetMins * 60)));
  }

  function toggleAmbientNoise(enable) {
    if (!enable) { if (ambientCtx) { ambientCtx.close().catch(() => {}); ambientCtx = null; ambientNode = null; } return; }
    try {
      ambientCtx = new (window.AudioContext || window.webkitAudioContext)();
      const bufSize = ambientCtx.sampleRate * 2;
      const buffer = ambientCtx.createBuffer(1, bufSize, ambientCtx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 0.14;
      }
      ambientNode = ambientCtx.createBufferSource();
      ambientNode.buffer = buffer; ambientNode.loop = true;
      ambientNode.connect(ambientCtx.destination); ambientNode.start();
    } catch {}
  }

  function toggleFocusTimer() {
    if (focusRunning) { clearInterval(focusTimerInt); focusRunning = false; $('focusStartBtn').textContent = 'استكمال الجلسة'; return; }
    focusRunning = true;
    $('focusStartBtn').textContent = 'إيقاف مؤقت';
    focusTimerInt = setInterval(() => {
      if (focusRemainingSec <= 0) {
        clearInterval(focusTimerInt); focusRunning = false;
        state.stats.focusMinutes = (state.stats.focusMinutes || 0) + focusPresetMins;
        state.stats.focusSessions = (state.stats.focusSessions || 0) + 1;
        saveState();
        syncFocusToSupabase(focusPresetMins);
        focusRemainingSec = focusPresetMins * 60;
        $('focusStartBtn').textContent = 'ابدأ الجلسة';
        renderFocusStats();
        toast(`عاش! خلصت ${focusPresetMins} دقيقة تركيز!`, 'ok');
        return;
      }
      focusRemainingSec--; renderFocusStats();
    }, 1000);
  }

  function renderChatMessages() {
    const box = $('tutorMessages');
    if (!state.chatHistory.length) {
      const persona = state.voiceGender === 'female' ? 'دكتورة جيسي' : 'دكتور مودكس';
      box.innerHTML = `<div class="msg-bubble assistant">أهلاً يا ${esc(state.profile.name || 'بطل')}! أنا ${persona} ومتوصل بمحاضرتك الحالية. اسألني أي حاجة في الصفحة أو دوس على أي زر سريع فوق.</div>`;
      return;
    }
    box.innerHTML = state.chatHistory.map((m, i) => `<div class="msg-bubble ${m.role}">${esc(m.content)}${m.role === 'assistant' ? `<div><button type="button" class="msg-speak-btn" data-speak-idx="${i}">اسمع الإجابة</button></div>` : ''}</div>`).join('');
    box.scrollTop = box.scrollHeight;
    box.querySelectorAll('[data-speak-idx]').forEach((b) => {
      b.onclick = () => { const msg = state.chatHistory[Number(b.dataset.speakIdx)]; if (msg) playMainTts(msg.content, `chat_${b.dataset.speakIdx}`); };
    });
  }

  async function sendTutorMessage(text) {
    const msg = String(text || '').trim();
    if (!msg) return;
    const lec = getActiveLecture();
    const pg = lec?.pages?.[currentPageIndex];
    const context = lec ? `المحاضرة: ${lec.title}\nالصفحة الحالية (${pg?.title || ''}):\n${(pg?.paragraphs || []).join('\n')}\n${(pg?.bullets || []).join('\n')}\n${pg?.examTrap || ''}` : '';

    state.chatHistory.push({ role: 'user', content: msg });
    saveState(); renderChatMessages();
    $('tutorInput').value = '';

    const box = $('tutorMessages');
    const pending = document.createElement('div');
    pending.className = 'msg-bubble assistant';
    pending.textContent = 'جارٍ التفكير...';
    box.appendChild(pending); box.scrollTop = box.scrollHeight;

    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, context, history: state.chatHistory.slice(-6), gender: state.voiceGender, studentName: state.profile.name, lang: state.lang })
      });
      if (!r.ok) { const err = await r.json().catch(() => ({})); throw new Error(err?.error?.detail || `HTTP ${r.status}`); }
      const d = await r.json();
      state.chatHistory.push({ role: 'assistant', content: d.reply });
      saveState(); renderChatMessages();
    } catch (e) {
      pending.textContent = `مقدرش أرد دلوقتي (${e.message}). تأكد من إضافة GEMINI_API_KEY أو GROQ_API_KEY أو OPENROUTER_API_KEY على Vercel.`;
    }
  }

  function bindEvents() {
    document.querySelectorAll('.nav-item').forEach((b) => { b.onclick = () => navigateTo(b.dataset.view); });
    document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => navigateTo(b.dataset.go); });
    $('mobileMenuBtn').onclick = openMobileSidebar;
    $('sidebarBackdrop').onclick = closeMobileSidebar;

    $('themeBtn').onclick = cycleTheme;
    $('langToggleBtn').onclick = () => applyLang(state.lang === 'ar' ? 'en' : 'ar');
    $('profileBtn').onclick = () => {
      $('profNameInput').value = state.profile.name || '';
      $('profAgeInput').value = state.profile.age || '';
      $('profTrackInput').value = state.profile.track || '';
      injectAuthPanelIntoProfileModal();
      renderAuthUI();
      $('profileModal').hidden = false;
    };
    $('saveProfileBtn').onclick = () => {
      state.profile.name = $('profNameInput').value.trim() || 'محمد';
      state.profile.age = $('profAgeInput').value.trim();
      state.profile.track = $('profTrackInput').value.trim() || 'نظم ومعلومات (MIS) • كلاس 12';
      saveState();
      syncProfileToSupabase();
      $('profileModal').hidden = true;
      renderDashboard();
      toast('تم حفظ بياناتك.');
    };
    document.querySelectorAll('[data-set-theme]').forEach((b) => { b.onclick = () => { applyTheme(b.dataset.setTheme); syncProfileToSupabase(); }; });

    $('exportBackupBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `modx-academy-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); toast('تم تحميل النسخة الاحتياطية.');
    };
    $('importBackupInput').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!Array.isArray(parsed.lectures)) throw new Error('ملف غير صالح');
        state = { ...structuredClone(DEFAULT_STATE), ...parsed };
        saveState(); renderDashboard(); renderStudioLectures();
        toast('تم استيراد محاضراتك بنجاح!');
      } catch { toast('ملف النسخة الاحتياطية غير صالح.', 'err'); }
      e.target.value = '';
    };

    $('voiceMaleBtn').onclick = () => { stopMainAudio(); state.voiceGender = 'male'; saveState(); applyVoiceUI(); };
    $('voiceFemaleBtn').onclick = () => { stopMainAudio(); state.voiceGender = 'female'; saveState(); applyVoiceUI(); };

    $('heroOpenBookBtn').onclick = () => { currentPageIndex = 0; navigateTo('book'); };
    $('welcomeAudioBtn').onclick = () => {
      const who = state.profile.name || 'محمد';
      const msg = state.voiceGender === 'female'
        ? `أهلاً يا ${who}، أنا دكتورة جيسي. جاهزة نذاكر محاضرتك خطوة بخطوة ونحل أسئلة الامتحان سوا!`
        : `أهلاً يا ${who}، أنا دكتور مودكس. ارفع ملفاتك وأنا هقسمهالك صفحات منظمة وفيديو سينمائي وأسئلة ذكية.`;
      playMainTts(msg, 'welcome');
    };
    $('dashRunHealthBtn').onclick = () => checkHealth(false);

    const openDiag = () => { $('diagModal').hidden = false; $('preferredProviderSelect').value = state.preferredProvider || 'auto'; updateCacheStats(); };
    $('openDiagBtn').onclick = openDiag;
    $('openDiagTopBtn').onclick = openDiag;
    $('runFullHealthBtn').onclick = runFullHealthDiag;
    $('runAudioTestBtn').onclick = runAudioLiveTest;
    $('preferredProviderSelect').onchange = (e) => { state.preferredProvider = e.target.value; saveState(); };
    $('clearAudioCacheBtn').onclick = clearAudioCache;
    document.querySelectorAll('[data-copy]').forEach((b) => { b.onclick = () => navigator.clipboard?.writeText(b.dataset.copy).then(() => toast(`تم نسخ ${b.dataset.copy}`)); });

    document.querySelectorAll('[data-close]').forEach((b) => { b.onclick = () => { $(b.dataset.close).hidden = true; }; });
    document.querySelectorAll('.modal-overlay').forEach((ov) => { ov.onclick = (e) => { if (e.target === ov) ov.hidden = true; }; });
    $('confirmCancelBtn').onclick = () => { pendingDeleteId = null; $('confirmModal').hidden = true; };
    $('confirmOkBtn').onclick = async () => {
      if (pendingDeleteId) {
        const target = state.lectures.find((l) => l.id === pendingDeleteId);
        const cloudId = target?.cloudId || (isUuid(pendingDeleteId) ? pendingDeleteId : null);
        if (cloudId && sbClient && sbUser) {
          try { await sbClient.from('lectures').delete().eq('id', cloudId).eq('user_id', sbUser.id); } catch {}
        }
        state.lectures = state.lectures.filter((l) => l.id !== pendingDeleteId);
        if (!state.lectures.length) state.lectures = [structuredClone(DEFAULT_LECTURE)];
        if (state.activeLectureId === pendingDeleteId) state.activeLectureId = state.lectures[0].id;
        pendingDeleteId = null;
        saveState(); renderStudioLectures(); renderDashboard();
        toast('تم حذف المحاضرة.');
      }
      $('confirmModal').hidden = true;
    };

    const dz = $('dropzone');
    dz.onclick = () => $('fileInput').click();
    dz.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('fileInput').click(); } };
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add('is-dragover'); };
    dz.ondragleave = () => dz.classList.remove('is-dragover');
    dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove('is-dragover'); handleIncomingFiles(e.dataTransfer.files); };
    $('fileInput').onchange = (e) => { handleIncomingFiles(e.target.files); e.target.value = ''; };
    $('recordAudioBtn').onclick = toggleAudioRecording;
    $('clearUploadsBtn').onclick = () => { uploadedItems = []; updateUploadCounters(); };
    $('processLectureBtn').onclick = processNewLecture;
    $('bannerOpenBookBtn').onclick = () => { currentPageIndex = 0; navigateTo('book'); };
    $('bannerOpenVideoBtn').onclick = () => navigateTo('video');
    $('bannerOpenQuizBtn').onclick = () => navigateTo('quiz');

    $('toggleTocBtn').onclick = () => $('bookLayout').classList.toggle('toc-hidden');
    $('bookLectureSelect').onchange = (e) => { stopMainAudio(); state.activeLectureId = e.target.value; currentPageIndex = 0; saveState(); renderBook(); };
    $('bookSearchInput').oninput = (e) => { bookSearchQuery = e.target.value; renderBook(); };
    $('fontIncBtn').onclick = () => { state.readerFontScale = Math.min(1.4, +(state.readerFontScale + 0.08).toFixed(2)); saveState(); renderBook(); };
    $('fontDecBtn').onclick = () => { state.readerFontScale = Math.max(0.86, +(state.readerFontScale - 0.08).toFixed(2)); saveState(); renderBook(); };
    $('bookPlayPageBtn').onclick = () => {
      const pg = getActiveLecture()?.pages?.[currentPageIndex];
      if (!pg) return;
      const script = pg.spokenScript || [...(pg.paragraphs || []), ...(pg.bullets || [])].join('. ');
      playMainTts(script, 'book', 'bookSpeedSelect', 'bookAudioProviderNote');
    };
    $('bookSpeedSelect').onchange = () => {
      const a = $('ttsAudio');
      if (a) a.playbackRate = Number($('bookSpeedSelect').value || 1);
    };
    $('bookToVideoBtn').onclick = () => { stopMainAudio(); videoSceneIdx = currentPageIndex; navigateTo('video'); };
    $('bookAskTutorBtn').onclick = () => {
      $('tutorDrawer').hidden = false;
      $('tutorContextLabel').textContent = `صفحة: ${getActiveLecture()?.pages?.[currentPageIndex]?.title || ''}`;
      renderChatMessages();
    };

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay').forEach((m) => m.hidden = true);
        $('tutorDrawer').hidden = true;
      }
      if (currentView === 'book' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) {
        const lec = getActiveLecture();
        if (e.key === 'ArrowLeft' && currentPageIndex < lec.pages.length - 1) { stopMainAudio(); currentPageIndex++; renderBook(); }
        if (e.key === 'ArrowRight' && currentPageIndex > 0) { stopMainAudio(); currentPageIndex--; renderBook(); }
      }
    });

    $('videoLectureSelect').onchange = (e) => { pauseVideo(); state.activeLectureId = e.target.value; videoSceneIdx = 0; videoElapsed = 0; saveState(); initVideoView(); };
    document.querySelectorAll('[data-style]').forEach((b) => {
      b.onclick = () => {
        state.videoStyle = b.dataset.style;
        saveState();
        document.querySelectorAll('[data-style]').forEach((x) => x.classList.toggle('is-active', x.dataset.style === state.videoStyle));
        drawVideoFrame(videoElapsed);
      };
    });
    $('videoPlayBtn').onclick = () => { if (videoPlaying) pauseVideo(); else playVideo(); };
    $('videoPrevBtn').onclick = () => {
      if (videoSceneIdx > 0) { pauseVideo(); videoSceneIdx--; videoElapsed = 0; renderSceneStrip(getActiveLecture()); drawVideoFrame(0); updateVideoMeta(getActiveLecture()); }
    };
    $('videoNextBtn').onclick = () => {
      const lec = getActiveLecture();
      if (videoSceneIdx < lec.pages.length - 1) { pauseVideo(); videoSceneIdx++; videoElapsed = 0; renderSceneStrip(lec); drawVideoFrame(0); updateVideoMeta(lec); }
    };
    $('videoRestartBtn').onclick = () => { pauseVideo(); videoSceneIdx = 0; videoElapsed = 0; renderSceneStrip(getActiveLecture()); drawVideoFrame(0); updateVideoMeta(getActiveLecture()); };
    $('videoScrubber').oninput = (e) => {
      videoElapsed = (Number(e.target.value) / 100) * videoDuration;
      if (videoAudioReady && videoAudioEl) videoAudioEl.currentTime = videoElapsed;
      drawVideoFrame(videoElapsed);
      updateVideoMeta(getActiveLecture());
    };
    $('videoSpeedSelect').onchange = () => { if (videoAudioEl) videoAudioEl.playbackRate = Number($('videoSpeedSelect').value || 1); };
    $('videoCaptionsToggle').onchange = () => drawVideoFrame(videoElapsed);
    $('videoFullscreenBtn').onclick = () => {
      const wrap = $('videoStageWrap');
      if (document.fullscreenElement) document.exitFullscreen();
      else wrap.requestFullscreen?.();
    };
    $('exportVideoBtn').onclick = toggleExportWebm;

    $('quizLectureSelect').onchange = (e) => { state.activeLectureId = e.target.value; saveState(); renderQuizView(); };
    $('quizDiffSeg').querySelectorAll('[data-diff]').forEach((b) => {
      b.onclick = () => {
        quizDiff = b.dataset.diff;
        $('quizDiffSeg').querySelectorAll('[data-diff]').forEach((x) => x.classList.toggle('is-active', x.dataset.diff === quizDiff));
        renderQuizView();
      };
    });
    $('quizRestartBtn').onclick = renderQuizView;

    $('focusPresetSeg').querySelectorAll('[data-mins]').forEach((b) => {
      b.onclick = () => {
        clearInterval(focusTimerInt);
        focusRunning = false;
        focusPresetMins = Number(b.dataset.mins);
        focusRemainingSec = focusPresetMins * 60;
        $('focusStartBtn').textContent = 'ابدأ الجلسة';
        $('focusPresetSeg').querySelectorAll('[data-mins]').forEach((x) => x.classList.toggle('is-active', Number(x.dataset.mins) === focusPresetMins));
        renderFocusStats();
      };
    });
    $('focusStartBtn').onclick = toggleFocusTimer;
    $('focusResetBtn').onclick = () => {
      clearInterval(focusTimerInt); focusRunning = false; focusRemainingSec = focusPresetMins * 60;
      $('focusStartBtn').textContent = 'ابدأ الجلسة'; renderFocusStats();
    };
    $('focusAmbientToggle').onchange = (e) => toggleAmbientNoise(e.target.checked);

    $('openTutorBtn').onclick = () => {
      const d = $('tutorDrawer');
      d.hidden = !d.hidden;
      if (!d.hidden) {
        $('tutorContextLabel').textContent = `متصل بـ: ${getActiveLecture()?.title || ''}`;
        renderChatMessages();
      }
    };
    $('closeTutorBtn').onclick = () => { $('tutorDrawer').hidden = true; };
    $('tutorChips').querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => sendTutorMessage(b.dataset.q); });
    $('tutorForm').onsubmit = (e) => { e.preventDefault(); sendTutorMessage($('tutorInput').value); };
  }

  function init() {
    applyTheme(state.theme);
    applyLang(state.lang);
    applyVoiceUI();
    document.querySelectorAll('[data-style]').forEach((x) => x.classList.toggle('is-active', x.dataset.style === state.videoStyle));
    bindEvents();
    renderDashboard();
    renderStudioLectures();
    updateUploadCounters();
    renderFocusStats();
    checkHealth(false);
    initSupabase();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
