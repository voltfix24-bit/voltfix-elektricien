import type {Plan} from '../index.js'
export interface KastOpties {
  plan?:Plan
  rol?:'klant'|'monteur'
  vanaf?:Partial<Record<1|3,number>>
  nonce?:string
  onBevestig:(plan:Plan)=>void
  onTerug?:(plan:Plan)=>void
}
export function openKast(options:KastOpties):{sluit:()=>void,concept:()=>Plan}
