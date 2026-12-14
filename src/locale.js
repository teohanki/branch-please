/* Locale packs are kept separate from state transitions, commands and learning fixtures. */
const projectName='Branch, Please!'
const localeKey='versions-language-1'
const availableLocales={ru:{name:'Русский',ready:true},en:{name:'English',ready:true},
 'zh-Hans':{name:'简体中文',ready:false},es:{name:'Español',ready:true},fr:{name:'Français',ready:true},
 'pt-BR':{name:'Português (Brasil)',ready:true},de:{name:'Deutsch',ready:true},ja:{name:'日本語',ready:false},
 id:{name:'Bahasa Indonesia',ready:false},tr:{name:'Türkçe',ready:false}}
// Wide-reach languages first (approximate global L1 + L2 usage, not country of origin).
const languageOrder=['en','zh-Hans','es','fr','pt-BR','ru','id','de','ja','tr']
const languageMatch=(tag,choices)=>{
 const value=String(tag||'').toLowerCase()
 if(value.startsWith('zh')&&choices.includes('zh-Hans'))return 'zh-Hans'
 if(value.startsWith('pt')&&choices.includes('pt-BR'))return 'pt-BR'
 return choices.find(code=>value===code.toLowerCase()||value.startsWith(code.toLowerCase()+'-'))
}
const browserLanguage=(choices,preferred=globalThis.navigator?.languages?.length?globalThis.navigator.languages:[globalThis.navigator?.language])=>
 preferred.map(tag=>languageMatch(tag,choices)).find(Boolean)||'en'
const supportedInterface=()=>languageOrder.filter(code=>availableLocales[code]?.ready)
let chosenLocale='auto'
try{const remembered=localStorage.getItem(localeKey);if(availableLocales[remembered]?.ready)chosenLocale=remembered}catch{}
let uiLanguage=chosenLocale==='auto'?browserLanguage(supportedInterface()):chosenLocale
function applyLocaleToDocument(){
 document.documentElement.lang=uiLanguage
 document.title=projectName+' · '+localizeValue('Практика Git')
 if(typeof aboutText!=='undefined'&&Object.hasOwn(aboutText,uiLanguage))aboutLang=chosenLocale==='auto'?browserLanguage(languageOrder):uiLanguage
}
function setLanguage(lang){
 if(lang!=='auto'&&!availableLocales[lang]?.ready)return
 chosenLocale=lang
 uiLanguage=lang==='auto'?browserLanguage(supportedInterface()):lang
 if(uiLanguage!=='ru')readLocalePacks()
 applyLocaleToDocument()
 try{localStorage.setItem(localeKey,lang)}catch{}
 paint()
}
globalThis.addEventListener?.('languagechange',()=>{
 if(chosenLocale==='auto'&&!busy)setLanguage('auto')
})
const uiCatalog=Object.create(null)
let localePacksRead=false
function readLocalePacks(){
 if(localePacksRead)return
 const packs=document.querySelector('#interface-locales')
 if(!packs)return
 localePacksRead=true
 try{
  const localeData=JSON.parse(packs.content.textContent)
  for(const name of Object.keys(availableLocales)){
   if(Object.hasOwn(localeData,name)&&localeData[name]&&typeof localeData[name]==='object')
    uiCatalog[name]=Object.assign(Object.create(null),localeData[name])
  }
 }catch(e){console.warn('Could not read the interface locale.',e)}
}
const localeAttrs=['aria-label','placeholder','title','alt']
const unchangedSelector='code,pre,script,style,textarea,[data-original-copy], [lang]'
function localizeValue(text,lang=uiLanguage){
 const entry=uiCatalog[lang]?.[text]
 if(typeof entry==='string')return entry
 return text
}
function displayFeedback(command,output){
 if(uiLanguage==='ru'||!output||/^(cat |ls(?: |$)|pwd$|git (?:diff(?: |$)|log(?: |$)|reflog(?: |$)|status --short$|status --ignored$|branch$|stash list$))/.test(command))
   return output
 return output.split('\n').map(line=>localizeValue(line)).join('\n')
}
function displayMessage(n){
 const t=message(n)
 return originalIds?.has(n.oid)?localizeValue(t):t
}
function formatUi(pattern,values){
 return localizeValue(pattern).replace(/\{([A-Za-z]+)\}/g,(tag,k)=>Object.hasOwn(values,k)?String(values[k]):tag)
}
function localizeMarkup(html,lang=uiLanguage){
 if(lang==='ru'||!uiCatalog[lang])return html
 const t=document.createElement('template');t.innerHTML=html
 const walking=document.createTreeWalker(t.content,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT)
 let current
 while((current=walking.nextNode())){
  if(current.nodeType===Node.ELEMENT_NODE){
   if(current.closest(unchangedSelector))continue
   for(const name of localeAttrs){
    const value=current.getAttribute(name)
    if(value)current.setAttribute(name,localizeValue(value,lang))
   }
  }else if(!current.parentElement?.closest(unchangedSelector)){
   const raw=current.nodeValue,needle=raw.trim()
   if(needle){
    const result=localizeValue(needle,lang)
    if(result!==needle)current.nodeValue=raw.replace(needle,()=>result)
   }
  }
 }
 return t.innerHTML
}
function settingsLanguage(){
 const list=supportedInterface().map(code=>[code,availableLocales[code]])
 if(list.length<2)return ''
 return '<label>'+localizeValue('Язык интерфейса')+
  '<select aria-label="'+esc(localizeValue('Язык интерфейса'))+'" onchange="setLanguage(this.value);settings()">'+
  '<option value="auto" '+(chosenLocale==='auto'?'selected':'')+'>'+esc(localizeValue('По умолчанию: русский'))+'</option>'+
  list.map(([code,v])=>'<option value="'+code+'" lang="'+code+'" '+(chosenLocale===code?'selected':'')+'>'+esc(v.name)+'</option>').join('')+'</select></label>'
}
