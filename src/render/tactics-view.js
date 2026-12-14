import {MAPS,PIECES,ENEMIES,DIRECTIONS,distance,terrain} from '../data/tactics.js';
import {covers} from '../game/tactics.js';
import {drawActor} from './sprite-renderer.js';
import {imageFor} from './assets.js';

const SIZE=80, origin={x:22,y:35}, width=604,height=542;
const pos=p=>({x:origin.x+(p.x+.5)*SIZE,y:origin.y+(p.y+.5)*SIZE});
const styles={cafe:['#f2dcac','#9d785a','#d3b68d'],forest:['#e2d6ad','#695f51','#bcab88'],garden:['#d7c2eb','#665d78','#a09ab5']};
const color={moon:'#e7ceff',heal:'#a5ffd1',guard:'#9eccff',hit:'#ffa4a2',bolt:'#ffe2a0',acid:'#c4f774',bell:'#b4f4ed',shock:'#ffc87b',warn:'#ff7c6c',leak:'#ff796b',overflow:'#ffbc78',place:'#f8e8b6',slash:'#e4daf6'};
export function mountField(canvas,expedition=false){
  const g=canvas.getContext('2d'),art=new Map();
  function img(path){
    if(!art.has(path)){const i=new Image();i.src=path;art.set(path,i);}
    const i=art.get(path);return i.complete&&i.naturalWidth?i:null;
  }
  function object(group,key,p,w,h=w){
    const i=imageFor(group+'/'+key);
    if(i)g.drawImage(i,p.x-w/2,p.y-h,w,h);
  }
  function shadow(p,w){g.beginPath();g.fillStyle='rgba(31,24,37,.34)';g.ellipse(p.x,p.y+1,w,w*.27,0,0,Math.PI*2);g.fill();}
  function bar(p,hp,max,w,enemy){
    g.fillStyle='#372b33';g.fillRect(p.x-w/2,p.y+4,w,4);
    g.fillStyle=enemy?'#f2a299':'#9ae6bb';g.fillRect(p.x-w/2,p.y+4,Math.max(0,hp/max)*w,3);
  }
  function cellType(map,x,y,selected,inRange){
    const kind=terrain(map,x,y),p=pos({x,y}),l=p.x-SIZE/2+3,top=p.y-SIZE/2+3;
    if(kind==='rock'&&!selected&&!inRange)return;
    if(expedition&&kind==='high'){
      // 금선과 연꽃으로 배치 가능한 고지를 흙길, 장식과 구분한다.
      g.save();g.translate(p.x,p.y);
      g.fillStyle='#5e432ed9';g.beginPath();g.roundRect(-35,-30,70,70,8);g.fill();
      g.fillStyle=selected?'#ffefba':inRange?'#8bd8cb':'#b59271';g.strokeStyle='#fff1bb';g.lineWidth=2;
      g.beginPath();g.roundRect(-34,-36,68,68,7);g.fill();g.stroke();
      g.strokeStyle=selected?'#764326':'#ffedc8';g.lineWidth=1.7;g.strokeRect(-27,-29,54,54);
      for(const a of [-1.1,-.55,0,.55,1.1]){
        g.save();g.translate(0,11);g.rotate(a);g.beginPath();g.moveTo(0,0);
        g.quadraticCurveTo(-11,-16,0,-30);g.quadraticCurveTo(11,-16,0,0);
        g.stroke();g.restore();
      }
      g.restore();return;
    }
    if(kind==='high'){
      g.fillStyle='#51443acc';g.beginPath();g.roundRect(l,top+5,SIZE-6,SIZE-6,9);g.fill();
      g.fillStyle='#c9b792';g.fillRect(l+9,top+3,SIZE-23,4);
    }
    g.fillStyle=selected?'#fff1b264':inRange?'#7edfc052':kind==='high'?'#6e615ce6':kind==='entry'?'#953f4bc9':kind==='exit'?'#355a6823':'#59453021';
    g.strokeStyle=selected?'#fff1ae':inRange?'#9de2bd':kind==='high'?'#f6daa3':'#ffffff34';g.lineWidth=selected?3:1;
    g.beginPath();g.roundRect(l,top,SIZE-6,SIZE-6,9);g.fill();g.stroke();
    if(kind==='high'){
      g.save();g.globalAlpha=.29;
      const stone=imageFor('tiles/hunt_ruins');
      if(stone)g.drawImage(stone,0,0,stone.width,stone.height,l+5,top+4,SIZE-17,SIZE-19);
      g.restore();
      g.strokeStyle='#e9cc9299';g.lineWidth=1;g.strokeRect(l+5,top+4,SIZE-17,SIZE-19);
      g.fillStyle='#e9cd99';g.font='bold 14px sans-serif';g.fillText('⌃',l+6,top+15);
      g.fillRect(l+10,top+SIZE-12,SIZE-26,2);
    }
    if(kind==='entry'||kind==='exit'){
      g.fillStyle='white';g.textAlign='center';g.font='bold 12px sans-serif';g.fillText(kind==='entry'?'출현':'보호',p.x,p.y+28);g.textAlign='left';
    }
  }
  function roads(map){
    const m=MAPS[map],shade=styles[map];
    const ground=imageFor('backgrounds/farm_ground'),wood=img('assets/illustrated/tactics/atelier-moonlit-field.svg');
    g.fillStyle=m.color;g.fillRect(0,0,width,height);
    if(ground){
      g.save();
      if(map==='garden')g.filter='saturate(.67) brightness(.6)';
      if(map==='forest')g.filter='saturate(.65) brightness(.76)';
      g.drawImage(ground,0,0,ground.width,ground.height,0,-15,width,height+30);g.restore();
    }
    if(map==='forest'&&wood){
      g.drawImage(wood,0,0,width,height);
    }
    const tint=g.createLinearGradient(0,0,width,height);
    tint.addColorStop(0,map==='garden'?'#19184faf':map==='forest'?'#15392950':'#e9b37716');
    tint.addColorStop(1,map==='garden'?'#704f793d':map==='forest'?'#3f302936':'#cd875028');
    g.fillStyle=tint;g.fillRect(0,0,width,height);
    g.lineJoin='round';g.lineCap='round';
    for(const [n,stroke] of [[60,'#3c322682'],[55,shade[1]],[48,shade[2]],[39,shade[0]],[2,shade[1]]]){
      g.strokeStyle=stroke;g.lineWidth=n;g.setLineDash(n===2?[4,12]:[]);
      for(const route of m.routes){g.beginPath();route.forEach((v,i)=>{const p=pos(v);if(!i)g.moveTo(p.x,p.y);else g.lineTo(p.x,p.y);});g.stroke();}
    }
    g.setLineDash([]);
    // 발자국과 돌 이음매로 진행 방향을 표시한다. 전장 원근 소품은 배치 가능한 칸 밖에 둔다.
    g.strokeStyle='#735c3c55';g.lineWidth=1.5;
    for(const route of m.routes)for(const [n,c] of route.entries()){
      const p=pos(c);g.beginPath();g.moveTo(p.x-15,p.y-14+(n%3)*8);g.lineTo(p.x-6,p.y-17+(n%3)*8);g.lineTo(p.x+1,p.y-13+(n%3)*8);g.stroke();
    }
    const door=pos(m.routes[0].at(-1)),building=imageFor('buildings/'+(map==='forest'?'cafe_original':map==='garden'?'cafe_salon':'cafe_blossom'));
    const glow=g.createRadialGradient(door.x,door.y-18,4,door.x,door.y-18,92);
    glow.addColorStop(0,map==='garden'?'#d6b9ecaa':'#ffe7aabd');glow.addColorStop(1,'#ffe1ae00');g.fillStyle=glow;g.fillRect(door.x-92,door.y-110,184,184);
    if(building){
      const w=118,h=103;g.save();g.shadowColor='#372c39aa';g.shadowOffsetY=3;g.shadowBlur=6;
      g.drawImage(building,door.x-w/2,door.y+18-h,w,h);g.restore();
    }
    const decor=map==='cafe'?[[0,3,'garden_bench'],[5,1,'moon_lamp']]:map==='forest'?[[0,4,'bamboo'],[6,4,'bamboo']]:[[1,0,'moon_lamp'],[6,2,'moon_lamp']];
    for(const [x,y,key] of decor)if(terrain(map,x,y)==='rock')object('objects',key,pos({x,y}),58,63);

  }
  function actor(b,u){
    const p=pos(u);p.y+=21;
    shadow(p,22);
    const facing={north:'up',east:'right',south:'down',west:'left'}[u.dir];
    const flash=u.hitAt!=null&&b.turn-u.hitAt<2&&b.settings.flash&&b.settings.intensity;
    if(PIECES[u.id].actor){
      const attack=u.attackAt!=null&&b.turn-u.attackAt<=3;
      drawActor(g,PIECES[u.id].actor,{x:p.x,y:p.y,size:75,state:attack?'attack':'idle',facing,t:b.turn*100,animationFrame:attack?2:0,flash,reducedMotion:!b.settings.intensity});
    }else object('objects',PIECES[u.id].object,p,59);
    if(u.hp<u.maxHp)bar(p,u.hp,u.maxHp,36,false);
    if(u.shield>0){g.strokeStyle='#aed3ff';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y-20,23,0,Math.PI*2);g.stroke();}
  }
  function enemy(b,e,index,count){
    const spec=ENEMIES[e.id],image=img('assets/illustrated/tactics/'+spec.sheet+'.webp'),cell=spec.boss?104:76;
    const p=pos(e),from=e.from?pos(e.from):p;
    const tween=e.from?Math.min(1,Math.max(0,(b.turn-e.moved+b.clock/100)/3)):1;
    p.x=from.x+(p.x-from.x)*tween+Math.max(-14,Math.min(14,(index-(count-1)/2)*14));p.y=from.y+(p.y-from.y)*tween+17;
    const attacking=e.attackAt!=null&&b.turn-e.attackAt<4,frame=spec.boss?(e.windup>b.turn?2:attacking?3:Math.floor(b.turn/2)%2):(attacking?3:0)+Math.floor(b.turn/2)%3;
    const size=spec.boss?94:e.elite?77:e.id==='runner'?58:68;
    shadow(p,size*.25);
    if(image){g.save();g.translate(p.x,p.y);g.scale(e.dir<0?-1:1,1);if(e.hitAt!=null&&b.turn-e.hitAt<2&&b.settings.flash&&b.settings.intensity)g.filter='brightness(1.5)';g.drawImage(image,cell*frame,0,cell,cell,-size/2,-size*(cell-4)/cell,size,size);g.restore();}
    if(e.hp<e.maxHp||e.elite||spec.boss)bar(p,e.hp,e.maxHp,35,true);
    if(e.elite||e.windup>b.turn||spec.reach||e.id==='splitter'){
      g.textAlign='center';g.font='bold 11px sans-serif';g.fillStyle='#372d3e';g.fillRect(p.x-15,p.y-size*.85-9,30,14);
      g.fillStyle='#fff1c1';g.fillText(e.windup>b.turn?'돌진':e.elite?'정예':spec.reach?'사격':'분열',p.x,p.y-size*.85+2);g.textAlign='left';
    }
  }
  let readyFor='';
  return {
    draw(b,pick){
      if(!b)return;
      const stage=b.map+':'+b.level;
      if(stage!==readyFor){
        readyFor=stage;
        for(const key of new Set(b.schedule.map(s=>ENEMIES[s.id].sheet)))img('assets/illustrated/tactics/'+key+'.webp');
      }
      const dpr=Math.min(2,window.devicePixelRatio||1),real=Math.max(1,Math.round(canvas.clientWidth*dpr)),rh=Math.round(real*height/width);
      if(canvas.width!==real||canvas.height!==rh){canvas.width=real;canvas.height=rh;}
      g.setTransform(real/width,0,0,rh/height,0,0);g.save();
      if(b.settings.shake&&b.settings.intensity&&b.effects.some(f=>['leak','shock'].includes(f.kind)&&b.turn-f.turn<3))g.translate(Math.sin(b.turn*2)*2,0);
      roads(b.map);
      for(let y=0;y<6;y++)for(let x=0;x<7;x++)cellType(b.map,x,y,pick?.x===x&&pick?.y===y,pick&&covers(pick,{x,y},pick.range,pick.dir,pick.omni));
      if(pick&&DIRECTIONS[pick.dir]){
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
        for(const c of MAPS[b.map].routes[e.lane].slice(e.index,e.index+3)){
          const p=pos(c);g.fillStyle='#df655b66';g.strokeStyle='#ffab8b';g.lineWidth=3;
          g.fillRect(p.x-28,p.y-26,56,52);g.strokeRect(p.x-28,p.y-26,56,52);
        }
      }
      const actors=[...b.units.map(u=>({y:u.y,draw:()=>actor(b,u)})),...b.enemies.map(e=>{const same=b.enemies.filter(f=>distance(e,f)===0);return {y:e.y+.1,draw:()=>enemy(b,e,same.indexOf(e),same.length)};})];
      actors.sort((a,c)=>a.y-c.y).forEach(a=>a.draw());
      if(b.settings.intensity){
        for(const s of b.shots){const a=pos(s.from),z=pos(s.to),f=Math.min(1,(b.turn-s.start+b.clock/100)/(s.at-s.start));g.fillStyle=color[s.kind]||'#fff';g.beginPath();g.arc(a.x+(z.x-a.x)*f,a.y+(z.y-a.y)*f-12,4,0,Math.PI*2);g.fill();}
        for(const f of b.effects){const p=pos(f.at),age=b.turn-f.turn;g.globalAlpha=Math.max(0,1-age/6)*b.settings.intensity;g.strokeStyle=color[f.kind]||'#fff';g.lineWidth=3;g.beginPath();g.ellipse(p.x,p.y+8,8+age*5,5+age*3,0,0,Math.PI*2);g.stroke();}
      }
      g.restore();
    },
    dispose(){for(const image of art.values()){image.onload=null;image.onerror=null;}art.clear();}
  };
}
