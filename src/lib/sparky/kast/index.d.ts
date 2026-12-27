export type Moment = 'existing'|'now'|'later'
export type Route = 'hulp'|'zelf'
export type Fasen = '1 fase'|'2 fasen'|'3 fasen'|'Weet ik niet'|''
export type Type = 'hob'|'ev'|'pump'|'sun'|'battery'|'air'|'oven'|'wash'|'dishwasher'|'dryer'|'tap'|'boiler'|'sauna'|'garage'|'floor'|'bell'|'other'
export type Soort = 'group'|'cook'|'power'|'rcbo'|'bell'|'rcd'|'spare'
export interface Apparaat {
  type:Type
  name:string
  when:Moment
  phases:Fasen
  model:string
  detail:string
  charge:string
}
export type OntwerpApparaat=Pick<Apparaat,'type'|'name'|'when'> & Partial<Apparaat> & {
  id:number
  kind:Exclude<Soort,'rcd'|'spare'>|'unknown'|'existing'
  reserve:0|1|2|4
}
export interface Plan {
  phase:1|3
  side:'left'|'right'
  force:boolean
  counts:Record<Soort,number>
  devices:OntwerpApparaat[]
  positions?:Record<string,[number,number,number]>
}
export interface Onderdeel {
  k:Soort|'main'
  id:string
  device:OntwerpApparaat|null
  w:number
  row:number
  num:number
  als?:string
  slot:number
}
export type Indeling={error:'phase'|'capacity',used?:number}|{
  error?:undefined
  used:number
  total:24|36
  free:number
  ext:boolean
  needsExt:boolean
  reflow:boolean
  groupCount:number
  minRcd:number
  all:Record<Soort|'main',number>
  components:Onderdeel[]
  rows:Onderdeel[][]
  filled:number[]
}
export type Invoer={versie:1,opmerking:string}&(
  {route:'zelf',plan:Plan} |
  ({route:'hulp',groepen:number|null}&Record<Moment,Apparaat[]|null>)
)
export type Concept={versie:1,route?:Route,groepen?:number|null,plan?:Plan,opmerking?:string}&Partial<Record<Moment,Apparaat[]|null>>
export type Bekend=Partial<Pick<Concept,'route'|'groepen'|'plan'|'opmerking'>> & Partial<Record<Moment,Array<Type|({type:Type}&Partial<Apparaat>)>|null>>
export type Vraag={tekst:string}&(
 {key:'route'|`fase.${Moment}.${number}`,soort:'keuze',keuzes:Array<{waarde:string,label:string}>} |
 {key:'groepen',soort:'aantal',suggesties:number[],anders:true,onbekend:string} |
 {key:Moment,soort:'meerdere',keuzes:Array<{waarde:Type,label:string}>,geen:string,onbekend:string} |
 {key:'plan',soort:'ontwerper'} |
 {key:'opmerking',soort:'tekst',optioneel:true} |
 {key:'overdracht',soort:'overdracht',invoer:Invoer}
)
export const snelleNotitie:string
export function begin(bekend?:Bekend):Concept
export function vraag(x:Concept):Vraag
export function antwoord(x:Concept,key:string,value:unknown):Concept
export function wijzig(x:Concept,key:string):Concept
export function leesInvoer(x:unknown):Invoer
export function leesPlan(x:unknown):Plan
export function start():Plan
export function calculate(x:Plan):Indeling
export type Bedrag=number|''
export interface Werkregel{
  detail?:string
  charge?:string
  source?:number|string|null
  planId?:number
  counted?:boolean
  name:string
  type:Type
  when:Moment
  phase:string
  model:string
  group:'Te bepalen'|'Ja'|'Nee'
  distance:Bedrag
  holes:Bedrag
  crawl:'Te bepalen'|'Ja'|'Nee'
  path:'Te bepalen'|'Kruipruimte'|'Anders'
  finish:'Te bepalen'|'Frezen'|'Opbouw'|'Bestaande leiding'|'Anders'
  prepare:boolean
  remarks:string
  rates:Partial<Record<'group'|'cable'|'hole'|'crawl'|'chase'|'surface'|'other',Bedrag>>
}
export interface Schouw{
  groepen?:number|null
  preview?:boolean
  layoutIssue?:null|'capacity'|'phase'
  plan:Plan|null
  phase:1|3|null
  lines:Werkregel[]
  extras:Array<{key?:string,name:string,qty:number,price:Bedrag}>
  base:Bedrag
  override:Bedrag
  scheduled:string
  drawing:string
  remarks:string
  priceNote:string
  reviewed:boolean
}
export function werkregel(a?:Partial<Apparaat>):Werkregel
export function startSchouw(invoer:Invoer):Schouw
export function werkBijwerken(w:Schouw,options?:{openOntwerp?:boolean}):Schouw
export function indelingOvernemen(w:Schouw,plan:Plan):Schouw
export function conceptPrijs(w:Schouw,status:{schouwBetaald:boolean}):{pending:boolean,manual:boolean,sum:number,gross:number,credit:number,due:number,bevestigbaar:boolean,gereed:boolean}
