/* A self-check, not an extra certificate gate. The simulated origin never leaves the browser. */
const rehearsalRows=[
 ['branch','Своя правка','В общей истории есть отдельный коммит с маршрутом из рабочей ветки.'],
 ['peer','Правка коллеги','В выпуск включён файл с описанием доступного входа.'],
 ['route','Итоговый маршрут','Последний снимок указывает на южный вход.'],
 ['draft','Черновик','Смета осталась локальной. Её нет ни в одном коммите выпуска.']
]
let rehearsalFile='route.txt'
function showErrorHint(){
 if(!coachState())return
 if(hintPage!==page||hintCount===0)advanceHint()
 const panel=$('.night-coach')
 if(!panel)return
 panel.scrollIntoView({block:'nearest',behavior:uiMotion()?'smooth':'auto'})
 ;(panel.querySelector('[data-smart-hint]')||panel.querySelector('.night-hide'))?.focus({preventScroll:true})
}
function rehearsalCard(){
 const doneAlready=Boolean(s.done[11]),inProgress=Boolean(s.attempts[12]?.length)
 return '<section class="rehearsal-card" aria-labelledby="rehearsal-title"><div class="rehearsal-graphic" aria-hidden="true"><svg viewBox="0 0 170 91" fill="none"><path d="M12 63h145M47 63c20 0 30-42 51-42h22c13 0 21 42 37 42" stroke="currentColor" stroke-width="2.1"/><circle cx="24" cy="63" r="6"/><circle cx="47" cy="63" r="6"/><circle cx="121" cy="21" r="6"/><circle cx="157" cy="63" r="8"/><path d="M151 62l4 4 7-8" stroke="currentColor" stroke-width="2" fill="none"/></svg></div>'+
 '<div class="rehearsal-copy"><span class="rehearsal-eyebrow">'+(doneAlready?'Самопроверка пройдена':'Вне зачёта')+'</span><h2 id="rehearsal-title">Проверить себя на проекте</h2><p>Две нужные правки и один черновик. Подготовь выпуск для команды так, чтобы черновик не попал в историю. Действуй в удобном порядке. В интернет ничего не уйдёт.</p></div>'+
 B(doneAlready?'Открыть результат':inProgress?'Продолжить проект':'Открыть проект','go(12)','rehearsal-open','data-open-rehearsal')+'</section>'
}
async function rehearsalCopies(){
 exam.copies={}
 for(const name of Object.values(examFiles)){
  try{exam.copies[name]=await read(name)}catch(e){if(e.code!=='ENOENT')throw e}
 }
 if(!Object.hasOwn(exam.copies,rehearsalFile))rehearsalFile=examFiles.route
}
function showRehearsalFile(name){
 if(page!==12||busy||!Object.hasOwn(exam.copies,name))return
 rehearsalFile=name;paint('[data-rehearsal-file][aria-pressed=true]')
}
function rehearsalFiles(){
 const files=Object.keys(exam.copies)
 return '<div class="explorer-grid rehearsal-files" role="group" aria-label="Учебные файлы">'+files.map(f=>fileTile(f,'showRehearsalFile('+JSON.stringify(f)+')',rehearsalFile===f,'data-rehearsal-file')).join('')+'</div>'+
 (exam.copies[rehearsalFile]!==undefined?filePreview(rehearsalFile,exam.copies[rehearsalFile]):'')
}
async function rehearsalCheck(){
 if(page!==12||busy||done)return
 busy=true
 try{
  exam.proof=await checkExam()
  exam.checkCanPush=exam.fetched&&!staged().length&&await teamRemoteTip()===refs.get('origin/main')
  exam.checked=true
 }catch(e){note=localizeValue(e.message)}
 finally{busy=false;paint('[data-rehearsal-check]')}
}
function rehearsalChecklist(){
 const proof=exam.checked||done?exam.proof:null
 const good=proof&&Object.values(proof).every(Boolean)&&(exam.checkCanPush||done)
 return '<section class="rehearsal-check" aria-label="Условия выпуска"><div class="rehearsal-check-heading"><h3>Условия выпуска</h3>'+
 (!done?B('Проверить состояние','rehearsalCheck()','soft','data-rehearsal-check'):'')+'</div>'+
 '<ul>'+rehearsalRows.map(([k,label,meaning])=>'<li data-check="'+k+'"><span class="rehearsal-status" data-status="'+(proof?(proof[k]?'ok':'pending'):'idle')+'">'+(proof?(proof[k]?'Готово':'Пока нет'):'Не проверено')+'</span><span><strong>'+label+'</strong><small>'+meaning+'</small></span></li>').join('')+'</ul>'+
 (proof?'<p role="status">'+(done?'Выпуск отправлен в учебный origin.':good?'Все условия выполнены. Можно отправить main.':Object.values(proof).every(Boolean)?'Содержимое готово. Перед отправкой проверь индекс и актуальность origin/main.':'Проверка ничего не меняет. Исправь пункты с отметкой «Пока нет».')+'</p>':'')+'</section>'
}
