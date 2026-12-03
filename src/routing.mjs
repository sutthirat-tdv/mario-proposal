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

// Yen's K shortest loopless paths; candidate heap is a sorted array for this small POC.
export function kShortest(edges,source,target,demand,volumes,count=4){
 if(!Number.isInteger(count)||count<1||count>11)throw Error('Path count must be 1–11');
 const first=shortest(edges,source,target,demand,volumes);if(!first)return [];
 const accepted=[first], candidates=new Map(), seen=new Set([first.ids.join(',')]), costs=new Map(edges.map(e=>[e.id,e.cost]));
 while(accepted.length<count){
  const last=accepted[accepted.length-1];
  for(let i=0;i<last.ids.length;i++){
   const rootIds=last.ids.slice(0,i),rootNodes=last.nodes.slice(0,i+1),blockedNodes=new Set(rootNodes.slice(0,-1)),excluded=new Set();
   for(const p of accepted)if(p.ids.length>i&&rootIds.every((id,j)=>id===p.ids[j])&&rootNodes.every((id,j)=>id===p.nodes[j]))excluded.add(p.ids[i]);
   const spur=shortest(edges.filter(e=>!blockedNodes.has(e.source)&&!blockedNodes.has(e.target)),rootNodes[i],target,demand,volumes,excluded);
   if(!spur)continue;
   const ids=[...rootIds,...spur.ids],key=ids.join(',');if(seen.has(key)||candidates.has(key))continue;
   candidates.set(key,{ids,nodes:[...rootNodes.slice(0,-1),...spur.nodes],cost:ids.reduce((s,id)=>s+costs.get(id),0)});
  }
  if(!candidates.size)break;
  const [key,next]=[...candidates.entries()].sort((a,b)=>a[1].cost-b[1].cost||a[0].localeCompare(b[0]))[0];
  candidates.delete(key);seen.add(key);accepted.push(next);
 }
 return accepted;
}
