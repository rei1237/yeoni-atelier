# 창가에서 꽃등 마을까지

2026-12-14 · [통합판 타이틀](http://127.0.0.1:5281/lab.html?dev=1&stage=title) · [이전 카페 검수](salon04.md)

## 출전 준비와 전투

[기존 편성](daylight04/before-party.webp) → [새 편성](daylight04/party.webp) · [휴대폰](daylight04/party-phone.webp)

큰 인물화에 시작 위치와 HP를 붙이고, 교대할 동료와 출발 칸을 장부에 모았다. 여백이 충분한 큰 화면에서는 실제 지도의 출발 구역을 확대한다. 금테와 번호가 선택한 동료의 위치를 가리킨다. 전체 지형과 적은 전장과 적군 탭에서 확인한다. 320×568에서 첫 안내를 펼치면 아래로 조금 스크롤해야 한다.

[기존 전장](daylight04/before-board.webp) → [이동 범위](daylight04/field.webp) · [공격 예측](daylight04/forecast.webp) · [세로 이동](daylight04/route.webp) · [가로 명령](daylight04/horizontal.webp) · [320px 예측](daylight04/phone.webp)

![이동할 칸과 적의 예고](daylight04/field.webp)

- 기존 칸마다 테두리와 글자가 겹치던 문제를 줄였다. 청록 범위는 실제로 멈출 수 있는 칸끼리만 잇는다. 발자국은 이동, 붉은 빗금과 느낌표는 적의 공격 예고, 금빛 선은 선택 경로다. 고지의 원거리 보너스를 포함하는 금빛 점선과 실제 명령이 있는 표적의 모서리 표시를 구분했다.
- 아군은 도착 미리보기에서 한 번만 그린다. 전투 중 선택한 동료는 하단의 큰 초상으로 구분한다. 좌우의 꽃밭과 마을 물건은 칸 밖에 그렸다. 길게 누르면 실제 지형과 이동 비용을 볼 수 있다.
- 일반 피해, 필살과 받을 피해를 비교할 때 지휘창이 지도 위에 올라가던 문제를 고쳤다. 예측은 일반 공격 기준이다. 공격 취소와 이동 취소를 구분하고 실제 명령은 확정할 때만 보낸다.
- 키보드로 교대 후 이동할 때 화면 읽기 좌표가 이전 인물에 남아 잘못된 칸에 도착하는 현상을 고쳤다. 동료를 다시 선택하고 방향키로 이동할 때 시작 좌표와 목적지를 모두 검사한다.

[결투](daylight04/duel.webp) · [레벨 상승](daylight04/level.webp) · [승리와 귀환](daylight04/win.webp)

## 달빛 사냥터

[기존 준비](daylight04/before-hunt.webp) → [달빛 사냥터](daylight04/lodge.webp) · [휴대폰](daylight04/lodge-phone.webp)

![영냥이와 출발 장부](daylight04/lodge.webp)

- 선택한 사냥꾼을 원화로 보여주고, 단계와 출발 확인에 실제 도전 정보와 준비 시간을 표시한다. 도감과 업적은 위쪽에 두었다. 원래 명단 세 자리 중 잠긴 동료는 이름과 초상을 공개하지 않는다. 장비와 물품, 성장 기록에서 기존 공방으로 이어진다.
- 사냥 중 체력·경험치·시간을 밝은 상단 띠로, 소모품과 귀환 명령은 하단으로 나눴다. 바로 퇴각했을 때 출발 알림이 결과 제목에 겹치던 문제를 고쳤다.

[장비](daylight04/gear.webp) · [성장](daylight04/growth.webp) · [도감](daylight04/codex.webp) · [해금 후 교대](daylight04/pig.webp) · [사냥](daylight04/hunt.webp) · [귀환](daylight04/result.webp)

## 검증과 제한

| 검증 | 확인한 내용 |
|---|---|
| npm test | 681건. 52전의 이동 경계와 고지 사거리 회귀 포함 |
| node tools/expedition.mjs | 52전 × 2조건 승리 및 기록 재생 일치 |
| node tools/check-assets.mjs | 574개 등록 키. 전체 51,989,957바이트, 일반 19,915,550바이트. 추가 배포 에셋 없음 |
| prep-day, crew | 출전 순서·교대·장비·정찰·초대 명단 및 복귀 |
| expedition-tutor, expedition-flow | 첫 선택, 터치로 D10 이동, D9 공격 예측, 취소·확정, 첫 승리, 키보드, 조작 영역과 지도 분리 |
| expedition-clash, expedition-verdict, expedition-evasion | 아군과 적의 타격, 회피·피격, 성장, 중복 명령 차단, 패배 직후 되감기 |
| expedition-support, expedition-river, expedition-outcome | 영냥이 미편성 되감기, 장부와 복원, 수문과 다리, 재도전 |
| expedition-poses, expedition-visits, lab-cafe | 사냥 준비에서 출발 확인과 선택 초상 표시, 준비로 복귀, 잠긴 방문과 열린 방문, 카페 저장 분리 및 지도 복귀 |
| moon-hunt | 새 명단 잠금, 장비·성장·도감·업적, 1단계 출발과 직접 이동, 조기 귀환과 정산 |
| moon-hunt --roster --quick | 해금 상태를 구성한 격리 저장에서 3명 각각의 초상 로드와 단계 변경을 4크기에서 확인 |

분리된 Chrome에서 320×568, 360×740, 390×844, 430×932, 768×1024, 844×390, 1366×768, 1920×1080으로 확인했다. 각 검사가 다루는 구간은 다르다. 전투 동작 캐시의 첫 공격 후 최대 표본은 917,504바이트였다. 전체 메모리와 실물 단말의 프레임 속도는 별도다. 사냥 보스 처치와 모든 해금 과정을 브라우저로 재현하지 않았다. 실제 사람의 난이도·미술 평가는 남아 있다.

609063e 출전 준비 · 01bd85c 사냥터 · c556877 전장, 예측, 출발 지도와 회귀 검사
