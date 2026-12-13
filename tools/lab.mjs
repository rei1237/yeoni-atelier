import {command,start,step} from '../src/rpg/battle.js';
import {pos,units,tide} from '../src/rpg/board.js';
import {names} from '../src/rpg/actions.js';
import {pathToFileURL} from 'node:url';
export function run(lines,seed=613,normal=false,verbose=false,clear=false){
 let s=start(seed,null,0,clear),log=[];
 const describe=()=>units(s).map(u=>u.id+' '+pos(u)+'('+u.hp+')').join(' ')+' | '+(s.objective.holder||s.objective.ground);
 for(const line of lines){
  if(!line)continue;
  const [id,p,action='wait',target,to]=line.split(' ');
  const c=id==='end'?{type:id,revision:s.revision}:id==='link'?{type:id,to:p||null,revision:s.revision}:command(s,id,p,action,target==='-'?null:target,to);
  const r=step(s,c,normal?()=>9999:null);
  const row={round:s.round,tide:s.clear?null:tide(s.round),before:describe(),line,forecast:s.intents,events:r.events};
  if(!r.ok)throw Error('R'+s.round+' '+line+' | '+describe()+' '+JSON.stringify(s.pendingLink));
  s=r.state;row.after=describe();log.push(row);
  if(verbose)console.log('R'+row.round,line,names[action],row.after,s.intents.map(i=>i.id+'→'+i.route+' / '+i.cells),s.result||s.phase);
 }
 return {s,log};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 run(args[0].split(','),Number(args[1]||613),args.includes('--normal'),true,args.includes('--boss')?'eclipse':args.includes('--garden'));
}
