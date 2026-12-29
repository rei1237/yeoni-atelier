import {titleFont,readingFont} from '../render/canvas-font.js';
import {RHYTHM_GRID} from '../data/rhythm-grid.js';
import {atlas} from '../render/lantern-art.js';
import {strideArt} from '../render/stride-art.js';
import {frames} from '../render/stride-frames.js';
import {terraceScenery} from '../render/terrace-scenery.js';
import {drawActor} from '../render/sprite-renderer.js';
import {imageFor,loadAssetImages} from '../render/assets.js';

const lamp=['#d495a9','#f3cf89','#aec9e7','#c7addc'];
// concert 원화에서 신발 밑 8줄의 중심을 측정했다. 팔과 마이크를 움직여도 발은 같은 자리에 둔다.
const concertFeet=[
 133,334,536,738,941,1144, 127,317,534,743,950,1144, 131,335,542,742,942,1144,
 129,330,531,733,936,1140, 128,331,533,733,938,1140, 128,331,532,735,937,1140
];
export function concertOffset(n,size,width){
 return (frames.concert[n][4]-concertFeet[n])*size*6/width;
}
export function stageField(canvas,expedition=false){
  const c=canvas.getContext('2d');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  void loadAssetImages(undefined,{keys:['actors/neo_stage','actors/yeoni_cheer','buildings/cafe_original']}).catch(()=>{});
  let w=0,h=0,tick=0;
  atlas('../stride/concert');
  const resize=new ResizeObserver(()=>{
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight);
    const ratio=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    c.setTransform(ratio,0,0,ratio,0,0);
  });
  resize.observe(canvas);
  function draw(play,ms,travel,pressed,display=0){
    if(!w||!h)return;
    const stage=Math.max(45,Math.min(198,h*.28));
    const laneW=(w-12)/4,judge=h-18,top=stage+7;
    c.clearRect(0,0,w,h);
    const scene=atlas('../salon/recital');
    if(scene){
      const crop=Math.min(scene.height,scene.width*stage/w);
      c.drawImage(scene,0,(scene.height-crop)*.62,scene.width,crop,0,0,w,stage);
    }else c.drawImage(terraceScenery(1,imageFor('buildings/cafe_original')),0,0,640,373,0,0,w,stage);
    const section=play.chart.sections.filter(s=>s.at<=ms).at(-1);
    const fever=section?.name==='후렴'||play.combo>=24;
    const frame=reduce?0:Math.floor(ms/165)%4;
    if(fever){
      c.save();c.globalCompositeOperation='screen';
      for(let i=0;i<3;i++){
        const x=w*(.15+i*.33),sweep=reduce?0:Math.sin(ms/1800+i)*w*.05;
        c.fillStyle=lamp[i]+'28';c.beginPath();c.moveTo(x-2,0);c.lineTo(x+2,0);
        c.lineTo(x+sweep+w*.13,stage);c.lineTo(x+sweep-w*.13,stage);c.fill();
      }
      c.restore();
    }
    const concert=atlas('../stride/concert'),ticks=RHYTHM_GRID[play.chart.songId]?.ticks;
    if(concert&&ticks){
      // 채보의 여덟분음표 사이를 세분해 두 박에 한 번씩 동작을 마친다.
      const time=ms;
      while(tick>0&&(tick>=ticks.length-1||ticks[tick]>time))tick--;
      while(tick<ticks.length-2&&ticks[tick+1]<=time)tick++;
      const phase=Math.max(0,tick+(time-ticks[tick])/(ticks[tick+1]-ticks[tick]));
      const ending=play.chart.end-time<1350;
      const n=reduce?0:ending?12+Math.min(5,Math.floor((time-play.chart.end+1350)/225)):
        (fever?6:0)+Math.floor(phase%4*1.5);
      const size=Math.min(stage*.97,w*.34),gap=size*.47;
      strideArt(c,concert,'concert',n,false,w*.5-gap+concertOffset(n,size,concert.width),stage-1,size);
      strideArt(c,concert,'concert',18+n,false,w*.5+gap+concertOffset(18+n,size,concert.width),stage-1,size);
    }else for(const [actor,state,pos] of [['neo_stage',fever?'dance':'sing',.49],['yeoni_cheer',fever?'cheer':'clap',.66]]){
      drawActor(c,actor,{x:w*pos,y:stage-1,size:stage*.91,state,animationFrame:frame,t:ms,reducedMotion:reduce});
    }
    const floor=c.createLinearGradient(0,stage,0,h);
    floor.addColorStop(0,fever?'#5c2a47':'#254750');floor.addColorStop(1,'#101829');
    c.fillStyle=floor;c.fillRect(0,stage,w,h-stage);
    for(let i=0;i<13;i++){
      const x=(i+.4)*w/13,bob=fever&&!reduce?Math.sin(ms/250+i)*2:0;
      c.fillStyle='#26273b';c.beginPath();c.ellipse(x,stage+3+bob,6,7,0,0,Math.PI*2);c.fill();
      if(fever){c.strokeStyle=lamp[i%4];c.lineWidth=2;c.beginPath();c.moveTo(x+5,stage);c.lineTo(x+8,stage-8+bob);c.stroke();}
    }
    // 바닥의 판정선에서는 화면 아래 네 입력 면과 레인의 폭이 일치한다.
    const narrow=expedition?.53:.74;
    const scale=y=>narrow+(1-narrow)*Math.max(0,Math.min(1,(y-top)/(judge-top)));
    const project=(lane,y)=>w*.5+(lane-2)*laneW*scale(y);
    for(let l=0;l<4;l++){
      const x=6+l*laneW;
      {
        c.fillStyle=pressed.has(l)?lamp[l]+'6a':l%2?'#201d398c':'#131833bf';
        c.strokeStyle=lamp[l]+'9c';c.beginPath();
        c.moveTo(project(l,top),top);c.lineTo(project(l+1,top),top);
        c.lineTo(x+laneW,judge);c.lineTo(x,judge);c.closePath();c.fill();c.stroke();
      }
      const beam=c.createLinearGradient(0,judge-34,0,judge);
      beam.addColorStop(0,lamp[l]+'00');beam.addColorStop(1,lamp[l]+'65');
      c.fillStyle=beam;c.fillRect(x+3,judge-34,laneW-6,34);
      c.fillStyle=lamp[l];c.fillRect(x+3,judge,laneW-6,3);
    }
    const yFor=at=>judge-((at-ms-display)/travel)*(judge-top);
    c.save();c.beginPath();c.rect(0,top,w,h-top);c.clip();
    for(const n of play.chart.notes){
      const s=play.states[n.id].phase;
      if(s==='ended'||s==='failed')continue;
      const y=s==='holding'||s==='recontact'?judge:yFor(n.at);
      const tail=n.end===null?y:Math.max(top-8,yFor(n.end));
      if(y<top-15||tail>h+16)continue;
      const x=project(n.lane+.1,y),width=laneW*.8*scale(y);
      if(n.end!==null){
        c.fillStyle=lamp[n.lane]+'99';
        c.beginPath();c.moveTo(project(n.lane+.3,tail),tail);c.lineTo(project(n.lane+.7,tail),tail);
        c.lineTo(x+width*.75,y);c.lineTo(x+width*.25,y);c.closePath();c.fill();
      }
      c.fillStyle=lamp[n.lane];c.beginPath();c.roundRect(x,y-4,width,10,4);c.fill();
      c.fillStyle='#fff4df';c.fillRect(x+width*.1,y-3,width*.8,2);
    }
    c.restore();
    if(play.last&&play.time-play.last.at<360){
      c.save();
      c.font=titleFont(Math.round(Math.min(30,w*.079)));
      c.textAlign='center';c.fillStyle=play.last.judge==='Miss'?'#ffabb1':'#beffed';
      c.strokeStyle='#19132a';c.lineWidth=4;
      const y=top+(judge-top)*.25;
      c.strokeText(play.last.judge.toUpperCase(),w/2,y);c.fillText(play.last.judge.toUpperCase(),w/2,y);
      const offset=play.last.offset;
      const tip=play.last.judge==='Perfect'?(play.combo>=5&&play.combo%5===0?play.combo+' 콤보!':''):
        offset==null?'놓친 키　'+'DFJK'[play.last.lane]:(offset<0?'빨라요':'늦어요')+'  '+Math.abs(offset)+' ms';
      if(tip){
        c.font=readingFont(Math.round(Math.min(18,w*.05)));
        c.fillStyle='#ffebaa';c.strokeText(tip,w/2,y+24);c.fillText(tip,w/2,y+24);
      }
      c.restore();
    }
    // 실제 판정된 레인만 반응한다. 표시 보정으로 타격 순간이 앞당겨지지 않게 재생 시각을 쓴다.
    if(play.last&&play.last.judge!=='Miss'&&!reduce){
      const age=play.time-play.last.at;
      if(age>=0&&age<220){
        const fraction=age/220,x=6+(play.last.lane+.5)*laneW;
        c.save();c.globalAlpha=1-fraction;
        c.strokeStyle='#fff6cb';c.lineWidth=2;
        c.beginPath();c.ellipse(x,judge,laneW*(.1+fraction*.32),3+fraction*10,0,0,Math.PI*2);c.stroke();
        c.fillStyle=lamp[play.last.lane];
        for(let i=-2;i<=2;i++){
          c.fillRect(x+i*laneW*.18*fraction,judge-3-(28-i*i*3)*fraction,3,3);
        }
        c.restore();
      }
    }
  }
  return {draw,dispose:()=>resize.disconnect()};
}
