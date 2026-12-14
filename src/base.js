const lessons=['Новая версия файла','Что попадёт в коммит?','Две правки, один коммит','Своя ветка','Слияние веток','Конфликт в файле','Отменяющий коммит','Перенос одной правки','Черновик в stash','Правка поверх main','Работа с origin','Итоговый проект','Часть файла в коммит','Потерянный коммит','Папки и пути','Первый репозиторий','Запрос на проверку','Поправь последний коммит','Песочница','Метка выпуска','Найди, когда сломалось','Верни удаленный файл','Верни первую версию текста',...introLessons.map(r=>r[0]),...upstreamFilesMeta.map(r=>r[0]),...upstreamBranchesMeta.map(r=>r[0]),...upstreamMergeMeta.map(r=>r[0]),...upstreamIndexMeta.map(r=>r[0]),...upstreamRemotesMeta.map(r=>r[0]),...upstreamRewriteMeta.map(r=>r[0]),...upstreamRepairMeta.map(r=>r[0]),...upstreamWorkflowMeta.map(r=>r[0]),...upstreamSearchMeta.map(r=>r[0]),...upstreamStashMeta.map(r=>r[0]),...upstreamTagsMeta.map(r=>r[0]),...upstreamFreeMeta.map(r=>r[0]),...workshopMeta.map(r=>r[0])]
const details=['Перенеси встречу на час позже.','Сравни рабочий файл, индекс и историю.','Сохрани время встречи отдельно от заметок.','Сохрани заметки в отдельной ветке.','Собери расписание и приглашение в main.','Согласуй две правки в одной строке.','Отмени ошибку, не стирая историю.','Забери один коммит, не сливая ветку.','Смени ветку, не потеряв черновик.','Перенеси свою ветку на новую основу.','Получи правку коллеги и отправь общий результат.','Подготовь выпуск маршрута, не отправляя черновик.','Сохрани время встречи, но не личную заметку в том же файле.','Верни старую памятку, не затирая свежую правку.','Найди файл в папке и сохрани только нужное изменение.','Создай репозиторий и исключи личный файл из первого коммита.','Проверь, что увидит коллега, прежде чем готовить запрос на проверку.','Добавь забытую правку в локальный коммит, не создавая лишний.','Свободная работа в отдельном учебном репозитории.','Поставь метку на готовый выпуск.','Найди первую сломанную версию.','Верни текст, который только что удалил.','Верни первую версию текста и сохрани ее новым коммитом.',...introLessons.map(r=>r[1]),...upstreamFilesMeta.map(r=>r[1]),...upstreamBranchesMeta.map(r=>r[1]),...upstreamMergeMeta.map(r=>r[1]),...upstreamIndexMeta.map(r=>r[1]),...upstreamRemotesMeta.map(r=>r[1]),...upstreamRewriteMeta.map(r=>r[1]),...upstreamRepairMeta.map(r=>r[1]),...upstreamWorkflowMeta.map(r=>r[1]),...upstreamSearchMeta.map(r=>r[1]),...upstreamStashMeta.map(r=>r[1]),...upstreamTagsMeta.map(r=>r[1]),...upstreamFreeMeta.map(r=>r[1]),...workshopMeta.map(r=>r[1])]
function row(a,b){return '<div class="row">'+a+b+'</div>'}
function foot(msg,action){return '<div class="actions"><div role="status" class="sub">'+msg+'</div>'+action+'</div>'}
function edit(){
 const changed=editSaved
 return '<h2>'+ic("file")+' Измени время встречи</h2><p>Найди время в открытом файле и сдвинь его на час позже.</p><div class="sheet"><div class="cap">'+ic('file')+'<code>meeting.txt</code></div><div class="text"><div><span class="ln">1</span>Встреча команды</div><div><span class="ln">2</span>Начало <input class="time" aria-label="Начало встречи" maxlength="5" value="'+esc(time)+'" oninput="time=this.value;editSaved=false;updateEdit()" onfocus="this.select()" onkeydown="if(event.key===\'Enter\')tryEdit()"></div><div><span class="ln">3</span>Зал 4</div></div></div>'
 +'<p id="file-feedback" role="status">'+(changed?'Файл изменился. Коммит остался прежним.':'')+'</p>'
 +(changed?'<div class="lesson-outcome"><div><small>Рабочий файл</small><code>19:00</code></div><div><small>Сохранено в истории</small><code>18:00</code></div></div>':'')
 +'<div class="actions lesson-actions">'+B('Сохранить файл','tryEdit()','main','id="save-file" '+(changed?'hidden':''))+B('Подготовить правку в Git','go(2)','main','id="prepare-next" '+(changed?'':'hidden'))+'</div>'
}
function updateEdit(){
 const outcome=$('.lesson-outcome');if(outcome)outcome.remove()
 $('#prepare-next').hidden=true;$('#save-file').hidden=false
 $('#file-feedback').textContent=''
}
async function tryEdit(){
 if(busy)return
 if(time!=='19:00'){$('#file-feedback').textContent=localizeValue('Попробуй еще раз: прибавь один час к исходному времени.');$('.time').focus();return}
 busy=true
 try{
  await write(names[0],meeting(19));await snapshot(false)
  editSaved=dirty().some(f=>f.file===names[0])&&await blob(headOid,names[0])===meeting(18)
  if(!editSaved)throw new Error('Не удалось сравнить версии файла.')
  complete(1);paint('#prepare-next')
 }catch(e){$('#file-feedback').textContent=e.message}
 finally{busy=false}
}

let workingHour=19,indexHour=18
async function readHours(){
 workingHour=Number((await read(names[0])).match(/Начало (\d+)/)[1])
 indexHour=Number((await blob(view.find(f=>f.file===names[0]).indexOid)).match(/Начало (\d+)/)[1])
}
async function changeWork(hour,replaying=false){
 if(!replaying&&busy)return
 if(!replaying)busy=true
 try{
  await write(names[0],meeting(hour));await snapshot();await readHours()
  if(!replaying){prediction=null;s.attempts[2].push(['edit:'+hour,'play']);save();paint()}
 }finally{if(!replaying)busy=false}
}
function indexView(){
 const stages=[['clock','История','Последний коммит',18],['stack','Индекс','Что войдёт в коммит',indexHour],['file','Рабочий файл','Текущая версия',workingHour]]
 const changed=workingHour!==indexHour
 const question=level&&changed?'Если сейчас сделать коммит, какое время в него попадёт?':''
 return '<h2>Подготовь правку к коммиту</h2><p>Индекс хранит версию, которую Git запишет при следующем коммите.</p><div class="versions">'+stages.map(([i,h,t,v],n)=>'<div class="version '+(n===1?'focus':'')+'"><span class="num">'+ic(i)+'</span><div><h3>'+h+'</h3><small>'+t+'</small></div><code>'+v+':00</code></div>').join('')+'</div>'
 +(!level?'<div class="lesson-actions">'+main('Подготовить meeting.txt',"send('git add meeting.txt')")+'</div><details class="onboarding-tools"><summary>Ввести команду в терминале</summary>'+consoleView(true)+'</details>':
 '<section class="try"><h3>Проверь, что сохранится</h3><p>'+(changed?'Ты снова изменил файл. Сравни рабочий файл и индекс.':'Сдвинь встречу на 20:00. Проверь, изменится ли индекс.')+'</p>'+B('Изменить файл на '+(workingHour===19?20:19)+':00','changeWork('+(workingHour===19?20:19)+')','soft')+'</section>'
 +(changed?'<section class="prediction" aria-label="Проверка понимания"><h3>'+question+'</h3><div class="prediction-choices">'
 +[...new Set([18,indexHour,workingHour===indexHour?(indexHour===19?20:19):workingHour])].sort((a,b)=>a-b).map(n=>B(n+':00','predictTime('+n+')','soft','data-answer="'+n+'"')).join('')+'</div>'
 +'<p class="prediction-message" tabindex="-1" role="status">'+(prediction===indexHour?formatUi('Верно. Коммит возьмёт {time} из индекса.',{time:indexHour+':00'}):prediction===null?'':'Не совсем. Посмотри на время в строке «Индекс».')+'</p>'
 +(prediction===indexHour?'<div class="lesson-actions">'+main('Сделать коммит в практике','complete(2);go(3)')+'</div>':'')+'</section>':'')
 +'<details class="onboarding-tools"><summary>Терминал и дополнительные действия</summary>'+ consoleView(true)+B('Снять с подготовки',"send('git restore --staged meeting.txt')",'soft')+'</details>')
}
function predictTime(n){
 prediction=n
 paint('.prediction-message')
}

let motionView=null,motionFile='',motionDone=false,motionEnabled=false
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const uiMotion=()=>!s.lite&&!reducedMotion.matches
function playUiMotion(node,frames,ms){
 if(!node?.animate||!uiMotion())return
 const animation=node.animate(frames,{duration:ms,easing:'cubic-bezier(.22,.7,.25,1)'})
 animation.id='versions-ui'
}
function stopUiMotion(){
 if(!uiMotion())for(const a of document.getAnimations())if(a.id==='versions-ui')a.cancel()
}
reducedMotion.addEventListener?.('change',stopUiMotion)
function pop(t,body,kind='standard'){
 dlg.dataset.kind=kind
 dlg.innerHTML=localizeMarkup(row('<h2 id="pop">'+t+'</h2>',B(ic('close'),'dlg.close()','','aria-label="Закрыть"'))+body)
 if(!dlg.open){dlg.showModal();playUiMotion(dlg,[{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],170)}
 dlg.scrollTop=0
}
let pointerOnBackdrop=false
function outsideDialog(event){
 const r=dlg.getBoundingClientRect()
 return event.target===dlg&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)
}
dlg.addEventListener('pointerdown',event=>{pointerOnBackdrop=outsideDialog(event)})
dlg.addEventListener('click',event=>{if(pointerOnBackdrop&&outsideDialog(event))dlg.close();pointerOnBackdrop=false})
function settings(){pop('Настройки','<section class="settings-group"><h3>Интерфейс</h3>'+settingsLanguage()+'<p class="locale-course-note">Уроки на русском. Перевод остальных языков для нового курса неполный.</p><label class="setting-check"><input type="checkbox" '+(s.lite?'checked':'')+' onchange="s.lite=this.checked;save();paint()"> Без изображений, размытия и анимаций</label></section><section class="settings-group"><h3>Прогресс</h3><p>'+(staleProgress?'Сохранение в этой вкладке отключено. Обнови её, чтобы загрузить более свежий прогресс.':storage?'Прогресс хранится в этом браузере. Его можно перенести в другую сборку.':'Хранилище недоступно. После перезагрузки прогресс пропадёт.')+'</p>'+B('Копия прогресса','progressTools()','soft')+'</section>','settings')}
function confirmReset(){pop('Начать заново?','<p>Исчезнут отметки о прохождении и учебный коммит.</p>'+row(B('Отмена','dlg.close()'),B('Сбросить','reset()','main')))}
let motionSnapshot=null
function motionState(){
 return {
  page, head:headOid, ref:current, size:nodes?.length||0, stage:staged().map(f=>f.file+':'+f.indexOid).join(','),
  merge:page===39&&routeMergeLab.pending?currentMergeStep():null, log:log?.length||0
 }
}
function dispatchMotion(before){
 const after=page?motionState():null
 motionSnapshot=after
 if(!after||!before||before.page!==after.page||!uiMotion())return
 if(after.size>before.size&&after.head!==before.head&&page===28&&before.size===0)signalAnimations($('.signal-shot'))
 if(after.size>before.size&&after.head!==before.head&&(!paperDesk()||deskView==='history')){
  const node=document.querySelector('[data-oid="'+after.head+'"] .gitNode svg')
  playUiMotion(node,[{opacity:.42,transform:'scale(.64)'},{opacity:1,transform:'scale(1.13)',offset:.7},{transform:'scale(1)'}],460)
  for(const path of document.querySelectorAll('[data-edge-child="'+after.head+'"]')){
   const length=path.getTotalLength(), animation=path.animate([{strokeDasharray:length+'px',strokeDashoffset:length+'px',opacity:.25},{strokeDasharray:length+'px',strokeDashoffset:'0px',opacity:1}],{duration:420,easing:'cubic-bezier(.15,.55,.3,1)'})
   animation.id='versions-ui'
  }
 }
 if(before.stage!==after.stage)playUiMotion($('.files')?.querySelector('.row'),[{boxShadow:'inset 4px 0 var(--signal-blue)'},{boxShadow:'inset 0 0 transparent'}],440)
 if(before.merge!==after.merge&&after.merge!==null)playUiMotion($('.merge-track li[aria-current="step"]'),[{opacity:.64,transform:'translateX(-4px)'},{opacity:1,transform:'none'}],280)
 if(before.log!==after.log)playUiMotion($('.console form'),[{boxShadow:'inset 3px 0 var(--signal)'},{boxShadow:'inset 0 0 transparent'}],305)
}
function paint(focus){
 const beforeMotion=motionSnapshot
 const oldPage=motionView,wasWon=motionDone,oldFile=motionFile
 const animate=uiMotion(),samePage=oldPage===page
 const previousStep=$('.mission-next-text p')?.textContent
 if(motionEnabled&&!animate)stopUiMotion()
 motionEnabled=animate
 const prev=$('#output'),pos=prev&&prev.scrollTop,lock=prev&&prev.scrollHeight-prev.clientHeight-pos>4&&prev.dataset.count===(log?.length+'')
 document.body.className=(s.lite?'lite ':'')+(page?'learning course-session ':'course-hub ')+(page===4?'later':'')
 const oldHead=$('.gitHead'),oldPosition=animate&&samePage?oldHead?.getBoundingClientRect():null
 const previous=$('.lab'), openedTools=$('.onboarding-tools')?.open, openedMarkers=$('.conflict-markers')?.open, openedExam=$('.exam-tools')?.open, openedTeam=$('.team-extra')?.open,graphWasOpen=$('.graph-map')?.open,terminalExampleOpen=$('[data-terminal-example]')?.open, markup='<header>'+B(mark+'<span lang="en">'+projectName+'</span>','go(0)','brand')+'<span class="sep"></span>'+(page?B(ic('back')+'<span>Курс</span>','returnToCourse()','course-back','aria-label="Курс"'):'<span class="sub">Практика Git</span>')+'<div class="push dock">'+B(ic('book')+'<span>Справка</span>','guide()','','aria-label="Справка"')+B(ic(theme),'cycleTheme()','','aria-label="'+esc(formatUi('Тема: {theme}',{theme:localizeValue(options[theme])}))+'" title="'+esc(localizeValue(options[theme]))+'" data-theme-toggle')+B(ic('gear'),'settings()','','aria-label="Настройки"')+B(ic('heart')+'<span>Поддержать</span>','support()','support-button','aria-label="Поддержать автора" data-support-project')+'</div></header>'+(page?work():course())
 if(previous&&page>2&&focus==='#cmd'&&!fold&&!$('.console.closed')){
  // Keep the native input mounted while commands run, including on mobile.
  const next=document.createElement('template')
  next.innerHTML=localizeMarkup(markup)
  const lab=next.content.querySelector('.lab')
  previous.className=lab.className;previous.dataset.deskView=lab.dataset.deskView
  const heading=previous.querySelector('.desk-heading');if(heading)heading.replaceWith(lab.querySelector('.desk-heading'))
  previous.querySelector('aside').replaceWith(lab.querySelector('aside'))
  const panel=$('.work'),terminal=$('.console')
  while(panel.firstElementChild!==terminal)panel.firstElementChild.remove()
  const freshPanel=lab.querySelector('.work')
  while(!freshPanel.firstElementChild.matches('.console'))panel.insertBefore(freshPanel.firstElementChild,terminal)
  terminal.querySelector('.bar').replaceWith(freshPanel.querySelector('.bar'))
  terminal.querySelector('pre').style.cssText=freshPanel.querySelector('pre').style.cssText
 }else root.innerHTML=localizeMarkup(markup)
 if(openedTools&&$('.onboarding-tools'))$('.onboarding-tools').open=true
 if(openedMarkers&&$('.conflict-markers'))$('.conflict-markers').open=true
 if(openedExam&&$('.exam-tools'))$('.exam-tools').open=true
 if(openedTeam&&$('.team-extra'))$('.team-extra').open=true
 if(graphWasOpen&&$('.graph-map')&&previous?.dataset.lesson===String(page))$('.graph-map').open=true
 if(samePage&&terminalExampleOpen&&$('[data-terminal-example]'))$('[data-terminal-example]').open=true
 if(paperDesk())for(const id of ['files','history','terminal']){const el=$('#desk-panel-'+id);if(el){el.setAttribute('role','tabpanel');el.setAttribute('aria-labelledby','desk-tab-'+id);el.tabIndex=0}}
 bindGraph()
 const nextHead=$('.gitHead')
 if(oldPosition?.width&&nextHead?.animate&&animate){
  const to=nextHead.getBoundingClientRect(),dx=oldPosition.left-to.left,dy=oldPosition.top-to.top
  if(to.width&&(dx||dy)&&Math.abs(dx)<260&&Math.abs(dy)<260)playUiMotion(nextHead,[{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],210)
 }
 if($('#output')){
  $('#output').textContent=log.filter(Boolean).join('\n')||localizeValue(page===24||page===25?'Команд пока не было.':'Здесь появится результат команды.')
  $('#output').dataset.count=log.length;$('#output').scrollTop=lock?pos:$('#output').scrollHeight
  $('#cmd').value=cmd
 }
 const focusFile=$('.explorer-file[aria-pressed=true]')?.getAttribute('title')||''
 const won=Boolean(page&&done)
 if(animate&&oldPage!==null){
  if(!samePage)playUiMotion(page?$('.brief'):$('.upstream-hero'),[{opacity:.64,transform:'translateY(5px)'},{opacity:1,transform:'none'}],175)
  else if(won&&!wasWon){
   const result=$('.won')
   playUiMotion(result,[{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'none'}],180)
   celebrateFinish(result)
  }
  else if(focusFile&&oldFile!==focusFile)playUiMotion($('.explorer-preview')||$('.branch-editor'),[{opacity:.68},{opacity:1}],145)
 }
 const nextStep=$('.mission-next-text p')
 if(samePage&&previousStep&&nextStep&&previousStep!==nextStep.textContent)playUiMotion(nextStep.closest('.mission-next'),[{opacity:.62,transform:'translateY(3px)'},{opacity:1,transform:'none'}],210)
 dispatchMotion(beforeMotion)
 motionView=page;motionFile=focusFile;motionDone=won
 if(focus)$(focus)?.focus({preventScroll:true})
 else if(won&&!wasWon&&samePage)$('.won-actions .main')?.focus({preventScroll:true})
 else if(page&&!samePage)$('.lesson-head h1')?.focus({preventScroll:true})
}
