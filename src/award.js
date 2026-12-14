/* Local symbolic certificate. The name is never stored, exported with progress, or sent anywhere. */
const courseVersion=1
const mandatoryLessons=[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]
const awardEligible=data=>mandatoryLessons.every(n=>data.done[n-1]===true)
const validFinish=x=>x?.version===courseVersion&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&
 Number.isFinite(Date.parse(x.date))&&new Date(x.date).toISOString().slice(0,10)===x.date
const routeAwardVersion=2
const routeRequired=()=>upstreamOrder.slice(0,-1).flatMap((_,i)=>routeLessonsFor(i))
const routeAwardEligible=data=>{const required=routeRequired();return required.length===41&&required.every(n=>data.done[n-1]===true)}
const validRouteFinish=x=>x?.version===routeAwardVersion&&validFinish({...x,version:courseVersion})
let awardName='',awardTrack='legacy'
const awardActive=data=>awardTrack==='route'?routeAwardEligible(data):awardEligible(data)
function noteFinish(){
 const t=new Date()
 const date=[t.getFullYear(),t.getMonth()+1,t.getDate()].map((n,i)=>String(n).padStart(i?2:4,'0')).join('-')
 if(awardEligible(s)&&!validFinish(s.finish))s.finish={date,version:courseVersion}
 if(routeAwardEligible(s)&&!validRouteFinish(s.routeFinish))s.routeFinish={date,version:routeAwardVersion}
}
function nameCertificate(track=awardTrack){
 if(track!=='route'&&track!=='legacy')return
 awardTrack=track
 if(!awardActive(s))return
 noteFinish()
 pop('Сертификат курса','<p>Имя нужно только для этого сертификата. Оно не попадёт в прогресс и не отправится в сеть.</p>'
  +'<form id="award-entry" onsubmit="event.preventDefault();previewAward()"><label>Имя на сертификате'
  +'<input aria-describedby="award-error" id="award-name" autocomplete="off" maxlength="160" value="'+esc(awardName)+'" required></label>'
  +'<p role="status" id="award-error"></p><button class="main" type="submit">Предпросмотр</button></form>')
 $('#award-name').focus()
}
function previewAward(){
 if(!awardActive(s))return
 const value=$('#award-name').value.trim().normalize('NFC')
 if(!value||[...value].length>70||!/^\p{L}[\p{L}\p{M}\p{Zs}\u200C\u200D.·'’\-\u2010\u2011]*$/u.test(value)){
  $('#award-error').textContent='Укажи имя длиной до 70 символов. Можно использовать буквы, пробелы, дефисы и апострофы.'
  return
 }
 awardName=value;save()
 const date=new Intl.DateTimeFormat(uiLanguage,{dateStyle:'long',timeZone:'UTC'}).format(new Date((awardTrack==='route'?s.routeFinish:s.finish).date+'T12:00:00Z'))
 pop('Сертификат курса','<div class="award-toolbar">'+B('Изменить имя','nameCertificate()','soft')+
  B('Печать / PDF','printAward()','soft')+B('Скачать PNG','downloadAward()','main','data-award-download')
  +'</div><div class="award-picture"></div><p id="award-status" role="status">Для PDF выбери «Сохранить как PDF» в окне печати.</p>')
 const paper=$('#certificate-design').content.firstElementChild.cloneNode(true)
 for(const node of paper.querySelectorAll('text:not(:has(tspan)),#award-heading'))node.textContent=localizeValue(node.textContent)
 paper.setAttribute('lang',uiLanguage)
 paper.querySelector('#award-person').textContent=awardName
 paper.querySelector('#award-date').textContent=date
 paper.querySelector('#award-desc').textContent=formatUi('{name}. Все обязательные уроки «Практики Git» пройдены. {date}. Символический сертификат.',{name:awardName,date})
 $('.award-picture').append(paper)
 const name=paper.querySelector('#award-person')
 const initial=Number(name.getAttribute('font-size')),width=name.getComputedTextLength()
 if(width>970)name.setAttribute('font-size',String(Math.floor(970/width*initial)))
}
function printAward(){
 if(!awardActive(s)||!$('#award-paper'))return
 const rules=document.createElement('style');rules.textContent='@page{size:A4 landscape;margin:0}';document.head.append(rules)
 window.addEventListener('afterprint',()=>rules.remove(),{once:true})
 window.print()
}
async function downloadAward(){
 const paper=$('#award-paper'),button=$('[data-award-download]')
 if(!awardActive(s)||!paper||button.disabled)return
 const svg=new XMLSerializer().serializeToString(paper)
 const source=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
 button.disabled=true
 let canvas
 try{
  const img=new Image();img.src=source;await img.decode()
  canvas=document.createElement('canvas');canvas.width=2970;canvas.height=2100
  canvas.getContext('2d').drawImage(img,0,0,2970,2100)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  if(!blob)throw new Error('PNG')
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='versions-certificate.png';document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),2000)
 }catch{
  const target=$('#award-status');if(target)target.textContent=localizeValue('Не удалось создать PNG. Сохрани PDF через окно печати.')
 }finally{URL.revokeObjectURL(source);if(canvas){canvas.width=1;canvas.height=1}button.disabled=false}
}
