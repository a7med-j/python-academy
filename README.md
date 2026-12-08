# Python Academy | أكاديمية بايثون

منصة ويب ثنائية اللغة لتعليم Python للمبتدئين، بواجهة عربية RTL وإنجليزية LTR.

## ما تم بناؤه
- واجهة دخول خضراء بطابع برمجي وخلفية أسطر Python.
- تسجيل حساب وتسجيل دخول بالبريد وكلمة المرور عبر Firebase Authentication.
- استعادة كلمة المرور بالبريد الإلكتروني.
- لوحة طالب وملف تقدم محفوظ في Realtime Database.
- ثلاث دورات متدرجة: المبتدئ (30 درساً و6 أقسام)، والمتوسط (19 درساً و7 أقسام)، والمحترفون (14 درساً و7 أقسام)، بإجمالي 63 درساً و20 قسماً. يحتوي كل درس على شرح وأمثلة تطبيقية ومهمة وثلاثة أسئلة أو أكثر، ويحتوي كل قسم على اختبار مستقل من خمسة أسئلة.
- محرر كود وتشغيل Python داخل المتصفح بواسطة Pyodide 0.28.2.
- دعم إدخال البيانات في أمثلة `input()` عبر نافذة إدخال المتصفح.

## الاختبارات الآلية

يتحقق GitHub Actions تلقائياً من:
- سلامة ملفات JavaScript وJSON.
- اكتمال الدروس والأسئلة والاختبارات وربطها بالدورات.
- أن لكل مهمة حلاً نموذجياً مخفياً (`tests/task-solutions.mjs`) ينجح في شروطها عند تشغيله فعلياً، وأن مثال الدرس لا يحل المهمة.
- قواعد أمان Realtime Database باستخدام Firebase Emulator.

لتشغيل اختبار المنهج محلياً:
`node --test tests/curriculum.test.mjs`

وتشغيل اختبار قواعد Firebase محلياً يتطلب تثبيت `firebase` و`@firebase/rules-unit-testing` ثم تشغيل Firebase Database Emulator.

## المثال والمهمة وطريقة فحص الحل
- **المثال** يشرح فكرة الدرس نفسه فقط.
- **المهمة** تراكمية: تستخدم فكرة الدرس مع أفكار الدروس السابقة، ولها حل نموذجي مخفي في `tests/task-solutions.mjs` لا يحمّله الموقع.
- شروط كل مهمة في `lessons.js` داخل `check`:
  - `require`: مفاهيم يجب أن تظهر في الكود، مثل `"for"` أو `"input=2"` (بالضبط) أو `"elif>=3"` (على الأقل)، والقائمة الداخلية تعني «أيٌّ منها».
  - `runs`: تجارب تشغيل بمدخلات مخفية (`stdin`) ونتائج متوقعة (`expect`): أرقام، نصوص يجب أن تظهر أو لا تظهر، عدد مرات، True/False بالترتيب.
- `js/checker.py` يقرأ كود الطالب بوحدة `ast` (فلا تُحتسب الكلمات داخل النصوص أو التعليقات)، ويشغّله مع كل تجربة. يعمل الملف نفسه داخل المتصفح عبر Pyodide وفي الاختبارات الآلية عبر Python، فالنتيجة واحدة.
- `js/python-worker.js` يشغّل Python في Web Worker؛ إذا طال التشغيل (حلقة لا تتوقف) يُوقف ويبدأ من جديد بدل أن تتجمد الصفحة.
- `js/task-engine.js` يقارن النتائج بالشروط ويعرض للطالب قائمة ✓/✗ بالعربي. أسماء المتغيرات حرة دائماً.
- إذا استخدم الطالب شيئاً من درس لم يصل له بعد، تُقبل الإجابة ويظهر له تشجيع يشرح فائدة ما استخدمه واسم الدرس الذي سيتعلمه فيه.

## ربط إعدادات Firebase
1. افتح [Firebase Console](https://console.firebase.google.com/) واختر مشروع Python Academy.
2. من ⚙️ Project settings ثم General، انزل إلى Your apps.
3. إذا لم تسجل تطبيق ويب، اضغط أيقونة الويب `</>` وسجّل التطبيق.
4. اختر SDK setup and configuration ثم Config.
5. انسخ القيم إلى `js/firebase-config.js` مع الحفاظ على أسماء الحقول.
6. انسخ databaseURL كما يظهر في صفحة Realtime Database الفعلية، ولا تخمّن عنوانها أو منطقتها.
7. من Authentication > Sign-in method فعّل Email/Password.
8. من Authentication > Settings > Authorized domains أضف نطاق GitHub Pages إذا لم يكن موجوداً.

مثال توضيحي فقط — استبدل القيم بقيم مشروعك:
```js
window.firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "YOUR_REAL_DATABASE_URL",
  projectId: "YOUR_PROJECT_ID",
  appId: "YOUR_APP_ID"
};
```

لا تضع كلمات مرور المستخدمين أو Service Account JSON أو مفاتيح Admin SDK في ملفات الموقع.

## حفظ تقدم الطالب على الخطة المجانية Spark
لا يستخدم هذا الإصدار Cloud Functions حتى يبقى متوافقاً مع خطة Firebase Spark المجانية. يُنشأ ملف الطالب مرة واحدة، ويُحفظ كل إنجاز كعلامة مستقلة لا يمكن تعديلها أو حذفها من حساب الطالب. تُحسب النقاط في الواجهة (10 نقاط لكل علامة إنجاز).

**حدود الحماية:** قواعد قاعدة البيانات تمنع تعديل أو حذف علامات الإنجاز بعد إنشائها، لكنها لا تستطيع إثبات أن الطالب حل التمرين فعلاً؛ يستطيع مستخدم خبير إرسال طلب مباشر لإنشاء علامة إنجاز. لذلك لا تستخدم النقاط الحالية للجوائز أو المنافسات. التحقق الموثوق من الإجابات يحتاج خادماً موثوقاً مثل Cloud Functions، وهو يتطلب خطة Blaze.

لنشر القواعد:
`firebase deploy --only database`

ولنشر الموقع:
`firebase deploy --only hosting`

## نشر الموقع عبر GitHub Pages
1. افتح Settings > Pages في المستودع.
2. اختر Deploy from a branch.
3. اختر الفرع main والمجلد /(root)، ثم Save.
4. رابط الموقع بعد اكتمال النشر:
   https://a7med-j.github.io/python-academy/

## ملاحظات مهمة
- أول تشغيل لـ Pyodide ينزّل بيئة Python وقد يستغرق وقتاً حسب الاتصال.
- تشغيل الكود يتم داخل متصفح الطالب. هذا نموذج تعليمي أولي وليس بيئة معزولة بالكامل للأكواد العدائية.
- على خطة Spark، تُحفظ علامات الإنجاز مرة واحدة ويُحسب مجموع النقاط من عددها. هذا يمنع التعديل العادي والحذف، لكنه لا يثبت أن الطالب حل التمرين؛ لا تستخدم النقاط للجوائز أو المنافسات.
- اختبر إنشاء حساب وتسجيل الدخول واستعادة كلمة المرور قبل دعوة الطلاب.

## هيكل المشروع
- `index.html`: واجهة الدخول ولوحة الطالب ومحرر Python.
- `css/style.css`: التصميم المتجاوب.
- `js/app.js`: الدخول واللغة والتقدم وتشغيل الكود.
- `js/firebase-config.js`: إعدادات Firebase.
- `js/lessons.js`: محتوى المستويات الثلاثة والأقسام والاختبارات وشروط المهام.
- `js/checker.py` و`js/python-worker.js` و`js/task-engine.js`: تشغيل كود الطالب وفحص المهام.
- `database.rules.json`: قواعد Realtime Database.
- `firebase.json`: إعداد نشر القواعد عبر Firebase CLI.

## النشر التلقائي إلى Firebase

لتمكين النشر من GitHub، أضف سرّين في:
GitHub repository → Settings → Secrets and variables → Actions → New repository secret.

- `FIREBASE_PROJECT_ID`: قيمة `python-academy-6b23f`.
- `FIREBASE_SERVICE_ACCOUNT`: محتوى ملف JSON لحساب خدمة لديه صلاحية نشر Firebase Hosting وتحديث Realtime Database Rules.

لإنشاء ملف حساب الخدمة: Firebase Console → Project settings → Service accounts → Generate new private key. انسخ محتوى ملف JSON إلى السر `FIREBASE_SERVICE_ACCOUNT` ولا ترفع الملف إلى المستودع أو تشاركه في المحادثات.

بعد إضافة السرّين، أي تحديث إلى فرع `main` يشغّل نشر Hosting وقواعد قاعدة البيانات معاً. إذا لم تكن الأسرار موجودة، ستظهر رسالة تحذير بأن النشر تم تخطيه.
