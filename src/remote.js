/* A deliberately local transport for the team lesson. No HTTP, SSH or credentials. */
const teamBranch='refs/heads/main', trackingBranch='refs/remotes/origin/main'
let teamOrigin=null, teamState=null,teamCopy=null
async function transferObjects(from,to,tip){
 const walked=new Set()
 async function visit(oid){
  if(walked.has(oid))return
  if(!/^[a-f\d]{40}$/.test(oid)||walked.size>=256)fail('Учебная история слишком велика или повреждена.')
  walked.add(oid)
  const {type,object}=await git.readObject({...from,oid,format:'content'})
  if(type==='commit'){
   const {commit}=await git.readCommit({...from,oid})
   for(const parent of commit.parent)await visit(parent)
   await visit(commit.tree)
  }else if(type==='tree'){
   const {tree}=await git.readTree({...from,oid})
   for(const item of tree){
    if(item.type!=='tree'&&item.type!=='blob')fail('Учебный перенос не поддерживает вложенные репозитории.')
    await visit(item.oid)
   }
  }else if(type!=='blob')fail('Неподдерживаемый тип учебного объекта.')
  const actual=await git.writeObject({...to,type,object,format:'content'})
  if(actual!==oid)fail('Хеш перенесённого объекта не совпал.')
 }
 await visit(tip)
 return walked.size
}
const teamRemoteTip=()=>git.resolveRef({...teamOrigin,ref:teamBranch})
async function seedTeam(){
 teamCopy=null
 const common=await refOid('HEAD')
 teamOrigin={fs:makeFS(),dir:'/origin',gitdir:'/origin'}
 await teamOrigin.fs.promises.mkdir('/origin')
 await git.init({...teamOrigin,bare:true,defaultBranch:'main'})
 await transferObjects(repo,teamOrigin,common)
 await git.writeRef({...teamOrigin,ref:teamBranch,value:common})
 await git.writeRef({...repo,ref:trackingBranch,value:common})
 const tree=(await git.readTree({...teamOrigin,oid:common})).tree
 const text=new TextEncoder().encode('Ждём вас! Вход через двор.\n')
 const file=await git.writeBlob({...teamOrigin,blob:text})
 const added={mode:'100644',path:'invite.txt',oid:file,type:'blob'}
 const grown=await git.writeTree({...teamOrigin,tree:[...tree,added]})
 const author={name:'Team member',email:'team@example.invalid',timestamp:++clock,timezoneOffset:0}
 const remote=await git.commit({...teamOrigin,ref:teamBranch,tree:grown,parent:[common],message:'Уточнён вход',author})
 await write(names[0],meeting(20));await stage(names[0]);const local=await commit('Сдвинута встреча')
 teamState={common,remote,local,fetched:false,merged:null,pushed:false,rejected:false,notice:''}
}
async function teamOperation(x,source,replaying){
 const q=teamState
 let outcome='',changed=false
 if(x==='git clone origin team-copy'){
  if(teamCopy)fail('Папка team-copy уже существует. Она не обновляется автоматически.')
  const tip=await teamRemoteTip(),newCopy={fs:makeFS(),dir:'/team-copy'}
  await newCopy.fs.promises.mkdir(newCopy.dir)
  await git.init({...newCopy,defaultBranch:'main'})
  await transferObjects(teamOrigin,newCopy,tip)
  await git.writeRef({...newCopy,ref:teamBranch,value:tip})
  await git.writeRef({...newCopy,ref:trackingBranch,value:tip})
  await git.setConfig({...newCopy,path:'remote.origin.url',value:'training://origin'})
  await git.setConfig({...newCopy,path:'remote.origin.fetch',value:'+refs/heads/*:refs/remotes/origin/*'})
  await git.setConfig({...newCopy,path:'branch.main.remote',value:'origin'})
  await git.setConfig({...newCopy,path:'branch.main.merge',value:teamBranch})
  await git.checkout({...newCopy,ref:'main',force:true})
  const files=(await git.listFiles({...newCopy,ref:tip})).sort()
  if(await git.resolveRef({...newCopy,ref:'HEAD'})!==tip||!(await git.statusMatrix(newCopy)).every(([,h,w,i])=>h===w&&w===i))fail('Копия не совпала с исходным снимком.')
  teamCopy={repo:newCopy,tip,files};changed=true
  outcome='Создана отдельная учебная копия team-copy на '+short(tip)+'. Твоя main не изменилась.'
 }else if(x==='git pull --no-rebase origin main'){
  if(done||q.merged||current!=='main'||headOid!==q.local||dirty().length||staged().length)fail('Для pull здесь нужна исходная чистая main.')
  const logSize=log.length,neededFetch=!q.fetched
  try{
   if(neededFetch)await teamOperation('git fetch origin',source,true)
   await teamOperation('git merge origin/main',source,true)
  }catch(e){
   if(!replaying&&neededFetch&&q.fetched){s.attempts[11].push(['git fetch origin',source]);save()}
   throw e
  }
  log.length=logSize;changed=true
  outcome='Pull получил правку коллеги и объединил её с твоей. Общий origin не изменился: отправки ещё не было.'
 }else if(x==='git fetch origin'||x==='git fetch origin main'){
  if(done||q.fetched)fail('Последняя версия origin уже получена.')
  const tip=await teamRemoteTip(), head=headOid
  await transferObjects(teamOrigin,repo,tip)
  await git.writeRef({...repo,ref:trackingBranch,value:tip,force:true})
  await snapshot()
  if(refs.get('origin/main')!==tip||headOid!==head)fail('Не удалось подтвердить, что fetch изменил только origin/main.')
  q.fetched=true;actions.fetch=source;changed=true
  outcome='origin/main обновлена. Локальная main и рабочие файлы не изменились.'
 }else if(x==='git merge origin/main'){
  if(!q.fetched||q.merged||current!=='main'||dirty().length||staged().length)fail('Сначала получи изменения и останься на чистой main.')
  const tip=refs.get('origin/main'), start=headOid
  if(tip!==q.remote||start!==q.local)fail('Это не исходное состояние упражнения.')
  const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
  const merge=await git.merge({...repo,theirs:trackingBranch,ours:'main',author,committer:author,abortOnConflict:true})
  const c=(await git.readCommit({...repo,oid:merge.oid})).commit
  if(c.parent.join()!==[start,tip].join()||await blob(merge.oid,names[0])!==meeting(20)||
      await blob(merge.oid,names[2])!=='Ждём вас! Вход через двор.\n')fail('Не удалось проверить сохранность обеих правок.')
  clock++;await git.checkout({...repo,ref:'main',force:true});await snapshot();selected=headOid
  q.merged=headOid;actions.merge=source;changed=true
  outcome='В main теперь и новое время, и уточнённый вход. Origin пока не изменился.'
 }else if(x==='git push origin main'){
  if(done||current!=='main')fail('Для этого задания отправляется только локальная main.')
  const actual=await teamRemoteTip(), tip=headOid
  let canUpdate=actual===tip
  // Check ancestry only when remote tip is already known locally; never guess.
  if(!canUpdate&&refs.get('origin/main')===actual)canUpdate=await git.isDescendent({...repo,oid:tip,ancestor:actual})
  if(!canUpdate){
   q.rejected=true;changed=true
   outcome='Отправка отклонена: non-fast-forward. Сначала получи и включи правку коллеги. Ветка на origin осталась прежней.'
  }else{
   if(!q.merged||tip!==q.merged)fail('Сначала должны быть сохранены обе правки.')
   await transferObjects(repo,teamOrigin,tip)
   if(await teamRemoteTip()!==actual)fail('Origin изменился во время отправки. Повтори получение.')
   await git.writeRef({...teamOrigin,ref:teamBranch,value:tip,force:true})
   await git.writeRef({...repo,ref:trackingBranch,value:tip,force:true})
   await snapshot()
   if(await teamRemoteTip()!==tip||refs.get('origin/main')!==tip)fail('Не удалось подтвердить итог отправки.')
   q.pushed=true;done=true;actions.push=source;lastResult=earned();changed=true
   outcome='Origin принял объединённый коммит. Обе правки сохранены.'
  }
 }else if(x==='git status'||x==='git status --short')outcome=summary()||(x==='git status'?'Ветка main. Рабочее дерево чистое.':'')
 else if(x==='git log --oneline'||x==='git log --oneline --all')outcome=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else fail('Учебный origin работает офлайн. Доступны clone origin team-copy, fetch origin, merge origin/main, pull --no-rebase origin main и push origin main.')
 if(changed){
  q.notice=outcome
  if(!replaying){s.attempts[11].push([x,source]);if(done){s.best[11]=Math.max(s.best[11]||0,score());s.done[10]=true}save()}
 }
 log.push('$ '+x+(outcome?'\n'+feedback(x,outcome):''))
}
