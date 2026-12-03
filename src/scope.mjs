// Province-based ABAC preview. All input data is synthetic.
import {can} from './access.mjs';
export const provinceCatalog=[{code:'10',name:'Bangkok'},{code:'50',name:'Chiang Mai'},{code:'40',name:'Khon Kaen'},{code:'83',name:'Phuket'}];
export function scopeFor(access,userId){
 const u=access.users.find(u=>u.id===userId);
 return u?.scopeMode==='all'?provinceCatalog.map(p=>p.code):provinceCatalog.filter(p=>u?.provinceCodes?.includes(p.code)).map(p=>p.code);
}
export function hasGlobalScope(access,userId){return access.users.some(u=>u.id===userId&&u.scopeMode==='all')}
export function assignScope(access,userId,codes){
 const u=access.users.find(u=>u.id===userId);
 if(!u||u.protected||!Array.isArray(codes)||codes.some(c=>!provinceCatalog.some(p=>p.code===c)))throw Error('Invalid or protected data scope');
 return {...access,users:access.users.map(u=>u.id===userId?{...u,scopeMode:'assigned',provinceCodes:[...new Set(codes)]}:u)};
}
export function allowsNode(access,userId,node){
 const p=provinceCatalog.find(p=>p.name===node?.province);
 return !!p&&scopeFor(access,userId).includes(p.code);
}
export function allowsEdge(access,userId,edge,nodes){
 return !!edge&&allowsNode(access,userId,nodes.find(n=>n.id===edge.source))&&allowsNode(access,userId,nodes.find(n=>n.id===edge.target));
}
export function allowsPath(access,userId,ids,edges,nodes){
 return Array.isArray(ids)&&ids.length>0&&ids.every(id=>allowsEdge(access,userId,edges.find(e=>e.id===id),nodes));
}
export function authorizePath(access,userId,permission,ids,edges,nodes){
 return can(access,userId,permission)&&allowsPath(access,userId,ids,edges,nodes);
}
export function scopedNetwork(access,userId,nodes,edges){
 return {nodes:nodes.filter(n=>allowsNode(access,userId,n)),edges:edges.filter(e=>allowsEdge(access,userId,e,nodes))};
}
export function authorizeGlobal(access,userId,permission){return can(access,userId,permission)&&hasGlobalScope(access,userId)}
