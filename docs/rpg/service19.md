# 적 정찰과 카페 메뉴 25종 플레이 검수

2026-12-17 · game/lab01-20261213 · 기준 91f5daf

## 꽃등 마을 방어전

| 화면 | 검수 내용 |
| --- | --- |
| [기존 정찰](service19/before-recon.webp) → [변경 후](service19/recon.webp) | 연이와 영냥이의 대화, 시계탑 종지기의 약점과 이번 공격을 구분했다. 표적에는 금빛 고리, 위험 칸에는 붉은 조준점을 표시한다. |
| [휴대폰 세로](service19/recon-portrait.webp) · [가로](service19/recon-wide.webp) | 좁은 세로에서는 대사가 두 줄로 쌓인다. 가로에서는 표적 반대편에 창을 놓는다. |
| [적 상세](service19/danger.webp) | 제자리 범위, 이동 뒤 추가되는 범위, 이번 공격을 구분한다. 좌표 대신 중앙·남쪽 등으로 표시한다. |
| [조준 선택](service19/aim.webp) · [세로](service19/aim-mobile.webp) | 첫 전투의 날쌘발 청토끼 상대 예상 피해는 일반 7, 강타 6, 조준 9다. 약점과 피해, 필살 확률을 확인하고 취소할 수 있다. |

격리 Chrome 1366×768, 390×844, 844×390에서 tools/qa/story-field.mjs --survey와 --survey --mobile을 실행했다. 첫 정찰 5장을 넘기며 좌표와 표적 가림을 검사했다. 이전·건너뛰기·재열기·대처법·전체 예고, 선이동과 공격 방식 변경, 취소 후 명령 0건과 마법 범위를 확인했다. 이 검수에서 조준은 확정 직전까지다. 전투 진행과 재생은 node tools/expedition.mjs로 52개 전장의 두 조건을 별도 확인했다.

## 주방

[첫 레벨 PC](service19/level1.webp) · [휴대폰](service19/level1-mobile.webp) · [레벨별 메뉴와 습득 조건](../TUNING.md)

- [재료 누락](service19/before-ingredients.webp) → [재료 표시](service19/ingredients.webp). 지명 전용 재료 6종에 고유 그림을 연결했다.
- [기존 음료 기계](service19/before-brew.webp) → [조리 중](service19/cook.webp) → [차 완성](service19/brew.webp) · [오븐 완성](service19/oven.webp). 메뉴별 그림은 준비 단계의 제목과 실제 완성 단계에 나온다.
- [기존 서빙](service19/before-served.webp) → [접시 위치 조정](service19/served.webp). 단일 주문은 완성품이 픽업 선반에 있고 예약되지 않았을 때 해당 테이블로 전달할 수 있다. [기존 선반 경유](service19/mobile-pickup.webp) · [휴대폰 서빙](service19/mobile-served.webp)도 유지한다.

아래는 실제 주문표, 완성된 요리, 전달 뒤 테이블 순으로 화면에서 잘라 배열한 비교표다.

| 순서 | 메뉴 |
| --- | --- |
| [01–05](service19/orders-1.webp) | 초승달 크림 커피, 딸기 장미 밀푀유, 황금 호박 키슈, 달빛 크림 라테, 장미 밀푀유 |
| [06–10](service19/orders-2.webp) | 꽃정원 키슈, 새벽별 아메리카노, 운세 라테, 별빛 차, 꽃 쿠키 |
| [11–15](service19/orders-3.webp) | 달빛 푸딩, 행운 샌드, 달빛 밀크티, 별가루 카스텔라, 꿀꿀 크림 라테 |
| [16–20](service19/orders-4.webp) | 밤이슬 라테, 연꽃 딸기 타르트, 초승달 달걀밥, 황금 호박 수프, 달빛 연꽃차 |
| [21–25](service19/orders-5.webp) | 꿀복숭아차, 별가루 홍차, 황금 계피차, 백련 치유차, 흑월 현미차 |

## 재현과 한계

- tools/qa/menu-service.mjs는 임시 Chrome 저장에서 연이 Lv.15, 루나 언니 인연 10, 레시피 보유와 재료·입장 시드를 맞춘다. 매번 첫 손님 한 명이 주문을 생성하게 하고 지명 6건은 게임의 수락 명령을 사용한다. 주문 선택, 재료 준비, 타이밍, 전달을 화면에서 조작한다. 대기 중 게임 시계는 가속했다. 각 주문의 그림 로드와 재료 수, 완성품 파일, 캔버스에 그린 접시, served 상태와 매출 1건을 검사했다. 원본 화면과 JSON은 tmp/service19/final에 남겼다.
- --mobile --shelf americano lotus_moon luna_berry_mille로 3종을 따로 터치 검수했다. tools/qa/pantry.mjs는 전체 메뉴의 파일 순서와 Lv.1의 4종·잠금 21종을 확인한다. 실제 기기와 첫 레벨부터 25종을 모두 자연 획득하는 데 걸리는 기간은 측정하지 않았다. 그 구간의 레벨 경계, 획득 조건과 저장 이관은 tests/menu-levels.test.mjs에서 검사한다.
- 이 환경에서 로컬 요청은 node -r ./tmp/local.cjs 로 저장소 파일에 연결했다. Playwright와 Chrome 경로를 설정하고 ATELIER_QA_DIR로 출력 폴더를 구분한다. 게임 원본 저장은 사용하지 않는다.
