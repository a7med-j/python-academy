(() => {
const $ = id => document.getElementById(id);
let mode = "login", lang = "ar", currentLesson = 0, user = null, profile = {points:0,completedLessons:[]}, pyodide = null, taskPassed = false;
const APP_VERSION = "1.1.6";
const strings = {
ar:{logout:"تسجيل الخروج",loginHeading:"تسجيل الدخول",brandCaption:"تعلّم البرمجة من الصفر واصنع أفكارك بنفسك",forgotPassword:"نسيت كلمة المرور؟",noAccount:"ليس لديك حساب؟",createAccount:"أنشئ حساباً جديداً",eyebrow:"رحلتك في عالم البرمجة تبدأ هنا",heroTitle:'تعلّم Python،<br><span>وابنِ أفكارك بنفسك.</span>',heroText:"دروس تفاعلية، تحديات برمجية، ومشاريع صغيرة تأخذك من الصفر إلى أول برنامج تصنعه بنفسك.",point1:"تعلم خطوة بخطوة",point2:"جرّب الكود مباشرة",point3:"اجمع النقاط والإنجازات",welcome:"أهلاً بك!",authSub:"سجّل الدخول أو أنشئ حساباً لبدء التعلم.",login:"تسجيل الدخول",register:"حساب جديد",email:"البريد الإلكتروني",password:"كلمة المرور",yourName:"اسمك",safeNote:"بيانات حسابك محفوظة عبر Firebase.",learningPath:"مسارك التعليمي",hello:"مرحباً",keepGoing:"كل خطوة صغيرة تقرّبك من الاحتراف.",points:"نقطة",completed:"دروس مكتملة",courseTitle:"أساسيات Python",courseSub:"من أول سطر كود إلى مشروعك الأول.",beginner:"مبتدئ",nowLearning:"تتعلم الآن",backToLessons:"العودة للدروس",whatYouLearn:"ماذا ستتعلم؟",example:"مثال",pythonEditor:"محرر Python",runCode:"تشغيل الكود",reset:"إعادة المثال",output:"النتيجة",practiceTask:"مهمتك",markComplete:"إكمال الدرس +10 نقاط",footer:"صُممت لتتعلم بالممارسة.",minutes:"دقيقة",done:"مكتمل",start:"ابدأ الدرس",loading:"جارٍ تجهيز Python...",runFirst:"اضغط تشغيل لعرض النتيجة...",configMissing:"أكمل إعداد Firebase أولاً داخل js/firebase-config.js."},
en:{logout:"Log out",loginHeading:"Sign in",brandCaption:"Learn to code from scratch and build your own ideas",forgotPassword:"Forgot password?",noAccount:"Don’t have an account?",createAccount:"Create a new account",eyebrow:"Your coding journey starts here",heroTitle:'Learn Python,<br><span>build your own ideas.</span>',heroText:"Interactive lessons, coding challenges, and small projects take you from zero to your first program.",point1:"Learn step by step",point2:"Run code instantly",point3:"Earn points and badges",welcome:"Welcome!",authSub:"Sign in or create an account to start learning.",login:"Sign in",register:"Create account",email:"Email address",password:"Password",yourName:"Your name",safeNote:"Your account is powered by Firebase.",learningPath:"Your learning path",hello:"Hello",keepGoing:"Every small step takes you closer to mastery.",points:"points",completed:"lessons completed",courseTitle:"Python Fundamentals",courseSub:"From your first line of code to your first project.",beginner:"Beginner",nowLearning:"NOW LEARNING",backToLessons:"Back to lessons",whatYouLearn:"What you'll learn",example:"Example",pythonEditor:"Python editor",runCode:"Run code",reset:"Reset example",output:"Output",practiceTask:"Your mission",markComplete:"Complete lesson +10 points",footer:"Built for learning by doing.",minutes:"min",done:"Completed",start:"Start lesson",loading:"Preparing Python...",runFirst:"Click Run to see the output...",configMissing:"Finish Firebase setup in js/firebase-config.js."}
};
function t(key){return strings[lang][key]||key}
function applyLanguage(){document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(strings[lang][key])el.innerHTML=strings[lang][key]});$("languageBtn").textContent=lang==="ar"?"English":"العربية";renderLessons();if(currentLesson!==null && !$("lessonWorkspace").classList.contains("hidden"))showLesson(currentLesson)}
$("languageBtn").addEventListener("click",()=>{lang=lang==="ar"?"en":"ar";applyLanguage()});
$("loginTab").onclick=()=>setMode("login");$("registerTab").onclick=()=>setMode(mode==="login"?"register":"login");
function setMode(next){mode=next;$("loginTab").classList.toggle("active",mode==="login");$("registerTab").classList.toggle("active",mode==="register");$("nameLabel").classList.toggle("hidden",mode!=="register");$("nameField").classList.toggle("hidden",mode!=="register");$("displayName").classList.toggle("hidden",mode!=="register");$("resetPassword").classList.toggle("hidden",mode!=="login");$("displayName").required=mode==="register";$("authSubmit").textContent=t(mode);$("authMessage").textContent=""}
function showMessage(msg,error=true){$("authMessage").textContent=msg;$("authMessage").style.color=error?"#fda4af":"#5eead4"}
function configReady(){return window.firebaseConfig && window.firebaseConfig.apiKey!=="YOUR_API_KEY" && window.firebaseConfig.projectId!=="YOUR_PROJECT_ID"}
let auth=null, db=null, pendingRegistrationName=null, authQueue=Promise.resolve();
if(configReady()){firebase.initializeApp(window.firebaseConfig);auth=firebase.auth();db=firebase.database();auth.onAuthStateChanged(u=>{authQueue=authQueue.then(()=>handleAuth(u)).catch(err=>console.error("Auth handler failed:",err))})}
else showMessage(t("configMissing"));
$("authForm").addEventListener("submit",async e=>{e.preventDefault();if(!auth){showMessage(t("configMissing"));return}const email=$("email").value.trim(),password=$("password").value;try{if(mode==="login"){await auth.signInWithEmailAndPassword(email,password)}else{const name=$("displayName").value.trim();if(!name)throw new Error(lang==="ar"?"اكتب اسمك أولاً":"Please enter your name");pendingRegistrationName=name;const cred=await auth.createUserWithEmailAndPassword(email,password);await cred.user.updateProfile({displayName:name})}}catch(err){pendingRegistrationName=null;showMessage(authError(err.code))}});
function authError(code){const map={"auth/invalid-email":"البريد الإلكتروني غير صحيح","auth/user-not-found":"الحساب غير موجود","auth/wrong-password":"كلمة المرور غير صحيحة","auth/email-already-in-use":"البريد مستخدم مسبقاً","auth/weak-password":"كلمة المرور يجب أن تكون 6 أحرف على الأقل","auth/invalid-credential":"بيانات الدخول غير صحيحة"};return lang==="ar"?(map[code]||"حدث خطأ: "+code):code}
async function handleAuth(u){user=u;if(!u){$("authView").classList.remove("hidden");$("appView").classList.add("hidden");$("logoutBtn").classList.add("hidden");$("profileBtn").classList.add("hidden");return}$("authView").classList.add("hidden");$("appView").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");$("profileBtn").classList.remove("hidden");$("studentName").textContent=u.displayName||u.email.split("@")[0];try{const ref=db.ref("students/"+u.uid);const snap=await ref.once("value");if(!snap.exists()){await ref.set({name:pendingRegistrationName||u.displayName||"Student",email:u.email,createdAt:firebase.database.ServerValue.TIMESTAMP});pendingRegistrationName=null}const fresh=await ref.once("value");profile=fresh.val()||{};renderProfilePhoto();const progressSnap=await db.ref("studentProgress/"+u.uid).once("value");const progress=progressSnap.val()||{};profile.completedLessons=Object.keys(progress).filter(k=>progress[k]===true).map(Number).filter(Number.isInteger).sort((a,b)=>a-b);profile.points=profile.completedLessons.length*10;updateStats();renderLessons()}catch(e){console.error(e);showMessage(lang==="ar"?"تعذر تحميل بيانات الطالب. تحقق من قواعد قاعدة البيانات.":"Could not load student data. Check database rules.")}}$("logoutBtn").onclick=()=>auth&&auth.signOut();
// Profile, password and sharing
function renderProfilePhoto(){
 const photo=profile.photoData||"";
 const top=$("topProfileImage"),large=$("profilePhoto");
 [top,large].forEach(img=>{img.src=photo;img.classList.toggle("has-photo",!!photo)});
 $("topProfileInitial").classList.toggle("hidden",!!photo);
 $("profilePhotoInitial").classList.toggle("hidden",!!photo);
 $("profileDisplayName").textContent=user?.displayName||profile.name||user?.email?.split("@")[0]||"طالب";
 $("profileEmail").textContent=user?.email||"";
 $("appVersion").textContent=APP_VERSION;
}
$("profileBtn").onclick=()=>{ $("dashboardView").classList.add("hidden");$("profileView").classList.remove("hidden");renderProfilePhoto();window.scrollTo({top:0,behavior:"smooth"}) };
$("backFromProfile").onclick=()=>{$("profileView").classList.add("hidden");$("dashboardView").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"})};
// The transparent file input is positioned directly over the edit icon for reliable mobile picker activation.
$("profilePhotoInput").addEventListener("change",async e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(!file.type.startsWith("image/")){alert("يرجى اختيار ملف صورة.");e.target.value="";return}
 if(file.size>8*1024*1024){alert("حجم الصورة كبير. اختر صورة أقل من 8 ميجابايت.");e.target.value="";return}
 const reader=new FileReader();
 reader.onload=()=>{
  const img=new Image();
  img.onload=async()=>{
   const canvas=document.createElement("canvas"),max=320,scale=Math.min(1,max/Math.max(img.width,img.height));
   canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
   canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
   const data=canvas.toDataURL("image/jpeg",.78);
   try{await db.ref("students/"+user.uid+"/photoData").set(data);profile.photoData=data;renderProfilePhoto();alert("تم تحديث صورة الملف الشخصي.")}catch(err){console.error(err);alert("تعذر حفظ الصورة. تحقق من صلاحيات قاعدة البيانات.")}finally{$("profilePhotoInput").value=""}
  };
  img.onerror=()=>alert("تعذر قراءة الصورة المختارة.");
  img.src=reader.result;
 };
 reader.readAsDataURL(file);
});
$("changePasswordForm").addEventListener("submit",async e=>{
 e.preventDefault();const current=$("currentPassword").value,next=$("newPassword").value,confirm=$("confirmPassword").value,msg=$("passwordMessage"),btn=$("savePasswordBtn");
 msg.textContent="";
 if(next.length<6){msg.textContent="كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.";return}
 if(next!==confirm){msg.textContent="كلمتا المرور الجديدتان غير متطابقتين.";return}
 btn.disabled=true;
 try{
  const credential=firebase.auth.EmailAuthProvider.credential(user.email,current);
  await user.reauthenticateWithCredential(credential);
  await user.updatePassword(next);
  $("changePasswordForm").reset();msg.textContent="تم تغيير كلمة المرور بنجاح.";
 }catch(err){msg.textContent=err.code==="auth/wrong-password"||err.code==="auth/invalid-credential"?"كلمة المرور الحالية غير صحيحة.":err.code==="auth/weak-password"?"كلمة المرور الجديدة ضعيفة.":"تعذر تغيير كلمة المرور: "+(err.message||err.code)}
 finally{btn.disabled=false}
});
const appShareUrl=()=>window.location.origin+window.location.pathname;
$("shareAppBtn").onclick=async()=>{
 const data={title:"أكاديمية بايثون",text:"تعلم Python خطوة بخطوة مع أكاديمية بايثون",url:appShareUrl()};
 try{if(navigator.share)await navigator.share(data);else{await navigator.clipboard.writeText(data.url);alert("تم نسخ رابط التطبيق.")}}catch(err){if(err.name!=="AbortError")alert("تعذر مشاركة الرابط. استخدم زر نسخ الرابط.")}
};
$("copyAppLinkBtn").onclick=async()=>{
 try{await navigator.clipboard.writeText(appShareUrl());alert("تم نسخ رابط التطبيق. يمكنك إرساله عبر واتساب.")}catch(err){const field=document.createElement("textarea");field.value=appShareUrl();document.body.appendChild(field);field.select();document.execCommand("copy");field.remove();alert("تم نسخ رابط التطبيق.")}
};

$("resetPassword").onclick=async()=>{if(!auth){showMessage(t("configMissing"));return}const email=$("email").value.trim();if(!email){showMessage(lang==="ar"?"اكتب بريدك الإلكتروني أولاً":"Enter your email address first");return}try{await auth.sendPasswordResetEmail(email);showMessage(lang==="ar"?"أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك.": "Password reset email sent.",false)}catch(e){showMessage(authError(e.code))}};

function validateLesson(i,code,output){
 const lines=output.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 const has=(re)=>re.test(code), printed=has(/\bprint\s*\(/);
 switch(i){
 case 0:return printed&&(code.match(/\bprint\s*\(/g)||[]).length>=3&&lines.length>=3;
 case 1:{const vars=["name","age","city"];const printArgs=[...code.matchAll(/\bprint\s*\(([^)]*)\)/g)].map(m=>m[1]).join(" ");return vars.every(v=>new RegExp("\\b"+v+"\\s*=").test(code))&&vars.every(v=>new RegExp("\\b"+v+"\\b").test(printArgs))&&printed&&lines.length>=1;}
 case 2:return (code.match(/\binput\s*\(/g)||[]).length>=2&&has(/\+/)&&has(/\*/)&&printed&&lines.length>=2;
 case 3:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\+\s*5\b/)&&printed&&lines.length>=1;
 case 4:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\bif\b/)&&has(/\belse\s*:/)&&has(/>=|>/)&&printed&&lines.length>=1;
 case 5:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\bif\b/)&&has(/\band\b|\bor\b/)&&has(/>=|<=|>|</)&&printed&&lines.length>=1;
 case 6:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\bfor\b/)&&has(/\brange\s*\(/)&&printed&&lines.length>=10;
 case 7:return has(/\bwhile\b/)&&has(/\bguess\s*=/)&&has(/\bsecret\s*=/)&&has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&printed&&lines.length>=1;
 case 8:{const list=code.match(/\w+\s*=\s*\[([^\]]*)\]/);return !!list&&list[1].split(",").filter(x=>x.trim()).length>=5&&has(/\.append\s*\(/)&&has(/\bfor\b/)&&printed&&lines.length>=5;}
 case 9:return has(/\bdef\s+\w+\s*\(/)&&has(/\breturn\b/)&&has(/\*/)&&printed&&lines.length>=1;
 case 10:return has(/\blen\s*\(/)&&has(/\.upper\s*\(|\.lower\s*\(/)&&printed&&lines.length>=2;
 case 11:return has(/\bscore\s*=/)&&(code.match(/\binput\s*\(/g)||[]).length>=3&&has(/\bif\b/)&&printed&&lines.length>=1;
 default:return false;
 }
}

function taskHint(i){
 const ar=[
 "اطبع اسمك وعمرك وهوايتك في ثلاثة أسطر منفصلة باستخدام print().",
 "أنشئ متغيرات باسم name و age و city، ثم اطبع القيم الثلاث.",
 "استقبل رقمين من المستخدم، ثم اطبع مجموعهما وحاصل ضربهما.",
 "استقبل العمر كعدد، واطبع العمر بعد إضافة 5 سنوات.",
 "استقبل الدرجة كعدد واستخدم if و else لطباعة ناجح أو راسب.",
 "استقبل رقماً وتحقق باستخدام if و and هل يقع بين 1 و100.",
 "استقبل رقماً واطبع جدول ضربه من 1 إلى 10 باستخدام for و range().",
 "أنشئ لعبة تخمين تستخدم while و input() و int().",
 "أنشئ قائمة فيها خمسة أسماء على الأقل، أضف اسماً بـ append() واطبع عناصرها.",
 "أنشئ دالة تستقبل رقمين وتعيد حاصل ضربهما باستخدام return.",
 "استقبل اسماً واعرض عدد حروفه وشكله بالأحرف الكبيرة أو الصغيرة.",
 "أنشئ لعبة من ثلاثة أسئلة، واستقبل الإجابات واحسب النقاط."
 ];
 const en=[
 "Print your name, age and hobby on three separate lines using print().",
 "Create name, age and city variables, then print all three values.",
 "Read two numbers, then print their sum and product.",
 "Read an age as a number and print the age after five years.",
 "Read a numeric grade and use if/else to print pass or fail.",
 "Read a number and use if/and to check whether it is between 1 and 100.",
 "Read a number and print its multiplication table from 1 to 10 using for/range().",
 "Create a guessing game using while, input() and int().",
 "Create a list with at least five names, append one name and print its items.",
 "Create a function that accepts two numbers and returns their product.",
 "Read a name and display its length and uppercase or lowercase form.",
 "Create a three-question quiz, read answers and calculate the score."
 ];
 return (lang==="ar"?ar:en)[i]||"راجع المطلوب وحاول مرة أخرى.";
}

function explainLine(line){
 const s=line.trim();
 if(!s)return lang==="ar"?"سطر فارغ للفصل بين أجزاء الكود.":"Blank line separates code sections.";
 if(/^#/.test(s))return lang==="ar"?"تعليق توضيحي: لا ينفذه Python، بل يشرح الكود للقارئ.":"Comment: Python does not execute this; it explains the code.";
 if(/^(if|elif)\b/.test(s))return lang==="ar"?"شرط: يفحص التعبير، وينفذ الكتلة المزاحة تحته إذا تحقق الشرط.":"Condition: checks an expression and runs the indented block when true.";
 if(/^else\s*:/.test(s))return lang==="ar"?"فرع بديل: ينفذ عندما لا يتحقق الشرط السابق.":"Alternative branch: runs when the previous condition is false.";
 if(/^for\b/.test(s))return lang==="ar"?"حلقة تكرار: تمر على عناصر أو أرقام وتكرر الأوامر داخلها.":"For loop: iterates through items or numbers and repeats the indented block.";
 if(/^while\b/.test(s))return lang==="ar"?"حلقة شرطية: تكرر الأوامر ما دام الشرط صحيحاً؛ تأكد من تغيير قيمة تؤثر في الشرط.":"While loop: repeats while its condition is true; update a value that affects the condition.";
 if(/^def\b/.test(s))return lang==="ar"?"تعريف دالة: ينشئ أمراً قابلاً لإعادة الاستخدام، وما بين القوسين مدخلات الدالة.":"Function definition: creates reusable code; values in parentheses are its parameters.";
 if(/^return\b/.test(s))return lang==="ar"?"إرجاع النتيجة من الدالة إلى المكان الذي استدعاها.":"Returns a result from the function to its caller.";
 if(/\bprint\s*\(/.test(s)){const arg=(s.match(/\bprint\s*\((.*)\)/)||[])[1]?.trim()||"";const quoted=/^(["']).*\1$/.test(arg);const numeric=/^-?\d+(\.\d+)?$/.test(arg);if(lang==="ar"){if(quoted)return "print() تعرض نصاً؛ لاحظ أن النص محاط بعلامتي تنصيص.";if(numeric)return "print() تعرض رقماً. لاحظ أنه مكتوب بدون علامتي تنصيص، لذلك يتعامل Python معه كعدد ويمكن استخدامه في العمليات الحسابية.";return "print() تعرض القيمة أو النص في نافذة النتائج.";}if(quoted)return "print() displays text surrounded by quotation marks.";if(numeric)return "print() displays a number without quotation marks, so Python treats it as a number that can be used in calculations.";return "print() displays a value or text in the output area.";}
 if(/\binput\s*\(/.test(s))return lang==="ar"?"input() تطلب من المستخدم إدخال قيمة، وتعيدها كنص.":"input() asks the user for a value and returns it as text.";
 if(/\bint\s*\(/.test(s))return lang==="ar"?"int() يحوّل القيمة إلى عدد صحيح حتى يمكن إجراء العمليات الحسابية.":"int() converts a value to an integer for arithmetic.";
 if(/\.append\s*\(/.test(s))return lang==="ar"?"append() تضيف عنصراً جديداً إلى نهاية القائمة.":"append() adds a new item to the end of a list.";
 if(/\brange\s*\(/.test(s))return lang==="ar"?"range() تنشئ تسلسلاً من الأرقام لاستخدامه غالباً مع حلقات for.":"range() creates a sequence of numbers, commonly used with for loops.";
 if(/\b(len|upper|lower)\s*\(|\.(upper|lower)\s*\(/.test(s))return lang==="ar"?"دالة أو طريقة لمعالجة النص أو معرفة عدد عناصره/حروفه.":"A function or method that processes text or measures its length.";
 if(/^[A-Za-z_][\w]*\s*=/.test(s))return lang==="ar"?"إسناد قيمة إلى متغير: الاسم على اليسار والقيمة أو العملية على اليمين.":"Variable assignment: the name is on the left and its value or expression is on the right.";
 if(/^\s+/.test(line))return lang==="ar"?"سطر داخل كتلة برمجية؛ المسافة البادئة تحدد الأوامر التابعة للشرط أو الحلقة أو الدالة.":"Indented statement: indentation marks code belonging to a condition, loop, or function.";
 return lang==="ar"?"ينفذ هذا السطر تعبيراً أو عملية Python حسب الرموز والكلمات المستخدمة.":"This line evaluates a Python expression or operation.";
}
function explainCode(code){return "<div class='code-explanations'><h4>"+(lang==="ar"?"شرح الكود سطراً بسطر":"Line-by-line code explanation")+"</h4>"+code.split("\n").map((line,i)=>"<div class='code-explain-row'><bdi dir='ltr' class='code-line-ltr'>"+escapeHtml(line||" ")+"</bdi><p dir='rtl'>"+escapeHtml(explainLine(line))+"</p></div>").join("")+"</div>"}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}

function updateStats(){$("pointsValue").textContent=profile.points||0;$("completedValue").textContent=(profile.completedLessons||[]).length+"/12"}
function renderLessons(){if(!$("lessonGrid"))return;$("lessonGrid").innerHTML=window.LESSONS.map((l,i)=>{const done=(profile.completedLessons||[]).includes(i);return '<button class="lesson-card" data-lesson="'+i+'"><span class="lesson-number">'+String(i+1).padStart(2,"0")+'</span><h3>'+(lang==="ar"?l.title:l.en)+'</h3><p>'+l.desc+'</p><span class="lesson-meta"><span>'+l.time+'</span><b class="'+(done?"done":"")+'">'+(done?"✓ "+t("done"):t("start"))+'</b></span></button>'}).join("");document.querySelectorAll("[data-lesson]").forEach(b=>b.addEventListener("click",()=>showLesson(Number(b.dataset.lesson))))}
function showLesson(i){currentLesson=i;taskPassed=false;const l=window.LESSONS[i];$("lessonWorkspace").classList.remove("hidden");$("lessonTitle").textContent=lang==="ar"?l.title:l.en;$("lessonDescription").textContent=l.desc;$("lessonContent").innerHTML="<ul>"+l.learn.map(x=>"<li>"+x+"</li>").join("")+"</ul>";$("lessonExample").textContent=l.example;$("codeDetails").innerHTML=explainCode(l.example);$("exampleEditor").value=l.example;$("taskEditor").value="";$("lessonTask").textContent=l.task;$("exampleOutput").textContent=t("runFirst");$("taskOutput").textContent=lang==="ar"?"اكتب حل المهمة ثم اضغط تحقق من الحل.":"Write your task solution, then check it.";$("completeLesson").disabled=(profile.completedLessons||[]).includes(i)||!taskPassed;$("completeLesson").textContent=$("completeLesson").disabled?(lang==="ar"?"أكمل المهمة أولاً":"Complete the task first"):t("markComplete");$("lessonWorkspace").scrollIntoView({behavior:"smooth",block:"start"})}
$("closeLesson").onclick=()=>{$("lessonWorkspace").classList.add("hidden");$("lessonGrid").scrollIntoView({behavior:"smooth"})};
function friendlyPythonError(raw){
 const msg=String(raw||"");
 const nameMatch=msg.match(/NameError:\s*name\s+['"]([^'"]+)['"]\s+is not defined/i);
 const suggestionMatch=msg.match(/Did you mean:\s*['"]([^'"]+)['"]\?/i);
 if(nameMatch){const wrong=nameMatch[1],suggestion=suggestionMatch?.[1];if(suggestion)return lang==="ar"?"لم يتعرّف Python على «"+wrong+"» لأن كتابة الأمر غير صحيحة. هل تقصد «"+suggestion+"»؟\n\nفي Python يجب كتابة الأمر print بحروف صغيرة؛ فهي تفرّق بين الحروف الكبيرة والصغيرة. صحّح الكلمة ثم حاول مرة أخرى.":"Python does not recognize '"+wrong+"'. Did you mean '"+suggestion+"'? Python is case-sensitive; write print in lowercase.";return lang==="ar"?"لم يتعرّف Python على الاسم «"+wrong+"». تأكد من صحة كتابته وأنك عرّفته قبل استخدامه.":"Python does not recognize '"+wrong+"'. Check its spelling and define it before use.";}
 if(/SyntaxError/.test(msg))return lang==="ar"?"هناك خطأ في كتابة الكود. راجع الأقواس وعلامات التنصيص والنقطتين (:)، وتأكد من إغلاق الأقواس.":"There is a syntax mistake. Check brackets, quotation marks and colons.";
 if(/IndentationError|TabError/.test(msg))return lang==="ar"?"المسافات في بداية السطر غير صحيحة. أزح الأوامر التابعة للشرط أو الحلقة إلى الداخل بمسافات متساوية.":"The indentation is incorrect. Indent statements inside the condition or loop consistently.";
 if(/ZeroDivisionError/.test(msg))return lang==="ar"?"لا يمكن قسمة عدد على صفر. اجعل العدد الذي تقسم عليه مختلفاً عن صفر.":"You cannot divide by zero. Use a non-zero divisor.";
 if(/ValueError/.test(msg))return lang==="ar"?"القيمة المدخلة غير مناسبة. إذا استخدمت int() فأدخل رقماً صحيحاً مثل 12.":"The entered value is not suitable. If you use int(), enter a whole number such as 12.";
 if(/TypeError/.test(msg))return lang==="ar"?"نوع البيانات لا يناسب العملية. تأكد أنك لا تجمع نصاً مع رقم، واستخدم int() لتحويل النص إلى عدد عند الحاجة.":"The data types do not match the operation. Convert text to a number with int() when needed.";
 if(/IndexError/.test(msg))return lang==="ar"?"طلبت عنصراً غير موجود في القائمة. تذكّر أن ترتيب العناصر يبدأ من الصفر.":"You requested an item that is not in the list. Remember that indexes start at zero.";
 return lang==="ar"?"لم يتمكن Python من تشغيل الكود. راجع اسم الأمر وطريقة كتابته والأقواس وعلامات التنصيص.":"Python could not run the code. Check command names, brackets and quotation marks.";
}

async function executePython(code,out){
 out.textContent=t("loading");
 try{
  if(!pyodide)pyodide=await loadPyodide();
  let output="",inputChars=[];
  pyodide.setStdout({batched:s=>output+=s+"\n"});
  pyodide.setStderr({batched:s=>output+=s+"\n"});
  pyodide.setStdin({stdin:()=>{
   if(!inputChars.length){
    const answer=window.prompt(lang==="ar"?"أدخل قيمة للبرنامج:":"Enter a value for the program:");
    if(answer===null)return -1;
    inputChars=Array.from(answer+"\n");
   }
   return inputChars.shift().charCodeAt(0);
  }});
  await pyodide.runPythonAsync(code);
  return {ok:true,output:output.trim()||"(No output)"};
 }catch(e){return {ok:false,output:String(e)}}
}
$("runExample").onclick=async()=>{const b=$("runExample");b.disabled=true;const r=await executePython($("exampleEditor").value,$("exampleOutput"));$("exampleOutput").textContent=r.output;b.disabled=false};
$("resetExample").onclick=()=>{$("exampleEditor").value=window.LESSONS[currentLesson].example;$("exampleOutput").textContent=t("runFirst")};
$("runTask").onclick=async()=>{
 const b=$("runTask"),code=$("taskEditor").value.trim();b.disabled=true;
 if(!code){$("taskOutput").textContent=lang==="ar"?"اكتب حلك أولاً في محرر المهمة.":"Write your solution in the task editor first.";b.disabled=false;return}
 const r=await executePython(code,$("taskOutput"));
 if(!r.ok){taskPassed=false;$("taskOutput").textContent=(lang==="ar"?"لم تنجح المحاولة بعد. إليك شرح الخطأ وطريقة إصلاحه:\n\n":"Not quite yet. Here is the error explained:\n\n")+friendlyPythonError(r.output);$("completeLesson").disabled=true;b.disabled=false;return}
 taskPassed=validateLesson(currentLesson,code,r.output);
 const feedback=taskPassed
  ?(lang==="ar"?"✓ أحسنت! اجتزت المهمة بنجاح. يمكنك الآن إكمال الدرس.":"✓ Great! You passed the task. You can now complete the lesson.")
  :(lang==="ar"?"✗ لم تجتز المهمة بعد.\n"+taskHint(currentLesson):"✗ Task not passed yet.\n"+taskHint(currentLesson));
 $("taskOutput").textContent=r.output+"\n\n"+feedback;
 $("completeLesson").disabled=!taskPassed||(profile.completedLessons||[]).includes(currentLesson);
 if(taskPassed)$("completeLesson").textContent=t("markComplete");
 b.disabled=false;
};
$("resetTask").onclick=()=>{$("taskEditor").value="";taskPassed=false;$("taskOutput").textContent=lang==="ar"?"اكتب حل المهمة ثم اضغط تحقق من الحل.":"Write your task solution, then check it.";$("completeLesson").disabled=true};
$("taskEditor").addEventListener("input",()=>{taskPassed=false;$("completeLesson").disabled=true});
function showLessonCongratulations(){
 const finalLesson=currentLesson>=window.LESSONS.length-1;
 $("congratsTitle").textContent=finalLesson
  ?(lang==="ar"?"🎉 تهانينا! أكملت الأكاديمية":"🎉 Congratulations! You completed the academy")
  :(lang==="ar"?"🎉 أحسنت! أنهيت الدرس بنجاح":"🎉 Great job! Lesson completed");
 $("congratsMessage").textContent=finalLesson
  ?(lang==="ar"?"أكملت جميع دروس أكاديمية بايثون. واصلت التعلم حتى النهاية!":"You completed every Python Academy lesson. Fantastic work!")
  :(lang==="ar"?"تم حفظ إنجازك وإضافة 10 نقاط إلى رصيدك. مستعد للدرس التالي؟":"Your progress is saved and 10 points have been added. Ready for the next lesson?");
 $("nextLessonBtn").textContent=lang==="ar"?"انتقل إلى الدرس التالي":"Go to next lesson";
 $("homeAfterLessonBtn").textContent=lang==="ar"?"الصفحة الرئيسية":"Home";
 $("nextLessonBtn").classList.toggle("hidden",finalLesson);
 $("lessonCongrats").classList.remove("hidden");
 document.body.classList.add("modal-open");
}
function closeLessonCongratulations(){
 $("lessonCongrats").classList.add("hidden");
 document.body.classList.remove("modal-open");
}
$("nextLessonBtn").onclick=()=>{
 closeLessonCongratulations();
 if(currentLesson<window.LESSONS.length-1){
  showLesson(currentLesson+1);
  $("lessonWorkspace").scrollIntoView({behavior:"smooth",block:"start"});
 }
};
$("homeAfterLessonBtn").onclick=()=>{
 closeLessonCongratulations();
 $("lessonWorkspace").classList.add("hidden");
 $("dashboardView").classList.remove("hidden");
 $("profileView").classList.add("hidden");
 window.scrollTo({top:0,behavior:"smooth"});
};
$("completeLesson").onclick=async()=>{
 if(!user||currentLesson===null)return;
 const btn=$("completeLesson");
 if((profile.completedLessons||[]).includes(currentLesson))return;
 if(!taskPassed){alert(lang==="ar"?"يجب تشغيل الكود واجتياز المهمة أولاً.":"Run your code and pass the task first.");return}
 btn.disabled=true;
 btn.textContent=lang==="ar"?"جارٍ حفظ الإنجاز...":"Saving progress...";
 try{
  await db.ref("studentProgress/"+user.uid+"/"+currentLesson).set(true);
  if(!profile.completedLessons.includes(currentLesson))profile.completedLessons.push(currentLesson);
  profile.completedLessons.sort((a,b)=>a-b);
  profile.points=profile.completedLessons.length*10;
  updateStats();
  renderLessons();
  showLessonCongratulations();
 }catch(e){
  console.error(e);
  alert(lang==="ar"?"تعذر حفظ الإنجاز: "+(e.message||e.code):"Could not save progress: "+(e.message||e.code));
  btn.disabled=false;
  btn.textContent=t("markComplete");
 }
};
applyLanguage();
})();