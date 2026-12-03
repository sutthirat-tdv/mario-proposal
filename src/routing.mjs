// Undirected, nonnegative weighted duct network. All volumes are integer demo units.
export function shortest(edges,source,target,demand,volumes,excluded=new Set()){
 const eligible=edges.filter(e=>!excluded.has(e.id)&&volumes[e.id].capacity-volumes[e.id].used>=demand);
 const adj=new Map();for(const e of eligible){for(const [u,v] of [[e.source,e.target],[e.target,e.source]]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push([v,e]);}}
 const dist=new Map([[source,0]]),prev=new Map(),settled=new Set();
 while(true){let u=null,best=Infinity;for(const [v,d] of dist){if(!settled.has(v)&&d<best){u=v;best=d;}}if(u===null)return null;if(u===target)break;settled.add(u);for(const [v,e] of adj.get(u)||[]){if(best+e.cost<(dist.get(v)??Infinity)){dist.set(v,best+e.cost);prev.set(v,[u,e.id]);}}}
 const ids=[],nodes=[target];let v=target;while(v!==source){const [u,id]=prev.get(v);ids.unshift(id);nodes.unshift(u);v=u;}return {ids,nodes,cost:dist.get(target)};
}
// Every distinct simple path omits at least one edge of the first path.
// Minimum over these exclusions gives the second shortest distinct simple path.
export function alternatives(edges,source,target,demand,volumes){
 const primary=shortest(edges,source,target,demand,volumes);let alternate=null;
 if(primary)for(const id of primary.ids){const candidate=shortest(edges,source,target,demand,volumes,new Set([id]));if(candidate&&(!alternate||candidate.cost<alternate.cost))alternate=candidate;}
 return {primary,alternate};
}
