/* Python Academy task engine.
 * Judges a student's task from what checker.py reports:
 *  - analysis: Python features found by reading the code with the ast module
 *  - runs: one real run of the program for every hidden test case
 * A task passes when every required feature is present and every hidden run
 * produces the expected results. Features from lessons the student has not
 * reached yet never fail a task: they earn an encouraging note instead.
 * Variable names are never prescribed.
 */
(function(root){
 "use strict";

 // id → where it is taught (lesson index), the requirement label, and the praise
 // shown when a student uses it before reaching that lesson.
 const FEATURES={
  print:{at:0,label:"اعرض النتائج باستخدام print()"},
  print_var:{at:1,label:"اطبع قيم المتغيرات (استخدم اسم المتغير داخل print)"},
  variables:{at:1,label:"خزّن القيم في متغيرات"},
  lit_str:{at:55,label:"استخدم قيمة نصية (str)"},
  lit_int:{at:55,label:"استخدم عدداً صحيحاً (int) بدون علامات تنصيص"},
  lit_float:{at:55,label:"استخدم عدداً عشرياً (float)"},
  lit_bool:{at:55,label:"استخدم قيمة منطقية True أو False"},
  type:{at:56,label:"استخدم type() لمعرفة النوع"},
  int:{at:57,label:"حوّل القيمة إلى عدد صحيح باستخدام int()"},
  float:{at:57,label:"حوّل القيمة إلى عدد عشري باستخدام float()"},
  str:{at:57,label:"حوّل القيمة إلى نص باستخدام str()"},
  op_add:{at:2,label:"استخدم الجمع +"},
  op_sub:{at:49,label:"استخدم الطرح -"},
  op_mult:{at:50,label:"استخدم الضرب *"},
  op_div:{at:51,label:"استخدم القسمة /"},
  op_floordiv:{at:52,label:"استخدم القسمة الصحيحة //",praise:"القسمة الصحيحة // تعطيك الجزء الصحيح فقط من القسمة"},
  op_mod:{at:53,label:"استخدم باقي القسمة %",praise:"العامل % يعطيك باقي القسمة، ومفيد لمعرفة الزوجي والفردي"},
  op_pow:{at:54,label:"استخدم الأس **",praise:"العامل ** يرفع العدد لقوة، مثل 3 ** 2 = 9"},
  input:{at:3,label:"استقبل البيانات من المستخدم باستخدام input()",praise:"input() يخلي برنامجك يتفاعل مع المستخدم بدل القيم الثابتة"},
  fstring:{at:44,label:"استخدم f-string لعرض النتيجة",praise:"f-string تدمج المتغيرات داخل النص بطريقة مختصرة وواضحة"},
  comment:{at:44,label:"اكتب تعليقاً واحداً على الأقل يبدأ بـ #",praise:"التعليقات تشرح الكود لك ولغيرك، وهذي عادة المبرمجين المحترفين"},
  compare:{at:5,label:"استخدم عامل مقارنة مثل > أو ==",praise:"عوامل المقارنة تعطيك True أو False وهي أساس اتخاذ القرارات"},
  compare_kinds:{at:5,label:"استخدم عوامل مقارنة مختلفة"},
  and:{at:58,label:"استخدم and",praise:"and تجمع شرطين ولازم يتحقق الاثنين"},
  or:{at:58,label:"استخدم or",praise:"or تكفيها تحقق شرط واحد من الشرطين"},
  not:{at:58,label:"استخدم not",praise:"not تعكس القيمة المنطقية"},
  index:{at:60,label:"استخدم الفهرسة [رقم] للوصول لعنصر"},
  neg_index:{at:60,label:"استخدم الفهرس السالب مثل [-1]",praise:"الفهرس السالب يعدّ من النهاية، و[-1] آخر عنصر"},
  slice:{at:60,label:"استخدم التقطيع [start:end]",praise:"التقطيع [start:end] يأخذ جزءاً من القائمة أو النص"},
  list_method:{at:61,label:"استخدم دوال القوائم مثل sort() و remove() و insert()",praise:"دوال القوائم مثل sort() و remove() و insert() تعدّل القائمة مباشرة"},
  sorted:{at:61,label:"استخدم sorted() لنسخة مرتبة",praise:"sorted() تعطيك نسخة مرتبة بدون تغيير الأصل"},
  enumerate:{at:61,label:"استخدم enumerate() للترقيم",praise:"enumerate() تعطيك الرقم والعنصر معاً في الحلقة"},
  import_argparse:{at:62,label:"استورد argparse"},
  add_argument:{at:62,label:"عرّف الخيارات بـ add_argument()"},
  parse_args:{at:62,label:"اقرأ الخيارات بـ parse_args()"},
  in_op:{at:61,label:"استخدم in للتحقق من وجود عنصر",praise:"in تتحقق من وجود عنصر داخل قائمة أو نص أو قاموس بسطر واحد"},
  if:{at:4,label:"استخدم if لاتخاذ القرار",praise:"if تخلي برنامجك يتخذ قرارات حسب الشرط"},
  else:{at:4,label:"استخدم else للحالة الأخرى"},
  elif:{at:46,label:"استخدم elif للحالات المتعددة",praise:"elif ترتب الحالات المتعددة بدل كتابة شروط متداخلة كثيرة"},
  nested_if:{at:46,label:"استخدم شرطاً متداخلاً (if داخل if)"},
  ternary:{at:46,label:"استخدم التعبير الشرطي المختصر (قيمة if شرط else قيمة)",praise:"التعبير الشرطي المختصر يكتب if و else في سطر واحد"},
  for:{at:6,label:"استخدم حلقة for",praise:"حلقة for تكرر الأوامر تلقائياً بدل نسخها"},
  range:{at:6,label:"استخدم range()",praise:"range() تولّد سلسلة أرقام للتكرار"},
  break:{at:45,label:"استخدم break لإيقاف الحلقة",praise:"break توقف الحلقة فوراً عند تحقق الشرط"},
  continue:{at:45,label:"استخدم continue لتجاوز دورة",praise:"continue تتجاوز الدورة الحالية وتكمل اللي بعدها"},
  nested_loop:{at:45,label:"استخدم حلقتين متداخلتين",praise:"الحلقات المتداخلة مفيدة للجداول والصفوف والأعمدة"},
  while:{at:7,label:"استخدم حلقة while",praise:"while تكرر طالما الشرط صحيح، مناسبة لما ما تعرف عدد المرات مسبقاً"},
  augassign:{at:7,label:"استخدم += أو ما يشبهها لتحديث القيمة",praise:"+= طريقة مختصرة لتحديث المتغير"},
  list:{at:8,label:"استخدم قائمة list",praise:"القوائم تخزن عدة قيم في متغير واحد"},
  append:{at:8,label:"أضف عنصراً باستخدام append()",praise:"append() تضيف عنصراً جديداً لنهاية القائمة"},
  list_remove:{at:61,label:"احذف عنصراً من القائمة (pop أو remove أو del)"},
  def:{at:9,label:"عرّف دالة باستخدام def",praise:"الدوال تنظم الكود وتخليك تعيد استخدامه"},
  return:{at:9,label:"أعد النتيجة من الدالة باستخدام return",praise:"return ترجع الناتج من الدالة لتستخدمه في مكان آخر"},
  call_def:{at:9,label:"استدعِ الدالة التي عرّفتها"},
  max:{at:12,label:"استخدم max()",praise:"max() تجيب أكبر قيمة مباشرة"},
  min:{at:12,label:"استخدم min()",praise:"min() تجيب أصغر قيمة مباشرة"},
  sum:{at:12,label:"استخدم sum()",praise:"sum() تجمع كل القيم بسطر واحد"},
  len:{at:12,label:"استخدم len()",praise:"len() تعطيك عدد العناصر أو طول النص"},
  round:{at:12,label:"استخدم round() للتقريب",praise:"round() تقرّب الأرقام العشرية"},
  str_method:{at:10,label:"استخدم دوال النصوص",praise:"دوال النصوص مثل upper() و strip() تعدّل النص بسهولة"},
  strip:{at:10,label:"احذف المسافات الزائدة باستخدام strip()"},
  upper:{at:10,label:"حوّل النص لأحرف كبيرة باستخدام upper()"},
  dict:{at:13,label:"استخدم قاموساً dict",praise:"القاموس يربط كل مفتاح بقيمة، مثل الاسم ورقم الجوال"},
  subscript_assign:{at:13,label:"عدّل قيمة أو أضف مفتاحاً باستخدام الأقواس [ ]"},
  dict_method:{at:14,label:"استخدم دوال القاموس مثل items() أو get()",praise:"دوال القاموس مثل items() و get() تسهّل المرور على البيانات"},
  items:{at:14,label:"مرّ على القاموس باستخدام items()"},
  get:{at:14,label:"استخدم get() لقراءة قيمة بأمان"},
  nested_dict:{at:15,label:"استخدم قاموساً متداخلاً",praise:"القواميس المتداخلة تنظم بيانات مركبة مثل سجلات الطلاب"},
  tuple:{at:38,label:"استخدم Tuple",praise:"الـTuple تحفظ بيانات ثابتة ما تتغير"},
  unpack:{at:38,label:"فك عناصر الـTuple إلى متغيرات",praise:"فك العناصر يوزع قيم المجموعة على عدة متغيرات بسطر واحد"},
  set:{at:39,label:"استخدم مجموعة set",praise:"المجموعات تحذف التكرار تلقائياً"},
  set_add:{at:39,label:"أضف عنصراً للمجموعة باستخدام add()"},
  set_op:{at:39,label:"استخدم عمليات المجموعات (الاتحاد | والتقاطع &)"},
  listcomp:{at:25,label:"استخدم List Comprehension",praise:"List Comprehension تنشئ قائمة جديدة بسطر واحد"},
  dictcomp:{at:40,label:"استخدم Dictionary Comprehension",praise:"Dictionary Comprehension تنشئ قاموساً جديداً بسطر واحد"},
  genexp:{at:25,label:"استخدم تعبيراً مولداً"},
  lambda:{at:26,label:"استخدم lambda",praise:"lambda دالة قصيرة بدون اسم تكتب في سطر"},
  map:{at:26,label:"استخدم map()",praise:"map() تطبق دالة على كل عنصر"},
  filter:{at:26,label:"استخدم filter()",praise:"filter() تختار العناصر اللي تحقق شرطاً"},
  default_arg:{at:27,label:"اجعل للمعامل قيمة افتراضية",praise:"القيمة الافتراضية تخلي المعامل اختيارياً"},
  star_args:{at:27,label:"استخدم *args",praise:"*args تستقبل أي عدد من القيم"},
  kwargs:{at:27,label:"استخدم **kwargs",praise:"**kwargs تستقبل قيماً مسماة بأي عدد"},
  closure:{at:28,label:"عرّف دالة داخل دالة",praise:"الدالة الداخلية تتذكر قيم الدالة الخارجية (closure)"},
  nonlocal:{at:28,label:"استخدم nonlocal"},
  try:{at:19,label:"استخدم try و except لمعالجة الأخطاء",praise:"try و except تمنع توقف البرنامج عند حدوث خطأ"},
  except_any:{at:19,label:"أضف except"},
  except_ValueError:{at:19,label:"عالج ValueError"},
  except_ZeroDivisionError:{at:19,label:"عالج ZeroDivisionError"},
  except_FileNotFoundError:{at:19,label:"عالج FileNotFoundError"},
  raise:{at:20,label:"ارفع خطأ باستخدام raise",praise:"raise ترفع خطأ واضحاً لما تكون البيانات غير صحيحة"},
  with_open:{at:16,label:"افتح الملف باستخدام with open(...)",praise:"with open() يفتح الملف ويغلقه تلقائياً"},
  open_r:{at:16,label:"افتح الملف للقراءة (الوضع r)"},
  open_w:{at:17,label:"افتح الملف للكتابة (الوضع w)"},
  open_a:{at:17,label:"افتح الملف للإضافة (الوضع a)"},
  file_read:{at:16,label:"اقرأ محتوى الملف"},
  file_write:{at:17,label:"اكتب في الملف باستخدام write()"},
  import_json:{at:18,label:"استورد مكتبة json",praise:"مكتبة json تحفظ البيانات وتقرأها بصيغة منتشرة"},
  json_dump:{at:18,label:"احفظ البيانات باستخدام json.dump()"},
  json_load:{at:18,label:"اقرأ البيانات باستخدام json.load()"},
  json_dumps:{at:18,label:"حوّل البيانات لنص JSON باستخدام json.dumps()"},
  json_loads:{at:18,label:"حلل نص JSON باستخدام json.loads()"},
  import_csv:{at:41,label:"استورد مكتبة csv"},
  csv_writer:{at:41,label:"اكتب الملف باستخدام csv.writer"},
  csv_reader:{at:41,label:"اقرأ الملف باستخدام csv.reader أو DictReader"},
  import_math:{at:21,label:"استورد مكتبة math",praise:"مكتبة math فيها دوال رياضية جاهزة"},
  import_random:{at:21,label:"استورد مكتبة random",praise:"مكتبة random تولّد قيماً عشوائية، مفيدة للألعاب"},
  import_datetime:{at:21,label:"استورد مكتبة datetime"},
  wraps:{at:30,label:"استخدم functools.wraps داخل الـdecorator"},
  class:{at:22,label:"عرّف فئة باستخدام class",praise:"الفئات تجمع البيانات والدوال الخاصة بها في قالب واحد"},
  init:{at:22,label:"عرّف __init__ لتجهيز الكائن"},
  method:{at:22,label:"عرّف طريقة (دالة) داخل الفئة"},
  instantiate:{at:22,label:"أنشئ كائناً من الفئة"},
  inheritance:{at:23,label:"استخدم الوراثة",praise:"الوراثة تخلي الفئة تاخذ خصائص فئة ثانية بدون تكرار"},
  super:{at:23,label:"استدعِ super()"},
  override:{at:23,label:"أعد تعريف طريقة موروثة في الفئة الفرعية"},
  composition:{at:31,label:"اجعل فئة تحتوي كائناً من فئة أخرى (composition)"},
  private_attr:{at:42,label:"استخدم خاصية خاصة تبدأ بـ __"},
  property:{at:42,label:"استخدم @property"},
  yield:{at:29,label:"استخدم yield لإنشاء مولد",praise:"yield تنتج القيم واحدة واحدة بدون تخزينها كلها"},
  decorator:{at:30,label:"طبّق decorator من تعريفك باستخدام @",praise:"الـdecorator يضيف سلوكاً لدالة بدون تعديلها"},
  dunder_str:{at:43,label:"عرّف __str__"},
  dunder_len:{at:43,label:"عرّف __len__"},
  dunder_add:{at:43,label:"عرّف __add__"},
  dunder_contains:{at:43,label:"عرّف __contains__"},
  import_sqlite3:{at:32,label:"استورد مكتبة sqlite3"},
  sql_create:{at:32,label:"أنشئ جدولاً باستخدام CREATE TABLE"},
  sql_insert:{at:32,label:"أضف بيانات باستخدام INSERT"},
  sql_select:{at:32,label:"اقرأ البيانات باستخدام SELECT"},
  sql_where:{at:32,label:"صفِّ النتائج باستخدام WHERE"},
  sql_update:{at:33,label:"عدّل البيانات باستخدام UPDATE"},
  sql_delete:{at:33,label:"احذف البيانات باستخدام DELETE"},
  sql_params:{at:32,label:"مرر القيم كمعاملات آمنة (?) إلى execute"},
  import_unittest:{at:35,label:"استورد unittest"},
  testcase:{at:35,label:"أنشئ فئة اختبار ترث من unittest.TestCase"},
  test_method:{at:35,label:"اكتب طرق اختبار تبدأ بـ test"},
  assertEqual:{at:35,label:"استخدم assertEqual"},
  assertRaises:{at:35,label:"استخدم assertRaises"},
  type_hints:{at:36,label:"أضف تلميحات الأنواع (type hints)",praise:"تلميحات الأنواع توضح نوع المدخلات والمخرجات"},
  docstring:{at:36,label:"وثّق الدالة بـ docstring",praise:"الـdocstring يشرح وظيفة الدالة لمن يستخدمها"},
  main_guard:{at:36,label:"ضع التشغيل تحت if __name__ == \"__main__\":"}
 };

 function lessonPosition(index){
  const order=root.LESSON_ORDER||(root.LESSONS||[]).map((_,i)=>i);
  const position=order.indexOf(index);
  return position<0?index:position;
 }

 function parseRequirement(item){
  if(Array.isArray(item))return {any:item.map(parseRequirement)};
  const match=String(item).match(/^([A-Za-z_][A-Za-z0-9_]*?)(?:(>=|=)(\d+))?$/);
  if(!match)throw new Error("Bad requirement: "+item);
  return {id:match[1],op:match[2]||">=",n:match[3]===undefined?1:Number(match[3])};
 }
 function countText(req){
  if(req.op==="="&&req.n===1)return " (مرة واحدة فقط)";
  if(req.op==="=")return " ("+req.n+" مرات بالضبط)";
  if(req.n>1)return " ("+req.n+" مرات على الأقل)";
  return "";
 }
 function requirementLabel(req){
  if(req.any)return req.any.map(requirementLabel).join(" أو ");
  const feature=FEATURES[req.id];
  if(!feature)throw new Error("Unknown feature: "+req.id);
  if(req.id==="variables")return "خزّن القيم في "+req.n+" متغيرات على الأقل";
  if(req.id==="compare_kinds")return "استخدم "+req.n+" عوامل مقارنة مختلفة على الأقل";
  return feature.label+countText(req);
 }
 // Lessons that teach the if statement itself; everywhere else a conditional expression
 // (x if cond else y) is an equally valid way to make the decision.
 const IF_STATEMENT_LESSONS=new Set([4,46]);
 function requirementMet(req,analysis,lessonIndex){
  if(req.any)return req.any.some(r=>requirementMet(r,analysis,lessonIndex));
  let count=Number(analysis[req.id]||0);
  if(req.id==="if"&&!IF_STATEMENT_LESSONS.has(lessonIndex))count+=Number(analysis.ternary||0);
  return req.op==="="?count===req.n:count>=req.n;
 }
 function requirementIds(req){return req.any?req.any.flatMap(requirementIds):[req.id];}

 // ---------- output helpers ----------
 const DIACRITICS=/[ً-ْٰـ]/g;
 function normalizeText(value,keepCase){
  const text=String(value||"")
   .replace(DIACRITICS,"")
   .replace(/[أإآٱ]/g,"ا").replace(/ى/g,"ي")
   .replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
   .replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
   .replace(/[ \t]+/g," ");
  return keepCase?text:text.toLowerCase();
 }
 function occurrences(haystack,needle){
  if(!needle)return 0;
  let count=0,from=0;
  while((from=haystack.indexOf(needle,from))!==-1){count++;from+=needle.length;}
  return count;
 }
 function numbersIn(output){
  const text=normalizeText(output);
  return [...text.matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)].map(m=>{
   const raw=m[0],dot=raw.split("e")[0].split(".")[1];
   return {value:Number(raw),decimals:dot?dot.length:0};
  });
 }
 function sameNumber(found,expected){
  const tolerance=Math.max(0.5*Math.pow(10,-found.decimals)+1e-9,Math.abs(expected)*1e-6);
  return Math.abs(found.value-expected)<=tolerance;
 }
 function lines(output){return String(output||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean);}
 function inputsText(stdin){return stdin&&stdin.length?"المدخلات: "+stdin.join(" ، "):"بدون مدخلات";}

 function judgeRun(spec,run,options){
  const problems=[];
  if(!run){problems.push("لم يتم تشغيل البرنامج.");return problems;}
  if(!run.ok){
   if(run.error_type==="InputExhausted")problems.push("طلب البرنامج إدخالات أكثر مما تحتاجه المهمة.");
   else if(run.timeout)problems.push("استغرق البرنامج وقتاً طويلاً؛ تأكد أن الحلقة تتوقف.");
   else problems.push("حدث خطأ أثناء التشغيل: "+(run.error||"").split("\n").pop());
   return problems;
  }
  const expect=spec.expect||{};
  const output=String(run.output||"");
  const keep=!!expect.caseSensitive;
  const norm=value=>normalizeText(value,keep);
  const text=norm(output);
  if(run.inputs_left>0)problems.push("البرنامج استقبل "+run.inputs_used+" إدخالات فقط، والمهمة تحتاج "+(run.inputs_used+run.inputs_left)+".");
  if(Object.keys(expect).length&&!lines(output).length)problems.push("البرنامج لم يعرض أي نتيجة.");
  for(const word of expect.contains||[]){
   if(!text.includes(norm(word)))problems.push("كان المتوقع ظهور «"+word+"» في النتيجة.");
  }
  for(const word of expect.absent||[]){
   if(text.includes(norm(word)))problems.push("ظهرت «"+word+"» وما كان لازم تظهر في هذي الحالة.");
  }
  for(const [word,n] of Object.entries(expect.count||{})){
   const found=occurrences(text,norm(word));
   if(found!==n)problems.push("كان المتوقع ظهور «"+word+"» "+n+" مرة، وظهرت "+found+".");
  }
  const found=numbersIn(output);
  const expectedNumbers=[...(expect.numbers||[])];
  if(expect.currentYear)expectedNumbers.push(options.currentYear||new Date().getFullYear());
  if(expect.ordered){
   let position=0;
   for(const value of expectedNumbers){
    while(position<found.length&&!sameNumber(found[position],value))position++;
    if(position>=found.length){problems.push("الأرقام المتوقعة بالترتيب: "+expectedNumbers.join("، ")+" — تأكد من الناتج وترتيبه.");break;}
    position++;
   }
  }else{
   const missing=expectedNumbers.filter(value=>!found.some(item=>sameNumber(item,value)));
   if(missing.length)problems.push("الناتج الصحيح "+missing.join("، ")+" ما ظهر في النتيجة.");
  }
  const extra=(expect.absentNumbers||[]).filter(value=>found.some(item=>sameNumber(item,value)));
  if(extra.length)problems.push("ظهر "+extra.join("، ")+" وما كان لازم يظهر.");
  if(expect.booleans){
   const values=[...output.matchAll(/\b(True|False)\b/g)].map(m=>m[1]==="True");
   if(values.length!==expect.booleans.length||values.some((v,i)=>v!==expect.booleans[i])){
    problems.push("نتائج True/False المتوقعة بالترتيب: "+expect.booleans.map(v=>v?"True":"False").join("، ")+".");
   }
  }
  if(expect.inOrder){
   let from=0;
   for(const word of expect.inOrder){
    const at=text.indexOf(norm(word),from);
    if(at<0){problems.push("كان المتوقع ظهور هذي القيم بهذا الترتيب: "+expect.inOrder.join("، ")+".");break;}
    from=at+norm(word).length;
   }
  }
  const outputLines=lines(output);
  if(expect.minLines&&outputLines.length<expect.minLines)problems.push("المتوقع "+expect.minLines+" أسطر على الأقل في النتيجة.");
  if(expect.lines&&outputLines.length!==expect.lines)problems.push("المتوقع "+expect.lines+" أسطر بالضبط في النتيجة، وظهر "+outputLines.length+".");
  if(expect.lineTypes){
   const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
   const ok=outputLines.length===expect.lineTypes.length&&expect.lineTypes.every((type,i)=>{
    const line=normalizeText(outputLines[i]);
    return type==="number"?numeric.test(line):!numeric.test(line);
   });
   if(!ok)problems.push("ترتيب الأسطر المتوقع: "+expect.lineTypes.map(t=>t==="number"?"رقم":"نص").join(" ثم ")+".");
  }
  // A run can carry its own explanation, shown only when that run fails.
  if(problems.length&&spec.why)problems.push("💡 "+spec.why);
  return problems;
 }

 function praiseFor(lessonIndex,analysis,requiredIds){
  const here=lessonPosition(lessonIndex);
  const seen=new Set();
  const notes=[];
  for(const [id,feature] of Object.entries(FEATURES)){
   if(!feature.praise||!analysis[id]||requiredIds.has(id))continue;
   if(lessonPosition(feature.at)<=here||seen.has(feature.praise))continue;
   seen.add(feature.praise);
   const lesson=(root.LESSONS||[])[feature.at];
   notes.push("برافو عليك! استخدمت "+feature.label.replace(/^(استخدم|عرّف|استقبل|اعرض|اكتب|أضف|ارفع|افتح|طبّق|اجعل|أعد) /,"")+" قبل ما نوصل له. "+feature.praise+(lesson?"، وبتتعلمه بالتفصيل في درس «"+lesson.title+"».":"."));
   if(notes.length>=3)break;
  }
  return notes;
 }

 function judge(lessonIndex,report,options={}){
  const lesson=(root.LESSONS||[])[lessonIndex];
  const spec=lesson&&lesson.check;
  if(!spec)return {passed:false,items:[],runs:[],praise:[],error:"no-spec"};
  const analysis=(report&&report.analysis)||{};
  if(!analysis.syntax_ok){
   return {passed:false,items:[],runs:[],praise:[],syntaxError:analysis.error||"SyntaxError"};
  }
  const requirements=(spec.require||[]).map(parseRequirement);
  const items=requirements.map(req=>({label:requirementLabel(req),ok:requirementMet(req,analysis,lessonIndex)}));
  const runs=(spec.runs||[]).map((runSpec,i)=>{
   const problems=judgeRun(runSpec,(report.runs||[])[i],options);
   return {label:"التجربة "+(i+1)+" ("+inputsText(runSpec.stdin)+")",ok:!problems.length,problems};
  });
  const requiredIds=new Set(requirements.flatMap(requirementIds));
  const praise=praiseFor(lessonIndex,analysis,requiredIds);
  // The task is judged by its result only: the program must give the right output for every run.
  // Code requirements are shown as suggestions and never block passing.
  // Exception: lessons whose point is invisible in the output (print(3) and print("3") look the same)
  // set check.codeRequired, and there the code requirements still count.
  const passed=runs.length>0&&runs.every(r=>r.ok)&&(!spec.codeRequired||items.every(i=>i.ok));
  return {passed,items,runs,praise,codeRequired:!!spec.codeRequired};
 }

 function feedbackText(result){
  if(result.syntaxError)return "✗ في الكود خطأ كتابة: "+result.syntaxError+"\nراجع الأقواس والنقطتين (:) والمسافات البادئة.";
  const out=[];
  out.push(result.passed?"✓ أحسنت! اجتزت المهمة بنجاح.":"✗ لم تجتز المهمة بعد. راجع النقاط المعلّمة بـ ✗:");
  if(result.runs.length){
   out.push("","تجارب التشغيل (نشغّل برنامجك بمدخلات مختلفة):");
   for(const run of result.runs){
    out.push((run.ok?"✓ ":"✗ ")+run.label);
    for(const problem of run.problems)out.push("   • "+problem);
   }
  }
  const tips=result.items.filter(item=>!item.ok);
  if(tips.length&&result.codeRequired){
   out.push("","شروط الكود في هذا الدرس (النتيجة وحدها ما تبيّن نوع القيمة):");
   for(const item of result.items)out.push((item.ok?"✓ ":"✗ ")+item.label);
  }else if(tips.length){
   out.push("","💡 اقتراحات تتدرّب فيها على الدرس (ما تمنع النجاح):");
   for(const item of tips)out.push("• "+item.label);
  }
  if(result.praise.length){out.push("");out.push(...result.praise.map(p=>"⭐ "+p));}
  return out.join("\n");
 }

 root.TaskEngine={FEATURES,judge,feedbackText,parseRequirement,requirementLabel,normalizeText,numbersIn,
  hasSpec(index){return !!(root.LESSONS||[])[index]?.check;}};
})(typeof window!=="undefined"?window:globalThis);
