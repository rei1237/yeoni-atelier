import {data,make,save,key,sync,update,settings,pref,today} from './save4.js';
import {fields,ids,heroes,difficulties} from './fields.js';
import {actors,pos,units} from './board.js';
import {replay} from './battle.js';
import {crafts,tracks,levels,threshold,benefits,price,equipment,blessings,loadout} from './career.js';
import {pairs} from './bonds.js';
import {converse} from './camp.js';
import {loadAssetImages} from '../render/assets.js';
import {art} from './paint.js';
import {dailyCard} from '../game/fortune.js';
import {gestures} from './gestures.js';
const q=new URLSearchParams(location.search),root=document.getElementById('lab');
const groups=[['garden','farm','home','hill'],['river','marsh','mill','camp'],['hunt','mine','forge','lookout'],['keep','forest','ruins','eclipse']];
const regions=['꽃등 평원','연화 수계','영월 산맥','흑월 변경'];
const sites={
 home:['연이의 아틀리에','카페 영업과 손님 지명, 공연과 방어 훈련으로 원정대를 키워요.'],
 farm:['달빛 농장','수확한 작물로 전투 중 한 번 사용할 도시락을 준비해요.'],
 mill:['수차 마을','공연을 마치면 사기가 오르고 전투에서 필살이 발동할 확률이 높아져요.'],
 camp:['별빛 야영지','동료와 이야기를 나눠 인연을 쌓으세요. 나란히 서서 싸울 때 힘이 돼요.'],
 forge:['윤달의 공방','활동으로 모은 광석으로 동료 한 명의 장비를 강화해요.'],
 lookout:['바람 전망대','오늘의 타로를 읽고 원정대 전체를 위한 축복을 하나 골라요.'],
 forest:['검은 숲','사냥으로 전투 훈련을 쌓으세요. 처치한 적 다섯마다 광석이 하나씩 모여요.'],
 ruins:['망각의 유적','방어전 기록으로 부대의 방어력을 높여요.']
};
const scenes={home:'tutorial-branches',farm:'tutorial-farm',mill:'music-v2',camp:'tutorial-bonds',forge:'armory',lookout:'fortune-yeoni-v2',forest:'tutorial-hunt',ruins:'tutorial-trail',garden:'world-v2',hill:'tutorial-farm',river:'tutorial-trail',marsh:'world-v2',hunt:'tutorial-hunt',mine:'armory',keep:'tutorial-branches',eclipse:'fortune'};
const zones=groups.flat(),region=id=>Math.floor(zones.indexOf(id)/4);
const name=id=>fields[id]?.[0]||sites[id][0];
const coords=[[28,63],[14,77],[45,56],[17,47],[61,74],[42,83],[82,75],[71,54],[15,28],[36,14],[29,34],[51,32],[72,18],[56,10],[90,28],[87,47]];
const img=(file,cls='')=>'<img alt="" class="'+cls+'" src="assets/'+file+'.webp">';
const form=k=>k==='yun'?'yun':actors[k][1];
const badge=k=>img('illustrated/badges/'+form(k),'badge');
const skill=k=>img('illustrated/skills/'+k,'gem');
const guide=id=>img('illustrated/guides/'+scenes[id],'vista');
const button=(op,label,cls='',disabled=false)=>'<button data-op="'+op+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const visit=(id,label)=>'<a href="/?dev=1&visit='+id+'">'+label+' ›</a>';
const path=id=>'lab.html?dev=1&stage='+id;
const saved=localStorage.getItem(key+'.location');
let locationId=[q.get('at'),saved,'garden'].find(x=>zones.includes(x)),crew,slot=0,smith='neo',ret;
try{sync()}catch(e){alert(e.message)}
const active=data.run&&replay(data.run);
const resume=active&&!active.result?active.field:null;
function page(cls,html){
 root.className=cls;root.innerHTML=html+'<dialog></dialog>';
}
const modal=()=>root.querySelector('dialog');
function pop(title,body){
 const m=modal();
 m.innerHTML='<h2>'+title+'</h2>'+body+'<footer>'+button('close','닫기')+'</footer>';
 if(!m.open)m.showModal();
}
const head=(op,label,title,extra='')=>'<header>'+button(op,'‹ '+label)+'<h1>'+title+'</h1>'+extra+'</header>';
function title(){
 page('title','<div class="book"><small>연이의 아틀리에</small><h1>내일을 훔친 달</h1>'+img('illustrated/ui/botanical_divider','divider')+
 (resume?button('resume',name(resume)+' · '+active.round+'턴 이어하기','primary'):'')+
 button('map',Object.keys(data.career.wins).length||resume?'원정 지도':'모험 시작',resume?'':'primary')+
 '<div>'+button('log','원정 기록')+button('settings','환경 설정')+'<a href="/?dev=1">카페로</a></div></div>');
}
function info(){
 const id=locationId,f=fields[id],wins=data.career.wins[id];
 document.querySelector('#place').innerHTML=guide(id)+'<article><small>'+regions[region(id)]+'　/　'+(f?(wins?difficulties[wins-1]+' 승리':'전투'):'지원 거점')+'</small><h2>'+name(id)+'</h2><p>'+(f?f[5]:sites[id][1])+'</p>'+
 (f?'<strong>적 전멸　·　'+f[2]+' × '+f[3]+'</strong>':'')+'</article><footer>'+
 (id===resume?button('resume','이어하기','accent'):'')+
 (id==='hunt'?visit('hunt','자유 사냥'):'')+
 ({farm:visit('farm','농장으로'),mill:visit('performance','공연하기'),forest:visit('hunt','사냥하기'),ruins:visit('defense','방어전')}[id]||button(f?'prep':id,f?'출전 준비':'들어가기','primary'))+'</footer>';
}
let scale=1,tx=0,ty=0;
function map(){
 page('journey',head('title','타이틀','원정 지도',button('support',skill('aura')+'부대')+button('forge',skill('paw')+'공방')+button('camp',skill('orbit')+'인연'))+
 '<nav>'+regions.map((t,i)=>button('region:'+i,t)).join('')+'</nav><div class="window"><div class="island"><svg viewBox="0 0 1000 666">'+
 [[1,0,2,4,5,1],[0,3,8,10,9,11,2],[4,6,7,4],[7,15,14,12,13,11,7],[11,10]].map(route=>'<polyline points="'+route.map(i=>coords[i][0]*10+','+coords[i][1]*6.66).join(' ')+'"/>').join('')+'</svg>'+
 zones.map((id,i)=>'<div class="point" style="left:'+coords[i][0]+'%;top:'+coords[i][1]+'%">'+button('site:'+id,'<i>'+(data.career.wins[id]?'✓':fields[id]?'⚔':'✦')+'</i><span>'+name(id)+'</span>',fields[id]?'war':'')+'</div>').join('')+
 '<div class="traveler">'+badge('yeoni')+'</div></div><div class="scale">'+button('minus','−')+button('fit','전체')+button('plus','＋')+'</div></div><div id="place"></div>');
 const box=root.querySelector('.window'),paper=root.querySelector('.island');
 function apply(){
  const {clientWidth:w,clientHeight:h}=box,W=Math.max(w,h*1.5,810)*scale,H=W/1.5;
  tx=Math.max(Math.min(0,w-W),Math.min(Math.max(0,w-W),tx));
  ty=Math.max(Math.min(0,h-H),Math.min(Math.max(0,h-H),ty));
  if(w>W)tx=(w-W)/2;if(h>H)ty=(h-H)/2;
  paper.style.cssText='width:'+W+'px;height:'+H+'px;transform:translate('+tx+'px,'+ty+'px);--inverse:'+Math.min(1,W/870);
 }
 function center(){
  apply();
  const [x,y]=coords[zones.indexOf(locationId)];
  tx=box.clientWidth/2-x*paper.offsetWidth/100;ty=box.clientHeight/2-y*paper.offsetHeight/100;apply();
 }
 function zoom(f){
  const prev=scale;scale=Math.max(.75,Math.min(2.2,scale*f));
  tx=(tx-box.clientWidth/2)*scale/prev+box.clientWidth/2;
  ty=(ty-box.clientHeight/2)*scale/prev+box.clientHeight/2;apply();
 }
 function pick(id){
  locationId=id;localStorage.setItem(key+'.location',id);
  for(const b of root.querySelectorAll('[data-op]'))b.classList.toggle('on',['site:'+id,'region:'+region(id)].includes(b.dataset.op));
  const [x,y]=coords[zones.indexOf(id)];
  paper.querySelector('.traveler').style.cssText='left:'+x+'%;top:'+y+'%';
  center();info();
 }
 ret={pick,zoom,center};
 gestures(paper,(a,b)=>{tx+=a;ty+=b;apply()},zoom,(x,y)=>{
  const op=document.elementFromPoint(x,y)?.closest('button')?.dataset.op;
  if(op?.startsWith('site:'))pick(op.split(':')[1]);
 });
 pick(locationId);
}
window.addEventListener('resize',()=>{if(root.className==='journey')ret.center()});
function prep(){
 const s=make(locationId,crew),id=crew.team[slot],u=s.units[id],field=fields[locationId];
 page('preparation',head('map','지도','출전 준비',button('support','부대')+button('forge','공방')+button('camp','인연'))+
 '<div class="roster"><article>'+img('illustrated/portraits/'+form(id),'leader')+'<div><small>Lv. '+u.level+'　/　'+(['neo','yun'].includes(id)?'전투 기술':'마법')+'</small><h2>'+u.name+'</h2><b>'+u.finisher+'</b><p>HP '+u.hp+'　공격 '+u.atk+'　방어 '+u.def+'　이동 '+u.move+'</p></div></article>'+
 '<div class="lineup"><h2>'+field[1]+'</h2><p>적 전멸　·　'+units(s).filter(v=>v.enemy).length+'명　·　'+field[2]+' × '+field[3]+'</p><div>'+difficulties.map((t,i)=>button('diff:'+i,t,s.difficulty===i?'on':'')).join('')+'</div><h3>출전 순서</h3><p>한 명을 고르고 교대할 동료나 시작 칸을 누르세요.</p>'+
 '<div>'+crew.team.map((k,i)=>button('slot:'+i,badge(k)+actors[k][0]+' '+crew.starts[i],slot===i?'on':'')).join('')+'</div><div>'+heroes.map(k=>button('swap:'+k,badge(k)+actors[k][0]+(crew.team.includes(k)?'':' · 대기'),'',k===id)).join('')+'</div>'+
 '<h3>시작 위치</h3><div class="positions">'+s.setup.map(p=>button('pos:'+p,p,p===crew.starts[slot]?'on':'')).join('')+'</div>'+
 '<p>사용 가능한 도시락 '+s.recipes.length+'종 · 첫 행동 전에 선택</p>'+button('deploy','출전하기　›','primary')+'</div>'+
 '<div class="survey"><div style="--w:'+s.width+'">'+Object.entries(s.board).map(([p,t])=>{
 const w=units(s).find(v=>pos(v)===p);
 return '<i title="'+p+'" class="'+(w?w.enemy?'foeTile':'allyTile':s.setup.includes(p)?'startTile':'')+'">'+(w?w.enemy?'◆':crew.team.indexOf(w.id)+1:({'#':'╫',m:'✚','~':'≈',f:'♠',h:'▲',w:'∿',r:'♣',b:'═',g:'▣',x:'×'})[t]||'')+'</i>';
 }).join('')+'</div><p>◆ 적군　✚ 회복　♠ 수풀　╫ 울타리</p></div></div>');
}
function support(){
 const p=data.career,lv=levels(p.points),bonus=benefits(p.points);
 pop('원정대 성장',tracks.map(([t,n,b],i)=>'<article><b>'+t+'　Lv.'+lv[i]+'</b>　'+b+' +'+bonus[i]+'<br>'+n+' '+p.points[i]+(lv[i]<10?' / '+threshold(i,lv[i]+1):' · 최고 단계')+'　'+visit(['home','farm','hunt','defense','performance'][i],'이동')+'</article>').join('')+
 '<p>지명 '+p.visits+'회 · 열린 인연에 +'+Math.min(2,Math.floor(p.visits/5))+' 단계</p>'+button('lookout','오늘의 축복')+button('forge','공방'));
}
function forge(){
 const p=data.career,ore=p.ore-p.spent,gear=p.gear[smith];
 const desc=g=>{const e=equipment(g);return ['공격 '+e.atk+' · 기량 '+e.skill,'방어 '+e.def+' · HP '+e.hp,'행운 '+e.luck+' · 필살 '+e.crit+'%p']};
 pop('윤달의 공방　·　광석 '+ore+'개','<div class="smith">'+heroes.map(k=>button('smith:'+k,badge(k)+actors[k][0],smith===k?'on':'')).join('')+'</div>'+
 crafts[smith].map((n,i)=>{
  const lv=gear[i],cost=price(lv),next=[...gear];next[i]++;
  return '<article>'+img('sprites/icons/'+[smith==='neo'||smith==='yun'?'claw_glove':'crescent_wand',smith==='yun'?'scale_vest':'fluff_cape','tech_charm'][i],'gearIcon')+'<b>'+n+' +'+lv+'</b>　'+button('forgeItem:'+i,cost?'광석 '+cost+'개로 강화':'최고 단계','accent',!cost||cost>ore)+'<p>'+desc(gear)[i]+(cost?' → '+desc(next)[i]:'')+'</p></article>';
 }).join('')+'<p>영업·공연 완료, 방어 성공, 수확 3회 또는 사냥 5마리마다 광석 1개. 강화는 다음 출전부터 적용돼요.</p>'+visit('hunt','사냥')+visit('farm','농장'));
}
function camp(){
 const p=data.career,bonuses=loadout(p,today()).bonds;
 pop('별빛 야영지','<p>인접한 동료 중 가장 높은 인연이 적용돼요. 1·5단계는 공격 +1, 2·4단계는 방어 +1, 3단계는 필살 +3%p가 쌓여요.</p>'+
 pairs.map((pair,i)=>button('talk:'+i,pair.split('.').map(k=>badge(k)+actors[k][0]).join(' · ')+'　♥ '+(bonuses[pair]||0)+'　'+(p.ranks[pair]===5?'다시 보기':'대화 '+(p.ranks[pair]||0)+'/5'),'pair')).join(''));
}
function lookout(){
 const card=dailyCard(today()),bless=data.career.blessing,chosen=bless?.day===today()?bless.choice:null;
 pop('바람 전망대',img('illustrated/tarot/'+String(card.index).padStart(2,'0'),'tarot')+'<h3>'+card.name+'</h3><p>'+card.line+'</p><p>하루에 한 번 선택해요. 오늘 새로 시작한 전투에만 적용돼요.</p>'+blessings.map((t,i)=>button('bless:'+i,t,i===chosen?'on':'',chosen!==null)).join('')+visit('fortune','운세 수첩'));
}
function depart(){
 save(make(locationId,crew));location.href=path(locationId);
}
function act(op){
 const [k,a]=op.split(':'),i=Number(a);
 switch(k){
 case 'map':map();break;
 case 'title':title();break;
 case 'log':pop('원정 기록',ids.map(id=>'<article>'+name(id)+'　'+(difficulties[data.career.wins[id]-1]||'미승리')+'</article>').join(''));break;
 case 'settings':pop('환경 설정',Object.entries(settings).map(([k,v])=>'<label><input type="checkbox" data-setting="'+k+'" '+(pref[k]?'checked':'')+'>'+v+'</label>').join(''));break;
 case 'close':modal().close();break;
 case 'resume':location.href=path(resume);break;
 case 'region':ret.pick(groups[i][0]);break;
 case 'goto':modal().close();ret.pick(a);break;
 case 'site':ret.pick(a);break;
 case 'plus':ret.zoom(1.2);break;
 case 'minus':ret.zoom(1/1.2);break;
 case 'fit':scale=1;ret.center();pop('전체 지역',groups.map((g,i)=>'<article><h3>'+regions[i]+'</h3>'+g.map(id=>button('goto:'+id,name(id))).join('')+'</article>').join(''));break;
 case 'prep':{
  const s=make(locationId),team=Object.keys(s.units).filter(k=>!s.units[k].enemy);
  crew={team,starts:team.map(k=>pos(s.units[k])),difficulty:0};slot=0;prep();break;
 }
 case 'slot':slot=i;prep();break;
 case 'diff':crew.difficulty=i;prep();break;
 case 'pos':case 'swap':{
  const items=k==='swap'?crew.team:crew.starts,j=items.indexOf(a);
  if(j>=0)items[j]=items[slot];items[slot]=a;prep();break;
 }
 case 'deploy':if(resume)pop('진행 중인 전투 교체','<p>'+name(resume)+' '+active.round+'턴의 진행 기록을 새 전투로 바꿀까요?</p>'+button('depart','교체하고 출전','primary'));else depart();break;
 case 'depart':depart();break;
 case 'support':support();break;
 case 'home':pop('연이의 아틀리에',guide('home')+'<p>영업을 마치면 원정대의 보급 실적이 쌓여요. 지명 손님과 보낸 시간은 동료들의 인연에 힘을 더해요.</p>'+['home','host','performance','defense'].map((v,j)=>visit(v,['카페 영업','손님 지명','공연','방어전'][j])).join(''));break;
 case 'smith':smith=a;forge();break;
 case 'forge':forge();break;
 case 'forgeItem':update({type:'forge',id:smith,slot:i,level:data.career.gear[smith][i]});if(root.className==='preparation')prep();forge();break;
 case 'lookout':lookout();break;
 case 'bless':update({type:'bless',day:today(),choice:i});lookout();break;
 case 'camp':camp();break;
 case 'talk':{
  const pair=pairs[i],level=data.career.ranks[pair]||0;
  modal().close();converse(i,level,ok=>{
   try{if(ok&&level<5)update({type:'bond',pair,level});camp()}catch(e){alert(e.message)}
  });break;
 }
 }
}
root.onclick=e=>{
 const op=e.target.closest('[data-op]')?.dataset.op;
 if(!op||op.startsWith('site:')&&e.detail)return;
 try{act(op)}catch(err){alert(err.message)}
};
root.onchange=e=>{
 const k=e.target.dataset.setting;
 if(k){pref[k]=e.target.checked;localStorage.setItem(key+'.'+k,pref[k]?'1':'0')}
};
if(q.get('stage')==='world')map();else title();
await loadAssetImages(undefined,{keys:art.filter(k=>/talking|river_night|portraits/.test(k))});
