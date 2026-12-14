/*
 * Adapted from Oh My Git! levels/files/files-delete and files-add.
 * https://github.com/git-learning-game/oh-my-git/tree/main/levels/files
 * Blue Oak Model License 1.0.0: https://blueoakcouncil.org/license/1.0.0
 * All files live only in the isolated memory filesystem.
 */
const upstreamFiles=[30,31]
const upstreamFilesMeta=[
 ['Убери паутину','Удали всю паутину из комнаты. Кровать оставь.'],
 ['Обставь комнату','Добавь два предмета мебели. Узнай цвет кровати и сделай мебель того же цвета.']
]
let roomLab
async function seedRouteFiles(){
 const files=page===30?{tiny_web:'Паутина у окна.\n',big_web:'Паутина над кроватью.\n',bed:'Уютная кровать.\n',thick_web:'Паутина у двери.\n'}:{bed:'Уютная желтая кровать.\n'}
 roomLab={files,selected:'bed',info:''}
 for(const [name,copy] of Object.entries(files))await write(name,copy)
}
function selectRoomObject(name){
 if(!Object.hasOwn(roomLab.files,name))return
 roomLab.selected=name;paint('[data-room-selection][aria-pressed=true]')
}
async function roomOperation(x,source,replaying){
 const q=roomLab
 let changed=false,out=''
 const naming=/^(?:touch|rm|cat) ([a-z0-9][a-z0-9_-]{0,20})$/i
 const edit=/^room-save:([a-z0-9][a-z0-9_-]{0,20}):(.*)$/i.exec(x)
 const cardDelete=/^rm ([a-z0-9][a-z0-9_-]{0,20})$/i.exec(x)
 const create=/^touch ([a-z0-9][a-z0-9_-]{0,20})$/i.exec(x)
 const findFile=n=>Object.hasOwn(q.files,n)
 if(x==='git status'||x==='git status --short')out='Здесь пока нет Git. Ты тренируешься работать с файлами.'
 else if(x==='ls')out=Object.keys(q.files).sort().join('\n')
 else if(x.startsWith('cat ')&&naming.test(x)){
  const name=x.slice(4);if(!findFile(name))fail('Такого файла в комнате нет.')
  out=await read(name)
 }else if(done)fail('Уровень уже пройден. Можно начать новую попытку.')
 else if(cardDelete||x==='rm *web'){
  const names=x==='rm *web'?Object.keys(q.files).filter(f=>f.endsWith('_web')):[cardDelete[1]]
  if(!names.length||!names.every(findFile))fail('В комнате нет таких файлов.')
  for(const name of names){await repo.fs.promises.unlink(repo.dir+'/'+name);delete q.files[name]}
  q.selected=Object.hasOwn(q.files,'bed')?'bed':Object.keys(q.files)[0];changed=true
  if(page===30)actions[source]=source
  else for(const name of names)delete actions[name]
  out=findFile('bed')?'Предмет убран.':'Кровать тоже удалена. Начни уровень заново, чтобы вернуть комнату.'
 }else if(page===31&&(edit||create)){
  const name=(edit||create)[1]
  if(name==='bed')fail('Сама кровать остается прежней. Добавь отдельный предмет.')
  if(create&&findFile(name))fail('Предмет уже есть. Открой его, чтобы изменить описание.')
  if(!findFile(name)&&Object.keys(q.files).length>=8)fail('В комнате больше нет места. Убери лишний предмет.')
  const copy=edit?introRawLine(edit[2]):''
  await write(name,copy?copy+'\n':'');q.files[name]=await read(name);q.selected=name
  changed=true;actions[name]=source;out=copy?'Предмет сохранен. Сверь описания с кроватью.':'Пустой предмет создан. Ему нужно описание.'
 }else fail('Эта команда не входит в урок о файлах.')
 if(changed){
  const files=Object.keys(q.files)
  done=page===30?files.length===1&&findFile('bed'):findFile('bed')&&files.length>=3&&
   files.every(n=>/(?:^|[^\p{L}])(?:ж[её]лт(?:ый|ая|ое|ые|ого|ой|ых|ом|ую)|yellow)(?!\p{L})/iu.test(q.files[n])&&!/(?:^|\s)(не|not)\s+(ж[её]лт|yellow)/iu.test(q.files[n]))
  if(done){out=page===30?'Паутины нет, кровать осталась.':'Комната готова: два новых предмета подходят по цвету.';lastResult=earned()}
  q.info=page===31&&!done&&files.length>=3&&findFile('bed')?'Сравни цвет в каждом описании с цветом кровати. Файл можно открыть и исправить.':out
  if(!replaying){
   s.attempts[page].push([x,source])
   if(done){s.done[page-1]=true;s.best[page]=Math.max(s.best[page]||0,lastResult)}
   save()
  }
 }
 log.push('$ '+(edit?'Изменить '+edit[1]:x)+(out?'\n'+feedback(x,out):''))
}
function roomPanel(){
 const q=roomLab,files=Object.keys(q.files),selected=q.selected
 const strips=files.map(n=>fileTile(n,'selectRoomObject('+JSON.stringify(n)+')',selected===n,'data-room-selection')).join('')
 const selectedCopy=selected&&Object.hasOwn(q.files,selected)?filePreview(selected,q.files[selected]||'Описание пустое.'):''
 const drop=!done&&selected&&Object.hasOwn(q.files,selected)?B('Убрать выбранный предмет','send('+JSON.stringify('rm '+selected)+')','soft','data-room-remove'):''
 const add=!done&&page===31?'<form class="intro-entry room-entry" onsubmit="event.preventDefault();saveRoomForm(this)"><label for="room-file">Имя файла латиницей</label><input id="room-file" name="filename" maxlength="21" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{0,20}" required value="'+(selected&&selected!=='bed'?esc(selected):'')+'"><label for="room-description">Описание предмета</label><input id="room-description" name="description" maxlength="100" required><button class="main">Сохранить предмет</button></form>':''
 const reset=!done&&!Object.hasOwn(q.files,'bed')?B('Начать заново','repeat()','main'):''
 return '<section class="extra-lab"><h3>Комната</h3><div class="explorer-grid" role="group" aria-label="Предметы комнаты">'+strips+'</div>'+selectedCopy+
  (!done&&q.info?'<p role="status" class="extra-result">'+esc(q.info)+'</p>':'')+drop+reset+add+
  '<p class="restore-credit"><a href="https://github.com/git-learning-game/oh-my-git/blob/main/levels/files/'+(page===30?'files-delete':'files-add')+'" target="_blank" rel="noreferrer">Уровень Oh My Git!</a> · <a href="https://blueoakcouncil.org/license/1.0.0" target="_blank" rel="noreferrer">Blue Oak 1.0.0</a></p></section>'
}
function saveRoomForm(form){
 const name=form.elements.filename.value.trim(),description=introRawLine(form.elements.description.value)
 if(!/^[a-z0-9][a-z0-9_-]{0,20}$/i.test(name)||!description)return
 send('room-save:'+name+':'+description)
}
function roomHelp(){
 pop('Как выполнить',page===30?'<p>Нажми на предмет, чтобы прочитать описание. Убирай паутину, но не кровать.</p><details><summary>Команды</summary><p><code>ls</code> покажет имена. <code>cat имя</code> откроет описание. <code>rm имя</code> уберет выбранный файл из комнаты.</p></details>':'<p>Открой описание кровати: в нем указан цвет. Добавь два файла с разными именами и опиши цвет каждого предмета.</p>')
}
