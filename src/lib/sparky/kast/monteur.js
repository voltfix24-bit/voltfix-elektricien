import {leesInvoer,periodes,onbekend,controle} from './invoer.js'
import {syncSurvey,acceptPlan} from './schouwplan.js'
import {leesPlan} from './invoer.js'
import {quote} from './prijs.js'

const open='Te bepalen'
export function werkregel(a={}){
 return {
  source:a.id??null,counted:a.kind==='existing',detail:a.detail||'',charge:a.charge||'',
  name:a.name??'',type:a.type??'other',when:a.when??'now',
  phase:a.phases&&a.phases!==onbekend?a.phases:open,model:a.model??'',
  group:open,distance:'',holes:'',crawl:open,path:open,finish:open,
  prepare:false,remarks:'',rates:{}
 }
}
export function startSchouw(invoer){
 const x=leesInvoer(invoer)
 const plan=x.plan??null
 const apparaten=plan?.devices??periodes.flatMap(key=>x[key]??[])
 const werk={
  plan,phase:plan?.phase??null,lines:apparaten.map(werkregel),groepen:x.groepen??null,
  extras:[],base:'',override:'',scheduled:'',drawing:open,remarks:'',priceNote:'',reviewed:false
 }
 return werkBijwerken(werk)
}

// Aanroepen bij wijzigingen in apparaten, fasen, timing of groepen. Bewaar de teruggegeven kopie.
export function werkBijwerken(werk,{openOntwerp=false}={}){
 const next=structuredClone(werk)
 next.layoutIssue=syncSurvey(next,next.groepen,openOntwerp)
 next.reviewed=false
 return next
}
export function indelingOvernemen(werk,ontwerp){
 const next=structuredClone(werk),plan=leesPlan(ontwerp)
 acceptPlan(next,plan,werkregel)
 next.phase=plan.phase
 next.layoutIssue=null
 next.reviewed=false
 return next
}
// Alleen aanroepen met een door de server gecontroleerd schouwrecord en betaalstatus.
export function conceptPrijs(werk,{schouwBetaald}){
 controle(typeof schouwBetaald==='boolean','Bevestig de betaalstatus vanuit de administratie.')
 controle(!werk.layoutIssue,'Controleer eerst de beschikbare ruimte en de fasen.')
 const q=quote({...werk,visit:schouwBetaald?'Betaald':'Geen schouw'})
 const {final,...result}=q
 return {...result,bevestigbaar:final,gereed:final&&werk.reviewed===true}
}
