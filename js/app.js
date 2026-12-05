(() => {
const $ = id => document.getElementById(id);
let mode = "login", lang = "ar", currentLesson = 0, selectedLevel = null, selectedSection = null, user = null, profile = {points:0,completedLessons:[]}, pyodide = null, pyodideLoading = null, taskPassed = false, quizPassed = false, sectionExamPassed = false;
const APP_VERSION = "2.6.2";
const strings = {
ar:{logout:"تسجيل الخروج",loginHeading:"تسجيل الدخول",brandCaption:"تعلّم البرمجة من الصفر واصنع أفكارك بنفسك",forgotPassword:"نسيت كلمة المرور؟",noAccount:"ليس لديك حساب؟",createAccount:"أنشئ حساباً جديداً",eyebrow:"رحلتك في عالم البرمجة تبدأ هنا",heroTitle:'تعلّم Python،<br><span>وابنِ أفكارك بنفسك.</span>',heroText:"دروس تفاعلية، تحديات برمجية، ومشاريع صغيرة تأخذك من الصفر إلى أول برنامج تصنعه بنفسك.",point1:"تعلم خطوة بخطوة",point2:"جرّب الكود مباشرة",point3:"اجمع النقاط والإنجازات",welcome:"أهلاً بك!",authSub:"سجّل الدخول أو أنشئ حساباً لبدء التعلم.",login:"تسجيل الدخول",register:"حساب جديد",email:"البريد الإلكتروني",password:"كلمة المرور",yourName:"اسمك",safeNote:"بيانات حسابك محفوظة عبر Firebase.",learningPath:"مسارك التعليمي",hello:"مرحباً",keepGoing:"كل خطوة صغيرة تقرّبك من الاحتراف.",points:"نقطة",completed:"دروس مكتملة",courseTitle:"مستويات التعلم",courseSub:"اختر مسارك وابدأ من الأساسيات حتى بناء المشاريع.",resumeLearning:"ابدأ من حيث توقفت",beginner:"مبتدئ",nowLearning:"تتعلم الآن",backToLessons:"العودة للدروس",whatYouLearn:"ماذا ستتعلم؟",example:"مثال",pythonEditor:"محرر Python",runCode:"تشغيل الكود",reset:"إعادة المثال",output:"النتيجة",practiceTask:"مهمتك",markComplete:"إكمال الدرس +10 نقاط",footer:"صُممت لتتعلم بالممارسة.",minutes:"دقيقة",done:"مكتمل",start:"ابدأ الدرس",loading:"جارٍ تجهيز Python...",runFirst:"اضغط تشغيل لعرض النتيجة...",configMissing:"أكمل إعداد Firebase أولاً داخل js/firebase-config.js."},
en:{logout:"Log out",loginHeading:"Sign in",brandCaption:"Learn to code from scratch and build your own ideas",forgotPassword:"Forgot password?",noAccount:"Don’t have an account?",createAccount:"Create a new account",eyebrow:"Your coding journey starts here",heroTitle:'Learn Python,<br><span>build your own ideas.</span>',heroText:"Interactive lessons, coding challenges, and small projects take you from zero to your first program.",point1:"Learn step by step",point2:"Run code instantly",point3:"Earn points and badges",welcome:"Welcome!",authSub:"Sign in or create an account to start learning.",login:"Sign in",register:"Create account",email:"Email address",password:"Password",yourName:"Your name",safeNote:"Your account is powered by Firebase.",learningPath:"Your learning path",hello:"Hello",keepGoing:"Every small step takes you closer to mastery.",points:"points",completed:"lessons completed",courseTitle:"Learning Paths",courseSub:"Choose your path and progress from fundamentals to real projects.",resumeLearning:"Resume learning",beginner:"Beginner",nowLearning:"NOW LEARNING",backToLessons:"Back to lessons",whatYouLearn:"What you'll learn",example:"Example",pythonEditor:"Python editor",runCode:"Run code",reset:"Reset example",output:"Output",practiceTask:"Your mission",markComplete:"Complete lesson +10 points",footer:"Built for learning by doing.",minutes:"min",done:"Completed",start:"Start lesson",loading:"Preparing Python...",runFirst:"Click Run to see the output...",configMissing:"Finish Firebase setup in js/firebase-config.js."}
};
function t(key){return strings[lang][key]||key}
function applyLanguage(){document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(strings[lang][key])el.innerHTML=strings[lang][key]});$("languageBtn").textContent=lang==="ar"?"English":"العربية";if($("resumeLearningBtn"))$("resumeLearningBtn").textContent=t("resumeLearning");renderLessons();if(currentLesson!==null && !$("lessonWorkspace").classList.contains("hidden"))showLesson(currentLesson)}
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
 const microLesson=window.LESSONS[i];
 if(microLesson?.taskValidator==="microOperator"){
  const executable=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n").replace(/("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')/g," ");
  const pattern=new RegExp(microLesson.operatorPattern);
  const hasPowerOperation=pattern.test(executable);
  const hasPrintStatement=/\bprint\s*\(/.test(executable);
  return hasPowerOperation&&hasPrintStatement&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="calculatorProject"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n").replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g," ");
  return /\bwhile\b/.test(clean)&&([...clean.matchAll(/\binput\s*\(/g)].length>=3)&&/\bfloat\s*\(/.test(clean)&&/\bbreak\b/.test(clean)&&/\bif\b/.test(clean)&&/\belif\b/.test(clean)&&/\+/.test(clean)&&/-/.test(clean)&&/(?<!\*)\*(?!\*)/.test(clean)&&/(?<!\/)\/(?!\/)/.test(clean)&&/if\s+[A-Za-z_]\w*\s*!=\s*0/.test(clean)&&/\bprint\s*\(/.test(clean)&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="guessingGameProject"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n").replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g," ");
  const counterIncrement=/\b[A-Za-z_]\w*\s*\+=\s*1\b|\b([A-Za-z_]\w*)\s*=\s*\1\s*\+\s*1\b/.test(clean);
  return /\bwhile\b/.test(clean)&&/\binput\s*\(/.test(clean)&&/\bint\s*\(/.test(clean)&&counterIncrement&&/\bif\b/.test(clean)&&/\belif\b/.test(clean)&&/[<>]/.test(clean)&&/\bprint\s*\(/.test(clean)&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="comparisonOperators"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n").replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g," ");
  const operators=clean.match(/==|!=|>=|<=|(?<![=!<>])>|(?<![=!<>])</g)||[];
  return operators.length>=3&&/\bprint\s*\(/.test(clean)&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="logicalOperators"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n").replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g," ");
  const printCalls=[...clean.matchAll(/\bprint\s*\(([^()]*)\)/g)];
  const printedItems=printCalls.reduce((total,match)=>total+match[1].split(",").filter(item=>item.trim()).length,0);
  return /\band\b/.test(clean)&&/\bor\b/.test(clean)&&/\bnot\b/.test(clean)&&printedItems>=3&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="variablesBasic"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n").replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g," ");
  const assigned=[...clean.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);
  const printed=[...clean.matchAll(/\bprint\s*\(([^)]*)\)/g)].flatMap(m=>[...m[1].matchAll(/\b([A-Za-z_]\w*)\b/g)].map(x=>x[1]));
  return new Set(assigned).size>=3&&new Set(printed.filter(name=>assigned.includes(name))).size>=3&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="basicDataTypes"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n");
  const assignments=[...clean.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*(.+)$/gm)];
  const values=assignments.map(m=>m[2].trim());
  const types=[values.some(v=>/^(['"]).*\1$/.test(v)),values.some(v=>/^\d+$/.test(v)),values.some(v=>/^\d+\.\d+$/.test(v)),values.some(v=>/^(True|False)$/.test(v))];
  const printed=[...clean.matchAll(/\bprint\s*\(([^)]*)\)/g)].flatMap(m=>[...m[1].replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/g," ").matchAll(/\b([A-Za-z_]\w*)\b/g)].map(x=>x[1]));
  return types.every(Boolean)&&new Set(printed.filter(name=>assignments.some(m=>m[1]===name))).size>=4&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="typeFunction"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n");
  const assigned=[...clean.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);
  const typed=[...clean.matchAll(/\btype\s*\(\s*([A-Za-z_]\w*)\s*\)/g)].map(m=>m[1]);
  const printBodies=[...clean.matchAll(/\bprint\s*\(([^\n]*)\)/g)].map(m=>m[1]);
  const printedTypes=printBodies.flatMap(body=>[...body.matchAll(/\btype\s*\(\s*([A-Za-z_]\w*)\s*\)/g)].map(m=>m[1]));
  return new Set(assigned).size>=3&&new Set(typed.filter(name=>assigned.includes(name))).size>=3&&new Set(printedTypes.filter(name=>assigned.includes(name))).size>=3&&lines.length>=1;
 }
 if(microLesson?.taskValidator==="typeConversion"){
  const clean=code.split(/\r?\n/).map(line=>line.replace(/#.*$/,"")).join("\n");
  return /\bint\s*\(/.test(clean)&&/\bfloat\s*\(/.test(clean)&&/\bprint\s*\(/.test(clean)&&lines.length>=1;
 }
 const has=(re)=>re.test(code), printed=has(/\bprint\s*\(/);
 switch(i){
 case 0:return printed&&(code.match(/\bprint\s*\(/g)||[]).length>=3&&lines.length>=3;
 case 1:return false;
 case 2:{const assigned=[...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);return new Set(assigned).size>=2&&has(/\+/)&&has(/-/)&&has(/\*/)&&has(/\//)&&has(/\/\/|%|\*\*/)&&printed&&lines.length>=7;}
 case 3:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\+\s*5\b/)&&printed&&lines.length>=1;
 case 4:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\bif\b/)&&has(/\belse\s*:/)&&has(/>=|>/)&&printed&&lines.length>=1;
 case 5:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\bif\b/)&&has(/\band\b|\bor\b/)&&has(/>=|<=|>|</)&&printed&&lines.length>=1;
 case 6:return has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&has(/\bfor\b/)&&has(/\brange\s*\(/)&&printed&&lines.length>=10;
 case 7:{const assigned=[...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);const counterIncrement=/\b[A-Za-z_]\w*\s*\+=\s*1\b|\b([A-Za-z_]\w*)\s*=\s*\1\s*\+\s*1\b/.test(code);return has(/\bwhile\b/)&&assigned.length>=2&&has(/\binput\s*\(/)&&has(/\bint\s*\(/)&&counterIncrement&&has(/\bif\b/)&&has(/</)&&has(/>/)&&printed&&lines.length>=1;}
 case 8:{const list=code.match(/\w+\s*=\s*\[([^\]]*)\]/);return !!list&&list[1].split(",").filter(x=>x.trim()).length>=5&&has(/\.append\s*\(/)&&has(/\bfor\b/)&&printed&&lines.length>=5;}
 case 9:return has(/\bdef\s+calculate_area\s*\(/)&&has(/\breturn\b/)&&has(/\*/)&&printed&&lines.length>=1;
 case 10:{const assigned=[...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);return new Set(assigned).size>=3&&has(/\+/)&&has(/\.upper\s*\(/)&&has(/\.lower\s*\(/)&&printed&&lines.length>=2;}
 case 11:{const assigned=[...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);return assigned.length>=1&&(code.match(/\binput\s*\(/g)||[]).length>=3&&has(/\bif\b/)&&printed&&lines.length>=1;}
 case 12:return has(/\bmax\s*\(/)&&has(/\bmin\s*\(/)&&has(/\bsum\s*\(/)&&has(/\blen\s*\(/)&&has(/\baverage\s*=/)&&printed&&lines.length>=5;
 case 47:return false;
 default:{const lesson=window.LESSONS[i];if(!lesson)return false;
 if(lesson.taskValidator==="formattedNameScore"){
  const assignments=[...code.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(m=>m[1]);
  const comments=code.split(/\r?\n/).some(line=>/^\s*#\s*\S/.test(line));
  const fPrints=[...code.matchAll(/\bprint\s*\(\s*f(["'])([\s\S]*?)\1\s*\)/g)];
  const sameSentence=fPrints.some(match=>{
   const names=[...match[2].matchAll(/\{\s*([A-Za-z_]\w*)\s*\}/g)].map(m=>m[1]);
   return new Set(names.filter(name=>assignments.includes(name))).size>=2;
  });
  return comments&&sameSentence&&lines.length>=1;
 }
 if(!lesson.validation)return false;const functionCount=(code.match(/\bdef\s+\w+\s*\(/g)||[]).length;const classCount=(code.match(/\bclass\s+\w+/g)||[]).length;const testCount=(code.match(/\bdef\s+test_\w*/g)||[]).length;const forCount=(code.match(/\bfor\b/g)||[]).length;if(lesson.minFunctionCount&&functionCount<lesson.minFunctionCount)return false;if(lesson.minClassCount&&classCount<lesson.minClassCount)return false;if(lesson.minTestCount&&testCount<lesson.minTestCount)return false;if(lesson.minForCount&&forCount<lesson.minForCount)return false;if(lesson.requireTernary&&!/=\s*[^;\n]*\bif\b[^;\n]*\belse\b/.test(code))return false;return lesson.validation.every(pattern=>new RegExp(pattern).test(code))&&(lesson.requirePrint===false||printed)&&lines.length>=(lesson.minLines||1);}
 }
}

function taskHint(i){
 const ar=[
 "اطبع اسمك وعمرك وهوايتك في ثلاثة أسطر منفصلة باستخدام print().",
 "أنشئ name و age و city، واطبع القيم وأنواعها باستخدام type()، ثم حوّل نصاً إلى int.",
 "استخدم a و b واطبع الجمع والطرح والضرب والقسمة والقسمة الصحيحة وباقي القسمة والأس.",
 "استقبل العمر كعدد، واطبع العمر بعد إضافة 5 سنوات.",
 "استقبل الدرجة كعدد واستخدم if و else لطباعة ناجح أو راسب.",
 "استقبل رقماً وتحقق باستخدام if و and هل يقع بين 1 و100.",
 "استقبل رقماً واطبع جدول ضربه من 1 إلى 10 باستخدام for و range().",
 "أنشئ لعبة تخمين تستخدم while و input() و int()، وتزيد عداد attempts وتعرض تلميحاً أكبر أو أصغر.",
 "أنشئ قائمة فيها خمسة أسماء على الأقل، أضف اسماً بـ append() ثم اطبع كل اسم باستخدام for.",
 "أنشئ دالة تستقبل رقمين وتعيد حاصل ضربهما باستخدام return.",
 "أنشئ متغيرين للاسم الأول واسم العائلة، وادمجهما، ثم اطبع الاسم الكامل بالأحرف الكبيرة والصغيرة.",
 "أنشئ برنامجاً من ثلاثة أسئلة واجمع نقطة لكل إجابة صحيحة.",
 "أنشئ قائمة بأسعار خمسة منتجات، وخزّن المتوسط في average، ثم اطبع max وmin وsum وlen والمتوسط."
 ];
 const en=[
 "Print your name, age and hobby on three separate lines using print().",
 "Create name, age and city variables, then print all three values.",
 "Use a and b, then print addition, subtraction, multiplication, division, floor division, remainder and power.",
 "Read an age as a number and print the age after five years.",
 "Read a numeric grade and use if/else to print pass or fail.",
 "Read a number and use if/and to check whether it is between 1 and 100.",
 "Read a number and print its multiplication table from 1 to 10 using for/range().",
 "Create a guessing game using while, input() and int(), count attempts and show higher/lower hints.",
 "Create a list with at least five names, append one name, then print each name using for.",
 "Create a function that accepts two numbers and returns their product.",
 "Create first and last name variables, combine them, then print the full name in uppercase and lowercase.",
 "Create a three-question program and add one point for each correct answer.",
 "Create a list of five product prices, store the average in average, then print max, min, sum, len and the average."
 ];
 return (lang==="ar"?ar:en)[i]||window.LESSONS[i]?.hint||"راجع المطلوب وحاول مرة أخرى.";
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
 if(/\b(max|min|sum|len|abs|round|sorted)\s*\(/.test(s))return lang==="ar"?"استدعاء دالة جاهزة في Python لتنفيذ عملية محددة وإرجاع نتيجة يمكن تخزينها أو طباعتها.":"Calling a built-in Python function that returns a value you can store or print.";
 if(/\.(upper|lower)\s*\(/.test(s))return lang==="ar"?"طريقة نصية تعيد النص بحروف إنجليزية كبيرة أو صغيرة.":"A string method that returns uppercase or lowercase text.";
 if(/^[A-Za-z_][\w]*\s*=/.test(s))return lang==="ar"?"إسناد قيمة إلى متغير: الاسم على اليسار والقيمة أو العملية على اليمين.":"Variable assignment: the name is on the left and its value or expression is on the right.";
 if(/^\s+/.test(line))return lang==="ar"?"سطر داخل كتلة برمجية؛ المسافة البادئة تحدد الأوامر التابعة للشرط أو الحلقة أو الدالة.":"Indented statement: indentation marks code belonging to a condition, loop, or function.";
 return lang==="ar"?"ينفذ هذا السطر تعبيراً أو عملية Python حسب الرموز والكلمات المستخدمة.":"This line evaluates a Python expression or operation.";
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
function formatLessonText(value){
 let html=escapeHtml(value);
 // Unicode LTR isolates keep inline Python expressions stable inside RTL text.
 const isolateLTR=text=>"<bdi class='lesson-inline-code' dir='ltr'>\u2066"+text+"\u2069</bdi>";
 html=html.replace(/\x60([^\x60]+)\x60/g,(_,match)=>isolateLTR(match));
 // Keep Python calls and their parentheses together from left to right.
 const pythonCalls=/\b(?:print|input|int|float|str|bool|type|len|max|min|sum|abs|round|sorted|reversed|enumerate|zip|range|list|tuple|dict|set|open)\s*\([^()]*\)|\.(?:append|extend|insert|remove|pop|sort|reverse|upper|lower|strip|split|join|replace|count|index)\s*\([^()]*\)/g;
 html=html.replace(pythonCalls,match=>isolateLTR(match));
 // Keep Python conditional expressions (including an optional assignment) as one LTR unit.
 // Quotes are HTML-escaped at this point, so match &quot; and &#39;.
 const quotedString=String.raw\`(?:&quot;[^&]*?&quot;|&#39;[^&]*?&#39;)\`;
 const conditionalExpression=new RegExp(String.raw\`(?:[A-Za-z_]\\w*\\s*=\\s*)?\${quotedString}\\s+if\\s+[^\\n]*?\\s+else\\s+\${quotedString}\`,"g");
 // Also isolate logical expressions and comparisons when they appear on their own.
 const logicalExpressions=/\\bnot\\s+(?:True|False)\\b|\\b(?:True|False)\\s+(?:and|or)\\s+(?:True|False)\\b|\\b\\d+(?:\\.\\d+)?\\s*(?:==|!=|&gt;=|&lt;=|&gt;|&lt;)\\s*\\d+(?:\\.\\d+)?(?:\\s+(?:and|or)\\s+\\d+(?:\\.\\d+)?\\s*(?:==|!=|&gt;=|&lt;=|&gt;|&lt;)\\s*\\d+(?:\\.\\d+)?)?/g;
 html=html.replace(conditionalExpression,match=>isolateLTR(match));
 return html.replace(logicalExpressions,match=>isolateLTR(match));
}

function explainCode(code){return "<div class='code-explanations' dir='rtl'><h4>"+(lang==="ar"?"شرح الكود سطراً بسطر":"Line-by-line code explanation")+"</h4>"+code.split("\n").map((line,i)=>"<div class='code-explain-row'><bdi dir='ltr' class='code-line-ltr'>"+escapeHtml(line||" ")+"</bdi><p dir='rtl'>"+formatLessonText(explainLine(line))+"</p></div>").join("")+"</div>"}

function updateStats(){$("pointsValue").textContent=profile.points||0;$("completedValue").textContent=(profile.completedLessons||[]).length+"/"+window.LESSONS.length}
function lessonOrder(){return window.LESSON_ORDER||window.LESSONS.map((_,i)=>i)}
function isLessonUnlocked(index){const order=lessonOrder(),position=order.indexOf(index),done=profile.completedLessons||[];if(done.includes(index)||position<=0)return true;return done.includes(order[position-1])}
function renderQuiz(lesson){
 const questions=lesson.quiz||[];
 const section=currentSection();
 const sectionQuestions=section?.manualExamQuestions?.length?(section.examQuestions||section.manualExamQuestions):(section?.examQuestions||[]).filter((q,index,all)=>!questions.some(lessonQuestion=>lessonQuestion.q.trim()===q.q.trim())&&all.findIndex(item=>item.q.trim()===q.q.trim())===index);
 const isSectionFinal=!!section;
 let html="<section class='lesson-quiz' id='lessonQuizPanel'><div class='quiz-heading'><h3>"+(lang==="ar"?"اختبار الدرس":"Lesson quiz")+"</h3><span>"+questions.length+" "+(lang==="ar"?"أسئلة":"questions")+"</span></div>";
 html+=questions.map((q,qi)=>"<fieldset class='quiz-question'><legend>"+(qi+1)+". "+formatLessonText(q.q)+"</legend>"+q.o.map((option,oi)=>"<label class='quiz-option'><input type='radio' name='quiz-"+qi+"' value='"+oi+"'><span>"+formatLessonText(option)+"</span></label>").join("")+"</fieldset>").join("");
 html+="<div class='quiz-feedback' id='quizFeedback' aria-live='polite'>"+(lang==="ar"?"أجب عن أسئلة الدرس ثم تحقق من إجاباتك.":"Answer the lesson questions, then check your answers.")+"</div></section>";
 if(isSectionFinal){
  html+="<section class='lesson-quiz section-exam' id='sectionExamPanel'><div class='quiz-heading'><h3>"+(lang==="ar"?"الاختبار الشامل للقسم: "+escapeHtml(section.title):"Comprehensive section exam: "+escapeHtml(section.en||section.title))+"</h3><span>"+sectionQuestions.length+" "+(lang==="ar"?"أسئلة":"questions")+"</span></div>";
  html+=sectionQuestions.map((q,qi)=>"<fieldset class='quiz-question'><legend>"+(qi+1)+". "+formatLessonText(q.q)+"</legend>"+q.o.map((option,oi)=>"<label class='quiz-option'><input type='radio' name='section-quiz-"+qi+"' value='"+oi+"'><span>"+formatLessonText(option)+"</span></label>").join("")+"</fieldset>").join("");
  html+="<div class='quiz-feedback' id='sectionQuizFeedback' aria-live='polite'>"+(lang==="ar"?"هذا الاختبار يراجع أهم أفكار جميع دروس القسم.":"This exam reviews key ideas from every lesson in this section.")+"</div></section>";
 }
 html+="<button type='button' class='primary-btn quiz-submit' id='checkLessonQuiz'>"+(lang==="ar"?(isSectionFinal?"تحقق من اختبار الدرس والقسم":"تحقق من اختبار الدرس"):(isSectionFinal?"Check lesson and section exams":"Check lesson quiz"))+"</button>";
 return html;
}
function renderLessons(){
 if(!$("lessonGrid"))return;
 const done=profile.completedLessons||[],order=lessonOrder(),levels=window.LEARNING_LEVELS||[],sections=window.LESSON_SECTIONS||[];
 const unlocked=(level,index)=>index===0||(level.requires||[]).every(item=>done.includes(item));
 const levelsPage=$("levelsPage"),sectionsPage=$("sectionsPage"),lessonsPage=$("lessonsPage"),workspace=$("lessonWorkspace");
 const hideAll=()=>{levelsPage.classList.add("hidden");sectionsPage.classList.add("hidden");lessonsPage.classList.add("hidden");workspace.classList.add("hidden");};
 if(selectedLevel===null){
  selectedSection=null;hideAll();levelsPage.classList.remove("hidden");
  $("levelCards").innerHTML=levels.map((level,i)=>{
   const locked=!unlocked(level,i),courseItems=level.lessonIds||[],count=courseItems.filter(item=>done.includes(item)).length;
   return "<button type='button' class='level-card "+(locked?"level-locked":"level-current")+"' data-level='"+i+"' "+(locked?"disabled":"")+"><div class='level-card-top'><span class='level-number'>0"+(i+1)+"</span><span class='level-status'>"+(locked?(lang==="ar"?"🔒 مقفل":"🔒 Locked"):(lang==="ar"?"متاح الآن":"Available now"))+"</span></div><h3>"+escapeHtml(lang==="ar"?level.title:level.en)+"</h3><p>"+escapeHtml(lang==="ar"?level.description:(level.descriptionEn||level.description))+"</p><div class='level-meta'>"+(locked?(lang==="ar"?"أكمل المستوى السابق لفتحه":"Complete the previous level to unlock"):(lang==="ar"?"اضغط لعرض الأقسام":"Tap to view sections"))+" · "+count+"/"+courseItems.length+"</div></button>";
  }).join("");
  $("levelCards").querySelectorAll("[data-level]").forEach(button=>button.addEventListener("click",()=>{
   const index=Number(button.dataset.level);if(!levels[index]||!unlocked(levels[index],index))return;
   selectedLevel=index;selectedSection=null;renderLessons();window.scrollTo({top:0,behavior:"smooth"});
  }));
  return;
 }
 const level=levels[selectedLevel];
 if(!level){selectedLevel=null;renderLessons();return}
 const allowed=new Set(level.lessonIds||level.requires||[]);
 const visible=sections.filter(section=>section.items.some(index=>allowed.has(index)));
 if(selectedSection===null){
  hideAll();sectionsPage.classList.remove("hidden");
  $("sectionsPageTitle").textContent=lang==="ar"?level.title:level.en;
  $("sectionsGrid").innerHTML=visible.map((section,index)=>{
   const sectionIsUnlocked=index===0||visible[index-1].items.filter(i=>allowed.has(i)).every(i=>done.includes(i));
   const items=section.items.filter(i=>allowed.has(i)),finished=items.filter(i=>done.includes(i)).length,complete=finished===items.length,locked=!sectionIsUnlocked;
   const status=locked?(lang==="ar"?"🔒 أكمل القسم السابق أولاً":"🔒 Complete the previous section first"):(complete?(lang==="ar"?"مكتمل ✓":"Complete ✓"):(lang==="ar"?"عرض الدروس ←":"View lessons →"));
   return "<button type='button' class='course-section section-select-card "+(locked?"section-locked":"")+"' data-section='"+escapeHtml(section.id)+"' "+(locked?"disabled aria-disabled='true'":"")+"><div class='course-section-head'><div><h3>"+escapeHtml(lang==="ar"?section.title:section.en)+"</h3><p>"+finished+" / "+items.length+" "+(lang==="ar"?"دروس مكتملة":"lessons completed")+"</p></div><span class='section-progress "+(complete?"section-done":"")+(locked?" section-locked-status":"")+"'>"+status+"</span></div></button>";
  }).join("");
  $("sectionsGrid").querySelectorAll("[data-section]").forEach(button=>button.addEventListener("click",()=>{
   const index=visible.findIndex(section=>section.id===button.dataset.section);
   const previous=visible[index-1];
   const unlocked=index===0||(previous&&previous.items.filter(i=>allowed.has(i)).every(i=>done.includes(i)));
   if(index<0||!unlocked)return;
   selectedSection=button.dataset.section;renderLessons();window.scrollTo({top:0,behavior:"smooth"});
  }));
  return;
  }
  const section=visible.find(item=>item.id===selectedSection);
 if(!section){selectedSection=null;renderLessons();return}
 hideAll();lessonsPage.classList.remove("hidden");
 $("lessonsPageTitle").textContent=lang==="ar"?section.title:section.en;
 const items=section.items.filter(index=>allowed.has(index)).map(index=>({lesson:window.LESSONS[index],index})).filter(x=>x.lesson);
 const sectionDone=items.every(x=>done.includes(x.index));
 $("lessonGrid").innerHTML="<section class='course-section'><div class='course-section-head'><div><h3>"+escapeHtml(lang==="ar"?"دروس القسم":"Section lessons")+"</h3><p>"+items.filter(x=>done.includes(x.index)).length+" / "+items.length+" "+(lang==="ar"?"دروس مكتملة":"lessons completed")+"</p></div><span class='section-progress "+(sectionDone?"section-done":"")+"'>"+(sectionDone?(lang==="ar"?"مكتمل ✓":"Complete ✓"):(lang==="ar"?"اختبار في نهاية القسم":"Section exam at the end"))+"</span></div><div class='section-lessons'>"+items.map(({lesson,index})=>{
  const isDone=done.includes(index),canOpen=isLessonUnlocked(index);
  return "<button class='lesson-card "+(!canOpen?"lesson-locked":"")+"' data-lesson='"+index+"' "+(!canOpen?"disabled":"")+"><span class='lesson-number'>"+String(order.indexOf(index)+1).padStart(2,"0")+"</span><h3>"+escapeHtml(lang==="ar"?lesson.title:lesson.en)+"</h3><p>"+escapeHtml(lesson.desc)+"</p><span class='lesson-meta'><span>"+escapeHtml(lesson.time)+"</span><b class='"+(isDone?"done":"")+"'>"+(isDone?"✓ "+t("done"):(!canOpen?(lang==="ar"?"🔒 مقفل":"🔒 Locked"):t("start")))+"</b></span></button>";
 }).join("")+"</div></section>";
 $("lessonGrid").querySelectorAll("[data-lesson]").forEach(button=>button.addEventListener("click",()=>showLesson(Number(button.dataset.lesson))));
}
$("backToLevelsBtn").onclick=()=>{selectedLevel=null;selectedSection=null;renderLessons();window.scrollTo({top:0,behavior:"smooth"});};
function resumeLearning(){
 const order=lessonOrder(),done=profile.completedLessons||[];
 const nextIndex=order.find(index=>!done.includes(index));
 if(nextIndex===undefined){
  alert(lang==="ar"?"رائع! لقد أكملت جميع دروس الأكاديمية. 🎉":"Amazing! You completed every lesson. 🎉");
  return;
 }
 const levels=window.LEARNING_LEVELS||[];
 const levelIndex=levels.findIndex(level=>(level.lessonIds||level.requires||[]).includes(nextIndex));
 const section=(window.LESSON_SECTIONS||[]).find(item=>item.items.includes(nextIndex));
 selectedLevel=levelIndex>=0?levelIndex:null;
 selectedSection=section?section.id:null;
 if(selectedLevel===null){renderLessons();return;}
 showLesson(nextIndex);
 window.scrollTo({top:0,behavior:"smooth"});
}
$("resumeLearningBtn")?.addEventListener("click",resumeLearning);
$("backToSectionsBtn").onclick=()=>{selectedSection=null;renderLessons();window.scrollTo({top:0,behavior:"smooth"});};
function currentSection(){return (window.LESSON_SECTIONS||[]).find(item=>item.items[item.items.length-1]===currentLesson)||null;}
function syncCompletionButton(){
 const button=$("completeLesson");
 if(!button)return;
 const alreadyDone=(profile.completedLessons||[]).includes(currentLesson);
 const section=currentSection();
 const ready=taskPassed&&quizPassed&&(!section||sectionExamPassed);
 button.disabled=alreadyDone||!ready;
 if(alreadyDone)button.textContent=lang==="ar"?"الدرس مكتمل":"Lesson completed";
 else if(ready)button.textContent=t("markComplete");
 else button.textContent=lang==="ar"?"اجتز المهمة والاختبار أولاً":"Pass the task and quiz first";
}
function syncNextLessonButton(){
 const button=$("nextLessonInlineBtn");
 const section=currentSection();
 const alreadyDone=(profile.completedLessons||[]).includes(currentLesson);
 if(button){button.disabled=!(alreadyDone||(taskPassed&&quizPassed));button.textContent=section&&!sectionExamPassed?(lang==="ar"?"انتقل لاختبار القسم ←":"Go to section exam ←"):(lang==="ar"?"الدرس التالي ←":"Next lesson ←");}
}
function showLesson(i){
 if(!isLessonUnlocked(i)){alert(lang==="ar"?"أكمل الدرس السابق أولاً لفتح هذا الدرس.":"Complete the previous lesson to unlock this one.");return}
 currentLesson=i;taskPassed=false;quizPassed=false;sectionExamPassed=false;syncCompletionButton();syncNextLessonButton();
 const l=window.LESSONS[i];
 $("levelsPage").classList.add("hidden");$("sectionsPage").classList.add("hidden");$("lessonsPage").classList.add("hidden");$("lessonWorkspace").classList.remove("hidden");
 $("lessonTitle").textContent=lang==="ar"?l.title:l.en;
 $("lessonDescription").innerHTML=formatLessonText(l.desc);
 $("lessonContent").innerHTML="<ul>"+l.learn.map(x=>"<li>"+formatLessonText(x)+"</li>").join("")+"</ul>";
 $("lessonExample").textContent=l.example;
 $("codeDetails").innerHTML=explainCode(l.example);
 $("exampleEditor").value=l.example;$("taskEditor").value="";$("lessonTask").innerHTML=formatLessonText(l.task);
 $("lessonQuiz").innerHTML=renderQuiz(l);$("checkLessonQuiz").onclick=checkLessonQuiz;$("lessonQuiz").querySelectorAll("input[name^='quiz-']").forEach(input=>input.addEventListener("change",()=>{quizPassed=false;$("completeLesson").disabled=true;syncNextLessonButton();const feedback=$("quizFeedback");if(feedback)feedback.textContent=lang==="ar"?"تغيّر اختيارك؛ تحقق من الإجابات مرة أخرى.":"Your selection changed; check your answers again.";}));
 $("lessonQuiz").querySelectorAll("input[name^='section-quiz-']").forEach(input=>input.addEventListener("change",()=>{sectionExamPassed=false;$("completeLesson").disabled=true;const feedback=$("sectionQuizFeedback");if(feedback)feedback.textContent=lang==="ar"?"تغيّر اختيارك؛ تحقق من إجابات اختبار القسم مرة أخرى.":"Your answers changed; check the section exam again.";syncNextLessonButton();}));
 $("exampleOutput").textContent=t("runFirst");
 $("taskOutput").textContent=lang==="ar"?"اكتب حل المهمة ثم اضغط تحقق من الحل.":"Write your task solution, then check it.";
 syncCompletionButton();
 $("lessonWorkspace").scrollIntoView({behavior:"smooth",block:"start"});
}
function checkLessonQuiz(){
 const lesson=window.LESSONS[currentLesson];
 const questions=lesson.quiz||[];
 const section=(window.LESSON_SECTIONS||[]).find(item=>item.items[item.items.length-1]===currentLesson);
 const sectionQuestions=section?.manualExamQuestions?.length?(section.examQuestions||section.manualExamQuestions):(section?.examQuestions||[]).filter((q,index,all)=>!questions.some(lessonQuestion=>lessonQuestion.q.trim()===q.q.trim())&&all.findIndex(item=>item.q.trim()===q.q.trim())===index);
 function grade(list,prefix){
  let correct=0,missing=false,details=[];
  list.forEach((q,index)=>{
   const selected=document.querySelector("input[name='"+prefix+index+"']:checked");
   if(!selected){missing=true;return}
   const ok=Number(selected.value)===q.a;
   if(ok)correct++;
   details.push((ok?"✓ ":"✗ ")+q.e.replace(/\b(?:print|input|int|float|str|bool|type|len|max|min|sum|abs|round|sorted|reversed|enumerate|zip|range|list|tuple|dict|set|open)\s*\([^()]*\)/g,match=>"\u2066"+match+"\u2069"));
  });
  return {correct,missing,details};
 }
 const lessonResult=grade(questions,"quiz-");
 const sectionResult=section?grade(sectionQuestions,"section-quiz-"):{correct:0,missing:false,details:[]};
 const feedback=$("quizFeedback");
 if(lessonResult.missing){
  quizPassed=false;
  feedback.textContent=lang==="ar"?"أجب عن جميع أسئلة الدرس أولاً.":"Please answer every lesson question first.";
 }else if(lessonResult.correct!==questions.length){
  quizPassed=false;
  feedback.textContent=(lang==="ar"?"لم تجتز اختبار الدرس. راجع الشرح وحاول مرة أخرى. ":"Lesson quiz not passed. Review and try again. ")+lessonResult.correct+"/"+questions.length+" "+lessonResult.details.join(" ");
 }else{
  quizPassed=true;
  feedback.textContent=(lang==="ar"?"✓ اجتزت اختبار الدرس. ":"✓ Lesson quiz passed. ")+lessonResult.details.join(" ");
 }
 if(section){
  const sectionFeedback=$("sectionQuizFeedback");
  if(sectionResult.missing){
   sectionExamPassed=false;
   sectionFeedback.textContent=lang==="ar"?"أجب عن جميع أسئلة الاختبار الشامل للقسم.":"Please answer every section exam question.";
  }else if(sectionResult.correct!==sectionQuestions.length){
   sectionExamPassed=false;
   sectionFeedback.textContent=(lang==="ar"?"لم تجتز الاختبار الشامل للقسم. راجع دروس القسم وحاول مرة أخرى. ":"Section exam not passed. Review the section and try again. ")+sectionResult.correct+"/"+sectionQuestions.length+" "+sectionResult.details.join(" ");
  }else{
   sectionExamPassed=true;
   sectionFeedback.textContent=(lang==="ar"?"✓ اجتزت الاختبار الشامل للقسم. ":"✓ Comprehensive section exam passed. ")+sectionResult.details.join(" ");
  }
 }else{
  quizPassed=!lessonResult.missing&&lessonResult.correct===questions.length;
 }
 syncCompletionButton();
 syncNextLessonButton();
}
$("closeLesson").onclick=()=>{ $("lessonWorkspace").classList.add("hidden");renderLessons();window.scrollTo({top:0,behavior:"smooth"}); };
function friendlyPythonError(raw){
 const msg=String(raw||"");
 if(/تعذّر تحميل محرك Python|تعذّر تجهيز محرك Python/.test(msg))return msg;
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

async function getPythonRuntime(){
 if(pyodide)return pyodide;
 if(typeof loadPyodide!=="function"){
  throw new Error("تعذر تحميل ملف تشغيل Python من الخادم. أعد تحميل الصفحة ثم حاول مرة أخرى.");
 }
 if(!pyodideLoading){
  pyodideLoading=loadPyodide().then(runtime=>{
   pyodide=runtime;
   return runtime;
  }).catch(error=>{
   pyodideLoading=null;
   throw error;
  });
 }
 const pending=pyodideLoading;
 let timer;
 try{
  return await Promise.race([
   pending,
   new Promise((_,reject)=>{
    timer=setTimeout(()=>{
     const error=new Error("انتهت مهلة تحميل محرك Python بعد 60 ثانية.");
     error.code="PYODIDE_TIMEOUT";
     reject(error);
    },60000);
   })
  ]);
 }catch(error){
  if(error.code==="PYODIDE_TIMEOUT"&&pyodideLoading===pending)pyodideLoading=null;
  throw error;
 }finally{
  clearTimeout(timer);
 }
}
async function executePython(code,out,stdinText=""){
 out.textContent=t("loading");
 try{
  const runtime=await getPythonRuntime();
  let output="";
  const inputLines=String(stdinText).split(/\r?\n/);
  if(inputLines.length>1&&inputLines[inputLines.length-1]==="")inputLines.pop();
  runtime.setStdout({batched:s=>output+=s+"\n"});
  runtime.setStderr({batched:s=>output+=s+"\n"});
  runtime.setStdin({stdin:()=>inputLines.length?inputLines.shift():undefined});
  await runtime.runPythonAsync(code);
  return {ok:true,output:output.trim()||"(No output)"};
 }catch(e){
  const message=String(e?.message||e);
  if(e?.code==="PYODIDE_TIMEOUT")return {ok:false,output:"تعذّر تجهيز محرك Python خلال دقيقة. اضغط تشغيل مرة أخرى للمحاولة مجدداً، وإذا تكررت المشكلة أخبرنا."};
  if(/loadPyodide|pyodide\.js|fetch|WebAssembly|network|Failed to|Loading/.test(message))return {ok:false,output:"تعذّر تحميل محرك Python. تحقق من اتصال الإنترنت ثم اضغط تشغيل للمحاولة مجدداً.\n\nالتفاصيل: "+message};
  return {ok:false,output:String(e)};
 }
}
function runWithInlineInput(code,out,onResult){
 const oldPanel=out.parentElement.querySelector(".program-input-panel");
 if(oldPanel)oldPanel.remove();
 const inputMatches=Array.from(code.matchAll(/\binput\s*\(\s*(?:"((?:\\.|[^"\\])*)"|'((?:\\.|[^'\\])*)')?\s*\)/g));
 if(inputMatches.length){
  const panel=document.createElement("div");
  panel.className="program-input-panel";
  const progress=document.createElement("div");
  progress.className="program-input-progress";
  const fieldWrap=document.createElement("div");
  fieldWrap.className="program-input-field";
  const label=document.createElement("label");
  const field=document.createElement("input");
  field.type="text";
  field.className="program-input-value";
  field.autocomplete="off";
  field.autocapitalize="off";
  field.spellcheck=false;
  field.placeholder=lang==="ar"?"اكتب هنا...":"Type here...";
  const actions=document.createElement("div");
  actions.className="program-input-actions";
  const next=document.createElement("button");
  next.type="button";
  next.className="primary-btn";
  const cancel=document.createElement("button");
  cancel.type="button";
  cancel.className="ghost-btn";
  cancel.textContent=lang==="ar"?"إلغاء":"Cancel";
  fieldWrap.append(label,field);
  actions.append(next,cancel);
  panel.append(progress,fieldWrap,actions);
  out.parentElement.insertBefore(panel,out);
  const answers=[];
  let current=0, finished=false;
  const promptFor=index=>{
   const match=inputMatches[index];
   return (match[1]??match[2]??"").replace(/\\n/g,"\n").replace(/\\"/g,'"').replace(/\\'/g,"'").replace(/\\\\/g,"\\");
  };
  const showStep=()=>{
   const promptText=promptFor(current);
   progress.textContent=lang==="ar"?"الإدخال "+(current+1)+" من "+inputMatches.length:"Input "+(current+1)+" of "+inputMatches.length;
   label.textContent=promptText||((lang==="ar"?"أدخل القيمة ":"Enter value ")+(current+1));
   field.value="";
   field.setAttribute("aria-label",label.textContent);
   next.textContent=current===inputMatches.length-1
    ?(lang==="ar"?"إرسال وتشغيل البرنامج":"Submit and run program")
    :(lang==="ar"?"إرسال ومتابعة":"Submit and continue");
   field.focus();
  };
  const cancelRun=()=>{
   if(finished)return;
   finished=true;
   panel.remove();
   out.textContent=lang==="ar"?"تم إلغاء التشغيل. يمكنك تعديل الكود والمحاولة مرة أخرى.":"Execution cancelled. You can edit the code and try again.";
   onResult({cancelled:true});
  };
  const submitStep=async()=>{
   if(finished||next.disabled)return;
   answers.push(field.value);
   if(current<inputMatches.length-1){
    current++;
    showStep();
    return;
   }
   finished=true;
   next.disabled=true;
   cancel.disabled=true;
   field.disabled=true;
   progress.textContent=lang==="ar"?"اكتملت المدخلات، جارٍ تشغيل البرنامج...":"Inputs complete. Running program...";
   const result=await executePython(code,out,answers.join("\n"));
   panel.remove();
   onResult(result);
  };
  next.addEventListener("click",submitStep);
  field.addEventListener("keydown",event=>{
   if(event.key==="Enter"){event.preventDefault();submitStep();}
  });
  cancel.addEventListener("click",cancelRun);
  showStep();
  return;
 }
 executePython(code,out).then(onResult);
}
$("runExample").onclick=()=>{
 const b=$("runExample"),code=$("exampleEditor").value;b.disabled=true;
 runWithInlineInput(code,$("exampleOutput"),r=>{
  if(r.cancelled){b.disabled=false;return;}
  $("exampleOutput").textContent=r.ok?r.output:friendlyPythonError(r.output);
  b.disabled=false;
 });
};
$("resetExample").onclick=()=>{
 const panel=$("exampleOutput").parentElement.querySelector(".program-input-panel");if(panel)panel.remove();
 $("exampleEditor").value=window.LESSONS[currentLesson].example;$("exampleOutput").textContent=t("runFirst");
};
$("runTask").onclick=()=>{
 const b=$("runTask"),code=$("taskEditor").value.trim();b.disabled=true;
 if(!code){$("taskOutput").textContent=lang==="ar"?"اكتب حلك أولاً في محرر المهمة.":"Write your solution in the task editor first.";b.disabled=false;return}
 runWithInlineInput(code,$("taskOutput"),r=>{
  if(r.cancelled){b.disabled=false;return;}
  if(!r.ok){
   taskPassed=false;syncCompletionButton();syncNextLessonButton();
   $("taskOutput").textContent=(lang==="ar"?"لم تنجح المحاولة بعد. إليك شرح الخطأ وطريقة إصلاحه:\n\n":"Not quite yet. Here is the error explained:\n\n")+friendlyPythonError(r.output);
   $("completeLesson").disabled=true;b.disabled=false;return;
  }
  taskPassed=validateLesson(currentLesson,code,r.output);
  const feedback=taskPassed
   ?(lang==="ar"?"✓ أحسنت! اجتزت المهمة بنجاح. يمكنك الآن إكمال الدرس.":"✓ Great! You passed the task. You can now complete the lesson.")
   :(lang==="ar"?"✗ لم تجتز المهمة بعد.\n"+taskHint(currentLesson):"✗ Task not passed yet.\n"+taskHint(currentLesson));
  $("taskOutput").textContent=r.output+"\n\n"+feedback;
  syncCompletionButton();syncNextLessonButton();b.disabled=false;
 });
};
$("resetTask").onclick=()=>{const panel=$("taskOutput").parentElement.querySelector(".program-input-panel");if(panel)panel.remove();$("taskEditor").value="";taskPassed=false;syncCompletionButton();syncNextLessonButton();$("taskOutput").textContent=lang==="ar"?"اكتب حل المهمة ثم اضغط تحقق من الحل.":"Write your task solution, then check it.";$("completeLesson").disabled=true};
$("taskEditor").addEventListener("input",()=>{taskPassed=false;syncCompletionButton();syncNextLessonButton()});
function showLessonCongratulations(){
 const order=lessonOrder();const finalLesson=order.every(index=>(profile.completedLessons||[]).includes(index));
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
 const order=lessonOrder(),nextIndex=order.find(index=>!(profile.completedLessons||[]).includes(index));
 if(nextIndex!==undefined){
  const levels=window.LEARNING_LEVELS||[],nextLevel=levels.findIndex(level=>(level.lessonIds||[]).includes(nextIndex));
  if(nextLevel>=0){selectedLevel=nextLevel;const nextSection=(window.LESSON_SECTIONS||[]).find(section=>section.items.includes(nextIndex));selectedSection=nextSection?nextSection.id:null;showLesson(nextIndex);window.scrollTo({top:0,behavior:"smooth"});}
 }
};
$("homeAfterLessonBtn").onclick=()=>{
 closeLessonCongratulations();$("lessonWorkspace").classList.add("hidden");selectedLevel=null;selectedSection=null;renderLessons();$("dashboardView").classList.remove("hidden");$("profileView").classList.add("hidden");window.scrollTo({top:0,behavior:"smooth"});
};
async function finishLesson(goToNext=false){
 if(!user||currentLesson===null)return;
 const btn=$("completeLesson");
 if((profile.completedLessons||[]).includes(currentLesson))return;
 if(!taskPassed||!quizPassed||(currentSection()&&!sectionExamPassed)){alert(lang==="ar"?"يجب اجتياز المهمة واختبار الدرس واختبار القسم أولاً.":"Pass the task, lesson quiz and section exam first.");return}
 btn.disabled=true;
 btn.textContent=lang==="ar"?"جارٍ حفظ الإنجاز...":"Saving progress...";
 try{
  await db.ref("studentProgress/"+user.uid+"/"+currentLesson).set(true);
  if(!profile.completedLessons.includes(currentLesson))profile.completedLessons.push(currentLesson);
  profile.completedLessons.sort((a,b)=>a-b);
  profile.points=profile.completedLessons.length*10;
  updateStats();
  renderLessons();
  if(goToNext){
   const order=lessonOrder(),currentPosition=order.indexOf(currentLesson),nextIndex=order[currentPosition+1];
   if(nextIndex!==undefined){
    const levels=window.LEARNING_LEVELS||[],nextLevel=levels.findIndex(level=>(level.lessonIds||[]).includes(nextIndex));
    if(nextLevel>=0){selectedLevel=nextLevel;const nextSection=(window.LESSON_SECTIONS||[]).find(section=>section.items.includes(nextIndex));selectedSection=nextSection?nextSection.id:null;$("lessonWorkspace").classList.add("hidden");showLesson(nextIndex);window.scrollTo({top:0,behavior:"smooth"});return;}
   }
  }
  showLessonCongratulations();
 }catch(e){
  console.error(e);
  alert(lang==="ar"?"تعذر حفظ الإنجاز: "+(e.message||e.code):"Could not save progress: "+(e.message||e.code));
  btn.disabled=false;
  btn.textContent=t("markComplete");
 }
}
$("completeLesson").onclick=()=>finishLesson(false);
$("nextLessonInlineBtn").onclick=()=>{
 const alreadyDone=(profile.completedLessons||[]).includes(currentLesson);
 if(!alreadyDone&&(!taskPassed||!quizPassed))return;
 const section=currentSection();
 if(section&&!sectionExamPassed){const panel=$("sectionExamPanel");if(panel){panel.scrollIntoView({behavior:"smooth",block:"start"});const first=panel.querySelector("input[type=radio]");if(first)setTimeout(()=>first.focus({preventScroll:true}),450);}return;}
 if(alreadyDone){
  const order=lessonOrder(),nextIndex=order[order.indexOf(currentLesson)+1];
  if(nextIndex!==undefined){
   const levels=window.LEARNING_LEVELS||[],nextLevel=levels.findIndex(level=>(level.lessonIds||[]).includes(nextIndex));
   if(nextLevel>=0){selectedLevel=nextLevel;const nextSection=(window.LESSON_SECTIONS||[]).find(item=>item.items.includes(nextIndex));selectedSection=nextSection?nextSection.id:null;$("lessonWorkspace").classList.add("hidden");showLesson(nextIndex);window.scrollTo({top:0,behavior:"smooth"});}
  }
  return;
 }
 finishLesson(true);
};
applyLanguage();
})();