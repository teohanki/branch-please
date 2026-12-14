/* A free repository in the browser. Work here does not affect lessons or awards. */
const sandboxFiles=['project.txt','notes.txt']
let sandboxFile=''
async function seedSandbox(){
 sandboxFile=sandboxFiles[0]
 await write(sandboxFiles[0],'Демонстрационный проект\n');await stage(sandboxFiles[0])
 await write(sandboxFiles[1],'Заметки\n');await stage(sandboxFiles[1]);await commit('Начало песочницы')
}
async function sandboxOperation(x,source,replaying){
 const args=pathArgs(x),[gitWord,verb,first,second]=args
 let event=false,output=''
 if(x.startsWith('lab-edit:')&&source==='play'){
  let data
  try{data=JSON.parse(x.slice(9))}catch{fail('Не удалось прочитать редактор.')}
  if(!Array.isArray(data)||data.length!==2||!sandboxFiles.includes(data[0])||typeof data[1]!=='string'||data[1].length>400)fail('Нужен один учебный файл и не более 400 символов.')
  await write(data[0],data[1]);event=true;output='Рабочий файл изменён, индекс не менялся.'
 }else if(gitWord==='git'&&verb==='add'&&args.length===3&&[...sandboxFiles,'.'].includes(first)){
  const files=first==='.'?dirty().map(f=>f.file):[first]
  for(const name of files)await stage(name)
  event=true;output='Индекс обновлён.'
 }else if(gitWord==='git'&&verb==='restore'&&args.length===4&&first==='--staged'&&sandboxFiles.includes(second)){
  await git.resetIndex({...repo,filepath:second});event=true;output='Файл снят с подготовки без изменения рабочего файла.'
 }else if(gitWord==='git'&&verb==='commit'&&args.length===4&&first==='-m'&&second.trim().length&&second.length<=80){
  if(!staged().length)fail('Коммит создавать не из чего. Индекс пуст.')
  const oid=await commit(second.trim());event=true;output='Создан коммит '+short(oid)+'.'
 }else if(gitWord==='git'&&(verb==='branch'||verb==='switch')&&args.length>2){
  const creation=args.length===3&&verb==='branch'||args.length===4&&verb==='switch'&&first==='-c'
  const branch=creation&&verb==='switch'?second:first
  if(!/^[a-z][a-z0-9-]{0,20}$/.test(branch)||!creation&&!(verb==='switch'&&args.length===3))fail('Укажи короткое имя ветки латиницей.')
  if(creation){
   if(refs.has(branch)||refs.size>=12)fail('Ветка уже есть или достигнут лимит эксперимента.')
   await git.branch({...repo,ref:branch})
   if(verb==='switch')await git.writeRef({...repo,ref:'HEAD',value:'refs/heads/'+branch,symbolic:true,force:true})
  }else{
   if(!refs.has(branch)||current===branch)fail('Выбери другую существующую ветку.')
   if(refs.get(branch)===headOid)await git.writeRef({...repo,ref:'HEAD',value:'refs/heads/'+branch,symbolic:true,force:true})
   else await guardedCheckout(branch,refs.get(branch))
  }
  event=true;output=verb==='branch'?'Создана ветка '+branch+'.':'HEAD → '+branch
 }else if(gitWord==='git'&&verb==='merge'&&args.length===3&&refs.has(first)&&first!==current){
  if(dirty().length||staged().length)fail('Сохрани правки до слияния в песочнице.')
  const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
  const result=await git.merge({...repo,theirs:first,ours:current,author,committer:author,abortOnConflict:true})
  if(result.alreadyMerged)output='Эта ветка уже в текущей истории.'
  else{if(!result.fastForward)clock++;await git.checkout({...repo,ref:current,force:true});event=true;output='Ветки объединены.'}
 }else if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Рабочее дерево чистое.':'')
 else if(x==='git branch')output=Array.from(refs.keys()).map(b=>(b===current?'* ':'  ')+b).join('\n')
 else if(x==='git diff'||x==='git diff --staged')output=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='git log --oneline'||x==='git log --oneline --all')output=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else fail('В песочнице доступны status, diff, add, commit, branch, switch, merge и log. При конфликте она не меняет ветку; режим разрешения есть в отдельном уроке.')
 if(event){
  const before=headOid;await snapshot();if(before!==headOid)selected=headOid
  if(!replaying){s.attempts[19].push([x,source]);save()}
 }
 log.push((x.startsWith('lab-edit:')?'[Редактор]': '$ '+x)+(output?'\n'+feedback(x,output):''))
}
let sandboxBody=''
async function sandboxPick(name){
 if(busy||!sandboxFiles.includes(name))return
 sandboxFile=name;sandboxBody=await read(name);paint('[data-sandbox-edit]')
}
function sandboxEdit(ev){
 ev.preventDefault();const box=$('#sandbox-body')
 if(!box)return
 sandboxBody=box.value;send('lab-edit:'+JSON.stringify([sandboxFile,sandboxBody]))
}
function sandboxWorkspace(){
 const control=(name,action,tag)=>B(name,action,'soft','data-sandbox="'+tag+'"')
 const file=sandboxFile
 return '<p class="merge-copy">Отдельный проект без оценки. Его история не влияет на курс и сертификат.</p>'
 +'<form class="partial-picker" onsubmit="sandboxEdit(event)"><label>Учебный файл<select data-sandbox-edit onchange="sandboxPick(this.value)">'+sandboxFiles.map(n=>'<option '+(n===file?'selected':'')+'>'+n+'</option>').join('')
 +'</select></label><textarea rows="4" maxlength="400" id="sandbox-body" aria-label="Содержимое файла">'+esc(sandboxBody)+'</textarea><button type="submit" class="soft">Записать в файл</button></form>'
 +(mode==='play'?'<div class="partial-buttons">'+control('В индекс',"send('git add "+file+"')",'add')
  +(stagedFile(file)?control('Снять с подготовки',"send('git restore --staged "+file+"')",'unstage'):'')+'</div>':'')
}
