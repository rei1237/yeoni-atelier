import {trial} from '../expedition.mjs';
import {campaignIds} from '../../src/rpg/fields.js';
const ids=process.argv.slice(2);
for(const id of ids.length?ids:campaignIds)for(const difficulty of [0,1,2]){
 const s=trial(id,613,false,{raid:1,operation:1,front:1,difficulty});
 console.log(id,difficulty,s.result,s.round,Object.values(s.units).filter(u=>u.enemy&&!u.hp).length);
}
