// 첫 사냥도 장비와 훈련을 고른 뒤 출발 버튼에서만 행동력을 쓴다.
export function completeStory(id,send){
 return send({type:'story.seen',id});
}
