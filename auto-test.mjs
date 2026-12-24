// Автоматические правила Крутагидона 1: node auto-test.mjs [доля] [всего долей]
import assert from 'node:assert/strict'
import {act,view,fresh,join,stepBot,botTurn} from './app/engine.js'
import {score,isEvent,stats} from './app/data.js'
import {names,kind} from './app/cards1.js'
import {price,skillOk} from './app/cards2.js'
import decks from './decks.json' with {type:'json'}
const rnd=n=>Math.floor(Math.random()*n)
const cards=g=>['main','market','legend','legends','trash','events','magic','weak','special','revealed'].flatMap(k=>g[k]).concat(g.players.flatMap(p=>['deck','hand','stay','fam','play','discard'].flatMap(k=>p[k]))).sort().join()
function table(n,bots=0,plain=true){
 const g=fresh(1);for(let i=0;i<n;i++)join(g,'Маг'+i,'secret'+i)
 for(let i=0;i<bots;i++)act(g,0,{action:'addBot'})
 act(g,0,{action:'start'});if(plain){for(const p of g.players){p.props=[];p.prop=null;if(p.third){delete p.third;p.fam.pop()}}g.tokens=undefined}
 for(let i=0;i<n;i++)if(g.players[i].props.length)act(g,i,{action:'prop',card:g.players[i].props[rnd(g.players[i].props.length)]})
 for(let i=0;i<n;i++)if(!g.players[i].third)act(g,i,{action:'choose',card:g.players[i].choices[0]})
 for(let i=0;i<n;i++)if(g.phase==='choose'&&g.players[i].third)act(g,i,{action:'choose',card:g.players[i].choices[0]})
 assert.equal(g.phase,'game')
 assert(g.auto);return g
}
const pick=(g,k)=>act(g,g.pending.q.who,{action:'answer',n:g.pending.answers.length,pick:k})
const label=(g,s)=>{const k=g.pending.q.options.findIndex(o=>o.label.includes(s));assert(k>=0,s+' нет в '+JSON.stringify(g.pending.q));pick(g,k)}
function drain(g){let n=0;while(g.pending){assert(n++<300);pick(g,rnd(g.pending.q.options.length))}}
const set=(g,i,o)=>Object.assign(g.players[i],o)
const play=(g,c)=>act(g,g.turn,{action:'play',zone:'hand',idx:g.players[g.turn].hand.indexOf(c),card:c})
function duel(c,n=2){const g=table(n);g.turn=0;for(const p of g.players){p.hand=[];p.deck=Array(8).fill(36001);p.discard=[]}g.players[0].hand=[c];g.main=g.main.filter(x=>!isEvent(x));return g}

// Названия есть у всех карт колоды
for(const k of [123,149,150,151])for(const c of decks[k])assert(names[c],c)

// Запреты
{const g=duel(36103)
 for(const b of [{action:'draw'},{action:'adjust',field:'power',delta:1},{action:'adjust',target:1,field:'hp',delta:-1},{action:'move',zone:'market',idx:0,card:g.market[0],to:'hand'},{action:'reveal',zone:'main'},{action:'fill'},{action:'trophy',target:0}])assert.throws(()=>act(g,0,b),/правилам/)
 assert.throws(()=>act(g,0,{action:'buy',zone:'magic',idx:0,card:36005}),/мощи/)
 assert.throws(()=>act(g,1,{action:'end'}));play(g,36103);assert.equal(g.players[0].power,3)
 act(g,0,{action:'buy',zone:'magic',idx:0,card:36005});assert.equal(g.players[0].power,0);assert.deepEqual(g.players[0].discard,[36005])
 act(g,0,{action:'end'});drain(g);assert.equal(g.players[0].hand.length,5);assert.equal(g.turn,1)}
// Урон, смерть, приз, добор за палочку
{const g=duel(36006);set(g,1,{hp:1});play(g,36006);assert(g.pending);label(g,'Маг1')
 assert.equal(g.players[1].hp,20);assert.equal(g.players[1].dead,1);assert.equal(g.trophy,0);assert.equal(g.players[0].hand.length,2);assert.equal(g.players[0].power,1)}
{const g=duel(36104);play(g,36104);assert.equal(g.players[1].hp,15);assert.equal(g.players[0].power,2)}
{const g=duel(36112,4);play(g,36112);assert.deepEqual(g.players.map(p=>p.hp),[20,13,13,13])}
// Защита видна только цели; ответ чужака отвергается
{const g=duel(36104);set(g,1,{hand:[36136]});play(g,36104);assert.equal(g.pending.q.who,1)
 assert.equal(view(g,0).pending.options,undefined);assert(view(g,1).pending.options.length===2);assert(!JSON.stringify(view(g,0)).includes('secret'))
 assert.throws(()=>act(g,0,{action:'answer',n:0,pick:0}));assert.throws(()=>act(g,0,{action:'end'}),/Ждём/)
 label(g,'грааль');assert.equal(g.players[1].hp,20);assert.equal(g.players[0].hp,15);assert.equal(g.players[1].hand.length,1)}
{const g=duel(36104);set(g,1,{hand:[36430]});play(g,36104);label(g,'отродье');assert.equal(g.players[0].hp,15);assert.equal(g.players[1].hp,20)}
{const g=duel(36104);set(g,1,{hand:[36430]});set(g,0,{hp:3});play(g,36104);label(g,'отродье');assert.equal(g.trophy,1);assert.equal(g.players[0].dead,1)}
// Неизбежная атака
{const g=duel(36167);set(g,1,{hand:[36136]});play(g,36167);assert(!g.pending);assert.equal(g.players[1].hp,19)}
// Постоянки
{const g=duel(36104);set(g,0,{stay:[36153]});play(g,36104);assert.equal(g.players[1].hp,10);assert.deepEqual(g.players[0].stay,[36153])}
{const g=duel(36104);set(g,0,{stay:[36153]});set(g,1,{hp:9});play(g,36104);assert.deepEqual(g.players[0].stay,[]);assert(g.players[0].discard.includes(36153))}
{const g=duel(36122);set(g,0,{stay:[36152,36154],hp:10});play(g,36122);assert.equal(g.players[0].hp,14);assert.equal(g.players[0].hand.length,2)}
{const g=duel(36130);play(g,36130);act(g,0,{action:'end'});drain(g);assert.deepEqual(g.players[0].stay,[36130])}
{const g=duel(36104);set(g,1,{stay:[36126]});play(g,36104);label(g,'Драконьи');assert.equal(g.players[1].hp,20);assert.deepEqual(g.players[1].stay,[]);assert.equal(g.players[1].hand.length,1)}
{const g=duel(36148);set(g,0,{stay:[36130,36152],hp:10});play(g,36148);assert.equal(g.players[0].hand.length,2);act(g,0,{action:'end'});drain(g);act(g,1,{action:'end'});drain(g);assert.equal(g.players[0].hp,14)}
// Числа по жетонам, первая карта, удвоение, Нипутю
{const g=duel(36124);set(g,0,{dead:2});play(g,36124);assert.equal(g.players[0].power,3)}
{const g=duel(36139);set(g,0,{dead:2,stay:[36132]});play(g,36139);assert.equal(g.players[0].power,4)}
{const g=duel(36169);set(g,0,{power:4});play(g,36169);assert.equal(g.players[0].power,8)}
{const g=duel(36121);set(g,0,{hand:[36121,36003]});play(g,36121);assert.equal(g.players[0].hand.length,4)}
{const g=duel(36100);set(g,0,{power:5});play(g,36100);act(g,0,{action:'buy',zone:'magic',idx:0,card:36005});assert.equal(g.players[0].deck.at(-1),36005)}
{const g=duel(36105);set(g,0,{power:5});play(g,36105);act(g,0,{action:'buy',zone:'magic',idx:0,card:36005});assert.equal(g.players[1].hp,17)}
{const g=duel(36145);play(g,36145);assert.equal(g.players[0].hand.length,1)}
{const g=duel(36145);set(g,0,{discard:[36000,36000]});play(g,36145);assert.equal(g.players[1].hp,16)}
// Шальная магия возвращает чужую карту владельцу
{const g=duel(36005);g.players[1].deck.push(36103);play(g,36005);label(g,'Маг1');assert.equal(g.players[0].power,3);assert.deepEqual(g.players[1].discard,[36103])}
{const g=duel(36005);play(g,36005);label(g,'+2');assert.equal(g.players[0].power,2)}
// Р’льех следует за Ктулху и забирает уничтоженное
{const g=duel(36109);set(g,0,{discard:[36151,36003]});play(g,36109);label(g,'Пшик');assert.equal(g.city,0);assert.deepEqual(g.players[1].discard,[36003])}
// Главный приз
{const g=duel(36103);g.trophy=0;act(g,0,{action:'end'});assert.equal(g.pending?.q.options?.length??1,1);drain(g);assert.equal(g.players[0].hand.length,5)}
// Очки
assert.equal(score({hand:[36126,36126,36132],discard:[],play:[],stay:[],deck:[],dead:2,loser:false,bonus:0}).total,10+2-6)
// Правка требует согласия всех живых игроков
{const g=duel(36103,3);act(g,0,{action:'fix',target:1,field:'hp',delta:-3});assert.equal(g.players[1].hp,20);act(g,1,{action:'vote',yes:true});assert.equal(g.players[1].hp,20);act(g,2,{action:'vote',yes:true});assert.equal(g.players[1].hp,17);assert.equal(g.fix,null)
 act(g,0,{action:'fix',target:0,field:'power',delta:9});act(g,2,{action:'vote',yes:false});assert.equal(g.players[0].power,0)}
// Константин: второе свойство до следующей побеждённой легенды
{const g=duel(36165);g.players[0].prop='pa7';g.players[1].prop='pa0';play(g,36165);const x=g.players[0].extra;assert.equal(x.length,1);assert(!['pa0','pa7'].includes(x[0]));assert.equal(g.players[0].power,3)
 g.players[0].extra=['pa5'];g.players[0].hp=20;act(g,0,{action:'skill'});assert.equal(g.players[0].hp,16);assert.equal(g.players[0].hand.length,1)
 assert.deepEqual(view(g,1).players[0].extra,['pa5']);act(g,0,{action:'end'});drain(g);assert.deepEqual(g.players[0].extra,['pa5'])
 g.turn=1;g.players[1].power=30;act(g,1,{action:'buy',zone:'legends',idx:0,card:g.legends[0]});drain(g);assert.equal(g.players[0].extra,undefined)}
// Фатализатор: убийца выбирает один из двух жетонов
{const g=duel(36142);g.tokens=['ta9','ta9','ta18','ta7'];const pool=g.deadPool;set(g,1,{hp:4});play(g,36142);assert.equal(g.pending.q.who,0);assert.equal(g.pending.q.options.length,2);label(g,'−2 очка');assert.deepEqual(g.players[1].tokens,['ta18']);assert.equal(g.tokens.length,3);assert.equal(g.deadPool,pool-1)}
// Некромантика: обмен жетонами только с «Большим костецом»
{const mk=()=>{const g=duel(36110);set(g,0,{tokens:['ta9'],dead:1});set(g,1,{tokens:['ta5'],dead:1,hand:[]});return g}
 let g=mk();play(g,36110);assert(!g.pending);assert.deepEqual(g.players[0].tokens,['ta9'])
 g=mk();set(g,0,{stay:[36132]});play(g,36110);label(g,'Маг1');assert(!g.pending);assert.deepEqual(g.players[0].tokens,['ta5']);assert.deepEqual(g.players[1].tokens,['ta9']);assert.equal(g.players[0].hand.length,1);assert.equal(g.players[0].power,3)
 g=mk();set(g,0,{stay:[36132]});set(g,1,{hand:[36136]});play(g,36110);label(g,'Маг1');assert.equal(g.pending.q.who,1);label(g,'грааль');assert.deepEqual(g.players[0].tokens,['ta9'])
 g=mk();set(g,0,{stay:[36132]});set(g,1,{hand:[36430]});play(g,36110);label(g,'Маг1');label(g,'отродье');drain(g);assert.deepEqual(g.players[1].tokens,['ta9'])}
// Отсутствующий игрок и чат во время выбора
{const g=duel(36104);set(g,1,{hand:[36136]});play(g,36104);act(g,0,{action:'chat',text:'ау'});assert.throws(()=>act(g,0,{action:'assist'}),/30/);g.pending.at-=31000;act(g,0,{action:'assist'});assert(!g.pending);assert.equal(g.chat[0].message,'ау')}
// Бот вместо ушедшего игрока: выбор за него, его ход, возвращение и вход с другого устройства
{const g=duel(36104);set(g,1,{hand:[36136]});play(g,36104);assert.equal(g.pending.q.who,1);assert.throws(()=>act(g,1,{action:'sub',target:0}));act(g,0,{action:'sub',target:1});assert(!g.pending);assert.equal(g.players[1].bot,true)
 assert.throws(()=>act(g,1,{action:'end'}),/бот/);assert.throws(()=>act(g,0,{action:'sub',target:0}));act(g,0,{action:'end'});drain(g);assert(botTurn(g));const r=g.round;for(let k=0;k<60&&g.round===r;k++)stepBot(g);assert(g.round>r)
 act(g,1,{action:'back'});assert(!('sub' in g.players[1])&&!g.players[1].bot)
 assert.throws(()=>join(g,'Новый','t9'),/Партия уже идёт/);act(g,0,{action:'sub',target:1});join(g,'Новый','t9');assert.equal(g.players[1].name,'Новый');assert.equal(g.players[1].token,'t9');assert(!g.players[1].bot)
 act(g,0,{action:'sub',target:1});const n=act(g,0,{action:'reset'});assert(!n.players[1].bot)}
// Возвращение посреди чужого выбора не сбивает уже данные ответы
{const g=duel(36104,3);act(g,0,{action:'sub',target:1});g.players[0].hand=[36104];set(g,1,{hand:[36136]});play(g,36104);assert.equal(g.pending.q.who,0);act(g,1,{action:'back'});assert.equal(g.players[1].bot,true);label(g,'Маг1');drain(g);assert(!g.players[1].bot&&!('sub' in g.players[1]))}
// Игрок пропал на выборе свойства: партия всё равно начинается
{const g=fresh(2);join(g,'А','a');join(g,'Б','b');join(g,'В','c');act(g,0,{action:'start'});act(g,0,{action:'sub',target:1});for(const i of [0,2]){act(g,i,{action:'prop',card:g.players[i].props[0]});if(!g.players[i].third)act(g,i,{action:'choose',card:g.players[i].choices[0]})}
 if(g.phase==='choose')assert(view(g,0).wait.length);for(let k=0;k<3&&g.phase==='choose';k++)for(const i of [0,2])if(g.players[i].choices.length)act(g,i,{action:'choose',card:g.players[i].choices[0]})
 assert.equal(g.phase,'game')}
// Короткая партия: включает ведущий, доигрывается до конца, сохраняется для следующей; обычная не меняется
for(const v of [1,2])for(const n of [2,3,4,5]){
 const mk=short=>{const g=fresh(v);join(g,'А','a');for(let i=1;i<n;i++)act(g,0,{action:'addBot'});if(short)act(g,0,{action:'short'});act(g,0,{action:'start'});return g}
 const full=mk(false),g=mk(true),real=g.legend.concat(g.legends).filter(c=>!isEvent(c)).length
 assert.equal(full.deadPool,n*4);assert.equal(full.legend.length+full.legends.length+full.trash.filter(c=>c>=1433&&c<=1439).length,v===1?11-n:40)
 assert.equal(g.deadPool,Math.ceil(n*1.5));assert.equal(g.tokens.length,g.deadPool);assert.equal(real,v===1?3:6+n)
 const p=g.players[0];for(let k=0;k<6&&g.phase==='choose';k++)act(g,0,p.props.length?{action:'prop',card:p.props[0]}:{action:'choose',card:p.choices[0]})
 p.bot=true;for(let k=0;k<20000&&g.phase==='game';k++)stepBot(g);assert.equal(g.phase,'score');delete p.bot
 assert.equal(act(g,0,{action:'reset'}).short,true);assert(!act(full,0,{action:'reset'}).short)
}
{const g=fresh(1);join(g,'А','a');join(g,'Б','b');assert.throws(()=>act(g,1,{action:'short'}))}
// Каждая карта и каждый беспредел без ошибок и потерь
let runs=0
const part=+process.argv[2]||0,parts=+process.argv[3]||1
for(const c of new Set([36002,36005,36006,...decks[149],...decks[150],...decks[151],...decks[123]]))for(let r=0;r<(parts>1?20:12);r++){
 const g=table(2+r%4,0,r%2>0);g.turn=0
 for(const p of g.players){for(let k=0;k<8&&g.main.length;k++){const x=g.main.splice(rnd(g.main.length),1)[0];if(isEvent(x))g.trash.push(x);else p[['hand','discard','deck','stay'][k%4]].push(x)}p.stay=p.stay.filter(x=>{if([36126,36130,36132].includes(x)||kind(x)==='Место')return true;p.discard.push(x);return false});p.hp=1+rnd(25)}
 if(isEvent(c)){for(const z of ['trash','main'])if(g[z].includes(c))g[z].splice(g[z].indexOf(c),1);g.main.push(c);const x=g.market.pop();g.toppings.pop();g.players[0].discard.push(x)}
 else g.players[0].hand.unshift(c)
 const before=cards(g)
 if(isEvent(c))act(g,0,{action:'end'});else play(g,c)
 drain(g);assert.equal(cards(g),before,c);assert(g.players.every(p=>p.hp>0&&p.hp<=25&&p.power>=0));runs++
}
// Полные партии: случайные люди и боты
let games=0,steps=0
for(let n=1;n<=5;n++)for(let b=n===1?1:0;b<=5-n;b++)for(let r=0;r<4;r++){
 if((n+b)<2||(games++)%parts!==part)continue
 const g=table(n,b,false),all=cards(g)
 for(let k=0;k<4000&&g.phase==='game';k++){
  steps++
  if(g.pending){assert(!g.players[g.pending.q.who].bot);pick(g,rnd(g.pending.q.options.length));continue}
  if(botTurn(g)){stepBot(g);continue}
  const i=g.turn,p=g.players[i]
  if(rnd(3)===0&&skillOk(p))act(g,i,{action:'skill'})
  else if(p.hand.length){const j=rnd(p.hand.length);act(g,i,{action:'play',zone:'hand',idx:j,card:p.hand[j]})}
  else{const zs=['legends','market','magic','fam'].flatMap(z=>(z==='fam'?p.fam:g[z].slice(0,5)).map((c,idx)=>({zone:z,idx,card:c}))).filter(o=>price(p,o.zone,stats[o.card].cost,o.card)<=p.power)
   if(zs.length&&rnd(5))act(g,i,{action:'buy',...zs[rnd(Math.min(3,zs.length))]});else act(g,i,{action:'end'})}
  if(!g.pending){assert.equal(cards(g),all);assert.equal(g.toppings.length,g.market.length);assert(g.players.every(p=>p.hp>0&&p.hp<=25&&p.power>=0))}
  const size=JSON.stringify(g).length;assert(size<200000,size)
 }
 assert.equal(g.phase,'score','партия не закончилась');assert(g.players.every(p=>Number.isFinite(score(p,g.players).total)))
}
console.log('Автоправила: карт проверено',runs,'· партий',games,'· шагов',steps)
