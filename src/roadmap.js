const courseOrder=[1,2,3,13,15,16,4,5,6,7,8,9,10,11,17,14,18,12]
const chapterLessons=[[1,15],[2,3,13,16],[7],[4,9],[5,6],[11,17],[7,14],[8,10,18],[12]]
const coursePlan = [
 ['Файлы и терминал','Открой папку проекта. Найди файл с пробелами в имени, измени его и проверь, где сохранилась правка.','Пути, команды, аргументы, кавычки и флаги'],
 ['Локальный проект','Создай репозиторий. Подготовь к коммиту одну из двух правок в файле. Проверь, что личные файлы остались за пределами коммита.','init, config, status, diff, add, commit, .gitignore'],
 ['История изменений','Найди коммит, в котором изменилось расписание. Сравни его с предыдущей версией и верни одну строку.','log, show, diff, restore'],
 ['Ветки','Отложи незаконченные правки. Создай ветку от старого коммита и сохрани работу, прежде чем вернуться в основную ветку.','HEAD, branch, switch, stash'],
 ['Слияние и конфликты','Предскажи, понадобится ли новый коммит при слиянии. Если две правки затронули одну строку, сохрани обе договорённости.','merge, fast-forward, merge --abort'],
 ['Работа в команде','Получи изменения коллеги и выясни, почему Git отклонил отправку. Объедини работу и подготовь запрос на проверку в GitHub.','clone, fetch, pull, push, удалённые ветки'],
 ['Исправление ошибок','Отмени опубликованное изменение, сохранив общую историю. Найди потерянный локальный коммит и верни на него ссылку.','restore, revert, reset, reflog'],
 ['Правка истории','Перенеси исправление в другую ветку. Приведи в порядок локальные коммиты и проверь, как изменились их идентификаторы.','commit --amend, cherry-pick, rebase'],
 ['Итоговый проект','Внеси правку в незнакомый проект. Учти работу коллеги, исправь ошибку и докажи, что ни одна нужная правка не потерялась.','Самостоятельная работа и повтор на другом проекте']
]

function openCourseMap(){
 const labels=['Файлы','Проект','История','Ветки','Слияние','Команда','Ошибки','Правки','Итог']
 const nodes=coursePlan.map(([title],i)=>B(
  '<span>'+lessonSymbol(i)+'</span><b>'+(i+1)+' · <span>'+esc(localizeValue(labels[i]))+'</span></b>',
  'chooseChapter('+i+')','chapter','aria-label="'+(i+1)+'. '+esc(localizeValue(title))+'" aria-controls="chapter-info"')).join('')
 pop('Карта курса',`<div class="course-atlas">
  <div class="route-grid" role="group" aria-label="Выбери главу">${nodes}</div>
  <div id="chapter-info" aria-live="polite"></div></div>
  <small class="atlas-note">Открой доступные уроки прямо с карты. Темы без задания ещё в разработке.</small>`)
 chooseChapter(0)
}

function chooseChapter(i){
 const [title,task,topics]=coursePlan[i]
 dlg.querySelectorAll('.chapter').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)))
 const open=chapterLessons[i]
 const entries=open.map(n=>B(esc(formatUi(s.done[n-1]?'Пройдено · {lesson}':'Открыть · {lesson}',{lesson:localizeValue(lessons[n-1])})),'dlg.close();go('+n+')','soft','data-lesson="'+n+'"')).join('')
 $('#chapter-info').innerHTML=localizeMarkup(`<div class="eyebrow">${formatUi('Глава {current} / {total}',{current:'0'+(i+1),total:'09'})}</div>
  <h3>${title}</h3><p>${task}</p><small>${topics}</small><div class="chapter-available">${entries||'<span>Практика этой главы пока не готова.</span>'}</div>`)
}

// Pixel silhouettes share a 20-unit grid. Their cutouts use the same palette as the sky.
function lessonSymbol(i){
 const [shape,cut]=[
  ['M3 1h10v2h2v2h2v14H3z','M12 2v5h5M6 9h8v2H6zM6 13h5v2H6z'],
  ['M2 3h7v2h9v4H2zM1 10h18v5h-2v3H3v-3H1z','M6 12h8v2H6z'],
  ['M1 5h4V3h10v2h4v11h-4v2H5v-2H1z','M7 6h6v2h2v5h-2v2H7v-2H5V8h2zM8 9v3h4V9z'],
  ['M2 1h6v6H6v4h4V9h3V7h-2V1h7v6h-2v4h-3v2H6v1h2v5H2v-5h2V7H2z','M4 3h2v2H4zM13 3h3v2h-3zM4 16h2v1H4z'],
  ['M1 1h6v6H5v2h10V7h-2V1h6v6h-2v5h-6v1h2v6H7v-6h2v-1H3V7H1z','M3 3h2v2H3zM15 3h2v2h-2zM9 15h2v2H9z'],
  ['M2 3h6v6H2zM12 3h6v6h-6zM0 13h2v-2h6v2h4v-2h6v2h2v5H0z','M9 13h2v5H9z'],
  ['M1 3h3v3h3V4h10v2h2v10h-2v2H7v-3h9V7H8v2H5v2H1z','M3 8h2v1H3z'],
  ['M2 14h2v-2h2v-2h2V8h2V6h2V4h2V2h3v2h2v3h-2v2h-2v2h-2v2h-2v2H9v2H7v2H2z','M5 14h2v2H5zM12 6h2v2h-2zM14 8h2v2h-2z'],
  ['M3 1h14v11H6v7H3z','M6 3h3v3H6zM9 6h3v3H9zM12 3h3v3h-3z'],
  ['M1 3h6v6H6v5h7v-2l6 4-6 4v-3H3V9H1z','M3 5h2v2H3z'],
  ['M1 3h7v7H1zM12 9h7v7h-7zM5 10h3v3h4v2H5z','M3 5h3v3H3zM14 11h3v3h-3z'],
  ['M1 3h7v7H1zM9 10h10v7H9zM3 9h3v7h6v2H3z','M3 5h3v3H3zM11 12h6v3h-6z'],
  ['M2 3h16v14H2z','M5 6h10v2H5zM5 11h7v2H5z'],
  ['M2 2h13v3h3v10h-3v3H2z','M4 13h8v2H4zM7 5h5v2H9v2H7V7H5V5z'],
  ['M1 3h8v2h10v12H1z','M4 8h4v2H6v2h2v2H4v-2H2v-2h2zM10 12h6v2h-6z'],
  ['M2 2h16v16H2z','M9 5h2v4h4v2h-4v4H9v-4H5V9h4z'],
  ['M1 2h18v13H9l-5 4v-4H1z','M4 5h12v2H4zM4 10h7v2H4z'],
  ['M2 4h9v3h3V4h4v4h-3v3h-3v3H9v3H2z','M4 7h3v7H4zM10 9h2v2h-2z']
 ][i]||['M2 3h16v14H2z','M5 6h10v2H5zM5 11h7v2H5z']
 return `<svg aria-hidden="true" viewBox="0 0 20 20" class="lesson-art"><path fill="currentColor" d="${shape}"/><path fill-rule="evenodd" d="${cut}"/></svg>`
}

function extraCourseRows(ids){
 return ids.map(n=>'<div class="course-row">'+
  B('<span class="extra-icon">'+ic(s.done[n-1]?'ok':n>=22?'file':'hist')+'</span><span>'+esc(lessons[n-1])+'</span>','go('+n+')','lesson','data-extra-lesson="'+n+'"')+
  (s.done[n-1]?B('Повторить урок','replayLesson('+n+')','replay-course','data-extra-replay="'+n+'"'):'')+'</div>').join('')
}
function course(){return upstreamCourse()}
