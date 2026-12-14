/*
 * Adapted from the four original exercises in levels/tags.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/tags
 * Blue Oak Model License 1.0.0, https://blueoakcouncil.org/license/1.0.0.
 */
const upstreamTags=[59,60,61,62]
const upstreamTagsMeta=[
 ['Первый тег','Поставь метку на выбранный коммит, чтобы важный снимок можно было найти по имени.'],
 ['Удаление меток','Убери все три метки. Сами снимки и ветка main должны остаться.'],
 ['Метка задним числом','Поставь метку v1 на коммит «Возможность 2», не перемещая HEAD и main.'],
 ['Обмен метками','Получи у друга v1. Поставь локальную v2 на последний снимок и отправь ее другу.']
]
let routeTagLab
const validTag=n=>/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,20}$/.test(n)&&!n.includes('..')&&!n.endsWith('.')&&!n.endsWith('.lock')
async function listTagRefs(inRepo){
 const map=new Map()
 for(const n of await git.listTags(inRepo))map.set(n,await git.resolveRef({...inRepo,ref:'refs/tags/'+n}))
 return map
}
async function seedRouteTag(){
 const q=routeTagLab={ids:[],tags:new Map(),friend:null,there:new Map(),notice:'',file:page===62?'project-ideas':'feature-list',copy:''}
 pendingMerge=null
 await git.init({...repo,defaultBranch:'main'})
 const titles=page===62?['Первая идея','Еще одна идея']:['Возможность 1','Возможность 2','Возможность 3']
 let copy=''
 for(const [i,title] of titles.entries()){
  copy+=(page===62?['Идея совместного проекта.','Приложение проверяет поворот телефона.'][i]:'Добавлена возможность '+(i+1)+'.')+'\n'
  await write(q.file,copy);await stage(q.file);q.ids.push(await commit(title))
 }
 const tip=q.ids.at(-1)
 if(page===60)for(const [i,id] of q.ids.entries())await git.writeRef({...repo,ref:'refs/tags/v'+(i+1),value:id})
 if(page===62){
  q.friend={fs:makeFS(),dir:'/friend',gitdir:'/friend'}
  await q.friend.fs.promises.mkdir('/friend');await git.init({...q.friend,bare:true,defaultBranch:'main'});await transferObjects(repo,q.friend,tip)
  await git.writeRef({...q.friend,ref:teamBranch,value:tip});await git.writeRef({...repo,ref:'refs/remotes/friend/main',value:tip})
  await git.writeRef({...q.friend,ref:'refs/tags/v1',value:q.ids[0]});q.there=await listTagRefs(q.friend)
 }else await brDetach(tip)
 q.tags=await listTagRefs(repo);q.copy=copy
 await snapshot()
 selected=baseOid=headOid;originalIds=new Set(nodes.map(n=>n.oid))
 done=false;actions={};log=[];lastResult=0;problem='';successfulOid=null
}
async function tagRouteOperation(x,source,replaying){
 const q=routeTagLab, tag=/^git tag ([a-zA-Z0-9][a-zA-Z0-9._-]{0,20})(?: ([a-z0-9~^-]+|HEAD[~^]?[0-9]*))?$/.exec(x),drop=/^git tag -d ([a-zA-Z0-9][a-zA-Z0-9._-]{0,20})$/.exec(x)
 const show=/^git show ([a-zA-Z0-9._-]+)$/.exec(x)
 let changed=false,out=''
 if(x==='git tag'||x==='git tag -l')out=[...q.tags.keys()].join('\n')||'Меток нет.'
 else if(x==='git status'||x==='git status --short')out=summary()||(x==='git status'?'Рабочая папка чистая.':'')
 else if(x==='git log --oneline')out=nodes.map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(show&&q.tags.has(show[1]))out=short(q.tags.get(show[1]))+'\n'+await blob(q.tags.get(show[1]),q.file)
 else if(done)fail('Урок пройден. Можно начать новую попытку.')
 else if(tag&&validTag(tag[1])){
  const ref='refs/tags/'+tag[1],target=tag[2]?await brResolve(tag[2]):headOid
  if(q.tags.has(tag[1]))fail('Такая метка уже есть. Сначала убери ее или придумай другое имя.')
  if(q.tags.size>=12)fail('Слишком много учебных меток.')
  await git.writeRef({...repo,ref,value:target});changed=true
  out='Метка '+tag[1]+' указывает на '+short(target)+'. HEAD остался на месте.'
 }else if(drop&&q.tags.has(drop[1])){
  await git.deleteRef({...repo,ref:'refs/tags/'+drop[1]});changed=true
  out='Метка удалена. Коммит остался в истории.'
 }else if(page===62&&(x==='git fetch friend --tags'||x==='git fetch friend tag v1')){
  const target=await git.resolveRef({...q.friend,ref:'refs/tags/v1'})
  if(q.tags.has('v1')&&q.tags.get('v1')!==target)fail('Локальная v1 указывает в другое место. Убери ее перед получением.')
  await transferObjects(q.friend,repo,target)
  await git.writeRef({...repo,ref:'refs/tags/v1',value:target,force:true})
  changed=true;out='Метка v1 получена от друга.'
 }else if(page===62&&(x==='git push friend v2'||x==='git push friend --tags')){
  const target=q.tags.get('v2');if(!target||target!==q.ids.at(-1))fail('Поставь v2 на последний снимок.')
  const names=x.endsWith('--tags')?[...q.tags.keys()]:['v2']
  for(const n of names)if(q.there.has(n)&&q.there.get(n)!==q.tags.get(n))fail('У друга уже есть метка '+n+' на другом снимке. Не перезаписываю ее.')
  for(const n of names){
   const id=q.tags.get(n);await transferObjects(repo,q.friend,id)
   await git.writeRef({...q.friend,ref:'refs/tags/'+n,value:id,force:true})
  }
  changed=true;out='Метка v2 отправлена другу. Ветка main не поменялась.'
 }else fail('Эта команда не подходит для текущего задания. Открой подсказку.')
 if(changed){
  q.tags=await listTagRefs(repo);if(q.friend)q.there=await listTagRefs(q.friend)
  await snapshot()
  const main=refs.get('main')===q.ids.at(-1)
  done=main&&(page===59?q.tags.size>0:page===60?!q.tags.size&&nodes.length===3:page===61?q.tags.get('v1')===q.ids[1]&&headOid===q.ids[2]:
   q.tags.get('v1')===q.ids[0]&&q.tags.get('v2')===q.ids[1]&&q.there.get('v2')===q.ids[1])
  q.notice=out;actions[source]=source;if(done)lastResult=earned()
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+x+(out?'\n'+feedback(x,out):''))
}
function tagRouteCreate(form){const n=form.elements.name.value.trim();if(validTag(n))send('git tag '+n+' '+short(selected));else{note='Имя метки: латинские буквы, цифры, дефис или точка.';paint('#route-tag-name')}}
function routeTagPanel(){
 const q=routeTagLab,can=mode==='play'&&!done
 const list=(tags,local)=>[...tags].map(([n,id])=>'<li><code>'+esc(n)+' · '+short(id)+'</code>'+
  (can&&local?B('Удалить '+esc(n),'send('+JSON.stringify('git tag -d '+n)+')','soft'):'')+'</li>').join('')
 const create=can&&page!==60?'<form class="branch-create" onsubmit="event.preventDefault();tagRouteCreate(this)"><label for="route-tag-name">Метка для выбранного снимка '+short(selected)+'</label><input id="route-tag-name" name="name" maxlength="21" required placeholder="Например, v1"><button type="submit" class="main">Поставить метку</button></form>':''
 const cards=can&&page===62?indexAction('Получить метки','Копирует метки из репозитория друга.','git fetch friend --tags','hist')+
  indexAction('Отправить v2','Передает саму метку, а не новый коммит.','git push friend v2','next'):''
 return '<section class="branch-lab">'+filePreview(q.file,q.copy)+create+'<section class="rewrite-order"><h3>Локальные метки</h3>'+(q.tags.size?'<ul>'+list(q.tags,true)+'</ul>':'<p>Меток пока нет.</p>')+
  (q.friend?'<h3>Метки у друга</h3><ul>'+list(q.there,false)+'</ul>':'')+'</section><div class="index-actions">'+cards+'</div>'+
  (q.notice&&!done?'<p role="status" class="branch-result">'+esc(q.notice)+'</p>':'')+'</section>'
}
function routeTagHelp(){
 const hints=['Тег запоминает один снимок. Выбери точку на графе и дай метке короткое имя.','Удаление метки не удаляет снимок, к которому она прикреплена.','Выбери более раннюю точку. Поставить на нее метку можно без переключения.','Метки существуют отдельно в двух репозиториях. Получи v1 явной командой и отправь новую v2 отдельно.']
 pop('Подсказка','<p>'+hints[page-59]+'</p>')
}
