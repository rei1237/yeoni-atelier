import {trial} from '../expedition.mjs';
import {fieldOrder} from '../../src/rpg/episodes.js';
import {allies} from '../../src/rpg/board.js';
// TEMP · 매번 첫 승리 경험치만 이어 간다. 장비·추가 기술과 되감기는 쓰지 않는다.
for(const front of [0,1]){
 let profile=null;
 for(const id of fieldOrder){
  const s=trial(id,613,false,{front,operation:1,raid:1,growth:1,traits:1,pace:1,storyCrew:true},true,profile);
  console.log(front,id,s.result,s.round,s.units.left.level,s.units.left.maxHp,allies(s).map(v=>v.level).join('/'));
  if(s.result==='win')profile=s.profile;else process.exitCode=1;
 }
}
