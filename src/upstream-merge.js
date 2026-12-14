/*
 * Adapted from Oh My Git! levels/merge/merge and levels/merge/conflict.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/merge
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamMerge=[38,39]
const upstreamMergeMeta=[
 ['Собери утро','В трех историях ты съел багет, выпил кофе и съел пончик. Соедини их слияниями, чтобы все три события оказались в одном снимке.'],
 ['Завтрак с конфликтом','В двух ветках Сэм позавтракал по-разному. Объедини их в main, выбери, что Сэм ел на завтрак, и сохрани отдельную строку о работе.']
]
let routeMergeLab
const rmAuthor=()=>({name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0})
const rmDir=()=>repo.dir+'/.git/'
async function rmClear(){
 for(const n of ['MERGE_HEAD','MERGE_MSG'])try{await repo.fs.promises.unlink(rmDir()+n)}catch(e){if(e.code!=='ENOENT')throw e}
}
function resolutionBackup(q){
 const copy=s.resolutions[page]
 if(done||!copy)return ''
 const restore=q.pending&&q.draft===null?B('Вернуть в редактор','recoverResolution()','soft'):''
 return '<details class="resolution"><summary>Текст до отмены слияния</summary><pre>'+esc(copy)+'</pre>'+restore+'</details>'
}
function recoverResolution(){
 const q=page===39?routeMergeLab:routeRemoteLab
 if(!q.pending||q.draft!==null||busy)return
 q.draft=s.resolutions[page];paint('.branch-editor textarea')
}
async function seedRouteMerge(){
 const timeline=['Багета нет.','Кофе нет.','Пончика нет.']
 const q=routeMergeLab={file:page===38?'you':'sam',pending:null,info:'',draft:null,copy:'',tips:{},retry:false}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const snap=async(title,content)=>{await write(q.file,content);await stage(q.file);return commit(title)}
 const base=await snap('Начало',page===38?timeline.join('\n\n')+'\n':'Сэм проснулся и проголодался.\n')
 const away=async name=>{await git.branch({...repo,ref:name,object:base});await switchTo(name)}
 if(page===38){
  for(const [index,name,buy,consume] of [[0,'baguette','Багет куплен.','Багет съеден.'],[1,'coffee','Кофе куплен.','Кофе выпит.'],[2,'donut','Пончик куплен.','Пончик съеден.']]){
   const line=text=>timeline.map((s,i)=>i===index?text:s).join('\n\n')+'\n'
   await away(name);await snap(buy,line(buy));q.tips[name]=await snap(consume,line(consume))
  }
  await switchTo('main')
  await git.writeRef({...repo,ref:'refs/heads/main',value:q.tips.donut,force:true});await git.checkout({...repo,ref:'main',force:true})
 }else{
  for(const [name,title,copy] of [['pancakes','Оладьи','На завтрак оладьи с черникой и сиропом.'],['muesli','Мюсли','На завтрак мюсли с овсом и клубникой.']]){
   await away(name);await snap(title,copy+'\n');q.tips[name]=await snap('На работу',copy+'\n\nСэм на работе.\n')
  }
  await switchTo('main')
 }
 await snapshot()
 q.copy=await read(q.file)
 originalIds=new Set(nodes.map(n=>n.oid));selected=baseOid=headOid;problem='';lastResult=0;successfulOid=null
 done=false;actions={};log=[]
}
function breakfastResolution(copy){
 const lines=copy.normalize('NFC').trim().split(/\r?\n/).map(x=>x.trim().toLocaleLowerCase('ru').replace(/\s+/gu,' ').replace(/[.!]$/u,'')).filter(Boolean)
 if(lines.length!==2||lines[1]!=='сэм на работе')return false
 const dish='(?:олад(?:ьи|ьями)(?: с черникой и сиропом)?|мюсли(?: с овсом и клубникой)?)'
 return new RegExp('^(?:на завтрак(?: у сэма)? |сэм (?:ел|съел|выбрал)(?: на завтрак)? |сэм позавтракал )?'+dish+'(?: (?:и|с) '+dish+')?$','u').test(lines[0])
}
async function rmWin(replaying=false){
 const q=routeMergeLab,c=(await git.readCommit({...repo,oid:headOid})).commit
 if(c.parent.length<2||await refOid('main')!==headOid||dirty().length||staged().length)return false
 const copy=await blob(headOid,q.file)
 if(page===38){
  const graph=new Set((await git.log({...repo,ref:'main'})).map(n=>n.oid))
  return Object.values(q.tips).every(id=>graph.has(id))&&['Багет съеден.','Кофе выпит.','Пончик съеден.'].every(line=>copy.split('\n').includes(line))
 }
 const expected=Object.values(q.tips)
 return c.parent.length===2&&expected.every(id=>c.parent.includes(id))&&!marker.test(copy)&&
   (breakfastResolution(copy)||(replaying&&s.legacyConflictJournal&&(   /^(?![^\n]*(?:^|\s)не\s+(?:ел|съел|выбрал))[^\n]*(?:^|[^\p{L}])(?:олад(?:ьи|ий|ьями|ьям|ьях|ушк\p{L}*)|мюсли)(?!\p{L})[^\n]*$/imu.test(copy)&&/^Сэм на работе\.$/mu.test(copy))))
}
async function routeMergeOperation(x,source,replaying){
 const q=routeMergeLab,fs=repo.fs.promises
 let changed=false,out='', move=false
 const merging=/^git merge (baguette|coffee|pancakes|muesli)$/.exec(x), edit=/^merge-edit:(.*)$/s.exec(x), saved=/^git commit -m (["'])(.{1,80})\1$/.exec(x)
 if(x==='git status'||x==='git status --short'){
  out=q.pending?q.pending.staged?'Исправление в индексе. Слияние еще не завершено.':x.endsWith('short')?'UU '+q.file:'Конфликт в файле '+q.file+'. HEAD не переместился.':summary()||(x==='git status'?'Ветка main. Рабочее дерево чистое.':'')
 }else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='git branch')out=(await git.listBranches(repo)).map(n=>(n===current?'* ':'  ')+n).join('\n')
 else if(x==='cat '+q.file)out=await read(q.file)
 else if(x==='git diff'||x==='git diff --staged')out=q.pending&&!q.pending.staged&&x==='git diff'?await read(q.file):(x.endsWith('--staged')?staged():dirty()).map(f=>x.endsWith('--staged')?f.stagedDiff:f.diff).join('\n')
 else if(done)fail('Урок пройден. Можно начать новую попытку.')
 else if(merging){
  const name=merging[1]
  if(!Object.hasOwn(q.tips,name)||name==='donut')fail('В этом уроке такой ветки для слияния нет.')
  if(q.pending)fail('Сначала закончи или отмени текущее слияние.')
  if(dirty().length||staged().length||current!=='main')fail('Слияние начинается на чистой ветке main.')
  const [ours,theirs]=[headOid,await refOid(name)],author=rmAuthor()
  try{
   const r=await git.merge({...repo,ours:'main',theirs:name,author,committer:author,abortOnConflict:page===38})
   if(r.alreadyMerged){out='Эта ветка уже входит в main.'}
   else{
    if(!r.fastForward)clock++
    await git.checkout({...repo,ref:'main',force:true})
    changed=move=true
    out=r.fastForward?'Первая история перенесена в main. Теперь объедини ее со второй.':'Создан коммит слияния. Посмотри, что добавилось в истории.'
   }
  }catch(e){
   if(page!==39||e.code!=='MergeConflictError'||e.data?.filepaths?.join()!==q.file)throw e
   if(!marker.test(await read(q.file)))fail('Не удалось показать обе версии с маркерами.')
   await fs.writeFile(rmDir()+'ORIG_HEAD',ours+'\n');await fs.writeFile(rmDir()+'MERGE_HEAD',theirs+'\n')
   await fs.writeFile(rmDir()+'MERGE_MSG','Согласован завтрак Сэма\n')
   q.pending={ours,theirs,staged:false,edited:false};changed=true
   out='Git остановился: в одном месте две версии завтрака. Отредактируй файл.'
  }
 }else if(edit&&q.pending){
  if(edit[1].length>2000)fail('Текст слишком длинный для учебного файла.')
  await write(q.file,edit[1].trimEnd()+'\n')
  q.pending.edited=true;q.pending.staged=false;q.draft=null;changed=true
  out='Правка записана в файл, но еще не в индексе.'
 }else if((x==='git add .'||x==='git add '+q.file)&&q.pending){
  if(q.draft!==null||!q.pending.edited||marker.test(await read(q.file)))fail('Убери все строки с маркерами конфликта.')
  await stage(q.file);q.pending.staged=true;changed=true
  out='Исправленный файл в индексе. Осталось завершить слияние.'
 }else if(x==='git merge --abort'&&q.pending){
  const {ours}=q.pending
  const draft=q.draft??(q.pending.edited?await read(q.file):null)
  if(q.pending.edited){await write(q.file,await blob(ours,q.file));await stage(q.file)}
  await git.abortMerge({...repo,commit:ours});await rmClear()
  if(!replaying&&draft!==null)s.resolutions[page]=draft
  q.pending=null;q.draft=null;changed=move=true
  out='Слияние отменено. Вернулась версия до конфликта.'
 }else if((x==='git merge --continue'||saved)&&q.pending){
  const {ours,theirs,staged:prepared}=q.pending
  const indexed=view.find(f=>f.file===q.file)?.indexOid
  if(!prepared||!indexed||marker.test(await blob(indexed))||dirty().length||q.draft!==null)fail('Сначала подготовь последнюю правку без маркеров.')
  const author=rmAuthor()
  await git.commit({...repo,message:saved?saved[2]:'Согласован завтрак Сэма',parent:[ours,theirs],author,committer:author})
  clock++;await rmClear();q.pending=null;q.draft=null;changed=move=true
  q.retry=true
  out='Обе истории соединены в main, но итоговый файл не отвечает заданию. Проверь завтрак и запись о работе, затем начни заново.'
 }else fail('Эта команда не подходит для текущего шага. Открой подсказку.')
 if(changed){
  await snapshot();q.copy=await read(q.file);if(move)selected=headOid
  actions[source]=source
  done=await rmWin(replaying);if(done)q.retry=false
  q.info=done?(page===38?'Багет, кофе и пончик теперь в одной истории.':'Конфликт решен. Обе ветки входят в main.'):out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить '+q.file:x)+(out?'\n'+feedback(x,out):''))
}
function routeMergePanel(){
 const q=routeMergeLab,can=mode==='play'&&!done
 const button=(label,x,cls='soft')=>B(label,'send('+JSON.stringify(x)+')',cls)
 const actionsHtml=can&&q.retry?B('Начать заново','repeat()','main'):can&&!q.pending?(page===38?['baguette','coffee']:['pancakes','muesli']).map(n=>button('Слить '+n,'git merge '+n)).join(''):''
 const editor=can&&q.pending?'<form class="branch-editor" onsubmit="event.preventDefault();send(\'merge-edit:\'+this.elements.body.value)"><label for="merge-route-file">Исправь файл '+q.file+'</label><textarea id="merge-route-file" name="body" maxlength="1600" rows="8" oninput="routeMergeLab.draft=this.value===routeMergeLab.copy?null:this.value;if(page===39)syncMergeTrack()">'+esc(q.draft??q.copy)+'</textarea><button type="submit" class="main">Записать в файл</button></form>':filePreview(q.file,q.copy)
 const pending=can&&q.pending?'<div class="merge-actions">'+(q.pending.staged?button('Завершить слияние','git merge --continue','main'):button('Подготовить правку','git add '+q.file))+button('Отменить слияние','git merge --abort')+'</div>':''
 return '<section class="branch-lab">'+resolutionBackup(q)+studioConflict(q)+editor+'<div class="merge-actions">'+actionsHtml+'</div>'+pending+
  (q.info&&!done?'<p role="status" class="branch-result">'+esc(q.info)+'</p>':'')+'</section>'
}
function routeMergeHelp(){
 const hints=page===38?['Посмотри файлы на концах веток: в каждой записано только одно событие.','Слияние добавляет изменения другой ветки в текущую. Убедись, что main содержит все три события.']:['Сравни оба варианта завтрака на графе. Какая строка изменилась в обеих ветках?','Маркеры отделяют два варианта одной строки. Проверь, что в итоговом тексте остались и завтрак, и события за пределами спорного места.']
 const q=routeMergeLab
 if(q.pending)hints[0]=q.pending.staged?'В индексе есть согласованный текст, но у HEAD пока нет нового коммита с двумя родителями.':
  q.draft!==null?'В редакторе есть незаписанный текст. Git пока видит старый файл.':
  q.pending.edited&&!marker.test(q.copy)?'Проверь индекс. Git ждёт подтверждения, что спорную строку можно считать исправленной.':'Git не может выбрать один из двух вариантов строки. Найди разделитель ======= в файле.'
 pop('Подсказка','<p>'+hints[0]+'</p><details><summary>Следующая подсказка</summary><p>'+hints[1]+'</p></details><details><summary>Команды</summary><p><code>git merge ИМЯ</code> объединяет историю, <code>git add .</code> готовит правку, <code>git merge --continue</code> завершает слияние, <code>git merge --abort</code> отменяет его.</p></details>')
}
