const names=['meeting.txt','notes.txt','invite.txt']
const meeting=t=>'Встреча команды\nНачало '+t+':00\nЗал 4\n'
const booking=(hour,room)=>'Встреча команды\nНачало '+hour+':00 · Зал '+room+'\n'
let pendingMerge=null, conflictText='', mergeNotice='', mergeMiss=false
let historyGoal=null, historyResult='', historyWrong=false
let stashState=null, rebaseState=null
const marker=/^(<{7}|={7}|>{7}|\|{7})/m
const ideas='Идеи для обсуждения\n'
let repo, clock, view, nodes, refs, current, selected, done, actions, log, busy=false
const refOid=ref=>git.resolveRef({...repo,ref})
const write=(file,text)=>repo.fs.promises.writeFile('/repo/'+file,text)
const read=async file=>new TextDecoder().decode(await repo.fs.promises.readFile('/repo/'+file))
const stage=filepath=>git.add({...repo,filepath})
const commit=message=>git.commit({...repo,message,author:{name:'Student',email:'git@example.invalid',timestamp:++clock,timezoneOffset:0}})
const switchTo=ref=>git.checkout({...repo,ref})
let mistakeOid,originalIds,headOid,baseOid,problem='',lastResult=0,successfulOid
const mainRef=()=>refs.get('main')
async function guardedCheckout(ref,id){
 // checkout may rebuild the index. Refuse a lossy transition in this adapter.
 if(staged().length)fail('Переход между разными снимками с подготовленными правками пока не поддерживается. Индекс сохранён.')
 for(const f of dirty()){
  const files=await git.listFiles({...repo,ref:id})
  if(!files.includes(f.file)||await blob(id,f.file)!==await blob(headOid,f.file))
   fail('В этой версии переход затронет '+f.file+'. Сначала сохрани правки.')
 }
 await switchTo(ref)
}
async function snapshot(refreshRefs=true){
 if(refreshRefs){
 current=await git.currentBranch(repo)
 headOid=await refOid("HEAD").catch(e=>{if((page===63||page===41||page===16&&boot.initialized&&!boot.result)&&e.code==="NotFoundError")return null;throw e})
 refs=new Map()
 const objects=new Map()
 const [heads,origin,teacher,friend,team]=await Promise.all([
  git.listBranches(repo),git.listBranches({...repo,remote:'origin'}),
  page===29?git.listBranches({...repo,remote:'teacher'}):[],
  (page>=45&&page<=46||page===62||page===64)?git.listBranches({...repo,remote:'friend'}):[],
  page===50?git.listBranches({...repo,remote:'team'}):[],
 ])
 const names=[...heads,...origin.map(b=>'origin/'+b),...teacher.map(b=>'teacher/'+b),...friend.map(b=>'friend/'+b),...team.map(b=>'team/'+b)]
 const tips=await Promise.all(names.filter(n=>!n.endsWith('/HEAD')).map(async ref=>[ref,await refOid(ref)]))
 const collect=async oid=>{
  if(!oid||objects.has(oid))return
  const entry=await git.readCommit({...repo,oid})
  objects.set(oid,entry)
  for(const parent of entry.commit.parent)await collect(parent)
 }
 for(const [name,oid] of tips){refs.set(name,oid);await collect(oid)}
 if(!current&&headOid)await collect(headOid)
 if(page>=47&&page<=48)for(const oid of routeRewriteLab.anchors)await collect(oid)
 if(page>=49&&page<=51)for(const oid of routeRepairLab.archive)await collect(oid)
 if(page===53)for(const oid of routeSearchLab.series)await collect(oid)
 if(page>=32&&page<=37)for(const oid of [...branchLab.anchors,...branchLab.created.map(c=>c.oid)])await collect(oid)
 nodes=[...objects.values()].sort((a,b)=>b.commit.author.timestamp-a.commit.author.timestamp)
 }
 const index=new Map()
 await git.walk({...repo,trees:[git.STAGE()],map:async (path,[entry])=>{
  if(await entry.type()==='blob')index.set(path,await entry.oid())
 }})
 view=[]
 for(const [file,h,w,i] of await git.statusMatrix(repo)){
  const indexOid=index.get(file)
  const f={file,h,w,i,indexOid,staged:h!==i,dirty:w!==i,diff:'',stagedDiff:''}
  if(f.dirty||f.staged){
   const indexed=await blob(indexOid)
   f.indexedText=indexed
   if(f.dirty){f.workingText=w?await read(file):'';f.diff=changes(indexed,f.workingText)}
   if(f.staged)f.stagedDiff=changes(h?await blob(headOid,file):'',indexed)
  }
  view.push(f)
 }
}
async function seed(){
 repo={fs:makeFS(),dir:'/repo'}
 await repo.fs.promises.mkdir(repo.dir)
 clock=1750000000
 if(page>=66){await seedWorkshop();return}
 if(page>=63){await seedRouteFree();return}
 if(page>=59){await seedRouteTag();return}
 if(page>=54){await seedRouteStash();return}
 if(page===53){await seedRouteSearch();return}
 if(page===52){await seedRouteWorkflow();return}
 if(page>=49){await seedRouteRepair();return}
 if(page>=47){await seedRouteRewrite();return}
 if(page>=45){await seedRouteRemote();return}
 if(page>=40){await seedRouteIndex();return}
 if(page>=38){await seedRouteMerge();return}
 if(page>=32){await seedRouteBranches();return}
 if(page>=24){await seedRouteIntro();return}
 if(page===16){await seedBoot();return}
 await git.init({...repo,defaultBranch:'main'})
 if(page>=12){
  pendingMerge=null;conflictText='';mergeNotice='';mergeMiss=false
  if(page===12)await seedExam();else if(page===13)await seedPatch();else if(page===14)await seedRecovery();else if(page===15)await seedPaths();else if(page===17)await seedReview();else if(page===18)await seedAmend();else if(page===19)await seedSandbox();else if(page<22)await seedExtra();else await seedRestore()
  await snapshot()
  originalIds=new Set(nodes.map(n=>n.oid));selected=headOid;problem='';baseOid=headOid;lastResult=0;successfulOid=null
  done=false;actions={};log=[];return
 }
 await write('README.md','Команда\n');await stage('README.md');await commit('Начало проекта')
 await write(names[0],page===6?booking(18,4):meeting(18));await stage(names[0]);await commit('Добавлена встреча')
 await git.branch({...repo,ref:'invite'});await switchTo('invite')
 if(page===6){await write(names[0],booking(18,7));await stage(names[0]);await commit('Новый зал: 7')}
 else if(page===9){await write(names[0],meeting(17));await stage(names[0]);await commit('Другое время: 17:00')}
 else {await write('invite.txt','Ждём вас!\n');await stage('invite.txt');await commit('Текст приглашения')}
 await switchTo('main')
 await write(names[1],'');await stage(names[1]);await commit('Добавлены заметки')
 if(page!==1)await write(names[0],page===6?booking(19,4):meeting(19))
 if(page>=4){await stage(names[0]);await commit(s.startTitle||'Новое время встречи')}
 if(page===3||page===4)await write(names[1],ideas)
 if(page===7){
  await write(names[0],meeting(20));await stage(names[0]);historyGoal=await commit('Ошибочное время 20:00')
  await write(names[1],ideas);await stage(names[1]);await commit('Сохранены идеи команды')
 }else if(page===8){
  await switchTo('invite')
  await write('README.md','Команда\nЧерновик, не переносить\n')
  await stage('README.md');await commit('Черновые изменения')
  await write(names[2],'Ждём вас!\nВозьмите пропуск.\n');await stage(names[2]);await commit('Добавлен пропуск')
  await switchTo('main')
  // An independently prepared baseline file; cherry-pick should copy only the added line.
  await write(names[2],'Ждём вас!\n');await stage(names[2]);await commit('Подготовлено приглашение')
  historyGoal=await refOid('invite')
 }else historyGoal=null
 historyResult='';historyWrong=false;stashState=null;rebaseState=null
 if(page===10){
  const fork=await refOid('HEAD');await git.branch({...repo,ref:'draft'});await switchTo('draft')
  await write(names[1],ideas);await stage(names[1]);const original=await commit('Добавлены идеи команды')
  await switchTo('main');await write(names[0],meeting(20));await stage(names[0]);const base=await commit('Согласовано новое время')
  await switchTo('draft');rebaseState={fork,original,base,rewritten:null}
 }
 if(page===9){
  await git.setConfig({...repo,path:'user.name',value:'Student'})
  await git.setConfig({...repo,path:'user.email',value:'git@example.invalid'})
  await write(names[0],meeting(20))
  stashState={base:await refOid('HEAD'),invite:await refOid('invite'),saved:false,visited:false,returned:false,restored:false}
 }
 if(page===11)await seedTeam()
 await snapshot()
 originalIds=new Set(nodes.map(n=>n.oid));selected=headOid;problem='';baseOid=headOid;lastResult=0;successfulOid=null
 done=false;actions={};log=[];pendingMerge=null;conflictText='';mergeNotice='';mergeMiss=false
}
const dirty=()=>view.filter(f=>f.dirty)
const staged=()=>view.filter(f=>f.staged)
const stagedFile=file=>staged().some(f=>f.file===file)
const target=()=>names[page===4?1:0]
const short=oid=>oid.slice(0,7)
const message=entry=>entry.commit.message.trim()
const summary=()=>pendingMerge&&!pendingMerge.staged?'UU '+names[0]:view.filter(f=>f.dirty||f.staged).map(f=>{
 const index=!f.staged?' ':!f.h?'A':!f.i?'D':'M'
 const work=!f.dirty?' ':!f.w?'D':'M'
 return (!f.h&&!f.i?'??':index+work)+' '+f.file
}).join('\n')
const score=()=>lastResult||earned()
const earned=()=>new Set(Object.values(actions)).size===2?2:Object.values(actions).includes('cli')?3:1
const fail=t=>{throw new Error(t)}
const feedback=(command,output)=>typeof displayFeedback==='function'?displayFeedback(command,output):output
async function conflictOperation(x,source,replaying){
 const file=names[0],mergeDir=repo.dir+'/.git/',fs=repo.fs.promises
 let result='', mutation=true
 if(x==='git merge invite'&&!pendingMerge&&!done&&!mergeMiss){
  if(current!=='main'||dirty().length||staged().length)fail('Слияние начинается на чистой ветке main.')
  const [ours,theirs]=[headOid,refs.get('invite')]
  try{
   await git.merge({...repo,theirs:'invite',ours:'main',abortOnConflict:false,author:{name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}})
   fail('Ожидался конфликт в meeting.txt.')
  }catch(e){if(e.code!=='MergeConflictError'||e.data?.filepaths?.join()!==file)throw e}
  conflictText=await read(file)
  if(!marker.test(conflictText))fail('Git не вернул ожидаемые маркеры конфликта.')
  await fs.writeFile(mergeDir+'ORIG_HEAD',ours+'\n')
  await fs.writeFile(mergeDir+'MERGE_HEAD',theirs+'\n')
  await fs.writeFile(mergeDir+'MERGE_MSG',"Merge branch 'invite' into main\n")
  pendingMerge={ours,theirs,edited:false,staged:false,stale:false};actions={merge:source};mergeNotice=''
  result='Конфликт в meeting.txt. HEAD не изменился. Исправь файл или отмени слияние.'
 }else if(x.startsWith('edit-conflict:')&&source==='edit'&&pendingMerge){
  const line=x.slice('edit-conflict:'.length)
  if(!/^Начало (?:[01]\d|2[0-3]):00 · Зал [1-9]$/.test(line))fail('Нужны время и номер зала в исходном формате.')
  await write(file,'Встреча команды\n'+line+'\n')
  conflictText=await read(file)
  pendingMerge.edited=true;pendingMerge.stale=pendingMerge.staged;mergeNotice=''
  result='Файл сохранён. Чтобы снять конфликт, подготовь его.'
 }else if((x==='git add meeting.txt'||x==='git add .')&&pendingMerge){
  if(!pendingMerge.edited||marker.test(await read(file)))fail('Сначала замени конфликтующие варианты одной согласованной строкой.')
  await stage(file);pendingMerge.staged=true;pendingMerge.stale=false;actions.stage=source;mergeNotice=''
  result='Исправленный файл в индексе. Слияние ещё не завершено.'
 }else if(x==='git merge --abort'&&pendingMerge){
  const {ours}=pendingMerge
  // Only for this clean-start, one-file exercise: discard an unsaved resolution.
  if(pendingMerge.edited){await write(file,await blob(ours,file));await stage(file)}
  await git.abortMerge({...repo,commit:ours})
  for(const name of ['MERGE_HEAD','MERGE_MSG'])try{await fs.unlink(mergeDir+name)}catch(e){if(e.code!=='ENOENT')throw e}
  pendingMerge=null;actions={};conflictText='';mergeNotice='Слияние отменено. В main вернулась исходная версия.'
  result=mergeNotice
 }else if((x==='git merge --continue'||/^git commit -m (["']).{1,80}\1$/.test(x))&&pendingMerge){
  if(!pendingMerge.staged)fail('Конфликт ещё открыт. Исправь файл и добавь его в индекс.')
  const {ours,theirs}=pendingMerge, indexed=view.find(f=>f.file===file)?.indexOid
  if(!indexed||marker.test(await blob(indexed)))fail('В индексе остались маркеры конфликта.')
  const preserved=await blob(indexed)===booking(19,7)
  const msg=x==='git merge --continue'?"Merge branch 'invite' into main":x.slice(15,-1)
  const oid=await git.commit({...repo,message:msg,parent:[ours,theirs],author:{name:'Student',email:'git@example.invalid',timestamp:++clock,timezoneOffset:0}})
  const c=(await git.readCommit({...repo,oid})).commit
  if(c.parent.join()!==[ours,theirs].join()||(await blob(oid,file)===booking(19,7))!==preserved)fail('Не удалось подтвердить слияние.')
  for(const name of ['MERGE_HEAD','MERGE_MSG'])try{await fs.unlink(mergeDir+name)}catch(e){if(e.code!=='ENOENT')throw e}
  pendingMerge=null;actions.commit=source
  if(preserved){done=true;lastResult=earned();mergeNotice='Время и зал сохранены в одном коммите.'}
  else {mergeMiss=true;mergeNotice='Git создал коммит, но одна правка потерялась. Посмотри снимок нового коммита и повтори урок.';if(!replaying)rememberMiss()}
  result=mergeNotice
 }else if(x==='git status'||x==='git status --short'){
  mutation=false
  result=x.endsWith('short')?summary():pendingMerge?(pendingMerge.staged?'Слияние продолжается. Исправленный файл подготовлен.':'Слияние продолжается. Конфликт в '+file+'.'):'Ветка main. '+(summary()||'Рабочее дерево чистое.')
 }else if(x==='git diff'||x==='git diff --staged'||x==='git diff --cached'){
  mutation=false
  result=x==='git diff'?(pendingMerge&&!pendingMerge.staged?await read(file):dirty().map(f=>f.diff).join('\n')):staged().map(f=>f.stagedDiff).join('\n')
 }else if(x==='git log --oneline'){
  mutation=false;result=(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 }else if(x==='git branch'){
  mutation=false;result=(await git.listBranches(repo)).map(b=>(b===current?'* ':'  ')+b).join('\n')
 }else fail('Эта команда не подходит для текущего состояния урока.')
 if(mutation){await snapshot();selected=headOid;if(!replaying){s.attempts[6].push([x,source]);if(done){s.best[6]=Math.max(s.best[6]||0,score());s.done[5]=true}save()}}
 if(source!=='edit')log.push('$ '+x+(result?'\n'+feedback(x,result):''))
 else log.push(result)
}
async function historyOperation(x,source,replaying){
 const op=x.match(/^git (revert(?: --no-edit)?|cherry-pick) ([0-9a-f]{7,40})$/)
 let output='',mutation=false
 if(op){
  if(done||historyWrong)fail('Эта попытка уже завершилась. Чтобы попробовать снова, начни новый раунд.')
  if(current!=='main'||dirty().length||staged().length)fail('Сначала вернись на чистую ветку main.')
  const verb=op[1].split(' ')[0], prefix=op[2]
  if(verb!==(page===7?'revert':'cherry-pick'))fail('Для этого задания нужна другая операция. Смотри условие и справку.')
  const matches=nodes.filter(n=>n.oid.startsWith(prefix))
  if(matches.length!==1)fail('Выбери коммит на графе или уточни хеш через git log.')
  const picked=matches[0], before=headOid, priorInvite=refs.get('invite')
  const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
  let oid
  if(page===7){
   // A narrow inverse-patch adapter: one existing text file, no overlaps, one parent.
   const ancestry=(await git.log({...repo,ref:'HEAD'})).map(n=>n.oid)
   if(!ancestry.includes(picked.oid)||picked.commit.parent.length!==1)fail('В этом уроке можно отменить обычный коммит из истории main.')
   const parent=picked.commit.parent[0]
   const files=await git.listFiles({...repo,ref:picked.oid})
   const parentPaths=await git.listFiles({...repo,ref:parent})
   if([...files].sort().join()!==[...parentPaths].sort().join())fail('Этот коммит добавляет или удаляет файлы. Учебная команда не обрабатывает такой случай.')
   const changed=[]
   for(const name of files){
    const from=await blob(parent,name),to=await blob(picked.oid,name)
    if(from!==to)changed.push({name,from,to})
   }
   if(changed.length!==1)fail('Для этого урока нужен коммит, изменивший один файл.')
   const {name,from,to}=changed[0]
   if(await blob(before,name)!==to)fail('Этот файл позже правили снова. Учебная команда не откатывает пересекающиеся изменения.')
   await write(name,from);await stage(name)
   oid=await git.commit({...repo,message:'Revert "'+message(picked)+'"\n\nThis reverts commit '+picked.oid+'.',author})
  }else{
   if(picked.commit.parent.length!==1)fail('Выбери обычный коммит с правкой, а не слияние.')
   const inMain=(await git.log({...repo,ref:'HEAD'})).some(n=>n.oid===picked.oid)
   if(inMain)fail('Этот коммит уже в main. Найди нужную правку в invite.')
   const result=await git.cherryPick({...repo,oid:picked.oid,committer:author,abortOnConflict:true})
   await git.checkout({...repo,ref:'main',force:true})
   oid=await refOid('HEAD')
   if(oid===before)fail('Перенос не создал новый коммит.')
  }
  clock++
  await snapshot();selected=headOid
  const created=(await git.readCommit({...repo,oid})).commit
  const expected=page===7?await blob(oid,names[0])===meeting(19)&&await blob(oid,names[1])===ideas:
      await blob(oid,names[2])==='Ждём вас!\nВозьмите пропуск.\n'&&await blob(oid,'README.md')==='Команда\n'
  if(created.parent.join()!==before||refs.get('invite')!==priorInvite)fail('Не удалось подтвердить, что исходная история сохранена.')
  done=picked.oid===historyGoal&&expected;historyWrong=!done
  if(done){actions[verb]=source;lastResult=earned();output=page===7?'Время восстановлено новым коммитом. Последующие идеи остались.':'Правка перенесена. Ветка invite не изменилась, черновик остался в ней.'}
  else {if(!replaying)rememberMiss();output='Коммит создан, но выбрана не та правка. Посмотри снимок и повтори попытку.'}
  historyResult=output;mutation=true
 }else if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Ветка main. Рабочее дерево чистое.':'')
 else if(/^git log --oneline(?: (?:--all|invite|main))?$/.test(x)){
  const ref=x.split(' ')[3]
  const entries=ref==='--all'?nodes:await git.log({...repo,ref:ref||'HEAD'})
  output=entries.map(n=>short(n.oid)+' '+message(n)).join('\n')
 }else if(x==='git branch')output=(await git.listBranches(repo)).map(n=>(n===current?'* ':'  ')+n).join('\n')
 else fail('Команда не входит в этот урок. Открой справку.')
 if(mutation&&!replaying){s.attempts[page].push([x,source]);if(done){s.best[page]=Math.max(s.best[page]||0,score());s.done[page-1]=true}save()}
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
async function stashOperation(x,source,replaying){
 const file=names[0], state=stashState
 let outcome='', changed=false
 if(x==='git stash'||x==='git stash push'||x==="git stash push -m 'Черновик'"||x==='git stash push -m "Черновик"'){
  if(state.saved||state.restored||current!=='main'||headOid!==state.base||staged().length||
     dirty().length!==1||dirty()[0].file!==file||await read(file)!==meeting(20))fail('Для этого шага нужен исходный черновик на main.')
  await git.stash({...repo,op:'push',message:x.includes(' -m ')?'Черновик':''})
  await snapshot()
  if(dirty().length||staged().length||headOid!==state.base)fail('Не удалось подтвердить, что черновик отложен.')
  state.saved=true;actions.stash=source;changed=true
  outcome='Черновик отложен. В рабочем файле снова 19:00.'
 }else if(x==='git switch invite'||x==='git switch main'){
  const dest=x.split(' ').at(-1)
  if(current===dest)fail('Ты уже на ветке '+dest+'.')
  if(dirty().length||staged().length)fail('Переход затронул бы незаконченный черновик. Сначала отложи правку.')
  if(!state.saved||state.restored)fail('Сначала отложи текущую правку.')
  const expect=dest==='main'?state.base:state.invite
  if(await refOid(dest)!==expect)fail('Вершина ветки изменилась. Переход не выполнен.')
  await guardedCheckout(dest,expect);await snapshot()
  if(current!==dest||headOid!==expect)fail('Не удалось подтвердить переход.')
  selected=headOid;changed=true
  if(dest==='invite'){state.visited=true;state.returned=false;actions.visit=source;delete actions.back;outcome='В invite время 17:00. Черновик остался отложенным.'}
  else {state.returned=state.visited;actions.back=source;outcome='Ты снова на main. Теперь можно вернуть черновик.'}
 }else if(x==='git stash pop'){
  // The vendored pop overwrites files. Do not send it to a different or dirty tree.
  if(!state.saved||!state.returned||state.restored||current!=='main'||headOid!==state.base||dirty().length||staged().length)fail('Вернись на чистую main перед восстановлением черновика.')
  const list=await git.stash({...repo,op:'list'})
  if(!Array.isArray(list)||list.length!==1)fail('Ожидался ровно один отложенный черновик.')
  await git.stash({...repo,op:'pop'})
  await snapshot()
  const after=await git.stash({...repo,op:'list'})
  if(await read(file)!==meeting(20)||summary()!==' M '+file||after.length||refs.get('main')!==state.base||
     refs.get('invite')!==state.invite)fail('Не удалось подтвердить восстановление.')
  state.saved=false;state.restored=true;actions.pop=source;done=true;lastResult=earned();changed=true
  outcome='Черновик вернулся в рабочий файл, не став коммитом.'
 }else if(x==='git status'||x==='git status --short')outcome=summary()||(x==='git status'?'Ветка '+current+'. Рабочее дерево чистое.':'')
 else if(x==='git stash list'){
  const items=await git.stash({...repo,op:'list'})
  outcome=items.length?'stash@{0} · Отложенный черновик':'Нет отложенных изменений.'
 }else if(x==='git diff')outcome=dirty().map(f=>f.diff).join('\n')
 else if(x==='git log --oneline')outcome=(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else fail('Команда не входит в этот урок. Загляни в справку.')
 if(changed&&!replaying){s.attempts[9].push([x,source]);if(done){s.best[9]=Math.max(s.best[9]||0,score());s.done[8]=true}save()}
 log.push('$ '+x+(outcome?'\n'+feedback(x,outcome):''))
}
async function rebaseOperation(x,source,replaying){
 const q=rebaseState
 let outcome=''
 if(x==='git rebase main'){
  if(done||current!=='draft'||headOid!==q.original||refs.get('main')!==q.base||dirty().length||staged().length)fail('Учебный перенос возможен только на исходной чистой ветке draft.')
  const old=await git.readCommit({...repo,oid:q.original}), workRef='versions-rebase-turn'
  if(old.commit.parent.join()!==q.fork||refs.has(workRef))fail('Этот урок переносит ровно один обычный коммит.')
  let rewritten=null
  await git.writeRef({...repo,ref:'refs/heads/'+workRef,value:q.base})
  try{
   await switchTo(workRef)
   const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
   const oid=await git.cherryPick({...repo,oid:q.original,noUpdateBranch:true,abortOnConflict:true,committer:author})
   const check=(await git.readCommit({...repo,oid})).commit
   if(oid===q.original||check.parent.join()!==q.base||check.message!==old.commit.message||
      await blob(oid,names[0])!==meeting(20)||await blob(oid,names[1])!==ideas||
      await refOid('draft')!==q.original||await refOid('main')!==q.base)fail('Новый коммит не прошёл проверку.')
   await git.writeRef({...repo,ref:'refs/heads/draft',value:oid,force:true})
   await git.checkout({...repo,ref:'draft',force:true})
   await git.deleteBranch({...repo,ref:workRef})
   rewritten=oid
  }catch(e){
   await git.writeRef({...repo,ref:'refs/heads/draft',value:q.original,force:true})
   await git.checkout({...repo,ref:'draft',force:true})
   if((await git.listBranches(repo)).includes(workRef))await git.deleteBranch({...repo,ref:workRef})
   await snapshot()
   fail('Перенос не выполнен, draft восстановлена. '+e.message)
  }
  clock++;await snapshot();selected=headOid;q.rewritten=rewritten
  if(current!=='draft'||headOid!==rewritten||refs.get('main')!==q.base||dirty().length||staged().length)fail('Не удалось подтвердить итог переноса.')
  done=true;actions.rebase=source;lastResult=earned()
  outcome='draft теперь поверх main. Хеш перенесённого коммита изменился.'
  if(!replaying){s.attempts[10].push([x,source]);s.best[10]=Math.max(s.best[10]||0,score());s.done[9]=true;save()}
 }else if(x==='git status'||x==='git status --short')outcome=summary()||(x==='git status'?'Ветка draft. Рабочее дерево чистое.':'')
 else if(x==='git log --oneline'||x==='git log --oneline --all')outcome=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else fail('Этот урок поддерживает перенос одного коммита без конфликта. Обратись к справке.')
 log.push('$ '+x+(outcome?'\n'+feedback(x,outcome):''))
}
async function operation(x,source,replaying=false){
 if(page===6)return conflictOperation(x,source,replaying)
 if(page===7||page===8)return historyOperation(x,source,replaying)
 if(page===9)return stashOperation(x,source,replaying)
 if(page===10)return rebaseOperation(x,source,replaying)
 if(page===11)return teamOperation(x,source,replaying)
 if(page===12)return examOperation(x,source,replaying)
 if(page===13)return patchOperation(x,source,replaying)
 if(page===14)return recoveryOperation(x,source,replaying)
 if(page===15)return pathsOperation(x,source,replaying)
 if(page===16)return bootOperation(x,source,replaying)
 if(page===17)return reviewOperation(x,source,replaying)
 if(page===18)return amendOperation(x,source,replaying)
 if(page===19)return sandboxOperation(x,source,replaying)
 if(page>=66)return workshopOperation(x,source,replaying)
 if(page>=63)return freeRouteOperation(x,source,replaying)
 if(page>=59)return tagRouteOperation(x,source,replaying)
 if(page>=54)return stashRouteOperation(x,source,replaying)
 if(page===53)return routeSearchOperation(x,source,replaying)
 if(page===52)return workflowRouteOperation(x,source,replaying)
 if(page>=49)return routeRepairOperation(x,source,replaying)
 if(page>=47)return routeRewriteOperation(x,source,replaying)
 if(page>=45)return routeRemoteOperation(x,source,replaying)
 if(page>=40)return routeIndexOperation(x,source,replaying)
 if(page>=38)return routeMergeOperation(x,source,replaying)
 if(page>=32)return branchRouteOperation(x,source,replaying)
 if(page>=30)return roomOperation(x,source,replaying)
 if(page>=24)return introOperation(x,source,replaying)
 if(page>=22)return restoreOperation(x,source,replaying)
 if(page>=20)return extraOperation(x,source,replaying)
 let out='',mutation=false,created=false
 const m=x.match(/^git (add|restore --staged) (meeting\.txt|notes\.txt|invite\.txt|\.)$/)
 const c=x.match(/^git commit -m (["'])(.{1,80})\1$/)
 const branch=x.match(/^git (branch|switch -c|checkout -b|switch|checkout) ([a-zA-Z][a-zA-Z0-9_-]*)$/)
 const detach=x.match(/^git (?:switch --detach|checkout) ([0-9a-f]{7,40})$/)
 const merge=x.match(/^git merge ([a-zA-Z][a-zA-Z0-9_-]*)$/)
 const head=headOid
 if(x==='git status'||x==='git status --short'){
  await snapshot()
  out=x.endsWith('short')?summary():(current?'Ветка '+current:'HEAD · '+short(headOid))+'\nИндекс — '+(staged().map(f=>f.file).join(', ')||'без изменений')+'\nВне индекса — '+(dirty().map(f=>f.file).join(', ')||'без изменений')
 }else if(x==='git branch')out=(await git.listBranches(repo)).map(b=>(b===current?'* ':'  ')+b).join('\n')
 else if(x==='git log --oneline')out=(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(/^git diff( --(cached|staged))?$/.test(x)){
  await snapshot()
  const work=x==='git diff'
  out=(work?dirty().filter(f=>f.i):staged()).map(f=>f.file+'\n'+(work?f.diff:f.stagedDiff)).join('\n')
 }else{

  if(m){
   const add=m[1]==='add',list=m[2]==='.'?(add?dirty():staged()).map(f=>f.file):[m[2]]
   const before=new Map(view.map(f=>[f.file,f.indexOid]))
   for(const filepath of list){
    if(add)await stage(filepath)
    else await git.resetIndex({...repo,filepath})
   }
   await snapshot(false)
   for(const f of view){
    if(before.get(f.file)===f.indexOid)continue
    mutation=true
    if(f.file===target()){
     if(f.staged)actions.stage=source
     else delete actions.stage
    }
   }
   out=mutation?'Индекс — '+(staged().map(f=>f.file).join(', ')||'без изменений'):'Индекс не изменился.'
  }else if(x==='git reset --soft HEAD~1'&&page>2){
   const parent=nodes.find(n=>n.oid===head).commit.parent[0]
   if(!parent||!current)fail('Для этого шага нужна ветка и предыдущий коммит.')
   if(originalIds.has(head))fail('Это исходный коммит урока. Можно отменить свой коммит.')
   await git.writeRef({...repo,ref:'ORIG_HEAD',value:head,force:true})
   await git.writeRef({...repo,ref:'refs/heads/'+current,value:parent,force:true})
   mutation=true;if(head===mistakeOid)problem=''
   if(head===successfulOid){successfulOid=null;delete actions.commit;delete actions.back}
   out=current+' → '+short(parent)+'. Индекс и рабочие файлы сохранены.'
  }else if(detach&&page===4){
   const matches=nodes.filter(n=>n.oid.startsWith(detach[1]))
   if(matches.length!==1)fail('Уточни идентификатор коммита.')
   if(matches[0].oid===head)await git.writeRef({...repo,ref:'HEAD',value:head,force:true})
   else await guardedCheckout(matches[0].oid,matches[0].oid)
   mutation=true;out='HEAD · '+short(matches[0].oid)
  }else if(branch&&page===4){
   const [,op,ref]=branch
   if(op==='branch'||op==='switch -c'||op==='checkout -b'){
    if(refs.has(ref)||ref==='HEAD')fail('Выбери другое имя или перейди на существующую ветку.')
    await git.branch({...repo,ref})
    if(ref==='draft')actions.create=source
    mutation=true;out='Создана ветка '+ref+'.'
   }
   if(op!=='branch'){
    if(!mutation&&!refs.has(ref))fail('Такой ветки нет. Проверь список веток.')
    if(current!==ref){
     if(await refOid(ref)===head)await git.writeRef({...repo,ref:'HEAD',value:'refs/heads/'+ref,symbolic:true,force:true})
     else await guardedCheckout(ref,refs.get(ref))
     mutation=true
     if(ref==='draft'&&!successfulOid)actions.switch=source
     else if(ref==='main'&&successfulOid)actions.back=source
    }
    out+=(out?' ':'')+'HEAD → '+ref
   }
  }else if(merge&&(page===4||page===5)){
   if(!current||!refs.has(merge[1]))fail('Для слияния нужны две локальные ветки.')
   if(dirty().length||staged().length)fail('Для этой пробы слияния сначала сохрани изменения.')
   const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
   const result=await git.merge({...repo,theirs:merge[1],ours:current,author,committer:author,abortOnConflict:true})
   if(!result.alreadyMerged){
    if(!result.fastForward)clock++
    await git.checkout({...repo,ref:current,force:true})
    mutation=true
    if(page===5&&merge[1]==='invite'&&current==='main'&&!result.fastForward){
     const snapshotCommit=(await git.readCommit({...repo,oid:result.oid})).commit
     if(snapshotCommit.parent.length===2&&await blob(result.oid,names[0])===meeting(19)&&await blob(result.oid,names[2])==='Ждём вас!\n'){actions.merge=source;done=true;lastResult=earned()}
    }
   }
   out=result.alreadyMerged?'Ветка уже включена.':result.fastForward?'Указатель перемещён.':'Слияние · '+short(result.oid)
  }else if(c&&c[2].trim()&&page!==2&&page!==5){
   if(!staged().length)fail('В индексе нет изменений. Сначала подготовь файл.')
   const oid=await commit(c[2].trim())
   mutation=true;created=true
   out=(current||'HEAD')+' · '+short(oid)+'  '+c[2].trim()
  }else fail('Эта запись не поддерживается. Проверь доступные команды в справке.')
  if(!m)await snapshot()
  if(headOid!==head||branch)selected=headOid
  if(created&&!done){
   const branchOK=page===3?current==='main':current==='draft'&&mainRef()===baseOid
   const correct=branchOK&&head===baseOid&&await blob(headOid,names[0])===meeting(19)&&
    await blob(headOid,names[1])===(page===3?'':ideas)&&await read(names[1])===ideas
   if(correct){
    actions.commit=source;successfulOid=headOid;problem=''
    if(page===3)s.previous=c[2].trim()
   }else{
    mistakeOid=headOid;problem=!branchOK?'Коммит оказался в другой ветке. Посмотри, куда переместился HEAD.':
     head!==baseOid?'В истории появился лишний коммит. Сравни последние снимки.':
     page===3&&await blob(headOid,names[1])!==''?'В историю попали личные заметки. Они нужны только на диске.':'В снимке нет нужной версии файла.'
    if(!replaying)rememberMiss()
   }
  }
  if(!done&&successfulOid&&current==='main'&&(page===3?mainRef()===successfulOid:
   actions.back&&mainRef()===baseOid&&refs.get('draft')===successfulOid)){
   done=true;lastResult=earned();problem=''
  }
  if(!replaying&&mutation){
   const attempt=s.attempts[page]
   attempt.push([x,source])
   if(done){s.best[page]=Math.max(s.best[page]||0,score());s.done[page-1]=true}
   save()
  }
 }
 log.push('$ '+x+(out?'\n'+feedback(x,out):''))
}
async function blob(oid,filepath){
 if(!oid)return ''
 const result=await git.readBlob({...repo,oid,filepath})
 return new TextDecoder().decode(result.blob)
}
function changes(before,after){
 if(before===after)return ''
 // Include LF in the token so an unterminated last line stays distinct.
 const lines=text=>text.match(/[^\n]*\n|[^\n]+$/g)||[]
 const a=lines(before),b=lines(after)
 // These exercises use short text files. LCS preserves order and duplicates.
 const common=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1))
 for(let i=a.length-1;i>=0;i--){
  for(let j=b.length-1;j>=0;j--){
   common[i][j]=a[i]===b[j]?1+common[i+1][j+1]:Math.max(common[i+1][j],common[i][j+1])
  }
 }
 const result=[]
 function show(sign,line){
  result.push(sign+' '+line.replace(/\n$/,''))
  if(!line.endsWith('\n'))result.push('\\ No newline at end of file')
 }
 let i=0,j=0
 while(i<a.length||j<b.length){
  if(a[i]===b[j]){i++;j++}
  else if(i<a.length&&(j===b.length||common[i+1][j]>=common[i][j+1]))show('-',a[i++])
  else show('+',b[j++])
 }
 return result.join('\n')
}
async function inspect(oid,base){
 if(!oid)return 'Коммитов пока нет.'
 const node=nodes.find(n=>n.oid===oid)
 const parent=base||node.commit.parent[0]
 const files=await git.listFiles({...repo,ref:oid})
 const old=parent?await git.listFiles({...repo,ref:parent}):[]
 let diff=''
 for(const file of files){
  const before=old.includes(file)?await blob(parent,file):''
  const after=await blob(oid,file)
  if(before!==after||!old.includes(file))diff+=file+'\n'+(changes(before,after)||'Создан пустой файл')+'\n'
 }
 for(const file of old.filter(f=>!files.includes(f)))diff+=file+' · удалён\n'+changes(await blob(parent,file),'')+'\n'
 return diff||'Различий нет'
}
