const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(process.cwd(),'site',file),'utf8')
const defaults=require('./defaults.json')
function validate(data){
 const out={}
 for(const key of Object.keys(defaults)){
 if(key==='background'){
 const img=data?.background??''
 if(typeof img!=='string'||img.length>2900000||(img&&!/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/]+=*$/.test(img)))throw Error('Choose a JPG, PNG or WebP under 2 MB.')
 out.background=img;continue
 }
 const v=data?.[key]
 if(typeof v!=='string'||v.length>(key==='letter'?8000:key==='phrases'?21000:500))throw Error('Invalid field '+key)
 out[key]=v.trim()
 }
 for(const key of ['to','from','phrases','letter','question','choice0','choice1','choice2','open','next','read'])if(!out[key])throw Error('Please fill in '+key)
 for(const zone of [out.zoneA,out.zoneB])if(zone)try{new Intl.DateTimeFormat('en',{timeZone:zone})}catch{throw Error('Choose a valid time zone or leave it empty.')}
 if(!/^\+?[1-9]\d{6,14}$/.test(out.phone)&&out.phone)throw Error('Use an international number with country code and no spaces.')
 if(!(Number(out.seconds)>=8&&Number(out.seconds)<=120))throw Error('Choose 8 to 120 seconds.')
 const lines=out.phrases.split(/\r?\n/).filter(v=>v.trim())
 if(lines.length>256||lines.some(v=>!v.split('|').at(-1).trim()))throw Error('Use up to 256 lines with a phrase on each.')
 if(out.phrases.split(/\r?\n/).some(x=>x.length>100))throw Error('Keep each rose phrase under 101 characters.')
 return out
}
function bundle(data){
 const story=validate(data)
 let html=read('index.html')
 if(story.background){
 html=html.replace('night.webp',story.background).replace('</style>','#scene{background-size:cover;background-position:center}</style>')
 story.background=''
 }
 for(const file of ['three.min.js','story.js','rose.js'])html=html.replace('<script src="'+file+'"></script>',()=>'<script>'+read(file)+'</script>')
 for(const file of ['roman.ttf','italic.ttf','night.webp'])html=html.replace(file,'data:'+(file.endsWith('ttf')?'font/ttf':'image/webp')+';base64,'+fs.readFileSync(path.join(process.cwd(),'site',file)).toString('base64'))
 html=html.replace('<script src="settings.js"></script>',()=>'<script>const config='+JSON.stringify(story).replaceAll('<','\\u003c')+'</script>')
 return html+'\n<!--\n'+read('OFL.txt')+'\n'+read('THREE-LICENSE.txt')+'\n-->'
}
module.exports={bundle,validate,defaults}
if(require.main===module){
 fs.writeFileSync('settings.js','const config='+JSON.stringify(defaults))
 fs.writeFileSync('For Priya.html',bundle(defaults))
}
