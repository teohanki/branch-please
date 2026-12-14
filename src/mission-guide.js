/* Each entry points at an action area. Following it never records a move or solves a task. */
const missionGuide={
 8:['Выбери точку в ветке invite и прочитай ее изменения. Ищи строку о пропуске.','history','.gitNode'],
 12:['Открой список проверок и сравни обе правки с состоянием выпуска.','files','[data-rehearsal-check]'],
 13:['Прочитай «Было» и «Стало». Реши, касается ли показанная правка времени встречи.','files','.patch-question h2'],
 17:['Сравни proposal с main. Сначала узнай, какие файлы увидит коллега.','files','[data-review=compare]'],
 22:['В «Файлах» найди панель восстановления. Вернуть нужно только удаленный файл.','files'],
 23:['В «Истории» выбери раннюю версию и прочитай текст. Не переключай ветку ради просмотра.','history','.gitNode'],
 26:['Нажми «Включить Git». Содержимое файла не изменится.','files','.intro-lab button.main'],
 27:['В терминале после $ набери команду для создания репозитория и нажми Enter. Сам знак $ не вводи.','terminal','#cmd'],
 30:['Открой предметы в комнате. Удаляй только те, в описании которых есть паутина.','files'],
 31:['Сначала прочитай описание кровати: там указан цвет для двух новых предметов.','files'],
 32:['Открой точки на графе и сравни, как менялось число монет.','history','.gitNode'],
 33:['Открой коммиты по очереди. Ищи последний момент, когда ребенок был в безопасности.','history','.gitNode'],
 34:['Открой по одному коммиту из каждой истории и найди событие для каждой ветки.','history','.gitNode'],
 35:['Найди точку дня рождения. Сравни: открыть сам коммит и перейти в ветку не одно и то же.','history','.gitNode'],
 36:['Выбери конец каждого маршрута и прочитай, во сколько ты пришел.','history','.gitNode'],
 37:['Сравни снимки кофе и багета, прежде чем передвигать ветки.','history','.gitNode'],
 38:['Начни со слияния одной недостающей ветки. Потом проверь, какое событие еще не попало в итог.','files','.merge-actions button'],
 40:['Сравни промежуточные события двух веток. Итоговый файл в них одинаковый, но порядок событий разный.','history','.gitNode'],
 41:['Найди свечу в рабочей папке. Подготовь файл, чтобы Git взял его в первый коммит.','files'],
 42:['Открой редактор свечи и измени ее содержимое. После этого сравни файл с индексом.','files','.branch-editor textarea'],
 43:['В индексе уже три свечи. Сними с подготовки две лишние, не меняя рабочие файлы.','files'],
 44:['Выбери один предмет. Измени и сохрани его отдельно, прежде чем переходить к следующему.','files'],
 45:['Сначала получи строку друга. Только потом допиши свою, чтобы не потерять его изменения.','files'],
 46:['Посмотри, какой навес у тебя и у друга. Сохрани свою правку перед объединением.','files'],
 47:['Посмотри на три конца веток: какие события должны оказаться в одной цепочке?','history','.gitNode'],
 48:['Прочитай названия четырех коммитов и отметь, какой шаг сейчас идет не по порядку.','history','.gitNode'],
 49:['Посмотри файл numbers. Отмена локального коммита должна оставить его текст доступным для правки.','files'],
 50:['На графе найди коммит с плохой строкой. Более свежую хорошую правку не отменяй.','history','.gitNode'],
 51:['Открой журнал перемещений HEAD: обычный граф не покажет, где ты был только что.','files'],
 52:['Начни в отдельной ветке. Перед запросом на проверку сравни ее с основной.','files'],
 53:['Выбери снимок в «Истории». Во «Файлах» открой его содержимое и проверь, был ли ключ в кармане.','files'],
 54:['Сравни рабочий рецепт и последний коммит: мука есть только в рабочем файле.','files'],
 55:['Найди отложенную правку в списке черновиков. Верни ее в текущий рецепт.','files'],
 56:['Начни со списка черновиков. Удаление черновика не должно менять сохраненный рецепт.','files'],
 57:['Открой список черновиков. Правка должна вернуться в новую ветку, а не в main.','files'],
 58:['Начни с возврата черновика. Если Git остановится, прочитай обе версии рецепта.','files'],
 59:['Выбери точку на графе. Метка даст ей имя, но не передвинет ветку.','history','.gitNode'],
 60:['Посмотри, где стоят метки. Убрать нужно метки, а не сами коммиты.','history','.gitNode'],
 61:['Найди коммит «Возможность 2» по сообщению, а не по позиции текущей ветки.','history','.gitNode'],
 62:['Сначала посмотри, какие метки у тебя и у друга. Получение меток не передвинет ветку.','files'],
 63:['Создай учебный файл и попробуй сделать коммит. Здесь можно пробовать без оценки.','files'],
 64:['Открой файлы и попробуй получить изменения друга. Сверь, появилась ли его версия в истории.','files'],
 65:['Открой историю с тремя снимками. Выбери один и посмотри, что в нем изменилось.','history','.gitNode'],
 66:['Посмотри, какие файлы Git пока отслеживает. Начни с правила в .gitignore.','files'],
 67:['Посмотри метки origin на графе и найди ветку, с которой локальная review должна сравниваться.','history','.gitNode'],
}
function guideNow(){
 if(page===24)return ['Впиши свою причину под анкетой и нажми «Записать строку».','files','#intro-line']
 if(page===25){
  return introLab.open===introLast
   ?['Ты открыл самую свежую копию. Напиши любую короткую фразу в поле под анкетой и нажми «Записать строку».','files','#intro-line']
   :['Сравни время на карточках. Нажми на ту, где время самое позднее.','files','.explorer-grid .explorer-file']
 }
 if(page===28){
  if(!introLab.first)return ['Сохрани первый снимок, пока в стакане вода. Править файл пока не нужно.','files','.intro-lab .main']
  const changed=dirty().length||staged().length
  return changed?['Файл уже изменился. Нажми «Сделать снимок», чтобы сохранить новую версию в истории.','files','.intro-lab > button.main']
   :['Напиши, что теперь в стакане, и запиши строку. Это изменит файл, но не первый снимок.','files','#intro-line']
 }
 if(page===29){
  if(!introLab.pulled)return ['Нажми «Получить список преподавателя». Сначала нужна его последняя версия.','files','.intro-lab button.main']
  if(headOid!==introLab.teacherTip)return ['Твой коммит готов. Отправь список, чтобы обновить общую копию.','files','.intro-lab button.main']
  return dirty().length||staged().length?['Сохрани обновленный список в коммите.','files','.intro-lab > button.main']:['Допиши любое вымышленное имя в список и запиши строку.','files','#intro-line']
 }
 if(page===39){
  const q=routeMergeLab
  if(q.pending){
   if(q.draft!==null)return ['Правка пока только в редакторе. Сверь оба варианта и запиши итог в файл.','files','#merge-route-file']
   if(q.pending.edited&&marker.test(q.copy))return ['В файле остались маркеры Git. Удали строки с <<<<<<<, ======= и >>>>>>>, проверь текст и снова запиши файл.','files','#merge-route-file']
   if(q.pending.staged)return ['Исправление в индексе. Нажми «Завершить слияние».','files','.merge-actions button.main']
   if(q.pending.edited&&q.draft===null)return ['Текст записан. Нажми «Подготовить правку», чтобы включить его в слияние.','files','.merge-actions button']
   return ['Сравни оба варианта. Удали маркеры Git и лишний завтрак. Оставь строку о работе и запиши файл.','files','#merge-route-file']
  }
  return [Object.values(q.tips).includes(headOid)?'Первая версия уже в main. Объедини ее со второй: Git покажет, где они пересеклись.':'Выбери любую из двух веток и начни слияние.','files','.merge-actions button']
 }
 if(page>=41&&page<=44)return indexMissionNow()
 if(page===45||page===46)return remoteMissionNow()

 return missionGuide[page]
}
function remoteMissionNow(){
 const q=routeRemoteLab,pending=q.pending
 const pull='[data-action-title="Получить от друга"]',push='[data-action-title="Отправить другу"]'
 const save='#rr-message',edit='#remote-route-file'
 if(page===46){
  if(pending){
   if(pending.staged)return ['Согласованный текст уже подготовлен. Заверши слияние, чтобы сохранить обе истории.','files','[data-action-title="Завершить слияние"]']
   if(pending.edited&&q.draft===null&&!marker.test(q.copy)&&rrCompromise(q.copy))return ['Текст записан. Подготовь исправление, чтобы Git взял его в коммит слияния.','files','[data-action-title="Подготовить правку"]']
   return ['Git остановился: вы изменили одну строку по-разному. Оставь в редакторе один согласованный вариант и запиши файл.','files',edit]
  }
  if(!q.local)return ['Сначала сохрани свое предложение в коммите. Так у тебя останется своя версия перед объединением.','files',save]
  if(headOid===q.local)return ['Твоя версия сохранена. Получи версию друга, чтобы начать объединение.','files',pull]
  return ['Обе истории уже в твоем коммите. Отправь его другу: у него файл пока не изменился.','files',push]
 }
 if(headOid===q.first||headOid===q.third)return [q.third?'Друг дописал четвертую строку. Получи ее, прежде чем добавлять пятую.':'У друга две строки, у тебя одна. Нажми «Получить от друга».','files',pull]
 if(headOid===q.second||headOid===q.fourth)return dirty().length||staged().length?
  ['Строка есть в рабочем файле. Сохрани ее в коммите, иначе друг не получит правку.','files',save]:
  ['Версия друга уже у тебя. Допиши одну строку в конце, не стирая предыдущие.','files',edit]
 return ['Твоя строка в коммите, но пока только у тебя. Нажми «Отправить другу».','files',push]
}
function indexMissionNow(){
 const q=routeIndexLab,name=q.name,f=view.find(entry=>entry.file===name)
 const prepared=staged()
 const prepare='[data-action-title="Подготовить правку"]',unstage='[data-action-title="Снять с подготовки"]'
 const message='#ri-message',editor='#ri-editor'
 const edit=['Измени текст в редакторе и нажми «Записать в файл». Так ты меняешь файл, но не коммит.','files',editor]
 if(q.retry)return ['Снимок не соответствует заданию. Можешь открыть его в истории или начать попытку заново.','files','.branch-lab > button.main']
 if(page===43){
  const red=prepared.some(entry=>entry.file==='red_candle')
  const extra=prepared.filter(entry=>entry.file!=='red_candle')
  if(extra.length){
   if(extra.some(entry=>entry.file===name))return ['Этот файл не должен попасть в коммит. Сними его с подготовки: рабочая правка останется.','files',unstage]
   return ['Кроме красной свечи в индексе есть другие. Выбери одну из лишних, чтобы снять ее с подготовки.','files','[data-index-file][title="'+extra[0].file+'"]']
  }
  if(!red)return name==='red_candle'?['Подготовь красную свечу. Остальные файлы пока не трогай.','files',prepare]:
   ['Выбери красную свечу. Только ее версия нужна в коммите.','files','[data-index-file][title="red_candle"]']
  return ['В индексе только красная свеча. Напиши, что изменилось, и сохрани коммит.','files',message]
 }
 if(page===44&&!q.allChanged){
  if(f&&!f.dirty&&!f.staged)return edit
  const untouched=view.find(entry=>!entry.dirty&&!entry.staged)
  return ['Сначала измени все три предмета. Выбери следующий, который еще не редактировал.','files',untouched?'[data-index-file][title="'+untouched.file+'"]':'[data-index-file]']
 }
 if(page===44&&prepared.length>1){
  return prepared.some(entry=>entry.file===name)?
   ['Для одного коммита оставь в индексе один файл. Сними с подготовки одну из лишних правок.','files',unstage]:
   ['В индексе несколько правок. Выбери одну из них, чтобы снять ее с подготовки.','files','[data-index-file][title="'+prepared[0].file+'"]']
 }
 if(f?.dirty)return [f.staged?'Рабочий файл и индекс теперь отличаются. Подготовь свежую версию, если хочешь сохранить именно ее.':'Рабочий файл готов. Нажми «Подготовить правку», чтобы эта версия попала в коммит.','files',prepare]
 if(prepared.length)return ['Версия уже в индексе. Введи короткое сообщение и нажми «Сохранить коммит».','files',message]
 if(page===44){
  const pending=dirty()[0]
  return ['Выбери следующий измененный предмет и подготовь только его.','files',pending?'[data-index-file][title="'+pending.file+'"]':'[data-index-file]']
 }
 return page===42?edit:missionGuide[page]
}
function focusMission(){
 const step=guideNow();if(!step||done)return
 const [,surface,selector]=step
 if(deskView!==surface)selectDesk(surface)
 const panel=$('#desk-panel-'+surface)
 if(!panel)return
 const target=[...panel.querySelectorAll(selector||'[data-mission-target]')].find(el=>!el.disabled&&el.offsetWidth&&el.offsetHeight)||panel
 $('.mission-target')?.classList.remove('mission-target')
 target.classList.add('mission-target')
 target.focus({preventScroll:true})
 const area=target.closest('.intro-entry')||target
 area.scrollIntoView({block:area===target?'nearest':'center',behavior:uiMotion()?'smooth':'instant'})
 playUiMotion(target,[{outlineOffset:'7px'},{outlineOffset:'3px'}],260)
}
function missionNext(){
 const step=guideNow()
 if(!step||done)return ''
 const label=['#intro-line','#merge-route-file','#ri-editor','#ri-message','#rr-message','#remote-route-file'].includes(step[2])?'К полю ответа':step[2]==='#cmd'?'Открыть терминал':step[1]==='history'?'Показать историю':page===25?'Показать карточки':step[2]?'Показать, где начать':'К рабочей области'
 return '<div class="mission-next"><div class="mission-next-text" role="status" aria-atomic="true"><h3>Следующий шаг</h3><p>'+esc(step[0])+'</p></div>'+
  B(label+' '+ic('next'),'focusMission()','mission-locate','data-mission-locate')+'</div>'
}
function missionSuccess(){
 if(done)return ''
 const copy={
 24:'После записи ты увидишь, что случилось с единственной копией. Личные файлы останутся на месте.',
 25:'Зачет, когда новая строка записана в копии с самым поздним временем.',
 27:'Зачет, когда в папке появился репозиторий. Коммит пока не нужен.',
 28:'Зачет, когда в истории два разных снимка: до правки и после.',
 39:'Зачет, когда в main один коммит слияния, а в файле остались завтрак и строка о работе.'
 }[page]||studioCheck()||(page>=63&&page<=65?'В песочнице нет условий зачета. Можно пробовать в любом порядке.':'')
 return copy?'<details class="mission-success"><summary>Как понять, что готово</summary><p>'+esc(copy)+'</p></details>':''
}
