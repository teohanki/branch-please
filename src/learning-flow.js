/* Learning prompts describe the next observable change, not a prescribed command sequence. */
function learningStep(){
 const q=(step,total,title,detail,focus='')=>({step,total,title,detail,focus})
 if(page===1)return q(1,1,'Измени время','После сохранения поменяется файл, но не история.','edit')
 if(page===2){
  if(!level)return q(1,3,'Подготовь версию файла','Индекс хранит то, что попадёт в следующий коммит.','index')
  if(workingHour===indexHour)return q(2,3,'Измени рабочий файл ещё раз','Посмотри, изменится ли подготовленная версия.')
  return q(3,3,'Предскажи результат','Сравни рабочий файл с версией в индексе.')
 }
 if(!page||page>=19||done)return null
 if(page===3){
  if(problem)return q(2,2,'Верни правки из ошибочного коммита','Открой разбор: рабочие изменения можно сохранить.')
  if(stagedFile(names[1]))return q(1,2,'Убери заметки из индекса','Заметки должны остаться в рабочем файле.','unstage')
  return stagedFile(names[0])?q(2,2,'Сохрани выбранную версию','Напиши коротко, что изменилось, и сделай коммит.','commit'):q(1,2,'Выбери правку для коммита','Подготовь файл со временем, а заметки оставь как есть.','stage')
 }
 if(page===4){
  if(!refs.has('draft'))return q(1,3,'Создай отдельную ветку','В ветке можно сохранить заметки, не затрагивая main.','branch')
  if(!actions.commit&&current!=='draft')return q(1,3,'Перейди в draft','Открой ветку, прежде чем сохранять правки.','branch')
  if(!actions.commit)return q(2,3,'Сохрани заметки в draft','Проверь текущую ветку и подготовленную версию.','stage')
  return q(3,3,'Вернись на main','Проверь, что рабочая ветка осталась на графе.','branch')
 }
 if(page===5)return q(1,1,'Объедини две ветки','Сравни, где находятся правки main и invite.','branch')
 if(page===6){
  if(!pendingMerge)return q(1,4,'Начни слияние','Git остановится там, где изменения пересекаются.','branch')
  if(!pendingMerge.edited||pendingMerge.stale)return q(2,4,'Согласуй одну строку','Посмотри на оба варианта. Сохрани время и зал вместе.','edit')
  if(!pendingMerge.staged)return q(3,4,'Подготовь исправление','Отметь исправленный файл, затем заверши слияние.','stage')
  return q(4,4,'Заверши слияние','Проверь, сохранились ли обе правки.','commit')
 }
 if(page===7||page===8)return selected===historyGoal?q(2,2,'Примени выбранную правку','Проверь итоговый файл и новый коммит.','history'):q(1,2,'Найди нужный коммит','Выбери точку на графе и прочитай, что в ней изменилось.','graph')
 if(page===9){
  const n=stashState
  if(!n.saved)return q(1,4,'Отложи черновик','Он останется отдельно от истории.','branch')
  if(!n.visited)return q(2,4,'Проверь другую ветку','Сравни время в рабочем файле.','branch')
  if(current==='invite')return q(3,4,'Вернись на main','Черновик пока находится в stash.','branch')
  return q(4,4,'Верни черновик','Посмотри, что изменилось в файле, а не в истории.','branch')
 }
 if(page===10)return q(1,1,'Перенеси draft на новую основу','После переноса main должна остаться на месте.','branch')
 if(page===11){
  if(!teamState.fetched)return q(1,3,'Получи правку коллеги','Сначала обновится только отметка origin/main.','branch')
  if(!teamState.merged)return q(2,3,'Собери обе правки','Объединение меняет локальную ветку, ещё не общую.','branch')
  return q(3,3,'Отправь общий результат','Сверь локальную и общую вершины.','branch')
 }
 if(page===12)return q(1,1,'Сверяйся с условиями выпуска','Здесь нет готовой последовательности. Проверь каждое условие.','')
 if(page===13){
  if(picker)return q(picker.step+1,3,'Оцени следующую правку','Не обязательно сохранять весь файл. Проверь, меняет ли эта строка то, что нужно сообщить команде.','patch-select')
  if(patchHasGoal())return q(3,3,'Сделай коммит','В индексе только новое время. Заметка осталась в файле.','commit')
  if(stagedFile(patchFile))return q(1,3,'Убери лишнее из индекса','Рабочий файл не изменится. Затем выбери фрагменты заново.','patch-reset')
  return q(1,3,'Посмотри, что изменилось','Сравни две строки для одной правки, прежде чем выбрать действие.','patch-open')
 }
 if(page===14){
  if(!recovery.opened)return q(1,4,'Открой журнал перемещений','Он показывает события, которых уже нет на графе ветки.','recover-log')
  if(refs.get('rescue')!==recovery.lost)return q(2,4,'Найди потерянную версию','Поставь ветку rescue на нужный коммит.','recover-link')
  if(!recovery.restored)return q(3,4,'Восстанови только памятку','Остальные файлы пока не меняй.','recover-restore')
  return q(4,4,'Сохрани восстановленную версию','Подготовь памятку и сделай коммит.','commit')
 }
 if(page===15){
  if(!pathRead)return q(1,3,'Найди и прочитай план','Открой папку docs. В имени файла есть пробел.','path-read')
  if(!stagedFile(pathTarget))return q(2,3,'Подготовь план','Черновик должен остаться вне индекса.','path-add')
  return q(3,3,'Сохрани план в истории','Сделай коммит только с нужным файлом.','commit')
 }
 if(page===16){
  if(!boot.initialized)return q(1,4,'Создай репозиторий','В файлах пока ничего не изменится.','boot')
  if(!boot.author||!boot.email)return q(2,4,'Укажи учебного автора','Эти настройки действуют только здесь.','boot')
  if(!actions.ignore||!stagedFile(bootReadme)||!stagedFile(bootIgnore))return q(3,4,'Выбери файлы для истории','Исключи черновик и подготовь описание проекта.','boot')
  return q(4,4,'Сделай первый коммит','Проверь, какие файлы остались вне истории.','commit')
 }
 if(page===17){
  if(!reviewLab.compared)return q(1,3,'Посмотри различия веток','Так будет выглядеть будущий запрос на проверку.','review')
  if(reviewLab.compared.files.length!==1)return q(2,3,'Убери личный черновик','Исправь только свой неопубликованный коммит.','review')
  return q(3,3,'Создай учебный запрос','Проверь, что сравниваешь исправленную версию.','review')
 }
 if(page===18)return staged().length?q(2,2,'Замени последний коммит','Сравни старый и новый хеши.','amend'):q(1,2,'Подготовь забытое изменение','Личная запись должна остаться в рабочем файле.','amend')
 return null
}
function learningStepView(task){
 if(!task)return ''
 const dots=Array.from({length:task.total},(_,i)=>'<i class="'+(i<task.step-1?'done':i===task.step-1?'current':'')+'"></i>').join('')
 const count=task.total>1?formatUi('Шаг {current} из {total}',{current:task.step,total:task.total}):'Сейчас'
 const title=localizeValue(task.title),detail=localizeValue(task.detail)
 const fallback=localizeValue(details[page-1])
 const heading=uiLanguage==='ru'||title!==task.title?title:fallback
 const brief=uiLanguage==='ru'||detail!==task.detail?detail:localizeValue('Делай по одному действию и проверяй, что изменилось.')
 return '<section class="lesson-coach"><div class="coach-copy" role="status"><div class="coach-top"><span>'+esc(count)+'</span>'+(task.total>1?'<span class="coach-segments" aria-hidden="true">'+dots+'</span>':'')+
 '</div><strong>'+esc(heading)+'</strong><p>'+esc(brief)+'</p></div>'+
 B(ic('help')+'<span>Как выполнить</span>','openLessonHelp()','coach-help','data-lesson-help')+'</section>'
}
function jumpLessonPanel(which){
 if(paperDesk()){selectDesk(which==='graph'?'history':which,which==='terminal'?'command':'tab');return}
 if(which==='terminal'){if(fold)toggleConsole();$('.console')?.scrollIntoView({block:'nearest'});$('#cmd')?.focus({preventScroll:true});return}
 const el=$(which==='graph'?'.graph':'.files')
 if(!el)return
 el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
 el.querySelector('h2')?.focus({preventScroll:true})
}

// A checkpoint describes the observable result without giving away the command sequence.
function currentMergeStep(){
 const q=routeMergeLab
 return q.draft!==null?0:q.pending?.staged?2:q.pending?.edited&&!marker.test(q.copy)?1:0
}
function syncMergeTrack(){
 const active=currentMergeStep()
 // Update only the guide when an edit invalidates an earlier stage. Keep the textarea mounted.
 const guide=$('.mission-next')
 if(page===39&&guide&&guide.dataset.draft!==String(routeMergeLab.draft!==null)){
  const next=localizeMarkup(missionNext())
  const template=document.createElement('template')
  template.innerHTML=next
  if(guide.textContent!==template.content.textContent)guide.replaceWith(template.content)
  const live=$('.mission-next')
  if(live)live.dataset.draft=String(routeMergeLab.draft!==null)
 }
 document.querySelectorAll('.merge-track li').forEach((item,i)=>{
  if(i===active)item.setAttribute('aria-current','step')
  else item.removeAttribute('aria-current')
  item.classList.toggle('step-passed',i<active)
  item.firstElementChild.textContent=i<active?'✓':String(i+1)
 })
 if(page===39&&hintPage===page&&hintCount){
  const old=$('#night-hints'),out=document.createElement('template');out.innerHTML=localizeMarkup(coachMarkup());const fresh=out.content.querySelector('#night-hints');
  if(old&&fresh&&old.innerHTML!==fresh.innerHTML)old.innerHTML=fresh.innerHTML
 }
}
function routeTeachingCue(){
 if(done)return ''
 let cue
 if(page===39&&routeMergeLab.pending){
  const states=['Исправь файл','Подготовь правку','Заверши слияние']
  const step=currentMergeStep()
  return '<ol class="merge-track" aria-label="Этапы слияния">'+states.map((title,i)=>
   '<li '+(i===step?'aria-current="step"':'')+' class="'+(i<step?'step-passed':'')+'"><span aria-hidden="true">'+(i<step?'✓':i+1)+'</span>'+esc(localizeValue(title))+'</li>').join('')+'</ol>'
 }
 switch(page){
  case 24:cue='В файле появится твоя строка. Git пока не нужен.';break
  case 25:cue='Игра проверит, в какой файл попала строка, а не только её текст.';break
  case 26:case 27:cue='У папки появится история Git. Содержимое файлов не изменится.';break
  case 33:cue='Новая ветка должна появиться на графе. Посмотри, куда указывает HEAD.';break
  case 39:cue='Нужны два родителя коммита, выбранный завтрак и строка о работе.';break
  case 40:case 41:case 42:case 43:case 44:cue='Сравни рабочий файл, индекс и коммит: это три разных состояния.';break
 }
 return cue?'<p class="teaching-cue"><strong>Что проверит игра:</strong> <span>'+esc(cue)+'</span></p>':''
}
const routeTakeaways=[
 'Изменить файл и сохранить версию в Git — разные действия.',
 'У Git есть история файла, даже если его больше нет в рабочей папке.',
 'Ветка указывает на коммит; HEAD показывает, где ты сейчас.',
 'У коммита слияния есть связи с обеими историями.',
 'Коммит берёт изменения из индекса, а не любую текущую правку файла.',
 'Локальная ветка и её отметка на сервере могут стоять на разных коммитах.',
 'Переписанный коммит получает новый идентификатор.',
 'Восстановление не всегда требует удалять новые коммиты.',
 'Перед отправкой изменений проверь, что именно увидит команда.',
 'Чтобы найти ошибку, Git может делить историю пополам.',
 'Черновик можно отложить отдельно от истории.',
 'Метка закрепляется за версией, а ветка продолжает двигаться.'
]
function routeTakeaway(){
 const copy=page===12?'Теперь ты можешь проверить общий выпуск перед отправкой. В настоящем Git такой проверки черновика за тебя нет: всегда сверяй индекс, разницу файлов и историю.':page===66?'Игнорирование не меняет старые коммиты и не удаляет файлы с диска.':page===67?'Upstream задаёт, с чем сравнивать ветку, но сам по себе не передаёт и не объединяет коммиты.':routeTakeaways[routeGroupFor(page)]
 return copy?'<p class="route-takeaway">'+esc(copy)+'</p>':''
}
