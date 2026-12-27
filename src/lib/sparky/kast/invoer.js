import {calculate, availableTypes, kindFor} from './indeling.js'
import {pins} from './plaatsen.js'
import {opties, phases, vraagtFase, apparaatNaam} from './apparaten.js'

export const periodes=['existing','now','later']
export const onbekend='Weet ik niet'
export function controle(ok,fout){
 if(!ok)throw new TypeError(fout)
}
export function tekst(value,max=160){
 controle(typeof value==='string' && value.length<=max,'Controleer de lengte van de tekst.')
 return value.trim()
}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)

export function apparaat(d,when,complete=true){
 controle(object(d)&&opties.includes(d.type)&&periodes.includes(when),'Onbekend apparaat of tijdstip.')
 const type=d.type
 const name=tekst(d.name||apparaatNaam(type))
 const value=d.phases??''
 if(value)controle(phases(type).includes(value),'Controleer de fasekeuze.')
 if(complete&&when==='now'&&vraagtFase.includes(type))controle(value,'Vul de fasekeuze in of kies ‘Weet ik niet’.')
 return {type,name:name||apparaatNaam(type),when,phases:value,model:tekst(d.model??''),detail:tekst(d.detail??''),charge:tekst(d.charge??'')}
}

// Herbouw uitsluitend de toegestane gegevens. Een ingestuurde berekening heeft geen gezag.
export function leesPlan(input){
 controle(object(input)&&[1,3].includes(input.phase),'Kies 1 of 3 fasen voor het voorbeeld.')
 controle(['left','right'].includes(input.side)&&typeof input.force==='boolean','Controleer de uitbreidingskast.')
 controle(object(input.counts)&&Object.keys(input.counts).every(k=>availableTypes.includes(k)),'Onbekende module.')
 const counts={}
 for(const k of availableTypes){
   controle(integer(input.counts[k],0,36),'Ongeldig aantal modules.')
   counts[k]=input.counts[k]
 }
 controle(Array.isArray(input.devices)&&input.devices.length<=60,'Controleer de apparatenlijst.')
 const ids=new Set()
 const devices=input.devices.map(d=>{
   const values=apparaat(d,d?.when)
   controle(integer(d.id,1,10000000)&&!ids.has(d.id),'Elk apparaat moet een eigen nummer hebben.')
   ids.add(d.id)
   controle(['group','cook','power','rcbo','bell','existing','unknown'].includes(d.kind),'Ongeldig moduletype.')
   controle([0,1,2,4].includes(d.reserve),'Ongeldige reservering.')
   return {...values,id:d.id,kind:kindFor({...values,kind:d.kind}),reserve:d.reserve}
 })
 const plan={phase:input.phase,counts,devices,side:input.side,force:input.force}
 const base=calculate(plan)
 controle(!base.error,'Deze groepenkast past niet of heeft de verkeerde fasekeuze.')
 if(input.positions!=null){
  const places=input.positions
  controle(object(places)&&Object.keys(places).length===base.components.length,'Onvolledige indeling.')
  plan.positions={}
  for(const a of base.components){
   const value=places[a.id]
   controle(Array.isArray(value)&&value.length===3&&integer(value[0],0,base.ext?3:1)&&integer(value[1],0,11)&&value[2]===a.w,'Controleer rij, positie en breedte.')
   plan.positions[a.id]=[...value]
  }
  const normalized=pins(calculate(plan))
  for(const [key,expected] of Object.entries(plan.positions)){
   controle(expected.every((n,i)=>n===normalized[key][i]),'De gekozen plekken overlappen of liggen buiten de kast.')
  }
 }
 return plan
}
export function lijst(list,when,complete=true){
 if(list===null)return null
 controle(Array.isArray(list)&&list.length<=30,'Kies apparaten, geen of weet ik niet.')
 return list.map(d=>apparaat(typeof d==='string'?{type:d}:d,when,complete))
}
export function aantal(n){
 controle(n===null||integer(n,1,999),'Kies een positief aantal of weet ik niet.')
 return n
}
export function leesInvoer(x){
 controle(object(x)&&x.versie===1&&['hulp','zelf'].includes(x.route),'Onbekende versie of route.')
 const basis={versie:1,route:x.route,opmerking:tekst(x.opmerking??'',3000)}
 if(x.route==='zelf')return {...basis,plan:leesPlan(x.plan)}
 const wensen={...basis,groepen:aantal(x.groepen)}
 for(const k of periodes)wensen[k]=lijst(x[k],k)
 return wensen
}
