const widths=[12,12,6,6]
export function slots(components,id,w,r){
 const open=[]
 for(let j=0;j+w<=widths[r];j++)
   if(!components.some(a=>a.id!==id&&a.row===r&&a.slot<j+w&&j<a.slot+a.w))open.push(j)
 return open
}
export const pins=p=>Object.fromEntries(p.components.map(a=>[a.id,[a.row,a.slot,a.w]]))
export function move(s,p,id,r,j){
 const part=p.components.find(c=>c.id===id)
 if(!part||!Number.isInteger(r)||r<0||r>(p.ext?3:1)||!slots(p.components,id,part.w,r).includes(j))return null
 return {...s,positions:{...pins(p),[id]:[r,j,part.w]},force:s.force||r>=2}
}
export function positionPlan(s,components,needs){
 if(!s.positions)return null
 const n=needs||s.force?4:2,placed=[],rest=[]
 for(const a of components){
   const old=s.positions[a.id]
   if(old&&old[0]<n&&old[2]===a.w&&slots(placed,a.id,a.w,old[0]).includes(old[1]))
     placed.push({...a,row:old[0],slot:old[1]})
   else rest.push(a)
 }
 rest.sort((a,b)=>b.w-a.w)
 for(const a of rest){
  let found=false
  for(const r of [a.row,0,1,2,3]){
   if(r>=n)continue
   const places=slots(placed,a.id,a.w,r)
   if(places.length){placed.push({...a,row:r,slot:places.includes(a.slot)?a.slot:places[0]});found=true;break}
  }
  if(!found)return null
 }
 return placed
}
