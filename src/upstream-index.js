/*
 * Adapted from Oh My Git! levels/index: compare, new, change, reset, steps.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/index
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamIndex=[40,41,42,43,44]
const upstreamIndexMeta=[
 ['Как рассказать историю','Две ветки заканчиваются одинаково. Выбери историю, по которой проще восстановить события, и сохрани сработавший датчик дыма в этой ветке.'],
 ['Первый файл в индексе','Свеча пока только в рабочей папке. Подготовь ее и создай первый коммит.'],
 ['Новая версия свечи','Измени свечу, например цвет пламени. Обнови ее версию в индексе и сохрани коммит.'],
 ['Сними лишние правки','Все три свечи погашены и подготовлены. Сохрани в коммите только красную, не отменяя рабочие правки двух остальных.'],
 ['По одному событию','Измени все три предмета. Сохрани каждое изменение отдельным коммитом, чтобы по истории было понятно, что произошло.']
]
let routeIndexLab
const riBurn='Свеча горит.\n',riOut='Свеча погашена.\n',riBlue='Свеча горит синим пламенем.\n'
const riFiles=['red_candle','green_candle','blue_candle']
const riThree=['hammer','bottle','sugar_cube']
const riAlarm='Датчик дыма молчит.\n'
async function seedRouteIndex(){
 const q=routeIndexLab={name:'',files:[],copies:new Map(),drafts:new Map(),info:'',base:null,tip:null,commits:[],allChanged:false,retry:false}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const snap=async(title,patch)=>{
  for(const [name,copy] of Object.entries(patch)){await write(name,copy);await stage(name)}
  return commit(title)
 }
 if(page===40){
  q.base=await snap('Спокойная комната',{ball:'Тяжелый стеклянный шар.\n',book:'Книга стоит вертикально.\n',candle:riBlue,smoke_detector:riAlarm})
  await git.branch({...repo,ref:'all-at-once'})
  await switchTo('all-at-once')
  await snap('Все случилось сразу',{ball:'Шар коснулся книги.\n',book:'Книга упала.\n',candle:riOut})
  await git.branch({...repo,ref:'step-by-step',object:q.base})
  await switchTo('step-by-step')
  await snap('Шар покатился',{ball:'Шар коснулся книги.\n'})
  await snap('Книга упала',{book:'Книга упала.\n'})
  q.tip=await snap('Свеча погасла',{candle:riOut})
  await brDetach(q.base);await git.deleteBranch({...repo,ref:'main'})
 }else if(page===41)await write('candle',riBlue)
 else if(page===42)q.base=await snap('Горит синяя свеча',{candle:riBlue})
 else if(page===43){
  q.base=await snap('Все свечи горят',Object.fromEntries(riFiles.map(name=>[name,riBurn])))
  for(const file of riFiles){await write(file,riOut);await stage(file)}
 }else q.base=await snap('Три предмета',{hammer:'Молоток балансирует на рукоятке.\n',bottle:'В бутылке прозрачная жидкость.\n',sugar_cube:'Кубик сахара на столе.\n'})
 await snapshot();await riRefresh()
 q.name=page===40?'smoke_detector':q.files[0]||''
 originalIds=new Set(nodes.map(n=>n.oid));selected=baseOid=headOid;problem='';lastResult=0;successfulOid=null
 done=false;actions={};log=[]
}
async function riRefresh(){
 const q=routeIndexLab
 q.files=view.filter(f=>f.w).map(f=>f.file)
 q.copies=new Map(await Promise.all(q.files.map(async name=>[name,await read(name)])))
 if(!q.files.includes(q.name))q.name=q.files[0]||''
}
async function riChangedBetween(a,b){
 const files=new Set([...await git.listFiles({...repo,ref:a}),...await git.listFiles({...repo,ref:b})]),list=[]
 for(const file of files)if(await brContents(a,file)!==await brContents(b,file))list.push(file)
 return list
}
async function riWin(){
 const q=routeIndexLab
 if(!headOid||!q.commits.length||staged().length)return false
 const obj=(await git.readCommit({...repo,oid:headOid})).commit
 if(page===40){
  const text=await blob(headOid,'smoke_detector')
  return current==='step-by-step'&&obj.parent.join()===q.tip&&!dirty().length&&
   (await riChangedBetween(q.tip,headOid)).join()==='smoke_detector'&&
   /(сработал|зазвучал|пищит|запищал|сигнал|звонит|звенит|зазвонил|зазвенел)/iu.test(text)&&
   !/(молчит|нет сигнала|не\s+(?:сработ|зазвуч|пищ|запищ|сигнал|пода[её]т|изда[её]т|звон|звен|зазвон|зазвен))/iu.test(text)
 }
 if(page===41)return !obj.parent.length&&(await git.listFiles({...repo,ref:headOid})).join()==='candle'&&await blob(headOid,'candle')===riBlue&&!dirty().length
 if(page===42)return obj.parent.join()===q.base&&(await riChangedBetween(q.base,headOid)).join()==='candle'&&!dirty().length
 if(page===43)return obj.parent.join()===q.base&&(await riChangedBetween(q.base,headOid)).join()==='red_candle'&&
  await blob(headOid,'red_candle')===riOut&&await blob(headOid,'blue_candle')===riBurn&&await blob(headOid,'green_candle')===riBurn&&
  (await read('blue_candle'))===riOut&&(await read('green_candle'))===riOut
 if(q.commits.length!==3||dirty().length)return false
 const changes=new Set();let parent=q.base
 for(const oid of q.commits){
  const c=(await git.readCommit({...repo,oid})).commit
  if(c.parent.join()!==parent)return false
  const files=await riChangedBetween(parent,oid)
  if(files.length!==1||!riThree.includes(files[0])||changes.has(files[0]))return false
  changes.add(files[0]);parent=oid
 }
 return parent===headOid&&changes.size===3
}
async function routeIndexOperation(x,source,replaying){
 const q=routeIndexLab
 const editing=/^index-edit:([a-z_]{1,25}):(.*)$/s.exec(x)
 const adding=/^git add (\.|[a-z_]{1,25})$/.exec(x)
 const unstaging=/^git (?:restore --staged(?: --)?|reset(?: HEAD)?(?: --)?) ([a-z_]{1,25})$/.exec(x)
 const saving=/^git commit -m (["'])(.{1,80})\1$/.exec(x)
 const switching=/^git (?:switch|checkout) (all-at-once|step-by-step)$/.exec(x)
 let changed=false,move=false,out=''
 if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Нет правок для сохранения.':'')
 else if(x==='git branch'||x==='git branch --show-current')out=x.endsWith('--show-current')?(current||''):(await git.listBranches(repo)).map(n=>(n===current?'* ':'  ')+n).join('\n')
 else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:headOid?await git.log(repo):[]).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x.startsWith('cat ')){if(!q.copies.has(x.slice(4)))fail('Такого файла нет.');out=await read(x.slice(4))}
 else if(/^git diff(?: --(?:staged|cached))?$/.test(x))out=(x==='git diff'?dirty():staged()).map(f=>f.file+'\n'+(x==='git diff'?f.diff:f.stagedDiff)).join('\n')
 else if(/^git show :[a-z_]+$/.test(x)){const f=view.find(f=>f.file===x.slice(10));if(!f?.indexOid)fail('В индексе нет этого файла.');out=await blob(f.indexOid)}
 else if(done||q.retry)fail('Для новой попытки нажми «Начать заново».')
 else if(switching&&page===40){
  if(q.drafts.size||dirty().length||staged().length)fail('Сначала сохрани правки или отмени ввод.')
  await switchTo(switching[1]);changed=move=true
  out='Открыта ветка '+switching[1]+'.'
 }else if(editing){
  const [,file,raw]=editing,copy=raw.trimEnd()
  if(!q.copies.has(file)||!copy.trim()||copy.length>1600)fail('Напиши непустое описание файла (до 1600 символов).')
  if(q.copies.get(file)!==copy+'\n'){await write(file,copy+'\n');changed=true}
  q.drafts.delete(file)
  out='Рабочий файл изменен. В индексе осталась та версия, которую ты готовил.'
 }else if(adding){
  const items=adding[1]==='.'?dirty().map(f=>f.file):[adding[1]]
  if(items.some(n=>!q.copies.has(n)||q.drafts.has(n)))fail('Сначала запиши текст в существующий файл.')
  for(const file of items)if(view.find(f=>f.file===file)?.dirty)await stage(file)
  changed=items.some(n=>view.find(f=>f.file===n)?.dirty);out='Индекс обновился. Нового коммита еще нет.'
 }else if(unstaging){
  const file=unstaging[1]
  if(!headOid||!stagedFile(file))fail('Для этого файла нет подготовленной правки, которую можно снять.')
  await git.resetIndex({...repo,filepath:file})
  changed=true;out='Правка снята с подготовки. Рабочий файл не изменился.'
 }else if(saving){
  if(!staged().length)fail('Индекс пуст. Сначала подготовь файл.')
  if(q.drafts.size)fail('Сначала запиши текст из редактора в файл или отмени ввод.')
  const id=await commit(saving[2]);q.commits.push(id);changed=move=true
  out='Коммит '+short(id)+' сохранен. В нем версии из индекса.'
 }else fail('Эта команда не подходит для текущего задания. Открой подсказку.')
 if(changed){
  await snapshot(move);await riRefresh()
  if(page===44&&!q.commits.length&&riThree.every(n=>view.some(f=>f.file===n&&(f.dirty||f.staged))))q.allChanged=true
  if(move)selected=headOid
  actions[source]=source
  done=await riWin()
  if(saving&&!done){
   if(page!==44)q.retry=true
   else {
    const parent=q.commits.at(-2)||q.base,changedFiles=await riChangedBetween(parent,headOid)
    const previous=new Set()
    for(let i=0;i<q.commits.length-1;i++)for(const f of await riChangedBetween(q.commits[i-1]||q.base,q.commits[i]))previous.add(f)
    if(changedFiles.length!==1||previous.has(changedFiles[0])||q.commits.length>=3)q.retry=true
   }
  }
  q.info=done?'Задача выполнена. В графе можно открыть получившиеся коммиты.':q.retry?'Коммит создан, но цель задания не выполнена. Сравни снимок с условием и начни заново.':out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(editing?'Изменить '+editing[1]:x)+(out?'\n'+feedback(x,out):''))
}
function riPick(name){
 if(!busy&&routeIndexLab.copies.has(name)){routeIndexLab.name=name;paint('[data-index-file][aria-pressed=true]')}
}
function riDraft(value){
 const q=routeIndexLab,file=q.name
 if(value===q.copies.get(file))q.drafts.delete(file);else q.drafts.set(file,value)
}
function riCancel(){routeIndexLab.drafts.delete(routeIndexLab.name);paint('#ri-editor')}
function riWrite(form){
 const copy=form.elements.body.value
 if(!copy.trim()){note='Файл не должен быть пустым.';paint('#ri-editor');return}
 send('index-edit:'+routeIndexLab.name+':'+copy)
}
function riSave(form){
 const copy=form.elements.message.value.trim()
 if(copy&&!/["']/.test(copy))send('git commit -m "'+copy+'"')
 else{note='Введи сообщение без кавычек.';paint('#ri-message')}
}
function indexAction(title,detail,command,icon){
 return B(ic(icon)+'<span><strong>'+esc(title)+'</strong> <small>'+esc(detail)+'</small> <code>'+esc(command)+'</code></span>','send('+JSON.stringify(command)+')','index-action','data-action-title="'+esc(title)+'"')
}
function routeIndexPanel(){
 const q=routeIndexLab, name=q.name, f=view.find(x=>x.file===name), can=mode==='play'&&!done&&!q.retry
 const tabs=q.files.map(n=>fileTile(n,'riPick('+JSON.stringify(n)+')',name===n,'data-index-file')).join('')
 const file=q.copies.get(name)||'',index=f?.indexedText??(f?.i&&!f.dirty&&!f.staged?file:null)
 const editor=can&&[40,42,44].includes(page)?'<form class="branch-editor" onsubmit="event.preventDefault();riWrite(this)"><label for="ri-editor">Рабочий файл</label><textarea id="ri-editor" name="body" maxlength="1600" rows="3" oninput="riDraft(this.value)">'+esc(q.drafts.get(name)??file)+'</textarea><div class="branch-edit-buttons"><button type="submit" class="soft">Записать в файл</button>'+B('Отменить ввод','riCancel()','branch-cancel')+'</div></form>':filePreview(name,file)
 const branch=can&&page===40?'<div class="index-branch-list">'+['all-at-once','step-by-step'].map(n=>B(n,'send('+JSON.stringify('git switch '+n)+')','soft','aria-pressed="'+(current===n)+'"')).join('')+'</div>':''
 const stageCards=can&&f?'<div class="index-actions">'+(f.dirty?indexAction('Подготовить правку','Копирует текущий файл в индекс.','git add '+name,'file'):'')+
  (f.staged&&headOid?indexAction('Снять с подготовки','Меняет индекс, не сам рабочий файл.','git restore --staged '+name,'back'):'')+'</div>':''
 const save=can&&staged().length?'<form class="branch-create" onsubmit="event.preventDefault();riSave(this)"><label for="ri-message">Сообщение коммита</label><input id="ri-message" name="message" maxlength="80" required placeholder="Что изменилось?"><button type="submit" class="main">Сохранить коммит</button></form>':''
 const names=staged().map(f=>f.file)
 const difference=f?.dirty&&f.staged&&index!=null?'<div class="index-versions"><p class="index-versions-title">Файл и индекс сейчас различаются. Коммит возьмет текст из индекса.</p><div><h3>Сейчас в файле</h3><pre>'+esc(file)+'</pre></div><div><h3>Попадет в коммит</h3><pre>'+esc(index)+'</pre></div></div>':''
 const summary='<section class="index-state"><div><strong>В индексе</strong><small>Что попадет в следующий коммит</small></div><code>'+esc(names.join(', ')||'Нет подготовленных правок')+'</code>'+
  (difference||(index!=null&&f&&(f.dirty||f.staged)?'<details><summary>Посмотреть версию выбранного файла в индексе</summary><pre>'+esc(index)+'</pre></details>':''))+'</section>'
 return '<section class="branch-lab">'+branch+'<div class="explorer-grid" role="group" aria-label="Учебные файлы">'+tabs+'</div>'+editor+summary+stageCards+save+
  (q.info&&!done?'<p role="status" class="branch-result">'+esc(q.info)+'</p>':'')+
  (q.retry?B('Начать заново','repeat()','main'):'')+'</section>'
}
function routeIndexHelp(){
 const hints=[
  'Открой оба конца графа. Сравни, сколько событий и названий ты можешь прочитать по пути от начала. В выбранной ветке измени датчик и сохрани его в историю.',
  'Подготовка помещает копию файла в индекс. После этого новый коммит возьмет файл из индекса.',
  'Изменение рабочего файла не переписывает индекс. После правки сравни версии, а затем обнови только индекс этой свечи.',
  'Снятие с подготовки возвращает версию из последнего снимка в индекс, но не зажигает рабочие свечи заново.',
  'Как по истории отличить три события от одного? Проверь, сколько файлов попадёт в ближайший снимок.'
 ]
 const q=routeIndexLab,f=view.find(f=>f.file===q.name)
 const clue=q.retry?'Открой последний коммит на графе и сравни список файлов с целью урока. Повтор начнёт новую попытку.':
  q.drafts.size?'Текст пока только в редакторе. Git видит последнюю запись на диске.':
  f?.dirty&&f.staged?'В индексе и в редакторе разные версии. Проверь, какая должна попасть в коммит.':
  page===44&&q.commits.length?'Сравни файлы в последних коммитах. У каждого события должен быть свой снимок.':hints[page-40]
 pop('Подсказка','<p>'+clue+'</p><details><summary>Команды</summary><p><code>git status</code> показывает состояние, <code>git add ИМЯ</code> готовит файл, <code>git restore --staged ИМЯ</code> снимает его с подготовки, <code>git commit -m "Сообщение"</code> сохраняет индекс.</p></details>')
}
