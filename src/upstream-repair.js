/*
 * Adapted from Oh My Git! levels/shit-happens: bad-commit, pushed-something-broken, reflog.
 * Source: https://github.com/git-learning-game/oh-my-git/tree/main/levels/shit-happens
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamRepair=[49,50,51]
const upstreamRepairMeta=[
 ['Исправь локальный коммит','Отмени последний коммит, но оставь его текст в рабочем файле. Замени 11 на 10 и сохрани заново с сообщением «Больше чисел».'],
 ['Отмени опубликованную правку','Убери неудачную строку новым коммитом. Сохрани позднюю хорошую правку и отправь результат команде, не переписывая ее историю.'],
 ['Где был HEAD?','Ты вернулся в main из старого снимка. Открой журнал перемещений HEAD, найди предыдущую версию и вернись к ней.']
]
let routeRepairLab
const repairText=['Первая строка в порядке.','Вторая строка тоже в порядке.','Эту строку добавили по ошибке.','Позднее полезное уточнение.']
const repairNumbers='1 2 3 4 5 6 7 8 9 10\n'
const repairSnap=parts=>parts.join('\n\n')+'\n'
const repairTeamHead=()=>git.resolveRef({...routeRepairLab.team,ref:teamBranch})
async function seedRouteRepair(){
 const q=routeRepairLab={file:page===49?'numbers':page===50?'text':'note',base:null,bad:null,tip:null,prev:null,team:null,archive:[],journal:[],opened:false,copy:'',draft:null,info:'',retry:false}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const snap=async(title,copy)=>{await write(q.file,copy);await stage(q.file);const id=await commit(title);q.archive.push(id);return id}
 if(page===49){
  q.base=await snap('Начало','1 2 3 4\n')
  q.bad=await snap('Бооольше чисел','1 2 3 4 5 6 7 8 9 11\n')
 }else if(page===50){
  await snap('Первая правка',repairSnap([repairText[0],'?','?','?']))
  await snap('Хорошее дополнение',repairSnap([repairText[0],repairText[1],'?','?']))
  q.bad=await snap('Неудачная вставка',repairSnap([repairText[0],repairText[1],repairText[2],'?']))
  q.tip=await snap('Позднее уточнение',repairSnap(repairText))
  q.team={fs:makeFS(),dir:'/team',gitdir:'/team'}
  await q.team.fs.promises.mkdir('/team');await git.init({...q.team,bare:true,defaultBranch:'main'})
  await transferObjects(repo,q.team,q.tip)
  await git.writeRef({...q.team,ref:teamBranch,value:q.tip})
  await git.writeRef({...repo,ref:'refs/remotes/team/main',value:q.tip})
 }else{
  for(let i=1;i<=10;i++)q.tip=await snap('Снимок '+i,'Версия заметки '+i+'.\n')
  q.prev=q.archive[2]
  await brDetach(q.prev);await switchTo('main')
  q.journal=[{oid:q.tip,description:'Переход обратно в main'},{oid:q.prev,description:'Открыт старый снимок'},{oid:q.tip,description:'Последний сохраненный снимок'}]
 }
 await snapshot()
 selected=baseOid=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 q.copy=await read(q.file);done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
async function routeRepairOperation(x,source,replaying){
 const q=routeRepairLab
 const reset=/^git reset(?: --mixed)? (HEAD(?:\^|~\d{1,2})|[a-z0-9~^-]+)$/.exec(x),undo=/^git revert(?: --no-edit)? (HEAD(?:\^|~\d{1,2})|[0-9a-f]{7,40})$/.exec(x)
 const edit=/^repair-edit:(.*)$/s.exec(x), saved=/^git commit -(m|am) (["'])(.{1,80})\2$/.exec(x)
 const checkout=/^git (?:checkout|switch --detach) ([0-9a-f]{7,40}|HEAD@\{\d{1,2}\}|main)$/.exec(x)
 let moved=false,changed=false,out=''
 if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Рабочее дерево чистое.':'')
 else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='cat '+q.file)out=await read(q.file)
 else if(x==='git diff'||x==='git diff --staged')out=(x.endsWith('--staged')?staged():dirty()).map(f=>x.endsWith('--staged')?f.stagedDiff:f.diff).join('\n')
 else if(x==='git reflog'&&page===51){
  if(!q.opened&&!done)changed=true
  q.opened=true;out=q.journal.map((e,i)=>short(e.oid)+' HEAD@{'+i+'}: '+e.description).join('\n')
 }else if(done||q.retry)fail('Для новой попытки нажми «Начать заново».')
 else if(reset&&page===49){
  const id=await brResolve(reset[1])
  if(current!=='main'||id!==q.base||headOid===q.base||q.draft!==null)fail('Сними последний коммит с main, выбрав исходный снимок. Рабочий файл не изменится.')
  const working=await read(q.file)
  await git.writeRef({...repo,ref:teamBranch,value:id,force:true})
  await git.resetIndex({...repo,filepath:q.file})
  if(await read(q.file)!==working)fail('Рабочий файл неожиданно изменился.')
  changed=moved=true;out='Main и индекс вернулись к прежнему снимку. Рабочий файл сохранился.'
 }else if(edit&&page===49){
  if(!edit[1].trim()||edit[1].length>1600)fail('Введи непустой текст (до 1600 символов).')
  await write(q.file,edit[1].trimEnd()+'\n');q.draft=null;changed=true
  out='Числа обновлены в рабочем файле, но еще не в истории.'
 }else if(page===49&&(x==='git add .'||x==='git add '+q.file)){
  if(q.draft!==null)fail('Сначала запиши текст в файл.')
  await stage(q.file);changed=true;out='Числа подготовлены к коммиту.'
 }else if(saved&&page===49){
  if(q.draft!==null)fail('Сначала запиши текст в файл.')
  if(saved[1]==='am'&&dirty().length){await stage(q.file);await snapshot(false)}
  if(dirty().length||!stagedFile(q.file))fail('Сначала подготовь рабочий файл.')
  const id=await commit(saved[3]);q.archive.push(id);changed=moved=true
  done=await brParent(id)===q.base&&await blob(id,q.file)===repairNumbers&&/^(Больше чисел|More numbers)$/iu.test(saved[3])
  out=done?'В main правильные числа и сообщение. Старый ошибочный коммит не входит в эту ветку.':'Коммит сохранен, но цель не выполнена. Можно еще раз вернуться к первому снимку.'
 }else if(undo&&page===50){
  const id=await brResolve(undo[1])
  if(dirty().length||staged().length||current!=='main'||headOid!==q.tip)fail('Для этой отмены нужна чистая исходная main.')
  const parent=await brParent(id)
  if(!parent)fail('Выбери обычный коммит, добавивший ошибку.')
  // Inverse of the single changed paragraph, applied to the current snapshot,
  // not a checkout of an old file: newer paragraphs remain unchanged.
  const before=(await blob(parent,q.file)).trimEnd().split('\n\n'),after=(await blob(id,q.file)).trimEnd().split('\n\n'),present=(await read(q.file)).trimEnd().split('\n\n')
  const delta=before.map((val,i)=>val===after[i]?-1:i).filter(i=>i>=0)
  if(before.length!==after.length||delta.length!==1||present[delta[0]]!==after[delta[0]])fail('Эту правку нельзя безопасно отменить в текущей версии. Сравни снимки.')
  present[delta[0]]=before[delta[0]]
  await write(q.file,repairSnap(present));await stage(q.file)
  const oid=await commit('Отмена: '+message(await git.readCommit({...repo,oid:id})))
  q.archive.push(oid);changed=moved=true
  if(id!==q.bad)q.retry=true
  out=q.retry?'Отменена не та правка. Начни заново и проверь, где появилась ошибочная строка.':'Ошибочная строка отменена новым коммитом. Команда пока не получила исправление.'
 }else if(page===50&&/^git push(?: team(?: main)?)?$/.test(x)){
  const actual=await repairTeamHead()
  if(actual!==q.tip||await brParent(headOid)!==q.tip||await blob(headOid,q.file)!==repairSnap([repairText[0],repairText[1],'?',repairText[3]]))
   fail('Нужен новый отменяющий коммит поверх опубликованной версии, с сохранением хороших строк.')
  await transferObjects(repo,q.team,headOid)
  if(await repairTeamHead()!==actual)fail('Команда уже обновила репозиторий.')
  await git.writeRef({...q.team,ref:teamBranch,value:headOid,force:true})
  await git.writeRef({...repo,ref:'refs/remotes/team/main',value:headOid,force:true})
  done=await repairTeamHead()===headOid;changed=true
  out='Исправление у команды, опубликованная история не переписана.'
 }else if(checkout&&page===51){
  const pos=/^HEAD@\{(\d{1,2})\}$/.exec(checkout[1]),id=pos?q.journal[Number(pos[1])]?.oid:await brResolve(checkout[1])
  if(!id)fail('Такой записи нет в журнале HEAD.')
  if(checkout[1]==='main')await switchTo('main');else await brDetach(id)
  q.journal.unshift({oid:id,description:checkout[1]==='main'?'Переход в main':'Переход к снимку '+short(id)})
  changed=moved=true;done=q.opened&&id===q.prev
  out=done?'Ты вернулся к тому снимку, который был открыт перед main.':'Открыт снимок '+short(id)+'.'
 }else fail('Эта команда не входит в текущий урок. Открой подсказку.')
 if(changed){
  await snapshot();q.copy=await read(q.file);if(moved)selected=headOid
  if(x!=='git reflog')actions[source]=source
  q.info=out;if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить '+q.file:x)+(out?'\n'+feedback(x,out):''))
}
function repairSave(form){
 const copy=form.elements.message.value.trim()
 if(copy&&!/["']/.test(copy))send('git commit -am "'+copy+'"')
 else{note='Введи сообщение без кавычек.';paint('#repair-message')}
}
function routeRepairPanel(){
 const q=routeRepairLab, id=short(selected),can=mode==='play'&&!done&&!q.retry
 const editor=can&&page===49?'<form class="branch-editor" onsubmit="event.preventDefault();send(\'repair-edit:\'+this.elements.body.value)"><label for="repair-route-file">Рабочий файл numbers</label><textarea id="repair-route-file" name="body" maxlength="1600" rows="2" oninput="routeRepairLab.draft=this.value===routeRepairLab.copy?null:this.value">'+esc(q.draft??q.copy)+'</textarea><button type="submit" class="soft">Записать в файл</button></form>':filePreview(q.file,q.copy)
 const save=can&&page===49&&(dirty().length||staged().length)?'<form class="branch-create" onsubmit="event.preventDefault();repairSave(this)"><label for="repair-message">Сообщение коммита</label><input id="repair-message" name="message" maxlength="80" required placeholder="Что изменилось?"><button type="submit" class="main">Сохранить коммит</button></form>':''
 const cards=!can?'':page===49?(headOid===q.base?'':indexAction('Снять последний коммит','Возвращает main и индекс, но не рабочий файл.','git reset --mixed '+id,'back')):
  page===50?(headOid===q.tip?indexAction('Отменить выбранную правку','Создаст новый коммит, старые останутся.','git revert '+id,'back'):indexAction('Отправить команде','Команда получит новый отменяющий коммит.','git push team main','next')):
  indexAction('Открыть журнал HEAD','Показывает, какие версии были открыты.','git reflog','hist')
 const journal=page===51&&q.opened?'<section class="rewrite-order"><h3>Журнал HEAD</h3><ol>'+q.journal.slice(0,12).map((e,i)=>'<li><code>HEAD@{'+i+'} · '+short(e.oid)+'</code> <span>'+esc(e.description)+'</span>'+
  (can?B('Перейти к '+short(e.oid),'send('+JSON.stringify('git checkout '+short(e.oid))+')','soft'):'')+'</li>').join('')+'</ol></section>':''
 return '<section class="branch-lab">'+editor+'<div class="index-actions">'+cards+'</div>'+save+journal+
  (q.info&&!done&&page!==51?'<p role="status" class="branch-result">'+esc(q.info)+'</p>':'')+(q.retry?B('Начать заново','repeat()','main'):'')+'</section>'
}
function routeRepairHelp(){
 const hints=[
  'На графе выбери снимок до ошибки. Сними последний коммит, но не используй жесткий сброс: правка в рабочем файле еще нужна.',
  'Найди коммит, в котором появилась ошибочная строка. Отмена создаст новый коммит поверх свежих правок. Потом отправь результат в командный репозиторий.',
  'Обычная история показывает коммиты ветки. Журнал HEAD показывает, где ты был. Найди запись перед переходом в main.'
 ]
 pop('Подсказка','<p>'+hints[page-49]+'</p>')
}
