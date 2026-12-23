/* Dependency-free regression tests. Run: node tests/regression.cjs */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
class Element {
  constructor() {
    this.value = ""; this.children = []; this.style = {setProperty(){}};
    this.dataset = {}; this.checked = false; this.listeners = {};
    this.classList = {add(){},remove(){},toggle(){}};
  }
  addEventListener(event, cb){ (this.listeners[event]??=[]).push(cb); }
  async fire(event, fields={}) { for(const cb of this.listeners[event]||[]) await cb({target:this,preventDefault(){},...fields}); }
  setAttribute(name,value){this[name]=value;}
  append(...children){this.children.push(...children);}
  appendChild(child){this.children.push(child);return child;}
  replaceChildren(...children){this.children=children;}
  set innerHTML(value){this.children=[];}
  scrollIntoView(){} focus(){} showModal(){this.open=true;} close(){this.open=false;this.fire("close");}
  click(){return this.fire("click");}
}
const elements = new Map([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new Element()]));
assert.equal(elements.size,[...html.matchAll(/id="([^"]+)"/g)].length);
const $ = id => {assert(elements.has(id),"Missing DOM element: "+id);return elements.get(id);};
for(const [id,value] of Object.entries({bgColor:"#7657e8",textColor:"#ffffff",bgHex:"#7657E8",textHex:"#FFFFFF",paletteBase:"#7657E8",themeMode:"light",recommendationTarget:"4.5"}))$(id).value=value;
$("paletteSync").checked=true;
const purposes=["presentation","document","web","poster"].map(p=>Object.assign(new Element(),{dataset:{purpose:p}}));
const generated=["analogous","complementary","triadic"].map(p=>Object.assign(new Element(),{dataset:{palette:p}}));
const store=new Map();
const localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
const document={getElementById:$,createElement:()=>new Element(),documentElement:new Element(),body:new Element(),
  querySelectorAll:sel=>sel==="button[data-purpose]"?purposes:sel===".save-generated"?generated:[]};
const window={addEventListener(){},print(){window.printed=true;},prompt(){}};
const ctx=vm.createContext({document,window,localStorage,navigator:{clipboard:{writeText:async()=>{}}},alert(){},confirm:()=>true,console});
const scripts=[...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)].map(m=>m[1]);
for(const filename of scripts)vm.runInContext(fs.readFileSync(path.join(root,filename),"utf8"),ctx,{filename});
const CC=ctx.ColorCheck;
const {color,engine,storage,backupData}=CC;
assert.equal($("contrastRatio").textContent,color.formatRatio(color.getContrastRatio("#7657E8","#FFFFFF")));
assert.equal($("themeRoles").children.length,9);
assert.equal($("analogousPalette").children.length,3);

async function main(){
  let themeCount=0,paletteCount=0;
  for(let r=0;r<256;r+=51)for(let g=0;g<256;g+=51)for(let b=0;b<256;b+=51){
    const base=color.rgbToHex(r,g,b);
    for(const threshold of [4.5,7]){
      for(const colors of Object.values(engine.createPalette(base,threshold)))for(const hex of colors){
        assert(engine.bestPair(hex).ratio>=threshold);paletteCount++;
      }
      for(const purpose of Object.keys(engine.designPurposes))for(const mode of ["light","dark"]){
        const theme=engine.buildTheme(base,mode,purpose,threshold);
        for(const [,bg,fg] of engine.designConfig(theme).pairs)assert(color.getContrastRatio(theme.roles[bg],theme.roles[fg])>=threshold);
        for(const graphic of engine.graphicsForTheme(theme))assert(graphic.ratio>=3);
        themeCount++;
      }
    }
  }
  $("bgHex").value="#777777";$("textHex").value="#FFFFFF";await $("bgHex").fire("change");
  assert.equal($("contrastRatio").textContent,color.formatRatio(color.getContrastRatio("#777777","#FFFFFF")));
  $("bgHex").value="#XX";
  await $("bgHex").fire("change");
  assert.equal($("bgHex").value,"#777777");
  assert($("hexMessage").textContent.includes("되돌렸어요"));
  $("bgHex").value="#123456";
  await $("bgHex").fire("keydown",{key:"Enter"});
  assert.equal($("bgColor").value,"#123456");
  assert.equal($("hexMessage").textContent,"");
  await $("swapColors").click();assert.equal($("bgHex").value,"#FFFFFF");
  $("recommendationTarget").value="7";await $("recommendationTarget").fire("change");
  for(const btn of purposes){
    await btn.click();
    assert.equal($("copyThemeCss").hidden,btn.dataset.purpose!=="web");
    await $("saveThemePalette").click();
    $("saveName").value="test-"+btn.dataset.purpose;
    await $("saveForm").fire("submit");
  }
  assert.equal(storage.repository.readCollection(true).length,4);
  assert(storage.repository.readCollection(true).every(p=>p.theme.threshold===7&&p.pairs.every(pair=>pair.ratio>=7)));
  await generated[0].click();$("saveName").value="유사색";await $("saveForm").fire("submit");
  await $("saveContrast").click();$("saveName").value="대비";await $("saveForm").fire("submit");
  await $("addCustomColor").click();await $("saveCustomPalette").click();$("saveName").value="직접";await $("saveForm").fire("submit");
  CC.image.renderExtractedColors(["#123456","#ABCDEF"]);await $("saveImagePalette").click();$("saveName").value="이미지";await $("saveForm").fire("submit");
  const original=storage.repository.readCollection(true);
  assert.equal(original.length,8);
  const json=JSON.stringify(backupData.buildPaletteBackup(original));
  const parsed=backupData.parsePaletteBackup(json);
  assert.equal(parsed.length,8);
  assert.equal(backupData.mergePaletteBackup(original,parsed).skipped,8);
  const conflict=backupData.mergePaletteBackup([{id:parsed[0].id,name:parsed[0].name,type:"custom",colors:["#000000"]}],parsed);
  assert.equal(conflict.added,8);assert.equal(conflict.renamed,1);
  assert.equal(backupData.mergePaletteBackup(conflict.items,parsed).added,0);
  assert.throws(()=>backupData.parsePaletteBackup("{"));
  assert.throws(()=>backupData.parsePaletteBackup(JSON.stringify({...JSON.parse(json),version:2})));
  storage.repository.writeCollection([]);
  await CC.backup.importPaletteBackup({size:Buffer.byteLength(json),text:async()=>json});
  assert.equal(storage.repository.readCollection(true).length,8);
  const saved=localStorage.getItem(storage.COLLECTION_KEY);
  await CC.backup.importPaletteBackup({size:3,text:async()=>"{xx"});
  assert.equal(localStorage.getItem(storage.COLLECTION_KEY),saved);
  await CC.backup.importPaletteBackup({size:Buffer.byteLength(json),text:async()=>json});
  assert.equal(localStorage.getItem(storage.COLLECTION_KEY),saved);
  const themeCard=$("savedPalettes").children.find(card=>card.children[0].children[0].textContent==="test-presentation");
  await themeCard.children[1].children[0].click();assert.equal($("themeRoles").children.length,9);
  await themeCard.children[1].children[1].click();assert.equal(storage.repository.readCollection().length,7);
  await $("themeToggle").click();assert.equal(document.documentElement.dataset.theme,"dark");assert.equal($("themeToggle")["aria-pressed"],"true");
  await $("printReport").click();assert(window.printed);
  const legacy=new Map([["colorcheck-palettes",JSON.stringify([{name:"old",analogous:["#000000","#FFFFFF"]}])]]);
  const repo=storage.createLocalRepository(()=>({getItem:k=>legacy.get(k)??null,setItem:(k,v)=>legacy.set(k,v)}));
  assert.equal(repo.readCollection(true).length,1);
  legacy.set(storage.COLLECTION_KEY,"broken");assert.throws(()=>repo.readCollection(true));
  assert.equal(CC.vision.simulateColorVision("#AABBCC","normal"),"#AABBCC");
  console.log("PASS:",themeCount,"design configurations,",paletteCount,"palette pairs");
  console.log("PASS: module initialization, input, mode switching, save/restore/delete, JSON merge/import, legacy storage, print and simulation");
}
main().catch(e=>{console.error(e);process.exitCode=1});
