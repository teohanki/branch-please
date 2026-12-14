/* Quoted paths in a small virtual working tree; commands never invoke a system shell. */
const pathTarget='docs/План встречи.txt',pathLocal='docs/Черновик.txt'
const pathStart='Начало: 18:00\n',pathUpdated='Начало: 19:00\n',pathDraft='Личные заметки на завтра\n'
let labPath='',pathRead=false
async function seedPaths(){
 labPath='';pathRead=false
 await repo.fs.promises.mkdir('/repo/docs')
 await write(pathTarget,pathStart);await stage(pathTarget)
 await write(pathLocal,'');await stage(pathLocal)
 await commit('Начальные файлы')
 await write(pathTarget,pathUpdated);await write(pathLocal,pathDraft)
}
function pathArgs(line){
 const words=[];let word='',quote='',started=false
 for(let i=0;i<line.length;i++){
  const c=line[i]
  if(c===quote){quote='';started=true}
  else if(c==='\\'&&quote!=="'"){
   if(i+1===line.length)fail('После обратной косой черты нужен символ.')
   word+=line[++i];started=true
  }else if(!quote&&(c==="'"||c==='"')){quote=c;started=true}
  else if(!quote&&/\s/u.test(c)){
   if(started){words.push(word);started=false;word=''}
  }else{word+=c;started=true}
 }
 if(quote)fail('Закрой кавычки вокруг имени файла.')
 if(started)words.push(word)
 return words
}
function locateTrainingPath(input,base=labPath){
 if(!input||input.startsWith('/')&&input!=='/repo'&&!input.startsWith('/repo/'))fail('Путь должен находиться внутри учебного /repo.')
 const parts=input.startsWith('/')?[]:base.split('/').filter(Boolean)
 for(const segment of (input.startsWith('/')?input.slice(5):input).split('/')){
  if(!segment||segment==='.')continue
  if(segment==='..'){if(!parts.length)fail('Нельзя выйти за пределы учебного проекта.');parts.pop()}
  else parts.push(segment)
 }
 return parts.join('/')
}
async function pathsOperation(x,source,replaying){
 const args=pathArgs(x),[verb,sub,first,second]=args
 let output='',event=false
 const fakePath=p=>'/repo'+(p?'/'+p:'')
 if(verb==='pwd'&&args.length===1)output=fakePath(labPath)
 else if(verb==='ls'&&args.length<=2){
  const at=sub===undefined?labPath:locateTrainingPath(sub)
  if(at!==''&&at!=='docs')fail('Нет такой учебной папки.')
  output=(await repo.fs.promises.readdir(fakePath(at))).filter(n=>n!=='.git').sort().join('\n')
 }else if(verb==='cd'&&args.length===2){
  const at=locateTrainingPath(sub)
  if(at!==''&&at!=='docs')fail('Нет такой учебной папки.')
  labPath=at;event=!done;output=fakePath(at)
 }else if(verb==='cat'&&args.length===2){
  const file=locateTrainingPath(sub)
  if(file!==pathTarget&&file!==pathLocal)fail('Такой учебный файл не найден.')
  output=(await read(file)).trimEnd()
  if(file===pathTarget&&!pathRead&&!done){pathRead=true;actions.read=source;event=true}
 }else if(verb==='cat')fail('Передай одно имя файла. Если в нём пробелы, заключи путь в кавычки.')
 else if(verb==='git'&&(sub==='status'||sub==='diff')&&args.length<=3){
  if(sub==='status'&&(!first||first==='--short'))output=summary()
  else if(sub==='diff'&&(!first||first==='--staged'))output=(first?staged():dirty()).map(f=>f.file+'\n'+(first?f.stagedDiff:f.diff)).join('\n')
  else fail('Здесь доступны git status, git status --short, git diff и git diff --staged.')
 }else if(done)fail('Задание пройдено. Можно продолжить осмотр или начать новую попытку.')
 else if(verb==='git'&&((sub==='add'&&args.length===3)||(sub==='restore'&&first==='--staged'&&args.length===4))){
  const file=locateTrainingPath(sub==='add'?first:second)
  if(file!==pathTarget&&file!==pathLocal)fail('Такой учебный файл не найден.')
  if(sub==='add'){await stage(file);if(file===pathTarget)actions.stage=source}
  else{await git.resetIndex({...repo,filepath:file});if(file===pathTarget)delete actions.stage}
  event=true;output=sub==='add'?'Файл добавлен в индекс.':'Файл снят с подготовки. Рабочее содержимое сохранено.'
 }else if(sub==='add')fail('Передай один путь. Если в нём пробел, целиком заключи его в кавычки.')
 else if(verb==='git'&&sub==='commit'&&first==='-m'&&args.length===4&&second.trim().length&&second.length<=80){
  if(!pathRead||staged().length!==1||!stagedFile(pathTarget))fail('Сначала прочитай план, затем подготовь только этот файл, не черновик.')
  const oid=await commit(second.trim())
  if(await blob(oid,pathTarget)!==pathUpdated||await blob(oid,pathLocal)!==''||await read(pathLocal)!==pathDraft)fail('Не удалось подтвердить снимок.')
  actions.commit=source;done=true;lastResult=earned();event=true
  output='План обновлён. Черновик остался только в рабочей папке.'
 }else fail('Здесь доступны команды из справки. Для пути с пробелами пригодятся кавычки.')
 if(event){
  const before=headOid;await snapshot();if(before!==headOid)selected=headOid
  if(!replaying){s.attempts[15].push([x,source]);if(done){s.best[15]=Math.max(s.best[15]||0,score());s.done[14]=true}save()}
 }
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
function pathsWorkspace(){
 const command=(label,x,key)=>B(label,'send('+JSON.stringify(x)+')','soft','data-path-tool="'+key+'"')
 const file=labPath?'План встречи.txt':pathTarget
 const draft=labPath?'Черновик.txt':pathLocal
 const actionsHere=labPath?command('Выйти из docs','cd ..','out'):command('Открыть docs','cd docs','in')
 return '<div class="partial-picker"><h3>Текущая папка</h3><code>/repo'+(labPath?'/'+labPath:'')+'</code>'
  +(mode==='play'?'<div class="partial-buttons">'+actionsHere+command('Список файлов','ls','list')+'</div>':'')+'</div>'
  +'<p class="merge-copy"><code>docs/План встречи.txt</code> · личный файл не нужен команде</p>'
  +(pathRead?'<p class="merge-result">В плане: '+esc(pathUpdated.trim())+'</p>':'')
  +(mode==='play'&&!done?'<div class="partial-buttons">'+command('Прочитать план','cat "'+file+'"','read')
    +(stagedFile(pathTarget)?command('Снять план с подготовки','git restore --staged "'+file+'"','unplan'):command('Подготовить план','git add "'+file+'"','plan'))
    +(stagedFile(pathLocal)?command('Снять черновик с подготовки','git restore --staged "'+draft+'"','undraft'):'')+'</div>':'')
}
