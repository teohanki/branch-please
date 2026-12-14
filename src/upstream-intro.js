/* Adapted from Oh My Git! levels/intro: risky, copies, init, cli, commit, remote.
   Blue Oak Model License 1.0.0 https://blueoakcouncil.org/license/1.0.0 */
const introForm='form.txt',introLast='form2_really_final.txt',introGlass='glass',introStudents='students'
const introHeader='Зачем мне Git?\n\n- Исправлять ошибки\n- Видеть историю проекта\n'
const glassStart='Стакан полон воды.\n'
const studentsStart='Список учеников\n',studentsTeacher=studentsStart+'\n- Сэм\n- Алекс\n'
const teacherBranch='refs/heads/main',teacherTracking='refs/remotes/teacher/main'
let introLab
async function seedRouteIntro(){
 introLab={ready:false,info:'',files:{},open:introForm,first:null,local:null,teacher:null,teacherTip:null,pulled:false,pushed:false,glassCopy:glassStart,studentCopy:studentsStart}
 pendingMerge=null;problem='';done=false;actions={};log=[];lastResult=0;selected=null;headOid=null;baseOid=null;nodes=[];refs=new Map();view=[];current=null;originalIds=new Set()
 if(page>=30){await seedRouteFiles();return}
 if(page===24||page===25){
  introLab.files=page===24?{[introForm]:introHeader}:{[introForm]:'Зачем мне Git?\n',[ 'form2.txt']:'Зачем мне Git?\n\n- Исправлять ошибки\n','form2_final.txt':introHeader,[introLast]:introHeader}
  for(const [name,copy] of Object.entries(introLab.files))await write(name,copy)
 }
 if(page<=27)return
 await git.init({...repo,defaultBranch:'main'});introLab.ready=true;current='main'
 if(page===28){await write(introGlass,glassStart);await snapshot(false);return}
 await write(introStudents,studentsStart);await stage(introStudents)
 const common=await commit('Начальный список')
 const teacher={fs:makeFS(),dir:'/teacher',gitdir:'/teacher'}
 introLab.teacher=teacher
 await teacher.fs.promises.mkdir(teacher.dir)
 await git.init({...teacher,bare:true,defaultBranch:'main'})
 await transferObjects(repo,teacher,common)
 const oid=await git.writeBlob({...teacher,blob:new TextEncoder().encode(studentsTeacher)})
 const tree=await git.writeTree({...teacher,tree:[{mode:'100644',path:introStudents,oid,type:'blob'}]})
 introLab.teacherTip=await git.commit({...teacher,ref:teacherBranch,tree,parent:[common],message:'Добавлены два ученика',
  author:{name:'Teacher',email:'teacher@example.invalid',timestamp:++clock,timezoneOffset:0}})
 await snapshot();selected=headOid;baseOid=headOid;introLab.local=common
 originalIds=new Set(nodes.map(n=>n.oid))
}
const introRawLine=t=>t.trim().replace(/\s+/gu,' ').slice(0,100)
function openIntroFile(n){
 if(!Object.hasOwn(introLab.files,n))return
 if(introLab.files[n]===null)return
 const same=introLab.open===n;introLab.open=n
 if(page===25&&!done&&!same)introLab.info=''
 if(same){$('#intro-line')?.focus();return}
 paint('[data-intro-file][aria-pressed=true]')
}
async function introOperation(x,source,replaying){
 const q=introLab
 let changed=false,out=''
 if(x==='git status'||x==='git status --short'){
  if(!q.ready)out='В этой папке еще нет репозитория Git.'
  else if(headOid||page===28)out=summary()
  else out='Репозиторий есть. Коммитов пока нет.'
 }else if(x==='git log --oneline'&&q.ready){
  out=headOid?nodes.map(n=>short(n.oid)+' '+message(n)).join('\n'):'Коммитов пока нет.'
 }else if(done)fail('Уровень уже пройден. Можно начать новую попытку.')
 else if((page===24||page===25)&&x.startsWith('intro-line:')){
  const cut=x.indexOf(':',11),name=x.slice(11,cut),line=introRawLine(x.slice(cut+1))
  if(cut<0||!Object.hasOwn(q.files,name)||!line)fail('Напиши непустую строку в выбранном файле.')
  await write(name,q.files[name]+'- '+line+'\n');q.files[name]=await read(name);q.open=name
  changed=true
  if(page===24){await repo.fs.promises.unlink(repo.dir+'/'+introForm);q.files[introForm]=null;done=!(await repo.fs.promises.readdir(repo.dir)).includes(introForm);out='Строка записалась. Затем игра удалила учебный form.txt. Другой копии здесь нет.'}
  else if(q.files[introLast].startsWith(introHeader)&&q.files[introLast]!==introHeader){done=true;out='Строка в последней копии. Слово final не гарантирует, что файл самый свежий.'}
  else {q.retryLine=line;q.retryFile=name;out='Строка записана, но не в нужную копию. Нажми на карточку с самым поздним временем.'}
  actions.line=source
 }else if((page===26||page===27)&&/^git init(?: -b main)?$/.test(x)){
  await git.init({...repo,defaultBranch:'main'})
  if(await refOid('HEAD').catch(()=>null))fail('В новом репозитории не должно быть коммитов.')
  await repo.fs.promises.stat(repo.dir+'/.git')
  q.ready=true;current='main';done=true;changed=true;actions.init=source
  out='Команда git init создала репозиторий. В нём пока нет ни одного коммита.'
 }else if(page===28&&x.startsWith('intro-line:glass:')){
  if(!q.first)fail('Сначала сделай снимок исходного стакана.')
  const line=introRawLine(x.slice('intro-line:glass:'.length))
  if(!line||line+'\n'===glassStart)fail('Опиши другое содержимое стакана.')
  q.glassCopy=line+'\n';await write(introGlass,q.glassCopy);await snapshot(false);changed=true;actions.edit=source
  out='Файл изменился. Старый снимок остался в истории.'
 }else if(page===29&&x.startsWith('intro-line:students:')){
  if(!q.pulled||q.local!==headOid||q.local!==q.teacherTip)fail('Сначала получи текущий список преподавателя.')
  const line=introRawLine(x.slice('intro-line:students:'.length))
  if(!line||['Сэм','Алекс'].includes(line))fail('Нужна новая строка. Можно придумать имя.')
  q.studentCopy=studentsTeacher+'- '+line+'\n';await write(introStudents,q.studentCopy);await snapshot(false);changed=true;actions.edit=source
  out='Новая строка в файле. Сохрани ее отдельным коммитом.'
 }else if((page===28||page===29)&&(x==='git add .'||x==='git add '+(page===28?introGlass:introStudents))){
  const file=page===28?introGlass:introStudents
  changed=dirty().some(item=>item.file===file)
  await stage(file);await snapshot(false)
  if(changed)actions[q.first?'secondStage':'stage']=source
  out='Файл подготовлен. Теперь можно сделать снимок.'
 }else if((page===28||page===29)&&(/^(?:git commit -(?:m|am) (["'])(.{1,80})\1|intro-save)$/.test(x))){
  const file=page===28?introGlass:introStudents
  const auto=x==='intro-save'||x.startsWith('git commit -am')
  const working=await read(file)
  if(page===28&&q.first&&working===glassStart)fail('Сначала измени содержимое стакана.')
  if(page===29&&(!q.pulled||headOid!==q.teacherTip||!working.startsWith(studentsTeacher)||working===studentsTeacher))fail('Нужно получить список и дописать свою строку.')
  const title=x==='intro-save'?(page===28?'Снимок стакана':'Дополнен список'):x.slice(x.indexOf(' ',11)+2,-1).trim()
  if(!title)fail('Напиши короткое сообщение коммита.')
  if(auto){
   if(x.startsWith('git commit -am')&&!headOid)fail('Команда -a не добавляет новый файл. Сначала подготовь его.')
   await stage(file)
  }
  const stagedTree=(await git.walk({...repo,trees:[git.STAGE()],map:async (path,[entry])=>path===file?await entry?.oid():undefined})).filter(Boolean)
  if(stagedTree.length!==1||await blob(stagedTree[0])!==working)fail('Подготовь текущую версию файла: индекс должен совпасть с файлом.')
  const parent=headOid
  const oid=await commit(title);await snapshot();selected=oid;changed=true
  if(page===28){
   if(!q.first){q.first=oid;out='Первый снимок сохранен. Теперь измени стакан.';actions.first=source}
   else{
    const top=(await git.readCommit({...repo,oid})).commit
    if(top.parent.join()!==q.first||await blob(q.first,introGlass)!==glassStart||await blob(oid,introGlass)===glassStart)
     fail('Нужны два разных снимка и история из двух коммитов.')
    actions.second=source;done=true;out='Два снимка сохранены. Старую версию можно открыть на графе.'
   }
  }else{
   if(parent!==q.teacherTip||await blob(oid,introStudents)!==working)fail('Новая строка должна дополнить список преподавателя.')
   actions.commit=source;q.local=oid;out='Локальный коммит готов. У преподавателя его пока нет.'
  }
 }else if(page===29&&/^git pull(?: --ff-only)? teacher main$/.test(x)){
  if(q.pulled||headOid!==q.local||dirty().length||staged().length)fail('Для получения списка нужна исходная чистая ветка.')
  await transferObjects(q.teacher,repo,q.teacherTip)
  if(!await git.isDescendent({...repo,oid:q.teacherTip,ancestor:headOid}))fail('Общий список нельзя обновить без слияния.')
  await git.writeRef({...repo,ref:teacherTracking,value:q.teacherTip,force:true})
  await git.writeRef({...repo,ref:teacherBranch,value:q.teacherTip,force:true})
  await git.checkout({...repo,ref:'main',force:true});await snapshot();selected=headOid
  if(await read(introStudents)!==studentsTeacher||headOid!==q.teacherTip)fail('Список преподавателя не получен.')
  q.local=headOid;q.pulled=true;q.studentCopy=studentsTeacher;actions.pull=source;changed=true;out='Список получен. Добавь к нему свою строку.'
 }else if(page===29&&x==='git push teacher main'){
  if(!q.pulled||headOid===q.teacherTip||q.local!==headOid||!await git.isDescendent({...repo,oid:headOid,ancestor:q.teacherTip}))
   fail('Сначала получи список и сохрани свою строку в новом коммите.')
  const prior=await git.resolveRef({...q.teacher,ref:teacherBranch})
  if(prior!==q.teacherTip)fail('Исходная общая ветка изменилась.')
  await transferObjects(repo,q.teacher,headOid)
  await git.writeRef({...q.teacher,ref:teacherBranch,value:headOid,force:true})
  await git.writeRef({...repo,ref:teacherTracking,value:headOid,force:true})
  await snapshot()
  if(await git.resolveRef({...q.teacher,ref:teacherBranch})!==headOid||await blob(headOid,introStudents)===studentsTeacher)fail('Общий список не обновился.')
  changed=true;done=true;q.pushed=true;actions.push=source;out='Общий список обновился. Строки преподавателя сохранены.'
 }else fail('Эта команда не входит в текущий вводный уровень.')
 if(changed){
  q.info=out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 const display=x==='intro-save'?'git add '+(page===28?introGlass:introStudents)+'\n$ git commit -m "'+(page===28?'Снимок стакана':'Дополнен список')+'"':x.startsWith('intro-line:')?'Изменить '+x.split(':')[1]:x
 log.push('$ '+display+(out?'\n'+feedback(x,out):''))
}
function introPanel(){
 const q=introLab
 const act=(label,cmd)=>B(label,'send('+JSON.stringify(cmd)+')','main')
 const writeLine=(file,label)=>'<form class="intro-entry" onsubmit="event.preventDefault();send(\'intro-line:'+file+':\'+this.elements.line.value)"><label for="intro-line">'+label+'</label>'+
  '<input id="intro-line" data-intro-line name="line" maxlength="100" required autocomplete="off"'+(page===25&&q.retryLine&&q.retryFile!==file?' value="'+esc(q.retryLine)+'"':'')+(page===24||page===25?' placeholder="Например: возвращать прошлые версии" aria-describedby="no-personal-data"':'')+'><button class="main">Записать строку</button>'+(page===24||page===25?'<small id="no-personal-data">Подойдёт любая фраза. Личные данные не нужны.</small>':'')+'</form>'
 let content=''
 if(page<=25){
  const files=Object.keys(q.files)
  const missing=q.files[q.open]===null
  const editTimes={'form.txt':'13:40','form2.txt':'13:55','form2_final.txt':'14:05',[introLast]:'14:20'}
  const stamp=page===25&&!missing?'<p class="copy-stamp"><span>Время правки в примере</span> <time>'+editTimes[q.open]+'</time></p>':''
  const retry=page===25&&!done&&q.info?'<p role="status" class="extra-result copy-retry">'+esc(q.info)+'</p>':''
  const reader=missing?missingIntro():retry+stamp+filePreview(q.open,q.files[q.open])+(!done?writeLine(q.open,page===24?'Добавь свою строку к анкете':'Добавь строку в выбранную копию'):'')
  content=fileDeck(files,f=>fileTile(f,'openIntroFile('+JSON.stringify(f)+')',!missing&&q.open===f,'data-intro-file'+(page===25?' aria-description="'+editTimes[f]+'"':''),missing,page===25?editTimes[f]:''),reader,missing)
 }else if(page===26||page===27){
  content='<div class="intro-empty"><strong>'+(q.ready?'Репозиторий готов':'Папка без истории')+'</strong><p>'+(q.ready?'В папке появилась .git. Самих снимков пока нет.':'Пока Git не следит за этой папкой.')+'</p></div>'+
   (!done?(page===26?act('Включить Git','git init'):'<p>Кнопка «Включить Git» создает пустой репозиторий. Теперь попробуй сделать то же в терминале.</p>'):'')
 }else if(page===28){
  const f=view.find(x=>x.file===introGlass),copy=f?.workingText??f?.indexedText??q.glassCopy
  content=commitSignal()+(q.first&&!done?studioGlass(copy):'<div class="intro-empty"><strong>Стакан</strong><p>'+(done?'Открой «Историю» и выбери первый коммит. В нем стакан еще полон воды.':q.first?'Первый снимок готов. Придумай, что будет в стакане теперь.':'Пока стакан полон воды. Сохрани этот вид.')+'</p>'+
   '<code>'+(copy?esc(copy.trim()):'')+'</code></div>')+
   (!done&&q.first?writeLine(introGlass,'Новое содержимое стакана'):'')+
   (!done&&(!q.first||f?.dirty||f?.staged)?act('Сделать снимок','intro-save'):'')+
   (!q.first?'<p class="commit-term">Коммит сохраняет подготовленную версию проекта. Правка файла сама по себе историю не меняет.</p>':'')+
   (done?B('Сравнить две версии',"selectDesk('history')",'soft'):'')
 }else{
  const f=view.find(x=>x.file===introStudents),copy=f?.workingText??f?.indexedText??q.studentCopy
  content=filePreview(introStudents,copy)+
   (done?'':!q.pulled?act('Получить список преподавателя','git pull teacher main'):headOid!==q.teacherTip?act('Отправить список','git push teacher main'):
    writeLine(introStudents,'Имя в списке (можно вымышленное)')+((f?.dirty||f?.staged)?act('Сохранить список','intro-save'):''))
 }
 return '<section class="extra-lab intro-lab">'+content+(!done&&page!==25&&q.info?'<p role="status" class="extra-result">'+esc(q.info)+'</p>':'')+
  '<p class="restore-credit"><a href="https://github.com/git-learning-game/oh-my-git/blob/main/levels/intro/'+introSlugs[page-24]+'" target="_blank" rel="noreferrer">Уровень Oh My Git!</a> · <a href="https://blueoakcouncil.org/license/1.0.0" target="_blank" rel="noreferrer">Blue Oak 1.0.0</a></p></section>'
}
function introHelp(){
 const hints=[
  'Под текстом анкеты есть поле для новой строки. Напиши своими словами, чем тебе пригодится Git. Что произойдёт, если потерять единственный файл?',
  'Две копии выглядят одинаково. Сравни время правки в открытых файлах.',
  'Включение Git создает скрытую папку .git. Оно не делает ни одного снимка.',
  'Терминал ждёт команду после знака $. Сам знак вводить не нужно. Вспомни, как называлось действие в предыдущем уроке.',
  'Коммит сохраняет подготовленную версию проекта в истории. Сделай один коммит до правки, другой после. В терминале сначала подготовь файл командой git add.',
  'Перенеси свежий список к себе, добавь вымышленное имя и сделай коммит. Потом отправь этот коммит преподавателю. Обе копии существуют только в игре.'
 ]
 pop('Как выполнить','<p>'+esc(hints[page-24])+'</p>')
}
