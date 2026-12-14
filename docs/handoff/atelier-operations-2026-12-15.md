---
status: in-progress
updated: 2026-12-15
next: 화면과 음향 근거, 검수 한계 및 SHA를 정리한다.
---
## 첫 행동
git status -sb, git log -8 --oneline. 사용자 저장과 별개의 Chrome 컨텍스트로 검수한다.
## 지금 상태
game/lab01-20261213, atelier-integration, 전장 4ef1ff4, 규칙 5f9df6d, 이전 ff47227. 새 의뢰가 prep.operation=1로 구분된다.
## 승인 상태
2026-12-15 “Please implement the plan.” “아니 바로 게임을 켜지는 말고 일단 UI/UX 개선하고” “특히 네오 인간형은 D:\CodeDestiny-Build에 있는 네오 관련 이미지 참조해서 다시 그려서 만들어주고”. 같은 채팅에서 계속 진행. 외부 배포, 유료 생성, push, 타 프로젝트 수정 금지.
## 작업 규칙과 함정
npm.cmd test 후 커밋. 원정 v4 재생과 개발·일반 저장 분리 유지. 맵 패키지는 art/operations로 분리한다. 구 v4에는 신규 증원 규칙을 소급하지 않는다.
## 설계
의뢰 52건별 방어·구출·수송·수문장과 매복 및 증원. 카페가 중심이며 부업은 선택 사항이다.
## 단계
- [x] 명령 시뮬레이션 52 × 3 및 회귀 검사
- [x] 행동 시트와 지도, UI와 대화
- [x] 카페의 생활 활동과 선택형 정원 경비
- [ ] 브라우저 검수와 기록
