import {trial} from '../expedition.mjs';
import {fieldOrder} from '../../src/rpg/episodes.js';
const failed=[];
for(const difficulty of [0,1,2]){
 for(const id of fieldOrder){
  const s=trial(id,613,false,{raid:1,operation:1,difficulty});
  console.log(difficulty,id,s.result,s.round,s.operation.kind,s.operation.trap,s.operation.waves.map(w=>w.status).join(','));
  if(s.result!=='win')failed.push([difficulty,id]);
 }
}
console.log('not won',JSON.stringify(failed));
if(failed.length)process.exitCode=1;
