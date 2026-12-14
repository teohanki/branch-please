/* One local amend, plus a second independent scenario for spaced practice. */
const amendCases=[
 {file:'agenda.txt',before:'Начало: 18:00\n',draft:'Начало: 19:00\n',goal:'Начало: 19:00\nЗал 7\n',base:'Исходная повестка',work:'Новое время встречи',privateFile:'notes.txt'},
 {file:'route.txt',before:'Вход: северный.\n',draft:'Вход: южный.\n',goal:'Вход: южный.\nПандус: слева.\n',base:'Исходный маршрут',work:'Обновление входа',privateFile:'pricing.txt'}
]
const amendPrivate='Личная запись\n',amendDraft='Личная запись\nНе отправлять\n'
let amendLab=null
async function seedAmend(){
 const data=amendCases[s.amendVariant===1?1:0]
 await write(data.file,data.before);await stage(data.file);await write(data.privateFile,amendPrivate);await stage(data.privateFile)
 const base=await commit(data.base)
 await git.branch({...repo,ref:'draft'});await switchTo('draft')
 await write(data.file,data.draft);await stage(data.file)
 const first=await commit(data.work)
 await write(data.file,data.goal);await write(data.privateFile,amendDraft)
 amendLab={data,base,first,result:null}
}
async function amendOperation(x,source,replaying){
 const q=amendLab,{file,privateFile,goal,work}=q.data
 let output='',event=false
 const args=pathArgs(x),[gitWord,verb,flag,value]=args
 if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Ветка draft. Нет видимых изменений.':'')
 else if(x==='git diff'||x==='git diff --staged')output=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='git log --oneline'||x==='git log --oneline --all')output=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(done)fail('Коммит исправлен. Для другой попытки нажми «Повторить».')
 else if(gitWord==='git'&&verb==='add'&&args.length===3&&[file,privateFile,'.'].includes(flag)){
  const files=flag==='.'?dirty().map(f=>f.file):[flag]
  for(const name of files)await stage(name)
  if(files.includes(file))actions.stage=source
  event=true;output='Индекс обновлён.'
 }else if(gitWord==='git'&&verb==='restore'&&flag==='--staged'&&args.length===4&&[file,privateFile].includes(value)){
  await git.resetIndex({...repo,filepath:value})
  if(value===file)delete actions.stage
  event=true;output='Файл снят с подготовки, рабочая правка осталась.'
 }else if(gitWord==='git'&&verb==='commit'&&flag==='--amend'){
  const title=value==='--no-edit'&&args.length===4?work:value==='-m'&&args.length===5&&args[4].trim().length<=80?args[4].trim():null
  if(!title)fail('Используй git commit --amend --no-edit или задай сообщение через -m.')
  if(current!=='draft'||headOid!==q.first||staged().length!==1||!stagedFile(file)||await blob(view.find(f=>f.file===file).indexOid)!==goal)
   fail('Подготовь только забытое изменение и исправь последний локальный коммит на draft.')
  const old=(await git.readCommit({...repo,oid:q.first})).commit
  const next=await git.commit({...repo,amend:true,message:title,author:old.author,
   committer:{...old.committer,timestamp:++clock}})
  const c=(await git.readCommit({...repo,oid:next})).commit
  if(next===q.first||c.parent.length!==1||c.parent[0]!==q.base||await refOid('main')!==q.base||
   await blob(next,file)!==goal||await blob(next,privateFile)!==amendPrivate||await read(privateFile)!==amendDraft)
    fail('Не удалось подтвердить, что исправлен только локальный коммит.')
  q.result=next;actions.amend=source;done=true;lastResult=earned();event=true
  output='Коммит '+short(q.first)+' заменён на '+short(next)+'. Родитель остался прежним. Личная запись не попала в историю.'
 }else fail('Здесь нужен amend (замена последнего локального коммита), а не ещё один обычный коммит.')
 if(event){
  const before=headOid;await snapshot();if(before!==headOid)selected=headOid
  if(!replaying){s.attempts[18].push([x,source]);if(done){s.best[18]=Math.max(s.best[18]||0,score());s.done[17]=true}save()}
 }
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
function remindAmend(){
 if(busy||!s.done[17])return
 pop('Закрепить навык','<p>В другом примере изменятся файлы и задача. Личный рекорд и отметка о прохождении сохранятся, текущая попытка заменится.</p>'+B('Открыть другой пример','dlg.close();newAmendVariant()','main'))
}
function newAmendVariant(){
 if(busy||!s.done[17])return
 s.amendVariant=s.amendVariant===1?0:1;s.attempts[18]=[];s.inputs[18]=[];s.misses[18]=0;save();go(18)
}
function amendWorkspace(){
 const q=amendLab,{file,privateFile}=q.data
 const control=(name,command,tag)=>B(name,'send('+JSON.stringify(command)+')','soft','data-amend="'+tag+'"')
 return '<div class="partial-picker"><h3>Локальная ветка draft</h3><p>Первоначальный коммит: <code>'+short(q.first)+'</code></p>'
  +(q.result?'<p>Новый коммит: <code>'+short(q.result)+'</code></p>':'')
  +'<p><code>'+file+'</code> · дополнение<br><code>'+privateFile+'</code> · личный файл</p></div>'
  +(!done&&mode==='play'?'<div class="partial-buttons">'+(stagedFile(file)?'':control('Подготовить дополнение','git add '+file,'stage'))
   +(stagedFile(privateFile)?control('Снять личный файл','git restore --staged '+privateFile,'unstage'):'')
   +(stagedFile(file)?control('Исправить последний коммит','git commit --amend --no-edit','apply'):'')+'</div>':'')
  +(done?B('Другой пример','newAmendVariant()','soft','data-amend="variant"'):'')
}
