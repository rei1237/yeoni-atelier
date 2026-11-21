// 사냥터 1~30단계는 본편, 31단계부터는 끝없이 이어지는 챌린지다.
// 준비 시간 동안 적을 상대하고, 보스를 쓰러뜨리면 다음 단계가 열린다.

// 본편 구간: to = 마지막 단계, prep = 첫·끝 준비 시간(초), den = 단계 안 밀도, cap = 동시 상한
const BANDS = Object.freeze([
  { to: 1, prep: [60, 60], den: [4, 12], cap: 16 },
  { to: 5, prep: [75, 100], den: [6, 17], cap: 24 },
  { to: 14, prep: [105, 125], den: [8, 24], cap: 34 },
  { to: 20, prep: [130, 145], den: [10, 30], cap: 42 },
  { to: 29, prep: [150, 165], den: [12, 36], cap: 50 },
  { to: 30, prep: [180, 180], den: [7, 21], cap: 30 }, // 본편 최종 결투
]);

// [적, 첫 등장 단계, 가중치]. 가중치 0은 사건으로만 나온다.
export const STAGE_UNLOCKS = Object.freeze([
  ['shade_hand', 1, 5], ['rabbit_scout', 1, 4], ['shade_bat', 2, 3],
  ['shade_blob', 6, 2], ['shade_wisp', 10, 3],
  ['blue_rabbit', 15, 3], ['elite_hand', 15, 0], ['shade_clock', 19, 2],
  ['moon_bomber', 22, 2], ['rabbit_brute', 24, 2], ['shade_thorn', 27, 2], ['heukwol_fragment', 30, 2],
]);

// 구간 보스는 본편에서 순환한다. 챌린지는 같은 얼굴도 더 많은 패턴을 익힌다.
const BOSS_POOLS = Object.freeze([
  [1, ['boss_hand']],
  [5, ['boss_brute', 'boss_stalker']],
  [14, ['boss_blob', 'boss_lord', 'boss_brute']],
  [20, ['boss_clock', 'boss_lord', 'boss_stalker', 'boss_blob']],
  [24, ['boss_thorn', 'boss_clock', 'boss_lord']],
  [29, ['boss_core', 'boss_thorn', 'boss_clock']],
]);
const CHALLENGE_BOSSES = Object.freeze(['boss_thorn', 'boss_clock', 'boss_lord', 'boss_blob', 'boss_stalker', 'boss_core', 'boss_brute']);

// 이야기 위치는 새 단계에 매핑하고, storyId는 저장 호환을 위해 기존 번호를 유지한다.
export const HANBI_BEATS = Object.freeze([
  { stage: 15, storyId: 30 }, { stage: 19, storyId: 40 }, { stage: 23, storyId: 50 },
  { stage: 27, storyId: 70 }, { stage: 30, storyId: 100 },
]);
export const HANBI_STAGES = Object.freeze(HANBI_BEATS.map(x => x.stage));

const stageNumber = n => Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1;
const lerp = (a, b, k) => a + (b - a) * k;

export function stageDef(value) {
  const n = stageNumber(value);
  if (n > 30) {
    const challenge = n - 30;
    return {
      n,
      prepMs: Math.min(300_000, 180_000 + challenge * 600),
      density: [18 + Math.min(22, challenge * 1.4), 42 + Math.min(60, challenge * 2)],
      cap: Math.min(120, 54 + Math.floor(challenge * 1.5)),
    };
  }
  let from = 1;
  for (const band of BANDS) {
    if (n <= band.to) {
      const k = band.to > from ? (n - from) / (band.to - from) : 0;
      return { n, prepMs: Math.round(lerp(band.prep[0], band.prep[1], k)) * 1000, density: band.den, cap: band.cap };
    }
    from = band.to + 1;
  }
  return { n, prepMs: 180_000, density: [18, 42], cap: 54 };
}

export const stageAllows = (n, type) => STAGE_UNLOCKS.some(([id, at]) => id === type && stageNumber(n) >= at);
export const stagePool = n => STAGE_UNLOCKS.filter(([, at, weight]) => weight > 0 && stageNumber(n) >= at);

// 30단계는 네오의 한비 결전. 이후는 기존 보스가 새 패턴을 더해 돌아온다.
export function bossFor(value, hunterId = 'neo', recruited = false) {
  const n = stageNumber(value);
  if (n === 30) return hunterId === 'neo' && !recruited ? 'boss_hanbi' : 'boss_core';
  if (n > 30) return CHALLENGE_BOSSES[(n - 31) % CHALLENGE_BOSSES.length];
  let from = 1;
  for (const [to, pool] of BOSS_POOLS) {
    if (n <= to) return pool[(n - from) % pool.length];
    from = to + 1;
  }
  return 'boss_core';
}

// 단계 안 사건은 준비 시간에만 발생하며 동시 상한은 stageDef.cap이 지킨다.
export function stageEvents(value) {
  const n = stageNumber(value), prep = stageDef(n).prepMs, out = [];
  if (n >= 2) out.push({ kind: 'horde', at: prep * .4, label: '검은 손 무리가 몰려온다!' }, { kind: 'swarm', at: prep * .6, label: '박쥐 떼가 지나간다!' });
  if (n >= 6) { const at = Math.max(70_000, prep * .75); if (at < prep) out.push({ kind: 'ring', at, label: '사방에서 포위당했다!' }); }
  if (n >= 15) out.push({ kind: 'elite', at: prep * .82, label: '큰 검은 손 등장!' });
  if (n >= 31) out.push({ kind: 'horde', at: prep * .52, label: '챌린지의 그림자가 몰려온다!' });
  return out.sort((a, b) => a.at - b.at);
}

// 첫 클리어 월정석은 단계에 비례한다. 반복 보상과 별도 원장으로 한 번만 받는다.
export const firstClearMoon = value => 10 + 2 * stageNumber(value);
