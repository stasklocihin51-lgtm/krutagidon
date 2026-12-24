// Публикация на Cloudflare: node scripts/publish.mjs [имя-сайта]
// Перед первым запуском: npx wrangler login. База с комнатами при обновлении сохраняется.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,cpSync} from 'node:fs'
const name=process.argv[2]||'krutagidon',db=name+'-rooms',cfg='dist/server/wrangler.json',dry=process.argv.includes('--dry')
const run=(...a)=>execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js',...a],{encoding:'utf8',stdio:['ignore','pipe','inherit'],env:{...process.env,CI:'1'}})
execFileSync(process.execPath,['scripts/run-framework.mjs','build'],{stdio:'inherit'})
let id='00000000-0000-4000-8000-000000000000'
if(!dry){
 const find=()=>JSON.parse(run('d1','list','--json')).find(x=>x.name===db)?.uuid
 id=find();if(!id){run('d1','create',db);id=find()}
 if(!id)throw Error('База не создана')
}
cpSync('drizzle','dist/server/drizzle',{recursive:true})
const c=JSON.parse(readFileSync(cfg,'utf8'))
Object.assign(c,{name,topLevelName:name,workers_dev:true,d1_databases:[{binding:'DB',database_name:db,database_id:id,migrations_dir:'drizzle'}]})
writeFileSync(cfg,JSON.stringify(c))
if(!dry)console.log(run('d1','migrations','apply',db,'--remote','--config',cfg))
console.log(run('deploy','--config',cfg,...dry?['--dry-run']:[]).split('\n').slice(-12).join('\n'))
