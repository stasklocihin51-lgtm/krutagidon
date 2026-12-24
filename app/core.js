// Общие помощники движка. Во время автоматического действия случайность берётся из
// сохранённого зерна, поэтому действие можно безопасно повторить после ответа игрока.
let source=null,counter=0
export function check(ok,msg='Действие недоступно'){if(!ok)throw Error(msg)}
export function newSeed(){return Array.from(crypto.getRandomValues(new Uint32Array(4)))}
export function seeded(seed,fn){
 let [a,b,c,d]=seed
 source=()=>{const t=(a+b|0)+d|0;d=d+1|0;a=b^b>>>9;b=c+(c<<3)|0;c=c<<21|c>>>11;c=c+t|0;return t>>>0}
 counter=0
 try{for(let i=0;i<12;i++)source();return fn()}finally{source=null}
}
export function random(n){return (source?source():crypto.getRandomValues(new Uint32Array(1))[0])%n}
export function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=random(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export function normalize(g){if(!Array.isArray(g.chat)){g.log=(g.log||[]).map((e,i)=>({id:'legacy-'+i,round:0,kind:'game',...e}));g.chat=[]}}
// Почему партия закончилась. Пусто, если ещё идёт
export const finished=g=>!g.deadPool?'Кончились жетоны смерти':g.legends.length+g.legend.length<(g.v===1?1:3)?'Побеждены все легенды':g.main.length+g.market.length<5?'Кончились карты для барахолки':''
export function note(g,text,card,chat){
 normalize(g)
 const id=source?'a'+(g.logSeq||0)+'-'+counter++:crypto.randomUUID()
 const entry={id,round:g.round||0,kind:chat?'chat':'game',text,card,...chat}
 g.log.unshift(entry);if(g.log.length>80)g.log.length=80
 if(chat){g.chat.unshift(entry);if(g.chat.length>60)g.chat.length=60}
}
export function stock(g){return 40-g.players.reduce((n,p)=>n+p.chips,0)-g.toppings.reduce((a,b)=>a+b,0)}
export function draw(p,n){for(let i=0;i<n;i++){if(!p.deck.length){p.deck=shuffle(p.discard);p.discard=[]}if(p.deck.length)p.hand.push(p.deck.pop())}}
