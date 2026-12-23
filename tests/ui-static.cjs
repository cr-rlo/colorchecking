// No browser dependency. These checks validate markup, assets and key theme color pairs.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const css=fs.readFileSync(path.join(root,"css/style.css"),"utf8");
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,"duplicate IDs");
for(const m of html.matchAll(/\bhref="#([^"]+)"/g))assert(ids.includes(m[1]),"broken anchor: "+m[1]);
for(const m of html.matchAll(/\b(?:src|href)="((?:css|js)\/[^"?]+)/g))assert(fs.existsSync(path.join(root,m[1])),"missing asset "+m[1]);
for(const id of ["bgHex","textHex","imageUpload"])assert(new RegExp('id="'+id+'"[^>]*aria-label=').test(html),id+" accessible label");
assert(/class="skip-link"/.test(html));
assert(/prefers-reduced-motion:reduce/.test(css));
const uploadRule=css.match(/\.upload-area input\s*\{([^}]+)}/)[1];
assert(!/display\s*:\s*none/.test(uploadRule),"file input must remain focusable");
const context=vm.createContext({ColorCheck:{}});
vm.runInContext(fs.readFileSync(path.join(root,"js/color.js"),"utf8"),context);
const contrast=context.ColorCheck.color.getContrastRatio;
const themeVars=selector=>Object.fromEntries([...css.match(selector)[1].matchAll(/--([\w-]+):\s*(#[\da-fA-F]{6})\s*;/g)].map(m=>[m[1],m[2]]));
const light=themeVars(/:root\s*\{([^}]+)}/);
const dark={...light,...themeVars(/\[data-theme="dark"\]\s*\{([^}]+)}/)};
for(const theme of [light,dark]){
  for(const fg of ["text","muted","accent-text","success","danger"])for(const bg of ["bg","surface","soft"]){
    const value=contrast(theme[fg],theme[bg]);
    assert(value>=4.5,fg+"/"+bg+" "+value);
  }
  for(const fg of ["control-border","focus-ring"])for(const bg of ["bg","surface","soft"]){
    assert(contrast(theme[fg],theme[bg])>=3,fg+"/"+bg);
  }
  assert(contrast("#ffffff",theme.primary)>=4.5,"button contrast");
}
console.log("PASS: anchor navigation, unique IDs, script paths, accessible names, keyboard-visible upload, reduced motion and 44 theme contrast pairs");
