// 첫 방문에는 한 가지 동작만 앞에 둔다. 같은 자리에서 펼쳐 다시 읽는다.
import {expeditionKey} from './bookmark.js';
const pages={
 map:['원정 지도','지도에서 갈 곳을 고르고 아래 설명을 봐라.','깃발은 생활 거점, 칼은 전장이다. 지도를 끌거나 두 손가락으로 확대해라. 전체 지역에서 다른 권역으로 건너갈 수 있다.'],
 prep:['출전 준비','먼저 출전 순서에서 한 명을 골라라.','대기 동료를 누르면 교대한다. 말 걸기로 인사를 나눠 봐. 발을 디딜 곳은 시작 위치에서 고르면 돼.'],
 support:['부대 성장','어느 활동이 부족한지 다음 단계까지 남은 실적을 봐라.','이동을 누르면 그 활동으로 간다. 활동 후 지도를 다시 열면 실적이 반영된다.'],
 forge:['장비 강화','동료를 고르고 장비 옆의 다음 수치를 봐라.','보유한 광석 안에서 한 단계씩 올린다. 이미 시작한 전투에는 새 장비가 적용되지 않는다.'],
 camp:['야영지 인연','같이 싸울 두 사람의 대화를 골라라.','대화를 마친 뒤 다음 출전부터 상하좌우로 붙여 세워라. 여러 동료와 붙어도 가장 높은 한 쌍만 센다.'],
 lookout:['오늘의 축복','카드를 읽고 이번에 필요한 효과 하나를 골라라.','오늘 선택은 바꿀 수 없다. 선택한 뒤 새로 출전할 때부터 적용된다. 카페 수첩은 아래에서 열 수 있다.'],
 home:['아틀리에','카페에서 영업을 준비하거나 생활 활동을 골라라.','영업 중에는 자리를 비울 수 없다. 결산을 마치면 카페 입구에서 원정 지도를 다시 펼쳐라.'],
 log:['원정 기록','읽은 편지와 전장별 최고 난이도를 확인해라.','장면을 다시 읽어도 저장된 영업이나 전투는 바뀌지 않는다.']
};
export function guideCard(id){
 const [name,tip,more]=pages[id],key=expeditionKey+'.guide.'+id;
 const open=id!=='prep'&&!localStorage.getItem(key);
 if(open)localStorage.setItem(key,'1');
 return '<details class="field-note" data-tip="'+id+'" '+(open?'open':'')+'><summary><img src="assets/illustrated/badges/neo_cat.webp" alt="">'+name+' 안내</summary><p><strong>'+tip+'</strong> '+more+'</p></details>';
}
export function rememberGuide(e){
 const id=e.target.closest?.('.field-note')?.dataset.tip;
 if(id&&Object.hasOwn(pages,id))localStorage.setItem(expeditionKey+'.guide.'+id,'1');
}
