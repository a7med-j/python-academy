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
 function evaluate(lessonIndex,code,output,execution){
  const lesson=window.LESSONS?.[lessonIndex];
  const spec=lesson?.taskSpec;
  if(!spec)return {hasSpec:false,passed:false,missing:[]};
  const missing=(spec.conditions||[]).filter(condition=>!evaluateCondition(condition,code,output));
  if(execution)missing.push(...arithmeticOutputCheck(lessonIndex,code,output).map(label=>({label})));
  const runtimeMissing=[];
  if(execution){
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