/* A tiny interactive exhibit and the real commit event are kept separate. */
function signalTrailer(){
 pop('Что сохраняет Git?',
  '<section class="signal-trailer" data-stage="0"><div class="signal-trailer-track" aria-hidden="true"><div class="signal-trailer-paper"><i></i><i></i><i></i></div><div class="signal-trailer-wire"></div><div class="signal-trailer-node"><i></i></div></div>'+
  '<div class="signal-trailer-text" aria-live="polite"><strong>Один рабочий файл</strong><p>Ты меняешь файл. Пока ни одной версии в истории нет.</p></div>'+
  '<div class="signal-trailer-actions">'+B('Сохранить версию','stampTrailer()','main','data-trailer-stamp')+B('К первому уроку','startFromTrailer()','soft','data-trailer-start')+'</div></section>','signal-show')
 $('.signal-trailer [data-trailer-stamp]')?.focus()
}
function startFromTrailer(){
 if(busy)return
 dlg.close()
 go(24)
}
function stampTrailer(){
 const el=$('.signal-trailer')
 if(!el)return
 for(const a of document.getAnimations())if(a.id==='versions-ui'&&el.contains(a.effect?.target))a.cancel()
 const saved=el.dataset.stage==='1'
 el.dataset.stage=saved?'0':'1'
 const label=el.querySelector('.signal-trailer-text strong'),copy=el.querySelector('.signal-trailer-text p'),btn=el.querySelector('[data-trailer-stamp]')
 label.textContent=localizeValue(saved?'Один рабочий файл':'Точка в истории')
 copy.textContent=localizeValue(saved?'Ты меняешь файл. Пока ни одной версии в истории нет.':'Файл остался в папке. В истории появилась его сохранённая версия: даже если теперь изменить файл, к этому снимку можно вернуться.')
 btn.textContent=localizeValue(saved?'Сохранить версию':'Повторить демонстрацию')
 if(!saved)signalAnimations(el)
}
function signalAnimations(box){
 if(!box||!uiMotion())return
 const rail=box.querySelector('.signal-wire,.signal-trailer-wire')
 const point=box.querySelector('.signal-point,.signal-trailer-node')
 const paper=box.querySelector('.signal-paper,.signal-trailer-paper')
 playUiMotion(paper,[{opacity:.5,transform:'translateX(-8px) scale(.93)'},{opacity:1,transform:'translateX(0) scale(1)'}],430)
 playUiMotion(rail,[{opacity:.4,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}],550)
 if(point){
  const a=point.animate([{opacity:.25,transform:'scale(.42)',boxShadow:'0 0 0 0 #ffaf7f44'},{opacity:1,transform:'scale(1.13)',boxShadow:'0 0 0 13px #ffaf7f19',offset:.65},{opacity:1,transform:'scale(1)',boxShadow:'0 0 0 23px #ffaf7f00'}],{duration:680,delay:125,easing:'cubic-bezier(.16,.7,.25,1)',fill:'backwards'})
  a.id='versions-ui'
 }
}
function commitSignal(){
 const stored=introLab.first
 return '<section class="signal-shot" data-captured="'+Boolean(stored)+'" aria-label="Первый коммит">'+
 '<div class="signal-caption"><strong>'+(stored?'Первый снимок сохранён':'Сохрани первый снимок')+'</strong><span>'+(stored?'История хранит версию, даже когда рабочий файл изменится.':'Снимок — это версия, к которой можно вернуться.')+'</span></div>'+
 '<div class="signal-route" aria-hidden="true"><span class="signal-paper"><i></i><i></i><i></i></span><i class="signal-wire"></i><span class="signal-point"><i></i></span></div>'+
 '<div class="signal-labels"><span>Рабочий файл</span><span>'+(stored?'<code>'+esc(short(stored))+'</code>':'История пока пуста')+'</span></div></section>'
}
