import {routeAccess,routes,trained} from './access.js';
import {registerDefenseRequests} from '../game/engine.js';
import {verifiedReward,pendingRequests,money} from './requests.js';
registerDefenseRequests(verifiedReward);
export function settleRequests(s,dispatch){
 let total=0;
 for(const proof of pendingRequests(s,localStorage)){
  const r=dispatch(s,{type:'defense.request',proof});
  if(r.ok&&!r.duplicate)total+=r.gold;
 }
 return total?money(total):'';
}
import {playNovel,novelActive} from '../ui/novel.js';
import {imageFor,loadAssetImages} from '../render/assets.js';
import {prologueFor} from '../story/prologue.js';
const PROLOGUE=prologueFor();
import {scoreScene,cue} from '../audio/score.js';
import {expeditionKey as key,readMark,writeMark,nextScene,windowText,bread,seatedPayment} from './bookmark.js';

// 04 외전. 강가와 인수 장부는 기존 프롤로그에서 발췌한다.
const pig='yeoni_pig',cat='neo_cat';
const line=(s,t,mood='normal',other=cat,extra={})=>({
 s,t,l:(s===cat?pig:s)+':'+(s===cat?'normal':mood),
 r:s===cat?cat+':'+mood:other+':normal',...extra
});
const original=(i,other,mood,extra)=>line(PROLOGUE[i].s,PROLOGUE[i].t,mood,other,extra);
const chapters={
 opening:[
  line(pig,'영냥아, 저기 불 켜진 창 보여? 루나가 빵집을 열면 저런 창을 달고 싶댔는데.','smile',cat,{bg:'river_night',sound:'door'}),
  line(cat,'루나가 울고 있군. 연이, 저 아이를 좀 안아 줘라.'),
  original(11,'yeoni','cry',{transform:'lotus'}),original(13,'yeoni','cry'),
  original(14,'yeoni','cry'),original(15,'luna'),
  original(18,'yeoni','tired',{bg:'atelier_dark',sound:'door'}),
  original(22,'yeoni','tired'),original(23,'luna_sis','cry'),
  line(cat,'마지막 장이 붙어 있군. 모서리를 잡아 봐라.','normal',pig,{inspect:'ledger'}),
  original(25),original(29,'yeoni','smile',{sound:'door'}),
  original(34,'yeoni','smile'),
  line('yeoni','꿀악! 일억 골드라니, 이 오븐은 문도 안 닫히는데?','surprised','cheongtokki'),
  original(40,'yeoni','smile'),original(41),
  original(47,'yeoni','tired'),original(48,'luna_sis'),
  original(50,'luna_sis','smile',{bg:'atelier_lit'}),original(51,'luna_sis','smile'),
  original(52,'yeoni'),original(53,'luna','smile'),
  original(59,'yeoni'),original(60,'luna_sis','smile'),original(61,'yeoni','smile'),
  line(cat,'내가 할 일도 하나 남겨 둬라. 쟁반은 두 손으로 드는 게 편하니까.','normal',pig,{fx:'glow'}),
  line('neo','첫 손님이 오면 내가 문을 잡을게. 연이는 뭐라고 인사할 거야?','smile','yeoni',{transform:'human'}),
  original(97,'neo','smile')
 ],
 night:[
  line(pig,'영냥아, 우리 이번엔 돈 빌리지 말자. 그러면 내일 아침은 뭘 먹지?','normal',cat,{bg:'atelier_dark',sound:'cup'}),
  line(cat,'장부대로라면 물이다.'),
  line(pig,'꿀악! 그럼 오늘 저녁은?','surprised'),
  line(cat,'……둘이 나눠 먹을 빵은 남겨 뒀다.'),
  line(pig,'(반으로 자른 빵에 큰 쪽이 내 접시에 있다.)','smile'),
  line(pig,'영냥아, 달력 좀 봐. 내가 빵 그림 그려 둔 칸 말이야.','normal',cat,{inspect:'calendar'}),
  line(cat,'휴업 딱지다. 청토끼 용역들이 골목의 가게마다 붙이고 있다.','normal',pig,{bg:'river_night',sound:'clock',eclipse:true}),
  line(pig,'내일도 오시랬는데… 손님이 이걸 보면 그냥 돌아가시잖아!','surprised',cat,{eclipse:true}),
  line(cat,'상인회에서 사람을 보냈다. 문틈에 편지도 끼어 있군.','normal',pig,{bg:'atelier_dark',sound:'door',inspect:'letter'}),
  line(pig,'내일도 여기서 따뜻한 차를 마실 수 있을까요?','letter',cat,{paper:true}),
  line(pig,'창가에 앉던 손님 글씨야. 처음 계산하던 날에도 내일 또 오겠다고 하셨는데.','letter',cat,{paper:true}),
  line(cat,'저 파란 귀가 보이나? 네 빵 그림이 있는 달력까지 떼어 가는군.','normal',pig,{bg:'river_night'}),
  line(pig,'나 저 손님한테 내일 또 오라고 했어. 문 열어 놓겠다고.'),
  line(cat,'상인회가 우리에게 골목을 맡기고 싶다는군. 저 녀석들이 카페 앞까지 왔다.'),
  line(pig,'가게 문은 루나가 봐 준대. 영냥아, 우리도 나가 볼까?','smile')
 ],
 return:[
  line('luna','연이 언니! 상인회에서 딱지를 다 떼고 꽃등도 켰대!','smile',pig,{bg:'atelier_lit',sound:'tick'}),
  line('luna_sis','괜찮아요, 빵은 아직 따뜻해요. 두 분 자리도 비워 뒀어요.','smile',pig,{sound:'cup'}),
  line(cat,'빵 그림은 찾아왔다. 뒷면이 깨끗하군.'),
  line(pig,'그럼 여기에 답장을 쓸래.','smile',cat,{inspect:'reply'}),
  line(pig,'내일도 창가에 앉으세요. 따뜻한 차와 함께 기다릴게요.','letter',cat,{paper:true}),
  line(cat,'딸깍. 아까 용역들이 오븐을 뜯으려던 소리와 똑같군.','normal',pig,{sound:'knock'}),
  line(pig,'문이 비뚤어졌어! 옆집 오븐도 당했다니까 윤달 아저씨한테 같이 가자.','smile')
 ]
};
const names={opening:'강가의 작은 창',night:'꽃등 상인회의 부탁',return:'창가의 답장'};
const actions={ledger:'장부 펼치기',calendar:'달력 살피기',letter:'편지 열기',reply:'답장 쓰기'};
const icons={
 ledger:'<img src="assets/illustrated/ui/debt_ledger.webp" alt="">',
 calendar:'<span class="dates"><b>오늘</b><b>내일'+bread+'</b></span>',
 letter:'<span class="envelope"><i class="cup-ring"></i></span>',reply:'<span class="envelope"><i class="cup-ring"></i></span>'
};
const mark=()=>readMark(localStorage);
const save=m=>writeMark(localStorage,m);
const reduced=()=>localStorage.getItem(key+'.reduce')==='1'||matchMedia('(prefers-reduced-motion: reduce)').matches;
export const arriving=()=>mark()?.part==='arrival'&&new URLSearchParams(location.search).get('story')==='arrival';
export function attach(state){
 return arriving()&&state.meta.devData&&save({owner:state.meta.createdAt,part:'cafe',index:0,...(mark()?.quick?{quick:true}:{})});
}
export function paid(state){
 const m=mark();
 if(m?.owner!==state.meta.createdAt||m.part!=='cafe'||m.paid||!seatedPayment(state))return;
 if(!save({...m,paid:true}))return;
 cue('letter');windowNote('루나', '연이 언니, 창가 손님이 내일도 저기 앉아도 되냬!');
}
function windowNote(who,text){
 const note=document.createElement('aside');
 note.className='window-note';note.setAttribute('role','status');
 note.innerHTML='<i class="cup-ring"></i><b>'+who+'</b> '+text;
 document.body.append(note);setTimeout(()=>note.remove(),4800);
}
export function nextMorning(state){
 const m=mark();
 if(!m||m.owner!==state.meta.createdAt||m.part!=='done'||m.morning)return;
 if(save({...m,morning:true}))windowNote('루나','연이 언니, 창가에 연꽃 잔 놓았어. 답장 보고 오시면 바로 보일 거야!');
}
export function fieldBook(title){return bookFor(null,null,title)}
function bookFor(part,m,field){
 let root,prop,modal,speed,sheet;
 const face='expedition/yeoni_letter';
 loadAssetImages(undefined,{keys:[face]}).then(keys=>{if(keys.includes(face))sheet=imageFor(face)});
 const speeds=[32,15,0],labels=['보통','빠르게','즉시'];
 let rate=Math.max(0,speeds.indexOf(Number(localStorage.getItem(key+'.text')??32)));
 return {
  index:m?.index||0,reduce:reduced(),get speed(){return speeds[rate]},get blocked(){return modal?.open},
  portrait(canvas,who,mood,time,speaking){
   if(who!==pig)return false;
   if(!sheet)return false;
   const pose=mood==='letter'?2:mood==='smile'?3:0;
   const frame=this.reduce||pose===2?pose:time%4270<145?1:speaking&&pose!==2&&time%410<155?(pose===3?0:3):pose;
   if(canvas.dataset.face!==String(frame)){
    canvas.dataset.face=frame;
    const ctx=canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(sheet,frame*480,0,480,576,0,0,canvas.width,canvas.height);
   }
   return true;
  },
  mount(el){
   root=el;root.classList.add('postcard');root.classList.toggle('quiet',this.reduce);
   root.insertAdjacentHTML('beforeend','<div class="folio"></div><dialog class="skip-letter"><h2>이 장면을 건너뛸까요?</h2><p>원정 기록에서 다시 읽을 수 있어요.</p><button>계속 읽기</button><button>건너뛰기</button></dialog>');
   prop=root.querySelector('.folio');modal=root.querySelector('dialog');
   modal.onclick=e=>e.stopPropagation();
   speed=document.createElement('button');speed.dataset.nv='speed';speed.textContent=labels[rate];speed.title='대화 속도';
   root.querySelector('.nv-tools').prepend(speed);
  },
  transformSound(phase){cue(phase==='rise'?'charge':'unlock')},
  changeSpeed(){rate=(rate+1)%3;localStorage.setItem(key+'.text',speeds[rate]);speed.textContent=labels[rate];cue('paper')},
  show(b,index){
   if(m)save({...m,index});
   const name=b.inspect;
   root.classList.toggle('ink-moon',!!b.eclipse);
   root.classList.toggle('inspecting',!!name);
   prop.innerHTML='<div class="chapter-name">'+(field||names[part])+'</div>'+
    (name?'<button data-nv="inspect">'+icons[name]+'<strong>'+actions[name]+'</strong></button>':b.eclipse?'<i class="waxing"></i>':part==='night'&&index===11?'<div class="ink-run">'+bread+'</div>':'');
   if(b.sound)cue(b.sound);
   if(!field)scoreScene(part==='night'?(index>=6?'anomaly':'prologue'):part==='return'?'return':'prologue');
  },
  hint(){prop.querySelector('button')?.focus({preventScroll:true})},
  inspect(b){cue(b.inspect==='letter'?'letter':'paper');root.querySelector('.nv-box').focus({preventScroll:true})},
  confirm(done){
   if(field)return done();
   modal.querySelector('button').onclick=()=>modal.close();
   modal.lastElementChild.onclick=()=>{modal.close();done()};modal.showModal();
  },
  destroy(){root.classList.remove('postcard','quiet','inspecting','ink-moon')}
 };
}
export function readChapter(part,done,m=null){
 if(novelActive()||!Object.hasOwn(chapters,part))return;
 let beats=chapters[part];
 // 강가에서 루나를 안아 준 뒤 장부와 영냥이의 대화에서도 같은 모습을 유지한다.
 if(part==='opening')beats=beats.map((b,i)=>i>=2&&b.l.startsWith(pig+':')?{...b,l:'yeoni:normal'}:b);
 if(part!=='opening'){
  const context=m||mark();
  beats=beats.map((b,i)=>({...b,t:windowText(part,i,context)??b.t}));
 }
 playNovel(beats,{duo:true,book:bookFor(part,m),onEnd:done});
}
export function begin(){
 if(!save({part:'opening',index:0}))throw Error('책갈피를 저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.');
 continueOpening();
}
export function continueOpening(){
 readChapter('opening',()=>{
  if(!save({part:'arrival',index:0})){alert('저장 공간이 부족해요. 원정 기록을 확인해 주세요.');return}
  location.replace('/?dev=1&visit=home&story=arrival');
 },mark());
}
export function firstRequest(beats,state){
 const {level,shifts}=routes[0];
 const hint=trained(state,0)?'외출에서 주민 방어 의뢰를 열어 보세요. 타이틀에서 꽃등 모의전도 연습할 수 있어요.':
  '연이 Lv.'+level+'와 영업 '+shifts+'회를 채우면 외출에서 첫 원정을 떠날 수 있어요.';
 return [...beats.slice(0,-1),
  {s:'nar',t:'문 밑으로 꽃등 상인회의 봉투가 쏙 들어왔다. 봉투 귀퉁이에는 작은 등불이 그려져 있었다.'},
  {s:'luna',t:'언니, 첫 의뢰야! 골목을 지켜 주면 사례금을 주신대.'},
  {s:'yeoni',t:'그럼 오늘은 빚도 조금 더 갚고, 이웃들한테 따뜻한 차도 한 잔씩 돌리자.'},
  {s:'sys',t:hint},
  {s:'sys',t:'거점 방어전에서는 동료를 배치해 배달길을 지켜요. 카페로 돌아오면 영업을 이어 가요.'}];
}
export function huntIntro(beats){
 const scene=beats.slice();
 if(mark()?.part==='done')scene[1]={...scene[1],t:'답장을 문에 끼워 놓고 돌아온 연이는 매출 장부를 펼쳤다. 빚 1억의 동그라미들은 여전히 사이가 좋았다.'};
 scene.splice(-4,4,
  line(cat,'식기 전에 먹고 가겠다. 준비가 되면 나를 불러라.'),
  {s:'sys',t:'달빛 사냥터가 열렸어요. 카페의 네오에게 말을 걸어 출발을 준비하세요.'},
  {s:'sys',t:'영냥이는 게임 속 하루에 한 번 사냥을 떠날 수 있어요. 출발할 때 행동력 1을 써요.'});
 return scene;
}
export function interlude(state,refresh,saveBeforeLeaving){
 const m=mark();if(!m)return false;
 if(document.querySelector('.departure[open]'))return true;
 if(m.owner!==state.meta.createdAt)return false;
 let won=false;
 if(m.part==='journey'||m.part==='cafe')try{won=!!JSON.parse(localStorage.getItem(key))?.career?.wins?.garden}catch{}
 if(won&&m.part==='cafe'){
  save({...m,part:'done',index:0,morning:true,direct:true});return false;
 }
 if(m.part==='cafe'&&!routeAccess(state).open)return false;
 if(m.quick&&m.part==='cafe'&&state.mode==='prep'&&state.stats.shiftsCompleted){
  save({...m,part:'journey',index:0});
  windowNote('루나','언니, 창가에 앉고 싶다는 편지야. 상인회도 청토끼를 막아 달라고 부탁했어!');
  return false;
 }
 const part=nextScene(m,state,won);if(!part)return false;
 const here=m.part===part?m:{...m,part,index:0};
 readChapter(part,()=>{
  const out=part==='night';
  save({...here,part:out?'journey':'done',index:0});
  if(!out){scoreScene('cafe');refresh();return}
  const dialog=document.createElement('dialog');dialog.className='skip-letter departure';
  dialog.innerHTML='<h2>꽃등 상인회의 부탁</h2><p>청토끼 용역이 상점 입구를 막았어요. 지금은 카페에 남아도 돼요. 나중에 주민 방어 의뢰에서 출발할 수 있어요.</p><button>카페에 남기</button><button>꽃등 마을로</button>';
  document.body.append(dialog);
  dialog.onclose=()=>{dialog.remove();scoreScene('cafe');refresh()};
  dialog.querySelector('button').onclick=()=>dialog.close();
  dialog.lastElementChild.onclick=()=>{
   if(!saveBeforeLeaving()){
    dialog.querySelector('p').textContent='카페를 저장하지 못했어요. 카페에 남아 저장 상태를 확인한 뒤 주민 방어 의뢰에서 출발해 주세요.';
    return;
   }
   location.assign('/lab.html?dev=1&stage=world&at=garden');
  };
  dialog.showModal();
 },here);
 return true;
}
