// Bedragen incl. btw. Alleen op de server uit bevestigde posten en betaalgegevens.
export const costs={group:'Nieuwe groep',cable:'Kabel per m',hole:'Per boring',crawl:'Kruipruimte',chase:'Frezen per m',surface:'Opbouw per m',other:'Overig'}
export const qty=a=>({group:+(a.group==='Ja'),cable:+a.distance,hole:+a.holes,crawl:+(a.path==='Kruipruimte'),chase:a.finish==='Frezen'?+a.distance:0,surface:a.finish==='Opbouw'?+a.distance:0,other:a.rates.other!=null&&a.rates.other!==''?1:0})
const empty=v=>v==null||v===''
function valid(n){if(!Number.isFinite(+n)||+n<0||+n>1000000)throw Error('Controleer de aantallen en bedragen.');return +n}
export function quote(w){
 let sum=0,pending=false
 function add(n,cost){
  if(!valid(n))return
  if(empty(cost))pending=true
  else sum+=Math.round(n*Math.round(valid(cost)*100))
 }
 add(1,w.base)
 for(const a of w.lines){
  if(a.when==='later'&&!a.prepare)continue
  if(a.group==='Te bepalen'||(a.group==='Ja'&&(!a.distance||empty(a.holes)||a.finish==='Te bepalen'||a.path==='Te bepalen')))pending=true
  for(const [k,n] of Object.entries(qty(a)))add(n,a.rates[k])
 }
 for(const a of w.extras){
  if(!a.qty||!a.name?.trim())pending=true
  add(a.qty,a.price)
 }
 const manual=!empty(w.override),gross=manual?Math.round(valid(w.override)*100):sum
 const credit=w.visit==='Betaald'?Math.min(gross,9000):0
 return {pending,manual,sum:sum/100,gross:gross/100,credit:credit/100,due:(gross-credit)/100,final:(!pending||manual)&&gross>0}
}
