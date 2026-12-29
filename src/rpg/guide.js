// 첫 방문에는 한 가지 동작만 앞에 둔다. 같은 자리에서 펼쳐 다시 읽는다.
import {expeditionKey} from './bookmark.js';
const pages={
 map:['원정 지도','전장을 누르면 적이 어디에 있는지 보인다.','깃발은 쉬어 갈 곳이고, 칼은 싸울 곳이다. 다음 길은 이야기 목록에서 찾으면 돼.'],
 prep:['출전 준비','먼저 출전 순서에서 한 명을 골라라.','대기 동료를 누르면 교대한다. 말 걸기로 인사를 나눠 봐. 발을 디딜 곳은 시작 위치에서 고르면 돼.'],
 support:['부대 성장','어느 활동이 부족한지 다음 단계까지 남은 실적을 봐라.','이동을 누르면 그 활동으로 간다. 활동 후 지도를 다시 열면 실적이 반영된다.'],
 forge:['장비 강화','한 단계씩 올리거나 원하는 단계를 골라라.','여러 단계를 한 번에 올려도 광석은 똑같이 든다. 능력치와 비용을 확인하고 강화해라. 새 장비는 다음 출전부터 적용된다.'],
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
