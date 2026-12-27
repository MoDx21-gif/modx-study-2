'use strict';
(function () {

/* ============ safe storage ============ */
var memory = {};
function safeGet(key, fallback) {
  try {
    if (Object.prototype.hasOwnProperty.call(memory, key)) return JSON.parse(memory[key]);
    var raw = window.localStorage.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch (e) { return fallback; }
}
function safeSet(key, value) {
  var raw;
  try { raw = JSON.stringify(value); } catch (e) { return false; }
  memory[key] = raw;
  try { window.localStorage.setItem(key, raw); return true; } catch (e) { return false; }
}

/* ============ helpers ============ */
function $(id) { return document.getElementById(id); }
function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function esc(v) {
  return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function norm(s) {
  return String(s || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
}
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

/* ============ translations ============ */
var T = {
ar: {
  appName: 'منصة MoDx للمراجعة الذكية', online: 'متصل', offline: 'غير متصل', demoStatus: 'وضع تجريبي: الخادم غير متاح',
  theme: 'المظهر', lightDark: 'تبديل فاتح / داكن', randomTheme: 'مظهر عشوائي',
  tabSetup: 'البداية', tabLectures: 'المحاضرات', tabChat: 'المساعد', tabQuiz: 'الاختبار', tabCards: 'البطاقات', tabHistory: 'مراجعاتي', tabTimer: 'المؤقت',
  profile: 'ملفك الدراسي', name: 'الاسم الكامل', namePh: 'اكتب اسمك', age: 'العمر', male: 'طالب', female: 'طالبة',
  genderAsk: 'صيغة المخاطبة', genderAuto: 'مقترحة من الاسم (يمكنك تغييرها)',
  curriculum: 'الدولة / المنهج', stage: 'المرحلة', duration: 'نظام الدراسة', grade: 'الصف / السنة', track: 'المسار / التخصص', term: 'الفصل الدراسي',
  major: 'التخصص الجامعي', course: 'موضوع أو اسم الدورة', coursePh: 'مثال: أساسيات البرمجة', style: 'أسلوب الشرح', choose: 'اختر',
  material: 'المادة', dropTitle: 'اضغط أو اسحب ملفات PDF هنا', dropHint: 'حتى 10 ملفات، كل ملف 3 ميجابايت كحد أقصى',
  lesson: 'أو اكتب اسم المادة / الدرس (بدون ملفات)', lessonPh: 'مثال: البناء الضوئي', privacy: 'تُرسل ملفاتك وبياناتك إلى خدمة ذكاء اصطناعي لإعداد المراجعة، فلا ترفع معلومات حساسة.',
  generate: 'أنشئ المراجعة', voice: 'الصوت', voiceMale: 'صوت رجالي', voiceFemale: 'صوت نسائي', speed: 'السرعة', welcome: '🔊 رسالة الترحيب',
  listen: '🔊 استمع', stop: '⏹ إيقاف', search: 'ابحث في المحاضرات والبطاقات', export: 'تصدير / طباعة', prevLesson: '⬅ الدرس السابق', nextLesson: 'الدرس التالي ➡', takeLessonExam: '📝 امتحان على الدرس {x}', finishCourse: '🎉 أنهيت جميع الدروس!' , studyingOn: '📖 بذاكر دلوقتي ({t})', studyingOff: '🚀 يلا نذاكر دلوقتي', pageOf: 'الدرس {x} من {y}', done: 'تم', markDone: 'علّم كمكتمل',
  progressDone: '{x} / {y} محاضرات مكتملة', showLinks: 'عرض روابط المصادر', hideLinks: 'إخفاء روابط المصادر', sources: 'المصادر',
  concepts: 'المفاهيم الأساسية', definitions: 'التعريفات', formulas: 'القوانين والصيغ', traps: 'فخاخ الامتحان', summary: 'الملخص',
  assistant: 'المساعد الدراسي', qPlan: 'خطة مذاكرة', qSimplify: 'بسّط الأجزاء الصعبة', qQuestions: 'أسئلة متوقعة', qLast: 'ملخص ليلة الامتحان',
  chatPh: 'اكتب سؤالك', send: 'إرسال', mic: 'الإدخال الصوتي', typing: 'جارٍ الكتابة…', chatHello: 'اسألني عن أي جزء في مادتك، أو استخدم الأزرار السريعة.',
  retry: 'إعادة الاختبار', score: 'النتيجة: {x} من {y} (أجبت {z})', tf: 'صح أم خطأ', mcq: 'اختيار من متعدد', t: 'صح', f: 'خطأ',
  flipHint: 'اضغط على البطاقة لقلبها.', question: 'سؤال', answer: 'الإجابة',
  recent: 'المراجعات الأخيرة', open: 'فتح', del: 'حذف', noHistory: 'لا توجد مراجعات محفوظة بعد.', empty: 'لا يوجد محتوى بعد. أنشئ مراجعة من صفحة البداية.', noMatch: 'لا توجد نتائج مطابقة.',
  focus: 'وقت التركيز (25 دقيقة)', brk: 'استراحة (5 دقائق)', start: 'ابدأ', pause: 'إيقاف مؤقت', reset: 'إعادة', skip: 'التالي',
  focusDone: 'انتهى وقت التركيز. خذ استراحة.', breakDone: 'انتهت الاستراحة. نكمل.',
  reading: 'قراءة الملف {x} من {y}…', batch: 'الدفعة {x} من {y}', searching: 'جارٍ البحث وإعداد المحاضرة…', ready: 'المراجعة جاهزة.',
  needInput: 'ارفع ملف PDF أو اكتب اسم الدرس.', tooMany: 'الحد الأقصى 10 ملفات.', notPdf: '{n}: ليس ملف PDF.', bigFile: '{n}: أكبر من 3 ميجابايت.',
  locked: '{n}: الملف محمي بكلمة مرور.', truncated: '{n}: الملف طويل، لُخّص الجزء الأول منه فقط.', failed: 'تعذر تلخيص: {n}',
  demoNote: 'إرشادات عامة / تجريبية: تعذر الوصول إلى خدمة الذكاء الاصطناعي، فهذا المحتوى ليس تلخيصاً لمادتك.',
  ungrounded: 'لم يُعثر على مرجع لهذا الموضوع، فراجع المعلومات مع كتابك المدرسي.', aiNote: 'محتوى مولّد بالذكاء الاصطناعي. راجعه مع كتابك.',
  e_offline: 'لا يوجد اتصال بالإنترنت.', e_no_backend: 'خدمة الذكاء الاصطناعي غير متاحة هنا.', e_no_key: 'خدمة الذكاء الاصطناعي غير مهيأة حالياً.',
  e_rate_limit: 'وصلنا لحد الطلبات. انتظر دقيقة ثم حاول مجدداً.', e_too_large: 'حجم الطلب أكبر من المسموح. استخدم ملفاً أصغر.', e_busy: 'الخادم مشغول. حاول بعد قليل.',
  e_timeout: 'استغرقت المعالجة وقتاً طويلاً. جرّب ملفات أقل.', e_bad_output: 'وصل رد غير مكتمل. حاول مرة أخرى.', e_bad_input: 'تعذرت قراءة المحتوى. تأكد من سلامة الملف.',
  e_blocked: 'رفضت الخدمة هذا المحتوى.', e_forbidden: 'الطلب غير مسموح من هذا الموقع.', e_bad_request: 'طلب غير صالح.', e_server: 'حدث خطأ في الخادم.',
  noVoice: 'لا يوجد صوت واضح لهذه اللغة على جهازك، لذلك لن نشغّل صوتاً مشوهاً.', tapAgain: 'المتصفح منع التشغيل التلقائي. اضغط "استمع" مرة أخرى.', preparing: 'جارٍ تجهيز الصوت…',
  micUnsupported: 'الإدخال الصوتي غير مدعوم في هذا المتصفح.', micBlocked: 'الميكروفون محظور. اسمح به من إعدادات المتصفح.', micNetwork: 'خدمة التعرف على الصوت محجوبة (شائع في Brave). اكتب سؤالك.', micNone: 'لم أسمع شيئاً. حاول مرة أخرى.',
  popup: 'تعذر التنزيل. اسمح بالتنزيلات ثم حاول.', exported: 'تم تنزيل الملف. افتحه ثم اختر طباعة / حفظ PDF.', print: 'طباعة / حفظ PDF'
},
en: {
  appName: 'MoDx Smart Study Platform', online: 'Online', offline: 'Offline', demoStatus: 'Demo mode: server unavailable',
  theme: 'Theme', lightDark: 'Toggle light / dark', randomTheme: 'Random theme',
  tabSetup: 'Start', tabLectures: 'Lectures', tabChat: 'Assistant', tabQuiz: 'Quiz', tabCards: 'Flashcards', tabHistory: 'Recent', tabTimer: 'Timer',
  profile: 'Your study profile', name: 'Full name', namePh: 'Type your name', age: 'Age', male: 'Male', female: 'Female',
  genderAsk: 'How should I address you?', genderAuto: 'Suggested from your name (you can change it)',
  curriculum: 'Country / curriculum', stage: 'Stage', duration: 'Programme length', grade: 'Grade / year', track: 'Track / specialization', term: 'Term',
  major: 'University major', course: 'Topic or course name', coursePh: 'e.g. Programming basics', style: 'Explanation style', choose: 'Choose',
  material: 'Material', dropTitle: 'Tap or drop PDF files here', dropHint: 'Up to 10 files, 3 MB each',
  lesson: 'Or type a subject / lesson name (no files)', lessonPh: 'e.g. Photosynthesis', privacy: 'Your files and profile are sent to an AI service to build the review, so do not upload sensitive information.',
  generate: 'Create review', voice: 'Voice', voiceMale: 'Male voice', voiceFemale: 'Female voice', speed: 'Speed', welcome: '🔊 Play Welcome',
  listen: '🔊 Listen', stop: '⏹ Stop', search: 'Search lectures and flashcards', export: 'Export / print', prevLesson: '⬅ Previous Lesson', nextLesson: 'Next Lesson ➡', takeLessonExam: '📝 Quiz on Lesson {x}', finishCourse: '🎉 You finished all lessons!', studyingOn: '📖 Studying ({t})', studyingOff: '🚀 Let’s Study Now', pageOf: 'Lesson {x} of {y}', done: 'Done', markDone: 'Mark as done',
  progressDone: '{x} / {y} lectures done', showLinks: 'Show source links', hideLinks: 'Hide source links', sources: 'Sources',
  concepts: 'Core concepts', definitions: 'Definitions', formulas: 'Formulas and rules', traps: 'Exam traps', summary: 'Summary',
  assistant: 'Study assistant', qPlan: 'Study Plan', qSimplify: 'Simplify Hard Parts', qQuestions: 'Expected Exam Questions', qLast: 'Last-Night Summary',
  chatPh: 'Type your question', send: 'Send', mic: 'Voice input', typing: 'Typing…', chatHello: 'Ask me about any part of your material, or use a quick button.',
  retry: 'Restart quiz', score: 'Score: {x} of {y} (answered {z})', tf: 'True or False', mcq: 'Multiple choice', t: 'True', f: 'False',
  flipHint: 'Tap a card to flip it.', question: 'Question', answer: 'Answer',
  recent: 'Recent reviews', open: 'Open', del: 'Delete', noHistory: 'No saved reviews yet.', empty: 'Nothing here yet. Create a review on the Start tab.', noMatch: 'No matches.',
  focus: 'Focus time (25 min)', brk: 'Break (5 min)', start: 'Start', pause: 'Pause', reset: 'Reset', skip: 'Skip',
  focusDone: 'Focus session finished. Take a break.', breakDone: 'Break is over. Back to it.',
  reading: 'Reading file {x} of {y}…', batch: 'Batch {x} of {y}', searching: 'Searching and building your lecture…', ready: 'Your review is ready.',
  needInput: 'Upload a PDF or type a lesson name.', tooMany: 'The limit is 10 files.', notPdf: '{n}: not a PDF file.', bigFile: '{n}: larger than 3 MB.',
  locked: '{n}: the file is password protected.', truncated: '{n}: long file, only the first part was summarized.', failed: 'Could not summarize: {n}',
  demoNote: 'General / demo guidance: the AI service could not be reached, so this is not a summary of your material.',
  ungrounded: 'No reference was found for this topic, so check the facts against your textbook.', aiNote: 'AI-generated content. Check it against your textbook.',
  e_offline: 'You are offline.', e_no_backend: 'The AI service is not available here.', e_no_key: 'The AI service is not set up right now.',
  e_rate_limit: 'Request limit reached. Wait a minute and try again.', e_too_large: 'The request is too large. Use a smaller file.', e_busy: 'The server is busy. Try again shortly.',
  e_timeout: 'Processing took too long. Try fewer files.', e_bad_output: 'The reply was incomplete. Please try again.', e_bad_input: 'The content could not be read. Check the file is not damaged.',
  e_blocked: 'The service declined this content.', e_forbidden: 'This request is not allowed from this site.', e_bad_request: 'Invalid request.', e_server: 'A server error occurred.',
  noVoice: 'Your device has no clear voice for this language, so no distorted audio will be played.', tapAgain: 'The browser blocked autoplay. Press Listen again.', preparing: 'Preparing audio…',
  micUnsupported: 'Voice input is not supported in this browser.', micBlocked: 'The microphone is blocked. Allow it in your browser settings.', micNetwork: 'Speech recognition is blocked (common in Brave). Please type instead.', micNone: 'I did not hear anything. Try again.',
  popup: 'Download failed. Allow downloads and try again.', exported: 'File downloaded. Open it and choose Print / Save as PDF.', print: 'Print / Save as PDF'
}
};

/* ============ state ============ */
var lang = safeGet('modx_lang', 'ar') === 'en' ? 'en' : 'ar';
var profile = safeGet('modx_profile', null) || {};
var voice = safeGet('modx_voice', null) || { gender: 'male', manual: false, rate: 1 };
var review = safeGet('modx_current', null);
var files = [], chat = [], busy = false, chatBusy = false, linksOpen = false, quizAnswers = {}, lessonQuizOpen = {}, lessonQuizAns = {}, currentPage = 0, tab = 'setup', backendDown = false, toastTimer;

function t(key, vars) {
  var s = T[lang][key] || T.en[key] || key;
  if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
  return s;
}
function toast(message) {
  var el = $('toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.hidden = true; }, 4500);
}

/* ============ themes ============ */
var THEMES = [
  ['light', 'ملكي نهاري (أبيض وذهبي)', 'Royal Light (White & Gold)', false, '#FAF7F2'],
  ['dark', 'ملكي داكن (أسود وذهبي)', 'Royal Dark (Black & Gold)', true, '#0F0E0C'],
  ['indigo', 'أبيض نيلي', 'Classic Indigo Light', false, '#ffffff'],
  ['indigo-dark', 'داكن نيلي', 'Classic Indigo Dark', true, '#111216'],
  ['sage', 'أخضر مريمي', 'Sage Emerald', false, '#f1f7f1'], ['ocean', 'أزرق المحيط', 'Ocean Blue', false, '#eef7fc'],
  ['sepia', 'بني دافئ', 'Warm Sepia', false, '#f7f0e1'], ['lavender', 'لافندر', 'Soft Lavender', false, '#f5f2fd'],
  ['peach', 'خوخي', 'Warm Peach', false, '#fff4ee'], ['navy', 'كحلي ليلي', 'Midnight Navy', true, '#0b1224'],
  ['slate', 'رمادي داكن', 'Dark Slate', true, '#161b22'], ['forest', 'غابة عميقة', 'Deep Forest', true, '#0c1912'],
  ['espresso', 'إسبريسو', 'Warm Espresso', true, '#1b130f'], ['plum', 'برقوقي ملكي', 'Royal Plum', true, '#180f20']
];
function themeInfo(id) { return THEMES.filter(function (x) { return x[0] === id; })[0]; }
function setTheme(id) {
  var info = themeInfo(id) || THEMES[0];
  document.documentElement.setAttribute('data-theme', info[0]);
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', info[4]);
  $('themeSel').value = info[0];
  if ($('modeBtn')) $('modeBtn').textContent = info[3] ? '☀️' : '🌙';
  safeSet('modx_theme', info[0]);
  safeSet(info[3] ? 'modx_lastDark' : 'modx_lastLight', info[0]);
}

/* ============ curriculum data ============ */
function o(id, ar, en) { return { id: id, ar: ar, en: en }; }
var ORD_M = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس'];
var ORD_F = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة'];
function grades(n, arFn, enWord) {
  var out = [];
  for (var i = 1; i <= n; i++) out.push(o(String(i), arFn(i), (enWord || 'Grade') + ' ' + i));
  return out;
}
var CURRICULA = [o('sa', 'المنهج السعودي', 'Saudi Arabia'), o('eg', 'المنهج المصري', 'Egypt'), o('int', 'عام / دولي / تعلم ذاتي', 'General / International / Self-Learning')];
var UNI = o('uni', 'الجامعة والدراسات العليا', 'University & Postgraduate');
var SELF = o('self', 'تعلم ذاتي / دورات', 'Self-Learning / Courses');
var STAGES = {
  sa: [o('kg', 'رياض الأطفال', 'Kindergarten / Early Learners'), o('elem', 'الابتدائي', 'Elementary (1–6)'), o('inter', 'المتوسط', 'Intermediate (1–3)'), o('high', 'الثانوي (نظام المسارات)', 'High School (Pathways)'), UNI, SELF],
  eg: [o('primary', 'الابتدائي', 'Primary (1–6)'), o('prep', 'الإعدادي', 'Preparatory (1–3)'), o('secondary', 'الثانوي العام', 'General Secondary'), o('azhar', 'الثانوي الأزهري', 'Al-Azhar Secondary'), o('tech', 'التعليم الفني والتكنولوجيا التطبيقية', 'Technical & Applied Tech Secondary'), UNI, SELF],
  int: [o('school', 'المدرسة', 'School'), UNI, SELF]
};
var TRACKS = {
  high: [o('general', 'المسار العام', 'General'), o('cs', 'علوم الحاسب والهندسة', 'Computer Science & Engineering'), o('health', 'الصحة والحياة', 'Health & Life'), o('business', 'إدارة الأعمال', 'Business Administration'), o('sharia', 'المسار الشرعي', 'Sharia')],
  secondary: [o('sci', 'علمي', 'Science'), o('sciBio', 'علمي علوم', 'Science (Biology)'), o('sciMath', 'علمي رياضة', 'Science (Mathematics)'), o('lit', 'أدبي', 'Literary')],
  azhar: [o('azSci', 'علمي أزهر', 'Azhar Scientific'), o('azLit', 'أدبي أزهر', 'Azhar Literary')],
  tech: [o('industrial', 'صناعي', 'Industrial'), o('commercial', 'تجاري', 'Commercial'), o('agri', 'زراعي', 'Agricultural'), o('hotel', 'فندقي', 'Hospitality'), o('applied', 'تكنولوجيا تطبيقية', 'Applied Technology'), o('nursing', 'تمريض فني', 'Technical Nursing')]
};
var DURATIONS = [o('3', 'نظام 3 سنوات', '3-year programme'), o('5', 'نظام 5 سنوات', '5-year programme')];
var T1 = o('t1', 'الفصل الدراسي الأول', 'Term 1'), T2 = o('t2', 'الفصل الدراسي الثاني', 'Term 2'), T3 = o('t3', 'الفصل الدراسي الثالث', 'Term 3'), SU = o('summer', 'الصيفي', 'Summer');
var MAJORS = [
  ['نظم المعلومات الإدارية', 'Management Information Systems (MIS)'], ['علوم الحاسب', 'Computer Science'], ['الذكاء الاصطناعي', 'Artificial Intelligence'], ['الهندسة', 'Engineering'],
  ['الطب', 'Medicine'], ['طب الأسنان', 'Dentistry'], ['الصيدلة', 'Pharmacy'], ['العلاج الطبيعي', 'Physical Therapy'], ['التمريض', 'Nursing'], ['التجارة وإدارة الأعمال', 'Business / Commerce'],
  ['القانون', 'Law'], ['الآداب', 'Arts'], ['اللغات', 'Languages'], ['التربية', 'Education'], ['العلوم', 'Science'], ['الإعلام', 'Media'], ['الفنون التطبيقية والجميلة', 'Applied / Fine Arts'],
  ['الزراعة', 'Agriculture'], ['الطب البيطري', 'Veterinary Medicine'], ['السياحة والفنادق', 'Tourism & Hospitality'], ['الاقتصاد والعلوم السياسية', 'Economics & Political Science']
];
function gradeOptions() {
  var s = profile.stage;
  if (s === 'kg') return [o('1', 'الروضة الأولى', 'KG 1'), o('2', 'الروضة الثانية', 'KG 2'), o('3', 'التمهيدي', 'KG 3')];
  if (s === 'elem' || s === 'primary') return grades(6, function (i) { return 'الصف ' + ORD_M[i - 1] + ' الابتدائي'; });
  if (s === 'inter') return grades(3, function (i) { return 'الصف ' + ORD_M[i - 1] + ' المتوسط'; });
  if (s === 'prep') return grades(3, function (i) { return 'الصف ' + ORD_M[i - 1] + ' الإعدادي'; });
  if (s === 'high' || s === 'secondary' || s === 'azhar') return grades(3, function (i) { return 'السنة ' + ORD_F[i - 1] + ' الثانوية'; }, 'Year');
  if (s === 'tech') return grades(profile.duration === '5' ? 5 : 3, function (i) { return 'السنة ' + ORD_F[i - 1]; }, 'Year');
  if (s === 'school') return grades(12, function (i) { return 'الصف ' + i; });
  if (s === 'uni') return grades(6, function (i) { return 'السنة ' + ORD_F[i - 1]; }, 'Year').concat([o('intern', 'سنة الامتياز', 'Internship'), o('diploma', 'دبلوم', 'Diploma'), o('masters', 'ماجستير', "Master's"), o('phd', 'دكتوراه', 'PhD')]);
  return [];
}
function termOptions() {
  if (!profile.stage || profile.stage === 'self') return [];
  if (profile.stage === 'uni' || profile.curriculum !== 'eg') return [T1, T2, T3, SU];
  return [T1, T2, SU];
}
var STYLES = [o('simple', 'مصري مبسط', 'Simple & Friendly'), o('formal', 'عربي فصيح', 'Academic'), o('exam', 'تركيز امتحانات', 'Exam Focus')];
function fill(id, options, value, noBlank) {
  var el = $(id);
  el.innerHTML = (noBlank ? '' : '<option value="">' + esc(t('choose')) + '</option>') +
    options.map(function (x) { return '<option value="' + x.id + '">' + esc(x[lang]) + '</option>'; }).join('');
  el.value = options.some(function (x) { return x.id === value; }) ? value : (noBlank ? options[0].id : '');
  return el.value;
}
function renderProfile() {
  profile.curriculum = fill('curriculum', CURRICULA, profile.curriculum);
  var stages = STAGES[profile.curriculum] || [];
  profile.stage = fill('stage', stages, profile.stage);
  $('wStage').hidden = !stages.length;
  $('wDuration').hidden = profile.stage !== 'tech';
  if (profile.stage === 'tech') profile.duration = fill('duration', DURATIONS, profile.duration, true);
  var g = gradeOptions(), tr = TRACKS[profile.stage] || [], te = termOptions();
  profile.grade = g.length ? fill('grade', g, profile.grade) : '';
  profile.track = tr.length ? fill('track', tr, profile.track) : '';
  profile.term = te.length ? fill('term', te, profile.term) : '';
  $('wGrade').hidden = !g.length;
  $('wTrack').hidden = !tr.length;
  $('wTerm').hidden = !te.length;
  $('wMajor').hidden = profile.stage !== 'uni';
  $('wCourse').hidden = profile.stage !== 'self';
  profile.style = fill('style', STYLES, profile.style || 'simple', true);
  $('majors').innerHTML = MAJORS.map(function (m) { return '<option value="' + esc(m[lang === 'ar' ? 0 : 1]) + '"></option>'; }).join('');
  ['name', 'age', 'major', 'course'].forEach(function (k) { if (document.activeElement !== $(k)) $(k).value = profile[k] || ''; });
  renderGender();
}
function apiProfile() {
  function label(list, id) { var m = list.filter(function (x) { return x.id === id; })[0]; return m ? m.en : ''; }
  return {
    name: profile.name || '', gender: profile.gender || '', age: profile.age || '', style: profile.style,
    curriculum: label(CURRICULA, profile.curriculum), stage: label(STAGES[profile.curriculum] || [], profile.stage),
    grade: label(gradeOptions(), profile.grade), track: label(TRACKS[profile.stage] || [], profile.track), term: label(termOptions(), profile.term),
    major: profile.stage === 'uni' ? profile.major || '' : profile.stage === 'self' ? profile.course || '' : ''
  };
}

/* ============ gender hint ============ */
var FEMALE = 'فاطمه عائشه مريم نور نوره ساره سلمي ملك جني جنا حبيبه روان رنا رانيا ريم ريهام هدي هبه هاجر هند ياسمين يارا منه منار مي ميار شهد شيماء اسماء اسراء ايه ايمان امل اميره امنيه زينب خديجه رقيه لينا ليلي لمي دينا دعاء سميه سهيله سما فرح فريده ندي ندا نهي نادين نورهان رحمه بسمله تسنيم رغد غاده وفاء العنود الجوهره حصه لطيفه موضي مها منيره عبير شروق ضحي جودي جوري تالا ' +
  'sara sarah mariam maryam fatima aisha nour noura salma malak jana habiba rawan rana reem huda hana heba hagar hend yasmin yara menna mai shahd shaimaa asmaa esraa aya eman amira zeinab khadija lina layla dina doaa farah nada nadine rahma mary emma olivia sophia emily jessica jennifer linda elizabeth susan anna grace lily mia ava isabella charlotte amelia';
var MALE = 'محمد احمد محمود مصطفي علي عمر عمرو خالد يوسف ابراهيم اسماعيل حسن حسين طارق كريم سيف ياسين ادم مازن زياد انس معاذ بلال سعيد سعد فهد فيصل سلطان تركي بندر نايف ناصر صالح ماجد مشعل راكان ريان سلمان مروان وليد هشام هاني وائل ايمن اشرف شريف رامي سامح سامي باسم تامر عادل عصام علاء محمد حمزه اسامه طلحه معاويه عبيده قتيبه حذيفه عطيه جمعه خليفه ' +
  'mohamed mohammed muhammad ahmed ahmad mahmoud mostafa mustafa ali omar amr khaled youssef yousef ibrahim ismail hassan hussein tarek karim kareem seif yassin adam mazen ziad anas moaz belal saeed saad fahad faisal sultan turki nasser saleh majed salman marwan walid hisham hany wael sherif rami sami tamer adel hamza osama john david michael james robert william daniel mark peter joseph thomas george paul andrew noah liam ethan';
function nameSet(s) { var m = {}; norm(s).split(' ').forEach(function (n) { m[n] = 1; }); return m; }
var F_SET = nameSet(FEMALE), M_SET = nameSet(MALE);
function guessGender(name) {
  var raw = String(name || '').trim().split(/\s+/)[0] || '';
  var first = norm(raw);
  if (first.length < 2) return '';
  if (M_SET[first] || /^(عبد|abd)/.test(first)) return 'male';
  if (F_SET[first]) return 'female';
  if (/ة$/.test(raw)) return 'female';
  return '';
}
function renderGender() {
  all('[data-gender]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.gender === profile.gender)); });
  $('genderHint').textContent = profile.gender && !profile.genderManual ? t('genderAuto') : t('genderAsk');
  all('[data-voice]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.voice === voice.gender)); });
}

/* ============ API client ============ */
function apiError(code) { var e = new Error(code); e.code = code; return e; }
function setBackend(down) { backendDown = down; renderStatus(); }
async function api(path, body, opts) {
  opts = opts || {};
  var retries = opts.retries === undefined ? 2 : opts.retries;
  for (var attempt = 0; ; attempt++) {
    var error, controller = null, timer = null;
    try {
      if (navigator.onLine === false) throw apiError('offline');
      if (window.AbortController) { controller = new AbortController(); timer = setTimeout(function () { controller.abort(); }, 65000); }
      var res = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: controller ? controller.signal : undefined });
      var type = res.headers.get('content-type') || '';
      if (res.ok && opts.blob && type.indexOf('audio') === 0) { setBackend(false); return await res.blob(); }
      if (res.ok && !opts.blob && type.indexOf('json') >= 0) { setBackend(false); return await res.json(); }
      var code = '';
      if (type.indexOf('json') >= 0) { try { code = (await res.json()).error.code; } catch (e) { code = ''; } }
      if (!code) code = res.status === 413 ? 'too_large' : res.status === 429 ? 'rate_limit' : res.status === 504 ? 'timeout' :
        (res.ok || res.status === 404 || res.status === 405 || res.status === 501) ? 'no_backend' : 'busy';
      error = apiError(code);
    } catch (e) {
      error = e.code && typeof e.code === 'string' ? e : apiError(e.name === 'AbortError' ? 'timeout' : location.protocol === 'file:' ? 'no_backend' : navigator.onLine === false ? 'offline' : 'network');
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (attempt < retries && (error.code === 'busy' || error.code === 'rate_limit' || error.code === 'network')) {
      await sleep(error.code === 'rate_limit' ? 4000 * (attempt + 1) : 1200 * (attempt + 1));
      continue;
    }
    if (error.code === 'network') error = apiError('no_backend');
    if (isDown(error.code)) setBackend(true);
    throw error;
  }
}
function isDown(code) { return code === 'offline' || code === 'no_backend' || code === 'no_key'; }
function errorText(code) { return T[lang]['e_' + code] ? t('e_' + code) : t('e_server'); }

/* ============ PDF reading ============ */
var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
var pdfLoading = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (!pdfLoading) {
    pdfLoading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var timer = setTimeout(function () { reject(new Error('timeout')); }, 10000);
      s.src = PDFJS + 'pdf.min.js';
      s.onload = function () {
        clearTimeout(timer);
        if (!window.pdfjsLib) return reject(new Error('missing'));
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
        resolve(window.pdfjsLib);
      };
      s.onerror = function () { clearTimeout(timer); reject(new Error('blocked')); };
      document.head.appendChild(s);
    }).catch(function (e) { pdfLoading = null; throw e; });
  }
  return pdfLoading;
}
function readBase64(file) {
  return new Promise(function (resolve, reject) {
    var r = new FileReader();
    r.onload = function () { resolve(String(r.result).split(',')[1] || ''); };
    r.onerror = function () { reject(apiError('bad_input')); };
    r.readAsDataURL(file);
  });
}
/* Returns {name, text} for readable PDFs, or {name, data} so the server's multimodal model reads scans. */
async function prepareFile(file) {
  var item = { name: file.name, truncated: false };
  var data = await readBase64(file);
  if (data.indexOf('JVBER') !== 0) { var bad = apiError('notPdf'); throw bad; }
  try {
    var lib = await loadPdfJs();
    var task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
    var doc = await task.promise;
    var text = '', empty = 0, pages = Math.min(doc.numPages, 80);
    for (var i = 1; i <= pages; i++) {
      var content = await (await doc.getPage(i)).getTextContent();
      var line = content.items.map(function (x) { return x.str + (x.hasEOL ? '\n' : ' '); }).join('').trim();
      if (line.length < 30) empty++;
      text += line + '\n';
      if (text.length > 60000) break;
    }
    var truncated = text.length > 60000 || doc.numPages > 80;
    try { task.destroy(); } catch (e) { /* older builds */ }
    var shaped = (text.match(/[\uFB50-\uFDFF\uFE70-\uFEFF]/g) || []).length;
    var broken = (text.match(/\uFFFD/g) || []).length;
    var garbled = shaped > text.length * 0.3 || broken > text.length * 0.05;
    text = text.normalize('NFKC').trim();
    if (!garbled && text.length >= 200 && empty <= pages * 0.4) {
      item.text = text.slice(0, 60000);
      item.truncated = truncated;
      item.size = new Blob([item.text]).size;
      return item;
    }
  } catch (e) {
    if (e && e.name === 'PasswordException') throw apiError('locked');
    console.warn('PDF.js unavailable, sending the file to the server:', e && e.message);
  }
  item.data = data;
  item.size = file.size;
  return item;
}
/* First-fit decreasing: each batch stays under 2.5 MB raw and 3 files; a larger single file goes alone. */
function naturalCompare(a, b) {
  return String(a || '').localeCompare(String(b || ''), undefined, { numeric: true, sensitivity: 'base' });
}
function makeBatches(items) {
  // Keep files in natural PDF order (1, 2, 3...10) so lectures stay strictly ordered!
  var LIMIT = 2500000, batches = [], cur = [], curSize = 0;
  items.slice().sort(function (a, b) { return naturalCompare(a.name, b.name); }).forEach(function (item) {
    if (cur.length && (curSize + item.size > LIMIT || cur.length >= 3)) {
      batches.push(cur);
      cur = [];
      curSize = 0;
    }
    cur.push(item);
    curSize += item.size;
  });
  if (cur.length) batches.push(cur);
  return batches;
}

/* ============ demo content (clearly labelled, no facts or references invented) ============ */
function demoStudy(topic, excerpt, l) {
  var ar = l === 'ar';
  return {
    lectures: [{
      demo: true, file: topic,
      title: (ar ? 'دليل مذاكرة عام: ' : 'General study guide: ') + topic,
      summary: ar ? 'خطوات عامة لمذاكرة أي درس. طبّقها على كتابك أو ملفك.' : 'General steps for studying any lesson. Apply them to your book or file.',
      concepts: (ar ? ['اقرأ العناوين أولاً لتعرف خريطة الدرس', 'لخّص كل فقرة بكلماتك دون النظر', 'اسأل نفسك: لماذا؟ وكيف؟', 'راجع الدرس على فترات متباعدة']
        : ['Skim the headings first to map the lesson', 'Summarize each paragraph in your own words without looking', 'Ask yourself why and how', 'Revisit the lesson at spaced intervals'])
        .concat(excerpt ? [(ar ? 'مقتطف من ملفك: ' : 'Excerpt from your file: ') + excerpt] : []),
      definitions: [{ term: ar ? 'الاستدعاء النشط' : 'Active recall', meaning: ar ? 'أن تحاول تذكر المعلومة من ذاكرتك قبل النظر إلى الإجابة.' : 'Trying to retrieve information from memory before looking at the answer.' }],
      formulas: [],
      traps: ar ? ['الخلط بين فهم القراءة والقدرة على التذكر', 'تأجيل حل الأسئلة إلى ليلة الامتحان'] : ['Mistaking familiarity for being able to recall', 'Leaving practice questions to the last night']
    }],
    flashcards: [
      { lecture: 0, q: ar ? 'ما الاستدعاء النشط؟' : 'What is active recall?', a: ar ? 'محاولة التذكر قبل النظر إلى الإجابة.' : 'Retrieving from memory before checking.' },
      { lecture: 0, q: ar ? 'ما أول خطوة مع درس جديد؟' : 'What is the first step with a new lesson?', a: ar ? 'تصفح العناوين لرسم خريطة الدرس.' : 'Skim the headings to map it.' }
    ],
    quiz: [
      { type: 'tf', q: ar ? 'إعادة القراءة وحدها تكفي للتأكد من الحفظ.' : 'Rereading alone is enough to prove you remember.', answer: false, explanation: ar ? 'اختبر نفسك دون النظر لتتأكد.' : 'Test yourself without looking to be sure.' },
      { type: 'mcq', q: ar ? 'أي مما يلي استدعاء نشط؟' : 'Which of these is active recall?', options: ar ? ['تظليل السطور', 'كتابة ما تتذكره ثم مقارنته', 'إعادة قراءة الصفحة'] : ['Highlighting lines', 'Writing what you remember, then checking', 'Rereading the page'], answer: 1, explanation: ar ? 'لأنك تسترجع المعلومة من ذاكرتك.' : 'You retrieve the information yourself.' }
    ],
    sources: []
  };
}
async function wikiExtract(query, l) {
  try {
    var base = 'https://' + l + '.wikipedia.org';
    var found = await (await fetch(base + '/w/rest.php/v1/search/page?limit=1&q=' + encodeURIComponent(query))).json();
    var page = found && found.pages && found.pages[0];
    if (!page) return null;
    var sum = await (await fetch(base + '/api/rest_v1/page/summary/' + encodeURIComponent(page.key))).json();
    if (!sum.extract || sum.type === 'disambiguation') return null;
    return { text: sum.extract.replace(/(https?:\/\/|www\.)\S+/g, ''), source: { title: (l === 'ar' ? 'ويكيبيديا العربية: ' : 'English Wikipedia: ') + sum.title, url: base + '/wiki/' + encodeURIComponent(page.key) } };
  } catch (e) { return null; }
}

/* ============ generation ============ */
function progress(text, ratio) {
  $('progress').hidden = text === null;
  if (text !== null) {
    $('progressText').textContent = text;
    $('progressFill').style.width = Math.max(6, Math.round(ratio * 100)) + '%';
  }
}
function genNotes(notes) {
  $('genMsg').innerHTML = notes.map(function (n) { return '<p class="note' + (n.error ? ' err' : '') + '">' + esc(n.text) + '</p>'; }).join('');
}
function merge(target, part) {
  var offset = target.lectures.length;
  (part.flashcards || []).forEach(function (c) { target.flashcards.push({ lecture: offset + (c.lecture || 0), q: c.q, a: c.a }); });
  (part.lectures || []).forEach(function (l) { target.lectures.push(l); });
  (part.quiz || []).forEach(function (q) { target.quiz.push(q); });
  (part.sources || []).forEach(function (s) { if (!target.sources.some(function (x) { return x.url === s.url; })) target.sources.push(s); });
}
async function generate() {
  if (busy) return;
  var query = $('query').value.trim();
  var notes = [];
  if (!files.length && !query) { genNotes([{ error: true, text: t('needInput') }]); return; }
  busy = true;
  $('goBtn').disabled = true;
  genNotes([]);
  var runLang = lang;
  var result = { id: Date.now().toString(36), date: new Date().toISOString(), lang: runLang, title: '', lectures: [], flashcards: [], quiz: [], sources: [], done: [], demo: false, grounded: true };
  try {
    if (files.length) {
      var items = [];
      for (var i = 0; i < files.length; i++) {
        progress(t('reading', { x: i + 1, y: files.length }), i / files.length * 0.3);
        try {
          var item = await prepareFile(files[i]);
          if (item.truncated) notes.push({ text: t('truncated', { n: item.name }) });
          items.push(item);
        } catch (e) {
          notes.push({ error: true, text: e.code === 'locked' || e.code === 'notPdf' ? t(e.code, { n: files[i].name }) : t('failed', { n: files[i].name }) });
        }
      }
      var queue = makeBatches(items), total = queue.length, stop = '';
      for (var b = 0; b < queue.length; b++) {
        var batch = queue[b];
        progress(t('batch', { x: b + 1, y: total }), 0.3 + 0.7 * (b / total));
        var names = batch.map(function (f) { return f.name; }).join('، ');
        var code = stop;
        if (!code) {
          try {
            var data = await api('/api/generate', { mode: 'pdf', lang: runLang, profile: apiProfile(), files: batch.map(function (f) { return f.data ? { name: f.name, data: f.data } : { name: f.name, text: f.text }; }) });
            merge(result, data);
            continue;
          } catch (e) {
            code = e.code;
            if ((code === 'bad_output' || code === 'timeout') && batch.length > 1) {
              batch.forEach(function (f) { queue.push([f]); });
              total = queue.length;
              continue;
            }
            if (isDown(code) || code === 'rate_limit') stop = code;
          }
        }
        if (isDown(code)) {
          result.demo = true;
          batch.forEach(function (f) { merge(result, demoStudy(f.name, f.text ? f.text.slice(0, 500) : '', runLang)); });
        } else {
          notes.push({ error: true, text: t('failed', { n: names }) + ' (' + errorText(code) + ')' });
        }
      }
      result.title = files.map(function (f) { return f.name.replace(/\.pdf$/i, ''); }).join('، ').slice(0, 90);
    } else {
      progress(t('searching'), 0.5);
      result.title = query;
      try {
        var out = await api('/api/generate', { mode: 'search', query: query, lang: runLang, profile: apiProfile() });
        merge(result, out);
        result.grounded = out.grounded !== false;
      } catch (e) {
        if (!isDown(e.code)) throw e;
        result.demo = true;
        var demo = demoStudy(query, '', runLang);
        var wiki = e.code === 'offline' ? null : await wikiExtract(query, runLang);
        if (wiki) {
          demo.lectures[0].concepts.unshift((runLang === 'ar' ? 'مقتطف من ويكيبيديا (غير مراجَع على منهجك): ' : 'Wikipedia extract (not checked against your curriculum): ') + wiki.text);
          demo.sources = [wiki.source];
        }
        merge(result, demo);
      }
    }
    if (result.lectures.length) {
      if (files.length) result.lectures.sort(function (a, b) { return naturalCompare(a.file || a.title, b.file || b.title); });
      review = result;
      chat = [];
      quizAnswers = {}; lessonQuizOpen = {}; lessonQuizAns = {}; currentPage = 0;
      linksOpen = false;
      saveReview();
      renderReview();
      renderChat();
      if (result.demo) notes.push({ text: t('demoNote') });
      notes.push({ text: t('ready') });
      if (!timer.endAt) toggleTimer();
      if (notes.every(function (n) { return !n.error; })) showTab('lectures');
    }
  } catch (e) {
    notes.push({ error: true, text: errorText(e.code) });
  }
  progress(null);
  genNotes(notes);
  busy = false;
  $('goBtn').disabled = false;
}

/* ============ files ============ */
function addFiles(list) {
  if (busy) return;
  var notes = [];
  Array.prototype.slice.call(list).forEach(function (f) {
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') return notes.push({ error: true, text: t('notPdf', { n: f.name }) });
    if (f.size > 3 * 1024 * 1024) return notes.push({ error: true, text: t('bigFile', { n: f.name }) });
    if (files.some(function (x) { return x.name === f.name && x.size === f.size; })) return;
    if (files.length >= 10) { if (!notes.some(function (n) { return n.text === t('tooMany'); })) notes.push({ error: true, text: t('tooMany') }); return; }
    files.push(f);
  });
  files.sort(function (a, b) { return naturalCompare(a.name, b.name); });
  genNotes(notes);
  renderFiles();
}
function renderFiles() {
  $('fileList').innerHTML = files.map(function (f, i) {
    return '<li><span><bdi>' + esc(f.name) + '</bdi> <small class="muted" dir="ltr">' + (f.size / 1048576).toFixed(2) + ' MB</small></span><button type="button" class="btn" data-remove="' + i + '" aria-label="' + esc(t('del')) + '">✕</button></li>';
  }).join('');
}

/* ============ review: save, render ============ */
function reviews() { var r = safeGet('modx_reviews', []); return Array.isArray(r) ? r : []; }
function saveReview() {
  if (!review) return;
  var list = [review].concat(reviews().filter(function (r) { return r.id !== review.id; })).slice(0, 10);
  while (!safeSet('modx_reviews', list) && list.length > 1) list.pop();
  safeSet('modx_current', review);
}
function ul(items) { return '<ul>' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; }
function lectureBody(l, T_) {
  var html = l.summary ? '<h4>' + esc(T_.summary) + '</h4><p>' + esc(l.summary) + '</p>' : '';
  if (l.concepts.length) html += '<h4>' + esc(T_.concepts) + '</h4>' + ul(l.concepts);
  if (l.definitions.length) html += '<h4>' + esc(T_.definitions) + '</h4>' + ul(l.definitions.map(function (d) { return d.term + ': ' + d.meaning; }));
  if (l.formulas.length) html += '<h4>' + esc(T_.formulas) + '</h4>' + ul(l.formulas);
  if (l.traps.length) html += '<h4>' + esc(T_.traps) + '</h4>' + ul(l.traps);
  return html;
}
function lectureSpeech(l) {
  return [l.title, l.summary].concat(l.concepts, l.definitions.map(function (d) { return d.term + ': ' + d.meaning; }), l.formulas, l.traps).filter(Boolean).join('. ');
}
function emptyBox(key) { return '<div class="glass empty">' + esc(t(key)) + '</div>'; }
function wrapWordsForSpeech(text) {
  var words = String(text || '').split(/(\s+)/);
  var wi = 0;
  return words.map(function (w) {
    if (/^\s+$/.test(w)) return w;
    return '<span class="spk-w" data-wi="' + (wi++) + '">' + esc(w) + '</span>';
  }).join('');
}
function getLessonQuestions(idx) {
  var qAll = (review && review.quiz) || [];
  if (!qAll.length) return [];
  var totalL = (review && review.lectures && review.lectures.length) || 1;
  var per = Math.max(2, Math.ceil(qAll.length / totalL));
  var start = (idx * per) % qAll.length;
  var picked = [];
  for (var k = 0; k < Math.min(per, qAll.length, 3); k++) {
    picked.push({ qi: (start + k) % qAll.length, item: qAll[(start + k) % qAll.length] });
  }
  return picked;
}
function motivationMsg(right, total, name, gender) {
  var n = (name || '').trim().split(/\s+/)[0] || '';
  var perfect = right === total;
  if (lang === 'ar') {
    var who = n ? ' يا ' + n : '';
    if (perfect) return (gender === 'female' ? 'عاش عليكي' : 'عاش يا بطل') + who + '! 🎉 ' + (gender === 'female' ? 'جبتي ' : 'جبت ') + right + ' من ' + total + (gender === 'female' ? ' — ممتازة جداً، كمّلي بنفس الحماس!' : ' — ممتاز جداً، كمّل بنفس الحماس!');
    return (gender === 'female' ? 'شاطرة' : 'شاطر') + who + '! 💪 حلّيت' + (gender === 'female' ? 'ي ' : ' ') + right + ' من ' + total + ' — بداية حلوة جداً، يلا ندخل على الدرس اللي بعده!';
  }
  var w = n ? ', ' + n : '';
  return perfect ? 'Awesome' + w + '! 🎉 ' + right + '/' + total + ' — keep this momentum going!' : 'Nice work' + w + '! 💪 You got ' + right + '/' + total + '. Ready for the next lesson?';
}
function renderLectures() {
  var has = review && review.lectures && review.lectures.length;
  $('lectureHead').hidden = !has;
  var box = $('lectureList');
  if (!has) { box.classList.remove('book-mode'); box.innerHTML = emptyBox('empty'); return; }
  var lecs = review.lectures;
  if (currentPage >= lecs.length) currentPage = lecs.length - 1;
  if (currentPage < 0) currentPage = 0;

  var isSearching = Boolean(document.querySelector('.search') && document.querySelector('.search').value.trim());
  box.classList.toggle('book-mode', !isSearching);

  var tocHtml = '<div class="book-toc" aria-label="Lessons">' + lecs.map(function (lec, idx) {
    var d = review.done.indexOf(idx) >= 0;
    var cls = 'btn' + (idx === currentPage && !isSearching ? ' is-cur' : '') + (d ? ' is-done' : '');
    return '<button type="button" class="' + cls + '" data-goto="' + idx + '">' + (d ? '✓ ' : '') + (idx + 1) + '</button>';
  }).join('') + '</div>';

  var pagesToShow = isSearching ? lecs.map(function (l, i) { return { l: l, i: i }; }) : [{ l: lecs[currentPage], i: currentPage }];
  var revT = T[review.lang];

  box.innerHTML = (isSearching ? '' : tocHtml) + pagesToShow.map(function (pair) {
    var l = pair.l, i = pair.i;
    var done = review.done.indexOf(i) >= 0;
    var lq = getLessonQuestions(i);
    var examOpen = Boolean(lessonQuizOpen[i]);
    var ansMap = lessonQuizAns[i] || {};
    var answeredCount = Object.keys(ansMap).length;
    var rightCount = 0;
    var examHtml = '';
    if (lq.length && examOpen) {
      examHtml = '<div class="lesson-exam-box" dir="' + (review.lang === 'ar' ? 'rtl' : 'ltr') + '"><h4>' + esc(t('takeLessonExam', { x: i + 1 })) + '</h4>' +
        lq.map(function (qobj, k) {
          var item = qobj.item;
          var opts = item.type === 'tf' ? [revT.t, revT.f] : item.options;
          var correct = item.type === 'tf' ? (item.answer ? 0 : 1) : item.answer;
          var picked = ansMap[k];
          var hasAns = picked !== undefined;
          if (hasAns && picked === correct) rightCount++;
          return '<div class="q" style="margin-top:10px"><p><strong>' + (k + 1) + '. ' + esc(item.q) + '</strong></p>' +
            opts.map(function (o_, j) {
              var cls = hasAns ? (j === correct ? ' right' : j === picked ? ' wrong' : '') : '';
              var mark = hasAns ? (j === correct ? '✓ ' : j === picked ? '✗ ' : '') : '';
              return '<button type="button" class="btn opt' + cls + '" data-lq="' + i + '" data-lk="' + k + '" data-la="' + j + '"' + (hasAns ? ' disabled' : '') + '>' + mark + esc(o_) + '</button>';
            }).join('') +
            (hasAns ? '<p class="muted" style="margin-top:6px">' + esc(item.explanation) + '</p>' : '') + '</div>';
        }).join('') +
        (answeredCount >= lq.length
          ? '<div class="motivate-box"><h4>' + esc(motivationMsg(rightCount, lq.length, profile.name, profile.gender)) + '</h4>' +
            (i + 1 < lecs.length
              ? '<button type="button" class="btn primary" data-goto-next="' + (i + 1) + '" style="margin-top:8px">' + esc(t('nextLesson')) + '</button>'
              : '<p class="muted">' + esc(t('finishCourse')) + '</p>') +
            '</div>'
          : '') +
        '</div>';
    }

    var bodyHtml = (l.summary ? '<h4>' + esc(revT.summary) + '</h4><p class="spk-target" data-spk-page="' + i + '">' + wrapWordsForSpeech(l.summary) + '</p>' : '') +
      (l.concepts.length ? '<h4>' + esc(revT.concepts) + '</h4>' + ul(l.concepts) : '') +
      (l.definitions.length ? '<h4>' + esc(revT.definitions) + '</h4>' + ul(l.definitions.map(function (d) { return d.term + ': ' + d.meaning; })) : '') +
      (l.formulas.length ? '<h4>' + esc(revT.formulas) + '</h4>' + ul(l.formulas) : '') +
      (l.traps.length ? '<h4>' + esc(revT.traps) + '</h4>' + ul(l.traps) : '');

    var navHtml = isSearching ? '' : '<div class="book-nav" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">' +
      '<button type="button" class="btn" data-goto="' + (i - 1) + '"' + (i <= 0 ? ' disabled' : '') + '>' + esc(t('prevLesson')) + '</button>' +
      (lq.length ? '<button type="button" class="btn primary" data-open-lq="' + i + '">' + esc(t('takeLessonExam', { x: i + 1 })) + '</button>' : '') +
      '<button type="button" class="btn" data-goto="' + (i + 1) + '"' + (i >= lecs.length - 1 ? ' disabled' : '') + '>' + esc(t('nextLesson')) + '</button>' +
      '</div>';

    return '<article class="glass book-page' + (done ? ' done' : '') + '" data-item dir="' + (review.lang === 'ar' ? 'rtl' : 'ltr') + '">' +
      '<div class="row" style="justify-content:space-between;margin-bottom:6px">' +
      '<span class="page-num">' + esc(t('pageOf', { x: i + 1, y: lecs.length })) + '</span>' +
      '<span class="muted"><bdi>' + esc(l.file) + '</bdi></span></div>' +
      '<h3>' + esc(l.title) + '</h3>' + bodyHtml +
      '<div class="row" style="margin-top:14px" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">' +
      '<button type="button" class="btn" data-listen="lecture" data-i="' + i + '">' + esc(t('listen')) + '</button>' +
      '<button type="button" class="btn" data-done="' + i + '" aria-pressed="' + done + '">' + (done ? '✓ ' + esc(t('done')) : esc(t('markDone'))) + '</button>' +
      '</div>' + examHtml + navHtml + '</article>';
  }).join('');

  var total = lecs.length, n = review.done.length;
  $('doneText').textContent = t('progressDone', { x: n, y: total });
  $('doneFill').style.width = (n / total * 100) + '%';
  var notes = review.demo ? [t('demoNote')] : [t('aiNote')];
  if (!review.demo && !review.grounded) notes.push(t('ungrounded'));
  $('reviewNotes').innerHTML = notes.map(function (x) { return '<p class="note">' + esc(x) + '</p>'; }).join('');
  renderSources();
}
function renderSources() {
  var s = (review && review.sources) || [];
  $('sourceBox').innerHTML = !s.length ? '' :
    '<p class="muted">' + esc(t('sources')) + ': ' + s.map(function (x) { return '<bdi>' + esc(x.title) + '</bdi>'; }).join(' · ') + '</p>' +
    '<button type="button" class="btn" id="linksBtn" aria-expanded="' + linksOpen + '">' + esc(t(linksOpen ? 'hideLinks' : 'showLinks')) + '</button>' +
    (linksOpen ? '<ul class="links" style="margin-top:8px;padding-inline-start:20px">' + s.filter(function (x) { return /^https:\/\//.test(x.url); }).map(function (x) {
      return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener noreferrer"><bdi>' + esc(x.title) + '</bdi></a></li>';
    }).join('') + '</ul>' : '');
}
function encourage(ok) {
  var name = (profile.name || '').trim().split(/\s+/)[0] || '';
  var g = profile.gender;
  if (lang === 'ar') {
    var hey = name ? (g === 'female' ? ' يا ' : g === 'male' ? ' يا ' : ' يا ') + name : '';
    if (ok) return (g === 'female' ? 'أحسنتِ' : g === 'male' ? 'أحسنتَ' : 'إجابة رائعة') + hey + '! 🌟';
    return (g === 'female' ? 'لا بأس، راجعي الشرح وحاولي مجدداً' : g === 'male' ? 'لا بأس، راجع الشرح وحاول مجدداً' : 'لا بأس، مع مراجعة الشرح ستتحسن النتيجة') + hey + ' 💪';
  }
  var who = name ? ', ' + name : '';
  return ok ? 'Well done' + who + '! 🌟' : 'Not yet' + who + '. Read the explanation and keep going 💪';
}
function renderQuiz() {
  var q = (review && review.quiz) || [];
  $('view-quiz').firstElementChild.hidden = !q.length;
  if (!q.length) { $('quizList').innerHTML = emptyBox('empty'); return; }
  var answered = 0, right = 0;
  $('quizList').innerHTML = q.map(function (item, i) {
    var options = item.type === 'tf' ? [T[review.lang].t, T[review.lang].f] : item.options;
    var correct = item.type === 'tf' ? (item.answer ? 0 : 1) : item.answer;
    var picked = quizAnswers[i];
    var has = picked !== undefined;
    if (has) { answered++; if (picked === correct) right++; }
    return '<article class="glass q" dir="' + (review.lang === 'ar' ? 'rtl' : 'ltr') + '"><p class="muted">' + (i + 1) + ' · ' + esc(t(item.type === 'tf' ? 'tf' : 'mcq')) + '</p><h3>' + esc(item.q) + '</h3>' +
      options.map(function (o_, j) {
        var cls = has ? (j === correct ? ' right' : j === picked ? ' wrong' : '') : '';
        var mark = has ? (j === correct ? '✓ ' : j === picked ? '✗ ' : '') : '';
        return '<button type="button" class="btn opt' + cls + '" data-q="' + i + '" data-a="' + j + '"' + (has ? ' disabled' : '') + '>' + mark + esc(o_) + '</button>';
      }).join('') +
      (has ? '<p class="note" style="margin-top:10px" role="status" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '"><strong>' + esc(encourage(picked === correct)) + '</strong><br><bdi>' + esc(item.explanation) + '</bdi></p>' : '') + '</article>';
  }).join('');
  $('score').textContent = t('score', { x: right, y: q.length, z: answered });
}
function renderCards() {
  var c = (review && review.flashcards) || [];
  $('view-cards').firstElementChild.hidden = !c.length;
  $('cardList').innerHTML = c.length ? c.map(function (card) {
    var dir = review.lang === 'ar' ? 'rtl' : 'ltr';
    return '<button type="button" class="flip" data-item aria-pressed="false" dir="' + dir + '"><span class="in">' +
      '<span class="face front glass"><small class="muted">' + esc(t('question')) + '</small><strong>' + esc(card.q) + '</strong></span>' +
      '<span class="face back glass" aria-hidden="true"><small class="muted">' + esc(t('answer')) + '</small><span>' + esc(card.a) + '</span></span></span></button>';
  }).join('') : emptyBox('empty');
}
function filterItems(value) {
  var needle = norm(value.trim());
  all('.search').forEach(function (s) { if (s.value !== value) s.value = value; });
  ['lectureList', 'cardList'].forEach(function (id) {
    var box = $(id), items = all('[data-item]', box), shown = 0;
    items.forEach(function (el) {
      var hit = !needle || norm(el.textContent).indexOf(needle) >= 0;
      el.hidden = !hit;
      if (hit) shown++;
    });
    var old = box.querySelector('.nomatch');
    if (old) old.remove();
    if (items.length && !shown) box.insertAdjacentHTML('beforeend', '<div class="glass empty nomatch">' + esc(t('noMatch')) + '</div>');
  });
}
function renderHistory() {
  var list = reviews();
  $('historyList').innerHTML = list.length ? list.map(function (r) {
    var date = '';
    try { date = new Date(r.date).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB'); } catch (e) { date = ''; }
    return '<div class="row note"><span class="grow"><strong><bdi>' + esc(r.title) + '</bdi></strong><br><span class="muted">' + esc(date) + ' · ' + esc(t('progressDone', { x: r.done.length, y: r.lectures.length })) + '</span></span>' +
      '<button type="button" class="btn primary" data-open="' + esc(r.id) + '">' + esc(t('open')) + '</button><button type="button" class="btn" data-del="' + esc(r.id) + '">' + esc(t('del')) + '</button></div>';
  }).join('') : '<p class="empty">' + esc(t('noHistory')) + '</p>';
}
function renderReview() {
  renderLectures();
  renderQuiz();
  renderCards();
  renderHistory();
  filterItems('');
}

/* ============ chat ============ */
function mdLite(text) { return esc(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/^#{1,4}\s*/gm, '').replace(/\n/g, '<br>'); }
function renderChat() {
  var log = $('chatLog');
  log.innerHTML = (chat.length ? '' : '<div class="msg assistant">' + esc(t('chatHello')) + '</div>') + chat.map(function (m, i) {
    var links = m.role === 'assistant' ? mdLite(m.content).replace(/(https:\/\/(?:ar|en)\.wikipedia\.org\/wiki\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>') : mdLite(m.content);
    return '<div class="msg ' + m.role + '" dir="auto">' + links + (m.role === 'assistant' && (!m.error || m.demo) ? '<br><button type="button" class="btn" data-listen="chat" data-i="' + i + '">' + esc(t('listen')) + '</button>' : '') + '</div>';
  }).join('') + (chatBusy ? '<div class="msg assistant muted">' + esc(t('typing')) + '</div>' : '');
  log.scrollTop = log.scrollHeight;
}
function chatContext() {
  if (!review) return '';
  return review.lectures.map(lectureSpeech).join('\n\n').slice(0, 14000);
}
function demoReply(action) {
  var ar = lang === 'ar';
  var map = {
    plan: ar ? '- 25 دقيقة قراءة وفهم\n- 5 دقائق راحة\n- 25 دقيقة استدعاء دون النظر\n- حل أسئلة ثم مراجعة الأخطاء' : '- 25 minutes reading for understanding\n- 5 minute break\n- 25 minutes recall without looking\n- Practice questions, then review mistakes',
    simplify: ar ? '- قسّم الجزء الصعب إلى أفكار صغيرة\n- اشرح كل فكرة كأنك تشرحها لصديق\n- اربطها بمثال من حياتك' : '- Split the hard part into small ideas\n- Explain each one as if to a friend\n- Link it to an everyday example',
    questions: ar ? '- ما تعريف المفهوم الرئيسي؟\n- قارن بين مفهومين متشابهين\n- علّل أو فسّر\n- طبّق على مثال جديد' : '- Define the main concept\n- Compare two similar ideas\n- Explain why\n- Apply it to a new example',
    lastnight: ar ? '- راجع العناوين والتعريفات فقط\n- حل أسئلة قصيرة\n- جهّز أدواتك ونم مبكراً' : '- Review headings and definitions only\n- Do a few short questions\n- Pack your things and sleep early'
  };
  return t('demoNote') + '\n\n' + (map[action] || map.simplify);
}
async function sendChat(text, action) {
  text = text.trim();
  if (!text || chatBusy) return;
  chat.push({ role: 'user', content: text });
  chatBusy = true;
  $('sendBtn').disabled = true;
  renderChat();
  try {
    var data = await api('/api/chat', {
      lang: lang, profile: apiProfile(), action: action || '', context: chatContext(), sources: (review && review.sources) || [],
      messages: chat.filter(function (m) { return !m.error; }).slice(-12).map(function (m) { return { role: m.role, content: m.content }; })
    });
    chat.push({ role: 'assistant', content: data.reply });
  } catch (e) {
    chat.push(isDown(e.code) ? { role: 'assistant', content: demoReply(action), error: true, demo: true } : { role: 'assistant', content: errorText(e.code), error: true });
  }
  chatBusy = false;
  $('sendBtn').disabled = false;
  renderChat();
}

/* ============ voice input ============ */
var recognition = null;
function toggleMic() {
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) return toast(t('micUnsupported'));
  if (recognition) { try { recognition.stop(); } catch (e) { recognition = null; } return; }
  try {
    stopSpeech();
    recognition = new Rec();
    recognition.lang = lang === 'en' ? 'en-US' : profile.curriculum === 'sa' ? 'ar-SA' : 'ar-EG';
    recognition.interimResults = false;
    recognition.onresult = function (e) { $('chatInput').value = ($('chatInput').value + ' ' + e.results[0][0].transcript).trim(); };
    recognition.onerror = function (e) {
      if (e.error === 'aborted') return;
      toast(t(e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture' ? 'micBlocked' : e.error === 'network' ? 'micNetwork' : 'micNone'));
    };
    recognition.onend = function () { recognition = null; $('micBtn').setAttribute('aria-pressed', 'false'); };
    recognition.start();
    $('micBtn').setAttribute('aria-pressed', 'true');
  } catch (e) {
    recognition = null;
    toast(t('micBlocked'));
  }
}

/* ============ speech output ============ */
var audio = null, speaking = null, speakRun = 0;
var audioCache = new Map();
var wordTimer = null;
function clearWordHighlights() {
  if (wordTimer) { clearInterval(wordTimer); wordTimer = null; }
  all('.spk-w.active').forEach(function (el) { el.classList.remove('active'); });
}
function startWordSync(pageIndex, durationSec) {
  clearWordHighlights();
  var target = document.querySelector('.spk-target[data-spk-page="' + pageIndex + '"]');
  if (!target) return;
  var spans = all('.spk-w', target);
  if (!spans.length) return;
  var idx = 0;
  var msPerWord = Math.max(180, Math.round(((durationSec || Math.max(4, spans.length * 0.45)) * 1000) / spans.length));
  spans[0].classList.add('active');
  wordTimer = setInterval(function () {
    if (spans[idx]) spans[idx].classList.remove('active');
    idx++;
    if (idx >= spans.length) { clearWordHighlights(); return; }
    spans[idx].classList.add('active');
    try { spans[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) {}
  }, msPerWord);
}
function stopSpeech() {
  speakRun++;
  try { if (audio) { audio.pause(); audio.onended = null; audio.onerror = null; } } catch (e) { /* ignore */ }
  try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
  clearWordHighlights();
  if (speaking && speaking.isConnected) speaking.textContent = speaking.dataset.label;
  speaking = null;
}
function chunksOf(text, max) {
  var parts = text.replace(/(https?:\/\/|www\.)\S+/g, '').replace(/[*#_`>]/g, ' ').replace(/\s+/g, ' ').trim().match(/[^.!?؟…]+[.!?؟…]*/g) || [];
  var out = [], cur = '';
  parts.forEach(function (p) {
    while (p.length > max) {
      var cut = p.lastIndexOf(' ', max);
      if (cut < 1) cut = max;
      if (cur) { out.push(cur); cur = ''; }
      out.push(p.slice(0, cut));
      p = p.slice(cut);
    }
    if ((cur + p).length > max) { out.push(cur); cur = p; } else cur += p;
  });
  if (cur.trim()) out.push(cur);
  return out;
}
function ttsBlob(text, gender) {
  var key = gender + '|' + text;
  if (!audioCache.has(key)) {
    var p = api('/api/tts', { text: text, gender: gender }, { blob: true, retries: 0 });
    audioCache.set(key, p);
    p.catch(function () { audioCache.delete(key); });
    if (audioCache.size > 30) audioCache.delete(audioCache.keys().next().value);
  }
  return audioCache.get(key);
}
function playBlob(blob) {
  return new Promise(function (resolve, reject) {
    var url = URL.createObjectURL(blob);
    if (!audio) audio = new Audio();
    function end(err) { URL.revokeObjectURL(url); if (err) reject(err); else resolve(); }
    audio.onended = function () { end(); };
    audio.onerror = function () { end(apiError('server')); };
    audio.src = url;
    audio.defaultPlaybackRate = voice.rate;
    audio.playbackRate = voice.rate;
    var p = audio.play();
    if (p && p.catch) p.catch(function (e) { end(e); });
  });
}
function getVoices() {
  return new Promise(function (resolve) {
    try {
      var synth = window.speechSynthesis;
      if (!synth || !window.SpeechSynthesisUtterance) return resolve([]);
      var list = synth.getVoices();
      if (list.length) return resolve(list);
      var finish = function () { resolve(synth.getVoices()); };
      synth.onvoiceschanged = finish;
      setTimeout(finish, 1200);
    } catch (e) { resolve([]); }
  });
}
function pickVoice(voices, l, gender) {
  var female = /female|zira|aria|jenny|samantha|salma|zariyah|fatima|sana|laila|amina|hoda|karen|libby|sonia|michelle/i;
  var male = /\bmale\b|david|guy|ryan|daniel|hamed|shakir|hamdan|majed|maged|tarik|christopher|eric|thomas/i;
  var best = null, bestScore = 0;
  voices.forEach(function (v) {
    if (String(v.lang).toLowerCase().indexOf(l) !== 0 || /espeak|compact/i.test(v.name + v.voiceURI)) return;
    var score = /natural|neural/i.test(v.name) ? 50 : /enhanced|premium/i.test(v.name + v.voiceURI) ? 40 : /^google/i.test(v.name) ? 30 : /samantha|daniel|majed|maged/i.test(v.name) ? 20 : 0;
    if (!score) score = 5; // allow any matching language voice as graceful fallback
    if ((gender === 'female' ? female : male).test(v.name)) score += 10;
    if (score > bestScore) { bestScore = score; best = v; }
  });
  return best;
}
async function browserSpeak(chunks, l, run) {
  var best = pickVoice(await getVoices(), l, voice.gender);
  if (run !== speakRun) return;
  if (!best) { toast(t('noVoice')); return; }
  var pieces = [];
  chunks.forEach(function (c) { pieces = pieces.concat(chunksOf(c, 180)); });
  for (var i = 0; i < pieces.length && run === speakRun; i++) {
    await new Promise(function (resolve) {
      try {
        var u = new SpeechSynthesisUtterance(pieces[i]);
        u.voice = best;
        u.lang = best.lang;
        u.rate = voice.rate;
        u.onend = resolve;
        u.onerror = function () { resolve(); };
        window.speechSynthesis.speak(u);
      } catch (e) { toast(t('noVoice')); run = -1; resolve(); }
    });
  }
}
async function speak(text, button, l, onStart) {
  var same = speaking === button;
  stopSpeech();
  if (same) return;
  var run = speakRun;
  speaking = button;
  button.dataset.label = button.textContent;
  button.textContent = t('stop');
  var chunks = chunksOf(text, 600), gender = voice.gender;
  var i = 0;
  try {
    for (; i < chunks.length; i++) {
      if (!audioCache.has(gender + '|' + chunks[i])) toast(t('preparing'));
      var blob = await ttsBlob(chunks[i], gender);
      if (run !== speakRun) return;
      $('toast').hidden = true;
      if (i === 0 && typeof onStart === 'function') onStart();
      var playing = playBlob(blob);
      if (chunks[i + 1]) ttsBlob(chunks[i + 1], gender).catch(function () {});
      await playing;
      if (run !== speakRun) return;
    }
  } catch (e) {
    if (run !== speakRun) return;
    if (e && e.name === 'NotAllowedError') toast(t('tapAgain'));
    else {
      $('toast').hidden = true;
      if (i === 0 && typeof onStart === 'function') onStart();
      await browserSpeak(chunks.slice(i), l, run);
    }
  }
  if (run === speakRun) stopSpeech();
}
function welcomeText() {
  var name = (profile.name || '').trim().split(/\s+/)[0] || '';
  if (lang === 'ar') {
    var g = profile.gender;
    return (g === 'female' ? 'أهلاً بيكي' : g === 'male' ? 'أهلاً بيك' : 'أهلاً وسهلاً') + (name ? ' يا ' + name : '') + '، نورت منصة مودكس. ' +
      (g === 'female' ? 'ارفعي ملفاتك أو اكتبي اسم الدرس، وهنذاكر سوا خطوة بخطوة. يلا بينا!' : g === 'male' ? 'ارفع ملفاتك أو اكتب اسم الدرس، وهنذاكر سوا خطوة بخطوة. يلا بينا!' : 'ارفع الملفات أو اكتب اسم الدرس، وهنذاكر سوا خطوة بخطوة. يلا بينا!');
  }
  return 'Welcome' + (name ? ', ' + name : '') + ', to the MoDx Smart Study Platform. Upload your files or type a lesson name. Good luck!';
}

/* ============ export ============ */
function exportReview() {
  if (!review) return;
  var l = review.lang, x = T[l];
  var body = review.lectures.map(function (lec) { return '<section><h2>' + esc(lec.title) + '</h2>' + lectureBody(lec, x) + '</section>'; }).join('');
  if (review.flashcards.length) body += '<section><h2>' + esc(x.tabCards) + '</h2>' + ul(review.flashcards.map(function (c) { return c.q + ' — ' + c.a; })) + '</section>';
  if (review.quiz.length) body += '<section><h2>' + esc(x.tabQuiz) + '</h2><ol>' + review.quiz.map(function (q) {
    var a = q.type === 'tf' ? (q.answer ? x.t : x.f) : q.options[q.answer];
    return '<li><strong>' + esc(q.q) + '</strong>' + (q.options ? ul(q.options) : '') + '<p>' + esc(x.answer) + ': ' + esc(a) + '. ' + esc(q.explanation) + '</p></li>';
  }).join('') + '</ol></section>';
  if (review.sources.length) body += '<section><h2>' + esc(x.sources) + '</h2>' + ul(review.sources.map(function (s) { return s.title; })) + '</section>';
  var html = '<!DOCTYPE html><html lang="' + l + '" dir="' + (l === 'ar' ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(review.title) + '</title>' +
    '<style>body{font-family:Cairo,Inter,"Segoe UI",Tahoma,sans-serif;max-width:800px;margin:0 auto;padding:20px;line-height:1.7;background:#FAF7F2;color:#1E1B16;overflow-wrap:anywhere}h2{border-bottom:2px solid #C9A227;margin-top:28px}h4{margin:12px 0 4px;color:#7D590E}button{padding:10px 18px;font:inherit;cursor:pointer}footer{margin-top:32px;border-top:1px solid #ccc;padding-top:10px;text-align:center}@media print{button{display:none}section{break-inside:auto}h2,h4{break-after:avoid}}</style></head><body>' +
    '<button onclick="window.print()">' + esc(x.print) + '</button><h1>' + esc(review.title) + '</h1><p>' + esc(review.demo ? x.demoNote : x.aiNote) + '</p>' + body +
    '<footer dir="rtl" lang="ar">شكرا لكم على حسن استماعكم و اتمنى لكم التوفيق و بالنجاح اخوكم مودكس MoDx<br>المصمم MoDx</footer></body></html>';
  try {
    var url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    var a = document.createElement('a');
    a.href = url;
    a.download = 'MoDx-Review.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    toast(t('exported'));
  } catch (e) { toast(t('popup')); }
}

/* ============ pomodoro ============ */
var timer = { mode: 'focus', left: 1500, endAt: 0, handle: null };
var DUR = { focus: 1500, brk: 300 };
function renderTimer() {
  var left = timer.endAt ? Math.max(0, Math.round((timer.endAt - Date.now()) / 1000)) : timer.left;
  $('clock').textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
  $('timerMode').textContent = t(timer.mode);
  $('timerStart').textContent = t(timer.endAt ? 'pause' : 'start');
  if ($('studyingBtn')) $('studyingBtn').textContent = timer.endAt ? t('studyingOn', { t: $('clock').textContent }) : t('studyingOff');
  if (timer.endAt && left === 0) {
    var finished = timer.mode;
    switchMode();
    toast(t(finished === 'focus' ? 'focusDone' : 'breakDone'));
    beep();
  }
}
function stopTimer() { clearInterval(timer.handle); timer.endAt = 0; }
function switchMode() { stopTimer(); timer.mode = timer.mode === 'focus' ? 'brk' : 'focus'; timer.left = DUR[timer.mode]; renderTimer(); }
var audioCtx = null;
function beep() {
  try {
    if (!audioCtx) return;
    var osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
    gain.gain.value = 0.12;
    osc.frequency.value = 880;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
  } catch (e) { /* sound is optional */ }
}
function toggleTimer() {
  if (timer.endAt) {
    timer.left = Math.max(0, Math.round((timer.endAt - Date.now()) / 1000));
    stopTimer();
  } else {
    try { var Ctx = window.AudioContext || window.webkitAudioContext; if (Ctx && !audioCtx) audioCtx = new Ctx(); } catch (e) { audioCtx = null; }
    timer.endAt = Date.now() + timer.left * 1000;
    timer.handle = setInterval(renderTimer, 500);
  }
  renderTimer();
}

/* ============ language, tabs, status ============ */
var TABS = [['setup', 'tabSetup'], ['lectures', 'tabLectures'], ['chat', 'tabChat'], ['quiz', 'tabQuiz'], ['cards', 'tabCards'], ['history', 'tabHistory'], ['timer', 'tabTimer']];
function renderTabs() {
  $('tabs').innerHTML = TABS.map(function (x) { return '<button type="button" role="tab" class="btn" data-tab="' + x[0] + '" aria-selected="' + (tab === x[0]) + '">' + esc(t(x[1])) + '</button>'; }).join('');
}
function showTab(id) {
  tab = id;
  all('.view').forEach(function (v) { v.classList.toggle('on', v.id === 'view-' + id); });
  renderTabs();
  window.scrollTo(0, 0);
}
function renderStatus() {
  var off = navigator.onLine === false;
  $('dot').className = 'dot' + (off ? ' off' : backendDown ? ' demo' : '');
  $('statusText').textContent = t(off ? 'offline' : backendDown ? 'demoStatus' : 'online');
}
function fitFooter() { document.documentElement.style.setProperty('--footer-h', $('footer').offsetHeight + 'px'); }
function applyLanguage() {
  stopSpeech();
  var root = document.documentElement;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('appName');
  all('[data-t]').forEach(function (el) { el.textContent = t(el.dataset.t); });
  all('[data-tp]').forEach(function (el) { el.placeholder = t(el.dataset.tp); });
  all('[data-ta]').forEach(function (el) { el.setAttribute('aria-label', t(el.dataset.ta)); el.title = t(el.dataset.ta); });
  $('langBtn').textContent = lang === 'ar' ? 'English' : 'العربية';
  $('langBtn').setAttribute('lang', lang === 'ar' ? 'en' : 'ar');
  $('welcomeBtn').textContent = t('welcome');
  var savedT = safeGet('modx_theme', '');
  var current = (savedT && themeInfo(savedT)) ? savedT : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  $('themeSel').innerHTML = THEMES.map(function (x) { return '<option value="' + x[0] + '">' + esc(x[lang === 'ar' ? 1 : 2]) + '</option>'; }).join('');
  $('themeSel').value = current;
  renderProfile();
  renderFiles();
  renderTabs();
  renderReview();
  renderChat();
  renderTimer();
  renderStatus();
  genNotes([]);
  fitFooter();
}

/* ============ events ============ */
function saveProfile() { safeSet('modx_profile', profile); }
['curriculum', 'stage', 'duration', 'grade', 'track', 'term', 'style'].forEach(function (id) {
  $(id).addEventListener('change', function () { profile[id] = this.value; renderProfile(); saveProfile(); });
});
['name', 'age', 'major', 'course'].forEach(function (id) {
  $(id).addEventListener('input', function () {
    profile[id] = this.value;
    if (id === 'name') {
      if (!this.value.trim()) profile.genderManual = false;
      if (!profile.genderManual) profile.gender = guessGender(this.value);
      if (!voice.manual && profile.gender) { voice.gender = profile.gender; safeSet('modx_voice', voice); }
      renderGender();
    }
    saveProfile();
  });
});
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('button');
  if (!b) return;
  var d = b.dataset;
  if (d.goto !== undefined) {
    stopSpeech();
    currentPage = Number(d.goto);
    renderLectures();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (d.gotoNext !== undefined) {
    stopSpeech();
    if (review.done.indexOf(currentPage) < 0) review.done.push(currentPage);
    currentPage = Number(d.gotoNext);
    saveReview();
    renderLectures();
    renderHistory();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (d.openLq !== undefined) {
    var oIdx = Number(d.openLq);
    lessonQuizOpen[oIdx] = !lessonQuizOpen[oIdx];
    return renderLectures();
  }
  if (d.lq !== undefined) {
    var lqi = Number(d.lq), lqk = Number(d.lk), lqa = Number(d.la);
    if (!lessonQuizAns[lqi]) lessonQuizAns[lqi] = {};
    lessonQuizAns[lqi][lqk] = lqa;
    return renderLectures();
  }
  if (d.tab) return showTab(d.tab);
  if (d.gender) {
    profile.gender = d.gender;
    profile.genderManual = true;
    if (!voice.manual) { voice.gender = d.gender; safeSet('modx_voice', voice); }
    saveProfile();
    return renderGender();
  }
  if (d.voice) { stopSpeech(); voice.gender = d.voice; voice.manual = true; safeSet('modx_voice', voice); return renderGender(); }
  if (d.remove !== undefined) { if (!busy) { files.splice(Number(d.remove), 1); renderFiles(); } return; }
  if (d.listen === 'welcome') return speak(welcomeText(), b, lang);
  if (d.listen === 'lecture') { var li = Number(d.i); var lec = review.lectures[li]; var est = (lec.summary || '').split(/\s+/).length * 0.45 / (voice.rate || 1); return speak(lectureSpeech(lec), b, review.lang, function () { startWordSync(li, est); }); }
  if (d.listen === 'chat') { var msg = chat[Number(d.i)].content; return speak(msg, b, /[\u0600-\u06FF]/.test(msg) ? 'ar' : 'en'); }
  if (d.done !== undefined) {
    stopSpeech();
    var n = Number(d.done), at = review.done.indexOf(n), needle = document.querySelector('.search').value;
    if (at >= 0) review.done.splice(at, 1); else review.done.push(n);
    saveReview();
    renderLectures();
    renderHistory();
    return filterItems(needle);
  }
  if (d.q !== undefined) { quizAnswers[d.q] = Number(d.a); return renderQuiz(); }
  if (d.action) return sendChat(b.textContent, d.action);
  if (b.classList.contains('flip')) {
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.front').setAttribute('aria-hidden', String(on));
    b.querySelector('.back').setAttribute('aria-hidden', String(!on));
    return;
  }
  if (d.open || d.del) {
    stopSpeech();
    if (d.del) {
      safeSet('modx_reviews', reviews().filter(function (r) { return r.id !== d.del; }));
      if (review && review.id === d.del) { review = null; safeSet('modx_current', null); }
      return renderReview();
    }
    review = reviews().filter(function (r) { return r.id === d.open; })[0] || review;
    safeSet('modx_current', review);
    chat = [];
    quizAnswers = {};
    linksOpen = false;
    renderReview();
    renderChat();
    if (!timer.endAt) toggleTimer();
    return showTab('lectures');
  }
  if (b.id === 'linksBtn') { linksOpen = !linksOpen; renderSources(); $('linksBtn').focus(); }
});
$('langBtn').addEventListener('click', function () { lang = lang === 'ar' ? 'en' : 'ar'; safeSet('modx_lang', lang); applyLanguage(); });
$('themeSel').addEventListener('change', function () { setTheme(this.value); });
$('modeBtn').addEventListener('click', function () {
  var curInfo = themeInfo(document.documentElement.getAttribute('data-theme')) || THEMES[0];
  var isDark = curInfo[3];
  var target = isDark ? safeGet('modx_lastLight', 'light') : safeGet('modx_lastDark', 'dark');
  setTheme(themeInfo(target) ? target : (isDark ? 'light' : 'dark'));
});
$('randomBtn').addEventListener('click', function () {
  var cur = document.documentElement.getAttribute('data-theme');
  var others = THEMES.filter(function (x) { return x[0] !== cur; });
  setTheme(others[Math.floor(Math.random() * others.length)][0]);
});
$('goBtn').addEventListener('click', generate);
$('fileInput').addEventListener('change', function () { addFiles(this.files); this.value = ''; });
['dragenter', 'dragover'].forEach(function (n) { $('drop').addEventListener(n, function (e) { e.preventDefault(); this.classList.add('over'); }); });
['dragleave', 'drop'].forEach(function (n) { $('drop').addEventListener(n, function (e) { e.preventDefault(); this.classList.remove('over'); }); });
$('drop').addEventListener('drop', function (e) { if (e.dataTransfer) addFiles(e.dataTransfer.files); });
all('.search').forEach(function (s) { s.addEventListener('input', function () { filterItems(this.value); }); });
$('exportBtn').addEventListener('click', exportReview);
$('quizReset').addEventListener('click', function () { quizAnswers = {}; renderQuiz(); });
$('chatForm').addEventListener('submit', function (e) {
  e.preventDefault();
  if (chatBusy) return;
  var value = $('chatInput').value;
  $('chatInput').value = '';
  sendChat(value);
});
$('micBtn').addEventListener('click', toggleMic);
$('rate').addEventListener('input', function () {
  voice.rate = Math.min(1.35, Math.max(0.8, Number(this.value) || 1));
  $('rateVal').textContent = voice.rate.toFixed(2) + 'x';
  if (audio) audio.playbackRate = voice.rate;
  safeSet('modx_voice', voice);
});
$('timerStart').addEventListener('click', toggleTimer);
if ($('studyingBtn')) $('studyingBtn').addEventListener('click', function () {
  if (!timer.endAt) toggleTimer();
  if (review && review.lectures && review.lectures[currentPage]) {
    var lBtn = document.querySelector('[data-listen="lecture"][data-i="' + currentPage + '"]');
    var lec = review.lectures[currentPage];
    if (lBtn) {
      var estSec = (lec.summary || '').split(/\s+/).length * 0.45 / (voice.rate || 1);
      var pageIdx = currentPage;
      speak(lectureSpeech(lec), lBtn, review.lang, function () { startWordSync(pageIdx, estSec); });
    }
  }
});
$('timerReset').addEventListener('click', function () { stopTimer(); timer.left = DUR[timer.mode]; renderTimer(); });
$('timerSkip').addEventListener('click', switchMode);
window.addEventListener('online', function () { backendDown = false; renderStatus(); });
window.addEventListener('offline', renderStatus);
window.addEventListener('resize', fitFooter);
window.addEventListener('pagehide', stopSpeech);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitFooter);

/* ============ start ============ */
if (review && !(review.lectures && review.done && review.flashcards && review.quiz && review.sources)) review = null;
$('rate').value = voice.rate;
$('rateVal').textContent = Number(voice.rate).toFixed(2) + 'x';
applyLanguage();
var _savedTheme = safeGet('modx_theme', '');
setTheme((_savedTheme && themeInfo(_savedTheme)) ? _savedTheme : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

/* ============ reusable accessible accordion (optional component) ============ */
all('.accordion').forEach(function (acc, idx) {
  var title = acc.querySelector('.accordion-title');
  var content = acc.querySelector('.accordion-content');
  if (!title || !content) return;
  if (!content.id) content.id = 'accordion-content-' + (idx + 1);
  title.setAttribute('aria-controls', content.id);
  title.setAttribute('aria-expanded', 'false');
  title.addEventListener('click', function () {
    var open = acc.classList.toggle('active');
    title.setAttribute('aria-expanded', String(open));
    content.style.maxHeight = open ? (content.scrollHeight + 24) + 'px' : '0';
  });
});

})();
