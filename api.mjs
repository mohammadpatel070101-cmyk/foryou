import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
import builder from './site/bundle.cjs'
import login from './login.json' with { type:'json' }
const digest=s=>createHash('sha256').update(s).digest('hex')
const derive=p=>promisify(scrypt)(p,login.salt,64,{N:32768,r:8,p:3,maxmem:67108864})
export async function handle(req,store,local=false){
 const {pathname,origin}=new URL(req.url)
 const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Type':'application/json; charset=utf-8'}
 const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers})
 const fail=(error,status)=>json({error},status)
 const story=async()=>await store.get('published',{type:'json'})||builder.defaults
 try{
 if(pathname==='/api/settings'&&req.method==='GET'){
 headers['Content-Type']='application/javascript; charset=utf-8'
 return new Response('const config='+JSON.stringify(await story()).replaceAll('<','\\u003c'),{headers})
 }
 const username=process.env.ADMIN_USERNAME||login.user
 const passwordOverride=process.env.ADMIN_PASSWORD
 const sessionKey=id=>digest(JSON.stringify([id,username,passwordOverride||login.hash]))
 if(!local&&!passwordOverride)return fail('Set ADMIN_PASSWORD in Netlify and redeploy to enable the editor.',503)
 const token=req.headers.get('cookie')?.match(/(?:^|; *)moon=([a-f0-9]{64})(?:;|$)/)?.[1]
 const session=token?await store.get('session',{type:'json'}):null
 const active=!!session&&session.expires>Date.now()&&session.key===sessionKey(token)
 if(pathname==='/api/state'&&req.method==='GET')return json(active?{active,data:await story(),defaults:builder.defaults}:{active:false})
 if(req.method!=='POST'||req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return fail('Invalid request',403)
 if(!active&&pathname!=='/api/login')return fail('Please sign in again.',401)
 const raw=await req.text()
 if(raw.length>(pathname==='/api/login'?1024:3100000))return fail('Request too large',413)
 let data
 try{data=JSON.parse(raw)}catch{return fail('Invalid request',400)}
 const cookie='; HttpOnly; SameSite=Strict; Path=/'+(local?'':'; Secure')
 if(pathname==='/api/login'){
 const {user,password}=data||{}
 if(typeof password!=='string'||!password||password.length>256)return fail('Enter your credentials.',400)
 const expected=process.env.ADMIN_PASSWORD?await derive(process.env.ADMIN_PASSWORD):Buffer.from(login.hash,'hex')
 if(!timingSafeEqual(await derive(password),expected)||user!==username)return fail('Incorrect username or password.',401)
 const id=randomBytes(32).toString('hex')
 await store.setJSON('session',{key:sessionKey(id),expires:Date.now()+28800000})
 headers['Set-Cookie']='moon='+id+cookie+'; Max-Age=28800'
 return json({ok:true})
 }
 if(pathname==='/api/logout'){
 await store.delete('session')
 headers['Set-Cookie']='moon='+cookie+'; Max-Age=0'
 return json({ok:true})
 }
 let updated
 try{updated=builder.validate(data)}catch(e){return fail(e.message,400)}
 if(pathname==='/api/save'){
 await store.setJSON('published',updated)
 return json({ok:true})
 }
 if(pathname==='/api/export'){
 headers['Content-Type']='text/html; charset=utf-8'
 return new Response(builder.bundle(updated),{headers})
 }
 return fail('Unknown request',404)
 }catch(e){console.error(e.message);return fail('Storage or rendering error. Try again.',500)}
}
