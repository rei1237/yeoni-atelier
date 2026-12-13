import {atlas} from './atlas.js';
import {camp,readBonds} from './camp.js';
import {loadAssetImages,imageFor} from '../render/assets.js';
import {recipes} from '../data/field-meals.js';
import {SAVE_KEYS} from '../core/save.js';
const root=document.querySelector('main');
root.id='world';document.title='내일을 훔친 달 · 원정 지도';
const sites={
 garden:[30,73,'꽃등 마을','01　카페 앞마당','청토끼가 예약한 손님 다섯이 의자를 먹기 시작했다. 울타리 안의 침입자를 모두 내보내자.','7턴 · 적 전멸','enemies/shade_blob'],
 river:[24,46,'연화 나루','02　열쇠를 문 토끼','강물 위에 이빨 자국이 난 열쇠가 반짝인다. 연이의 덩굴길과 두 돌다리 중 어디로 갈까?','5턴 · 열쇠 회수','enemies/blue_rabbit'],
 hunt:[48,30,'달빛 사냥터','외전　빈 비석','숲을 한 바퀴 돌 때마다 비석에서 글자가 사라진다. 윤달과 영냥이가 흔적을 쫓는다.','7턴 · 적 전멸','enemies/shade_bat'],
 eclipse:[72,21,'흑월의 제단','결전 훈련　흑월의 밤','세상에서 내일을 지우는 흑월과 두 검은 손. 빈칸을 남겨 파동을 피하고 일행을 지키자.','6턴 · 적 전멸','enemies/heukwol_fragment'],
 camp:[51,64,'별빛 야영지','모닥불 곁에서','마주 앉은 두 사람의 이야기를 듣자. 인연을 쌓으면 서로의 옆에서 싸울 때 더 강해진다.','인연 대화','portraits/luna'],
 home:[15,60,'아틀리에','쉬어 가는 날','카페를 운영하거나 공연과 운세를 즐길 수 있어요. 타이틀의 원정 지도에서 돌아오세요.','카페','buildings/cafe_blossom'],
 farm:[61,82,'달빛 농장','원정 도시락','카페의 영업 준비 중 섬에서 농장으로 가세요. 수확한 작물의 도시락을 전투 첫 행동 전에 챙길 수 있어요.','농장','crops/wheat-2'],
 lookout:[78,51,'바람 전망대','전장 답사','룬이 빛나는 돌 위에서 다음 턴을 맞으면 HP가 3 회복된다. 늪은 비용 3, 받는 피해 +1. 수풀은 두 칸 이상 떨어진 적의 공격을 피한다.','지형 도감','objects/hunt_crystal']
};
const roads=[['garden','home'],['home','river'],['river','hunt'],['hunt','eclipse'],['eclipse','lookout'],['lookout','camp'],['camp','farm'],['farm','garden'],['garden','camp'],['river','camp'],['hunt','lookout']];
const missions=['garden','river','hunt','eclipse'];
const status={};let food=[];
try{
 food=recipes(JSON.parse(localStorage.getItem(SAVE_KEYS.dev)));
 for(const k of missions){
  const save=JSON.parse(localStorage.getItem('yeoni-atelier.dev-lab.v3.'+k));
  const last=save?.current?.commandLog.at(-1);
  if(save){
   const {replay}=await import('./battle.js');
   const st=replay(save.current);
   status[k]=st.result==='win'||save.first?'승리':st.result?'재도전':last?st.round+'턴':'';
  }
 }
}catch{/* 복구는 각 전장에서 처리한다. */}
root.innerHTML=`<header><a href="/?dev=1">‹ 카페</a><h1>내일을 훔친 달</h1><button id="social">인연</button></header>
<div id="land"><canvas aria-hidden="true"></canvas><div id="nodes"></div><div id="traveler" aria-hidden="true"></div><span class="lake">망 월 호</span></div>
<aside><div class="location"></div><div id="chapter" aria-live="polite"></div><div class="journey"></div><p id="info" role="status"></p></aside><dialog></dialog>`;
const $=id=>document.getElementById(id);
const modal=root.querySelector('dialog');
atlas(root.querySelector('canvas'),sites,roads);
const at=new URLSearchParams(location.search).get('at');
let current=Object.hasOwn(sites,at)?at:missions.find(id=>status[id]!=='승리')||'garden';
await loadAssetImages(undefined,{keys:[...Object.values(sites).map(s=>s[6]),'portraits/yeoni_pig','portraits/neo_cat','portraits/yun','backgrounds/farm_ground','backgrounds/river_night','backgrounds/cafe_room']});
const art=id=>imageFor(id)?.src||'';
$('nodes').innerHTML=Object.entries(sites).map(([id,[x,y,name,,,,img]])=>`<button data-place="${id}" style="left:${x}%;top:${y}%"><i style="background-image:url('${art(img)}');background-size:${img.startsWith('enemies')?'400% 300%':'cover'}"></i><span>${status[id]==='승리'?'✓ ':''}${name}</span></button>`).join('');
const info=message=>$('info').textContent=message||'인연 '+Object.values(readBonds()).reduce((a,b)=>a+b,0)+'/10　·　도시락 '+food.length+'/8　·　승리 '+missions.filter(k=>status[k]==='승리').length+'/4';
const talk=()=>camp(modal,root,info);
$('social').onclick=talk;
function select(id){
 const [x,y,name,title,desc,role]=sites[id],battle=missions.includes(id);
 for(const b of root.querySelectorAll('[data-place]'))b.setAttribute('aria-pressed',b.dataset.place===id);
 const route=[[current]],seen=new Set();
 for(const p of route){
  const tail=p.at(-1);if(seen.has(tail))continue;seen.add(tail);
  if(tail===id){
   const points=p.map(k=>({left:sites[k][0]+'%',top:sites[k][1]+'%'}));
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&p.length>1)$('traveler').animate(points,{duration:240*p.length,easing:'ease-in-out'});
   break;
  }
  for(const pair of roads)if(pair.includes(tail))route.push([...p,pair.find(v=>v!==tail)]);
 }
 current=id;
 Object.assign($('traveler').style,{left:x+'%',top:y+'%'});
 const crew=({hunt:['neo_cat','yun','luna'],garden:['luna','yeoni_pig','neo_cat'],river:['yeoni_pig','luna'],home:['luna','yeoni_pig'],eclipse:['neo_cat','yeoni_pig','luna'],camp:['neo_cat','yun'],farm:['yeoni_pig'],lookout:['yun']})[id];
 const bg=art('backgrounds/'+(id==='garden'||id==='farm'?'farm_ground':id==='home'?'cafe_room':'river_night'));
 const card=root.querySelector('.location');
 card.style.backgroundImage='linear-gradient(#1520310a,#17213b40),url("'+bg+'")';
 card.innerHTML=crew.map(k=>'<img class="'+k+'" alt="" src="'+art('portraits/'+k)+'">').join('');
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('chapter').animate([{opacity:.2,transform:'translateX(12px)'},{opacity:1,transform:'none'}],{duration:260});
 $('chapter').innerHTML='<small>'+name+'　/　'+role+'</small><h2>'+title+'</h2><p>'+desc+'</p>';
 const link=battle?'lab.html?dev=1&stage='+id:id==='farm'?'/?dev=1&visit=farm':'/?dev=1';
 root.querySelector('.journey').innerHTML='<button id="next">다음 지역 ›</button>'+(id==='camp'?'<button id="chat">대화하기</button>':id==='lookout'?'<button id="observe">사냥터로</button>':'<a id="go" href="'+link+'">'+(battle?(status[id]?status[id]+' · 전장 보기':'출전하기'):id==='farm'?'농장으로':'카페로')+'</a>');
 if($('chat'))$('chat').onclick=talk;
 if($('observe'))$('observe').onclick=()=>select('hunt');
 $('next').onclick=()=>select(missions[(missions.indexOf(id)+1)%missions.length]);
 info();
}
$('nodes').onclick=e=>{const el=e.target.closest('button');if(el)select(el.dataset.place)};
select(current);
