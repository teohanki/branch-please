/* Guided entry: let new players edit a familiar document before introducing Git. */
const folderGlyph='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>'
function fileAddress(name){
 const phase=current?'<span class="folder-branch">'+esc(current)+'</span>':page<=27?'<span class="folder-local">Только в игре</span>':''
 return '<div class="folder-address" aria-label="Расположение файла"><span>'+folderGlyph+'Учебная папка</span>'+(name?'<i aria-hidden="true">›</i><code>'+esc(name)+'</code>':'')+phase+'</div>'
}
function starterTrack(){
 if(page!==24&&page!==25)return ''
 const step=done?3:page===24||introLab.open===introLast?1:0
 const labels=page===24?['Файл открыт','Добавь строку','Посмотри результат']:['Найди последнюю копию','Добавь строку','Посмотри результат']
 return '<ol class="arrival-track" aria-label="Шаги задания">'+labels.map((label,i)=>'<li data-step="'+i+'"'+(i===step?' aria-current="step"':'')+(i<step?' class="is-past"':'')+'><span aria-hidden="true">'+(i<step?'✓':String(i+1).padStart(2,'0'))+'</span><b>'+label+'</b></li>').join('')+'</ol>'
}
function fileDeck(files,draw,reader,vanished=false){
 return '<div class="paper-workspace'+(vanished?' paper-demo-done':'')+'"><div class="paper-shelf"><div class="paper-shelf-heading"><span>'+folderGlyph+'Содержимое папки</span><strong aria-label="Файлов: '+Number(!vanished?files.length:0)+'">'+Number(!vanished?files.length:0)+'</strong></div>'+
 '<div class="explorer-grid" role="group" aria-label="Файлы анкеты">'+files.map(draw).join('')+'</div></div><div class="paper-reader">'+reader+'</div></div>'
}
function missingIntro(){
 return '<section class="file-after" role="status"><span class="file-after-icon">'+ic('file')+'</span><div><h3>Файл удалён в учебной папке</h3><p>Строка записалась. Затем игра удалила единственную учебную копию. Твои файлы на компьютере не затронуты.</p><p><strong>Что дальше:</strong> попробуй сохранить правки, когда у файла есть несколько копий.</p></div></section>'
}
