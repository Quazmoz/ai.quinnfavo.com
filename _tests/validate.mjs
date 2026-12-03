import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const read = path => readFileSync(new URL('../'+path, import.meta.url),'utf8');
const html=read('index.html'), css=read('style.css'), icon=read('favicon.svg');
const approved=[
  "https://chatgpt.com/overview/",
  "https://claude.com/product/overview",
  "https://gemini.google.com/",
  "https://github.com/features/copilot",
  "https://ollama.com/",
  "https://muse.ai/",
  "https://hark.com/",
  "https://manus.im/",
  "https://github.com/Quazmoz/ai.quinnfavo.com/issues"
];
function validate(html,css,icon,approved){
 const check=(condition,message)=>{if(!condition)throw new Error(message)};
 check(!/<(?:script|iframe|frame|object|embed|form|input|button|base|video|audio|img|svg|source)\b/i.test(html),"Unexpected active element");
 check(!/\son[a-z]+\s*=|\sstyle\s*=|\ssrc(?:set|doc)?\s*=|javascript:|data:|http-equiv\s*=\s*["']refresh/i.test(html),"Unexpected active attribute or URL");
 check(html.includes("default-src 'none'")&&html.includes("script-src 'none'")&&html.includes("form-action 'none'")&&html.includes("base-uri 'none'"),"CSP missing");
 check((html.match(/<h1\b/g)||[]).length===1&&html.includes('name="google-site-verification"')&&html.includes('name="description"'),"SEO metadata missing");
 const links=[...html.matchAll(/<a href="([^"]+)" rel="noopener noreferrer">/g)].map(m=>m[1]);
 check(links.length===approved.length&&new Set(links).size===approved.length&&links.every(x=>approved.includes(x)),"Unexpected or missing external link");
 check((html.match(/<a\b/gi)||[]).length===links.length,"Unreviewed anchor markup");
 const hrefs=[...html.matchAll(/\shref="([^"]+)"/g)].map(m=>m[1]);
 check(hrefs.length===approved.length+3&&hrefs.every(x=>approved.includes(x)||["https://ai.quinnfavo.com/","style.css","favicon.svg"].includes(x)),"Unreviewed resource URL");
 check((html.match(/<link\b/gi)||[]).length===3&&html.includes('<link rel="stylesheet" href="style.css">')&&html.includes('<link rel="icon" type="image/svg+xml" href="favicon.svg">')&&html.includes('<link rel="canonical" href="https://ai.quinnfavo.com/">'),"Unreviewed link element");
 check(!/@import|url\s*\(/i.test(css),"External CSS dependency");
 check(!/<(?:script|image|use|foreignObject)\b|\shref\s*=|\son[a-z]+\s*=/i.test(icon),"Unexpected SVG dependency");
}
validate(html,css,icon,approved);
for(const bad of [html.replace('</body>','<script>alert(1)</script></body>'),html.replace(approved[0],'https://unreviewed.invalid/'),html.replace('</body>','<img src="https://unreviewed.invalid/"></body>'),html.replace("script-src 'none'","script-src 'self'"),html.replace('</body>','<form></form></body>')]) assert.throws(()=>validate(bad,css,icon,approved));
assert.throws(()=>validate(html,css+'@import "https://unreviewed.invalid";',icon,approved));
for (const [retired, replacement] of [["https://www.canva.com/","https://muse.ai/"],["https://www.adobe.com/products/firefly.html","https://hark.com/"],["https://www.deepl.com/","https://manus.im/"]]) {
  assert.ok(!html.includes(retired), 'Retired destination remains published');
  assert.ok(html.includes(replacement), 'Replacement destination missing');
  assert.throws(() => validate(html.replace(replacement, retired), css, icon, approved));
}
console.log('Directory security regression checks passed');
