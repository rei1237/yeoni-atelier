import {readingFont,numberFont,labelFont} from './canvas-font.js';
import {counter} from './ensemble.js';
import {atlas} from './lantern-art.js';
import {counterRun,sunRoom,floorShadow} from './hall.js';
import {drawCafeFloor} from './cafe-floor.js';
import {tightSeating} from './seat-spacing.js';
import {catCafeActive} from '../game/cat-cafe-rules.js';
import {cafeActorFrame,customerPose} from './customer-pose.js';
import {guestOnChair} from '../game/cafe-traffic.js';
import {cookingPose,staffCookingPose} from './cooking-pose.js';
import {closingChore} from './staff-motion.js';
import {runningJobs,queuedJobs,stationJobs,stationItems,activeSlotNames,heldKey} from '../game/station-slots.js';
import {assignedHosts,cafeCapacity} from '../game/capacity.js';
import {REMODELS,exteriorOf} from '../game/grounds.js';
import { customerLook } from '../data/customer-looks.js';
// 카페 화면 그리기(Canvas 2D). 상태를 읽기만 한다. 모든 시각 상태는 실제 게임 상태에서 나온다.
// 좌표: 상태의 x, y 는 타일 단위(칸 중심 = +0.5). view 가 타일 → 픽셀 변환을 맡는다.

import { GRID, FIXTURES, FURNITURE, SPOTS, RESERVED, AREAS, areaCells, cafeLayout, hostHomes, counterFoot } from '../data/layout.js';
import { PDF } from '../config/balance.pdf.js';
import { PEOPLE, STAFF_CREW } from '../data/companions.js';
import { MENUS } from '../data/menus.js';
import { OUTFITS } from '../data/outfits.js';
import {atmosphere} from '../game/cafe-growth.js';
import { CUSTOMER_WEALTH } from '../data/customer-wealth.js';
import {personName,usableHosts,shiftDuration} from '../game/state.js';
import { TEMP } from '../config/balance.temp.js';
import { ASSETS,imageFor } from './assets.js';
import { furnitureCells } from '../game/space.js';
import { drawActor, roundRect, drawObjectImage, drawFood, nameTag } from './sprite-renderer.js';

export function cafeBounds(state){const a=state?.interior?.areas||[];return {cols:a.includes('east_wing')||a.includes('garden_wing')?20:12,rows:Math.max(a.includes('garden_wing')?24:16,...AREAS.filter(x=>x.branchMin&&a.includes(x.id)).map(x=>x.rect[3]+1))};}
// 10-29 무대 키우기: 배우는 발 위치는 그대로 두고 10% 크게 그린다.
let hallImage;
function sunlitHall(){
 if(typeof Image==='undefined')return null;
 if(!hallImage){
  hallImage=new Image();
  hallImage.decoding='async';
  hallImage.src=new URL('../../art/salon/sunroom.png',import.meta.url);
 }
 return hallImage.complete&&hallImage.naturalWidth?hallImage:null;
}

export function wideCafeHall(state,bounds,w,h){
 return !!state&&w>=h*.92&&bounds.cols===12&&bounds.rows===16
  &&!state.interior.draft&&['prep','shift'].includes(state.mode);
}

export function computeView(w,h,camera={}){
 const cols=camera.cols||12,rows=camera.rows||16;
 // 벽과 테두리는 논리 바닥 밖에 둔다. 모든 터치·배지·배우는 같은 바닥 좌표를 쓴다.
 // 여백은 좌우 벽 0.7칸씩·윗벽 2.2칸만 잡는다(방 그림 14.2×19칸 가장자리는 조금 잘려도 바닥 12×16은 다 보인다).
 // 높이가 남으면 윗벽을 3칸까지 되살려 방 그림을 가운데 둔다.
 const mx=1.4,my=camera.panorama?Math.min(5.25,Math.max(2.7,w/h*3.5)):2.2,fit=Math.max(8,Math.floor(Math.min(w/(cols+mx),h/(rows+my))*100)/100),expanded=cols>12||rows>16;
 const readable=!camera.overview&&expanded;
 const tile=(readable?Math.max(fit,w<600?28:38):fit)*(camera.zoom||1);
 // 넓은 화면에서는 가구 사이의 간격을 벌리되 인물과 소품의 비율은 유지한다.
 const pitch=camera.panorama?Math.max(tile,Math.min(tile*5.8,w/(cols+mx)*(camera.zoom||1))):tile;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),extraX=Math.max(0,pitch*(cols+mx)-w),extraY=Math.max(0,tile*(rows+my)-h);
 const wall=Math.min(Math.max(3,my),Math.max(my,h/tile-rows)),baseX=Math.round((w-pitch*cols)/2),baseY=Math.round((h-tile*(rows+wall))/2)+tile*wall;
 const focusX=readable?w/2-pitch*6-baseX:0,focusY=readable?h/2-tile*(expanded?8:5)-baseY:0;
 return {tile,...(camera.panorama?{pitch,wall}:{}),ox:baseX+clamp(focusX+(camera.x||0),-extraX/2,extraX/2),oy:baseY+clamp(focusY+(camera.y||0),-extraY/2,extraY/2),w,h,cols,rows};
}
// 작은 터치 화면은 더 넓어진 무대의 그리기 비용을 줄인다. 큰 화면은 기존 픽셀 예산을 따른다.
export const canvasDpr=(w,h,device,mobile=false)=>Math.min(device||1,mobile?1.75:Math.max(2,Math.min(3,Math.sqrt(4e6/Math.max(1,w*h)))));
export const cellToPx = (v, x, y) => ({ x: v.ox + x * (v.pitch||v.tile), y: v.oy + y * v.tile });
export const pxToCell = (v, px, py) => ({ x: Math.floor((px - v.ox) / (v.pitch||v.tile)), y: Math.floor((py - v.oy) / v.tile) });

const isFloorDef = def => def.cells.every(c => c.kind === 'floor');

function cellsBox(cells) {
  const xs = cells.map(c => c[0]), ys = cells.map(c => c[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 };
}

// 이름은 발·머리·양옆 순으로 가까운 빈자리에 놓는다. 다른 인물 위까지 밀어내지 않는다.
export function placeCafeTag(tag,w,h,avoid,bounds){
  const {x,y,up}=tag,dx=w/2+tag.bodyW/2+3;
  const candidates=[[x,y],[x,up],[x+dx,y-h],[x-dx,y-h],[x+dx,up+h],[x-dx,up+h]];
  for(const [cx,cy] of candidates){
    if(cx-w/2<0||cx+w/2>bounds.w||cy<0||cy+h>bounds.h)continue;
    if(!avoid.some(r=>Math.abs(r.x-cx)<(r.w+w)/2+1&&cy<r.y+r.h+1&&cy+h+1>r.y))return {x:cx,y:cy,w,h};
  }
  return null;
}
function drawNameTags(ctx,tags,size,avoid,bounds) {
  const fs=Math.max(12,Math.min(14,Math.round(size*.2))),h=fs+8;
  for(const tag of tags){
    ctx.font=readingFont(fs,650);
    const rect=placeCafeTag(tag,ctx.measureText(tag.text).width+16,h,avoid,bounds);
    if(rect){nameTag(ctx,tag.text,rect.x,rect.y,size,tag.color);avoid.push(rect);}
  }
}

function label(ctx, text, x, y, size, color = '#3b2f2f', align = 'center') {
  ctx.font = labelFont(Math.max(10,Math.round(size)),text);
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function outfitLook(state, who) {
  if(who==='neo'&&catCafeActive(state))return {};
  const eq = state.outfits?.equipped?.[who];
  const core=['neo','solv','bambi','lune','raven'].includes(who),autoOutfit=who==='neo'?'host_first':`${who}_formal`;
  const manual=state.outfits?.manual?.[who]||!!(eq?.outfit&&eq.outfit!==autoOutfit);
  if(core&&!manual){
    if(who==='neo')return {}; // 같은 흰 셔츠 원화로 대기·운반·전달·귀환을 잇는다.
    const outfit=who+'_garden';
    return {outfitId:outfit,body:OUTFITS[outfit]?.color};
  }
  if (!eq) return {};
  return {
    outfitId: eq.outfit,
    body: eq.outfit ? OUTFITS[eq.outfit]?.color : undefined,
    accents: [eq.acc1, eq.acc2].filter(Boolean).map(id => OUTFITS[id]?.color).filter(Boolean),
  };
}

// opts: { selectedUid, problemUids:Set, t }
export function drawCafe(ctx, state, v, opts = {}) {
  const layout=cafeLayout(state,true),{spots:SPOTS,fixtures:FIXTURES,reserved:RESERVED}=layout;
  const T=v.tile,X=v.pitch||T,offset=(X-T)/2,t=opts.t||0;
  const P = (x, y) => cellToPx(v, x, y);
  if(opts.courtyard)ctx.clearRect(0,0,v.w,v.h);
  else{ctx.fillStyle = '#eadbc8'; ctx.fillRect(0, 0, v.w, v.h);}

  const luxurious=atmosphere(state)>=20;
  const wide=!opts.courtyard&&v.pitch&&sunlitHall(); // 그림 로드 중에는 기존 실내를 유지한다.
  const salon=wide||opts.courtyard&&exteriorOf(state).theme==='original'&&imageFor('expedition/salon');
  const backdrop=salon||imageFor((REMODELS[exteriorOf(state).theme]||REMODELS.original).interior);
  if(salon)sunRoom(ctx,v,salon,wide?196:176);
  else if(backdrop&&v.cols===12&&v.rows===16)ctx.drawImage(backdrop,v.ox-T*1.1,v.oy-T*3,T*14.2,T*19);
  if(!salon&&!(backdrop && v.cols===12 && v.rows===16 && !state.interior.draft))drawCafeFloor(ctx,v);
  // 증축 경계와 안내판은 가구 편집 중에만 표시한다.
  const open = state.interior.areas || [];
  for (const a of (state.interior.draft && opts.showAreas ? AREAS : [])) {
    if (open.includes(a.id) || a.rect[0]>=v.cols || a.rect[1]>=v.rows) continue;
    const [x0,y0,x1,y1]=a.rect, p=P(x0,y0), aw=(x1-x0+1)*X, ah=(y1-y0+1)*T, focus=opts.focusArea===a.id;
    // 꾸미기 '공간 확장'에서 고른 구역은 장미빛으로 넓어질 면적을 보여 준다.
    ctx.save();ctx.fillStyle=focus?'#e88aa83a':'#63536416';ctx.fillRect(p.x,p.y,aw,ah);
    ctx.strokeStyle=focus?'#c4567c':'#8e775b99';ctx.lineWidth=focus?2.5:1;ctx.setLineDash(focus?[8,5]:[3,5]);ctx.strokeRect(p.x+2,p.y+2,aw-4,ah-4);ctx.setLineDash([]);
    const w=Math.max(56,Math.min(aw-8,112)),cx=p.x+aw/2,cy=a.id==='salon'&&layout.id!=='legacy'?p.y+T*.5:p.y+ah/2,fs=Math.max(11,Math.min(13,T*.4));
    ctx.fillStyle='#fff9eff2';ctx.strokeStyle='#b8a385';roundRect(ctx,cx-w/2,cy-25,w,50,5);ctx.fill();ctx.stroke();
    ctx.font=readingFont(fs,650);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#584052';ctx.fillText(a.name,cx,cy-9,w-8);
    ctx.font=readingFont(11,600);ctx.fillStyle='#78634e';ctx.fillText('꾸미기 · 증축',cx,cy+10,w-8);ctx.restore();
  }
  // 입구 매트
  const ent = P(SPOTS.entrance.x, SPOTS.entrance.y);
  ctx.fillStyle = '#c9a27c'; ctx.fillRect(ent.x + offset + T * 0.1, ent.y + T * 0.55, T * 0.8, T * 0.4);
  label(ctx, '입구', ent.x + X / 2, ent.y + T * 0.75, T * 0.26, '#fff');

  const editing = !!state.interior.draft;
  const list = (editing ? state.interior.draft.furniture : state.interior.furniture).filter(f => f.x != null);

  if (editing) {
    ctx.fillStyle = 'rgba(200,80,80,0.10)';
    for (const [x, y] of RESERVED) { const p = P(x, y); ctx.fillRect(p.x, p.y, X, T); }
    for(const [i,spot]of (layout.queue||[]).entries()){const p=P(spot.x+.5,spot.y+.5);ctx.fillStyle='#6c998955';ctx.beginPath();ctx.arc(p.x,p.y,T*.24,0,Math.PI*2);ctx.fill();ctx.fillStyle='#365b4c';ctx.font=numberFont(Math.max(9,T*.32));ctx.textAlign='center';ctx.fillText(String(i+1),p.x,p.y+T*.1);}
    ctx.strokeStyle = opts.courtyard?(opts.selectedUid?'#fff5d999':'#fff4d647'):'rgba(120,90,60,0.25)'; ctx.lineWidth = 1;
    for (let x = 0; x <= v.cols; x++) { const p = P(x, 0); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y + T * v.rows); ctx.stroke(); }
    for (let y = 0; y <= v.rows; y++) { const p = P(0, y); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + X * v.cols, p.y); ctx.stroke(); }
  }

  // 바닥 장식(러그 등)
  for (const f of list) {
    const def = FURNITURE[f.defId];
    if (!isFloorDef(def)) continue;
    if (drawWhole(ctx, f, P, T, X)) continue;
    for (const c of furnitureCells(f)) {
      const p = P(c.x, c.y);
      ctx.fillStyle = def.color; ctx.globalAlpha = 0.55; ctx.fillRect(p.x + 1, p.y + 1, T - 2, T - 2); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(p.x + T / 2, p.y + T / 2, T * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 넓은 매장의 정면 계산대. 서비스 칸과 손님 대기열은 레이아웃 원본을 따른다.
  const frontDesk=salon&&layout.id==='entrance-left'&&v.w>=830&&!state.interior.draft;
  const desk=frontDesk?{key:'counter',x:counterFoot(layout,'yeoniHome').x+.18-(offset+1.7*T)/X,
    y:12.45,w:3.4,h:2.42,frontY:12.45,depth:14.48}:layout.counterArt;
  // 고정 설비
  if(salon)counterRun(ctx,v,layout.counterArt?9:12);
  for (const fx of FIXTURES) {
    if (fx.wall) continue;
    const b = cellsBox(fx.cells), p = P(b.x, b.y);
    if(fx.id==='counter'&&desk){const a=desk;drawObjectImage(ctx,'objects',a.key||(!luxurious?'basic_counter':'counter'),P(a.x,a.y).x+offset,P(a.x,a.y).y,T*a.w,T*a.h);continue;}
    if (!drawObjectImage(ctx, 'objects', !luxurious && ASSETS.objects[`basic_${fx.id}`] ? `basic_${fx.id}` : fx.id, p.x+b.w*offset-T*.25, p.y, b.w*T+T*.5, T*1.9)) {
      ctx.fillStyle = fx.color;
      roundRect(ctx, p.x + 2, p.y + 2, b.w * T - 4, b.h * T - 4, T * 0.15); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(p.x + 4, p.y + 4, b.w * T - 8, T * 0.18);
    }

  }

  // 가구(테이블·의자·막는 장식)
  const pieces=[], stageRain=[];
  const centered=(x,y)=>({...P(x,y),x:P(x,y).x+offset});
  const sizeFactor=Math.min(1.6,Math.sqrt(X/T));
  // 계산대 앞판은 직원의 다리 앞, 손님의 몸 뒤다. 상판 위 손과 얼굴은 가리지 않는다.
  const cashier=FIXTURES.find(f=>f.id==='counter'),cb=cellsBox(cashier.cells),cp=P(cb.x,cb.y);
  pieces.push({depth:desk?.depth??SPOTS.yeoniHome.y+1,paint:()=>{ctx.save();ctx.beginPath();if(desk){const a=desk,p=P(a.x,a.y);ctx.rect(p.x+offset,P(0,a.frontY).y,T*a.w,T*(a.y+a.h-a.frontY));ctx.clip();drawObjectImage(ctx,'objects',a.key||(!luxurious?'basic_counter':'counter'),p.x+offset,p.y,T*a.w,T*a.h);}else{ctx.rect(cp.x+cb.w*offset-T*.25,cp.y+T*1.05,cb.w*T+T*.5,T*.85);ctx.clip();drawObjectImage(ctx,'objects',!luxurious?'basic_counter':'counter',cp.x+cb.w*offset-T*.25,cp.y,cb.w*T+T*.5,T*1.9);}ctx.restore();}});
  const tablesByUid = new Map((state.tables || []).map(tb => [tb.uid, tb])),tableSurfaces=new Map();
  const tight=tightSeating(editing?state.interior.draft.furniture:state.interior.furniture,editing);
  const narrowGuests=new Set((state.tables||[]).filter(tb=>tb.customerId&&tight.chairs.has(tb.chairUid)).map(tb=>tb.customerId));
  const occupiedChairs=new Set((state.tables||[]).filter(tb=>guestOnChair(tb,state.customers?.[tb.customerId])).map(tb=>tb.chairUid));
  for(const f of list){
    const def=FURNITURE[f.defId];if(isFloorDef(def))continue;
    if(salon&&!isFloorDef(def))floorShadow(ctx,P(f.x+.5,f.y+.94),T*sizeFactor*(def.table ? .94:.58));
    if(def.chair){
      const k=T*(wide?Math.min(1.32,sizeFactor):sizeFactor),p=P(f.x+.5,f.y+1);
      p.x-=k/2;p.y-=k;
      pieces.push({depth:f.y+.65,paint:()=>drawChair(ctx,p,k,f.rot,luxurious)});
      if(occupiedChairs.has(f.uid))pieces.push({depth:f.y+.94,paint:()=>drawChairBack(ctx,p,k,f.rot)});
      continue;
    }
    if(!def.table){const cells=furnitureCells(f);pieces.push({depth:Math.max(...cells.map(c=>c.y))+1,paint:()=>{if(!drawWhole(ctx,f,P,T,X))for(const c of cells)drawDecor(ctx,f.defId,def,P(c.x,c.y),T);}});continue;}
    const footprint=furnitureCells(f);if(def.table&&footprint.filter(c=>c.kind==='table').length>1){const box=cellsBox(footprint.map(c=>[c.x,c.y])),p=P(box.x,box.y),k=(Math.max(box.w,box.h)+.9)/1.9,origin={x:p.x+(box.w*X-k*T)/2,y:p.y+(box.h-k)*T/2};tableSurfaces.set(f.uid,{origin,size:T*k});pieces.push({depth:box.y+box.h+.1,paint:()=>drawTable(ctx,state,origin,T*k,f,tablesByUid.get(f.uid),t,luxurious,stageRain,v)});continue;}
    for(const c of footprint){const p=centered(c.x,c.y);
      if(c.kind==='table'){
        // 인접 상판은 원본 비율을 유지한 채 자기 칸 중심에 맞춘다. 번호와 접시도 같은 좌표계를 쓴다.
        const size=tight.tables.has(f.uid)?T*.55:salon?T*Math.min(1.75,1.12*Math.sqrt(X/T)):T;
        const origin=size===T?p:{x:p.x+(T-size)/2,y:p.y+(T-size)/2};
        tableSurfaces.set(f.uid,{origin,size});
        pieces.push({depth:c.y+1.1,paint:()=>drawTable(ctx,state,origin,size,f,tablesByUid.get(f.uid),t,luxurious,stageRain,v)});
      }
      else if(c.kind==='chair')pieces.push({depth:c.y+.65,paint:()=>drawObjectImage(ctx,'objects',luxurious?'chair':'basic_chair',p.x-T*.18,p.y-T*.58,T*1.36,T*1.36)});
    }
  }



  // 캐릭터: y 순으로 정렬해 앞뒤를 맞춘다
  const actors = [];
  if (state.mode === 'shift') {
    for (const c of Object.values(state.customers)) {
      if(c.enterWaiting)continue;
      const pose=customerPose(state,c,opts.reducedMotion);
      actors.push({key:pose.key,x:c.x,y:c.y,look:customerLook(c),seated:pose.seated,seatBlend:pose.seatBlend,narrowSeat:narrowGuests.has(c.id),cashierFront:layout.id==='legacy'&&c.state==='checkout'&&c.x>SPOTS.yeoniHome.x&&c.y<SPOTS.checkout.y+1.2,o:{state:pose.state,facing:pose.facing,walkDistance:c.walkDistance,animationFrame:pose.animationFrame,flipX:pose.flipX,name:null}});
    }
    for (const s of Object.values(state.staff)) {
      if(onStage(state,s.id))continue; // 공연자는 아래 무대 줄에 한 번만 그린다
      const map = { walk: 'walk', serve: 'serve', clean: 'clean', host: 'host', react: 'react' };
      let st = map[s.action] || 'idle';
      if (s.action === 'cook') st = 'cook'; // 루나 언니가 굽는 중
      actors.push({ worker:s.id,key: s.id==='neo'&&catCafeActive(state)?'neo_cat_cafe':ASSETS.actors[s.id] ? s.id : 'customer', x: s.x, y: s.y, o: { state: st, walkDistance:s.walkDistance, servicePose:s.servicePose?{...s.servicePose,progress:Math.max(0,Math.min(1,(state.shift.elapsedMs-s.servicePose.at)/(s.servicePose.until-s.servicePose.at)))}:null, cooking:staffCookingPose(state,s,opts.reducedMotion), closing:s.id==='neo'&&catCafeActive(state)?null:closingChore(s.id,s,state.shift.elapsedMs,shiftDuration(state),TEMP.CLOSING_MS,opts.reducedMotion), gesture:s.id==='yeoni'&&state.cafeGesture&&state.shift.elapsedMs-state.cafeGesture.at<1040?{...state.cafeGesture,age:state.shift.elapsedMs-state.cafeGesture.at}:null, cleaning:s.action==='clean', facing: yeoniIdleFacing(state,s,layout), name: staffName(state, s.id), carry: s.carry ? { color: MENUS[s.carry.menuId].color,menuId:s.carry.menuId } : null, carryMore: (s.carryMore||[]).map(it=>it.menuId), ...outfitLook(state, s.id) } });
    }
    // 공연자는 외부 테라스 전용 화면에만 그린다. 카페 가구 뒤에 다시 배치하지 않는다.
  } else if (state.mode === 'prep' || state.mode === 'settlement') {
    const personalJob=state.foodGifts?.job?.maker==='yeoni'?state.foodGifts.job:null,spot=prepSpots(state,editing);
    actors.push({ key: 'yeoni', x: spot.yeoni.x, y: spot.yeoni.y, o: { cooking:personalJob?cookingPose(personalJob,MENUS[personalJob.menuId].station,opts.reducedMotion):null,state:personalJob?'cook':'idle', facing: personalJob?layout.yeoniFacing:'down', name: '연이', ...outfitLook(state, 'yeoni') } });
    for (const id of STAFF_CREW) {
      actors.push({ key: id, x: spot[id].x, y: spot[id].y, o: { state: id==='luna_sis'&&state.foodGifts?.job?.maker==='luna_sis'?'cook':'idle',cooking:id==='luna_sis'&&state.foodGifts?.job?.maker==='luna_sis'?cookingPose(state.foodGifts?.job,MENUS[state.foodGifts?.job?.menuId]?.station,opts.reducedMotion):null, facing: id==='luna_sis'&&state.foodGifts?.job?.maker==='luna_sis'?'up':'down', name: PEOPLE[id].name, ...outfitLook(state, id) } });
    }
    if (spot.neo) actors.push({ key: catCafeActive(state)?'neo_cat_cafe':'neo', x: spot.neo.x, y: spot.neo.y, o: { state: 'idle', facing: 'down', name: personName(state,'neo'), ...outfitLook(state, 'neo') } });
    assignedHosts(state).filter(id=>id!=='neo'&&!STAFF_CREW.includes(id)).forEach(id=>actors.push({key:id,x:spot[id].x,y:spot[id].y,o:{state:'idle',facing:'down',name:personName(state,id),...outfitLook(state,id)}}));
  }
  actors.sort((a, b) => a.y - b.y);
  const tags = [];
  const bodies=[];
  const serviceDishes=[];
  const still=opts.reducedMotion||editing||state.paused||state.mode==='settlement';
  for(const a of actors){
    const p=P(a.x,a.y),{size,foot,body}=cafeActorFrame(v,p,a);
    if(a.o.servicePose?.kind==='serve'){
      a.o.placeFood=(...dish)=>serviceDishes.push(dish);
      const table=state.tables.find(tb=>tb.no===a.o.servicePose.tableNo),visit=table?.customerId?state.visits[state.customers[table.customerId]?.visitId]:null;
      const surface=tableSurfaces.get(table?.uid);
      if(surface){const served=(visit?.orderIds||[]).map(id=>state.orders[id]).filter(o=>o?.status==='served').slice(-2),i=Math.max(0,served.map(o=>o.menuId).lastIndexOf(a.o.servicePose.menuId)),{origin,size}=surface;a.o.servicePose={...a.o.servicePose,target:dishSpot(origin,size,i)};}
    }
    const worker=a.worker||(state.mode==='prep'?(a.key==='neo_cat_cafe'?'neo':a.key):null);
    const age=worker&&opts.response?.id===worker?performance.now()-opts.response.at:Infinity;
    const bounce=!still&&age<320?Math.sin(Math.PI*age/320)*T*.14:0;
    if(worker&&opts.actorHits)opts.actorHits.push({id:worker,x:p.x,y:foot-size*.44,width:size*.61,height:size*.84});
    pieces.push({depth:a.cashierFront?SPOTS.yeoniHome.y+1.1:a.y+(a.seated?.28:.32),paint:()=>{
      if(a.key==='yeoni'&&counter(ctx,atlas('hostess'),a.o,t,age,p.x,foot-bounce,size,still))return;
      drawActor(ctx,a.key,{...a.o,name:null,x:p.x,y:foot-bounce,size,idleMotion:!a.seated&&!still,reducedMotion:opts.reducedMotion,t:still?0:t});
    }});
    bodies.push(body);
    if(a.o.name)tags.push({text:a.o.name,x:p.x,y:frontDesk&&worker==='yeoni'&&a.y>12?P(0,desk.y+desk.h).y+1:foot+4,up:body.y-26,bodyW:body.w,color:a.o.tagColor});
  }
  pieces.sort((a,b)=>a.depth-b.depth);for(const piece of pieces)piece.paint();
  // 접시는 테이블 상판 위로 이동한다. 직원의 발 깊이로 정렬하면 상판에 가려진다.
  for(const dish of serviceDishes)drawFood(ctx,...dish);
  for (const drop of stageRain) drawStageRain(ctx, drop.p, drop.tile, drop.age, drop.tableNo); // 손님 위, 주문 말풍선 아래
  if(state.mode==='shift')drawStations(ctx,state,v);
  // 피할 자리: 화면이 실제 말풍선·확대 버튼 크기를 넘겨 주면(opts.tagAvoid) 그것을, 없으면 tableBadgesHtml 기준점과 최소 폭 44px로 어림한다
  const badges = opts.tagAvoid || (state.mode === 'shift' ? state.tables.filter(t => t.customerId || t.state === 'dirty' || t.state === 'cleaning').map(t => { const b = P(t.table.x + .5, t.table.y + .15); return { x: b.x, y: b.y - 44 - T * .35, w: 44, h: 46 }; }) : []);
  const occupied=[...badges,...bodies];
  if (!editing) drawNameTags(ctx,tags,T*1.8,occupied,v);

  // 편집 표시: 선택 가구와 문제 가구
  if (editing) {
    for (const f of list) {
      const bad = opts.problemUids?.has(f.uid);
      const sel = opts.selectedUid === f.uid;
      if (!bad && !sel) continue;
      ctx.lineWidth = sel ? 3 : 2;
      ctx.strokeStyle = bad ? '#b13f39' : '#4b704b';
      ctx.setLineDash(bad && !sel ? [5, 4] : []);
      for (const c of furnitureCells(f)) { const p = P(c.x, c.y);ctx.fillStyle=bad?'rgba(177,63,57,.28)':'rgba(75,112,75,.22)';ctx.fillRect(p.x,p.y,X,T); ctx.strokeRect(p.x + 2, p.y + 2, X - 4, T - 4);
       if(sel&&opts.courtyard){
        ctx.save();ctx.strokeStyle=bad?'#c4344a':'#095b56';ctx.lineWidth=4;
        ctx.strokeRect(p.x+2,p.y+2,X-4,T-4);ctx.strokeStyle=bad?'#ffd9c3':'#a4ffe0';ctx.lineWidth=2;
        ctx.strokeRect(p.x+2,p.y+2,X-4,T-4);ctx.restore();
       } }
      ctx.setLineDash([]);
    }
  }
  return occupied; // 말풍선도 이번 프레임의 인물·이름표·주문 버튼을 피한다.
}

// 할 일 없이 선 연이는 정면(홀)을 본다. 계산 손님이 계산 자리에 섰거나 계산·인사 몸짓 중이면 상태 방향(계산대 쪽)을 쓴다. 그리는 방향만 바꾸고 상태는 그대로다.
export function yeoniIdleFacing(state,s,layout=cafeLayout(state)){
  if(s.id!=='yeoni'||s.path?.length||s.carry||!['idle','react'].includes(s.action||'idle'))return s.facing;
  const g=state.cafeGesture;
  if(g&&g.kind!=='welcome'&&state.shift.elapsedMs-g.at<1040)return s.facing;
  const at=layout.spots.checkout;
  return Object.values(state.customers||{}).some(c=>c.state==='checkout'&&Math.hypot(c.x-at.x-.5,c.y-at.y-.5)<.6)?s.facing:'down';
}

// 준비·정산 화면에서 서 있는 자리(칸 가운데). 준비 시간 잡담 말풍선(cafe-talk.js)도 이 자리를 기준점으로 쓴다
export function prepSpots(state,preview=false){
  const L=cafeLayout(state,preview),spots=L.spots,job=state.foodGifts?.job?.maker==='yeoni',out={yeoni:job?{x:spots.drinkFront.x+.5,y:spots.drinkFront.y+.5}:counterFoot(L,'yeoniHome')};
  for(const id of STAFF_CREW){const h=id==='luna'?SPOTS.lunaHome:SPOTS.sisHome;out[id]={x:h.x+.5,y:h.y+.5};}
  const hosts=assignedHosts(state);
  for(const [id,h] of Object.entries(hostHomes(hosts,spots))){
    if(id!=='neo'||state.people.neo?.activity==='idle')out[id]={x:h.x+.5,y:h.y+.5};
  }
  return out;
}

function staffName(state, id) {
  if (id === 'yeoni') return '연이';
  if(id==='neo')return personName(state,id);
  if (PEOPLE[id]) return PEOPLE[id].name;
  return id.startsWith('dev_') ? 'DEV' : personName(state,id);
}

// 시야를 가리는 앞좌석을 피해 상판 양쪽에 놓는다. 전달 동작과 식사 중 위치를 일치시킨다.
function dishSpot(p,T,i){
  return {x:p.x+T*(i?-.06:1.06),y:p.y+T*.46,size:T*.61};
}
function drawTable(ctx, state, p, T, f, tb, t, luxurious, stageRain, view) {
  const visit = tb?.customerId ? state.visits[state.customers[tb.customerId]?.visitId] : null;
  if (visit?.fevered && state.fever.activeUntil != null) {
    ctx.fillStyle = `rgba(255,200,60,${0.35 + Math.sin(t / 150) * 0.15})`;
    ctx.beginPath(); ctx.arc(p.x + T / 2, p.y + T / 2, T * 0.72, 0, Math.PI * 2); ctx.fill();
  }
  if (!drawObjectImage(ctx, 'objects', luxurious?'table':'basic_table', p.x-T*.45, p.y-T*.45, T*1.9, T*1.9)) {
    ctx.fillStyle = '#c79a6b';
    roundRect(ctx, p.x + T * 0.08, p.y + T * 0.12, T * 0.84, T * 0.76, T * 0.18); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(p.x + T * 0.14, p.y + T * 0.16, T * 0.72, T * 0.12);
  }
  const age = stageThrowAge(state.shift, visit);
  if (age != null && p.x + 2*T >= 0 && p.x - T <= view.w && p.y + T >= 0 && p.y - T <= view.h) {
    stageRain.push({p, tile:T, age, tableNo:tb.no});
  }
  if (tb?.state === 'dirty' || tb?.state === 'cleaning') {
    ctx.save();
    ctx.globalAlpha=tb.state==='cleaning'?Math.max(0,(tb.cleanEndAt-state.shift.elapsedMs)/(tb.cleanMs||PDF.CLEAN_MS)):1;
    ctx.fillStyle='#fff9ec';ctx.strokeStyle='#ad9275';ctx.lineWidth=1;
    ctx.beginPath();ctx.ellipse(p.x+T*.48,p.y+T*.5,T*.22,T*.11,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#b58c62';ctx.beginPath();ctx.ellipse(p.x+T*.68,p.y+T*.4,T*.08,T*.1,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#8a6142';for(let i=0;i<4;i++)ctx.fillRect(p.x+T*(.25+i*.13),p.y+T*(.62+(i%2)*.06),T*.04,T*.025);
    ctx.restore();
  }
  if (tb?.state === 'cleaning' && tb.cleanEndAt != null) {
    const k = 1 - Math.max(0, tb.cleanEndAt - state.shift.elapsedMs) / (tb.cleanMs || PDF.CLEAN_MS);
    ctx.strokeStyle = '#fff9ef'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x + T / 2, p.y + T / 2, T * 0.42, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8fae86'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(p.x + T / 2, p.y + T / 2, T * 0.42, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, k)); ctx.stroke(); ctx.lineCap = 'butt';
  }
  // 서빙된 음식 접시
  if (visit) {
    // 직원이 접시를 내려놓는 중이면 그 메뉴는 손에 있다. 동작 끝(¾)부터 테이블에 놓는다
    const pose = Object.values(state.staff || {}).map(s => s.servicePose).find(sp => sp?.kind === 'serve' && sp.tableNo === f.tableNo && state.shift.elapsedMs < sp.at + (sp.until - sp.at) * .75);
    let served = visit.orderIds.map(id => state.orders[id]).filter(o => o && o.status === 'served');
    const held = pose ? served.map(o => o.menuId).lastIndexOf(pose.menuId) : -1;
    if (held >= 0) served = served.filter((_, i) => i !== held);
    served = served.slice(-2);
    served.forEach((o, i) => {
      const {x,y,size}=dishSpot(p,T,i);
      ctx.fillStyle='#fffaf2';ctx.beginPath();ctx.ellipse(x,y-T*.06,T*.26,T*.1,0,0,Math.PI*2);ctx.fill();
      drawFood(ctx,o.menuId,x,y,size);
    });
  }
  // 테이블 번호(색만이 아니라 숫자로)
  const front=tb?.facing==='up'&&tb.customerId,numberX=p.x+T*(front ? -.11 : .2),numberY=p.y+T*(front ? .08 : .22);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(numberX, numberY, T * 0.16, 0, Math.PI * 2); ctx.fill();
  label(ctx, String(f.tableNo), numberX, numberY+T*.01, T * 0.24, '#5a3b22');
}

// 공연자는 외부 전용 무대에서 그린다.
const onStage=(state,id)=>state.stage?.activeUntil!=null&&state.people[id]?.activity==='performing';

// 여러 칸짜리 가구 그림을 한 장으로 그린다(러그·책장 등). 그림이 없으면 false.
// 무대 공연: 금화를 던진 테이블 위로 꽃잎 지폐와 금화가 흩날린다(캐릭터를 그린 뒤 한꺼번에, 효과 시트가 없으면 도트)
// 누적 응원금과 화면 효과의 수명을 분리한다. 마지막 박자는 종료 안내 중에도 한 번 흩날린다.
export function stageThrowAge(shift, visit) {
  if (!shift || !Number.isFinite(visit?.lastStageThrowAt)) return null;
  const age = shift.elapsedMs - visit.lastStageThrowAt;
  return age >= 0 && age < 1100 ? age : null;
}
function drawStageRain(ctx, p, T, t, seed) {
  const fx = imageFor('effects/stage_fx');
  if (fx) { // 줄 0 꽃잎 지폐 · 1 금화 · 2 벚꽃잎, 칸마다 4프레임
    ctx.save();
    for (let i = 0; i < 7; i++) {
      const ph = (t / 1100 + i / 7 + seed * 0.17) % 1, size = T * (i % 3 === 2 ? 0.42 : 0.56);
      const x = p.x + T * (-0.3 + ((i * 37 + seed * 23) % 160) / 100) + Math.sin(t / 280 + i * 1.7) * T * 0.1;
      const y = p.y - T * 0.7 + ph * T * 1.4;
      ctx.globalAlpha = 1 - ph * 0.7;
      ctx.drawImage(fx, (Math.floor(t / 140 + i) % 4) * 128, (i % 3) * 128, 128, 128, x - size / 2, y - size / 2, size, size);
    }
    ctx.restore();
    return;
  }
  const u = Math.max(2, Math.round(T / 18));
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const ph = (t / 1100 + i / 7 + seed * 0.17) % 1;
    const x = Math.round(p.x + T * (-0.3 + ((i * 37 + seed * 23) % 160) / 100) + Math.sin(t / 280 + i * 1.7) * u * 2);
    const y = Math.round(p.y - T * 0.7 + ph * T * 1.4);
    ctx.globalAlpha = 1 - ph * 0.7;
    if (i % 2) { // 금화: 테두리 + 하이라이트 한 칸
      ctx.fillStyle = '#8a5a14'; ctx.fillRect(x - u, y - u, u * 3, u * 3);
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(x, y - u, u, u * 3); ctx.fillRect(x - u, y, u * 3, u);
      ctx.fillStyle = '#fff3c4'; ctx.fillRect(x, y, u, u);
    } else { // 꽃잎 지폐: 분홍 지폐 + 가운데 흰 점
      ctx.fillStyle = '#b5476b'; ctx.fillRect(x - u * 2, y - u, u * 4, u * 2);
      ctx.fillStyle = '#f7b8c8'; ctx.fillRect(x - u * 2 + 1, y - u + 1, u * 4 - 2, u * 2 - 2);
      ctx.fillStyle = '#fffdf8'; ctx.fillRect(x - Math.floor(u / 2), y - Math.floor(u / 2), u, u);
    }
  }
  ctx.restore();
}

function drawWhole(ctx, f, P, T, X=T) {
  const cells = furnitureCells(f).map(c => [c.x, c.y]);
  const b = cellsBox(cells), p = P(b.x, b.y);
  // 바닥 점유 칸과 입면 높이를 분리한다. 발은 점유 영역 아래쪽에 고정한다.
  const def=FURNITURE[f.defId],art=def.renderSize||{},w=Math.max(b.w,art.w||0),h=Math.max(b.h,art.h||0);
  const unit=T*Math.min(1.48,Math.sqrt(X/T));
  return drawObjectImage(ctx, 'objects', f.defId, p.x+(b.w*X-w*unit)/2, p.y+b.h*T-h*unit, w*unit, h*unit);
}

function drawDecor(ctx, defId, def, p, T) {
  if (defId === 'plant') {
    ctx.fillStyle = '#b5784f'; roundRect(ctx, p.x + T * 0.3, p.y + T * 0.55, T * 0.4, T * 0.35, 4); ctx.fill();
    ctx.fillStyle = def.color;
    for (const [dx, dy, r] of [[0.5, 0.35, 0.22], [0.32, 0.45, 0.16], [0.68, 0.45, 0.16]]) { ctx.beginPath(); ctx.arc(p.x + T * dx, p.y + T * dy, T * r, 0, Math.PI * 2); ctx.fill(); }
  } else if (defId === 'lamp') {
    ctx.fillStyle = '#7a6a5a'; ctx.fillRect(p.x + T * 0.46, p.y + T * 0.35, T * 0.08, T * 0.5);
    ctx.fillStyle = def.color; ctx.beginPath(); ctx.arc(p.x + T / 2, p.y + T * 0.32, T * 0.2, 0, Math.PI * 2); ctx.fill();
    label(ctx, '★', p.x + T / 2, p.y + T * 0.33, T * 0.24, '#fff');
  } else {
    ctx.fillStyle = def.color; roundRect(ctx, p.x + 2, p.y + T * 0.1, T - 4, T * 0.8, 4); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    for (let i = 0; i < 3; i++) ctx.fillRect(p.x + 4, p.y + T * (0.22 + i * 0.22), T - 8, T * 0.05);
  }
}

function drawStations(ctx, state, v) {
  const T = v.tile;
  const fixtures = Object.fromEntries(FIXTURES.map(f => [f.id, f]));
  for (const sid of ['drink', 'oven']) {
    const st = state.stations[sid];
    const b = cellsBox(fixtures[sid].cells), p = cellToPx(v, b.x, b.y);
    const w = b.w * T;p.x+=b.w*((v.pitch||T)-T)/2;
    const allSlots=activeSlotNames(st).map(k=>[k,heldKey(k)]).filter(([job,held])=>st[job]||st[held]),slots=allSlots.slice(0,2);

    slots.forEach(([slot,held],i)=>{
      const job=st[slot],item=st[held],menu=job?.menuId||item?.menuId;
      const cx=p.x+w*(slots.length===1?.5:.25+i*.5),cy=p.y+T*.22,r=T*(slots.length===1?.42:.32);
      ctx.fillStyle='#fff8eb';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=item?'#ad5265':'#58734e';ctx.lineWidth=Math.max(2,T*.07);
      ctx.beginPath();ctx.arc(cx,cy,r,-Math.PI/2,-Math.PI/2+Math.PI*2*(job?Math.min(1,job.progressMs/job.durationMs):1));ctx.stroke();
      drawFood(ctx,menu,cx,cy+T*.15,T*.48);

    });

  }
  // 서빙대 위 완성 음식(트레이 3칸)
  const pb = cellsBox(fixtures.pass.cells), pp = cellToPx(v, pb.x, pb.y);
  state.tray.slice(0,3).forEach((it, i) => {
    const cx = pp.x + T * (0.4 + i * 0.6), cy = pp.y + T * 0.72;
    ctx.fillStyle = it ? '#fffaf2' : 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, T * 0.18, 0, Math.PI * 2); ctx.fill();
    if (it) drawFood(ctx, it.menuId, cx, cy + T * 0.08, T * 0.5);
  });
}

function drawChair(ctx,p,T,rot,lux){
 const direction=['up','right','down','left'][rot&3],key='chair_'+direction;
 if(drawObjectImage(ctx,'objects',key,p.x-T*.18,p.y-T*.3,T*1.36,T*1.36))return;
 if(direction==='down'&&drawObjectImage(ctx,'objects',lux?'chair':'basic_chair',p.x-T*.18,p.y-T*.3,T*1.36,T*1.36))return;
 // 방향별 원본이 없는 동안 논리 방향을 보여 주는 임시 의자. 정면 그림을 돌리지 않는다.
 ctx.save();ctx.fillStyle='#c49b73';ctx.strokeStyle='#77543c';ctx.lineWidth=Math.max(1,T*.05);ctx.fillRect(p.x+T*.23,p.y+T*.3,T*.54,T*.48);ctx.strokeRect(p.x+T*.23,p.y+T*.3,T*.54,T*.48);
 const back=[[.18,.72,.64,.16],[.12,.22,.16,.66],[.18,.12,.64,.16],[.72,.22,.16,.66]][rot&3];ctx.fillStyle='#956c48';ctx.fillRect(p.x+T*back[0],p.y+T*back[1],T*back[2],T*back[3]);ctx.restore();
}

// 등받이 앞부분만 마지막에 겹친다. 의자 전체로 손님을 가리지 않는다.
function drawChairBack(ctx,p,T,rot){
 const direction=['up','right','down','left'][rot&3],img=imageFor('objects/chair_'+direction);if(!img||direction==='down')return;
 if(direction==='up'){
  // 원본 윗부분의 둥근 쿠션 전체를 허리 높이에 놓는다. 아랫단만 자르면 몸을 가로지르는 띠가 된다.
  ctx.drawImage(img,img.width*.15,0,img.width*.70,img.height*.412,p.x+T*.15,p.y+T*.37,T*.70,T*.412);
  return;
 }
 const box=direction==='left'?[.60,.13,.27,.43]:[.13,.13,.27,.43];
 const [x,y,w,h]=box;ctx.drawImage(img,x*img.width,y*img.height,w*img.width,h*img.height,p.x-T*.18+x*T*1.36,p.y-T*.3+y*T*1.36,w*T*1.36,h*T*1.36);
}
