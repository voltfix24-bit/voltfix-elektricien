// De host rendert elk resultaat als één chatbericht. Deze module kent geen transport.
import {opties,apparaatNaam,phases,vraagtFase} from './apparaten.js'
import {controle,aantal,leesPlan,leesInvoer,lijst,periodes,tekst} from './invoer.js'

const labels={
 existing:'Welke apparaten gebruik je al en wil je blijven gebruiken?',
 now:'Wat wil je nu extra aansluiten?',
 later:'Wat wil je in de toekomst nog kunnen aansluiten?'
}
// Eerst wat de klant weet: wat er nu bij moet.
const volgorde=['now','existing','later']
export const snelleNotitie='Snelle aanvraag: alleen gevraagd wat er nu bij moet.'
export function begin(bekend={}){
 const x={versie:1}
 if(bekend.route!==undefined){
  controle(['hulp','zelf'].includes(bekend.route),'Kies een route.')
  x.route=bekend.route
 }
 if(bekend.groepen!==undefined)x.groepen=aantal(bekend.groepen)
 if(bekend.plan!==undefined)x.plan=leesPlan(bekend.plan)
 for(const k of periodes)if(bekend[k]!==undefined)x[k]=lijst(bekend[k],k,false)
 if(bekend.opmerking!==undefined)x.opmerking=tekst(bekend.opmerking,3000)
 return x
}
export function vraag(x){
 if(!x.route)return {key:'route',soort:'keuze',tekst:'Hoe wil je beginnen?',keuzes:[
  {waarde:'snel',label:'Snel, met een foto'},  {waarde:'hulp',label:'Help mij kiezen'},{waarde:'zelf',label:'Ik weet wat ik wil'}]}
 if(x.route==='zelf'){
  if(!x.plan)return {key:'plan',soort:'ontwerper',tekst:'Stel je kast samen. Je kunt de onderdelen ook verslepen.'}
 }else{
  for(const key of volgorde){
   if(x[key]===undefined)return {key,soort:'meerdere',tekst:labels[key],keuzes:opties.map(type=>({waarde:type,label:apparaatNaam(type)})),geen:'Geen',onbekend:'Weet ik niet'}
  }
  if(x.groepen===undefined)return {key:'groepen',soort:'aantal',tekst:'Hoeveel groepen heb je nodig?',suggesties:[4,6,8,9,10,12],anders:true,onbekend:'Weet ik niet, help mij hierbij'}
  {
   const key='now',list=x.now??[]
   for(const [i,d] of list.entries()){
    if(!vraagtFase.includes(d.type)||d.phases)continue
    const nummer=list.filter(a=>a.name===d.name).length>1?' '+(i+1):''
    return {key:'fase.'+key+'.'+i,soort:'keuze',tekst:d.name+nummer+': hoeveel fasen?',keuzes:phases(d.type).map(value=>({waarde:value,label:value}))}
   }
  }
 }
 if(x.opmerking===undefined)return {key:'opmerking',soort:'tekst',optioneel:true,tekst:'Wat wil je ons verder nog vertellen?'}
 return {key:'overdracht',soort:'overdracht',tekst:'Heb je een foto van de voorkant van je groepenkast? Een keukentekening mag je ook toevoegen.',invoer:leesInvoer(x)}
}

// Gebruik de key van de weergegeven vraag om te voorkomen dat een oude knop de volgende vraag beantwoordt.
export function antwoord(x,key,value){
 const q=vraag(x)
 controle(q.key===key&&key!=='overdracht','Deze vraag is al beantwoord of hoort bij een andere stap.')
 const result=structuredClone(x)
 if(key==='route'){
  controle(['snel','hulp','zelf'].includes(value),'Kies een route.')
  result.route=value==='snel'?'hulp':value
  if(value==='snel')Object.assign(result,{groepen:null,existing:null,later:null,opmerking:snelleNotitie})
 }else if(key==='groepen')result.groepen=aantal(value)
 else if(periodes.includes(key)){
  result[key]=lijst(value,key,false)
  // Bij de snelle route kijkt de elektricien zelf naar de fasen.
  if(x.opmerking===snelleNotitie)for(const d of result[key]??[])if(vraagtFase.includes(d.type)&&!d.phases)d.phases='Weet ik niet'
 }
 else if(key==='plan')result.plan=leesPlan(value)
 else if(key==='opmerking')result.opmerking=tekst(value??'',3000)
 else{
  const [,k,i]=key.split('.')
  controle(q.keuzes.some(a=>a.waarde===value),'Kies een geldige fase.')
  result[k][+i].phases=value
 }
 return result
}

// Wis alleen de gewenste stap. Overige antwoorden blijven in het concept, beide routes sturen alleen hun eigen gegevens mee.
export function wijzig(x,key){
 const result=structuredClone(x)
 if(key.startsWith('fase.')){
   const [,k,i]=key.split('.')
   controle(periodes.includes(k)&&/^\d+$/.test(i)&&result[k]?.[+i],'Onbekend apparaat.')
   result[k][+i].phases=''
 }else{
   controle(['route','groepen','plan','opmerking',...periodes].includes(key),'Onbekende vraag.')
   delete result[key]
 }
 return result
}
