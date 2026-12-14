# 창가의 답장과 원정 · 2026-12-15

기준 f14363d. Chrome의 임시 프로필만 사용했다. 변경 전 letter → expedition-return은 첫 영업을 개발 배속으로 마치고 전장 명령을 터치해 4턴에 승리했다. 답장 후 새로고침까지 확인했다. 일반 저장은 검사 프로필의 표식으로 구분했다.

## 2 · 음악

[선곡과 근거](SOUNDTRACK.md) · [믹스 측정](continuity15/mix.json) · [전장 측정](continuity15/field.json)

- src/audio/score.js와 soundtrack.js에서 자동 스트림을 분리했다. src/ui/audio.js, novel.js, hud.js, tutorials.js의 자동 선곡과 설명을 정리했다. 예전 선곡은 다음 실행의 재생 명령이 아니다. 음악실에서 직접 고른 한 곡은 창을 닫아도 같은 장면에서 이어진다.
- 변경 전 여섯 장면은 외부 미디어를 디코딩했다. 변경 후 ost에서 신규와 .ost 0·1은 자동 미디어 요청이 각각 0이다. 직접 고른 여섯 곡은 재생 시간이 진행되고 디코딩 바이트가 증가했다. 곡 끝과 재부팅, 요청 차단 뒤 악보 복귀를 확인했다.
- score와 score --field는 새 브라우저에서 측정했다. 일반 카페 입력이 로딩 완료보다 빨라 첫 PCM 검사가 시간 초과됐다. 시작 화면이 사라진 후 탭하도록 고쳐 재검증했다. 전장 첫 공격과 일반 카페, 음소거·화면 숨김 복귀는 각각 JSON을 참조한다. 약 12.18초의 Chrome 출력 표본을 축소 재생해 건반과 타격음, 쉼을 들었다. 실물 스피커 청취나 외부 곡 전 구간 검사는 하지 않았다.

음악 f54201b · npm test 680건. rhythm-cafe는 기본 5280 연결 실패 후 ATELIER_PREVIEW를 5281로 지정했다. 개발 표본에서 음원 차단과 재선택, 실제 곡 종료, 정산 복원을 확인했다.

## 4 · 지형 수첩

src/rpg/terrain-guide.js, screen.js와 paint.js에서 이동 후보와 실제 행동을 읽는다. 안내 → 지형 수첩에서 다시 켠다. 길게 누르거나 방향키로 가리킨 뒤 I로 조사한다. 읽은 안내와 이번 전투에서 발생한 회복·회피·개통을 구분한다. 별도 키에 읽은 항목과 건너뛰기만 보관한다.

Chrome terrain에서 회복진·만피, 고지, 조사, 취소, 건너뛰기와 다시 보기, 대기 후 새로고침과 되감기를 확인했다. 첫 검사에서 목적지 좌표가 연이 얼굴 위에 떠서 미리보기 중에는 좌표를 아래 설명에만 두었다. expedition-river는 수문 → 되감기 → 덩굴길을, tutor와 flow는 첫 전투를 확인했다. npm test 683건. 늪 한 칸 비용 3과 경로 비용 4를 구분했다. HP 1 회복, 거리별 피해, 다음 턴 돌다리 비용은 엔진 표본으로 검증했다.

지형 9011a68. 재검사 네 크기에서 모두 통과했다.

## 5 · 창가 손님

bookmark와 letter, app에서 영업 중 계산한 착석 손님과 마감 정산을 구분했다. 기존 인덱스 그대로 대사만 바꾼다. intro·journey·field-story·episodes와 visit-home에서 편지 소유자와 진행에 따라 지도와 귀환, 다음 출발을 연결했다. 시계와 경첩 소리는 score-fx에 두었다. 원정 직행은 마을 불빛부터 지키며 재방문에 첫 답장을 반복하지 않는다.

- letter → expedition-return에서 요리·서빙·창가 쪽지·결산·달력·편지·출전·12회 행동·4턴 승리·답장·재접속·카페 문을 통한 두 번째 출전을 확인했다. 같은 귀환 저장의 새 격리 탭에서는 다음 영업을 열어 연꽃 잔을 확인했다. 카페 금액·AP·통계·원정 프로필과 일반 저장 표식을 비교했다.
- 첫 잔류 시도에서는 사냥터 개방 대화가 입구보다 먼저 떠서 자동 입력이 멈췄다. window-letter에서는 기존 개방 대화를 정상적으로 닫고 이동한다. 조리하지 않아도 마감에 계산 이벤트가 발생하는 문제를 재현하고 고쳤다. 무조리 영업부터 문틈 편지·잔류·입구·지도까지 재검증했다. 숫자 위치 28+15+7은 격리 표본이다.
- 기본 패배 대사 검사가 실패해 지도 직행을 기본으로 두고 진행 중인 편지에만 영냥이의 보관 대사를 적용했다. npm test 685건 통과.

창가 이야기 e71eadb.

## 6 · 생활과 원정

[52개 전장의 단서와 귀환](road52.md)은 node tools/story-table.mjs로 만든다. homecoming.js가 승리한 전장의 풍경을 카페 문과 지도, 야영지, 공방, 도시락에 건넨다. 원정 v4에서 승리가 확인되는 마지막 기록만 쓴다. 방금 진 전장을 승리로 기록하지 않는다. 첫 귀환은 장소별로 루나와 윤달, 연이가 다르게 반응한다. 이후에는 같은 사건의 짧은 기록을 공유한다.

- field-story.js는 수확·구매·공연·방어·사냥 이력에 따라 출발 대사를 갈라 쓴다. 첫 편지 없이 시작해도 뒤에서 갑자기 답장을 썼다고 하지 않는다. 운세·공연·방어 의뢰·사냥 입구와 귀환에 각 활동의 사연을 붙였다. 농장 수확 이력으로 작물 종류를 추측하지 않는다.
- expedition-story로 52전 174마디를 표본별로 재생했다. road와 expedition-visits에서 순서와 활동별 입구, 잠금과 귀환을 확인했다. 일반 lab-cafe에서 원정 모듈 요청을 발견해 악보를 src/audio로 옮기고 귀환 장면을 원정에서만 불러온다. 일반 카페와 음악 4종을 다시 통과했다.
- moon-hunt --boss는 별도 장비 표본으로 실시간 실행했다. 첫 정산 검사에서 희귀 상자가 앞을 막았다. 상자를 먼저 받도록 검사 입력을 수정한 뒤 75.87초에 처치 1회, 보상 장부와 정산 완료 1회, 일반 저장 보존을 확인했다. 사냥 규칙은 그대로다.

생활과 원정 35c84e2.

## 7 · 직접 본 화면과 출력

|경로|변경 전|변경 후|
|---|---|---|
|첫 영업과 마감|계산 여부를 대사에서 구별하지 않았다.|[계산 후 쪽지](continuity15/promise.png) · [계산 없이 마감](continuity15/unpaid.png)|
|꽃등 마을|[기존 지도](continuity15/before-map.png)|[빵 그림의 행방](continuity15/map.png)|
|귀환|[기존 답장](continuity15/before-reply.png)|[답장](continuity15/reply.png) · [경첩 소리](continuity15/hinge.png) · [다음 영업](continuity15/morning.png)|
|다음 원정|귀환 뒤 나루를 먼저 예고했다.|[카페 문](continuity15/door.png) · [야영지](continuity15/camp.png) · [두 번째 출전](continuity15/second.png)|
|전장|[제보 원본](portrait-report-2026-12-15.png) · [필드 배지 보완 전](continuity15/before-zoom.png)|[폭 871](continuity15/orders.png) · [125% 확대](continuity15/zoom.png)|
|특수 지형|이동 안내 위주|[회복진](continuity15/heal.png) · [고지](continuity15/high.png) · [가로 화면 수첩](continuity15/book.png)|
|사냥|보스 처치 뒤 상자가 떠서 검사 중단|[상자 획득과 귀환 후 정산](continuity15/hunt.png)|

전장 보행은 [기준 녹화](stride04/walk.webm)와 [회귀 녹화](continuity15/walk.webm), [측정](continuity15/stride.json)을 남겼다. 같은 렌더러에서 여섯 이동 경로의 끝 칸을 대조했다. 무음 녹화이며 마지막 배지 위치 조정 직전이다. 이동 중에는 배지가 사라진다. 125% 확대에서 영냥이의 행동 직후 하단 연이는 온전히 보였으나 필드 배지가 머리와 겹쳤다. 위험 표식과 얼굴 중앙을 피하도록 위치를 옮겼다. 처음에는 확대 전 좌표를 잘라 하단이 빠졌다. 임시 프로필에서 Chrome 화면 전체로 다시 찍고 육안 확인했다.

[전장 출력 WAV](continuity15/field.wav)는 Chrome의 출력 직전 신호다. 첫 공격 RMS 0.024416, 전체 음소거·음악과 환경음 0·공연으로 전환한 악보·일반 카페 이전 음량 0에서 피크 0을 기록했다. 기존 일반 카페에서 음량을 0으로 저장하면 새 믹서가 생기기 전까지 악보와 환경음도 0으로 시작한다. 마지막 전장 표본도 앞 12.18초를 12kHz로 줄여 들었다. 짧은 건반과 타격음, 바람 소리, 음 사이의 쉼이 들렸다. 무보컬 판단은 14개 악보의 합성 경로와 자동 외부 재생 차단에 근거한다. 보컬이 있을 수 있는 직접 선곡과 공연은 별도다.

### 재현 범위

로컬 5281에 PLAYWRIGHT_PATH, CHROME_PATH와 별도 ATELIER_QA_DIR, ATELIER_PREVIEW를 지정했다. 아래 이름은 node tools/qa/이름.mjs에 해당하고 옵션은 파일명 뒤에 붙인다. 모든 검사를 모든 화면 크기에서 반복한 것은 아니다.

- 실제 게임 입력은 Chrome에서 Playwright로 터치·클릭·키보드를 조작했다. letter 직후 같은 폴더의 저장을 쓰는 expedition-return으로 첫 영업부터 두 번째 출전까지 확인했다. 개발 배속과 전투 추천 명령을 썼다. 첫 답장 후의 다음 영업은 같은 귀환 저장의 별도 복사본이다. window-letter로 무조리 마감을 확인했다.
- 전장은 terrain, expedition-tutor, expedition-flow, expedition-clash, expedition-poses, expedition-evasion, expedition-outcome, expedition-river, expedition-support, expedition-verdict, expedition-stride --video, expedition-zoom을 사용했다. 회전, 중복 확정, 되감기, 재진입, 키보드 조작과 350ms WebP 지연을 포함한다. Chrome 확대 설정은 Playwright가 만든 빈 임시 프로필에서만 바꿨다.
- 이야기와 생활은 letter --sizes, expedition-story, road, expedition-visits, lab-cafe, moon-hunt, moon-hunt --quick --roster, moon-hunt --boss를 사용했다. 사냥 보스는 영냥이 공격·체력 강화를 각 30으로 둔 표본이다. 52개 전장 대화는 개별 진입 검사다. 104승은 엔진 자동 경로이고 사람이 52전을 연속 플레이한 기록은 없다.
- 소리는 score, score --field, ost, rhythm-cafe를 사용했다. 가시성 변화는 브라우저 이벤트로 모사했다. 임시 프로필 밖의 시스템 음량과 사용자 저장은 건드리지 않았다.
- 기본 화면은 320×568, 360×740, 390×844, 430×932, 768×1024, 844×390, 1366×768, 1920×1080이다. 초상은 871×1024, 1024×871, 폭 680·681 및 1100·1101과 실제 Chrome 확대 125%도 비교했다.
- 실물 휴대폰에서의 장시간 성능과 스피커 청감, 새 플레이어가 약속과 출전 이유, 귀환 변화를 자기 말로 설명할 수 있는지와 재미는 미확인이다.
