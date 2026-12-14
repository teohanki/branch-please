/*
 * Three free-play setups adapted from Oh My Git! levels/sandbox.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/sandbox
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamFree=[63,64,65]
const upstreamFreeMeta=[
 ['Пустая песочница','Создавай файлы, коммиты и ветки в пустом учебном репозитории. Здесь нет правильного ответа.'],
 ['Песочница с другом','Попробуй получить второй коммит друга, а потом отправить свои изменения, ветки или метки.'],
 ['Песочница с историей','Есть готовая история из трех снимков. Переключайся между ними, создавай ветки и пробуй слияние.']
]
let routeFreeLab
const freeName=x=>/^[A-Za-z0-9][A-Za-z0-9_.-]{0,28}$/.test(x)&&!x.includes('..')&&!x.endsWith('.lock')
async function freeRefresh(){
 const q=routeFreeLab
 q.files=view.filter(x=>x.w).map(x=>x.file)
 q.copy=new Map(await Promise.all(q.files.map(async name=>[name,await read(name)])))
 if(!q.files.includes(q.name))q.name=q.files[0]||''
 q.tags=await listTagRefs(repo);if(q.friend)q.friendTags=await listTagRefs(q.friend)
}
async function seedRouteFree(){
 const q=routeFreeLab={friend:null,files:[],copy:new Map(),tags:new Map(),friendTags:new Map(),name:'',notice:'',drafts:new Map()}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const snap=async(name,text,msg)=>{await write(name,text);await stage(name);return commit(msg)}
 if(page===64){
  const root=await snap('essay','Первая строка.\n','Первая строка эссе')
  q.friend={fs:makeFS(),dir:'/friend',gitdir:'/friend'}
  await q.friend.fs.promises.mkdir('/friend');await git.init({...q.friend,bare:true,defaultBranch:'main'})
  await transferObjects(repo,q.friend,root);await git.writeRef({...q.friend,ref:teamBranch,value:root})
  await git.writeRef({...repo,ref:'refs/remotes/friend/main',value:root})
  const blobId=await git.writeBlob({...q.friend,blob:new TextEncoder().encode('Первая строка.\nВторая строка.\n')})
  const tree=await git.writeTree({...q.friend,tree:[{mode:'100644',path:'essay',oid:blobId,type:'blob'}]})
  await git.commit({...q.friend,ref:teamBranch,tree,parent:[root],message:'Друг добавил вторую строку',author:{name:'Friend',email:'friend@example.invalid',timestamp:++clock,timezoneOffset:0}})
 }else if(page===65){
  await snap('you','Ты проснулся.\n','Начало утра')
  await snap('you','Ты проснулся.\nТы выпил кофе.\n','Утренний кофе')
  await snap('you','Ты проснулся.\nТы выпил кофе.\nТы услышал стук в дверь.\n','Стук в дверь')
  await git.branch({...repo,ref:'not_main'})
 }
 await snapshot();await freeRefresh()
 selected=baseOid=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
async function freeRemoteRef(ref){
 try{return await git.resolveRef({...routeFreeLab.friend,ref})}catch(e){if(e.code==='NotFoundError')return null;throw e}
}
async function freeFetch(updateBranch='main'){
 const q=routeFreeLab, tip=await freeRemoteRef('refs/heads/'+updateBranch)
 if(!tip)fail('У друга нет такой ветки.')
 await transferObjects(q.friend,repo,tip)
 await git.writeRef({...repo,ref:'refs/remotes/friend/'+updateBranch,value:tip,force:true})
 return tip
}
async function freeMerge(ref){
 if(!current||!headOid||dirty().length||staged().length||routeFreeLab.drafts.size)fail('Слияние начинается в чистой ветке с коммитом.')
 const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
 try{
  const result=await git.merge({...repo,ours:current,theirs:ref,author,committer:author,abortOnConflict:true})
  if(result.alreadyMerged)return 'Эта история уже входит в текущую ветку.'
  if(!result.fastForward)clock++
  await git.checkout({...repo,ref:current,force:true})
  return result.fastForward?'Ветка передвинулась вперед.':'Создан коммит слияния.'
 }catch(e){if(e.code==='MergeConflictError')fail('Слияние остановлено без изменения файлов. Потренируй разрешение конфликтов в отдельном уроке.');throw e}
}
async function freeRouteOperation(x,source,replaying){
 const q=routeFreeLab,args=pathArgs(x),[word,verb,a,b,c]=args
 const edit=/^free-edit:([a-zA-Z0-9_.-]{1,29}):(.*)$/s.exec(x)
 let changed=false,visit=false,out=''
 if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Рабочая папка чистая.':'')
 else if(x==='ls')out=q.files.join('\n')||'Файлов нет.'
 else if(word==='cat'&&q.copy.has(verb))out=await read(verb)
 else if(x==='git branch')out=(await git.listBranches(repo)).map(n=>(n===current?'* ':'  ')+n).join('\n')
 else if(x==='git tag'||x==='git tag -l')out=[...q.tags.keys()].join('\n')||'Меток нет.'
 else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:headOid?await git.log(repo):[]).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='git diff'||x==='git diff --staged')out=(x.endsWith('--staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('--staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='free-visited'){visit=true;out='Песочница открыта. Эксперименты можно продолжать.'}
 else if(edit&&freeName(edit[1])&&q.copy.has(edit[1])){
  if(edit[2].length>1600)fail('Учебный файл ограничен 1600 символами.')
  await write(edit[1],edit[2]);q.drafts.delete(edit[1]);changed=true;out='Рабочий файл обновлен.'
 }else if(word==='touch'&&args.length===2&&freeName(verb)){
  if(q.copy.has(verb))fail('Такой файл уже существует. Открой его для редактирования.')
  if(q.files.length>=10)fail('В песочнице можно открыть до десяти файлов.')
  await write(verb,'');q.name=verb;changed=true;out='Создан пустой файл.'
 }else if((word==='rm'&&args.length===2&&freeName(verb)||word==='git'&&verb==='rm'&&args.length===3&&freeName(a))&&q.copy.has(word==='rm'?verb:a)){
  const name=word==='rm'?verb:a
  if(q.drafts.has(name))fail('Сначала сохрани изменение в редакторе или отмени ввод.')
  await repo.fs.promises.unlink(repo.dir+'/'+name);if(word==='git')await git.remove({...repo,filepath:name})
  changed=true;out='Учебный файл удален.'
 }else if(word==='git'&&verb==='add'&&args.length===3&&(freeName(a)||a==='.')){
  const files=a==='.'?[...new Set(dirty().map(f=>f.file))]:[a]
  if(files.some(n=>q.drafts.has(n)||!view.some(f=>f.file===n)))fail('Сначала запиши правки в существующий файл.')
  for(const name of files){if(q.copy.has(name))await stage(name);else await git.remove({...repo,filepath:name})}
  changed=files.length>0;out='Индекс обновлен.'
 }else if(word==='git'&&verb==='restore'&&a==='--staged'&&args.length===4&&freeName(b)&&stagedFile(b)){
  if(headOid)await git.resetIndex({...repo,filepath:b});else await git.remove({...repo,filepath:b})
  changed=true;out='Файл снят с подготовки. Рабочая копия прежняя.'
 }else if(word==='git'&&verb==='commit'&&a==='-m'&&args.length===4&&b.trim().length&&b.length<=80){
  if(q.drafts.size||!staged().length)fail('Сначала запиши и подготовь файлы.')
  if(nodes.length>=80)fail('Достигнут предел учебной истории. Начни новую попытку в песочнице.')
  const id=await commit(b);changed=true;out='Коммит '+short(id)+' сохранен.'
 }else if(word==='git'&&((verb==='switch'&&a==='-c'&&freeName(b))||(verb==='branch'&&freeName(a)&&args.length===3))){
  const name=verb==='branch'?a:b
  if(!headOid||refs.has(name)||(await git.listBranches(repo)).length>=12)fail('Нужны первый коммит и свободное имя ветки.')
  await git.branch({...repo,ref:name})
  if(verb==='switch')await git.writeRef({...repo,ref:'HEAD',value:'refs/heads/'+name,symbolic:true,force:true})
  changed=true;out='Создана ветка '+name+'.'
 }else if(word==='git'&&verb==='branch'&&a==='-D'&&args.length===4&&freeName(b)){
  if(b===current||!await brRef(b))fail('Выбери другую существующую ветку.')
  await git.deleteBranch({...repo,ref:b});changed=true;out='Удалена учебная ветка '+b+'.'
 }else if(word==='git'&&(verb==='checkout'||verb==='switch')&&(args.length===3||args.length===4&&a==='--detach')){
  if(q.drafts.size||dirty().length||staged().length)fail('Сначала сохрани правки.')
  const ref=a==='--detach'?b:a,tip=await brResolve(ref)
  if(a!=='--detach'&&await brRef(ref))await switchTo(ref);else await brDetach(tip)
  changed=true;out='Открыт снимок '+short(tip)+'.'
 }else if(word==='git'&&verb==='checkout'&&args.length===5&&b==='--'&&freeName(c)){
  if(q.drafts.has(c))fail('Сначала закрой черновик редактора.')
  const id=await brResolve(a)
  if(!(await git.listFiles({...repo,ref:id})).includes(c))fail('В выбранном снимке нет такого файла.')
  await write(c,await blob(id,c));await stage(c);q.name=c;changed=true
  out='Версия файла из снимка записана в рабочую папку и в индекс.'
 }else if(word==='git'&&verb==='merge'&&args.length===3&&(await brRef(a)||refs.has(a))&&a!==current){
  out=await freeMerge(a);changed=true
 }else if(word==='git'&&verb==='reset'&&a==='--hard'&&args.length===4){
  if(q.drafts.size||dirty().length||staged().length||!current)fail('Сначала сохрани правки и выбери ветку.')
  const id=await brResolve(b),name=current
  await brDetach(id);await git.writeRef({...repo,ref:'refs/heads/'+name,value:id,force:true});await switchTo(name)
  changed=true;out='Ветка и чистая рабочая копия обновлены.'
 }else if(word==='git'&&verb==='tag'&&a==='-d'&&args.length===4&&q.tags.has(b)){
  await git.deleteRef({...repo,ref:'refs/tags/'+b});changed=true;out='Метка удалена.'
 }else if(word==='git'&&verb==='tag'&&validTag(a)&&[3,4].includes(args.length)){
  if(!headOid||q.tags.has(a)||q.tags.size>=12)fail('Нужен коммит и свободное имя метки.')
  await git.writeRef({...repo,ref:'refs/tags/'+a,value:b?await brResolve(b):headOid});changed=true;out='Метка поставлена.'
 }else if(q.friend&&word==='git'&&a==='friend'&&(verb==='fetch'||verb==='pull')&&[3,4].includes(args.length)){
  if(b==='--tags'&&verb==='fetch'){
   const tags=await listTagRefs(q.friend)
   for(const [name,id] of tags)if(q.tags.has(name)&&q.tags.get(name)!==id)fail('Локальная метка уже указывает на другой снимок.')
   for(const [name,id] of tags){await transferObjects(q.friend,repo,id);await git.writeRef({...repo,ref:'refs/tags/'+name,value:id,force:true})}
   changed=true;out='Метки друга получены.'
  }else{
   const name=b||'main'
   if(!freeName(name))fail('Укажи существующую удаленную ветку.')
   if(verb==='pull'&&(q.drafts.size||dirty().length||staged().length))fail('Сначала сохрани локальные правки.')
   await freeFetch(name);out=verb==='fetch'?'Обновлена только friend/'+name+'.':await freeMerge('refs/remotes/friend/'+name)
   changed=true
  }
 }else if(q.friend&&word==='git'&&a==='friend'&&verb==='push'&&[3,4,5].includes(args.length)){
  if(b==='--delete'){
   if(!freeName(c)||c==='main')fail('В песочнице нельзя удалять исходную main друга.')
   const candidates=['refs/heads/'+c,'refs/tags/'+c],found=[]
   for(const n of candidates)if(await freeRemoteRef(n))found.push(n)
   if(found.length!==1)fail('Нужен единственный существующий ref у друга.')
   await git.deleteRef({...q.friend,ref:found[0]})
   if(found[0].startsWith('refs/heads/'))try{await git.deleteRef({...repo,ref:'refs/remotes/friend/'+c})}catch(e){if(e.code!=='NotFoundError')throw e}
   changed=true;out='Учебный ref удален у друга.'
  }else{
   const name=b||current
   if(!freeName(name))fail('Укажи существующую ветку или метку.')
   const isTag=q.tags.has(name),branchID=await brRef(name)
   if(branchID&&isTag)fail('Ветка и метка с одним именем. Переименуй одну из них.')
   const id=isTag?q.tags.get(name):branchID;if(!id)fail('Нет такого локального ref.')
   const ref=(isTag?'refs/tags/':'refs/heads/')+name,actual=await freeRemoteRef(ref)
   if(actual&&actual!==id&&(isTag||refs.get('friend/'+name)!==actual||!await git.isDescendent({...repo,oid:id,ancestor:actual})))fail('Отправка отклонена. Сначала получи и сохрани правки друга.')
   await transferObjects(repo,q.friend,id)
   if(await freeRemoteRef(ref)!==actual)fail('У друга появились изменения.')
   await git.writeRef({...q.friend,ref,value:id,force:true})
   if(!isTag)await git.writeRef({...repo,ref:'refs/remotes/friend/'+name,value:id,force:true})
   changed=true;out=(isTag?'Метка':'Ветка')+' отправлена другу.'
  }
 }else fail('Эта команда еще не поддерживается. Открой подсказку со списком доступных действий.')
 if(changed||visit){
  if(changed){await snapshot();await freeRefresh();selected=headOid}
  q.notice=out
  if(!replaying){s.attempts[page].push([x,source]);if(visit)s.done[page-1]=true;save()}
 }
 log.push('$ '+(edit?'Изменить '+edit[1]:x)+(out?'\n'+feedback(x,out):''))
}
function freeFile(form){const n=form.elements.name.value.trim();if(freeName(n))send('touch '+n);else{note='Используй латиницу, цифры и обычное расширение файла.';paint('#free-name')}}
function freePick(n){if(!busy&&routeFreeLab.copy.has(n)){routeFreeLab.name=n;paint('[data-free-file][aria-pressed=true]')}}
function freeDraft(v){const q=routeFreeLab;if(v===q.copy.get(q.name))q.drafts.delete(q.name);else q.drafts.set(q.name,v)}
function freeStore(form){send('free-edit:'+routeFreeLab.name+':'+form.elements.body.value)}
function freeCommit(form){const m=form.elements.message.value.trim();if(m&&!/["']/.test(m))send('git commit -m "'+m+'"')}
function routeFreePanel(){
 const q=routeFreeLab,n=q.name
 const files=q.files.length?'<div class="explorer-grid" role="group" aria-label="Файлы песочницы">'+q.files.map(name=>fileTile(name,'freePick('+JSON.stringify(name)+')',n===name,'data-free-file')).join('')+'</div>':'<p>В папке пока нет файлов.</p>'
 const editor=n?'<form class="branch-editor" onsubmit="event.preventDefault();freeStore(this)"><label for="free-editor">'+esc(n)+'</label><textarea id="free-editor" name="body" maxlength="1600" rows="4" oninput="freeDraft(this.value)">'+esc(q.drafts.get(n)??q.copy.get(n))+'</textarea><button type="submit" class="soft">Записать в файл</button></form>':''
 const create='<form class="branch-create" onsubmit="event.preventDefault();freeFile(this)"><label for="free-name">Имя нового файла</label><input id="free-name" name="name" maxlength="29" required placeholder="Например, notes.txt"><button type="submit" class="soft">Создать файл</button></form>'
 const save=staged().length?'<form class="branch-create" onsubmit="event.preventDefault();freeCommit(this)"><label for="free-message">Сообщение коммита</label><input id="free-message" name="message" maxlength="80" required><button type="submit" class="main">Сохранить коммит</button></form>':''
 const cards=(n&&view.find(f=>f.file===n)?.dirty?indexAction('Подготовить файл','Помещает правку в индекс.','git add '+n,'file'):'')+
  (q.friend?indexAction('Получить без слияния','Обновляет только friend/main.','git fetch friend','hist')+
  indexAction('Получить и объединить','Обновляет рабочую ветку.','git pull friend main','hist')+
  indexAction('Отправить main','Отправляет локальные коммиты другу.','git push friend main','next'):'')
 return '<section class="branch-lab">'+files+editor+create+save+'<div class="index-actions">'+cards+'</div>'+
  (q.notice?'<p role="status" class="branch-result">'+esc(q.notice)+'</p>':'')+
  (s.done[page-1]?'<small>Песочница отмечена как просмотренная. Можно продолжать.</small>':B('Отметить знакомство','send("free-visited")','soft'))+'</section>'
}
function routeFreeHelp(){
 pop('Песочница','<p>Все действия происходят в учебной копии. Здесь нет оценки. Можно выключить подсказки, открывать и редактировать файлы или вводить команды.</p><details open><summary>Доступные команды</summary><p><code>git status</code>, <code>git log --oneline</code>, <code>git add</code>, <code>git commit -m</code>, <code>git switch</code>, <code>git branch</code>, <code>git merge</code>, <code>git tag</code>, <code>git checkout ХЕШ -- ФАЙЛ</code>. В песочнице с другом доступны <code>git fetch friend</code>, <code>git pull friend main</code> и <code>git push friend ИМЯ</code>.</p></details>')
}
