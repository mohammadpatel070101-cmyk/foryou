const stage=$('#stage'),words=phrases
let renderer,world,camera,flower,ink,zoom=1,spin=0,tilt=.28,last,frame
const total=22186,TAU=Math.PI*2
const {sin,cos,pow}=Math
function atlas(){
 const sheet=document.createElement('canvas')
 const rows=Math.ceil(words.length/4)
 sheet.width=2048;sheet.height=rows*64
 const g=sheet.getContext('2d')
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff'
 for(let i=0;i<words.length;i++){
 const label=words[i]
 g.font='bold 46px Arial, sans-serif'
 g.save();g.translate(256+512*(i%4),32+64*Math.floor(i/4))
 g.scale(Math.min(2,487/Math.max(1,g.measureText(label).width)),1)
 g.fillText(label,0,0);g.restore()
 }
 const map=new THREE.CanvasTexture(sheet)
 map.minFilter=THREE.LinearMipMapLinearFilter
 return map
}
// Each inscription has a closed and open position, a local tangent and a flight time.
function weave(){
 const data={bud:[],bloom:[],slope:[],tint:[],info:[]}
 let seed=3549
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 function add(b,p,q,color,width,delay,layer){
 data.bud.push(...b);data.bloom.push(...p)
 data.slope.push(...q.map((v,k)=>v-p[k]))
 data.tint.push(...color);data.info.push(width,delay,layer,rand())
 }
 // Overlapping spiral petals with a turned lip and a gently fluted edge.
 for(let j=0;j<24;j++){
 const f=(j+1)/24,theta=j*2.399963
 function point(u,v,open){
 const edge=u*u,t=v*(1-.24*edge)
 const a=theta+u*(.79+.23*f)+.32*(1-t)
 const ripple=.055*sin(8*u+j)*t**4
 const r=open ? .004+(.31+2.75*f)*pow(t,.84)+.18*sin(t*3.14):.06+(.31+.51*f)*pow(sin(t*2.91),.65)
 const y=open?(.04+(2.44-.46*f)*sin(t*1.67)-.89*f*t**5+.13*edge*t+ripple):(.02+t*(2.95-.12*f)+ripple)
 return [r*sin(a),y,r*cos(a)]
 }
 for(let y=0;y<50;y++)for(let x=0;x<16;x++){
 const u=(x+rand())/8-1,v=(y+rand())/50,p=point(u,v,true)
 const hue=v**1.2*(.33+.67*f),k=.78+rand()*.22
 add(point(u,v,false),p,point(u+.02,v,true),[k,.085+.85*hue,.31+.66*hue],.115+.166*f*v,rand()*3.35,f)
 }
 }
 const bend=y=>.13*sin(-y*1.84)
 for(let i=0;i<1100;i++){
 const t=i/1100,y=-3.42*t,a=rand()*TAU,r=(.142-.07*t)*rand()**.45
 const p=[bend(y)+cos(a)*r,y,sin(a)*r]
 add(p,p,[p[0]+1,y+rand()*.35-.175,p[2]],[.27,.89-.32*t,.72-.24*t],.19,3+t*1.72+rand()*.32,-1)
 }
 for(let s of [-1,1]){
 function blade(u,t){
 const y0=s===1?-1.18:-2.19
 const bladeAngle=s===1?.36:-.28
 const curve=sin(t*Math.PI)*(.55+.52*u)
 return [bend(y0)+s*t*2.02,y0+t*bladeAngle+curve-.17*t*t,.38*t*s+u*.48*sin(t*Math.PI)]
 }
 for(let row=0;row<20;row++)for(let i=0;i<29;i++){
 const t=(i+rand()*.4)/29,u=row/9.5-1,p=blade(u,t)
 add(p,p,blade(u,t+.015),[.39,.87,.77],.15,4+t+rand()*.48,-1)
 }
 }
 for(let j=0;j<6;j++)for(let i=0;i<121;i++){
 const a=j*TAU/6+rand()*.28,t=i/121
 const p=[sin(a)*t*1.98,.5*t-.54*sin(t*3.14),cos(a)*t*1.98]
 add([sin(a)*t*.88,t*1.68,cos(a)*t*.88],p,[p[0]+sin(a)*.12,p[1]+.05-.16*cos(t*3.14),p[2]+cos(a)*.12],[.32,.78,.7],.16,3+rand()*1.8,1.05)
 }
 // Place stems behind the translucent corolla.
 for(const key of Object.keys(data)){
 const k=(key==='info'?4:3)*19200
 data[key]=data[key].slice(k).concat(data[key].slice(0,k))
 }
 const geometry=new THREE.InstancedBufferGeometry()
 geometry.copy(new THREE.PlaneGeometry(1,1))
 for(const [key,values] of Object.entries(data))geometry.setAttribute(key,new THREE.InstancedBufferAttribute(new Float32Array(values),key==='info'?4:3))
 geometry.instanceCount=total
 return geometry
}
function build(){
 renderer=new THREE.WebGLRenderer({alpha:true,antialias:false})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 stage.append(renderer.domElement)
 world=new THREE.Scene()
 camera=new THREE.OrthographicCamera(-3,3,3,-3,.01,60);camera.position.z=20
 ink=new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,forceSinglePass:true,
 uniforms:{letters:{value:atlas()},rows:{value:words.length},secs:{value:0},scalePx:{value:1}},
 vertexShader:`
 attribute vec3 bud,bloom,tint,slope;
 attribute vec4 info;
 uniform float secs,rows,scalePx;
 varying vec2 tex;
 varying vec4 color;
 void main(){
 float a=info.w*6.2831853;
 float f=info.z;
 float st=6.0+2.4*(1.-f);
 float open=smoothstep(st,st+2.25,secs);
 float fly=1.-smoothstep(info.y,info.y+1.65,secs);
 vec3 local=mix(bud,bloom,open);
 vec3 p=(modelViewMatrix*vec4(local,1.)).xyz;
 float w=info.x;
 vec2 dir=(modelViewMatrix*vec4(slope,0.)).xy;
 if(dir.x<0.)dir=-dir;
 float angle=mix(0.,atan(dir.y,abs(dir.x)+.00001),open)+.08*sin(81.*a);
 vec2 source=vec2(sign(cos(a))*(5.6+1.65*sin(46.*a)),3.5*sin(33.*a+secs*.43));
 if(f<0.||f>1.)source.x*=1.5;
 p.xy=mix(p.xy,source,fly);
 p.y+=fly*(1.-fly)*sin(a*8.+secs)*2.8;
 angle=mix(angle,.16*cos(12.*a),fly);
 w*=1.+fly*(.7+1.9*info.w);
 vec2 quad=position.xy*vec2(w,max(w*.16,1.65/scalePx));
 p.xy+=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*quad;
 gl_Position=projectionMatrix*vec4(p,1.);
 float index=min(rows-1.,floor(info.w*rows));
 tex=vec2((mod(index,4.)+uv.x)/4.,1.-(floor(index/4.)+1.-uv.y)/ceil(rows/4.));
 float alpha=mix(.26,1.,smoothstep(-1.2,1.35,p.z+20.));
 if(f<0.||f>1.)alpha*=1.-.98*(smoothstep(9.,11.5,secs)-smoothstep(13.,15.,secs));
 color=vec4(tint,alpha*(.78-.44*fly));
 }`,
 fragmentShader:`
 uniform sampler2D letters;
 varying vec2 tex;
 varying vec4 color;
 void main(){
 float a=texture2D(letters,tex).a;
 gl_FragColor=vec4(color.rgb,min(1.,a*1.7)*color.a);
 }`
 })
 flower=new THREE.Mesh(weave(),ink);flower.frustumCulled=false;world.add(flower)
}
const fingers=new Map(),duration=22
let still,elapsed,held,moving,px=0,py=0,dirty=true,W,H,previousTap
const limit=(x,a,b)=>Math.max(a,Math.min(b,x))
function ease(t,a,b){let v=limit((t-a)/(b-a),0,1);return v*v*(3-2*v)}
const focusWord=document.createElement('div')
focusWord.id='focusWord';focusWord.dir='auto'
const chapters=['Bud','Stem','Bloom','Read','Love']
$('#phases').replaceChildren(...chapters.map(name=>{const el=document.createElement('span');el.textContent=name;return el}))
function highlight(t){
 const chapter=t<3.55?0:t<6.1?1:t<19?2:t<30?3:4
 const tags=$('#phases').children
 if(!tags[chapter].classList.contains('active'))Array.from(tags).forEach((tag,i)=>tag.classList.toggle('active',i===chapter))
 const n=Math.min(words.length,5),slot=11/n
 const position=limit((t-19)/slot,0,n-.00001),v=position%1
 const text=words[Math.floor(position)]
 if(focusWord.dataset.index!==String(Math.floor(position))){
 const idx=Math.floor(position)
 focusWord.dataset.index=String(idx)
 const label=document.createElement('div');label.className='languageName';label.textContent=entries[idx].name
 focusWord.replaceChildren(label,document.createTextNode(text))
 }
 focusWord.style.opacity=ease(v,0,.18)-ease(v,.76,1)
 focusWord.style.transform='scale('+(.84+.25*ease(v,0,1))+')'
}
function selectMode(move){
 moving=move
 $('#mode').textContent=move?'Rotate':'Move'
 $('#hint').textContent=still?'Drag to move · Pinch to zoom':move?'Drag to move · Pinch to zoom':'Drag to rotate · Pinch to zoom & move'
}
function fitRose(){
 zoom=1;px=py=spin=0;tilt=.28;selectMode(!!still);dirty=true
}
function magnify(k,x=0,y=0){
 const next=limit(zoom*k,1,24)
 px=x+(px-x)*next/zoom;py=y+(py-y)*next/zoom
 if(zoom===1&&next>1)selectMode(true)
 zoom=next
 if(zoom===1){px=py=0;selectMode(!!still)}
 dirty=true
}
$('#mode').onclick=()=>selectMode(!moving)
$('#hold').onclick=()=>{held=!held;$('#hold').textContent=held?'Resume':'Pause';last=performance.now()}
function finishRose(){
 elapsed=duration;held=false;fitRose()
 $('#cinema').hidden=true;$('#explore').hidden=false
 $('#readLetter').hidden=false
 focusWord.hidden=true;highlight(35)
 $('#count').textContent='22,186'
}
function center(){
 const [a,b]=fingers.values()
 return b?[(a.x+b.x)/2,(a.y+b.y)/2,Math.hypot(a.x-b.x,a.y-b.y)]:[a.x,a.y,0]
}
stage.onpointerdown=e=>{
 if(elapsed<duration||fingers.size>=2)return
 stage.setPointerCapture(e.pointerId)
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(fingers.size===2)previousTap=null
 else previousTap={x:e.clientX,y:e.clientY,t:performance.now(),prior:previousTap?.end}
}
stage.onpointermove=e=>{
 if(!fingers.has(e.pointerId))return
 const [x,y,r]=center()
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 const [u,v,q]=center()
 if(r>0){
 const box=stage.getBoundingClientRect()
 magnify(q/r,x-box.left-W/2,y-box.top-H/2)
 }
 if(moving||fingers.size===2){px+=u-x;py+=v-y}
 else{spin+=(u-x)*.012/zoom;tilt=limit(tilt+(v-y)*.01/zoom,-1.55,1.56)}
 dirty=true
}
stage.onpointerup=e=>{
 if(!fingers.delete(e.pointerId)||!previousTap)return
 const p=previousTap,now=performance.now()
 if(now-p.t<280&&Math.hypot(e.clientX-p.x,e.clientY-p.y)<9){
 if(now-p.prior<340){
 const box=stage.getBoundingClientRect()
 if(zoom>1)fitRose();else magnify(5,p.x-box.left-W/2,p.y-box.top-H/2)
 previousTap=null
 }else p.end=now
 }
}
stage.onlostpointercapture=stage.onpointercancel=e=>fingers.delete(e.pointerId)
stage.onwheel=e=>{
 if(elapsed<duration)return
 e.preventDefault()
 const box=stage.getBoundingClientRect()
 magnify(Math.exp(-e.deltaY*.002),e.clientX-box.left-W/2,e.clientY-box.top-H/2)
}
function drawRose(time){
 const size=Math.min(W,H),t=35*time/duration
 if(time<duration){
 const macro=ease(t,8.3,11.5)-ease(t,13.3,18.2)
 const read=ease(t,18.9,20.9)-ease(t,29.5,31.8)
 const orbit=ease(t,4,18.8)
 zoom=1+macro*2.65+read*(1.68+.52*sin((t-20)*1.6))
 spin=-TAU*2+TAU*orbit+TAU*ease(t,18.7,32.7)
 tilt=.07+.21*ease(t,5,8)+1.11*ease(t,8,11.6)-1.6*ease(t,12,15.7)+.49*ease(t,15.7,18.9)+.16*read
 py=(macro*(1.38-.44*cos(tilt))+read*1.04)*size*zoom/6.72
 const count=19200*limit((t-.45)/3.35,0,1)+2986*ease(t,3.55,6.55)
 $('#count').textContent=Math.round(count).toLocaleString('en-US')
 $('#track div').style.transform='scaleX('+time/duration+')'
 highlight(t)
 }
 const bound=size*zoom*.47
 px=limit(px,-bound,bound);py=limit(py,-bound,bound)
 if(still){
 still.style.transform='translate('+px+'px,'+py+'px) scale('+zoom*ease(t,1,8)+')'
 return
 }
 const unit=6.72/(zoom*size)
 camera.left=-W*unit/2;camera.right=-camera.left;camera.top=H*unit/2;camera.bottom=-camera.top;camera.updateProjectionMatrix()
 flower.rotation.set(tilt,spin,0);flower.position.set(px*unit,.14-py*unit,0)
 ink.uniforms.secs.value=t;ink.uniforms.scalePx.value=renderer.getPixelRatio()/unit
 renderer.render(world,camera)
}
function startRose(replay=false){
 cancelAnimationFrame(frame)
 if(!focusWord.parentNode){
 try{build()}catch{
 still=new Image();still.src=flatRose();stage.replaceChildren(still);$('#mode').hidden=true
 }
 stage.append(focusWord)
 }
 fingers.clear();fitRose();elapsed=0;held=false;last=performance.now()
 $('#hold').textContent='Pause';$('#cinema').hidden=false;$('#explore').hidden=true
 $('#readLetter').hidden=true;focusWord.hidden=false
 if(paused&&!replay)finishRose()
 function render(now){
 if(current!==1)return
 const w=stage.clientWidth,h=stage.clientHeight
 if(w!==W||h!==H){
 W=w;H=h;dirty=true

 if(!still)renderer.setSize(W,H)
 }
 if(!held&&elapsed<duration&&!document.hidden){
 elapsed+=Math.min(.15,(now-last)/1000)*22/config.seconds;dirty=true
 if(elapsed>=duration)finishRose()
 }
 last=now
 if(dirty){drawRose(elapsed);dirty=false}
 frame=requestAnimationFrame(render)
 }
 render(last)
}
// A custom text flower for browsers without WebGL.
function flatRose(){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=1800
 const g=sheet.getContext('2d');g.translate(900,900)
 g.fillStyle='#478c72';g.fillRect(-14,0,28,880)
 for(let j=21;j>=0;j--){
 const size=160+30*j
 g.save();g.rotate(j*2.39996);g.beginPath();g.ellipse(0,-size*.5,size*.56,size*.53,0,0,Math.PI*2)
 g.fillStyle='#4b092a';g.fill();g.clip()
 g.textAlign='center';g.font=(size/32)+'px Arial';g.fillStyle='#ffaccb'
 for(let y=0;y<31;y++)for(let x=-2;x<=2;x++)g.fillText(words[(y+x+2)%words.length],x*size*.25,-size*y/30,size*.24)
 g.restore()
 }
 return sheet.toDataURL()
}
