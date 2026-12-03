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

## نشر قواعد قاعدة البيانات
ملف القواعد `database.rules.json` جاهز.
- من Firebase Console افتح Realtime Database > Rules.
- استبدل القواعد بمحتوى الملف ثم اضغط Publish.

أو عبر Firebase CLI بعد ربط المشروع الصحيح:
```bash
firebase use --add
firebase deploy --only database
```
ملف `firebase.json` يربط Firebase CLI بملف القواعد.

## نشر الموقع عبر GitHub Pages
1. افتح Settings > Pages في المستودع.
2. اختر Deploy from a branch.
3. اختر الفرع main والمجلد /(root)، ثم Save.
4. رابط الموقع بعد اكتمال النشر:
   https://a7med-j.github.io/python-academy/

## ملاحظات مهمة
- أول تشغيل لـ Pyodide ينزّل بيئة Python وقد يستغرق وقتاً حسب الاتصال.
- تشغيل الكود يتم داخل متصفح الطالب. هذا نموذج تعليمي أولي وليس بيئة معزولة بالكامل للأكواد العدائية.
- قواعد النسخة الأولية تمنع الطالب من قراءة ملف طالب آخر، لكنها تسمح لصاحب الحساب بتعديل نقاطه وتقدم دروسه. لا تعتبر النقاط موثوقة للمنافسات أو الجوائز قبل نقل احتسابها إلى خادم موثوق مثل Cloud Functions.
- اختبر إنشاء حساب وتسجيل الدخول واستعادة كلمة المرور قبل دعوة الطلاب.

## هيكل المشروع
- `index.html`: واجهة الدخول ولوحة الطالب ومحرر Python.
- `css/style.css`: التصميم المتجاوب.
- `js/app.js`: الدخول واللغة والتقدم وتشغيل الكود.
- `js/firebase-config.js`: إعدادات Firebase.
- `js/lessons.js`: محتوى الدروس الاثني عشر.
- `database.rules.json`: قواعد Realtime Database.
- `firebase.json`: إعداد نشر القواعد عبر Firebase CLI.
