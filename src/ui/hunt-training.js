import {training,sessions} from '../game/hunt-training.js';
import {SUPPLIES,supplyPrice} from '../game/moka-armory.js';
import {btn} from './dom.js';

export function practicePanel(s,id){
 if(id!=='neo')return '';
 const {level,hp,dmg,cost,reason}=training(s);
 const price=supplyPrice(SUPPLIES.tonic).amount,count=s.armory?.supplies?.tonic||0;
 return '<section class="hunt-training"><header><b>영냥이 훈련 '+level+' / '+sessions.length+'</b><span>'+s.gold.toLocaleString()+'G</span></header>'+
 '<p>'+(level?'체력 +'+hp+' · 피해 +'+Math.round(dmg*100)+'%p · 갈림길에서 쉴 때 받는 피해 '+level*3.5+'% 감소':'카페 손님을 맞아 훈련을 열어요. 출발할 때마다 훈련 효과를 받아요.')+'</p>'+
 '<div>'+(cost?btn({action:'hunt.train',args:{level},disabled:!!reason,label:reason||'훈련 · '+cost.toLocaleString()+'G',title:'체력 +24 · 피해 +12%p · 휴식 후 피해 감소 +3.5%p'}):'')+
 btn({action:'armory.buy',args:{id:'tonic'},disabled:count>=3||s.gold<price||s.mode!=='prep',label:'수프 '+count+'/3'+(count>=3?'':' · '+price.toLocaleString()+'G')})+'</div></section>';
}
