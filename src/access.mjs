// Demo-only RBAC, not a security boundary.
export const permissions=[
 ['map:read','View planner'],['route:calculate','Calculate routes'],['asset:read','View inventory'],['asset:write','Edit capacity'],['allocation:read','View allocations'],['path:reserve','Reserve path'],['path:rent','Rent / convert'],['path:release','Cancel / release'],['settings:read','View settings'],['settings:write','Change settings / reset'],['access:manage','Manage access']
].map(([code,label])=>({code,label}));
export const pagePermissions={'Planner':'map:read','Duct inventory':'asset:read','Reservations & rentals':'allocation:read','Settings':'settings:read','Access management':'access:manage'};
export function initialAccess(){return {roles:[
{id:'admin',name:'Administrator',permissions:permissions.map(p=>p.code),protected:true},
{id:'planner',name:'Network Planner',permissions:['map:read','route:calculate','asset:read','allocation:read','path:reserve']},
{id:'operator',name:'Operator',permissions:['map:read','asset:read','asset:write','allocation:read','path:rent','path:release']},
{id:'viewer',name:'Viewer',permissions:['map:read','asset:read','allocation:read']}
],users:[{id:'demo-admin',name:'Demo administrator',roleIds:['admin'],scopeMode:'all',provinceCodes:[],protected:true},{id:'demo-planner',name:'Demo planner',roleIds:['planner'],scopeMode:'assigned',provinceCodes:['10','50']},{id:'demo-operator',name:'Demo operator',roleIds:['operator'],scopeMode:'assigned',provinceCodes:['10']},{id:'demo-viewer',name:'Demo viewer',roleIds:['viewer'],scopeMode:'assigned',provinceCodes:['83']}]}}
export function can(a,userId,code){const u=a.users.find(u=>u.id===userId);return permissions.some(p=>p.code===code)&&!!u&&a.roles.some(r=>u.roleIds.includes(r.id)&&r.permissions.includes(code))}
function validateName(a,id,name){name=name.trim();if(!name||name.length>80||a.roles.some(r=>r.id!==id&&r.name.toLowerCase()===name.toLowerCase()))throw Error('Enter a unique role name (1–80 characters)');return name}
export function createRole(a,id,name){if(!id||a.roles.some(r=>r.id===id))throw Error('Duplicate role ID');return {...a,roles:[...a.roles,{id,name:validateName(a,id,name),permissions:[]}]}}
export function updateRole(a,id,name,codes){const r=a.roles.find(r=>r.id===id);if(!r||r.protected)throw Error('Protected or unknown role');if(codes.some(c=>c==='access:manage'||!permissions.some(p=>p.code===c)))throw Error('Unknown or protected permission');return {...a,roles:a.roles.map(r=>r.id===id?{...r,name:validateName(a,id,name),permissions:[...new Set(codes)]}:r)}}
export function deleteRole(a,id){const r=a.roles.find(r=>r.id===id);if(!r||r.protected||a.users.some(u=>u.roleIds.includes(id)))throw Error('Cannot delete protected or assigned role');return {...a,roles:a.roles.filter(r=>r.id!==id)}}
export function assignRoles(a,id,ids){const u=a.users.find(u=>u.id===id);if(!u||u.protected||ids.some(id=>id==='admin'||!a.roles.some(r=>r.id===id)))throw Error('Invalid or protected assignment');return {...a,users:a.users.map(u=>u.id===id?{...u,roleIds:[...new Set(ids)]}:u)}}
