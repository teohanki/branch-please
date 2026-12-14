/*
 * Adapted from Oh My Git! levels/workflows/pr and levels/bisect/bisect.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamWorkflow=[52],upstreamSearch=[53]
const upstreamWorkflowMeta=[['Предложи решение','Клонируй учебный репозиторий друга. Создай ветку solution, реши пример и пометь готовый коммит меткой pr.']]
const upstreamSearchMeta=[['Куда делся ключ?','Найди, когда ключ пропал. Отметь снимки с ключом и без него, сузь поиск и верни main к последней версии с ключом.']]
let routeWorkflowLab,routeSearchLab
const wpBranch='refs/heads/main'
async function seedRouteWorkflow(){
 const q=routeWorkflowLab={friend:{fs:makeFS(),dir:'/friend',gitdir:'/friend'},base:null,cloned:false,text:'',draft:null,notice:''}
 pendingMerge=null
 await q.friend.fs.promises.mkdir('/friend');await git.init({...q.friend,bare:true,defaultBranch:'main'})
 const file=await git.writeBlob({...q.friend,blob:new TextEncoder().encode('2 + 3 = \n')})
 const tree=await git.writeTree({...q.friend,tree:[{mode:'100644',path:'file',oid:file,type:'blob'}]})
 q.base=await git.commit({...q.friend,ref:wpBranch,tree,parent:[],message:'Пример друга',author:{name:'Friend',email:'friend@example.invalid',timestamp:++clock,timezoneOffset:0}})
 current=null;headOid=null;nodes=[];refs=new Map();view=[];selected=null;originalIds=new Set()
 done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
async function workflowRouteOperation(x,source,replaying){
 const q=routeWorkflowLab, saved=/^git commit -(m|am) (["'])(.{1,80})\2$/.exec(x), edit=/^workflow-edit:(.*)$/s.exec(x)
 let changed=false,out=''
 if(x==='git status'||x==='git status --short')out=q.cloned?summary()||(x==='git status'?'Рабочее дерево чистое.':''):'В этой папке пока нет репозитория Git.'
 else if(x==='git log --oneline'&&q.cloned)out=(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='git tag'&&q.cloned)out=(await git.listTags(repo)).join('\n')
 else if(x==='cat file'&&q.cloned)out=await read('file')
 else if(done)fail('Урок пройден. Можно начать новую попытку.')
 else if(/^git clone (?:\.\.\/)?friend(?: \.)?$/.test(x)&&!q.cloned){
  await git.init({...repo,defaultBranch:'main'})
  await transferObjects(q.friend,repo,q.base)
  await git.writeRef({...repo,ref:wpBranch,value:q.base})
  await git.writeRef({...repo,ref:'refs/remotes/origin/main',value:q.base})
  await git.setConfig({...repo,path:'remote.origin.url',value:'training://friend'})
  await git.checkout({...repo,ref:'main',force:true})
  q.cloned=true;changed=true
  originalIds.add(q.base);out='Создана отдельная учебная копия. У друга ничего не поменялось.'
 }else if(!q.cloned)fail('Сначала сделай копию репозитория друга.')
 else if(x==='git branch solution'||x==='git switch -c solution'||x==='git checkout -b solution'){
  if(await brRef('solution'))fail('Ветка solution уже есть. Переключись на нее.')
  await git.branch({...repo,ref:'solution'})
  if(x!=='git branch solution')await switchTo('solution')
  changed=true;out='Ветка solution создана.'
 }else if(x==='git switch solution'||x==='git checkout solution'){
  if(!await brRef('solution'))fail('Сначала создай ветку solution.')
  if(q.draft!==null||dirty().length||staged().length)fail('Нельзя перейти, пока есть несохраненный файл.')
  await switchTo('solution');changed=true;out='Открыта ветка solution.'
 }else if(edit){
  if(current!=='solution')fail('Решение пишется в отдельной ветке solution.')
  if(!edit[1].trim()||edit[1].length>100)fail('Запиши короткое решение примера.')
  await write('file',edit[1].trimEnd()+'\n');q.draft=null;changed=true;out='Рабочий файл исправлен.'
 }else if(x==='git add .'||x==='git add file'){
  if(current!=='solution'||q.draft!==null)fail('Сначала запиши решение в ветке solution.')
  await stage('file');changed=true;out='Решение подготовлено к коммиту.'
 }else if(saved){
  if(current!=='solution'||q.draft!==null)fail('Решение сохраняется только в solution.')
  if(saved[1]==='am'&&dirty().length){await stage('file');await snapshot(false)}
  if(!stagedFile('file'))fail('Нет подготовленного решения.')
  await commit(saved[3]);changed=true;out='Коммит в solution сохранен. У друга по-прежнему старая версия.'
 }else if(x==='git tag pr'){
  if(current!=='solution'||headOid===q.base||q.draft!==null||dirty().length||staged().length)
   fail('Сначала сохрани решение коммитом в solution.')
  if(!/^2\s*\+\s*3\s*=\s*5\s*$/.test(await blob(headOid,'file')))fail('Друг пока не примет это решение. Проверь ответ в сохраненном коммите.')
  const actual=await git.resolveRef({...q.friend,ref:wpBranch})
  if(actual!==q.base||!await git.isDescendent({...repo,oid:headOid,ancestor:actual}))fail('Учебный друг не может безопасно принять это изменение.')
  await git.writeRef({...repo,ref:'refs/tags/pr',value:headOid})
  await transferObjects(repo,q.friend,headOid)
  await git.writeRef({...q.friend,ref:'refs/remotes/yours/solution',value:headOid})
  await git.writeRef({...q.friend,ref:wpBranch,value:headOid,force:true})
  done=await git.resolveRef({...q.friend,ref:wpBranch})===headOid&&await refOid('main')===q.base
  changed=true;out='Учебный друг принял решение. Здесь метка pr имитирует запрос на слияние, это не правило GitHub.'
 }else fail('Эта команда не входит в урок. Открой подсказку.')
 if(changed){
  await snapshot();q.text=await read('file');selected=headOid;q.notice=out
  actions[source]=source
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить file':x)+(out?'\n'+feedback(x,out):''))
}
function workflowSave(form){const copy=form.elements.message.value.trim();if(copy&&!/["']/.test(copy))send('git commit -am "'+copy+'"')}
function routeWorkflowPanel(){
 const q=routeWorkflowLab,can=mode==='play'&&!done
 const editor=can&&current==='solution'?'<form class="branch-editor" onsubmit="event.preventDefault();send(\'workflow-edit:\'+this.elements.body.value)"><label for="workflow-route-file">Файл с примером</label><textarea id="workflow-route-file" name="body" maxlength="100" rows="2" oninput="routeWorkflowLab.draft=this.value===routeWorkflowLab.text?null:this.value">'+esc(q.draft??q.text)+'</textarea><button type="submit" class="soft">Записать в файл</button></form>':q.cloned?filePreview('file',q.text):'<p>Локальная папка пуста. Репозиторий друга существует отдельно.</p>'
 const save=can&&current==='solution'&&(dirty().length||staged().length)?'<form class="branch-create" onsubmit="event.preventDefault();workflowSave(this)"><label for="workflow-message">Сообщение коммита</label><input id="workflow-message" name="message" maxlength="80" required placeholder="Что изменилось?"><button type="submit" class="main">Сохранить коммит</button></form>':''
 const card=!can?'':!q.cloned?indexAction('Клонировать репозиторий','Создает независимую копию проекта.','git clone ../friend','stack'):
  current!=='solution'?indexAction(refs.has('solution')?'Открыть solution':'Создать solution','Не меняет исходную main.',refs.has('solution')?'git switch solution':'git switch -c solution','hist'):
  headOid!==q.base?indexAction('Предложить решение','Метка pr запускает учебную проверку у друга.','git tag pr','next'):''
 return '<section class="branch-lab">'+editor+save+'<div class="index-actions">'+card+'</div>'+(q.notice&&!done?'<p role="status" class="branch-result">'+esc(q.notice)+'</p>':'')+'</section>'
}
function routeWorkflowHelp(){
 pop('Подсказка','<p>Сравни main и свою ветку на графе. Друг должен увидеть исправление отдельно от исходной версии. В игре метка pr означает приглашение к проверке. В реальном проекте для этого открывают запрос на Git-хостинге.</p>')
}
const searchPocket='Ключ лежит в кармане.\n',searchEmpty='Карман пуст.\n'
async function seedRouteSearch(){
 const q=routeSearchLab={series:[],active:false,good:null,bad:null,probe:null,first:null,verified:false,returned:false,notice:'',marks:0,files:[]}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const mkTree=async files=>{
  const tree=[]
  for(const [path,copy] of Object.entries(files).sort(([a],[b])=>a.localeCompare(b)))tree.push({mode:'100644',path,type:'blob',oid:await git.writeBlob({...repo,blob:new TextEncoder().encode(copy)})})
  return git.writeTree({...repo,tree})
 }
 const [pocket,dropped,bird,empty]=await Promise.all([
  mkTree({you:searchPocket}),mkTree({you:searchEmpty,key:'Ключ на земле.\n'}),
  mkTree({you:searchEmpty,bird:'Птица держит ключ в клюве.\n'}),mkTree({you:searchEmpty})
 ])
 for(let i=1;i<=30;i++){
  const tree=i<12?pocket:i===12?dropped:i===13?bird:empty
  const parent=i===1?[]:[q.series.at(-1)]
  const author={name:'Student',email:'git@example.invalid',timestamp:++clock,timezoneOffset:0}
  q.series.push(await git.writeCommit({...repo,commit:{tree,parent,message:'Снимок '+i+'\n',author,committer:author}}))
 }
 await git.writeRef({...repo,ref:teamBranch,value:q.series.at(-1),force:true})
 await git.checkout({...repo,ref:'main',force:true})
 await snapshot()
 selected=baseOid=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
async function routeSearchOperation(x,source,replaying){
 const q=routeSearchLab, checkout=/^git (?:checkout|switch --detach) ([0-9a-f]{7,40}|main)$/.exec(x)
 const mark=/^git bisect (good|bad)(?: (HEAD|[0-9a-f]{7,40}))?$/.exec(x), inspectOp=/^check ([0-9a-f]{7,40})$/.exec(x),reset=/^git reset --hard ([0-9a-f]{7,40})$/.exec(x)
 let changed=false,keep=false,out=''
 if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Рабочее дерево чистое.':'')
 else if(x==='git log --oneline')out=(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(done)fail('Поиск завершен. Можно начать новую попытку.')
 else if(x==='git bisect start'){
  if(!current||current!=='main'||q.active)fail('Сначала вернись в main и начни новый поиск.')
  q.active=true;q.good=q.bad=q.probe=q.first=null;q.verified=q.returned=false;q.marks=0;changed=keep=true
  out='Поиск начат. Нужна граница с ключом и граница без него.'
 }else if(checkout){
  if(checkout[1]==='main')await switchTo('main');else await brDetach(await brResolve(checkout[1]))
  changed=true;out='Открыт снимок для просмотра.'
 }else if(inspectOp){
  const id=await brResolve(inspectOp[1]),files=await git.listFiles({...repo,ref:id})
  q.files=await Promise.all(files.map(async f=>[f,await blob(id,f)]))
  selected=id;keep=true;changed=true
  out=q.files.map(([n,v])=>n+': '+v.trim()).join('\n')
 }else if(mark&&q.active&&q.first===null){
  const id=mark[2]?await brResolve(mark[2]):headOid,k=q.series.indexOf(id)
  if(k<0)fail('Точка должна быть из этой учебной истории.')
  const hasKey=await blob(id,'you')===searchPocket
  if((mark[1]==='good')!==hasKey)fail('Эта пометка не совпадает с файлом you. Посмотри, что сказано о кармане.')
  if(q.good!==null&&q.bad!==null&&k!==q.probe)fail('Проверь открытый промежуточный снимок, а не уже исключенную точку.')
  if(mark[1]==='good')q.good=k;else q.bad=k
  q.marks++;changed=true
  if(q.good===null||q.bad===null){out='Граница сохранена. Отметь вторую.';keep=true}
  else if(q.bad-q.good===1){
   q.first=q.bad;q.verified=true;q.probe=null
   await brDetach(q.series[q.first])
   out='Первый снимок без ключа: '+short(q.series[q.first])+'. Предыдущий снимок все еще с ключом.'
  }else{
   q.probe=Math.floor((q.good+q.bad)/2);await brDetach(q.series[q.probe]);q.files=[]
   out='Открыта середина оставшегося диапазона. Проверь файл you и поставь пометку.'
  }
 }else if(x==='git bisect reset'&&q.active){
  await switchTo('main');q.active=false;q.returned=true;changed=true
  out=q.verified?'Ты вернулся в main. Выбери последний снимок с ключом.':'Поиск прекращен. Можно запустить заново.'
 }else if(reset){
  const id=await brResolve(reset[1])
  if(!q.verified||!q.returned||q.active||current!=='main')fail('Сначала найди границу поиском и закончи bisect.')
  if(id!==q.series[q.good])fail('Выбери последний снимок с ключом, а не первый без ключа.')
  await brDetach(id);await git.writeRef({...repo,ref:teamBranch,value:id,force:true});await switchTo('main')
  done=await refOid('main')===q.series[10];q.files=[];changed=true
  out='Main вернулась к последнему снимку с ключом.'
 }else fail('Открой подсказку: команда сейчас здесь не применяется.')
 if(changed){
  await snapshot();if(!keep)selected=headOid
  q.notice=out;if(!inspectOp)actions[source]=source
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+x+(out?'\n'+feedback(x,out):''))
}
function routeSearchPanel(){
 const q=routeSearchLab,can=mode==='play'&&!done,id=short(selected)
 const card=(title,desc,cmd)=>indexAction(title,desc,cmd,'hist')
 const files=done?'':q.files.length?q.files.map(([n,v])=>filePreview(n,v)).join(''):'<p>Выбери точку на графе и открой ее файлы. Содержимое кармана покажет, был ли ключ при тебе.</p>'
 const inspectButton=can?card('Посмотреть выбранный снимок','Открывает сохраненные файлы, не меняет ветку.','check '+id):''
 const buttons=!can?'':q.active?q.verified?card('Завершить поиск','Возвращает в исходную main.','git bisect reset'):
  card('С ключом','Снимок, в котором ключ в кармане.','git bisect good '+id)+card('Без ключа','Снимок, в котором карман уже пуст.','git bisect bad '+id):
  q.verified?card('Вернуть main к выбранной версии','Выбирай последний снимок с ключом.','git reset --hard '+id):
  card('Начать поиск','Найдет границу между двумя состояниями.','git bisect start')
 return '<section class="branch-lab">'+files+(q.verified?'<p>Последняя версия с ключом: <code>'+short(q.series[q.good])+'</code>. Первая версия без него: <code>'+short(q.series[q.bad])+'</code>.</p>':'')+
  '<div class="index-actions">'+inspectButton+buttons+'</div>'+(q.notice&&!done?'<p role="status" class="branch-result">'+esc(q.notice)+'</p>':'')+'</section>'
}
function routeSearchHelp(){
 pop('Подсказка','<p>Отметь раннюю версию с ключом и позднюю без ключа. Каждый следующий снимок делит оставшийся диапазон пополам. Перед пометкой проверь, что написано в файле you.</p><details><summary>Когда найдешь границу</summary><p>Заверши поиск, а затем передвинь main на последний снимок с ключом. В соседних снимках посмотри, что произошло после потери.</p></details>')
}
