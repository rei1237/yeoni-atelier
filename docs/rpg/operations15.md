# 창가의 티타임과 주민 의뢰 검수

2026-12-15 · game/lab01-20261213 · 기준 ff47227

## 화면 비교

- [이전 카페](cafe-defense15/counter.png) → [흰 셔츠 네오와 인간형 연이](operations15/shop-1366.png) · [티타임 답변](operations15/answer2.png) · [세로 화면](operations15/tea-phone.png)
- [이전 전장](cafe-defense15/field.png) → [꽃등 마을 1920](operations15/garden-ready.png) · [동료 대화](operations15/garden-dialogue.png) · [3턴 증원](operations15/garden-round3.png) · [휘어진 경첩 복병](operations15/road02-trap.png)
- [1366 전술 선택](operations15/1366-aim.png) · [390 세로](operations15/390-aim.png) · [844 가로](operations15/844-choices.png) · [보행 녹화](operations15/walk.webm)
- [나루터](operations15/river-ready.png) · [검은 호랑이](operations15/hunt-ready.png) · [흑월](operations15/eclipse-ready.png)
- [밀대](operations15/1536-flower_cookie-roll.png) · [음료](operations15/390-fortune_latte-tool.png) · [정원 경비](operations15/guard.png) · [사냥](operations15/1366-live.png) · [공연 결과](operations15/integrated-completion.png)
- [승리](operations15/390-battle-win.png) · [귀환 답장](operations15/390-reply.png)

## 격리 Chrome에서의 실제 조작

로컬 5281에 임시 브라우저 컨텍스트로 접속했다. Playwright가 실제 버튼과 전장 좌표를 누르고 노출된 화면과 저장을 확인했다. 사용자 프로필과 분리했다. 모바일은 뷰포트와 터치 에뮬레이션이다.

- cafe-first, letter, expedition-return으로 계산대 연이 반응, 네오 티타임 양쪽 선택, 첫 영업과 계산, 편지, 출전, 승리와 답장, 귀환 후 새로고침을 확인했다. 귀환 스크립트의 행동 선택은 trial이 만들었다. 최종 무대응 규칙을 추가하기 전에도 첫 전투에서 적을 직접 쓰러뜨렸다.
- operation-play로 3턴 증원과 대화, 2전 H11 정찰, 되감기 확인, 같은 자리 대기, 복병 발생과 새로고침을 검사했다. 처음에는 되감기 확인을 누르지 않아 테스트를 고쳤다. 큰 그림이 잔디색에 가려지는 문제와 방어 지점이 잘리는 카메라, 지평선 위에 인물이 서는 배경을 수정했다.
- raid, expedition-clash, expedition-tutor, expedition-river, expedition-story, expedition-stride --video로 약점 선택과 처치, 지형 수첩, 열쇠와 되감기, 다리, 보스 전환, 대화 다시 읽기, 보행을 확인했다. 연출 생략 시 원화 로딩 뒤 다시 표시하도록 보완한 뒤 raid와 lab-farm을 다시 돌렸다.
- hand-cook, lab-farm, moon-hunt, atelier-activities, rhythm-cafe, table-play를 실행했다. 일부 검사는 해금된 임시 저장 또는 시간 건너뛰기를 이용했다. 농장 검사는 기존 진입 주소와 고정 이동 수치를 고쳐 냉차 사용 전후 +1을 확인했다. 정원 경비는 첫 진입까지 시간을 앞당겨 실제 지원 버튼과 재사용 대기를 확인했다. 리듬 검사는 음원 실패와 복구, 곡 종료 및 재접속 정산을 확인했다. 해당 회차는 D등급 0점으로 고득점 플레이 검증은 하지 않았다.
- score와 score --field로 Web Audio 출력 직전 PCM을 검사했다. 첫 입력 RMS 0.020634, 음악·환경음 0 설정과 기존 음량 0 복귀 RMS 0. [출력 기록](operations15/measurements.json) · [전투 출력 기록](operations15/battle-audio.json) · [청취용 WAV](operations15/moon.wav). 앞 4초에 악기와 효과음이 들렸으며 보컬은 들리지 않았다. 사용자의 실제 스피커 출력은 측정하지 않았다.

## 자동 검사와 범위

- npm.cmd test 702개 통과. node tools/check-assets.mjs 기존 assets 755개 51,989,957바이트. 별도 art/operations 106개 119,586,667바이트. tests/tea-table.test.mjs에서 헤더와 규격을 확인하고 table-play에서 100장을 Chrome으로 디코딩해 각 동작에 서로 다른 비어 있지 않은 프레임이 3개 이상인지 검사했다.
- node tools/expedition.mjs 및 --raid로 종전 규칙을 확인했다. node tools/qa/operations.mjs에서 고정 시드 613으로 52개 의뢰 × 세 난이도 모두 승리와 명령 재생 일치를 확인했다. [156회 결과](operations15/operations.txt)
- node tools/qa/defense-pay.mjs에서 첫 승리 52건 합계 51,575,000G와 저장 복원 후 중복 수령 차단을 검증했다. 실전 경비와 연습의 지급 차이는 단위 테스트로 확인했다.
- 156회를 사람이 독립적으로 플레이하지 않았다. 무작위 시드 전체, 모든 편성, 고난도 장기 경제 균형, 전 기기 프레임률을 보장하지 않는다. 초상과 지면은 신규 원화이고, 전투 시트는 기존 캐릭터 원화와 관절 드로잉을 조합했다. 5,700칸 모두 개별 손그림은 아니다. 세부 지역은 지면을 공유하며 길과 배치, 임무가 달라진다. 스프라이트 파일이 없거나 로딩 중이면 기존 표현으로 대체한다.
