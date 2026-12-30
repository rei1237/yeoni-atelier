# 카페 방어전 · LAB-01 개발 기록

2026-12-30 · [카페 좌석, 첫 의뢰와 양방향 반격](counter-session.md) · [52전 출전별 기록](counter52/play.csv)

2026-12-18 · [데스티노바 원곡 무대](../qa/dest1nova.md) — 39곡 선곡과 파형 기반 채보, 두 원곡 완주 기록, 무대와 타격음 검수.

2026-12-18 · [수금반 전술과 데스티노바 공연](field-orders.md) — 적 재조준과 인장, 전장 위 명령, 새 게임 연속 진행, 4인 합주와 터치 검수.

2026-12-18 · [주민의 답장과 달빛 부적](residents.md) — 네 지역 의뢰와 답장, 운세 수첩 출전 효과, 길목 차단과 화면 검수.

2026-12-18 · [새 게임부터 52전 귀환까지](campaign52.md) — 카페와 원정 연속 플레이, 동료 성장·사례금 검증, 승리창과 루나 대화 개선.

2026-12-18 · [원정 해금과 전술 정찰](routes24.md) — 네 지역 지도, 즉시 행동, 영냥이 전직, 상인회 보급과 빈칸 공격 방지.

2026-12-17 · [홀 서빙과 복귀 동작](hall22.md) — 두 손으로 접시를 전하고 동료를 비켜 돌아오는 동작 300건 검수.

2026-12-17 · [인수 빚과 지명료](debt21.md) — 새 게임 96회 카페 완납, 단골 실적·분기 이자·지명 수락 수입과 10초 간격 검수.

2026-12-17 · [새 게임에서 연이 Lv.10까지](pace20.md) — 마감 전 서빙 경험치, 지명 차 6종 첫 수확, 주방 등록과 마감 개선. 활동 병행 시 18~19회 Lv.10, 19회 25종.

2026-12-13 · game/lab01-20261213 · 시작 eb4f5590a5e579f2c9750cbd99ad9c9eaa30d7f3
Kit (1) / Yeoni-RPG-V3.md 기준 sourceHash 7b686d55d4f60c191050421464386e1bcd7b67e9e31a16b9cfc1e44797a26441 (키트 기준, 정본 재검사는 05). 경영 저장 v3 유지.

## 2026-12-17 · 정찰 대화와 25종 주문 검수

- 정찰 대사에 출전 동료의 초상과 약점을 표시하고 전장 좌표를 방향으로 풀었다. 금빛 초점과 공격 예고, 공격 방식별 예상 피해를 분리했다.
- 영업 첫 메뉴는 4종이다. 연이의 레벨과 레시피 습득 조건을 함께 적용하고 이전 저장의 메뉴를 보존했다. [25종 주문부터 서빙까지](service19.md) · [작업 기록](../handoff/atelier-service-2026-12-17.md)

## 2026-12-17 · 출전 대화와 카페 메뉴 원화

- 출전 3명과 대기 최대 9명을 구분하고 동료별 표정과 선택 대화를 연결했다. 적을 누르면 전장과 하단에 같은 이름이 나온다.
- 주방 25종, 공방 8종, 티타임 찻잔을 분리했다. [화면과 검수](standby18.md) · [작업 기록](../handoff/atelier-standby-2026-12-17.md)

## 2026-12-17 · 첫해 48순, 달빛 무대와 52전

- ed4797e에서 계절별 수첩과 상환 동선을 연결하고 dfe6304에서 무대 시계를 입력 보정과 분리했다. cd07b16은 새 원정의 성장 속도와 상위 난이도 길목 차단을 조정했다.
- [사계절·공연·전투 검수와 전후 화면](playthrough17.md) · [작업 기록](../handoff/atelier-playthrough-2026-12-17.md)

## 2026-12-16 · 현장 정찰과 강가의 사계절

- 1e0f8a8의 전술과 출전 화면, 20731f2의 농장 산책과 간식, 9bfeb0e의 약속·합주·도장 수첩을 적용했다. 이전 원정은 저장한 규칙으로 재생한다.
- [검수 범위와 전후 화면](seasons16.md) · [인수인계](../handoff/atelier-seasons-2026-12-16.md)

## 2026-12-16 · 상환 뒤의 방해 사건과 원정 전술

- c9bb4cc에서 시작했다. c29bca7에서 카페 첫 영업과 상환 사건, 이야기 영입 명단을 연결했다. 29caf02에서 외출 메뉴, 동료 대화, 이동과 취소, 위험 표시, 성장과 연속 피격을 적용했다.
- [플레이 범위와 전후 화면](story-field16.md) · [인수인계](../handoff/atelier-story-field-2026-12-16.md) · [임시 성장 수치](../TUNING.md)

## 2026-12-15 · 창가의 티타임과 선택형 경비 영업

- ff47227에서 시작했다. 5f9df6d는 52건의 의뢰 목표 및 사건과 동료 대화, 4ef1ff4는 전장 UI와 행동 시트, 3001c33은 네오 원화·티타임·정원 경비·지역 지면, 1f2478e는 연출 생략과 이동 미리보기 보완이다.
- npm.cmd test 702개 통과. 52전 × 3난도는 고정 시드의 자동 명령 검사다. 브라우저에서는 주문과 귀환, 두 전장의 증원·매복과 정찰, 보스 기믹과 생활 활동을 선별 확인했다. 리듬 검사는 복구와 정산에 한정했고 경비는 임시 저장과 시간 이동을 이용했다.
- [전후 화면·보행 영상·오디오와 한계](operations15.md) · [인수인계](../handoff/atelier-operations-2026-12-15.md)

## 2026-12-15 · 토끼 자매의 카페와 선택형 방어 의뢰

[플레이 검수와 전후 화면](cafe-defense15.md) · [52건 대조표](road52.md) · [인계](../handoff/atelier-cafe-defense-2026-12-15.md)

- 6534b90 이후 c9e6af0 청토끼와 공격 선택, 01e750f 인간형 연이와 카페 중심 진입·의뢰 정산, 559f82d PC 매장과 밀대·음료 조작.
- 카페 운영을 먼저 시작한다. 사냥과 리듬 공연은 별도 선택이다. 주민 의뢰는 첫 10만 G부터 세 보스 200만·400만·1,000만 G까지 금고에 한 번만 반영한다. 모든 의뢰의 지급 합계는 51,575,000G다.
- Chrome에서 첫 주문과 4턴 승리 귀환, 사냥과 공연, 마우스·터치 조리 6건, 무음과 공연 후 악보 복귀를 확인했다. 자동 검사는 694개, 등록 에셋 574개, 전장 208회 승리다. 전 장기 운영과 실기기 검수는 남았다.

## 2026-12-15 · 창가의 답장과 다음 원정

[전후 화면·QA 명령과 한계](continuity15.md) · [전장 출력](continuity15/field.wav) · [보행 녹화](continuity15/walk.webm) · [52전 대조표](road52.md) · [인계](../handoff/atelier-continuity-2026-12-15.md)

기준 f14363d · game/lab01-20261213 · 최종 코드와 검수 자료 6599ae0

|커밋|변경 파일과 확인한 동작|
|---|---|
|f54201b|score·soundtrack·ui/audio의 기본 재생을 가사와 보컬이 없는 악보 14개로 한정했다. 음악실 직접 선곡과 공연은 별도다.|
|9011a68|terrain-guide·screen·paint에서 이동 후보, 실제 효과와 지형 수첩을 연결했다. 건너뛰기와 다시 보기, 저장 복귀와 되감기를 확인했다.|
|e71eadb|app·bookmark·letter·intro·journey·field-story에서 첫 계산, 문틈 편지, 출전, 패배와 귀환을 구분했다.|
|35c84e2|homecoming·episodes·visit-home과 생활 화면에 52전 단서와 귀환 풍경을 연결했다. 공용 악보를 src/audio로 옮겨 일반 카페가 원정 파일을 요청하던 문제를 해결했다.|
|6599ae0|paint와 audio에서 확대 시 필드 배지 겹침과 이전 일반 카페 음량 0을 보완했다. tools/qa에 화면과 PCM 검사를 추가하고 증거를 보관했다.|

- 격리된 Chrome에서 개발 배속으로 요리·서빙·계산 후 편지를 읽고 꽃등 마을에 출전했다. 터치로 12회 행동해 4턴에 승리했다. 귀환 답장과 새로고침 후 카페 문에서 윤달의 휘어진 경첩으로 출전했다. 같은 저장의 별도 복사본으로 다음 영업을 확인했다. 계산 없는 마감과 카페를 거치지 않는 경로도 따로 확인했다.
- npm test 687건 통과, node tools/check-assets.mjs 574/574, node tools/expedition.mjs 52전 104경로 승리. node tools/story-table.mjs로 대조표를 갱신했다. 브라우저 174마디는 전장별 진입 검사다. 실시간 사냥은 강화 표본으로 보스 처치 후 상자 수령과 귀환 정산 1회까지 확인했다.
- 신규·기존 .ost 0·1은 자동 외부 음원 요청이 모두 0건이었다. 명시 선곡 여섯 곡의 디코딩과 차단 후 복귀, 출력 직전 PCM과 무음을 확인했다. 약 12초의 합성 출력 표본을 들었다. 기본 8개 뷰포트와 초상 경계, Chrome 125% 확대를 검사했다.
- 전투 판정·결정론·원정 v4·일반/개발 저장 분리·경제·보상·영입·해금과 원화를 유지했다. 결제·인증·API·DB 변경, 사용자 저장 삭제, 유료 생성, 배포·push·merge는 하지 않았다. 실기기 장시간 플레이와 스피커 청감, 처음 접한 사람의 이야기 이해도와 재미는 미확인이다.

## 2026-12-15 · 전장 보행과 지휘창 초상

[실제 동작과 전후 비교](stride04.md) · [실행 프롬프트](continuity-brief.md) · [최신 인수인계](../handoff/atelier-continuity-2026-12-15.md)

086343b 자동 강조 초상, 94f32d0 접지와 진행 방향, 적 동작, 발소리, 축소도와 가림 수정. 685건과 52전 104경로 통과. 다음 작업은 연주곡 기본 재생, 지형 학습과 카페 스토리 연결이다.

## 2026-12-14 · 밝은 전장과 달빛 사냥터

[출전 준비·전장·사냥터 실화면과 검증](daylight04.md) · [전장 개편 인수인계](../handoff/atelier-daylight-2026-12-14.md)

- 609063e 동료와 출발 칸 선택, 01bd85c 영냥이 사냥 준비와 귀환, c556877 이동·위험·사거리와 초상 지휘창, 공격 예측, 출발 지도.
- 681개 테스트와 52전 104경로 통과. 기존 캐릭터 원화와 전투 규칙, 원정 v4 및 일반 카페 저장 분리 유지. 실물 단말의 장시간 조작과 사냥 보스 처치 후 정산은 별도 확인이 필요하다.

## 2026-12-14 · 창가 카페와 52전 통합판

[기본 실행](http://127.0.0.1:5281/lab.html?dev=1&stage=title) · [실제 화면과 측정](salon04.md) · [카페 인수인계](../handoff/atelier-launch-audio-2026-12-14.md)

- 4514a4e 카페 인테리어, 배치와 공통 버튼. 98bdee6 연꽃 변신 부하 대응. f448e17 바탕화면 실행기. 682113b [음악과 효과음](SOUNDTRACK.md).
- [창가의 약속](episodes.md) 52전. 기존 8전과 추가 44전, 영입과 정찰. [튜토리얼과 전술 검수](guide-balance.md). 이야기 대화에서는 장면 순번을 숨겼다. 지도에서 진척을 확인할 수 있다.
- npm test 678건 통과, 원정 시드·일반 고정 104경로 승리 및 재생 일치. 일반 카페 19,915,550바이트, 전체 51,989,957바이트. 실물 모바일과 청감은 미검증. 아래 이전 기록의 8전은 당시 기준이다.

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

## 03 추가 · a81b06f 이후, 2026-12-13

- 사용자가 전략 RPG를 중심에 놓고 카페를 선택 활동으로 변경했다. [원정 지도로 시작](http://127.0.0.1:5281/lab.html?dev=1&stage=world). 다른 경로는 개발 타이틀의 원정 지도, 방어 의뢰, 달빛 사냥터의 이벤트 전투, 농장의 원정 지도다. 웹 일반 모드는 기존 카페를 유지한다.
- lab.html과 src/rpg/world.js, atlas.js, camp.js, bonds.js, dialogue.js, intro.js로 지점 8곳과 외전 사건 4개, 야영지 5쌍 × 2개 대화를 연결했다. 아군 4명 중 전장별 3명이 출전한다. 각 전투 기술·마법과 명령은 actions.js, 화면은 screen.js, lab.css, paint.js, motion.js, theater.js, 두 인물 소설 창은 src/ui/novel.js의 선택 옵션이다.
- src/rpg/{board,battle,intents,growth,provisions}.js, src/data/field-meals.js, src/game/engine.js에서 전투 규칙과 출전 스냅숏 처리. src/ui/{sheets,tactics,hunt-prep,farm,app,tutorials}.js 진입·안내. 개발 농장 수확 내역만 조회한다. 일반 저장과 카페 영업의 시간·보상, 전투 외 결제·인증·API·DB 변경 없음.
- 원정 인연은 yeoni-atelier.dev-lab.bonds.v1, 전장별 저장은 yeoni-atelier.dev-lab.v3. 뒤에 garden, river, hunt, eclipse 사용. 레벨과 첫 승리는 각 전장 안에서 독립이다. 도시락과 인연은 출전 시 고정, 다시 도전할 때 갱신한다. 중간에 농장이나 야영지를 다녀와도 이미 진행한 수는 바뀌지 않는다. 자동 전투 재생에 임의의 현재 재고를 섞지 않는다.
- 독립 검토에서 적이 빈칸을 때릴 때 area 변수가 정의되지 않은 문제를 재현했다. 광역 공격은 한 번에 표시하고 동작을 켠 채 흑월 첫 턴 대기 → 적 파동 → 되감기 순서로 재검증했다. 여섯 번째 되감기 거부 시 예외, 대화 버튼이 배경 뒤에 숨는 문제, 농장 직행 시 섬 화면 전환 누락, 소형 화면 양 진영 HP 겹침, 브라우저 전환 오류도 수정했다.

## 04 · 플레이 및 결과

저장소 루트에서 PowerShell로 실행한다. 로컬 서버를 끈 상태라면 아래 명령으로 다시 연다.

```powershell
$env:PORT='5281'
npm start
```

- [지도](http://127.0.0.1:5281/lab.html?dev=1&stage=world)에서 마커를 선택한 뒤 출전한다. 야영지 대화 마지막에 약속을 선택해야 인연이 오른다. 농장은 개발 카페 영업 준비에서 해당 장소가 열린 경우 이용한다. 새 카페라면 타이틀에서 시작하고 농장 해금까지 진행한다.
- 첫 행동 예시. 꽃등 마을에서 영냥이를 선택해 종지기 바로 아래 D5에 둔다. 전투 기술 → 끊기 → 예상 HP와 필살 확인 → 확정. 연이가 적을 묶고 다른 동료가 공격하면 턴당 한 번 추가 이동한다. 적을 누르면 경로와 조준 칸을 확인한다. 메뉴에서 좌표를 켤 수 있다. ↶ 표시는 되감기 잔여 5회다.
- 변경 전 593/593과 자산 574/574. 최종 npm test 620/620, node tools/check-assets.mjs 575/575. 빌드 없는 ES 모듈. tests/rpg.test.mjs와 tests/expedition.test.mjs, tests/lab-routes.mjs, tools/lab.mjs, tools/qa/lab-*.mjs 참고.
- [네 화면 결과](screens/browser.json) · Chrome 터치 에뮬레이션 360×740, 390×844, 844×390와 데스크톱 규격 1366×768. 도입·명령·전달·취소·승리·시간 초과·재시도·회전·저장 복구 확인. 390에서 연출, 360에서 키보드와 연계 확인. 별도 농장 검사는 실제 심기와 돌보기 뒤 결산의 advanceFarm을 호출해 1순을 진행하고 직접 수확 → 냉차 → 이동력 5 → 재접속을 검사했다. 영업 600초 전체를 직접 기다린 검사는 아니다.
- [전투 로그](routes.json)는 공략별 initial을 replay에 전달하면 재현된다. steps에 각 명령 전후 위치·HP, 열쇠, 대상, 공격·예고, 밀물 기록. [분포](balance.json)는 기본 세 명의 레벨 1→10 성장 1,000개 시드, 5레벨 뒤 보정 412건, 돌다리 승리 1,000회, 불법 명령을 섞은 무작위 100시드에서 유효 명령 1,929개와 재생 확인. 패배를 포함한 모든 고정 경로에서 종료 레벨 격차는 1 이하. 성공률은 사람 승률을 뜻하지 않는다.

| 전장 | 시드 613 | 필살 없이 | 판단 |
|---|---|---|---|
| 꽃등 마을 | 4턴 | 5턴 | 홀수 턴 울림을 끊고 양쪽 적을 나눠 맡는다. |
| 연화 나루 중앙 | 4턴 | 4턴 | 덩굴길을 열고 마지막에 두 번 연달아 넘긴다. |
| 연화 나루 우회 | 5턴 | 5턴 | D5 미개통. 먼저 왼쪽 다리를 건너 운반자를 바꾼다. |
| 사냥터 | 4턴 | 5턴 | 윤달이 방어를 낮춘 뒤 연계한다. 수풀로 원거리 공격을 흘린다. |
| 흑월 | 5턴 | 6턴 | 파동과 추적을 번갈아 처리하고 손까지 쓰러뜨린다. |
| 영냥이 단독, 전원 대기 | 각각 5턴 시간 초과 | — | 회복 없이도 협력하면 중앙과 우회 모두 성공한다. |

### 연화 나루 공략 두 가지

| 턴 | 중앙 | 돌다리 |
|---|---|---|
| 1 | 연이 D6 덩굴길 D5, 영냥이 D5 끊기, 루나 E6 | 영냥이 B5, 연이 B7, 루나 F6 |
| 2 | 연이 D6과 영냥이 D5 종지기 공격, 루나 D8 | 영냥이 B2, 연이 B6, 루나 D7 |
| 3 | 영냥이 D2 열쇠 획득, 연이 D6, 루나 D8 | 영냥이 D2, 연이 B4 왼쪽 잉크 공격, 루나 D7 |
| 4 | 영냥이 D5에서 연이에게, 연이 D7에서 입구의 루나에게 전달 | 영냥이 B3에서 연이에게 전달, 연이 B5, 루나 D7 |
| 5 | 승리 완료 | 연이 C7에서 루나에게 전달, 루나 D8 귀환 |

초기 흑월 늪을 B6·F6에 놓자 같은 로그 2턴의 첫 공격부터 두 손이 C4·E4로 이동해 기존 우회 공격이 닿지 않았다. HP·공격력은 고정하고 늪을 A6·G6으로 옮겨 두 공략을 다시 확인했다. 사냥터는 D5의 늪을 유지해 중앙 돌진과 수풀 진입 비용을 다르게 했다.

### 재검사

```powershell
npm test
node tools/check-assets.mjs
node tools/qa/lab-balance.mjs
# 별도 Playwright 설치가 필요하다. 외부 설치본이면 PLAYWRIGHT_PATH와 CHROME_PATH를 환경에 맞춘다.
$env:ATELIER_QA_DIR='tmp/ready'
node tools/qa/lab-browser.mjs
node tools/qa/lab-world.mjs
node tools/qa/lab-cafe.mjs
node tools/qa/lab-farm.mjs
$env:ATELIER_QA_DIR='docs/rpg/sheets'
node tools/qa/lab-sheets.mjs
```

[원정 지도](screens/world.png) · [가로 지도](screens/continent.png) · [전투 예측](screens/360x740-garden-risk.png) · [수확](screens/harvest.png) · [스프라이트](sheets) · [변경 전 카페](screens/before-cafe.png)

### 남은 확인

- PC Chrome에서 검증했다. 실제 휴대폰, Safari, 사람 플레이의 재미와 난이도는 미검증이다. 적 옆·후면은 원화 조합이며 완전한 별도 원화가 아니다. 사냥터 전투는 준비 화면과 지도에서 선택한다. 인연은 레벨 2까지, 출전 멤버는 고정이다.
- 사람 테스트 목표는 도움 없이 20초 이내 첫 행동, 한 판 3~5분이다. 질문은 “어디서 진로를 바꿨나요?”, “다시 한다면 누구부터 움직일 건가요?”, “왜 졌는지 알 수 있었나요?”로 한다.

| 참여자 | 처음 누른 곳 | 첫 실수 | 첫 행동 시간 | 첫 승리 시간 | 진로 변경 | 재도전 이유 | 패배 이해 |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

이전 상태 비교는 작업을 보존한 상태에서 local/atelier-tactical-rhythm-20261122 기준 eb4f559를 사용한다. 공개 배포·원격 반영 없음. 04에서 멈추며 05 이후는 별도 요청이 있어야 진행한다.

## 04 원정판 · 2026-12-13 · 기존 LAB 기록보다 우선

- 최신 코드 4faa4c6. [인수인계](../handoff/expedition-2026-12-13.md). 개발 모드에서 [타이틀](http://127.0.0.1:5281/lab.html?dev=1&stage=title) → 원정 → 출전 준비 → 전투 → 결과. 카페의 원정 시작에서도 접근한다. 일반 모드에 새 기능을 노출하지 않는다.
- 원본 733개를 디코드하고 접촉 시트로 검수했다. 지도·초상·지형·기술 그림은 선별해 재사용했다. 밝은 양피지 명령창, 대형 초상, 적의 조준·합산 피해, 4방향 이동과 공격, 축소도, 화면 이동, 전투 중 대화와 필살 컷인. [닌텐도 전투·월드맵 소개](https://www.nintendo.com/kr/games/switch2/aacsa/gamesystem/index.html) 및 사용자가 제시한 화면의 정보 구성을 참고했다. 타 작품의 화면이나 그림을 반입하지 않았다.
- 전장은 꽃등 마을·연화 나루·달빛 사냥터·흑월의 제단과 바람 언덕·물안개 습지·폐광·황혼의 성채다. 3명 출전, 시작 칸 6곳. 전부 적 전멸, 턴 제한 없음. 영냥이의 달빛 되감기 5번, 패배 직후에도 사용 가능. 수문과 덩굴길은 선택이다. 명중은 일반 공격 가능 시 100%, 수풀 원거리 회피는 확정이다. 회심과 필살은 단일 판정이다. 일반 피해로 예측하고 적 차례 피해를 별도 표시한다.
- 영업 완료·수확·처치·방어전 승리·공연 실적을 저장 최고치로 읽어 부대 5항목을 자동 성장시킨다. 공방 4명 × 3부위 +10. 야영지 6쌍 × 5대화. 타로 축복은 한국 날짜 하루 한 번 수동 선택한다. 카페 개업과 시설 잠금은 기존 규칙을 따른다.
- npm test 635개 통과. node tools/check-assets.mjs 575개 통과. node tools/expedition.mjs 일반 무강화 8전장 고정 시드와 필살 비활성 양쪽 모두 승리. 고정 시드 613에서 4~8턴, 필살 비활성 5~9턴. 같은 trial로 어려움 5~9턴, 고난도 무강화 8~16턴, 고난도 최대 장비와 부대 보너스 4~7턴. 단일 자동 전술 결과이며 실사용자 평가가 필요하다.
- 브라우저 검증은 360×740, 390×844, 844×390, 1366×768, 1920×1080 Chrome 에뮬레이션이다. 첫 전투의 전체 승리 흐름은 1366×768에서 확인했다. 연화 나루 수문 개방→되감기→덩굴길→적 차례→철수, 흑월 2턴, 영냥이 미편성 복구, 공방·인연·축복·재개, 카페 개발 전용 왕복과 잠금을 검증했다. 실기기와 사람 대상 설문은 별도다.
- 재현 시 PowerShell에서 아래 환경을 사용한다. 과거 lab-browser 등의 v3 화면 선택자는 현행 회귀 검증에 사용하지 않는다.

```powershell
$env:PLAYWRIGHT_PATH="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
$env:CHROME_PATH="C:/Program Files/Google/Chrome/Application/chrome.exe"
$env:ATELIER_QA_DIR="tmp/play"
node tools/qa/expedition-flow.mjs
node tools/qa/expedition-river.mjs
node tools/qa/expedition-support.mjs
node tools/qa/expedition-visits.mjs
node tools/qa/lab-cafe.mjs
```

## 04 미술 개편 · 2026-12-14

- [인수인계와 새 채팅용 프롬프트](../handoff/atelier-design-2026-12-14.md). 기준 커밋 b374021, 최종 구현 7ea270a. 개발 타이틀에서 원정 지도와 출전 준비를 거쳐 전투로 진입한다. 이전 단일 섬 지도는 4개 권역 지도와 지점 목록으로 바뀌었다. 목표, 성장, 시간 되감기 5회와 저장 형식은 그대로다.
- 화면별 원칙은 [만자천홍](https://www.nintendo.com/kr/games/switch2/aacsa/gamesystem/index.html)의 이동과 명령 분리, [조조전 공략 화면](https://azurea.tistory.com/394)의 지형 파악, [유니콘 오버로드](https://unicornoverlord.atlus.com/)의 부대 정보와 전황 구분을 참고했다. 풍화설월과 페르소나는 인연·메뉴, [옥토패스 트래블러](https://www.square-enix-games.com/en_US/games/octopath-traveler-ii)는 공간감, [용과 같이](https://ryu-ga-gotoku.com/zero-directorscut/)와 [Vampire Survivors](https://store.steampowered.com/app/1794680/Vampire%20Survivors/)는 활동별 선택과 성장 정보에 참고했다. 운명의 연대기 원본은 docs/REUSE.md 기록을 본다.
- 기존 tmp/before14, 대표 전투 tmp/sample14, 최종 tmp/after14. 캡처는 로컬에만 있다. 앞 절에 있는 Chrome 환경과 동일하게 ATELIER_QA_DIR을 tmp/after14로 설정한다. 기존 5개 스크립트에 node tools/qa/expedition-outcome.mjs를 추가한다. npm test 637/637과 node tools/check-assets.mjs, node tools/expedition.mjs 16/16 통과. 일반 공격 예측과 실피해, 부팅 시 원정 전용 시트 제외를 회귀 검사한다.
- 1366×768에서 첫 전투 4턴 12행동 승리와 월광심판, 전원 대기 10턴 전멸과 재도전, 4권역 전환을 확인했다. 360×740, 390×844, 844×390, 1366×768, 1920×1080 모두 제목·지도·편성·전장·공격 예측을 캡처했다. 세로 능력·적 정보 탭, 연화 나루 수문과 덩굴, 흑월 적 차례, 미편성 되감기·인연·공방·재개, 7개 부가 활동과 일반 모드 차단 통과. Chrome 자동 조작 결과이며 물리 기기 및 사용자 관찰 평가는 별도다.

## 04 후속 · 2026-12-14

- [적군·부가 활동·타이틀 전후 및 검사 결과](review04/README.md). 시작 caa05f4, 적군 610750c, 농장 정리 8d2268d, 부가 화면 71eaea2. 꽃돼지 연이와 영냥이의 타이틀은 `lab.html?dev=1&stage=title`에서 확인한다. 일반 카페와 원정 v4 저장 형식, 동료 형태와 전투 수치를 유지했다. 05 이후 본편, 공개 배포와 유료 호출은 범위 밖이다.
- 기존 PowerShell 환경에서 `node tools/qa/expedition-poses.mjs`와 `node tools/qa/expedition-title.mjs`를 추가 실행한다. npm test 638/638, node tools/check-assets.mjs 574/574와 원정 4종, node tools/expedition.mjs 16/16 승리. Chrome에서 flow, river, support, outcome, visits, lab-cafe 통과. 에셋 51,037,803바이트, 카페 런타임 19,915,550바이트. 배포 전에는 실물 기기에서 장시간 동작과 터치 영역, 메모리를 확인한다.

## 2026-12-14 · 04 창가의 편지 통합판

[실행](http://127.0.0.1:5281/lab.html?dev=1&stage=title) · [화면과 40개 검수 항목](premium-review.md) · [설계·출처](premium-design.md) · [화면별 프롬프트](premium-prompts.md) · [인수인계](../handoff/atelier-premium-rebuild-2026-12-14.md)

- 첫 주문·편지·귀환과 책갈피 68486dd, 2785209. 개발 전용 원화 2407c4f, 창가 타이틀·대화창·야영지 찻잔 한 개로 교정 47b3f60.
- [카페와 생활](cafe04.md) 2add7a5, 225bc9e, d1aa971, 3e197b8. [원정과 동료](battle04.md) 68b4324. [결투·성장](duel04.md) 7283080, 28f3411. [장면 음향](score.md) 49b96c0, e38b299. 자동 검수 기록 78d02b2.
- npm test 659건 통과. node tools/expedition.mjs 8개 전장 16경로 승리. node tools/check-assets.mjs 일반 574키와 원정 10키. 전체 51,968,724바이트, 일반 런타임 19,915,550바이트.
- 별도 Chrome 저장으로 첫 주문에서 전장 4턴 승리·답장·일상 복귀까지 확인했다. 기존 v4와 일반 저장은 유지한다. 실제 스마트폰 장시간 성능과 음향, 사람의 플레이 평가는 남아 있다.

## 2026-12-15 · 두 갈래 방어선과 호랑이 서한비

game/lab01-20261213에서 fac600e를 기준으로 작업했다. 5628404는 전장 음악, 6388b40은 좌표 제거와 칸 안내, 6dd5ae0은 원화와 시트, a0c107a는 귀환 뒤 좀비와 방어전·사냥 동작 및 검수다.

- [전장 변경 전](lantern15/before-hunt.png) · [변경 후 호랑이 서한비](lantern15/hunt1440-field.png) · [무너진 성벽의 이동 불가](lantern15/keep868-blocked.png) · [세로 이동 비용](lantern15/garden390-stop.png) · [가로 통행 불가](lantern15/garden844-blocked.png)
- [방어전 변경 전](lantern15/before-guard.png) · [귀환 뒤 청토끼 좀비](lantern15/zombies.png) · [배치 미리보기](lantern15/range.png) · [799 폭](lantern15/guard-799.png) · [세로](lantern15/guard-390.png) · [가로](lantern15/guard-844.png)
- [실제 그리기 함수의 40개 표본](lantern15/poses.png) · [전장 단독 출력 WAV](lantern15/tea-house.wav) · [오디오 측정](lantern15/measurements.json)

### 격리 Chrome에서 조작한 범위

5281 로컬 서버와 Playwright의 별도 컨텍스트에서 검사했다. letter → expedition-return은 첫 주문과 결산, 편지, 4턴 승리, 답장, 복귀와 새로고침까지 장부를 이어 썼다. 좌표 글자를 찾던 검사는 엔진의 행동 목록과 대상 ID를 사용한다. expedition-tutor, expedition-river, operation-play, tactics로 추천 이동·조준·열쇠·덩굴길·되감기·증원·매복·정찰과 여러 폭의 화면을 확인했다. lantern은 칸 위의 마우스, 캔버스 문자, 음원 요청 차단을 검사했다. 868×898 무너진 성벽과 390×844 및 844×390 꽃등 마을에서 정상 재생, 1440×900 검은 호랑이 전장에서 차단 시 악보 전환을 확인했다. 게임 내 음악만 7.5초 녹음해 약 7초를 들었다. RMS 0.053385, 전체 음소거 0, 출력 연결 1개였다.

tactics-browser는 사냥 귀환 전 1레벨을 두 번 끝내고 기지 HP 2, 보상 305G와 194G, 새로고침 후 지갑 및 개발 보스 예고를 확인했다. lantern-defense는 귀환 진행도를 준비한 임시 저장으로 동료 배치, 회전, 방책, 종, 2배속, 다음 무리 보급, 일시정지와 화면 변경까지 조작했다. [5초간 프레임 간격](lantern15/frames.txt)은 1366×850, 301개 표본, 중앙값 16.7ms, 95백분위 16.8ms였다. GPU 실기기나 최대 혼잡 부하의 하한을 뜻하지 않는다.

lab-cafe에서 일반 카페에 원정 모듈이 로드되는 문제를 발견해 공용 시트 그리기를 분리하고 재검사했다. lab-farm은 결산을 한 순 진행해 심기부터 냉차와 이동 보너스까지, moon-hunt는 8개 창 크기의 준비와 전투 화면, rhythm-cafe는 음원 실패·재시도·입력·정산, table-play는 티타임과 기존 시트 100개를 점검했다. 리듬 전곡 풀콤보, 52전 수동 완주, 전 동료의 모든 방향 신규 작화, 장시간 저사양 기기 측정은 하지 않았다.

### 자동 검사

npm.cmd test 706개 통과. node tools/check-assets.mjs 574/574. 별도 art/lantern은 이 예산 검사 밖에 있으며 lantern-poses로 8개 시트의 로드와 40개 동작 표본을 확인했다. node tools/expedition.mjs는 [52개 의뢰 × 두 조건](lantern15/expedition.txt)에서 104승이다.

- [tactics-balance](lantern15/lantern-balance.json)는 4개 레벨 × 4전략 × 25시드다. 별도 4단계 훈련·기술 사용 편성의 단일 시드는 1~20레벨을 모두 통과했다.
- [lantern-balance](lantern15/orders.json)는 12·16·20레벨에서 같은 무강화 기술 편성으로 지휘 방식을 바꾼 300회 비교다. 16레벨은 지휘 없음 10승, 종 22승, 보급 25승, 첫 보급 후 종 18승이다. 20레벨은 순서대로 1, 1, 0, 2승이다. 이는 고정 행동 전략의 결과이며 사람의 승률 추정치는 아니다.

## 2026-12-15 · 카페 동료와 원정 편성

게임 구현은 7d3c3dc(연이와 일곱 동료 시트), ce0ec0a(영입과 거점 기술), fc66ba6(원정 다섯 동료 추가), 76bdadf(카페 바로가기와 원정 교대)다. 기준은 576238a다.

### 격리 Chrome에서 화면을 조작한 검사

- [PC 변경 전](ensemble15/before-home.png)과 [변경 후](ensemble15/home.png), [휴대폰 변경 전](ensemble15/before-phone.png)과 [변경 후](ensemble15/phone.png), [일반 카페](ensemble15/cafe.png), [동료와 인연](ensemble15/friends.png). 방문 카페에서 티타임·마을 의뢰·실시간 거점 방어·사냥·공연을 구분했다. 일반 카페에서는 동료를 직접 열 수 있다.
- [편성 전](ensemble15/before-prep.png)과 [편성 후](ensemble15/prep.png), [합류 조건](ensemble15/contacts.png), [모바일 편성](ensemble15/squad-phone.png), [전장](ensemble15/deployed.png). ensemble.mjs에서 처음에는 서한비 초대가 없음을 확인했다. 세 전장의 승리 표시를 둔 시험 저장에서 모카·무성·서한비 순으로 초대, 교대, 출전하고 실제 전장 명단을 확인했다. 이 세 전장의 승리 과정은 생략했다.
- [거점에 배치한 세 동료](ensemble15/trio.png)와 [세로](ensemble15/guard-phone.png)·[가로](ensemble15/guard-land.png). 영입된 명부를 둔 시험 저장에서 윤달·무성 배치 후 보급으로 모카를 배치하고 윤달과 모카의 기술을 사용했다. 개발 전투실 체크 없이 실행했다.
- Playwright로 로컬 Chrome에 입력했다. cafe-first, table-play, letter, expedition-return으로 연이 클릭 반응, 영업 중 지원, 첫 주문과 계산·결산, 꽃등 마을 4턴 승리, 귀환 답장과 새로고침을 확인했다. lab-cafe로 일반·개발 동료와 방어전·농장·사냥 진입을 확인했다. moon-hunt, lantern-defense, lantern도 통과했다. 전장 음악은 keep와 garden에서 destinycafe-05, 네트워크 차단한 hunt에서 score와 running 상태를 확인했다. 이번 변경에서 새 청취 평가는 하지 않았다.
- premium과 prep-day는 폭 320~1920의 8개 크기에서 검사했다. [카페 측정](ensemble15/counter.json)에서 주요 조작부 가림 0건. 320·360 폭 편성은 세로 스크롤을 쓴다. 방어전 294개 프레임 간격의 중앙값 16.7ms, 95백분위 16.8ms. 실기기 성능은 별도다.

### 자동 검사와 한계

- [전투 12명 동작 영상](ensemble15/ensemble.webm)은 게임 렌더러를 별도 캔버스에서 재생한 무음 비교 영상이다. [카운터 포함 표본](ensemble15/ensemble-poses.png). ensemble-poses --video는 457칸의 불투명 픽셀 수와 영상 디코딩을 확인하고 lantern-poses는 40개 동작 표본을 확인한다. 모든 프레임을 수동 대조한 것은 아니다. 세로 보행은 기존 방향 시트를 병용한다.
- npm.cmd test 709개. node tools/check-assets.mjs 574/574. art/lantern은 이 집계에서 제외된다. node tools/expedition.mjs 52전 × 2방식 104승. 새 동료 조합 전부를 52전에서 완주한 기록은 아니다.
- [tactics-balance 비교](ensemble15/strategies.json). 4개 레벨 × 5개 편성 × 25시드. 윤달·무성·모카·영냥이·등불·방책 순서로 기술을 쓰는 ensemble은 무훈련으로 1·6·12레벨에서 각각 25승, 20레벨 0승이다. 별도 [20레벨 150회](ensemble15/training.json)에서 4단계 훈련과 첫 보급 후 종을 쓴 경우 16승이다. 자동 배치 기준이며 플레이어 승률 추정치는 아니다.

## 2026-12-15 · 세로 보행, 후반 방어와 생활 조작

기준 2c28473. 4be318f에서 방어 난도와 돌진 범위, ca888f1에서 동료·적 이동과 퇴장, 8836d20에서 조리·농장·수프·공연과 재현 검사를 적용했다. 모두 game/lab01-20261213 로컬 커밋이다.

### 그림과 이동
[동작 영상](stride5/stride.webm)은 전용 캔버스에서 실제 렌더러를 호출한 비교 영상이다. [시트 표본](stride5/sheets.png)은 21장 각 행의 두 자세를 보여 준다. 6×6 투명 원화 21장 756칸 중 144칸은 12명 동료의 앞뒤 이동, 576칸은 적 디자인 16종, 36칸은 공연이다. 기존 가로 동료 행동과 카페 근무복은 유지했다. 적 직군과 사냥 보스 중에는 같은 원화를 쓰는 변형이 있다. 좌우는 반전한다. 네트워크 오류 시 대체 그림이 보일 수 있다.

[연이 이전](stride5/before-yeoni.png) · [새 이동](stride5/yeoni.png) · [영냥이 이전](stride5/before-neo.png) · [새 이동](stride5/neo.png) · [박쥐](stride5/bat.png) · [손](stride5/hand.png) · [일반 청토끼](stride5/left.png) · [방어전 이전](stride5/before-zombies.png) · [좀비](stride5/zombies.png).

### 로컬 5281 격리 Chrome의 화면 입력
Playwright에서 클릭, 키보드, 터치로 조작하고 저장과 캡처를 확인했다. 사용자 브라우저 저장은 열지 않았다. 일부 진행 조건은 개발용 초기 상태로 준비했다. 실기기나 사용성 조사 결과는 포함하지 않는다.

- cafe-first, hand-cook에서 인간 연이의 계산대 반응과 영업, 주문을 확인했다. [라테 이전](stride5/before-390-fortune_latte-tool.png)과 [수정 뒤](stride5/390-fortune_latte-tool.png)를 비교했다. 손을 대기 전에는 도구가 멈춰 있고 아래 자동 눈금은 별도로 작동한다. [밀대 키보드](stride5/1440-flower_cookie-keys.png)는 방향키와 Enter, 음료는 스페이스바를 쓴다. Esc가 도구 조작 중 창부터 닫던 문제를 수정했다. 폭 1536 마우스, 390·844 터치, 1440 키보드의 쿠키·라테 8건에서 완벽과 단일 작업 등록을 확인했다.
- lab-farm에서 [다음 밭](stride5/next-plot.png)으로 이동할 때 행동력이 그대로임을 확인했다. 재배 1순만 결산 함수로 진행했다. 심기·돌보기·수확 후 냉차를 원정에 가져가 이동 +1과 재접속을 확인했다.
- moon-hunt에서 320~1920 폭 8종으로 출발과 귀환을 확인했다. 별도 --boss는 동작을 켜고 영냥이 공격·체력 강화 30의 일회용 저장을 사용했다. 처음에 [이동 후 멈춰 패배](stride5/hunt-down.png)했다. [위](stride5/1366-ArrowUp.png)와 [아래](stride5/1366-ArrowDown.png) 이동 후 계속 돌아다니고, [수프 회복량](stride5/1366-soup.png)의 줄바꿈을 고친 뒤 64.6초에 수프를 썼다. [1단계 보스 처치](stride5/1366-clear.png)와 귀환, 보상 기록을 확인했다. 처치 연출은 최대 12개를 450ms만 그리며 저장에는 남기지 않는다.
- rhythm-cafe는 음원 실패 후 다시 시작해 쉬움 yeoni-01 한 곡의 모든 노트를 키보드와 터치로 눌렀다. [판정](stride5/rhythm-32.png)과 [결과](stride5/integrated-completion.png), [재접속 기록](stride5/integrated-completion.json)에서 60콤보, 91.25%, 보상 1회가 확인됐다. 오류 플래그 audioFailure는 의도적으로 차단한 첫 시도다. 오디오 청취 평가를 하지는 않았다.
- expedition-stride, lantern, ensemble으로 이동·공격·장애물·초대·교대를 검사했다. lantern-defense에서 배치·회전·종·배속·[가로 화면](stride5/guard-844.png)을 확인했다. late-play는 달빛 정원 20레벨 훈련 4 무보상 개발실에서 영냥이·서한비·연이·루나를 배치한 판이다. [돌진 경고](stride5/charge.png) 중 종을 눌러 판정이 10틱 미뤄졌고 [기지 6/6으로 승리](stride5/late-end.png)했다. 처치 35, 누출 0, 보상 0G다.

### 자동 검사
- npm.cmd test 713개 통과. node tools/check-assets.mjs 574/574개, node tools/expedition.mjs 원정 52전 × 2조건 104승. art/stride는 별도 파일이므로 stride-sheets에서 756칸 경계와 메타데이터 일치, stride-play에서 앞뒤 336칸의 새 소스와 각 방향 6개 좌표를 확인했다.
- node tools/qa/late-defense.mjs로 같은 시드·지도·전략의 [이전](stride5/before-late.json)과 [이후](stride5/late.json)를 각 2,400번 비교했다. 8개 레벨 × 2개 편성 × 훈련 3종 × 지휘 2종 × 25시드다. 윤달·무성·모카 중심 훈련 2의 17~20레벨은 지휘 없이 20·0·0·2승에서 20·8·7·6승, 첫 보급 후 종을 쓰면 23·20·13·9승에서 25·24·21·18승으로 변했다. 무훈련으로 이 편성을 쓰면 19~20레벨은 여전히 0승이다. 초기 지갑과 영입 속도는 시뮬레이션에서 제외했다.
- 방어전 약 5초 301개 프레임 간격의 95백분위는 전후 모두 약 16.8ms였다. 원정은 [이전](stride5/before-measure.json)과 [이후](stride5/measure.json)에서 짧게 측정했다. 저사양 장치에서의 장시간 성능과 전 캐릭터 전장별 플레이는 확인하지 않았다.

## 2026-12-15 · 배달길, 영업과 적 직군

로컬 game/lab01-20261213의 3e76d6a에서 시작했다. 674a82b에 첫 장보기와 사냥 귀환, 단일 주문 조리, 소개 손님을 추가했다. 3899fe1은 방어 의뢰 20편과 중반 협공, 후반 증원 간격을 다룬다. 639fbd5에는 직군 시트 23장과 정찰·복귀 표시가, 435700a에는 재고 보충과 장부, 묶음 조리 재선택, 옛 좌표 문구를 찾던 원정 검사의 수정이 들어 있다.

### 일반 카페에서 시작한 Chrome 플레이

로컬 5281의 격리된 Chrome에서 Playwright로 화면의 버튼과 키를 직접 조작했다. 영업은 매번 600 게임초로 상단 3배속을 사용했다. 방어는 2배속이다. 원본 저장과 개발 저장은 열지 않았다. 새 일반 슬롯의 실제 저장을 빈 브라우저에 그대로 복원해 구간을 비교했다. 개발 전투실, 보유금 변경, 해금 주입, 자동 승리는 사용하지 않았다. [수치와 시도별 기록](career/results.json)에 개인 저장 내용은 넣지 않았다.

- normal-shift와 normal-defense로 600G에서 출발했다. [첫 주문](career/first-order.png)부터 39건을 서빙해 매출 14,280G, 지갑 14,880G로 마쳤다. [첫 사냥](career/first-hunt.png) 후 카페로 돌아가 영냥이와 루나만 편성했다. 두 사람의 1~4단계 영구 훈련에 모두 8,400G를 썼다. 조정 전 1~20단계를 통과해 HP 3, 24,353G로 귀환했다.
- 첫 경로의 10단계 승리 저장으로 조정 후 11~20단계를 플레이했다. 11단계 HP가 5에서 3으로 줄었다. 14단계는 한 번 실패하고 4단계 훈련 후 통과했다. 18단계 한 번, 19단계 두 번 실패했다. 실패 시 지급은 모두 0G였다. 이 경로는 20단계 HP 2, 24,345G로 마쳤다.
- 같은 경로의 18단계 승리 저장에서 최종 UI로 19~20단계를 다시 진행했다. [적의 공격을 살피고](career/scout.png) [복귀 표시](career/redeploy.png)가 뜨면 루나를 각 전투에서 두 번씩 재배치했다. 재검수에서 두 단계 모두 첫 시도에 HP 6으로 방어했다. [마지막 답장](career/delivery-20.png)까지 확인했다. 잔액은 24,430G다. [변경 전](career/before-19.png)과 [변경 후](career/after-19.png)는 같은 레벨의 서로 다른 시점이다. [세로](career/opponents-phone.png)와 [가로](career/field-wide.png)에서도 눌러 확인했다.
- 첫 경로의 24,353G 귀환 저장으로 다음 영업을 비교했다. [재고 안내](career/stock.png)에서 [기본 재료 일괄 보충](career/cart-phone.png)을 골라도 확정 전에 돈을 쓰지 않는다. [한 메뉴 먼저 조리](career/single.png)도 실제로 실행했다. 조리 대기열 등으로 묶음 시작 자체가 실패했을 때의 재선택은 별도 단위 검사로 확인했다.

| 두 번째 영업 방법 | 서빙 | 매출 | 배달 횟수 | 재료 구입과 배달비 | 결산 지갑 |
|---|---:|---:|---:|---:|---:|
| 남은 재료만 사용 | 1 | 706G | 0 | 0G | 25,179G |
| 떨어진 품목을 5개까지 | 55 | 21,078G | 16 | 4,875G | 41,444G |
| 기본 재료를 15개까지 | 60 | 23,294G | 3 | 3,531G | 44,951G |

[PC 결산](career/closing.png)과 [세로 결산](career/closing-phone.png)에서 소개 10팀의 팁 785G가 총 팁 835G 안에 들어간다. 영업 결과 22,227G는 매출과 팁에서 사용 원가 1,902G를 뺀 값이다. 지갑 증가분은 귀환 기준 20,598G, 개점 전 주문 1,451G를 반영한 시작 잔액 기준 22,049G다. 각 조건 한 번의 플레이 결과이며 실시간 입력과 주문 구성도 달라질 수 있다.

### 자동 검사와 남은 범위

- npm.cmd test 720개 통과. node tools/check-assets.mjs 등록 에셋 574/574. node tools/expedition.mjs 52전 두 조건 104승. tools/qa/stride-sheets.mjs는 별도 PNG 44장 1,584칸을 검사했다. stride-play는 51종의 세로 이동 612컷을 렌더러로 확인했다. [새 직군 23종 비교](career/roles.png)와 [보행·공격·퇴장 영상](career/motion.webm)은 게임 렌더러를 쓰는 검사 장면이다.
- node tools/qa/cafe-career.mjs tmp/career-final.json 8로 시드 8개와 배치 3종을 비교했다. 새 일반 카페에서 5단계마다 한 번씩 총 4회 영업한다. 변경 전 490전, 변경 후 491전으로 양쪽 모두 24개 경로가 재시도 포함 20단계를 통과했다. 첫 시도 성공은 18단계 20→23, 19단계 21→20, 20단계 22→19였다. 11단계 평균 HP는 6.0→5.3이었다. 후반에는 재배치와 보급을 고려해야 한다.
- 자동 검사 24개 경로 모두 네 번째 영업 직후 월말 이자로 잔액이 0G가 됐다. 이어지는 방어 보상으로 다시 영업 자금을 확보할 수 있었다. 기존 1억 빚과 이자 규칙은 유지했다. 카페 수익만으로 장기 상환할 수 있는지는 검증하지 않았다. 브라우저 플레이는 두 번째 영업까지이며 5년 경영 전체와 실기기 성능은 확인하지 않았다.
- normal-review로 1536×980, 390×844, 844×390에서 구매 취소와 장부 확인 전후 잔액을 대조했다. 별도의 개발용 회귀 검사로 expedition-stride, expedition-clash, lantern-defense, moon-hunt --quick을 실행했다. expedition-clash는 8개 크기에서 확인했다. 방어 표본 301회의 프레임 간격 중앙값 16.7ms, 95백분위 16.8ms다. 사용자 저장이나 일반 플레이 수치와 분리된 측정이다.
- 재현하려면 ATELIER_QA_DIR에 빈 검수 폴더를 지정하고 tools/qa의 normal-shift.mjs, normal-defense.mjs를 차례로 실행한다. 이어서 normal-shift.mjs return을 실행한다. ATELIER_BULK=1은 일괄 담기, ATELIER_RETURN=1은 동료 재배치, ATELIER_RESPONSIVE=1은 19단계의 모바일 비교를 켠다. normal-review.mjs는 같은 폴더의 return.json과 day2.json을 사용한다. 도구는 격리된 Chrome에서만 실행한다.

## 2026-12-15 · 카페 화면 개편 · 44c8eb7

- 이전 버전 50809ee의 [일반 영업 준비](salon/before.png)와 [달빛 정원](career/scout.png). 같은 일반 저장으로 확인한 [새 영업 준비](salon/hall-pc.png), [시작 화면](salon/continue-laptop.png), [방어 의뢰](salon/briefing-pc.png), [20단계 진행](salon/stage-20.png).
- 모바일의 [이어하기](salon/continue-small.png), [세로 영업](salon/hall-phone.png), [가로 영업](salon/hall-landscape.png), [조리](salon/service-phone.png), [배치](salon/deck-phone.png). 360×740, 390×844, 844×390은 Chrome 뷰포트다. 실제 단말의 터치 감도는 확인하지 않았다.
- PC에서는 영업 준비와 주문을 오른쪽에 배치했다. 기본 홀의 넓은 화면만 가로 간격을 조정한다. 첫 검수에서 노트북의 등받이가 번호를 덮어 상판과 의자의 크기를 조정했다. 타이틀 메뉴의 이중 스크롤을 없애고 1366×768과 844×390에서 일반 영업 준비 패널 높이가 화면 안에 들어오는지 확인했다. 첫날 안내나 주문이 많아지면 패널을 스크롤할 수 있다.
- 격리된 헤드리스 Chrome에서 Playwright가 실제 게임 버튼을 조작했다. 화면은 캡처로 직접 검토했다. 사람의 수동 완주 기록은 아니다. 일반 저장 18단계에서 normal-defense.mjs win-18을 시작해 달빛 정원 19, 20단계를 각각 HP 6, 유출 0, 1426G, 1487G로 통과하고 카페에 복귀했다. 이전 일반 복귀 저장으로 normal-shift.mjs return에서 영업을 한 회 진행했다. 주문 60건, 매출 23577G, 결산 결과 22538G, 잔액 43045G였다. 이 두 검사는 서로 다른 복제본으로 실행했다.
- 최종 UI로 salon-ui.mjs에서 새 게임 1920×1080, 이어하기, 직원 서랍, 정원 편성, 모카 배달, 영업 시작과 첫 주문을 확인했다. normal-review.mjs에서 배달 취소와 결산 장부를 열고 잔액이 그대로인지 확인했다. 별도의 lantern-defense.mjs 회귀 검사에서 오류와 누락 0건, 프레임 간격 301개 중앙값 16.7ms, 95백분위 16.8ms였다. 측정값은 해당 실행 환경에 한정한다.
- npm.cmd test 722개 통과. node tools/check-assets.mjs 574/574, node tools/expedition.mjs 104회 승리. art/salon의 PNG 세 장은 등록 에셋 집계 밖이며 실제 화면으로 확인했다. impeccable detect에서 나온 글꼴 별칭 두 건을 DESIGN.md에 기록했다. 색·글자 크기 등 권고 176건은 일괄 적용하지 않았다. 검사 후 재측정은 하지 않았다.
- 오디오·전투 규칙·성장·경제·저장 형식은 바꾸지 않았다. 이번 화면 검수는 음원 청취를 포함하지 않는다. 사냥·리듬·농장·턴제 원정의 개별 화면은 이 변경 범위에 들어가지 않는다.

## 2026-12-15 · 사냥터와 농장, 공연, 턴제 전장

7da945b에서 시작해 556a45a에 구현했다. [작업 기록과 재현 방법](../handoff/atelier-trips-2026-12-15.md). 브라우저 항목은 격리한 Chrome에 Playwright로 마우스·키보드·터치 입력을 보낸 결과다. 사람이 직접 조작하거나 청취한 평가와 구분한다.

| 활동 | 변경 전 | 변경 후 | 확인한 내용 |
| --- | --- | --- | --- |
| 영냥이 사냥터 | [초반](trips/before-1366-live.png) | [정원](trips/1366-live.png) · [세로](trips/390-live.png) · [보스](trips/1366-boss.png) | 일반 저장에서 출발·이동·일시정지. moon-hunt 8개 화면 크기에서 귀환. 별도 --boss는 영냥이 공격·체력 강화 30으로 수프 사용, 1단계 처치와 [보상](trips/1366-clear.png) 확인. 55단계 이후 원화는 일반 성장으로 도달하지 않았다. |
| 농장 | [심기](trips/before-plant.png) | [새싹](trips/plant.png) · [납품](trips/normal-farm.png) · [물 주기](trips/normal-water.png) | normal-shift에서 일반 3·4일차에 각각 70건과 42건 서빙. 4월 잔액 0G에서 찻잎 3개 납품으로 350G, 밀을 심고 326G. 건조한 날 물을 준 뒤 85%, 돌보면 100%로 표시. 별도 lab-farm은 결산 함수를 1순 진행한 뒤 [수확](trips/harvest.png)·냉차·이동 효과와 재접속을 확인했다. |
| 공연 | [무대](trips/before-rhythm-6.png) | [PC](trips/normal-concert.png) · [모바일](trips/rhythm-6.png) · [연습](trips/rehearsal.png) · [가로](trips/rehearsal-wide.png) | 일반 6콤보. rhythm-cafe 개발 저장은 음원 실패, 완곡, 5·13마디에서 한 음씩 건너뛴 결과과 복습, 재접속·중복 정산 방지 확인. 마지막 실행은 883,333점, 39콤보, 169G였다. |
| 턴제 전장 | [꽃등](trips/before-garden-ready.png) | [첫 전장](trips/garden-ready.png) · [도착 예고](trips/road02-probe.png) · [흑월](trips/eclipse-ready.png) · [세로](trips/390-predict.png) · [가로](trips/844-move.png) | 개발 원정의 operation-play, expedition-clash, expedition-tutor에서 5개 전장 진입, 3턴 증원, 매복·정찰, 첫 공격, 적 차례, 승리 및 회전 확인. |

자동 검사로 npm.cmd test 727개, node tools/check-assets.mjs 574/574, node tools/expedition.mjs 52전 두 조건 104회 승리. PNG 여섯 장은 별도로 경로·크기를 확인했다. impeccable detect는 seasons.css와 recital-review.js에서 패턴 경고 0건, 색상과 글자 크기 등 권고 113건으로 기존 카페 화면과 맞춘 값을 유지했다. 저장·성장·경제·연주 판정·전투 규칙·오디오는 바꾸지 않았다.

## 2026-12-15 · 카페 수입으로 키운 영냥이와 확장 전장

구현 8c83d34 (원정), a488855 (음악), f03d77f (훈련·보급·정산). 기존 일반 저장과 개발 저장은 분리한다. 검수는 새 Chrome 컨텍스트에서 했다. 일반 진행에는 개발실, 시간 단축 아이템 지급, 저장 수치 편집을 쓰지 않았다.

### 일반 카페와 달빛 사냥터

- [첫날 영업 정산](growth/cafe.png)에서 39명을 응대하고 14,880G를 보유했다. [훈련과 보급](growth/packed.png)에서 1,800G를 내고 무료로 받은 수프 1개에 두 개를 더 샀다. 남은 금액은 1,080G다. 안내를 읽자마자 출발하거나 계절 이야기가 준비 창을 덮던 문제를 고쳤다.
- Chrome에서 Playwright 키와 클릭을 실시간으로 입력했다. [갈림길](growth/fork.png)에서 휴식을 고르고 같은 첫날 수입으로 준비한 두 경로를 비교했다. 일반 엔진으로 준비까지 마친 저장에서 [69초 만에 첫 보스 격파](growth/first-win.png). 첫 정산부터 브라우저에서 구매한 경우 [83초 패배](growth/first-loss.png), 보스 앞에서 회전 반경을 줄인 경우 70초 패배. 반복 경로와 입력 시점이 달라 승률 추정에는 쓸 수 없다. 방어 의뢰 수입까지 있는 별도 4일 차에는 동일 훈련 4회 조건에서 반격 추가 전 패배, 추가 후 [71초 승리](growth/four-win.png)를 봤다.
- 후반은 일반 영업과 사냥을 엔진 명령으로 진행한 41일 차 저장에서 브라우저로 이어 했다. 영냥이 탐사 Lv.183, 공격 1278, 체력 강화 1151, 발걸음 12. [99단계 흑월의 핵](growth/boss99.png)을 수프 3개로 처치했다. 게임 시간 447,237ms, 1,600처치, [100단계 개방과 귀환](growth/result99.png). 이 판은 갈림길 선택을 놓쳤다. 이후 선택 버튼을 바로 보이게 하고 초반에서 조작을 확인했다.
- 위 99단계 귀환 화면은 수정 전이다. 긴 재료명이 왼쪽 항목을 한 글자씩 밀던 문제를 수정했다. 같은 시작 저장으로 엔진에서 만든 별도 2단계 클리어 정산을 [PC](growth/loot-1440.png), [세로](growth/loot-390.png), [가로](growth/loot-844.png)에서 렌더링했다. 가로 넘침 0px, 버튼까지 스크롤 검증. 캐릭터 그림을 불러오기 전 정산 레이아웃만 검사했다.

### 자동 진행과 한계

초기 전략은 6단계에서 8일 연속 실패했다. 훈련, 휴식, 강화 배분과 월말 이자·독촉에 대비한 환전까지 적용했다. 첫날 일반 영업 정산부터 `node tools/qa/hunt-career.mjs <일반정산.json> <출력폴더> 100 60`으로 매일 엔진 명령과 600초 영업을 이어갔다. [2~40일 기록](growth/days.csv)은 사냥 후 다음 영업까지 한 행이다. 5일 차 7단계에서 진전 없이 귀환했고, 40일 차에 100단계를 통과했다. 누적 손님 2,120명, 훈련비 92,300G. 한 전략과 저장의 결과이며 전 구간을 사람이 실시간으로 완주한 기록은 아니다.

### 전장과 음악

- [이전 꽃등 전장](trips/garden-ready.png)에서 [확장 편성](growth/deployment.png)으로 변경했다. 첫 전장 12×16 또는 18×20, 확장 일반 9명·고난도 12명으로 출발한다. 개발 원정 Chrome에서 편성 변경, 크기 전환, 출전, 턴 종료를 시험했다. 수비를 방치한 [고난도 4턴](growth/flanks.png)에 14명이 남고 두 동료가 이탈했다. [세로](growth/portrait.png), [가로](growth/landscape.png) 포함 5개 크기에서 확인했다.
- `node tools/expedition.mjs` 기본 104회, `node tools/qa/front-balance.mjs` 확장 [52전 × 3난이도](growth/trials.csv) 156회 승리. 확장은 시드 613의 자동 탐색으로 공략 가능성을 확인했다. 체감 난이도나 이용자 승률은 별도 검증이 필요하다.
- [악보와 녹음 9종](SOUNDTRACK.md) 및 변경 전 [영업](growth/before-shift.wav)·[농장](growth/before-farm.wav)·[전투 악보](growth/before-battle.wav). Chrome 믹서의 대표 구간을 녹음해 직접 듣고 비교했다. 실제 스피커와 모든 곡의 전 구간은 검수하지 않았다. 서비스 연주곡의 여러 구간을 확인했고, 불러오기 실패 시 악보로 이어졌다.
- `npm.cmd test` 732개, `node tools/check-assets.mjs` 574/574. Chrome 스크립트는 tools/qa의 hunt-play, hunt-result, front-play, listen, lantern, ost를 사용했다. 5281 대신 격리된 5296 서버에서 실행했다.

## 2026-12-16 · 카페 연주곡과 달빛 사냥터 이전 원화

시작 4a0ae97. bb57f48에서 기존 서비스의 무가사 연주곡을 연결하고 e424fc7에서 사냥 중 영냥이와 적 20종의 시트와 동작을 고쳤다. 서한비는 별도 전용 시트를 유지했다. 저장·보상·충돌·공격 판정은 그대로다.

- [일반 영업](moon16/cafe.png)에서 첫 서빙 후 Kindness 재생. [곡 목록과 청취 범위](SOUNDTRACK.md), [서비스 디코딩 로그](moon16/playback.txt). Chrome service-bgm에서 영업·피버 연속 재생, 다음 곡 전환, 사냥 장면별 분리, 음소거, 공연과 방어전, 연결 실패를 확인했다. ost, lantern에서 선곡·복귀와 원정 음악도 확인했다. score와 listen은 외부 음원 요청을 차단한 뒤 합성 출력과 이전 음량 0을 검증했다.
- [이전](moon16/before.png)과 [수정 후](moon16/after.png)는 같은 일반 첫날 정산에서 출발한 별도 플레이의 38초 부근이다. [첫 보스](moon16/boss.png), [귀환](moon16/return.png). Chrome에서 hunt-play first로 키·버튼을 실시간 입력해 89,689ms에 91마리 처치, 1단계 클리어와 정산을 확인했다. 플레이마다 입력 시점은 다르다.
- [390×844](moon16/portrait.png)와 [844×390](moon16/landscape.png)은 독립 브라우저에서 이동·방향 전환·귀환과 The war 재생을 확인했다. 초기에 다음 날 준비 저장에서 PC 바로가기를 찾던 검사는 모바일에서 실패해 첫 정산에서 열리는 공통 준비 화면으로 경로를 맞췄다. 모바일 가로 시야 배율도 보완했다.
- [시트 동작 비교](moon16/poses.png)는 classic-art로 실제 렌더러를 호출한 표본이다. 사냥터의 모든 단계와 모든 적을 수동으로 잡은 기록은 아니다. 네 방향 원화와 디딤·공격 동작, 적의 공격·피격·퇴장 셀 범위는 자동 검사했다.
- npm.cmd test 736개, node tools/check-assets.mjs 574/574. 사용자 저장은 사용하지 않았다. [인계](../handoff/atelier-moon-2026-12-16.md)

## 2026-12-16 · 달빛 사냥터 네 방향 동작

3b232a3에서 시작했다. aa547b8에서 영냥이와 적 21종을 부위별 곡선으로 다시 그렸다. 2896b98에서 청토끼 정찰병의 한 팔 돌진, 변이 청토끼의 양팔 강타, 검은 손 군주의 사슬을 보완하고 실제 판정에 연결했다. 외형과 동작 변경은 달빛 사냥터에 한정한다.

- [이전 화면](moon16/after.png) · [새 화면](poses16/hunt.png) · [이전 표본](moon16/poses.png) · [새 22종 표본](poses16/poses.png) · [6종 느린 재생](poses16/motion.gif). GIF는 reel.mjs로 두 걸음씩 방향을 바꾸어 그린 비교용이다. 실시간 녹화와 재생 속도가 다르다.
- 영냥이는 방향마다 걷기 12, 공격 12, 피격 8, 대기 4, 쓰러짐 12, 시전 12컷이다. 적은 시전을 제외한 48컷씩이다. 좌우는 같은 관절 설계의 좌우 대칭을 사용하고 앞뒤는 얼굴·의상·가려지는 순서를 따로 그린다. 두 해상도를 합쳐 44장, 39,925,976바이트다. 기기에 맞는 크기와 화면에 필요한 종류만 읽는다.
- Chrome 1440×900에서 Playwright로 첫날 일반 정산 저장 사본을 불러와 훈련·수프 구매 후 이동·카드 선택·전투·귀환까지 진행했다. [첫 보스](poses16/boss.png)는 70.733초, 66처치, 1단계 클리어. 훈련·이동·수프 없이 [영냥이 쓰러짐](poses16/fall.png)은 45.736초, 48처치. 보스와 영냥이의 마지막 12컷을 각각 캔버스 호출로 확인했다. 이 PC 기록 이후 정찰병 등 4종의 동작을 보완했다.
- 최종 [390×844](poses16/portrait-turn.png)와 [844×390](poses16/landscape-walk.png) Chrome 모의 기기에서 144px 영냥이 셀, 이동과 방향 전환, 첫 처치, 귀환 및 음악 키 dest1nova-38을 확인했다. 음악은 이번에 변경하지 않았다. [캔버스 출력 셀 수](poses16/draws.txt)는 방향별로 다른 셀을 합산한 값이다. 모바일 검사는 첫 처치 전 귀환하던 경로를 수정 후 다시 통과했다.
- npm.cmd test 740개 통과. node tools/check-assets.mjs 574/574. node tools/expedition.mjs 52전 × 2 경로 승리. node tools/moon-art/check.mjs는 두 규격 8,544칸의 크기·경계·공백·동작별 중복을 검사했다. node tools/qa/moon-action.mjs는 4,272칸 렌더 호출, 전 종 표본 출력과 새 그림 요청 실패 시 대체 경로 반환을 확인했다. 후반 적까지 모든 전투를 손으로 진행하거나 실기기 성능을 측정한 결과는 아니다. [인계](../handoff/atelier-poses-2026-12-16.md)

## 2026-12-16 · 달빛 사냥터 일러스트 재제작

바로 앞 기록의 도형판은 반려됐다. b8da28a에서 영냥이·정찰병 원화를, 6511f8d에서 나머지 방향과 보완 원화 및 프롬프트를 보존했다. 0360505에서 22종의 새 WebP와 재생·검사 코드를 연결했다. 생성 PNG 41장, 게임용 WebP 44장(두 규격 합계 14,932,348바이트). [규격](../ASSETS.md) · [인계](../handoff/atelier-hunt-illustration-2026-12-16.md)

- [반려 화면](poses16/hunt.png) · [새 참격](illustration16/hunt.png) · [보스전](illustration16/boss.png) · [처치 직후](illustration16/boss-fall.png) · [귀환 정산](illustration16/result.png) · [영냥이 쓰러짐](illustration16/fall.png)
- [전체 표본](illustration16/poses.png)과 [6종 느린 재생](illustration16/motion.gif). GIF는 reel.mjs의 셀 비교용이며 실제 전투 속도와 그림자 기준 위치 이동은 게임에서 확인한다. 모자 금사와 볼 털, 정찰병의 깃털과 쌍안경을 PC 원배율과 확대 화면에서 확인했다. 방향별 붓질과 털·장식의 세부 모양에는 차이가 남는다.
- 별도 Chrome 프로필과 일반 첫날 정산 사본으로 Playwright 입력을 자동화했다. 기존 5298 포트가 점유 중이고 대체 서버 연결도 시간 초과여서 로컬 요청을 같은 체크아웃의 파일로 응답했다. 사용자 저장에는 접근하지 않았다. 수동 플레이나 물리 기기의 성능 측정은 하지 않았다.
- 1440×900 hunt-play.mjs first는 85.612초 81처치 후 보스전 패배, down은 45.725초 48처치 후 패배했다. 이후 거대한 검은 손의 뒷모습과 박쥐 날개 기준점을 보완했다. close는 70.309초 67처치로 1단계를 클리어하고 귀환했다. 영냥이 걷기·참격 각 24셀과 보스의 마지막 3셀을 실제 캔버스에서 확인했다.
- [390×844 세로](illustration16/portrait-battle.png)와 [844×390 가로](illustration16/landscape-battle.png)는 각각 이동·전환·참격·피격·첫 처치·귀환을 확인했다. 후반 적은 전투 진행 대신 Chrome 렌더러에서 검사했다.
- npm.cmd test 741개, node tools/check-assets.mjs 574/574, node tools/expedition.mjs 52전 × 2경로 승리. node tools/moon-art/check.mjs에서 두 해상도 2,440셀 경계 접촉·공백·동작 내 중복 0건. node tools/qa/moon-action.mjs에서 1,220셀, 동작 줄이기 자세, 21종 180마리 동시 그리기와 새 프로필에서 시트 요청 차단 시 대체 경로 반환을 확인했다. 기존 프로필에서 실패를 재현하려고 하면 이미 디코딩한 그림이 남아 있어 새 프로필로 분리했다.
