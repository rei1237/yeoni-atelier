---
status: in-progress
updated: 2026-12-14
next: 대표 전장 검수 후 원정과 편성, 연출에 확장
---

# 원정판 타이포그래피와 전장 미술
## 첫 행동
PowerShell에서 아래 작업본으로 이동해 git status -sb, git log -4 --oneline, 이 문서와 docs/rpg/STATUS.md 마지막 항목을 확인한다. 기존 5281 서버가 없으면 $env:PORT='5281' 설정 후 npm start. lab.html?dev=1&stage=title.
## 지금 상태
C:/Users/user/Documents/ChatGPT/코드데스티니 마케팅 2/atelier-integration/ · game/lab01-20261213 · 시작 b374021
## 승인 상태
2026-12-14 “PLEASE IMPLEMENT THIS PLAN” 및 “기획서의 05단계 이후 전체 본편은 아직 개발하지 않는다.” 공개 배포, 결제, 유료 생성 제외.
## 작업 규칙과 함정
개발용 lab만 사용한다. 원정 v4 명령과 카페 일반 저장을 보존한다. C:/Users/user/Downloads/Yeoni-RPG-V3.md는 키트 폴더와 같은 상위 경로에 있다. 원본 파일 SHA256 CC67FAA14E909CE6AF166D31FF0DDA41A5DAE95682639B131064E9DC12A39040. 오래된 실험판 턴 제한은 적용하지 않는다.
## 설계
전장 선택과 도달 가능한 칸이 최우선이다. 먹색 띠와 명조 제목, 한글 고딕 수치, 금선 아이콘, 청록과 진홍의 양측 예측을 쓴다. 타 작품 그래픽 반입 없음. 전투 데이터는 변경하지 않고 전장 미술은 각 지형 코드에 맞춰 그린다.
## 단계
- [x] 기존 화면 tmp/before14와 전투 시트 비교. 원정판 5크기 및 카페 방문 경로 확인.
- [x] 꽃등 마을 전투와 예측을 먼저 적용해 tmp/sample14 5크기, 1366 승리 및 npm test 635 통과.
