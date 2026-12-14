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
 return '<div class="error-next"><small role="alert" class="warn">'+esc(note)+studioRecovery()+'</small>'+
 (!done&&coachState()?B('Подсказка к ошибке','showErrorHint()','soft','data-error-hint'):'')+'</div>'
}
const paperFlight='<svg class="desk-flight" viewBox="0 0 310 114" aria-hidden="true"><path class="flight-trail" d="M3 107c45-46 88-26 128-20 34 5 54-19 39-30-14-10-28 3-21 17 10 20 52 17 89-11"/><path class="flight-wing" d="m222 38 86-35-43 65-19-20-10 11 2-17z"/><path class="flight-fold" d="m238 42 70-39-62 45m0 0-10 11"/></svg>'
