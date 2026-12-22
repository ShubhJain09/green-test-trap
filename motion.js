const bar=document.querySelector('header')
function pin(){bar.classList.toggle('compact',window.scrollY>44)}
pin()
window.addEventListener('scroll',pin,{passive:true})
const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
function follow(el,update){
 let frame
 el.addEventListener('pointermove',e=>{
  if(!motion.matches||e.pointerType==='touch')return
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
   const b=el.getBoundingClientRect()
   update((e.clientX-b.left)/b.width-.5,(e.clientY-b.top)/b.height-.5)
  })
 })
 el.addEventListener('pointerleave',()=>{cancelAnimationFrame(frame);update(0,0)})
}
follow($('art'),(x,y)=>{
 let st=$('art').style
 st.setProperty('--rx',y*5+'deg')
 st.setProperty('--rz',x*16+'deg')
 st.setProperty('--diagonal',x*3+'deg')
 st.setProperty('--shine',45+x*65+'%')
})
for(const el of [$('play'),$('start')])follow(el,(x,y)=>{
 el.style.setProperty('--mx',x*9+'px')
 el.style.setProperty('--my',y*7+'px')
})
