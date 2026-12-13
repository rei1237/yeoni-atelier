# 카페 방어전 · LAB-01 개발 기록

2026-12-13 · game/lab01-20261213 · 시작 eb4f5590a5e579f2c9750cbd99ad9c9eaa30d7f3
Kit (1) / Yeoni-RPG-V3.md 기준 sourceHash 7b686d55d4f60c191050421464386e1bcd7b67e9e31a16b9cfc1e44797a26441 (키트 기준, 정본 재검사는 05). 경영 저장 v3 유지.

## 00 · 격리
- origin/main d3f7231 대비 최근 통합본의 공연·방어·섬 이동, 그림 변경을 보존했다. 별도 작업본 atelier-release와 D:/Development/yeoni-atelier의 미커밋 파일은 손대지 않았다. Node 24.18.0, 기존 npm test 593/593, node tools/check-assets.mjs 574/574.
- src/ui/app.js → src/game/engine.js dispatch/route와 tick, core/frame-loop.js·joystick.js·save.js, story/events.js에 연결된 시간·경제·이야기는 LAB에서 구동하지 않는다. src/game/tactics.js의 시간 기반 배치·정산, cafe-defense.js, hunt.js, 카드 운세는 별개. src/render/assets.js의 manifest.ready 캐시와 core/rng.js를 재사용한다. 기존 cafe-view.js의 카메라와 독립된 고정 격자.
- src/ui/sheets.js 개발 타이틀과 src/ui/tactics.js 방어 의뢰에서 lab.html?dev=1로 진입. 진행 중인 방어 의뢰는 원래 탭에 둔다. 브라우저 임시 프로필의 생성 저장만 사용한다.
- npm start의 5280 격리 포트가 외부에서 응답하지 않아 동일한 tools/serve.mjs를 5281에서 실행. PowerShell에서 $env:PORT='5281' 후 npm start. http://127.0.0.1:5281/lab.html?dev=1

- tools/qa/lab-cafe.mjs --before 및 변경 후 실행. 일반·개발 카페/농장/사냥 진입, 일반 LAB 요청 0, 개발 3회 왕복과 저장 원문 동일, 593개 재통과. 최초 농장 바로가기 선택자 실패는 실제 섬 경유로 수정. LAB 빈 셸의 404는 favicon 확인 예정. 다음 01.

## 01 · 75693a9 이후
- src/game/engine.js 개발 명령 라우팅, src/rpg의 board·battle·intents·growth·actions, tests/rpg.test.mjs. LAB 규칙 v1. 등록된 전용 상태 → 복사본 검증 → 아군 → 연계 → 적 → 지형 → 다음 라운드. 저장은 시드·초기 프로필·revision·명령만 재생. 전원 대기 패배·불법 입력·경로 재생 3개 및 npm test 통과. 다음 02에서 기술과 실전 재생 검증. 화면은 03.

## 02 · ccb1f2e 이후
- src/rpg/actions.js, battle.js, tools/lab.mjs, tests/lab-routes.mjs, tests/rpg.test.mjs. 손계산·승패·전달·이탈·연계·휴식·성장 검증. node --test tests/rpg.test.mjs 15/15, npm test 608/608. 처음 연계 실험에서 D5 양옆은 강, D6은 연이가 막아 이동 후보가 없었다. 연이를 D7로 빼고 묶도록 변경. 회복 테스트의 잘못된 null 대상도 수정.
- 2026-12-13 사용자 결정으로 규칙 v2. 회심과 필살을 하나로 통합해 유효 공격·회복은 두 확률의 합으로 한 번만 판정, 2배 효과와 한 라운드 휴식. 영냥이 단독 첫 제압 19%, 일반 81%. 이전 분리 경계 500/1400/8100 확인 후 1900/8100으로 재검증. 비수치 지원은 원래 필살 확률만 적용. 각 행동 전용 대사. 다음 03 화면.

## 03 · 30705e8 이후 1차 화면
- 2026-12-13 사용자 결정으로 기본 적 전멸 전장 GARDEN과 특수 귀환 전장을 분리했다. 두 경로 각각 독립 프로필. lab.html, src/rpg/{screen,paint,motion,theater}.js 및 lab.css. 규칙 v3. 사냥터 적 4종과 연이·영냥이·루나, 운명의 연대기 명령 보석 재사용. src/ui/tutorials.js 안내, assets/manifest.json, src/render/assets.js, docs/ASSETS.md, REUSE.md, art-prompts.json 반영.
- 첫 검사에서 아이콘 크기 오류(216→224), 제압 미리보기 위험 잔존, 재도전 선택자 중복, 3레벨 회복 기대값 오류(기본 6+2를 두 배) 해결. npm test 613/613, 자산 575/575, tools/qa/lab-browser.mjs Chrome 4개 화면 모두 승리·패배·복구, lab-cafe.mjs 일반 및 개발 모드 회귀 통과. 다음 사용자가 요청한 전투 전 대화·목표 명확화·방향 시트를 거쳐 04 재검증.
