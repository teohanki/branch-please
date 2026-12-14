/* A pull request is a review record, not a Git command. This lesson has no GitHub connection. */
const reviewFile='checklist.txt',reviewDraft='private.txt'
const reviewOld='Проверить билет.\n',reviewNeeded='Проверить билет.\nДобавить схему входа.\n'
const reviewLocal='Заметки для себя\n',reviewSecret='Заметки для себя\nНе публиковать черновик.\n'
let reviewLab=null
async function seedReview(){
 await write(reviewFile,reviewOld);await stage(reviewFile)
 await write(reviewDraft,reviewLocal);await stage(reviewDraft)
 const base=await commit('Первая памятка')
 await git.branch({...repo,ref:'proposal'});await switchTo('proposal')
 await write(reviewFile,reviewNeeded);await stage(reviewFile)
 await write(reviewDraft,reviewSecret);await stage(reviewDraft)
 const proposal=await commit('Схема входа и черновик')
 reviewLab={base,proposal,compared:null,record:null,notice:''}
}
async function reviewComparison(){
 const split=(await git.findMergeBase({...repo,oids:[refs.get('main'),headOid]}))[0]
 if(!split)fail('У двух веток нет общей основы.')
 const paths=[...new Set([...(await git.listFiles({...repo,ref:split})),...(await git.listFiles({...repo,ref:headOid}))])].sort()
 const result=[]
 for(const file of paths){
  const before=await blob(split,file),after=await blob(headOid,file)
  if(before!==after)result.push({file,diff:changes(before,after)})
 }
 return result
}
async function reviewOperation(x,source,replaying){
 const q=reviewLab
 let output='',event=null
 if(x==='git status'||x==='git status --short')output=summary()||(x==='git status'?'Текущая ветка proposal. Нет видимых изменений.':'')
 else if(x==='git log --oneline'||x==='git log --oneline --all')output=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='git diff'||x==='git diff --staged')output=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='git diff main...proposal'){
  q.compared={tip:headOid,files:await reviewComparison()};output=q.compared.files.map(f=>f.file+'\n'+f.diff).join('\n')||'Различий нет.'
  if(!done){actions.compare=source;event=[x,source]}
 }else if(done)fail('Запрос подготовлен. Для другой попытки нажми «Повторить».')
 else if(x==='git reset --soft HEAD~1'){
  if(headOid!==q.proposal)fail('Вернуть можно только исходный неопубликованный коммит proposal.')
  if(q.compared?.tip!==q.proposal)fail('Сначала посмотри, что показал бы запрос на проверку.')
  await git.writeRef({...repo,ref:'refs/heads/proposal',value:q.base,force:true})
  q.compared=null;actions.undo=source;event=[x,source]
  output='Вершина proposal возвращена назад. Индекс и рабочие файлы не менялись.'
 }else if(x==='git restore --staged private.txt'){
  if(headOid!==q.base||!stagedFile(reviewDraft))fail('Черновик сейчас не подготовлен. Проверь индекс.')
  await git.resetIndex({...repo,filepath:reviewDraft})
  actions.unstage=source;event=[x,source];output='Черновик убран только из индекса.'
 }else if(/^git commit -m (["']).{1,80}\1$/.test(x)){
  const msg=x.slice(15,-1).trim()
  if(!msg||headOid!==q.base||staged().length!==1||!stagedFile(reviewFile))fail('Подготовь только памятку, без черновика.')
  await commit(msg);q.compared=null;actions.commit=source;event=[x,source];output='Исправленный коммит создан. Посмотри обновлённое сравнение.'
 }else if(x==='review:open'&&source==='play'){
  if(q.compared?.tip!==headOid)fail('Сначала просмотри сравнение именно текущей версии proposal.')
  const only=q.compared.files.length===1&&q.compared.files[0].file===reviewFile
  const head=(await git.readCommit({...repo,oid:headOid})).commit
  if(!only||head.parent.length!==1||head.parent[0]!==q.base||await blob(headOid,reviewFile)!==reviewNeeded||
   await read(reviewDraft)!==reviewSecret||staged().length)fail('Запрос ещё рано создавать: в истории должна быть только схема входа, а черновик должен остаться в рабочем файле.')
  q.record={head:headOid,base:refs.get('main'),title:'Добавить схему входа'}
  done=true;lastResult=earned();event=[x,source];output='Учебный запрос создан. Ветка main не менялась. Ничего не отправлялось.'
 }else fail('Эта команда не входит в урок. Сам запрос открывается кнопкой: это действие площадки, а не Git.')
 if(event){
  const before=headOid;await snapshot();if(before!==headOid)selected=headOid;q.notice=output
  if(!replaying){s.attempts[17].push(event);if(done){s.best[17]=Math.max(s.best[17]||0,score());s.done[16]=true}save()}
 }
 log.push((x==='review:open'?'[Учебная площадка]':'$ '+x)+(output?'\n'+feedback(x,output):''))
}
function reviewWorkspace(){
 const q=reviewLab,play=mode==='play'&&!done
 const control=(name,command,tag)=>B(name,'send('+JSON.stringify(command)+')','soft','data-review="'+tag+'"')
 const comparisons=q.compared?.files.map(({file,diff})=>'<details class="partial-diff"><summary>'+esc(file)+'</summary><pre>'+esc(diff)+'</pre></details>').join('')
 return '<p class="merge-copy"><strong>proposal → main</strong> · учебный pull request (запрос на проверку). В GitHub ничего не отправляется.</p>'
 +(q.compared?'<section class="partial-picker"><h3>Что увидит проверяющий</h3>'+(comparisons||'<p>Различий нет.</p>')+'</section>':'')
 +(q.notice?'<p role="status">'+esc(q.notice)+'</p>':'')
 +(!done?'<div class="partial-buttons">'+(play?control('Сравнить ветки','git diff main...proposal','compare'):'')
  +(play&&q.compared?.tip===q.proposal?control('Вернуть правки в индекс','git reset --soft HEAD~1','undo'):'')
  +(play&&headOid===q.base&&stagedFile(reviewDraft)?control('Снять черновик','git restore --staged private.txt','unstage'):'')
  +(q.compared?control('Создать учебный запрос','review:open','open'):'')+'</div>':'')
}
