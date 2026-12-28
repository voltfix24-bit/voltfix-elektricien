// Gebruik dezelfde keuzes in het monteursdossier en de ontwerper.
// De werkversie is een kopie. De oorspronkelijke klantaanvraag blijft intact.
import {start,calculate,isHob,twoPhaseHob,kindFor} from './indeling.js'
import {pins} from './plaatsen.js'

export const workId=l=>l.planId??(Number.isInteger(l.source)?l.source:null)
const wantsCook=l=>twoPhaseHob(l)&&l.when!=='later'&&!l.counted
export function preparePlan(work,groups,open=false){
 const lines=structuredClone(work.lines)
 if(!work.plan&&!open&&!lines.some(wantsCook))return {plan:null,lines}
 const plan=work.plan?structuredClone(work.plan):start()
 const phase=parseInt(work.phase,10)
 if(!work.plan){
   if(phase===1)plan.phase=1
   const n=Number(groups)
   plan.counts.group=Number.isInteger(n)&&n>0&&n<=24?n:0
 }else if(work.preview&&[1,3].includes(phase))plan.phase=phase
 const ids=new Set(lines.map(workId))
 let seq=1+Math.max(0,...plan.devices.map(d=>d.id),...ids)
 plan.devices=plan.devices.filter(d=>ids.has(d.id))
 for(const l of lines){
   if(!l.name.trim())continue
   let d=plan.devices.find(d=>d.id===workId(l))
   if(!d){
     d={id:seq++,kind:'unknown',reserve:0,model:l.model||'',detail:l.detail||'',charge:l.charge||''}
     plan.devices.push(d)
   }
   l.planId=d.id
   const wasAuto=d.kind==='cook'&&twoPhaseHob(d)
   Object.assign(d,{name:l.name.trim(),model:l.model,detail:l.detail||'',charge:l.charge||'',type:l.type,when:l.when,phases:['1 fase','2 fasen','3 fasen'].includes(l.phase)?l.phase:'Weet ik niet'})
   if(wantsCook(l))d.kind='cook'
   else if(wasAuto||isHob(d)&&d.kind==='cook'&&d.phases!=='Weet ik niet')d.kind='unknown'
   else d.kind=kindFor(d)
 }
 const p=calculate(plan)
 if(p.error)return {error:p.error}
 if(plan.positions)plan.positions=pins(p)
 return {plan,lines}
}
export function updateParts(work){
 const p=work.plan?calculate(work.plan):null
 if(p?.error)return
 const manual=work.extras.filter(x=>!x.key)
 const list=p?[['extension','Uitbreidingskast',+p.ext],['power','Krachtaardlekautomaat',p.all.power],['bell','Beltrafo',p.all.bell],['cook','Fornuisgroep',p.all.cook],['rcbo','Aardlekautomaat',p.all.rcbo],['rcd','Extra aardlekschakelaar',work.plan.counts.rcd]]:[]
 work.extras=list.filter(a=>a[2]).map(([key,name,qty])=>({key,name,qty,price:work.extras.find(e=>e.key===key)?.price??''})).concat(manual)
}
export function syncSurvey(work,groups,open=false){
 const next=preparePlan(work,groups,open)
 if(next.error)return next.error
 if(!work.plan&&next.plan)work.preview=true
 Object.assign(work,next)
 updateParts(work)
 return null
}
export function acceptPlan(work,plan,line){
 const updated=structuredClone(plan)
 const lines=work.lines.filter(l=>!workId(l)||updated.devices.some(d=>d.id===workId(l)))
 for(const d of updated.devices){
   let l=lines.find(l=>workId(l)===d.id)
   if(!l){l=line(d);lines.push(l)}
   Object.assign(l,{planId:d.id,detail:d.detail,charge:d.charge,when:d.when,name:d.name,type:d.type,model:d.model||'',counted:d.kind==='existing',
    phase:d.phases&&d.phases!=='Weet ik niet'?d.phases:'Te bepalen'})
 }
 Object.assign(work,{plan:updated,preview:false,lines})
 updateParts(work)
}
