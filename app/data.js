import {isType,kind2} from './cards2.js'
import {tokenVp,has} from './tokens.js'
export const stats={}
function add(id,prices,points,power=''){
 const values=Array.isArray(prices)?prices:prices.split('').map(Number)
 if(values.length!==points.length || power && power.length!==values.length)throw Error('stats '+id)
 values.forEach((cost,i)=>{ stats[id+i]={cost,vp:points[i]==='*'?null:Number(points[i]),power:Number(power[i]||0)} })
}
add(36100,'2545353443','1112111111','1003200201')
add(36110,'6673545454','2221111111','3332222020')
add(36120,'3327665234','111232*111','1102500120')
add(36130,'3534456673','11*1112221','0201023351')
add(36140,'4434355256','1111111112','0222122202')
add(36150,'6757555599','2312111155','2000000002')
add(36160,[10,9,11,10,11,10,12,8,10,12],'5565656456','2000034120')
add(1200,'4437624535','1112211111','2025002222')
add(1210,'6572335465','2124111121','3240200230')
add(1220,'5446363744','1112121211','3013242022')
add(1230,'2555465445','2110121112','0112230223')
add(1240,'5411111467','1111111122','0200000230')
add(1250,'6353236547','2111132112','3221110000')
add(1400,[12,8,12,9,9,13,17,9,10,10],'4643356304','0033400012')
add(1410,[10,16,14,9,10,11,13,16,10,9],'4653445643','0412004034')
add(1420,[12,15,20,10,13,17,9,14,11,11],'4574563544','5080060040')
add(1430,[18,19,15],'675','050')
add(36426,'6'.repeat(12),'2'.repeat(12))
add(1500,'6'.repeat(29),'2'.repeat(29))
add(36000,'0000030','0000010','0110121')
stats[36000].vp=-1
stats[1518]={cost:6,vp:4,power:7}
for(const [id,power] of Object.entries({36426:2,36427:2,36428:2,36430:2,36431:2,36432:2,36433:3,36434:2,36435:3,36436:2,36437:3,1501:2,1503:2,1504:3,1505:1,1506:5,1507:3,1509:3,1510:3,1513:3,1514:3,1515:3,1519:3,1520:3,1522:3,1525:2,1526:3,1527:3,1528:3}))stats[id].power=power
export const isEvent=id=>id>=36400&&id<=36425||id>=1100&&id<=1119||id>=1433&&id<=1439
export const isLegend=id=>id>=36158&&id<=36169||id>=1400&&id<=1432
export const hasChip=id=>[1208,1214,1224,1251,1255].includes(id)
// all: все игроки. Два одинаковых жетона «в конце игры» уничтожают друг друга, даже если они у разных колдунов
export function score(p,all=[p]){
 const cards=[...p.hand,...p.discard,...p.play,...p.stay,...p.deck]
 const legends=cards.filter(c=>isLegend(c)||p.prop==='pb1'&&kind2(c)==='Фамильяр').length
 const eggs=cards.filter(c=>c===36126).length
 // 1233 Потный гикпит, 1405 Виагрус, 1408 Гусыня, 1259 Цирк: очки зависят от остальной колоды
 const gone=['tb0','tb5'].every(id=>all.some(q=>has(q,id)))?(p.tokens||[]).filter(id=>id==='tb0'||id==='tb5'):[]
 const dead=p.dead-gone.length
 const special=c=>c===36126?(eggs>1?5:0):c===36132?dead:0
 const extra=cards.reduce((s,c)=>s+(c===1233?cards.filter(x=>isType(x,'Тварь')).length:c===1408?2*legends:c===36000&&cards.includes(1405)?2:0),0)
 const loser=p.loser?(cards.includes(1259)?5:-5*(has(p,'tb22')?2:1)):0
 const tokens=(p.tokens||[]).reduce((s,id)=>s+(gone.includes(id)?0:tokenVp[id]||0),0)-3*dead
 const wands=has(p,'tb19')&&!cards.includes(1405)?cards.filter(c=>c===36000).length:0
 const loot=p.prop==='pb5'?cards.filter(c=>isType(c,'Сокровище')).length:0
 const own=cards.reduce((s,c)=>s+(stats[c]?.vp??special(c)),0)+extra-wands+loot,total=own+tokens+loser+p.bonus
 return {total,legends,cards,tokens,own,loser}
}
