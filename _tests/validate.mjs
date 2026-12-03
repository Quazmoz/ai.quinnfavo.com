import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const context={};
runInNewContext(read('assets/calculators.js'),context);
const math=context.ToolboxMath;
const specs=Object.values(math.definitions);
function runMathTests(math,specs){
 const check=(ok,msg)=>{if(!ok)throw new Error(msg);};
 const close=(a,b,msg)=>check(Math.abs(a-b)<=1e-9*Math.max(1,Math.abs(b)),msg+" expected "+b+" got "+a);
 const fail=fn=>{let rejected=false;try{fn()}catch{rejected=true}check(rejected,"Invalid input was accepted");};
 const values=id=>Object.fromEntries(math.definitions[id].fields.map(f=>[f.key,f.value]));
 let checks=0;
 const calc=(id,patch={})=>math.calculate(id,{...values(id),...patch});
 const eq=(a,b,msg)=>{check(a===b,msg);checks++;};
 const near=(a,b,msg)=>{close(a,b,msg);checks++;};
 const rejects=fn=>{fail(fn);checks++;};
 for(const s of specs){
  const result=calc(s.id);
  eq(Object.keys(result).sort().join(","),s.outputs.map(o=>o.key).sort().join(","),s.id+" output contract");
  for(const f of s.fields){
   rejects(()=>calc(s.id,{[f.key]:NaN}));
   rejects(()=>calc(s.id,{[f.key]:Infinity}));
   rejects(()=>calc(s.id,{[f.key]:f.min-1}));
   rejects(()=>calc(s.id,{[f.key]:f.max+1}));
   rejects(()=>calc(s.id,{[f.key]:String(f.value)}));
   if(f.integer)rejects(()=>calc(s.id,{[f.key]:f.min+0.5}));
  }
 }
 rejects(()=>math.calculate("__proto__",{}));
 rejects(()=>math.calculate("inference-cost",{}));
 rejects(()=>math.calculate("inference-cost",Object.create(values("inference-cost"))));
 near(calc("inference-cost").monthly,72.5,"Default inference cost");
 near(calc("inference-cost",{requests:0}).monthly,0,"No requests");
 near(calc("inference-cost",{input:1000,cached:1000,out:0,requests:1000,cacheRate:1}).monthly,1,"Fully cached");
 rejects(()=>calc("inference-cost",{input:0,cached:1}));
 eq(calc("token-context",{characters:5,charsPerToken:4}).textTokens,2,"Ceiling");
 eq(calc("token-context",{characters:0,otherTokens:0,outputReserve:0,margin:0,context:1}).remaining,1,"Empty context");
 eq(calc("token-context",{characters:4,charsPerToken:4,otherTokens:0,context:1,outputReserve:0,margin:0}).status,"Fully allocated","Exact limit");
 eq(calc("token-context",{context:1}).status,"Over budget","Overflow");
 eq(calc("rag-storage",{corpus:0}).chunks,0,"Empty corpus");
 eq(calc("rag-storage",{corpus:512,chunk:512,overlap:64}).chunks,1,"Exact chunk");
 eq(calc("rag-storage",{corpus:513,chunk:512,overlap:64}).chunks,2,"Boundary chunk");
 eq(calc("rag-storage",{corpus:960,chunk:512,overlap:64}).chunks,2,"Overlap boundary");
 eq(calc("rag-storage",{corpus:961,chunk:512,overlap:64}).chunks,3,"Next overlap boundary");
 near(calc("rag-storage",{corpus:512,chunk:512,dimensions:100,bytes:4,metadata:100,overhead:20,copies:2}).total,1200/1e9,"Replicated bytes");
 rejects(()=>calc("rag-storage",{chunk:64,overlap:64}));
 rejects(()=>calc("rag-storage",{chunk:64,overlap:65}));
 near(calc("gpu-memory").kv,1,"GQA KV cache");
 near(calc("gpu-memory",{sequences:2}).kv,2,"Two sequences");
 near(calc("gpu-memory",{kvBits:8}).kv,0.5,"Eight bit cache");
 eq(calc("gpu-memory",{available:0}).status,"Exceeds usable memory","Zero memory");
 near(calc("quantization",{baselineOverhead:0,targetOverhead:0}).reduction,75,"FP16 to 4bit");
 near(calc("quantization",{target:16,targetOverhead:0}).saved,0,"Equal weights");
 check(calc("quantization",{target:32}).reduction<0,"Larger target produces negative savings");checks++;
 near(calc("cloud-local-cost",{demand:3.6,throughput:1000,watts:1000,electricity:1}).requiredHours,1,"Throughput hours");
 near(calc("cloud-local-cost",{demand:3.6,throughput:1000,watts:1000,electricity:1}).energy,1,"Energy");
 eq(calc("cloud-local-cost",{hours:0}).status,"Insufficient local capacity","No capacity");
 eq(calc("cloud-local-cost",{cloudRate:0}).breakEven,null,"No break even");
 near(calc("cloud-local-cost",{demand:0,hardware:0,other:0}).local,0,"Zero fixed and demand");
 near(calc("cloud-local-cost",{hardware:120,months:12,other:0,watts:0,cloudRate:2}).breakEven,5,"Break-even volume");
 check(math.format(0.000000001,"USD",2)!=="0 USD","Small nonzero results must not display as zero");checks++;
 return checks;
}
function runUiTests(math,initToolbox){
 const check=(x,m)=>{if(!x)throw new Error(m);};
 let checks=0;
 for(const spec of Object.values(math.definitions)){
  const nodes=Object.create(null);
  const node=(id,val="")=>{
   const n={value:String(val),textContent:"",dataset:{},disabled:false,events:{},addEventListener(event,fn){this.events[event]=fn;},get valueAsNumber(){return this.value.trim()===""?NaN:Number(this.value);}};
   nodes[id]=n;return n;
  };
  const root=node("root");root.dataset.tool=spec.id;
  for(const f of spec.fields)node("field-"+f.key,f.value);
  for(const o of spec.outputs)node("result-"+o.key);
  const notice=node("calculation-notice"),reset=node("reset-tool");
  if(spec.text){node("estimate-text");node("text-count");}
  const doc={querySelector:s=>s==="[data-tool]"?root:null,getElementById:id=>nodes[id]??null};
  initToolbox(math,doc);
  check(notice.dataset.state==="valid",spec.id+" initial render");checks++;
  const first=spec.fields[0];
  nodes["field-"+first.key].value="";
  root.events.input();
  check(notice.dataset.state==="invalid"&&spec.outputs.every(o=>nodes["result-"+o.key].textContent==="—"),spec.id+" invalid input must clear stale output");checks++;
  reset.events.click();
  check(notice.dataset.state==="valid"&&nodes["field-"+first.key].value===String(first.value),spec.id+" reset");checks++;
  if(spec.text){
   nodes["estimate-text"].value="😀ab";
   root.events.input();
   check(nodes["field-characters"].disabled&&nodes["result-textTokens"].textContent==="1 tokens",spec.id+" Unicode paste");checks++;
   nodes["estimate-text"].value="";
   root.events.input();
   check(!nodes["field-characters"].disabled, spec.id+" manual count restored");checks++;
  }
 }
 return checks;
}
function auditSite(files,specs,domain){
 const check=(x,m)=>{if(!x)throw new Error(m);};
 let checks=0;
 const pass=(x,m)=>{check(x,m);checks++;};
 const htmlFiles=Object.keys(files).filter(x=>x.endsWith(".html"));
 pass(htmlFiles.length===8,"Expected homepage, six tools and 404");
 for(const file of htmlFiles){
  const html=files[file],tool=file.startsWith("tools/");
  pass(!/<(?:iframe|frame|object|embed|form|base|video|audio|img|svg|source)\b/i.test(html),file+" unsafe element");
  pass(!/\son[a-z]+\s*=|\sstyle\s*=|javascript:|data:|http-equiv\s*=\s*["']refresh/i.test(html),file+" unsafe attribute");
  pass((html.match(/<h1\b/g)||[]).length===1&&html.includes('name="google-site-verification"')&&html.includes('name="description"'),file+" SEO tags");
  const policy=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  const expected="default-src 'none'; script-src "+(tool?"'self'":"'none'")+"; style-src 'self'; img-src 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'";
  pass(policy&&policy[1]===expected,file+" CSP");
  const scripts=[...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m=>m[1]);
  pass((html.match(/<script\b/gi)||[]).length===scripts.length&&scripts.join(",")===(tool?"/assets/calculators.js,/assets/app.js":""),file+" script contract");
  const canonical=[...html.matchAll(/<link rel="canonical" href="([^"]+)">/g)].map(m=>m[1]);
  const route=file==="index.html"?"/":"/"+file.replace(/index\.html$/,"");
  pass(file==="404.html"?canonical.length===0&&html.includes('name="robots" content="noindex"'):canonical.length===1&&canonical[0]===domain+route,file+" canonical");
  for(const m of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){
   const url=m[1];
   if(url===canonical[0])continue;
   pass(url.startsWith("/")&&!url.startsWith("//")||url.startsWith("#"),file+" external resource "+url);
   const target=url.split("#")[0];
   if(target){const dest=target==="/"?"index.html":target.endsWith("/")?target.slice(1)+"index.html":target.slice(1);pass(Object.hasOwn(files,dest),file+" missing target "+dest);}
  }
  if(tool){
   const s=specs.find(s=>file==="tools/"+s.id+"/index.html");
   pass(s&&html.includes(`data-tool="${s.id}"`),file+" tool identity");
   for(const f of s.fields)pass(html.includes(`id="field-${f.key}"`)&&html.includes(`for="field-${f.key}"`),file+" input "+f.key);
   for(const o of s.outputs)pass(html.includes(`id="result-${o.key}"`),file+" output "+o.key);
  }
 }
 pass(!/@import|url\s*\(/i.test(files["style.css"]),"CSS external dependency");
 pass(!/<(?:script|image|use|foreignObject)\b|\shref\s*=|\son[a-z]+\s*=/i.test(files["favicon.svg"]),"SVG external dependency");
 for(const source of ["assets/calculators.js","assets/app.js"])pass(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|eval|innerHTML|outerHTML|insertAdjacentHTML)\b/.test(files[source]),source+" forbidden sink");
 pass((files["sitemap.xml"].match(/<loc>/g)||[]).length===7,"Sitemap entries");
 for(const p of ["/",...specs.map(s=>"/tools/"+s.id+"/")])pass(files["sitemap.xml"].includes("<loc>"+domain+p+"</loc>"),"Sitemap route "+p);
 pass(files["robots.txt"].includes("Sitemap: "+domain+"/sitemap.xml"),"Robots sitemap");
 return checks;
}
function initToolbox(math,doc){
 "use strict";
 const root=doc.querySelector("[data-tool]");
 if(!root)return;
 const id=root.dataset.tool;
 const spec=math.definitions[id];
 if(!spec)return;
 const fields=new Map(spec.fields.map(f=>[f.key,doc.getElementById("field-"+f.key)]));
 const outputs=new Map(spec.outputs.map(o=>[o.key,doc.getElementById("result-"+o.key)]));
 const notice=doc.getElementById("calculation-notice");
 const text=doc.getElementById("estimate-text");
 const count=doc.getElementById("text-count");
 const reset=doc.getElementById("reset-tool");
 const manual=fields.get("characters");
 function readAndRender(){
  try{
   if(text){
    if(text.value.length>200000)throw new Error("Pasted text exceeds the 200,000 UTF-16 code-unit limit.");
    const used=text.value.length>0;
    manual.disabled=used;
    const chars=used?Array.from(text.value).length:0;
    count.textContent=used?math.format(chars,"characters",0)+" in pasted text; manual count is ignored.":"Manual character count is active.";
   }
   const values=Object.create(null);
   for(const [key,input] of fields){
    if(key==="characters"&&text&&text.value.length){values[key]=Array.from(text.value).length;continue;}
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
 root.addEventListener("input",readAndRender);
 reset.addEventListener("click",()=>{
  for(const f of spec.fields)fields.get(f.key).value=String(f.value);
  if(text)text.value="";
  readAndRender();
 });
 readAndRender();
}
const files=Object.fromEntries(['index.html','404.html','style.css','favicon.svg','assets/calculators.js','assets/app.js','robots.txt','sitemap.xml',...specs.map(s=>'tools/'+s.id+'/index.html')].map(p=>[p,read(p)]));
assert.equal(read('assets/app.js'),'"use strict";\\n'.replace('\\n','\n')+initToolbox.toString()+'\ninitToolbox(globalThis.ToolboxMath, document);\n','Browser binding differs from tested implementation');
console.log('Math checks:',runMathTests(math,specs));
console.log('UI adapter checks (DOM stub):',runUiTests(math,initToolbox));
console.log('Static site checks:',auditSite(files,specs,'https://ai.quinnfavo.com'));
