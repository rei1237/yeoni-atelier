---
status: in-progress
updated: 2026-12-14
next: 승인된 A–G 시안을 개발 통합판에 연결하고 Chrome으로 확인한다.
---
## 첫 행동
git status -sb, git log -8 --oneline 실행. 5281에서 lab.html?dev=1&stage=title 열기. 원본과 개발 카페는 다른 키로 연다.
## 지금 상태
game/lab01-20261213 · atelier-integration · 기준 2321217 · 직전 2785209. 38f76ca 설계, 49b96c0·e38b299 사운드, d5e8038·a166328·2c3d13e 생활, a7678f0·557668c·2785209 전장, 68486dd 첫 주문과 답장. 중단 시 작업 트리의 카페 HUD·수첩·동료 상세는 승인 후 이어받았다.
## 승인 상태
2026-12-14 “응 이미지 아주 마음에 드는데 이런식으로 만들어주도록 진행해줘” 및 “단계별 로컬 Git 커밋”. 04 한정. 배포·결제·타 저장소 수정·유료 호출·사용자 저장 삭제 금지.
## 작업 규칙과 함정
npm test 후 로컬 커밋. 일반 카페 600초, 지명 60초, 원정 v4, 수치, 해금, 저장 분리 유지. 외전은 별도 책갈피. 실제 Chrome에는 PLAYWRIGHT_PATH와 CHROME_PATH 필요. 임시 결과는 tmp/premium. letter.mjs가 만든 arrival.json 다음에 expedition-return.mjs 실행.
## 설계
승인본은 로컬 시안 폴더 atelier-review/A.png–G.png. 카페가 중심, 밤에는 같은 선과 장식의 남색 바탕. 글자와 HUD는 실제 명령과 데이터로 채운다. 새 PNG는 보존하고 전용 WebP만 manifest.expedition에 등록한다.
## 단계
- [x] 기존 감사와 레퍼런스 정리, 첫날과 전장 연결, 기존 음원 조사
- [x] 승인된 가로 24화면과 세로 4화면 확보
- [ ] 승인 시안 적용 및 PC·모바일 확인
- [ ] 에셋, 회귀, 결과 기록
