import {crafts,forgeQuote,forgeSteps} from './career.js';
import {gearIcons,gearLines} from './companions.js';

export function forgeRows(p,id){
 const gear=p.gear[id],lines=gearLines(gear),icons=gearIcons(id);
 return crafts[id].map((name,slot)=>{
  const level=gear[slot],next=forgeQuote(p,id,slot,level);
  const option=(target,single=false)=>{
   const q=single?next:forgeQuote(p,id,slot,level,target);
   const label=single?'+1 강화':'+'+target+'까지';
   const cost=q?'광석 '+q.cost+'개':'달성';
   return '<button type="button" data-slot="'+slot+'" data-level="'+level+'" data-target="'+target+'"'+
    (single?' class="forge-one"':'')+(!q||q.remaining<0?' disabled':'')+
    ' aria-label="'+name+' '+label+' · '+cost+'"><b>'+label+'</b><small>'+cost+'</small></button>';
  };
  return '<article><img alt="" class="gearIcon" src="assets/sprites/icons/'+icons[slot]+'.webp">'+
   '<div><b>'+name+' +'+level+'</b><small>'+lines[slot]+(next?' → '+gearLines(next.after)[slot]:'')+'</small></div>'+
   '<div class="forge-actions">'+(next?option(level+1,true)+forgeSteps.map(n=>option(n)).join(''):
    '<span class="forge-complete">최고 단계</span>')+'</div></article>';
 }).join('');
}

export function forgeConfirm(p,q,member){
 const {id,slot,level,target,after,cost,remaining}=q;
 return '<h2 id="forge-title">장비 강화</h2><p><b>'+member+' · '+crafts[id][slot]+' +'+level+' → +'+target+'</b></p>'+
  '<p>'+gearLines(p.gear[id])[slot]+' → '+gearLines(after)[slot]+'</p>'+
  '<p>광석 '+cost+'개 사용 · 남는 광석 '+remaining+'개</p><p>다음 출전부터 적용돼요.</p>'+
  '<footer><button type="button" autofocus>취소</button><button type="button" class="primary" data-confirm>+'+target+'까지 강화</button></footer>';
}

// 확인 당시와 같은 상태여야 한다. 저장이 끝난 기록을 다시 읽은 뒤에만 성공을 표시한다.
export function saveForge(q,read,update){
 const {id,slot,level,target,cost,remaining}=q;
 const check=forgeQuote(read(),id,slot,level,target);
 if(!check||check.cost!==cost||check.remaining!==remaining||remaining<0)return false;
 update({type:'forge',id,slot,level,target});
 const saved=read();
 return saved.gear[id][slot]===target&&saved.ore-saved.spent===remaining;
}
