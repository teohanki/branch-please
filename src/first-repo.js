/* A genuine unborn repository, initialized only when the learner asks. */
const bootReadme='README.md',bootIgnore='.gitignore',bootLocal='draft.txt'
const bootPublic='План городского маршрута\n',bootPrivate='Черновые заметки автора\n',bootPattern='draft.txt\n'
let boot=null
async function seedBoot(){
 boot={initialized:false,author:'',email:'',result:null}
 await write(bootReadme,bootPublic);await write(bootLocal,bootPrivate)
 headOid=baseOid=selected=null;current=null;view=[];nodes=[];refs=new Map();originalIds=new Set()
 problem='';pendingMerge=null;lastResult=0;successfulOid=null;done=false;actions={};log=['В папке есть README.md и личный draft.txt. Репозиторий ещё не создан.']
}
async function bootOperation(x,source,replaying){
 const args=pathArgs(x),[gitWord,verb,flag,value]=args
 let event=false,output=''
 if(x==='git init'||x==='git init -b main'){
  if(boot.initialized)fail('Учебный репозиторий уже существует.')
  await git.init({...repo,defaultBranch:'main'})
  boot.initialized=true;actions.init=source;event=true;output='Создан .git. HEAD указывает на main, но коммитов ещё нет.'
 }else if(!boot.initialized){
  fail('В этой папке пока нет репозитория Git. Начни с инициализации.')
 }else if(gitWord==='git'&&verb==='config'&&args.length===4&&(flag==='user.name'||flag==='user.email')&&!done){
  const valid=flag==='user.name'?value.trim().length>0&&value.length<=80&&/^[^<>\n\r]+$/u.test(value):/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(value)&&value.length<=100
  if(!valid)fail('Укажи короткое имя или демонстрационный адрес вроде student@example.invalid.')
  await git.setConfig({...repo,path:flag,value:value.trim()})
  boot[flag==='user.name'?'author':'email']=value.trim();actions[flag]=source
  event=true;output='Настройка действует только в этом учебном репозитории.'
 }else if(x==='edit-ignore:draft.txt'&&source==='play'&&!done){
  await write(bootIgnore,bootPattern);actions.ignore=source
  event=true;output='Правило draft.txt записано в .gitignore.'
 }else if(x==="printf 'draft.txt\\n' > .gitignore"&&!done){
  await write(bootIgnore,bootPattern);actions.ignore=source
  event=true;output='Правило draft.txt записано в .gitignore. Это ограниченная учебная команда; оболочка системы не запускается.'
 }else if(gitWord==='git'&&verb==='add'&&args.length===3&&['.',bootReadme,bootIgnore,bootLocal].includes(flag)&&!done){
  const dirtyPaths=dirty().map(f=>f.file)
  for(const name of (flag==='.'?dirtyPaths:[flag])){
   if(!dirtyPaths.includes(name))fail('Файл не изменён или скрыт правилом .gitignore.')
   await stage(name)
   if(name!==bootLocal)actions['stage:'+name]=source
  }
  event=true;output='Выбранные файлы подготовлены.'
 }else if(x==='git rm --cached draft.txt'&&!done&&stagedFile(bootLocal)){
  await git.updateIndex({...repo,filepath:bootLocal,remove:true,force:true})
  event=true;output='Черновик убран только из индекса. Файл остался в папке.'
 }else if(gitWord==='git'&&verb==='commit'&&flag==='-m'&&value?.trim()&&value.length<=80&&args.length===4&&!done){
  if(!boot.author||!boot.email)fail('До первого коммита задай локальные user.name и user.email.')
  if(!stagedFile(bootReadme)||!stagedFile(bootIgnore)||stagedFile(bootLocal))fail('Первый коммит должен включать README.md и .gitignore, но не draft.txt.')
  const oid=await git.commit({...repo,message:value.trim(),author:{name:boot.author,email:boot.email,timestamp:++clock,timezoneOffset:0}})
  const c=(await git.readCommit({...repo,oid})).commit
  const files=(await git.listFiles({...repo,ref:oid})).sort()
  if(c.parent.length||files.join(',')!==[bootIgnore,bootReadme].join(',')||await read(bootLocal)!==bootPrivate)fail('Не удалось подтвердить первый снимок.')
  boot.result=oid;actions.commit=source;done=true;lastResult=earned();event=true
  output='Первый коммит создан. Черновик исключён правилом и остался у тебя.'
 }else if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Нет видимых изменений.':'')
 else if(x==='git status --ignored'){
  const paths=await git.statusMatrix({...repo,ignored:true})
  const hidden=paths.some(([file,h,,i])=>file===bootLocal&&!h&&!i)&&!view.some(f=>f.file===bootLocal)
  output=[summary(),...(hidden?['!! '+bootLocal]:[])].filter(Boolean).join('\n')
 }else if(x==='git log --oneline')output=headOid?(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n'):'Коммитов пока нет.'
 else fail('Команда не входит в этот урок. Загляни в справку.')
 if(event){
  const previous=headOid;await snapshot();if(previous!==headOid)selected=headOid
  if(!replaying){s.attempts[16].push([x,source]);if(done){s.best[16]=Math.max(s.best[16]||0,score());s.done[15]=true}save()}
 }
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
function bootWorkspace(){
 const play=mode==='play'&&!done
 const control=(name,command,tag)=>B(name,'send('+JSON.stringify(command)+')','soft','data-boot="'+tag+'"')
 const step=!boot.initialized?control('Создать репозиторий','git init -b main','init'):!boot.author?control('Задать учебное имя','git config user.name "Git Student"','author'):
  !boot.email?control('Задать учебный адрес','git config user.email student@example.invalid','email'):
  !actions.ignore?control('Записать правило для draft.txt','edit-ignore:draft.txt','ignore'):
  stagedFile(bootLocal)?control('Убрать черновик из индекса','git rm --cached draft.txt','unstage'):
  !stagedFile(bootReadme)||!stagedFile(bootIgnore)?control('Подготовить видимые правки','git add .','add'):''
 return '<div class="partial-picker"><h3>'+(!boot.initialized?'Обычная папка':headOid?'Репозиторий с первым коммитом':'Репозиторий без коммитов')+'</h3>'
 +'<p><code>README.md</code> · для команды<br><code>draft.txt</code> · личный файл<br>'
 +(actions.ignore?'<code>.gitignore</code> · правило для черновика':'')+'</p></div>'
 +(play?step:'')+(done?'<p class="merge-result">В первом коммите только README.md и .gitignore.</p>':'')
}
