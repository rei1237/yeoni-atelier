import {readingFont} from './canvas-font.js';
import {compass,defenseForm,defenseGesture,enemySheet} from './stride-art.js';
import {atlas,prop,perform,shadowActor,zombie} from './lantern-art.js';
import {threat} from '../data/tactics.js';
import {MAPS,PIECES,DIRECTIONS,terrain} from '../data/tactics.js';
import {chargeArea,covers} from '../game/tactics.js';
import {drawActor} from './sprite-renderer.js';
import {paintGauge} from './life-gauge.js';
import {imageFor} from './assets.js';

const SIZE=80, origin={x:22,y:35}, width=604,height=542;
const pos=p=>({x:origin.x+(p.x+.5)*SIZE,y:origin.y+(p.y+.5)*SIZE});
const facingByDir={north:'up',east:'right',south:'down',west:'left'};
// 고지의 정면뿐 아니라 양옆도 사거리다. 발사 후 탄이 사라진 순간에는 같은 칸에서 시작한 피격 효과를 본다.
export function attackFacing(b,u){
 const target=b.shots.find(s=>s.source===u.uid&&s.start===u.attackAt)?.to||
  b.effects.findLast(f=>f.turn>=u.attackAt&&f.from?.x===u.x&&f.from.y===u.y&&['moon','bolt','feather','slash'].includes(f.kind))?.at;
 if(!target||target.x===u.x)return facingByDir[u.dir];
 return target.x<u.x?'left':'right';
}
const styles={cafe:['#f2dcac','#9d785a','#d3b68d'],forest:['#e2d6ad','#695f51','#bcab88'],garden:['#85a6ae','#1a3641','#d1b272']};
const color={beat:'#ffe48c',feather:'#bc83ff',moon:'#e7ceff',heal:'#a5ffd1',guard:'#9eccff',hit:'#ffa4a2',bolt:'#ffe2a0',acid:'#c4f774',bell:'#b4f4ed',shock:'#ffc87b',warn:'#ff7c6c',leak:'#ff796b',overflow:'#ffbc78',place:'#f8e8b6',slash:'#e4daf6'};
export function mountField(canvas,expedition=false){
  let g=canvas.getContext('2d'),moment=0,stamp='';
  const art=new Map(),groundLayer=document.createElement('canvas');
  // 배경, 길과 고지는 원화가 도착하거나 화면 크기가 변할 때만 다시 굽는다.
  function base(map){
    const stampNow=[map,map==='garden'&&img('art/salon/garden.png')?.width,canvas.width,atlas('tiles')?.width,imageFor('backgrounds/farm_ground')?.width,
      img('assets/illustrated/tactics/atelier-moonlit-field.svg')?.width].join();
    if(stamp!==stampNow){
      groundLayer.width=canvas.width;groundLayer.height=canvas.height;
      const screen=g;
      try{
        g=groundLayer.getContext('2d');g.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
        roads(map);
        for(let y=0;y<6;y++)for(let x=0;x<7;x++)cellType(map,x,y,false,false);
        stamp=stampNow;
      }finally{g=screen}
    }
    g.drawImage(groundLayer,0,0,width,height);
  }
  function img(path){
    if(!art.has(path)){const i=new Image();i.src=path;art.set(path,i);}
    const i=art.get(path);return i.complete&&i.naturalWidth?i:null;
  }
  function object(group,key,p,w,h=w){
    const i=imageFor(group+'/'+key);
    if(i)g.drawImage(i,p.x-w/2,p.y-h,w,h);
  }
  function shadow(p,w){g.beginPath();g.fillStyle='rgba(31,24,37,.34)';g.ellipse(p.x,p.y+1,w,w*.27,0,0,Math.PI*2);g.fill();}
  function cellType(map,x,y,selected,inRange){
    const kind=terrain(map,x,y),p=pos({x,y}),l=p.x-SIZE/2+3,top=p.y-SIZE/2+3;
    if(kind==='rock'&&!selected&&!inRange)return;
    const icon={high:8,entry:13,exit:12}[kind];
    if(icon!=null&&prop(g,icon,p.x,p.y-(kind==='exit'?6:0),kind==='exit'?99:77)){
      if(kind==='entry'||kind==='exit'){
        g.save();g.fillStyle=kind==='entry'?'#8d2940':'#145d60';g.beginPath();g.roundRect(p.x-24,p.y+20,48,19,7);g.fill();
        g.textAlign='center';g.fillStyle='white';g.font=readingFont(12);
        g.fillText(kind==='entry'?'진입':'카페',p.x,p.y+34);g.restore();
      }
    }else if(kind!=='road'){
      g.fillStyle=kind==='entry'?'#943d4b':'#9a764e';
      g.beginPath();g.roundRect(l,top,SIZE-6,SIZE-6,10);g.fill();
    }
  }
  function roads(map){
    const m=MAPS[map],shade=styles[map];
    const moonGarden=map==='garden'&&img('art/salon/garden.png');
    const ground=moonGarden||imageFor('backgrounds/farm_ground'),wood=img('assets/illustrated/tactics/atelier-moonlit-field.svg');
    g.fillStyle=m.color;g.fillRect(0,0,width,height);
    if(ground){
      g.save();
      if(map==='garden'&&!moonGarden)g.filter='saturate(.67) brightness(.6)';
      if(map==='forest')g.filter='saturate(.65) brightness(.76)';
      g.drawImage(ground,0,0,ground.width,ground.height,0,-15,width,height+30);g.restore();
    }
    if(map==='forest'&&wood){
      g.drawImage(wood,0,0,width,height);
    }
    const tint=g.createLinearGradient(0,0,width,height);
    tint.addColorStop(0,map==='garden'?'#19184f35':map==='forest'?'#15392950':'#e9b37716');
    tint.addColorStop(1,map==='garden'?'#071d3433':map==='forest'?'#3f302936':'#cd875028');
    g.fillStyle=tint;g.fillRect(0,0,width,height);
    g.lineJoin='round';g.lineCap='round';
    for(const [n,stroke] of [[60,'#3c322682'],[55,shade[1]],[48,shade[2]],[39,shade[0]]]){
      g.strokeStyle=stroke;g.lineWidth=n;g.setLineDash(n===2?[4,12]:[]);
      for(const route of m.routes){g.beginPath();route.forEach((v,i)=>{const p=pos(v);if(!i)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);});g.stroke();}
    }
    g.setLineDash([]);
    // 겹치는 두 경로의 합류부도 한 번만 포장한다.
    const paved=new Set();
    for(const route of m.routes)for(const [i,cell] of route.entries()){
      const a=pos(cell),end=pos(route[i+1]||cell);
      for(let j=0;j<4;j++){
        const x=a.x+(end.x-a.x)*j/4,y=a.y+(end.y-a.y)*j/4;
        if(paved.has(x+','+y))continue;
        paved.add(x+','+y);
        const vertical=end.y!==a.y;
        g.save();g.translate(x,y);if(vertical)g.rotate(Math.PI/2);
        const split=((x+y)%7)-3;
        for(const [top,h] of [[-20,20+split],[split,20-split]]){
          g.fillStyle=(x+y+top)%3?'#fff6d635':'#593c3016';
          g.strokeStyle='#8364354d';g.lineWidth=1;
          g.beginPath();g.roundRect(-9,top+1,18,h-2,4);g.fill();g.stroke();
        }
        g.restore();
      }
    }
    const door=pos(m.routes[0].at(-1)),building=imageFor('buildings/'+(map==='forest'?'cafe_original':map==='garden'?'cafe_salon':'cafe_blossom'));
    const glow=g.createRadialGradient(door.x,door.y-18,4,door.x,door.y-18,92);
    glow.addColorStop(0,map==='garden'?'#d6b9ecaa':'#ffe7aabd');glow.addColorStop(1,'#ffe1ae00');g.fillStyle=glow;g.fillRect(door.x-92,door.y-110,184,184);
    if(building&&!atlas('tiles')){
      const w=118,h=103;g.save();g.shadowColor='#372c39aa';g.shadowOffsetY=3;g.shadowBlur=6;
      g.drawImage(building,door.x-w/2,door.y+18-h,w,h);g.restore();
    }
    const decor=map==='cafe'?[[0,3,'garden_bench'],[5,1,'moon_lamp']]:map==='forest'?[[0,4,'bamboo'],[6,4,'bamboo']]:[[1,0,'moon_lamp'],[6,2,'moon_lamp']];
    for(const [x,y,key] of decor)if(terrain(map,x,y)==='rock')object('objects',key,pos({x,y}),58,63);

  }
  function actor(b,u){
    const p=pos(u);p.y+=21;
    shadow(p,22);
    const facing=facingByDir[u.dir];
    const flash=u.hitAt!=null&&b.turn-u.hitAt<2&&b.settings.flash&&b.settings.intensity;
    if(PIECES[u.id].actor){
      const age=moment-u.attackAt,magic=moment-u.castAt,hit=moment-u.hitAt;
      const clip=!b.settings.intensity?'idle':magic<6?'special':age<4?'attack':hit<3?'hit':'idle';
      const t=clip==='special'?magic/6:clip==='attack'?age/4:clip==='hit'?hit/3:(moment+u.uid*5)%26/26;
      const pose=clip==='attack'||clip==='special'&&age<6?attackFacing(b,u):facing;
      if(!perform(g,PIECES[u.id].actor,compass[pose],clip,t,p.x,p.y,84))
        drawActor(g,PIECES[u.id].actor,{x:p.x,y:p.y,size:75,state:'idle',facing:pose,t:moment*100,flash});
      const [dx,dy]=DIRECTIONS[u.dir];
      g.save();g.translate(p.x,p.y-24);g.rotate(Math.atan2(dy,dx));
      g.strokeStyle='#25414c';g.lineWidth=2;g.fillStyle='#fff3a1';g.beginPath();
      g.moveTo(44,0);g.lineTo(33,-7);g.lineTo(33,7);g.closePath();g.fill();g.stroke();g.restore();
    }else if(!prop(g,{barrier:9,bell:10,lantern:11}[u.id],p.x,p.y-23,66))object('objects',PIECES[u.id].object,p,59);
    paintGauge(g,u,p.x-21,p.y+4,42,8,moment*100,false,!b.settings.intensity);
    if(u.shield>0){g.strokeStyle='#aed3ff';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y-20,23,0,Math.PI*2);g.stroke();}
  }
  function enemy(b,e,index,count){
    const spec=threat(b.chapter,e.id);
    const p=pos(e),from=e.from?pos(e.from):p;
    const tween=e.from&&b.settings.intensity?Math.min(1,Math.max(0,(moment-e.moved)/Math.min(spec.move*.78,7))):1;
    p.x=from.x+(p.x-from.x)*tween+Math.max(-14,Math.min(14,(index-(count-1)/2)*14));p.y=from.y+(p.y-from.y)*tween+17;
    const size=spec.boss?94:e.elite?77:e.id==='runner'?58:68;
    shadow(p,size*.25);
    const strike=defenseGesture(e,moment),hit=moment-e.hitAt,stunned=e.stunUntil>b.turn;
    const clip=!b.settings.intensity?'idle':stunned?'guard':strike?'attack':hit<2?'hit':tween<1?'walk':'idle';
    const t=clip==='attack'?strike.t:clip==='hit'?hit/2:clip==='walk'?tween:moment%14/14;
    const dir=clip==='attack'?(e.attackDir<0?1:2):(clip==='walk'||clip==='idle')&&e.from&&e.from.x===e.x?(e.y>e.from.y?0:3):e.dir<0?1:2;
    const planted=clip==='idle'&&e.from&&b.settings.intensity;
    if(!perform(g,defenseForm(b.chapter,e.id,spec),dir,planted?'walk':clip,planted ? .43 : t,p.x,p.y,size)){
      if(spec.form)shadowActor(g,spec.form,e.dir,clip,t,p.x,p.y,size);
      else zombie(g,e.id,e.dir,clip,t,p.x,p.y,size,img('assets/illustrated/tactics/'+spec.sheet+'.webp'));
    }
    if(stunned){
      g.fillStyle='#ffe788';g.textAlign='center';g.font=readingFont(18);
      g.fillText('✦',p.x,p.y-size*.88);
    }
    if(e.hp<e.maxHp||e.elite||spec.boss)paintGauge(g,e,p.x-20,p.y+4,40,8,moment*100,true,!b.settings.intensity);
    if((e.index>1||e.windup>b.turn)&&(e.elite||e.windup>b.turn||spec.reach||e.id==='splitter')){
      const top=Math.max(3,p.y-size*.85-16);
      g.textAlign='center';g.font=readingFont(18);g.fillStyle=e.windup>b.turn?'#a1263c':'#302032';
      g.beginPath();g.roundRect(p.x-23,top,46,24,7);g.fill();g.strokeStyle='#f9d595';g.lineWidth=1;g.stroke();
      g.fillStyle='#fff4d1';g.fillText(e.windup>b.turn?'돌진':e.elite?'정예':spec.reach?'사격':'분열',p.x,top+18);g.textAlign='left';
    }
  }
  let readyFor='';
  return {
    draw(b,pick,partial=0){
      moment=b.turn+partial;
      if(!b)return;
      const stage=b.map+':'+b.level+b.chapter;
      if(stage!==readyFor){
        readyFor=stage;
        for(const id of new Set(b.schedule.map(s=>s.id))){
          const spec=threat(b.chapter,id);
          atlas('../stride/'+enemySheet(defenseForm(b.chapter,id,spec)));
        }
      }
      const dpr=Math.min(2,window.devicePixelRatio||1),real=Math.max(1,Math.round(canvas.clientWidth*dpr)),rh=Math.round(real*height/width);
      if(canvas.width!==real||canvas.height!==rh){canvas.width=real;canvas.height=rh;}
      g.setTransform(real/width,0,0,rh/height,0,0);g.save();
      if(b.settings.shake&&b.settings.intensity&&b.effects.some(f=>['leak','shock'].includes(f.kind)&&b.turn-f.turn<3))g.translate(Math.sin(b.turn*2)*2,0);
      base(b.map);
      if(pick)for(let y=0;y<6;y++)for(let x=0;x<7;x++){
        const chosen=x===pick.x&&y===pick.y;
        if(!chosen&&(!pick.range||pick.invalid||!covers(pick,{x,y},pick.range,pick.dir,pick.omni)))continue;
        const p=pos({x,y});
        g.fillStyle=chosen?(pick.invalid?'#a6213b99':'#ffc95f66'):'#138d894d';
        g.strokeStyle=chosen?'#ffefaa':'#dcfff3cc';g.lineWidth=chosen?3:1;
        g.beginPath();g.roundRect(p.x-37,p.y-37,74,74,10);g.fill();g.stroke();
      }
      const lane=b.schedule[b.nextSpawn||0]?.lane;
      for(const [i,path] of MAPS[b.map].routes.entries()){
        for(let k=1;k<path.length-1;k++){
          const a=pos(path[k]),z=pos(path[k+1]);
          g.save();g.translate(a.x,a.y);g.rotate(Math.atan2(z.y-a.y,z.x-a.x));
          const offset=b.settings.intensity?(moment*3)%24-12:0;g.translate(offset,0);
          g.strokeStyle=i===lane?'#a94934':'#81664699';g.lineWidth=3;g.beginPath();
          g.moveTo(-4,-7);g.lineTo(4,0);g.lineTo(-4,7);g.stroke();g.restore();
        }
      }
      for(const f of b.effects)if(f.kind==='defeated'&&b.settings.intensity){
        const p=pos(f.at),t=Math.min(1,(moment-f.turn)/6);
        g.save();g.globalAlpha=1-t*t;
        perform(g,PIECES[f.id].actor,compass[facingByDir[f.dir]],'fall',t,p.x,p.y+21,84);
        g.restore();
      }
      for(const f of b.effects)if(f.kind==='fall'&&b.settings.intensity){
        const p=pos(f.at),t=Math.min(1,(moment-f.turn)/6);
        g.save();g.globalAlpha=1-t*t;
        const spec=threat(b.chapter,f.id);
        if(!perform(g,defenseForm(b.chapter,f.id,spec),f.dir<0?1:2,'fall',t,p.x,p.y+18,spec.boss?94:68)){
          if(spec.form)shadowActor(g,spec.form,f.dir,'fall',t,p.x,p.y+18,70);
          else zombie(g,f.id,f.dir,'fall',t,p.x,p.y+18,spec.boss?94:68);
        }
        g.restore();
      }
      if(pick&&!pick.omni&&!pick.invalid&&DIRECTIONS[pick.dir]){
        const p=pos(pick),[x,y]=DIRECTIONS[pick.dir];
        if(expedition){
          g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(y,x));
          g.fillStyle='#fff5c4';g.strokeStyle='#173638';g.lineWidth=2;
          g.beginPath();g.moveTo(56,0);g.lineTo(33,-12);g.lineTo(33,12);g.closePath();g.fill();g.stroke();
          g.restore();
        }
        g.strokeStyle='#fff1aa';g.lineWidth=4;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x+x*29,p.y+y*29);g.stroke();
      }
      for(const e of b.enemies){
        if(!(e.windup>b.turn))continue;
        const danger=chargeArea(b,e),{w,h}=MAPS[b.map];
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const c={x,y};if(!danger(c))continue;
          const p=pos(c);g.fillStyle='#df655b66';g.strokeStyle='#ffab8b';g.lineWidth=3;
          g.fillRect(p.x-28,p.y-26,56,52);g.strokeRect(p.x-28,p.y-26,56,52);
        }
      }
      const actors=b.units.map(u=>({y:u.y,draw:()=>actor(b,u)}));
      const stacks=new Map();
      for(const e of b.enemies){
        const key=e.y*MAPS[b.map].w+e.x;
        if(!stacks.has(key))stacks.set(key,[]);
        stacks.get(key).push(e);
      }
      for(const stack of stacks.values())stack.forEach((e,i)=>{
        actors.push({y:e.y+.1,draw:()=>enemy(b,e,i,stack.length)});
      });
      actors.sort((a,c)=>a.y-c.y).forEach(a=>a.draw());
      if(b.settings.intensity){
        for(const s of b.shots){const a=pos(s.from),z=pos(s.to),f=Math.min(1,(moment-s.start)/(s.at-s.start));g.fillStyle=s.hostile&&s.burst?'#ff7374':color[s.kind]||'#fff';g.beginPath();g.arc(a.x+(z.x-a.x)*f,a.y+(z.y-a.y)*f-12,4,0,Math.PI*2);g.fill();}
        for(const f of b.effects){if(f.kind==='fall')continue;const p=pos(f.at),age=moment-f.turn;g.globalAlpha=Math.max(0,1-age/6)*b.settings.intensity;g.strokeStyle=color[f.kind]||'#fff';g.lineWidth=3;g.beginPath();g.ellipse(p.x,p.y+8,8+age*5,5+age*3,0,0,Math.PI*2);g.stroke();}
      }
      g.restore();
    },
    dispose(){for(const image of art.values()){image.onload=null;image.onerror=null;}art.clear();}
  };
}
