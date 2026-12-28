/*
 * Browser adaptation of Oh My Git! by the project contributors.
 * Chapter order: https://github.com/git-learning-game/oh-my-git/blob/main/levels/sequence
 * Source lessons: https://github.com/git-learning-game/oh-my-git/tree/main/levels/intro
 * Blue Oak Model License 1.0.0: https://blueoakcouncil.org/license/1.0.0
 * No upstream code or shell commands are executed in the browser.
 */
const upstreamIntro=[24,25,26,27,28,29]
const upstreamOrder=['intro','files','branches','merge','index','remotes','changing-the-past','shit-happens','workflows','bisect','stash','tags','sandbox']
const upstreamTitles=['Введение','Файлы','Ветки','Слияние','Индекс','Удаленные репозитории','Изменение истории','Исправление ошибок','Рабочие процессы','Поиск ошибки','Черновики','Метки','Песочница']
const introSlugs=['risky','copies','init','cli','commit','remote']
const introLessons=[
 ['Анкета без копии','Добавь строку в form.txt. После записи игра покажет, что бывает, если единственная копия пропадет.'],
 ['Последняя копия','Открой копии анкеты и сравни время правки. Добавь строку в самую свежую.'],
 ['Папка с историей','Включи Git в этой папке. Пока не нужно сохранять файлы.'],
 ['Первая команда','Включи Git в другой папке, на этот раз через терминал.'],
 ['Два снимка','Сохрани полный стакан. Затем поменяй содержимое и сохрани еще один снимок.'],
 ['Общий список','Получи список от преподавателя, допиши одну строку и отправь свою версию.']
]
const routeLessonsFor=i=>i===0?upstreamIntro:i===1?upstreamFiles:i===2?upstreamBranches:i===3?upstreamMerge:i===4?upstreamIndex:i===5?upstreamRemotes:i===6?upstreamRewrite:i===7?[22,23,...upstreamRepair]:i===8?upstreamWorkflow:i===9?upstreamSearch:i===10?upstreamStash:i===11?upstreamTags:i===12?upstreamFree:[]
const routeGroupFor=n=>upstreamOrder.findIndex((_,i)=>routeLessonsFor(i).includes(n))
const routeAllowed=n=>Number.isInteger(n)&&(n===0||n===12||workshopIds.includes(n)||routeGroupFor(n)>=0)
function routeNext(n){
 const i=routeGroupFor(n),rows=routeLessonsFor(i),j=rows.indexOf(n)
 return j<0?0:rows[j+1]||routeLessonsFor(i+1)[0]||0
}
function upstreamTitle(n){
 return n>=63?upstreamFreeMeta[n-63][0]:n>=59?upstreamTagsMeta[n-59][0]:n>=54?upstreamStashMeta[n-54][0]:n===53?upstreamSearchMeta[0][0]:n===52?upstreamWorkflowMeta[0][0]:n>=49?upstreamRepairMeta[n-49][0]:n>=47?upstreamRewriteMeta[n-47][0]:n>=45?upstreamRemotesMeta[n-45][0]:n>=40?upstreamIndexMeta[n-40][0]:n>=38?upstreamMergeMeta[n-38][0]:n>=32?upstreamBranchesMeta[n-32][0]:n>=30?upstreamFilesMeta[n-30][0]:n>=24?introLessons[n-24][0]:lessons[n-1]
}
function upstreamPrompt(n){
 return n>=63?upstreamFreeMeta[n-63][1]:n>=59?upstreamTagsMeta[n-59][1]:n>=54?upstreamStashMeta[n-54][1]:n===53?upstreamSearchMeta[0][1]:n===52?upstreamWorkflowMeta[0][1]:n>=49?upstreamRepairMeta[n-49][1]:n>=47?upstreamRewriteMeta[n-47][1]:n>=45?upstreamRemotesMeta[n-45][1]:n>=40?upstreamIndexMeta[n-40][1]:n>=38?upstreamMergeMeta[n-38][1]:n>=32?upstreamBranchesMeta[n-32][1]:n>=30?upstreamFilesMeta[n-30][1]:n>=24?introLessons[n-24][1]:details[n-1]
}
const chapterSummaries=['Сохрани первые версии и отправь одну из них.','Создавай и удаляй файлы в проекте.','Исследуй историю и создавай ветки.','Объединяй изменения из разных веток.','Выбирай, что попадет в коммит.','Забирай и отправляй изменения.','Редактируй историю коммитов.','Возвращай удаленные и перезаписанные файлы.','Разбирай рабочие сценарии команды.','Находи изменение, которое все сломало.','Временно откладывай правки.','Отмечай важные версии.','Пробуй команды без оценки.']
const courseHeroGraph=`<svg class="branch-orbit night-orbit" viewBox="0 0 600 394" fill="none" aria-hidden="true">
<defs>
 <radialGradient id="nav-light"><stop stop-color="#4468df" stop-opacity=".42"/><stop offset="1" stop-color="#101525" stop-opacity="0"/></radialGradient>
 <linearGradient id="nav-track"><stop stop-color="#7197ff"/><stop offset=".55" stop-color="#b5c8ff"/><stop offset="1" stop-color="#ffac7e"/></linearGradient>
 <linearGradient id="nav-return"><stop stop-color="#7197ff"/><stop offset=".55" stop-color="#6895ff"/><stop offset="1" stop-color="#ffac7e"/></linearGradient>
 <pattern id="nav-grid" width="21" height="21" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".72" fill="#9eb4ff" opacity=".29"/></pattern>
</defs>
<ellipse cx="318" cy="206" rx="291" ry="188" fill="url(#nav-light)"/>
<rect width="600" height="394" fill="url(#nav-grid)" opacity=".75"/>
<g stroke="#91aaf1" opacity=".36" stroke-dasharray="3 7"><ellipse cx="307" cy="208" rx="226" ry="143" transform="rotate(-25 307 208)"/><ellipse cx="307" cy="208" rx="188" ry="115" transform="rotate(-25 307 208)"/><path d="M37 213h527M305 38v336M89 66l400 280M91 343L494 62"/></g>
<g stroke="#a9bafa" stroke-width="1.25"><path d="M493 93v22m-11-11h22M118 103v12m-6-6h12M392 54v14m-7-7h14M455 311v14m-7-7h14"/></g>
<g stroke="url(#nav-track)" stroke-width="15" opacity=".21"><path d="M27 229h82c73 0 99-101 196-101s113 101 183 101h86"/><path d="M109 229c77 0 112 83 198 83s110-83 181-83"/></g>
<g stroke="url(#nav-track)" stroke-width="10" stroke-dasharray="1 9" opacity=".74"><path d="M27 229h82c73 0 99-101 196-101s113 101 183 101h86"/><path d="M109 229c77 0 112 83 198 83s110-83 181-83"/></g>
<g class="rail-flare" stroke-width="2.7" stroke-linecap="round">
 <path class="rail-in" pathLength="1" stroke="url(#nav-track)" d="M27 225h82c73 0 99-101 196-101s113 101 183 101h86"/>
 <path class="rail-in" pathLength="1" stroke="url(#nav-track)" d="M27 233h82c73 0 99-101 196-101s113 101 183 101h86"/>
 <path class="rail-in" pathLength="1" stroke="url(#nav-return)" d="M109 225c77 0 112 83 198 83s110-83 181-83"/>
 <path class="rail-in" pathLength="1" stroke="url(#nav-return)" d="M109 233c77 0 112 83 198 83s110-83 181-83"/>
</g>
<g class="station"><circle cx="109" cy="229" r="13" fill="#92b1ff" stroke="#cadbff" stroke-width="2"/><circle cx="305" cy="128" r="12" fill="#ffb38b" stroke="#ffd0b5" stroke-width="2"/><circle cx="307" cy="312" r="10" fill="#88a9ff" stroke="#c6d6ff" stroke-width="2"/><circle class="rail-join" cx="488" cy="229" r="14" fill="#ffb48d" stroke="#ffd7be" stroke-width="2"/></g>
<g stroke-width="1.4"><path d="M95 211l-27-33m235-66-14-35m19 249v22m192-129 25-32" stroke="#abbef6"/>
 <path d="M39 150h67v28H39Z M223 49h132v28H223Z M257 348h103v28H257Z" fill="#111a2e" stroke="#99b1f3"/><path d="M503 159h77v28h-77Z" fill="#211d28" stroke="#ffad85"/></g>
 <g fill="#e1e9ff"><text class="orbit-tag" x="72" y="168">main</text><text class="orbit-tag" x="289" y="67">feature/login</text><text class="orbit-tag" x="308" y="366">fix/typo</text><text class="orbit-tag" x="542" y="177">merge</text></g>
</svg>`
function routeCrumb(n){
 if(n===12)return '<div class="lesson-context"><span>Самопроверка</span><span>Вне зачёта</span></div>'
 if(workshopIds.includes(n))return '<div class="lesson-context"><span>Практика из жизни</span><span>Вне зачёта</span></div>'
 const i=routeGroupFor(n),list=routeLessonsFor(i)
 return i<0?'':'<div class="lesson-context"><span>'+esc(upstreamTitles[i])+'</span><span>'+esc(formatUi('Урок {number} из {total}',{number:list.indexOf(n)+1,total:list.length}))+'</span></div>'
}
// Header brand goes home. The course control returns to the lesson or filtered list.
function showCoursePlan(){
 const title=$('#course-plan-title')
 if(!title)return
 title.focus({preventScroll:true})
 title.scrollIntoView({block:'start',behavior:uiMotion()?'smooth':'instant'})
}
async function returnToCourse(){
 if(busy)return
 const previous=page
 await go(0)
 if(page!==0)return
 const filtered=catalogueFold(courseQuery)
 const button=filtered ? $('[data-catalogue-match="'+previous+'"]')||$('#catalogue-query')
   : $('[data-upstream-lesson="'+previous+'"]')
 if(!button){showCoursePlan();return}
 const chapter=button.closest('details')
 if(chapter)chapter.open=true
 button.focus({preventScroll:true})
 button.scrollIntoView({block:'center',behavior:'instant'})
}
function demoAuthorCredit(){
 const label=uiLanguage==='ru'?'Демоверсия: Андрей Воробьев':'Demo edition: Andrey Vorobyev'
 return '<small class="demo-author-credit" lang="'+(uiLanguage==='ru'?'ru':'en')+'">'+esc(label)+'</small>'
}
function upstreamCourse(){
 const ids=upstreamOrder.flatMap((_,i)=>routeLessonsFor(i))
 const graduated=routeAwardEligible(s),resume=ids.includes(s.routeAt)&&s.attempts[s.routeAt]?.length&&!s.done[s.routeAt-1],next=resume?s.routeAt:ids.find(n=>!s.done[n-1]), active=routeGroupFor(next), count=ids.filter(n=>s.done[n-1]).length
 const position=new Map(ids.map((n,i)=>[n,String(i+1).padStart(2,'0')]))
 const assessed=ids.filter(n=>n<63), passed=assessed.filter(n=>s.done[n-1]).length
 const entries=rows=>rows.map(n=>{
  const checked=s.done[n-1], rating=n<63?s.best[n]||0:0
  const proof=n>=63?'<span class="unit-sandbox">Без оценки</span>':checked&&!rating?'<span class="unit-sandbox">Пройдено</span>':'<span class="unit-stars" role="img" aria-label="'+esc(formatUi('{score} из 3 звёзд',{score:rating}))+'" title="'+esc(formatUi('{score} из 3 звёзд',{score:rating}))+'">'+Array.from({length:3},(_,i)=>'<span class="'+(i<rating?'is-earned':'')+'" aria-hidden="true">'+(i<rating?'★':'☆')+'</span>').join('')+'</span>'
  const label=n===next?'<span class="unit-next-mark">Дальше</span>':''
  const outcome=checked?'<span class="unit-check" role="img" aria-label="Пройдено">'+ic('ok')+'</span>':''

  return '<li class="upstream-unit '+(checked?'unit-done':n===next?'unit-active':'')+'">'+
   B('<span class="unit-number" aria-hidden="true">'+position.get(n)+'</span><span class="unit-copy"><strong>'+esc(upstreamTitle(n))+'</strong><span class="unit-meta">'+label+outcome+proof+'</span>'+(n===next?'<small>'+esc(upstreamPrompt(n))+'</small>':'')+'</span><span class="unit-arrow" aria-hidden="true">'+ic('next')+'</span>','go('+n+')','unit-open','data-upstream-lesson="'+n+'" '+(n===next?'aria-current="step"':''))+
   (checked?B('Повторить урок','replayLesson('+n+')','replay-course','data-upstream-replay="'+n+'" aria-label="Повторить урок: '+esc(upstreamTitle(n))+'"'):'')+'</li>'
 }).join('')
 return '<main class="upstream-course"><section class="upstream-hero signal-hero"><div class="signal-art" aria-hidden="true"><div class="airmail-caption"><span>BRANCH / FIELD GUIDE</span><span>01 — 13</span></div><svg class="airmail-map" viewBox="0 0 600 270" fill="none" xmlns="http://www.w3.org/2000/svg"><path class="locator" d="M56 48H552M56 136H552M56 224H552M56 32V244M304 32V244M552 32V244"/><path class="track" pathLength="1" d="M56 174H552"/><path class="track feature" pathLength="1" d="M166 174C215 174 214 81 265 81H348C402 81 409 174 456 174"/><g class="airmail-label"><text x="56" y="214">main</text><text x="265" y="61">feature</text><text x="444" y="214">merge</text></g><circle class="node" cx="56" cy="174" r="8"/><circle class="node" cx="166" cy="174" r="8"/><circle class="node" cx="265" cy="81" r="8"/><circle class="node" cx="348" cy="81" r="8"/><circle class="node merge" cx="456" cy="174" r="12"/><circle class="node" cx="552" cy="174" r="8"/></svg><div class="airmail-footer"><span>GIT / 001</span><span>commit · branch · merge</span></div></div><div class="hero-copy"><h1 lang="en">Branch,<br><span>Please!</span></h1>'+
  '<p>Научись сохранять версии файлов и исправлять ошибки. Начни с одного файла и обычной кнопки: команды появятся позже.</p>'+
  '<div class="upstream-start">'+(graduated?main('Получить сертификат',"nameCertificate('route')"):next?main(count||resume?'Продолжить':'Начать обучение','go('+next+')'):main('К первому уроку','go('+ids[0]+')'))+B('Карта курса'+ic('next'),'showCoursePlan()','plan-link','aria-controls="course-plan"')+'</div>'+
  '<div class="cover-links">'+B('Песочница','go(63)','hero-sandbox','title="Практика без оценки"')+'</div>'+
  '<div class="signal-preview-row">'+B('<span aria-hidden="true">▸</span> Посмотреть, как работает Git','signalTrailer()','signal-preview','data-signal-demo')+'</div>'+
  (graduated?'<small class="hero-next">Все обязательные задания пройдены. Проверь себя на проекте ниже.</small>':next&&(count||resume)?'<small class="hero-next">'+esc(formatUi('Дальше · {lesson}',{lesson:localizeValue(upstreamTitle(next))}))+'</small>':'')+
  '<small class="launch-note">'+ic('ok')+'<span>Без установки и регистрации</span></small>'+demoAuthorCredit()+'</div><div class="hero-diagram" aria-hidden="true"><div class="diagram-label">GIT / BRANCH MAP</div>'+courseHeroGraph+'<div class="night-legend"><span><i></i>Ветка</span><span><i></i>Коммит</span><span><i></i>Слияние</span></div></div></section>'+
  '<section class="upstream-plan" id="course-plan"><div class="plan-heading"><h2 id="course-plan-title" tabindex="-1">Карта курса</h2><span>'+esc(formatUi('{count} глав',{count:upstreamOrder.length}))+'</span></div>'+
  '<div class="hero-progress"><span>Зачётные уроки</span><strong>'+passed+' / '+assessed.length+'</strong><progress aria-label="Зачётные уроки" value="'+passed+'" max="'+assessed.length+'"></progress></div>'+
  catalogueMarkup()+
  '<div class="chapter-rail"'+(catalogueFold(courseQuery)?' hidden':'')+'>'+
  upstreamOrder.map((_,i)=>{
   const rows=routeLessonsFor(i),done=rows.filter(n=>s.done[n-1]).length
   const info='<span class="chapter-id" aria-hidden="true">'+(rows.length&&done===rows.length?ic('ok'):String(i+1).padStart(2,'0'))+'</span><span class="chapter-copy"><strong>'+upstreamTitles[i]+'</strong><small>'+chapterSummaries[i]+'</small></span><span class="chapter-state">'+(rows.length?done+' / '+rows.length+' <span class="chapter-chevron" aria-hidden="true">›</span>':'В работе')+'</span>'
   return rows.length?'<details name="chapters" class="course-chapter '+(i===active?'active':'')+'" '+(i===active||(!count&&i===0)?'open':'')+'><summary>'+info+'</summary><ol aria-label="'+esc(localizeValue(upstreamTitles[i]))+'">'+entries(rows)+'</ol></details>':'<div class="course-chapter pending"><div class="chapter-locked">'+info+'</div></div>'
  }).join('')+'</div></section>'+rehearsalCard()+workshopHub()+supportRibbon()+'<section><footer class="course-legal">'+courseGuideLink()+B('Об игре и лицензиях','about()','soft')+'</footer></section></main>'
}

function courseGuideLink(){
 const guides={"en":["Git practice guide","https://teohanki.github.io/branch-please/learn-git/"],"es":["Guía práctica de Git","https://teohanki.github.io/branch-please/es/learn-git/"],"fr":["Guide de pratique Git","https://teohanki.github.io/branch-please/fr/learn-git/"],"pt-BR":["Guia prático de Git","https://teohanki.github.io/branch-please/pt-br/learn-git/"],"ru":["Памятка по практике Git","https://teohanki.github.io/branch-please/ru/learn-git/"],"de":["Git-Übungsleitfaden","https://teohanki.github.io/branch-please/de/learn-git/"]}
 const key=Object.hasOwn(guides,uiLanguage)?uiLanguage:"en"
 const [label,url]=guides[key]
 return '<a class="course-guide-link" href="'+url+'" lang="'+key+'">'+label+'</a>'
}
