// KML import: one duct per LineString; endpoints define connectivity.
export function parseKml(xml,defaultCapacity=10){
 if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('DTD and entities are not supported');
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 const tags=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name));
 if(doc.documentElement.localName!=='kml'||tags(doc,'parsererror').length)throw Error('Invalid KML document');
 const nodes=[],edges=[],volumes={},byCoord=new Map();
 const coords=el=>{const raw=tags(el,'coordinates')[0]?.textContent?.trim();if(!raw)throw Error('Missing coordinates');return raw.split(/\s+/).map(t=>{const p=t.split(',');const x=Number(p[0]),y=Number(p[1]);if(p.length<2||!p[0].trim()||!p[1].trim()||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>180||Math.abs(y)>90)throw Error('Invalid longitude/latitude');return [x,y]})};
 const getNode=(p,name)=>{const key=p.map(x=>x.toFixed(6)).join(',');if(byCoord.has(key))return byCoord.get(key);const id=nodes.length+1;nodes.push({id,name:name||'KML-'+id,province:'Imported KML',lon:p[0],lat:p[1]});byCoord.set(key,id);return id};
 const distance=(a,b)=>{const r=Math.PI/180,dlat=(b[1]-a[1])*r,dlon=(b[0]-a[0])*r,h=Math.sin(dlat/2)**2+Math.cos(a[1]*r)*Math.cos(b[1]*r)*Math.sin(dlon/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)))};
 const placemarks=tags(doc,'Placemark');
 for(const p of placemarks)for(const point of tags(p,'Point')){const c=coords(point);if(c.length!==1)throw Error('Point must have one coordinate');getNode(c[0],tags(p,'name')[0]?.textContent?.trim())}
 for(const p of placemarks){
  const data=Object.fromEntries(tags(p,'Data').map(d=>[d.getAttribute('name'),tags(d,'value')[0]?.textContent?.trim()]));
  const num=(key,fallback)=>{if(data[key]===undefined)return fallback;if(!data[key])throw Error('Empty '+key);return Number(data[key])};
  for(const line of tags(p,'LineString')){
   const geometry=coords(line);if(geometry.length<2)throw Error('LineString requires two coordinates');
   const source=getNode(geometry[0]),target=getNode(geometry.at(-1));if(source===target)throw Error('Self-loop duct not supported');
   const length=geometry.slice(1).reduce((s,c,i)=>s+distance(geometry[i],c),0);
   const capacity=num('capacity',defaultCapacity),used=num('used',0),cost=num('cost',length);
   if(!Number.isSafeInteger(capacity)||!Number.isSafeInteger(used)||used<0||capacity<used||!Number.isFinite(cost)||cost<=0)throw Error('Invalid duct capacity, occupancy or cost');
   const id=edges.length+1;edges.push({id,source,target,cost,geometry,name:tags(p,'name')[0]?.textContent?.trim()||'D-'+id});volumes[id]={capacity,used};
   if(edges.length>5000)throw Error('POC limit: 5000 ducts');
  }
 }
 if(!edges.length)throw Error('No LineString ducts found');
 if(nodes.length>10000)throw Error('POC limit: 10000 nodes');
 return {nodes,edges,volumes};
}
