// Связь без своего сервера: столом служит браузер того, кто создал комнату.
// Сообщения идут через три публичных MQTT-пересыльщика сразу и зашифрованы ключом из кода комнаты.
import mqtt from 'mqtt'
import {handle} from './table.js'
export const base='./',p2p=true
const RELAYS=['wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt','wss://broker.emqx.io:8084/mqtt']
const BUILD=typeof __BUILD__==='undefined'?0:__BUILD__ // время сборки, подставляет vite
const ROOM='kruta-room-',DAY=864e5
const hex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')
const myId=hex(8),enc=new TextEncoder(),dec=new TextDecoder()

/* ---------- комнаты ведущего ---------- */
const read=code=>{try{return JSON.parse(localStorage.getItem(ROOM+code))}catch{return null}}
const write=(code,rev,body)=>localStorage.setItem(ROOM+code,JSON.stringify({rev,body,updated:Date.now()}))
const own=()=>Object.keys(localStorage).filter(k=>k.startsWith(ROOM)).map(k=>k.slice(ROOM.length))
const store={
 seen:new Map(),since:Date.now(),
 add(code,body){for(const c of own())if(Date.now()-(read(c)?.updated||0)>30*DAY)localStorage.removeItem(ROOM+c);write(code,1,body);changed(code)},
 get:read,
 save(code,rev,body){if(read(code)?.rev!==rev)return false;write(code,rev+1,body);changed(code);return true}
}
// Стол изменился: ведущий сразу сообщает всем, чтобы они не ждали очередного опроса
const watchers=new Map()
const wakeUp=code=>watchers.get(code)?.forEach(f=>f())
async function changed(code){setTimeout(()=>wakeUp(code));const {topic,key}=await room(code);publish(topic+'/all',await seal(key,{t:Date.now()}))}
export function watch(code,fn){
 if(!watchers.has(code))watchers.set(code,new Set())
 watchers.get(code).add(fn)
 // Сигнал приходит по трём каналам, хватает первого
 let last=0
 room(code).then(({topic,key})=>{if(!read(code))listen(topic+'/all',async data=>{const m=await unseal(key,data);if(m&&m.t>last){last=m.t;wakeUp(code)}})})
 return ()=>watchers.get(code).delete(fn)
}
let queue=Promise.resolve()
const local=b=>queue=queue.then(()=>handle(b,store)).then(r=>r.obj)

/* ---------- пересыльщики ---------- */
const topics=new Map(),handlers=new Set(),links=[]
function connect(){
 if(links.length)return
 for(const url of RELAYS){
  const c=mqtt.connect(url,{clientId:'kt'+hex(10),reconnectPeriod:3000,connectTimeout:8000,keepalive:30,queueQoSZero:false,resubscribe:false})
  c.on('connect',()=>{for(const t of topics.keys())c.subscribe(t)})
  c.on('message',(t,data)=>topics.get(t)?.(new Uint8Array(data)))
  c.on('error',()=>{})
  links.push(c)
 }
}
function listen(topic,fn){if(!topics.has(topic))for(const c of links)if(c.connected)c.subscribe(topic);topics.set(topic,fn)}
const publish=(topic,data)=>{for(const c of links)if(c.connected)c.publish(topic,data)}

const rooms=new Map()
const room=code=>{
 if(!rooms.has(code))rooms.set(code,(async()=>{
  const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)))
  const topic='krutagidon-stol/'+Array.from((await sha('topic:'+code)).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('')
  return {topic,key:await crypto.subtle.importKey('raw',await sha('key:'+code),'AES-GCM',false,['encrypt','decrypt'])}
 })())
 return rooms.get(code)
}
async function seal(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12)),x=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)))),out=new Uint8Array(12+x.length);out.set(iv);out.set(x,12);return out}
async function unseal(key,data){try{return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12)},key,data.slice(12))))}catch{return null}}

/* ---------- ведущий: отвечает на запросы гостей, пока открыта хотя бы одна вкладка ---------- */
let hosting=false
const answers=new Map(),hosted=new Set()
async function serve(code){
 if(hosted.has(code))return
 hosted.add(code);connect()
 const {topic,key}=await room(code)
 listen(topic+'/host',async data=>{
  const m=data.length<4000&&await unseal(key,data)
  if(!m||typeof m.id!=='string'||!/^[a-f0-9]{16}$/.test(m.from)||m.b?.code!==code||m.b.action==='create')return
  // Один запрос приходит по трём каналам и может повторяться: выполняем однажды, ответ помним.
  // Пока ответ не готов, копии молчат. Повтор спустя секунду означает, что ответ потерялся
  const known=answers.get(m.id)
  if(known){if(Date.now()-known.at>1000&&known.data){known.at=Date.now();publish(topic+'/'+m.from,known.data)}return}
  const entry={at:Date.now(),data:null};answers.set(m.id,entry)
  if(answers.size>400)answers.delete(answers.keys().next().value)
  entry.data=await seal(key,{id:m.id,s:await local(m.b)});entry.at=Date.now()
  publish(topic+'/'+m.from,entry.data)
 })
}
const serveAll=()=>{if(hosting)for(const c of own())if(Date.now()-(read(c)?.updated||0)<3*DAY)serve(c)}
let started
function start(){return started??=new Promise(ok=>{
 const hold=()=>{hosting=true;serveAll();ok();return new Promise(()=>{})}
 if(!navigator.locks)return hold()
 // Стол ведёт одна вкладка. Если в ней старая версия игры, она обновится сама и уступит место:
 // партия хранится в браузере и не пропадёт
 const radio=new BroadcastChannel('kruta-build')
 radio.onmessage=e=>{if(e.data>BUILD)location.reload()}
 radio.postMessage(BUILD)
 navigator.locks.request('kruta-host',{ifAvailable:true},l=>{if(l)return hold();ok();navigator.locks.request('kruta-host',hold)})
 addEventListener('storage',serveAll)
})}

/* ---------- запрос к столу ---------- */
const waiting=new Map()
async function remote(b){
 connect()
 const {topic,key}=await room(b.code),id=hex(8)
 listen(topic+'/'+myId,async data=>{const m=await unseal(key,data);waiting.get(m?.id)?.(m.s)})
 const data=await seal(key,{id,from:myId,b})
 return new Promise((ok,fail)=>{
  const t0=Date.now();let sent=0
  const done=(f,x)=>{clearInterval(timer);waiting.delete(id);f(x)}
  waiting.set(id,s=>done(ok,s))
  const tick=()=>{
   if(hosting&&read(b.code))return done(ok,local(b))
   if(Date.now()-t0>11000)return b.action==='sync'?done(fail,Error('timeout')):done(ok,{error:'Ведущий не на связи. Попроси его открыть игру и попробуй ещё раз'})
   if(links.some(c=>c.connected)&&Date.now()-sent>(sent?2500:0)){sent=Date.now();publish(topic+'/host',data)}
  }
  const timer=setInterval(tick,150);tick()
 })
}
export async function table(b){
 await start()
 if(b.action==='create'){const s=await local(b);serveAll();return s}
 if(!/^[A-Z2-9]{7}$/.test(b.code||''))return {error:'Проверь код комнаты'}
 return hosting&&read(b.code)?local(b):remote(b)
}
if(typeof window!=='undefined')start()
