// 동네 손님의 소개. 소문은 영업 준비 중에 모으고 팁은 실제 계산에서만 받는다.
const notes={
 farm:['농장','“밭에서 일하다가 갓 딴 재료를 가져가는 걸 봤거든요. 무슨 메뉴가 될지 궁금해서요.”'],
 hunt:['사냥터','“숲길에 서 있던 녀석들을 쫓아 준 게 여기 식구들이라면서요? 덕분에 해 지기 전에 왔어요.”'],
 stage:['공연','“여기서 들은 노래가 자꾸 맴돌아서요. 다음엔 친구랑 맨 앞에 앉아도 될까요?”'],
 route:['배달길','“배달은 늘 뒷문으로 다녔는데, 오늘은 손님으로 들어오네요. 창가 자리 비었나요?”']
};
export function recommend(state,source){
 if(Object.hasOwn(notes,source)&&source!=='route')(state.wordOfMouth??={})[source]=true;
}
export const routeGuests=level=>2*[1,5,10,15,20].filter(n=>level>=n).length;
export function referrals(state){
 const sources=['farm','hunt','stage'].filter(k=>state.wordOfMouth?.[k]);
 const route=routeGuests(state.defenseProgress?.highest||0);
 const limit=route+sources.length*2;
 if(!limit)return null;
 if(route)sources.push('route');
 return {sources,limit,count:0,tips:0};
}
export function referralNote(r,day){
 if(!r?.sources?.length)return '';
 return notes[r.sources[(day-1)%r.sources.length]]?.[1]||'';
}
export function referralPreview(state,detail=false){
 const r=referrals(state);
 if(!r)return '';
 const from=r.sources.map(k=>notes[k][0]).join(' · ');
 return detail?from+'에서 가게를 소개해 줬어요. 처음 '+r.limit+'건은 계산 금액의 20%를 팁으로 받아요. 한 번에 최대 120G예요.':'소개 손님 '+r.limit+'팀 · 팁 20%';
}
export function referralTip(shift,bill){
 const r=shift?.referrals;
 if(!r||r.count>=r.limit||!(bill>0))return 0;
 const tip=Math.min(120,Math.floor(bill/5));
 if(!tip)return 0;
 r.count++;
 r.tips+=tip;
 shift.baseTips+=tip;
 return tip;
}
