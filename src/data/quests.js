// 데이터 기반 퀘스트. 진행은 state.stats 카운터를 읽어 판정한다.
// reward: { gold?, items?: {ingredientId: n}, learn?: menuId }  — 보상은 questId 로 1회만 지급한다.
// 이야기 순서로 공개한다: afterHunt 는 사냥 이야기(ev:hunt) 뒤, requires 는 앞 부탁을 마친 뒤에야 목록에 나온다.

export const QUESTS = Object.freeze([
  { id: 'q_first_serve', title: '첫 서빙', desc: '손님에게 음식을 한 번 서빙하기', stat: 'served', goal: 1, reward: { learn: 'moon_milk_tea', items: { tea: 4, milk: 4, sugar: 4 } } },
  { id: 'q_first_shift', title: '첫 영업', desc: '정규 영업을 한 번 마치기', stat: 'shiftsCompleted', goal: 1, reward: { learn: 'stardust_castella', items: { flour: 5, egg: 5, sugar: 5 } } },
  { id: 'q_first_repay', title: '첫 상환', desc: '빚을 한 번 갚기', stat: 'repayCount', goal: 1, reward: { items: { milk: 5, bean: 5 } } },
  { id: 'q_special_ingredient', title: '특별 재료', desc: '마을 모카 식재료점에서 밤이슬 구하기', stat: 'nightDewObtained', goal: 1, reward: { learn: 'night_dew_latte' } },
  { id: 'q_first_moonstone', title: '첫 월정석', desc: '영냥이 월정석 사냥으로 월정석 10개 모으기', stat: 'moonstonesObtained', goal: 10, reward: { learn: 'oink_cream_latte', items: { bean: 4, milk: 4, sugar: 4 } }, afterHunt: true },
  { id: 'q_first_exchange', title: '청토끼 금융 센터', desc: '청토끼 금융 센터에서 월정석 환전하기', stat: 'moonstonesExchanged', goal: 1, reward: { items: { sugar: 5, flour: 5 } }, afterHunt: true },
  { id: 'q_expand', title: '가게 확장', desc: '카페에서 좌석 확장 한 번 하기', stat: 'expansions', goal: 1, reward: { learn: 'lotus_berry_tart', items: { berry: 3, flour: 3, sugar: 3 } } },
  { id: 'q_special_menu', title: '특별 메뉴', desc: '밤이슬 라테를 한 번 서빙하기', stat: 'servedSpecial', goal: 1, reward: { learn: 'moon_rice_bowl', items: { rice: 4, egg: 4 } }, requires: 'q_special_ingredient' },
  { id: 'q_new_companion', title: '새로운 인연', desc: '퀘스트·이벤트로 새 동료 만나기', stat: 'recruited', goal: 1, reward: { learn: 'golden_pumpkin_soup', items: { pumpkin: 4, milk: 4 } }, hiddenUntilRecruitable: true },
]);
