/*
 * Six level adaptations, in the order of the source chapter:
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/branches
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 * A fresh, in-memory repository per attempt; no real user files or shell.
 */
const upstreamBranches=[32,33,34,35,36,37]
const upstreamBranchesMeta=[
 ['Путешествие по коммитам','На графе три версии. Найди, куда делись монеты, затем исправь обе записи в последней версии и сохрани новый коммит.'],
 ['Другая история','В зоопарке все пошло не так. Вернись к последнему безопасному моменту и сохрани альтернативное развитие событий. Ребенок должен быть снаружи, а лев сыт.'],
 ['Две вечеринки','Найди на графе две истории. Создай ветки birthday и concert, каждая должна указывать на свое событие.'],
 ['Когда ветка растет','Добавь по коммиту к двум историям. Сначала продолжи день рождения напрямую от коммита, не передвигая birthday. Затем продолжи концерт из ветки concert.'],
 ['Один путь до школы','Прочитай, чем закончился каждый маршрут. Оставь только ветку, на которой ты добрался до школы вовремя.'],
 ['Перепутанные ветки','Поставь coffee и baguette на подходящие коммиты. Затем продолжи историю в ветке donut: съешь пончик и сохрани результат.']
]
const coinBank='Копилка старшей сестры.\nВнутри 10 монет.\n',emptyBank='Копилка старшей сестры.\nКопилка пуста.\n'
const sister='Младшая сестра с кудрявыми волосами.\n', child='Ребенок очень любит кошек.\n', lion='cage/lion'
const coffeeEnd='Кофе выпит.\n', baguetteEnd='Багет съеден.\n', donutEnd='Пончик съеден.\n'
let branchLab
async function brDetach(id){
 await git.checkout({...repo,ref:id,force:true})
 // Preserve a direct HEAD, including when a full hash happens to match a branch tip.
 await git.writeRef({...repo,ref:'HEAD',value:id,force:true})
}
async function seedRouteBranches(){
 await git.init({...repo,defaultBranch:'main'})
 const q=branchLab={anchors:[],picked:'',info:'',created:[],files:[],drafts:new Map()}
 const snap=async(title,patch)=>{
  for(const [file,body] of Object.entries(patch)){
   if(body===null){await repo.fs.promises.unlink(repo.dir+'/'+file);await git.remove({...repo,filepath:file})}
   else{await write(file,body);await stage(file)}
  }
  const id=await commit(title);q.anchors.push(id);return id
 }
 const make=async(name,id)=>git.branch({...repo,ref:name,object:id})
 let start
 if(page===32){
  start=await snap('Копилка',{piggy_bank:coinBank})
  await snap('Пришла младшая сестра',{little_sister:sister})
  q.latest=await snap('Десять монет',{piggy_bank:emptyBank,little_sister:sister+'У нее 10 монет.\n'})
 }else if(page===33){
  await repo.fs.promises.mkdir(repo.dir+'/cage')
  await snap('У входа в зоопарк',{child,[lion]:'Лев очень голоден.\n'})
  q.fork=await snap('Купили леденец',{child:child+'У ребенка леденец.\n'})
  await snap('Ребенок полез в клетку',{child:null,'cage/child':child})
  await snap('Лев уже доволен',{'cage/child':null,[lion]:'Лев доволен.\n'})
  start=q.latest=await snap('После обеда',{[lion]:'Лев уснул.\n'})
 }else if(page===34||page===35){
  start=await snap('Приготовления к вечеру',{you:'Подарок упакован, билет на концерт в кармане.\n'})
  q.birthday=await snap('На дне рождения',{you:'Ты на дне рождения друга.\n'})
  await brDetach(start)
  q.concert=await snap('На концерте',{you:'Ты на концерте любимой группы.\n'})
  if(page===35){await make('birthday',q.birthday);await make('concert',q.concert)}
 }else if(page===36){
  start=await snap('Вышел из дома',{you:'Ты вышел из дома и идешь в школу.\n'})
  const right=await snap('Правая сторона улицы',{you:'Ты идешь по правой стороне улицы.\n'})
  q.leap=await snap('Прыжок через люк',{you:'Ты перепрыгнул люк и вовремя пришел в школу.\n'})
  await make('leap',q.leap)
  await brDetach(right)
  await make('friend',await snap('Новый знакомый',{you:'Ты провалился в люк. До школы не добрался.\n'}))
  await brDetach(start)
  const left=await snap('Левая сторона улицы',{you:'Ты перешел на левую сторону улицы.\n'})
  await make('music',await snap('Музыка сверху',{you:'Сверху упало пианино. До школы не добрался.\n'}))
  await brDetach(left)
  await make('ice-cream',await snap('По дороге за мороженым',{you:'Ты купил мороженое и опоздал в школу.\n'}))
 }else{
  start=await snap('Пустой стол',{you:'Нет багета, кофе или пончика.\n'})
  await snap('Куплен багет',{you:'Багет на столе.\n'})
  q.baguette=await snap('Съеден багет',{you:baguetteEnd})
  await make('coffee',q.baguette)
  await brDetach(start)
  await snap('Куплен кофе',{you:'Кофе на столе.\n'})
  q.coffee=await snap('Выпит кофе',{you:coffeeEnd})
  await make('baguette',q.coffee)
  await brDetach(start)
  q.donut=await snap('Куплен пончик',{you:'Пончик на столе.\n'})
  await make('donut',q.donut)
 }
 await brDetach(start)
 if(page!==37)await git.deleteBranch({...repo,ref:'main'})
 await snapshot()
 q.picked=view.find(f=>f.w)?.file||'';await brReadFiles()
 originalIds=new Set(nodes.map(n=>n.oid));selected=baseOid=headOid;problem='';lastResult=0;successfulOid=null
 done=false;actions={};log=[]
}
async function brReadFiles(){branchLab.files=await Promise.all(view.filter(f=>f.w).map(async f=>[f.file,await read(f.file)]))}
async function brResolve(ref){
 const rel=/^HEAD(?:\^(\d)?|~(\d{1,2}))?$/.exec(ref)
 if(rel){
  let id=headOid,n=ref==='HEAD'?0:Number(rel[1]||rel[2]||1)
  if(ref.startsWith('HEAD^')&&n>1)return (await git.readCommit({...repo,oid:id})).commit.parent[n-1]||fail('Такого родителя нет.')
  while(n--){const a=await git.readCommit({...repo,oid:id});id=a.commit.parent[0]||fail('У этой версии больше нет родителей.')}
  return id
 }
 if(/^[0-9a-f]{7,40}$/.test(ref)){
  const matches=nodes.filter(n=>n.oid.startsWith(ref))
  if(matches.length!==1)fail('Нужен уникальный хеш с графа.')
  return matches[0].oid
 }
 if((await git.listBranches(repo)).includes(ref))return refOid(ref)
 return fail('Выбери существующую ветку или коммит на графе.')
}
const brRef=async ref=>(await git.listBranches(repo)).includes(ref)?refOid(ref):null
const brContents=async(id,file)=>id&&(await git.listFiles({...repo,ref:id})).includes(file)?blob(id,file):''
const brParent=async id=>id?(await git.readCommit({...repo,oid:id})).commit.parent[0]:null
async function brWin(){
 const q=branchLab, f=(name,id=headOid)=>brContents(id,name)
 if(page===32)return await brParent(headOid)===q.latest&&await f('piggy_bank')===coinBank&&await f('little_sister')===sister
 if(page===33){
  const files=await git.listFiles({...repo,ref:headOid}), fed=await f(lion)
  return await brParent(headOid)===q.fork&&files.includes('child')&&!files.includes('cage/child')&&/(сыт|накорм|поел|мясо|fed)/iu.test(fed)&&!/(голод|не сыт|не накорм|не поел)/iu.test(fed)
 }
 if(page===34)return await brRef('birthday')===q.birthday&&await brRef('concert')===q.concert
 if(page===35){
  const concert=await brRef('concert')
  const concertIndex=q.created.findIndex(a=>a.branch==='concert'&&a.oid===concert)
  if(concertIndex<1)return false
  const detached=q.created.slice(0,concertIndex).filter(a=>a.branch===null)
  for(const a of detached)if(await brParent(a.oid)===q.birthday&&await f('you',a.oid)!==await f('you',q.birthday)){
   return await brRef('birthday')===q.birthday&&await brParent(concert)===q.concert&&await f('you',concert)!==await f('you',q.concert)
  }
  return false
 }
 if(page===36){const b=await git.listBranches(repo);return b.length===1&&b[0]==='leap'&&await brRef('leap')===q.leap}
 const donut=await brRef('donut'),copy=await f('you',donut)
 return q.created.some(a=>a.branch==='donut'&&a.oid===donut)&&await brRef('coffee')===q.coffee&&await brRef('baguette')===q.baguette&&await brParent(donut)===q.donut&&/(пончик съеден|съел[аи]? пончик|съела пончик|ate.*donut)/iu.test(copy)&&!/(не съел|не съеден)/iu.test(copy)
}
async function branchRouteOperation(x,source,replaying){
 const q=branchLab
 let changed=false,out='', move=false
 const edit=/^branch-edit:([^:]{1,50}):(.*)$/s.exec(x)
 const checkout=/^git (checkout|switch)( --detach)? ([a-zA-Z0-9_~^-]+)$/.exec(x)
 const branch=/^git branch(?: (-[dD]|-f))? ([a-z][a-z0-9-]{0,20})(?: ([a-z0-9~^-]+))?$/.exec(x)
 const reset=/^git reset --hard ([a-z0-9~^-]+)$/.exec(x)
 const commitLine=/^git commit -(m|am) (["'])(.{1,80})\2$/.exec(x)
 const add=/^git add (\.|[a-z][a-z0-9_/-]{0,38})$/.exec(x)
 if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Нет несохраненных изменений.':'')
 else if(x==='git branch')out=(current?'':'* (HEAD вне ветки)\n')+(await git.listBranches(repo)).map(n=>(n===current?'* ':'  ')+n).join('\n')
 else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='ls')out=q.files.map(([file])=>file).join('\n')
 else if(x.startsWith('cat ')){const file=q.files.find(a=>a[0]===x.slice(4));if(!file)fail('Такого файла в этой версии нет.');out=file[1]}
 else if(x==='git diff'||x==='git diff --staged')out=(x.endsWith('--staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('--staged')?f.stagedDiff:f.diff)).join('\n')
 else if(done)fail('Урок пройден. Для новой попытки нажми «Повторить урок».')
 else if(edit){
  if(!q.files.some(f=>f[0]===edit[1]))fail('Можно редактировать только файл из этой версии.')
  const copy=edit[2].trimEnd()+'\n'
  if(copy.length>2000)fail('Текст слишком длинный для учебного файла.')
  if(copy!==await read(edit[1])){await write(edit[1],copy);changed=true}
  q.drafts.delete(edit[1])
  out='Файл изменен. В истории пока ничего не изменилось.'
 }else if(checkout){
  if(q.drafts.size)fail('В редакторе остался черновик. Запиши его в файл или отмени ввод.')
  if(dirty().length||staged().length)fail('Сначала сохрани правки коммитом. Переход не должен их стереть.')
  const id=await brResolve(checkout[3]),named=await brRef(checkout[3]);if(named&&!checkout[2])await switchTo(checkout[3]);else await brDetach(id)
  changed=move=true;out='Текущая версия: '+short(id)+'.'
 }else if(branch){
  if(q.drafts.size)fail('В редакторе остался черновик. Запиши его в файл или отмени ввод.')
  const [,flag,name,ref]=branch,existing=await brRef(name)
  if(flag==='-d'||flag==='-D'){
   if(!existing||current===name)fail('Нельзя удалить текущую или отсутствующую ветку.')
   if(flag==='-d'&&existing!==headOid&&!await git.isDescendent({...repo,oid:headOid,ancestor:existing}))fail('Ветка не объединена. Принудительное удаление доступно только в этой учебной копии.')
   await git.deleteBranch({...repo,ref:name});out='Ветка '+name+' удалена.'
  }else{
   if(flag==='-f'&&current===name)fail('Текущую ветку нельзя передвинуть этой командой.')
   if(!flag&&existing)fail('Ветка с таким именем уже есть.')
   if(!existing&&(await git.listBranches(repo)).length>=12)fail('В этой задаче слишком много пробных веток.')
   const id=ref?await brResolve(ref):headOid
   await git.writeRef({...repo,ref:'refs/heads/'+name,value:id,force:flag==='-f'})
   out='Ветка '+name+' указывает на '+short(id)+'.'
  }
  changed=true
 }else if(reset){
  if(page!==37||!current)fail('Сначала переключись на названную ветку в этом уроке.')
  if(q.drafts.size||dirty().length||staged().length)fail('Сначала сохрани изменения. Не сбрасываю несохраненные файлы.')
  const id=await brResolve(reset[1]),name=current
  // Check out the destination tree before moving the reference, so changes are reflected in index and working tree.
  await brDetach(id);await git.writeRef({...repo,ref:'refs/heads/'+name,value:id,force:true});await switchTo(name)
  changed=move=true;out='Ветка '+name+' передвинулась на '+short(id)+'.'
 }else if(add){
  const files=add[1]==='.'?dirty().map(f=>f.file):[add[1]]
  if(files.some(file=>!q.files.some(f=>f[0]===file)))fail('Такого файла здесь нет.')
  for(const file of files)await stage(file)
  changed=files.length>0;out='Выбранные правки подготовлены к коммиту.'
 }else if(commitLine){
  if(q.drafts.size)fail('В редакторе остался черновик. Запиши его в файл или отмени ввод.')
  if(commitLine[1]==='am'){for(const f of dirty().filter(f=>f.h))await stage(f.file);await snapshot(false)}
  if(!staged().length)fail('Нет правок для коммита.')
  const id=await commit(commitLine[3]);q.created.push({oid:id,branch:current??null});changed=move=true
  out='Коммит '+short(id)+' сохранен'+(current?' в ветке '+current:' вне ветки')+'.'
 }else fail('Эта команда не входит в текущий урок. Открой «Подсказку».')
 if(changed){
  await snapshot();await brReadFiles()
  if(!q.files.some(f=>f[0]===q.picked))q.picked=q.files[0]?.[0]||''
  if(move||!nodes.some(n=>n.oid===selected))selected=headOid
  actions[source]=source
  done=await brWin()
  q.info=done?'Цель выполнена. Проверь результат на графе.':out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить '+edit[1]:x)+(out?'\n'+feedback(x,out):''))
}
function brPick(name){if(!busy&&branchLab.files.some(f=>f[0]===name)){branchLab.picked=name;paint('[data-br-file][aria-pressed=true]')}}
function brSend(x){send(x)}
function brDraft(value){
 const q=branchLab,file=q.picked,copy=q.files.find(a=>a[0]===file)?.[1]
 if(value===copy)q.drafts.delete(file);else q.drafts.set(file,value)
}
function brCancel(){branchLab.drafts.delete(branchLab.picked);paint('#br-body')}
function brEdit(form){const x='branch-edit:'+branchLab.picked+':'+form.elements.body.value;send(x)}
function brBranch(form){const name=form.elements.name.value.trim();if(/^[a-z][a-z0-9-]{0,20}$/.test(name))send('git branch '+name+' '+short(selected))}
function brCommit(form){
 const copy=form.elements.message.value.trim()
 if(copy&&!/["']/.test(copy))send('git commit -am "'+copy+'"')
 else {note='Введи короткое сообщение без кавычек.';paint('#br-message')}
}
function branchRoutePanel(){
 const q=branchLab, selectedNode=nodes.find(n=>n.oid===selected), stagedCount=staged().length
 const button=(t,x,cls='soft')=>B(t,'brSend('+JSON.stringify(x)+')',cls)
 const can=mode==='play'&&!done,viewFile=q.files.find(f=>f[0]===q.picked)
 const tabs=q.files.map(([name])=>fileTile(name,'brPick('+JSON.stringify(name)+')',q.picked===name,'data-br-file')).join('')
 const file=viewFile?(can&&[32,33,35,37].includes(page)?'<form class="branch-editor" onsubmit="event.preventDefault();brEdit(this)"><label for="br-body">Текст файла</label><textarea id="br-body" name="body" maxlength="1600" rows="4" oninput="brDraft(this.value)">'+esc(q.drafts.get(q.picked)??viewFile[1])+'</textarea><div class="branch-edit-buttons"><button type="submit" class="soft">Записать в файл</button>'+B('Отменить ввод','brCancel()','branch-cancel')+'</div></form>':filePreview(viewFile[0],viewFile[1])):'<p>В этом снимке нет файлов.</p>'
 const branches=[...refs.keys()].filter(n=>/^[a-z][a-z0-9-]{0,20}$/.test(n))
 const target=selectedNode?esc(message(selectedNode))+' · '+short(selected):'Выбери точку на графе'
 return '<section class="branch-lab"><div class="explorer-grid" role="group" aria-label="Файлы снимка">'+tabs+'</div>'+file+
 (can?'<div class="branch-actions"><div class="branch-target"><span>Выбранная точка</span><strong>'+target+'</strong>'+button('Перейти к коммиту','git checkout '+short(selected))+'</div>'+
 (page===34?'<form class="branch-create" onsubmit="event.preventDefault();brBranch(this)"><label for="br-name">Новая ветка на выбранной точке</label><input id="br-name" name="name" maxlength="21" pattern="[a-z][a-z0-9\\-]{0,20}" required placeholder="Имя ветки"><button type="submit" class="main">Создать ветку</button></form>':'')+
 ([35,36,37].includes(page)&&branches.length?'<div class="branch-refs"><small>Ветки</small>'+branches.map(n=>'<div><code>'+n+'</code>'+button('Перейти на '+n,'git switch '+n)+(page===36?button('Удалить '+n,'git branch -D '+n):'')+'</div>').join('')+'</div>':'')+
 (page===37&&current?button('Передвинуть '+esc(current)+' на выбранный коммит','git reset --hard '+short(selected)):'')+
 ([32,33,35,37].includes(page)&&dirty().length+stagedCount?'<form class="branch-create" onsubmit="event.preventDefault();brCommit(this)"><label for="br-message">Сообщение коммита</label><input id="br-message" name="message" maxlength="80" required placeholder="Что изменилось?"><button type="submit" class="main">Сохранить коммит</button></form>':'')+'</div>':'')+
 (q.info&&!done?'<p role="status" class="branch-result">'+esc(q.info)+'</p>':'')+'</section>'
}
function branchRouteHelp(){
 const hints=[
  'Нажимай на точки графа, чтобы выбрать снимок. «Перейти к коммиту» открывает его рабочие файлы. Сравни начало и конец истории.',
  'Найди версию непосредственно перед тем, как ребенок полез в клетку. В новой истории оставь ребенка снаружи и опиши, чем льва покормили.',
  'Посмотри, что написано в файле в двух концах истории. Выбирай точку, к которой прикрепляешь имя ветки.',
  'Прямой переход к коммиту оставляет HEAD вне ветки. Переход по имени ветки привязывает HEAD к ней. Сравни, куда передвинулись подписи после коммита.',
  'По очереди открой истории веток. После осмотра вернись к любой точке вне ветки, чтобы удалять ненужные маршруты.',
  'Сначала переключись на ветку по имени, затем выбери подходящую точку и передвинь ветку. Пончик требует нового коммита, а не одного перемещения.'
 ]
 pop('Подсказка','<p>'+hints[page-32]+'</p><details><summary>Команды для этого урока</summary><p><code>git checkout ХЕШ</code> открывает снимок; <code>git switch ИМЯ</code> выбирает ветку; <code>git branch ИМЯ ХЕШ</code> создает ветку; <code>git add .</code> и <code>git commit -m "Сообщение"</code> сохраняют изменения.</p></details>')
}
