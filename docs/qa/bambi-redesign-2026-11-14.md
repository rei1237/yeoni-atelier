# 밤비 외형과 스프라이트 리디자인

## 변경 파일과 의도
- `src/data/dest1nova-profiles.js`, `docs/WORLD.md`: 원래 회갈색 머리/판다 모티프를 바탕으로 따뜻한 회갈색 둥근 머리·갈색 눈·흑백/세이지 배색을 게임 설정으로 명시했다. 다정한 관찰자/메인 보컬 역할과 인연은 유지했다.
- `src/render/asset-updates.js`: 기본/네 의상16프레임씩, 공연12프레임, 의상 미리보기·초상화·대화·배지를 새 그림에 연결. 네오 그림은 변경하지 않았다.
- `assets/illustrated/{actors,portraits,wardrobe,talking,badges}/*bambi*_v2.webp`: 새 에셋20개(HD 포함). `assets/manifest.json`, `assets/mobile-manifest.json`, `src/render/mobile-paths.js` 동기화.
- `docs/ASSETS.md`, `docs/art-prompts.json`, `docs/art-source/bambi-20261114/`: 제작 명세와 원본/구버전 보존. 상세 프롬프트 세트는 원본 폴더 README.
- `tests/bambi-identity.test.mjs`: 모든 착용 분기의 새 외형 연결, 방향/프레임, 네오 에셋 유지 확인.

## 검증
- 별도 포트15993와 stage 개발 저장. Ego 자동 UI 조작,390×844 및1280×900 브라우저. 실제 스마트폰/사람의 수동 플레이는 아님.
- 실제 공연 시작 후 네오와 밤비 동시 표시 확인. 모바일 가로 넘침 없음. 드레스룸의 밤비 선택→네 의상 입어보기→걷는 모습→뒷방향 조작, 새 초상화와 방향 시트 표시 확인. 영업 중이므로 착용 확정/구매는 하지 않았다.
- 증거 `C:/Users/user/ego/farm-path-stage-20261114/bambi-stage-390.png`, `bambi-stage-desktop.png`, `bambi-dress-{formal,moon,garden,swim}.png`, `bambi-walk-back.png`.
- 최초 `npm test`는 구 모바일manifest 76개와 정리된 경로70개의 불일치1건 실패. 삭제된 모바일 경량본의 목록을 보관 후 런타임 목록을 동기화했다. 최종558/558 통과(21.484초).
- `node tools/check-assets.mjs`:569/569, 런타임19.45MB/전체49.82MB. 초기 구원본과 신작 동시배포52.65MB 초과는 구원본을 docs의 보관 폴더로 옮겨 해결.
- `git -c core.safecrlf=false diff --check` 통과.
- 검수 브라우저 task59와 서버PID34644 종료 완료. Ego Lite 업데이트는 하지 않았다.

## 보존/제한
일반 저장·가구·기존 의상 소유/가격·영입·보상·인연·실제서비스 결제/인증/API/DB 변경 없음. 새 외형만 적용했으며 과거 단체 장면 일러스트 전체를 다시 그리지는 않았다. 실기기 성능과 모든 동선의 쟁반 손 정합은 이번 검사 범위 밖이다. 기존 손 소켓을 유지했다. 커밋/배포 없음.
