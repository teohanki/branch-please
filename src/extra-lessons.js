/* Advanced practice stays separate from the original course certificate.
   Tags are real refs. Bisect uses real detached Git snapshots in a linear,
   offline teaching fixture; it is not the full native Git bisect CLI. */
const extraIds=[20,21,22,23]
const lampFile='lights.txt'
const lampMessages=['Первая версия схемы','Добавлен маршрут','Обновлена памятка','Уточнен вход','Обновлены настройки','Подготовлена афиша','Уточнен список гостей','Обновлено описание','Подготовлен отчет']
let labExtra
async function seedExtra(){
 labExtra={series:[],tag:null,release:null,tip:null,started:false,good:null,bad:null,probe:null,first:null,checks:new Map(),info:''}
 for(let i=0;i<(page===20?3:lampMessages.length);i++){
  await write(lampFile,(page===20?['draft','ready','later'][i]:i<4?'on':'off')+'\n')
  await write('README.md','Версия '+(i+1)+'\n')
  await stage(lampFile);await stage('README.md')
  labExtra.series.push(await commit(page===20?['Черновик выпуска','Готовый выпуск','Обновлены материалы после выпуска'][i]:lampMessages[i]))
 }
 labExtra.release=labExtra.series[1]
 labExtra.tip=labExtra.series.at(-1)
}
function extraRevision(text){
 if(!text||text==='HEAD')return headOid
 if(!/^[a-f0-9]{7,40}$/.test(text))fail('Выбери хеш коммита с графа.')
 const hits=labExtra.series.filter(oid=>oid.startsWith(text))
 if(hits.length!==1)fail('Этот коммит не найден на графе.')
 return hits[0]
}
async function extraFindNext(){
 const q=labExtra
 if(q.good===null||q.bad===null)return
 if(q.bad-q.good===1){
  q.first=q.series[q.bad];q.probe=null;selected=q.first
  q.info=formatUi('Первая неисправная версия: {hash}',{hash:short(q.first)})
 }else{
  q.probe=Math.floor((q.good+q.bad)/2)
  await switchTo(q.series[q.probe]);await snapshot();selected=headOid
  q.info='Git открыл версию между исправной и сломанной.'
 }
}
async function extraOperation(x,source,replaying){
 const q=labExtra
 let mutation=false,out=''
 if(x==='git status'||x==='git status --short')out=summary()
 else if(x==='git log --oneline')out=nodes.map(n=>short(n.oid)+' '+message(n)).join('\n')
 else if(page===20){
  const tag=/^git tag v1\.0(?: (HEAD|[a-f0-9]{7,40}))?$/.exec(x)
  if(x==='git tag'){out=(await git.listTags(repo)).join('\n')}
  else if(x==='git show v1.0'&&q.tag){out=short(q.tag)+' · '+message(nodes.find(n=>n.oid===q.tag))}
  else if(x==='git tag -d v1.0'&&q.tag&&!done){
   await git.deleteRef({...repo,ref:'refs/tags/v1.0'});q.tag=null;mutation=true;q.info='Метка удалена. Коммиты остались на месте.';out=q.info
  }else if(tag&&!done){
   if(q.tag)fail('Метка уже есть. Сначала убери неверную метку.')
   const oid=extraRevision(tag[1])
   await git.writeRef({...repo,ref:'refs/tags/v1.0',value:oid})
   q.tag=await refOid('refs/tags/v1.0');mutation=true;selected=oid
   if(q.tag===q.release&&headOid===q.tip&&current==='main'){
    actions.tag=source;done=true;q.info='Метка стоит на нужном выпуске. main не сдвинулась.'
   }else q.info='Метка поставлена, но это не версия выпуска. Сверь название коммита на графе.'
   out=q.info
  }else fail('Эта команда не входит в урок про метки.')
 }else if(page===21){
  const test=/^check(?: (HEAD|[a-f0-9]{7,40}))?$/.exec(x)
  const mark=/^git bisect (good|bad)(?: (HEAD|[a-f0-9]{7,40}))?$/.exec(x)
  if(test){
   const oid=extraRevision(test[1]);const works=(await blob(oid,lampFile)).trim()==='on'
   q.checks.set(oid,works);mutation=!done
   q.info=works?'Проверка: освещение работает.':'Проверка: освещение не работает.';out=q.info
  }else if(x==='git bisect start'&&!q.started&&!done){
   q.started=true;q.good=q.bad=q.probe=q.first=null;mutation=true;actions.search=source
   q.info='Укажи одну исправную и одну сломанную версию.';out=q.info
  }else if(mark&&q.started&&!q.first&&!done){
   const oid=extraRevision(mark[2]);const i=q.series.indexOf(oid);const good=mark[1]==='good'
   if(!q.checks.has(oid))fail('Сначала проверь освещение именно в этой версии.')
   if(q.checks.get(oid)!==good)fail('Пометка не совпадает с результатом проверки.')
   if(q.probe!==null&&i!==q.probe)fail('Теперь проверь версию, которую открыл поиск.')
   if(good){if(q.bad!==null&&i>=q.bad)fail('Исправная версия должна быть раньше сломанной.');q.good=i}
   else{if(q.good!==null&&i<=q.good)fail('Сломанная версия должна быть позже исправной.');q.bad=i}
   mutation=true;actions.mark=source
   await extraFindNext();out=q.good===null||q.bad===null?'Версия отмечена. Укажи вторую границу.':q.info;q.info=out
  }else if(x==='git bisect reset'&&q.started&&!done){
   await switchTo('main');await snapshot();selected=headOid
   if(current!=='main'||headOid!==q.tip)fail('Не удалось вернуться на исходную вершину main.')
   done=q.first===q.series[4];if(done)selected=q.first
   q.started=false;mutation=true;actions.reset=source
   if(!done){q.good=q.bad=q.probe=q.first=null;actions={}}
   q.info=done?'Первая сломанная версия найдена. Ты снова на main.':'Поиск сброшен. main осталась на месте.';out=q.info
  }else fail('Эта команда не входит в учебный поиск ошибки.')
 }
 if(mutation&&!replaying){
  s.attempts[page].push([x,source])
  if(done){lastResult=page===21?earned():source==='cli'?3:1;s.best[page]=Math.max(s.best[page]||0,lastResult);s.done[page-1]=true}
  save()
 }
 if(done&&replaying)lastResult=page===21?earned():source==='cli'?3:1
 log.push('$ '+x+(out?'\n'+feedback(x,out):''))
}
function extraPanel(){
 const q=labExtra,oid=q.probe===null?selected:headOid
 const act=(label,cmd,cls='soft')=>B(label,'send('+JSON.stringify(cmd)+')',cls)
 const info=q.info?'<p class="extra-result" role="status">'+esc(q.info)+'</p>':''
 if(page===21&&done)return '<section class="extra-lab"><h3>Первая сломанная версия</h3><p><code>'+short(q.first)+'</code></p><p>Метка HEAD снова на main. Выбор точки на графе не переключает ветку.</p>'+B('Показать найденный коммит','choose('+JSON.stringify(q.first)+')','soft')+'</section>'
 if(page===20)return '<section class="extra-lab"><h3>Метка выпуска</h3><p>Метка остается на одном коммите, даже когда ветка идет дальше.</p>'+
  '<p>Выбери на графе версию готового выпуска, затем поставь метку.</p>'+
  (mode==='play'&&!done?'<div class="extra-actions">'+(q.tag?act('Убрать метку','git tag -d v1.0'):act('Поставить v1.0','git tag v1.0 '+short(selected),'main'))+'</div>':'')+info+'</section>'
 const tested=q.checks.has(oid)
 const result=tested?'<p><strong>'+ (q.checks.get(oid)?'Освещение работает':'Освещение не работает')+'</strong></p>':''
 let controls=''
 if(mode==='play'&&!done){
  if(!q.started)controls=act('Начать поиск','git bisect start','main')
  else if(q.first)controls=act('Вернуться на main','git bisect reset','main')
  else{
   controls=act('Проверить освещение','check '+short(oid),'main')
   if(tested)controls+=act('Отметить исправной','git bisect good '+short(oid))+act('Отметить сломанной','git bisect bad '+short(oid))
   controls+=act('Сбросить поиск','git bisect reset')
  }
 }
 return '<section class="extra-lab"><h3>Поиск ошибки</h3>'+
  '<p>Отметь по одной исправной и сломанной версии. Затем проверяй версии, которые открывает Git.</p>'+
  (!done?'<p>'+ (q.probe===null?'На графе выбрано:':'Git открыл для проверки:')+' <code>'+short(oid)+'</code></p>':'')+
  result+(controls?'<div class="extra-actions">'+controls+'</div>':'')+info+
  ((done||q.first)?'<p>Первая сломанная версия: <code>'+short(q.first)+'</code></p>':'')+'</section>'
}

function extraHelp(){
 if(page===20)pop('Как поставить метку','<p>Выбери точку на графе. Посмотри, что было сохранено, и найди выпуск, который был готов до поздних правок.</p><p>Кнопка ставит локальную метку на выбранный коммит. Не обязательно переключаться на него.</p><p><code>git tag v1.0 хеш</code> ставит метку; <code>git tag -d v1.0</code> убирает неверную метку, не удаляя коммит.</p>')
 if(page===21)pop('Как искать ошибку','<p>Начни поиск. Выбери на графе раннюю версию, в которой свет работал, и позднюю, в которой он не работает. Проверь каждую перед тем, как поставить пометку.</p><p>Между двумя отметками Git откроет очередную версию. Проверяй ее, пока не найдешь первую сломанную.</p><p><code>check хеш</code> — проверка света в тренажере. В настоящем проекте запусти свой тест. <code>git bisect reset</code> возвращает на исходную ветку.</p>')
}
