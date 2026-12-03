export function free(duct, allocations, id) {
 return duct.capacity-duct.used-allocations.filter(a=>a.ids.includes(id)&&['Reserved','Rented'].includes(a.status)).reduce((sum,a)=>sum+a.volume,0);
}
export function allocate(state, ids, volume, customer, status, id) {
 if(!Number.isSafeInteger(volume)||volume<1||!customer.trim()||!ids.length||new Set(ids).size!==ids.length||!['Reserved','Rented'].includes(status)||state.allocations.some(a=>a.id===id))throw Error('Invalid allocation');
 if(ids.some(i=>!state.volumes[i]||free(state.volumes[i],state.allocations,i)<volume))throw Error('Insufficient available capacity');
 return {...state,allocations:[...state.allocations,{id,ids,volume,customer:customer.trim(),status}]};
}
export function transition(state,id,status) {
 const a=state.allocations.find(a=>a.id===id);
 if(!a||!((a.status==='Reserved'&&['Rented','Cancelled'].includes(status))||(a.status==='Rented'&&status==='Released')))throw Error('Invalid status transition');
 return {...state,allocations:state.allocations.map(a=>a.id===id?{...a,status}:a)};
}
