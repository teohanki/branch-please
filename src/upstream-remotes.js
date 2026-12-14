/*
 * Adapted from the original remotes/friend and remotes/problems lessons.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/remotes
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 * A second, isolated in-memory repository stands in for a friend's computer.
 */
const upstreamRemotes=[45,46]
const upstreamRemotesMeta=[
 ['Пять строк на двоих','Друг добавил строку в общий текст. Получи ее, допиши свою и отправь. Затем обменяйтесь еще раз, чтобы у друга было пять строк.'],
 ['Разные правки у друзей','Вы с другом выбрали разные цвета навеса. Сохрани свою правку, объедини обе истории и отправь согласованную версию другу.']
]
let routeRemoteLab
const rrBranch='refs/heads/main',rrTracking='refs/remotes/friend/main'
const rrLines=copy=>copy.trimEnd().split('\n')
const rrOne='Мы спланировали поездку.\n',rrTwo='На рассвете отправимся к озеру.',rrFour='У воды разложим вещи.'
const rrStart='Навес для велосипедов должен быть какого цвета?\n'
const rrGreen='Навес для велосипедов должен быть зеленым.\n',rrBlue='Навес для велосипедов должен быть синим.\n'
const rrHead=()=>git.resolveRef({...routeRemoteLab.friend,ref:rrBranch})
const rrCompromise=copy=>/^Навес для велосипедов\s+\S.{1,118}[.!]?$/iu.test(copy.trim())&&!copy.includes('?')&&!copy.trim().includes('\n')&&!marker.test(copy)
const rrAuthor=()=>({name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0})
async function rrFriendWrite(parent,message,copy){
 const q=routeRemoteLab
 const oid=await git.writeBlob({...q.friend,blob:new TextEncoder().encode(copy)})
 const tree=await git.writeTree({...q.friend,tree:[{mode:'100644',path:q.file,oid,type:'blob'}]})
 return git.commit({...q.friend,ref:rrBranch,tree,parent:[parent],message,author:{name:'Friend',email:'friend@example.invalid',timestamp:++clock,timezoneOffset:0}})
}
async function seedRouteRemote(){
 const q=routeRemoteLab={file:page===45?'essay':'file',friend:{fs:makeFS(),dir:'/friend',gitdir:'/friend'},notice:'',draft:null,copy:'',first:null,second:null,third:null,fourth:null,pending:null,rejected:false,local:null}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 await write(q.file,page===45?rrOne:rrStart);await stage(q.file);q.first=await commit('Начало')
 await q.friend.fs.promises.mkdir('/friend');await git.init({...q.friend,bare:true,defaultBranch:'main'})
 await transferObjects(repo,q.friend,q.first)
 await git.writeRef({...q.friend,ref:rrBranch,value:q.first})
 await git.writeRef({...repo,ref:rrTracking,value:q.first})
 q.second=await rrFriendWrite(q.first,page===45?'Вторая строка':'Друг предложил синий',page===45?rrOne+rrTwo+'\n':rrBlue)
 if(page===46)await write(q.file,rrGreen)
 await snapshot()
 selected=baseOid=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 q.copy=await read(q.file);done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
async function rrFetch(){
 const tip=await rrHead()
 await transferObjects(routeRemoteLab.friend,repo,tip)
 await git.writeRef({...repo,ref:rrTracking,value:tip,force:true})
 return tip
}
async function rrStatus(){
 const q=routeRemoteLab
 return q.pending?q.pending.staged?'Компромисс подготовлен.':'Конфликт в файле '+q.file+'.':summary()||'Рабочее дерево чистое.'
}
async function rrMerge(tip){
 const q=routeRemoteLab,[ours,theirs]=[headOid,tip],author=rrAuthor()
 if(dirty().length||staged().length||q.draft!==null)fail('Сначала сохрани свои изменения. Рабочие файлы не трону.')
 try{
  const result=await git.merge({...repo,theirs:rrTracking,ours:'main',author,committer:author,abortOnConflict:page===45})
  if(result.alreadyMerged)return 'Новых коммитов для получения нет.'
  if(!result.fastForward)clock++
  await git.checkout({...repo,ref:'main',force:true})
  return 'Рабочая копия обновилась. На графе видна история друга.'
 }catch(e){
  if(page!==46||e.code!=='MergeConflictError'||e.data?.filepaths?.join()!==q.file)throw e
  if(!marker.test(await read(q.file)))fail('Ожидались две конфликтующие правки.')
  const dir=rmDir(),fs=repo.fs.promises
  await fs.writeFile(dir+'ORIG_HEAD',ours+'\n');await fs.writeFile(dir+'MERGE_HEAD',theirs+'\n');await fs.writeFile(dir+'MERGE_MSG','Согласован цвет навеса\n')
  q.pending={ours,theirs,staged:false,edited:false}
  return 'В одной строке два предложения. Запиши выбранный вариант, затем завершай слияние.'
 }
}
async function rrCheckPush(tip,actual){
 const q=routeRemoteLab,local=(await git.readCommit({...repo,oid:tip})).commit,copy=await blob(tip,q.file)
 if(page===45){
  const lines=rrLines(copy),prior=await blob(actual,q.file)
  return local.parent.join()===actual&&copy.startsWith(prior)&&lines.length===rrLines(prior).length+1&&Boolean(lines.at(-1)?.trim())
 }
 const parents=[q.local,q.second]
 return parents.every(id=>id&&local.parent.includes(id))&&local.parent.length===2&&rrCompromise(copy)
}
async function routeRemoteOperation(x,source,replaying){
 const q=routeRemoteLab,fs=repo.fs.promises
 const edit=/^remote-edit:(.*)$/s.exec(x), saved=/^git commit -(m|am) (["'])(.{1,80})\2$/.exec(x)
 const pull=/^git pull(?: --no-rebase)?(?: friend(?: main)?)?$/.test(x),push=/^git push(?: friend(?: main)?)?$/.test(x)
 let moved=false,changed=false,out=''
 if(x==='git status'||x==='git status --short')out=await rrStatus()
 else if(x==='git branch')out='* main'
 else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='cat '+q.file)out=await read(q.file)
 else if(x==='git diff'||x==='git diff --staged')out=q.pending&&!q.pending.staged&&x==='git diff'?await read(q.file):(x.endsWith('--staged')?staged():dirty()).map(f=>x.endsWith('--staged')?f.stagedDiff:f.diff).join('\n')
 else if(done)fail('Урок пройден. Можно начать новую попытку.')
 else if((pull||x==='git fetch friend'||x==='git merge friend/main')&&!q.pending){
  if(pull&&(q.draft!==null||dirty().length||staged().length))fail('Сначала сохрани локальную правку коммитом. Получение не должно ее затереть.')
  const tip=x==='git merge friend/main'?refs.get('friend/main'):await rrFetch()
  if(!tip)fail('Сначала получи ветку друга.')
  out=x==='git fetch friend'?'friend/main обновилась. Рабочие файлы не менялись.':await rrMerge(tip)
  changed=true;moved=x!=='git fetch friend'
 }else if(edit){
  if(edit[1].length>1600||!edit[1].trim())fail('Напиши непустой текст (до 1600 символов).')
  await write(q.file,edit[1].trimEnd()+'\n')
  if(q.pending){q.pending.edited=true;q.pending.staged=false}
  q.draft=null;changed=true
  out='Текст записан. В истории пока ничего не изменилось.'
 }else if(x==='git add .'||x==='git add '+q.file){
  if(q.draft!==null||marker.test(await read(q.file))||q.pending&&!q.pending.edited)fail('Сначала запиши исправленный текст без маркеров.')
  await stage(q.file)
  if(q.pending)q.pending.staged=true
  changed=true;out='Файл подготовлен к коммиту.'
 }else if(x==='git merge --abort'&&q.pending){
  const {ours}=q.pending
  const draft=q.draft??(q.pending.edited?await read(q.file):null)
  if(q.pending.edited){await write(q.file,await blob(ours,q.file));await stage(q.file)}
  await git.abortMerge({...repo,commit:ours});await rmClear()
  if(!replaying&&draft!==null)s.resolutions[page]=draft
  q.pending=null;q.draft=null;changed=moved=true
  out='Слияние отменено. Локальная версия восстановлена.'
 }else if((x==='git merge --continue'||saved)&&q.pending){
  if(!q.pending.staged||dirty().length||q.draft!==null)fail('Подготовь последнюю правку без маркеров.')
  if(!rrCompromise(await read(q.file)))fail('Оставь одну согласованную строку о навесе без вопроса и маркеров.')
  const {ours,theirs}=q.pending,author=rrAuthor()
  await git.commit({...repo,message:saved?saved[3]:'Согласован цвет',parent:[ours,theirs],author,committer:author})
  clock++;await rmClear();q.pending=null;changed=moved=true
  out='Обе истории сохранены в локальном коммите. Друг его пока не получил.'
 }else if(saved){
  if(q.draft!==null)fail('Запиши текст из редактора в файл.')
  const auto=saved[1]==='am'&&dirty().length>0
  if(!auto&&(dirty().length||!staged().length))fail('Сначала подготовь свою правку.')
  const parent=headOid
  const newCopy=await read(q.file)
  if(page===45){
   if(parent!==q.second&&parent!==q.fourth)fail('Сначала получи очередную строку друга.')
   const latest=await blob(parent,q.file)
   if(!newCopy.startsWith(latest)||rrLines(newCopy).length!==rrLines(latest).length+1||!rrLines(newCopy).at(-1).trim())fail('Сохрани строки друга и допиши ровно одну новую строку.')
  }else if(parent!==q.first||!/^Навес для велосипедов\s+\S.{1,118}$/iu.test(newCopy.trim())||!/(зелен|зелён)/iu.test(newCopy))fail('Первый коммит сохраняет твое исходное предложение о зеленом цвете.')
  if(auto)await stage(q.file)
  const id=await commit(saved[3]);if(page===46)q.local=id
  changed=moved=true;out='Локальный коммит сохранен. Чтобы друг увидел его, отправь изменения.'
 }else if(push&&!q.pending){
  if(dirty().length||staged().length||q.draft!==null)fail('Сначала сохрани локальные правки в коммите.')
  const actual=await rrHead(),tracking=refs.get('friend/main')
  if(actual===headOid)out='Этот коммит уже у друга. Нужно дождаться его версии.'
  else if(actual!==tracking||!await git.isDescendent({...repo,oid:headOid,ancestor:actual})){
   q.rejected=true;changed=true;out='Друг уже сохранил свою версию. Отправка отклонена, его данные не изменились.'
  }else{
   if(!await rrCheckPush(headOid,actual))fail('Итоговый коммит пока не отвечает заданию. Проверь содержимое и родителей.')
   await transferObjects(repo,q.friend,headOid)
   if(await rrHead()!==actual)fail('Друг успел сохранить новую версию. Сначала получи ее.')
   await git.writeRef({...q.friend,ref:rrBranch,value:headOid,force:true});await git.writeRef({...repo,ref:rrTracking,value:headOid,force:true})
   if(page===45&&actual===q.second){
    q.third=headOid
    q.fourth=await rrFriendWrite(q.third,'Четвертая строка',(await blob(headOid,q.file))+rrFour+'\n')
    out='Друг получил твою третью строку и дописал четвертую. Получи обновление.'
   }else {
    done=page===45?actual===q.fourth&&rrLines(await read(q.file)).length===5&&await rrHead()===headOid:await rrHead()===headOid
    out=page===45?'У вас с другом одинаковый текст из пяти строк.':'У друга сохранен согласованный коммит слияния.'
   }
   changed=true
  }
 }else fail('Эта команда не подходит для текущего задания. Открой подсказку.')
 if(changed){
  await snapshot();q.copy=await read(q.file)
  if(moved)selected=headOid
  actions[source]=source
  q.notice=out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить '+q.file:x)+(out?'\n'+feedback(x,out):''))
}
function rrSave(form){
 const copy=form.elements.message.value.trim()
 if(copy&&!/["']/.test(copy))send('git commit -am "'+copy+'"')
 else{note='Введи сообщение без кавычек.';paint('#rr-message')}
}
function routeRemotePanel(){
 const q=routeRemoteLab,can=mode==='play'&&!done
 const editor=can&&(page===45||q.pending)?'<form class="branch-editor" onsubmit="event.preventDefault();send(\'remote-edit:\'+this.elements.body.value)"><label for="remote-route-file">Рабочий файл '+q.file+'</label><textarea id="remote-route-file" name="body" maxlength="1600" rows="'+(q.pending?8:4)+'" oninput="routeRemoteLab.draft=this.value===routeRemoteLab.copy?null:this.value">'+esc(q.draft??q.copy)+'</textarea><button type="submit" class="soft">Записать в файл</button></form>':filePreview(q.file,q.copy)
 const save=can&&!q.pending&&(dirty().length||staged().length)?'<form class="branch-create" onsubmit="event.preventDefault();rrSave(this)"><label for="rr-message">Сообщение коммита</label><input id="rr-message" name="message" maxlength="80" required placeholder="Что изменилось?"><button type="submit" class="main">Сохранить коммит</button></form>':''
 const cards=!can?'':q.pending?
  (q.pending.staged?indexAction('Завершить слияние','Сохраняет обе истории в одном коммите.','git merge --continue','ok'):indexAction('Подготовить правку','Переносит текст без маркеров в индекс.','git add '+q.file,'file'))+
  indexAction('Отменить слияние','Возвращает версию перед конфликтом.','git merge --abort','back'):
  indexAction('Получить от друга','Обновляет локальную копию.','git pull friend main','hist')+
  indexAction('Отправить другу','Отправляет уже сохраненные коммиты.','git push friend main','next')
 const count=rrLines(q.copy).length,friendCount=done?5:q.fourth?4:2
 const lessonContext=page===45?'<div class="remote-counts" aria-label="Две учебные копии">'+
  '<div><span>В твоем файле</span><strong>'+esc(count)+'</strong></div>'+
  '<div><span>У друга в истории</span><strong>'+esc(friendCount)+'</strong></div>'+
  '<small>Число строк в каждой копии. Сохранить коммит и отправить его другу — разные действия.</small></div>':''
 return '<section class="branch-lab">'+lessonContext+resolutionBackup(q)+editor+save+'<div class="index-actions">'+cards+'</div>'+
  (q.notice&&!done?'<p role="status" class="branch-result">'+esc(q.notice)+'</p>':'')+'</section>'
}
function routeRemoteHelp(){
 const hints=page===45?['Файлы у вас с другом отдельные. Сначала получи его строку, потом допиши ровно одну новую и сохрани ее коммитом.','После отправки третьей строки друг допишет четвертую. Получи ее, допиши пятую и тоже отправь.']:['Сохрани свой вариант цвета. Даже после коммита у друга локальная история может быть другой.','Получи его изменения, убери маркеры и запиши согласованную строку. Подготовь ее, заверши слияние и отправь коммит.']
 pop('Подсказка','<p>'+hints[0]+'</p><details><summary>Следующая подсказка</summary><p>'+hints[1]+'</p></details><details><summary>Команды</summary><p><code>git pull friend main</code> получает и объединяет, <code>git push friend main</code> отправляет сохраненные коммиты.</p></details>')
}
