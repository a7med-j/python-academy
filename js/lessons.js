window.LESSONS = [
{title:"مقدمة Python والطباعة",en:"Python & print()",desc:"تعرّف على لغة Python واكتب أول أمر يعرض نصاً على الشاشة.",time:"10 دقائق",learn:["Python لغة برمجة سهلة القراءة.","نستخدم print() لعرض النصوص والأرقام.","إذا كانت القيمة نصاً نضعها بين علامتي تنصيص مثل \"مرحباً\".","إذا كانت القيمة رقماً نكتبها بدون تنصيص مثل 2026.","إذا كتبنا الرقم بين علامتي تنصيص مثل \"2026\" فسيتعامل معه Python كنص وليس كعدد، ولن تُجرى عليه العمليات الحسابية العددية مباشرة."],example:'print("مرحباً بالعالم!")\nprint(2026)\nprint("أنا أتعلم Python")',code:'print("اسمي سارة")\nprint(14)\nprint("أحب البرمجة")',task:"أنشئ بطاقة تعريف تطبع اسمك وعمرك وهوايتك."},
{title:"المتغيرات وأنواع البيانات",en:"Variables & Data Types",desc:"خزّن المعلومات في متغيرات وتعرّف على النصوص والأعداد.",time:"15 دقيقة",learn:["المتغير اسم نخزن بداخله قيمة.","str للنصوص و int للأعداد الصحيحة و float للأعداد العشرية و bool للقيم المنطقية True و False.","تستخدم type() لمعرفة نوع القيمة المخزنة في المتغير.","يمكن تغيير قيمة المتغير بعد تعريفه." ,"اسم المتغير يبدأ بحرف أو شرطة سفلية، ولا يبدأ برقم ولا يحتوي مسافات أو شرطة متوسطة.","استخدم أسماء واضحة مثل student_name وتجنب استخدام أسماء الدوال المهمة مثل print."],example:'name = "Ali"\nage = 14\nprint(name, age)',code:'name = "Sara"\nage = 14\ncity = "Yanbu"\nheight = 1.62\nis_student = True\nprint(name, age, city)\nprint(type(name))\nprint(type(age))\nprint(type(height))\nprint(type(is_student))',task:"أنشئ متغيرات لاسمك وعمرك ومدينتك ثم اطبعها."},
{title:"العمليات الحسابية",en:"Math Operators",desc:"استخدم Python لإجراء العمليات الحسابية الأساسية.",time:"15 دقيقة",learn:["+ للجمع و - للطرح.","* للضرب و / للقسمة العادية.","// للقسمة الصحيحة و % لباقي القسمة.","** لحساب الأس مثل 2 ** 3 والناتج 8.","+ بين نصين يدمج النصين، وبين عددين يجمعهما حسابياً. لا تجمع نصاً مع عدد مباشرة؛ مثل \"عمر\" + 15، فهذا يسبب TypeError."],example:"a = 12\nb = 5\nprint(\"الجمع:\", a + b)\nprint(\"الطرح:\", a - b)\nprint(\"الضرب:\", a * b)\nprint(\"القسمة:\", a / b)\nprint(\"القسمة الصحيحة:\", a // b)\nprint(\"باقي القسمة:\", a % b)\nprint(\"الأس:\", a ** 2)",code:"a = 12\nb = 5\nprint(\"الجمع:\", a + b)\nprint(\"الطرح:\", a - b)\nprint(\"الضرب:\", a * b)\nprint(\"القسمة:\", a / b)\nprint(\"دمج نصين:\", \"5\" + \"3\")\nprint(\"جمع رقمين:\", 5 + 3)\nprint(\"عرض نص ورقم:\", \"عمر\", 15)",task:"استخدم متغيرين يحتويان على عددين، ثم اطبع ناتج الجمع والطرح والضرب والقسمة."},
{title:"إدخال البيانات input",en:"User Input",desc:"اجعل برنامجك يتفاعل مع المستخدم ويستقبل منه البيانات.",time:"15 دقيقة",learn:["input() تستقبل نصاً من المستخدم.","نحوّل المدخل إلى رقم باستخدام int() أو float().","يمكن دمج المدخلات مع الطباعة."],example:'name = input("ما اسمك؟ ")\nprint("أهلاً", name)',code:'name = input("ما اسمك؟ ")\nage = int(input("كم عمرك؟ "))\nprint("بعد خمس سنوات سيكون عمرك", age + 5)',task:"اكتب برنامجاً يسأل عن العمر ويحسب العمر بعد خمس سنوات."},
{title:"الشروط if و else",en:"Conditions",desc:"اجعل البرنامج يتخذ قراراً بناءً على شرط.",time:"20 دقيقة",learn:["if تنفذ الأوامر إذا تحقق الشرط.","else تنفذ عند عدم تحقق الشرط.","المسافات البادئة مهمة في Python."],example:"score = 85\nif score >= 60:\n    print(\"ناجح\")\nelse:\n    print(\"راسب\")",code:"score = int(input(\"أدخل درجتك: \"))\nif score >= 60:\n    print(\"ناجح\")\nelse:\n    print(\"راسب\")",task:"اطلب درجة الطالب واطبع ناجح أو راسب."},
{title:"المقارنات والمنطق",en:"Comparisons & Logic",desc:"قارن القيم واربط أكثر من شرط باستخدام and و or.",time:"20 دقيقة",learn:["== يساوي و != لا يساوي.","أكبر من > وأصغر من <.","and و or لربط الشروط."],example:"age = 16\nprint(age >= 13 and age <= 18)",code:"number = int(input(\"أدخل رقماً: \"))\nif number >= 1 and number <= 100:\n    print(\"الرقم بين 1 و100\")\nelse:\n    print(\"الرقم خارج النطاق\")",task:"اكتب برنامجاً يتحقق هل الرقم بين 1 و100."},
{title:"حلقة for",en:"For Loops",desc:"كرر الأوامر تلقائياً باستخدام حلقة for.",time:"20 دقيقة",learn:["for تكرر مجموعة من الأوامر.","range(5) تنتج الأرقام من 0 إلى 4.","يمكن استخدام الحلقة في الجداول."],example:"for i in range(1, 6):\n    print(i)",code:"number = int(input(\"اختر رقماً: \"))\nfor i in range(1, 11):\n    print(number, \"x\", i, \"=\", number * i)",task:"اطبع جدول ضرب الرقم الذي تختاره من 1 إلى 10."},
{title:"حلقة while",en:"While Loops",desc:"كرر الأوامر طالما أن الشرط صحيح.",time:"20 دقيقة",learn:["while تستمر ما دام الشرط صحيحاً.","حدّث المتغير داخل الحلقة لتجنب التكرار اللانهائي.","يمكن استخدامها في ألعاب التخمين."],example:"count = 1\nwhile count <= 3:\n    print(count)\n    count += 1",code:"secret = 5\nguess = 0\nwhile guess != secret:\n    guess = int(input(\"خمن الرقم: \"))\nprint(\"أحسنت!\")",task:"أنشئ لعبة تخمين رقم سري."},
{title:"القوائم Lists",en:"Lists",desc:"اجمع عدة قيم في قائمة واحدة وتعامل معها.",time:"20 دقيقة",learn:["القائمة تكتب بين [ ].","الفهرسة تبدأ من الصفر.","append() تضيف عنصراً جديداً."],example:'names = ["Ali", "Sara"]\nnames.append("Omar")\nprint(names)',code:'products = ["قلم", "دفتر", "حقيبة", "مسطرة", "كتاب"]\nproducts.append("ممحاة")\nfor product in products:\n    print(product)',task:"أنشئ قائمة بخمسة منتجات، ثم أضف منتجاً جديداً باستخدام append() واطبع كل منتج باستخدام for."},
{title:"الدوال Functions",en:"Functions",desc:"نظم الكود في دوال يمكن استدعاؤها أكثر من مرة.",time:"25 دقيقة",learn:["نعرّف الدالة باستخدام def.","يمكن للدالة استقبال parameters.","return تعيد نتيجة من الدالة."],example:"def greet(name):\n    return \"أهلاً \" + name\nprint(greet(\"Ali\"))",code:"def calculate_area(length, width):\n    return length * width\n\narea = calculate_area(8, 4)\nprint(\"مساحة المستطيل:\", area)",task:"أنشئ دالة باسم calculate_area تستقبل الطول والعرض وتعيد مساحة المستطيل، ثم اطبع النتيجة."},
{title:"النصوص ومعالجتها",en:"Working with Strings",desc:"تعامل مع النصوص وحوّلها وابحث داخلها.",time:"20 دقيقة",learn:["lower() تحول الأحرف الإنجليزية إلى صغيرة.","upper() تحولها إلى كبيرة.","يمكن دمج النصوص باستخدام + أو عرض أكثر من قيمة باستخدام الفاصلة."],example:'name = "Python Academy"\nprint("بالأحرف الكبيرة:", name.upper())\nprint("بالأحرف الصغيرة:", name.lower())',code:'first_name = "Sara"\nlast_name = "Ali"\nfull_name = first_name + " " + last_name\nprint("الاسم الكامل:", full_name)\nprint("بالأحرف الكبيرة:", full_name.upper())\nprint("بالأحرف الصغيرة:", full_name.lower())',task:"أنشئ متغيرين للاسم الأول واسم العائلة، وادمجهما في متغير واحد، ثم اطبع الاسم الكامل بالأحرف الكبيرة والصغيرة."},
{title:"المراجعة والمشروع النهائي",en:"Final Project",desc:"اجمع ما تعلمته في مشروع لعبة أسئلة بسيطة.",time:"30 دقيقة",learn:["استخدم المتغيرات لتخزين النقاط.","استخدم input لاستقبال الإجابة.","استخدم if لاتخاذ القرار."],example:'answer = input("ما ناتج 3 * 4؟ ")\nif answer == "12":\n    print("إجابة صحيحة!")',code:'score = 0\nanswer1 = input("ما ناتج 5 * 6؟ ")\nif answer1 == "30":\n    score += 1\nanswer2 = input("ما ناتج 8 + 4؟ ")\nif answer2 == "12":\n    score += 1\nanswer3 = input("ما ناتج 20 / 2؟ ")\nif answer3 == "10":\n    score += 1\nprint("نقاطك:", score)',task:"طوّر لعبة أسئلة من ثلاثة أسئلة واحسب النتيجة النهائية."},
{title:"الدوال الجاهزة: max و min و len و sum",en:"Built-in Functions: max, min, len & sum",desc:"استخدم الدوال الجاهزة داخل برنامج عملي لتحليل درجات الطلاب.",time:"20 دقيقة",learn:["الدوال الجاهزة أدوات موجودة في Python ويمكن استدعاؤها مباشرة دون تعريفها.","max() تعيد أكبر قيمة، و min() تعيد أصغر قيمة.","sum() تجمع الأرقام داخل قائمة أو مجموعة قيم.","len() تعيد عدد العناصر في القائمة أو عدد الأحرف في النص.","يمكن تخزين نتائج الدوال في متغيرات ثم استخدامها في عمليات أخرى مثل حساب المتوسط.","abs() تعيد القيمة المطلقة، و round() تقرّب العدد، و sorted() تعيد قائمة مرتبة.","تحتاج max() و min() إلى مجموعة تحتوي على عناصر؛ لا تستخدمهما مع قائمة فارغة."],example:`grades = [85, 92, 76, 98, 89]

print("درجات الطلاب:", grades)
highest = max(grades)
lowest = min(grades)
total = sum(grades)
count = len(grades)
average = total / count

print("أعلى درجة:", highest)
print("أقل درجة:", lowest)
print("مجموع الدرجات:", total)
print("عدد الطلاب:", count)
print("متوسط الدرجات:", average)`,code:`prices = [12.5, 8, 19.5, 6, 14]
average = sum(prices) / len(prices)

print("أسعار المنتجات:", prices)
print("أعلى سعر:", max(prices))
print("أقل سعر:", min(prices))
print("إجمالي الأسعار:", sum(prices))
print("عدد المنتجات:", len(prices))
print("متوسط السعر:", average)\nprint("الأسعار مرتبة:", sorted(prices))\nprint("المتوسط مقرباً:", round(average, 2))\nprint("القيمة المطلقة:", abs(-15))`,task:"أنشئ قائمة بأسعار خمسة منتجات، وخزّن sum(prices) / len(prices) في متغير average، ثم اطبع max وmin وsum وlen والمتوسط."}
];

// ترتيب العرض يحافظ على أرقام الدروس القديمة المخزنة في Firebase.
window.LESSON_ORDER = [0,1,2,3,4,5,6,7,8,9,10,12,11];
window.LESSON_SECTIONS = [
 {id:"foundations",title:"القسم الأول: أساسيات اللغة والطباعة",en:"Section 1: Python Foundations",items:[0,1,2],exam:true},
 {id:"input-decisions",title:"القسم الثاني: إدخال البيانات واتخاذ القرار",en:"Section 2: Input & Decisions",items:[3,4,5],exam:true},
 {id:"loops",title:"القسم الثالث: التكرار",en:"Section 3: Loops",items:[6,7],exam:true},
 {id:"collections-functions",title:"القسم الرابع: القوائم والدوال والمشروع",en:"Section 4: Lists, Functions & Project",items:[8,9,10,12,11],exam:true}
];
window.LEARNING_LEVELS = [
 {id:"beginner",title:"المستوى الأول: المبتدئ",en:"Level 1: Beginner",description:"ابدأ من الصفر وتعلّم أساسيات Python خطوة بخطوة.",descriptionEn:"Start from zero and learn Python fundamentals step by step.",status:"available",sections:4,lessons:13},
 {id:"intermediate",title:"المستوى الثاني: المتوسط",en:"Level 2: Intermediate",description:"القواميس والملفات ومعالجة الأخطاء والبرمجة الكائنية.",descriptionEn:"Dictionaries, files, error handling and object-oriented programming.",status:"locked",sections:4,lessons:16},
 {id:"advanced",title:"المستوى الثالث: المتقدم",en:"Level 3: Advanced",description:"مشاريع حقيقية وقواعد بيانات وواجهات وربط الخدمات.",descriptionEn:"Real projects, databases, application interfaces and service integrations.",status:"locked",sections:4,lessons:16}
];
window.LESSONS.forEach((lesson,index)=>{lesson.id="beginner-"+index;lesson.level="beginner";});
const lessonQuizzes = [
 [{q:"أي أمر يعرض النص على الشاشة؟",o:["input()","print()","type()"],a:1,e:"print() هي الدالة التي تعرض القيم في نافذة النتائج."}],
 [{q:"أي اسم متغير صحيح؟",o:["2name","student_name","student-name"],a:1,e:"يمكن أن يحتوي الاسم على أحرف وأرقام وشرطة سفلية، لكن لا يبدأ برقم."}],
 [{q:"ما ناتج 5 + 3 إذا كان الرقمان من النوع int؟",o:["53","8","خطأ"],a:1,e:"جمع عددين يجري عملية حسابية، والناتج 8."},{q:"ما ناتج \"5\" + \"3\"؟",o:["8","53","خطأ"],a:1,e:"عند جمع نصين باستخدام + يتم دمجهما، فتكون النتيجة 53."},{q:"أي رمز يستخدم للضرب؟",o:["x","*","%"],a:1,e:"نستخدم النجمة * لعملية الضرب في Python."}],
 [{q:"ما نوع القيمة التي تعيدها input()؟",o:["عدد صحيح دائماً","نص str","قائمة"],a:1,e:"input() تعيد نصاً حتى لو أدخل المستخدم أرقاماً."}],
 [{q:"أي كلمة تبدأ بها جملة الشرط؟",o:["for","if","def"],a:1,e:"if تفحص الشرط وتنفذ الكتلة عند تحققه."}],
 [{q:"ما معنى العامل == ؟",o:["إسناد قيمة","مقارنة التساوي","لا يساوي"],a:1,e:"== يقارن قيمتين، أما = فيسند قيمة إلى متغير."},{q:"متى تكون نتيجة and صحيحة؟",o:["إذا تحقق الشرطان","إذا تحقق شرط واحد فقط","دائماً"],a:0,e:"and تتطلب أن يكون الشرطان صحيحين."},{q:"ما ناتج 10 > 3؟",o:["False","True","10"],a:1,e:"10 أكبر من 3، لذلك النتيجة True."}],
 [{q:"كم مرة تتكرر range(1, 4)؟",o:["3 مرات","4 مرات","مرة واحدة"],a:0,e:"تنتج range(1, 4) الأعداد 1 و2 و3."}],
 [{q:"متى تستمر حلقة while؟",o:["ما دام الشرط صحيحاً","مرة واحدة فقط","عند وجود print فقط"],a:0,e:"تكرر while الأوامر ما دام شرطها صحيحاً."},{q:"ما الذي قد يسبب حلقة لا نهائية؟",o:["تغيير قيمة الشرط","عدم تحديث متغير يؤثر في الشرط","استخدام print"],a:1,e:"إذا لم يتغير الشرط فقد تستمر الحلقة دون توقف."},{q:"أي كلمة توقف الحلقة فوراً؟",o:["return","break","append"],a:1,e:"break تنهي الحلقة الحالية."}],
 [{q:"ما الرمز المستخدم لإنشاء قائمة؟",o:["( )","[ ]","{ }"],a:1,e:"تكتب عناصر القائمة بين الأقواس المربعة."}],
 [{q:"بأي كلمة نعرّف دالة؟",o:["def","return","function"],a:0,e:"نستخدم def لتعريف دالة في Python."}],
 [{q:"ما وظيفة upper()؟",o:["تحويل الأحرف الإنجليزية إلى كبيرة","حذف النص","حساب المجموع"],a:0,e:"upper() تعيد نسخة من النص بأحرف إنجليزية كبيرة."}],
 [{q:"أي دالة تعيد أكبر قيمة في القائمة؟",o:["min()","max()","len()"],a:1,e:"max() تعيد أكبر قيمة."}],
 [{q:"ما وظيفة return داخل الدالة؟",o:["تكرار الدالة","إرجاع نتيجة إلى مكان الاستدعاء","طباعة النتيجة دائماً"],a:1,e:"return تعيد قيمة يمكن تخزينها أو استخدامها."},{q:"لماذا نستخدم input() في مشروع الأسئلة؟",o:["لاستقبال إجابة الطالب","لترتيب القائمة","لإنشاء دالة"],a:0,e:"input() تستقبل الإجابة كنص من المستخدم."},{q:"كيف نحسب عدد الإجابات الصحيحة؟",o:["باستخدام متغير نقاط نزيده عند الإجابة الصحيحة","باستخدام max فقط","باستخدام اسم الطالب"],a:0,e:"نبدأ النقاط من صفر ونزيدها عند كل إجابة صحيحة."}],,
 [{q:"أي دالة تعيد أكبر قيمة؟",o:["min()","max()","len()"],a:1,e:"max() تعيد أكبر قيمة."},{q:"أي دالة تحسب عدد العناصر؟",o:["len()","sum()","max()"],a:0,e:"len() تحسب عدد العناصر أو الأحرف."}]
];
window.LESSONS.forEach((lesson,index)=>{lesson.quiz=lessonQuizzes[index]||lessonQuizzes[0];});
window.LESSONS[11].quiz = [
 {q:"أي متغير نخزن فيه عدد الإجابات الصحيحة؟",o:["score","name","question"],a:0,e:"score يخزن مجموع النقاط."},
 {q:"أي كلمة تنفذ فرعاً عند عدم تحقق if؟",o:["for","else","return"],a:1,e:"else ينفذ عند عدم تحقق الشرط."},
 {q:"ما نوع القيمة التي تعيدها input()؟",o:["نص","عدد صحيح تلقائياً","قيمة منطقية"],a:0,e:"input() تعيد نصاً ويجب تحويله عند الحاجة."}
];
window.LESSONS[12].quiz = [
 {q:"أي دالة تعيد أكبر قيمة؟",o:["min()","max()","len()"],a:1,e:"max() تعيد أكبر قيمة."},
 {q:"أي دالة تحسب عدد العناصر؟",o:["len()","sum()","max()"],a:0,e:"len() تحسب عدد العناصر أو الأحرف."}
];
