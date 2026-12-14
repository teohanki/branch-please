/* Local catalogue index: searches curated lesson terms, not user data. */
const lessonWords={
  12:'проект итоговый выпуск проверка знаний release fetch merge push черновик',
  22:'restore восстановить файл удаление',23:'restore --source восстановить прошлую версию файла',
  24:'начало новичок файл анкета',25:'копия финальная версия файл',26:'init репозиторий',27:'init терминал репозиторий',
  28:'add commit первый коммит снимок',29:'pull push remote получить отправить список',
  30:'удалить файл',31:'создать файл',
  32:'log checkout история снимок восстановить',33:'switch detach ветка эксперимент история',
  34:'branch switch создать ветку',35:'switch detach ветка эксперимент HEAD',36:'branch удалить ветку',37:'branch указатель HEAD',
  38:'merge слияние веток коммит',39:'merge --abort --continue конфликт разрешение маркеры',
  40:'index add commit история индекс',41:'index add commit первый коммит индекс',
  42:'index add commit разница подготовка индекса',43:'index restore --staged unstage индекс снять подготовку',44:'index add commit отдельные коммиты',
  45:'fetch pull push remote удалённый репозиторий friend получить отправить',
  46:'fetch pull push merge remote конфликт отказ отправки non fast forward',
  47:'rebase перебазировать переписать историю',48:'rebase порядок история переставить коммиты',
  49:'reset mixed откатить локальный коммит индекс',50:'revert отменить опубликованный коммит',51:'reflog восстановить найти HEAD',
  52:'clone pull request проверка рабочий процесс',53:'bisect поиск ошибка первый сбой',
  54:'stash push отложить незакоммиченные правки',55:'stash pop apply вернуть черновик',
  56:'stash clear drop очистить удалить черновики',57:'stash branch черновик в новой ветке',58:'stash pop apply конфликт черновик',
  59:'tag тег метка релиз',60:'tag -d тег удалить метку',61:'tag хеш старая версия тег метка релиз',62:'tag fetch push отправить метку релиз',
  63:'песочница эксперимент init',64:'песочница эксперимент удалённый fetch push',65:'песочница эксперимент ветки',
  8:'cherry-pick перенести коммит',13:'add -p индекс фрагмент часть файла',17:'pull request diff проверка запроса',
  66:'gitignore git rm --cached игнорировать отслеживаемый файл',67:'upstream tracking branch --set-upstream-to удалённая ветка',
}
let courseQuery=''
const catalogueFold=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}\s._-]/gu,' ').replace(/\s+/gu,' ').trim()
function catalogueSearch(query){
 const words=catalogueFold(query).split(' ').filter(Boolean)
 if(words.length>1&&words[0]==='git')words.shift()
 if(!words.length)return []
 const ids=[...upstreamOrder.flatMap((_,i)=>routeLessonsFor(i)),...workshopIds,12]
 return ids.flatMap((id,position)=>{
  const group=routeGroupFor(id),chapter=group>=0?upstreamTitles[group]:id===12?'Самопроверка':'Практика из жизни'
  const title=localizeValue(lessons[id-1]), prompt=localizeValue(details[id-1])
  const primary=catalogueFold(title+' '+(lessonWords[id]||''))
  const extra=catalogueFold(chapter+' '+prompt)
  return words.every(w=>primary.includes(w)||extra.includes(w))?[{id,title,chapter,prompt,score:words.reduce((acc,w)=>acc+(primary.includes(w)?2:1),0)+(catalogueFold(title).includes(words.join(' '))?2:0),position}]:[]
 }).sort((a,b)=>b.score-a.score||a.position-b.position)
}
function catalogueResults(matches){
 if(!matches.length)return '<p class="catalogue-empty">Такого урока нет. Попробуй «конфликт», <code>stash</code> или короткое название команды.</p>'
 return '<ol class="catalogue-list">'+matches.map(x=>'<li>'+B('<span><strong>'+esc(x.title)+'</strong><small>'+esc(x.chapter)+(s.done[x.id-1]?' · '+esc(localizeValue('Пройдено')):'')+'</small></span><span class="catalogue-description">'+esc(x.prompt)+'</span><i aria-hidden="true">↗</i>','go('+x.id+')','catalogue-match','data-catalogue-match="'+x.id+'"')+'</li>').join('')+'</ol>'
}
function catalogueMarkup(){
 const active=Boolean(catalogueFold(courseQuery))
 const matches=active?catalogueSearch(courseQuery):[]
 return '<section class="catalogue-lookup" aria-label="Поиск по карте курса"><form role="search" onsubmit="event.preventDefault();openCatalogueFirst()">'+
 '<label for="catalogue-query">Найти урок или команду</label><div class="catalogue-line"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.8"/><path d="m15 15 5 5"/></svg>'+
 '<input id="catalogue-query" type="search" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Например: конфликт, stash или коммит" value="'+esc(courseQuery)+'" oninput="refreshCatalogue(this.value)" onkeydown="if(event.key===\'Escape\'){event.preventDefault();clearCatalogue()}">'+
 '<button type="button" class="catalogue-clear" onclick="clearCatalogue()" '+(!active?'hidden':'')+' aria-label="Очистить поиск">Очистить</button></div></form>'+
 '<span class="catalogue-count" role="status">'+(active?'Найдено: '+matches.length:'')+'</span><div class="catalogue-results"'+(!active?' hidden':'')+'>'+(active?catalogueResults(matches):'')+'</div></section>'
}
function refreshCatalogue(raw){
 courseQuery=raw.slice(0,80)
 const active=Boolean(catalogueFold(courseQuery)), matches=active?catalogueSearch(courseQuery):[]
 $('.chapter-rail').hidden=active
 $('.catalogue-clear').hidden=!active
 const list=$('.catalogue-results')
 list.hidden=!active;list.innerHTML=active?localizeMarkup(catalogueResults(matches)):''
 $('.catalogue-count').textContent=active?localizeValue('Найдено: ') + matches.length:''
}
function clearCatalogue(){
 const box=$('#catalogue-query');if(!box)return
 box.value='';refreshCatalogue('');box.focus()
}
function openCatalogueFirst(){
 if(catalogueFold(courseQuery))$('[data-catalogue-match]')?.click()
}
