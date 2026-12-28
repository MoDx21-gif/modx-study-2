/* ==========================================================
   مودكس أكاديمي | Modx Academy v2 — Frontend Engine
   Zero build step • Pure ES2020 • Local-first + IndexedDB TTS cache
   ========================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'modx_academy_v2_state';
  const AUDIO_DB_NAME = 'modx_tts_cache_v2';
  const AUDIO_STORE = 'clips';
  const MAX_FILES = 15;
  const MAX_IMAGES = 30;
  const MAX_AUDIO = 8;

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
        codeBlock: `CREATE TABLE Students (\n  StudentID   INT PRIMARY KEY,\n  FullName    VARCHAR(100) NOT NULL,\n  Email       VARCHAR(120) UNIQUE,\n  BirthDate   DATE,\n  Phone       VARCHAR(20)\n);\n\nCREATE TABLE Enrollments (\n  EnrollID    INT PRIMARY KEY,\n  StudentID   INT NOT NULL,\n  CourseCode  VARCHAR(15) NOT NULL,\n  FOREIGN KEY (StudentID) REFERENCES Students(StudentID)\n);`,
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
      el.style.opacity
