# 출전 대화와 주방 그림 검수

2026-12-17 · game/lab01-20261213 · 기준 ccd232c

## 카페에서 확인한 그림

[카페 25종 한눈에 보기](standby18/cafe25.png)는 실제 런타임 파일을 같은 크기로 배열한 비교표다. 그 외 이미지는 Chrome 화면이다. [원화와 각 메뉴 키](../ASSETS.md)를 참조한다.

| 장면 | 이전 | 적용 후 |
| --- | --- | --- |
| 레시피 노트 | [기존](standby18/before-recipes.webp) | [데스크톱](standby18/recipes.webp) · [세로](standby18/recipes-mobile.webp) |
| 간식 공방 | [기존](standby18/before-workshop.webp) | [전용 그림 8종](standby18/workshop.webp) |
| 티타임 | | [창가](standby18/tea.webp) · [세로](standby18/tea-mobile.webp) |
| 출전 세 자리와 대기 아홉 자리 | [기존](standby18/before-party.webp) | [1366](standby18/party.webp) · [1920](standby18/party-1920.webp) |
| 짧은 가로 화면 | [기존](standby18/before-party-844.webp) | [목표 접기](standby18/party-844.webp) · [세로](standby18/party-390.webp) |

- 새 게임에서 도입과 [첫 주문](standby18/390-first-order.webp), [조리](standby18/390-cooking.webp), [픽업](standby18/390-pickup.webp), [전달](standby18/390-serve.webp), [정산](standby18/390-settled.webp)까지 진행했다. 영업 후반에는 개발 시계를 가속했다.
- 전체 메뉴 확인용 격리 저장에서 인연과 습득 상태를 설정한 뒤 레시피 이미지 25개의 로드 크기와 메뉴 순서를 대조했다. 공방 8개는 화면에서 확인했다. 카페, 공방과 창가의 34개 파일은 모두 서로 다른 해시와 알파 채널을 갖는다.
- [연이에게 말 걸기](standby18/chat.webp) → [대답](standby18/answer.webp) · [모바일 대화](standby18/mobile-chat.webp) · [솔브·밤비·루네](standby18/band.webp). 대화에 따라 표정 프레임이 달라지고 전장 선택에는 영향을 주지 않는다. 팀이 바뀌면 대화도 바뀐다.
- [방패 청토끼](standby18/1366-shield.webp)와 [날쌘발 청토끼](standby18/1366-danger.webp)를 선택해 강타와 조준 약점, 이름표, 위협 범위와 우클릭 취소를 확인했다.

## 검증 명령과 범위

- `npm.cmd test` 765개 통과. 서빙 장면의 접시 위치 검사에서 잡힌 차이를 수정해 기존 기준점을 유지했다. `node tools/check-assets.mjs` 574개, 런타임 19,873,278바이트, 배포 대상 assets 51,989,367바이트. `node tools/expedition.mjs` 104건 통과.
- Playwright는 실사용 프로필과 분리한 Chrome에서 실행했다. 로컬 5281 포트 요청을 tmp/local.cjs로 작업 폴더 내부 파일에 연결했다. 검수 스크립트에 CHROME_PATH와 ATELIER_QA_DIR을 설정한다.
- `node tools/qa/letter.mjs`로 새 게임을 진행했다. `node tools/qa/pantry.mjs`와 `node tools/qa/ready18.mjs`는 별도 개발 저장에서 전체 메뉴와 12명 명단을 만들었다. 9명 모두 대기에서 출전으로 교대해 대화하고, 연출 생략에서도 대사를 넘겨 모카가 포함된 출전을 저장한 뒤 명단을 대조했다. 변경 전은 --before를 사용했다.
- `node tools/qa/story-field.mjs --survey`와 `--survey --mobile`로 전장 내 클릭·터치와 이동·취소를 확인했다. 자동 검사에서 기본 전투와 52개 확장 전장의 재생을 확인했다. 모든 메뉴를 각각 주문해 전달하거나 모든 편성 조합을 직접 플레이하지는 않았다. 실제 휴대폰의 성능은 별도 확인 대상이다.
