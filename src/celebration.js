/* Two light paper volleys over the result card. Nothing intercepts input. */
const finishPalette=['#f96f46','#edaa35','#375ccc','#638bdc','#218b82','#ee9ca4','#f3d37e']
function celebrateFinish(card){
 if(!card||!uiMotion()||typeof card.animate!=='function')return
 const heading=card.querySelector('.finish-heading')
 if(!heading)return
 const layer=document.createElement('span')
 layer.className='finish-confetti'
 layer.setAttribute('aria-hidden','true')
 const width=heading.getBoundingClientRect().width
 if(width<60)return
 const narrow=innerWidth<=480
 const pieces=narrow?64:104
 const ceiling=narrow?90:135
 const bottom=narrow?146:200
 const animations=[]
 let seed=0x5c21aa98^page
 const unit=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296}
 layer.style.setProperty('--splash-up',ceiling+'px')
 layer.style.setProperty('--splash-down',bottom+'px')
 heading.append(layer)
 for(let i=0;i<pieces;i++){
  const shape=document.createElement('i'),left=i%2===0
  const side=left?1:-1
  const origin=width*(left?.13:.87)+unit()*14-7
  const x=side*width*(.08+unit()*.72),y=ceiling*(.40+unit()*.52)
  const fallout=bottom*(.46+unit()*.44),wobble=unit()*34-17
  const size=5+unit()*(narrow?5:8),tilt=(unit()-.5)*95
  const spin=(unit()<.52?-1:1)*(150+unit()*350)
  const prism=i%6
  shape.className=prism===0?'round':prism===1?'ticket':prism===2?'thread':prism===3?'curl':''
  shape.style.cssText='--piece:'+finishPalette[i%finishPalette.length]+';--size:'+size+'px;--paper-origin:'+origin+'px'
  layer.append(shape)
  const f=(xx,yy,t,s=.9,flip=0)=>'translate3d('+Math.round(xx)+'px,'+Math.round(yy)+'px,0) rotate('+Math.round(t)+'deg) rotateY('+flip+'deg) scale('+s+')'
  const a=shape.animate([
   {transform:f(0,0,tilt,.45),opacity:0,offset:0},
   {transform:f(x*.16,-y*.64,tilt+spin*.15,.9,34),opacity:.92,offset:.12},
   {transform:f(x*.44,-y,tilt+spin*.38,1,118),opacity:.98,offset:.32},
   {transform:f(x*.72+wobble*.5,-y*.31,tilt+spin*.64,.91,213),opacity:.90,offset:.58},
   {transform:f(x*.91-wobble,fallout*.41,tilt+spin*.88,.8,278),opacity:.72,offset:.79},
   {transform:f(x+wobble,fallout,tilt+spin,.72,371),opacity:0,offset:1}
  ],{duration:1060+unit()*500,delay:(i<Math.ceil(pieces*.62)?0:145)+unit()*168,easing:'linear',fill:'both'})
  a.id='versions-ui'
  // Cancelled or finished pieces must not wait at the origin for the last flight.
  const discard=()=>shape.remove()
  animations.push(a.finished.then(discard,discard))
 }
 Promise.allSettled(animations).then(()=>layer.remove())
}
