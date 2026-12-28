import {start} from './indeling.js'
// Apart te openen voorbeeld. Maakt geen dossier of aanvraag aan.
export function cookExample(){
 const s=start()
 s.counts.group=5
 s.devices=[
  {id:1,type:'hob',name:'Inductiekookplaat',phases:'2 fasen',when:'now',kind:'cook',reserve:2,detail:'',model:''},
  {id:2,type:'air',name:'Airco',phases:'1 fase',when:'now',kind:'group',reserve:1,detail:'',model:''}
 ]
 s.positions={main:[1,0,4],'auto-0':[1,4,2],'auto-1':[1,8,2],'device-1':[0,2,2],'device-2':[0,10,1]}
 ;[4,5,7,8,9].forEach((slot,i)=>s.positions['group-'+i]=[0,slot,1])
 return s
}
