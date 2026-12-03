import {test} from 'node:test';import assert from 'node:assert/strict';import {alternatives} from './routing.mjs';
const edges=[{id:1,source:1,target:2,cost:2},{id:2,source:2,target:4,cost:2},{id:3,source:1,target:3,cost:3},{id:4,source:3,target:4,cost:3}];const fresh=()=>Object.fromEntries(edges.map(e=>[e.id,{capacity:10,used:0}]));
test('shortest and alternate',()=>{const r=alternatives(edges,1,4,3,fresh());assert.deepEqual(r.primary.ids,[1,2]);assert.equal(r.primary.cost,4);assert.deepEqual(r.alternate.ids,[3,4]);assert.equal(r.alternate.cost,6)});
test('full duct reroutes',()=>{const v=fresh();v[1].used=8;const r=alternatives(edges,1,4,3,v);assert.deepEqual(r.primary.ids,[3,4]);assert.equal(r.alternate,null)});
test('no path',()=>{const v=fresh();v[1].used=10;v[3].used=10;assert.equal(alternatives(edges,1,4,1,v).primary,null)});
test('exact capacity and reverse',()=>{const v=fresh();v[1].used=7;assert.deepEqual(alternatives(edges,4,1,3,v).primary.ids,[2,1])});
