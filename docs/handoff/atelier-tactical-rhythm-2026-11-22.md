---
status: in-progress
updated: 2026-11-22
next: 전투, 공연, 기존 회귀를 각 담당이 새 컨텍스트로 이어서 구현하고 통합 담당이 세션·월드맵·브라우저 검증을 완성한다.
---
# 첫 행동
atelier-integration에서만 수정한다. 기준본 25cc5b0은 atelier-release의 23dc50c와 미커밋 상태를 함께 담았다. D:/Development/yeoni-atelier의 배치 코드와 일러스트는 읽기 전용 참고다.
## 지금 상태
local/atelier-tactical-rhythm-20261122. 기존 npm test 569개 중 30개 실패. berry 3장 레지스트리 불일치. 원작 882e5bc862b4d2272bfbd66479ea9c4066948a9b.
## 승인 상태
2026-11-22 "Please implement the plan." 아틀리에 진행 기준, 월간 콘서트 유지. 로컬 구현과 QA만 수행한다.
## 작업 규칙과 함정
기존 사용자 작업 보존. 원작 원격 쓰기·배포 없음. 테스트 자동 실행과 기기 체감 검증 구분. 커밋은 통합 담당이 검증 후 수행한다.
## 설계
엔진은 state.activity={kind,id,returnPaused,...} 하나만 소유하며 기존 mode와 shift를 그대로 정지한다. UI mountDefense(root, context), mountPerformance(root, context)는 dispose 함수를 반환한다. context={state,send,exit,monthly}이며 send(cmd)는 동기식 원자 저장/dispatch 결과를 반환한다. session.close로 복귀한다. 개별 명령은 현재 세션 id를 포함한다. 전투는 tactics.*, 공연은 rhythm.* 명령을 사용한다. 공통 엔진이 모듈로 라우팅한다.
## 단계
- [x] 기준본·원작·테스트 조사
- [ ] 카페 세션·저장·정산
- [ ] 전술 전장·적·레벨·보상·밸런스
- [ ] 리듬 공연·곡·채보·음악 동기
- [ ] 월드맵과 기존 시스템 회귀
- [ ] 모바일·이전 저장·프리뷰·증거
