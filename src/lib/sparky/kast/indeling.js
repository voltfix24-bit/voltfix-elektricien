import {positionPlan} from "./plaatsen.js"
// VoltFix-indelingsregels voor dit voorbeeld. Geen berekening van aansluitvermogen of bedrading.
export const catalog = {
  group: {label:'Installatieautomaat',width:1,short:'Groep',spec:'16 A · 1P+N · B-kar',purpose:'Voor een ruimte of apparaat',help:'Schakelt de groep uit bij overbelasting of kortsluiting.'},
  cook: {label:'Fornuisgroep',width:2,short:'Fornuis',spec:'16 A · 2P+2N · B-kar',purpose:'Voor een 2-fasenkookplaat',help:'Met het witte lipje zet je beide schakelaars tegelijk uit. Ze tellen hier als twee groepen achter één aardlekschakelaar.'},
  power: {label:'Krachtaardlekautomaat',width:4,short:'Kracht',spec:'30 mA · 3P+N · B-kar',purpose:'Voor een 3-fasenapparaat',help:'Beveiligt een krachtgroep tegen lekstroom, kortsluiting en overbelasting. Deze groep heeft in de tekening eigen aardlekbeveiliging.'},
  bell: {label:'Beltrafo',width:2,short:'Bel',spec:'1 A · 8 V',purpose:'Voor de deurbel',help:'Zet de netspanning om naar 8 volt voor een geschikte deurbel.'},
  rcbo: {label:'Aardlekautomaat',width:2,short:'ALA',spec:'Eigen aardlekbeveiliging',purpose:'Voor één aparte groep',help:'Schakelt alleen deze groep uit bij lekstroom, overbelasting of kortsluiting. De elektricien kiest de uitvoering bij het apparaat.'},
  rcd: {label:'Aardlekschakelaar',width:2,short:'ALS',spec:'2P',purpose:'Voor meerdere groepen',help:'Schakelt de aangesloten groepen uit bij lekstroom. In dit VoltFix-voorbeeld rekenen we met maximaal vier groepen per aardlekschakelaar.'},
  spare: {label:'Reserveruimte',width:1,short:'Later',spec:'Vrijgehouden ruimte',purpose:'Voor een latere uitbreiding',help:'Hier kan later een onderdeel komen. De elektricien kijkt dan welke aansluiting en beveiliging nodig zijn.'},
  main: {label:'Hoofdschakelaar',short:'Hoofd',purpose:'Voor de hele groepenkast',help:'Met één beweging schakel je alle groepen achter deze schakelaar samen uit.'}
}
export const specification=(k,s)=>k==='main'?(s.phase===3?'40 A · 4P':'40 A · 2P'):catalog[k].spec
export const sizeOfCase={main:'390 × 220 mm',extra:'330 × 110 mm'}
export const isHob=d=>d.type==='hob'||(d.type==='other'&&/fornuis|kookplaat|inductie/i.test(d.name||''))
export const twoPhaseHob=d=>isHob(d)&&(d.phases??d.phase)==='2 fasen'
export const isAutoCook=d=>twoPhaseHob(d)&&d.when!=='later'&&d.kind!=='existing'
export function kindFor(d){
 if(isAutoCook(d))return 'cook'
 if(isHob(d)&&d.kind==='cook'&&['1 fase','3 fasen'].includes(d.phases))return 'unknown'
 return d.kind
}
export const start = () => ({phase:3,counts:{group:9,cook:0,power:0,bell:0,rcbo:0,rcd:0,spare:0},devices:[],side:'right',force:false})
export const widthOf=(s,k)=>k==='main'?(s.phase===3?4:2):catalog[k]?.width||0
export const unit=(number)=>number+' '+(number===1?'module':'modules')
export const phaseName=n=>n===1?'1 fase':'3 fasen'
export const modeTitle={now:'Nu aansluiten',later:'Voor later',existing:'Al aanwezig'}
export const availableTypes=['group','cook','power','bell','rcbo','rcd','spare']
export function calculate(s) {
  const all={...s.counts,main:1},components=[],rows=[[],[],[],[]]
  const add=(k,id,device=null,w=widthOf(s,k))=>components.push({k,id,device,w})
  add('main','main')
  for(const k of availableTypes)for(let i=0;i<s.counts[k];i++)add(k,k+'-'+i)
  for(const d of s.devices){
    if(d.when==='later'){
      if(d.reserve){all.spare+=d.reserve;add('spare','device-'+d.id,d,d.reserve)}
    }else{
      const k=kindFor(d)
      if(availableTypes.includes(k)){all[k]++;add(k,'device-'+d.id,d)}
    }
  }
  const groupCount=all.group+2*all.cook
  const minRcd=Math.ceil(groupCount/4)
  for(let i=0;i<minRcd;i++)add('rcd','auto-'+i)
  all.rcd+=minRcd
  const used=components.reduce((n,a)=>n+a.w,0)
  if(all.power&&s.phase!==3)return {error:'phase'}
  if(used>36)return {error:'capacity',used}
  // Search by exact free width. A linked device must always fit on a single rail.
  const order=['main','rcd','bell','power','cook','rcbo','group','spare']
  components.sort((a,b)=>order.indexOf(a.k)-order.indexOf(b.k))
  const nextNumber={}
  components.forEach(a=>{a.num=nextNumber[a.k]=(nextNumber[a.k]||0)+1})
  const preferred={main:[1],rcd:[1,0,3,2],bell:[1,0,3,2],group:[0,1,2,3],spare:[0,1,2,3],power:[0,1,2,3],cook:[0,1,2,3],rcbo:[0,1,2,3]}
  function pack(useExtension){
    const memo=new Map(),initial=useExtension?[12,12,6,6]:[12,12,0,0]
    function solve(i,space){
      if(i===components.length)return {cost:0}
      const key=i+':'+space.join(':')
      if(memo.has(key))return memo.get(key)
      const comp=components[i]
      let best=null
      preferred[comp.k].forEach((r,rank)=>{
        if(space[r]<comp.w)return
        const remaining=space.slice()
        remaining[r]-=comp.w
        const next=solve(i+1,remaining)
        if(!next)return
        const cost=next.cost+(r>=2?comp.w*100:0)+rank*comp.w+(r>=2?1:0)
        if(!best||cost<best.cost)best={r,cost,next}
      })
      memo.set(key,best)
      return best
    }
    return solve(0,initial)
  }
  let path=used<=24?pack(false):null
  const needsExt=!path
  if(!path)path=pack(true)
  if(!path)return {error:'capacity',used}
  for(const comp of components){
    let r=path.r
    comp.row=r
    rows[r].push(comp)
    path=path.next
  }
  const filled=rows.map(row=>row.reduce((n,a)=>n+a.w,0))
  rows.forEach((row,r)=>{
    if(r%2===0)row.sort((a,b)=>['group','cook','power','rcbo','rcd','bell','spare'].indexOf(a.k)-['group','cook','power','rcbo','rcd','bell','spare'].indexOf(b.k))
    let start=r===0 ? Math.floor((12-filled[0])/2):0
    row.forEach((comp,i)=>{
      if(r===0&&filled[0]===9&&row.every(a=>a.k==='group')&&i===3)start++
      if(r===1&&s.phase===1&&row.length===3&&all.rcd===2&&comp.k==='rcd'&&i===2)start=8
      comp.slot=start;start+=comp.w
    })
  })
  // Voorgestelde verdeling in het voorbeeld. Houd beide helften van het fornuis bij elkaar.
  let index=0
  for(const a of components.filter(c=>c.k==='cook'||c.k==='group')){
    a.als='auto-'+Math.floor(index/4)
    index+=a.k==='cook'?2:1
  }
  const manual=positionPlan(s,components,needsExt)
  if(manual){
    components.splice(0,components.length,...manual)
    rows.forEach((row,i)=>{row.splice(0,row.length,...manual.filter(a=>a.row===i).sort((a,b)=>a.slot-b.slot));filled[i]=row.reduce((n,a)=>n+a.w,0)})
  }
  const ext=needsExt||s.force,total=ext?36:24
  return {reflow:!!s.positions&&!manual,all,used,total,free:total-used,ext,needsExt,components,rows,filled,minRcd,groupCount}
}
