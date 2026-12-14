---
status: done
updated: 2026-12-15
next: 검수 기록과 한계는 아래 2026-12-15 절에 있다. 후속 밸런스 조정 시 20레벨부터 재측정한다.
---
## 첫 행동
git status -sb, git log -8 --oneline 후 tmp/pointer와 tmp/lanternbase 검수 결과를 확인한다.
## 지금 상태
game/lab01-20261213, atelier-integration, 현재 구현 a0c107a, 기준 fac600e, 전장 음악 5628404.
## 승인 상태
2026-12-15 “좌표에 알파벳하고 숫자 있는것도 보기 안좋으니까 없애주고” “기존에 있는 청토끼 좀비 에셋을 좀 더 자연스럽게 움직이도록” “이 캐릭터를 참조해서 만들어”. 별도 채팅, 외부 배포, 유료 생성, 타 프로젝트 수정 금지.
## 작업 규칙과 함정
npm.cmd test 후 로컬 커밋. 브라우저는 격리한다. v4 내부 칸 ID와 기록은 그대로 둔다. DOM만 보면 캔버스 추천 칸에 문자가 남는 것을 놓친다.
## 설계
Moonlit Tea House 로컬 연주곡과 실패 시 악보. 귀환 이야기 ev:return을 방어전의 좀비 등장 기준으로 삼는다. 서한비는 D:/CodeDestiny-Build/서한비 캐릭터.png 기준.
## 단계
- [x] 음악, 커서와 좌표
- [x] 행동 시트, 방어전
- [x] 검수, 증거 및 문서

## 2026-12-15 · 두 갈래 방어선과 호랑이 서한비

game/lab01-20261213에서 fac600e를 기준으로 작업했다. 5628404는 전장 음악, 6388b40은 좌표 제거와 칸 안내, 6dd5ae0은 원화와 시트, a0c107a는 귀환 뒤 좀비와 방어전·사냥 동작 및 검수다.

- [전장 변경 전](../rpg/lantern15/before-hunt.png) · [변경 후 호랑이 서한비](../rpg/lantern15/hunt1440-field.png) · [무너진 성벽의 이동 불가](../rpg/lantern15/keep868-blocked.png) · [세로 이동 비용](../rpg/lantern15/garden390-stop.png) · [가로 통행 불가](../rpg/lantern15/garden844-blocked.png)
- [방어전 변경 전](../rpg/lantern15/before-guard.png) · [귀환 뒤 청토끼 좀비](../rpg/lantern15/zombies.png) · [배치 미리보기](../rpg/lantern15/range.png) · [799 폭](../rpg/lantern15/guard-799.png) · [세로](../rpg/lantern15/guard-390.png) · [가로](../rpg/lantern15/guard-844.png)
- [실제 그리기 함수의 40개 표본](../rpg/lantern15/poses.png) · [전장 단독 출력 WAV](../rpg/lantern15/tea-house.wav) · [오디오 측정](../rpg/lantern15/measurements.json)

### 격리 Chrome에서 조작한 범위

5281 로컬 서버와 Playwright의 별도 컨텍스트에서 검사했다. letter → expedition-return은 첫 주문과 결산, 편지, 4턴 승리, 답장, 복귀와 새로고침까지 장부를 이어 썼다. 좌표 글자를 찾던 검사는 엔진의 행동 목록과 대상 ID를 사용한다. expedition-tutor, expedition-river, operation-play, tactics로 추천 이동·조준·열쇠·덩굴길·되감기·증원·매복·정찰과 여러 폭의 화면을 확인했다. lantern은 칸 위의 마우스, 캔버스 문자, 음원 요청 차단을 검사했다. 868×898 무너진 성벽과 390×844 및 844×390 꽃등 마을에서 정상 재생, 1440×900 검은 호랑이 전장에서 차단 시 악보 전환을 확인했다. 게임 내 음악만 7.5초 녹음해 약 7초를 들었다. RMS 0.053385, 전체 음소거 0, 출력 연결 1개였다.

tactics-browser는 사냥 귀환 전 1레벨을 두 번 끝내고 기지 HP 2, 보상 305G와 194G, 새로고침 후 지갑 및 개발 보스 예고를 확인했다. lantern-defense는 귀환 진행도를 준비한 임시 저장으로 동료 배치, 회전, 방책, 종, 2배속, 다음 무리 보급, 일시정지와 화면 변경까지 조작했다. [5초간 프레임 간격](../rpg/lantern15/frames.txt)은 1366×850, 301개 표본, 중앙값 16.7ms, 95백분위 16.8ms였다. GPU 실기기나 최대 혼잡 부하의 하한을 뜻하지 않는다.

lab-cafe에서 일반 카페에 원정 모듈이 로드되는 문제를 발견해 공용 시트 그리기를 분리하고 재검사했다. lab-farm은 결산을 한 순 진행해 심기부터 냉차와 이동 보너스까지, moon-hunt는 8개 창 크기의 준비와 전투 화면, rhythm-cafe는 음원 실패·재시도·입력·정산, table-play는 티타임과 기존 시트 100개를 점검했다. 리듬 전곡 풀콤보, 52전 수동 완주, 전 동료의 모든 방향 신규 작화, 장시간 저사양 기기 측정은 하지 않았다.

### 자동 검사

npm.cmd test 706개 통과. node tools/check-assets.mjs 574/574. 별도 art/lantern은 이 예산 검사 밖에 있으며 lantern-poses로 8개 시트의 로드와 40개 동작 표본을 확인했다. node tools/expedition.mjs는 [52개 의뢰 × 두 조건](../rpg/lantern15/expedition.txt)에서 104승이다.

- [tactics-balance](../rpg/lantern15/lantern-balance.json)는 4개 레벨 × 4전략 × 25시드다. 별도 4단계 훈련·기술 사용 편성의 단일 시드는 1~20레벨을 모두 통과했다.
- [lantern-balance](../rpg/lantern15/orders.json)는 12·16·20레벨에서 같은 무강화 기술 편성으로 지휘 방식을 바꾼 300회 비교다. 16레벨은 지휘 없음 10승, 종 22승, 보급 25승, 첫 보급 후 종 18승이다. 20레벨은 순서대로 1, 1, 0, 2승이다. 이는 고정 행동 전략의 결과이며 사람의 승률 추정치는 아니다.
