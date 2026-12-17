const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
process.chdir(__dirname)
require('./build.cjs')
const port=Number(process.env.PORT||4188)
const host='127.0.0.1:'+port
const folder=process.env.MOON_DATA||'.local-data'
fs.mkdirSync(folder,{recursive:true})
const store={
 get(key){const f=path.join(folder,key+'.json');return fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):null},
 setJSON(key,value){const file=path.join(folder,key+'.json');fs.writeFileSync(file+'.tmp',JSON.stringify(value));fs.renameSync(file+'.tmp',file)},
 delete(key){fs.rmSync(path.join(folder,key+'.json'),{force:true})}
}
const files=fs.readdirSync('public',{withFileTypes:true}).filter(f=>f.isFile()).map(f=>'/'+f.name)
const types={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.ttf':'font/ttf'}
const attempts=[]
const server=http.createServer(async(req,res)=>{
 try{
 if(req.headers.host!==host){res.writeHead(403);return res.end()}
 const url=new URL(req.url,'http://'+host)
 if(url.host!==host){res.writeHead(400);return res.end()}
 const p=url.pathname
 if(p.startsWith('/api/')){
 if(p==='/api/login'){
 while(attempts.length&&attempts[0]<Date.now()-60000)attempts.shift()
 if(attempts.length>=6){res.writeHead(429);return res.end('{"error":"Please wait one minute."}')}
 attempts.push(Date.now())
 }
 let body='';req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>3100000){res.writeHead(413);return res.end()}}
 const {handle}=await import('./api.mjs')
 const response=await handle(new Request(url,{method:req.method,headers:req.headers,body:body||undefined}),store,true)
 res.writeHead(response.status,Object.fromEntries(response.headers));return res.end(await response.text())
 }
 const file=p==='/'?'/index.html':['/admin','/admin/'].includes(p)?'/admin/index.html':files.includes(p)?p:null
 if(!file){res.writeHead(404);return res.end()}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'text/plain','Cache-Control':'no-store','X-Frame-Options':'SAMEORIGIN'})
 res.end(fs.readFileSync('public'+file))
 }catch(e){console.error(e);res.writeHead(500);res.end()}
})
server.listen(port,'127.0.0.1',()=>{
 console.log('Website  http://'+host+'/\nEditor   http://'+host+'/admin')
 if(process.argv.includes('--open'))require('child_process').spawn('explorer.exe',['http://'+host+'/admin'],{windowsHide:true})
})
module.exports=server
