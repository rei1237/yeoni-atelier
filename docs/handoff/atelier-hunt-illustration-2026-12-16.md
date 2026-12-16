---
status: done
updated: 2026-12-16
next: 로컬 구현 완료. 검수 결과와 제한은 docs/rpg/STATUS.md의 일러스트 재제작 절 참조.
---

# 달빛 사냥터 일러스트 재제작

## 첫 행동

C:/Users/user/Documents/ChatGPT/코드데스티니 마케팅 2/atelier-integration 하위 저장소에서 git status -sb, git log -8 --oneline을 확인한다. AGENTS.md의 일러스트 최신 결정과 docs/ASSETS.md, docs/art-prompts.json의 기존 제작 사례를 확인한다. handoff와 imagegen 스킬을 사용한다. 이 문서가 앞선 atelier-poses의 완료 판정을 대체한다. 새 채팅이 직접 구현할 작업 창이다. 추가 채팅을 만들지 않는다.

- **반려된 결과**는 사용자 첨부 D:/Development/Temp/codex-clipboard-24959452-78ca-4b31-ba33-604c90bde860.png와 [같은 장면의 저장소 캡처](../rpg/poses16/hunt.png)다. [현재 표본](../rpg/poses16/poses.png)은 문제 확인용이다. 이 그림을 작화 레퍼런스로 삼지 않는다.
- **원하는 화풍**은 [직전 일러스트 표본](../rpg/moon16/poses.png)과 [실전 화면](../rpg/moon16/after.png)을 기준으로 본다. assets/illustrated/actors/neo_cat_hd.webp, neo_cat_attack_hd.webp, neo_cat_cast_hd.webp, assets/illustrated/portraits/neo_cat.webp, assets/illustrated/enemies/blue_rabbit_hd.webp와 해당 종 원화를 직접 열어 본다. art/stride/mob_rabbit_scout.png, mob_blue_rabbit.png도 비교한다. 서한비는 D:/CodeDestiny-Build/서한비 캐릭터.png와 기존 검은 호랑이 시트를 참조한다.

## 지금 상태

game/lab01-20261213, 로컬 작업 시작 57dfb5d, 당시 변경 없음. git fetch origin 후 HEAD...origin/main은 140/0이었다. 3b232a3은 이전 그림 기준점이다. aa547b8의 tools/moon-art 및 art/moon-motion이 코드로 만든 도형 시트이고 2896b98에서 해당 그림이 실제 사냥터에 우선 출력된다. 57dfb5d는 검사 기록이다. 이 인계에서는 게임 파일을 건드리지 않았다. 새 일러스트 작업은 미완료다.

## 승인 상태

사용자 원문 2026-12-16

> 영냥이랑 적들 스프라이트는 이전 원화 느낌을 살리면서 각 방향별로 걷고 공격하고 피격당하고 죽는 모션을 하나하나 정교하게 다시 그려서 좀 더 자연스럽고 부드럽게 움직이도록 해줘

> 아니 스프라이트 시트는 이전처럼 이미지를 그려서 만들었어야지 이건 완전 저퀄리티잖아? 다시 제대로 만들고 컨텍스트가 더러워진것 같으니까 인수인계해서 새 채팅창에서 진행할 수 있도록해줘

새 채팅에서 로컬 이미지 제작·적용·플레이 검수·수정·커밋까지 진행한다. 기존 승인 범위를 다시 묻지 않는다. 유료 API·유료 생성, 배포·push·merge, 다른 프로젝트 변경, 저장 삭제, 인증·결제 변경은 금지다. 사용자 미커밋 변경과 일반·개발 저장을 보존한다.

## 작업 규칙과 함정

- 이전에는 컷 수와 테두리 검사에 집중해 원화의 털결, 눈매와 명암이 사라졌다. tools/moon-art/forge.mjs를 다시 돌리면 도형판이 재생성된다. 해당 방식, SVG·Canvas 도형으로 인물 그리기, 한 장 늘이기·뒤틀기, 같은 그림 복제로 프레임 수 채우기를 반복하지 않는다. 원화 복원만으로 완료 처리하지 않는다.
- image_gen에 실제 원본을 참조해 캐릭터별·행동별로 투명 배경의 연속 일러스트를 그린다. 작은 묶음으로 표정·장식·발과 귀가 일관된 컷을 확보하고 불량 컷은 다시 그린다. 생성 원본과 프롬프트를 남긴다. 코드로 하는 일은 시트 패킹, 기준점 정렬, 재생, 검증이다. 균등 분할에 의존하지 말고 잘린 귀·꼬리와 옆 칸 픽셀, 배경 잔여물, 캐릭터 크기 튐을 확인한다.
- 화면상 영냥이의 하얀 털·도도한 보라색 눈·남색 모자 금사·망토·꼬리, 청토끼 좀비의 봉합선·처진 귀·낡은 질감을 유지한다. 정찰병 돌진, 변이 청토끼 양팔 강타, 박쥐 날개, 검은 손 관절 등 공격 준비와 타점, 피격 반동, 쓰러지는 무게를 달리한다. 바닥과 캐릭터의 묘사 밀도가 어울리는지 PC 원배율과 확대 화면을 직접 비교한다.
- src/data/hunt-kit.js의 ENEMIES 21종과 영냥이가 대상이다. 사냥터 밖 전술·방어전, 카페, BGM, 전투 판정·수치, 저장 구조·원장과 보상을 보존한다. 기존 시트가 보존되어 있으므로 작업 중 미완성 종과 로드 실패에는 src/render/hunt-classic.js의 일러스트를 쓸 수 있다. 브랜치 전체를 되돌리지 않는다.

## 설계

src/render/hunt-view.js → moon-actor.js → moon-layout.js가 출력 경로다. src/game/hunt-falls.js와 enemy-behaviors.js, src/ui/app.js에 연결한 피격·퇴장·결과창 대기, 영냥이 90ms 타점, 모바일 분기와 지연 로딩은 살린다. 고정 12열·방향별 48/60컷은 직전 구현 사양이다. 실제 작화에 맞게 프레임별 지속시간과 셀 매핑을 조정할 수 있다. 이때 tools/qa/hunt-play.mjs의 셀 수집, moon-action.mjs, tools/moon-art/check.mjs, tests/moon-motion.test.mjs의 기존 규격 의존성도 함께 수정하고 품질 검증을 유지한다.

## 단계

- [x] 문제 화면과 원화 경로, 사용자가 거부한 방식과 보존 대상 확인
- [x] 영냥이와 청토끼 정찰병 원화 기반 이미지 시트 제작 후 사냥터에 적용해 실제 화면·재생 품질 비교와 수정
- [x] 영냥이와 모든 적의 앞·뒤·좌·우 이동·공격·피격·쓰러짐, 대기 및 영냥이 시전 제작과 연결. 종별 진척과 미완료 항목을 기록하며 계속 진행
- [x] 별도 Chrome 프로필에서 PC와 모바일 양방향 플레이, 첫 보스·패배·귀환, 시트 실패·동작 줄이기, 다수 적 동시 출력 검사. 이전 5298 서버 상태부터 확인. tmp/normal/day1.json은 이전 격리 일반 영업 정산 사본이다. 존재하면 새 ATELIER_QA_DIR/return.json으로 복사해 hunt-play first, down, portrait landscape를 폴더별 실행한다. 사용자 저장은 쓰지 않는다.
- [x] npm.cmd test를 커밋 전마다 실행하고 node tools/check-assets.mjs, node tools/expedition.mjs와 새 시트 검사를 실행한다. docs/rpg/STATUS.md와 이 문서에 검수 자료·직접 플레이와 자동 검사 구분·한계·SHA를 기록한다. 새 채팅에서 한국어로 실제 결과를 보고한다.

## 완료 기록

game/lab01-20261213, atelier-integration에서 6ae0223부터 이어서 진행했다. b8da28a 영냥이와 정찰병, 6511f8d 적 20종과 추가 작화, 0360505 게임 적용·검증. 앞의 시작 상태와 과거 규격은 작업 전 기록이다. 원본 41장과 프롬프트를 저장했고 왼쪽도 별도 작화했다. [검수 결과](../rpg/STATUS.md#2026-12-16--달빛-사냥터-일러스트-재제작)와 [22종 표본](../rpg/illustration16/poses.png)을 참조한다.

실제 Chrome 자동 조작으로 1단계 패배와 첫 보스 처치·귀환, 모바일 세로·가로를 확인했다. 후반 종은 렌더러 검사다. 두 해상도 2,440셀, 테스트 741개, 에셋 574개, 원정 104경로가 통과했다. 원본 그림은 art/moon-original에 두고 tools/pack-moon.mjs로 패킹한다. 보스 손 뒷모습은 손목이 보이는 추가 원화로 바꿨다. 전투·저장·보상·카페·전술·인증·결제 변경, 유료 API 사용, 외부 배포와 푸시는 없었다.
