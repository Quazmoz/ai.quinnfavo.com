"use strict";
function initToolbox(math,doc){
 "use strict";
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
   for(const o of spec.outputs)outputs.get(o.key).textContent=math.format(result[o.key],o.unit,o.digits);
   notice.textContent="Estimates updated. Review assumptions and limitations below.";
   notice.dataset.state="valid";
  }catch(err){
   for(const node of outputs.values())node.textContent="—";
   notice.textContent=err instanceof Error?err.message:"Unable to calculate. Check the inputs.";
   notice.dataset.state="invalid";
  }
 }
 // Fail closed: the static HTML starts disabled until all required bindings exist.
 for(const node of fields.values())node.disabled=false;
 if(text)text.disabled=false;
 reset.disabled=false;
 root.addEventListener("input",readAndRender);
 reset.addEventListener("click",()=>{
  for(const f of spec.fields)fields.get(f.key).value=String(f.value);
  if(text)text.value="";
  readAndRender();
 });
 readAndRender();
}
initToolbox(globalThis.ToolboxMath, document);
