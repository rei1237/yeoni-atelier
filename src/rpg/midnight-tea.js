// 무대 뒤의 짧은 주문 퍼즐. 실제 재료와 손님, 영업 시간에는 닿지 않는다.
export const pantry=[
 ['white_lotus','백련'],['dream_honey','꿈꿀'],['honey_peach','복숭아'],['star_leaf','별잎'],['gold_cinnamon','계피']
];
export const orders=[
 {who:'루나',face:'luna',clue:'하얀 연꽃을 먼저 띄워 줘. 달콤한 꿀은 맨 끝에, 그 사이엔 별을 닮은 잎 한 장!',
  answer:[0,3,1],dish:'luna_crescent_latte',reply:'언니 잔도 따로 남겼어. 오늘은 나도 언니가 앉을 때까지 기다릴래.'},
 {who:'영냥이',face:'neo_cat',clue:'복숭아가 먼저다. 계피는 과일 다음, 꿀 바로 앞에 두어라.',
  answer:[2,4,1],dish:'moon_milk_tea',reply:'…단맛은 필요 없다고 한 적 없는데. 한 숟갈만 더 부탁한다.'},
 {who:'연이',face:'yeoni_pig',clue:'별이 먼저 떠야 꽃이 피고, 꽃이 진 자리엔 복숭아가 열려. 내 잔은 그 순서야.',
  answer:[3,0,2],dish:'yeoni_moon_latte',reply:'꿀악! 계산대 밑에 네 몫도 있었어. 오늘 마지막 손님은 너였네.'}
];
export function advanceTea({index,picked},op,arg){
 const order=orders[index];
 if(op==='again'||!order)return {index:0,picked:[]};
 const done=picked.length===order.answer.length;
 if(op==='next'&&done)return {index:index+1,picked:[]};
 if(op==='pick'&&!done&&Number.isInteger(arg)&&pantry[arg]){
  if(order.answer[picked.length]!==arg)return {index,picked,miss:true};
  return {index,picked:[...picked,arg]};
 }
 return {index,picked};
}
export function teaPage(state,button,kept){
 const {index,picked,miss}=state,order=orders[index];
 const icon=id=>'<img alt="" src="assets/illustrated/pantry/'+id+'.webp">';
 if(!order)return '<div class="midnight"><div class="late-table">'+orders.map(o=>icon(o.dish)).join('')+'</div>'+
  '<h3>마지막 잔의 주인</h3><p>루나 언니가 닫힌 문에 팻말을 걸었다. 오늘의 영업은 끝났지만, 네 자리는 비워 뒀어요.</p>'+
  '<p class="tea-secret">'+(kept>=3?'세 장의 엽서를 뒤집자 그림이 이어졌다. 함께 마실 차를 한 아름 안고, 모두가 창가로 오고 있었다.':'찻잔 밑에 작은 글씨가 숨어 있다. 엽서 세 장을 모은 밤에 다시 만나요.')+'</p>'+button('again','다시 주문받기')+'</div>';
 const done=picked.length===order.answer.length;
 const items=pantry.map(([id,name],i)=>button('pick:'+i,icon(id)+'<span>'+name+'</span>','ingredient',picked.includes(i))).join('');
 return '<div class="midnight"><div class="late-guest"><img src="assets/illustrated/portraits/'+order.face+'.webp" alt=""><div><small>비밀 주문 '+(index+1)+' / '+orders.length+'</small><h3>'+order.who+'</h3></div></div>'+
  '<p aria-live="polite">'+(done?order.reply:order.clue)+'</p>'+
  (done?'<div class="late-table">'+icon(order.dish)+'</div>'+button('next',index<2?'다음 손님':'잔 밑을 살펴보기','primary'):
   '<div class="tea-slots">'+order.answer.map((_,i)=>'<span>'+(picked[i]!==undefined?icon(pantry[picked[i]][0]):i+1)+'</span>').join('')+'</div>'+
   '<div class="tea-ingredients">'+items+'</div><small role="status">'+(miss?'순서가 살짝 달라요. 고른 재료는 그대로예요.':'손님의 말대로 재료를 차례로 골라 주세요.')+'</small>')+'</div>';
}
