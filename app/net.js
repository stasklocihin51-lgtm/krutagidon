// Связь со столом через сервер. В версии для GitHub вместо этого файла подставляется p2p.js
export const base='/',p2p=false
export async function table(body){
 const res=await fetch('/api/table',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(11000)})
 return res.json()
}
