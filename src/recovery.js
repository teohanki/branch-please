/* Reference recovery in a synthetic repository. The log describes reference moves in this exercise. */
const recoveryFile='guide.txt',recoveryOld='Вход через главный зал.\n',recoveryCopy='Вход через пандус со двора.\n'
const recoveryNotes='На входе будет дежурный.\n'
let recovery=null
async function seedRecovery(){
 await write(recoveryFile,recoveryOld);await stage(recoveryFile);const root=await commit('Первая памятка')
 await write(recoveryFile,recoveryCopy);await stage(recoveryFile);const lost=await commit('Вход через пандус')
 await git.writeRef({...repo,ref:'refs/heads/main',value:root,force:true})
 await git.checkout({...repo,ref:'main',force:true})
 await write('notes.txt',recoveryNotes);await stage('notes.txt');const latest=await commit('Добавлен дежурный')
 recovery={root,lost,latest,opened:false,restored:false,result:null,entries:[
  {oid:latest,description:'коммит: Добавлен дежурный'},
  {oid:root,description:'перемещение main назад'},
  {oid:lost,description:'коммит: Вход через пандус'},
  {oid:root,description:'коммит: Первая памятка'}]}
}
async function recoveryOperation(x,source,replaying){
 const q=recovery
 let output='',event=false
 const link=x.match(/^git branch (-f )?rescue ([0-9a-f]{7,40})$/)
 const msg=x.match(/^git commit -m (["'])(.{1,80})\1$/)
 if(x==='git reflog'||x==='git reflog --oneline'){
  q.opened=true;event=!done&&!s.attempts[14].some(([cmd])=>cmd.startsWith('git reflog'))
  output=q.entries.map(({oid,description},i)=>short(oid)+' HEAD@{'+i+'}: '+description).join('\n')
 }else if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Ветка main. Рабочее дерево чистое.':'')
 else if(x==='git log --oneline'||x==='git log --oneline --all')output=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='git diff'||x==='git diff --staged')output=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(done)fail('Восстановление завершено. Для эксперимента начни новую попытку.')
 else if(link){
  if(refs.has('rescue')&&!link[1])fail('Ветка rescue уже есть. Уточнить её вершину можно через git branch -f rescue <хеш>.')
  const candidates=[...new Set(q.entries.map(e=>e.oid))].filter(oid=>oid.startsWith(link[2]))
  if(candidates.length!==1)fail('В учебном журнале нет однозначного коммита с таким хешем.')
  await git.writeRef({...repo,ref:'refs/heads/rescue',value:candidates[0],force:!!link[1]})
  if(candidates[0]===q.lost)actions.link=source;else delete actions.link
  event=true;output='rescue указывает на '+short(candidates[0])+'. Ветка main и файлы не изменились.'
 }else if(x==='git restore --source rescue -- guide.txt'){
  const ref=refs.get('rescue')
  if(!ref)fail('Сначала поставь ветку rescue на нужный коммит.')
  if(stagedFile(recoveryFile))fail('Сначала сними текущую версию памятки с подготовки.')
  const previous=await read(recoveryFile),target=await blob(ref,recoveryFile)
  if(previous===target)fail('В выбранном снимке эта же версия памятки. Сравни записи журнала.')
  await write(recoveryFile,target)
  q.restored=target===recoveryCopy;event=true
  if(q.restored)actions.restore=source;else delete actions.restore
  output='Восстановлен только рабочий файл guide.txt. Индекс и история пока прежние.'
 }else if(x==='git add guide.txt'){
  await stage(recoveryFile);if(q.restored)actions.stage=source
  event=true;output='Памятка подготовлена к коммиту.'
 }else if(x==='git restore --staged guide.txt'){
  await git.resetIndex({...repo,filepath:recoveryFile});delete actions.stage
  event=true;output='Памятка осталась в рабочем файле.'
 }else if(msg&&msg[2].trim()){
  if(!q.restored||refs.get('rescue')!==q.lost||staged().length!==1||!stagedFile(recoveryFile)||await blob(view.find(f=>f.file===recoveryFile).indexOid)!==recoveryCopy)
   fail('Нужны две вещи: ветка rescue на потерянном коммите и готовая версия памятки в индексе.')
  const oid=await commit(msg[2].trim())
  if((await git.readCommit({...repo,oid})).commit.parent[0]!==q.latest||
   await blob(oid,recoveryFile)!==recoveryCopy||await blob(oid,'notes.txt')!==recoveryNotes)
   fail('Не удалось подтвердить восстановление.')
  actions.commit=source;done=true;lastResult=earned();event=true
  q.result=oid;q.entries.unshift({oid,description:'коммит: '+msg[2].trim()})
  output='Памятка восстановлена новым коммитом. Более свежие заметки на main сохранились.'
 }else fail('Эта команда не входит в урок. Смотри справочник.')
 if(event){
  const before=headOid;await snapshot();if(before!==headOid)selected=headOid
  if(!replaying){s.attempts[14].push([x,source]);if(done){s.best[14]=Math.max(s.best[14]||0,score());s.done[13]=true}save()}
 }
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
function recoveryWorkspace(){
 const q=recovery,play=mode==='play'&&!done,link=refs.get('rescue')
 const journal=q.opened&&mode==='play'?'<section class="recovery-journal"><h3>Журнал перемещений HEAD</h3>'+q.entries.map((e,i)=>
  '<div class="partial-picker"><code>'+short(e.oid)+' · HEAD@{'+i+'}</code><p>'+esc(e.description)+'</p>'
  +(play&&link!==e.oid?B('Поставить rescue сюда',"send('git branch "+(link?'-f ':'')+"rescue "+short(e.oid)+"')",'soft','data-recovery-target="'+short(e.oid)+'"'):'')+'</div>').join('')+'</section>':''
 return '<p class="merge-copy"><code>guide.txt</code> · нужна версия про пандус<br><code>notes.txt</code> · свежую запись не меняем</p>'
  +(mode==='cli'&&!q.opened?'<p>История ветки и журнал перемещений HEAD показывают разное. Начни с журнала.</p>':'')
  +'<div class="partial-buttons">'+(play?B('Открыть журнал',"send('git reflog')",'soft','data-recovery-log'):'')
  +(play&&link&&!stagedFile(recoveryFile)?B('Взять памятку из rescue',"send('git restore --source rescue -- guide.txt')",'soft','data-recovery-restore'):'')+'</div>'
  +journal+(q.restored?'<p class="merge-result">Рабочий файл: '+esc(recoveryCopy.trim())+'</p>':'')
  +(play&&q.restored&&!stagedFile(recoveryFile)?B('Подготовить памятку',"send('git add guide.txt')",'soft','data-recovery-stage'):'')
}
