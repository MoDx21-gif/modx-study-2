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

  // ---------------- App State ----------------
  let state = loadState();
  let currentView = 'dashboard';
  let currentPageIndex = 0;
  let bookSearchQuery = '';
  let uploadedItems = []; // { id, kind: 'file'|'image'|'audio', name, size, ext, text, dataUrl, file }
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

  // Quiz state
  let quizDiff = 'easy';
  let quizQuestions = [];
  let quizIdx = 0;
  let quizScore = 0;
  let quizWrong = [];
  let quizAnswered = false;

  // Focus timer state
  let focusPresetMins = 25;
  let focusRemainingSec = 25 * 60;
  let focusTimerInt = null;
  let focusRunning = false;
  let ambientCtx = null;
  let ambientNode = null;

  // Video studio state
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
      // Update streak if new day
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

  // ---------------- Audio / TTS Engine ----------------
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
    if (videoAudioEl) {
      videoAudioEl.pause();
    }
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

  // ---------------- Health & Diagnostics ----------------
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

  // ---------------- Navigation & Themes ----------------
  const VIEW_TITLES = {
    ar: {
      dashboard: 'لوحة التحكم',
      studio: 'استوديو المحاضرات',
      book: 'الكتاب',
      video: 'الفيديو السينمائي',
      quiz: 'الامتحانات الذكية',
      focus: 'مؤقت التركيز'
    },
    en: {
      dashboard: 'Dashboard',
      studio: 'Lecture Studio',
      book: 'Book Reader',
      video: 'Cinematic Video',
      quiz: 'Smart Quizzes',
      focus: 'Focus Timer'
    }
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
    const idx = (order.indexOf(state.theme) + 1) % order.length;
    applyTheme(order[idx]);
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

  // ---------------- Dashboard Render ----------------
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
      b.onclick = () => {
        state.activeLectureId = b.dataset.openLec;
        currentPageIndex = 0;
        saveState();
        navigateTo('book');
      };
    });
  }

  // ---------------- Lecture Studio & File Parsing ----------------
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
    if (!uploadedItems.length) {
      list.hidden = true;
      list.innerHTML = '';
      return;
    }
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
      b.onclick = () => {
        uploadedItems = uploadedItems.filter((x) => x.id !== b.dataset.rmUp);
        updateUploadCounters();
      };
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
      if (currentCount >= limit) {
        toast(`وصلت للحد الأقصى (${limit}) لنوع ${kind}.`, 'warn');
        continue;
      }
      uploadedItems.push({
        id: `up_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        kind,
        name: file.name,
        size: file.size,
        ext: (ext || kind).toUpperCase().slice(0, 5),
        file
      });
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
          const line = content.items.map((x) => x.str).join(' ');
          out += `\n${line}\n`;
        }
        return out.trim();
      } catch (e) {
        return '';
      }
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
          w = Math.round(w * scale);
          h = Math.round(h * scale);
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
      if ((acc + '\n\n' + blk).length > 900 && acc) {
        chunks.push(acc.trim());
        acc = blk;
      } else {
        acc = acc ? `${acc}\n\n${blk}` : blk;
      }
    }
    if (acc.trim()) chunks.push(acc.trim());

    const pages = chunks.slice(0, 10).map((ch, idx) => {
      const lines = ch.split('\n').map((l) => l.trim()).filter(Boolean);
      const firstLine = lines[0] || `القسم ${idx + 1}`;
      const isCode = /\b(SELECT|CREATE TABLE|INSERT INTO|UPDATE|DELETE FROM|FROM|WHERE|JOIN|PRIMARY KEY)\b/i.test(ch);
      const pageTitle = firstLine.length < 75 ? firstLine.replace(/^[-•*#\d.]+\s*/, '') : `النقطة الرئيسية ${idx + 1}`;
      const bullets = lines.filter((l) => l.length > 12 && l.length < 180).slice(0, 5).map((l) => l.replace(/^[-•*#]+\s*/, ''));
      const paras = [ch.replace(/\n+/g, ' ').slice(0, 520)];
      return {
        title: pageTitle || `صفحة ${idx + 1}`,
        layout: isCode ? 'code' : (idx === 0 ? 'diagram' : 'concept'),
        paragraphs: paras,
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
        title: title,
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
      options: [
        (p.bullets[0] || p.paragraphs[0] || p.title).slice(0, 95),
        'موضوع غير مرتبط بهذه المحاضرة',
        'تصميم واجهات خارج نطاق المادة',
        'إعدادات شبكة غير مذكورة'
      ],
      correctIndex: 0,
      explanation: `هذه النقطة مأخوذة مباشرة من "${p.title}".`
    }));

    return {
      title,
      subject: state.profile.track || 'مادة دراسية',
      summary: (pages[0]?.paragraphs?.[0] || '').slice(0, 170),
      sourceType: 'local',
      pages,
      questions
    };
  }

  function setProgress(pct, text) {
    const box = $('processProgressBox');
    box.hidden = false;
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

    if (!typedText && !uploadedItems.length) {
      toast('ارفع ملف أو صورة أو الصق نص المحاضرة الأول!', 'warn');
      return;
    }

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

      const fallbackTitle = typedTitle
        || (uploadedItems[0]?.name ? uploadedItems[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() : '')
        || `محاضرة ${state.nextLectureNum}`;

      let result = null;
      let usedFallbackReason = '';

      setProgress(62, 'جارٍ تحليل المحاضرة وتوليد الصفحات والأسئلة بالذكاء الاصطناعي...');
      try {
        const res = await fetch('/api/lecture', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'structure',
            title: fallbackTitle,
            text: combinedText.slice(0, 17500),
            images: baseImages,
            lang: state.lang
          })
        });
        if (res.ok) {
          result = await res.json();
        } else {
          const e = await res.json().catch(() => ({}));
          usedFallbackReason = e?.error?.detail || `HTTP ${res.status}`;
        }
      } catch (e) {
        usedFallbackReason = e.message;
      }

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
    } finally {
      btn.disabled = false;
    }
  }

  function renderStudioLectures() {
    $('lecturesCountBadge').textContent = String(state.lectures.length);
    const box = $('studioLecturesList');
    if (!state.lectures.length) {
      box.innerHTML = '<p class="muted-note">مفيش محاضرات لسه. ارفع ملفك الأول على اليمين!</p>';
      return;
    }
    box.innerHTML = state.lectures.map((l) => {
      const isAct = l.id === state.activeLectureId;
      const done = (l.completedPages || []).length;
      return `
        <article class="lec-card ${isAct ? 'is-active' : ''}">
          <div class="lec-card-head">
            <div>
              <h4 class="lec-title">${esc(l.title)}</h4>
              <div class="lec-meta">
                <span>${l.pages.length} صفحات</span>
                <span>• ${l.questions?.length || 0} سؤال</span>
                <span>• تم ${done}/${l.pages.length}</span>
                <span>• ${esc(l.createdAt || '')}</span>
              </div>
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

  // ---------------- Live Audio Recording + SpeechRecognition ----------------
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

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('المتصفح لا يدعم تسجيل المايك في هذه الصفحة.', 'err');
      return;
    }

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
    }).catch(() => {
      toast('لم يتم السماح بالوصول للميكروفون.', 'err');
    });
  }

  // ---------------- Clean Interactive Book Reader ----------------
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
      return `
        <button type="button" class="toc-item ${idx === currentPageIndex ? 'is-active' : ''} ${isDone ? 'is-done' : ''}" data-pg="${idx}">
          <span class="toc-num tabular">${isDone ? '✓' : idx + 1}</span>
          <span class="toc-item-title">${esc(p.title)}</span>
        </button>`;
    }).join('') || '<p class="muted-small">لا توجد نتائج مطابقة للبحث.</p>';

    $('tocItems').querySelectorAll('[data-pg]').forEach((b) => {
      b.onclick = () => {
        stopMainAudio();
        currentPageIndex = Number(b.dataset.pg);
        renderBook();
      };
    });

    const page = lec.pages[currentPageIndex];
    const isDone = doneSet.has(currentPageIndex);
    const savedNote = (lec.notes && lec.notes[currentPageIndex]) || '';
    const card = $('bookReaderCard');
    card.style.setProperty('--reader-size', `${state.readerFontScale}rem`);

    const parasHtml = (page.paragraphs || []).map((t) => `<p>${highlightMatch(t, q)}</p>`).join('');
    const bulletsHtml = (page.bullets && page.bullets.length)
      ? `<ul class="reader-bullets">${page.bullets.map((b) => `<li>${highlightMatch(b, q)}</li>`).join('')}</ul>`
      : '';
    const diagramHtml = (page.diagramNodes && page.diagramNodes.length)
      ? `<div class="diagram-flow">${page.diagramNodes.map((n, i) => `<div class="diagram-node">${esc(n)}</div>${i < page.diagramNodes.length - 1 ? '<span class="diagram-arrow">←</span>' : ''}`).join('')}</div>`
      : '';
    const codeHtml = page.codeBlock
      ? `<div class="code-card"><div class="code-card-head"><span>SQL / CODE</span><button type="button" class="btn btn-secondary btn-sm" id="copyCodeBtn">نسخ الكود</button></div><pre><code>${esc(page.codeBlock)}</code></pre></div>`
      : '';
    const tableHtml = (page.table && Array.isArray(page.table.headers) && Array.isArray(page.table.rows))
      ? `<div class="reader-table-wrap"><table class="reader-table"><thead><tr>${page.table.headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${page.table.rows.map((r) => `<tr>${r.map((c) => `<td>${highlightMatch(c, q)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
      : '';
    const analogyHtml = page.analogy
      ? `<div class="callout-box"><strong>مثال من الواقع</strong><p>${highlightMatch(page.analogy, q)}</p></div>`
      : '';
    const trapHtml = page.examTrap
      ? `<div class="callout-box is-trap"><strong>مطب امتحان</strong><p>${highlightMatch(page.examTrap, q)}</p></div>`
      : '';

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

      <div class="reader-prose">
        ${parasHtml}
        ${diagramHtml}
        ${bulletsHtml}
        ${codeHtml}
        ${tableHtml}
        ${analogyHtml}
        ${trapHtml}
      </div>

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
      if (lec.completedPages.includes(currentPageIndex)) {
        lec.completedPages = lec.completedPages.filter((x) => x !== currentPageIndex);
      } else {
        lec.completedPages.push(currentPageIndex);
      }
      saveState();
      renderBook();
    };
    const copyBtn = $('copyCodeBtn');
    if (copyBtn) {
      copyBtn.onclick = () => {
        navigator.clipboard?.writeText(page.codeBlock).then(() => toast('تم نسخ الكود!'));
      };
    }
    $('pageNoteTextarea').oninput = (e) => {
      lec.notes = lec.notes || {};
      lec.notes[currentPageIndex] = e.target.value;
      saveState();
    };
    $('prevPageBtn').onclick = () => { if (currentPageIndex > 0) { stopMainAudio(); currentPageIndex--; renderBook(); } };
    $('nextPageBtn').onclick = () => { if (currentPageIndex < lec.pages.length - 1) { stopMainAudio(); currentPageIndex++; renderBook(); } };
  }

  // ---------------- Upgraded 1280×720 HD Cinematic Video Engine ----------------
  const VIDEO_THEMES = {
    gold: { bg1: '#0a0906', bg2: '#1d170c', accent: '#e6be53', accent2: '#f7d97e', text: '#f6f2e8', muted: '#c7bd9f', card: 'rgba(25,21,13,0.88)', line: 'rgba(230,190,83,0.28)', capBg: 'rgba(8,7,5,0.82)' },
    chalk: { bg1: '#0f1c18', bg2: '#182c25', accent: '#f3f0e4', accent2: '#f6c86b', text: '#f8faf8', muted: '#bcd0c8', card: 'rgba(20,38,31,0.88)', line: 'rgba(243,240,228,0.22)', capBg: 'rgba(8,15,12,0.84)' },
    cyber: { bg1: '#070c17', bg2: '#0f1b33', accent: '#38bdf8', accent2: '#a78bfa', text: '#f0f7ff', muted: '#a5b9d6', card: 'rgba(13,22,42,0.88)', line: 'rgba(56,189,248,0.26)', capBg: 'rgba(5,9,18,0.84)' },
    emerald: { bg1: '#050d0a', bg2: '#0d2119', accent: '#3ecf8e', accent2: '#9ae6b4', text: '#eefaf4', muted: '#a7cbb9', card: 'rgba(12,30,22,0.88)', line: 'rgba(62,207,142,0.26)', capBg: 'rgba(4,10,8,0.84)' },
    paper: { bg1: '#f4efe4', bg2: '#e7dfd0', accent: '#8e6109', accent2: '#2d2415', text: '#1d1810', muted: '#5a4f3b', card: 'rgba(255,252,246,0.92)', line: 'rgba(142,97,9,0.24)', capBg: 'rgba(29,24,16,0.88)' },
    sunset: { bg1: '#150a0c', bg2: '#2d1418', accent: '#fb923c', accent2: '#fbbf24', text: '#fff5ef', muted: '#d8b7ac', card: 'rgba(38,17,20,0.88)', line: 'rgba(251,146,60,0.28)', capBg: 'rgba(18,7,9,0.84)' }
  };

  function seedParticles() {
    videoParticles = Array.from({ length: 28 }, () => ({
      x: Math.random() * 1280,
      y: Math.random() * 720,
      r: 1.5 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 14,
      vy: -6 - Math.random() * 14,
      a: 0.08 + Math.random() * 0.22
    }));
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
    $('videoSceneStrip').innerHTML = lec.pages.map((p, i) => `
      <button type="button" class="scene-thumb ${i === videoSceneIdx ? 'is-active' : ''}" data-sc="${i}">
        <span>مشهد ${i + 1} • ${esc(p.layout)}</span>
        <strong>${esc(p.title)}</strong>
      </button>`).join('');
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
      if (ctx.measureText(test).width > maxWidth && cur) {
        lines.push(cur);
        cur = w;
      } else {
        cur = test;
      }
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
    for (let x = 0; x < W; x += 80) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 80) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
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

    ctx.fillStyle = 'rgba(255,25
