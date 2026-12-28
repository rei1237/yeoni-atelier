// 저장에 기록한 판본으로 구분한다. 초판 180순에는 새 상환표를 적용하지 않는다.
export const fiveYears = () => ({edition:'five', turnsPerMonth:3, totalTurns:180});
export const longStory = state => state?.calendar?.edition === 'five';
export const quarterly = state => longStory(state) || state?.calendar?.turnsPerMonth === 4;
export const careerShares = Object.freeze([
  .0006,.002,.005,.01, .017,.028,.046,.07, .1,.14,.19,.25,
  .32,.40,.49,.58, .68,.78,.89,1
]);
