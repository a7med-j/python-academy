(() => {
const $ = id => document.getElementById(id);
let mode = "login", lang = "ar", currentLesson = 0, selectedLevel = null, selectedSection = null, user = null, profile = {points:0,completedLessons:[]}, taskPassed = false, quizPassed = false, sectionExamPassed = false;
const APP_VERSION = "2.9.6";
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
// Mixed Arabic + Python text: every piece of code is shown left-to-right as one unit,
// whether or not it was written between backticks. Arabic prose stays right-to-left.
function splitCodeRuns(value){
 const text=String(value??"");
 const pieces=[];
 const push=(code,part)=>{if(!part)return;const last=pieces[pieces.length-1];if(last&&last.code===code)last.text+=part;else pieces.push({code,text:part})};
 const parts=text.split(/(\x60[^\x60]*\x60)/);
 for(const part of parts){
  if(/^\x60[^\x60]*\x60$/.test(part)){pieces.push({code:true,text:part.slice(1,-1),marked:true});continue;}
  // tokens: quoted string | spaces | Arabic run | any other single char
  const tokens=part.match(/"[^"\n]{0,80}"|'[^'\n]{0,80}'|\s+|[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF«»]+|[\s\S]/g)||[];
  let run="",pending="";
  const flush=()=>{
   if(!run)return;
   let start=0,end=run.length;
   // Keep sentence punctuation and unmatched brackets that belong to the Arabic text outside.
   const count=(str,ch)=>str.split(ch).length-1;
   let changed=true;
   while(changed&&end>start){
    changed=false;const core=run.slice(start,end);
    if(/\s$/.test(core)){end--;changed=true;continue;}
    if(/^\s/.test(core)){start++;changed=true;continue;}
    if(/[.,;]$/.test(core)&&core.length>1&&!/\.\.\.$/.test(core)){end--;changed=true;continue;}
    // "مثال: 7 + 3" — the colon belongs to the Arabic sentence, not to the code.
    if(/^[:,;.]\s/.test(core)){start++;changed=true;continue;}
    for(const [open,close] of [["(",")"],["[","]"],["{","}"]]){
     if(core.startsWith(close)&&count(core,close)>count(core,open)){start++;changed=true;break;}
     if(core.endsWith(open)&&count(core,open)>count(core,close)){end--;changed=true;break;}
     if(core.endsWith(close)&&count(core,close)>count(core,open)){end--;changed=true;break;}
     if(core.startsWith(open)&&count(core,open)>count(core,close)){start++;changed=true;break;}
    }
   }
   const core=run.slice(start,end);
   const isCode=/[A-Za-z0-9]|^["'].*["']$/.test(core);
   push(false,run.slice(0,start));push(isCode,core);push(false,run.slice(end));
   run="";
  };
  for(const token of tokens){
   const arabic=/^[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF«»]/.test(token);
   const space=/^\s+$/.test(token);
   if(space){
    // Code never continues across a line break.
    if(token.includes("\n")){flush();push(false,pending+token);pending="";continue;}
    if(run)pending+=token;else push(false,token);continue;
   }
   if(arabic){flush();push(false,pending);pending="";push(false,token);continue;}
   if(pending){run+=pending;pending="";}
   run+=token;
  }
  flush();push(false,pending);
 }
 return pieces;
}
function formatLessonText(value){
 // Unicode LTR isolate marks are preserved by the browser's bidi algorithm,
 // even inside RTL paragraphs and across different Android browser engines.
 return splitCodeRuns(value).map(piece=>piece.code?"<bdi class='lesson-inline-code' dir='ltr'>\u2066"+escapeHtml(piece.text)+"\u2069</bdi>":escapeHtml(piece.text)).join("");
}
// For plain-text places (hints, quiz explanations, task feedback): same rule with isolate marks.
function isolateCodeText(value){
 return splitCodeRuns(value).map(piece=>piece.code?"\u2066"+piece.text+"\u2069":piece.text).join("");
}
// Updated lessons: a lesson the student already finished gets a "🆕 محدّث" mark when its content changes
// (lesson.updated = {version, note}). Opening the lesson clears the mark on this device.
function seenUpdatesKey(){return "seenLessonUpdates:"+(user&&user.uid?user.uid:"guest")}
function readSeenUpdates(){try{return JSON.parse(localStorage.getItem(seenUpdatesKey())||"{}")||{}}catch(error){return {}}}
function lessonHasUnseenUpdate(index){
 const lesson=(window.LESSONS||[])[index],update=lesson&&lesson.updated;
 if(!update||!(profile.completedLessons||[]).includes(index))return false;
 return Number(readSeenUpdates()[index]||0)<Number(update.version||1);
}
function markLessonUpdateSeen(index){
 const lesson=(window.LESSONS||[])[index];if(!lesson||!lesson.updated)return;
 const seen=readSeenUpdates();seen[index]=Number(lesson.updated.version||1);
 try{localStorage.setItem(seenUpdatesKey(),JSON.stringify(seen))}catch(error){}
}
function updatedBadge(count){
 if(!count)return "";
 return "<span class='updated-badge'>🆕 "+(lang==="ar"?(count===1?"درس محدّث":count+" دروس محدّثة"):(count+" updated"))+"</span>";
}
// Rule cards: the shape of a piece of code, what each part means, real examples with their output,
// a step-by-step trace of every loop turn, and a "check your understanding" question with a hidden answer.
function renderRules(rules){
 if(!Array.isArray(rules)||!rules.length)return "";
 // Each Arabic run inside code is isolated, so commas, brackets and "!" between Arabic words stay in code order.
 const isolateArabic=text=>String(text).replace(/[\u0600-\u06FF\u0750-\u077F](?:[\u0600-\u06FF\u0750-\u077F_ ]*[\u0600-\u06FF\u0750-\u077F])?/g,m=>"\u2068"+m+"\u2069");
 const code=text=>"<pre class='rule-code' dir='ltr'>"+escapeHtml(isolateArabic(text))+"</pre>";
 const table=t=>"<div class='rule-table-wrap'><table class='rule-table'><thead><tr>"+t.head.map(h=>"<th>"+formatLessonText(h)+"</th>").join("")+"</tr></thead><tbody>"+t.rows.map(r=>"<tr>"+r.map(c=>"<td>"+formatLessonText(String(c))+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";
 return "<div class='rule-list'>"+rules.map((rule,n)=>{
  let html="<section class='rule-card'><h4><span class='rule-number'>"+(n+1)+"</span>"+formatLessonText(rule.title)+"</h4>";
  if(rule.pattern)html+="<div class='rule-label'>القاعدة</div>"+code(rule.pattern);
  if(rule.parts)html+="<ul class='rule-parts'>"+rule.parts.map(([part,meaning])=>"<li><code dir='ltr'>"+escapeHtml(part)+"</code><span>"+formatLessonText(meaning)+"</span></li>").join("")+"</ul>";
  if(rule.note)html+="<p class='rule-note'>💡 "+formatLessonText(rule.note)+"</p>";
  for(const ex of rule.examples||[]){
   html+="<div class='rule-example'>";
   if(ex.real)html+="<div class='rule-real'>🌍 "+formatLessonText(ex.real)+"</div>";
   html+="<div class='rule-label'>الكود</div>"+code(ex.code);
   if(ex.output)html+="<div class='rule-label'>يطبع</div><pre class='rule-output' dir='ltr'>"+escapeHtml(ex.output)+"</pre>";
   html+="</div>";
  }
  if(rule.trace)html+="<div class='rule-label'>"+formatLessonText(rule.trace.title||"تتبّع الحلقة دورة بدورة")+"</div>"+table(rule.trace);
  if(rule.table)html+=table(rule.table);
  if(rule.check)html+="<details class='rule-check'><summary>🧠 اختبر فهمك: "+formatLessonText(rule.check.q)+"</summary><p>"+formatLessonText(rule.check.a)+"</p></details>";
  return html+"</section>";
 }).join("")+"</div>";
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
 const hideAll=()=>{$("practicePage").classList.add("hidden");levelsPage.classList.add("hidden");sectionsPage.classList.add("hidden");lessonsPage.classList.add("hidden");workspace.classList.add("hidden");};
 if(selectedLevel===null){
  selectedSection=null;hideAll();levelsPage.classList.remove("hidden");
  $("levelCards").innerHTML=levels.map((level,i)=>{
   const locked=!unlocked(level,i),courseItems=level.lessonIds||[],count=courseItems.filter(item=>done.includes(item)).length;
   return "<button type='button' class='level-card "+(locked?"level-locked":"level-current")+"' data-level='"+i+"' "+(locked?"disabled":"")+"><div class='level-card-top'><span class='level-number'>0"+(i+1)+"</span><span class='level-status'>"+(locked?(lang==="ar"?"🔒 مقفل":"🔒 Locked"):(lang==="ar"?"متاح الآن":"Available now"))+"</span></div><h3>"+escapeHtml(lang==="ar"?level.title:level.en)+"</h3>"+updatedBadge(courseItems.filter(lessonHasUnseenUpdate).length)+"<p>"+escapeHtml(lang==="ar"?level.description:(level.descriptionEn||level.description))+"</p><div class='level-meta'>"+(locked?(lang==="ar"?"أكمل المستوى السابق لفتحه":"Complete the previous level to unlock"):(lang==="ar"?"اضغط لعرض الأقسام":"Tap to view sections"))+" · "+count+"/"+courseItems.length+"</div></button>";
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
  $("sectionsGrid").innerHTML=visible.map(section=>{
   const items=section.items.filter(i=>allowed.has(i)),finished=items.filter(i=>done.includes(i)).length,complete=finished===items.length;
   return "<button type='button' class='course-section section-select-card' data-section='"+escapeHtml(section.id)+"'><div class='course-section-head'><div><h3>"+escapeHtml(lang==="ar"?section.title:section.en)+"</h3><p>"+finished+" / "+items.length+" "+(lang==="ar"?"دروس مكتملة":"lessons completed")+"</p>"+updatedBadge(items.filter(lessonHasUnseenUpdate).length)+"</div><span class='section-progress "+(complete?"section-done":"")+"'>"+(complete?(lang==="ar"?"مكتمل ✓":"Complete ✓"):(lang==="ar"?"عرض الدروس ←":"View lessons →"))+"</span></div></button>";
  }).join("");
  $("sectionsGrid").querySelectorAll("[data-section]").forEach(button=>button.addEventListener("click",()=>{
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
  const isDone=done.includes(index),canOpen=isLessonUnlocked(index),fresh=lessonHasUnseenUpdate(index);
  return "<button class='lesson-card "+(!canOpen?"lesson-locked":"")+(fresh?" lesson-updated":"")+"' data-lesson='"+index+"' "+(!canOpen?"disabled":"")+"><span class='lesson-number'>"+String(order.indexOf(index)+1).padStart(2,"0")+"</span>"+(fresh?"<span class='updated-badge'>🆕 "+(lang==="ar"?"محدّث":"Updated")+"</span>":"")+"<h3>"+escapeHtml(lang==="ar"?lesson.title:lesson.en)+"</h3><p>"+escapeHtml(lesson.desc)+"</p><span class='lesson-meta'><span>"+escapeHtml(lesson.time)+"</span><b class='"+(isDone?"done":"")+"'>"+(isDone?"✓ "+t("done"):(!canOpen?(lang==="ar"?"🔒 مقفل":"🔒 Locked"):t("start")))+"</b></span></button>";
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
 $("lessonDescription").innerHTML=formatLessonText(l.desc)+(lessonHasUnseenUpdate(i)&&lang==="ar"?"<span class='lesson-updated-note'>🆕 تم تحديث هذا الدرس بعد ما أنهيته: "+formatLessonText(l.updated.note||"محتوى جديد")+"</span>":"");markLessonUpdateSeen(i);
 $("lessonContent").innerHTML="<ul>"+l.learn.map(x=>"<li>"+formatLessonText(x)+"</li>").join("")+"</ul>"+renderRules(l.rules);
 $("lessonExample").textContent=l.example;
 $("codeDetails").innerHTML=explainCode(l.example);
 $("exampleEditor").value=l.example;$("taskEditor").value="";resetDebugChallenge(l);$("lessonTask").innerHTML=formatLessonText(l.task)+(l.taskChecks&&lang==="ar"?"<div class=\"task-requirements\"><strong>شروط اجتياز المهمة</strong><ul>"+l.taskChecks.map(item=>"<li>"+formatLessonText(item)+"</li>").join("")+"</ul></div>":"");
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
   details.push((ok?"✓ ":"✗ ")+isolateCodeText(q.e));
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

// ---------- Python runtime (Web Worker) ----------
// Python runs in js/python-worker.js. If a program runs too long (an endless
// loop), the worker is stopped and a fresh one starts, so the page never freezes.
const PythonRunner=(()=>{
 let worker=null,ready=false,nextId=1;
 const pending=new Map();
 function start(){
  worker=new Worker("./js/python-worker.js");ready=false;
  worker.onmessage=event=>{
   const data=event.data||{};
   if(data.type==="ready"){ready=true;return;}
   const job=pending.get(data.id);if(!job)return;
   pending.delete(data.id);clearTimeout(job.timer);
   if(data.failure)job.resolve({ok:false,engineError:data.failure,output:""});
   else job.resolve(data.result);
  };
  worker.onerror=event=>{
   const message=(event&&event.message)||"Worker error";
   for(const job of pending.values()){clearTimeout(job.timer);job.resolve({ok:false,engineError:message,output:""});}
   pending.clear();worker.terminate();worker=null;
  };
 }
 function stop(){if(worker){worker.terminate();worker=null;ready=false;}}
 function call(message,seconds){
  if(!worker)start();
  const id=nextId++;
  return new Promise(resolve=>{
   // the first call also waits for Python to download
   const limit=(ready?seconds:seconds+90)*1000;
   const timer=setTimeout(()=>{
    pending.delete(id);stop();
    resolve(ready||message.type!=="init"?{ok:false,timeout:true,output:""}:{ok:false,engineError:"timeout",output:""});
   },limit);
   pending.set(id,{resolve,timer});
   worker.postMessage({id,...message});
  });
 }
 return {
  run:(code,inputs)=>call({type:"run",code,inputs},8),
  check:(code,runs)=>call({type:"check",code,runs},8+4*runs.length)
 };
})();

function engineMessage(result){
 if(result.timeout)return lang==="ar"?"توقف البرنامج لأنه استغرق وقتاً طويلاً. غالباً فيه حلقة لا تتوقف: تأكد أن شرط while يصبح False في النهاية أو أن فيها break.":"The program was stopped because it ran too long. Check that your loop ends.";
 return (lang==="ar"?"تعذّر تشغيل محرك Python. تحقق من اتصال الإنترنت ثم حاول مرة أخرى.\n\nالتفاصيل: ":"Could not start Python. Check your connection and try again.\n\nDetails: ")+result.engineError;
}

// Runs a program the way a terminal would: each time it asks for input,
// the page asks the student, then runs the program again with all answers so far.
function runInteractive(code,out,onResult){
 const oldPanel=out.parentElement.querySelector(".program-input-panel");
 if(oldPanel)oldPanel.remove();
 const answers=[];
 let cancelled=false;
 out.textContent=t("loading");
 const step=async()=>{
  const result=await PythonRunner.run(code,answers);
  if(cancelled)return;
  if(!result.need_input||answers.length>=60){onResult({...result,stdinText:answers.join("\n")});return;}
  out.textContent=result.output||"";
  askForInput(out,result.prompt,answers.length+1,value=>{answers.push(value);out.textContent=t("loading");step();},()=>{
   cancelled=true;
   out.textContent=lang==="ar"?"تم إلغاء التشغيل. يمكنك تعديل الكود والمحاولة مرة أخرى.":"Execution cancelled. You can edit the code and try again.";
   onResult({cancelled:true});
  });
 };
 step();
}
function askForInput(out,promptText,number,onValue,onCancel){
 const panel=document.createElement("div");
 panel.className="program-input-panel";
 const progress=document.createElement("div");
 progress.className="program-input-progress";
 progress.textContent=lang==="ar"?"البرنامج ينتظر الإدخال رقم "+number:"The program is waiting for input "+number;
 const fieldWrap=document.createElement("div");
 fieldWrap.className="program-input-field";
 const label=document.createElement("label");
 label.textContent=promptText||(lang==="ar"?"أدخل القيمة":"Enter a value");
 const field=document.createElement("input");
 field.type="text";field.className="program-input-value";field.autocomplete="off";field.autocapitalize="off";field.spellcheck=false;
 field.placeholder=lang==="ar"?"اكتب هنا...":"Type here...";
 field.setAttribute("aria-label",label.textContent);
 const actions=document.createElement("div");
 actions.className="program-input-actions";
 const next=document.createElement("button");
 next.type="button";next.className="primary-btn";next.textContent=lang==="ar"?"إرسال":"Submit";
 const cancel=document.createElement("button");
 cancel.type="button";cancel.className="ghost-btn";cancel.textContent=lang==="ar"?"إلغاء":"Cancel";
 fieldWrap.append(label,field);actions.append(next,cancel);panel.append(progress,fieldWrap,actions);
 out.parentElement.insertBefore(panel,out);
 let done=false;
 const submit=()=>{if(done)return;done=true;panel.remove();onValue(field.value);};
 next.addEventListener("click",submit);
 field.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();submit();}});
 cancel.addEventListener("click",()=>{if(done)return;done=true;panel.remove();onCancel();});
 field.focus();
}
function showRunResult(out,r){
 if(r.timeout||r.engineError){out.textContent=engineMessage(r);return;}
 if(r.ok){out.textContent=(r.output||"").trim()||"(No output)";return;}
 out.textContent=((r.output||"").trim()?r.output.trim()+"\n\n":"")+friendlyPythonError(r.error||"");
}
$("runExample").onclick=()=>{
 const b=$("runExample"),code=$("exampleEditor").value;b.disabled=true;
 runInteractive(code,$("exampleOutput"),r=>{if(!r.cancelled)showRunResult($("exampleOutput"),r);b.disabled=false;});
};
$("resetExample").onclick=()=>{
 const panel=$("exampleOutput").parentElement.querySelector(".program-input-panel");if(panel)panel.remove();
 $("exampleEditor").value=window.LESSONS[currentLesson].example;$("exampleOutput").textContent=t("runFirst");
};
$("tryTask").onclick=()=>{
 const b=$("tryTask"),code=$("taskEditor").value;b.disabled=true;
 if(!code.trim()){$("taskOutput").textContent=lang==="ar"?"اكتب حلك أولاً في محرر المهمة.":"Write your solution in the task editor first.";b.disabled=false;return}
 runInteractive(code,$("taskOutput"),r=>{if(!r.cancelled)showRunResult($("taskOutput"),r);b.disabled=false;});
};
$("runTask").onclick=async()=>{
 const b=$("runTask"),code=$("taskEditor").value,lesson=window.LESSONS[currentLesson];b.disabled=true;
 const panel=$("taskOutput").parentElement.querySelector(".program-input-panel");if(panel)panel.remove();
 if(!code.trim()){$("taskOutput").textContent=lang==="ar"?"اكتب حلك أولاً في محرر المهمة.":"Write your solution in the task editor first.";b.disabled=false;return}
 $("taskOutput").textContent=lang==="ar"?"جارٍ فحص الحل بعدة تجارب...":"Checking your solution...";
 const checkedLesson=currentLesson;
 const report=await PythonRunner.check(code,lesson.check.runs);
 if(checkedLesson!==currentLesson){b.disabled=false;return;}
 if(report.timeout||report.engineError){
  taskPassed=false;$("taskOutput").textContent=engineMessage(report);
 }else{
  const result=window.TaskEngine.judge(currentLesson,report,{currentYear:new Date().getFullYear()});
  taskPassed=result.passed;
  const failedRun=(report.runs||[]).find(r=>!r.ok&&r.error_type&&r.error_type!=="InputExhausted");
  const errorHelp=failedRun?"\n\n"+(lang==="ar"?"شرح الخطأ: ":"Error: ")+friendlyPythonError(failedRun.error):"";
  const hint=!result.passed&&lesson.hint?"\n\n💡 "+isolateCodeText(lesson.hint):"";
  $("taskOutput").textContent=isolateCodeText(window.TaskEngine.feedbackText(result))+errorHelp+hint;
 }
 syncCompletionButton();syncNextLessonButton();syncDebugPanel();
 if(!taskPassed)$("completeLesson").disabled=true;
 b.disabled=false;
};
// ---------- Optional challenge: fix the bug ----------
// After the task, the student gets another solution of the same task with one
// planted bug. It is checked with the same hidden runs as the task.
function resetDebugChallenge(lesson){
 const panel=$("debugPanel").parentElement.querySelector("#debugPanel .program-input-panel");if(panel)panel.remove();
 $("debugEditor").value=lesson.debug?lesson.debug.code:"";
 $("debugOutput").textContent=lang==="ar"?"شغّل الكود لترى المشكلة، ثم صلّحه واضغط «تحقق».":"Run the code to see the problem, fix it, then press Check.";
 syncDebugPanel();
}
function syncDebugPanel(){
 const lesson=window.LESSONS[currentLesson];
 const done=(profile.completedLessons||[]).includes(currentLesson);
 $("debugPanel").hidden=!(lesson&&lesson.debug&&(taskPassed||done));
}
$("tryDebug").onclick=()=>{
 const b=$("tryDebug");b.disabled=true;
 runInteractive($("debugEditor").value,$("debugOutput"),r=>{if(!r.cancelled)showRunResult($("debugOutput"),r);b.disabled=false;});
};
$("checkDebug").onclick=async()=>{
 const b=$("checkDebug"),lesson=window.LESSONS[currentLesson],checkedLesson=currentLesson;b.disabled=true;
 $("debugOutput").textContent=lang==="ar"?"جارٍ الفحص...":"Checking...";
 const report=await PythonRunner.check($("debugEditor").value,lesson.check.runs);
 if(checkedLesson!==currentLesson){b.disabled=false;return;}
 if(report.timeout||report.engineError){$("debugOutput").textContent=engineMessage(report);b.disabled=false;return;}
 const result=window.TaskEngine.judge(currentLesson,report,{currentYear:new Date().getFullYear()});
 $("debugOutput").textContent=result.passed
  ?(lang==="ar"?"✓ ممتاز! اكتشفت الخطأ وصلّحته. تتبّع الأخطاء من أهم مهارات المبرمج.":"✓ Great! You found and fixed the bug.")
  :(lang==="ar"?"✗ الخطأ ما زال موجوداً.\n\n":"✗ The bug is still there.\n\n")+window.TaskEngine.feedbackText({...result,praise:[]}).split("\n").slice(1).join("\n").trim();
 b.disabled=false;
};
$("hintDebug").onclick=()=>{const lesson=window.LESSONS[currentLesson];if(lesson.debug)$("debugOutput").textContent="💡 "+isolateCodeText(lesson.debug.hint);};
$("resetDebug").onclick=()=>resetDebugChallenge(window.LESSONS[currentLesson]);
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

// ---------- Free practice: editor, fix-the-bug challenges, predict the output ----------
const Practice=(()=>{
 const titles={editor:"المحرر الحر",challenges:"التحديات",predict:"ما نتيجة هذا الكود؟"};
 const store={get(key){try{return localStorage.getItem(key)}catch(e){return null}},set(key,value){try{localStorage.setItem(key,value)}catch(e){}}};
 let predictQueue=[],predictCurrent=null,score={right:0,total:0};
 const done=()=>profile.completedLessons||[];
 const order=()=>(window.LESSON_ORDER||window.LESSONS.map((_,i)=>i));
 function open(tab){
  ["levelsPage","sectionsPage","lessonsPage","lessonWorkspace"].forEach(id=>$(id).classList.add("hidden"));
  $("practicePage").classList.remove("hidden");
  show(tab);window.scrollTo({top:0,behavior:"smooth"});
 }
 function show(tab){
  $("practiceTitle").textContent=titles[tab];
  document.querySelectorAll(".practice-tabs button").forEach(b=>b.classList.toggle("active",b.dataset.practice===tab));
  [["editor","practiceEditor"],["challenges","practiceChallenges"],["predict","practicePredict"]].forEach(([name,id])=>$(id).classList.toggle("hidden",name!==tab));
  if(tab==="editor"&&!$("freeEditor").value)$("freeEditor").value=store.get("pa-free-code")||"# جرّب أي كود هنا\nname = input(\"ما اسمك؟ \")\nprint(f\"أهلاً {name}\")";
  if(tab==="challenges")renderChallenges();
  if(tab==="predict")startPredict();
 }
 // challenges: the fix-the-bug version of every completed lesson
 function renderChallenges(){
  const list=order().filter(i=>done().includes(i)&&window.LESSONS[i].debug);
  const select=$("challengeSelect");
  if(!list.length){
   select.innerHTML="";select.disabled=true;
   $("challengeTask").textContent="أكمل أول درس لتفتح أول تحدٍّ. كل درس تكمله يضيف تحدياً جديداً.";
   $("challengeEditor").value="";$("challengeOutput").textContent="";$("practiceChallenges").classList.add("practice-empty");return;
  }
  $("practiceChallenges").classList.remove("practice-empty");
  select.disabled=false;
  const previous=select.value;
  select.innerHTML=list.map(i=>"<option value='"+i+"'>"+escapeHtml(window.LESSONS[i].title)+"</option>").join("");
  if(list.includes(Number(previous)))select.value=previous;
  loadChallenge();
 }
 function loadChallenge(){
  const lesson=window.LESSONS[Number($("challengeSelect").value)];if(!lesson)return;
  $("challengeTask").textContent="المهمة: "+lesson.task;
  $("challengeEditor").value=lesson.debug.code;
  $("challengeOutput").textContent="شغّل الكود لترى المشكلة، ثم صلّحه واضغط «تحقق». ("+(done().length)+" تحدياً متاحاً)";
 }
 async function checkChallenge(){
  const index=Number($("challengeSelect").value),lesson=window.LESSONS[index],button=$("checkChallenge");if(!lesson)return;
  button.disabled=true;$("challengeOutput").textContent="جارٍ الفحص...";
  const report=await PythonRunner.check($("challengeEditor").value,lesson.check.runs);
  if(report.timeout||report.engineError){$("challengeOutput").textContent=engineMessage(report);button.disabled=false;return;}
  const result=window.TaskEngine.judge(index,report,{currentYear:new Date().getFullYear()});
  $("challengeOutput").textContent=result.passed?"✓ ممتاز! اكتشفت الخطأ وصلّحته.":"✗ الخطأ ما زال موجوداً.\n\n"+window.TaskEngine.feedbackText({...result,praise:[]}).split("\n").slice(1).join("\n").trim();
  button.disabled=false;
 }
 // predict the output: questions from completed lessons and the next open one
 function startPredict(){
  const available=order().filter(i=>window.LESSONS[i].predict&&(done().includes(i)||isLessonUnlocked(i)));
  score={right:0,total:0};startPredictRound();
 }
 function nextPredict(){
  if(!predictQueue.length){startPredictRound();return;}
  predictCurrent=predictQueue.shift();
  const q=window.LESSONS[predictCurrent].predict;
  $("predictLesson").textContent="من درس: "+window.LESSONS[predictCurrent].title;
  $("predictScore").textContent="صحيح "+score.right+" من "+score.total;
  $("predictCode").textContent=q.code;
  $("predictResult").textContent="";
  $("predictOptions").innerHTML=q.o.map((option,i)=>"<button type='button' class='predict-option' data-option='"+i+"'>"+escapeHtml(option)+"</button>").join("");
 }
 function startPredictRound(){
  const available=order().filter(i=>window.LESSONS[i].predict&&(done().includes(i)||isLessonUnlocked(i)));
  predictQueue=available.sort(()=>Math.random()-.5);
  if(!predictQueue.length){$("predictCode").textContent="";$("predictOptions").innerHTML="";$("predictResult").textContent="ابدأ أول درس لتظهر الأسئلة.";return;}
  nextPredict();
 }
 function answerPredict(choice){
  const q=window.LESSONS[predictCurrent].predict,buttons=[...document.querySelectorAll(".predict-option")];
  if(buttons.some(b=>b.disabled))return;
  buttons.forEach((b,i)=>{b.disabled=true;if(i===q.a)b.classList.add("correct");else if(i===choice)b.classList.add("wrong");});
  score.total++;if(choice===q.a)score.right++;
  $("predictScore").textContent="صحيح "+score.right+" من "+score.total;
  $("predictResult").textContent=(choice===q.a?"✓ صحيح! ":"✗ ليس تماماً. ")+isolateCodeText(q.e);
 }
 document.querySelectorAll("[data-practice]").forEach(el=>el.addEventListener("click",()=>$("practicePage").classList.contains("hidden")?open(el.dataset.practice):show(el.dataset.practice)));
 $("backFromPractice").onclick=()=>{$("practicePage").classList.add("hidden");selectedLevel=null;selectedSection=null;renderLessons();window.scrollTo({top:0,behavior:"smooth"});};
 $("freeEditor").addEventListener("input",()=>store.set("pa-free-code",$("freeEditor").value));
 $("runFree").onclick=()=>{const b=$("runFree");b.disabled=true;runInteractive($("freeEditor").value,$("freeOutput"),r=>{if(!r.cancelled)showRunResult($("freeOutput"),r);b.disabled=false;});};
 $("clearFree").onclick=()=>{$("freeEditor").value="";store.set("pa-free-code","");$("freeOutput").textContent="اكتب الكود ثم اضغط «تشغيل».";};
 $("challengeSelect").addEventListener("change",loadChallenge);
 $("tryChallenge").onclick=()=>{const b=$("tryChallenge");b.disabled=true;runInteractive($("challengeEditor").value,$("challengeOutput"),r=>{if(!r.cancelled)showRunResult($("challengeOutput"),r);b.disabled=false;});};
 $("checkChallenge").onclick=checkChallenge;
 $("hintChallenge").onclick=()=>{const lesson=window.LESSONS[Number($("challengeSelect").value)];if(lesson)$("challengeOutput").textContent="💡 "+isolateCodeText(lesson.debug.hint);};
 $("resetChallenge").onclick=loadChallenge;
 $("predictOptions").addEventListener("click",event=>{const b=event.target.closest(".predict-option");if(b)answerPredict(Number(b.dataset.option));});
 $("nextPredict").onclick=nextPredict;
 return {open};
})();
})();
