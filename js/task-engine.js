/* Declarative task validation engine for Python Academy.
 * A task passes only when every required condition in its taskSpec is met.
 * Variable names are intentionally not prescribed unless the task explicitly requires one.
 */
(function(){
 "use strict";
 function withoutComments(source){
  return String(source||"").split(/\r?\n/).map(line=>
   line.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|#.*$/, (match,quoted)=>quoted||"")
  ).join("\n");
 }
 function countMatches(source,pattern,flags){
  try{
   const re=new RegExp(pattern,(flags||"")+"g");
   return [...source.matchAll(re)].length;
  }catch(error){return 0;}
 }
 function evaluateCondition(condition,code,output){
  const source=condition.raw?String(code||""):withoutComments(code);
  const checkedSource=condition.ignoreStrings?source.replace(/("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')/g," "):source;
  if(condition.pattern){
   return new RegExp(condition.pattern,condition.flags||"").test(checkedSource);
  }
  if(condition.exactCount!==undefined){
   return countMatches(checkedSource,condition.patternToCount||condition.countPattern||condition.pattern,condition.flags)===condition.exactCount;
  }
  if(condition.exactAssignedPrinted!==undefined){
   const assigned=[...source.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(match=>match[1]);
   const printBodies=[...source.matchAll(/\bprint\s*\(([^)]*)\)/g)].map(match=>match[1]);
   const used=new Set(assigned.filter(name=>printBodies.some(body=>new RegExp("\\b"+name+"\\b").test(body))));
   return used.size===condition.exactAssignedPrinted;
  }
  if(condition.minAssignedUsedInExpression!==undefined){
   const assigned=[...source.matchAll(/^\\s*([A-Za-z_]\\w*)\\s*=(?!=)/gm)].map(match=>match[1]);
   const expressions=source.split(/\\r?\\n/);
   return expressions.some(line=>assigned.filter(name=>new RegExp("\\\\b"+name+"\\\\b").test(line)).length>=condition.minAssignedUsedInExpression);
  }
  if(condition.exactOutputLines!==undefined){
   const lines=String(output||"").split(/\r?\n/).filter(line=>line.trim()&&line.trim()!=="(No output)");
   return lines.length===condition.exactOutputLines;
  }
  if(condition.minCount!==undefined){
   return countMatches(checkedSource,condition.patternToCount||condition.countPattern||condition.pattern,condition.flags)>=condition.minCount;
  }
  if(condition.patterns){
   return condition.patterns.every(item=>new RegExp(item,condition.flags||"").test(checkedSource));
  }
  if(condition.anyGroups){
   return condition.anyGroups.some(group=>group.every(item=>new RegExp(item,condition.flags||"").test(checkedSource)));
  }
  if(condition.anyPatterns){
   return condition.anyPatterns.some(item=>new RegExp(item,condition.flags||"").test(checkedSource));
  }
  if(condition.minDistinct!==undefined){
   const found=(condition.distinctPatterns||[]).filter(item=>new RegExp(item,condition.flags||"").test(checkedSource));
   return found.length>=condition.minDistinct;
  }
  if(condition.inputValuesIncluded){
   const values=String(arguments.length>3?arguments[3]||"": "").split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
   return values.length>=2&&values.slice(0,2).every(value=>String(output||"").includes(value));
  }
  if(condition.minAssignedPrinted!==undefined){
   const assigned=[...source.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(match=>match[1]);
   const printBodies=[...source.matchAll(/\bprint\s*\(([^)]*)\)/g)].map(match=>match[1]);
   const used=new Set(assigned.filter(name=>printBodies.some(body=>new RegExp("\\b"+name+"\\b").test(body))));
   return used.size>=condition.minAssignedPrinted;
  }
  if(condition.minTypePrinted!==undefined){
   const assigned=new Set([...source.matchAll(/^\s*([A-Za-z_]\w*)\s*=(?!=)/gm)].map(match=>match[1]));
   const typed=new Set([...source.matchAll(/\bprint\s*\(\s*type\s*\(\s*([A-Za-z_]\w*)\s*\)\s*\)/g)].map(match=>match[1]).filter(name=>assigned.has(name)));
   return typed.size>=condition.minTypePrinted;
  }
  if(condition.outputLineTypes){
   const lines=String(output||"").split(/\r?\n/).map(line=>line.trim()).filter(line=>line&&line!=="(No output)");
   const normalizeDigits=value=>String(value).replace(/[٠-٩]/g,d=>String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
   if(lines.length!==condition.outputLineTypes.length)return false;
   return condition.outputLineTypes.every((type,index)=>{
    const line=normalizeDigits(lines[index]);
    if(type==="number")return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(line);
    if(type==="text")return !!line&&!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(line);
    return false;
   });
  }
  if(condition.minOutputLines!==undefined){
   const lines=String(output||"").split(/\r?\n/).filter(line=>line.trim()&&line.trim()!=="(No output)");
   return lines.length>=condition.minOutputLines;
  }
  if(condition.minLines!==undefined){
   return String(code||"").split(/\r?\n/).filter(line=>line.trim()).length>=condition.minLines;
  }
  return false;
 }
 function arithmeticValue(expression,environment){
  const tokens=[];
  const source=String(expression||"");
  const tokenPattern=/\s*(\d+(?:\.\d*)?|\.\d+|[A-Za-z_]\w*|\*\*|\/\/|[+\-*/%()])/y;
  let position=0;
  while(position<source.length){
   tokenPattern.lastIndex=position;
   const match=tokenPattern.exec(source);
   if(!match)return null;
   tokens.push(match[1]);
   position=tokenPattern.lastIndex;
  }
  let cursor=0;
  const merge=(left,right,operator)=>({value:operator==="+"?left.value+right.value:operator==="-"?left.value-right.value:operator==="*"?left.value*right.value:operator==="/"?left.value/right.value:operator==="//"?Math.floor(left.value/right.value):operator==="%"?left.value%right.value:Math.pow(left.value,right.value),ops:new Set([...left.ops,...right.ops,operator])});
  const primary=()=>{
   const token=tokens[cursor++];
   if(token==="("){
    const value=additive();
    if(tokens[cursor++]!==")")throw new Error(")");
    return value;
   }
   if(token==="+"||token==="-"){
    const value=primary();
    return {value:token==="-"?-value.value:value.value,ops:value.ops};
   }
   if(token===undefined)throw new Error("missing");
   if(/^(?:\d|\.)/.test(token))return {value:Number(token),ops:new Set()};
   if(environment.has(token))return environment.get(token);
   throw new Error("unknown");
  };
  const power=()=>{
   let left=primary();
   if(tokens[cursor]==="**"){cursor++;left=merge(left,power(),"**");}
   return left;
  };
  const multiplicative=()=>{
   let left=power();
   while(["*","/","//","%"].includes(tokens[cursor])){
    const operator=tokens[cursor++];
    left=merge(left,power(),operator);
   }
   return left;
  };
  const additive=()=>{
   let left=multiplicative();
   while(tokens[cursor]==="+"||tokens[cursor]==="-"){
    const operator=tokens[cursor++];
    left=merge(left,multiplicative(),operator);
   }
   return left;
  };
  try{
   const result=additive();
   if(cursor!==tokens.length||!Number.isFinite(result.value))return null;
   return result;
  }catch(error){return null;}
 }
 function splitPrintArguments(source){
  const args=[];let start=0,depth=0;
  for(let i=0;i<source.length;i++){
   if(source[i]==="("||source[i]==="["||source[i]==="{")depth++;
   else if(source[i]===")"||source[i]==="]"||source[i]==="}")depth--;
   else if(source[i]===","&&depth===0){args.push(source.slice(start,i).trim());start=i+1;}
  }
  args.push(source.slice(start).trim());
  return args;
 }
 function arithmeticOutputCheck(lessonIndex,code,output){
  const expectedOperator=new Map([[2,"+"],[49,"-"],[50,"*"],[51,"/"],[52,"//"],[53,"%"],[54,"**"]]).get(lessonIndex);
  if(!expectedOperator)return [];
  const source=withoutComments(code);
  const environment=new Map();
  for(const line of source.split(/\r?\n/)){
   const match=line.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.+?)\s*$/);
   if(!match)continue;
   const value=arithmeticValue(match[2],environment);
   if(value)environment.set(match[1],value);
  }
  const printed=[];
  const printPattern=/\bprint\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g;
  for(const match of source.matchAll(printPattern)){
   for(const arg of splitPrintArguments(match[1])){
    const value=arithmeticValue(arg,environment);
    if(value&&value.ops.has(expectedOperator))printed.push(value.value);
   }
  }
  const outputNumbers=[...String(output||"").matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)].map(match=>Number(match[0]));
  const printedCorrectly=printed.some(value=>outputNumbers.some(actual=>Math.abs(actual-value)<=Math.max(1e-9,Math.abs(value)*1e-9)));
  return printedCorrectly?[]:["يجب طباعة ناتج العملية الحسابية الصحيحة، وليس مجرد كتابة رمز العملية."];
 }
 function numericOutputValues(output){
  return [...String(output||"").matchAll(/(?<![\w.])-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)].map(match=>Number(match[0]));
 }
 function hasNumericOutput(output,value){
  return Number.isFinite(value)&&numericOutputValues(output).some(actual=>Math.abs(actual-value)<=Math.max(1e-9,Math.abs(value)*1e-9));
 }
 function literalValue(raw){
  const value=String(raw||"").trim();
  if((value.startsWith('"')&&value.endsWith('"'))||(value.startsWith("'")&&value.endsWith("'"))){
   return value.slice(1,-1).replace(/\\n/g,"\n").replace(/\\t/g,"\t").replace(/\\"/g,'"').replace(/\\'/g,"'");
  }
  if(value==="True")return "True";
  if(value==="False")return "False";
  if(/^-?\d+(?:\.\d+)?$/.test(value))return Number(value);
  return undefined;
 }
 function assignedLiteralOutputCheck(code,output,minimum){
  const source=withoutComments(code);
  const printed=[...source.matchAll(/\bprint\s*\(([^()]*)\)/g)].map(match=>match[1]);
  const assigned=[...source.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|-?\d+(?:\.\d+)?|True|False)\s*$/gm)];
  const required=assigned.filter(match=>printed.some(body=>new RegExp("\\b"+match[1]+"\\b").test(body)));
  if(required.length<minimum)return ["يجب طباعة القيم التي خزّنتها في المتغيرات المطلوبة."];
  const missing=required.filter(match=>{
   const value=literalValue(match[2]);
   if(typeof value==="number")return !hasNumericOutput(output,value);
   return !String(output||"").includes(String(value));
  });
  return missing.length?["المخرجات لا تعرض جميع القيم المخزنة في المتغيرات."]:[];
 }
 function functionReturnOutputCheck(code,output){
  const source=withoutComments(code);
  const match=source.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:\s*\n((?:[ \t]+.*(?:\r?\n|$))+)/m);
  if(!match)return ["يجب استدعاء الدالة وطباعة القيمة التي تعيدها."];
  const [,name,parameters,body]=match;
  const callPattern=new RegExp("\\b"+name+"\\s*\\(([^()]*)\\)","g");
  const call=[...source.matchAll(callPattern)].find(item=>item.index>match.index+match[0].length);
  if(!call)return ["يجب استدعاء الدالة بعد تعريفها."];
  const calls=[...source.matchAll(callPattern)].filter(item=>item.index>match.index+match[0].length);
  if(!calls.length)return ["يجب استدعاء الدالة بعد تعريفها."];
  const globalEnvironment=new Map();
  for(const line of source.split(/\r?\n/)){
   if(/^\s+/.test(line))continue;
   const assignment=line.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.+?)\s*$/);
   if(assignment){
    const value=arithmeticValue(assignment[2],globalEnvironment);
    if(value)globalEnvironment.set(assignment[1],value);
   }
  }
  const params=parameters.split(",").map(item=>item.trim()).filter(Boolean);
  for(const call of calls){
   const args=splitPrintArguments(call[1]);
   const environment=new Map();
   if(params.length!==args.length)return ["استدعاء الدالة يجب أن يمرر قيم الطول والعرض."];
   for(let i=0;i<params.length;i++){
    const value=arithmeticValue(args[i],globalEnvironment);
    if(!value)return ["تعذر التحقق من قيم معاملات الدالة."];
    environment.set(params[i],value);
   }
   for(const line of body.split(/\r?\n/)){
    const assignment=line.match(/^\s+[A-Za-z_]\w*\s*=(?!=)\s*(.+?)\s*$/);
    if(assignment){
     const nameMatch=line.match(/^\s+([A-Za-z_]\w*)\s*=/);
     const value=arithmeticValue(assignment[1],environment);
     if(nameMatch&&value)environment.set(nameMatch[1],value);
    }
   }
   const returnMatch=body.match(/^\s+return\s+(.+?)\s*$/m);
   if(!returnMatch)return ["يجب أن تعيد الدالة ناتج مساحة المستطيل باستخدام return."];
   const returned=arithmeticValue(returnMatch[1],environment);
   if(!returned||!hasNumericOutput(output,returned.value))return ["يجب طباعة نتيجة كل استدعاء للدالة."];
  }
  return [];
 }
 function builtInStatisticsOutputCheck(code,output){
  const match=withoutComments(code).match(/^\s*[A-Za-z_]\w*\s*=\s*\[([^\]]+)\]/m);
  if(!match)return ["أنشئ قائمة أسعار رقمية لحساب الإحصاءات المطلوبة."];
  const values=match[1].split(",").map(item=>Number(item.trim()));
  if(!values.length||values.some(value=>!Number.isFinite(value)))return ["يجب أن تحتوي القائمة على أسعار رقمية."];
  const expected=[Math.max(...values),Math.min(...values),values.reduce((sum,value)=>sum+value,0),values.length,values.reduce((sum,value)=>sum+value,0)/values.length];
  const valuesFound=numericOutputValues(output);
  const matches=expected.slice(0,4).every(value=>hasNumericOutput(output,value))&&valuesFound.some(actual=>Math.abs(actual-expected[4])<=0.01);
  return matches?[]:["المخرجات لا تتضمن max وmin وsum وlen ومتوسط الأسعار بالقيم الصحيحة."];
 }
 function guessingBehaviorCheck(code,output,stdinText){
  const source=withoutComments(code);
  const lines=source.split(/\r?\n/);
  const inputMatch=source.match(/^\s*([A-Za-z_]\w*)\s*=\s*int\s*\(\s*input\s*\(/m);
  if(!inputMatch)return [];
  const guessName=inputMatch[1];
  let secretName=null,secretValue=NaN;
  const branches=new Map();
  let fallbackText="";
  const printText=text=>text.match(/\bprint\s*\(\s*(["'])(.*?)\1/)?.[2]||"";
  for(let i=0;i<lines.length;i++){
   const line=lines[i];
   const match=line.match(/^(\s*)(if|elif)\s+([A-Za-z_]\w*)\s*(==|!=|<=|>=|<|>)\s*([A-Za-z_]\w*)\s*:\s*(.*)$/);
   if(!match)continue;
   const [,indentText,,left,operator,right,inlineBody]=match;
   if(left!==guessName&&right!==guessName)continue;
   const other=left===guessName?right:left;
   const assigned=source.match(new RegExp("^\\s*"+other+"\\s*=\\s*(-?\\d+(?:\\.\\d+)?)\\s*$","m"));
   if(!assigned)continue;
   secretName=other;secretValue=Number(assigned[1]);
   let body=inlineBody||"";
   const indent=indentText.length;
   for(let j=i+1;j<lines.length;j++){
    if(lines[j].trim()&&lines[j].match(/^\s*/)[0].length<=indent)break;
    body+="\n"+lines[j];
   }
   let normalized=operator;
   if(left===secretName&&right===guessName){
    normalized=operator==="<" ? ">" : operator===">" ? "<" : operator==="<=" ? ">=" : operator===">=" ? "<=" : operator;
   }
   const text=printText(body);
   if(text)branches.set(normalized,text);
  }
  if(!Number.isFinite(secretValue))return [];
  const firstComparison=lines.find(line=>new RegExp("^\\s*if\\s+.*\\b"+guessName+"\\b").test(line));
  if(firstComparison){
   const indent=firstComparison.match(/^\s*/)[0].length;
   const elseIndex=lines.findIndex(line=>line.match(/^\s*/)[0].length===indent&&/^else\s*:/.test(line.trim()));
   if(elseIndex>=0){
    let body="";
    for(let j=elseIndex+1;j<lines.length;j++){
     if(lines[j].trim()&&lines[j].match(/^\s*/)[0].length<=indent)break;
     body+="\n"+lines[j];
    }
    fallbackText=printText(body);
   }
  }
  const guesses=String(stdinText||"").split(/\r?\n/).map(value=>value.trim()).filter(value=>value!=="").map(value=>Number(value)).filter(Number.isFinite);
  const missing=[];
  let outputCursor=0;
  for(const guess of guesses){
   let expected="";
   if(guess<secretValue)expected=branches.get("<")||"";
   else if(guess>secretValue)expected=branches.get(">")||fallbackText;
   else expected=branches.get("==")||"";
   if(expected){
    const position=String(output||"").indexOf(expected,outputCursor);
    if(position<0){
     missing.push("تلميحات لعبة التخمين لا تطابق اتجاه التخمينات أو ترتيبها.");
     break;
    }
    outputCursor=position+expected.length;
   }
  }
  return missing;
 }
 function collectionItems(raw){
  const items=splitPrintArguments(raw);
  return items.map(literalValue).filter(value=>value!==undefined);
 }
 function valueAppears(output,value){
  if(typeof value==="number")return hasNumericOutput(output,value);
  return String(output||"").includes(String(value));
 }
 function collectionOutputCheck(code,output,kind,minimumItems){
  const source=withoutComments(code);
  const matcher=kind==="list"?/^\s*[A-Za-z_]\w*\s*=\s*\[([^\]]*)\]/m:kind==="tuple"?/^\s*[A-Za-z_]\w*\s*=\s*\(([^)]*)\)/m:/^\s*[A-Za-z_]\w*\s*=\s*\{([^}]*)\}/m;
  const match=source.match(matcher);
  if(!match)return ["أنشئ مجموعة البيانات المطلوبة قبل معالجتها."];
  const values=collectionItems(match[1]);
  if(values.length<minimumItems)return ["مجموعة البيانات لا تحتوي على عدد العناصر المطلوب."];
  const required=[...values];
  if(kind==="list"){
   const append=[...source.matchAll(/\.append\s*\(([^()]*)\)/g)].map(item=>literalValue(item[1])).filter(value=>value!==undefined);
   if(!append.length)return ["أضف عنصراً جديداً إلى القائمة باستخدام append()."];
   required.push(append[0]);
  }
  const visible=required.filter(value=>valueAppears(output,value)).length;
  const minimumVisible=kind==="tuple"?Math.max(2,minimumItems-1):required.length;
  return visible>=minimumVisible?[]:["المخرجات لا تعرض عناصر كافية من المجموعة بعد تنفيذ المهمة."];
 }
 function stringTransformOutputCheck(code,output){
  const source=withoutComments(code);
  const assignments=new Map();
  for(const match of source.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')\s*$/gm)){
   assignments.set(match[1],literalValue(match[2]));
  }
  const combine=source.match(/^\s*([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)\s*\+\s*(["'])\s*\3\s*\+\s*([A-Za-z_]\w*)\s*$/m);
  if(!combine)return ["ادمج الاسم الأول واسم العائلة في متغير واحد."];
  const full=[assignments.get(combine[2]),assignments.get(combine[4])];
  if(full.some(value=>typeof value!=="string"))return ["تعذر قراءة جزأي الاسم قبل التحقق من التنسيق."];
  const name=full.join(" ");
  const text=String(output||"");
  if(!text.includes(name)||!text.includes(name.toUpperCase())||!text.includes(name.toLowerCase())){
   return ["يجب طباعة الاسم الكامل بصيغته العادية وبالأحرف الكبيرة والصغيرة."];
  }
  return [];
 }
 function setOperationsOutputCheck(code,output){
  const source=withoutComments(code);
  const matches=[...source.matchAll(/^\s*[A-Za-z_]\w*\s*=\s*\{([^}]*)\}/gm)].slice(0,2);
  if(matches.length<2)return ["أنشئ مجموعتين للمقارنة بين المشاركين."];
  const first=collectionItems(matches[0][1]),second=collectionItems(matches[1][1]);
  if(!first.length||!second.length)return ["تأكد من إضافة عناصر إلى المجموعتين."];
  const added=[...source.matchAll(/\.add\s*\(([^()]*)\)/g)].map(match=>literalValue(match[1])).filter(value=>value!==undefined);
  const union=[...new Set([...first,...second,...added])];
  const intersection=first.filter(value=>second.some(item=>item===value));
  const lines=String(output||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const unionLine=lines.findIndex(line=>union.every(value=>valueAppears(line,value)));
  if(unionLine<0)return ["يجب عرض اتحاد المجموعتين بعد إضافة العنصر الجديد."];
  const intersectionLine=lines.findIndex((line,index)=>index>unionLine&&(intersection.length?intersection.every(value=>valueAppears(line,value)):/set\(\)|\{\}/.test(line)));
  if(intersectionLine<0)return ["يجب عرض تقاطع المجموعتين فعلياً."];
  return [];
 }
 function csvOutputCheck(code,output){
  const source=withoutComments(code);
  const rows=[...source.matchAll(/\.writerow\s*\(\s*\[([^\]]*)\]\s*\)/g)].map(match=>collectionItems(match[1]));
  if(rows.length<3)return ["يجب كتابة صف العناوين وبيانات طالبين في ملف CSV."];
  const required=rows.flat();
  return required.every(value=>valueAppears(output,value))?[]:["يجب قراءة صف العناوين وبيانات الطلاب وطباعتها من ملف CSV."];
 }
 function numericListAssignment(source){
  const match=source.match(/^\s*[A-Za-z_]\w*\s*=\s*\[([^\]]+)\]/m);
  if(!match)return null;
  const values=match[1].split(",").map(item=>Number(item.trim()));
  return values.length&&values.every(Number.isFinite)?values:null;
 }
 function listComprehensionSquaresCheck(code,output){
  const values=numericListAssignment(withoutComments(code));
  if(!values)return ["أنشئ قائمة أرقام لاشتقاق قائمة المربعات."];
  const squares=values.map(value=>value**2);
  return squares.every(value=>hasNumericOutput(output,value))?[]:["يجب أن تعرض قائمة المربعات ناتج تربيع عناصر القائمة الأصلية."];
 }
 function lambdaExpression(source,name){
  if(name==="lambda"){
   const match=source.match(/\blambda\s+([A-Za-z_]\w*)\s*:\s*([^,\n)]+)/);
   return match?{parameter:match[1],expression:match[2].trim()}:null;
  }
  const escaped=name.replace(/[.*+?^{}()|[\]\\]/g,"\\$&");
  const match=source.match(new RegExp("^\\s*"+escaped+"\\s*=\\s*lambda\\s+([A-Za-z_]\\w*)\\s*:\\s*(.+?)\\s*$","m"));
  return match?{parameter:match[1],expression:match[2].trim()}:null;
 }
 function mapFilterOutputCheck(code,output){
  const source=withoutComments(code);
  const values=numericListAssignment(source);
  if(!values)return ["أنشئ قائمة أرقام لاستخدام map وfilter."];
  const mapCall=source.match(/\bmap\s*\(\s*([A-Za-z_]\w*|lambda)\s*(?:,\s*([A-Za-z_]\w*))?/);
  if(!mapCall)return ["استخدم map على القائمة الأصلية."];
  const mapLambda=mapCall[1]==="lambda"?lambdaExpression(source.slice(mapCall.index),"lambda"):lambdaExpression(source,mapCall[1]);
  if(!mapLambda)return ["تعذر تحديد العملية التي تنفذها map."];
  const doubled=values.map(value=>arithmeticValue(mapLambda.expression,new Map([[mapLambda.parameter,{value,ops:new Set()}]]))?.value);
  if(doubled.some(value=>!Number.isFinite(value))||!doubled.every(value=>hasNumericOutput(output,value))){
   return ["يجب أن تعرض map نتيجة تطبيق الدالة على كل عنصر من القائمة."];
  }
  const filterCall=source.match(/\bfilter\s*\(\s*(lambda|[A-Za-z_]\w*)/);
  if(!filterCall)return ["استخدم filter لاختيار العناصر التي تحقق الشرط."];
  const filterLambda=filterCall[1]==="lambda"?lambdaExpression(source.slice(filterCall.index),"lambda"):lambdaExpression(source,filterCall[1]);
  if(!filterLambda)return ["تعذر تحديد شرط filter."];
  const comparison=filterLambda.expression.match(/^([A-Za-z_]\w*|-?\d+(?:\.\d+)?)\s*(>=|<=|==|!=|>|<)\s*([A-Za-z_]\w*|-?\d+(?:\.\d+)?)$/);
  if(!comparison)return ["استخدم شرط مقارنة واضحاً داخل filter."];
  const selected=values.filter(value=>{
   const left=comparison[1]===filterLambda.parameter?value:Number(comparison[1]);
   const right=comparison[3]===filterLambda.parameter?value:Number(comparison[3]);
   if(!Number.isFinite(left)||!Number.isFinite(right))return false;
   return comparison[2]===">="?left>=right:comparison[2]==="<="?left<=right:comparison[2]===">"?left>right:comparison[2]==="<"?left<right:comparison[2]==="=="?left===right:left!==right;
  });
  if(!selected.every(value=>hasNumericOutput(output,value)))return ["يجب أن تعرض filter العناصر التي تحقق شرط الاختيار."];
  return [];
 }
 function dictionaryComprehensionOutputCheck(code,output){
  const source=withoutComments(code);
  const dictionary=source.match(/^\s*([A-Za-z_]\w*)\s*=\s*\{([^{}]+)\}/m);
  const comprehension=source.match(/^\s*([A-Za-z_]\w*)\s*=\s*\{\s*([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s+for\s+([A-Za-z_]\w*)\s*,\s*([A-Za-z_]\w*)\s+in\s+([A-Za-z_]\w*)\.items\s*\(\s*\)\s+if\s+([A-Za-z_]\w*)\s*(>=|<=|>|<|==|!=)\s*(-?\d+(?:\.\d+)?)\s*\}/m);
  if(!dictionary||!comprehension)return ["أنشئ قاموساً جديداً باستخدام Dictionary Comprehension."];
  const [,sourceName,rawEntries]=dictionary;
  const [,resultName,keyName,valueName,loopKey,loopValue,iterable,conditionName,operator,thresholdText]=comprehension;
  if(iterable!==sourceName||keyName!==loopKey||valueName!==loopValue||conditionName!==valueName)return ["تأكد من تطبيق شرط التصفية على قيمة كل عنصر في القاموس."];
  const entries=[...rawEntries.matchAll(/(["'])(.*?)\1\s*:\s*(-?\d+(?:\.\d+)?)/g)].map(match=>({key:match[2],value:Number(match[3])}));
  if(!entries.length)return ["القاموس الأصلي يجب أن يحتوي منتجات وأسعاراً رقمية."];
  const threshold=Number(thresholdText);
  const passes=value=>operator===">="?value>=threshold:operator==="<="?value<=threshold:operator===">"?value>threshold:operator==="<"?value<threshold:operator==="=="?value===threshold:value!==threshold;
  const selected=entries.filter(item=>passes(item.value));
  const excluded=entries.filter(item=>!passes(item.value));
  const printed=[...source.matchAll(/\bprint\s*\(([^()]*)\)/g)].some(match=>new RegExp("\\b"+resultName+"\\b").test(match[1]));
  if(!printed)return ["يجب طباعة القاموس الناتج بعد التصفية."];
  const lines=String(output||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  const resultLine=lines.find(line=>selected.every(item=>line.includes(item.key)&&hasNumericOutput(line,item.value))&&excluded.every(item=>!line.includes(item.key)));
  if(!resultLine)return ["المخرجات لا تعرض المنتجات التي تحقق شرط السعر وحدها."];
  return [];
 }
 function fileContentOutputCheck(code,output){
  const source=withoutComments(code);
  const written=[...source.matchAll(/\.write\s*\(\s*(["'])((?:\\.|[^\\])*?)\1/g)].map(match=>literalValue(match[1]+match[2]+match[1])).filter(value=>typeof value==="string"&&value.trim());
  const listMatch=source.match(/^\s*[A-Za-z_]\w*\s*=\s*\[([^\]]+)\]/m);
  const listValues=listMatch?collectionItems(listMatch[1]).filter(value=>typeof value==="string"):[];
  const required=[...new Set([...written,...listValues])];
  if(!required.length)return ["اكتب محتوى واضحاً إلى الملف قبل قراءته."];
  return required.every(value=>String(output||"").includes(value.trim()))?[]:["المحتوى المقروء من الملف لا يطابق النصوص التي كتبتها."];
 }
 function jsonContentOutputCheck(code,output,lessonIndex){
  const source=withoutComments(code);
  if(lessonIndex===18){
   const name=source.match(/^\s*student\s*=\s*\{[\s\S]*?["']name["']\s*:\s*(["'])(.*?)\1/m)?.[2];
   const grade=source.match(/^\s*student\s*=\s*\{[\s\S]*?["']grade["']\s*:\s*(-?\d+(?:\.\d+)?)/m)?.[1];
   if(!name||!String(output||"").includes(name)||!grade||!hasNumericOutput(output,Number(grade)))return ["يجب أن تحفظ بيانات الطالب في JSON ثم تقرأ الاسم والدرجة من الملف."];
   return [];
  }
  const response=source.match(/^\s*response_text\s*=\s*(["'])((?:\\.|[^\\])*?)\1\s*$/m);
  if(!response)return ["أنشئ نص JSON يمثل استجابة المستخدم والنقاط."];
  let data;
  try{data=JSON.parse(literalValue(response[1]+response[2]+response[1]));}catch(error){return ["نص JSON غير صالح للتحليل."];}
  const name=data?.user?.name,active=data?.user?.active,points=data?.points;
  if(name===undefined||active===undefined||points===undefined)return ["يجب أن يحتوي JSON على الاسم وحالة الحساب والنقاط."];
  if(!String(output||"").includes(String(name))||!String(output||"").includes(active===true?"True":"False")||!hasNumericOutput(output,Number(points))){
   return ["يجب طباعة الاسم وحالة الحساب وعدد النقاط من بيانات JSON المقروءة."];
  }
  return [];
 }
 function sqlRowsOutputCheck(code,output){
  const source=withoutComments(code);
  const inserted=[...source.matchAll(/(?:execute)\s*\(\s*["'][^"']*INSERT\s+INTO[^"']*["']\s*,\s*\([^)]*?["']([^"']+)["']/gi)].map(match=>match[1]);
  const bookNames=[...source.matchAll(/\bBook\s*\(\s*(["'])(.*?)\1/g)].map(match=>match[2]);
  const required=[...new Set([...inserted,...bookNames])];
  if(!required.length)return ["أضف سجلات فعلية إلى جدول قاعدة البيانات."];
  const missing=required.filter(value=>!String(output||"").includes(value));
  return missing.length?["نتائج SELECT لا تعرض جميع السجلات التي أُضيفت إلى قاعدة البيانات."]:[];
 }
 function argsKwargsOutputCheck(code,output){
  const source=withoutComments(code);
  const definition=source.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(([^)]*\*[A-Za-z_]\w*[^)]*\*\*[A-Za-z_]\w*[^)]*)\)\s*:/m);
  if(!definition)return ["أنشئ دالة تستقبل *args و**kwargs."];
  const defaultValue=definition[2].match(/[A-Za-z_]\w*\s*=\s*(["'])(.*?)\1/)?.[2];
  const callPattern=new RegExp("\\b"+definition[1]+"\\s*\\(([^()]*)\\)","g");
  const calls=[...source.matchAll(callPattern)].filter(match=>match.index>definition.index+definition[0].length);
  const callValues=calls.flatMap(match=>[...match[1].matchAll(/(["'])(.*?)\1/g)].map(item=>item[2]));
  const required=[...new Set([...(defaultValue?[defaultValue]:[]),...callValues])];
  return required.length&&required.every(value=>String(output||"").includes(value))?[]:["المخرجات لا تعرض الاسم الافتراضي والمهارات والمعلومات الإضافية."];
 }
 function closureOutputCheck(code,output){
  const source=withoutComments(code);
  const header=source.match(/^\s*def\s+([A-Za-z_]\w*)\s*\(([A-Za-z_]\w*)\)\s*:\s*$/m);
  if(!header)return ["أنشئ دالة خارجية تعيد دالة داخلية."];
  const bodyLines=[];
  for(const line of source.slice(header.index+header[0].length).split(/\r?\n/)){
   if(line.trim()&&!/^\s/.test(line))break;
   bodyLines.push(line);
  }
  const body=bodyLines.join("\n");
  const inner=body.match(/^\s+def\s+([A-Za-z_]\w*)\s*\(([A-Za-z_]\w*)\)\s*:/m);
  if(!inner)return ["يجب تعريف دالة داخلية داخل الدالة الخارجية."];
  const calls=[...source.matchAll(new RegExp("^\\s*([A-Za-z_]\\w*)\\s*=\\s*"+header[1]+"\\s*\\(\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\)","gm"))];
  if(calls.length<2)return ["أنشئ دالتين مغلقتين بمعاملين مختلفين."];
  for(const call of calls){
   const variable=call[1],factor=Number(call[2]);
   const invoke=new RegExp("\\b"+variable+"\\s*\\(\\s*(-?\\d+(?:\\.\\d+)?)\\s*\\)","g");
   const argument=[...source.matchAll(invoke)].find(match=>match.index>call.index+call[0].length);
   if(!argument||!hasNumericOutput(output,factor*Number(argument[1])))return ["يجب طباعة ناتج كل دالة داخلية مع معاملها المحفوظ."];
  }
  return [];
 }
 function decoratorOutputCheck(code,output){
  const source=withoutComments(code);
  const messages=[...source.matchAll(/\bprint\s*\(\s*(["'])(.*?)\1/g)].map(match=>match[2]);
  if(messages.length<2)return ["يجب طباعة رسالة قبل التنفيذ ورسالة بعده داخل المزخرف."];
  const text=String(output||"");
  const before=text.indexOf(messages[0]),after=text.lastIndexOf(messages[1]);
  const greeting=text.indexOf("مرحباً");
  if(before<0||after<0||greeting<0||before>=greeting||greeting>=after)return ["ترتيب رسائل المزخرف يجب أن يكون قبل الدالة ثم التحية ثم بعد الدالة."];
  return [];
 }
 function compositionOutputCheck(code,output){
  const source=withoutComments(code);
  const returned=source.match(/return\s+(["'])(.*?)\1/);
  if(!returned||!String(output||"").includes(returned[2]))return ["يجب أن تطبع السيارة نتيجة تشغيل المحرك من الكائن المكوّن داخلها."];
  return [];
 }
 function securityOutputCheck(code,output){
  const source=withoutComments(code);
  const errorText=source.match(/raise\s+ValueError\s*\(\s*(["'])(.*?)\1/)?.[2];
  const positiveCall=source.match(/\bvalidate_price\s*\(\s*(\d+(?:\.\d+)?)\s*\)/);
  if(!errorText||!positiveCall||!hasNumericOutput(output,Number(positiveCall[1]))||!String(output||"").includes(errorText)){
   return ["يجب إظهار السعر الصحيح ومعالجة ValueError للسعر غير المقبول."];
  }
  return [];
 }
 function conversionOutputCheck(code,output){
  const source=withoutComments(code);
  const environment=new Map();
  for(const match of source.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*(["'])(-?\d+(?:\.\d+)?)\2\s*$/gm)){
   environment.set(match[1],{value:Number(match[3]),ops:new Set()});
  }
  for(const line of source.split(/\r?\n/)){
   let match=line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(int|float)\s*\(\s*([A-Za-z_]\w*)\s*\)\s*$/);
   if(match&&environment.has(match[3]))environment.set(match[1],{value:match[2]==="int"?Math.trunc(environment.get(match[3]).value):environment.get(match[3]).value,ops:new Set()});
   else{
    match=line.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.+?)\s*$/);
    if(match){
     const value=arithmeticValue(match[2],environment);
     if(value)environment.set(match[1],value);
    }
   }
  }
  const printed=[];
  const printPattern=/\bprint\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g;
  for(const match of source.matchAll(printPattern)){
   for(const argument of splitPrintArguments(match[1])){
    const value=arithmeticValue(argument,environment);
    if(value)printed.push(value.value);
   }
  }
  return printed.length>=3&&printed.every(value=>hasNumericOutput(output,value))?[]:["يجب طباعة القيم بعد تحويل النصوص إلى int وfloat وتنفيذ العمليات عليها."];
 }
 function dunderOutputCheck(code,output){
  const source=withoutComments(code);
  const products=[...source.matchAll(/\bProductBasket\s*\(\s*\[([^\]]*)\]\s*\)/g)].flatMap(match=>collectionItems(match[1]));
  if(products.length<3)return ["أضف ثلاثة منتجات على الأقل إلى سلة المنتجات."];
  if(!products.every(value=>String(output||"").includes(String(value)))||!hasNumericOutput(output,products.length)){
   return ["يجب أن تعرض __str__ أسماء المنتجات وأن يعرض __len__ عددها الصحيح."];
  }
  return [];
 }
 function loopControlOutputCheck(code,output){
  const source=withoutComments(code);
  const loop=source.match(/^\s*for\s+([A-Za-z_]\w*)\s+in\s+range\s*\(\s*(\d+)\s*,\s*(\d+)\s*\)\s*:/m);
  if(!loop)return ["استخدم range لطباعة الأرقام المطلوبة."];
  const variable=loop[1],start=Number(loop[2]),stop=Number(loop[3]);
  const skip=source.match(new RegExp("if\\s+"+variable+"\\s*==\\s*(\\d+)\\s*:\\s*\\n\\s+continue"));
  const stopAt=source.match(new RegExp("if\\s+"+variable+"\\s*==\\s*(\\d+)\\s*:\\s*\\n\\s+break"));
  if(!skip||!stopAt)return ["يجب تجاوز الرقم المحدد باستخدام continue والتوقف باستخدام break."];
  const expected=[];
  for(let value=start;value<stop&&value<Number(stopAt[1]);value++)if(value!==Number(skip[1]))expected.push(value);
  const numericLines=String(output||"").split(/\r?\n/).map(line=>line.trim()).filter(line=>/^-?\d+(?:\.\d+)?$/.test(line)).map(Number);
  return expected.length===numericLines.length&&expected.every((value,index)=>numericLines[index]===value)?[]:["الأرقام المطبوعة لا تطابق أثر continue وbreak في الحلقة."];
 }
 function advancedConditionOutputCheck(code,output,stdinText){
  const source=withoutComments(code);
  const inputMatch=source.match(/^\s*([A-Za-z_]\w*)\s*=\s*int\s*\(\s*input\s*\(/m);
  if(!inputMatch)return ["استقبل الدرجة من المستخدم باستخدام input() وحوّلها إلى عدد صحيح باستخدام int()."];
  const scoreName=inputMatch[1];
  const inputValue=String(stdinText||"").split(/\r?\n/)[0]?.trim();
  const score=Number(inputValue);
  if(!Number.isFinite(score))return ["أدخل درجة رقمية حتى يمكن التحقق من التصنيف."];
  const lines=source.split(/\r?\n/);
  const outerIndex=lines.findIndex(line=>new RegExp("^\\s*if\\s+"+scoreName+"\\s*>=\\s*0\\s*:").test(line));
  if(outerIndex<0)return ["أضف الشرط الخارجي للتحقق من أن الدرجة 0 أو أكثر."];
  const outerIndent=lines[outerIndex].match(/^\s*/)[0].length;
  const innerIndex=lines.findIndex((line,index)=>index>outerIndex&&line.trim()&&line.match(/^\s*/)[0].length>outerIndent&&new RegExp("^\\s*if\\s+"+scoreName+"\\s*<=\\s*100\\s*:").test(line));
  if(innerIndex<0)return ["ضع شرطاً متداخلاً داخل الشرط الأول للتحقق من أن الدرجة 100 أو أقل."];
  const innerIndent=lines[innerIndex].match(/^\s*/)[0].length;
  if(score<0||score>100){
   if(!String(output||"").includes("الدرجة غير صحيحة"))return ["عند إدخال درجة خارج النطاق 0 إلى 100 يجب إظهار أنها غير صحيحة."];
  }else{
   if(!String(output||"").includes("الدرجة صحيحة"))return ["عند إدخال درجة بين 0 و100 يجب إظهار أن الدرجة صحيحة."];
   const branchIndexes=[];
   for(let i=innerIndex+1;i<lines.length;i++){
    const line=lines[i],trimmed=line.trim();
    if(!trimmed)continue;
    const indent=line.match(/^\s*/)[0].length;
    if(indent<=innerIndent)break;
    const branch=trimmed.match(/^(if|elif)\s+([A-Za-z_]\w*)\s*>=\s*(90|80|70|60)\s*:/);
    if(branch&&branch[2]===scoreName)branchIndexes.push({index:i,indent,threshold:Number(branch[3])});
   }
   const thresholds=new Set(branchIndexes.map(item=>item.threshold));
   if([90,80,70,60].some(value=>!thresholds.has(value)))return ["أكمل فئات التصنيف الأربع: 90 و80 و70 و60 باستخدام if وelif."];
   const selected=branchIndexes.find(item=>score>=item.threshold);
   let selectedLabel="";
   if(selected){
    for(let j=selected.index+1;j<lines.length;j++){
     if(lines[j].trim()&&lines[j].match(/^\s*/)[0].length<=selected.indent)break;
     const assignment=lines[j].match(/^\s+([A-Za-z_]\w*)\s*=\s*(["'])(.*?)\2/);
     if(assignment){selectedLabel=assignment[3];break;}
    }
   }else{
    const last=branchIndexes[branchIndexes.length-1];
    const elseIndex=lines.findIndex((line,index)=>index>last.index&&line.trim()==="else:"&&line.match(/^\s*/)[0].length===last.indent);
    if(elseIndex>=0){
     for(let j=elseIndex+1;j<lines.length;j++){
      if(lines[j].trim()&&lines[j].match(/^\s*/)[0].length<=last.indent)break;
      const assignment=lines[j].match(/^\s+([A-Za-z_]\w*)\s*=\s*(["'])(.*?)\2/);
      if(assignment){selectedLabel=assignment[3];break;}
     }
    }
   }
   if(!selectedLabel||!String(output||"").includes(selectedLabel))return ["التقدير المطبوع لا يطابق فئة الدرجة التي أدخلتها."];
  }
  const ternary=source.match(/^\s*([A-Za-z_]\w*)\s*=\s*(["'])(.*?)\2\s+if\s+([A-Za-z_]\w*)\s*>=\s*60\s+and\s+([A-Za-z_]\w*)\s*<=\s*100\s+else\s*(["'])(.*?)\6\s*$/m);
  if(!ternary||ternary[4]!==scoreName||ternary[5]!==scoreName)return ["استخدم التعبير المختصر للتحقق من النجاح: الدرجة 60 أو أكثر و100 أو أقل."];
  const expected=score>=60&&score<=100?ternary[3]:ternary[7];
  if(!String(output||"").includes(expected))return ["حالة الطالب المطبوعة لا تطابق الدرجة المدخلة."];
  return [];
 }
 function taskManagerOutputCheck(code,output,stdinText){
  const source=withoutComments(code);
  const inputs=String(stdinText||"").split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
  const choiceIndex=inputs.findIndex(value=>value==="1");
  if(choiceIndex>=0&&inputs[choiceIndex+1]&&!String(output||"").includes(inputs[choiceIndex+1])){
   return ["يجب أن تظهر المهمة التي أضافها المستخدم عند عرض قائمة المهام."];
  }
  if(inputs.includes("5")&&!/(تم الحفظ|saved)/i.test(String(output||"")))return ["يجب حفظ ملف المهام قبل الخروج."];
  if(inputs.some(value=>value.toLowerCase()==="abc")&&!/(رقماً صحيحاً|رقم صحيح|invalid)/i.test(String(output||"")))return ["يجب معالجة إدخال رقم مهمة غير صحيح برسالة واضحة."];
  return [];
 }
 function moduleOutputCheck(output){
  const text=String(output||"");
  const root=text.match(/الجذر التربيعي\s*:\s*(-?\d+(?:\.\d+)?)/);
  const random=text.match(/رقم السحب\s*:\s*(\d+)/);
  const date=text.match(/تاريخ اليوم\s*:\s*(\d{4}-\d{2}-\d{2})/);
  if(!root||Number(root[1])!==9||!random||Number(random[1])<1||Number(random[1])>10||!date||!text.includes("monthly.txt")){
   return ["يجب أن تعرض نتائج math وrandom وdate واسم الملف من os.path.basename."];
  }
  return [];
 }
 function constructorOutputCheck(code,output,className){
  const source=withoutComments(code);
  const escaped=className.replace(/[.*+?^{}()|[\]\\]/g,"\\$&");
  const pattern=new RegExp("\\b"+escaped+"\\s*\\(([^()]*)\\)","g");
  const calls=[...source.matchAll(pattern)];
  if(!calls.length)return ["أنشئ كائناً من الفئة المطلوبة."];
  const values=calls.flatMap(call=>splitPrintArguments(call[1])).map(literalValue).filter(value=>value!==undefined);
  return values.length&&values.every(value=>valueAppears(output,value))?[]:["المخرجات لا تعرض خصائص الكائن الذي أنشأته."];
 }
 function storeOutputCheck(code,output){
  const source=withoutComments(code);
  const products=[...source.matchAll(/\badd_product\s*\(\s*(["'])(.*?)\1\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g)].map(match=>({name:match[2],price:Number(match[3])}));
  if(products.length<3)return ["أضف ثلاثة منتجات إلى قاموس المخزون."];
  const count=products.length,total=products.reduce((sum,item)=>sum+item.price,0);
  if(!products.every(item=>String(output||"").includes(item.name)&&hasNumericOutput(output,item.price))||!hasNumericOutput(output,count)||!hasNumericOutput(output,total)){
   return ["عدد المنتجات أو مجموع أسعار المخزون لا يطابق المنتجات المضافة."];
  }
  return [];
 }
 function dictionaryTaskOutputCheck(code,output,lessonIndex){
  const source=withoutComments(code);
  const text=String(output||"");
  if(lessonIndex===13){
   const employee=source.match(/employee\s*=\s*\{([\s\S]*?)\}/);
   if(!employee)return ["أنشئ قاموس الموظف بالاسم والعمر والوظيفة."];
   const name=employee[1].match(/["']name["']\s*:\s*(["'])(.*?)\1/)?.[2];
   const job=employee[1].match(/["']job["']\s*:\s*(["'])(.*?)\1/)?.[2];
   const age=source.match(/employee\s*\[\s*["']age["']\s*\]\s*=\s*(\d+)/)?.[1];
   const salary=source.match(/employee\s*\[\s*["']salary["']\s*\]\s*=\s*(\d+)/)?.[1];
   if(!name||!job||!age||!salary||!text.includes(name)||!text.includes(job)||!hasNumericOutput(text,Number(age))||!hasNumericOutput(text,Number(salary))||!text.includes("True")){
    return ["المخرجات لا تعرض بيانات الموظف بعد تحديث العمر وإضافة الراتب."];
   }
  }
  if(lessonIndex===14){
   const inventory=source.match(/inventory\s*=\s*\{([^{}]+)\}/);
   if(!inventory)return ["أنشئ قاموس المخزون الأولي."];
   const entries=[...inventory[1].matchAll(/["']([^"']+)["']\s*:\s*(\d+)/g)].map(match=>({name:match[1],count:Number(match[2])}));
   const added=source.match(/inventory\s*\[\s*["']bags["']\s*\]\s*=\s*(\d+)/)?.[1];
   const changed=entries.find(item=>item.name==="pens");
   if(!entries.length||!entries.every(item=>text.includes(item.name)&&hasNumericOutput(text,item.count))||!added||!hasNumericOutput(text,Number(added))||!changed||!hasNumericOutput(text,changed.count+3)){
    return ["يجب عرض مفاتيح المخزون وكمياته بعد التعديل وإضافة المنتج الجديد."];
   }
  }
  if(lessonIndex===15){
   const students=source.match(/students\s*=\s*\{([\s\S]*?)\n\}/);
   if(!students)return ["أنشئ قاموساً متداخلاً لطالبين."];
   const names=[...students[1].matchAll(/["']name["']\s*:\s*(["'])(.*?)\1/g)].map(match=>match[2]);
   const grades=[...students[1].matchAll(/["']grade["']\s*:\s*(\d+)/g)].map(match=>Number(match[1]));
   const updated=source.match(/students\s*\[\s*["'][^"']+["']\s*\]\s*\[\s*["']grade["']\s*\]\s*=\s*(\d+)/)?.[1];
   if(names.length<2||grades.length<2||!names.every(name=>text.includes(name))||!grades.every(grade=>hasNumericOutput(text,grade))||!updated||!hasNumericOutput(text,Number(updated))){
    return ["يجب طباعة أسماء الطالبين ودرجاتهما ثم الدرجة بعد التعديل."];
   }
  }
  return [];
 }
 function quizOutputCheck(code,output,stdinText){
  const source=withoutComments(code);
  const comparisons=[...source.matchAll(/if\s+([A-Za-z_]\w*)\s*==\s*(["'])(.*?)\2\s*:/g)];
  const reversed=[...source.matchAll(/if\s*(["'])(.*?)\1\s*==\s*([A-Za-z_]\w*)\s*:/g)].map(match=>({answer:match[2]}));
  const expectedAnswers=[...comparisons.map(match=>match[3]),...reversed.map(match=>match.answer)];
  if(expectedAnswers.length<3)return ["يجب أن تحتوي اللعبة على ثلاثة إجابات صحيحة قابلة للتحقق."];
  const inputs=String(stdinText||"").split(/\r?\n/);
  const expectedScore=expectedAnswers.slice(0,3).filter((answer,index)=>inputs[index]===answer).length;
  const actual=String(output||"").match(/نتيجتك\s*:\s*(\d+)\s*من\s*3/);
  if(!actual||Number(actual[1])!==expectedScore)return ["النتيجة النهائية لا تطابق عدد الإجابات الصحيحة التي أدخلها الطالب."];
  return [];
 }
 function divisionErrorOutputCheck(output,stdinText){
  const inputs=String(stdinText||"").split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
  if(inputs.length<2)return [];
  const first=Number(inputs[0]),second=Number(inputs[1]),text=String(output||"");
  if(!Number.isFinite(first)||!Number.isFinite(second)){
   if(!/(أرقاماً وليس حروفاً|ValueError|أدخل أرقام)/i.test(text))return ["يجب معالجة إدخال النص بدلاً من الرقم باستخدام ValueError."];
  }else if(second===0){
   if(!/(لا يمكن القسمة على صفر|ZeroDivisionError|القسمة على صفر)/i.test(text))return ["يجب معالجة القسمة على صفر برسالة واضحة."];
  }else if(!hasNumericOutput(text,first/second)){
   return ["ناتج القسمة لا يطابق العددين اللذين أدخلهما المستخدم."];
  }
  return [];
 }
 function priceValidationOutputCheck(code,output){
  const source=withoutComments(code);
  const errorText=source.match(/raise\s+ValueError\s*\(\s*(["'])(.*?)\1/)?.[2];
  const call=source.match(/\bvalidate_price\s*\(\s*(-?\d+(?:\.\d+)?)\s*\)/);
  const finalText=source.match(/finally\s*:\s*\n\s*print\s*\(\s*(["'])(.*?)\1/)?.[2];
  if(!errorText||!call||!finalText)return ["يجب التحقق من السعر باستخدام raise ValueError وfinally."];
  const price=Number(call[1]),text=String(output||"");
  if(!text.includes(finalText))return ["يجب تنفيذ finally سواء كان السعر صحيحاً أم غير صحيح."];
  if(price<0){
   if(!text.includes(errorText))return ["يجب رفض السعر السالب برسالة ValueError."];
  }else if(!hasNumericOutput(text,price)){
   return ["يجب اعتماد السعر غير السالب وإظهار قيمته."];
  }
  return [];
 }
 function polymorphismOutputCheck(code,output){
  const source=withoutComments(code),text=String(output||"");
  const balance=source.match(/account\s*\.\s*balance\s*=\s*(-?\d+(?:\.\d+)?)/);
  const cash=source.match(/class\s+CashPayment[\s\S]*?return\s+(["'])(.*?)\1/);
  const card=source.match(/class\s+CardPayment[\s\S]*?return\s+(["'])(.*?)\1/);
  if(!source.includes("__balance")||!source.includes("@property")||!source.includes("@balance.setter")||!balance||!cash||!card){
   return ["يجب تطبيق التغليف باستخدام property وتعدد الأشكال في طريقتي الدفع."];
  }
  if(!hasNumericOutput(text,Number(balance[1]))||!text.includes(cash[2])||!text.includes(card[2])){
   return ["يجب عرض الرصيد المحدّث ونتيجة الدفع النقدي ونتيجة الدفع بالبطاقة."];
  }
  return [];
 }
 function interactiveBehaviorCheck(lessonIndex,code,output,stdinText){
  const missing=[];
  const inputs=String(stdinText||"").split(/\r?\n/);
  const cleanSource=withoutComments(code);
  const inputAssignments=[...cleanSource.matchAll(/^\s*([A-Za-z_]\w*)\s*=\s*(?:int|float)\s*\(\s*input\s*\(/gm)].map(match=>({
   name:match[1],
   inputIndex:[...cleanSource.slice(0,match.index).matchAll(/\binput\s*\(/g)].length
  }));
  const numericInput=position=>Number(inputs[position]);
  if(lessonIndex===40)missing.push(...dictionaryComprehensionOutputCheck(code,output));
  if(lessonIndex===27)missing.push(...argsKwargsOutputCheck(code,output));
  if(lessonIndex===28)missing.push(...closureOutputCheck(code,output));
  if(lessonIndex===30)missing.push(...decoratorOutputCheck(code,output));
  if(lessonIndex===31)missing.push(...compositionOutputCheck(code,output));
  if(lessonIndex===36)missing.push(...securityOutputCheck(code,output));
  if(lessonIndex===57)missing.push(...conversionOutputCheck(code,output));
  if(lessonIndex===20)missing.push(...priceValidationOutputCheck(code,output));
  if(lessonIndex===13||lessonIndex===14||lessonIndex===15)missing.push(...dictionaryTaskOutputCheck(code,output,lessonIndex));
  if(lessonIndex===11)missing.push(...quizOutputCheck(code,output,stdinText));
  if(lessonIndex===19)missing.push(...divisionErrorOutputCheck(output,stdinText));
  if(lessonIndex===21)missing.push(...moduleOutputCheck(output));
  if(lessonIndex===22)missing.push(...constructorOutputCheck(code,output,"Book"));
  if(lessonIndex===23)missing.push(...constructorOutputCheck(code,output,"Student"));
  if(lessonIndex===24)missing.push(...storeOutputCheck(code,output));
  if(lessonIndex===42)missing.push(...polymorphismOutputCheck(code,output));
  if(lessonIndex===43)missing.push(...dunderOutputCheck(code,output));
  if(lessonIndex===44)missing.push(...assignedLiteralOutputCheck(code,output,2));
  if(lessonIndex===45)missing.push(...loopControlOutputCheck(code,output));
  if(lessonIndex===46)missing.push(...advancedConditionOutputCheck(code,output,stdinText));
  if(lessonIndex===48)missing.push(...taskManagerOutputCheck(code,output,stdinText));
  if(lessonIndex===16||lessonIndex===17)missing.push(...fileContentOutputCheck(code,output));
  if(lessonIndex===18||lessonIndex===34)missing.push(...jsonContentOutputCheck(code,output,lessonIndex));
  if(lessonIndex===32||lessonIndex===33||lessonIndex===37)missing.push(...sqlRowsOutputCheck(code,output));
  if(lessonIndex===25)missing.push(...listComprehensionSquaresCheck(code,output));
  if(lessonIndex===26)missing.push(...mapFilterOutputCheck(code,output));
  if(lessonIndex===8)missing.push(...collectionOutputCheck(code,output,"list",5));
  if(lessonIndex===10)missing.push(...stringTransformOutputCheck(code,output));
  if(lessonIndex===35){
   if(!/\bOK\b/.test(String(output||""))||!/Ran\s+\d+\s+tests/.test(String(output||""))){
    missing.push("يجب تشغيل اختبارات unittest فعلياً والحصول على نتيجة OK.");
   }
  }
  if(lessonIndex===38)missing.push(...collectionOutputCheck(code,output,"tuple",3));
  if(lessonIndex===39)missing.push(...setOperationsOutputCheck(code,output));
  if(lessonIndex===41)missing.push(...csvOutputCheck(code,output));
  if(lessonIndex===1)missing.push(...assignedLiteralOutputCheck(code,output,2));
  if(lessonIndex===9)missing.push(...functionReturnOutputCheck(code,output));
  if(lessonIndex===12)missing.push(...builtInStatisticsOutputCheck(code,output));
  if(lessonIndex===5&&((String(output||"").match(/\bTrue\b|\bFalse\b/g)||[]).length<3)){
   missing.push("يجب طباعة ثلاث نتائج منطقية فعلية لعوامل المقارنة.");
  }
  if(lessonIndex===55)missing.push(...assignedLiteralOutputCheck(code,output,4));
  if(lessonIndex===56){
   const types=[...String(output||"").matchAll(/<class\s+['"]([A-Za-z_]+)['"]>/g)].map(match=>match[1]);
   if(new Set(types).size<3)missing.push("يجب أن تعرض type() ثلاثة أنواع بيانات مختلفة فعلياً.");
  }
  if(lessonIndex===58&&((String(output||"").match(/\bTrue\b|\bFalse\b/g)||[]).length<3)){
   missing.push("يجب طباعة نتائج and وor وnot كقيم منطقية فعلية.");
  }
  if(lessonIndex===7||lessonIndex===59)missing.push(...guessingBehaviorCheck(code,output,stdinText));
  if(lessonIndex===3){
   const ageVariable=inputAssignments.map(match=>match.name).find(name=>new RegExp("\\b"+name+"\\s*\\+\\s*5\\b|\\b5\\s*\\+\\s*"+name+"\\b").test(cleanSource));
   const ageIndex=inputAssignments.find(match=>match.name===ageVariable)?.inputIndex ?? -1;
   if(ageVariable&&Number.isFinite(numericInput(ageIndex))&&!hasNumericOutput(output,numericInput(ageIndex)+5)){
    missing.push("يجب أن تعرض العمر بعد إضافة خمس سنوات إلى العمر الذي أدخله المستخدم.");
   }
  }
  if(lessonIndex===4){
   const scoreAssignment=inputAssignments[0];
   const score=numericInput(scoreAssignment?.inputIndex ?? 0);
   if(scoreAssignment&&Number.isFinite(score)){
    const source=withoutComments(code).split(/\r?\n/);
    const ifIndex=source.findIndex(line=>/^\s*if\s+/.test(line));
    if(ifIndex>=0){
     const indent=source[ifIndex].match(/^\s*/)[0].length;
     const condition=source[ifIndex].trim().match(/^if\s+([A-Za-z_]\w*)\s*(>=|<=|==|!=|>|<)\s*([A-Za-z_]\w*|\d+(?:\.\d+)?)\s*:/);
     if(condition&&condition[1]===scoreAssignment.name){
      const constants=new Map();
      for(const line of source){
       const match=line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(-?\d+(?:\.\d+)?)/);
       if(match)constants.set(match[1],Number(match[2]));
      }
      const threshold=Number.isFinite(Number(condition[3]))?Number(condition[3]):constants.get(condition[3]);
      if(Number.isFinite(threshold)){
       const operators={">=":score>=threshold,"<=":score<=threshold,">":score>threshold,"<":score<threshold,"==":score===threshold,"!=":score!==threshold};
       const shouldUseIf=operators[condition[2]];
       const elseIndex=source.findIndex((line,index)=>index>ifIndex&&line.match(/^\s*/)[0].length===indent&&/^else\s*:/.test(line.trim()));
       const branchStart=shouldUseIf?ifIndex+1:elseIndex+1;
       let branchEnd=source.length;
       if(shouldUseIf&&elseIndex>ifIndex)branchEnd=elseIndex;
       else{
        for(let i=branchStart;i<source.length;i++){
         const line=source[i];
         if(line.trim()&&line.match(/^\s*/)[0].length<=indent){branchEnd=i;break;}
        }
       }
       let expectedText="";
       for(let i=branchStart;i<branchEnd;i++){
        const printed=source[i].trim().match(/\bprint\s*\(\s*(["'])(.*?)\1/);
        if(printed){expectedText=printed[2];break;}
       }
       if(expectedText&&!String(output||"").includes(expectedText)){
        missing.push("نتيجة البرنامج لا تطابق فرع النجاح أو الرسوب المناسب للدرجة المدخلة.");
       }
      }
     }
    }
   }
  }
  if(lessonIndex===6){
   const multiplier=numericInput(0);
   if(Number.isFinite(multiplier)){
    const values=numericOutputValues(output);
    const complete=Array.from({length:10},(_,i)=>multiplier*(i+1)).every(expected=>values.some(actual=>Math.abs(actual-expected)<1e-9));
    if(!complete)missing.push("يجب أن يعرض جدول ضرب الرقم المدخل من 1 إلى 10.");
   }
  }
  if(lessonIndex===29){
   const limit=numericInput(0);
   if(Number.isFinite(limit)&&limit>=0&&limit<=500){
    const values=numericOutputValues(output);
    const complete=Array.from({length:Math.floor(limit/2)+1},(_,i)=>i*2).every(expected=>values.some(actual=>actual===expected));
    if(!complete)missing.push("يجب أن يعرض المولد جميع الأعداد الزوجية من صفر حتى الحد المدخل.");
   }
  }
  if(lessonIndex===47){
   const operation=String(inputs[0]||"").trim();
   if(["+","-","*","/"].includes(operation)){
    const first=Number(inputs[1]),second=Number(inputs[2]);
    if(Number.isFinite(first)&&Number.isFinite(second)){
     if(operation==="/"&&second===0){
      if(!/(صفر|zero|لا يمكن القسمة|غير مسموح)/i.test(String(output||"")))missing.push("يجب معالجة القسمة على صفر برسالة واضحة دون إيقاف البرنامج.");
     }else{
      const expected=operation==="+"?first+second:operation==="-"?first-second:operation==="*"?first*second:first/second;
      if(!hasNumericOutput(output,expected))missing.push("ناتج العملية لا يطابق العملية الحسابية والمدخلات.");
     }
    }
   }
  }
  return missing;
 }
 function evaluate(lessonIndex,code,output,execution){
  const lesson=window.LESSONS?.[lessonIndex];
  const spec=lesson?.taskSpec;
  if(!spec)return {hasSpec:false,passed:false,missing:[]};
  const missing=(spec.conditions||[]).filter(condition=>!evaluateCondition(condition,code,output,execution?.stdinText));
  if(execution)missing.push(...arithmeticOutputCheck(lessonIndex,code,output).map(label=>({label})));
  const runtimeMissing=[];
  if(execution){
   if(execution.ok===true)runtimeMissing.push(...interactiveBehaviorCheck(lessonIndex,code,output,execution.stdinText));
   if(execution.ok!==true)runtimeMissing.push("يجب تشغيل البرنامج دون أخطاء.");
   const actualOutput=String(output||"").trim();
   if(!actualOutput||actualOutput==="(No output)")runtimeMissing.push("يجب أن ينتج البرنامج مخرجات فعلية.");
   if(execution.stdinText!==undefined && typeof execution.stdinText!=="string")runtimeMissing.push("تعذر التحقق من المدخلات المستخدمة.");
  }
  return {hasSpec:true,passed:missing.length===0&&runtimeMissing.length===0,missing:[...missing.map(item=>item.label||"أحد شروط المهمة"),...runtimeMissing]};
 }
 window.TaskEngine={
  hasSpec(index){return !!window.LESSONS?.[index]?.taskSpec;},
  evaluate,
  validate(index,code,output,execution){
   const result=evaluate(index,code,output,execution);
   window.__taskEvaluation={lessonIndex:index,...result};
   return result;
  },
  feedback(index){
   const result=window.__taskEvaluation;
   if(!result||result.lessonIndex!==index||result.passed||!result.missing?.length)return "";
   const heading=document.documentElement.lang==="en"?"Requirements still missing:":"الشروط التي لم تتحقق بعد:";
   return heading+"\n"+result.missing.map(item=>"• "+item).join("\n");
  }
 };
})();