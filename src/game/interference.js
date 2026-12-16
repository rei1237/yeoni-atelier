// 상환한 인수 빚만 센다. 기존 방어 기록과 독립 체험은 막지 않는다.
export const interferenceReady=s=>!!s.hostbar?.open&&s.repaidTotal>0;
export const defenseOpen=s=>!!(s?.ledger?.story?.['ev:obstruction']||s?.calendar?.freePlay||
 s?.meta?.localRoom==='defense'||s?.defenseProgress?.highest||
 Object.keys(s?.ledger?.rewards||{}).some(k=>/^(defense|defense-request|tactics):/.test(k)));
export const defenseHint='호스트 카페를 열고 인수 빚을 일부 갚으면 청토끼의 다음 이야기가 열려요.';
