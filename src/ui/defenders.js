import {PIECES,isHero} from '../data/tactics.js';
import {available} from '../game/tactics.js';
import {recruitView} from '../game/economy.js';
import {hiddenGuestQuest} from '../game/hidden-guest.js';
import {btn} from './dom.js';

// 카페 근무 명부와 원정 초대장은 서로 다른 진행 기록을 사용한다.
export function defenders(state,{practice=false,lobby=false}={}){
 const allies=Object.keys(PIECES).filter(id=>isHero(id)&&available(state,id,practice));
 const candidates=recruitView(state).filter(r=>isHero(r.id)&&!allies.includes(r.id));
 const invitations=candidates.filter(r=>r.status==='available').length;
 const quest=hiddenGuestQuest(state);
 const list=candidates.map(r=>{
  const hidden=r.id==='seohanbi';
  if(hidden&&!quest.revealed)return '';
  const ready=r.status==='available';
  const goal=r.condition.chapter!=null?r.lock:hidden?quest.steps[quest.next]?.text:r.id==='yun'?'공방 거래 후 영냥이의 보스 토벌 완료':
   r.id==='museong'?'영냥이 Lv.8부터 사냥에서 90초 생존':r.condition.month+'월부터 만남';
  const meet=ready&&!lobby&&state.mode==='prep';
  return '<li><div><b>'+(hidden?'붉은 봉인의 손님':r.name+' · '+PIECES[r.id].role)+'</b><small>'+
   (ready?'카페에서 만날 수 있어요':r.status==='recruited'?'다음 영업부터 함께해요':goal)+'</small></div>'+
   (meet?btn({action:'recruit.event',args:{id:r.id},label:'초대하기',title:(hidden?'봉인된 초대장':r.name)+' 만남 이벤트 보기'}):'')+'</li>';
 }).join('');
 return '<details class="crew-guide"><summary>거점 방어대 '+allies.length+'명　'+(invitations?'초대 가능 '+invitations+'명':list?'합류 조건':'역할 보기')+'</summary><ul>'+
  allies.map(id=>'<li><b>'+PIECES[id].name+'</b>'+PIECES[id].role+'</li>').join('')+list+'</ul></details>';
}
