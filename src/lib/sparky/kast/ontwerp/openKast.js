import {enableDrag,moveMenu} from './slepen.js'
import {css,shell} from './weergave.js'
import {vertaalMee,vertaalSvg} from './engels.js'
import {move,pins} from '../plaatsen.js'
import {devices,multi,phases} from '../apparaten.js'
import {leesPlan} from '../invoer.js'
import {catalog,calculate,unit,phaseName,start,availableTypes,modeTitle,widthOf,specification,sizeOfCase,isHob,twoPhaseHob,isAutoCook,kindFor} from '../indeling.js'
import {ic,esc,boardSvg,miniature,appliance,detailSvg} from './svg.js'

// Eenmalig openen vanuit een gebruikersactie. Sluiten verstuurt nooit een lead.
export function openKast({plan=start(),rol='klant',vanaf={},onBevestig,onTerug=()=>{},onWijzig=()=>{},taal='nl',nonce}={}){
 if(typeof onBevestig!=='function')throw new Error('Geef onBevestig mee.')
 plan=leesPlan(plan)
 const forWork=rol==='monteur'
 const host=document.createElement('div')
 const root=host.attachShadow({mode:'open'})
 const styles=document.createElement('style')
 if(nonce)styles.nonce=nonce
 styles.textContent=css
 const screen=document.createElement('dialog')
 screen.id='screen'
 screen.lang=taal
 screen.setAttribute('aria-label','Groepenkast indelen')
 screen.innerHTML=shell
 root.append(styles,screen)
 // Vertalen gebeurt op het scherm zelf, vóór het tekenen. Zo houdt kantoor altijd Nederlandse gegevens.
 let eigenWoorden=()=>[]
 const stopTaal=taal==='en'?vertaalMee(root,()=>eigenWoorden()):()=>{}
 const controller=new AbortController()
 const estimateText=state=>{
   const value=vanaf[state.phase]
   const title=Number.isFinite(value)&&value>0 ? phaseName(state.phase)+' · vanaf '+new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR',minimumFractionDigits:0}).format(value) : 'Prijs na controle'
   return '<div class="from"><strong>'+title+'</strong><p>'+(calculate(state).ext?'Uitbreidingskast tegen meerprijs. ':'')+'Na je foto controleren we de indeling en de prijs.</p></div>'
 }
 const $=q=>root.querySelector(q), modal=$('#modal'), content=$('#dialogContent')
 let s=structuredClone(plan),p=calculate(s),mode='manual',seq=Math.max(0,...s.devices.map(d=>d.id))+1,timer,draft=null,stack=[]
 eigenWoorden=()=>(draft?[...s.devices,draft]:s.devices).flatMap(d=>[d.name===devices[d.type]?.[0]?'':d.name,d.model]).filter(Boolean).map(x=>x.trim())
 const focus=document.activeElement
 const historyKey='sparky-kast-'+Date.now()
 let closed=false
 function afsluiten(actie){
   if(closed)return
   closed=true
   stopTaal()
   controller.abort()
   clearTimeout(timer)
   if(modal.open)modal.close()
   if(screen.open)screen.close()
   host.remove()
   focus?.focus({preventScroll:true})
   if(history.state?.kast===historyKey)history.back()
   if(actie)actie(structuredClone(s))
 }
 screen.addEventListener('cancel',e=>{if(e.target===screen){e.preventDefault();afsluiten(onTerug)}})
const first=Object.keys(devices).slice(0,9),others=Object.keys(devices).slice(9)
const desc={group:'Installatieautomaat',cook:'Fornuisgroep',power:'Krachtaardlekautomaat',rcbo:'Aardlekautomaat',bell:'Beltrafo',existing:'Al meegeteld in de kast',unknown:'Nog te bepalen'}
const btn=(a,v,html,cl='',attrs='')=>'<button type="button" class="'+cl+'" data-do="'+a+'" data-val="'+esc(v)+'" '+attrs+'>'+html+'</button>'
const label=t=>'aria-label="'+esc(t)+'" title="'+esc(t)+'"'
const press=on=>'aria-pressed="'+on+'"'
const hint=html=>'<div class="hint"><div class="bulb">'+ic('bulb',21)+'</div><div>'+html+'</div></div>'
const line=(key,value)=>'<div class="flexline"><span>'+key+'</span><b>'+value+'</b></div>'
const msg=m=>{const el=$('#toast');el.textContent=m;el.classList.add('shown');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('shown'),3200)}
const clone=o=>JSON.parse(JSON.stringify(o))
const explain=(r)=>r.error==='phase'?'Een krachtgroep past alleen in het 3-fasenvoorbeeld.':'Deze indeling past niet in de hoofd- en uitbreidingskast. Verwijder eerst een onderdeel of laat VoltFix meekijken.'
function focusKey(){
 const el=root.activeElement
 return el?.dataset?.do?[el.dataset.do,el.dataset.val]:null
}
function refocus(pair,scope=root){
 if(pair)[...scope.querySelectorAll('[data-do]')].find(el=>el.dataset.do===pair[0]&&el.dataset.val===pair[1])?.focus({preventScroll:true})
}
function openDialog(title,body,actions='',art='',keep=false){
 const key=keep?focusKey():null,top=keep?modal.scrollTop:0
 content.innerHTML='<header class="dialogHead">'+art+'<h2 id="modal-heading">'+esc(title)+'</h2>'+btn('close','',ic('x'),"round",label('Sluiten'))+'</header><div class="body">'+body+'</div>'+(actions?'<div class="actions">'+actions+'</div>':'')
 if(!modal.open)modal.showModal()
 modal.scrollTop=top
 if(key)refocus(key,modal);else $('.dialogHead button').focus({preventScroll:true})
}
function close(){modal.close();draft=null}
function apply(next,message=''){
 const res=calculate(next)
 if(res.error){msg(explain(res));return false}
 if(modal.open)close()
 const last=p, ids=new Set(p.components.map(c=>c.id))
 stack.push(s);if(stack.length>60)stack.shift()
 if(next.positions)next.positions=pins(res)
 s=next;p=res
 const highlight=p.components.filter(a=>!ids.has(a.id)).map(a=>a.id)
 if(last.all.main&&last.components[0].w!==p.components[0].w)highlight.push('main')
 let note=message
 if(!last.ext&&p.ext)note='Extra kast '+(s.side==='right'?'rechts':'links')+' · 12 extra plekken tegen meerprijs.'
 else if(last.ext&&!p.ext)note='Alles past weer in de hoofdkast. De uitbreiding is verwijderd.'
 else if(p.minRcd!==last.minRcd&&!message)note=p.minRcd>last.minRcd?'Er komt automatisch een aardlekschakelaar bij.':'Er is een aardlekschakelaar minder nodig.'
 if(res.reflow)note='Onvoldoende ruimte naast elkaar. Opnieuw verdeeld. Je kunt dit ongedaan maken.'
 render(highlight)
 onWijzig(structuredClone(s))
 if(note)msg(note);else $('#toast').classList.remove('shown')
 return true
}
function toolbar(){
 $('#toolbar').innerHTML=btn('undo','',ic('undo',20),'round',label('Ongedaan maken')+(stack.length?'':' disabled'))+
 btn('reset','',ic('reset',18)+'<span>Opnieuw</span>','plain resetBtn',label('Opnieuw beginnen'))+
 btn('overview','',ic('sheet',18)+'<span><span class="mine">Mijn </span>overzicht</span>','gold',label('Mijn overzicht'))
}
function renderBoard(highlight){
 $('#phase').innerHTML=[1,3].map(n=>btn('phase',n,phaseName(n),'',press(n===s.phase))).join('')
 $('#stage').className='stage'+(p.ext?' extended':'')
 $('#stage').innerHTML=btn('zoom','',ic('full',19),'round zoom',label('Vergroot de groepenkast'))+'<div class="casewrap">'+boardSvg(p,s,highlight)+
 '<div class="rocker" role="group" aria-label="Groepen inclusief fornuisgroepen">'+btn('inc','group',ic('plus',24),'round',label('Gewone groep toevoegen'))+
 '<div class="number" aria-live="polite">'+p.groupCount+'<small>'+(p.groupCount===1?'groep':'groepen')+'</small></div>'+btn('dec','group',ic('minus',23),'round',label('Gewone groep verwijderen')+(p.all.group?'':' disabled'))+'</div></div>'
 $('#space').className=p.ext?'hasExt':''
 const bars=Array.from({length:p.total},(_,i)=>'<span class="'+(i<p.used?(i>=p.used-p.all.spare?'reserved':'occupied'):'')+'"></span>').join('')
 const capacity=btn('capacity','','<span class="meter-label"><i>'+p.used+' van '+p.total+' modules '+ic('info',15)+'</i><b>'+p.free+' vrij</b></span><span class="track" aria-hidden="true">'+bars+'</span>','gauge',label('Moduleverdeling bekijken, '+p.free+(p.free===1?' vrije plek':' vrije plekken')))
 const side= '<div class="location">'+[['left','Links'],['right','Rechts']].map(([v,n])=>btn('side',v,n,s.side===v?'on':'',press(s.side===v))).join('')+'</div>'
 const sizes=[sizeOfCase.main,...(p.ext?[sizeOfCase.extra]:[])]
 if(s.side==='left')sizes.reverse()
 $('#space').innerHTML=btn('measure','',sizes.join('  +  ')+' '+ic('info',15),'measure',label('Afmetingen van de kast bekijken'))+capacity+'<div class="extraRow">'+(p.ext?btn('ext','',ic('edit',16)+'Uitbreidingskast','plain')+'<small>Meerprijs</small>'+side:btn('ext','',ic('addbox')+'Uitbreidingskast','plain'))+'</div>'
}
function moduleRow(k){
 const w=widthOf(s,k),n=p.all[k], isAuto=k==='rcd'
 let subtitle=unit(w)+(isAuto?' · '+p.minRcd+' automatisch':k==='power'?' · incl. aardlek':k==='main'?' · '+phaseName(s.phase):'')
 const title=catalog[k].label.replace('Krachtaardlekautomaat','Kracht&shy;aardlek&shy;automaat').replace('Installatieautomaat','Installatie&shy;automaat').replace('Aardlekschakelaar','Aardlek&shy;schakelaar')
 return '<div class="modrow">'+btn('info',k,'<span class="partbg">'+miniature(k,w)+'</span><span class="modtxt"><span class="modname"><b>'+title+'</b>'+ic('info',16)+'</span><small>'+subtitle+'</small></span>','modInfo',label('Uitleg over '+catalog[k].label))+
 (k==='main'?'<div class="step"><b>1</b></div>':'<div class="step">'+btn('dec',k,ic('minus',19),'',label(catalog[k].label+' verminderen')+(n===0||isAuto&&n===p.minRcd?' disabled':''))+'<b>'+n+'</b>'+btn('inc',k,ic('plus',19),'',label(catalog[k].label+' toevoegen'))+'</div>')+'</div>'
}
function deviceText(d){
 return d.when==='later'?(d.reserve?unit(d.reserve)+' gereserveerd':'Alleen onthouden'):(desc[d.kind]||'Nog te bepalen')
}
function where(d,plan=p){
 const a=plan.components.find(c=>c.id==='device-'+d.id)
 if(!a)return ''
 return (a.row>1?'Uitbreiding':'Hoofdkast')+' · '+(a.row%2?'onder':'boven')+' · '+(a.w>1?'plekken '+(a.slot+1)+'–'+(a.slot+a.w):'plek '+(a.slot+1))
}
function deviceRow(d){
 return '<div class="modrow">'+btn('device',d.id,'<span>'+esc(d.name)+'</span><small>'+modeTitle[d.when]+' · '+deviceText(d)+'</small>'+(where(d)?'<small class=place>'+where(d)+'</small>':''),'modtxt')+
 btn('device',d.id,ic('edit',17),'round',label('Wijzig '+d.name))+
 btn('deleteDevice',d.id,ic('trash',17),'round',label('Verwijder '+d.name))+'</div>'
}
function controls(){
 screen.classList.toggle('canDrag',mode==='manual')

 $('#modes').innerHTML=btn('mode','devices',ic('grid',19)+'Apparaten','',press(mode==='devices'))+btn('mode','manual',ic('sliders',20)+'Zelf indelen','',press(mode==='manual'))
 const data=mode==='manual'?'<div class="heading"><h2>Welke modules wil je?</h2><p>Sleep een onderdeel naar een vrije plek of tik erop en kies Verplaatsen.</p></div><div class="modlist">'+[...availableTypes,'main'].map(moduleRow).join('')+'</div>':
 '<div class="heading"><h2>Wat wil je aansluiten?</h2><p>Kies een apparaat voor nu of later.</p></div><div class="tiles">'+first.map(k=>{
  const count=s.devices.filter(d=>k==='more'?others.includes(d.type):d.type===k).length
  return btn('choose',k,'<span class="corner">'+(count?count>1?count:ic('ok',15):ic('plus',14))+'</span>'+appliance(k)+'<span>'+devices[k][0]+'</span>','tile'+(count?' chosen':''),label(devices[k][0]+(count?', '+count+' gekozen':'')))
 }).join('')+'</div>'
 let saved=s.devices.length?'<div class="devices">'+s.devices.map(deviceRow).join('')+'</div>':''
 const bottom=mode==='manual'?'We rekenen met maximaal vier groepen per aardlekschakelaar. Een fornuisgroep telt voor twee. Een krachtgroep heeft eigen aardlekbeveiliging.':s.devices.length?'Tik op een apparaat om je keuze aan te passen of er nog één toe te voegen.':'Tik op een schakelaar voor uitleg of kies een lege plek om iets toe te voegen.'
 $('#controls').innerHTML=(s.positions?btn('arrange','','Automatisch indelen','textbtn long'):'')+data+saved+hint(bottom)+proceed()
}
function syncStickyCta(){
 const el=$('#stickyCta')
 if(!el)return
 const value=vanaf[s.phase]
 const title=forWork
  ? 'Indeling bij schouw'
  : (Number.isFinite(value)&&value>0 ? phaseName(s.phase)+' · vanaf '+new Intl.NumberFormat('nl-NL',{style:'currency',currency:'EUR',minimumFractionDigits:0}).format(value) : 'Prijs na controle')
 const sub=forWork ? (p.used+' van '+p.total+' modules · '+p.free+' vrij') : (p.ext ? 'Uitbreiding (meerprijs) · '+p.free+' vrij' : p.used+' van '+p.total+' modules · '+p.free+' vrij')
 el.innerHTML='<div class="stickyMeta"><strong>'+esc(title)+'</strong><span>'+esc(sub)+'</span></div>'+btn('proceed','',forWork?'Overnemen':'Gebruiken →','gold')
}
function render(highlight=[]){
 const key=focusKey()
 toolbar();renderBoard(highlight);controls();syncStickyCta()
 refocus(key)
}
function changeCount(k,delta,selected=null){
 if(!(k in s.counts))return
 const next=clone(s)
 if(delta<0&&!s.counts[k]){
   const linked=s.devices.filter(d=>k==='spare'?d.when==='later'&&d.reserve:d.when!=='later'&&d.kind===k)
   if(linked.length){
      const last=linked.at(-1)
      openDialog('Gekoppeld aan '+last.name,
       '<p>Deze plek hoort bij '+esc(last.name)+'. Wil je het apparaat en de bijbehorende indeling uit je plan halen?</p>'+
       '<div class="note">'+deviceText(last)+'<br>'+where(last)+'</div>',
       btn('device',last.id,'Aanpassen','soft')+btn('deleteDevice',last.id,'Verwijderen','remove wide'))
      return
   }
   return msg('Deze onderdelen zijn automatisch toegevoegd.')
 }
 if(k==='power'&&s.phase!==3&&delta>0){
   openDialog('Krachtgroep toevoegen','<p>Voor dit voorbeeld is een 3-fasenkast nodig. Je netaansluiting blijft ongewijzigd. Laat VoltFix controleren wat er thuis mogelijk is.</p>',btn('close','','Annuleren','soft')+btn('power3','','Toon met 3 fasen','gold'));return
 }
 if(selected&&delta<0){
    const map=pins(p)
    const last=k+'-'+(s.counts[k]-1)
    if(selected!==last)map[selected]=map[last]
    delete map[last];next.positions=map
 }
 next.counts[k]+=delta
 apply(next)
}
function switchPhase(n){
 if(n===s.phase)return
 if(n===1&&p.all.power){
  openDialog('Je hebt nog een krachtgroep','<p>De krachtgroepen in dit ontwerp gebruiken 3 fasen. Verwijder of wijzig ze eerst. Je andere keuzes blijven bewaard.</p>',btn('manual','','Bekijk modules','gold'));return
 }
 const next=clone(s);next.phase=n;apply(next,'Voorbeeld met '+phaseName(n)+'. Je gekozen groepen blijven staan.')
}
function measurements(showExtra=p.ext){
 const picture=boardSvg({...p,ext:showExtra},s,[],false,true)
 return '<div class="caseLarge measured">'+picture+'</div>'+line('Hoofdkast',sizeOfCase.main)+(showExtra?line('Uitbreidingskast',sizeOfCase.extra):'')+'<p class="sizeNote">Hoogte × breedte in millimeters</p>'
}
function extDialog(){
 const t=p.ext?'Uitbreidingskast':'Extra ruimte nodig?'
 openDialog(t,'<p>Deze kast heeft twee rijen van zes modules en komt direct naast je hoofdkast.</p>'+
 measurements(true)+
 '<div class="seg">'+['left','right'].map(a=>btn('extChoose',a,a==='left'?'Links':'Rechts','',press(p.ext&&s.side===a))).join('')+'</div>'+
 '<div class="note">'+(p.needsExt?'De onderdelen passen niet samen in de twee rijen van de hoofdkast. '+(s.force?'Deze uitbreiding blijft staan tot je hem zelf verwijdert.':'De uitbreiding verdwijnt zodra alles weer past.'):p.ext?'De uitbreiding is handmatig toegevoegd.':'De uitbreiding wordt ook automatisch toegevoegd zodra dat nodig is.')+' Voor de extra kast geldt een meerprijs.</div>',
 p.ext&&!p.needsExt?btn('extRemove','','Uitbreiding verwijderen','soft')+btn('close','','Klaar','gold'):btn('close','','Sluiten','soft'))
}
function emptySlot(row){
 const r=Number(row),remaining=(r<2?12:6)-p.filled[r]
 const choices=availableTypes.map(k=>{
   const w=widthOf(s,k)
   const next=clone(s);next.counts[k]++
   const trial=calculate(next)
   const what=trial.error==='phase'?'3 fasen nodig':trial.error?'Past niet meer':(trial.ext&&!p.ext?'Uitbreiding nodig':(trial.minRcd>p.minRcd?'Incl. extra aardlekschakelaar':''))
   return btn('plusOne',k,'<span class="partbg">'+miniature(k,w)+'</span><span>'+catalog[k].label+'<small>'+unit(w)+(what?' · '+what:'')+'</small></span>'+ic('plus',18),'quick',trial.error==='capacity'?'disabled':'')
 }).join('')
 openDialog('Module toevoegen','<p>'+(r<2?'Hoofdkast':'Uitbreiding')+', '+(r%2?'onder':'boven')+' · '+remaining+' vrij. De kast verdeelt de onderdelen automatisch over de rijen.</p>'+choices,btn('manual','','Alles zelf indelen','soft'))
}
function capacity(){
 const tracks=p.filled.slice(0,p.ext?4:2).map((count,i)=>line((i>1?'Uitbreiding':'Hoofdkast')+' · '+(i%2?'onder':'boven'),count+' van '+(i>1?6:12))).join('')
 openDialog('Ruimte in je kast','<p>Een module is één plek in een rij. Gekoppelde onderdelen blijven naast elkaar in dezelfde rij.</p>'+tracks+line('Bezet',unit(p.used-p.all.spare))+line('Gereserveerd',unit(p.all.spare))+line('Nog vrij',unit(p.free))+
 '<div class="note">Dit gaat over ruimte in de kast. De elektricien controleert hoeveel vermogen je kunt gebruiken en of alle onderdelen geschikt zijn.</div>',btn('ext','',ic('addbox')+'Uitbreidingskast','gold'))
}
const applicationImage=new URL('./toepassingen.webp',import.meta.url).href
function purposeIcon(t){
 const style=['air','bell','ev','hob'].includes(t)?t:''
 return style?'<span class="usageIcon '+style+'" aria-hidden="true"><img src="'+esc(applicationImage)+'" alt=""></span>':appliance(t)
}
function info(k,a){
 const item=catalog[k], w=a?.w||widthOf(s,k)
 let head=item.label+(a&&['group','rcd'].includes(k)?' '+a.num:'')
 const mandatory=a?.id.startsWith('auto-')
 let list=a?[a]:p.components.filter(c=>c.k===k)
 const matching=k==='main'?p.components.filter(c=>c.device&&c.k!=='spare'):
  k==='rcd'?p.components.filter(c=>c.device&&c.als&&list.some(r=>r.id===c.als)):list.filter(c=>c.device)
 let viewPlan=p,example=false
 if(!list.length){
   const trial=clone(s);trial.counts[k]++
   const next=calculate(trial)
   if(!next.error){viewPlan=next;list=next.components.filter(c=>c.k===k);example=true}
 }
 const place=a?(a.row<2?'Hoofdkast':'Uitbreiding')+' · '+(a.row%2?'onder':'boven')+' · '+(w>1?'plek '+(a.slot+1)+'–'+(a.slot+w):'plek '+(a.slot+1)):example?'Voorbeeld':p.all[k]?p.all[k]+' in je kast':''
 const purpose=item.purpose
 let text='<figure class="technical">'+detailSvg(k,w,viewPlan,s,list)+
 '<figcaption><strong>'+purpose+'</strong><span>'+specification(k,s)+'</span></figcaption></figure>'
 if(matching.length){
  const title=k==='main'?'Apparaten in je kast':k==='rcd'?'Achter deze schakelaar':k==='spare'?'Vrijgehouden voor':'Gekoppeld aan'
  text+='<div class="usage"><strong>'+title+'</strong>'+matching.map(c=>{
    const d=c.device
    const name=d.type==='hob'&&d.name==='Inductie'?'Inductiekookplaat':d.name
    const meta=[d.phases&&d.phases!=='Weet ik niet'?d.phases:'',modeTitle[d.when],d.model].filter(Boolean).join(' · ')
    return btn('device',d.id,purposeIcon(d.type)+'<span><b>'+esc(name)+'</b><small>'+esc(meta)+'</small></span>'+ic('edit',17),'usedBy',label('Wijzig '+name))
  }).join('')+'</div>'
 }
 text+='<p class="partHelp">'+item.help+'</p>'
 const rcd=a?.als&&p.components.find(c=>c.id===a.als)
 text+='<div class="partMeta"><b>'+unit(w)+'</b>'+(place?'<span>'+place+'</span>':'')+'</div>'
 if(rcd)text+=btn('piece',rcd.id,'Achter aardlekschakelaar '+rcd.num+' '+ic('info',16),'textbtn alsLink')
 if(k==='rcd'&&!a)text+=line('Automatisch',p.minRcd)+line('Extra gekozen',s.counts.rcd)
 let acts=btn('close','','Sluiten','soft')
 if(a?.device)acts+=btn('device',a.device.id,'Wijzigen','gold')
 else if(a&&!mandatory&&k!=='main')acts+=btn('takeOut',a.id,ic('trash',17)+'Verwijderen','remove wide')
 else if(!a&&k!=='main')acts+=btn('plusOne',k,'Toevoegen','gold')
 if(a&&mode==='manual'){
   acts=btn('relocate',a.id,'Verplaatsen','soft')+(a.device?btn('device',a.device.id,'Wijzigen','gold'):!mandatory&&k!=='main'?btn('takeOut',a.id,ic('trash',17)+'Verwijderen','remove wide'):btn('close','','Klaar','gold'))
 }
 openDialog(head,text,acts)
}
function zoom(){
 openDialog('Je indeling','<div class="caseLarge">'+boardSvg(p,s,[],true,true)+'</div><p>Sleep in ‘Zelf indelen’ een onderdeel naar een vrije plek. Tik op een onderdeel voor uitleg.</p>'+line('Vrije ruimte',unit(p.free)),btn('manual','','Zelf indelen','gold'))
}
function choose(k){
 if(k==='more'){
  openDialog('Meer apparaten','<div class="details">'+others.map(a=>btn('choose',a,ic('plus',16)+devices[a][0])).join('')+'</div>');return
 }
 const list=s.devices.filter(d=>d.type===k)
 if(!list.length){newDevice(k);return}
 openDialog(devices[k][0],list.map(deviceRow).join(''),btn('another',k,ic('plus',18)+'Nog één toevoegen','gold'),appliance(k))
}
function newDevice(k){
 const info=devices[k]
 let kind=info[1]
 if(kind==='power'&&s.phase===1)kind='group'
 draft={id:seq++,type:k,name:info[0],when:'now',kind,reserve:k==='hob'?2:widthOf(s,kind)||1,detail:'',model:''}
 editForm(false)
}
function editDevice(device){
 if(!device)return
 draft=clone(device);draft.kind=kindFor(draft)
 editForm(false)
}
function setPhaseKind(d){
 if(d.kind==='existing'||d.when==='later')return
 if(isHob(d)){
  d.kind=twoPhaseHob(d)?'cook':d.phases==='1 fase'?'group':d.phases==='3 fasen'?'power':'unknown'
  if(d.kind==='cook')d.reserve=2
 }else if(d.phases==='1 fase'&&d.kind==='power')d.kind='group'
 else if(d.phases==='3 fasen'&&d.kind==='group')d.kind='power'
 if(d.kind!=='power')delete d.want3
}
function proposed(){
 const next=clone(s),d=clone(draft)
 if(d.want3&&d.when!=='later'&&d.kind==='power')next.phase=3
 delete d.want3;delete d.prevKind
 if(multi.includes(d.type)&&!d.phases)d.phases='Weet ik niet'
 d.name=d.name.trim()||devices[d.type][0]
 d.kind=kindFor(d)
 const i=next.devices.findIndex(v=>v.id===d.id)
 if(i<0)next.devices.push(d);else next.devices[i]=d
 return next
}
function estimate(){
 const r=calculate(proposed())
 const warn=r.error?explain(r):''
 const el=$('#impact')
 if(!el)return
 if(warn){
   el.innerHTML='<b id="aj">'+warn+'</b>'
 }else{
   const change=r.used-p.used
   let msg1=change===0?'Geen verandering in ruimte':(change>0?'+':'−')+unit(Math.abs(change))
   if(draft.when==='later'&&!draft.reserve)msg1='Alleen op je wensenlijst'
   if(draft.when!=='later'&&kindFor(draft)==='unknown')msg1='Nog geen modules ingetekend'
   el.innerHTML=(draft.want3&&draft.when!=='later'&&draft.kind==='power'?'<b>Overschakelen naar 3 fasen</b><br>':'')+'<b>'+msg1+'</b> · '+r.used+' van '+r.total+' plekken'+(r.minRcd>p.minRcd?'<br>Inclusief een extra aardlekschakelaar.':'')+(!p.ext&&r.ext?'<br>Met uitbreidingskast tegen meerprijs.':'')+(p.ext&&!r.ext?'<br>De uitbreidingskast kan vervallen.':'')+(where(draft,r)?'<br>'+where(draft,r):'')
 }
 const save=$('[data-do="saveDevice"]')
 if(save)save.disabled=!!warn
}
function field(name,title,placeholder=''){
 return '<label class="field" for="'+name+'">'+title+'</label><input id="'+name+'" data-field="'+name+'" maxlength="68" autocomplete="off" placeholder="'+placeholder+'" value="'+esc(draft[name])+'">'
}
function select(name,caption,entries){
 return '<label class="field" for="'+name+'">'+caption+'</label><select data-field="'+name+'" id="'+name+'">'+entries.map(([key,value])=>'<option value="'+esc(key)+'" '+(String(draft[name])===String(key)?'selected':'')+'>'+esc(value)+'</option>').join('')+'</select>'
}
function editForm(keep=true){
 const d=draft,conf=devices[d.type],editing=s.devices.some(x=>x.id===d.id)
 const extra=d.type==='other'?field('name','Welk apparaat?'):''
 const modes='<div class="seg">'+[['now','Nu aansluiten'],['later','Voor later'],['existing','Heb ik al']].map(([a,b])=>btn('when',a,b,'',press(a===d.when))).join('')+'</div>'
 let form
 if(d.when==='later'){
  form=select('reserve','Wat wil je nu voorbereiden?',[[0,'Alleen onthouden'],[1,'1 plek vrijhouden'],[2,'2 plekken vrijhouden'],[4,'4 plekken vrijhouden']])+'<p class="note">We tekenen alleen gereserveerde ruimte. Het apparaat en de beveiliging zijn nog niet opgenomen.</p>'
 }else{
  const kinds=['group','cook','power','rcbo','bell','existing','unknown'].filter(k=>k!=='cook'||!isHob(d)||!['1 fase','3 fasen'].includes(d.phases)).map(k=>[k,(k==='power'?'Krachtgroep met aardlek':k==='unknown'?'Weet ik niet, graag advies':desc[k])+(widthOf(s,k)?' · '+unit(widthOf(s,k)):'')])
  form=(conf[4]?select('detail',conf[4],conf[5].split('|').map((x,i)=>[i?x:'',x])):'')+
   (d.type==='ev'?select('charge','Mag de auto trager laden als je kookt?', [['','Nog niet bekend'],['Slim laden mogelijk','Ja, dat mag'],['Liefst tegelijk laden en koken','Nee, liefst tegelijk op vol vermogen']]):'')+
   (isAutoCook(d)?'<div class="autoPart"><span>'+miniature('cook',2)+'</span><div><b>Fornuisgroep</b><small>16 A · 2P+2N · B-kar</small><small>2 modules · telt als 2 groepen</small></div></div>':select('kind','Voorbeeld in de groepenkast',kinds))+
   (d.kind==='power'&&s.phase===1&&!d.want3?btn('preview3','','Bekijk een voorbeeld met 3 fasen','textbtn long'):'')+
   (isAutoCook(d)?'':d.kind==='unknown'?'<p class="sub" style="margin-top:8px">VoltFix kijkt mee welke aansluiting past.</p>':'<div class="guidance">Het juiste type hangt af van je apparaat. '+btn('advice','','Ik weet het niet','textbtn')+'</div>')+
   field('model','Merk of type (optioneel)','Bijvoorbeeld het modelnummer')
 }
 openDialog(conf[3]||conf[0],extra+modes+(multi.includes(d.type)?select('phases','Hoeveel fasen heeft het apparaat?',[['','Weet ik niet'],...phases(d.type).slice(0,-1).map(x=>[x,x])]):'')+form+'<div class="note impact" id="impact" aria-live="polite"></div>',
 (editing?btn('deleteDevice',d.id,ic('trash'),'remove',label('Verwijderen')):'')+btn('saveDevice','',editing?'Wijziging opslaan':d.when==='later'?'Bewaar voor later':'Toevoegen aan mijn plan','gold'),appliance(d.type),keep)
 estimate()
}
function removeDevice(id){
 const next=clone(s);next.devices=next.devices.filter(d=>d.id!==id)
 apply(next,'Apparaat verwijderd.')
}
function summary(){
 const rows=[['main','Hoofdschakelaar'],['group','Gewone groepen'],['cook','Fornuisgroepen'],['power','Krachtaardlekautomaten'],['rcbo','Aardlekautomaten'],['rcd','Aardlekschakelaars'],['bell','Beltrafo’s'],['spare','Gereserveerde plekken']]
 let html='<div class="summary">'+measurements()+line('Voorbeeld',phaseName(s.phase))+line('Ruimte',p.used+' van '+p.total+' modules')+
 (p.ext?line('Uitbreidingskast',(s.side==='right'?'Rechts':'Links')+' · meerprijs'):'')+'<h3>Onderdelen</h3>'+
 rows.filter(([k])=>p.all[k]).map(([k,name])=>line(name,p.all[k]+' × '+unit(widthOf(s,k)))).join('')
 for(const when of ['existing','now','later']){
  const list=s.devices.filter(d=>d.when===when)
  if(list.length)html+='<h3>'+modeTitle[when]+'</h3>'+list.map(d=>line(esc(d.name),esc([deviceText(d),where(d),d.phases,d.detail,d.charge,d.model].filter(Boolean).join(' · ')))).join('')
 }
 return html+'<div class="note">Deze schets laat zien hoeveel ruimte je wensen innemen. VoltFix moet de netaansluiting, vermogens, beveiliging en uiteindelijke plaatsing nog controleren.</div></div>'
}
function overview(){
 openDialog('Mijn overzicht',summary()+btn('svg','','Tekening opslaan als SVG','soft long'),btn('copy','',ic('copy',17)+'Kopiëren','soft')+btn('proceed','',forWork?'Indeling overnemen':'Indeling gebruiken →','gold'))
}
async function copySummary(){
 const lines=['VoltFix · Mijn groepenkast',...Array.from(content.querySelectorAll('.summary .flexline,.summary h3,.summary .note'),el=>el.classList.contains('flexline')?el.firstChild.textContent+' — '+el.lastChild.textContent:'\n'+el.textContent)]
 const txt=lines.join('\n')
 try{
   await navigator.clipboard.writeText(txt)
   let b=content.querySelector('[data-do="copy"]')
   if(b)b.innerHTML=ic('ok')+'Gekopieerd'
 }catch{
   openDialog('Kopieer dit overzicht','<textarea aria-label="Overzicht" rows="12" readonly>'+esc(txt)+'</textarea>',btn('overview','','Terug naar overzicht','soft'));$('textarea').select()
 }
}
function reset(){
 openDialog('Opnieuw beginnen?','<p>Kies een nieuwe voorbeeldkast. Je eigen aanpassingen kun je met ‘Ongedaan maken’ terughalen.</p><div class="details">'+
 [1,3].map(n=>btn('new',n,phaseName(n)+' · '+(n===1?'6':'9')+' groepen')).join('')+'</div>',btn('close','','Annuleren','soft'))
}
function dispatch(a,v){
 const num=Number(v)
 switch(a){
  case 'close':close();break
  case 'undo':if(stack.length){s=stack.pop();p=calculate(s);render();onWijzig(structuredClone(s));msg('Laatste wijziging ongedaan gemaakt.')}break
  case 'reset':reset();break
  case 'new':{let next=start();if(num===1){next.phase=1;next.counts.group=6}mode='manual';apply(next,'Nieuwe voorbeeldkast met '+next.counts.group+' groepen.');screen.scrollTo({top:0});break}
  case 'phase':switchPhase(num);break
  case 'mode':mode=v;controls();refocus([a,v]);break
  case 'inc':changeCount(v,1);break
  case 'dec':changeCount(v,-1);break
  case 'takeOut':{const item=p.components.find(c=>c.id===v);close();if(item)changeCount(item.k,-1,v);break}
  case 'relocate':{const item=p.components.find(c=>c.id===v);if(item)openDialog('Verplaatsen',moveMenu(p,item),btn('close','','Annuleren','soft'));break}
  case 'toSlot':{const [key,r,j]=v.split(':');const next=move(s,p,key,+r,+j);if(next)apply(next,'Onderdeel verplaatst.');break}
  case 'arrange':{const next=clone(s);delete next.positions;apply(next,'Onderdelen automatisch verdeeld.');break}
  case 'proceed':if(modal.open)close();afsluiten(onBevestig);break
  case 'backPlan':afsluiten(onTerug);break
  case 'plusOne':close();changeCount(v,1);break
  case 'power3':{const next=clone(s);next.phase=3;next.counts.power++;if(calculate(next).error){close();msg(explain(calculate(next)))}else apply(next);break}
  case 'ext':extDialog();break
  case 'extChoose':case 'side':{const next=clone(s);next.side=v;if(!p.ext)next.force=true;apply(next);break}
  case 'extRemove':if(!p.needsExt)apply({...s,force:false});break
  case 'measure':openDialog('Afmetingen',measurements(),btn('close','','Klaar','gold'));break
  case 'capacity':capacity();break
  case 'info':info(v);break
  case 'zoom':zoom();break
  case 'piece':{let piece=p.components.find(e=>e.id===v);if(piece)info(piece.k,piece);break}
  case 'empty':emptySlot(v);break
  case 'manual':close();mode='manual';controls();screen.scrollTo({top:0,behavior:'instant'});break
  case 'choose':choose(v);break
  case 'device':editDevice(s.devices.find(d=>d.id===num));break
  case 'another':newDevice(v);break
  case 'when':if(draft.when!==v){
     if(v==='existing'&&draft.kind!=='existing'){draft.prevKind=draft.kind;draft.kind='existing'}
     if(v!=='existing'&&draft.kind==='existing')draft.kind=draft.prevKind||'unknown'
     draft.when=v;setPhaseKind(draft);editForm()
    }break
  case 'advice':draft.kind='unknown';editForm();break
  case 'preview3':draft.want3=true;editForm();break
  case 'saveDevice':apply(proposed(),draft.name+' opgeslagen.');break
  case 'deleteDevice':removeDevice(num);break
  case 'overview':overview();break
  case 'copy':copySummary();break
  case 'svg':{
    const svg=boardSvg(p,s,[],false,true).replace(/width="(247|158)" height="254"/,'width="'+(p.ext?1482:948)+'" height="1524"')
    const url=URL.createObjectURL(new Blob([taal==='en'?vertaalSvg(svg):svg],{type:'image/svg+xml;charset=utf-8'}))
    const link=document.createElement('a')
    link.href=url;link.download='VoltFix-groepenkast-'+s.phase+'f-'+p.used+'m.svg'
    screen.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);break
   }
 }
}
root.addEventListener('click',e=>{
 const hit=e.target.closest('[data-do]')
 if(hit&&!hit.disabled)dispatch(hit.dataset.do,hit.dataset.val)
 if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientY<b.top||e.clientY>b.bottom||e.clientX<b.left||e.clientX>b.right)close()}
})
root.addEventListener('keydown',e=>{
 const target=e.target.closest('.svgbtn')
 if(target&&(e.key===' '||e.key==='Enter')){e.preventDefault();dispatch(target.dataset.do,target.dataset.val)}
})
modal.addEventListener('cancel',()=>{draft=null})
modal.addEventListener('input',e=>{
 const k=e.target.dataset.field
 if(!k||!draft)return
 draft[k]=k==='reserve'?Number(e.target.value):e.target.value
 if(k==='phases'){setPhaseKind(draft);editForm()}
 else if(k==='kind'){draft.kind=kindFor(draft);editForm()}
 else if(k==='reserve'||k==='name')estimate()
})
function proceed(){return (forWork?'':estimateText(s))+btn('proceed','',forWork?'Indeling overnemen':'Indeling gebruiken →','gold long')}

 $('#advanced h1').textContent=forWork?'Indeling bij schouw':'Jouw groepenkast'
 enableDrag(()=>({p,s,active:mode==='manual'}),(next,id,zoomed)=>{
  if(apply(next)&&zoomed)zoom()
 },root,controller.signal)
 render()
 document.body.append(host)
 try{screen.showModal()}catch(error){afsluiten();throw error}
 // Terug op de telefoon sluit eerst de detailkaart of bewaart het concept in de chat.
 const mark=()=>history.pushState({...history.state,kast:historyKey},'')
 mark()
 window.addEventListener('popstate',()=>{
   if(modal.open){close();mark()}
   else afsluiten(onTerug)
 },{signal:controller.signal})
 return {sluit:()=>afsluiten(),concept:()=>structuredClone(s)}
}
