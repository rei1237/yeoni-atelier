---
status: in-progress
updated: 2026-12-15
next: 서한비 원본 기반 시트와 지형, 귀환 뒤 좀비 방어전 적용 및 검수
---
## 첫 행동
git status -sb, git log -8 --oneline 후 tmp/pointer와 tmp/lanternbase 검수 결과를 확인한다.
## 지금 상태
game/lab01-20261213, atelier-integration, 기준 fac600e, 전장 음악 5628404.
## 승인 상태
2026-12-15 “좌표에 알파벳하고 숫자 있는것도 보기 안좋으니까 없애주고” “기존에 있는 청토끼 좀비 에셋을 좀 더 자연스럽게 움직이도록” “이 캐릭터를 참조해서 만들어”. 별도 채팅, 외부 배포, 유료 생성, 타 프로젝트 수정 금지.
## 작업 규칙과 함정
npm.cmd test 후 로컬 커밋. 브라우저는 격리한다. v4 내부 칸 ID와 기록은 그대로 둔다. DOM만 보면 캔버스 추천 칸에 문자가 남는 것을 놓친다.
## 설계
Moonlit Tea House 로컬 연주곡과 실패 시 악보. 귀환 이야기 ev:return을 방어전의 좀비 등장 기준으로 삼는다. 서한비는 D:/CodeDestiny-Build/서한비 캐릭터.png 기준.
## 단계
- [x] 음악, 커서와 좌표
- [ ] 행동 시트, 방어전
- [ ] 검수, 증거 및 문서
