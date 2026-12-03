import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const context={};
runInNewContext(read('assets/calculators.js'),context);
const math=context.ToolboxMath;
context.document={querySelector:()=>null};
runInNewContext(read('assets/app.js'),context);
const initToolbox=context.initToolbox;
const workbench=context.ToolboxWorkbench;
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
 rejects(()=>calc("inference-cost",{input:1e8,out:1e8,requests:1e9}));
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
 eq(calc("cloud-local-cost",{demand:0.36,throughput:100,hours:1,hardware:0,other:0,watts:0,cloudRate:0}).status,"Projected costs differ by less than half a cent","Exact capacity and zero costs");
 eq(calc("cloud-local-cost",{demand:0.3600001,throughput:100,hours:1}).status,"Insufficient local capacity","Just over capacity");
 eq(calc("cloud-local-cost",{cloudRate:0}).breakEven,null,"No break even");
 near(calc("cloud-local-cost",{demand:0,hardware:0,other:0}).local,0,"Zero fixed and demand");
 near(calc("cloud-local-cost",{hardware:120,months:12,other:0,watts:0,cloudRate:2}).breakEven,5,"Break-even volume");
 eq(calc("cloud-local-cost",{hardware:120,months:12,other:0,watts:0,cloudRate:2,throughput:100,hours:1}).breakEvenStatus,"Beyond local monthly capacity","Infeasible break-even");
 eq(calc("cloud-local-cost",{hardware:0,other:0,watts:0,cloudRate:0}).breakEvenStatus,"Equal at all workloads","Equal slopes and zero fixed cost");
 eq(calc("cloud-local-cost",{hardware:120,months:12,other:0,watts:0,cloudRate:0}).breakEvenStatus,"No positive savings threshold","Equal slopes and nonzero fixed cost");
 check(math.format(0.000000001,"USD",2)!=="0 USD","Small nonzero results must not display as zero");checks++;
 return checks;
}
function runUiTests(math,initToolbox,workbench){
 const check=(x,m)=>{if(!x)throw new Error(m);};
 let checks=0;
 for(const spec of Object.values(math.definitions)){
  const nodes=Object.create(null);
  const node=(id,val="")=>{
   const n={value:String(val),textContent:"",dataset:{},disabled:true,events:{},addEventListener(event,fn){this.events[event]=fn;},get valueAsNumber(){return this.value.trim()===""?NaN:Number(this.value);}};
   nodes[id]=n;return n;
  };
  const root=node("root");root.dataset.tool=spec.id;
  for(const f of spec.fields)node("field-"+f.key,f.value);
  for(const o of spec.outputs)node("result-"+o.key);
  const notice=node("calculation-notice"),reset=node("reset-tool");
  if(spec.text){node("estimate-text");node("text-count");}
  for(let i=0;i<workbench.presets[spec.id].length;i++)node("scenario-"+i);
  const x=workbench.defaults(spec.id),chart=workbench.breakdown(spec.id,x,math.calculate(spec.id,x));
  chart.rows.forEach((_,i)=>{node("chart-"+i);node("chart-value-"+i);});
  const pin=node("pin-baseline"),clear=node("clear-baseline"),comparison=node("comparison-output"),generate=node("generate-report"),report=node("report-output");
  const selectReport=node("select-report"),reportStatus=node("report-status");
  report.focus=function(){this.focused=true;};
  report.select=function(){this.selected=this.value;};
  const measurementNotice=spec.id==="deployment-planner"?node("concurrency-notice"):null;
  const doc={querySelector:s=>s==="[data-tool]"?root:null,getElementById:id=>nodes[id]??null};
  initToolbox(math,doc,workbench);
  check(notice.dataset.state==="valid",spec.id+" initial render");checks++;
  check(!reset.disabled&&spec.fields.every(f=>!nodes["field-"+f.key].disabled)&&(!spec.text||!nodes["estimate-text"].disabled),spec.id+" controls enabled after successful binding");checks++;
  check(!pin.disabled&&!generate.disabled&&clear.disabled,spec.id+" enhanced controls unlocked");checks++;
  check(selectReport.disabled&&report.value==="",spec.id+" cannot select absent report");checks++;
  pin.events.click();check(!clear.disabled&&comparison.textContent.includes("Change:"),spec.id+" pinned");checks++;
  nodes["scenario-1"].events.click();const chosen=workbench.preset(spec.id,1);
  check(spec.fields.every(f=>nodes["field-"+f.key].value===String(chosen[f.key]))&&notice.dataset.state==="valid",spec.id+" preset applied");checks++;
  generate.events.click();check(report.value.includes("BASELINE INPUTS")&&report.value.includes("METHODOLOGY"),spec.id+" report generated");checks++;
  check(!selectReport.disabled&&reportStatus.textContent.startsWith("Report ready"),spec.id+" report selection available");checks++;
  selectReport.events.click();check(report.focused&&report.selected===report.value&&reportStatus.textContent.includes("selected"),spec.id+" selects exact report");checks++;
  reset.events.click();check(report.value===""&&comparison.textContent.includes("Change:"),spec.id+" reset keeps baseline");checks++;
  check(selectReport.disabled&&reportStatus.textContent.startsWith("Generate"),spec.id+" reset invalidates report selection");checks++;
  generate.events.click();clear.events.click();check(clear.disabled&&comparison.textContent==="No baseline pinned.",spec.id+" cleared");checks++;
  check(selectReport.disabled&&report.value==="",spec.id+" baseline clearing invalidates report");checks++;
  generate.events.click();pin.events.click();check(selectReport.disabled&&report.value==="",spec.id+" new baseline invalidates report");checks++;
  clear.events.click();
  if(spec.id==="deployment-planner"){
   nodes["field-testedConcurrency"].value="3";
   root.events.input({target:nodes["field-testedConcurrency"]});
   check(nodes["result-concurrencyStatus"].textContent==="Within estimate", "Explicit concurrency measurement accepted");checks++;
   nodes["field-inputRate"].value="3";
   root.events.input({target:nodes["field-inputRate"]});
   check(nodes["field-testedConcurrency"].value==="3","Price-only edit keeps measurement");checks++;
   check(measurementNotice.textContent==="","Price-only edit does not warn");checks++;
   nodes["field-throughput"].value="81";
   root.events.input({target:nodes["field-throughput"]});
   check(nodes["field-testedConcurrency"].value==="0"&&nodes["result-concurrencyStatus"].dataset.assessment==="unverified","Changed throughput invalidates measurement");checks++;
   check(measurementNotice.textContent.includes("Revalidate concurrency"),"Explicit invalidation notice");checks++;
   nodes["field-testedConcurrency"].value="3";root.events.input({target:nodes["field-testedConcurrency"]});
   check(measurementNotice.textContent==="","New measurement clears notice");checks++;
   nodes["field-throughput"].value="82";root.events.input({target:nodes["field-throughput"]});
   check(measurementNotice.textContent.includes("Revalidate"),"Second assumption change invalidates renewed measurement");checks++;
   check(nodes["result-verdict"].dataset.assessment==="blocked","Blocked verdict styled");checks++;
   nodes["scenario-0"].events.click();
   check(nodes["result-verdict"].dataset.assessment==="unverified","Feasible illustrative preset still requires measurement");checks++;
   check(measurementNotice.textContent==="","Preset clears previous warning");checks++;
   reset.events.click();
  }
  const first=spec.fields[0];
  nodes["field-"+first.key].value="";
  root.events.input();
  check(notice.dataset.state==="invalid"&&spec.outputs.every(o=>nodes["result-"+o.key].textContent==="—"&&!nodes["result-"+o.key].dataset.assessment),spec.id+" invalid input must clear stale output and state");checks++;
  check(pin.disabled&&generate.disabled&&selectReport.disabled&&report.value===""&&chart.rows.every((_,i)=>nodes["chart-"+i].value===0&&nodes["chart-value-"+i].textContent==="—"),spec.id+" invalid workbench cleared");checks++;
  reset.events.click();
  check(notice.dataset.state==="valid"&&nodes["field-"+first.key].value===String(first.value),spec.id+" reset");checks++;
  if(spec.text){
   nodes["estimate-text"].value="😀ab";
   root.events.input();
   check(nodes["field-characters"].disabled&&nodes["result-textTokens"].textContent==="1 tokens",spec.id+" Unicode paste");checks++;
   generate.events.click();check(!report.value.includes("😀ab"),"Raw text excluded");checks++;
   nodes["estimate-text"].value="x".repeat(200001);
   root.events.input();
   check(notice.dataset.state==="invalid"&&nodes["field-characters"].disabled&&spec.outputs.every(o=>nodes["result-"+o.key].textContent==="—"),"Oversize paste fails closed");checks++;
   nodes["estimate-text"].value="";
   root.events.input();
   check(!nodes["field-characters"].disabled, spec.id+" manual count restored");checks++;
  }
  for(const f of spec.fields)nodes["field-"+f.key].disabled=true;
  reset.disabled=true;
  delete nodes["result-"+spec.outputs[0].key];
  initToolbox(math,doc,workbench);
  check(reset.disabled&&spec.fields.every(f=>nodes["field-"+f.key].disabled),spec.id+" missing binding stays locked");checks++;
 }
 return checks;
}
function auditSite(files,specs,domain,math,workbench){
 const check=(x,m)=>{if(!x)throw new Error(m);};
 let checks=0;
 const pass=(x,m)=>{check(x,m);checks++;};
 const htmlFiles=Object.keys(files).filter(x=>x.endsWith(".html"));
 pass(htmlFiles.length===9,"Expected homepage, seven tools and 404");
 for(const file of htmlFiles){
  const html=files[file],tool=file.startsWith("tools/");
  const brandImage='<img class="brand-mark" src="/favicon.svg" width="48" height="48" alt="">';
  pass(html.split(brandImage).length===2,file+" exactly one local brand image");
  pass(!/<(?:iframe|frame|object|embed|form|base|video|audio|img|svg|source)\b/i.test(html.replace(brandImage,"")),file+" unsafe element");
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
   for(const f of s.fields){
    const markup=html.match(new RegExp('<input id="field-'+f.key+'"[^>]*>'));
    pass(markup&&html.includes('for="field-'+f.key+'"'),file+" input "+f.key);
    pass(markup[0].includes('min="'+f.min+'"')&&markup[0].includes('max="'+f.max+'"')&&markup[0].includes('step="'+(f.integer?1:"any")+'"')&&markup[0].includes('value="'+f.value+'"')&&/\sdisabled>$/.test(markup[0]),file+" input constraint/default/locked "+f.key);
   }
   pass(html.includes('<button id="reset-tool" type="button" disabled>'),file+" reset initially locked");
   if(s.text)pass(/<textarea id="estimate-text"[^>]*\sdisabled>/.test(html),file+" paste initially locked");
   const defaults=Object.fromEntries(s.fields.map(f=>[f.key,f.value]));
   const result=math.calculate(s.id,defaults);
   const escape=v=>String(v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
   for(const o of s.outputs)pass(html.includes('<dd id="result-'+o.key+'">'+escape(math.format(result[o.key],o.unit,o.digits))+'</dd>'),file+" default output "+o.key);
   pass(html.includes('<div class="result first"><dt>'+escape(s.outputs[0].label)+'</dt>'),file+" primary result");
   if(s.id==="deployment-planner")pass(html.indexOf('id="result-verdict"')<html.indexOf('id="result-local"'),"Planner verdict precedes projected cost");
   const chart=workbench.breakdown(s.id,defaults,result);
   for(let i=0;i<workbench.presets[s.id].length;i++)pass(html.includes('id="scenario-'+i+'" disabled'),file+" preset locked");
   for(let i=0;i<chart.rows.length;i++)pass(html.includes('id="chart-'+i+'" min="0" max="100"')&&html.includes('id="chart-value-'+i+'"'),file+" chart bound");
   for(const id of ["pin-baseline","clear-baseline","generate-report","select-report"])pass(html.includes('id="'+id+'" type="button" disabled'),file+" control locked");
   pass(html.includes('id="report-output" readonly')&&html.includes('aria-describedby="report-status"')&&html.includes('id="report-status" class="help report-status" role="status"'),file+" accessible readonly report");
  }
 }
 pass(!/@import|url\s*\(/i.test(files["style.css"]),"CSS external dependency");
 pass(!/<(?:script|image|use|foreignObject)\b|\shref\s*=|\son[a-z]+\s*=/i.test(files["favicon.svg"]),"SVG external dependency");
 for(const source of ["assets/calculators.js","assets/app.js"])pass(!/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|eval|innerHTML|outerHTML|insertAdjacentHTML)\b/.test(files[source]),source+" forbidden sink");
 pass((files["sitemap.xml"].match(/<loc>/g)||[]).length===8,"Sitemap entries");
 for(const p of ["/",...specs.map(s=>"/tools/"+s.id+"/")])pass(files["sitemap.xml"].includes("<loc>"+domain+p+"</loc>"),"Sitemap route "+p);
 pass(files["robots.txt"].includes("Sitemap: "+domain+"/sitemap.xml"),"Robots sitemap");
 return checks;
}
function testWorkbench(math,w){
 let count=0;function check(x,m){if(!x)throw Error(m);count++;}
 for(const s of Object.values(math.definitions)){
  for(let i=0;i<3;i++){const x=w.preset(s.id,i),r=math.calculate(s.id,x),b=w.breakdown(s.id,x,r),a=w.preset(s.id,0),ar=math.calculate(s.id,a),c=w.compare(s.id,ar,r);check(s.fields.every(f=>Object.hasOwn(x,f.key)),"Complete preset");check(b.rows.every(z=>Number.isFinite(z.share)&&z.share>=0&&z.share<=100&&z.value>=0),"Bounded chart");check(c.delta===r[s.outputs[0].key]-ar[s.outputs[0].key],"Delta");check(w.report(s.id,{values:x,result:r},{values:a,result:ar}).includes(s.formula),"Report formula");x[s.fields[0].key]=-1;check(w.preset(s.id,i)[s.fields[0].key]>=0,"Independent preset");}
  let rejected=false;try{w.preset(s.id,99)}catch{rejected=true}check(rejected,"Unknown preset rejected");
 }
 const x=w.preset("inference-cost",0);x.requests=0;const r=math.calculate("inference-cost",x);check(w.breakdown("inference-cost",x,r).rows.every(z=>z.share===0),"Zero scale");check(w.compare("inference-cost",r,r).percent===null,"Zero baseline");
 return count;
}
function plannerTests(math,wb){
 let count=0;const check=(x,msg)=>{if(!x)throw Error(msg);count++};
 const id="deployment-planner",calc=p=>math.calculate(id,{...wb.defaults(id),...p});
 const x=wb.defaults(id),r=calc({}),api=math.calculate("inference-cost",x),mem=math.calculate("gpu-memory",x),rag=math.calculate("rag-storage",x);
 check(r.cloud===api.monthly&&r.tokens===api.totalTokens,"Planner exact API parity");
 check(r.memory===mem.total&&r.storage===rag.total,"Planner resource parity");
 check(r.contextRemaining===x.context-x.peakInput-x.outputReserve-Math.ceil(x.context*x.margin/100),"Peak context math");
 check(r.concurrencyStatus==="Unverified","Defaults cannot claim measured concurrency");
 check(r.verdict.startsWith("Blocked"),"Default intentionally exposes insufficient context");
 check(math.calculate(id,wb.preset(id,0)).verdict.startsWith("Incomplete"),"Private assistant preset demonstrates unverified but modeled fit");
 check(calc({peakInput:3000,outputReserve:1000,testedConcurrency:0}).verdict.startsWith("Incomplete"),"No measured concurrency cannot pass");
 check(calc({peakInput:3000,outputReserve:1000,testedConcurrency:3}).verdict.startsWith("Within modeled"),"Satisfying all modeled gates");
 check(calc({available:0}).memoryStatus==="Blocked","Memory blocked");
 check(calc({storageBudget:0}).storageStatus==="Blocked","Storage blocked");
 check(calc({hours:0}).capacityStatus==="Blocked","Capacity blocked");
 check(calc({testedConcurrency:1}).concurrencyStatus==="Blocked","Concurrency blocked");
 check(calc({testedConcurrency:2}).concurrencyStatus==="At validated limit","Concurrency limit");
 check(calc({requests:0}).cloud===0&&calc({requests:0}).hoursRequired===0&&calc({requests:0}).local>0,"Zero volume retains fixed costs");
 check(calc({corpus:0,storageBudget:0}).storageStatus==="At limit","Zero corpus storage");
 for(const patch of [{peakInput:0},{outputReserve:0},{cached:10000000},{overlap:x.chunk},{requests:1e9,input:1e8,peakInput:1e8,out:1e8,outputReserve:1e8}]){
  let rejected=false;try{calc(patch)}catch{rejected=true}check(rejected,"Reject inconsistent workload");
 }
 for(let i=0;i<3;i++){const p=wb.preset(id,i);check(p.testedConcurrency===0&&math.calculate(id,p).concurrencyStatus==="Unverified","Preset cannot imply measurement");}
 return count;
}
const files=Object.fromEntries(['index.html','404.html','style.css','favicon.svg','assets/calculators.js','assets/app.js','robots.txt','sitemap.xml',...specs.map(s=>'tools/'+s.id+'/index.html')].map(p=>[p,read(p)]));
console.log('Math checks:',runMathTests(math,specs));
console.log('UI adapter checks (DOM stub):',runUiTests(math,initToolbox,workbench));
console.log('Workbench checks:',testWorkbench(math,workbench));
console.log('Deployment planner checks:',plannerTests(math,workbench));
console.log('Static site checks:',auditSite(files,specs,'https://ai.quinnfavo.com',math,workbench));

function auditDesign(files) {
 const css=files["style.css"],home=files["index.html"];
 let count=0;
 const check=(condition,message)=>{if(!condition)throw Error(message);count++;};
 const color=name=>{const m=css.match(new RegExp("--"+name+":(#(?:[a-f0-9]{6}));","i"));if(!m)throw Error("Missing design token "+name);return m[1];};
 const luminance=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
 const contrast=(a,b)=>{const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (values[0]+.05)/(values[1]+.05);};
 for(const background of ["bg","surface","soft"])for(const foreground of ["ink","muted","accent","violet","pink","error"])check(contrast(color(background),color(foreground))>=4.5,foreground+" contrast on "+background);
 check(contrast(color("accent"),color("accent-ink"))>=4.5,"Primary button contrast");
 check(home.includes('class="signal-field" aria-hidden="true"'),"Decorative signal hidden from assistive technology");
 check(home.includes('href="#tools" class="secondary-link"')&&home.includes('id="tools"'),"Tool discovery link target");
 check(css.includes("prefers-reduced-motion:reduce")&&css.includes("animation:none!important")&&css.includes("scroll-behavior:auto!important"),"Reduced motion override");
 check(css.includes("prefers-reduced-motion:no-preference")&&css.includes("animation:signal-arrive 1.8s ease-out both"),"Bounded motion");
 check(css.includes("forced-colors:active")&&css.includes("@media print"),"High contrast and print fallbacks");
 check(css.includes("grid-template-columns:minmax(0,1fr)")&&css.includes(":focus-visible"),"Responsive and keyboard design rules");
 return count;
}
console.log("Design contract checks:",auditDesign(files));

function auditNavigation(files) {
 let count=0;
 const check=(condition,message)=>{if(!condition)throw Error(message);count++;};
 const htmlFiles=Object.keys(files).filter(p=>p.endsWith(".html"));
 for(const path of htmlFiles){
  const html=files[path],ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  check(new Set(ids).size===ids.length,path+" duplicate ids");
  check(html.includes('<main id="main" tabindex="-1"'),path+" focusable main");
  for(const m of html.matchAll(/\shref="([^"]*#[^"]+)"/g)){
   const [url,fragment]=m[1].split("#");
   const destination=url==="/"?files["index.html"]:url?files[url.replace(/^\//,"").replace(/\/$/,"/index.html")]:html;
   check(destination&&[...destination.matchAll(/\sid="([^"]+)"/g)].some(x=>x[1]===fragment),path+" fragment "+m[1]);
  }
  for(const m of html.matchAll(/\s(?:for|aria-labelledby|aria-describedby)="([^"]+)"/g))for(const id of m[1].split(/\s+/))check(ids.includes(id),path+" label reference "+id);
  if(path.startsWith("tools/")){
   check(html.includes('id="inputs-title" tabindex="-1"')&&html.includes('id="results-title" tabindex="-1"'),path+" focusable workbench headings");
   check(html.includes('class="workspace-jump" aria-label="Workbench sections"'),path+" landmark navigation");
   for(const target of ["inputs-title","results-title"])check(html.includes('class="workspace-return" href="#'+target+'"'),path+" mobile shortcut "+target);
  }
 }
 const css=files["style.css"];
 check(css.includes(".hero-visual{position:relative;isolation:isolate;"),"Isolated hero artwork");
 check(css.includes("@media(max-width:52rem){.workspace-return{display:inline-flex}"),"Mobile return links visible");
 check(css.includes(".workspace-jump,.workspace-return{display:none}"),"Print hides workbench navigation");
 return count;
}
console.log("Navigation and semantic checks:",auditNavigation(files));

function auditBrand(files){
 let count=0;
 const check=(ok,message)=>{if(!ok)throw Error(message);count++;};
 const paths=Object.keys(files).filter(path=>path.endsWith(".html"));
 const brand='<a class="brand" href="/"><img class="brand-mark" src="/favicon.svg" width="48" height="48" alt=""><span class="brand-text"><strong>AI Engineering Toolbox</strong><span class="brand-byline">Quinn Favo / AI lab</span></span></a>';
 for(const path of paths){
  const html=files[path];
  check(html.includes(brand),path+" shared wordmark and decorative local image");
  check(html.includes('<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg">'),path+" scalable favicon");
  check(html.includes('<meta name="theme-color" content="#090b15">'),path+" theme color");
  check(html.includes('<nav class="primary-nav" aria-label="Main navigation">'),path+" primary navigation");
  check(html.includes('class="nav-planner" href="/tools/deployment-planner/"'+(path==="tools/deployment-planner/index.html"?' aria-current="page"':"")+'>'),path+" planner navigation state");
 }
 const icon=files["favicon.svg"];
 check(icon.includes('viewBox="0 0 64 64"')&&!/<(?:text|style|script|image|use|foreignObject)\b/i.test(icon),"Font-independent favicon");
 check(!/https?:\/\//i.test(icon.replace('http://www.w3.org/2000/svg','')),"No external favicon resources");
 for(const name of ["weights","kv","runtime","free"])check(files["index.html"].includes('class="legend-'+name+'"')&&files["style.css"].includes('.legend-'+name+'{'),"Memory legend "+name);
 check(files["style.css"].includes(".header-inner .primary-nav{flex-basis:100%}"),"Responsive header navigation");
 return count;
}
console.log("Brand and header checks:",auditBrand(files));

function auditHomepageConsistency(files,math,workbench){
 let count=0;
 const check=(ok,message)=>{if(!ok)throw Error(message);count++;};
 const home=files["index.html"],css=files["style.css"],ids=Object.keys(math.definitions);
 check(home.includes('<strong>'+String(ids.length).padStart(2,"0")+'</strong> workbenches'),"Homepage workbench count");
 const presets=Object.values(workbench.presets).reduce((n,p)=>n+p.length,0);
 check(home.includes('<strong>'+presets+'</strong> example scenarios'),"Homepage preset count");
 const cards=[...home.matchAll(/<article class="tool-card"[^>]*>([\s\S]*?)<\/article>/g)].map(m=>m[1]);
 check(cards.length===ids.length-1,"One card for each standalone tool");
 const routes=[];
 for(const card of cards){
  const links=[...card.matchAll(/<a\b[^>]*href="([^"]+)"/g)];
  check(links.length===1,"One tab stop per tool card");
  const route=links[0][1];
  routes.push(route);
  check(ids.some(id=>id!=="deployment-planner"&&route==="/tools/"+id+"/"),"Valid card route");
  check(card.includes('<h3>')&&card.includes('aria-label="Open '),"Visible heading and named link");
 }
 check(new Set(routes).size===cards.length,"Unique card destinations");
 for(const id of ["tools","methodology"])check(home.includes('id="'+id+'" tabindex="-1"'),"Focusable section "+id);
 for(const [path,html] of Object.entries(files).filter(([p])=>p.endsWith(".html")))check(html.includes('<a href="/#tools">All tools</a></footer>'),path+" footer links to tool directory");
 const x=workbench.defaults("gpu-memory"),r=math.calculate("gpu-memory",x);
 check(home.includes(x.parameters+'B model · '+x.bits+'-bit · '+x.context/1024+'K context · '+x.sequences+' sequence'),"Illustrative workload");
 check(home.includes('class="console-value">'+r.total.toFixed(2)+' <small>GiB</small>'),"Illustrative total");
 check(home.includes(x.available+' GiB usable memory'),"Illustrative available memory");
 for(const [name,value] of [["weights",r.weights],["kv",r.kv],["runtime",x.reserve],["free",r.remaining]]){
  const html=home.match(new RegExp('class="legend-'+name+'">[^<]+<b>([^<]+)</b>'));
  check(html&&html[1]===value.toFixed(2),"Illustrative component "+name);
  if(name!=="free"){
   const width=css.match(new RegExp('\\.segment-'+name+'\\{width:([0-9.]+)%'));
   check(width&&Math.abs(Number(width[1])-Number(value.toFixed(2))/x.available*100)<0.001,"Illustrative segment "+name);
  }
 }
 return count;
}
console.log("Homepage consistency checks:",auditHomepageConsistency(files,math,workbench));
