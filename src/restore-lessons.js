/*
 * Browser adaptations of two Oh My Git! levels by the project contributors:
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/shit-happens
 * Blue Oak Model License 1.0.0: https://blueoakcouncil.org/license/1.0.0
 * The original two essay snapshots and completion objective are retained.
 * A separate working draft makes accidental loss detectable.
 */
const restoreFile='essay.txt',restoreDraft='notes.txt'
const draftSaved='План автора\n',draftLocal='План автора\nНабросок нового абзаца\n'
const upstreamRestore=['restore-a-file','restore-a-file-from-the-past']
let labRestore
async function seedRestore(){
 const old=(page===22?'important':'good version')+'\n'
 const latest=(page===22?'important content':'bad version')+'\n'
 await write(restoreFile,old);await write(restoreDraft,draftSaved)
 await stage(restoreFile);await stage(restoreDraft)
 const first=await commit('Первая версия текста')
 await write(restoreFile,latest);await stage(restoreFile)
 const tip=await commit('Переработан текст')
 await write(restoreDraft,draftLocal)
 if(page===22)await repo.fs.promises.unlink(repo.dir+'/'+restoreFile)
 labRestore={old,latest,first,tip,good:page===22?latest:old,ready:false,info:''}
}
function restoreSource(ref){
 if(!ref||ref==='HEAD')return headOid
 if((ref==='HEAD^'||ref==='HEAD~1')&&headOid===labRestore.tip)return labRestore.first
 if(!/^[a-f0-9]{7,40}$/.test(ref))fail('Выбери версию на графе и используй ее хеш.')
 const hits=nodes.filter(n=>n.oid.startsWith(ref))
 if(hits.length!==1)fail('Такой версии нет на графе.')
 return hits[0].oid
}
async function restoreOperation(x,source,replaying){
 const q=labRestore
 const pattern=/^git (restore(?: --source[ =](HEAD(?:\^|~1)?|[a-f0-9]{7,40}))?|checkout(?: (HEAD(?:\^|~1)?|[a-f0-9]{7,40}))?) (?:-- )?essay\.txt$/
 const m=pattern.exec(x)
 const msg=/^git commit -m (["'])(.{1,80})\1$/.exec(x)
 let mutation=false,out=''
 if(x==='git status'||x==='git status --short')out=summary()
 else if(x==='git log --oneline')out=nodes.map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='git diff'||x==='git diff --staged')out=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='cat '+restoreFile||x==='cat '+restoreDraft)out=await read(x.slice(4)).catch(()=>fail('Этого файла сейчас нет в рабочей папке.'))
 else if(m&&!done){
  const revision=m[2]||m[3]
  const before=await read(restoreDraft)
  const oid=revision?restoreSource(revision):null
  const indexed=view.find(f=>f.file===restoreFile)?.indexOid
  const bytes=oid?await blob(oid,restoreFile):await blob(indexed)
  if(!bytes)fail('В выбранной версии этого файла нет.')
  await write(restoreFile,bytes)
  if(m[3])await stage(restoreFile)
  if(await read(restoreDraft)!==before||headOid!==q.tip)fail('Восстановление не должно менять другой файл или ветку.')
  await snapshot(false);mutation=true;actions.restore=source
  q.ready=bytes===q.good
  if(page===22&&q.ready&&!staged().length&&await read(restoreDraft)===draftLocal){
   done=true;out='Текст снова в папке. Черновик и история не изменились.'
  }else if(!q.ready)out='Текст возвращен, но это не та версия. Сравни коммиты на графе.'
  else out=m[3]?'Старая версия уже в файле и в индексе.':'Старая версия в рабочем файле. Индекс пока не менялся.'
 }else if(page===23&&x==='git add '+restoreFile&&!done){
  await stage(restoreFile);await snapshot(false);mutation=true;actions.stage=source
  out='Файл подготовлен к коммиту.'
 }else if(page===23&&msg&&!done){
  if(!msg[2].trim())fail('Напиши, что изменилось.')
  const planned=staged()
  if(await read(restoreFile)!==q.good||planned.length!==1||planned[0].file!==restoreFile||await blob(planned[0].indexOid)!==q.good||await read(restoreDraft)!==draftLocal)
   fail('В коммит должна попасть только первая версия текста. Черновик оставь как есть.')
  const oid=await commit(msg[2].trim());await snapshot();selected=oid
  const parent=(await git.readCommit({...repo,oid})).commit.parent[0]
  if(current!=='main'||parent!==q.tip||await blob(oid,restoreFile)!==q.old||await blob(oid,restoreDraft)!==draftSaved||await read(restoreDraft)!==draftLocal)
   fail('Новая версия должна сохранить прежнюю историю и не трогать черновик.')
  actions.commit=source;done=true;mutation=true;out='Первая версия текста сохранена новым коммитом. Черновик остался в папке.'
 }else fail('Эта команда не входит в урок восстановления файла.')
 if(mutation){
  q.info=out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+x+(out?'\n'+feedback(x,out):''))
}
function restorePanel(){
 const q=labRestore,work=view.find(f=>f.file===restoreFile)
 const status=work?.w?(q.ready||done?'Текст восстановлен':'Файл на месте, но это не та версия'):'Файл удален'
 const button=(label,cmd,cls='soft')=>B(label,'send('+JSON.stringify(cmd)+')',cls)
 const choose=nodes.find(n=>n.oid===selected)
 const action=page===22?button('Вернуть удаленный файл','git restore -- '+restoreFile,'main'):
  button('Взять файл из выбранной версии','git restore --source '+short(selected)+' -- '+restoreFile, q.ready?'soft':'main')+
  (q.ready&&!stagedFile(restoreFile)?button('Подготовить текст','git add '+restoreFile,'main'):'')
 const commitBox=page===23&&q.ready&&stagedFile(restoreFile)?'<form class="save" onsubmit="event.preventDefault();makeCommit()"><input id="msg" aria-label="Сообщение коммита" maxlength="80" placeholder="Что изменилось?" value="'+esc(answer)+'" oninput="answer=this.value" required><button class="main">Коммит</button></form>':''
 return '<section class="extra-lab restore-lab"><div class="restore-story"><div><small>Текст</small><code>'+restoreFile+'</code><strong>'+status+'</strong></div>'+
  '<div><small>Другой файл</small><code>'+restoreDraft+'</code><strong>Свежий черновик</strong><small>Не трогай его в этом уроке</small></div></div>'+
  (!done&&page===23?'<p>На графе выбрано: <strong>'+esc(choose?displayMessage(choose):'')+'</strong></p>':'')+
  (!done&&mode==='play'?'<div class="extra-actions">'+action+'</div>'+commitBox:'')+
  (q.info?'<p class="extra-result" role="status">'+esc(q.info)+'</p>':'')+
  '<p class="restore-credit"><a href="https://github.com/git-learning-game/oh-my-git/blob/main/levels/shit-happens/'+upstreamRestore[page-22]+'" target="_blank" rel="noreferrer">Основано на задании Oh My Git!</a> · <a href="https://blueoakcouncil.org/license/1.0.0" target="_blank" rel="noreferrer">Blue Oak 1.0.0</a></p></section>'
}
function restoreHelp(){
 if(page===22)pop('Вернуть удаленный файл','<p>На графе ничего не пропало: удаление еще не записано в историю. Нужно вернуть один файл в рабочую папку, а не откатывать ветку.</p><p>Кнопка «Вернуть удаленный файл» берет текст из индекса. В терминале это <code>git restore -- essay.txt</code>.</p>')
 else pop('Вернуть старую версию','<p>Открой точки на графе и сравни, как менялся текст. Выбор точки еще ничего не восстанавливает.</p><p>Когда найдешь нужную версию, возьми из нее только текст. Затем подготовь этот файл и сохрани отдельный коммит. Не выбирай черновик.</p><details><summary>Команды для этого урока</summary><p><code>git restore --source ХЕШ -- essay.txt</code> меняет рабочий файл, но не индекс. <code>git checkout ХЕШ -- essay.txt</code>, как в оригинале, меняет рабочий файл и индекс.</p></details>')
}
