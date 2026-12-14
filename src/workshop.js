/* Two independent Git labs. Both use the same local git object store as the course. */
const workshopMeta=[
 ['Файл под защитой','Убери cache.log из будущих коммитов, но оставь его на диске. Игнорируй оба лога и не скрывай notes.txt.'],
 ['Своя удалённая ветка','Настрой review так, чтобы она следила за origin/review. Не меняй файлы и не сдвигай ни одной ветки.']
]
const workshopIds=[8,13,17,66,67]
let workshopLab
async function seedWorkshop(){
 const q=workshopLab={guide:'',selected:page===66?'cache.log':'README.md',copy:{},upstream:''}
 await git.init({...repo,defaultBranch:page===66?'main':'review'})
 await write('README.md','Проект остаётся на месте.\n');await stage('README.md')
 if(page===66){await write('cache.log','Результат предыдущего запуска\n');await stage('cache.log')}
 q.base=await commit('Исходные файлы')
 if(page===66){
  await write('fresh.log','Результат нового запуска\n');await write('notes.txt','Заметки к выпуску\n')
 }else{
  await write('README.md','Локальная правка для review.\n');await stage('README.md');await commit('Локальное уточнение')
  const author={name:'Коллега',email:'review@example.invalid',timestamp:++clock,timezoneOffset:0}
  const tree=(await git.readCommit({...repo,oid:q.base})).commit.tree
  const other=await git.writeCommit({...repo,commit:{tree,parent:[q.base],author,committer:author,message:'Замечание коллеги\n'}})
  await git.writeRef({...repo,ref:'refs/remotes/origin/review',value:other})
  await git.writeRef({...repo,ref:'refs/remotes/origin/main',value:q.base})
  await git.setConfig({...repo,path:'remote.origin.url',value:'offline://workshop'})
  await git.setConfig({...repo,path:'remote.origin.fetch',value:'+refs/heads/*:refs/remotes/origin/*'})
 }
 await snapshot()
 q.initial=new Map(refs);baseOid=headOid;selected=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 done=false;actions={};lastResult=0;problem='';successfulOid=null;log=[]
 await refreshWorkshop()
}
async function refreshWorkshop(){
 const q=workshopLab
 const files=page===66?['README.md','cache.log','fresh.log','notes.txt','.gitignore']:['README.md']
 q.copy=Object.fromEntries((await Promise.all(files.map(async name=>[name,await read(name).catch(()=>null)]))).filter(([,v])=>v!==null))
 if(page===66){
  q.tracked=(await git.listFiles(repo)).includes('cache.log')
  q.ignored=Object.fromEntries(await Promise.all(files.map(async filepath=>[filepath,await git.isIgnored({...repo,filepath})])))
  q.ready=!q.tracked&&q.copy['cache.log']!==undefined&&q.copy['fresh.log']!==undefined&&q.ignored['cache.log']&&q.ignored['fresh.log']&&!q.ignored['notes.txt']&&!q.ignored['README.md']
 }else{
  const remote=await git.getConfig({...repo,path:'branch.review.remote'}),merge=await git.getConfig({...repo,path:'branch.review.merge'})
  q.upstream=remote&&merge?remote+'/'+merge.replace('refs/heads/',''):''
  q.divergence=null
  if(q.upstream){
   const ours=new Set((await git.log({...repo,ref:'HEAD'})).map(n=>n.oid))
   const theirs=new Set((await git.log({...repo,ref:q.upstream})).map(n=>n.oid))
   q.divergence=[[...ours].filter(n=>!theirs.has(n)).length,[...theirs].filter(n=>!ours.has(n)).length]
  }
 }
}
async function workshopOperation(x,source,replaying){
 const q=workshopLab,edit=/^workshop-edit:([\s\S]{1,200})$/.exec(x),setUp=/^git branch (?:--set-upstream-to(?:=| )|-u )(origin\/(?:main|review))(?: review)?$/.exec(x)
 let changed=false,out=''
 if(/^git status(?: --short| --ignored| -sb)?$/.test(x)){
  if(page===67)out='## '+current+(q.upstream?'...'+q.upstream+(q.divergence?.some(Boolean)?' ['+[q.divergence[0]?'ahead '+q.divergence[0]:'',q.divergence[1]?'behind '+q.divergence[1]:''].filter(Boolean).join(', ')+']':''):'')+(summary()?'\n'+summary():'')
  else out=[summary(),...(x.endsWith('--ignored')?Object.keys(q.copy).filter(n=>q.ignored[n]&&!view.some(f=>f.file===n&&f.i)).map(n=>'!! '+n):[])].filter(Boolean).join('\n')
 }else if(/^git log --oneline(?: --all)?$/.test(x))out=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(page===66&&x==='git ls-files')out=(await git.listFiles(repo)).join('\n')
 else if(page===67&&x==='git branch -vv')out='* '+current+' '+short(headOid)+(q.upstream?' ['+q.upstream+']':'')
 else if(page===67&&x==='git fetch origin')out='Из учебного origin уже получены обе ветки. Fetch не настраивает upstream.'
 else if(done)fail('Урок пройден. Можно начать новую попытку.')
 else if(page===66){
  if(edit){await write('.gitignore',edit[1].trim()+'\n');out='Правило записано в рабочий файл.'}
  else if(x==='git add .gitignore'||x==='git add notes.txt'){await stage(x.slice(8));out='Файл подготовлен.'}
  else if(x==='git restore --staged notes.txt'){await git.resetIndex({...repo,filepath:'notes.txt'});out='Заметки сняты с подготовки.'}
  else if(x==='git rm --cached cache.log'){if(!q.tracked)fail('cache.log уже отсутствует в индексе.');await git.remove({...repo,filepath:'cache.log'});out='Запись удалена из индекса. Локальный файл остался.'}
  else if(x==='git rm cache.log'){await git.remove({...repo,filepath:'cache.log'});await repo.fs.promises.unlink(repo.dir+'/cache.log').catch(()=>{});out='Файл удалён и из индекса, и с диска. Восстанови локальную копию.'}
  else if(x==='git restore --source=HEAD --worktree -- cache.log'){
   const body=await blob(headOid,'cache.log');if(!body)fail('В текущем коммите этой копии уже нет.');await write('cache.log',body);out='Локальная копия восстановлена. Индекс не изменился.'
  }else if(/^git commit -m (["'])(.{1,80})\1$/.test(x)){
   if(!q.ready||!stagedFile('.gitignore')||staged().some(f=>!['.gitignore','cache.log'].includes(f.file))||
      await blob(view.find(f=>f.file==='.gitignore')?.indexOid)!==q.copy['.gitignore'])fail('Перед коммитом проверь индекс: нужны актуальное правило и только удаление cache.log из истории.')
   await commit(x.slice(15,-1));out='Правило сохранено, логи остались на диске.'
  }else fail('Эта команда не входит в урок. Открой подсказку у задания.')
  changed=true
 }else if(setUp){
  await git.setConfig({...repo,path:'branch.review.remote',value:'origin'})
  await git.setConfig({...repo,path:'branch.review.merge',value:'refs/heads/'+setUp[1].split('/')[1]})
  out='Ветка review теперь отслеживает '+setUp[1]+'.';changed=true
 }else fail('В этом уроке достаточно настроить связь веток; переключать, сливать или отправлять их не нужно.')
 if(changed){
  await snapshot();await refreshWorkshop();q.guide=out;selected=headOid;actions[page===67?'tracking':edit?'edit':x]=source
  if(page===66&&headOid!==q.base){
   const files=(await git.listFiles({...repo,ref:headOid})).sort().join(',')
   const {commit:c}=await git.readCommit({...repo,oid:headOid})
   done=q.ready&&files==='.gitignore,README.md'&&c.parent.length===1&&c.parent[0]===q.base&&await blob(headOid,'README.md')===await blob(q.base,'README.md')
  }
  if(page===67)done=current==='review'&&q.upstream==='origin/review'&&q.divergence?.join(',')==='1,1'&&[...q.initial].every(([ref,oid])=>refs.get(ref)===oid)&&!summary()
  if(done){lastResult=earned();successfulOid=headOid}
  if(!replaying){
   s.attempts[page].push([x,source]);if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}save()
  }
 }
 log.push('$ '+(edit?'Изменить .gitignore':x)+(out?'\n'+feedback(x,out):''))
}
function workshopChoose(name){workshopLab.selected=name;paint('.explorer-file[aria-pressed=true]')}
function workshopPanel(){
 const q=workshopLab,hold=(label,x,cls='soft')=>B(label,'send('+JSON.stringify(x)+')',cls)
 if(page===67)return '<div class="extra-lab">'+filePreview('README.md',q.copy['README.md'])+
 '<div class="workshop-status"><b>review</b><span>Связь: '+esc(q.upstream||'не настроена')+'</span>'+
 (q.divergence?'<span>Локально: +'+q.divergence[0]+' · У коллеги: +'+q.divergence[1]+'</span>':'')+'</div>'+
 (!done?'<div class="workshop-buttons">'+['main','review'].map(n=>hold('Связать с origin/'+n,'git branch --set-upstream-to=origin/'+n)).join('')+'</div>':'')+
 hold('Проверить связь','git status -sb')+'</div>'
 const f=q.selected
 return '<div class="extra-lab"><div class="explorer-grid">'+[...new Set([...Object.keys(q.copy),'.gitignore'])].map(n=>fileTile(n,'workshopChoose('+JSON.stringify(n)+')',f===n)).join('')+'</div>'+
 filePreview(f,q.copy[f]??'Файла пока нет')+
 (done?'':(f==='.gitignore'?'<form class="intro-entry" onsubmit="event.preventDefault();send(\'workshop-edit:\'+this.elements.rules.value)"><label for="workshop-rule">Правило игнорирования</label><textarea id="workshop-rule" name="rules" maxlength="200" rows="2" required>'+esc(q.copy[f]||'')+'</textarea><button type="submit" class="main">Сохранить правило</button></form>':'')+
 '<div class="workshop-buttons">'+(q.tracked?hold('Перестать отслеживать cache.log','git rm --cached cache.log'):'')+(!Object.hasOwn(q.copy,'cache.log')?hold('Вернуть локальную копию','git restore --source=HEAD --worktree -- cache.log'):'')+
 (q.copy['.gitignore']?hold('Подготовить .gitignore','git add .gitignore'):'')+(q.ready&&stagedFile('.gitignore')?hold('Сохранить коммит','git commit -m "Ignore local logs"','main'):'')+'</div>')+
 '<div class="workshop-buttons">'+hold('Проверить индекс','git ls-files')+hold('Показать игнорируемые','git status --ignored')+'</div></div>'
}
function workshopHub(){
 const desc={8:'Возьми один коммит, не прихватив черновик.',13:'Отправь в коммит одну из двух правок в одном файле.',17:'Проверь, что увидит коллега в запросе на проверку.'}
 return '<section class="workshop-hub"><div class="plan-heading"><h2>Практика из жизни</h2><span>Вне зачёта</span></div><p>Здесь можно безопасно повторить ситуации из реальных проектов. Эти задания не нужны для сертификата.</p><div class="workshop-grid">'+workshopIds.map((n,i)=>B('<span class="workshop-number">P'+(i+1)+'</span><span><strong>'+esc(lessons[n-1])+'</strong><small>'+esc(desc[n]||details[n-1])+'</small></span><i aria-hidden="true">'+(s.done[n-1]?'✓':'↗')+'</i>','go('+n+')','workshop-card','data-workshop="'+n+'"')).join('')+'</div></section>'
}
