// Lay out the first-parent history of main first. A branch occupies the next
// available horizontal track, stopping as soon as it meets an existing line.
function graphLayout(entries,branches,head){
 const points=new Map(entries.map(n=>[n.oid,{n,depth:0,labels:[]}]))
 function depth(point){
  if(!point.depth){
   const parents=point.n.commit.parent.map(id=>points.get(id)).filter(Boolean)
   point.depth=1+Math.max(0,...parents.map(depth))
  }
  return point.depth
 }
 const heights=[],tracks=[]
 const tips=[branches.get('main'),...branches.values(),head,...points.keys()]
 for(const id of tips){
  let p=points.get(id)
  if(!p||p.lane!==undefined)continue
  const chain=[]
  depth(p)
  while(p&&p.lane===undefined){
   chain.push(p)
   p=points.get(p.n.commit.parent[0])
  }
  // Non-overlapping side branches can share a track on narrow screens.
  const start=chain.at(-1).depth,end=chain[0].depth
  let lane=tracks.findIndex((ranges,i)=>i>0&&ranges.every(([a,b])=>end+1<a||start>b+1))
  if(lane<0){
   lane=tracks.push([])-1
   heights.push(0)
  }
  tracks[lane].push([start,end])
  for(const point of chain)point.lane=lane
 }
 for(const [name,id] of branches)points.get(id)?.labels.push(name)
 if(page===20&&typeof labExtra!=='undefined'&&labExtra.tag)points.get(labExtra.tag)?.labels.push('tag:v1.0')
 if(page>=59&&page<=62)for(const [name,id] of routeTagLab.tags)points.get(id)?.labels.push('tag:'+name)
 if(page>=63&&page<66)for(const [name,id] of routeFreeLab.tags)points.get(id)?.labels.push('tag:'+name)
 if(!current)points.get(head)?.labels.unshift('')
 const columns=Math.max(...Array.from(points.values(),p=>p.depth))
 for(const p of points.values()){
  p.x=(p.depth-.5)*100/columns
  heights[p.lane]=Math.max(heights[p.lane],p.labels.length*40)
 }
 let height=8
 const centers=heights.map(h=>{height+=h+24;const center=height;height+=43;return center})
 for(const p of points.values())p.y=centers[p.lane]
 return {points,height,columns}
}

function commitDiffCard(text){
 const chunks=[]
 for(const line of text.split('\n')){
  if(!line)continue
  if(line.startsWith('− ')||line.startsWith('- ')||line.startsWith('+ ')){
   const ch=chunks.at(-1)
   if(ch)ch.lines.push([line.startsWith('+'),line.slice(2)])
  }else if(line.startsWith('  ')){
   if(chunks.length)chunks.at(-1).lines.push([null,line.slice(2)])
  }else if(line==='Создан пустой файл'&&chunks.length)chunks.at(-1).status=line
  else chunks.push({label:line,lines:[]})
 }
 if(!chunks.length)return ''
 const original=(rows)=>rows.map(([added,line])=>'<div class="commit-diff-row '+(added===null?'unchanged':added?'after':'before')+'"><span>'+
   (added===null?'Без изменений':added?'Стало':'Было')+'</span><code>'+esc(line)+'</code></div>').join('')
 const fileLines=rows=>rows.map(([,line])=>'<li><code>'+esc(line)+'</code></li>').join('')
 return '<div class="commit-changes">'+chunks.map(c=>{
  const addedOnly=c.lines.length>3&&c.lines.every(([added])=>added===true)
  const long=c.lines.length>6
  const lines=addedOnly?
   '<p class="diff-compact-label">'+esc(formatUi('Добавлено строк: {count}',{count:c.lines.length}))+'</p><ol class="diff-preview-lines">'+fileLines(c.lines.slice(0,3))+'</ol>'+
   '<details class="diff-extra"><summary>Показать остальные строки</summary><ol class="diff-preview-lines" start="4">'+fileLines(c.lines.slice(3))+'</ol></details>':
   original(c.lines.slice(0,6))+(long?'<details class="diff-extra"><summary>Показать остальные строки</summary>'+original(c.lines.slice(6))+'</details>':'')
  return '<div class="commit-file"><code>'+esc(c.label)+'</code>'+(c.status?'<p class="diff-compact-label">'+esc(localizeValue(c.status))+'</p>':'')+lines+'</div>'
 }).join('')+'</div>'
}
let historyExpanded=false
const graphCamera={scale:1,x:0,y:0,repo:null}
function diagram(){
 if(!nodes.length)return '<section class="graph graph-empty" id="desk-panel-history"><span class="graph-empty-mark">'+ic('hist')+'</span><h2 tabindex="-1">История пока пуста</h2><p>'+(current?'Здесь появятся снимки, когда ты сохранишь первый коммит.':page===24||page===25||page===30||page===31?'Пока это обычная папка. В следующих уроках добавим ей историю.':'После первого коммита здесь появится история проекта.')+'</p></section>'
 const head=headOid
 const {points,height,columns}=graphLayout(nodes,refs,head)
 const color=lane=>['var(--pine)','var(--side)','var(--violet)'][lane%3]
 let lines='',buttons=''
 for(const p of points.values()){
  const {n,x,y,lane,labels}=p
  n.commit.parent.forEach((id,i)=>{
   const q=points.get(id)
   if(!q)return
   const middle=(x+q.x)/2
   lines+=`<path data-edge-child="${n.oid}" d="M${q.x} ${q.y} C${middle} ${q.y} ${middle} ${y} ${x} ${y}" stroke="${color(i?q.lane:lane)}" stroke-width="3" vector-effect="non-scaling-stroke" ${i?'stroke-dasharray="5 4"':''}/>`
  })
  const active=n.oid===selected,here=n.oid===head,merge=n.commit.parent.length>1
  if(here)labels.sort((a,b)=>Number(a===(current||''))-Number(b===(current||'')))
  const tags=labels.map(name=>{
   const live=here&&(!name||name===current)
   if(name.startsWith('tag:'))return '<span class="gitRef gitTag" title="Метка выпуска">'+esc(name.slice(4))+'</span>'
   if(page===4&&mode==='play'&&!live&&/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(name)){
    return B('↪ '+name,"send('git switch "+name+"')",'gitSwitch','aria-label="Перейти в '+name+'" title="git switch '+name+'"')
   }
   return `<span title="${esc(name||'HEAD вне ветки')}" class="gitRef ${live?'gitHead':name.startsWith('origin/')?'gitRemote':''}">${live?'<b>HEAD ↓</b>':''}<span>${esc(name||'вне ветки')}</span></span>`
  }).join('')
  const hash=short(n.oid)
  const title=esc(displayMessage(n))+' · '+esc(localizeValue('Хеш'))+' '+hash+(merge?' · Слияние':'')+(here?' · HEAD':'')+' '+esc(labels.join(', '))
  const dot=`<svg viewBox="-20 -20 40 40" aria-hidden="true">
   ${active?'<circle r="18" fill="var(--green)" stroke-width="1.5"/>':''}
   <circle r="12" fill="var(--surface)" stroke-width="3"/>
   ${merge?'<path d="M-5 0H5M0 -5V5" stroke-width="3"/>':`<circle r="${here?7:4}" fill="currentColor" stroke="none"/>`}
  </svg>`
  buttons+=`<div class="gitPoint" data-oid="${n.oid}" ${page===5&&labels.includes('main')?'data-merge-main ondragover="if(event.dataTransfer.types.includes(\'application/x-merge\'))event.preventDefault()" ondrop="mergeDrop(event)"':''} style="left:${x}%;top:${y}px;--lane:${color(lane)}">
   ${B(dot+'<span class="git-node-label">'+esc(displayMessage(n))+'</span> <code>'+hash+'</code>',"choose('"+n.oid+"')",'gitNode','id="g'+hash+'" aria-pressed="'+active+'" title="'+title+'" aria-description="'+(here?'Текущая версия, HEAD':'Сохраненная версия')+'"')}${tags?'<div class="gitTags">'+tags+'</div>':''}</div>`
 }
 const zoom=(label,sign,op)=>B(sign,'zoomGraph('+op+')','','title="'+label+'" aria-label="'+sign+' '+label+'"')
 const compare=B(comparing?'Сравнить с предыдущей':'Сравнить с текущей','if(!busy){comparing=!comparing;choose(selected)}','compare')
 const chosen=points.get(selected)?.n,working=points.get(head)?.n
 const context=paperDesk()&&working?'<div class="history-context"><div><span>Текущая версия (HEAD)</span><strong>'+esc(displayMessage(working))+'</strong>'+
  (current?'<code>'+esc(current)+'</code>':'')+'</div><div><span>Версия на просмотре</span><strong>'+esc(chosen?displayMessage(chosen):displayMessage(working))+'</strong></div>'+
  (selected!==head?'<p>Просмотр другой точки не меняет файлы и не переключает ветку.</p>'+B('К текущей версии','focusCurrentSnapshot()','history-current','data-history-current'):'')+'</div>':''
 return `<section class="graph" id="desk-panel-history">
 <div class="row"><h2 tabindex="-1">${ic('hist')} Граф коммитов</h2>${B(ic('help')+'<span>Как читать</span>',"showWelcome(2,'graph')",'graph-learn','data-graph-guide')}</div><p class="graph-explainer">Выбери точку, чтобы увидеть изменения. HEAD отмечает текущую версию.</p>
 ${page===4&&mode==='play'&&!done&&!refs.has('draft')?'<div class="onGraph">'+branchControl()+'</div>':''}
 ${context}
 <div class="gitScene" role="region" aria-label="Граф коммитов" tabindex="0" style="--graph-height:${Math.min(page>=32?430:350,Math.max(176,height+(page>=32?42:12)))}px">
  <div class="gitPlane"><div class="gitCanvas" style="min-width:${columns*68}px;height:${height}px;--columns:${columns}">
   <svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${buttons}
  </div></div>
 </div>
 <div class="gitBar"><span>${nodes.some(n=>n.commit.parent.length>1)?'＋ Слияние':'Масштаб'}</span>
 ${zoom('Уменьшить','−',-1)}${zoom('Исходный масштаб','100%',0)}${zoom('Увеличить','+',1)}</div>
 <div class="graph-legend"><span><i></i>Коммит</span><span><i class="here"></i>HEAD: версия, от которой ты работаешь</span></div>
 <div class="commit-card" aria-live="polite"><div class="commit-card-top"><div><small>${comparing?'Сравнение с текущей версией':'Ты смотришь эту версию'}</small><strong>${chosen?esc(displayMessage(chosen)):''}</strong></div><div class="graph-hash" title="Короткий хеш — начало идентификатора версии"><span>ID (хеш)</span><code>${short(selected)}</code></div></div>
 <details class="commit-inspector" ${historyExpanded||done?'open':''}><summary>${comparing?'Сравнение с текущей версией':chosen?.commit.parent.length?'Что изменилось в этой версии':'Что сохранили в первой версии'}</summary>
 ${commitDiffCard(preview)}
 <details class="raw-diff"><summary>Показать исходный вывод Git</summary><pre>${esc(preview)}</pre></details></details></div>
 <div class="explore">${compare}${B(ic('file')+' Файлы этой версии','openSnapshot()')}
 ${page===4&&done&&mode==='play'&&current&&refs.get('invite')!==headOid?B(ic('hist')+' Слить invite',"send('git merge invite')") :''}</div></section>`
}
async function focusCurrentSnapshot(){
 if(busy||!headOid||!nodes.some(n=>n.oid===headOid))return
 const target=headOid
 comparing=false
 await choose(target)
 const node=$('#g'+short(target))
 if(node){node.focus({preventScroll:true});node.scrollIntoView({block:'nearest',inline:'nearest'})}
}
function zoomGraph(step){
 const camera=graphCamera
 const scene=$('.gitScene')
 const old=camera.scale
 if(step!==null)camera.scale=step?Math.min(2,Math.max(.8,Math.round((old+step*.2)*10)/10)):1
 const canvas=$('.gitCanvas')
 canvas.style.zoom=camera.scale
 canvas.style.width=Math.max(100,100*camera.scale)+'%'
 const zoomReset=$('.gitBar button:nth-of-type(2)');if(zoomReset){
  const value=Math.round(camera.scale*100)+'%'
  zoomReset.textContent=value;zoomReset.setAttribute('aria-label',value+' '+localizeValue('Исходный масштаб'))
 }
 if(step===null)scene.scrollTo(camera.x,camera.y)
 else if(!step)scene.scrollTo(scene.querySelector('.gitCanvas').offsetLeft,scene.querySelector('.gitCanvas').offsetTop)
 else {
  const scale=camera.scale/old
  scene.scrollTo((scene.scrollLeft+scene.clientWidth/2)*scale-scene.clientWidth/2,
   (scene.scrollTop+scene.clientHeight/2)*scale-scene.clientHeight/2)
 }
}

function bindGraph(){
 const scene=$('.gitScene')
 if(!scene||!scene.clientWidth)return // Defer camera setup until History has a layout.
 const camera=graphCamera
 if(camera.repo!==repo){const canvas=scene.querySelector('.gitCanvas');Object.assign(camera,{repo,scale:1,x:canvas.offsetLeft,y:canvas.offsetTop,selected:null})}
 zoomGraph(null)
 if(camera.selected!==selected&&scene.clientWidth){
  const node=scene.querySelector('.gitNode[aria-pressed=true]')
  if(node){
   const rect=node.getBoundingClientRect(),box=scene.getBoundingClientRect()
   if(rect.left<box.left||rect.right>box.right)scene.scrollLeft+=rect.left-box.left+(rect.width-box.width)/2
   if(rect.top-38<box.top)scene.scrollTop+=rect.top-box.top-44
   else if(rect.bottom>box.bottom-5)scene.scrollTop+=rect.bottom-box.bottom+12
  }
  camera.selected=selected
 }
 scene.onscroll=()=>{
  if(scene.isConnected){camera.x=scene.scrollLeft;camera.y=scene.scrollTop}
 }
 // Keep native touch scrolling and browser pinch zoom. Mouse dragging must
 // not select a commit or switch branches on release.
 let drag=null,moved=false
 scene.onpointerdown=e=>{
  moved=false
  if(e.pointerType==='mouse'&&e.button===0)drag={x:e.clientX,y:e.clientY,left:scene.scrollLeft,top:scene.scrollTop}
 }
 scene.onpointermove=e=>{
  if(!drag||!(e.buttons&1))return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!moved&&Math.hypot(dx,dy)<5)return
  moved=true
  scene.setPointerCapture(e.pointerId)
  scene.scrollTo(drag.left-dx,drag.top-dy)
 }
 scene.onpointercancel=scene.onpointerup=()=>{drag=null}
 scene.onpointerleave=()=>{if(!moved)drag=null}
 scene.addEventListener('click',e=>{
  if(moved&&e.detail){e.preventDefault();e.stopPropagation()}
 },true)
}

async function openSnapshot(){
 if(busy)return
 const oid=selected
 const paths=await git.listFiles({...repo,ref:oid})
 const display=await Promise.all(paths.map(async path=>'<h3>'+esc(path)+'</h3><pre>'+esc(await blob(oid,path)||'Пустой файл')+'</pre>'))
 if(oid!==selected)return
 pop('Снимок · '+short(oid),'<div class="snapshot">'+display.join('')+'</div>')
}
