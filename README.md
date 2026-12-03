# Python Academy | أكاديمية بايثون

منصة ويب ثنائية اللغة لتعليم Python للمبتدئين، بواجهة عربية RTL وإنجليزية LTR.

## ما تم بناؤه
- واجهة دخول خضراء بطابع برمجي وخلفية أسطر Python.
- تسجيل حساب وتسجيل دخول بالبريد وكلمة المرور عبر Firebase Authentication.
- استعادة كلمة المرور بالبريد الإلكتروني.
- لوحة طالب وملف تقدم محفوظ في Realtime Database.
- 12 درساً تمهيدياً بالعربية مع أمثلة ومهام.
- محرر كود وتشغيل Python داخل المتصفح بواسطة Pyodide 0.28.2.
- دعم إدخال البيانات في أمثلة `input()` عبر نافذة إدخال المتصفح.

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

## حماية تقدم الطالب ونشر الوظائف
لم يعد المتصفح يكتب النقاط أو الدروس المكتملة مباشرة. يتم تسجيل الإنجاز عبر Cloud Function موثوقة باسم `completeLesson`، بينما تمنع قواعد Realtime Database الطالب من تعديل نقاطه أو تقدمه مباشرة.

**ترتيب النشر مهم:** انشر الوظيفة أولاً، ثم القواعد، ثم الموقع؛ لأن نشر القواعد قبل الوظيفة سيوقف زر إكمال الدرس مؤقتاً.

1. افتح الطرفية في مجلد المشروع وثبّت Firebase CLI إذا لم يكن مثبتاً:
   `npm install -g firebase-tools`
2. سجّل الدخول واربط المشروع الصحيح:
   `firebase login`
   `firebase use --add`
   واختر المشروع `python-academy-6b23f`.
3. ادخل مجلد الوظائف وثبّت الاعتماديات:
   `cd functions && npm install && cd ..`
4. انشر الوظيفة:
   `firebase deploy --only functions`
5. انشر قواعد قاعدة البيانات:
   `firebase deploy --only database`
6. انشر الموقع:
   `firebase deploy --only hosting`

**تنبيه الفوترة:** نشر Cloud Functions يتطلب خطة Firebase Blaze وربط حساب فوترة. توجد حصص استخدام مجانية للوظائف، لكن قد تُحتسب رسوم على الاستخدام أو موارد البناء والتخزين التي تتجاوز المجاني. لا تفعّل Blaze قبل مراجعة إعدادات الفوترة والتنبيهات. راجع [شرح Firebase الرسمي للفوترة](https://firebase.google.com/docs/functions/faq-and-troubleshooting).

ملف `firebase.json` يربط CLI بملف القواعد ومجلد الوظائف والاستضافة.

## نشر الموقع عبر GitHub Pages
1. افتح Settings > Pages في المستودع.
2. اختر Deploy from a branch.
3. اختر الفرع main والمجلد /(root)، ثم Save.
4. رابط الموقع بعد اكتمال النشر:
   https://a7med-j.github.io/python-academy/

## ملاحظات مهمة
- أول تشغيل لـ Pyodide ينزّل بيئة Python وقد يستغرق وقتاً حسب الاتصال.
- تشغيل الكود يتم داخل متصفح الطالب. هذا نموذج تعليمي أولي وليس بيئة معزولة بالكامل للأكواد العدائية.
- قواعد قاعدة البيانات الجديدة تمنع الطالب من تعديل النقاط والتقدم مباشرة. وظيفة الخادم تمنح 10 نقاط لكل درس وبالترتيب، وتمنع تكرار احتساب الدرس. هذا يحمي سجل النقاط من التعديل المباشر، لكنه لا يتحقق بعد من صحة حل المهمة البرمجية؛ يلزم إضافة اختبارات إجابة لكل درس قبل استخدام النقاط في جوائز أو منافسات.
- اختبر إنشاء حساب وتسجيل الدخول واستعادة كلمة المرور قبل دعوة الطلاب.

## هيكل المشروع
- `index.html`: واجهة الدخول ولوحة الطالب ومحرر Python.
- `css/style.css`: التصميم المتجاوب.
- `js/app.js`: الدخول واللغة والتقدم وتشغيل الكود.
- `js/firebase-config.js`: إعدادات Firebase.
- `js/lessons.js`: محتوى الدروس الاثني عشر.
- `database.rules.json`: قواعد Realtime Database.
- `firebase.json`: إعداد نشر القواعد عبر Firebase CLI.
