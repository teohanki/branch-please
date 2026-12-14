/* Capstone: independent, synthetic repositories; only exact teaching commands are accepted. */
const examFiles={route:'route.txt',draft:'draft.txt',access:'accessibility.txt'}
const examText={before:'Маршрут: северный въезд\n',after:'Маршрут: южный вход\n',
 publicDraft:'Заметки к маршруту\n',privateDraft:'Заметки к маршруту\nЧерновая смета: не отправлять\n',
 access:'Доступ без ступеней со стороны двора.\n'}
let exam=null
async function seedExam(){
 await write(examFiles.route,examText.before);await stage(examFiles.route)
 await write(examFiles.draft,examText.publicDraft);await stage(examFiles.draft)
 const common=await commit('Исходные материалы')
 teamOrigin={fs:makeFS(),dir:'/origin',gitdir:'/origin'}
 await teamOrigin.fs.promises.mkdir('/origin');await git.init({...teamOrigin,bare:true,defaultBranch:'main'})
 await transferObjects(repo,teamOrigin,common)
 await git.writeRef({...teamOrigin,ref:teamBranch,value:common});await git.writeRef({...repo,ref:trackingBranch,value:common})
 const base=(await git.readTree({...teamOrigin,oid:common})).tree
 const access=await git.writeBlob({...teamOrigin,blob:new TextEncoder().encode(examText.access)})
 const tree=await git.writeTree({...teamOrigin,tree:[...base,{mode:'100644',path:examFiles.access,oid:access,type:'blob'}]})
 const peer=await git.commit({...teamOrigin,ref:teamBranch,tree,parent:[common],message:'Добавлена схема доступного входа',
  author:{name:'Team member',email:'team@example.invalid',timestamp:++clock,timezoneOffset:0}})
 await write(examFiles.route,examText.after);await write(examFiles.draft,examText.privateDraft)
 exam={common,peer,feature:null,featureBranch:null,newBranch:null,createdSources:{},localCommits:[],fetched:false,pushed:false,notice:'',proof:null,checked:false,checkCanPush:false}
 if(typeof rehearsalCopies==='function'){rehearsalFile=examFiles.route;await rehearsalCopies()}
}
const examDraftCleanIn=async oid=>(await blob(oid,examFiles.draft))===examText.publicDraft
async function checkExam(){
 const history=await git.log({...repo,ref:'HEAD'}), paths=await git.listFiles({...repo,ref:headOid})
 const relevant=new Set(history.map(n=>n.oid))
 let publicOnly=true
 for(const n of history)if(!await examDraftCleanIn(n.oid)){publicOnly=false;break}
 return {
  branch:current==='main'&&!!exam.feature&&relevant.has(exam.feature),
  peer:relevant.has(exam.peer)&&paths.includes(examFiles.access)&&await blob(headOid,examFiles.access)===examText.access,
  route:await blob(headOid,examFiles.route)===examText.after,
  draft:publicOnly&&await read(examFiles.draft)===examText.privateDraft&&!stagedFile(examFiles.draft)
 }
}
async function examMerge(ref){
 if(current!=='main'||staged().length)fail('Объединение выполняется на main без подготовленных незавершённых изменений.')
 const tip=refs.get(ref)
 if(!tip||tip===headOid)fail('Нет новой вершины для объединения.')
 const modified=dirty()
 for(const f of modified){
  if(!await git.listFiles({...repo,ref:tip}).then(a=>a.includes(f.file))||
     await blob(tip,f.file)!==await blob(headOid,f.file))fail('Объединение затронуло бы незакоммиченный файл '+f.file+'.')
 }
 const drafts=await Promise.all(modified.map(async f=>[f.file,await read(f.file)]))
 const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
 const merged=await git.merge({...repo,theirs:ref==='origin/main'?trackingBranch:ref,ours:'main',author,committer:author,abortOnConflict:true})
 if(merged.alreadyMerged)fail('Эта правка уже в текущей истории.')
 if(!merged.fastForward)clock++
 try{await git.checkout({...repo,ref:'main',force:true})}
 finally{for(const [file,body] of drafts)await write(file,body)}
}
async function examOperation(x,source,replaying){
 const q=exam
 const add=x.match(/^git (add|restore --staged) (route\.txt|draft\.txt|\.)$/)
 const branch=x.match(/^git (switch -c|switch) ([a-z][a-z0-9-]{0,23})$/)
 const msg=x.match(/^git commit -m (["'])(.{1,80})\1$/)
 const m=x.match(/^git merge (origin\/main|[a-z][a-z0-9-]{0,23})$/)
 let output='',changed=false
 if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Ветка '+current+'. Рабочее дерево чистое.':'')
 else if(x==='git diff'||x==='git diff --staged')output=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='git branch')output=(await git.listBranches(repo)).map(b=>(b===current?'* ':'  ')+b).join('\n')
 else if(x==='git log --oneline'||x==='git log --oneline --all')output=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(done)fail('Результат уже сохранён. Начни новую попытку, чтобы пройти проект иначе.')
 else if(branch){
  const [,verb,ref]=branch
  if(verb==='switch -c'){
   if(ref==='main'||refs.has(ref)||current!=='main'||q.newBranch)fail('Для проекта нужна одна новая рабочая ветка от main.')
   await git.branch({...repo,ref});await git.writeRef({...repo,ref:'HEAD',value:'refs/heads/'+ref,symbolic:true,force:true})
   q.newBranch=ref;q.createdSources[ref]=source
  }else{
   if(!refs.has(ref)||ref===current||ref.includes('/'))fail('Выбери другую существующую локальную ветку.')
   if(await refOid(ref)===headOid)await git.writeRef({...repo,ref:'HEAD',value:'refs/heads/'+ref,symbolic:true,force:true})
   else await guardedCheckout(ref,refs.get(ref))
  }
  changed=true;output='HEAD → '+ref
 }else if(add){
  const files=add[2]==='.'?(add[1]==='add'?dirty():staged()).map(f=>f.file):[add[2]]
  if(!files.length)fail('Нет файлов для этой операции.')
  for(const file of files)if(add[1]==='add')await stage(file);else await git.resetIndex({...repo,filepath:file})
  if(files.includes(examFiles.route)){if(add[1]==='add')actions.stage=source;else delete actions.stage}
  changed=true;output='Индекс обновлён.'
 }else if(msg&&msg[2].trim()){
  if(!staged().length)fail('В индексе нет изменений.')
  const onlyRoute=staged().length===1&&staged()[0].file===examFiles.route
  const oid=await commit(msg[2].trim());q.localCommits.push(oid)
  if(current!=='main'&&onlyRoute&&await examDraftCleanIn(oid)&&await blob(oid,examFiles.route)===examText.after){
   q.feature=oid;q.featureBranch=current;actions.create=q.createdSources[current];actions.commit=source
  }
  changed=true;output='Коммит '+short(oid)+' создан.'+(await examDraftCleanIn(oid)?'':' В него попал черновик. До объединения можно исправить свой последний коммит.')
 }else if(x==='git reset --soft HEAD~1'){
  if(!q.localCommits.includes(headOid)||current==='main')fail('Можно отменить только свой последний коммит на рабочей ветке, до объединения.')
  const parent=(await git.readCommit({...repo,oid:headOid})).commit.parent[0]
  if(q.feature===headOid){q.feature=null;q.featureBranch=null;delete actions.commit;delete actions.create}
  await git.writeRef({...repo,ref:'refs/heads/'+current,value:parent,force:true})
  changed=true;output='Последний локальный коммит отменён. Изменения остались в индексе.'
 }else if(x==='git fetch origin'||x==='git fetch origin main'){
  if(q.fetched)fail('Последняя версия уже получена.')
  const tip=await teamRemoteTip();await transferObjects(teamOrigin,repo,tip);await git.writeRef({...repo,ref:trackingBranch,value:tip,force:true})
  q.fetched=true;actions.fetch=source;changed=true;output='Получена правка коллеги. Текущая ветка и файлы не изменились.'
 }else if(m){
  if(m[1]==='origin/main'&&!q.fetched)fail('Сначала получи свежие изменения коллеги.')
  if(m[1]!=='origin/main'&&(m[1]!==q.featureBranch||refs.get(m[1])!==q.feature))fail('На выбранной ветке пока нет отдельного коммита с нужной правкой.')
  await examMerge(m[1]);actions[m[1]==='origin/main'?'integrate':'feature']=source
  changed=true;output='Истории объединены. Сверь рабочие файлы и граф.'
 }else if(x==='git push origin main'){
  if(current!=='main'||staged().length)fail('Отправка возможна только из main без незавершённой подготовки.')
  const old=await teamRemoteTip(),tip=headOid
  if(refs.get('origin/main')!==old||(tip!==old&&!await git.isDescendent({...repo,oid:tip,ancestor:old})))fail('Учебный origin отклонил отправку: получи и включи правку коллеги.')
  q.proof=await checkExam()
  if(!Object.values(q.proof).every(Boolean))fail('Проверка выпуска не пройдена: '+Object.entries(q.proof).filter(([,v])=>!v).map(([k])=>({branch:'свой коммит на отдельной ветке',peer:'правка коллеги',route:'новый маршрут',draft:'черновик вне истории'})[k]).join(', ')+'.')
  await transferObjects(repo,teamOrigin,tip)
  if(await teamRemoteTip()!==old)fail('Общая ветка обновилась, получи её заново.')
  await git.writeRef({...teamOrigin,ref:teamBranch,value:tip,force:true})
  await git.writeRef({...repo,ref:trackingBranch,value:tip,force:true})
  if(await teamRemoteTip()!==tip)fail('Не удалось подтвердить отправку.')
  q.pushed=true;done=true;actions.push=source;lastResult=earned();changed=true
  output='Выпуск проверен: маршрут обновлён, правка коллеги сохранена, черновик остался только у тебя.'
 }else fail('Эта команда не поддерживается в итоговом проекте. Смотри справочник.')
 if(changed){
  const previous=headOid;await snapshot();if(previous!==headOid)selected=headOid;q.notice=output
  if(!done){q.checked=false;q.proof=null}
  if(typeof rehearsalCopies==='function')await rehearsalCopies()
  if(!replaying){s.attempts[12].push([x,source]);if(done){s.best[12]=Math.max(s.best[12]||0,score());s.done[11]=true}save()}
 }
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
