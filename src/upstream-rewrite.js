/*
 * Adapted from Oh My Git! changing-the-past/rebase and reorder.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/changing-the-past
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamRewrite=[47,48]
const upstreamRewriteMeta=[
 ['Утро без параллельных веток','Собери события из трех веток в одну цепочку без коммитов слияния. Сделай так, чтобы main указывала на итоговую историю.'],
 ['Оденься по порядку','Переставь четыре коммита с одеждой. Сначала белье, потом брюки, потом обувь. Рубашку можно надеть на любом этапе.']
]
let routeRewriteLab
const rwFood=['Багета нет.','Кофе нет.','Пончика нет.']
const rwClothes=['shoes','pants','underwear','shirt']
const rwLabels={shoes:'Надеть обувь',pants:'Надеть брюки',underwear:'Надеть белье',shirt:'Надеть рубашку'}
const rwText={shoes:['Без обуви.','Обувь надета.'],pants:['Без брюк.','Брюки надеты.'],underwear:['Без белья.','Белье надето.'],shirt:['Без рубашки.','Рубашка надета.']}
async function seedRouteRewrite(){
 const q=routeRewriteLab={base:null,anchors:[],tips:{},orders:null,originals:{},copy:'',info:'',nextOps:[],played:[]}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const snap=async(title,copy)=>{await write('you',copy);await stage('you');const oid=await commit(title);q.anchors.push(oid);return oid}
 if(page===47){
  q.base=await snap('Пустой стол',rwFood.join('\n\n')+'\n')
  for(const [i,name,buy,consume] of [[0,'baguette','Багет куплен.','Багет съеден.'],[1,'coffee','Кофе куплен.','Кофе выпит.'],[2,'donut','Пончик куплен.','Пончик съеден.']]){
   await git.branch({...repo,ref:name,object:q.base});await switchTo(name)
   const txt=line=>rwFood.map((x,k)=>k===i?line:x).join('\n\n')+'\n'
   await snap(buy,txt(buy));q.tips[name]=await snap(consume,txt(consume))
  }
  await brDetach(q.base)
 }else{
  const placed=new Set(),copy=()=>['Ты проснулся.',...rwClothes.map(n=>rwText[n][Number(placed.has(n))])].join('\n\n')+'\n'
  q.base=await snap('Начало',copy())
  for(const name of rwClothes){placed.add(name);q.originals[name]=await snap(rwLabels[name],copy())}
 }
 await snapshot()
 q.copy=await read('you')
 originalIds=new Set(nodes.map(n=>n.oid));selected=baseOid=headOid;problem='';lastResult=0;successfulOid=null
 done=false;actions={};log=[]
}
async function rwIDs(ref,stop){
 const list=[]
 let at=ref
 while(at!==stop&&at&&list.length<16){
  const c=(await git.readCommit({...repo,oid:at})).commit
  if(c.parent.length!==1)break
  list.unshift(at);at=c.parent[0]
 }
 if(at!==stop)fail('Учебный перенос работает только для линейной цепочки от общего начала.')
 return list
}
async function rwApply(target,chain){
 const name=current,old=headOid,work='versions-pick-preview'
 if(!name||dirty().length||staged().length)fail('Для переноса нужна чистая именованная ветка.')
 if(!chain.length)fail('Нет коммитов для переноса.')
 if(await brRef(work))fail('Не удалось подготовить безопасную учебную копию.')
 await git.writeRef({...repo,ref:'refs/heads/'+work,value:target})
 try{
  await switchTo(work)
  let parent=target
  for(const oid of chain){
   const author={name:'Student',email:'git@example.invalid',timestamp:clock+1,timezoneOffset:0}
   const newID=await git.cherryPick({...repo,oid,noUpdateBranch:true,abortOnConflict:true,committer:author})
   const c=(await git.readCommit({...repo,oid:newID})).commit
   if(c.parent.join()!==parent)fail('Перенесенный коммит получил неверного родителя.')
   clock++
   await git.writeRef({...repo,ref:'refs/heads/'+work,value:newID,force:true})
   await git.checkout({...repo,ref:work,force:true})
   parent=newID
  }
  if(await refOid(name)!==old)fail('Исходная ветка успела измениться.')
  await git.writeRef({...repo,ref:'refs/heads/'+name,value:parent,force:true})
  await git.checkout({...repo,ref:name,force:true})
  await git.deleteBranch({...repo,ref:work})
 }catch(e){
  await git.writeRef({...repo,ref:'refs/heads/'+name,value:old,force:true})
  await git.checkout({...repo,ref:name,force:true})
  if(await brRef(work))await git.deleteBranch({...repo,ref:work})
  fail('Перенос не выполнен. Исходная история сохранена.')
 }
}
async function rwWin(){
 const q=routeRewriteLab,main=await refOid('main'),copy=await blob(main,'you')
 const chain=await rwIDs(main,q.base)
 if(page===47)return chain.length===6&&['Багет съеден.','Кофе выпит.','Пончик съеден.'].every(x=>copy.split('\n').includes(x))
 if(chain.length!==4||!Object.values(rwText).every(x=>copy.split('\n').includes(x[1])))return false
 const titles=await Promise.all(chain.map(async id=>message(await git.readCommit({...repo,oid:id}))))
 if(new Set(titles).size!==4||!Object.values(rwLabels).every(x=>titles.includes(x)))return false
 return titles.indexOf(rwLabels.underwear)<titles.indexOf(rwLabels.pants)&&titles.indexOf(rwLabels.pants)<titles.indexOf(rwLabels.shoes)
}
async function routeRewriteOperation(x,source,replaying){
 const q=routeRewriteLab
 let changed=false,out=''
 const move=/^git (checkout|switch)( --detach)? ([a-z0-9~^-]+)$/.exec(x), reset=/^git reset --hard ([a-z0-9~^-]+)$/.exec(x)
 const rebase=/^git rebase( -i)? ([a-z0-9~^-]+)$/.exec(x),pick=/^git cherry-pick ([0-9a-f]{7,40})$/.exec(x)
 const apply=/^rewrite-order:([a-z,]+)$/.exec(x)
 if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Рабочее дерево чистое.':'')
 else if(x==='git branch')out=(current?'':'* (HEAD вне ветки)\n')+(await git.listBranches(repo)).map(n=>(n===current?'* ':'  ')+n).join('\n')
 else if(x==='git log --oneline'||x==='git log --oneline --all')out=(x.endsWith('--all')?nodes:await git.log(repo)).map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(x==='cat you')out=await read('you')
 else if(done)fail('Урок пройден. Можно начать новую попытку другим способом.')
 else if(move){
  const name=move[3],tip=await brResolve(name)
  if(!move[2]&&await brRef(name))await switchTo(name);else await brDetach(tip)
  changed=true;out='Текущая версия: '+short(tip)+'.'
 }else if(reset){
  if(current!=='main'||dirty().length||staged().length)fail('Переключись на чистую main. Только ее можно передвинуть этой операцией.')
  const tip=await brResolve(reset[1])
  if(page===48&&tip!==q.base)fail('Для второго способа начни собирать цепочку с первого снимка.')
  await brDetach(tip);await git.writeRef({...repo,ref:'refs/heads/main',value:tip,force:true});await switchTo('main')
  changed=true;out='Main теперь указывает на '+short(tip)+'. Исходные точки оставлены на графе.'
 }else if(rebase){
  const id=await brResolve(rebase[2])
  if(rebase[1]&&page===48){
   if(current!=='main'||id!==q.base)fail('Выбери начало истории и работай на main.')
   q.orders=[...rwClothes]
   out='Открыт список коммитов. Переставь строки и примени новый порядок.'
  }else if(!rebase[1]&&page===47){
   if(!current||current==='main'||id===q.base||id===headOid||!Object.hasOwn(q.tips,current)||headOid!==q.tips[current])fail('Выбери одну исходную ветку и конец другой истории. Main передвигается отдельно.')
   const chain=await rwIDs(headOid,q.base),destination=await rwIDs(id,q.base)
   if(chain.some(x=>destination.includes(x)))fail('Эти события уже входят в выбранную историю.')
   await rwApply(id,chain);changed=true
   out='Текущая ветка перенесена. Смотри новых родителей на графе.'
  }else fail('Эта версия переноса не входит в текущий урок.')
 }else if(apply&&page===48){
  const order=apply[1].split(',')
  if(current!=='main'||order.length!==4||new Set(order).size!==4||!order.every(n=>rwClothes.includes(n)))fail('В списке должны остаться четыре разных события.')
  await rwApply(q.base,order.map(n=>q.originals[n]))
  q.orders=null;changed=true
  out='История перестроена. Проверь порядок четырех действий.'
 }else if(pick&&page===48){
  const id=await brResolve(pick[1])
  if(current!=='main'||!Object.values(q.originals).includes(id))fail('Выбери исходный коммит с одеждой и останься на main.')
  const existing=await rwIDs(headOid,q.base)
  if(existing.length>=4)fail('Для второго способа перенеси main на начало, затем выбирай по одному исходному коммиту.')
  const title=message(await git.readCommit({...repo,oid:id}))
  for(const oid of existing)if(message(await git.readCommit({...repo,oid}))===title)fail('Это действие уже в текущей истории.')
  await rwApply(headOid,[id]);changed=true
  out='Одно событие перенесено в main.'
 }else fail('Команда не входит в текущее упражнение. Открой подсказку.')
 if(changed){
  await snapshot();q.copy=await read('you');selected=headOid;q.anchors.push(headOid)
  actions[source]=source
  done=await rwWin()
  q.info=done?'Порядок событий теперь виден в линейной истории main.':out
  if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+x+(out?'\n'+feedback(x,out):''))
}
function rwMove(i,offset){
 const list=routeRewriteLab.orders,next=i+offset
 if(!list||!Number.isInteger(i)||next<0||next>=list.length)return
 ;[list[i],list[next]]=[list[next],list[i]]
 paint('[data-rewrite-step="'+next+'"]')
}
function rwClose(){routeRewriteLab.orders=null;paint()}
function routeRewritePanel(){
 const q=routeRewriteLab, can=mode==='play'&&!done, id=short(selected),picked=nodes.find(x=>x.oid===selected)
 const action=(title,desc,command)=>indexAction(title,desc,command,'hist')
 const choices=can?'<div class="index-branch-list">'+(page===47?['main','baguette','coffee','donut']:['main']).map(n=>B(n,'send('+JSON.stringify('git switch '+n)+')','soft','aria-pressed="'+(current===n)+'"')).join('')+'</div>':''
 const cards=can?'<div class="index-actions">'+(page===47?
   (current&&current!=='main'?action('Перенести текущую ветку','Создаст новые коммиты после выбранной точки.','git rebase '+id):'')+
   (current==='main'?action('Передвинуть main','Сделает выбранный снимок вершиной main.','git reset --hard '+id):''):
   action('Переставить коммиты','Открывает редактируемый список после выбранной точки.','git rebase -i '+id)+
   (current==='main'?action('Перенести одно событие','Берет только изменение из выбранного коммита.','git cherry-pick '+id)+
   action('Вернуть main к началу','Подготовка для переноса по одному коммиту.','git reset --hard '+id):''))+'</div>':''
 const order=can&&q.orders?'<section class="rewrite-order"><h3>Порядок коммитов</h3><ol>'+q.orders.map((n,i)=>'<li tabindex="-1" data-rewrite-step="'+i+'"><strong>'+rwLabels[n]+'</strong>'+
 (i?B('↑','rwMove('+i+',-1)','soft','aria-label="Переместить вверх: '+rwLabels[n]+'"'):'')+
 (i<q.orders.length-1?B('↓','rwMove('+i+',1)','soft','aria-label="Переместить вниз: '+rwLabels[n]+'"'):'')+'</li>').join('')+'</ol>'+
 B('Применить порядок','send("rewrite-order:"+routeRewriteLab.orders.join(","))','main')+B('Отмена','rwClose()','soft')+'</section>':''
 return '<section class="branch-lab">'+choices+filePreview('you',q.copy)+(can&&picked?'<p class="branch-target">Выбрано на графе: <strong>'+esc(message(picked))+' · '+id+'</strong></p>':'')+order+cards+
  (q.info&&!done?'<p role="status" class="branch-result">'+esc(q.info)+'</p>':'')+'</section>'
}
function routeRewriteHelp(){
 pop('Подсказка',page===47?'<p>Переключись на одну из веток, затем выбери на графе последнюю точку другой. Перенос поставит два события текущей ветки после этой точки.</p><details><summary>Следующая подсказка</summary><p>Повтори с третьей веткой. Когда все шесть событий в одной цепочке, передвинь main на ее конец.</p></details>':'<p>Выбери первый снимок и открой список через интерактивный перенос. Расставь четыре события кнопками со стрелками. Можно также вернуть main к началу и перенести исходные коммиты по одному.</p>')
}
