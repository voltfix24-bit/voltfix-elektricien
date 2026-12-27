import {piece} from './svg.js'
import {move,slots} from '../plaatsen.js'
const widths=[12,12,6,6],names=['Hoofdkast boven','Hoofdkast onder','Uitbreiding boven','Uitbreiding onder']
function rail(s,p,i){
 const main=p.ext&&s.side==='left'?69:0
 return {x:(i<2?main:main?0:129)+3,y:i%2?143:71}
}
function point(el,e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(el.getScreenCTM().inverse())}
export function enableDrag(get,save,root,signal){
 let drag,block
 function clean(){
  if(!drag)return
  drag.item.style.opacity=''
  drag.layer?.remove();drag.tip?.remove()
  drag.svg.classList.remove('moving')
  drag=null
 }
 root.addEventListener('pointerdown',e=>{
   const item=e.target.closest('.board [data-do="piece"]')
   const {p,s,active}=get()
   if(!item||!active||!e.isPrimary||e.button!==0)return
   clean()
   const part=p.components.find(a=>a.id===item.dataset.val),svg=item.closest('svg.board')
   const origin=point(svg,e),src=rail(s,p,part.row)
   drag={item,svg,part,p,s,pointer:e.pointerId,origin,dx:origin.x-src.x-10*part.slot,dy:origin.y-src.y}
   item.setPointerCapture(e.pointerId)
 })
 function update(e){
   const d=drag
   if(!d||e.pointerId!==d.pointer)return
   const xy=point(d.svg,e)
   if(!d.layer&&Math.hypot(xy.x-d.origin.x,xy.y-d.origin.y)*d.svg.getScreenCTM().a<5)return
   if(!d.layer){
     d.item.style.opacity='.32';d.svg.classList.add('moving')
     d.layer=document.createElementNS('http://www.w3.org/2000/svg','g')
     d.layer.style.pointerEvents='none'
     d.svg.append(d.layer)
     d.tip=document.createElement('div')
     d.tip.className='dragTip'
     const host=d.svg.closest('dialog')
     host.appendChild(d.tip)
   }
   let out='';d.aim=null;d.tip.textContent='Sleep naar een vrije plek'
   for(let r=0;r<(d.p.ext?4:2);r++){
     const {x,y}=rail(d.s,d.p,r),free=slots(d.p.components,d.part.id,d.part.w,r)
     const bar=widths[r]*10
     const hover=xy.x>=x-3&&xy.x<=x+bar+3&&xy.y>=y-17&&xy.y<=y+48
     for(const a of free)out+='<rect x="'+(x+10*a+.5)+'" y="'+(y+.5)+'" rx="1" width="'+(d.part.w*10-1)+'" height="27" stroke="#adf8d7" stroke-width=".6" fill="#77ffc3" fill-opacity=".29"/>'
     if(hover){
       const approx=(xy.x-x-d.dx)/10
       const near=free.sort((a,b)=>Math.abs(a-approx)-Math.abs(b-approx))[0]
       if(near!==undefined&&xy.x>=x+10*near-3&&xy.x<=x+10*(near+d.part.w)+3){
        d.aim=[r,near]
        out+='<rect x="'+(x+near*10)+'" y="'+y+'" width="'+(d.part.w*10)+'" height="28" fill="#ffda61" stroke="#fff" stroke-width="1"/>'
        d.tip.textContent=names[r]+' · plek '+(near+1)+(d.part.w>1?'–'+(near+d.part.w):'')
       }else{
        out+='<rect x="'+x+'" y="'+y+'" width="'+bar+'" height="28" fill="#b0184c" fill-opacity=".23" stroke="#ec6c86" stroke-width="1"/>'
        d.tip.textContent=free.length?'Kies een vrije plek':'Te weinig aaneengesloten ruimte'
       }
     }
   }
   d.layer.innerHTML=out+'<g opacity=".8" transform="translate('+(xy.x-d.dx)+' '+(xy.y-d.dy-5)+')">'+piece(d.part.k,d.part.w)+'</g>'
   d.tip.style.top=Math.max(9,Math.min(innerHeight-60,d.svg.getBoundingClientRect().top+8))+'px'
 }
 root.addEventListener('pointermove',update)
 root.addEventListener('pointercancel',clean)
 window.addEventListener('blur',clean,{signal})
 root.addEventListener('pointerup',e=>{
   if(!drag||drag.pointer!==e.pointerId)return
   const d=drag
   if(!d.layer){clean();return}
   update(e);clean()
   block=Date.now()+320
   if(!d.aim)return
   const [r,j]=d.aim
   if(d.part.row===r&&d.part.slot===j)return
   const next=move(d.s,d.p,d.part.id,r,j)
   if(next)save(next,d.part.id,d.svg.closest('#modal')!=null)
 })
 root.addEventListener('click',e=>{
   if(block>Date.now()&&e.detail&&e.target.closest('.board,.casewrap,.caseLarge')){e.preventDefault();e.stopImmediatePropagation()}
 },true)
}
export function moveMenu(model,component){
 return '<p>Kies de eerste plek van het onderdeel.</p>'+model.rows.slice(0,model.ext?4:2).map((_,r)=>{
 const free=slots(model.components,component.id,component.w,r)
 return '<h3>'+names[r]+'</h3><div class="slots">'+(free.length?free.map(n=>'<button data-do="toSlot" data-val="'+component.id+':'+r+':'+n+'" class="soft" '+(r===component.row&&n===component.slot?'disabled':'')+'>'+(n+1)+(component.w>1?'–'+(n+component.w):'')+'</button>').join(''):'<small>Geen ruimte</small>')+'</div>'
 }).join('')
}
