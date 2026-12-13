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
