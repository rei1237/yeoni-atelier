import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {MAPS,PIECES,terrain} from '../src/data/tactics.js';
import {defenseKey,nextDefenseTile} from '../src/ui/defense-keys.js';
import {allySheets} from '../src/render/ensemble.js';
import {members} from '../src/render/quartet-stage.js';
import {ASSETS} from '../src/render/assets.js';
import {CROPS} from '../src/data/farm.js';

test('방어전 방향키는 장식을 건너뛰고, 지도 테두리에서는 현재 위치를 유지한다',()=>{
 const directions={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]};
 for(const [id,map] of Object.entries(MAPS))for(let y=0;y<map.h;y++)for(let x=0;x<map.w;x++){
  if(terrain(id,x,y)==='rock')continue;
  for(const [code,[dx,dy]] of Object.entries(directions)){
   const target=nextDefenseTile(id,{x,y},code);
   assert.ok(!['void','rock'].includes(terrain(id,target.x,target.y)));
   const delta=(target.x-x)*dx+(target.y-y)*dy;
   assert.ok(delta>=0);
   for(let i=1;i<delta;i++)assert.equal(terrain(id,x+dx*i,y+dy*i),'rock');
  }
 }
 assert.deepEqual(nextDefenseTile('cafe',{x:1,y:0},'ArrowRight'),{x:6,y:0});
 assert.deepEqual(nextDefenseTile('cafe',{x:1,y:0},'ArrowUp'),{x:1,y:0});
});

test('방어전 단축키는 키 반복이나 입력창에서 발동하지 않고 기존 명령 버튼으로 연결한다',()=>{
 const events=[];
 const root={querySelector:selector=>({dataset:{},click:()=>events.push(selector)})};
 const key=(code,extra={})=>defenseKey({code,preventDefault(){},stopImmediatePropagation(){},target:{},...extra},root,{},null);
 key('KeyP',{repeat:true});key('KeyG',{target:{closest:()=>true}});key('KeyF',{ctrlKey:true});
 assert.equal(events.length,0);
 key('KeyG');key('KeyP');key('KeyF');key('KeyS');
 assert.deepEqual(events,['button[data-tac="launch"]','button[data-tac="pause"]','button[data-tac="skill"]','[data-dir="south"]']);
});

test('농장 성장 단계, 방어 카드, 합주 초상화는 실제 이미지에 연결된다',()=>{
 const asset=path=>new URL('../'+path,import.meta.url);
 const files=['assets/illustrated/guides/music-v2.webp','assets/illustrated/tactics/atelier-moonlit-field.svg','art/salon/garden.png'];
 for(const m of Object.values(members))files.push(m.art);
 for(const p of Object.values(PIECES))files.push(p.actor?'art/lantern/'+allySheets[p.actor]+'.png':'assets/illustrated/objects/'+p.object+'.webp');
 const manifest=JSON.parse(readFileSync(asset('assets/manifest.json'),'utf8'));
 const ready=new Set([...manifest.ready,...manifest.expedition]);
 const keys=['backgrounds/farm_ground','ui/farm_delegate',...Object.keys(ASSETS.farm).map(k=>'farm/'+k)];
 for(const crop of Object.keys(CROPS))for(let i=0;i<3;i++)keys.push('crops/'+crop+'-'+i);
 for(const key of keys){
  const [group,id]=key.split('/'),d=ASSETS[group][id];
  assert.ok(d&&ready.has(key),key);
  files.push(d.image||d.path);
 }
 for(const file of files)assert.ok(existsSync(asset(file)),file);
});
