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
 function evaluate(lessonIndex,code,output,execution){
  const lesson=window.LESSONS?.[lessonIndex];
  const spec=lesson?.taskSpec;
  if(!spec)return {hasSpec:false,passed:false,missing:[]};
  const missing=(spec.conditions||[]).filter(condition=>!evaluateCondition(condition,code,output));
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