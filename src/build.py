from pathlib import Path
import html
import base64
import re
import json
d=Path(__file__).parent
read=lambda f:(d/f).read_text()
app='\n'.join(read(n+'.js') for n in ('upstream-files','upstream-branches','upstream-merge','upstream-index','upstream-remotes','upstream-rewrite','upstream-repair','upstream-workflow-search','upstream-stash','upstream-tags','upstream-free','upstream-course','workshop','base','repo','remote','final','partial-stage','patch-lesson','recovery','paths-lesson','first-repo','review-lesson','amend-lesson','sandbox-lesson','extra-lessons','restore-lessons','upstream-intro','award','locale','about','terminal','graph','roadmap','learning-flow','lesson-missions','learning-help','coach','welcome','firstrun','signal','studio-plus','fieldnotes','course-search','rehearsal','paper-desk','mission-guide','lesson-studio','celebration','workspace'))
# Reuse the standalone design. Demo identity and date never enter the active certificate.
certificate=re.search(r'<svg id="paper".*?</svg>',read('certificate.html'),re.S).group(0)
certificate=certificate.replace('id="paper"','id="award-paper"').replace('aria-labelledby="heading description"','aria-labelledby="award-heading award-desc"')
certificate=re.sub(r'<title id="heading">.*?</title>','<title id="award-heading">Сертификат курса «Практика Git»</title>',certificate)
certificate=re.sub(r'<desc id="description">.*?</desc>','<desc id="award-desc"></desc>',certificate)
certificate=re.sub(r'<rect x="969"[^>]+/>\s*<text x="1038"[^>]+>ОБРАЗЕЦ</text>','',certificate)
certificate=certificate.replace('letter-spacing="-2">Имя участника','id="award-person" letter-spacing="-2">').replace('>Дата завершения',' id="award-date">')
certificate=certificate.replace('завершила все обязательные задания курса','Все обязательные задания курса пройдены')
certificate=certificate.replace('<g fill="none" stroke="#203f4b" stroke-width="3">','<text x="594" y="670" fill="#172834" text-anchor="middle" font-family="Arial, sans-serif" font-size="21">Ветки · Слияние · Общая история · Восстановление</text><text x="594" y="709" fill="#172834" text-anchor="middle" font-family="Arial, sans-serif" font-size="18">Символический сертификат, не подтверждает квалификацию</text><g fill="none" stroke="#203f4b" stroke-width="3">')
locales={}
for path in sorted((d/'locales').glob('*.json'),key=lambda p:(2 if p.stem.endswith('-module-supplement') else 1 if p.stem.endswith('-feedback') else 0,p.name)):
 code=path.stem.removesuffix('-module-supplement').removesuffix('-feedback').removesuffix('-paper-desk')
 pairs=json.loads(path.read_text())
 if not isinstance(pairs,dict):
  raise ValueError(f'Invalid locale: {code}')
 locales.setdefault(code,{}).update(pairs)
for code,pairs in locales.items():
 if not isinstance(pairs,dict) or not all(isinstance(k,str) and k.strip() and isinstance(v,str) and v.strip() for k,v in pairs.items()):
  raise ValueError(f'Invalid locale: {code}')
 for original,translated in pairs.items():
  format_tokens=lambda s:sorted(re.findall(r'\{[A-Za-z]+\}',s))
  if format_tokens(original)!=format_tokens(translated):
   raise ValueError(f'{code}: placeholder mismatch in {original!r}')
locale_markup='<template id="interface-locales">'+html.escape(json.dumps(locales,ensure_ascii=False))+'</template>'
out=read('frame.html').replace('@@app@@',app).replace('@@locales@@',locale_markup).replace('@@css@@','\n'.join(read(n+'.css') for n in ('workspace','about','graph','roadmap','play','refinement','home','studio','branch-please','cloudline','nightshift','firstrun','signal','editorial','studio-plus','fieldnotes','catalogue','atelier-lesson','rehearsal','paper-desk','copy-focus','mission-guide','lesson-finish','flight','lesson-studio','airmail'))).replace('@@vendor@@',read('vendor.js').replace('</script','<\\/script')).replace('</body>', '<template id="licenses">'+html.escape(read('licenses.txt'))+'</template><template id="certificate-design">'+certificate+'</template></body>')
art=d/'assets/Aerogram.webp'
(d/'index.html').write_text(out.replace('##font##',base64.b64encode((d/'assets/Manrope.woff').read_bytes()).decode()).replace('@@signal_art@@',base64.b64encode(art.read_bytes()).decode('ascii') if art.exists() else ''))
