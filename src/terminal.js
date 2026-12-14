let cursor=0,draftLine='',scrollBack=null
const termSize={play:0,cli:0}
function updateCommand(value){cmd=value;cursor=history.length}
function recall(e){
 if(e.isComposing||e.ctrlKey||e.shiftKey||e.altKey||e.metaKey)return
 if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
 e.preventDefault()
 if(cursor===history.length)draftLine=e.target.value
 cursor=Math.min(history.length,Math.max(0,cursor+(e.key==='ArrowUp'?-1:1)))
 cmd=cursor===history.length?draftLine:history[cursor]
 e.target.value=cmd;e.target.setSelectionRange(cmd.length,cmd.length)
}
function resizeLog(value){
 const el=$('#output'),atEnd=el.scrollHeight-el.scrollTop-el.clientHeight<5
 termSize[mode]=Math.min(innerHeight*.68,Math.max(108,Math.round(value)))
 el.style.setProperty('--terminal-manual',termSize[mode]+'px')
 if(atEnd)el.scrollTop=el.scrollHeight
}
function resetLogSize(){
 termSize[mode]=0
 const el=$('#output'),atEnd=el.scrollHeight-el.scrollTop-el.clientHeight<5
 el.style.removeProperty('--terminal-manual')
 if(atEnd)el.scrollTop=el.scrollHeight
}
function startResize(ev){
 const grip=ev.currentTarget,el=$('#output')
 grip.setPointerCapture(ev.pointerId)
 const y=ev.clientY,h=el.clientHeight
 grip.onpointermove=e=>resizeLog(h+y-e.clientY)
 grip.onlostpointercapture=()=>{grip.onpointermove=null}
}
function focusTerminal(){
 if(paperDesk()){selectDesk('terminal','command');return}
 if(fold)toggleConsole()
 $('#cmd').focus();$('#cmd').scrollIntoView({block:'nearest'})
}
function jumpToGraph(){
 if(paperDesk()){selectDesk('history','graph');return}
 const graph=$('.gitScene')
 graph.focus({preventScroll:true});graph.scrollIntoView({block:'center'})
}
function toggleConsole(){
 if(paperDesk()){selectDesk('files');return}
 fold=!fold
 paint(fold?'.terminal-toggle':'#cmd')
 if(!fold)$('#cmd').scrollIntoView({block:'nearest'})
}
function consoleView(expanded=false){
 const closed=fold&&!expanded
 const intro=page===24||page===25||page===26
 const label=current||(headOid?'HEAD':'')
 const caption='<span class="terminal-caption">'+ic('term')+'Терминал'+(label?' <code>'+esc(label)+'</code>':'')+'</span>'
 return `<section class="console ${closed?'closed':''}" id="desk-panel-terminal">
 <div class="bar ${expanded||paperDesk()?'':'clickable-bar'}" ${expanded||paperDesk()?'':'onclick="if(!event.target.closest(\'button\'))toggleConsole()"'}>${expanded?caption:''}
 <button type="button" class="grip" aria-label="Высота терминала" title="Потяни вверх или вниз. Стрелки меняют высоту, Home возвращает авторазмер" ondblclick="resetLogSize()" onpointerdown="startResize(event)" onkeydown="if(event.key==='Home'){event.preventDefault();resetLogSize()}else if(['ArrowUp','ArrowDown'].includes(event.key)){event.preventDefault();resizeLog($('#output').clientHeight+(event.key==='ArrowUp'?40:-40))}"></button>
 ${B(ic('book')+' Команды','guide()')}${expanded?'':B(caption+'<span aria-hidden="true">'+(closed?'＋':'−')+'</span>','toggleConsole()','terminal-toggle','aria-controls="terminal-body" aria-expanded="'+!closed+'" aria-label="'+esc('Терминал'+(label?' '+label:'')+' · '+(closed?'Развернуть':'Свернуть'))+'"')}</div>
 <div class="inside" id="terminal-body">${intro?'<p class="terminal-first-note">На этом шаге команды не обязательны: можно работать во вкладке «Файлы».</p>':page===27?'<div class="terminal-lesson"><p class="desk-toolbar-note">Введи команду в нижнюю строку с символом $. Нажми Enter. Сам символ $ не вводи.</p><details class="terminal-example" data-terminal-example><summary>Не помню команду</summary><p><code>git init</code> создает репозиторий в текущей папке. Набери команду сам: это не создает коммит и не меняет файлы.</p></details></div>':''}<pre id="output" tabindex="0" role="log" aria-label="Выполненные команды" style="${termSize[mode]?'--terminal-manual:'+termSize[mode]+'px':''}"></pre>
 <form onsubmit="event.preventDefault();send(this.querySelector('input').value,'cli')"><code>$</code><input id="cmd" aria-label="Команда" maxlength="4096" spellcheck="false" autocorrect="off" autocomplete="off" autocapitalize="off" enterkeyhint="send" placeholder="Введи команду" oninput="updateCommand(this.value)" onkeydown="recall(event)"><button aria-label="Выполнить">${ic('enter')}</button></form></div></section>`
}

// Translate the lesson editor into the same mutations used by the file controls.
// The terminal never runs shell code or exposes internal replay instructions.
function terminalAction(line){
 if(page<22)return line
 if(/^[a-z]+-(?:edit|save|order|line|visited)(?::|$)/i.test(line))fail('Это действие редактора. В терминале используй учебную команду write ИМЯ "текст".')
 if(!/^write(?: |$)/.test(line))return line
 const match=/^write ([\w./-]+) (["'])(.+)\2$/.exec(line)
 if(!match)fail('Укажи имя файла и текст в кавычках. Формат есть в справке.')
 const [,file,,raw]=match,body=raw.replaceAll('\\n','\n')
 if(page===24||page===25||page===28||page===29)return 'intro-line:'+file+':'+body
 if(page===66&&file==='.gitignore')return 'workshop-edit:'+body
 if(page>=66)fail('В этом уроке можно редактировать только .gitignore.')
 if(page>=63)return 'free-edit:'+file+':'+body
 if(page===31)return 'room-save:'+file+':'+body
 if(page>=32&&page<=37)return 'branch-edit:'+file+':'+body
 if(page>=40&&page<=44)return 'index-edit:'+file+':'+body
 const target=page===38||page===39?[routeMergeLab.file,'merge']:
  page===45||page===46?[routeRemoteLab.file,'remote']:
  page>=49&&page<=51?[routeRepairLab.file,'repair']:
  page===52?['file','workflow']:page===58?['recipe','stash']:null
 if(!target||file!==target[0])fail('Здесь нельзя записать этот файл. Сверь имя с открытым файлом.')
 return target[1]+'-edit:'+body
}
