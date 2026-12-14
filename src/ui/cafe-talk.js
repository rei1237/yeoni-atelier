// 카페 대화 말풍선: 말하는 사람 머리 위에 짧게 띄우고, 손님 한마디에는 연이·직원이 이어서 받아 준다.
// 화면 연출일 뿐이라 게임 상태는 바꾸지 않는다(ui.talk에만 기록).
import {CAFE_LINES,CAFE_REPLIES,CAT_HALL_LINES,counterReply,PREP_SCENES,STAFF_SITUATIONS,selectLine} from '../data/cafe-dialogue.js';
import {personName} from '../game/state.js';
import {waitingSatisfaction} from '../game/reputation.js';
import {cellToPx,prepSpots} from '../render/cafe-view.js';
import {imageFor} from '../render/assets.js';
import {occupiedChair} from '../render/customer-pose.js';
import {tightSeating} from '../render/seat-spacing.js';

export const TALK_MS=3600,TALK_MAX=2,REPLY_DELAY=2400,STAFF_GAP=9000,SITU_GAP=25000,PREP_FIRST=2500,PREP_GAP=11000,PREP_LINE=2300;
export const newTalk=()=>({items:[],queue:[],seq:0,lastStaff:-1e9,turn:0,prepTurn:0,prepAt:null});
const NAMES={yeoni:'연이',luna:'루나',luna_sis:'루나 언니',neo:'네오'};

// 한글 글자 수에 따라 읽을 시간을 늘린다. 배속과 무관한 화면 시간이다.
export const bubbleReadMs=line=>Math.max(TALK_MS,Math.min(10000,1800+line.length*115));
function push(talk,e,now){
  talk.items=talk.items.filter(i=>now<i.until&&i.who!==e.who);
  while(talk.items.length>=TALK_MAX)talk.items.shift(); // 가장 오래된 말풍선부터 비킨다
  talk.items.push({...e,id:++talk.seq,at:now,until:now+Math.max(e.visitId?6000:0,bubbleReadMs(e.line))});
}
const busy=(talk,now)=>talk.items.some(i=>now<i.until)||talk.queue.length>0;

function servingStaff(state,tableNo){
  return Object.values(state.staff||{}).find(s=>s.servicePose?.tableNo===tableNo&&s.action==='serve')?.id;
}

// 앞말을 읽을 틈을 준 뒤 같은 손님에게 답한다.
export function guestTalk(talk,state,ev,now,roll=0){
  const c=state?.customers?.[ev.customerId];
  if(!c||c.enterWaiting)return false;
  const delivered=ev.context==='served'||ev.context==='servedLate';
  if(busy(talk,now)){
    // 조리 완료 멘트가 끝나기 직전에 서빙해도 손님의 수령 인사가 사라지지 않게 한다.
    if(delivered&&!talk.pendingServe){
      const server=servingStaff(state,ev.tableNo);
      talk.pendingServe={ev:{...ev,server},roll,expires:now+8000};
    }
    return false;
  }
  push(talk,{who:'c:'+c.id,name:ev.kind==='takeaway'?'포장 손님':ev.tableNo?`${ev.tableNo}번 손님`:'손님',line:ev.line,guest:true},now);
  const exact=counterReply.get(ev.line);
  const pool=exact?{yeoni:[exact]}:CAFE_REPLIES[ev.topic]||CAFE_REPLIES[ev.context];
  if(!pool)return true;
  const server=delivered&&(ev.server||servingStaff(state,ev.tableNo));
  const who=server || Object.keys(pool).find(id=>state.staff?.[id]);
  if(who){
    const cat=who==='neo'&&state.people?.neo?.form==='cat';
    const line=(cat && CAT_HALL_LINES.replies[ev.context]) || (pool[who]?selectLine(pool[who],roll):selectLine(pool.yeoni,roll));
    const delay=Math.max(REPLY_DELAY,bubbleReadMs(ev.line)-850);
    talk.queue.push({at:now+delay,who,name:personName(state,who),line,customerId:c.id});
  }
  return true;
}

// 손님 대화가 없을 때만 직원끼리 한마디(조리 완료·서빙·계산·피버). 너무 자주 말하지 않게 간격을 둔다.
export function staffTalk(talk,state,who,now){
  if(!state?.staff?.[who]||!CAFE_LINES[who]||busy(talk,now)||now-talk.lastStaff<STAFF_GAP)return false;
  const cat=who==='neo'&&state.people?.neo?.form==='cat';
  const pool=cat?CAT_HALL_LINES.staff:CAFE_LINES[who];
  talk.turn+=1;talk.lastStaff=now;
  push(talk,{who,name:personName(state,who),line:pool[talk.turn%pool.length]},now);
  return true;
}

// 10-29 지금 직원이 짚어 줄 영업 상황(급한 것부터). 손님이 화나서 떠난 건 leave 이벤트에서 따로 부른다.
export function shiftSituation(state){
  if(state?.mode!=='shift')return null;
  const guests=Object.values(state.customers||{});
  if(guests.some(c=>c.state==='waiting_food'&&state.visits[c.visitId]&&waitingSatisfaction(state,state.visits[c.visitId])<55))return 'waitLong';
  if(state.tray?.length&&state.tray.every(Boolean))return 'trayFull';
  if(guests.filter(c=>c.state==='checkout').length>=3)return 'checkoutLine';
  if((state.tables||[]).filter(t=>t.state==='dirty').length>=2)return 'dirty';
  return null;
}

// 상황 한마디: 같은 상황은 SITU_GAP마다 한 번, 잡담 간격도 지킨다. 손님이 화나서 떠나면 바로 말한다.
export function situationTalk(talk,state,key,now,roll=0){
  const urgent=key==='angryLeave';
  if(state?.mode!=='shift'||!STAFF_SITUATIONS[key]||(!urgent&&(busy(talk,now)||now-talk.lastStaff<STAFF_GAP)))return false;
  talk.situ??={};
  if(now-(talk.situ[key]??-1e9)<SITU_GAP)return false;
  const lines=STAFF_SITUATIONS[key].filter(([who])=>state.staff?.[who]);
  const cat=state.people?.neo?.form==='cat';
  if(!lines.length)return false;
  const [who,line]=lines[Math.min(lines.length-1,Math.floor(Math.max(0,roll)*lines.length))];
  talk.situ[key]=now;talk.lastStaff=now;
  push(talk,{who,name:personName(state,who),line:cat&&who==='neo'?CAT_HALL_LINES.situations[key]:line},now);
  return true;
}

// 영업 흐름이 정한 한마디(마감 준비 등). 잡담 간격과 상관없이 바로 그 사람 머리 위에 띄운다.
export function sayTalk(talk,state,who,line,now,visitId){
  if(!state?.staff?.[who])return false;
  talk.queue=talk.queue.filter(q=>q.who!==who);
  push(talk,{who,name:who==='neo'&&state.people?.neo?.form==='cat'?'영냥이':NAMES[who]||who,line,visitId},now);
  return true;
}

// 영업 준비 화면: 대화가 없을 때 PREP_GAP마다 장면 하나(첫 줄 바로, 다음 줄은 PREP_LINE 간격으로 예약)
export function prepTalk(talk,state,now){
  if(state?.mode!=='prep')return false;
  talk.prepAt??=now+PREP_FIRST;
  if(now<talk.prepAt||busy(talk,now))return false;
  const here=prepSpots(state),scenes=PREP_SCENES.filter(sc=>sc.every(([who])=>here[who]));
  if(!scenes.length)return false;
  const scene=scenes[talk.prepTurn++%scenes.length];talk.prepAt=now+PREP_GAP;
  scene.forEach(([who,line],i)=>{const e={who,name:NAMES[who]||who,line};if(i)talk.queue.push({...e,at:now+i*PREP_LINE});else push(talk,e,now);});
  return true;
}

// 예약된 대답을 꺼내고 끝난 말풍선을 치운다. 말할 사람이 자리를 떠났으면 그 말풍선도 없앤다.
export function stepTalk(talk,state,now){
  for(const q of talk.queue.filter(q=>now>=q.at)){
    if(!q.customerId || state.customers?.[q.customerId])push(talk,q,now);
  }
  talk.queue=talk.queue.filter(q=>now<q.at);
  talk.items=talk.items.filter(i=>now<i.until&&anchorCell(state,i.who)&&(!i.visitId||state.people?.[i.who]?.visitId===i.visitId));
  const pending=talk.pendingServe;
  if(pending&&!busy(talk,now)){
    talk.pendingServe=null;
    const guest=state.customers?.[pending.ev.customerId];
    if(now<pending.expires && guest && ['eating','hosted','waiting_food'].includes(guest.state)){
      guestTalk(talk,state,pending.ev,now,pending.roll);
    }
  }
  return talk.items;
}

export function anchorCell(state,who){
  if(state?.mode==='prep')return who.startsWith('c:')?null:prepSpots(state)[who]||null;
  if(state?.mode!=='shift')return null;
  if(who.startsWith('c:')){
    const c=state.customers[who.slice(2)];
    if(!c||c.enterWaiting)return null;
    const chair=occupiedChair(state,c);
    const seated=!!chair&&(c.checkoutWaiting||!['leaving','checkout','walking'].includes(c.state));
    const narrowSeat=seated&&tightSeating(state.interior.furniture).chairs.has(chair.chairUid);
    return {x:c.x,y:c.y,seated,narrowSeat};
  }
  if(state.stage?.activeUntil!=null&&state.people?.[who]?.activity==='performing')return null; // 야외 공연자의 말풍선을 실내에 띄우지 않는다.
  const s=state.staff?.[who];return s?{x:s.x,y:s.y,seated:false}:null;
}

// 화면 좌표(머리 위). 앉은 손님은 그림이 더 크고 발이 의자 위에 있어 조금 더 높다.
export function talkPoint(state,view,who){
  const a=anchorCell(state,who);if(!a||!view)return null;
  const p=cellToPx(view,a.x,a.y);return {x:p.x,y:p.y-view.tile*(a.narrowSeat?1.26:a.seated?1.75:1.45)};
}

// 말풍선 하단 중앙을 기준으로 한다. 이름 띠(위 10px)와 꼬리까지 화면 안에 둔다.
const GAP=7, SPEAKER_TAB=10;
export function placeBubbles(list,{width=Infinity,height=Infinity,occupied=[]}={}){
  if(!list.length)return [];
  const obstacles=occupied.map(({x,y,w,h})=>({l:x-w/2,r:x+w/2,t:y,b:y+h}));
  return list.map(({x,y,w,h})=>{
    const left=w/2+GAP,right=width-left,top=h+SPEAKER_TAB+GAP,bottom=height-GAP;
    if(left>right||top>bottom)return null;
    const baseX=Math.max(left,Math.min(right,x)),baseY=Math.max(top,Math.min(bottom,y));
    // 장애물의 위·아래 모서리에서 빈 가로 구간이 바뀐다. 가장 가까운 빈 위치를 고른다.
    const rows=new Set([baseY]);
    for(const o of obstacles){rows.add(o.t-GAP);rows.add(o.b+top);}
    obstacles.sort((a,b)=>a.l-b.l);
    let best=null,distance=Infinity;
    for(const cy of rows){
      const dy2=(cy-baseY)**2;
      if(cy<top||cy>bottom||dy2>=distance)continue;
      let start=left;
      const consider=end=>{
        if(start>end)return;
        const cx=Math.max(start,Math.min(end,baseX)),d=(cx-baseX)**2+dy2;
        if(d<distance){best={x:cx,y:cy,moved:cx!==baseX||cy!==baseY};distance=d;}
      };
      for(const o of obstacles){
        if(cy<=o.t-GAP||cy>=o.b+top)continue;
        consider(Math.min(right,o.l-left));
        start=Math.max(start,o.r+left);
        if(start>right)break;
      }
      consider(right);
      if(!distance)break;
    }
    if(best)obstacles.push({l:best.x-w/2,r:best.x+w/2,t:best.y-h-SPEAKER_TAB,b:best.y});
    return best;
  });
}

// 매 프레임: 말풍선 DOM을 맞추고 위치만 옮긴다(HTML UI 200ms 갱신과 분리해 흔들리지 않게).
export function cafeBadge(who,visit,state){
  return who==='yeoni'&&visit&&!state?.outfits?.equipped?.yeoni?.outfit?'yeoni_pig':who;
}

export function syncTalk(layer,state,view,talk,now,bounds={}){
  const items=state?.mode==='shift'||state?.mode==='prep'?stepTalk(talk,state,now):[];
  const keep=new Set(items.map(i=>String(i.id)));
  for(const n of [...layer.children])if(!keep.has(n.dataset.id))n.remove();
  for(const i of items){
    let n=layer.querySelector(`[data-id="${i.id}"]`);
    if(!n){
      n=document.createElement('div');n.dataset.id=i.id;n.className=`talk-bubble ${i.guest?'guest':'staff who-'+i.who}`;
      const b=document.createElement('b'),p=document.createElement('p');b.textContent=i.name;p.textContent=i.line;n.append(b,p);
      n.setAttribute('role','status');layer.append(n);
    }
    const face=!i.guest&&!n.querySelector('.talk-face')&&imageFor('badges/'+(i.name==='영냥이'?'neo_cat':cafeBadge(i.who,bounds.visit,state))); // 초상화는 늦게 받아져도 붙인다
    if(face){const img=document.createElement('img');img.className='talk-face';img.src=face.src;img.alt='';n.prepend(img);}
  }
  const shown=items.map(i=>({i,n:layer.querySelector(`[data-id="${i.id}"]`),pt:talkPoint(state,view,i.who)})).filter(o=>{o.n.hidden=!o.pt;return o.pt;}).sort((a,b)=>Number(!!b.i.visitId)-Number(!!a.i.visitId));
  // 크기는 한 프레임에 한 번만 읽고, 바뀐 좌표만 적용한다.
  const boxes=shown.map(({n,pt})=>({x:pt.x,y:pt.y,w:n.offsetWidth||180,h:n.offsetHeight||56}));
  const spots=placeBubbles(boxes,bounds);
  shown.forEach(({i,n,pt},k)=>{
    const s=spots[k];
    n.style.visibility=s?'':'hidden';
    if(!s)return;
    const w=boxes[k].w,tail=Math.max(16,Math.min(w-16,pt.x-s.x+w/2));
    const left=`${s.x}px`,top=`${s.y}px`,tailPx=`${tail}px`;
    if(n.style.left!==left)n.style.left=left;if(n.style.top!==top)n.style.top=top;if(n.style.getPropertyValue('--tail')!==tailPx)n.style.setProperty('--tail',tailPx);
    n.classList.toggle('lifted',s.moved);n.classList.toggle('fading',i.until-now<450);
  });
}
