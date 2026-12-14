/* Guided exercise for two separated Git hunks. The index contains real Git blobs. */
const patchFile='agenda.txt'
const patchOld=['Встреча команды','Начало: 18:00','Зал: 4','Участники: вся команда',
 'Проверка связи: до начала','Материалы: в общей папке','Вход: со двора',
 'Длительность: 40 минут','Ответственный: координатор','Повестка: итоги недели',
 'Напоминание: утром','Внутренняя заметка: обычная встреча',''].join('\n')
const patchGoal=patchOld.replace('Начало: 18:00','Начало: 19:00')
const patchWork=patchGoal.replace('обычная встреча','обсудить черновик бюджета')
let picker=null,patchFeedback=null
async function seedPatch(){
 picker=null;patchFeedback=null
 await write(patchFile,patchOld);await stage(patchFile);await commit('Сохранена исходная повестка')
 await write(patchFile,patchWork)
}
const patchIndex=()=>blob(view.find(f=>f.file===patchFile)?.indexOid)
async function applyPatchRows(selectedRows, original, working){
 if(await patchIndex()!==original||await read(patchFile)!==working)fail('Файл или индекс изменились. Открой выбор заново.')
 if(!selectedRows.length)return false
 const candidates=PartialStage.splitCandidateLines(original,working)
 const tokens=selectedRows.map(n=>candidates.find(c=>c.line===n)?.token)
 if(tokens.includes(undefined))fail('Выбор больше не совпадает с текущей версией файла.')
 const result=PartialStage.stageCandidateLines(original,working,tokens)
 const oid=await git.writeBlob({...repo,blob:new TextEncoder().encode(result)})
 await git.updateIndex({...repo,filepath:patchFile,add:true,oid})
 await snapshot()
 if(view.find(f=>f.file===patchFile)?.indexOid!==oid||await read(patchFile)!==working)fail('Не удалось подтвердить частичную подготовку.')
 return true
}
async function patchOperation(x,source,replaying){
 let output='',event=null
 if(picker&&!replaying){
  if(x==='q'){picker=null;patchFeedback=null;output='Выбор отменён. Индекс не изменился.'}
  else if(x==='y'||x==='n'){
   picker.sources.add(source)
   const c=picker.candidates[picker.step],appropriate=(x==='y')===(c.line===2)
   if(x==='y')picker.selected.push(c.line)
   patchFeedback={ok:appropriate,copy:c.line===2?
    (appropriate?'Верно: новое время нужно команде. Оно попадет в будущий коммит.':'Так новое время не попадет в коммит. После выбора обоих фрагментов можно начать заново.'):
    (appropriate?'Верно: личная заметка остается в файле и не попадет в историю.':'Личная заметка сейчас выбрана для коммита, хотя ее нужно оставить только в файле.')}
   if(++picker.step<picker.candidates.length)output=patchPrompt()
   else{
    const p=picker;picker=null
    if(await applyPatchRows(p.selected,p.original,p.working)){
     event=['patch-select:'+p.selected.join(','),p.sources.size===1?source:'mixed']
     actions.patch=event[1];output='Выбранные изменения подготовлены. Рабочий файл не изменился.'
    }else{output='Ни одна правка не подготовлена.';patchFeedback={ok:false,copy:'Ничего не подготовлено. Новое время осталось только в файле. Снова сравни первую правку с заданием.'}}
   }
  }else fail('Ответь y или n. Команда q отменит выбор целиком.')
 }else if(x.startsWith('patch-select:')&&replaying){
  if(!/^patch-select:\d+(,\d+)*$/.test(x))fail('Некорректный выбор строк в копии прогресса.')
  await applyPatchRows(x.slice(13).split(',').map(Number),await patchIndex(),await read(patchFile));actions.patch=source
 }else if(x==='git add -p '+patchFile&&!done){
  const original=await patchIndex(),working=await read(patchFile)
  const candidates=PartialStage.splitCandidateLines(original,working)
  if(!candidates.length)fail('Нет правок для частичного добавления.')
  picker={original,working,candidates,step:0,selected:[],sources:new Set([source])};patchFeedback=null;output=patchPrompt()
 }else if(x==='git restore --staged '+patchFile&&!done){
  await git.resetIndex({...repo,filepath:patchFile});await snapshot();delete actions.patch;patchFeedback=null
  event=[x,source];output='Индекс возвращён к последнему коммиту. Обе правки остались в файле.'
 }else if(x==='git add '+patchFile&&!done){
  await stage(patchFile);await snapshot();delete actions.patch
  event=[x,source];output='В индекс попал весь файл, включая заметку.'
 }else if(/^git commit -m (["'])(.{1,80})\1$/.test(x)&&!done){
  const msg=x.slice(15,-1).trim()
  if(!msg)fail('Нужно короткое сообщение коммита.')
  if(await patchIndex()!==patchGoal||await read(patchFile)!==patchWork)fail('Проверка перед коммитом: подготовь только новое время, не заметку. Сверь изменения индекса и файла.')
  await commit(msg);await snapshot();selected=headOid
  if(await blob(headOid,patchFile)!==patchGoal||await read(patchFile)!==patchWork||staged().length)fail('Не удалось подтвердить итоговый снимок.')
  actions.commit=source
  done=true;lastResult=actions.patch==='mixed'?2:earned()
  event=[x,source];output='Новое время в истории. Заметка осталась незакоммиченной.'
 }else if(x==='git status'||x==='git status --short')output=summary()
 else if(x==='git diff'||x==='git diff --staged')output=(x.endsWith('staged')?staged():dirty()).map(f=>f.file+'\n'+(x.endsWith('staged')?f.stagedDiff:f.diff)).join('\n')
 else if(x==='git log --oneline')output=(await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else fail(done?'Урок уже пройден. Можно проверить отличия или начать новую попытку.':'Команда не входит в этот урок. Загляни в справку.')
 if(event&&!replaying){
  s.attempts[13].push(event)
  if(done){s.best[13]=Math.max(s.best[13]||0,score());s.done[12]=true}
  save()
 }
 log.push('$ '+x+(output?'\n'+feedback(x,output):''))
}
function patchPrompt(){
 const c=picker.candidates[picker.step]
 return formatUi('Фрагмент {current}/{total} · строка {line}',{current:picker.step+1,total:picker.candidates.length,line:c.line})+'\n− '+c.original.trimEnd()+'\n+ '+c.replacement.trimEnd()+'\nВ индекс? [y/n/q]'
}
function patchHasGoal(){
 const f=view.find(f=>f.file===patchFile)
 return !!f&&f.stagedDiff===changes(patchOld,patchGoal)
}
function patchChoiceCard(p){
 const c=p.candidates[p.step]
 const count=formatUi('Правка {current} из {total}',{current:p.step+1,total:p.candidates.length})
 return '<div class="patch-choice-label"><strong>'+esc(count)+'</strong><small>'+esc(formatUi('Строка {line}',{line:c.line}))+'</small></div>'+
  '<div class="commit-diff-row before"><span>Было</span><code>'+esc(c.original.trimEnd())+'</code></div>'+
  '<div class="commit-diff-row after"><span>Стало</span><code>'+esc(c.replacement.trimEnd())+'</code></div>'
}
function patchPreview(){
 if(picker)return picker
 const f=view.find(f=>f.file===patchFile)
 if(!f?.dirty||f.staged)return null
 const candidates=PartialStage.splitCandidateLines(f.indexedText,f.workingText)
 return candidates.length?{candidates,step:0}:null
}
async function answerHunk(key){
 if(busy)return
 if(!picker){if(key==='q')return;await send('git add -p '+patchFile)}
 if(picker)await send(key)
 $('.challenge-card h2,.challenge-feedback strong')?.focus({preventScroll:true})
}
function patchTrail(current){
 return '<ol class="challenge-trail" aria-label="Шаги урока">'+['Правка 1','Правка 2','Коммит'].map((label,i)=>
  '<li '+(i===current?'aria-current="step"':'')+' class="'+(i<current?'done':i===current?'current':'')+'"><i aria-hidden="true">'+(i<current?'✓':i+1)+'</i><span>'+label+'</span></li>').join('')+'</ol>'
}
function patchWorkspace(){
 const f=view.find(f=>f.file===patchFile),draft=patchPreview(),correct=patchHasGoal()
 const note=patchFeedback?'<div role="status" class="challenge-feedback '+(patchFeedback.ok?'positive':'corrective')+'">'+esc(patchFeedback.copy)+'</div>':''
 const all=PartialStage.splitCandidateLines(patchOld,f.workingText??f.indexedText??patchOld)
 const selectedRows=picker?picker.selected:PartialStage.splitCandidateLines(patchOld,f.indexedText??patchOld).map(c=>c.line)
 const render=list=>list.length?'<ul class="patch-overview-list">'+list.map(c=>
  '<li><span>Стало</span><code>'+esc(c.replacement.trimEnd())+'</code></li>').join('')+'</ul>':'<p class="patch-empty">Пока ничего не выбрано.</p>'
 const compare='<section class="partial-diff" aria-labelledby="patch-compare-title"><h3 id="patch-compare-title">Что будет сохранено?</h3>'+
  '<p class="patch-pending-tip">'+(done?'Слева текущее содержимое файла, справа результат в истории.':picker?'Выбор пока предварительный. Git подготовит его после второй правки.':'Слева все правки. Справа то, что выбрано для сохранения в истории.')+'</p>'+
  '<div class="partial-diff-open">'+
  [['Все правки в файле',all],[done?'Сохранено в коммите':picker?'Выбрано для подготовки':'Подготовлено к коммиту',all.filter(c=>selectedRows.includes(c.line))]]
   .map(([label,list])=>'<section><h3>'+label+'</h3>'+render(list)+'</section>').join('')+'</div></section>'
 if(done)return '<div class="challenge-feedback positive"><strong>Новое время сохранено.</strong><p>Заметка осталась только в рабочем файле.</p></div>'+compare
 if(correct)return patchTrail(2)+'<div class="challenge-feedback positive"><strong tabindex="-1">В индексе только новое время.</strong><p>Дай коммиту короткое название.</p></div>'+note+compare
 if(draft){
  const next='answerHunk'
  const choices=[['Подготовить правку','Выбрать для следующего коммита','y'],['Оставить только в файле','Не включать в историю','n']]
   .map(([label,reason,key])=>B('<span><strong>'+label+'</strong><small>'+reason+'</small></span>',next+'('+JSON.stringify(key)+')','challenge-answer','aria-label="'+label+'" data-patch-choice="'+key+'"')).join('')
  return patchTrail(draft.step)+'<section class="patch-question challenge-card"><h2 tabindex="-1">Что сделать с этой правкой?</h2><p class="challenge-rule">Прочитай «Было» и «Стало». Реши, относится ли эта строка к переносу встречи.</p>'+patchChoiceCard(draft)+
   (mode==='play'?'<div class="challenge-actions">'+choices+'</div>':'<small>Терминал: y — включить, n — пропустить, q — отменить.</small>')+
   note+(picker&&mode==='play'?B('Отменить выбор',next+"('q')",'challenge-cancel','data-patch-choice="q"'):'')+'</section>'+compare
 }
 return '<div class="challenge-feedback corrective"><strong tabindex="-1">В индексе лишняя правка.</strong><p>Очистка индекса не удалит правки из файла.</p></div>'+note+
  (mode==='play'?B('Попробовать снова',"send('git restore --staged "+patchFile+"')",'main','data-patch-reset'):'')+compare
}
