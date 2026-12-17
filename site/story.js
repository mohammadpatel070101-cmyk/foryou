const $=s=>document.querySelector(s), pages=[...document.querySelectorAll('section')]
const entries=fmt(config.phrases).split(/\r?\n/).filter(v=>v.trim()).map(v=>{
 const parts=v.split('|'),phrase=parts.pop().trim()
 return {name:parts.join(' ').trim(),phrase}
}).filter(v=>v.phrase)
if(!entries.length)entries.push({name:'English',phrase:'I love you'})
const phrases=entries.map(v=>v.phrase)
if(config.background){$('#scene').style.background='url('+config.background+') center / cover no-repeat'}
initializeStory()
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches, current=0,burst=0
function show(n){
 current=n
 pages.forEach((s,i)=>s.hidden=i!==n)
 document.body.classList.toggle('inside',!!n)
 document.body.classList.toggle('bloom',n===1)
 $('#reset').hidden=!n
 $('#motion').hidden=!!n
 $('#progress').innerHTML=pages.map((_,i)=>'<b class="'+(i===n?'on':'')+'"></b>').join('')
 if(n===1)startRose()
 window.scrollTo(0,0)
 pages[n].tabIndex=-1
 if(window===window.top)pages[n].focus({preventScroll:true})
}
function clock(){
 document.querySelectorAll('time').forEach((t,i)=>{const zone=i?config.zoneB:config.zoneA;t.textContent=zone?new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:zone}):''})
}
clock();setInterval(clock,15000)
function icon(){
 $('#motion').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(paused?'M7 4L20 12 7 20Z':'M9 5V19M15 5V19')+'"/></svg>'
 $('#motion').setAttribute('aria-label',paused?'Play animation':'Pause animation')
}
icon()
$('#motion').onclick=()=>{paused=!paused;icon()}
const reply=$('textarea')
function answer(i){
 $('#thanks').textContent=fmt(config['thanks'+i])
 reply.value=fmt(config['reply'+i])
 reply.oninput()
 show(4)
 if(!i)burst=performance.now()+4200
}
reply.oninput=()=>{
 $('#status').textContent=config.phone?'Tap Send in WhatsApp.':'Choose '+config.from+'’s chat in WhatsApp and tap Send.'
 $('#send').href='https://wa.me/'+config.phone.replace('+','')+'?text='+encodeURIComponent(reply.value)
}
$('#copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(reply.value);$('#status').textContent='Copied! Paste your reply into '+config.from+'’s chat.'}
 catch{reply.select();$('#status').textContent='Copy the selected text and paste it into '+config.from+'’s chat.'}
}
const c=$('canvas'),ctx=c.getContext('2d')
let lights=Array.from({length:130},()=>[Math.random(),Math.random(),Math.random()*6])
function glow(t){
 requestAnimationFrame(glow)
 if(paused)return
 if(c.width!==innerWidth||c.height!==innerHeight){c.width=innerWidth;c.height=innerHeight}
 ctx.clearRect(0,0,c.width,c.height)
 for(let [x,y,k] of lights){
 let a=x*c.width+Math.sin(k+t/2500)*12,b=y*c.height+Math.cos(t/3100+k)*16
 ctx.globalAlpha=.5+.42*Math.sin(t/720+k*17)
 ctx.fillStyle=y>.64?'#ffe496':'#fff8ed'
 ctx.beginPath();ctx.arc(a,b,.4+k*.21,0,7);ctx.fill()
 if(t<burst&&current===4){ctx.fillStyle='#ffb6d2';ctx.font=(10+k*3)+'px Georgia';ctx.fillText('♥',a,((y+(t-burst)/4000+2)%1)*innerHeight)}
 }
}
requestAnimationFrame(glow)
show(0)
function fmt(value){
 return value.replace(/\{(to|from|origin|destination|distance)\}/g,(_,key)=>config[key])
}
function initializeStory(){
 const put=(el,value)=>{el.textContent=fmt(value);el.dir='auto'}
 document.title=config.prefix+' '+config.to+' ♡'
 $('.brand').lastChild.textContent=config.brand
 put($('#home small'),config.label)
 $('h1').firstChild.textContent=config.prefix+' '
 put($('h1 i'),config.to)
 put($('#home p'),config.intro)
 $('#home button').childNodes[1].textContent=config.open+' '
 $('#count').nextSibling.textContent=' '+config.caption
 const summary=$('#rose p')
 const picker=document.createElement('select')
 picker.id='languages';picker.setAttribute('aria-label','Read a message')
 const labelled=entries.every(v=>v.name)
 picker.add(new Option(entries.length+(labelled?' languages':' messages')+'  ·  '+phrases[0],''))
 entries.forEach(({name,phrase},i)=>picker.add(new Option((name||String(i+1))+' — '+phrase,String(i))))
 picker.onchange=()=>{
 const v=entries[Number(picker.value)]
 if(picker.value==='')return
 $('#reading strong').textContent=v.name
 $('#reading p').textContent=v.phrase
 $('#reading').showModal()
 picker.value=''
 }
 summary.replaceChildren(picker)
 put($('#readLetter'),config.read)
 put($('#letter h2'),config.greeting)
 for(const part of [...config.letter.split(/\n\s*\n/),config.signature]){
 const p=document.createElement('p');put(p,part);$('#letter button').before(p)
 }
 $('#letter button').previousElementSibling.style.cssText='font:italic 30px Love;color:#982e56'
 put($('#letter button'),config.next)
 const [q, ...accent]=fmt(config.question).split('\n')
 const heading=pages[3].querySelector('h2');heading.textContent=q;heading.dir='auto'
 if(accent.length){const i=document.createElement('i');i.textContent=accent.join('\n');heading.append(document.createElement('br'),i)}
 put(pages[3].querySelector('p'),config.translation)
 pages[3].querySelectorAll('button').forEach((el,i)=>put(el,config['choice'+i]))
 document.querySelectorAll('time').forEach((el,i)=>el.before((i?config.destination:config.origin)+' '))
 $('.route span').textContent=config.distance||'♥'
 function fitHeading(){
 const h=$('h1')
 h.style.fontSize=''
 const max=innerWidth*(innerWidth<=innerHeight?.91:.53)
 if(!h.offsetWidth)return
 h.style.whiteSpace='nowrap'
 if(h.scrollWidth>max)h.style.fontSize=Math.max(28,parseFloat(getComputedStyle(h).fontSize)*max/h.scrollWidth*.97)+'px'
 h.style.whiteSpace=''
 }
 document.fonts.ready.then(fitHeading);window.addEventListener('resize',fitHeading)
}

