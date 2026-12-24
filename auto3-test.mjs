// Жетоны дохлых колдунов, колдунские свойства, планшеты и «Нил»: node auto3-test.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {act,view,fresh,join} from './app/engine.js'
import {score,isEvent,stats} from './app/data.js'
import {kind} from './app/cards1.js'
import {price} from './app/cards2.js'
import {tokenText,propText,board} from './app/tokens.js'
import decks from './decks.json' with {type:'json'}
const rnd=n=>Math.floor(Math.random()*n)
const pick=(g,k)=>act(g,g.pending.q.who,{action:'answer',n:g.pending.answers.length,pick:k})
const label=(g,s)=>{assert(g.pending,'нет выбора: '+s);const k=g.pending.q.options.findIndex(o=>o.label.includes(s));assert(k>=0,s+' нет в '+JSON.stringify(g.pending.q));pick(g,k)}
const drain=g=>{let n=0;while(g.pending){assert(n++<400);pick(g,rnd(g.pending.q.options.length))}}
const play=(g,c)=>act(g,g.turn,{action:'play',zone:'hand',idx:g.players[g.turn].hand.indexOf(c),card:c})
const end=g=>act(g,g.turn,{action:'end'}),P=(g,i=0)=>g.players[i],set=(g,i,o)=>Object.assign(g.players[i],o)
// props[i]: свойство игрока i
function duel(v,cards,{n=2,props=[],promo=false}={}){
 const g=fresh(v);for(let i=0;i<n;i++)join(g,'Маг'+i,'secret'+i)
 if(promo)act(g,0,{action:'promo'})
 act(g,0,{action:'start'})
 for(const [i,p] of g.players.entries())p.props=props[i]?[props[i],'x']:[]
 for(let i=0;i<n;i++)if(props[i])act(g,i,{action:'prop',card:props[i]})
 for(let i=0;i<n;i++)if(!P(g,i).third)act(g,i,{action:'choose',card:P(g,i).choices[0]})
 for(let i=0;i<n;i++)if(P(g,i).third)act(g,i,{action:'choose',card:P(g,i).choices[0]})
 assert.equal(g.phase,'game')
 if(!props.includes('pb8'))g.turn=0
 for(const p of g.players){p.hand=[];p.deck=Array(9).fill(36001);p.discard=[]}
 P(g).hand=[].concat(cards);g.main=g.main.filter(x=>!isEvent(x));g.legend=g.legend.filter(x=>!isEvent(x));g.toppings=g.toppings.map(()=>0)
 return g
}
const next=(g,...ids)=>{for(const id of ids){const k=g.tokens.indexOf(id);if(k>=0)g.tokens.splice(k,1);else g.tokens.shift()}g.tokens.push(...ids.reverse())}
// Маг0 убивает Мага1 (hp 1), и тот тянет жетон id
function die(id,{prep=()=>{},n=2,loser=false}={}){
 const v=id[1]==='a'?1:2,c=v===1?36104:1200,g=duel(v,c,{n});next(g,id)
 for(let i=2;i<n;i++)P(g,i).hp=20
 P(g,1).hp=1;if(loser)P(g,1).loser=true;prep(g,P(g,1),P(g,0));play(g,c);if(g.pending&&n>2)label(g,'Маг1')
 assert(P(g,1).tokens.includes(id)||g.pending,id);return g
}
const same=g=>{assert.equal(g.tokens.length,g.deadPool);for(const p of g.players)assert.equal(p.tokens.length,p.dead)}

// Картинки, тексты, планшеты
assert.equal(Object.keys(tokenText).length,50);assert.equal(Object.keys(propText).length,18)
for(const id of [...Object.keys(tokenText),...Object.keys(propText),1518])assert(fs.existsSync('public/c/'+id+'.webp'),id)
for(const c of [...decks[151],...decks[123],...decks[10],...decks[5]])assert(fs.existsSync('public/c/'+board(c).img+'.webp'),c)

// Подготовка: по два свойства, при пяти игроках первой части по одному; чужое не видно
for(const v of [1,2])for(let n=2;n<=5;n++){
 const g=fresh(v);for(let i=0;i<n;i++)join(g,'М'+i,'secret'+i);act(g,0,{action:'start'})
 const all=g.players.flatMap(p=>p.props);assert.equal(all.length,n*(v===1&&n===5?1:2));assert.equal(new Set(all).size,all.length)
 assert.throws(()=>act(g,0,{action:'choose',card:P(g).choices[0]}),/свойство/);assert.throws(()=>act(g,0,{action:'prop',card:P(g,1).props[0]}))
 act(g,1,{action:'prop',card:P(g,1).props[0]});const s=view(g,0);assert.equal(s.players[1].prop,null);assert.deepEqual(s.players[1].props,[]);assert.equal(s.tokens,undefined);assert.equal(s.spare,undefined)
 assert.equal(g.tokens.length,4*n);assert.equal(new Set(g.tokens).size,4*n)
}

// Первая часть: жетоны
{const g=die('ta0',{prep:g=>{g.legends=[36162]}});assert.equal(P(g,1).hp,13);same(g)}
{const g=die('ta1',{prep:(g,p,q)=>{q.discard=[36003]}});label(g,'Пшик');assert(P(g,1).discard.includes(36003));assert.deepEqual(P(g).discard,[])}
{const g=duel(1,36006);set(g,1,{tokens:['ta2'],dead:1});play(g,36006);label(g,'Маг1');assert.equal(P(g,1).hp,16)}
{const g=die('ta3');assert.deepEqual(P(g,1).discard,[36000,36000])}
{const g=die('ta4');assert.equal(P(g,1).hp,11)}
{const g=die('ta5');assert.equal(P(g,1).hand.length,1)}
{const g=die('ta6');assert.deepEqual(P(g,1).discard,[36000])}
{const g=duel(1,[]);const p=P(g);const at=(z,n,c)=>price(p,z,n,c);p.tokens=['ta7','ta8','ta14'];assert.deepEqual([at('market',3,36139),at('market',3,36126),at('market',3,36152),at('legends',9,36158),at('magic',3,36005),at('market',3,36100),at('market',3,36113)],[4,4,3,10,4,4,4])
 p.power=3;assert.throws(()=>act(g,0,{action:'buy',zone:'magic',idx:0,card:36005}),/мощи/);p.power=4;act(g,0,{action:'buy',zone:'magic',idx:0,card:36005});assert.equal(P(g).power,0)}
{const g=duel(1,[]);set(g,1,{tokens:['ta10'],dead:1,hand:[36136]});g.market.pop();g.toppings.pop();g.main.push(36420);end(g);assert(!g.pending||!g.pending.q.defence);drain(g)}
{const g=die('ta11',{prep:(g,p)=>p.deck.push(36103)});assert(P(g).hand.includes(36103))}
{const g=die('ta12',{prep:(g,p)=>{p.hand=[36003]}});assert.deepEqual(P(g,1).hand,[]);assert(g.trash.includes(36003))}
{const g=die('ta13');assert.equal(P(g).hp,12)}
{const g=die('ta13',{prep:(g,p,q)=>{q.hp=5}});assert.equal(P(g).dead,1);assert.equal(g.trophy,1);same(g)}
{const g=die('ta15',{prep:(g,p)=>{p.hand=[36003,36003,36001]}});assert.equal(P(g,1).hand.length,1)}
{const g=die('ta16',{prep:(g,p)=>{p.discard=[36003,36001]}});label(g,'Пшик');assert.deepEqual(P(g,1).discard,[36001])}
{const g=die('ta17',{prep:(g,p)=>{p.discard=[36003]}});assert.deepEqual(P(g,1).discard,[])}
{const g=die('ta19',{prep:(g,p)=>{p.hand=[36003,36003,36001,36001]}});drain(g);assert.equal(P(g,1).hand.length,1)}

// Вторая часть: жетоны
{const g=die('tb1',{prep:(g,p)=>{p.chips=4}});assert.equal(P(g,1).hp,16)}
{const g=die('tb2',{n:3});assert.deepEqual(g.players.map(p=>p.chips),[1,0,1])}
{const g=duel(2,36004);set(g,0,{tokens:['tb3'],dead:1});play(g,36004);label(g,'Маг1');assert.equal(P(g,1).hp,15)}
{const g=duel(2,[]);set(g,0,{tokens:['tb4'],dead:1,chips:4});assert.throws(()=>act(g,0,{action:'redeem'}),/5 чипсин/);P(g).chips=6;act(g,0,{action:'redeem'});assert.equal(P(g).dead,0);assert.equal(P(g).chips,1);assert.deepEqual(P(g).tokens,[])}
{const g=die('tb6');assert(P(g,1).loser&&P(g,1).hp===15)}
{const g=die('tb6',{loser:true});assert(!P(g,1).loser)}
{const g=die('tb7',{prep:(g,p)=>{p.hand=[1401,36003]}});assert.deepEqual(P(g,1).hand,[36003]);assert(P(g,1).deck.includes(1401))}
{const g=die('tb8',{prep:(g,p)=>{p.discard=[1225]}});assert.deepEqual(P(g).discard,[1225])}
{const g=die('tb9',{prep:(g,p)=>p.deck.push(36003)});label(g,'Уничтожить');assert(g.trash.includes(36003))}
{const g=die('tb10',{prep:(g,p)=>{p.discard=[1401,1423]}});assert.equal(P(g,1).discard.filter(c=>c===36000).length,2)}
{const g=die('tb11',{prep:(g,p)=>{p.hand=[36003]}});assert.equal(g.pending.q.who,0);label(g,'Показать');assert.deepEqual(P(g,1).hand,[])}
{const g=die('tb12',{prep:(g,p)=>{p.deck.push(1401);next(g,'tb12','tb26')}});assert.equal(P(g,1).dead,2);assert.equal(P(g,1).deck.at(-1),1401);same(g)}
{const g=die('tb13',{prep:(g,p,q)=>{q.hp=7}});assert.deepEqual(g.players.map(p=>p.hp),[20,7])}
{const g=die('tb14',{prep:(g,p)=>{p.stay=[1256]}});assert.deepEqual(P(g,1).stay,[]);assert(P(g,1).deck.includes(1256))}
{const g=die('tb15',{loser:true,prep:g=>next(g,'tb15','tb26')});assert.equal(P(g,1).dead,2)}
{const g=die('tb16',{prep:(g,p,q)=>{q.loser=true;q.hp=15}});assert.equal(g.pending.q.who,0);label(g,'нормальным');assert(!P(g).loser)}
{const g=die('tb17',{prep:(g,p)=>{p.chips=5}});assert.equal(P(g,1).chips,2)}
{const g=die('tb18');assert.deepEqual(P(g,1).deck.slice(0,2),[36000,36000])}
{const g=die('tb20',{prep:(g,p,q)=>q.discard.push(36001)});label(g,'Знак');assert.deepEqual(P(g,1).hand,[36001])}
{const g=die('tb21');assert.equal(P(g,1).deck.at(-1),36000)}
{const g=die('tb22');assert(P(g,1).loser)}
{const g=die('tb23');assert.equal(P(g,1).chips,1)}
{const g=die('tb24');assert.equal(P(g).chips,2)}
{const g=die('tb25',{prep:(g,p)=>{p.hand=[1239,36003]}});assert.equal(P(g,1).hp,15)}
{const g=die('tb27',{prep:(g,p)=>{p.discard=[1401]}});assert.equal(P(g,1).hp,16)}
{const g=die('tb28',{prep:g=>{g.main.push(1115);next(g,'tb28','tb26')}});assert.equal(P(g,1).dead,2);assert(g.trash.includes(1115))}
{const g=duel(2,[]);g.trophy=0;set(g,0,{tokens:['tb29'],dead:1});end(g);assert.equal(P(g).chips,0)}
// Мрачный Дого отменяет мгновенный эффект
{const g=die('tb6',{prep:(g,p)=>{p.discard=[1517]}});assert(!P(g,1).loser);assert.equal(P(g,1).dead,1)}

// Карты, которые двигают жетоны
{const g=duel(1,36125);set(g,0,{hand:[36125,36103],tokens:['ta9','ta5'],dead:2,hp:24});g.tokens.splice(0,2);g.deadPool-=2;g.tokens=g.tokens.filter(x=>x!=='ta9'&&x!=='ta5');g.deadPool=g.tokens.length;play(g,36125);label(g,'Огнище');label(g,'−4');assert.deepEqual(P(g).tokens,['ta5']);assert(g.tokens.includes('ta9'));same(g)}
{const g=duel(2,1411);set(g,0,{tokens:['tb23','tb22'],dead:2});play(g,1411);label(g,'Стань лошарой');assert(P(g,1).loser);assert.deepEqual(P(g,1).tokens,['tb22']);assert.deepEqual(P(g).tokens,['tb23'])}
{const g=duel(2,1416);next(g,'tb26','tb22','tb23');const was=g.deadPool;play(g,1416);assert.equal(g.pending.q.options.length,3);label(g,'Стань лошарой');assert(P(g,1).loser);assert.equal(g.deadPool,was-1);same(g)}
{const g=duel(2,1427);set(g,0,{tokens:['tb4','tb23'],dead:2});play(g,1427);label(g,'Уничтожить');label(g,'5 чипсин');assert.deepEqual(P(g).tokens,['tb23'])}
{const g=duel(2,[1212,1200]);next(g,'tb23');set(g,1,{hp:3});play(g,1212);play(g,1200);label(g,'Забрать');drain(g);assert.equal(P(g,1).chips,0);assert(P(g).chips>=1);assert(P(g).tokens.includes('tb23'));same(g)}
{const g=duel(2,1200,{promo:true});set(g,0,{tokens:['tb26'],dead:1});set(g,1,{hand:[1523],tokens:['tb22'],dead:1});play(g,1200);label(g,'Мескалито');label(g,'Обменяться');assert.deepEqual(g.players.map(p=>p.tokens[0]),['tb22','tb26']);assert(P(g).loser)}
{const g=duel(2,1200);g.tokens=['tb22'];set(g,1,{hand:[1512]});play(g,1200);label(g,'Клуб');label(g,'Применить');assert(P(g).loser);assert.deepEqual(g.tokens,['tb22']);assert.equal(P(g).dead,0)}
{const g=duel(1,[]);set(g,0,{tokens:['ta5'],dead:1});set(g,1,{tokens:['ta6'],dead:1});g.market.pop();g.toppings.pop();g.main.push(36417);end(g);assert.deepEqual(g.players.flatMap(p=>p.tokens).sort(),['ta5','ta6'])}

// Очки
const pts=(more,all)=>score({hand:[],discard:[],play:[],stay:[],deck:[],dead:0,loser:false,bonus:0,...more},all).total
assert.equal(pts({dead:1,tokens:['ta9']}),-7);assert.equal(pts({dead:1,tokens:['tb3']}),-7);assert.equal(pts({dead:1,tokens:['tb0']}),-8);assert.equal(pts({dead:2,tokens:['tb0','tb5']}),0)
assert.equal(pts({dead:1,tokens:['tb0']},[{tokens:['tb0']},{tokens:['tb5']}]),0)
assert.equal(pts({dead:1,tokens:['tb19'],hand:[36000,36000]}),-7);assert.equal(pts({dead:1,tokens:['tb22'],loser:true}),-13);assert.equal(pts({dead:1,tokens:['tb22']}),-3)
assert.equal(pts({prop:'pb5',hand:[1239,1414]})-pts({hand:[1239,1414]}),2);assert.equal(pts({prop:'pb1',hand:[1408,1519]})-pts({hand:[1408,1519]}),2)

// Свойства первой части
for(const [c,zone] of [[36100,'deck'],[36103,'discard']]){const g=duel(1,[],{props:['pa0']});g.market[0]=c;set(g,0,{power:9});act(g,0,{action:'buy',zone:'market',idx:0,card:c});assert.equal(P(g)[zone].at(-1),c)}
{const g=duel(1,[],{props:['pa1']});g.market[0]=36113;set(g,0,{power:9});act(g,0,{action:'buy',zone:'market',idx:0,card:36113});end(g);assert.equal(P(g).hand.length,6)}
{const g=duel(1,[36001,36103,36127,36152],{props:['pa2']});play(g,36001);play(g,36103);play(g,36127);drain(g);const h=P(g).hand.length;play(g,36152);assert.equal(P(g).hand.length,h)}
{const g=duel(1,[36120,36122],{props:['pa3']});play(g,36120);const was=P(g).power;play(g,36122);assert.equal(P(g).power,was+2+stats[36122].power)}
{const g=duel(1,[36127,36136],{props:['pa4']});set(g,0,{discard:[36103]});play(g,36127);play(g,36136);label(g,'Огнище');assert.equal(P(g).deck.at(-1),36103)}
{const g=duel(1,[],{props:['pa5']});act(g,0,{action:'skill'});assert.equal(P(g).hp,16);assert.equal(P(g).hand.length,1);assert.throws(()=>act(g,0,{action:'skill'}),/уже/)}
{const g=duel(1,[],{props:['pa5']});set(g,0,{hp:3});assert.throws(()=>act(g,0,{action:'skill'}),/4 жизни/)}
{const g=duel(1,36103,{props:['pa6']});P(g).deck.push(36003);play(g,36103);label(g,'Сбросить');assert.deepEqual(P(g).discard,[36003])}
{const g=duel(1,36144,{props:['pa7']});set(g,0,{hp:5});play(g,36144);drain(g);assert.equal(P(g).hp,5+stats[36144].vp)}
// Свойства второй части
{const g=duel(2,[],{props:['pb0']});set(g,0,{power:99});g.market[0]=1213;act(g,0,{action:'buy',zone:'market',idx:0,card:1213});end(g);assert.equal(P(g).hand.length,6)}
{const g=duel(2,[],{props:['pb1']});assert.equal(P(g).fam.length,3);assert.equal(new Set(P(g).fam).size,3);const c=P(g).fam[0];set(g,0,{chips:6});act(g,0,{action:'buy',zone:'fam',idx:0,card:c,chips:6});assert(P(g).discard.includes(c));assert.equal(P(g).chips,0)}
{const g=duel(2,[],{props:['pb2']});set(g,0,{power:99});g.market[0]=1225;act(g,0,{action:'buy',zone:'market',idx:0,card:1225});label(g,'Наверх');assert.equal(P(g).deck.at(-1),1225)}
{const g=duel(2,[],{props:['pb3']});set(g,0,{power:99,loser:true,hp:15});g.market[0]=1200;act(g,0,{action:'buy',zone:'market',idx:0,card:1200});label(g,'нормальным');assert(!P(g).loser);assert.equal(P(g).chips,1)}
{const g=duel(2,[1239,1225],{props:['pb4']});play(g,1239);assert.throws(()=>act(g,0,{action:'skill'}),/2 сокровища/);play(g,1225);act(g,0,{action:'skill'});assert.equal(P(g).chips,1)}
{const g=duel(2,[],{props:['pb5']});assert.equal(price(P(g),'market',5,1239),4);assert.equal(price(P(g),'legends',9,1414),8);assert.equal(price(P(g),'market',5,1225),5)}
{const g=duel(2,1256,{props:['pb6']});play(g,1256);assert.equal(P(g).chips,1)}
{const g=fresh(2);join(g,'a','x');join(g,'b','y');act(g,0,{action:'start'});P(g).props=['pb7'];P(g,1).props=[];act(g,0,{action:'prop',card:'pb7'});for(const i of [0,1])act(g,i,{action:'choose',card:P(g,i).choices[0]});const all=[...P(g).hand,...P(g).deck];assert.equal(all.length,10);assert.equal(all.filter(c=>c===36002).length,1);assert.equal(all.filter(c=>c===36001).length,5);assert(!g.special.includes(36002))}
{const g=duel(2,[36002,36004],{props:['pb7']});set(g,1,{hand:[1201]});play(g,36002);label(g,'Маг1');assert.equal(P(g,1).hp,18);play(g,36004);label(g,'Маг1');assert(!g.pending);assert.equal(P(g,1).hp,16)}
{const g=duel(2,[],{props:[null,'pb8']});assert.equal(g.turn,1);assert.equal(g.trophy,1);assert.equal(P(g,1).hp,25);g.turn=0;P(g).hand=[1200];next(g,'tb23');P(g,1).hp=2;play(g,1200);assert.equal(P(g,1).hp,25)}
{const g=duel(2,[1200,1213],{props:['pb9']});play(g,1200);play(g,1213);P(g,1).deck.push(1239);const was=P(g).power;act(g,0,{action:'skill'});assert.equal(P(g).power,was+3);assert.deepEqual(P(g,1).discard,[1239])}

// «Нил»: избежать собственной палочки с Гробницей Нила
{const g=duel(2,[36004,1507],{promo:true});assert(g.special.includes(1518));play(g,36004);label(g,'Маг0');label(g,'Пробудить');assert.equal(P(g).hp,20);assert(P(g).discard.includes(1518));assert(g.trash.includes(1507));assert(!g.special.includes(1518))}
{const g=duel(2,1518,{promo:true});g.special.pop();play(g,1518);assert.equal(P(g).power,7)}
{const g=duel(2,1200,{promo:true});g.special.pop();set(g,1,{hand:[1518]});play(g,1200);label(g,'Нил');assert.equal(P(g,1).hp,20);assert.equal(P(g).hp,8);assert.equal(P(g,1).deck[0],1518);assert.equal(P(g,1).hand.length,2)}

// Каждый жетон и каждое свойство в случайной обстановке; количество жетонов сходится
let runs=0
for(const id of Object.keys(tokenText))for(let r=0;r<40;r++){
 const v=id[1]==='a'?1:2,n=2+r%4,pre=v===1?'pa':'pb',g=duel(v,[],{n,props:Object.keys(propText).filter(x=>x.startsWith(pre)).sort(()=>Math.random()-.5).slice(0,n),promo:r%2>0})
 g.turn=0
 for(const p of g.players){for(let k=0;k<9;k++){const pile=k%4===3&&v===2?g.legend:g.main,c=pile.pop();p[['hand','discard','deck'][k%3]].push(c)}p.hp=1+rnd(v===2?10:20);p.chips=v===2?rnd(4):0}
 P(g).hand.unshift(v===1?36104:1200);next(g,id);const t=1+rnd(n-1);P(g,t).hp=1
 play(g,v===1?36104:1200);drain(g)
 for(let k=0;k<8&&g.phase==='game';k++){end(g);drain(g);if(P(g,g.turn).hand.length&&g.phase==='game'){play(g,P(g,g.turn).hand[0]);drain(g)}}
 same(g);assert(g.players.every(p=>p.hp>0&&p.power>=0&&p.chips>=0&&p.hp<=25));assert(!JSON.stringify(view(g,0)).includes('secret'));runs++
}
console.log('Жетоны и свойства: PASS · случайных проверок',runs)

// Комнаты, начатые на прошлой версии сайта (без жетонов и свойств), доигрываются без ошибок
for(const v of [1,2])for(const early of [true,false])for(let r=0;r<10;r++){
 const g=fresh(v);join(g,'М0','secret0');join(g,'М1','secret1');act(g,0,{action:'start'})
 const strip=()=>{for(const k of ['tokens','due','spare'])delete g[k];for(const p of g.players)for(const k of ['tokens','prop','props','third','board'])delete p[k]}
 for(const p of g.players)p.props=[]
 if(early)strip()
 for(const i of [0,1])act(g,i,{action:'choose',card:P(g,i).choices[0]})
 assert.equal(g.phase,'game');strip()
 for(let k=0;k<40&&g.phase==='game';k++){if(rnd(3)===0)P(g,rnd(2)).hp=1;drain(g);while(g.phase==='game'&&P(g,g.turn).hand.length){play(g,P(g,g.turn).hand[0]);drain(g)}if(g.phase==='game'){end(g);drain(g)}view(g,0)}
 for(const p of g.players)assert(Number.isFinite(score(p,g.players).total))
}
console.log('Старые комнаты: PASS')
