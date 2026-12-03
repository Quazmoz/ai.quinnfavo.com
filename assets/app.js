"use strict";
function initToolbox(math,doc,workbench){
 "use strict";
 workbench=workbench||globalThis.ToolboxWorkbench;
 const root=doc.querySelector("[data-tool]");
 if(!root)return;
 const id=root.dataset.tool;
 if(!math||!Object.hasOwn(math.definitions,id))return;
 const spec=math.definitions[id];
 const fields=new Map(spec.fields.map(f=>[f.key,doc.getElementById("field-"+f.key)]));
 const outputs=new Map(spec.outputs.map(o=>[o.key,doc.getElementById("result-"+o.key)]));
 const notice=doc.getElementById("calculation-notice");
 const text=doc.getElementById("estimate-text");
 const count=doc.getElementById("text-count");
 const reset=doc.getElementById("reset-tool");
 const manual=fields.get("characters");
 const scenario=workbench&&Object.hasOwn(workbench.presets,id)?workbench.presets[id].map((_,i)=>doc.getElementById("scenario-"+i)):[];
 const pin=doc.getElementById("pin-baseline"),clear=doc.getElementById("clear-baseline"),compare=doc.getElementById("comparison-output"),generate=doc.getElementById("generate-report"),report=doc.getElementById("report-output");
 const selectReport=doc.getElementById("select-report"),reportStatus=doc.getElementById("report-status");
 const concurrencyNotice=id==="deployment-planner"?doc.getElementById("concurrency-notice"):null;
 const reportSelection=Boolean(selectReport&&reportStatus&&report&&typeof report.select==="function"&&typeof report.focus==="function");
 const preview=workbench?workbench.breakdown(id,workbench.defaults(id),math.calculate(id,workbench.defaults(id))):null;
 const meters=preview?preview.rows.map((_,i)=>doc.getElementById("chart-"+i)):[],labels=preview?preview.rows.map((_,i)=>doc.getElementById("chart-value-"+i)):[];
 const enhanced=Boolean(workbench&&preview&&scenario.length&&[...scenario,...meters,...labels,pin,clear,compare,generate,report].every(Boolean));
 let current=null,baseline=null;
 function renderComparison(){
  if(!enhanced)return;
  clear.disabled=!baseline;
  if(!baseline){compare.textContent="No baseline pinned.";return;}
  if(!current){compare.textContent="Baseline retained. Enter valid inputs to compare.";return;}
  const c=workbench.compare(id,baseline.result,current.result);
  compare.textContent=c.label+": "+math.format(c.before,c.unit,c.digits)+" → "+math.format(c.after,c.unit,c.digits)+" | Change: "+(c.delta>0?"+":"")+math.format(c.delta,c.unit,c.digits)+(c.percent===null?" (percentage unavailable)":" ("+(c.percent>0?"+":"")+math.format(c.percent,"%",2)+")");
 }
 function clearReport(){
  report.value="";
  if(reportSelection){
   selectReport.disabled=true;
   reportStatus.textContent="Generate a report, then select its text to copy it.";
  }
 }
 function renderWorkbench(){
  if(!enhanced)return;
  pin.disabled=!current;generate.disabled=!current;clearReport();
  const chart=current?workbench.breakdown(id,current.values,current.result):null;
  meters.forEach((node,i)=>{node.value=chart?chart.rows[i].share:0;labels[i].textContent=chart?math.format(chart.rows[i].value,chart.unit,3):"—";});
  renderComparison();
 }
 if(!notice||!reset||[...fields.values(),...outputs.values()].some(node=>!node)||Boolean(text)!==Boolean(spec.text)||(text&&(!manual||!count)))return;
 function readAndRender(){
  try{
   let pastedCharacters=null;
   if(text){
    const used=text.value.length>0;
    manual.disabled=used;
    if(text.value.length>200000){count.textContent="Pasted text exceeds the supported limit.";throw new Error("Pasted text exceeds the 200,000 UTF-16 code-unit limit.");}
    pastedCharacters=used?Array.from(text.value).length:null;
    count.textContent=used?math.format(pastedCharacters,"characters",0)+" in pasted text; manual count is ignored.":"Manual character count is active.";
   }
   const values=Object.create(null);
   for(const [key,input] of fields){
    if(key==="characters"&&pastedCharacters!==null){values[key]=pastedCharacters;continue;}
    values[key]=input.valueAsNumber;
   }
   const result=math.calculate(id,values);
   current={values:{...values},result};
   for(const o of spec.outputs){
    const node=outputs.get(o.key);node.textContent=math.format(result[o.key],o.unit,o.digits);
    if(id==="deployment-planner"&&(o.key==="verdict"||o.key.endsWith("Status"))){
     const value=result[o.key];node.dataset.assessment=value.startsWith("Blocked")?"blocked":value==="Unverified"||value.startsWith("Incomplete")?"unverified":value.startsWith("At ")?"limit":"estimate";
    }
   }
   notice.textContent="Estimates updated. Review assumptions and limitations below.";
   notice.dataset.state="valid";
  }catch(err){
   for(const node of outputs.values()){node.textContent="—";delete node.dataset.assessment;}
   notice.textContent=err instanceof Error?err.message:"Unable to calculate. Check the inputs.";
   notice.dataset.state="invalid";
   current=null;
  }
  renderWorkbench();
 }
 // Fail closed: the static HTML starts disabled until all required bindings exist.
 for(const node of fields.values())node.disabled=false;
 if(text)text.disabled=false;
 reset.disabled=false;
 const measurementFields=new Set(["input","cached","out","peakInput","outputReserve","context","margin","sequences","parameters","bits","weightOverhead","layers","kvHeads","headDim","kvBits","reserve","available","throughput"]);
 root.addEventListener("input",event=>{
  if(event&&event.target===report)return;
  if(id==="deployment-planner"&&event){
   const measured=fields.get("testedConcurrency");
   if([...measurementFields].some(key=>fields.get(key)===event.target)){
    const hadMeasurement=measured.valueAsNumber>0;
    measured.value="0";
    if(hadMeasurement&&concurrencyNotice)concurrencyNotice.textContent="Assumptions changed. Revalidate concurrency before relying on this estimate.";
   }else if(event.target===measured&&concurrencyNotice){
    concurrencyNotice.textContent="";
   }
  }
  readAndRender();
 });
 if(enhanced){
  scenario.forEach((button,i)=>{button.disabled=false;button.addEventListener("click",()=>{const values=workbench.preset(id,i);for(const [key,node] of fields)node.value=String(values[key]);if(text)text.value="";if(concurrencyNotice)concurrencyNotice.textContent="";readAndRender();});});
  pin.addEventListener("click",()=>{if(!current)return;baseline={values:{...current.values},result:{...current.result}};clearReport();renderComparison();});
  clear.addEventListener("click",()=>{baseline=null;clearReport();renderComparison();});
  generate.addEventListener("click",()=>{
   if(!current)return;
   report.value=workbench.report(id,current,baseline);
   if(reportSelection){
    selectReport.disabled=false;
    reportStatus.textContent="Report ready. Select the text to copy it.";
   }
  });
  if(reportSelection)selectReport.addEventListener("click",()=>{
   if(!current||!report.value)return;
   report.focus();
   report.select();
   reportStatus.textContent="Report text selected. Use your device’s Copy command.";
  });
 }
 reset.addEventListener("click",()=>{
  for(const f of spec.fields)fields.get(f.key).value=String(f.value);
  if(text)text.value="";
  if(concurrencyNotice)concurrencyNotice.textContent="";
  readAndRender();
 });
 readAndRender();
}
initToolbox(globalThis.ToolboxMath, document);
