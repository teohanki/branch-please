/* One working surface at a time; tabs are a view, never a Git operation. */
let deskView='files'
const paperDesk=()=>page>=22||page===12||workshopIds.includes(page)
const historyFirst=new Set([8,23,32,33,34,35,36,37,48,50,53,59,60,61,62])
function defaultDesk(n){
 return mode==='cli'||n===27?'terminal':historyFirst.has(n)?'history':'files'
}
function selectDesk(view,focus='tab'){
 if(!paperDesk()||!['files','history','terminal'].includes(view))return
 deskView=view
 if(view==='terminal')fold=false
 const selector=focus==='command'?'#cmd':focus==='graph'?'.gitScene':'#desk-tab-'+view
 const desk=$('.paper-desk')
 if(!desk)return
 desk.dataset.deskView=view
 for(const tab of desk.querySelectorAll('.desk-tab')){
  const active=tab.dataset.desk===view
  tab.setAttribute('aria-selected',active);tab.tabIndex=active?0:-1
 }
 if(view==='terminal')$('.console')?.classList.remove('closed')
 if(view==='history')bindGraph()
 playUiMotion($('#desk-panel-'+view),[{opacity:.64,transform:'translateY(3px)'},{opacity:1,transform:'none'}],145)
 $(selector)?.focus({preventScroll:true})
 if(focus==='command'||focus==='graph')$(selector)?.scrollIntoView({block:'nearest'})
}
function deskTabKey(event){
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return
 event.preventDefault()
 const items=[...event.currentTarget.querySelectorAll('[role=tab]')]
 const i=items.indexOf(event.target)
 const j=event.key==='Home'?0:event.key==='End'?items.length-1:(i+(event.key==='ArrowRight'?1:-1)+items.length)%items.length
 selectDesk(items[j].dataset.desk)
}
function deskTabs(){
 const tabs=[['files','Файлы',folderGlyph],['history','История',ic('hist')],['terminal','Терминал',ic('term')]]
 return '<nav class="desk-tabs" role="tablist" aria-label="Инструменты урока" onkeydown="deskTabKey(event)">'+tabs.map(([id,label,icon])=>
  B(icon+'<span>'+label+'</span>',"selectDesk('"+id+"')",'desk-tab','role="tab" id="desk-tab-'+id+'" data-desk="'+id+'" aria-controls="desk-panel-'+id+'" aria-selected="'+(deskView===id)+'" tabindex="'+(deskView===id?0:-1)+'"')).join('')+'</nav>'
}
function deskError(){
 if(!note)return ''
 return '<div class="error-next"><small role="alert" class="warn">'+esc(note)+'</small>'+
 (!done&&coachState()?B('Подсказка к ошибке','showErrorHint()','soft','data-error-hint'):'')+'</div>'
}
function deskStart(){
 if(done||page===24||page===25||page===12)return ''
 const text=page===27?'Набери команду в нижней строке терминала. Enter запускает её.':
  page===39?(routeMergeLab.pending?(routeMergeLab.pending.staged?'Правка в индексе. Нажми «Завершить слияние», чтобы записать обе истории в одном коммите.':routeMergeLab.pending.edited&&routeMergeLab.draft===null?'Исправление записано в файл. Нажми «Подготовить правку», чтобы Git взял эту версию для коммита.':'В «Файлах» видны оба варианта. Прочитай их и поправь строку в редакторе.'):Object.values(routeMergeLab.tips).includes(headOid)?'Первая версия уже в main. Объедини её со второй: Git покажет, где они пересеклись.':'Во «Файлах» начни с любой ветки: pancakes (оладьи) или muesli (мюсли).'):
  page===26?'Нажми «Включить Git». Содержимое файла не изменится.':
  historyFirst.has(page)?'В «Истории» выбери точку: под графом появятся изменения этого коммита. Осмотр не переключает ветку.':
  page===28?(introLab.first?'Теперь измени содержимое стакана и сохрани новый снимок отдельно от первого.':'Сделай первый снимок во «Файлах». Затем в «Истории» появится точка: это сохранённая версия.'):
  page===29?'Сначала получи версию преподавателя. Так твоя новая строка не затрёт чужую.':
  page===38?'В «Файлах» выбери ветку с недостающими изменениями. Слияние изменяет ту ветку, на которой ты сейчас.':
  page===45||page===46?'Сравни локальную и общую ветки. Получить изменения и включить их в свою ветку — два разных шага.':
  page>=54&&page<=58?'Сначала посмотри, что сейчас лежит в рабочем файле. Stash — временное место для незавершённых правок, не коммит.':
  page>=40&&page<=44?'Начни с файла и его индекса. Индекс показывает, что попадёт в следующий коммит.':
  'Начни в «Файлах». «История» показывает сохранённые версии, а «Терминал» позволяет вводить команды.'
 return '<div class="desk-start"><h2>С чего начать</h2><p>'+esc(text)+'</p></div>'
}
const paperFlight='<svg class="desk-flight" viewBox="0 0 310 114" aria-hidden="true"><path class="flight-trail" d="M3 107c45-46 88-26 128-20 34 5 54-19 39-30-14-10-28 3-21 17 10 20 52 17 89-11"/><path class="flight-wing" d="m222 38 86-35-43 65-19-20-10 11 2-17z"/><path class="flight-fold" d="m238 42 70-39-62 45m0 0-10 11"/></svg>'
