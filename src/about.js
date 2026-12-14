const aboutText = {
 ru: {
  name:'Русский', language:'Язык раздела', title:'Об игре', close:'Закрыть',
  intro:'Привет! Я Teo Hanki. В Branch, Please! можно практиковаться в Git прямо в браузере.',
  free:'Игра бесплатна, включая оба режима, награды и сертификат.',
  support:'Поддержать автора', note:'Если хочешь помочь мне развивать игру, можешь сделать добровольный взнос. Спасибо!',
  tab:'Ссылки откроются в новой вкладке.', legal:'Лицензии'
 },
 en: {
  name:'English', language:'Section language', title:'About the game', close:'Close',
  intro:'Hi, I’m Teo Hanki. I’m building Branch, Please! so you can practice Git in your browser.',
  free:'The game is free, including both modes, rewards and the certificate.',
  support:'Support the creator', note:'If you’d like to help me develop the game, you can make a donation. Thank you!',
  tab:'Links open in a new tab.', legal:'Licenses',
  photo:'Both backgrounds use the same photo, cropped, color-corrected, blurred and dithered.'
 },
 'zh-Hans': {
  name:'简体中文', language:'本页语言', title:'关于游戏', close:'关闭',
  intro:'你好，我是 Teo Hanki。我制作这款游戏，是为了让你可以直接在浏览器里练习使用 Git。',
  free:'游戏完全免费，包括两种模式、奖励和证书。',
  support:'支持作者', note:'如果你愿意支持我继续开发这款游戏，可以自愿捐款。谢谢！',
  tab:'链接将在新标签页中打开。', legal:'许可协议',
  photo:'两个背景均由同一张照片经过裁剪、调色、模糊和抖动处理而成。'
 },
 es: {
  name:'Español', language:'Idioma de esta sección', title:'Acerca del juego', close:'Cerrar',
  intro:'¡Hola! Soy Teo Hanki. Estoy creando este juego para que puedas practicar Git en tu navegador.',
  free:'El juego es gratis, incluidos los dos modos, las recompensas y el certificado.',
  support:'Apoyar al autor', note:'Si quieres ayudarme a seguir desarrollando el juego, puedes hacer una donación. ¡Gracias!',
  tab:'Los enlaces se abren en una pestaña nueva.', legal:'Licencias',
  photo:'Ambos fondos usan la misma foto con recorte, corrección de color, desenfoque y tramado.'
 },
 fr: {
  name:'Français', language:'Langue de cette rubrique', title:'À propos du jeu', close:'Fermer',
  intro:'Bonjour, je m’appelle Teo Hanki. Je crée ce jeu pour que tu puisses t’exercer à utiliser Git dans ton navigateur.',
  free:'Tout est gratuit, y compris les deux modes de jeu, les récompenses et le certificat.',
  support:'Soutenir l’auteur', note:'Si tu veux m’aider à poursuivre le développement du jeu, tu peux faire un don. Merci !',
  tab:'Les liens s’ouvrent dans un nouvel onglet.', legal:'Licences',
  photo:'Les deux fonds utilisent la même photo après recadrage, correction des couleurs, floutage et tramage.'
 },
 'pt-BR': {
  name:'Português (Brasil)', language:'Idioma desta seção', title:'Sobre o jogo', close:'Fechar',
  intro:'Oi! Sou Teo Hanki. Estou criando este jogo para você praticar Git no navegador.',
  free:'O jogo é gratuito, incluindo os dois modos, as recompensas e o certificado.',
  support:'Apoiar o autor', note:'Se quiser me ajudar a continuar desenvolvendo o jogo, você pode fazer uma doação. Obrigado!',
  tab:'Os links abrem em uma nova aba.', legal:'Licenças',
  photo:'Os dois fundos usam a mesma foto com recorte, correção de cor, desfoque e pontilhamento.'
 },
 de: {
  name:'Deutsch', language:'Sprache dieses Abschnitts', title:'Über das Spiel', close:'Schließen',
  intro:'Hallo, ich bin Teo Hanki. Ich entwickle dieses Spiel, damit du den Umgang mit Git im Browser üben kannst.',
  free:'Das Spiel ist kostenlos, einschließlich beider Spielmodi, der Belohnungen und des Zertifikats.',
  support:'Den Autor unterstützen', note:'Wenn du mir bei der Weiterentwicklung des Spiels helfen möchtest, kannst du etwas spenden. Danke!',
  tab:'Links öffnen sich in einem neuen Tab.', legal:'Lizenzen',
  photo:'Für beide Hintergründe wurde dasselbe Foto zugeschnitten, farbkorrigiert und mit Weichzeichnung und Dithering bearbeitet.'
 },
 ja: {
  name:'日本語', language:'このページの言語', title:'ゲームについて', close:'閉じる',
  intro:'こんにちは、Teo Hanki です。ブラウザで Git の操作を練習できるように、このゲームを作っています。',
  free:'ゲームは両モードとも無料で、報酬や修了証にも料金はかかりません。',
  support:'作者を応援する', note:'ゲームの開発を応援したい方は、こちらから寄付できます。ありがとうございます！',
  tab:'リンクは新しいタブで開きます。', legal:'ライセンス',
  photo:'どちらの背景にも、同じ写真をトリミングし、色補正、ぼかし、ディザリングを施して使用しています。'
 },
 id: {
  name:'Bahasa Indonesia', language:'Bahasa bagian ini', title:'Tentang permainan', close:'Tutup',
  intro:'Halo, saya Teo Hanki. Saya membuat permainan ini agar kamu bisa berlatih menggunakan Git langsung di peramban.',
  free:'Permainan ini gratis, termasuk kedua mode, hadiah, dan sertifikat.',
  support:'Dukung pembuat permainan', note:'Kalau kamu ingin membantu saya mengembangkan permainan ini, kamu bisa berdonasi. Terima kasih!',
  tab:'Tautan akan terbuka di tab baru.', legal:'Lisensi',
  photo:'Kedua latar memakai foto yang sama setelah pemotongan, koreksi warna, pemburaman, dan dithering.'
 },
 tr: {
  name:'Türkçe', language:'Bu bölümün dili', title:'Oyun hakkında', close:'Kapat',
  intro:'Merhaba, ben Teo Hanki. Tarayıcında Git pratiği yapabilmen için bu oyunu geliştiriyorum.',
  free:'Oyun, her iki oyun modu, ödüller ve sertifika ücretsiz.',
  support:'Geliştiriciye destek ol', note:'Oyunu geliştirmeme yardımcı olmak istersen bağış yapabilirsin. Teşekkürler!',
  tab:'Bağlantılar yeni sekmede açılır.', legal:'Lisanslar',
  photo:'Her iki arka plan için aynı fotoğraf kırpıldı, renkleri düzeltildi ve fotoğrafa bulanıklaştırma ve titreme (dithering) uygulandı.'
 }
}

let aboutLang = 'ru'
function about(lang = aboutLang) {
 const switching = !!dlg.querySelector('.about select') && dlg.open
 if (Object.hasOwn(aboutText, lang)) aboutLang = lang
 const t = aboutText[aboutLang]
 const choices = languageOrder.filter(code=>Object.hasOwn(aboutText,code)).map(code=>[code,aboutText[code]]).map(([code,copy]) =>
  `<option value="${code}" lang="${code}" ${code===aboutLang?'selected':''}>${esc(copy.name)}</option>`).join('')
 const services = [
  ['Boosty','https://boosty.to/teohanki/donate'],
  ['lava.top','https://app.lava.top/teohanki']
 ]
 if (aboutLang !== 'ru') services.reverse()
 const links = services.map(([name,url]) =>
  `<a href="${url}" rel="noopener noreferrer" target="_blank" aria-describedby="about-tab">${name} <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 13 13 3M4 3h9v9"/></svg></a>`).join('')
 pop(`<span lang="${aboutLang}">${esc(t.title)}</span>`, `
  <div class="about" lang="${aboutLang}">
   <label>${esc(t.language)}<select onchange="about(this.value)">${choices}</select></label>
   <p>${esc(t.intro)}</p><p>${esc(t.free)}</p>
   <h3>${esc(t.support)}</h3>
   <p>${esc(t.note)}</p>
   <div class="about-links">${links}</div>
   <small id="about-tab">${esc(t.tab)}</small>
   ${credits}
   ${B(esc(t.legal),'aboutLicenses()','soft')}
  </div>`)
 if (t.photo) {
  const box = dlg.querySelector('.credits')
  const [photo,license] = box.querySelectorAll('a')
  box.replaceChildren(t.photo+' ',photo,', Michael Jastremski · ',license)
 }
 const close = dlg.querySelector('.row button')
 close.lang = aboutLang
 close.setAttribute('aria-label',t.close)
 dlg.scrollTop = 0
 if (switching) dlg.querySelector('select').focus()
 else close.focus()
}

function aboutLicenses() {
 licenses()
 const t = aboutText[aboutLang]
 const title = dlg.querySelector('#pop')
 title.lang = aboutLang
 title.textContent = t.legal
 const close = dlg.querySelector('.row button')
 close.lang = aboutLang
 close.setAttribute('aria-label',t.close)
 dlg.querySelector('pre').lang = 'en'
 dlg.scrollTop = 0
 close.focus()
}

function support(){
 const t=aboutText[uiLanguage]||aboutText.en
 const services=uiLanguage==='ru'?[['Boosty','https://boosty.to/teohanki/donate'],['lava.top','https://app.lava.top/teohanki']]:[['lava.top','https://app.lava.top/teohanki'],['Boosty','https://boosty.to/teohanki/donate']]
 const links=services.map(([name,url])=>'<a href="'+url+'" rel="noopener noreferrer" target="_blank">'+name+'<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 13 13 3M5 3h8v8"/></svg></a>').join('')
 pop(esc(t.support),'<section class="about support-panel"><div class="support-modal-note"><span class="support-modal-mark" aria-hidden="true">'+ic('heart')+'</span><div><p>'+esc(t.note)+'</p><p class="support-free">'+esc(t.free)+'</p></div></div><div class="about-links">'+links+'</div><small>'+esc(t.tab)+'</small></section>','support')
}
