const welcomeKey='versions-welcome-1'
let welcomeSeen=false
try{welcomeSeen=localStorage.getItem(welcomeKey)==='1'}catch{}
const welcomeCards=[
 ['help','Сначала прочитай задачу','Под названием урока написано, что должно получиться. Если застрял, нажми на лампочку рядом с целью.'],
 ['stack','Файл, подготовка и история','Рабочий файл — то, что ты редактируешь. Индекс — список правок для следующего сохранения. Коммит — уже сохраненная версия. На экране можно сверить, что осталось только в файле.'],
 ['hist','Граф показывает историю','Точка — сохраненная версия. Линия ведет к предыдущей. Название ветки, например main, показывает, на какой версии эта ветка сейчас. HEAD показывает, откуда ты работаешь. Нажатие на точку ничего не меняет.'],
 ['file','Как посмотреть сохраненную версию','Под графом видно, какую версию ты выбрал. Хеш — вычисленный Git идентификатор; на экране только его начало. «Файлы этой версии» открывают полный снимок, а сравнение показывает отличия от текущей или предыдущей версии. Кнопки «−» и «+» меняют масштаб графа.'],
 ['term','Играй кнопками или командами','Действуй кнопками. Если хочешь попробовать команды Git, раскрой терминал под заданием. Пройденные уроки можно повторить с карты.']
]
function welcomePrompt(){
 if(welcomeSeen||s.done.some(Boolean)||Object.values(s.attempts).some(steps=>steps.length))return ''
 return '<div class="welcome-entry">'+B(ic('help')+'<span>Как здесь играть?</span>','showWelcome(0)','welcome-launch','data-welcome-open')+
  B('Пропустить','dismissWelcome()','welcome-skip','data-welcome-dismiss')+'</div>'
}
function showWelcome(step,focus='all'){
 const [icon,title,copy]=welcomeCards[step]
 const n=step+1
 const graphOnly=focus==='graph'
 const last=graphOnly?4:welcomeCards.length
 const progress='<p class="welcome-count">'+esc(formatUi('Шаг {current} из {total}',{current:graphOnly?n-2:n,total:graphOnly?2:last}))+'</p>'
 const body='<div class="welcome-story">'+progress+'<span class="welcome-icon">'+ic(icon)+'</span><h3 tabindex="-1">'+esc(title)+'</h3><p>'+esc(copy)+'</p></div>'
 const next=n===last?B(graphOnly?'К заданию':'К курсу',graphOnly?'dlg.close()':'dismissWelcome()','main','data-tour-done'):''
 const nav='<div class="welcome-actions">'+((graphOnly?step>2:step>0)?B('Назад','showWelcome('+(step-1)+','+JSON.stringify(focus)+')','soft','data-tour-back'):B('Пропустить',graphOnly?'dlg.close()':'dismissWelcome()','soft','data-tour-skip'))+
  (next||B('Дальше','showWelcome('+n+','+JSON.stringify(focus)+')','main','data-tour-next'))+'</div>'
 pop(graphOnly?'Как читать граф':'Знакомство с игрой',body+nav,'welcome')
 dlg.querySelector('h3')?.focus({preventScroll:true})
}
function dismissWelcome(){
 welcomeSeen=true
 try{localStorage.setItem(welcomeKey,'1')}catch{}
 if(dlg.open)dlg.close()
 paint(page?null:'.launch button:first-child')
}
