/* A short paper burst next to the result, not a blocking overlay. */
const finishPalette=['#ff8156','#e6af56','#7395ca','#7a92a9','#c9a883']
function celebrateFinish(card){
 if(!card||!uiMotion()||typeof card.animate!=='function')return
 const heading=card.querySelector('.finish-heading')
 if(!heading)return
 const layer=document.createElement('span')
 layer.className='finish-confetti'
 layer.setAttribute('aria-hidden','true')
 const anchor=heading.querySelector('#finish-status svg')?.getBoundingClientRect()
 const frame=heading.getBoundingClientRect()
 layer.style.setProperty('--burst-y',Math.max(14,(anchor?.top??frame.top)-frame.top+(anchor?.height??28)/2)+'px')
 heading.append(layer)
 const pieces=innerWidth<=480?15:23,animations=[]
 const range=Math.min(315,Math.max(115,frame.width*.55))
 for(let i=0;i<pieces;i++){
  const shape=document.createElement('i'),turn=i%2?1:-1
  const spread=(i*41%103)/102
  const travel=31+spread*range
  const lift=20+(i*19%48)
  const size=4+(i*5%7)+i%4
  shape.style.cssText='--piece:'+finishPalette[i%finishPalette.length]+';--size:'+size+'px'
  if(i%4===0)shape.className='round'
  else if(i%4===1)shape.className='ticket'
  else if(i%4===2)shape.className='thread'
  layer.append(shape)
  const a=shape.animate([
   {transform:'translate(0,0) rotate(0deg) scale(.5)',opacity:0},
   {transform:'translate('+Math.round(travel*.55)+'px,'+(-lift)+'px) rotate('+turn*(56+i*8)+'deg) scale(1)',opacity:.91,offset:.46},
   {transform:'translate('+Math.round(travel)+'px,'+(32+i%6*7)+'px) rotate('+turn*(146+i*11)+'deg) scale(.82)',opacity:0}
  ],{duration:620+(i*37%180),delay:i%5*11,easing:'cubic-bezier(.18,.48,.26,1)'})
  a.id='versions-ui';animations.push(a.finished)
 }
 Promise.allSettled(animations).then(()=>layer.remove())
}
