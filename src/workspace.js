const fresh=()=>({at:1,done:Array(lessons.length).fill(false),attempts:Object.fromEntries(lessons.slice(1).map((_,i)=>[i+2,[]])),best:{},misses:{},inputs:{},resolutions:{},conflictRules:2,legacyConflictJournal:false,lite:false})
let comparing=false,card=null,editSaved=false,prediction=null
let s=fresh(),storage=true,page=0,time='18:00',level=0,mode='play',pane=0,fold=false,cmd='',answer='',preview='',history=[],note=''
const keyName='versions-lab-1'
const progressType='versions-git-progress'
const maxBackupBytes=4*1024*1024
let pendingBackup=null
dlg.addEventListener('close',()=>{awardName=''})
function normalizeProgress(data){
 if(!data||typeof data!=='object'||!Number.isInteger(data.at)||data.at<1||data.at>lessons.length||
    !Array.isArray(data.done)||data.done.length<4||data.done.length>lessons.length||
    !data.done.every(t=>typeof t==='boolean'))throw new Error('В файле нет совместимого прогресса «Версий».')
 const out=fresh()
 for(const id of [39,46]){
  const copy=data.resolutions?.[id]
  if(typeof copy==='string'&&copy.length<=2000)out.resolutions[id]=copy
 }
 if(routeAllowed(data.routeAt))out.routeAt=data.routeAt
 out.at=data.at // Ignore retired lite flag on both load and backup import.
 out.done=data.done.concat(Array(lessons.length-data.done.length).fill(false))
 out.legacyConflictJournal=out.done[38]===true&&Array.isArray(data.attempts?.[39])&&data.attempts[39].length>0&&(data.conflictRules!==2||data.legacyConflictJournal===true)
 if(awardEligible(out)&&validFinish(data.finish))out.finish=data.finish
 if(routeAwardEligible(out)&&validRouteFinish(data.routeFinish))out.routeFinish=data.routeFinish
 if(data.amendVariant===1)out.amendVariant=1
 if(Number.isFinite(data.lastAmendPassed)&&data.lastAmendPassed>0&&data.lastAmendPassed<=Date.now()&&out.done[17])out.lastAmendPassed=data.lastAmendPassed
 for(let i=1;i<=data.done.length;i++){
  const records=data.attempts?.[i], inputs=data.inputs?.[i], best=data.best?.[i], misses=data.misses?.[i]
  if(i>=2){
   if(!Array.isArray(records)||!records.every(entry=>{
    if(!Array.isArray(entry)||entry.length!==2)return false
    const [x,t]=entry
    return typeof x==='string'&&x.length<=4096&&(['cli','play'].includes(t)||(i===6&&t==='edit'&&x.startsWith('edit-conflict:'))||(i===13&&t==='mixed'&&/^patch-select:\d+(,\d+)*$/.test(x)))
   }))throw new Error('Повреждён журнал одного из уроков.')
   out.attempts[i]=records
  }
  if(best!==undefined){if(i<3||![1,2,3].includes(best)||!out.done[i-1])throw new Error('Повреждены отметки прохождения.');out.best[i]=best}
  if(inputs!==undefined){if(!Array.isArray(inputs)||!inputs.every(x=>typeof x==='string'&&x.length<=4096))throw new Error('Повреждена история команд.');out.inputs[i]=inputs}
  if(Number.isInteger(misses)&&misses>=0)out.misses[i]=misses
 }
 for(const k of ['previous','startTitle'])if(typeof data[k]==='string'&&data[k].length<=80)out[k]=data[k]
 return out
}
let knownProgress=null,staleProgress=false
try{
 knownProgress=localStorage.getItem(keyName)
 if(knownProgress)s=normalizeProgress(JSON.parse(knownProgress))
}catch{storage=false}
function flagStaleProgress(){
 staleProgress=true;storage=false
 if($('#storageError'))return
 const box=document.createElement('div')
 box.id='storageError';box.setAttribute('role','alert')
 box.textContent='Другая вкладка уже сохранила прогресс. Эта вкладка его не перезапишет.'
 const reload=document.createElement('button');reload.type='button';reload.textContent='Обновить вкладку'
 reload.addEventListener('click',()=>location.reload())
 box.append(reload);document.body.prepend(box)
}
window.addEventListener('storage',e=>{
 if(e.storageArea===localStorage&&(e.key===keyName||e.key===null)&&e.newValue!==knownProgress)flagStaleProgress()
})
function makeBackup(){
 return JSON.stringify({format:progressType,version:1,theme,language:chosenLocale,progress:s})
}
function exportProgress(){
 const file=new Blob([makeBackup()],{type:'application/json'})
 if(file.size>maxBackupBytes){$('#backup-status').textContent='Файл больше 4 МБ. Сначала сократи историю очень длинных попыток.';return}
 const url=URL.createObjectURL(file),link=document.createElement('a')
 link.href=url;link.download='versions-progress.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
 $('#backup-status').textContent=localizeValue('Копия сохранена локально. Этот файл можно открыть в другой сборке игры.')
}
function parseBackup(raw){
 const entry=JSON.parse(raw)
 if(entry?.format!==progressType||entry.version!==1)throw new Error('Это не копия прогресса «Версий» поддерживаемой версии.')
 return {progress:normalizeProgress(entry.progress),theme:Object.hasOwn(options,entry.theme)?entry.theme:'auto',language:entry.language==='auto'||availableLocales[entry.language]?.ready?entry.language:chosenLocale}
}
async function inspectBackup(file){
 if(!file)return
 pendingBackup=null
 try{
  if(file.size>maxBackupBytes)throw new Error('Файл больше 4 МБ.')
  pendingBackup=parseBackup(await file.text())
  const n=pendingBackup.progress.done.filter(Boolean).length
  pop('Заменить текущий прогресс?', '<p>В копии пройдено задач: '+n+'. Текущие результаты будут заменены, а не объединены.</p>'+B('Не заменять','progressTools()','soft')+B('Восстановить из файла','applyBackup()','main','data-backup-apply'))
 }catch(e){$('#backup-status').textContent=localizeValue(e instanceof SyntaxError?'Файл не удалось прочитать как копию прогресса.':e.message)}
}
function applyBackup(){
 if(!pendingBackup||busy||staleProgress)return
 s=pendingBackup.progress;const t=pendingBackup.theme,language=pendingBackup.language;pendingBackup=null
 selectTheme(t);setLanguage(language);save();dlg.close();go(0)
}
function progressTools(){
 pendingBackup=null
 pop('Прогресс', '<p>Сохрани копию перед обновлением игры или перенеси её в другой браузер. Файл остаётся на устройстве.</p>'
   +B('Скачать копию','exportProgress()','main','data-backup-export')
   +'<label class="backup-input">Выбрать файл прогресса<input type="file" accept=".json,application/json" onchange="inspectBackup(this.files[0])" data-backup-input></label>'
   +'<p id="backup-status" role="status"></p>'+B('Сбросить прогресс','confirmReset()','soft'))
}
function save(){
 noteFinish()
 if(staleProgress)return
 try{
  if(localStorage.getItem(keyName)!==knownProgress){flagStaleProgress();return}
  const next=JSON.stringify(s)
  if(next!==knownProgress)localStorage.setItem(keyName,next)
  knownProgress=next;storage=true
 }
 catch{
  storage=false
  if(!$('#storageError')){
   const warning=document.createElement('div')
   warning.id='storageError';warning.setAttribute('role','alert')
   warning.textContent='Браузер не смог сохранить прогресс. Не закрывай страницу.'
   document.body.prepend(warning)
  }
 }
}
function rememberMiss(){s.misses[page]=(Number(s.misses[page])||0)+1;save()}
function replayLesson(n){
 if(busy||staleProgress||!n||!routeAllowed(n))return
 if(!s.done[n-1]&&s.attempts[n]?.length&&!confirm('Заменить текущую попытку новой?'))return
 if(n===39)s.legacyConflictJournal=false
 if(n>=2){delete s.resolutions[n];s.misses[n]=0;s.attempts[n]=[]}
 s.inputs[n]=[]
 if(dlg.open)dlg.close()
 go(n)
}
function complete(n){s.done[n-1]=true;save()}
function reset(){if(busy||staleProgress)return;s=fresh();dlg.close();go(0)}
function licenses(){pop('Лицензии','<pre>'+esc($('#licenses').content.textContent)+'</pre>')}
function repeat(){
 if(busy)return
 if(!done&&s.attempts[page].length&&!dlg.open){pop('Начать заново?','<p>Текущая попытка сбросится. Лучший результат останется.</p>'+main('Повторить','repeat()'));return}
 if(page===39)s.legacyConflictJournal=false
 dlg.close();delete s.resolutions[page];s.misses[page]=0;s.attempts[page]=[];s.inputs[page]=[];go(page)
}
async function go(n){
 if(busy||!routeAllowed(n))return
 busy=true
 try{
  if(page!==n){hintPage=n;hintCount=0}
  page=n;deskView=defaultDesk(n);historyExpanded=false;comparing=false;time='18:00';editSaved=false;prediction=null;fold=false;cmd=answer=preview=note='';pane=0;card=null;history=Array.isArray(s.inputs[n])?s.inputs[n].filter(x=>typeof x==='string'):[];cursor=history.length;draftLine=''
  if(n&&routeGroupFor(n)>=0)s.routeAt=n
  if(n===4&&!s.attempts[4].length)s.startTitle=s.previous||'Новое время встречи'
  if(n===1)await seed()
  if(n>=2){
   await seed()
   let start=performance.now()
   for(const [x,t] of s.attempts[n]){
    if(performance.now()-start>28){await new Promise(resolve=>setTimeout(resolve,0));start=performance.now()}
    if(x==='edit:20'||x==='edit:19')await changeWork(Number(x.slice(-2)),true)
    else await operation(x,t,true)
   }
   if(n===19)sandboxBody=await read(sandboxFile)
   level=Number(stagedFile(names[0]));if(page===2)await readHours()
   preview=selected?await inspect(selected,comparing?headOid:null):''
   if(s.attempts[n].length)log.push(localizeValue('Попытка восстановлена.'))
   if(n!==24&&n!==25&&(n!==16||boot.initialized))await operation('git status --short','play')
  }
  save();paint();window.scrollTo(0,0)
 }catch(e){console.error(e);page=0;paint();pop('Не удалось открыть задачу','<p>'+esc(e.message)+'</p><p>Журнал остался в браузере. Сохрани копию перед повтором.</p>'+B('Копия прогресса','progressTools()','soft')+B('Начать попытку заново','replayLesson('+n+')'))}
 finally{busy=false}
}
async function send(x,source='play'){
 if(busy||!x.trim())return
 const wasDone=done,prevSelection=selected,wasFolded=fold
 if(source==='cli'&&x.length>4096){note=localizeValue('Команда слишком длинная.');paint('#cmd');return}
 busy=true;note=''
 if(source==='cli'){cmd='';if($('#cmd'))$('#cmd').value='';history.push(x);cursor=history.length;s.inputs[page]=history;save()}
 try{
  card=null
  if(page===2&&/^(git add|git restore)/.test(x.trim()))prediction=null
  const line=x.trim(),action=source==='cli'?terminalAction(line):line
  const start=log.length
  await operation(action,source)
  if(action!==line&&log.length>start)log[start]=log[start].replace(/^[^\n]*/,()=>'$ '+line)
  if(!wasDone&&done&&page===18){s.lastAmendPassed=Date.now();save()}

  if(x.trim().startsWith('git commit'))answer=''
  if(prevSelection!==selected||comparing||!preview)preview=selected?await inspect(selected,comparing?headOid:null):''
  level=Number(stagedFile(names[0]));if(page===2)await readHours()
 }catch(e){note=localizeValue(e.message);if(page>2&&!done)rememberMiss();log.push('$ '+x+'\n'+note)}
 finally{
  busy=false;fold=source==='cli'?false:wasFolded
  paint(source==='cli'&&(wasDone||!done)?'#cmd':null)
  if(!wasDone&&done&&$('.won'))$(paperDesk()?'.won':'.brief').scrollIntoView({block:'start'})
  else if(note&&source==='play'&&$('.warn'))$('.warn').scrollIntoView({block:'nearest'})
  else if(source==='play'&&$('.branch-result,.extra-result'))$('.branch-result,.extra-result').scrollIntoView({block:'nearest'})
  else if(problem&&source==='play'&&$('.repair'))$('.repair').scrollIntoView({block:'nearest'})
  else if(source==='cli')$('#cmd')?.scrollIntoView({block:'nearest'})
 }
}
async function choose(oid){
 if(busy)return
 busy=true
 try{preview=await inspect(oid,comparing?headOid:null);selected=oid;historyExpanded=true;paint('#g'+short(oid))}
 finally{busy=false}
}
function switchMode(v){
 mode=v;deskView=defaultDesk(page);fold=false;card=null;paint(v==='cli'?'#cmd':null)
 if(v==='cli')$('#cmd').scrollIntoView({block:'nearest'})
}
function tile(f,index){
 const i=names.indexOf(f.file),label=index?'Снять с подготовки':'Подготовить'
 const drags=mode==='play'&&i>=0
 const tag=index?'Убрать из индекса':'В индекс'
 const recommended=!done&&mode==='play'&&!index&&f.file===target()&&(page===3||page===4)
 const delta=index?f.stagedDiff:f.diff
 return `<div ondragover="if(event.dataTransfer.types.includes('application/x-action'))event.preventDefault()" ondrop="dropCard(event,${i},${index})" class="tile ${recommended?'next-file':''} ${card===Number(index)?'aim':''} ${index?'inIndex':''}" ${drags?`draggable="true" ondragstart="event.dataTransfer.setData('text/plain','${i}')"`:''}>
 <div class="row">${drags?B(ic('file')+'<code>'+esc(f.file)+'</code>',"viewObject("+i+","+index+")",'object'):('<code>'+ic('file')+' '+esc(f.file)+'</code>')}${drags?B(tag,'applyFile('+i+','+index+')','fileAction '+(recommended?'primary-file-action':''),'aria-label="'+label+' '+f.file+'"'):''}</div>
 ${delta.split('\n').map(l=>'<code class="'+(l.startsWith('+')?'add':l.startsWith('-')?'del':'')+'">'+esc(l)+'</code>').join('')}</div>`
}
async function viewObject(i,index){
 if(busy)return
 if(card!==null){
  if(card===Number(index))applyFile(i,index)
  else {note='Выбери файл в выделенной области.';paint()}
  return
 }
 const file=names[i]
 const text=index?await blob(view.find(f=>f.file===file).indexOid):await read(file)
 pop(file,'<p>'+(index?'Содержимое индекса':'Рабочий файл')+'</p><pre>'+esc(text||'Пустой файл')+'</pre>'+B(index?'Снять с подготовки':'Подготовить','dlg.close();applyFile('+i+','+index+')','main'))
}
function dropCard(e,i,index){
 const k=e.dataTransfer.getData('application/x-action')
 if(!k)return
 e.preventDefault();e.stopPropagation()
 if(mode==='play'&&i>=0&&k===String(Number(index)))applyFile(i,index)
 else{note='Эта карточка применяется к файлам в другой области.';paint()}
}
function deck(){
 if(mode!=='play'||!dirty().length&&!staged().length)return ''
 const cards=[['plus','Подготовить','add'],['minus','Снять','restore --staged']]
 return '<div class="deck">'+cards.map(([icon,name,op],i)=>B(ic(icon)+'<span>'+name+'<code>'+op+'</code></span>','card=card==='+i+'?null:'+i+';note="";paint()','op','draggable="true" ondragstart="event.dataTransfer.setData(\'application/x-action\',\''+i+'\')" aria-pressed="'+(card===i)+'" '+((i?staged():dirty()).length?'':'disabled'))).join('')+'</div><small class="cue">'+(card===null?'Нажми на файл или перенеси на него карточку.':'Выбери выделенный файл. Повторное нажатие отменит выбор карточки.')+'</small>'
}
function applyFile(i,index){send((index?'git restore --staged ':'git add ')+names[i])}
function dropFile(e,toIndex){
 e.preventDefault();e.currentTarget.classList.remove('over')
 const data=e.dataTransfer.getData('text/plain')
 if(!/^[012]$/.test(data)||mode!=='play')return
 const file=names[data]
 if((toIndex?dirty():staged()).some(f=>f.file===file))send((toIndex?'git add ':'git restore --staged ')+file)
}
function zone(index){
 const files=index?staged():dirty()
 return `<section class="zone" ondragover="event.preventDefault();this.classList.add('over')" ondragleave="this.classList.remove('over')" ondrop="dropFile(event,${index})"><h3>${index?'Индекс':'Рабочие файлы'} <small>${files.length}</small></h3>${files.map(f=>tile(f,index)).join('')||'<small class="empty">'+(index?(mode==='play'?'Перетащи файл сюда или нажми «В индекс»':'Пока пусто'):'Нет других изменений')+'</small>'}</section>`
}
function branchControl(){
 let branch=''
 if(page===4&&mode==='play'&&!done){
  const x=!refs.has('draft')?'git switch -c draft':current==='draft'?'git switch main':'git switch draft'
  branch=B(ic('hist')+(x.includes('-c')?'Создать и открыть draft':'Перейти в '+x.split(' ').pop()),"send('"+x+"')",'branch')
 }
 return branch
}
function mergeWorkspace(){
 const active=mode==='play'&&!done
 return '<p class="merge-copy"><strong>main</strong> · Новое время встречи<br><strong>invite</strong> · Текст приглашения</p>'
   +(active?'<div class="merge-target" ondragover="if(event.dataTransfer.types.includes(\'application/x-merge\'))event.preventDefault()" ondrop="mergeDrop(event)">'+B(ic('hist')+' Слить invite в main',"send('git merge invite')",'branch','draggable="true" ondragstart="event.dataTransfer.setData(\'application/x-merge\',\'invite\')"')+'<small>Нажми карточку или перенеси её на main в графе.</small></div>':'')
   +(done?'<p class="merge-result">В main есть и новое время, и приглашение. Загляни в коммит с двумя родителями.</p>':'')
}
function mergeDrop(e){
 if(page!==5||done||mode!=='play')return
 if(e.dataTransfer.getData('application/x-merge')==='invite'){e.preventDefault();send('git merge invite')}
}
function conflictWorkspace(){
 const active=pendingMerge, play=mode==='play'
 const one=act=>B(act==='add'?'Подготовить файл':act==='finish'?'Завершить слияние':'Отменить слияние',act==='add'?"send('git add meeting.txt')":act==='finish'?"send('git merge --continue')":"send('git merge --abort')",act==='abort'?'soft':'main','data-conflict="'+act+'"')
 const intro='<p class="merge-copy"><strong>main</strong> · Новое время<br><strong>invite</strong> · Новый зал</p>'
 if(!active)return intro+(mergeMiss?'<p role="alert" class="merge-result">'+esc(mergeNotice)+'</p>'+B('Повторить попытку','repeat()','soft','data-conflict="retry"'):done?'<p class="merge-result">'+esc(mergeNotice)+'</p>':(mergeNotice?'<p role="status">'+esc(mergeNotice)+'</p>':'')+(play?B(ic('hist')+' Начать слияние',"send('git merge invite')",'branch','data-conflict="begin"'):'<p>Начни в терминале. Команда доступна в справке.</p>'))
 const seeded=active.edited&&!marker.test(conflictText)?conflictText.split('\n')[1]:'Начало __:00 · Зал _'
 return '<section class="conflict-panel"><p class="merge-copy"><strong>Git остановился.</strong> Обе ветки меняют строку 2 в <code>meeting.txt</code>.</p>'
 +'<div class="conflict-sides"><div><small>main · время</small><code>19:00 · зал 4</code></div><div><small>invite · зал</small><code>18:00 · зал 7</code></div></div>'
 +'<form class="conflict-form" onsubmit="event.preventDefault();send(\'edit-conflict:\'+this.elements.line.value.trim(),\'edit\')"><label for="conflict-line">Согласованная строка</label><input id="conflict-line" name="line" value="'+esc(seeded)+'" required maxlength="45" spellcheck="false"><button class="main">Сохранить строку</button></form>'
 +(active.stale?'<p role="status">Файл снова изменился. В индексе осталась предыдущая версия.</p>':active.staged?'<p role="status">Правка в индексе. Заверши слияние.</p>':active.edited?'<p role="status">Строка сохранена. Подготовь файл.</p>':'')
 +(play?'<div class="conflict-actions">'+(active.edited&&(!active.staged||active.stale)?one('add'):active.staged?one('finish'):'')+one('abort')+'</div>':'')
 +'<details class="conflict-markers"><summary>'+ (active.edited?'Посмотреть текущий файл':'Файл с маркерами Git') +'</summary><pre>'+esc(conflictText)+'</pre></details></section>'
}
function historyWorkspace(){
 const choice=nodes.find(n=>n.oid===selected)
 const action=page===7?'Отменить выбранный коммит':'Перенести выбранный коммит'
 const verb=page===7?'revert':'cherry-pick'
 const context=page===7?'В обсуждении решили оставить 19:00. Самый новый коммит добавил идеи: их нужно сохранить.':'Приглашение уже есть в main. Забери только правку про пропуск из invite.'
 return '<p class="merge-copy">'+context+'</p>'
  +(historyResult?'<p role="'+(historyWrong?'alert':'status')+'" class="merge-result">'+esc(historyResult)+'</p>':'')
  +(historyWrong?B('Повторить попытку','repeat()','soft','data-history="retry"'):
    !done&&choice?'<p class="history-selection"><small>Выбран на графе</small><strong>'+esc(displayMessage(choice))+'</strong><code>'+short(choice.oid)+'</code></p>'
      +(mode==='play'?B(ic('hist')+' '+action,"send('git "+verb+" "+short(choice.oid)+"')",'branch','data-history="apply"'):'<p>Введи команду с хешем, указанным в графе. Команда доступна в справке.</p>'):'')
}
function stashWorkspace(){
 const q=stashState, time=current==='invite'?'17:00':!q.saved?'20:00':'19:00'
 const command=!q.saved?'git stash push':!q.visited?'git switch invite':current==='invite'?'git switch main':'git stash pop'
 const label={'git stash push':'Отложить черновик','git switch invite':'Открыть invite','git switch main':'Вернуться в main','git stash pop':'Вернуть черновик'}[command]
 return '<p class="history-selection"><small>Рабочий файл · '+esc(current)+'</small><strong>meeting.txt</strong><code>'+time+'</code></p>'
  +(q.saved?'<p class="merge-result" role="status">Черновик с 20:00 лежит отдельно, в stash.</p>':'')
  +(done?'<p class="merge-result">20:00 снова в файле. Коммиты не изменились.</p>':mode==='play'?B(ic('stack')+' '+label,"send('"+command+"')",'branch','data-stash="next"'):'<p>Пользуйся терминалом. Команды для черновика есть в справке.</p>')
}
function rebaseWorkspace(){
 const q=rebaseState
 return '<p class="history-selection"><small>Новая основа · main</small><strong>Согласовано новое время</strong><code>'+short(q.base)+'</code></p>'
  +'<p class="history-selection"><small>Твоя правка · draft</small><strong>Добавлены идеи команды</strong><code>'+short(q.original)+(q.rewritten?' → '+short(q.rewritten):'')+'</code></p>'
  +(done?'<p role="status">Правка сохранилась, хеш изменился. Открой граф и найди новую связь.</p>':
    mode==='play'?B(ic('hist')+' Перенести draft поверх main',"send('git rebase main')",'branch','data-rebase="apply"'):
    '<p>Перенеси текущую ветку через терминал. Команда доступна в справке.</p>')
}
function teamWorkspace(){
 const q=teamState,tracking=refs.get('origin/main')
 const next=q.merged?'git push origin main':q.fetched?'git merge origin/main':'git fetch origin'
 const label=q.merged?'Отправить общий результат':q.fetched?'Объединить обе правки':'Получить правку коллеги'
 const compare='<div class="history-selection"><small>Твоя ветка · main</small><code>'+short(headOid)+'</code></div>'+
  '<div class="history-selection"><small>Последние полученные данные · origin/main</small><code>'+short(tracking)+'</code>'+(!q.pushed&&tracking!==q.remote?'<small class="team-stale">Есть более свежая правка</small>':'')+'</div>'+
  '<div class="history-selection"><small>Ветка коллег · учебный origin</small><code>'+short(q.pushed?headOid:q.remote)+'</code></div>'
 const copy=teamCopy?'<p>Отдельная копия team-copy · <code>'+short(teamCopy.tip)+'</code> · файлов: '+teamCopy.files.length+'</p>':''
 const extra=mode==='play'?'<details class="team-extra"><summary>Копирование и pull</summary><div class="partial-buttons">'
  +(!teamCopy?B('Создать отдельную копию',"send('git clone origin team-copy')",'soft','data-team="clone"'):'')
  +(!done&&!q.merged?B('Получить и объединить за раз',"send('git pull --no-rebase origin main')",'soft','data-team="pull"'):'')
  +'</div>'+copy+'</details>':copy
 const test=!q.rejected&&!q.fetched&&mode==='play'?B('Попробовать отправить сейчас',"send('git push origin main')",'soft','data-team="reject"'):''
 return '<p class="merge-copy">Офлайн-репозиторий: команды не обращаются к GitHub.</p>'+compare+
  (q.notice?'<p role="status" class="merge-result">'+esc(q.notice)+'</p>':'')+
  (done?'':mode==='play'?B(ic('hist')+' '+label,"send('"+next+"')",'branch','data-team="next"')+test:
    '<p>Введи команды в терминале. Справочник доступен рядом.</p>')+extra
}
function examWorkspace(){
 const requirements=rehearsalChecklist()
 const statuses=view.filter(f=>f.staged||f.dirty).map(f=>{
  const cmd=f.staged?'git restore --staged ':'git add ', label=f.staged?'Снять с подготовки':'В индекс'
  return '<div class="exam-file"><div><code>'+esc(f.file)+'</code><small>'+(f.staged?'Подготовлен':'Рабочий файл')+'</small></div>'
   +(mode==='play'&&!done?B(label,"send('"+cmd+f.file+"')",'soft','data-exam-file="'+esc(f.file)+'"'):'')+'</div>'
 }).join('')
 const commitForm='<form class="save" onsubmit="event.preventDefault();makeCommit()"><input id="msg" aria-label="Сообщение коммита" maxlength="80" placeholder="Что изменилось?" value="'+esc(answer)+'" oninput="answer=this.value" required><button class="main">Коммит</button></form>'
 const opts=[
  ...(exam.newBranch?[[current==='main'?'Рабочая ветка':'Основная ветка','git switch '+(current==='main'?exam.newBranch:'main')]]:[['Создать рабочую ветку','git switch -c release']]),
  ['Получить правку коллеги','git fetch origin'],['Объединить с origin/main','git merge origin/main'],
  ...(exam.newBranch?[['Объединить с рабочей веткой','git merge '+exam.newBranch]]:[]),
  ['Отправить main','git push origin main'],['Отменить коммит, оставить правки','git reset --soft HEAD~1']]
 const controls=opts.map(([title,cmd])=>B(title,"send('"+cmd+"')",'soft','data-exam-command="'+esc(cmd)+'"')).join('')
 return requirements+rehearsalFiles()+(statuses||'<p class="merge-copy">Нет незакоммиченных изменений.</p>')
  +(exam.notice?'<p role="status" class="merge-result">'+esc(exam.notice)+'</p>':'')
  +(!done&&mode==='play'?(staged().length?commitForm:'')+'<details class="exam-tools"><summary>Команды проекта</summary><div>'+controls+'</div></details>':'')
}
function fileTile(name,action,active,attrs='',missing=false,stamp=''){
 const ext=/\.([a-z0-9]{1,6})$/i.exec(name)?.[1]?.toUpperCase()||'TXT'
 const paper='<svg viewBox="0 0 60 68" aria-hidden="true" focusable="false"><path class="file-shadow" d="M14 7h20l15 15v36a5 5 0 0 1-5 5H14a5 5 0 0 1-5-5V12a5 5 0 0 1 5-5Z"/><path class="file-paper" d="M12 4h21l15 15v36a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Z"/><path class="file-flap" d="M33 5v10a4 4 0 0 0 4 4h10Z"/><path class="file-fold" d="M15 30h24M15 36h20M15 42h24M15 48h14"/></svg>'
 return B('<span class="file-glyph">'+paper+'<span class="file-extension" aria-hidden="true">'+esc(ext)+'</span></span><code>'+esc(name).replaceAll('_','_<wbr>')+'</code>'+(stamp?'<time class="tile-stamp">'+esc(stamp)+'</time>':''),action,'explorer-file'+(missing?' is-missing':''),'aria-pressed="'+active+'" aria-label="'+esc(name+(missing?' · удалён в уроке':''))+'" title="'+esc(name)+'" '+(missing?'disabled ':'')+attrs)
}
function filePreview(name,copy){
 return '<div class="explorer-preview"><div class="explorer-preview-head">'+ic('file')+'<code>'+esc(name)+'</code><span class="file-preview-status">Открыт</span></div><pre class="intro-preview">'+esc(copy)+'</pre></div>'
}
function toolsView(){
 const branch=branchControl()
 return `<section class="files" id="desk-panel-files"><div class="row"><h2 tabindex="-1">${folderGlyph} Файлы</h2><code>${current?ic('hist'):''}${esc(current||(headOid?'HEAD '+short(headOid):'Без Git'))}</code></div>${fileAddress(page===24||page===25?introLab.open:'')}${branch}${indexMeter()}
 ${paperDesk()?'':deskError()}
 ${page>=66?workshopPanel():page>=63?routeFreePanel():page>=59?routeTagPanel():page>=54?routeStashPanel():page===53?routeSearchPanel():page===52?routeWorkflowPanel():page>=49?routeRepairPanel():page>=47?routeRewritePanel():page>=45?routeRemotePanel():page>=40?routeIndexPanel():page>=38?routeMergePanel():page>=32?branchRoutePanel():page>=30?roomPanel():page>=24?introPanel():page>=22?restorePanel():page>=20?extraPanel():page===19?sandboxWorkspace():page===18?amendWorkspace():page===17?reviewWorkspace():page===16?bootWorkspace():page===15?pathsWorkspace():page===14?recoveryWorkspace():page===13?patchWorkspace():page===12?examWorkspace():page===11?teamWorkspace():page===10?rebaseWorkspace():page===9?stashWorkspace():page>=7?historyWorkspace():page===6?conflictWorkspace():page===5?mergeWorkspace():zone(false)+zone(true)}
 ${page===24||page===25?coachMarkup():''}
 ${mode==='play'&&staged().length&&page!==12&&page!==18&&page<20&&!(page===13&&(picker||!patchHasGoal()))?`<form class="save" onsubmit="event.preventDefault();makeCommit()"><input id="msg" aria-label="Сообщение коммита" maxlength="80" placeholder="Что изменилось?" value="${esc(answer)}" oninput="answer=this.value" required><button class="main">Коммит</button></form>`:''}
 </section>`
}
function makeCommit(){
 const quote=answer.includes('"')?"'":'"'
 if(answer.includes(quote)||!answer.trim()){note='Введи сообщение без вложенных кавычек.';paint('#msg');return}
 send('git commit -m '+quote+answer+quote)
}
function explainRepair(){
 if(headOid!==mistakeOid||!current){
  pop('Проверь HEAD','<p>Сейчас HEAD не указывает на ветку с ошибочным коммитом. Найди его на графе и вернись на нужную ветку, прежде чем отменять коммит.</p>')
  return
 }
 pop('Что произошло?',`<p>Git записал содержимое индекса. Выбери новый коммит на графе и проверь, какие строки туда вошли.</p>
 <p>Пока коммит только у тебя, можно вернуть указатель текущей ветки на один шаг назад. Правки останутся в индексе, и ты сможешь заново выбрать файлы.</p>
 <p><code>git reset --soft HEAD~1</code></p>${mode==='play'?B('Вернуть правки в индекс',"dlg.close();send('git reset --soft HEAD~1')",'main'):''}`)
}
const tips=[
 [],
 ['Нажми на время во второй строке и прибавь к нему один час.'],
 ['Сравни три значения после подготовки файла.','В терминале попробуй git add meeting.txt.'],
 ['Какая правка нужна всей команде? Сравни строки со знаками − и +.','Коммит сохранит то, что сейчас в индексе. Сравни его содержимое с целью.','Проверь, остались ли личные мысли только в рабочем файле.'],
 ['HEAD отмечает твоё текущее положение. Куда он должен указывать перед сохранением заметок?','Новая ветка сначала указывает на тот же коммит. Важно, какая ветка сдвинется при записи.','Сравни вершины веток. Где должны быть заметки и где нужно закончить работу?'],
 ['Проверь, что HEAD стоит на main. Слияние изменяет текущую ветку.','После слияния у нового коммита будет две связи: одна к прежней вершине main и одна к invite.'],
 ['Менялись разные значения, но они стоят в одной строке. Git не может выбрать итог за тебя.','Сначала сохрани согласованную строку в файле, потом добавь её в индекс. Сохранение файла само по себе не снимает конфликт.'],
 ['Открой изменения коммитов: не обязательно отменять самый новый.','Отменяющий коммит добавляется после вершины main. Старые коммиты и их правки не исчезают.'],
 ['Ветка invite содержит несколько правок. Нам нужна только строка про пропуск.','На main должен появиться новый коммит, а ветка invite не сдвинется.'],
 ['Черновик ещё не готов к коммиту. Его можно временно положить отдельно от истории ветки.','После просмотра invite сначала вернись на main. Только там у черновика совпадёт исходная версия.'],
 ['Переносит коммиты текущей ветки. Ты уже на draft, поэтому main останется на месте.','Сверь граф: родителем твоего нового коммита должна стать текущая вершина main.'],
 ['origin/main показывает то, что твоя копия знает об общей ветке. Получение обновляет эту отметку, но не двигает твою main.','Чтобы отправка прошла, общий коммит коллеги должен быть предком твоей main. Объедини обе правки.'],
 ['Сравни рабочий файл с индексом. Не всё изменённое нужно отправлять.','Сверь граф: в будущей общей истории должны встретиться рабочий коммит и правка коллеги.','Если черновик попал в твой последний коммит на отдельной ветке, мягкая отмена оставит обе правки в индексе.'],
 ['Две правки в одном файле можно подготовить по отдельности.','Проверь, что в индексе есть новое время, а заметка осталась в рабочем файле.'],
 ['git log показывает достижимые коммиты ветки. git reflog помнит недавние перемещения HEAD.','Найди запись о пандусе и создай на том коммите ветку rescue. Затем возьми из неё только памятку.'],
 ['pwd показывает текущую папку. ls выводит её содержимое. cd меняет папку.','Путь может содержать пробелы: возьми его целиком в кавычки. cat читает файл, не меняя его.'],
 ['git init создаёт метаданные Git, но не создаёт коммит.','Задай локальные имя и адрес. Затем создай .gitignore с именем черновика и проверь, что он не попадёт в индекс.'],
 ['Сравнение main...proposal покажет изменения ветки после общей точки.','Если черновик уже в единственном локальном коммите, мягко отмени его и сними с подготовки только личный файл.'],
 ['Замена подходит для последнего локального коммита, пока коллеги не начали от него работать.','После amend сравни хеши и родителя. Личная запись должна остаться в рабочем файле.'],
 ['Меняй файл в редакторе и сравни его с индексом.','Попробуй создать ветку и сделать разные коммиты. Песочница сохраняется отдельно.']
]
function rawGuide(){return `<p>Индекс хранит подготовленную версию. Коммит записывает снимок в историю. Выбор точки показывает разницу с родителем и не перемещает HEAD.</p>
 <h3>Команды практики</h3><p><code>git status [--short]</code> — состояние файлов. В кратком выводе слева индекс, справа рабочие файлы.<br><code>git diff</code> — правки вне индекса.<br><code>git diff --staged</code> — правки в индексе.<br><code>git add meeting.txt</code> — подготовить файл. Можно указать notes.txt или точку для всех правок.<br><code>git restore --staged notes.txt</code> — снять с подготовки.<br><code>git commit -m "Новое время"</code> — записать снимок.<br><code>git log --oneline</code> — история текущей ветки.<br><code>git branch</code> — список веток.</p>
 <h3>Часть файла</h3><p><code>git add -p agenda.txt</code> — выбрать фрагменты файла. <code>y</code> включает фрагмент, <code>n</code> пропускает, <code>q</code> в уроке отменяет выбор, пока он не подтверждён целиком.</p>
 <h3>Файлы и пути</h3><p><code>pwd</code> — текущая папка; <code>ls</code> — список файлов; <code>cd docs</code> — войти в папку, <code>cd ..</code> — подняться на уровень; <code>cat &quot;План встречи.txt&quot;</code> — прочитать файл с пробелом в имени.</p>
 <h3>Метки и поиск ошибки</h3><p><code>git tag</code> — список меток.<br><code>git tag v1.0 хеш</code> — поставить метку на версию.<br><code>git tag -d v1.0</code> — удалить локальную метку, не коммит.<br><code>git bisect start</code> — начать поиск.<br><code>check хеш</code> — учебная проверка освещения, не команда Git.<br><code>git bisect good хеш</code> / <code>git bisect bad хеш</code> — отметить исправную или сломанную версию.<br><code>git bisect reset</code> — вернуться к исходной ветке.</p>
 <h3>Первый репозиторий</h3><p><code>git init -b main</code> — создать Git в текущей папке. <code>git config user.name &quot;Git Student&quot;</code> и <code>git config user.email student@example.invalid</code> — настроить учебного автора. <code>printf 'draft.txt\\n' &gt; .gitignore</code> — записать правило учебного игнорирования. <code>git status --ignored</code> — проверить скрытый файл. Если черновик уже в индексе, <code>git rm --cached draft.txt</code> уберёт только запись индекса.</p>
 <h3>Запрос на проверку</h3><p><code>git diff main...proposal</code> — сравнить ветку с общей точкой. Запрос создаётся на площадке, а не командой Git. В этой игре запрос локальный и ничего не отправляет.</p>
 <h3>Уточнение коммита</h3><p><code>git commit --amend --no-edit</code> — создать замену последнему коммиту из текущего индекса. Родитель тот же, хеш новый. Общую историю так не меняй без согласования.</p>
 <h3>Восстановление</h3><p><code>git reflog</code> — посмотреть перемещения HEAD в учебном журнале. <code>git branch rescue хеш</code> — поставить ссылку на найденный коммит. <code>git restore --source rescue -- guide.txt</code> — взять только рабочий файл из этой версии.</p>
 <h3>Эксперименты с ветками</h3><p><code>git branch topic</code> — создать ветку.<br><code>git switch topic</code> — перейти.<br><code>git switch -c topic</code> — создать и перейти.<br><code>git switch main</code> — вернуться.<br><code>git switch --detach хеш</code> — осмотреть коммит вне ветки.<br><code>git merge invite</code> — начать слияние с invite. В уроке конфликта: <code>git add meeting.txt</code> — подготовить исправление, <code>git merge --continue</code> — завершить слияние, <code>git merge --abort</code> — отменить.</p>
 <h3>Одна правка из истории</h3><p><code>git revert хеш</code> — создать новый коммит, отменяющий выбранную правку. Здесь поддерживается один изменённый текстовый файл без пересечений. <code>git log --oneline --all</code> — увидеть обе ветки, <code>git cherry-pick хеш</code> — перенести один коммит на текущую ветку.</p><h3>Отложенная правка</h3><p><code>git stash push</code> — отложить незакоммиченную правку, <code>git stash list</code> — увидеть черновик, <code>git stash pop</code> — вернуть его после возвращения на чистую main.</p><h3>Перенос ветки</h3><p><code>git rebase main</code> — создать копии коммитов текущей ветки поверх main. Здесь поддерживается один чистый перенос без конфликта. Это меняет хеши, поэтому не переписывай чужую общую ветку без согласования.</p><h3>Командная работа</h3><p><code>git clone origin team-copy</code> — создать отдельную офлайн-копию. <code>git fetch origin</code> — получить коммиты и обновить origin/main. <code>git pull --no-rebase origin main</code> — получить и затем объединить. <code>git merge origin/main</code> — добавить полученную правку в main. <code>git push origin main</code> — отправить объединённый результат. В уроке origin находится в памяти браузера: реальная сеть не используется.</p><small>Локальный isomorphic-git. Учебная строка принимает ограниченный набор команд. Вывод сокращён и переведён. В практике ошибка меняет историю. Команда git reset --soft HEAD~1 возвращает указатель на родителя твоего коммита, сохраняя индекс.</small>`
}
function guide(){
 const source=document.createElement('template');source.innerHTML=rawGuide()
 const children=[...source.content.children]
 const first='<div class="guide-intro"><p>Здесь собраны примеры команд Git. В каждом уроке работает только часть из них. Подсказка у цели объясняет, что доступно сейчас.</p>'+B('Знакомство с игрой','showWelcome(0)','soft','data-guide-tour')+'</div>'+
  '<details><summary>Как получить звёзды</summary><p>За решение в игре ты получишь одну звезду, за сочетание игры и команд — две, за самостоятельную работу в терминале — три. Просмотр истории, подсказки и отклонённые команды не влияют на оценку. При повторе сохраняется лучший результат.</p></details><details><summary>Как редактировать из терминала</summary><p>Учебная команда <code>write ИМЯ "текст"</code> заменяет текст файла. В анкете и списке она добавляет строку. Для переноса строки набери <code>\\n</code>. Это команда игры, её нет в Git.</p></details><div class="guide-basics">'+[['Рабочий файл','То, что сейчас лежит в папке.'],['Индекс','То, что попадёт в следующий коммит.'],['Коммит','Сохранённая версия с сообщением.']].map(([title,copy])=>'<div><strong>'+title+'</strong><p>'+copy+'</p></div>').join('')+'</div>'
 const groups=[]
 for(let i=1;i<children.length;i++){
  const heading=children[i]
  if(heading.tagName!=='H3')continue
  const p=children[i+1]
  if(p?.tagName!=='P')continue
  const entries=[]
  let command='',explanation=''
  const close=()=>{if(command)entries.push([command,explanation.trim()]);command='';explanation=''}
  for(const node of p.childNodes){
   if(node.nodeName==='BR')close()
   else if(node.nodeName==='CODE'){
    const joined=command&&(!explanation.trim()||/^[,;и]+$/u.test(explanation.trim()))
    if(joined){command+=' / '+node.textContent;explanation=''}
    else{close();command=node.textContent}
   }else explanation+=node.textContent
  }
  close()
  const details='<div class="command-list">'+entries.map(([cmd,description])=>
    '<div class="command-entry"><code>'+esc(cmd)+'</code>'+(description?'<p>'+esc(description)+'</p>':'')+'</div>').join('')+'</div>'
  groups.push('<details class="guide-group" '+(groups.length===0&&page>2&&innerWidth>720?'open':'')+'><summary><span>'+esc(heading.textContent)+'</span><span class="guide-count">'+entries.length+'</span></summary>'+details+'</details>')
 }
 const note=children.at(-1)?.tagName==='SMALL'?children.at(-1).outerHTML:''
 pop('Справка',first+'<div class="guide-list">'+groups.join('')+'</div>'+note,'guide')
}
function rewards(){pop('Звёзды за практику',(s.best[3]?'<p>✓ Точный выбор файла</p>':'')+(s.best[4]?'<p>✓ Первая ветка</p>':'')+'<p>★ Игровые действия<br>★★ Игра и команды<br>★★★ Только команды</p><p>Учитываем подготовку целевого файла, создание коммита и нужные операции с ветками. Если снять файл с подготовки, будет учтена следующая подготовка.</p><p>Подсказки, просмотр истории, ошибки и проверки не снижают результат. Можно повторять задания. Сохраняется лучший результат.</p>')}
function brief(leadOnly=false){
 const intro=page>=66?(done?workshopLab.guide:details[page-1]):page>=63?upstreamPrompt(page):page>=59?(done?routeTagLab.notice:upstreamPrompt(page)):page>=54?(done?routeStashLab.notice:upstreamPrompt(page)):page===53?(done?routeSearchLab.notice:upstreamPrompt(page)):page===52?(done?routeWorkflowLab.notice:upstreamPrompt(page)):page>=49?(done?routeRepairLab.info:upstreamPrompt(page)):page>=47?(done?routeRewriteLab.info:upstreamPrompt(page)):page>=45?(done?routeRemoteLab.notice:upstreamPrompt(page)):page>=40?(done?routeIndexLab.info:upstreamPrompt(page)):page>=38?(done?routeMergeLab.info:upstreamPrompt(page)):page>=32?(done?branchLab.info:upstreamPrompt(page)):page>=30?(done?roomLab.info:upstreamPrompt(page)):page>=24?(done?introLab.info:upstreamPrompt(page)):page>=22?(done?labRestore.info:details[page-1]):page>=20?(done?labExtra.info:details[page-1]):page===19?'Отдельное место для экспериментов: правки, ветки и коммиты без оценки.':page===18?(done?'Локальный коммит заменён, его родитель не изменился.':'В последнем коммите не хватает важной строки. Добавь её, но не личную запись и не новый дочерний коммит.'):page===17?(done?'Запрос подготовлен. В main ничего не изменилось.':'Ветка готова к проверке только если в сравнении есть схема входа, но нет личной заметки.'):page===16?(done?'Первый коммит создан. Git игнорирует личный черновик.':'Сделай из обычной папки репозиторий. Сохрани описание и правило игнорирования, но не черновик.'):page===15?(done?'План сохранён. Личный черновик не попал в историю.':'Найди обновлённый план в docs. Сохрани его, но не черновик.'):page===14?(done?'Потерянный коммит доступен через rescue. Свежая запись на main сохранена.':'Найди потерянную версию памятки. Верни её в main, не теряя новую запись о дежурном.'):page===13?(done?'Время изменилось в коммите. Личная заметка осталась в рабочем файле.':'В повестке два изменения. Сохрани в истории только новое время, а заметку оставь на диске.'):page>=3&&done?(page===12?'В общей истории есть обе нужные правки. Черновик остался только у тебя.':page===11?'Своя правка и правка коллеги теперь в общей истории.':page===10?'У коммита draft теперь новый родитель и новый хеш. История main не изменилась.':page===9?'Черновик снова в рабочем файле. Обе ветки остались на прежних коммитах.':page===8?'Новый коммит содержит только перенесённую правку.':page===7?'История не переписана: поверх прежних коммитов добавился отменяющий.':page===6?'Обе правки сохранены в одном коммите. Ветка invite не менялась.':page===5?'На графе у нового коммита две линии. По ним можно вернуться к обеим исходным версиям.':page===4?'Дальше соберём изменения из двух веток в одну.':'Проверь, как изменится история, если сохранить ещё и заметки. Результат задания уже сохранён.'):['','Сначала измени один файл. Потом сравни его с версией в истории.','Выбери, какую версию файла Git должен сохранить.','Сохрани новое время встречи. Оставь личные заметки вне коммита.','Создай ветку draft. Сохрани в ней заметки отдельным коммитом и вернись в main.','В main перенесли встречу, в invite написали приглашение. Объедини обе правки в main.','В main перенесли встречу, в invite сменили зал. Сохрани обе правки в main.','Исправь ошибочное время встречи, но не удаляй более свежие идеи команды.','Перенеси в main только добавление пропуска. Черновики из invite оставь в исходной ветке.','Загляни в invite и вернись к черновику на main. Коммит для этого не нужен.','В main появилось согласованное время. Перенеси свой коммит в draft поверх новой вершины main.','Ты изменил время, коллега уточнил вход. Отправь в общий репозиторий обе правки.','Команда обновляет маршрут. Собери согласованный выпуск и проверь, что черновик не попал в историю.'][page]
 const task=learningStep()
 const heading=`<div class="lesson-head"><h1 tabindex="-1">${lessons[page-1]}</h1><div class="lesson-goal${done?' goal-done':''}"><span class="goal-label">${ic(done?'ok':'file')}${page===19?'Практика':done?'Результат':'Задание'}</span>${missionCopy(intro,!done&&page!==19)}</div></div>`
 const lead=routeCrumb(page)+heading
 if(leadOnly)return '<div class="desk-heading">'+routeCrumb(page)+'<div class="lesson-head"><h1 tabindex="-1">'+esc(lessons[page-1])+'</h1></div>'+paperFlight+'</div>'
 const mission=paperDesk()?'<section class="mission-card" aria-labelledby="mission-heading"><h2 id="mission-heading">'+ic(done?'ok':'file')+(done?'Задание пройдено':page>=63&&page<=65?'Свободная практика':'Твое задание')+'</h2><div class="lesson-goal">'+missionCopy(intro,!done)+ '</div>'+missionNext()+missionSuccess()+'</section>':''
 return `<aside><div class="brief">${paperDesk()?'':lead}
 ${mission}
 ${starterTrack()}
 ${paperDesk()||page===24||page===25?'':routeTeachingCue()}
 ${page===24||page===25?'':coachMarkup()}
 ${learningStepView(task)}
 ${!task&&!done&&page>=19&&page<66&&page!==24&&page!==25?B(ic('book')+'<span>Разбор задачи</span>',page===19?'openLessonHelp()':page>=63?'routeFreeHelp()':page>=59?'routeTagHelp()':page>=54?'routeStashHelp()':page===53?'routeSearchHelp()':page===52?'routeWorkflowHelp()':page>=49?'routeRepairHelp()':page>=47?'routeRewriteHelp()':page>=45?'routeRemoteHelp()':page>=40?'routeIndexHelp()':page>=38?'routeMergeHelp()':page>=32?'branchRouteHelp()':page>=30?'roomHelp()':page>=24?'introHelp()':page>=22?'restoreHelp()':'extraHelp()','coach-help','data-lesson-help aria-label="Как выполнить"'):''}
 </div></aside>`
}
// Keep the next action first in DOM order for existing win focus and keyboard use.
function lessonFinish(){
 const advance=main(page===3?'К части файла':page===13?'К карте':page===15?'К первому репозиторию':page===16?'К веткам':page===4?'К слиянию':page===5?'К конфликтам':page===6?'К отмене':page===7?'К переносу':page===8?'К карте':page===9?'К перебазированию':page===10?'К командной работе':page===11?'К запросу на проверку':page===17?'К карте':page===14?'К уточнению коммита':page===18?'К итоговому проекту':page===22?'К старой версии':page===24?'К уроку с копиями':page>=23&&routeNext(page)?'Следующий уровень':'К карте',workshopIds.includes(page)?'go(0)':page>=23?'go('+routeNext(page)+')':page===22?'go(23)':courseOrder[courseOrder.indexOf(page)+1]?'go('+courseOrder[courseOrder.indexOf(page)+1]+')':'go(0)')
 const retry=B('Повторить урок','replayLesson('+page+')','soft','data-replay-won')
 const award=routeAwardEligible(s)?B('Получить сертификат',"nameCertificate('route')",'soft certificate-link'):''
 const next=page>=22&&page<63?routeNext(page):0
 const destination=next?'<span class="finish-destination">'+esc(formatUi('Дальше · {lesson}',{lesson:localizeValue(upstreamTitle(next))}))+'</span>':''
 const rating=['','Игровые действия','Смешанное решение','Через терминал'][score()]
 return '<div class="won lesson-finish">'+
  '<div class="finish-heading"><strong id="finish-status" role="status">'+ic('ok')+'<span>Задание пройдено</span></strong>'+
  '<small><span class="finish-stars" role="img" aria-label="'+esc(formatUi('{score} из 3 звёзд',{score:score()}))+'">'+('★'.repeat(score()))+'</span> '+rating+' · '+formatUi('Лучший результат: {score} из 3',{score:s.best[page]})+'</small></div>'+
  (fieldnotesMarkup()||routeTakeaway())+
  '<div class="finish-footer">'+destination+'<div class="won-actions">'+advance+award+retry+'</div></div></div>'
}
function work(){
 const ordinal=courseOrder.indexOf(page)+1
 const progress=page>=19||page===12||workshopIds.includes(page)?'':'<div class="lesson-progress-strip" role="progressbar" aria-label="'+esc(localizeValue('Прогресс курса'))+'" aria-valuenow="'+courseOrder.filter(n=>s.done[n-1]).length+'" aria-valuemin="0" aria-valuemax="'+courseOrder.length+'">'+
  '<div class="lesson-progress-track"><i style="width:'+Math.round(courseOrder.filter(n=>s.done[n-1]).length/courseOrder.length*100)+'%"></i></div><span>'+esc(formatUi('Урок {current} из {total}',{current:ordinal,total:courseOrder.length}))+'</span></div>'
 if(page<3)return '<main class="space onboarding student-onboarding">'+progress+brief()+'<section class="work"><div class="board">'+(page===1?edit():indexView())+'</div></section></main>'
 return `<main class="space lab learning-player ${mode}${paperDesk()?' paper-desk':''}${page===24||page===25?' first-run':''}" data-lesson="${page}" data-guide-focus="${learningStep()?.focus||''}" data-desk-view="${deskView}">${progress}${paperDesk()?brief(true):''}${brief()}<section class="work">
 ${done?lessonFinish():''}
 ${problem?'<div role="alert" class="repair"><span><strong>Коммит создан.</strong> '+esc(problem)+'</span>'+B('Разобрать ошибку','explainRepair()','soft')+'</div>':''}
 ${paperDesk()?deskTabs()+studioStatus()+deskError()+(page===39&&routeMergeLab.pending&&!done?routeTeachingCue():''):''}<div class="rail"><span class="work-context">${ic('stack')} <strong>Рабочее пространство</strong></span>
 <span class="current-branch"><small>${current?'Ветка':headOid?'Выбранный коммит':'Git'}</small><code>${esc(current||(headOid?short(headOid):'нет репозитория'))}</code></span></div>
 ${page===24||page===25?'':'<nav class="lesson-jumps" aria-label="К рабочей области">'+(nodes.length?B(ic('hist')+'Граф','jumpToGraph()'):'')+B(ic('term')+'Терминал','focusTerminal()','jump-to-terminal')+'</nav>'}
 <div class="surface">${toolsView()}${diagram()}</div>
 ${consoleView()}</section></main>`
}
if(uiLanguage!=='ru')readLocalePacks()
applyLocaleToDocument()
paint()
