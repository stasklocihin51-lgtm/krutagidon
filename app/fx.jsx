'use client'
import {useEffect,useRef,useState} from 'react'

/* ---------- звуки: короткие ноты без файлов ---------- */
let audio
const muted=()=>localStorage.getItem('kruta-mute')==='1'
const tunes={turn:[[523,0,.12],[784,.12,.22]],ask:[[659,0,.1],[659,.14,.1]],hurt:[[150,0,.16,'sawtooth'],[90,.07,.2,'sawtooth']],hit:[[240,0,.07,'square']],heal:[[660,0,.08],[880,.07,.14]],death:[[300,0,.14,'sawtooth'],[200,.14,.16,'sawtooth'],[110,.3,.4,'sawtooth']],end:[[523,0,.14],[659,.14,.14],[784,.28,.14],[1047,.42,.4]]}
export function sound(name){
 if(!audio||audio.state!=='running'||muted())return
 for(const [f,at,len,type='triangle'] of tunes[name]){
  const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime+at
  o.type=type;o.frequency.value=f;v.gain.setValueAtTime(type==='triangle'?.16:.05,t);v.gain.exponentialRampToValueAtTime(.0008,t+len)
  o.connect(v).connect(audio.destination);o.start(t);o.stop(t+len)
 }
}
// Браузер разрешает звук только после первого касания
export function wake(){try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume()}catch{}}
export function useMute(){
 const [off,set]=useState(false)
 useEffect(()=>set(muted()),[])
 return [off,()=>{localStorage.setItem('kruta-mute',off?'0':'1');set(!off)}]
}

/* ---------- что изменилось за столом: цифры над игроками, сигнал хода, заголовок вкладки ---------- */
export function useFx(g){
 const [pops,setPops]=useState([]),[banner,setBanner]=useState(0),before=useRef(null)
 useEffect(()=>{
  const old=before.current;before.current=g
  const me=g?.me,myTurn=g?.phase==='game'&&g.turn===me&&!g.players[me].sub,asked=!!g?.pending&&g.pending.who===me
  document.title=asked?'❗ Нужен твой выбор':myTurn?'▶ Твой ход!':'Крутагидон • Стол друзей'
  if(!g||!old||old.code!==g.code)return
  if(g.phase==='score'&&old.phase==='game')sound('end')
  if(g.phase!=='game')return
  const fresh=[]
  if(old.phase==='game')g.players.forEach((p,i)=>{
   const o=old.players[i];if(!o)return
   const d=p.hp-o.hp
   if(p.dead>o.dead)fresh.push({i,text:'☠',kind:'dead'})
   else if(d)fresh.push({i,text:(d>0?'+':'−')+Math.abs(d),kind:d>0?'up':'down'})
   if(g.v===2&&p.chips>o.chips)fresh.push({i,text:'+'+(p.chips-o.chips)+' ▲',kind:'chips'})
  })
  if(fresh.some(f=>f.kind==='dead'))sound('death')
  else if(fresh.some(f=>f.i===me&&f.kind==='down'))sound('hurt')
  else if(fresh.some(f=>f.kind==='down'))sound('hit')
  else if(fresh.some(f=>f.i===me&&f.kind==='up'))sound('heal')
  if(asked&&!(old.pending&&old.pending.who===me))sound('ask')
  if(myTurn&&(old.phase!=='game'||old.turn!==me)){sound('turn');setBanner(n=>n+1);setTimeout(()=>setBanner(0),1500)}
  if(fresh.length){
   const tag=g.rev+':'+Math.random(),list=fresh.map((f,k)=>({...f,id:tag+k}))
   setPops(x=>[...x,...list]);setTimeout(()=>setPops(x=>x.filter(f=>!list.includes(f))),1900)
  }
 },[g])
 return {pops,banner}
}

/* ---------- крупная карта при наведении мышью ---------- */
export const mouse=()=>typeof window!=='undefined'&&matchMedia('(hover:hover) and (pointer:fine)').matches
export function Peek(){
 const [at,set]=useState(null),timer=useRef(0)
 useEffect(()=>{
  const over=e=>{
   if(!mouse())return
   const img=e.target.closest?.('.card,.notice')?.querySelector('img')
   clearTimeout(timer.current)
   if(!img||img.closest('.inspect,.tour,.propPicks')||img.clientWidth>230)return set(null)
   const r=img.getBoundingClientRect()
   timer.current=setTimeout(()=>set({src:img.src,right:r.left+r.width/2<innerWidth/2,x:r.left+r.width/2<innerWidth/2?r.right+14:innerWidth-r.left+14}),220)
  }
  const off=()=>{clearTimeout(timer.current);set(null)}
  addEventListener('mouseover',over);addEventListener('mousedown',off);addEventListener('wheel',off,{passive:true});document.addEventListener('mouseleave',off)
  return ()=>{off();removeEventListener('mouseover',over);removeEventListener('mousedown',off);removeEventListener('wheel',off);document.removeEventListener('mouseleave',off)}
 },[])
 return at&&<img className="peek" alt="" src={at.src} style={at.right?{left:at.x}:{right:at.x}}/>
}
