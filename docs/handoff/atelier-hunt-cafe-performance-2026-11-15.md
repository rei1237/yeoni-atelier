---
status: done
updated: 2026-11-15
next: 사용자 추가 요청이 있으면 현재 브랜치와 변경 상태를 확인하고 이어서 수정한다.
---

# 첫 행동

이번 요청의 구현과 문서 정리는 끝났다. 저장소는 `atelier-release`, 브랜치는 `art/cute-farm-pig-20261031`, 작업 시작 당시 HEAD는 `c61f428`이다. 코드 수정은 작업 트리에 남아 있고, 이 인수인계 문서만 별도 커밋한다. 기존 사용자 변경이 많으므로 전체 add/commit, 초기화, 되돌리기를 하지 않는다.

# 지금 상태

- 사냥터 본편을 30단계로 정리하고 31단계부터 제한 없는 챌린지를 연다. 서한비 이야기는 본편 15·19·23·27단계, 결전은 30단계로 옮겼으며 저장 호환용 ledger story 키 30/40/50/70/100은 유지했다.
- 챌린지 적 성장·보상 배율과 반복 보스 패턴을 추가했고, 성장 레벨이 높을수록 보스·정예·첫 클리어 월정석 보상이 커지게 했다. 사냥 HUD와 관련 세계관 문서에서 `/100` 진행 한도를 없앴다.
- `whisker` 저장 ID를 유지하면서 범위 기술을 월광 파동으로 분리했다. 수호부는 영냥이 가까이에 그리며 성능 값은 보존했다.
- 기본 퀘스트와 윤달 공방 부탁 보상은 골드 대신 레시피·재료를 준다.
- 카페 동료의 홀 일을 분산하고, 기본 서빙·정리 업무는 한 종류가 몰리지 않게 교대로 배정한다. 한 틱 안의 격자·배우 정보 공유와 정체 해소로 이동 막힘을 줄였다.
- 호스트 거절 뒤 재신청 확률을 높였다. 호스트료와 공연·콘서트 수입은 사냥 월정석의 환산 가치보다 크게 잡고, 팬 단계가 오를수록 기하급수로 성장한다.
- 야외 공연과 월간 콘서트는 영업 준비 단계에서 행동력으로 별도 진행한다. 연이는 레벨마다 행동력 최대치가 1 오르며 레벨업 직후 해당 행동력을 받는다. 기존 무대 캐릭터·효과 시트, 빛·응원봉·관객 연출과 음악 동기화 동작을 활용한다.
- 호스트 기본 근무복은 기존 깔끔한 의상 시트를 사용하고 수동 의상 설정을 보존한다.

# 승인 상태

- 사용자가 요청한 범위의 코드·콘텐츠·화면 수정은 승인된 작업이다.
- 배포, 외부 서비스 변경, 저장 데이터 초기화는 요청하지 않았고 진행하지 않았다.
- 최신 요청을 구현하는 데 새 스프라이트 제작은 필요하지 않아 기존 무대·의상 에셋과 `effects/stage_fx`를 재사용했다.

# 작업 규칙과 함정

- 기존 dirty 변경을 덮거나 일괄 stage하지 않는다. 결제·인증·API·DB 구조는 이번 변경과 무관해 건드리지 않았다.
- 테스트를 요청받지 않았으므로 테스트 파일을 추가하거나 `npm test`를 실행하지 않았다. 소스 201개 `node --check`, `git diff --check`는 통과했다. Git은 기존 LF 파일의 CRLF 변환 가능성만 경고했다.
- Impeccable 기계 감지기는 한 번 실행했다. 야외 무대 Canvas/CSS의 무대 조명·관객 전용 색상과 치수에 advisory가 나왔고 오류는 없었다.
- 저장 호환 키와 이미 열린 옛 100단계 기록은 보존한다. 현재 100단계는 본편 마지막이 아니라 챌린지 진행으로 취급한다.
- 공연 재화는 엔진 명령에서 행동력을 차감하고 미리 계산한 보상·팬을 지급한다. 실행은 `stageCheck`/`concertCheck`에서 `prep` 상태만 허용한다.
- 공식 무대 참고: Colorful Stage Shows 페이지의 버추얼 라이브·관객 응원 흐름을 참고했다: https://www.colorfulstage.com/aboutgame/shows/ .

# 관련 파일

- 사냥: `src/data/hunt-stages.js`, `src/data/hunt-kit.js`, `src/data/hunt-achievements.js`, `src/game/hunt.js`, `src/game/hunt-boss.js`, `src/game/hunt-growth.js`, `src/game/calendar.js`, `src/game/hidden-guest.js`, `src/game/hunt-cast.js`, `src/render/hunt-view.js`, `src/render/hunt-visuals.js`, `src/ui/hunt-prep.js`, `src/ui/hud.js`, `src/ui/sheets.js`.
- 퀘스트·카페·호스트: `src/data/quests.js`, `src/data/workshop-quests.js`, `src/game/workshop-quests.js`, `src/ui/armory.js`, `src/game/cafe.js`, `src/game/auto.js`, `src/game/shift.js`, `src/game/nomination.js`, `src/game/host-fees.js`, `src/game/fans.js`.
- 공연·연이: `src/game/fans.js`, `src/game/yeoni-growth.js`, `src/ui/terrace.js`, `src/ui/app.js`, `src/ui/yeoni-growth.js`, `src/ui/tutorials.js`, `terrace.css`.
- 문서: `docs/TUNING.md`, `docs/WORLD.md`, `PRODUCT.md`.

# 단계

- [x] 관련 저장소·기존 변경·에셋 조사
- [x] 사냥 본편/무한 챌린지, 보스 패턴과 월정석 보상, 서한비 진행·표기 수정
- [x] 퀘스트 보상·카페 직원 교대와 이동·호스트 신청/보상 수정
- [x] 행동력 공연·연이 AP 성장·무대 연출/안내 수정
- [x] 튜닝·세계관·제품 설명 갱신
- [x] 소스 구문 검사와 공백 검사
- [x] 테스트 미실행 원칙 준수