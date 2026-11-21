import { TEMP } from '../config/balance.temp.js';
const C = TEMP.HUNT_CAREER;
// run/build 레벨과 분리한 누적 성장. 원작 참고 구현의 50레벨 상한은 적용하지 않는다.
export function hunterProgress(totalXP = 0) {
  const total = Number.isSafeInteger(totalXP) && totalXP >= 0 ? totalXP : 0;
  const a = C.xpStep / 2, b = C.xpBase - a;
  const completed = Math.floor((Math.sqrt(b * b + 4 * a * total) - b) / (2 * a));
  const spent = a * completed * completed + b * completed;
  return { level: completed + 1, totalXP: total, xp: total - spent, xpNext: C.xpBase + C.xpStep * completed };
}
// 보스를 쓰러뜨려 연 단계까지 갈 수 있다. 옛 저장의 maxStage는 그대로 둔다.
export const maxHuntDepth = state => {
  const n = Number(state?.hunter?.maxStage);
  return Number.isSafeInteger(n) ? Math.max(1, n) : 1;
};
export const stageName = depth => depth > 30 ? '무한 챌린지' : depth >= 25 ? '흑월의 문' : depth >= 15 ? '검은 발자국' : depth >= 6 ? '청토끼의 밤길' : '달그늘';

export function depthRewardMultiplier(depth, monthIdx = 0) {
  const n = Math.max(1, Number.isFinite(depth) ? depth : 1), month = Math.min(11, Math.max(0, monthIdx));
  const story = 1 + C.depthReward * (Math.min(n, 30) - 1) + C.monthReward * month;
  if (n <= 30) return story;
  const k = n - 30;
  return Math.min(Number.MAX_SAFE_INTEGER, story * (1 + .08 * k + .0008 * k * k));
}

export function depthScale(depth, calendarScale, monthIdx) {
  const H = TEMP.HUNT;
  const n = Math.max(1, Number.isFinite(depth) ? depth : 1), progress = Math.min(n, 30) - 1;
  const storyHp = calendarScale.hp * H.DEPTH_HP0 * (1 + .105 * progress + .003 * progress ** 2);
  const storyBoss = 1 + .045 * progress + .0015 * progress ** 2;
  const storyDmg = calendarScale.dmg * (H.DEPTH_DMG0 + H.DEPTH_DMG_STEP * (Math.min(n, 30) - 1));
  if (n <= 30) return { hp: storyHp, boss: storyBoss, dmg: storyDmg, reward: depthRewardMultiplier(n, monthIdx) };
  const k = n - 30;
  return {
    hp: storyHp * (1 + .03 * k + .28 * Math.log1p(k / 5)),
    boss: storyBoss * (1 + .025 * k + .2 * Math.log1p(k / 5)),
    dmg: storyDmg * (1 + .018 * k + .18 * Math.log1p(k / 5)),
    reward: depthRewardMultiplier(n, monthIdx),
  };
}
export function careerMoonMultiplier(level = 1) {
  return Math.min(40,Math.pow(1.08,Math.max(0,level-1)));
}
export const huntMoonReward = (base, scale, careerLevel = 1) => Math.max(base,Math.min(Number.MAX_SAFE_INTEGER,Math.ceil(base * (scale?.reward ?? 1) * careerMoonMultiplier(careerLevel))));
