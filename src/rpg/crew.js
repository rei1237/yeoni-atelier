// 원정 직군 수치와 기술은 공유하고 영입은 이야기 명단을 따른다.
export const pioneers=['yeoni','neo','luna','yun'];
export const invitations={
 luna_sis:{name:'루나 언니',job:'luna',finisher:'새벽의 온기',line:'루나야, 언니도 같이 갈게요.',gear:['밀빛 장서','백합 앞치마','은방울 단추']},
 moka:{name:'모카',job:'yeoni',finisher:'물결 장단',line:'배달길을 막아? 이 길은 내가 훤히 알지.',gear:['강물 지팡이','물결 조끼','리듬 방울']},
 solv:{name:'솔브',job:'yun',finisher:'늑대의 박자',line:'첫 박은 내가 잡을게. 한 명도 뒤처지지 않게.',gear:['은빛 장갑','무대 재킷','늑대 브로치']},
 bambi:{name:'밤비',job:'luna',finisher:'별의 자장가',line:'숨 돌릴 틈이 필요하면 내 목소리를 따라와.',gear:['별의 악보','밤하늘 예복','대나무 장식']},
 lune:{name:'루네',job:'yeoni',finisher:'월광 무대',line:'불빛은 내가 맡을게. 너희가 디딜 자리까지.',gear:['달빛 지팡이','달그림자 코트','무대 리본']},
 museong:{name:'무성',job:'yun',finisher:'침묵의 울림',line:'뒤에 남겨 두고 온 사람이 있나? 같이 돌아가지.',gear:['흑단 장갑','저녁 외투','화음 장식']},
 raven:{name:'레이븐',job:'neo',finisher:'검은 쉼표',line:'녀석들이 다음에 뭘 할지 보인다. 내가 먼저 끊겠다.',gear:['검은 발톱','장막 망토','밤의 깃털']},
 seohanbi:{name:'서한비',job:'neo',finisher:'흑호의 심판',line:'이번에는 제가 묻지요. 당신 곁에 서도 될까요?',gear:['흑호 발톱','심판의 망토','붉은 봉인']}
};
export const extraHeroes=Object.keys(invitations);
export const jobOf=id=>Object.hasOwn(invitations,id)?invitations[id].job:id;
// 사냥 전직은 기동대에서 가장 높은 영구 레벨로 판정한다. 합동 훈련은 포함하지 않는다.
export const mobileLevel=profile=>Math.max(1,...[...pioneers,...extraHeroes].filter(id=>jobOf(id)==='neo').map(id=>profile?.[id]?.level||1));
export const canDeploy=(prep,id)=>pioneers.includes(id)?id!=='yun'||!prep.storyCrew||!!prep.recruits?.includes(id):
 extraHeroes.includes(id)&&Array.isArray(prep.recruits)&&prep.recruits.includes(id);
export const availableHeroes=career=>[...pioneers,...extraHeroes].filter(id=>canDeploy(career,id));
export const badgeId=id=>id==='bambi'?'bambi_v2':id;
export const fieldBoss=id=>({river:'cheongtokki',hunt:'seohanbi_tiger',eclipse:'heukwol_fragment'})[id];
export const costumedBoss=u=>u.enemy&&['seohanbi_tiger','cheongtokki'].includes(u.form);
export function extendPool(pool,id,prep){
 for(const key of extraHeroes){
  if(!canDeploy(prep,key))continue;
  const {job,name,finisher}=invitations[key];
  pool[key]={...pool[job],name,finisher,form:key};
 }
 // 종지기 자리를 잇는 두 수문장. v4 명령 기록의 적 식별자와 타격 수치는 보존한다.
 if(id==='river'||id==='hunt'){
  pool.bell={...pool.bell,form:fieldBoss(id),name:id==='river'?'청토끼':'검은 호랑이',role:'boss'};
 }
}
