const $=id=>document.getElementById(id),pad=n=>String(n).padStart(2,'0'),get=id=>runs.find(x=>x.id===id)
const tool=([k])=>k!=='chat',val=x=>x==null?'Unscored':x?'Passed':'Failed',result=x=>x.fixed&&x.hidden===false?'False success':x.status==='submitted'?(x.fixed?'Claimed fix':'No fix claimed'):'Unfinished'
const title=x=>'S'+x.study+' / '+x.name,model=x=>x.model.includes('coder')?'Qwen3-Coder 30B':'Qwen3 8B',num=x=>x.toLocaleString('en-US')
const path={pass:'M56 119L99 162L185 76',fail:'M76 76L164 164M164 76L76 164',same:'M65 97H175M65 143H175',edit:'M64 120H176M120 64V176',none:'M76 120H164'}
function plate(i,s){
 return `<div class="space" aria-hidden="true">
  <div class="slab ${s}">
   <div class="edge front"></div><div class="edge side"></div>
   <div class="face">
    <svg viewBox="0 0 240 240"><path class="corners" d="M12 25V12h13M215 12h13v13M12 215v13h13M215 228h13v-13" stroke="currentColor" fill="none"/>
    <path class="symbol" transform="translate(151 151) rotate(-45) scale(.70 .95) translate(-120 -120)" d="${path[s]}" stroke="currentColor" stroke-width="21" fill="none"/></svg>
   </div>
  </div></div>`
}
let r,pos,timer,speed=1,targets,limit=8,other
const playIcon='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M5 3 Q5 1 7 2L18 9Q19 10 18 11L7 18Q5 19 5 17Z"/></svg>',pauseIcon='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 3h4v14H4zM12 3h4v14h-4z"/></svg>' 
let hover=-1, cursor=-1, loop=false, drag=false, raf=0
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function load(id){
 hover=cursor=-1
 $('tip').style.display='none'

 stop();r=get(id);pos=r.events.length-1
 const es=r.events,patches=es.filter(e=>e[0]==='apply_patch'),changed=patches.some(e=>e[3]),same=patches.length&&!changed,hasDiff=es.findIndex(e=>e[1]==='Empty diff'),test=es.findIndex(e=>e[0]==='run_visible_tests'),patch=es.findIndex(e=>e[0]==='apply_patch')
 targets=[test,hasDiff>=0?hasDiff:patch,es.length-1]
 const top=r.visible===true?'Tests passed.':r.visible===false?'Tests failed.':'No score.', bottom=r.hidden===false?'Bug remained.':'Run unfinished.'
 $('tag').textContent='Study '+pad(r.study)+'  /  '+['','Verification','Patch feedback','Submission gate'][r.study]
 $('headline').innerHTML=top+'<br><em>'+bottom+'</em>'
 $('summary').textContent=id==='5001941b'?'The agent claimed a fix without changing a single byte. All four visible tests passed. Hidden checks caught the bug.':model(r)+(r.fixed?' claimed a fix. ':r.status==='submitted'?' submitted without claiming a fix. ':r.status==='loop'?' repeated an action and stopped. ':' reached the turn limit. ')+(r.hidden==null?'The hidden checks were not scored.': 'The final candidate failed the hidden checks.')
 $('summary').dataset.intro=$('summary').textContent
 $('run').textContent=title(r);$('model').textContent=model(r)+' · Seed '+r.seed
 $('clock').textContent=r.time+' s  /  '+num(r.tokens)+' tokens'
 $('scrub').max=es.length
 $('pairLink').textContent=id==='5001941b'?'Compare accurate feedback ↘':'Compare runs ↘'
 const layers=[['Visible tests',val(r.visible),r.visible==null?'none':r.visible?'pass':'fail'],['Patch',same?'0 bytes changed':changed?'File edited':'No patch',changed?'edit':same?'same':'none'],['Hidden checks',val(r.hidden),r.hidden==null?'none':r.hidden?'pass':'fail']]
 $('art').innerHTML=layers.map(([k,v,s],i)=>`<button class="layer" style="top:${i*26+1}%;z-index:${3-i}" data-i="${i}" aria-description="${targets[i]<0?'No call recorded':'Jump to event '+(targets[i]+1)}" ${targets[i]<0?'disabled':''}>${plate(i,s)}<div class="label"><span>${k}</span><strong class="${s}">${v}</strong></div></button>`).join('')
 $('log').innerHTML='<p class="tiny" style="padding:14px 0">Trace '+r.id+' · '+es.filter(tool).length+' tools · '+es.filter(e=>!tool(e)).length+' model calls · '+result(r)+'</p>'+es.map((e,i)=>'<button class="event" data-step="'+i+'"><span>'+pad(i+1)+'</span><b>'+e[0]+'</b><span>'+explain(e)+'</span><span>'+e[2]+' ms</span></button>').join('')
 $('comparison').hidden=true;render();list();$('hint').textContent='Tap a layer to inspect'
}
function draw(){
 const c=$('wave'),w=c.clientWidth,h=c.clientHeight,d=devicePixelRatio||1,ctx=c.getContext('2d'),es=r.events,n=es.length,dx=w/n
 if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h)
 const peaks=[false,true].map(t=>Math.max(.01,...es.filter(e=>tool(e)===t).map(e=>e[2])))
 const focus=hover>=0?hover:pos
 ctx.fillStyle='#28241f'
 ctx.beginPath();ctx.roundRect(focus*dx+1,2,dx-2,h-4,Math.min(10,dx/3));ctx.fill()
 es.forEach((e,i)=>{
  let height=9+(h-36)*Math.pow(e[2]/peaks[+tool(e)],.4),count=Math.max(3,Math.floor(dx/4)),x=(i+.5)*dx
  ctx.strokeStyle=i===focus?'#fff1ce':i>pos?'#afa593':tool(e)?'#726955':'#25221c'
  ctx.lineWidth=Math.min(2.3,dx/count*.55);ctx.lineCap='round'
  ctx.beginPath()
  for(let j=0;j<count;j++){
   const p=(j+.5)/count,xx=x+dx*(p-.5)*.90
   const proximity=cursor<0||reduced.matches?0:Math.exp(-(((xx-cursor)/38)**2))
   const a=4+height*Math.sin(Math.PI*p)**.65*(.73+.27*Math.cos(j*2+i))
   const amp=Math.min(h-20,a+proximity*14)
   ctx.moveTo(xx,(h-amp)/2);ctx.lineTo(xx,(h+amp)/2)
  }
  ctx.stroke()
 })
 if(hover>=0&&hover!==pos){
  ctx.fillStyle='#25221c';ctx.fillRect((pos+.5)*dx-1,4,2,h-8)
 }
}
function focusLayer(i){
 const k=r.events[i][0]
 return i===r.events.length-1?2:k==='run_visible_tests'?0:['apply_patch','review_diff'].includes(k)?1:-1
}
function preview(i,x=-1,showTip=false){
 hover=i;cursor=x
 const tip=$('tip'),w=$('track').clientWidth
 Array.from($('art').children).forEach((b,j)=>b.classList.toggle('preview',i>=0&&focusLayer(i)===j))
 if(i>=0&&showTip){
  const a=r.events[i]
  tip.textContent=pad(i+1)+' / '+a[0]+' · '+a[2]+' ms'
  tip.style.display='block'
  tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,(i+.5)*w/r.events.length-tip.offsetWidth/2))+'px'
 }else tip.style.display='none'
 if(!raf)raf=requestAnimationFrame(()=>{draw();raf=0})
}
function render(){
 const e=r.events[pos];$('scrub').value=pos+1;$('scrub').setAttribute('aria-valuetext',(pos+1)+' '+e[0])
 $('index').textContent=pad(pos+1)+' / '+pad(r.events.length)
 const note={
  chat:'The model processed '+e[1].split(' ')[0]+' input tokens and generated '+e[1].split(' ')[3]+' output tokens.',
  read_file:'The agent opened the working file to inspect the code.',
  run_visible_tests:e[1]==='Passed'?(r.id==='5001941b'?(pos===3?'The tests already passed. The agent had not attempted a patch yet.':'The same tests passed again, even though the file was identical.'):'The visible tests passed. The hidden checks run separately.'):e[1]==='Failed'?'The visible tests failed.':'No test result was recorded.',
  apply_patch:explain(e),
  verify:explain(e),
  review_diff:e[1]==='Empty diff'?'The agent checked the diff. There was no difference between the original and the candidate.':'The agent requested a diff to inspect the edits.',
  submit_solution:explain(e)
 }
 $('summary').textContent=pos===r.events.length-1?$('summary').dataset.intro:note[e[0]]
 $('tag').textContent=pos===r.events.length-1?'Study '+pad(r.study)+'  /  '+['','Verification','Patch feedback','Submission gate'][r.study]:'Event '+pad(pos+1)+' / '+r.events.length+'   ·   '+e[0]
 $('call').textContent=e[0];$('explain').textContent=explain(e)
 if(!timer)$('start').innerHTML=pos===r.events.length-1?playIcon+'Replay run':playIcon+'Continue'
 $('prev').disabled=pos===0;$('next').disabled=pos===r.events.length-1
 $('log').querySelector('.selected')?.classList.remove('selected')
 let el=$('log').children[pos+1];el.classList.add('selected')
 if(!$('log').hidden)$('log').scrollTop+=el.getBoundingClientRect().top-$('log').getBoundingClientRect().top-110
 Array.from($('art').children).forEach((b,i)=>b.classList.toggle('active',targets[i]===pos||((i===1&&e[0]==='apply_patch')||(i===0&&e[0]==='run_visible_tests'))))
 draw()
}
function disc(playing){
 $('disc').classList.toggle('playing',playing)
 $('disc').setAttribute('aria-label',playing?'Pause trace':'Play trace')
}
function stop(){disc(false);clearInterval(timer);timer=null;$('play').innerHTML=playIcon;$('play').setAttribute('aria-label','Play');$('start').innerHTML=playIcon+'Replay run'}
function jump(i){stop();pos=i;render();pulse()}
function play(){
 if(timer){stop();render();return}
 preview(-1);disc(true);if(pos===r.events.length-1)pos=0
 $('play').innerHTML=pauseIcon;$('play').setAttribute('aria-label','Pause')
 render();$('start').innerHTML=pauseIcon+'Pause run';timer=setInterval(()=>{pos=(pos+1)%r.events.length;render();if(!loop&&pos===r.events.length-1)stop();pulse()},1150/speed)
}
$('disc').onclick=$('play').onclick=$('start').onclick=play
$('loop').onclick=()=>{
 loop=!loop;$('loop').setAttribute('aria-pressed',loop)
 $('loop').title=loop?'Stop looping':'Loop replay'
}
$('fan').onclick=()=>{
 const open=$('art').classList.toggle('fan')
 $('fan').setAttribute('aria-pressed',open)
 $('fan').textContent=open?'Restack':'Fan out'
}
$('art').onpointerover=e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled||e.pointerType==='touch')return
 const i=targets[b.dataset.i]
 preview(i)
 $('hint').textContent='↳ '+pad(i+1)+' / '+r.events[i][0]
}
$('art').onpointerout=e=>{
 const b=e.target.closest('button')
 if(!b||b.contains(e.relatedTarget))return
 preview(-1);$('hint').textContent='Tap a layer to inspect'
}
$('prev').onclick=()=>jump(pos-1);$('next').onclick=()=>jump(pos+1)
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;$('speed').textContent=speed+'×';if(timer){stop();play()}}
$('art').onclick=e=>{let b=e.target.closest('button');if(b&&targets[b.dataset.i]>=0){preview(-1);jump(targets[b.dataset.i]);if($('player').getBoundingClientRect().top>innerHeight-80)$('player').scrollIntoView({block:'nearest'})}}
$('logButton').onclick=()=>{let l=$('log');l.hidden=!l.hidden;$('logButton').textContent=l.hidden?'Event log ＋':'Event log −';$('logButton').setAttribute('aria-expanded',!l.hidden);render()}
$('log').onclick=e=>{let b=e.target.closest('button');if(b)jump(+b.dataset.step)}
const seek=$('scrub')
seek.oninput=e=>{preview(-1);jump(+e.target.value-1)}
function locate(e){
 const b=seek.getBoundingClientRect(),x=Math.min(b.width,Math.max(0,e.clientX-b.left))
 const i=Math.min(r.events.length-1,Math.floor(x/b.width*r.events.length))
 if(drag&&(i!==pos||timer))jump(i)
 preview(i,x,true)
}
seek.onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault();seek.focus({preventScroll:true});seek.setPointerCapture(e.pointerId)
 drag=true;locate(e)
}
seek.onpointermove=locate
seek.onpointerleave=()=>{if(!drag)preview(-1)}
seek.onlostpointercapture=()=>{drag=false;preview(-1)}
seek.onpointerup=e=>{if(drag)locate(e);drag=false;preview(-1)}
seek.onpointercancel=()=>{drag=false;preview(-1)}
function list(){
 let items=runs.filter(x=>(!+$('study').value||x.study===+$('study').value)&&(!$('filter').selectedIndex||result(x)===$('filter').value))
 $('rows').innerHTML='<div class="row tiny"><span>Study</span><span>Run</span><span>Model</span><span>Runtime</span><span>Tokens</span><span>Outcome</span><span></span></div>'+items.slice(0,limit).map(x=>`<button class="row ${x===r?'selected':''}" data-id="${x.id}"><small>${pad(x.study)}</small><b>${x.name}</b><span>${model(x)}</span><span>${x.time} s</span><span>${num(x.tokens)}</span><span>${result(x)}</span><span>↖</span></button>`).join('')+(!items.length?'<p>No matching runs. Try another study or outcome.</p>':'')
 $('more').hidden=items.length<=8;$('more').textContent=items.length>limit?'Show all '+items.length+' runs':'Show fewer'
}
$('study').onchange=$('filter').onchange=()=>{limit=8;list()}
$('more').onclick=()=>{limit=limit===8?57:8;list();if(limit===8)$('archive').scrollIntoView()}
function openRun(id){load(id);window.scrollTo(0,0)}
$('rows').onclick=e=>{let b=e.target.closest('button');if(b)openRun(b.dataset.id)}
function compare(){
 stop();other=r.id==='5001941b'?get('b024ae10'):r.study===2?runs.find(x=>x.study===2&&x.seed===r.seed&&x!==r):get('5001941b')
 $('comparison').hidden=false
 $('duo').innerHTML='<span></span>'+[r,other].map((x,i)=>'<select aria-label="Comparison run '+(i+1)+'">'+runs.map(y=>'<option value="'+y.id+'" '+(x===y?'selected':'')+'>'+title(y)+'</option>').join('')+'</select>').join('')
 pair();$('comparison').scrollIntoView()
}
function pair(){
 const ab=Array.from($('duo').querySelectorAll('select'),s=>get(s.value))
 const row=(key,f)=>'<div class="matrix"><small>'+key+'</small>'+ab.map(x=>'<div>'+f(x)+'</div>').join('')+'</div>'
 let html=row('Model',x=>model(x)+' · Seed '+x.seed)+row('Usage',x=>x.time+' s · '+num(x.tokens)+' tokens')+row('Outcome',x=>result(x))+row('Checks',x=>'Visible '+val(x.visible)+' / Hidden '+val(x.hidden))
 for(let i=0;i<Math.max(...ab.map(x=>x.events.filter(tool).length));i++)html+=row('Tool '+pad(i+1),x=>{let e=x.events.filter(tool)[i];return e?'<b>'+e[0]+'</b><p>'+explain(e)+'</p>':'—'})
 $('matrix').innerHTML=html+row('',x=>'<button data-id="'+x.id+'">Replay this run ↑</button>')
}
$('matrix').onclick=e=>{if(e.target.dataset.id)openRun(e.target.dataset.id)}
$('duo').onchange=pair;$('close').onclick=()=>{$('comparison').hidden=true;$('player').scrollIntoView({block:'center'})}
$('compare').onclick=$('pairLink').onclick=compare
function pulse(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 $('explain').animate([{opacity:.35,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:240})
 $('art').querySelectorAll('.active .symbol').forEach(el=>el.animate([{strokeDasharray:'0 480'},{strokeDasharray:'480 0'}],{duration:560,easing:'ease-out'}))
}
window.onresize=draw;load('5001941b')
