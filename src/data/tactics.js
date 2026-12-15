// 방어 의뢰판 전용 임시 수치. 좌표는 전장 좌상단에서 오른쪽·아래로 증가한다.
export const CLOCK = { step:100, dp:13, maxDp:28, recover:13, refund:.5, cooldown:55, surcharge:2, surchargeCap:6, enemyCap:20, effectCap:24 };
export const DIRECTIONS = { north:[0,-1], east:[1,0], south:[0,1], west:[-1,0] };
const points = text => text.split(' ').map(pair=>({x:+pair[0],y:+pair[1]}));
function field(name, subtitle, tile, routes, high, color){
  return {name,subtitle,tile,routes:routes.map(points),high:points(high),color,w:7,h:6};
}
export const MAPS = {
  cafe:field('카페 앞 방어선','첫 무리는 왼쪽으로 와요. 두 번째부터 양쪽 길을 살피세요.','hunt_garden',['00 01 11 21 22 23 33 43 44 45','60 61 51 41 42 43 44 45'],'10 12 31 32 34 54','#89966f'),
  forest:field('달빛 사냥터 숲길','두 길이 굽은 나무 아래에서 만나요','hunt_ruins',['00 01 11 12 22 32 33 34 35','60 61 51 52 42 32 33 34 35'],'21 41 13 53 24 44','#72645b'),
  garden:field('달빛 정원','정원 양쪽 문에서 동쪽 정자로 향해요','hunt_heukwol',['00 01 02 12 22 23 33 43 44 54 64','05 15 25 24 34 44 54 64'],'03 13 21 32 35 45 53 55 63','#545977')
};
export const ENEMIES = {
  shambler:{name:'청토끼',sheet:'rabbit1',hp:19,move:10,power:3,role:'접근',hint:'길목의 방책으로 저지하세요.'},
  runner:{name:'굶주린 청토끼',sheet:'rabbit1',hp:12,move:6,power:2,role:'침투',hint:'첫 굽이에 공격 범위를 겹치세요.'},
  brute:{name:'변이 청토끼',sheet:'rabbit2',hp:44,move:13,power:6,role:'중장',hint:'전열 뒤에 지속 화력을 두세요.'},
  spitter:{name:'산성 토사체',sheet:'rabbit2',hp:24,move:10,power:4,reach:2,role:'원거리',hint:'두 칸 안의 후열에 산성탄을 쏴요.'},
  splitter:{name:'기생 숙주',sheet:'rabbit3',hp:38,move:11,power:5,role:'분열',hint:'쓰러지면 굶주린 청토끼 셋이 나와요.'},
  gunner:{name:'탄환 사냥꾼',sheet:'rabbit3',hp:30,move:10,power:3,reach:3,role:'사격',hint:'후열에 세 발을 쏴요. 루나의 정밀 사격으로 먼저 끊으세요.'},
  hulk:{name:'사슬 도살자',sheet:'rabbit3',hp:65,move:14,power:8,role:'중장',hint:'느린 동안 화력을 모으고 방책을 교대하세요.'},
  boss1:{name:'길목 경비 청토끼',sheet:'boss-01',hp:124,move:13,power:8,boss:true,role:'보스',hint:'돌진 예고 뒤 전방 두 칸을 압박해요. 돌진 뒤에는 잠시 멈춰요.'}
};
export const PIECES = {
  neo:{name:'영냥이',actor:'neo_cat',role:'광역 술사',tile:'high',cost:7,hp:38,range:3,power:8,every:12,block:0,damage:'월광',skill:'초승달 파동',passive:'착탄점 주변 밀집 공격',branches:['파동 제어','집중 월광']},
  yeoni:{name:'꽃돼지 연이',actor:'yeoni_pig',role:'회복·둔화',tile:'high',cost:5,hp:32,range:3,power:2,heal:5,every:11,block:0,damage:'연꽃',skill:'연꽃의 숨결',passive:'범위 안에서 체력이 가장 낮은 아군 우선',branches:['연꽃 회복','꽃잎 결속']},
  seohanbi:{name:'서한비',actor:'seohanbi_tiger',role:'전열 수호',tile:'road',cost:6,hp:80,range:1,power:5,every:9,block:2,damage:'근접',skill:'흑월 수호',passive:'저지한 적은 방향에 관계없이 반격',branches:['수호 방벽','흑월 반격']},
  luna:{name:'루나',actor:'luna',role:'정밀 사수',tile:'high',cost:6,hp:26,range:3,power:9,every:14,block:0,damage:'정밀',skill:'별빛 조준',passive:'사격 적·정예 우선',branches:['긴 조준','속사']},
  yun:{name:'윤달',actor:'yun@yun_garden',role:'전열 장인',tile:'road',cost:5,hp:64,range:1,power:5,every:10,block:2,damage:'근접',skill:'황금 결계',passive:'적 둘 저지 · 기술로 자신과 인접 아군에 보호막 12',branches:['담금질','금빛 일격']},
  museong:{name:'무성',actor:'museong',role:'깃털 술사',tile:'high',cost:7,hp:30,range:3,power:6,every:13,block:0,damage:'그림자',skill:'까마귀 소용돌이',passive:'깃털로 둔화 · 기술로 표적 주위 한 칸을 공격하고 일반 적을 1초 멈춰요',slow:12,branches:['긴 그림자','날 선 깃']},
  moka:{name:'모카',actor:'moka',role:'박자 지원',tile:'high',cost:5,hp:32,range:2,power:3,every:10,block:0,damage:'음파',skill:'한 박자 더',passive:'체력이 낮은 동료부터 회복 · 기술로 범위 안 다른 동료 기술 대기 3초 단축',heal:4,branches:['따뜻한 화음','빠른 장단']},
  barrier:{name:'달빛 방책',object:'bamboo',role:'저지 시설',tile:'road',cost:3,hp:46,range:0,power:0,every:10,block:2,damage:'방어',passive:'두 적을 제자리에 붙잡아요'},
  lantern:{name:'수호 등불',object:'moon_lamp',role:'지원 사격',tile:'high',cost:4,hp:28,range:2,power:5,every:10,block:0,damage:'등불',passive:'사방의 적에게 등불탄을 쏴요'},
  bell:{name:'경계 종',object:'silver_bell',role:'감속 시설',tile:'high',cost:4,hp:24,range:2,power:2,every:15,block:0,damage:'음파',passive:'명중한 적의 다음 이동을 늦춰요'}
};
export const isHero = id => !!PIECES[id]?.actor;
export const distance = (a,b) => Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
export function terrain(mapId,x,y){
  const m=MAPS[mapId], same=p=>p.x===x&&p.y===y;
  if(!m||!Number.isInteger(x)||!Number.isInteger(y)||x<0||x>=m.w||y<0||y>=m.h)return 'void';
  if(m.routes.some(r=>same(r[0])))return 'entry';
  if(same(m.routes[0].at(-1)))return 'exit';
  if(m.routes.some(r=>r.some(same)))return 'road';
  return m.high.some(same)?'high':'rock';
}
export function upgradeCost(rank){return (rank+1)*420;}
export const MAX_RANK=4;
export function stats(id,training={}){
  const p={...PIECES[id]},rank=Math.min(MAX_RANK,training.rank||0);
  if(!rank)return p;
  if(id==='neo'){
    if(training.branch===1)p.power+=rank*2;
    else {p.slow=rank*2;p.radius=1+Math.floor(rank/4);}
  }else if(id==='yeoni'){
    if(training.branch===1)p.slow=rank*3;
    else p.heal+=rank*2;
  }else if(id==='seohanbi'){
    if(training.branch===1)p.power+=rank*2;
    else {p.hp+=rank*12;p.block+=Math.floor(rank/3);}
  }else if(id==='yun'){
    if(training.branch===1)p.power+=rank*2;
    else p.hp+=rank*11;
  }else if(id==='museong'){
    if(training.branch===1)p.power+=rank*2;
    else p.slow+=rank*3;
  }else if(id==='moka'){
    if(training.branch===1)p.every-=rank;
    else p.heal+=rank*2;
  }else if(id==='luna'){
    if(training.branch===1)p.every-=rank;
    else {p.range+=Math.floor((rank+1)/2);p.power+=rank;}
  }
  return p;
}
export const rewardBase = level=>150+35*level;
export const firstBonus = level=>Math.floor(rewardBase(level)*.6);
export function scheduleFor(level,mapId,rng){
  const routes=MAPS[mapId].routes.length;
  const waves=[['shambler','shambler','shambler'],['runner','shambler','runner','shambler'],['brute','shambler','runner','shambler']];
  if(level>=2)waves[0].push('runner');
  if(level>=3){waves[0].push('brute');waves[1].push('brute','runner');}
  if(level>=4)waves[1].unshift('spitter');
  if(level>=5)waves[2].push('boss1');
  if(level>=7)waves[0].unshift('splitter');
  if(level>=10)waves[1].unshift('gunner');
  if(level>=13)waves[2].unshift('hulk');
  if(level>=8)waves.push(['brute','runner',level>=10?'gunner':'spitter','runner','splitter',level>=15?'boss1':'brute']);
  // 중반에는 한쪽 방책을 붙드는 동안 반대편에서 새는 적을 다루는 연습을 한다.
  if(level>=7&&level<=14){
    waves[1].splice(2,0,'brute','runner');
    if(level>=9)waves[2].splice(1,0,'splitter','runner','runner','runner');
    if(level>=11)waves[3].splice(1,0,'runner','brute','splitter');
  }
  if(level>=17)waves[3].splice(2,0,'hulk','runner','spitter');
  let at=24; const schedule=[];
  waves.forEach((wave,index)=>{
    for(const [i,id] of wave.entries()){
      const lane=mapId==='cafe'&&!index?0:(i+index)%routes;
      schedule.push({at,wave:index+1,id,lane,elite:level>=6&&index>=2&&i===0&&id!=='boss1'});
      // 중반은 짧은 협공, 후반은 3번째 무리와 마지막 증원 사이에 재배치 시간을 둔다.
      const interval=level>=17?19:24-Math.floor(level/3);
      const pair=level>=7&&level<=14&&index>0&&i>=1&&i<=4;
      at+=(pair?8:interval)+(rng?Math.floor(rng()*4):0);
    }
    at+=48+(level>=17&&index===2?[8,26,28,11][level-17]:0);
  });
  return schedule;
}

// 첫 사냥 귀환 이야기를 읽은 뒤에만 좀비 편으로 넘어간다. 기존 진행 중인 전투는 원래 편성을 보존한다.
export const invasion=state=>state.ledger.story['ev:return']?'zombies':'shadows';
const shadows={
 shambler:['먹빛 손','shade_hand'],runner:['그늘 날개','shade_bat'],brute:['태엽 파수꾼','clock'],
 spitter:['잉크 방울','shade_hand'],splitter:['갈라진 태엽','clock'],gunner:['그늘 사수','shade_bat'],
 hulk:['종탑지기','clock'],boss1:['멈춘 시계','clock']
};
export function threat(chapter,id){
 const foe=ENEMIES[id];
 if(chapter!=='shadows')return {...foe,name:id==='shambler'?'청토끼 좀비':foe.name};
 const [name,form]=shadows[id];
 return {...foe,name,form,hint:id==='splitter'?'쓰러지면 그늘 날개 셋으로 갈라져요.':foe.hint};
}
export function dispatchLine(chapter,wave){
 const night=chapter==='shadows';
 return (night?[
  '루나　저 그림자, 빵 냄새를 따라와!　영냥이　빵은 두고 문부터 지켜.',
  '영냥이　양쪽에서 온다. 길이 합쳐지는 곳에 방책을 세워.',
  '루나　저 시계, 아까부터 마감 시간이야.　연이　손님들 돌아가실 때까지만 버텨 줘.',
  '영냥이　몰려오는군. 모일 때까지 종을 아껴.'
 ]:[
  '루나　사냥터에서 떼어 낸 줄 알았는데… 청토끼 좀비들이 빵가루를 따라왔어!',
  '영냥이　양쪽 다 발자국이다.　루나　그럼 빵은 누가 지켜?　영냥이　넌 일단 내려놔.',
  '연이　저 아이들, 종이 울리면 걸음을 멈춰요.　영냥이　좋아. 한데 모였을 때 울려.',
  '루나　또 갈라져!　영냥이　방책 앞을 노려. 작은 놈들이 먼저 빠져나간다.'
 ])[wave-1];
}
