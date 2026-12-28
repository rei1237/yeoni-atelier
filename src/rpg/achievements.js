import {trials} from './companion-trials.js';
import {levels,tracks,progress,newCareer} from './career.js';

// 카페에서 영입 직후 앨범을 열어도 다음 출전 명단을 보여 준다. 초기값을 구버전 원정으로 읽지 않는다.
export function albumCareer(s,saved){
 const initial=saved?.gear&&Array.isArray(saved.points)?saved:{...newCareer(),storyCrew:true,wins:saved?.wins||{}};
 const roster=progress(initial,{type:'story',cafe:s});
 return progress(roster,{type:'sync',cafe:s});
}

const count=o=>Object.keys(o||{}).length;
const badge=(title,hint,value,total=1)=>({title,hint,value:Math.min(total,Math.max(0,Number(value)||0)),total,earned:value>=total});
const section=(name,art,bonus,secret,goals)=>({name,art,bonus,secret,goals,count:goals.filter(g=>g.earned).length});

// 엽서, 메달과 숨은 장면은 카페의 정산 내역 및 원정 수첩에서 매번 계산한다.
export function honorsBook(s,p={},book){
 const rewards=s?.ledger?.rewards||{},keys=Object.keys(rewards),receipts=prefix=>keys.filter(k=>k.startsWith(prefix)).length;
 const stats=s?.stats||{},garden=s?.farm||{},journal=garden.journal;
 const songs=Object.values(s?.encores||{}),stamps=Object.values(s?.guestStamps||{}).filter(v=>v>0);
 const defense=receipts('defense:')+keys.filter(k=>k.startsWith('tactics:')&&rewards[k]?.won&&!rewards[k].practice).length;
 const pages=[
  section('카페','pantry/yeoni_moon_latte','영업을 마치면 원정대 최대 HP가 자라요.',
   ['장부의 뒷면','영업을 마친 뒤 루나가 장부를 뒤집었다. 밀린 외상 대신 작은 귀 두 개와 그 사이에 끼운 꽃 한 송이가 그려져 있었다.'],[
    badge('첫 마감','정규 영업 마치기',stats.shiftsCompleted),
    badge('단골의 자리','주문한 음식 내기',stats.served,50),
    badge('약속을 지키는 가게','서로 다른 영업 약속 달성',stamps.length,3),
    badge('가벼워진 봉투','빚 상환',stats.repayCount,3)]),
  section('농장','objects/harvest_basket','수확한 작물이 도시락으로 이어져요. 수확 실적은 도시락 효과를 높여요.',
   ['창가의 화분','수확 바구니 맨 아래에서 꼬리가 말린 종이 한 장이 나왔다. 영냥이가 그려 둔 햇볕 잘 드는 창가 지도였다.'],[
    badge('흙 묻은 앞치마','첫 수확',garden.harvests),
    badge('두 바구니 가득','열두 번 수확',garden.harvests,12),
    badge('산책자의 눈','농장 풍경 발견',count(journal?.found),3),
    badge('시식회 초대장','간식 시식 엽서 받기',count(journal?.cards),3)]),
  section('달빛 사냥','skills/crescent','처치한 적이 쌓이면 원정 공격력이 오르고 공방에 쓸 광석이 모여요.',
   ['세 발짝 뒤','영냥이 발자국 옆으로 둥근 발자국이 따라왔다. 돌아올 때는 어째서인지 두 줄이 나란했다.'],[
    badge('첫 사냥','적 처치',s?.hunter?.kills,10),
    badge('숲의 길잡이','적 처치',s?.hunter?.kills,200),
    badge('보스의 흔적','사냥 단계 첫 승리 기록',receipts('stage:'),3),
    badge('고요한 발걸음','체력 70% 이상으로 단계 완료',receipts('moonwalk:'))]),
  section('공연','objects/record_player','공연을 마치면 원정대 사기가 오르고 회심 확률이 높아져요.',
   ['한 박자 늦은 박수','모두 집에 간 줄 알았는데, 마지막 박수는 주방에서 들려왔다. 밀가루를 털던 루나 언니가 살짝 고개를 내밀었다.'],[
    badge('막이 오르면','정식 공연 마치기',receipts('performance:')),
    badge('이어진 열두 음','한 공연에서 12콤보 달성',songs.some(x=>x.marks?.[0])),
    badge('흔들림 없이','한 공연에서 정확도 85% 달성',songs.some(x=>x.marks?.[1])),
    badge('빈틈없는 무대','한 공연에서 실수 없이 완주',songs.some(x=>x.marks?.[2]))]),
  section('마을 방어','objects/fire_lantern','거점을 지키면 원정 방어력이 올라요. 연습은 실적에 들어가지 않아요.',
   ['문패의 뒷자리','등불을 닦다가 작은 서명을 발견했다. 문을 지킨 이들이 돌아가며 그린, 제각각 다른 모양의 별이었다.'],[
    badge('첫 당번','거점 방어 승리',defense),
    badge('믿음직한 이웃','거점 방어 승리',defense,5),
    badge('창가의 약속','서로 다른 지명 정산',count(s?.ledger?.tips),5),
    badge('늘어난 식탁','새 동료 영입',stats.recruited,3)]),
  section('원정','skills/bolt','첫 주민 의뢰를 마치고 귀환하면 카페에서 다음 영업에 쓸 보급 상자를 받아요.',
   ['의자 하나 더','마지막 편지에는 주소가 없었다. 봉투를 연 연이는 계산대 옆에 작은 의자를 끌어다 놓았다. 이제 네 자리도 생겼어.'],[
    badge('꽃등의 불씨','서로 다른 전장 승리',count(p.wins),3),
    badge('세 개의 별','한 전장에서 별 셋 모으기',book.stars.complete),
    badge('같은 길 다른 기억','동료 인연 임무 완료',count(p.trials),3),
    badge('함께한 계절','모든 동료 인연 임무 완료',count(p.trials),trials.length)])
 ];
 const countDone=pages.reduce((n,page)=>n+page.count,0);
 const lv=levels(p.points||[0,0,0,0,0]);
 return {pages,count:countDone,total:pages.reduce((n,page)=>n+page.goals.length,0),
  growth:tracks.map(([label],i)=>label+' '+lv[i]).join(' · ')};
}
