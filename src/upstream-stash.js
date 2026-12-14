/*
 * Adapted from the five original exercises in levels/stash.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/stash
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamStash=[54,55,56,57,58]
const upstreamStashMeta=[
 ['Отложи рецепт','Мука добавлена в рабочий файл, но коммита еще нет. Временно отложи правку, чтобы рабочая папка снова стала чистой.'],
 ['Верни черновик','Верни муку из отложенной правки. Черновик исчезнет из списка, а рабочий рецепт снова изменится.'],
 ['Разбери черновики','Три пробные добавки больше не нужны. Убери их из списка, но не меняй сохраненный рецепт.'],
 ['Черновик в отдельной ветке','Создай новую ветку из отложенной правки. Мука должна вернуться в рабочий рецепт новой ветки, а main остаться прежней.'],
 ['Черновик с конфликтом','При возврате муки она конфликтует с солью. Сохрани в одном рецепте оба ингредиента, создай коммит и убери черновик.']
]
let routeStashLab
const stApple='Яблочный пирог:\n- 4 яблока\n',stFlour='- 500 г муки\n',stSalt='- щепотка соли\n'
const stList=()=>git.stash({...repo,op:'list'})
async function stPrepare(copy,message){
 await write('recipe',copy);return git.stash({...repo,op:'push',message})
}
async function seedRouteStash(){
 const q=routeStashLab={base:null,stash:[],content:new Map(),copy:'',draft:null,notice:'',conflict:false,began:false,applied:false,committed:false,selectedBranch:null}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 await git.setConfig({...repo,path:'user.name',value:'Student'});await git.setConfig({...repo,path:'user.email',value:'git@example.invalid'})
 await write('recipe','Яблочный пирог:\n');await stage('recipe');await commit('Новый рецепт')
 await write('recipe',stApple);await stage('recipe');q.base=await commit('Добавлены яблоки')
 if(page===54)await write('recipe',stApple+stFlour)
 if([55,57,58].includes(page))q.content.set(await stPrepare(stApple+stFlour,'Мука'),stApple+stFlour)
 if(page===56)for(const [title,copy] of [['Мука',stFlour],['Сахар','- 200 г сахара\n'],['Соль',stSalt]])q.content.set(await stPrepare(stApple+copy,title),stApple+copy)
 if(page===58){await write('recipe',stApple+stSalt);await stage('recipe')}
 await snapshot();q.stash=await stList();q.copy=await read('recipe')
 selected=baseOid=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
function stashReflogIndex(list,index){
 if(!Number.isInteger(index)||index<0||index>=list.length)fail('В списке нет такого черновика.')
 return index
}
function stConflictText(working,base,stash){
 if(!working.startsWith(base)||!stash.startsWith(base))fail('Учебный конфликт не совпал с исходным рецептом.')
 return base+'<<<<<<< Текущий рецепт\n'+working.slice(base.length)+'=======\n'+stash.slice(base.length)+'>>>>>>> Отложенная правка\n'
}
async function stashRouteOperation(x,source,replaying){
 const q=routeStashLab, edit=/^stash-edit:(.*)$/s.exec(x), saved=/^git commit -(m|am) (["'])(.{1,80})\2$/.exec(x), handling=/^git stash (pop|apply|drop)(?: stash@\{(\d{1,2})\})?$/.exec(x)
 const branch=/^git stash branch ([a-z][a-z0-9-]{0,20})(?: stash@\{(\d{1,2})\})?$/.exec(x)
 let changed=false,out=''
 if(x==='git status'||x==='git status --short')out=q.conflict?'UU recipe':summary()||(x==='git status'?'Рабочая папка чистая.':'')
 else if(x==='git stash list')out=q.stash.join('\n')||'Черновиков нет.'
 else if(x==='git branch')out=(await git.listBranches(repo)).map(n=>(current===n?'* ':'  ')+n).join('\n')
 else if(x==='cat recipe')out=await read('recipe')
 else if(x==='git diff'||x==='git diff --staged')out=(x.endsWith('--staged')?staged():dirty()).map(f=>x.endsWith('--staged')?f.stagedDiff:f.diff).join('\n')
 else if(done)fail('Урок пройден. Можно начать новую попытку.')
 else if((x==='git stash push'||x==='git stash')&&page===54){
  if(current!=='main'||headOid!==q.base||!dirty().length||staged().length)fail('Нет исходной незаписанной правки.')
  q.content.set(await git.stash({...repo,op:'push',message:'Мука'}),stApple+stFlour)
  changed=true;out='Черновик сохранен, рабочая папка вернулась к коммиту.'
 }else if(handling){
  const [,op,raw]=handling,index=stashReflogIndex(q.stash,Number(raw||0))
  if(op==='drop'){
   if(!(page===56||page===55&&q.applied||page===58&&q.committed))fail('Сначала верни правку или закончи конфликт.')
   await git.stash({...repo,op,refIdx:index});changed=true
   out='Черновик удален из списка. Рабочий файл не поменялся.'
  }else if(page===55){
   if(current!=='main'||headOid!==q.base)fail('Вернись к исходному рецепту.')
   const copy=await read('recipe')
   if(staged().length||copy!==stApple&&!(q.applied&&copy===stApple+stFlour))fail('Рабочий рецепт содержит другие правки.')
   if(q.applied&&copy===stApple+stFlour){
    if(op==='pop')await git.stash({...repo,op:'drop',refIdx:index})
   }else await git.stash({...repo,op,refIdx:index})
   q.applied=true;changed=true
   out=op==='apply'?'Правка вернулась, но черновик остался в списке.':'Правка вернулась, черновик больше не нужен.'
  }else if(page===58){
   if(q.began||!stagedFile('recipe')||headOid!==q.base)fail('Для первого возврата нужен исходный рецепт с подготовленной солью.')
   const id=await refOid('refs/stash'),stash=await blob(id,'recipe'),base=await blob(q.base,'recipe')
   if(stash!==stApple+stFlour||await read('recipe')!==stApple+stSalt)fail('Ожидались конкурирующие изменения в конце рецепта.')
   // The vendored stash apply overwrites overlapping work instead of merging it.
   // Preserve the actual stash ref and staged version; expose the overlap as a
   // textual conflict, and only drop the stash after a checked resolution.
   await write('recipe',stConflictText(await read('recipe'),base,stash))
   q.conflict=true;q.began=true;changed=true
   out='Мука и соль меняют одно место. Черновик пока сохранен. Убери маркеры и объедини ингредиенты.'
  }else fail('Этот способ возврата не используется в текущем уроке.')
 }else if(x==='git stash clear'&&[56,58].includes(page)){
  if(page===58&&!q.committed)fail('Сначала сохрани рецепт с мукой и солью.')
  await git.stash({...repo,op:'clear'});changed=true
  out='Список очищен. История и рабочий рецепт не изменились.'
 }else if(branch&&page===57){
  const index=stashReflogIndex(q.stash,Number(branch[2]||0)),name=branch[1]
  if(current!=='main'||headOid!==q.base||dirty().length||staged().length||await brRef(name))fail('Нужны чистая main и новое имя ветки.')
  await git.branch({...repo,ref:name,object:q.base});await switchTo(name)
  await git.stash({...repo,op:'pop',refIdx:index})
  q.selectedBranch=name;changed=true
  out='Черновик восстановлен в новой ветке. Main на прежнем коммите.'
 }else if(edit&&page===58&&q.began&&!q.committed){
  if(edit[1].length>1600||!edit[1].trim())fail('Напиши непустой рецепт до 1600 символов.')
  await write('recipe',edit[1].trimEnd()+'\n');q.draft=null;changed=true
  out='Текст записан. Версия для коммита еще не обновилась.'
 }else if((x==='git add recipe'||x==='git add .')&&page===58&&q.began&&!q.committed){
  if(q.draft!==null||marker.test(await read('recipe')))fail('Сначала убери все маркеры конфликта и запиши рецепт.')
  await stage('recipe');q.conflict=false;changed=true;out='Исправленный рецепт подготовлен.'
 }else if(saved&&page===58&&q.began&&!q.committed){
  if(q.draft!==null||marker.test(await read('recipe')))fail('Сначала убери маркеры и запиши рецепт.')
  const auto=saved[1]==='am'
  if(!auto&&(dirty().length||!stagedFile('recipe')))fail('Сначала подготовь рецепт.')
  const copy=await read('recipe'),lines=copy.split('\n')
  if(!copy.startsWith(stApple)||![stFlour,stSalt].every(item=>lines.includes(item.trimEnd())))fail('В подготовленной версии нужны яблоки, мука и соль.')
  if(auto)await stage('recipe')
  await commit(saved[3]);q.conflict=false;q.committed=true;changed=true
  out='Оба ингредиента в новом коммите. Теперь убери оставшийся черновик.'
 }else fail('Эта команда не подходит для текущего задания. Открой подсказку.')
 if(changed){
  await snapshot();selected=headOid;q.stash=await stList();q.copy=await read('recipe');q.notice=out
  const unchangedMain=refs.get('main')===q.base,clean=!dirty().length&&!staged().length
  done=page===54?unchangedMain&&clean&&q.stash.length===1:page===55?unchangedMain&&!q.stash.length&&q.applied&&q.copy===stApple+stFlour:
   page===56?unchangedMain&&clean&&!q.stash.length:page===57?unchangedMain&&current===q.selectedBranch&&headOid===q.base&&!q.stash.length&&q.copy===stApple+stFlour:
    q.committed&&clean&&!q.stash.length&&await brParent(headOid)===q.base
  actions[source]=source
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить recipe':x)+(out?'\n'+feedback(x,out):''))
}
function stBranch(form){const n=form.elements.name.value.trim();if(/^[a-z][a-z0-9-]{0,20}$/.test(n))send('git stash branch '+n)}
function stCommit(form){const m=form.elements.message.value.trim();if(m&&!/["']/.test(m))send('git commit -m "'+m+'"')}
function routeStashPanel(){
 const q=routeStashLab,can=mode==='play'&&!done
 const editor=can&&page===58&&q.began&&!q.committed?'<form class="branch-editor" onsubmit="event.preventDefault();send(\'stash-edit:\'+this.elements.body.value)"><label for="stash-route-file">Объедини ингредиенты</label><textarea id="stash-route-file" name="body" maxlength="1600" rows="8" oninput="routeStashLab.draft=this.value===routeStashLab.copy?null:this.value">'+esc(q.draft??q.copy)+'</textarea><button type="submit" class="soft">Записать в файл</button></form>':filePreview('recipe',q.copy)
 const buttons=!can?'':page===54?indexAction('Отложить правку','Сохранит рабочий черновик отдельно от истории.','git stash push','hist'):
   page===55&&q.stash.length?indexAction('Вернуть и убрать из списка','Перенесет правку в рабочий файл.','git stash pop','back')+indexAction('Вернуть и оставить в списке','Рабочий файл изменится, запись останется.','git stash apply','file'):
   page===56||page===58&&q.committed?indexAction('Очистить черновики','Уберет записи списка, не меняя коммиты.','git stash clear','close'):
   page===58&&!q.began?indexAction('Вернуть черновик','Применит отложенную правку к текущему рецепту.','git stash pop','back'):
   page===58&&q.began&&!q.committed?indexAction('Подготовить рецепт','Обновит версию в индексе.','git add recipe','file'):''
 const form=can&&page===57?'<form class="branch-create" onsubmit="event.preventDefault();stBranch(this)"><label for="stash-branch">Название новой ветки</label><input id="stash-branch" name="name" maxlength="21" pattern="[a-z][a-z0-9\\-]{0,20}" placeholder="Например, dough" required><button type="submit" class="main">Восстановить в ветке</button></form>':
  can&&page===58&&q.began&&!q.conflict&&!q.committed?'<form class="branch-create" onsubmit="event.preventDefault();stCommit(this)"><label for="stash-msg">Сообщение коммита</label><input id="stash-msg" name="message" maxlength="80" required placeholder="Что изменилось?"><button type="submit" class="main">Сохранить коммит</button></form>':''
 return '<section class="branch-lab">'+editor+'<section class="index-state"><div><strong>Отложенные правки</strong><small>Не входят в историю ветки</small></div><code>'+q.stash.length+'</code>'+
  (q.stash.length?'<details><summary>Посмотреть список</summary><pre>'+esc(q.stash.join('\n'))+'</pre></details>':'')+'</section><div class="index-actions">'+buttons+'</div>'+form+
  (q.notice&&!done?'<p role="status" class="branch-result">'+esc(q.notice)+'</p>':'')+'</section>'
}
function routeStashHelp(){
 const hints=[
  'Stash сохраняет текущие незакоммиченные правки отдельно от ветки. После этого в рабочем файле снова последняя сохраненная версия.',
  'Pop возвращает файл и снимает запись со списка. Apply возвращает ее, но оставляет запись в списке.',
  'Сначала посмотри, какие пробные правки в списке. Очистка списка не удаляет коммиты.',
  'Выбери новое имя ветки: после восстановления рабочий рецепт будет находиться в ней, не в main.',
  'При конфликте запись stash сохраняется. Объедини муку и соль, убери три строки с маркерами, подготовь и сохрани рецепт, затем очисти список.'
 ]
 pop('Подсказка','<p>'+hints[page-54]+'</p>')
}
