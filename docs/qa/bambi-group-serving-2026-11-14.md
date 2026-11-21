# 밤비 단체 표지·의상별 서빙·야외 공연 검수

## 수정 파일과 의도
- `src/data/music-catalog.js`: 인간형 단체 표지를 사용하는 6곡만 새 로컬 표지 연결. 밤비의 갈색 머리와 둥근 칼라·세이지 리본·판다 브로치로 네오와 구별.
- `assets/illustrated/ui/dest1nova_human_v2.webp`: 960×960 WebP 표지.
- `assets/illustrated/actors/bambi_carry_{formal,moon,garden,swim}{,_hd}.webp`: 의상4종·방향4개·보행4칸의 전용 운반 시트.
- `src/render/asset-updates.js`, `src/render/sprite-renderer.js`: 의상에 맞는 운반 시트 선택. 손과 쟁반은 시트에 포함하고 주문 음식만 소켓에 표시. 뒤쪽 음식 숨김.
- `src/game/fans.js`: 서빙·정리·음식 놓기 중인 직원은 공연 시작 명단에서 제외. 기존 작업을 끝낸 뒤 다음 공연에 참여 가능.
- `src/ui/terrace.js`: 공연 참여에서 제외되는 작업 상태를 안내.
- `tests/bambi-serving-stage.test.mjs`: 실제 엔진 운반 중 저장 복원, 공연과 병행해 음식 전달 완료, 의상별 시트 선택 회귀 검사.
- `assets/manifest.json`, `docs/ASSETS.md`, `docs/art-prompts.json`, `docs/REUSE.md`, `docs/MUSIC-CATALOG.md`, `docs/art-source/bambi-group-20261114/`: 등록·출처·원본 보존.

## 발견한 문제와 수정
이전 일반 보행 시트는 팔을 흔들며 별도 쟁반을 올려 음식 운반 자세가 어색했다. 두 손과 쟁반을 함께 그린 전용 시트로 교체했다. `stagePerformers()`는 people.activity만 검사하여 음식을 든 밤비도 공연 출연자로 골랐다. staff의 carry/job/actionUntil도 검사하도록 고쳤다.

수정 전 증거: `C:/Users/user/ego/farm-path-stage-20261114/bambi-serving-before.json`과 PNG. carry=true, deliver/toTable인데 performers에 bambi가 포함됐다.

## 보존한 영역
일반 저장·사용자 가구·네오의 외형·다른 멤버 설정·영입 조건·600초 영업·30초 공연·60초 접대·의상 가격·보상 원장 유지. 공연은 기존 전용 무대복을 사용하며 카페 착용 의상을 덮어쓰지 않는다. 음원과 트랙 ID, 실제 서비스 결제·인증·API·DB·외부 사이트는 변경하지 않았다. 동물형 앨범 2종은 판다 밤비이므로 유지. 엔딩 단체 그림에는 밤비가 없음을 확인해 그대로 두었다.

## 검증 명령
- `npm test`: 560/560 통과, 실패0, 약33.3초.
- `node --test tests/bambi-serving-stage.test.mjs tests/fans-stage.test.mjs`: 9/9 통과.
- `node tools/check-assets.mjs`: 574/574, 런타임19,839,712B(19.84MB), assets 전체50,802,094B(50.80MB).
- `git -c core.safecrlf=false diff --check`: 통과.

## 화면 검수 방법
Ego 브라우저 taskSpace62, 별도 로컬15994, 390×844, DPR1. `?dev=1&room=host`의 전용 저장으로 진행. 일반 저장은 접근하지 않았다. 멤버 합류·골드·테라스 준비는 개발 픽스처이며 처음부터 자연 진행한 플레이가 아니다. 의상 해금·직원 준비는 엔진 명령, 의상 착용·영업 시작·주문 전달·야외 공연 시작은 실제 UI를 자동 조작하고 게임 틱을 기다렸다. 주방은 기존 자동 조리, 홀 자동은 끄고 밤비만 배달 가능한 상태로 준비했다. 가구를 옮기지 않았다.

각 의상에서 주문 전달 완료 후 분리 저장에 공연 게이지만100으로 준비하여 재로드하고 30초 공연을 진행했다. 시트와 음식의 정면 소켓, 춤 프레임과 이름표를 화면에서 확인했다. 이 결과는 브라우저 자동 UI 검수이며 사람의 수동 플레이나 실제 스마트폰 측정이 아니다. 기기 성능/FPS를 새로 측정한 작업도 아니다.

검수 스크립트의 첫 시도는 이미 assigned로 바뀐 주문을 waiting으로 찾아 실패했다. 두 번째는 페이지 이탈 자동 저장이 준비 게이지를 덮어썼다. 코드 결함으로 숨기지 않고 기록하며, 메인 화면으로 돌아간 뒤 분리 픽스처를 기록하도록 스크립트만 수정했다.

## 증거
`C:/Users/user/ego/farm-path-stage-20261114/` 아래 `bambi-serve-*.png`, `bambi-show-*.png`, `bambi-all-live.json`. 완료 결과와 추가 음악실 확인은 아래에 기재한다.

완료: formal/moon/garden/swim 4종 모두 실제 주문 served, 서빙 중 stageEligible=false, 이후 공연에 밤비 포함, dance 프레임, 30초 종료 확인. 각 재로드 후 리소스 요청에서 이전 `bambi.webp`, `bambi@...`, `bambi_stage.webp` 없음. 마지막 공연 종료 후 bambi_swim 착용과 idle 복귀, activeUntil=null 확인. 음악실에서 Dream(dest1nova-34)을 실제 선택해 새960px 단체 표지 로드 확인(`bambi-group-music-mobile.png`, `bambi-final-ui.json`).

미검수 범위: 실제 스마트폰 및 모든 기기의 GPU/캐시 조합, 모든 보행 프레임의 실시간 캡처. 4방향 시트 구조·발 기준점은 에셋/자동 검사, 실제 화면은 정면 운반과 야외 춤 중심으로 확인했다. 기존 원본은 보존했으며 작업 전체를 임의 커밋하지 않았다.
