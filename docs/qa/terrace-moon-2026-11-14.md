# 달빛 공연장 화면 개선

- 변경: `src/render/terrace-scenery.js` 추가, `src/ui/terrace.js` 연결.
- 보름달의 표면 음영과 은은한 빛, 별·먼 언덕·전구 조명, 목재 바닥의 깊이, 양옆 꽃과 관람석 표현을 추가했다. 이름표는 크림색 둥근 모서리로 정리했다.
- 640×480 정적 배경은 테라스 단계나 카페 이미지가 바뀔 때만 다시 생성한다. 추가 이미지 다운로드, 매 프레임 그라데이션 생성, 파티클 애니메이션 없음.
- 캐릭터 좌표·모션·선곡·가사·보상·해금·저장·사용자 가구 및 결제/인증/API/DB는 변경하지 않았다.
- 별도 포트15992, 개발 stage 저장으로 Ego 브라우저 자동 UI 조작. 390×844와1280×900에서 공연 시작과 화면 확인. 모바일 가로 넘침 없음. 실기기 검수/프레임 성능 비교는 하지 않았다.
- 화면: `C:/Users/user/ego/farm-path-stage-20261114/moon-terrace-390.png`, `moon-terrace-desktop.png`. 이전 화면 `stage-starline-360.png`는 곡과 뷰포트가 달라 정량 비교용은 아니다.
- `npm test`, `node tools/check-assets.mjs`, `git -c core.safecrlf=false diff --check` 실행. 에셋569/569. Impeccable 변경 파일 검사 실행.
- 브라우저 task58 종료, 이번 검수 서버PID43016 종료. 기존 미커밋 변경 보존, 커밋/배포 없음.
