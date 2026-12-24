// Автоматические правила Крутагидона 2: node auto2-test.mjs [доля] [всего долей]
import assert from 'node:assert/strict'
import {act,view,fresh,join,stepBot,botTurn} from './app/engine.js'
import {score,isEvent,stats} from './app/data.js'
import {names,kind,isStay} from './app/cards1.js'
import {usable,cap,price,powers,asLegend,skillOk} from './app/cards2.js'
import {stock} from './app/core.js'
import decks from './decks.json' with {type:'json'}
const rnd=n=>Math.floor(Math.random()*n)
const cards=g=>['main','market','legend','legends','trash','events','magic','weak','special','revealed'].flatMap(k=>g[k]).concat(g.players.flatMap(p=>['deck','hand','stay','fam','play','discard'].flatMap(k=>p[k]))).sort().join()
function table(n,bots=0,promo=false,plain=true){
 const g=fresh(2);for(let i=0;i<n;i++)join(g,'Маг'+i,'secret'+i)
 if(promo)act(g,0,{action:'promo'})
 for(let i=0;i<bots;i++)act(g,0,{action:'addBot'})
 act(g,0,{action:'start'});if(plain){for(const p of g.players){p.props=[];p.prop=null;if(p.third){delete p.third;p.fam.pop()}}g.tokens=undefined}
 for(let i=0;i<n;i++)if(g.players[i].props.length)act(g,i,{action:'prop',card:g.players[i].props[rnd(g.players[i].props.length)]})
 for(let i=0;i<n;i++)if(!g.players[i].third)act(g,i,{action:'choose',card:g.players[i].choices[0]})
 for(let i=0;i<n;i++)if(g.phase==='choose'&&g.players[i].third)act(g,i,{action:'choose',card:g.players[i].choices[0]})
 assert.equal(g.phase,'game')
 assert(g.auto);return g
}
const pick=(g,k)=>act(g,g.pending.q.who,{action:'answer',n:g.pending.answers.length,pick:k})
const label=(g,s)=>{assert(g.pending,'нет выбора: '+s);const k=g.pending.q.options.findIndex(o=>o.label.includes(s));assert(k>=0,s+' нет в '+JSON.stringify(g.pending.q));pick(g,k)}
function drain(g){let n=0;while(g.pending){assert(n++<400);pick(g,rnd(g.pending.q.options.length))}}
const set=(g,i,o)=>Object.assign(g.players[i],o)
const play=(g,c)=>act(g,g.turn,{action:'play',zone:'hand',idx:g.players[g.turn].hand.indexOf(c),card:c})
const use=(g,c)=>{const p=g.players[g.turn],z=p.stay.includes(c)?'stay':'play';act(g,g.turn,{action:'use',zone:z,idx:p[z].indexOf(c),card:c})}
const end=g=>act(g,g.turn,{action:'end'})
function duel(c,n=2){const g=table(n);g.turn=0;for(const p of g.players){p.hand=[];p.deck=Array(8).fill(36001);p.discard=[]}g.players[0].hand=[].concat(c);g.main=g.main.filter(x=>!isEvent(x));g.legend=g.legend.filter(x=>!isEvent(x));g.toppings=g.toppings.map(()=>0);return g}
const P=(g,i=0)=>g.players[i]
const hps=g=>g.players.map(p=>p.hp)
// Беспредел как будто открылся при пополнении барахолки. Следующим ходит Маг1
function chaos(c,n=2,prep=()=>{}){const g=duel([],n);g.turn=n-1;prep(g);if(c<1400){g.market.pop();g.toppings.pop();g.main.push(c)}else{g.legends.pop();g.legend.push(c)}end(g);return g}

for(const k of [5,8,9,10])for(const c of decks[k])assert(names[c]&&(isEvent(c)||kind(c)),c)

// Запреты и покупки
{const g=duel(1239)
 for(const b of [{action:'draw'},{action:'adjust',field:'chips',delta:1},{action:'loser',target:1},{action:'move',zone:'market',idx:0,card:g.market[0],to:'hand'},{action:'reveal',zone:'main'},{action:'trophy',target:0}])assert.throws(()=>act(g,0,b),/правилам/)
 play(g,1239);assert.equal(P(g).power,3);act(g,0,{action:'buy',zone:'magic',idx:0,card:36005});assert.equal(P(g).power,0)}
// Чипсины: только за легенды, вместе со скидкой
{const g=duel(1241);g.legends[0]=1401;set(g,0,{chips:4});play(g,1241);assert.equal(P(g).power,2)
 assert.throws(()=>act(g,0,{action:'buy',zone:'legends',idx:0,card:1401}),/мощи/)
 assert.throws(()=>act(g,0,{action:'buy',zone:'legends',idx:0,card:1401,chips:5}),/Чипсинами/)
 assert.throws(()=>act(g,0,{action:'buy',zone:'magic',idx:0,card:36005,chips:1}),/Чипсинами/)
 act(g,0,{action:'buy',zone:'legends',idx:0,card:1401,chips:4});assert.equal(P(g).power,0);assert.equal(P(g).chips,0);assert(P(g).discard.includes(1401))}
// Чипсина с барахолки достаётся покупателю, Вялая башня даёт две палочки
{const g=duel([]);g.market[0]=1255;g.toppings[0]=2;set(g,0,{power:3});act(g,0,{action:'buy',zone:'market',idx:0,card:1255});assert.equal(P(g).chips,2);assert.equal(P(g).discard.filter(c=>c===36000).length,2);assert.equal(g.market.length,g.toppings.length)}
// Сырная палочка: себя тоже можно, приз за себя не дают
{const g=duel(36004);set(g,1,{hp:1});play(g,36004);label(g,'Маг1');assert.equal(P(g).chips,3);assert.equal(g.trophy,0);assert.equal(P(g,1).dead,1);assert.equal(P(g,1).hp,20)}
{const g=duel(36004);set(g,0,{hp:1});play(g,36004);label(g,'Маг0');assert.equal(P(g).chips,3);assert.equal(g.trophy,-1);assert.equal(P(g).dead,1)}
// Приз даёт чипсину в конце хода, а не карту
{const g=duel([]);g.trophy=0;end(g);drain(g);assert(P(g).hand.length>=5||P(g).chips>=1);assert(P(g).chips>=1)}
// Урон и защита
{const g=duel(1200);play(g,1200);assert.deepEqual(hps(g),[20,14]);assert.equal(P(g).power,2)}
{const g=duel(1209,4);play(g,1209);assert.deepEqual(hps(g),[20,13,13,13])}
{const g=duel(1236,4);play(g,1236);assert.deepEqual(hps(g),[20,13,20,13])}
{const g=duel(1207);set(g,0,{hp:10});play(g,1207);assert.deepEqual(hps(g),[14,16])}
{const g=duel(1200);set(g,1,{hand:[1201]});play(g,1200);label(g,'Бесопанки');assert.deepEqual(hps(g),[17,20]);assert.equal(P(g,1).hand.length,1)}
{const g=duel(1200);set(g,1,{hand:[1220]});play(g,1200);label(g,'Ламповое');assert.equal(P(g,1).deck.at(-1),1220);assert.equal(P(g,1).hp,20)}
{const g=duel(1200);set(g,1,{hand:[1253]});play(g,1200);assert(!g.pending);assert.equal(P(g,1).hp,14)}
{const g=duel(1200);set(g,1,{hand:[1253],chips:1});play(g,1200);label(g,'Стаканчик');assert.equal(P(g,1).hp,19);assert.equal(P(g,1).chips,0);assert.deepEqual(P(g,1).hand,[1253])}
{const g=duel(1200);set(g,1,{hand:[1525,36003]});play(g,1200);label(g,'Никчему');assert.deepEqual(P(g,1).hand,[1525]);assert.deepEqual(P(g,1).discard,[36003])}
{const g=duel(1200);set(g,1,{hand:[1228],discard:[1225]});play(g,1200);label(g,'Близнец');assert.deepEqual(P(g,1).hand,[1225]);assert.deepEqual(P(g,1).discard,[1228])}
{const g=duel(1217);set(g,1,{hand:[1254]});play(g,1217);label(g,'парашют');assert.equal(P(g,1).chips,2);assert.equal(P(g).hand.length,1)}
// Перенаправление: атакующий тоже может защититься или вернуть атаку
{const g=duel(1200);set(g,1,{hand:[1519]});play(g,1200);label(g,'Бензопила');assert.deepEqual(hps(g),[14,20])}
{const g=duel([1200,1527]);set(g,1,{hand:[1519]});play(g,1200);label(g,'Бензопила');assert.equal(g.pending.q.who,0);label(g,'Сальный');assert.deepEqual(hps(g),[20,14])}
{const g=duel(1200);set(g,0,{hp:3});set(g,1,{hand:[1519]});play(g,1200);label(g,'Бензопила');assert.equal(g.trophy,1);assert.equal(P(g).dead,1)}
{const g=duel(1200);set(g,1,{hand:[1402]});play(g,1200);label(g,'Лошашные');assert.deepEqual(hps(g),[20,20])}
{const g=duel(1200);set(g,0,{loser:true,hp:15});set(g,1,{hand:[1402]});play(g,1200);label(g,'Лошашные');assert.deepEqual(hps(g),[9,20])}
{const g=duel(1431);set(g,1,{hand:[1519]});play(g,1431);label(g,'Бензопила');assert.deepEqual(g.players.map(p=>p.dead),[0,0])}
{const g=duel(1431);play(g,1431);assert.equal(P(g,1).dead,2);assert.equal(g.deadPool,6)}
// Неизбежность и запрет защиты
{const g=duel([1519,1200]);set(g,1,{hand:[1201]});play(g,1519);play(g,1200);assert(!g.pending);assert.equal(P(g,1).hp,14)}
{const g=duel([1407,1200]);set(g,1,{hand:[1201]});play(g,1407);play(g,1200);assert.equal(P(g,1).hp,14)}
{const g=duel(1415);set(g,1,{hand:[1203,1203],deck:[1203,1203]});play(g,1415);assert(!g.pending);assert.equal(P(g,1).hp,6);assert.equal(P(g).hand.length,2)}
// Лошара: не больше 15 жизней, +2 за Цирк, выход через архимага
{const g=duel(1250);set(g,1,{hp:5});play(g,1250);label(g,'Маг1');assert(P(g,1).loser);assert.equal(P(g,1).hp,15);assert.equal(P(g,1).dead,1)}
{const g=duel(1259);set(g,0,{loser:true,hp:15});play(g,1259);assert.equal(P(g).power,2)}
{const g=duel(1205);set(g,0,{loser:true,hp:10});play(g,1205);use(g,1205);label(g,'нормальным');assert(!P(g).loser);assert.equal(P(g).hp,17);assert.deepEqual(P(g).stay,[])}
{const g=duel(1400);play(g,1400);label(g,'Маг1');assert.equal(P(g).power,1);assert(P(g,1).loser)}
{const g=duel(1230);play(g,1230);use(g,1230);label(g,'Маг1');assert(P(g,1).loser);assert(g.trash.includes(1230))}
// Свойства включаются один раз за ход и только при выполненном условии
{const g=duel([1224,1225]);play(g,1224);assert.throws(()=>use(g,1224),/нельзя/);play(g,1225);use(g,1224);assert.equal(P(g).chips,1);assert.throws(()=>use(g,1224),/уже/)}
{const g=duel([1227,1521,1225]);play(g,1521);play(g,1225);play(g,1227);const was=P(g).power;use(g,1227);assert.equal(P(g).power,was+9)}
{const g=duel([1227,1227]);play(g,1227);play(g,1227);use(g,1227);use(g,1227);assert.equal(P(g).power,12);assert.throws(()=>use(g,1227),/уже/)}
{const g=duel([1239,1410]);play(g,1239);play(g,1410);use(g,1410);assert.equal(P(g).power,6)}
{const g=duel([1235,1225],3);play(g,1225);play(g,1235);use(g,1235);assert.deepEqual(hps(g),[20,14,14])}
{const g=duel(1429);set(g,0,{stay:[1256]});play(g,1429);use(g,1429);assert.equal(P(g,1).hp,14);assert.throws(()=>use(g,1429),/уже/);end(g);drain(g);assert(P(g).stay.includes(1429))}
{const g=duel(1237);play(g,1237);assert.equal(P(g).power,2)}
{const g=duel([1225,1237]);play(g,1225);play(g,1237);assert.equal(P(g).power,8)}
// Постоянки
{const g=duel([]);set(g,1,{stay:[1231,1232,1255,1424],dead:2});end(g);if(!g.pending)assert(P(g,1).power>=5)}
{const g=duel(1200);set(g,0,{stay:[1432]});play(g,1200);assert.equal(P(g,1).hp,8)}
{const g=duel(1200);set(g,0,{stay:[1423],hp:10});play(g,1200);assert.equal(P(g).hp,16)}
{const g=duel([1200,1200]);set(g,0,{stay:[1430]});play(g,1200);assert.equal(P(g).power,8);play(g,1200);assert.equal(P(g).power,10)}
{const g=duel(36004);set(g,0,{stay:[1257]});play(g,36004);label(g,'Маг1');assert.equal(P(g,1).hp,17);assert.equal(P(g).power,2)}
{const g=duel(36000);set(g,0,{stay:[1405]});play(g,36000);assert.equal(P(g).power,3)}
{const g=duel([]);set(g,0,{stay:[1256,1423],hp:25});g.main=Array(20).fill(1225);end(g);assert.equal(P(g).hand.length,8)}
{const g=duel(1244);set(g,0,{dead:1});play(g,1244);assert.equal(P(g).chips,2)}
{const g=duel(1249);set(g,0,{dead:1,stay:[1244,1512]});play(g,1249);assert.equal(P(g).power,8)}
{const g=duel(1427);play(g,1427);assert.equal(P(g).power,7)}
{const g=duel(1427);set(g,0,{dead:1});play(g,1427);label(g,'Уничтожить');assert.equal(P(g).dead,0);assert.equal(P(g).power,0)}
{const g=duel(1240);g.trophy=0;set(g,0,{stay:[1256]});play(g,1240);assert.equal(P(g).power,2)}
{const g=duel(1412);set(g,0,{power:20});play(g,1412);const c=g.market[0];act(g,0,{action:'buy',zone:'market',idx:0,card:c});label(g,'руку');assert(P(g).hand.includes(c))}
{const g=duel([]);g.legends[0]=1401;set(g,0,{stay:[1258],power:9});act(g,0,{action:'buy',zone:'legends',idx:0,card:1401});label(g,'Наверх');assert.equal(P(g).deck.at(-1),1401)}
// Браталити, Палочка-ушаталочка, миниганочка, Бузящая палочка
{const g=duel([1212,1200]);set(g,1,{hp:3});play(g,1212);play(g,1200);label(g,'Забрать');const c=g.pending.q.options[0].card;pick(g,0);assert(P(g).discard.includes(c));assert.equal(P(g).dead,1);assert.equal(P(g,1).dead,0);assert.equal(g.deadPool,7);assert.equal(g.trophy,0)}
{const g=duel(1422);set(g,1,{hp:1});play(g,1422);assert.equal(g.phase,'score');assert.equal(g.winner,0);act(g,0,{action:'resume'});assert.equal(g.winner,undefined)}
{const g=duel(1422);play(g,1422);assert.equal(g.phase,'game');assert.equal(P(g,1).hp,19);assert.equal(P(g).power,8)}
{const g=duel(1421);set(g,1,{hp:7});play(g,1421);for(let k=0;k<4;k++)label(g,'Маг1');assert.equal(P(g).power,6);assert.equal(P(g,1).dead,2);assert.equal(P(g,1).hp,20)}
{const g=duel(1403,4);set(g,1,{hp:5});set(g,2,{hp:5});play(g,1403);label(g,'Маг1');assert.deepEqual(hps(g),[20,20,20,10])}
{const g=duel(1416);play(g,1416);assert.equal(P(g,1).dead,1);assert.equal(g.trophy,0)}
{const g=duel(1528,3);set(g,0,{stay:[1401]});play(g,1528);label(g,'3');assert.equal(hps(g).reduce((a,b)=>a+b),52)}
{const g=duel(1252);set(g,1,{chips:5});play(g,1252);label(g,'Украсть');assert.deepEqual(g.players.map(p=>p.chips),[2,3])}
{const g=duel(1251);set(g,0,{chips:1});play(g,1251);label(g,'Потратить');label(g,'Маг1');assert.equal(P(g,1).hp,10);assert.equal(P(g).chips,0)}
{const g=duel(1404);set(g,0,{hp:4});play(g,1404);label(g,'Маг1');label(g,'Жизнями');assert.deepEqual(hps(g),[20,4])}
{const g=duel(1411);set(g,0,{dead:1});play(g,1411);assert.deepEqual(g.players.map(p=>p.dead),[0,1])}
// Чужая карта возвращается владельцу, постоянка от шальной магии остаётся
{const g=duel(1413);set(g,1,{deck:[36003,36003,36003,1225]});play(g,1413);label(g,'Пивохран');assert.equal(P(g).power,6);assert.equal(P(g,1).discard.length,4);assert.deepEqual(P(g).play,[1413])}
{const g=duel(36005);P(g,1).deck.push(1231);play(g,36005);label(g,'Маг1');assert.deepEqual(P(g).stay,[1231]);assert.equal(P(g).power,1)}
{const g=duel(36005);P(g,1).deck.push(1227);play(g,36005);label(g,'Маг1');label(g,'Применить');assert.equal(P(g).power,3);assert.deepEqual(P(g,1).discard,[1227])}
{const g=duel(1513);set(g,1,{hand:[36004,36003]});play(g,1513);label(g,'Разыграть');label(g,'Маг1');assert.equal(P(g,1).hp,19);assert.deepEqual(P(g,1).hand,[36003]);assert.deepEqual(P(g,1).discard,[36004])}
{const g=duel(1216);P(g).deck.push(1225);play(g,1216);label(g,'мощи');assert.equal(P(g).power,6)}
{const g=duel(1506);play(g,1506);assert.equal(P(g).hp,14);assert.equal(P(g).power,5)}
{const g=duel(1510);play(g,1510);end(g);drain(g);set(g,1,{hand:[]});const left=P(g,1).less;assert.equal(left,1);g.main=g.main.filter(x=>!isEvent(x));set(g,1,{stay:[],play:[]});end(g);assert.equal(P(g,1).hand.length>=4,true)}
{const g=duel([]);g.levi=1;set(g,0,{hand:[36001],deck:[1509]});P(g).hand=[1219];play(g,1219);assert(!P(g).hand.includes(1509));assert(P(g,1).deck.includes(1509));assert.equal(P(g).dead,1)}
// Беспределы
{const g=chaos(1115);assert.deepEqual(hps(g),[15,15])}
{const g=chaos(1112);assert.deepEqual(g.players.map(p=>p.chips),[1,1]);assert.equal(g.legends.length,3)}
{const g=chaos(1103);assert.equal(g.legends.length,4)}
{const g=chaos(1113,2,g=>set(g,0,{loser:true,hp:15}));assert.deepEqual(g.players.map(p=>p.chips),[0,1])}
{const g=chaos(1118);assert.deepEqual(hps(g),[18,18])}
{const g=chaos(1110);assert(g.toppings.filter(Boolean).length>=4)}
{const g=chaos(1436,2,g=>set(g,0,{loser:true,hp:15}));assert.deepEqual(g.players.map(p=>p.loser),[false,true])}
{const g=chaos(1437);assert.deepEqual(hps(g),[5,5])}
{const g=chaos(1434);assert(g.players.every(p=>p.hand.filter(c=>c===36000).length===3))}
{const g=chaos(1435,2,g=>set(g,0,{dead:2}));assert.equal(P(g).chips,2)}
{const g=chaos(1433,2,g=>{g.legends=[1401,1401,1401]});assert.deepEqual(hps(g),[12,12])}
{const g=chaos(1114,3);while(g.pending){const k=g.pending.q.options.findIndex(o=>o.label==='Маг2');pick(g,k)}assert.deepEqual(g.players.map(p=>p.loser),[false,false,true])}
{const g=chaos(1111,2,g=>set(g,0,{hp:4}));assert(P(g).loser);assert.equal(P(g).hp,15)}
// Беспредел от карты игрока: он источник урона и получает приз
{const g=duel(1210);g.main.push(1115);set(g,1,{hp:2});play(g,1210);label(g,names[1115]);assert.equal(P(g,1).dead,1);assert.equal(g.trophy,0);assert.equal(P(g).power,6)}
{const g=chaos(1115,2,g=>set(g,1,{hp:2}));assert.equal(g.trophy,-1);assert.equal(P(g,1).dead,1)}
// Очки
const pts=(hand,more={})=>score({hand,discard:[],play:[],stay:[],deck:[],dead:0,loser:false,bonus:0,...more}).total
assert.equal(pts([1233,1225]),4);assert.equal(pts([1408,1401]),10);assert.equal(pts([36000,36000]),-2);assert.equal(pts([1405,36000,36000]),7)
assert.equal(pts([36001],{loser:true}),-5);assert.equal(pts([1259],{loser:true}),7);assert.equal(pts([],{dead:2}),-6)
// Правка чипсин и жетона лошары
{const g=duel([]);act(g,0,{action:'fix',target:1,field:'loser',delta:1});act(g,1,{action:'vote',yes:true});assert(P(g,1).loser&&P(g,1).hp===15)}

// Каждая карта и каждый беспредел без ошибок и потерь
const sane=g=>{assert(g.players.every(p=>p.hp>0&&p.hp<=cap(p)&&p.power>=0&&p.chips>=0&&p.dead>=0));assert(stock(g)>=0);assert.equal(g.toppings.length,g.market.length);assert(g.toppings.every(n=>n>=0))}
let runs=0
const part=+process.argv[2]||0,parts=+process.argv[3]||1
for(const c of new Set([36000,36004,36005,...decks[8],...decks[9],...decks[10],...decks[5]]))for(let r=0;r<(parts>1?16:8);r++){
 const g=table(2+r%4,0,true,r%2>0);g.turn=0
 for(const p of g.players){for(let k=0;k<10;k++){const pile=k%5===4?g.legend:g.main,x=pile.splice(rnd(pile.length),1)[0];if(isEvent(x))g.trash.push(x);else p[isStay(x)&&k%2?'stay':['hand','discard','deck','play'][k%4]].push(x)}if(p!==g.players[0])p.discard.push(...p.play.splice(0));p.chips=rnd(5);p.loser=!rnd(3);p.dead=rnd(3);p.hp=1+rnd(cap(p));g.deadPool-=p.dead}
 if(isEvent(c)){for(const z of ['trash','main','legend'])if(g[z].includes(c))g[z].splice(g[z].indexOf(c),1);const m=c>1400?'legends':'market';g[c>1400?'legend':'main'].push(c);const x=g[m].pop();if(m==='market')g.toppings.pop();g.players[0].discard.push(x)}
 else g.players[0].hand.unshift(c)
 const before=cards(g)
 if(isEvent(c))end(g);else play(g,c)
 drain(g);sane(g)
 if(powers[c]&&g.phase==='game'&&usable(P(g),c)&&(P(g).stay.includes(c)||P(g).play.includes(c))){use(g,c);drain(g);sane(g)}
 assert.equal(cards(g),before,c);runs++
}
// Полные партии: случайные люди и боты
let games=0,steps=0,wins=0,used=0
for(let n=1;n<=5;n++)for(let b=n===1?1:0;b<=5-n;b++)for(let r=0;r<4;r++){
 if((n+b)<2||(games++)%parts!==part)continue
 const g=table(n,b,!!(r%2),false),all=cards(g)
 for(let k=0;k<4000&&g.phase==='game';k++){
  steps++
  if(g.pending){assert(!g.players[g.pending.q.who].bot);assert(!JSON.stringify(view(g,0)).includes('secret'));pick(g,rnd(g.pending.q.options.length));continue}
  if(botTurn(g)){stepBot(g);continue}
  const i=g.turn,p=g.players[i],now=['play','stay'].flatMap(z=>p[z].map((card,idx)=>({zone:z,idx,card}))).filter(o=>usable(p,o.card))
  if(now.length&&rnd(2)){act(g,i,{action:'use',...now[rnd(now.length)]});used++}
  else if(skillOk(p)&&rnd(2))act(g,i,{action:'skill'})
  else if(p.tokens.includes('tb4')&&p.chips>4)act(g,i,{action:'redeem'})
  else if(p.hand.length){const j=rnd(p.hand.length);act(g,i,{action:'play',zone:'hand',idx:j,card:p.hand[j]})}
  else{const zs=['legends','market','magic','fam'].flatMap(z=>(z==='fam'?p.fam:g[z].slice(0,5)).map((card,idx)=>({zone:z,idx,card,chips:asLegend(p,z)?Math.min(p.chips,Math.max(0,price(p,z,stats[card].cost,card)-p.power)):0}))).filter(o=>price(p,o.zone,stats[o.card].cost,o.card)-o.chips<=p.power)
   if(zs.length&&rnd(5))act(g,i,{action:'buy',...zs[rnd(Math.min(3,zs.length))]});else end(g)}
  if(!g.pending){assert.equal(cards(g),all);sane(g)}
  const size=JSON.stringify(g).length;assert(size<200000,size)
 }
 assert.equal(g.phase,'score','партия не закончилась');wins+=g.winner!=null;assert(g.players.every(p=>Number.isFinite(score(p,g.players).total)))
}
console.log('Чипсихоз: карт проверено',runs,'· партий',games,'· шагов',steps,'· свойств',used,'· побед ушаталочкой',wins)
