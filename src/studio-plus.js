/* A compact field instrument for the lessons where Git's three copies are the task. */
function indexMeter(){
 if(page<40||page>44||done)return ''
 const modified=dirty().length, stagedCount=staged().length
 const entries=[
  ['Файл',modified?formatUi('Вне индекса: {count}',{count:modified}):'Нет правок вне индекса',modified?'work':'same'],
  ['Индекс',stagedCount?formatUi('Подготовлено: {count}',{count:stagedCount}):'Пока ничего не подготовлено',stagedCount?'ready':'same'],
  ['История',headOid?'Текущая версия: '+short(headOid):'Пока нет коммитов',headOid?'snapshot':'same']
 ]
 return '<dl class="index-meter" aria-label="Состояние файлов и истории" data-index-meter>'+entries.map(([key,label,phase])=>'<div data-phase="'+phase+'"><dt>'+esc(key)+'</dt><dd>'+esc(label)+'</dd></div>').join('')+'</dl>'
}
function supportRibbon(){
 return '<section class="support-ribbon" aria-label="Поддержка проекта"><div class="support-ribbon-mark" aria-hidden="true">'+ic('heart')+'</div><div><h2>Поддержать Branch, Please!</h2><p>Все уроки бесплатны. Донат помогает развивать игру и добавлять практику.</p></div>'+
 B('Поддержать проект','support()','support-ribbon-button','data-support-ribbon')+'</section>'
}
