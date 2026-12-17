# 일러스트 에셋 규격과 생성 기록

## 2026-12-17 주문 조리대와 지명 차 재료

- art/pantry/counters.png와 leaves.png가 원화다. sharp를 연결하고 node tools/counters.cjs로 art/operations의 brew-counter.webp, oven-counter.webp와 assets/illustrated/pantry의 지명 재료 6개를 출력한다.
- 조리대에는 손가락이나 완성된 음식을 넣지 않는다. 완성품과 재료는 주문한 메뉴 키에 맞춰 별도로 표시한다. [화면 검수](rpg/service19.md)

## 2026-12-17 주방과 간식 공방

- 카페 25종은 아래 icons 키로 주문표·레시피·조리·선물·서빙에서 같은 그림을 부른다. 공방 8종과 창가 티타임은 전용 그림을 직접 표시한다.
- art/pantry 아래 투명 PNG 원화 네 장, previous 아래 교체 전 WebP 25개를 보존했다. 실제 지시문과 왼쪽 위부터의 순서는 docs/art-prompts.json의 메뉴·공방 원화 항목에 있다. kitchen의 마지막 두 칸은 재료 습작이라 메뉴로 쓰지 않는다.
- sharp가 있는 환경에서 `node tools/pantry.cjs`로 assets/illustrated/pantry의 투명 WebP 34개를 다시 만든다. 128×128 안에서 긴 변 118px에 맞춘다. 기존 전송량 상한은 유지한다.

2026-10-25 최신 사용자 요청: 도트 대신 고급스러운 생성 일러스트·스프라이트. 기존 32색·32px·최근접 보간 규칙을 대체한다. 게임 로직과 저장 값은 그림 유무에 의존하지 않는다.

## 공통 규격
- 내장 image_gen으로 파일별 생성. 전체 원문 프롬프트와 원본 파일명은 [art-prompts.json](art-prompts.json)에 기록한다. PNG 원본은 보존한다.
- 부드러운 애니메이션풍 수채·과슈, 크림·로즈골드·남색, 안티앨리어싱과 반투명 가장자리. 캐릭터·가구·아이콘은 투명 배경, 장면·타일은 불투명이다.
- 배포 파일은 WebP 품질 85. tools/illustration-export.py로 셀 정렬, Lanczos 크기 조정, 알파 유지, 압축 후 디코딩 확인. 개인 경로 입력은 *.local.json으로 분리한다.
- 캐릭터: 96×96 셀, 발 기준점 (48,90), 4열 × 12행. 방향 down/left/right/up 각각 idle/walk/대표 행동 3행. 상태별 stateRows를 읽는다. cook/serve/host/react/attack/hurt는 대표 행동 행을 재사용한다. 8가지 독립 동작을 제작했다고 주장하지 않는다.
- 적: 4열 × 3행 idle/walk/hurt. 일반 셀 96, 정예 192, 보스 288.
- 대화 초상화: 192px 셀, 4열 입닫음/눈감음/작게말하기/크게말하기 × 표정 행. 생성 시 열 순서를 런타임 계약에 맞춰 바꾼다. 110ms 말하기·2–5초 깜빡임·문장부호 휴지·reduced-motion 유지.
- 가구는 바닥 1칸당 128px, 아이콘 96px, 타일 128px, 프레임 144px/가장자리 36px. 효과는 8프레임 가로 시트.
- Canvas imageSmoothingEnabled=true/high, CSS image-rendering:auto. 96px 셀을 32px 화면에 그려도 넘치지 않도록 실제 요청 크기로 축소한다.
- 누락된 포즈는 같은 방향의 가까운 포즈를 재사용할 수 있다. 생성된 표정·손·방향 연결은 전문 아티스트의 추가 검수 대상이다. 기본 의상 4개는 기본 캐릭터 그림 별칭이다.

## 등록과 검사
2026-10-26 최신 로컬 검사: 419/419 등록 에셋, 런타임+글꼴 14,356,576바이트. Git 추적 파일과 무시되지 않은 신규 파일을 합친 배포 대상 assets/는 397파일 14,970,657바이트로 15MB 및 파일당 1.5MB를 통과한다. 미등록 파일·생성 기록·라이선스도 배포 대상이면 계산한다. Git 없는 환경은 실제 전체 폴더를 검사한다.

물리 폴더는 원본을 보존하여 774파일 27,437,775바이트다. 정확한 archive-assets.json 목록 377파일(미사용 WebP 81·생성 기록 296)은 D:/yeoni-qa/cafe-ux/archived-unused-assets-20261026에 복사하고 SHA256 일치를 확인한 뒤 Git 추적만 제외했다. 저장소 로컬 원본도 남아 있다. 이 변경은 아직 로컬이며 새 배포를 하지 않았다.

지도·대화 초상 등 9파일은 해상도를 유지한 q76/q82 파생 WebP로 222,974바이트를 줄였다. PSNR 33dB 이상과 원본/결과 픽셀 비교를 함께 확인했다. 정확한 SHA256·파일별 품질은 D:/yeoni-qa/cafe-ux/budget-final/applied.json, 이전 파일은 같은 폴더 originals/에 보존한다. 남은 예산은 약 29KB이므로 새 아트 추가 전 교체·추가 최적화가 필요하다. 아래 과거 초과 수치는 당시 기록이다.

1. src/render/assets.js 정의와 아래 표를 함께 유지한다.
2. 실제 확인한 키만 assets/manifest.json ready에 등록한다. DEV 임시 동료만 의도적으로 도형이다.
3. node tools/check-assets.mjs는 WebP 컨테이너·크기·알파 채널·문서 표·프롬프트 기록을 검사한다. 개별 1.5MB, 전체 15MB 전송 예산을 넘으면 실패한다. 픽셀 내용의 미적 품질은 자동 판정하지 않는다.
   - 2026-10-26 현재 전체 17.77MB로 예산을 넘는다(이전 12.89MB, 인계 대화 16종·의상·초상화 추가분). 한도는 올리지 않았다. 확인한 근거: 바이트가 같은 중복 파일 0개. 부팅 때는 BOOT_ASSETS 95파일 1.53MB만 받고 나머지는 처음 쓸 때 요청한다(지연 로딩 적용됨). 기존 파이프라인 품질(q90)로 전부 다시 인코딩해도 17.05MB(talking 2.11→1.71MB가 대부분). 15MB 아래로 내리려면 시트 품질을 q80 이하로 낮추거나 해상도를 줄여야 하므로, 아트 검수 없이 하지 않고 후속 결정으로 남긴다.
   - 영냥이 걷기·참격·시전 시트(neo_cat, neo_cat_attack, neo_cat_cast)는 pack-sprites.py의 `"scaleBy":"height"`로 몸 높이(약 113px)와 발 기준선을 맞춘다. 참격·시전은 앞발이 뻗어 나가므로 192×160 셀을 쓰고, 사냥 화면에서는 크기 85로 그려 걷기(128 셀, 크기 68)와 몸 크기가 같다.
4. 실제 Chromium 화면에서 로드 누락·404·잘림·모바일 축소 결과를 확인한다.

이전 tools/*normalize*.py와 actor-grid-spec.json은 원래 픽셀 아트 기록이며 현재 제작에는 illustration-export.py를 쓴다.

## actors

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## enemies

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## objects

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## icons

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## portraits

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## tiles

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## backgrounds

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

## ui

| 키 | 이름 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- | --- |

미완료(의도적 개발 전용): actors/dev_temp_01. 일반 게임에서는 쓰지 않는다.

## 2026-10-26 검증 가능한 실제 출고 규격

새 일러스트는 원본을 보존하고 투명 여백 6px, 동일 배율, 128px 셀 발 위치 122px로 기계적으로 정규화했다. 이동은 아래·왼쪽·오른쪽·위 각 4프레임이며 대화 초상화는 정적인 384×576이다. 네오·루나·루나 언니의 대기와 연이의 대기·인사·결제, 영냥이 공격은 별도 프레임을 사용한다. 그 외 인물의 대기와 서빙·정리는 기존 자세에 몸·팔 움직임 및 주문 소품을 합성한다. 모든 동작이 개별 수작업 프레임인 것은 아니다.

| 키 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- |
| actors/yun | assets/illustrated/actors/yun@yun_formal.webp | 512×512 | 완료 |
| actors/seohanbi | assets/illustrated/actors/seohanbi.webp | 512×512 | 완료 |
| actors/museong | assets/illustrated/actors/museong@museong_formal.webp | 512×512 | 완료 |
| actors/solv | assets/illustrated/actors/solv@solv_formal.webp | 512×512 | 완료 |
| actors/bambi | assets/illustrated/actors/bambi_formal_v2.webp | 512×512 | 완료 |
| actors/lune | assets/illustrated/actors/lune@lune_formal.webp | 512×512 | 완료 |
| actors/raven | assets/illustrated/actors/raven@raven_formal.webp | 512×512 | 완료 |
| actors/neo@crescent_tailcoat | assets/illustrated/actors/neo@crescent_tailcoat.webp | 512×512 | 완료 |
| actors/neo@wood_suit | assets/illustrated/actors/neo@wood_suit.webp | 512×512 | 완료 |
| actors/neo@blossom_haori | assets/illustrated/actors/neo@blossom_haori.webp | 512×512 | 완료 |
| actors/neo@rain_coat | assets/illustrated/actors/neo@rain_coat.webp | 512×512 | 완료 |
| actors/neo@summer_linen | assets/illustrated/actors/neo@summer_linen.webp | 512×512 | 완료 |
| actors/neo@moonstone_robe | assets/illustrated/actors/neo@moonstone_robe.webp | 512×512 | 완료 |
| actors/neo@winter_coat | assets/illustrated/actors/neo@winter_coat.webp | 512×512 | 완료 |
| actors/yeoni@garden_apron | assets/illustrated/actors/yeoni.webp | 512×512 | 완료 |
| actors/neo@host_first | assets/illustrated/actors/neo@host_first.webp | 512×512 | 완료 |
| actors/yeoni@apron_spring | assets/illustrated/actors/yeoni.webp | 512×512 | 완료 |
| actors/neo@vest_night | assets/illustrated/actors/neo@vest_night.webp | 512×512 | 완료 |
| actors/yeoni | assets/illustrated/actors/yeoni.webp | 512×512 | 완료 |
| actors/yeoni_pig | assets/illustrated/actors/yeoni_pig.webp | 512×512 | 완료 |
| actors/neo | assets/illustrated/actors/neo.webp | 512×512 | 완료 |
| actors/neo_cat | assets/illustrated/actors/neo_cat.webp | 512×512 | 완료 |
| actors/customer | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/luna | assets/illustrated/actors/luna.webp | 512×512 | 완료 |
| actors/luna_sis | assets/illustrated/actors/luna_sis.webp | 512×512 | 완료 |
| actors/cheongtokki | assets/illustrated/actors/cheongtokki.webp | 512×512 | 완료 |
| actors/moka | assets/illustrated/actors/moka.webp | 512×512 | 완료 |
| enemies/shade_hand | assets/illustrated/enemies/shade_hand.webp | 512×384 | 완료 |
| enemies/shade_bat | assets/illustrated/enemies/shade_bat.webp | 512×384 | 완료 |
| enemies/shade_blob | assets/illustrated/enemies/shade_blob.webp | 512×384 | 완료 |
| enemies/shade_wisp | assets/illustrated/enemies/shade_wisp.webp | 512×384 | 완료 |
| enemies/elite_hand | assets/illustrated/enemies/elite_hand.webp | 512×384 | 완료 |
| enemies/boss_hand | assets/illustrated/enemies/boss_hand.webp | 512×384 | 완료 |
| objects/lotus_pot | assets/illustrated/objects/lotus_pot.webp | 160×126 | 완료 | 개별 생성 |
| objects/bamboo | assets/illustrated/objects/bamboo.webp | 115×160 | 완료 | 개별 생성 |
| objects/garden_bench | assets/illustrated/objects/garden_bench.webp | 224×193 | 완료 | 개별 생성 |
| objects/lotus_rug | assets/illustrated/objects/lotus_rug.webp | 224×133 | 완료 | 개별 생성 |
| objects/moon_lamp | assets/illustrated/objects/moon_lamp.webp | 95×160 | 완료 | 개별 생성 |
| objects/velvet_sofa | assets/illustrated/objects/velvet_sofa.webp | 224×169 | 완료 | 개별 생성 |
| objects/star_carpet | assets/illustrated/objects/star_carpet.webp | 224×141 | 완료 | 개별 생성 |
| objects/record_shelf | assets/illustrated/objects/record_shelf.webp | 108×224 | 완료 | 개별 생성 |
| objects/tea_cabinet | assets/illustrated/objects/tea_cabinet.webp | 108×224 | 완료 | 개별 생성 |
| objects/water_bowl | assets/illustrated/objects/water_bowl.webp | 160×147 | 완료 | 개별 생성 |
| objects/fire_lantern | assets/illustrated/objects/fire_lantern.webp | 74×160 | 완료 | 개별 생성 |
| objects/earth_vase | assets/illustrated/objects/earth_vase.webp | 124×160 | 완료 | 개별 생성 |
| objects/silver_bell | assets/illustrated/objects/silver_bell.webp | 113×160 | 완료 | 개별 생성 |
| objects/harvest_basket | assets/illustrated/objects/harvest_basket.webp | 160×133 | 완료 | 개별 생성 |
| objects/herb_shelf | assets/illustrated/objects/herb_shelf.webp | 175×224 | 완료 | 개별 생성 |
| objects/greenhouse_rug | assets/illustrated/objects/greenhouse_rug.webp | 224×124 | 완료 | 개별 생성 |
| objects/table | 256×256 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/chair | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/drink | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/oven | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/pass | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/counter | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/plant | assets/illustrated/objects/plant.webp | 153×160 | 완료 | 개별 생성 |
| objects/bookshelf | assets/illustrated/objects/bookshelf.webp | 114×224 | 완료 | 개별 생성 |
| objects/lamp | assets/illustrated/objects/lamp.webp | 54×160 | 완료 | 개별 생성 |
| objects/rug | assets/illustrated/objects/rug.webp | 224×115 | 완료 | 개별 생성 |
| objects/pot | assets/illustrated/objects/pot.webp | 128×128 | 완료 |
| icons/berry | assets/sprites/icons/berry.webp | 96×96 | 완료 |
| icons/rice | assets/sprites/icons/rice.webp | 96×96 | 완료 |
| icons/pumpkin | assets/sprites/icons/pumpkin.webp | 96×96 | 완료 |
| icons/bean | assets/sprites/icons/bean.webp | 96×96 | 완료 |
| icons/milk | assets/sprites/icons/milk.webp | 96×96 | 완료 |
| icons/moon_lotus | assets/illustrated/pantry/moon_lotus.webp | 64×64 | 완료 |
| icons/dream_honey | assets/illustrated/pantry/dream_honey.webp | 64×64 | 완료 |
| icons/star_leaf | assets/illustrated/pantry/star_leaf.webp | 64×64 | 완료 |
| icons/gold_bark | assets/illustrated/pantry/gold_bark.webp | 64×64 | 완료 |
| icons/white_lotus | assets/illustrated/pantry/white_lotus.webp | 64×64 | 완료 |
| icons/heukwol_grain | assets/illustrated/pantry/heukwol_grain.webp | 64×64 | 완료 |
| icons/tea | assets/sprites/icons/tea.webp | 96×96 | 완료 |
| icons/flour | assets/sprites/icons/flour.webp | 96×96 | 완료 |
| icons/egg | assets/sprites/icons/egg.webp | 96×96 | 완료 |
| icons/sugar | assets/sprites/icons/sugar.webp | 96×96 | 완료 |
| icons/night_dew | assets/sprites/icons/night_dew.webp | 96×96 | 완료 |
| icons/lotus_berry_tart | assets/illustrated/pantry/lotus_berry_tart.webp | 128×128 | 완료 |
| icons/moon_rice_bowl | assets/illustrated/pantry/moon_rice_bowl.webp | 128×128 | 완료 |
| icons/golden_pumpkin_soup | assets/illustrated/pantry/golden_pumpkin_soup.webp | 128×128 | 완료 |
| icons/fortune_latte | assets/illustrated/pantry/fortune_latte.webp | 128×128 | 완료 |
| icons/starlight_tea | assets/illustrated/pantry/starlight_tea.webp | 128×128 | 완료 |
| icons/flower_cookie | assets/illustrated/pantry/flower_cookie.webp | 128×128 | 완료 |
| icons/moon_pudding | assets/illustrated/pantry/moon_pudding.webp | 128×128 | 완료 |
| icons/lucky_sand | assets/illustrated/pantry/lucky_sand.webp | 128×128 | 완료 |
| icons/moon_milk_tea | assets/illustrated/pantry/moon_milk_tea.webp | 128×128 | 완료 |
| icons/stardust_castella | assets/illustrated/pantry/stardust_castella.webp | 128×128 | 완료 |
| icons/oink_cream_latte | assets/illustrated/pantry/oink_cream_latte.webp | 128×128 | 완료 |
| icons/night_dew_latte | assets/illustrated/pantry/night_dew_latte.webp | 128×128 | 완료 |
| icons/gem_s | assets/sprites/icons/gem_s.webp | 96×96 | 완료 |
| icons/gem_m | assets/sprites/icons/gem_m.webp | 96×96 | 완료 |
| icons/gem_l | assets/sprites/icons/gem_l.webp | 96×96 | 완료 |
| icons/fish | assets/sprites/icons/fish.webp | 96×96 | 완료 |
| icons/magnet | assets/sprites/icons/magnet.webp | 96×96 | 삭제(10-29 개다래 열매로 교체, 미사용 파일 정리) |
| icons/catnip | assets/sprites/icons/catnip.webp | 96×96 | 완료 |
| icons/bomb | assets/sprites/icons/bomb.webp | 96×96 | 완료 |
| icons/chest | assets/sprites/icons/chest.webp | 96×96 | 완료 |
| icons/moonstone | assets/sprites/icons/moonstone.webp | 96×96 | 완료 |
| icons/claw_glove | assets/sprites/icons/claw_glove.webp | 96×96 | 완료 |
| icons/crescent_wand | assets/sprites/icons/crescent_wand.webp | 96×96 | 완료 |
| icons/scale_vest | assets/sprites/icons/scale_vest.webp | 96×96 | 완료 |
| icons/fluff_cape | assets/sprites/icons/fluff_cape.webp | 96×96 | 완료 |
| icons/fishbone_charm | assets/sprites/icons/fishbone_charm.webp | 96×96 | 완료 |
| icons/churu_magnet | assets/sprites/icons/churu_magnet.webp | 96×96 | 완료 |
| icons/tech_forge | assets/sprites/icons/tech_forge.webp | 96×96 | 완료 |
| icons/tech_charm | assets/sprites/icons/tech_charm.webp | 96×96 | 완료 |
| icons/tech_evo | assets/sprites/icons/tech_evo.webp | 96×96 | 완료 |
| portraits/yun | assets/illustrated/portraits/yun.webp | 384×576 | 완료 |
| portraits/seohanbi | assets/illustrated/portraits/seohanbi.webp | 384×576 | 완료 |
| portraits/museong | assets/illustrated/portraits/museong.webp | 384×576 | 완료 |
| portraits/solv | assets/illustrated/portraits/solv.webp | 384×576 | 완료 |
| portraits/bambi | assets/illustrated/portraits/bambi_v2.webp | 384×576 | 완료 |
| portraits/lune | assets/illustrated/portraits/lune.webp | 384×576 | 완료 |
| portraits/raven | assets/illustrated/portraits/raven.webp | 384×576 | 완료 |
| portraits/neo@crescent_tailcoat | assets/illustrated/portraits/neo@crescent_tailcoat.webp | 384×576 | 완료 |
| portraits/neo@wood_suit | assets/illustrated/portraits/neo@wood_suit.webp | 384×576 | 완료 |
| portraits/neo@blossom_haori | assets/illustrated/portraits/neo@blossom_haori.webp | 384×576 | 완료 |
| portraits/neo@rain_coat | assets/illustrated/portraits/neo@rain_coat.webp | 384×576 | 완료 |
| portraits/neo@summer_linen | assets/illustrated/portraits/neo@summer_linen.webp | 384×576 | 완료 |
| portraits/neo@moonstone_robe | assets/illustrated/portraits/neo@moonstone_robe.webp | 384×576 | 완료 |
| portraits/neo@winter_coat | assets/illustrated/portraits/neo@winter_coat.webp | 384×576 | 완료 |
| portraits/yeoni@garden_apron | assets/illustrated/portraits/yeoni.webp | 384×576 | 완료 |
| portraits/neo@host_first | assets/illustrated/portraits/neo@host_first.webp | 384×576 | 완료 |
| portraits/yeoni@apron_spring | assets/illustrated/portraits/yeoni.webp | 384×576 | 완료 |
| portraits/neo@vest_night | assets/illustrated/portraits/neo@vest_night.webp | 384×576 | 완료 |
| portraits/yeoni | assets/illustrated/portraits/yeoni.webp | 384×576 | 완료 |
| portraits/yeoni_pig | assets/illustrated/portraits/yeoni_pig.webp | 384×576 | 완료 |
| portraits/neo | assets/illustrated/portraits/neo.webp | 384×576 | 완료 |
| portraits/neo_cat | assets/illustrated/portraits/neo_cat.webp | 384×576 | 완료 |
| portraits/luna | assets/illustrated/portraits/luna.webp | 320×384 | 완료 |
| portraits/luna_sis | assets/illustrated/portraits/luna_sis.webp | 320×384 | 완료 |
| portraits/cheongtokki | assets/illustrated/portraits/cheongtokki.webp | 320×384 | 완료 |
| portraits/moka | assets/illustrated/portraits/moka.webp | 384×576 | 완료 |
| tiles/cafe_floor | assets/tiles/cafe_floor.webp | 128×128 | 완료 |
| tiles/cafe_wall | assets/tiles/cafe_wall.webp | 128×128 | 완료 |
| tiles/town_street | assets/tiles/town_street.webp | 128×128 | 완료 |
| tiles/river_field | assets/tiles/river_field.webp | 128×128 | 완료 |
| backgrounds/atelier_lit | assets/illustrated/backgrounds/atelier_lit.webp | 960×640 | 완료 |
| backgrounds/atelier_dark | assets/backgrounds/atelier_dark.webp | 720×600 | 완료 |
| backgrounds/river_night | assets/backgrounds/river_night.webp | 720×600 | 완료 |
| backgrounds/dressroom | assets/illustrated/backgrounds/dressroom.webp | 960×640 | 완료 |
| backgrounds/farm | assets/illustrated/backgrounds/farm.webp | 960×640 | 완료 |
| ui/town-map-spring | assets/ui/town-map-spring.webp | 1152×768 | 완료 |
| ui/town-map-summer | assets/ui/town-map-summer.webp | 1152×768 | 완료 |
| ui/town-map-autumn | assets/ui/town-map-autumn.webp | 1152×768 | 완료 |
| ui/town-map-winter | assets/ui/town-map-winter.webp | 1152×768 | 완료 |
| ui/town-map-hd | assets/ui/jaeseong-island-hd.webp | 1536×1024 | 완료 |
| ui/town-node-atelier | assets/ui/town-node-atelier.webp | 128×128 | 완료 |
| ui/town-node-expand | assets/ui/town-node-expand.webp | 128×128 | 완료 |
| ui/town-node-moka | assets/ui/town-node-moka.webp | 128×128 | 완료 |
| ui/town-node-luna | assets/ui/town-node-luna.webp | 128×128 | 완료 |
| ui/town-node-gear | assets/ui/town-node-gear.webp | 128×128 | 완료 |
| ui/town-node-hunt | assets/ui/town-node-hunt.webp | 128×128 | 완료 |
| ui/heart-full | assets/ui/heart-full.webp | 128×128 | 완료 |
| ui/heart-empty | assets/ui/heart-empty.webp | 128×128 | 완료 |
| ui/sos | assets/ui/sos.webp | 128×128 | 완료 |
| ui/stress-calm | assets/ui/stress-calm.webp | 128×128 | 완료 |
| ui/stress-tired | assets/ui/stress-tired.webp | 128×128 | 완료 |
| ui/stress-limit | assets/ui/stress-limit.webp | 128×128 | 완료 |
| ui/frame-panel | assets/ui/frame-panel.webp | 144×144 | 완료 |
| ui/frame-button | assets/ui/frame-button.webp | 144×144 | 완료 |
| ui/frame-tab | assets/ui/frame-tab.webp | 144×144 | 완료 |
| ui/frame-card | assets/ui/frame-card.webp | 144×144 | 완료 |
| ui/transform | assets/ui/transform.webp | 1024×128 | 완료 |
| ui/transform-large | assets/ui/transform-large.webp | 1536×192 | 완료 |
| ui/moon-glint | assets/ui/moon-glint.webp | 128×128 | 완료 |
| ui/push-lines | assets/ui/push-lines.webp | 128×128 | 완료 |
| ui/ledger | assets/ui/ledger.webp | 128×128 | 완료 |
| actors/seohanbi_tiger | assets/illustrated/actors/seohanbi_tiger.webp | 512×512 | 완료 |
| actors/solv@solv_formal | assets/illustrated/actors/solv@solv_formal.webp | 512×512 | 완료 |
| actors/solv@solv_moon | assets/illustrated/actors/solv@solv_moon.webp | 512×512 | 완료 |
| actors/solv@solv_garden | assets/illustrated/actors/solv@solv_garden.webp | 512×512 | 완료 |
| actors/bambi@bambi_formal | assets/illustrated/actors/bambi_formal_v2.webp | 512×512 | 완료 |
| actors/bambi@bambi_moon | assets/illustrated/actors/bambi_moon_v2.webp | 512×512 | 완료 |
| actors/bambi@bambi_garden | assets/illustrated/actors/bambi_garden_v2.webp | 512×512 | 완료 |
| actors/lune@lune_formal | assets/illustrated/actors/lune@lune_formal.webp | 512×512 | 완료 |
| actors/lune@lune_moon | assets/illustrated/actors/lune@lune_moon.webp | 512×512 | 완료 |
| actors/lune@lune_garden | assets/illustrated/actors/lune@lune_garden.webp | 512×512 | 완료 |
| actors/raven@raven_formal | assets/illustrated/actors/raven@raven_formal.webp | 512×512 | 완료 |
| actors/raven@raven_moon | assets/illustrated/actors/raven@raven_moon.webp | 512×512 | 완료 |
| actors/raven@raven_garden | assets/illustrated/actors/raven@raven_garden.webp | 512×512 | 완료 |
| actors/yun@yun_formal | assets/illustrated/actors/yun@yun_formal.webp | 512×512 | 완료 |
| actors/yun@yun_moon | assets/illustrated/actors/yun@yun_moon.webp | 512×512 | 완료 |
| actors/yun@yun_garden | assets/illustrated/actors/yun@yun_garden.webp | 512×512 | 완료 |
| actors/museong@museong_formal | assets/illustrated/actors/museong@museong_formal.webp | 512×512 | 완료 |
| actors/museong@museong_moon | assets/illustrated/actors/museong@museong_moon.webp | 512×512 | 완료 |
| actors/museong@museong_garden | assets/illustrated/actors/museong@museong_garden.webp | 512×512 | 완료 |
| actors/solv@solv_swim | assets/illustrated/actors/solv@solv_swim.webp | 512×512 | 완료 |
| actors/bambi@bambi_swim | assets/illustrated/actors/bambi_swim_v2.webp | 512×512 | 완료 |
| actors/lune@lune_swim | assets/illustrated/actors/lune@lune_swim.webp | 512×512 | 완료 |
| actors/raven@raven_swim | assets/illustrated/actors/raven@raven_swim.webp | 512×512 | 완료 |
| actors/neo@neo_swim | assets/illustrated/actors/neo@neo_swim.webp | 512×512 | 완료 |
| enemies/thorn | assets/illustrated/enemies/thorn.webp | 512×384 | 완료 |
| enemies/clock | assets/illustrated/enemies/clock.webp | 512×384 | 완료 |
| enemies/blue_rabbit | assets/illustrated/enemies/blue_rabbit.webp | 512×384 | 완료 |
| enemies/heukwol_fragment | assets/illustrated/enemies/heukwol_fragment.webp | 512×384 | 완료 |
| enemies/blue_brute | assets/illustrated/enemies/blue_rabbit.webp | 512×384 | 완료 |
| backgrounds/title | assets/illustrated/backgrounds/title.webp | 600×900 | 완료 |
| portraits/yun@yun_formal | assets/illustrated/portraits/yun@yun_formal.webp | 384×576 | 완료 |
| portraits/yun@yun_moon | assets/illustrated/portraits/yun@yun_moon.webp | 384×576 | 완료 |
| portraits/yun@yun_garden | assets/illustrated/portraits/yun@yun_garden.webp | 384×576 | 완료 |
| portraits/yun@yun_swim | assets/illustrated/portraits/yun.webp | 384×576 | 완료 |
| portraits/museong@museong_formal | assets/illustrated/portraits/museong@museong_formal.webp | 384×576 | 완료 |
| portraits/museong@museong_moon | assets/illustrated/portraits/museong@museong_moon.webp | 384×576 | 완료 |
| portraits/museong@museong_garden | assets/illustrated/portraits/museong@museong_garden.webp | 384×576 | 완료 |
| portraits/museong@museong_swim | assets/illustrated/portraits/museong.webp | 384×576 | 완료 |
| portraits/solv@solv_formal | assets/illustrated/portraits/solv@solv_formal.webp | 384×576 | 완료 |
| portraits/solv@solv_moon | assets/illustrated/portraits/solv@solv_moon.webp | 384×576 | 완료 |
| portraits/solv@solv_garden | assets/illustrated/portraits/solv@solv_garden.webp | 384×576 | 완료 |
| portraits/solv@solv_swim | assets/illustrated/portraits/solv@solv_swim.webp | 384×576 | 완료 |
| portraits/bambi@bambi_formal | assets/illustrated/portraits/bambi_v2.webp | 384×576 | 완료 |
| portraits/bambi@bambi_moon | assets/illustrated/portraits/bambi_moon_v2.webp | 384×576 | 완료 |
| portraits/bambi@bambi_garden | assets/illustrated/portraits/bambi_garden_v2.webp | 384×576 | 완료 |
| portraits/bambi@bambi_swim | assets/illustrated/portraits/bambi_swim_v2.webp | 384×576 | 완료 |
| portraits/lune@lune_formal | assets/illustrated/portraits/lune@lune_formal.webp | 384×576 | 완료 |
| portraits/lune@lune_moon | assets/illustrated/portraits/lune@lune_moon.webp | 384×576 | 완료 |
| portraits/lune@lune_garden | assets/illustrated/portraits/lune@lune_garden.webp | 384×576 | 완료 |
| portraits/lune@lune_swim | assets/illustrated/portraits/lune@lune_swim.webp | 384×576 | 완료 |
| portraits/raven@raven_formal | assets/illustrated/portraits/raven@raven_formal.webp | 384×576 | 완료 |
| portraits/raven@raven_moon | assets/illustrated/portraits/raven@raven_moon.webp | 384×576 | 완료 |
| portraits/raven@raven_garden | assets/illustrated/portraits/raven@raven_garden.webp | 384×576 | 완료 |
| portraits/raven@raven_swim | assets/illustrated/portraits/raven@raven_swim.webp | 384×576 | 완료 |
| portraits/neo@neo_swim | assets/illustrated/portraits/neo@neo_swim.webp | 384×576 | 완료 |
| objects/flower_cart | assets/illustrated/objects/flower_cart.webp | 128×128 | 완료 |
| skills/bolt | assets/illustrated/skills/bolt.webp | 160×160 | 완료 |
| skills/orbit | assets/illustrated/skills/orbit.webp | 160×160 | 완료 |
| skills/crescent | assets/illustrated/skills/crescent.webp | 160×160 | 완료 |
| skills/aura | assets/illustrated/skills/aura.webp | 160×160 | 완료 |
| skills/tarot | assets/illustrated/skills/tarot.webp | 160×160 | 완료 |
| skills/paw | assets/illustrated/skills/paw.webp | 160×160 | 완료 |
| skills/hat | assets/illustrated/skills/hat.webp | 160×160 | 완료 |
| skills/bell | assets/illustrated/skills/bell.webp | 160×160 | 완료 |
| skills/fish_stock | assets/illustrated/skills/fish_stock.webp | 160×160 | 완료 |
| skills/whisker | assets/illustrated/skills/whisker.webp | 160×160 | 완료 |
| skills/luck | assets/illustrated/skills/luck.webp | 160×160 | 완료 |
| skills/heal | assets/illustrated/skills/heal.webp | 160×160 | 완료 |
| farm/soil | assets/illustrated/farm/soil.webp | 160×160 | 완료 |
| farm/water | assets/illustrated/farm/water.webp | 160×160 | 완료 |
| farm/tend | assets/illustrated/farm/tend.webp | 160×160 | 완료 |
| farm/harvest | assets/illustrated/farm/harvest.webp | 160×160 | 완료 |
| farm/sun | assets/illustrated/farm/sun.webp | 160×160 | 완료 |
| farm/rain | assets/illustrated/farm/rain.webp | 160×160 | 완료 |
| farm/dry | assets/illustrated/farm/dry.webp | 160×160 | 완료 |
| farm/frost | assets/illustrated/farm/frost.webp | 160×160 | 완료 |
| farm/greenhouse | assets/illustrated/farm/greenhouse.webp | 160×160 | 완료 |
| farm/seeds | assets/illustrated/farm/seeds.webp | 160×160 | 완료 |
| farm/pantry | assets/illustrated/farm/pantry.webp | 160×160 | 완료 |
| farm/arch | assets/illustrated/farm/arch.webp | 160×160 | 완료 |
| crops/wheat-0 | assets/illustrated/crops/wheat-0.webp | 160×160 | 완료 |
| crops/wheat-1 | assets/illustrated/crops/wheat-1.webp | 160×160 | 완료 |
| crops/wheat-2 | assets/illustrated/crops/wheat-2.webp | 160×160 | 완료 |
| crops/tea-0 | assets/illustrated/crops/tea-0.webp | 160×160 | 완료 |
| crops/tea-1 | assets/illustrated/crops/tea-1.webp | 160×160 | 완료 |
| crops/tea-2 | assets/illustrated/crops/tea-2.webp | 160×160 | 완료 |
| crops/beet-0 | assets/illustrated/crops/beet-0.webp | 160×160 | 완료 |
| crops/beet-1 | assets/illustrated/crops/beet-1.webp | 160×160 | 완료 |
| crops/beet-2 | assets/illustrated/crops/beet-2.webp | 160×160 | 완료 |
| crops/berry-0 | assets/illustrated/crops/berry-0.webp | 160×160 | 완료 |
| crops/berry-1 | assets/illustrated/crops/berry-1.webp | 160×160 | 완료 |
| crops/berry-2 | assets/illustrated/crops/berry-2.webp | 160×160 | 완료 |
| crops/rice-0 | assets/illustrated/crops/rice-0.webp | 160×160 | 완료 |
| crops/rice-1 | assets/illustrated/crops/rice-1.webp | 160×160 | 완료 |
| crops/rice-2 | assets/illustrated/crops/rice-2.webp | 160×160 | 완료 |
| crops/coffee-0 | assets/illustrated/crops/coffee-0.webp | 160×160 | 완료 |
| crops/coffee-1 | assets/illustrated/crops/coffee-1.webp | 160×160 | 완료 |
| crops/coffee-2 | assets/illustrated/crops/coffee-2.webp | 160×160 | 완료 |
| crops/pumpkin-0 | assets/illustrated/crops/pumpkin-0.webp | 160×160 | 완료 |
| crops/pumpkin-1 | assets/illustrated/crops/pumpkin-1.webp | 160×160 | 완료 |
| crops/pumpkin-2 | assets/illustrated/crops/pumpkin-2.webp | 160×160 | 완료 |
| crops/dew-0 | assets/illustrated/crops/dew-0.webp | 160×160 | 완료 |
| crops/dew-1 | assets/illustrated/crops/dew-1.webp | 160×160 | 완료 |
| crops/dew-2 | assets/illustrated/crops/dew-2.webp | 160×160 | 완료 |
| guides/cook | assets/illustrated/guides/cook.webp | 498×322 | 완료 |
| guides/serve | assets/illustrated/guides/serve.webp | 498×322 | 완료 |
| guides/host | assets/illustrated/guides/host.webp | 498×322 | 완료 |
| guides/farm | assets/illustrated/guides/farm.webp | 498×318 | 완료 |
| guides/hunt | assets/illustrated/guides/hunt.webp | 498×318 | 완료 |
| guides/armory | assets/illustrated/guides/armory.webp | 1050×591 | 완료 |
| guides/outfits | assets/illustrated/guides/outfits.webp | 498×342 | 완료 |
| guides/bonds | assets/illustrated/guides/bonds.webp | 498×342 | 완료 |
| guides/interior | assets/illustrated/guides/interior.webp | 498×342 | 완료 |
| effects/bolt | assets/illustrated/effects/bolt.webp | 512×128 | 완료 |
| effects/orbit | assets/illustrated/effects/orbit.webp | 512×128 | 완료 |
| effects/crescent | assets/illustrated/effects/crescent.webp | 512×128 | 완료 |
| effects/aura | assets/illustrated/effects/aura.webp | 512×128 | 완료 |
| effects/tarot | assets/illustrated/effects/tarot.webp | 512×128 | 완료 |
| reactions/good | assets/illustrated/reactions/good.webp | 192×192 | 완료 |
| reactions/wrong | assets/illustrated/reactions/wrong.webp | 192×192 | 완료 |
| reactions/okay | assets/illustrated/reactions/okay.webp | 192×192 | 완료 |
| reactions/missed | assets/illustrated/reactions/missed.webp | 192×192 | 완료 |
| services/kitchen | assets/illustrated/services/kitchen.webp | 720×480 | 완료 |
| services/delivery | assets/illustrated/services/delivery.webp | 720×480 | 완료 |
| services/quests | assets/illustrated/services/quests.webp | 720×480 | 완료 |
| services/more | assets/illustrated/services/more.webp | 720×480 | 완료 |
| icons/lotus_moon | assets/illustrated/pantry/lotus_moon.webp | 128×128 | 완료 |
| icons/honey_peach | assets/illustrated/pantry/honey_peach.webp | 128×128 | 완료 |
| icons/star_black_tea | assets/illustrated/pantry/star_black_tea.webp | 128×128 | 완료 |
| icons/gold_cinnamon | assets/illustrated/pantry/gold_cinnamon.webp | 128×128 | 완료 |
| icons/white_lotus_healing | assets/illustrated/pantry/white_lotus_healing.webp | 128×128 | 완료 |
| icons/black_moon_brown_rice | assets/illustrated/pantry/black_moon_brown_rice.webp | 128×128 | 완료 |
| objects/basic_table | 256×256 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/basic_chair | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/basic_drink | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/basic_oven | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/basic_pass | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/basic_counter | 256×192 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| interactions/tray-down | assets/illustrated/interactions/tray-down.webp | 160×160 | 완료 |
| interactions/tray-left | assets/illustrated/interactions/tray-left.webp | 160×160 | 완료 |
| interactions/tray-right | assets/illustrated/interactions/tray-right.webp | 160×160 | 완료 |
| interactions/tray-up | assets/illustrated/interactions/tray-up.webp | 160×160 | 완료 |
| interactions/cloth-down | assets/illustrated/interactions/cloth-down.webp | 160×160 | 완료 |
| interactions/cloth-left | assets/illustrated/interactions/cloth-left.webp | 160×160 | 완료 |
| interactions/cloth-right | assets/illustrated/interactions/cloth-right.webp | 160×160 | 완료 |
| interactions/cloth-up | assets/illustrated/interactions/cloth-up.webp | 160×160 | 완료 |
| interactions/broom-down | assets/illustrated/interactions/broom-down.webp | 160×160 | 완료 |
| interactions/broom-left | assets/illustrated/interactions/broom-left.webp | 160×160 | 완료 |
| interactions/broom-right | assets/illustrated/interactions/broom-right.webp | 160×160 | 완료 |
| interactions/broom-up | assets/illustrated/interactions/broom-up.webp | 160×160 | 완료 |
| ui/town-node-finance | assets/illustrated/portraits/cheongtokki.webp | 320×384 | 완료 |
| wardrobe/solv@solv_formal | assets/illustrated/wardrobe/solv@solv_formal.webp | 1024×256 | 완료 |
| wardrobe/solv@solv_moon | assets/illustrated/wardrobe/solv@solv_moon.webp | 1024×256 | 완료 |
| wardrobe/solv@solv_garden | assets/illustrated/wardrobe/solv@solv_garden.webp | 1024×256 | 완료 |
| wardrobe/bambi@bambi_formal | assets/illustrated/wardrobe/bambi_formal_v2.webp | 1024×256 | 완료 |
| wardrobe/bambi@bambi_moon | assets/illustrated/wardrobe/bambi_moon_v2.webp | 1024×256 | 완료 |
| wardrobe/bambi@bambi_garden | assets/illustrated/wardrobe/bambi_garden_v2.webp | 1024×256 | 완료 |
| wardrobe/lune@lune_formal | assets/illustrated/wardrobe/lune@lune_formal.webp | 1024×256 | 완료 |
| wardrobe/lune@lune_moon | assets/illustrated/wardrobe/lune@lune_moon.webp | 1024×256 | 완료 |
| wardrobe/lune@lune_garden | assets/illustrated/wardrobe/lune@lune_garden.webp | 1024×256 | 완료 |
| wardrobe/raven@raven_formal | assets/illustrated/wardrobe/raven@raven_formal.webp | 1024×256 | 완료 |
| wardrobe/raven@raven_moon | assets/illustrated/wardrobe/raven@raven_moon.webp | 1024×256 | 완료 |
| wardrobe/raven@raven_garden | assets/illustrated/wardrobe/raven@raven_garden.webp | 1024×256 | 완료 |
| wardrobe/yun@yun_formal | assets/illustrated/wardrobe/yun@yun_formal.webp | 1024×256 | 완료 |
| wardrobe/yun@yun_moon | assets/illustrated/wardrobe/yun@yun_moon.webp | 1024×256 | 완료 |
| wardrobe/yun@yun_garden | assets/illustrated/wardrobe/yun@yun_garden.webp | 1024×256 | 완료 |
| wardrobe/museong@museong_formal | assets/illustrated/wardrobe/museong@museong_formal.webp | 1024×256 | 완료 |
| wardrobe/museong@museong_moon | assets/illustrated/wardrobe/museong@museong_moon.webp | 1024×256 | 완료 |
| wardrobe/museong@museong_garden | assets/illustrated/wardrobe/museong@museong_garden.webp | 1024×256 | 완료 |
| wardrobe/neo@vest_night | assets/illustrated/wardrobe/neo@vest_night.webp | 1024×256 | 완료 |
| wardrobe/neo@host_first | assets/illustrated/wardrobe/neo@host_first.webp | 1024×256 | 완료 |
| wardrobe/neo@crescent_tailcoat | assets/illustrated/wardrobe/neo@crescent_tailcoat.webp | 1024×256 | 완료 |
| wardrobe/neo@wood_suit | assets/illustrated/wardrobe/neo@wood_suit.webp | 1024×256 | 완료 |
| wardrobe/neo@blossom_haori | assets/illustrated/wardrobe/neo@blossom_haori.webp | 1024×256 | 완료 |
| wardrobe/neo@rain_coat | assets/illustrated/wardrobe/neo@rain_coat.webp | 1024×256 | 완료 |
| wardrobe/neo@summer_linen | assets/illustrated/wardrobe/neo@summer_linen.webp | 1024×256 | 완료 |
| wardrobe/neo@moonstone_robe | assets/illustrated/wardrobe/neo@moonstone_robe.webp | 1024×256 | 완료 |
| wardrobe/neo@winter_coat | assets/illustrated/wardrobe/neo@winter_coat.webp | 1024×256 | 완료 |
| wardrobe/solv@solv_swim | assets/illustrated/wardrobe/solv@solv_swim.webp | 1024×256 | 완료 |
| wardrobe/bambi@bambi_swim | assets/illustrated/wardrobe/bambi_swim_v2.webp | 1024×256 | 완료 |
| wardrobe/lune@lune_swim | assets/illustrated/wardrobe/lune@lune_swim.webp | 1024×256 | 완료 |
| wardrobe/raven@raven_swim | assets/illustrated/wardrobe/raven@raven_swim.webp | 1024×256 | 완료 |
| wardrobe/neo@neo_swim | assets/illustrated/wardrobe/neo@neo_swim.webp | 1024×256 | 완료 |
| wardrobe/neo | assets/illustrated/wardrobe/neo.webp | 1024×256 | 완료 |
| actors/neo_cat_attack | assets/illustrated/actors/neo_cat_attack.webp | 768×640 | 완료 |
| actors/neo_cat_cast | assets/illustrated/actors/neo_cat_cast.webp | 768×640 | 완료 |
| backgrounds/cafe_room | assets/illustrated/backgrounds/cafe_room.webp | 720×960 | 완료 |
| ui/loading | assets/illustrated/ui/loading.webp | 280×336 | 완료 |
| actors/neo_idle | assets/illustrated/actors/neo_idle.webp | 512×512 | 완료 |
| actors/luna_idle | assets/illustrated/actors/luna_idle.webp | 512×512 | 완료 |
| actors/luna_sis_idle | assets/illustrated/actors/luna_sis_idle.webp | 512×512 | 완료 |
| actors/yeoni_idle | assets/illustrated/actors/yeoni_idle.webp | 512×512 | 완료 |
| enemies/moon_bomber | assets/illustrated/enemies/moon_bomber.webp | 512×384 | 완료 |
| enemies/rabbit_scout | assets/illustrated/enemies/blue_rabbit.webp | 512×384 | 완료 |
| enemies/rabbit_brute | assets/illustrated/enemies/blue_rabbit.webp | 512×384 | 완료 |
| enemies/shade_thorn | assets/illustrated/enemies/thorn.webp | 512×384 | 완료 |
| enemies/shade_clock | assets/illustrated/enemies/clock.webp | 512×384 | 완료 |
| objects/hunt_crystal | assets/illustrated/objects/hunt_crystal.webp | 176×176 | 완료 |
| objects/hunt_urn | assets/illustrated/objects/hunt_urn.webp | 176×176 | 완료 |
| objects/hunt_coffer | assets/illustrated/objects/hunt_coffer.webp | 176×176 | 완료 |
| objects/hunt_obsidian | assets/illustrated/objects/hunt_obsidian.webp | 176×176 | 완료 |
| tiles/hunt_garden | assets/illustrated/tiles/hunt_garden.webp | 512×512 | 완료 |
| tiles/hunt_rabbit | assets/illustrated/tiles/hunt_rabbit.webp | 512×512 | 완료 |
| tiles/hunt_ruins | assets/illustrated/tiles/hunt_ruins.webp | 512×512 | 완료 |
| tiles/hunt_heukwol | assets/illustrated/tiles/hunt_heukwol.webp | 512×512 | 완료 |
| backgrounds/crafting | assets/illustrated/backgrounds/crafting.webp | 960×640 | 완료 |
| guides/shop | assets/illustrated/guides/shop.webp | 498×318 | 완료 |
| guides/finance | assets/illustrated/guides/finance.webp | 498×318 | 완료 |
| guides/fortune | assets/illustrated/guides/fortune.webp | 498×318 | 완료 |
| backgrounds/farm_ground | assets/illustrated/backgrounds/farm_ground.webp | 800×800 | 완료 |
| farm/bed_empty | assets/illustrated/farm/bed_empty.webp | 256×256 | 완료 |
| farm/bed_seeded | assets/illustrated/farm/bed_seeded.webp | 256×256 | 완료 |
| farm/bed_watered | assets/illustrated/farm/bed_watered.webp | 256×256 | 완료 |
| farm/bed_tended | assets/illustrated/farm/bed_tended.webp | 256×256 | 완료 |
| ui/new_game | assets/illustrated/ui/new_game.webp | 1080×720 | 완료 |
| talking/yeoni | assets/illustrated/talking/yeoni.webp | 1280×384 | 완료 |
| talking/neo | assets/illustrated/talking/neo.webp | 1280×384 | 완료 |
| talking/neo_cat | assets/illustrated/talking/neo_cat.webp | 1280×384 | 완료 |
| talking/yeoni_pig | assets/illustrated/talking/yeoni_pig.webp | 1280×384 | 완료 |
| talking/luna | assets/illustrated/talking/luna.webp | 1280×384 | 완료 |
| talking/luna_sis | assets/illustrated/talking/luna_sis.webp | 1280×384 | 완료 |

루나·루나 언니 talking 2·3프레임(입 벌림)은 입 주변에 덧댄 자국이 있어 쓰지 않는다(`"mouth": false`, 기본 칸으로 말함). 다시 그리기 전까지 유지.
| talking/moka | assets/illustrated/talking/moka.webp | 1280×384 | 완료 |
| talking/solv | assets/illustrated/talking/solv.webp | 1280×384 | 완료 |
| talking/bambi | assets/illustrated/talking/bambi_v2.webp | 1280×384 | 완료 |
| talking/lune | assets/illustrated/talking/lune.webp | 1280×384 | 완료 |
| talking/raven | assets/illustrated/talking/raven.webp | 1280×384 | 완료 |
| talking/yun | assets/illustrated/talking/yun.webp | 1280×384 | 완료 |
| talking/seohanbi | assets/illustrated/talking/seohanbi.webp | 1280×384 | 완료 |
| talking/museong | assets/illustrated/talking/museong.webp | 1280×384 | 완료 |
| talking/neo_stage | assets/illustrated/talking/neo_stage.webp | 1280×384 | 완료 |
| talking/cheongtokki | assets/illustrated/talking/cheongtokki.webp | 1280×384 | 완료 |
| badges/bambi | assets/illustrated/badges/bambi_v2.webp | 192×192 | 완료 |
| badges/cheongtokki | assets/illustrated/badges/cheongtokki.webp | 192×192 | 완료 |
| badges/luna | assets/illustrated/badges/luna.webp | 192×192 | 완료 |
| badges/luna_sis | assets/illustrated/badges/luna_sis.webp | 192×192 | 완료 |
| badges/lune | assets/illustrated/badges/lune.webp | 192×192 | 완료 |
| badges/moka | assets/illustrated/badges/moka.webp | 192×192 | 완료 |
| badges/museong | assets/illustrated/badges/museong.webp | 192×192 | 완료 |
| badges/neo | assets/illustrated/badges/neo.webp | 192×192 | 완료 |
| badges/neo_cat | assets/illustrated/badges/neo_cat.webp | 192×192 | 완료 |
| badges/neo_stage | assets/illustrated/badges/neo_stage.webp | 192×192 | 완료 |
| badges/raven | assets/illustrated/badges/raven.webp | 192×192 | 완료 |
| badges/seohanbi | assets/illustrated/badges/seohanbi.webp | 192×192 | 완료 |
| badges/solv | assets/illustrated/badges/solv.webp | 192×192 | 완료 |
| badges/yeoni | assets/illustrated/badges/yeoni.webp | 192×192 | 완료 |
| badges/yeoni_pig | assets/illustrated/badges/yeoni_pig.webp | 192×192 | 완료 |
| badges/yun | assets/illustrated/badges/yun.webp | 192×192 | 완료 |
| service/cloth-down | assets/illustrated/service/cloth-down.webp | 256×192 | 완료 |
| service/cloth-left | assets/illustrated/service/cloth-left.webp | 256×192 | 완료 |
| service/cloth-right | assets/illustrated/service/cloth-right.webp | 256×192 | 완료 |
| service/cloth-up | assets/illustrated/service/cloth-up.webp | 256×192 | 완료 |
| service/tray-down | assets/illustrated/service/tray-down.webp | 256×192 | 완료 |
| service/tray-left | assets/illustrated/service/tray-left.webp | 256×192 | 완료 |
| service/tray-right | assets/illustrated/service/tray-right.webp | 256×192 | 완료 |
| service/tray-up | assets/illustrated/service/tray-up.webp | 256×192 | 완료 |


## 정밀 스프라이트 재배치 (2026-10-26)
생성 원본의 간격은 완전히 균일하지 않으므로 단순 등분을 사용하지 않는다. tools/pack-sprites.py가 원본 전체의 알파 연결 성분으로 인물/적을 분리하고 실제 중심을 기준으로 행·열을 정한다. 다른 인물이나 떨어진 배경 조각은 마스크에 포함하지 않는다. 본체 가장자리2px의 안티앨리어싱만 복원한다.

43개 배우·4개 적 원본에서 총736프레임을 분리하여 128px 셀, 최소6px 투명 여백, 발(64,122)에 배치한다. 의상 미리보기33장은 같은 분리 결과의256px 셀4방향이다. sourceBounds는 docs/sprite-crops.json에 기록한다. 원본 PNG는 수정하지 않는다. UI에서 미리보기 확대는 원본 해상도에서 만든 별도 시트를 사용한다.

서빙 트레이·청소 천은 별도 interactions 투명 소품이며 실제 주문 메뉴 아이콘을 렌더링 때 합성한다. 배우 시트에 다른 메뉴·UI가 붙지 않도록 역할을 분리한다. 대화 초상화는 정적인 초상화와 아래 발화 시트를 구분한다. 여섯 희귀 재료 아이콘은 아직 색상 대체이며 일부 기존 적·타일·UI는 재사용한다. ready 키는 이미지 로드 대상으로 사용되며 전체 장면의 품질 검수 완료를 뜻하지 않는다.

## 대화 시트 재제작·보정 (2026-10-26)
윤달과 서한비는 독립된2×2 원화부터 다시 그렸다. 윤달은 정면에 가까운 자세, 서한비는 사용자 확정 여성·검은 드레스 모습이다. 나머지14종은 원본의 실제 인물 경계로 다시 잘랐다.16종 모두320×384 셀4열(1280×384)이며 프레임0 중립,1 눈감음,2 작은 입,3 열린 입이다. 기준점160,368과 알파 외곽을 고정하고 눈·입 영역만 바꿔 머리·몸의 흔들림을 줄였다. 기존 talking 경로에 손실 없는 WebP로 교체했다.

개별 프레임·원본PNG·미리보기·해시는 이 채팅의 outputs/claude-handoff에 보존했다. 생성 프롬프트와 원본 경계는 docs/art-prompts.json 및 각 WebP의 JSON에 기록한다. 텍스트 진행 기반 발화이며 음성에 맞춘 음소 립싱크는 아니다. 작은 대사용 얼굴 배지와 새 서빙 소품은 인계 패키지에만 있으며 UI/손 위치 연결은 후속 작업이다. 이동·공격·의상별 배우 시트의 검수 완료를 뜻하지 않는다.

## 카페 손님 옷색 (2026-10-26)

| 키 | 경로 | 크기 | 상태 |
|---|---|---|---|
| service/customer-clothes-mask | assets/illustrated/service/customer-clothes-mask.webp | 512×512 | 완료 |
| actors/customer@look0 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look1 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look2 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look3 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look4 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look5 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look6 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer@look7 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |

8색은 같은 원본과 치마 마스크를 재사용한다. 후드티·정장·노신사 신규 시트 및 앉기·먹기·마시기 전용 자세는 미완료다.


## 2026-10-26 카페 개선 용량 검증 (현재)
이 절은 위 이전 용량·무손실 메모보다 최신이다. 235개 WebP를 원래 가로·세로와 알파를 유지해 재인코딩했다. 대화 시트도 일부 손실 인코딩으로 바뀌었다. 변경 부분 합계는 14,261,046 → 10,828,316바이트이며 원본은 D:/yeoni-qa/cafe-ux/asset-review/originals에 보존했다.

등록 419개 키의 중복 경로를 한 번만 합산하고 로컬 글꼴을 더한 전송 대상은 394개 파일, **14,937,208바이트(14.94MB)**다. 최대 파일은 글꼴 432,504바이트로 1.5MB 미만이다. 15,000,000바이트 예산을 올리지 않았으며 여유는 62,792바이트다. 신규 아트 추가 시 다른 그림을 다시 검토해야 한다.

comparison-00~19.jpg를 직접 열어 변경 전후를 비교했다. 마을 4계절 지도·타이틀·농장·대화 시트·대표 얼굴에서 비교 이미지 크기상 뚜렷한 추가 압축 손상은 찾지 못했다. 원래 시트의 잘못된 크롭이나 자세까지 해결했다는 뜻은 아니다. 의뢰의 루나는 대화 시트의 올바른 320×384 프레임을 써서 다른 프레임의 귀 조각을 제외한다.

글꼴: assets/fonts/YeoniUI-Subset.woff2, 이름 Yeoni UI, OFL은 assets/fonts/OFL.txt. 출처와 수정 기록은 REUSE.md 참조.

### 재성의 섬 지도 정본 교체
`ui/town-map-*` 네 표시 키는 원작의 동일한 `assets/ui/jaeseong-island.webp`(1536×1024, 240,258바이트)를 공유한다. 원작 CDN 파일을 재인코딩·확대하지 않고 복사했다. 기존 720×600 계절 지도 파일은 현재 로컬·Git에 남아 있으며, 아직 배포 제외한 것으로 계산하지 않는다.

### 기존 화분·조명의 표시 범위 보정
원본 WebP와 생성 기록은 보존했다. src/render/assets.js에서 objects/plant의 [34,0,94,120], objects/lamp의 [14,0,70,128] source rect를 로드 시 한 번 적용하여 옆 물체 조각을 제외한다. 같은 결과를 상점·편집 썸네일과 카페 Canvas에서 쓴다. 새로 그린 에셋이 아니며 러그의 원본 잘림은 해결한 것으로 보고하지 않는다.
신규 개별 가구9종·4종 걷기/방향별 착석·연이 오른쪽·아메리카노·지친 영냥이는 원본 로컬 미도착으로 아직 미등록이다. 기존 전체 ZIP은 사용자 첨부 실패했고 최신 전달 정본은 cafe-furniture-individual.zip, cafe-customers-walking.zip, cafe-customers-seated.zip, cafe-character-menu-extras.zip 네 묶음이다.

### 추가 외관·조리 아트 연결 준비 (원본 미도착)
아래는 레지스트리와 연결 코드만 있다. manifest.ready·생성완료 기록에 추가하지 않았고, 새 파일을 다운로드하거나 생성하지 않았다.

| 키 | 런타임 규격 | 상태 | 연결 |
|---|---|---|---|
| buildings/cafe_original | 256×256 | 완료 | 첫 카페 외벽·지붕 |
| buildings/cafe_blossom | 256×256 | 완료 | 꽃 입구 외벽·지붕 |
| buildings/cafe_salon | 256×256 | 완료 | 연꽃 살롱 외벽·지붕 |
| actors/luna_sis_cook | 512×384 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/cook_bowl | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/cook_pitcher | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |

외관은 `assets/illustrated/buildings/cafe_<theme>.webp`, 배우는 `assets/illustrated/actors/luna_sis_cook.webp`, 소품은 `assets/illustrated/service/cook_<name>.webp`를 예정 경로로 쓴다. 실제 크롭·배율 검수 후 규격은 통합 시 조정 가능하다. 현재는 기존 건물 아이콘과 입구 장식이 그대로 표시된다. 신형 건물이 실제 로드됐을 때만 기존 입구 장식을 중복 합성하지 않는다.
조리 진행0~22%는 prepare(0행),22~82% 음료는 extract(1행)/오븐은 bake(2행),82~100%는 plate(2행)다. 4프레임은 해당 단계의 job.progressMs에서160ms 단위로 결정한다. UI 시간 누적 없이 저장 복원·일시정지에 같은 프레임을 유지하고 reduced motion은0프레임이다. 완료·취소·이동 중에는 전용 시트를 쓰지 않는다.
소켓은 추정하지 않는다. 원본 수신 후 `ASSET_UPDATES.actors.luna_sis_cook.cookSockets`에 `verified:true`와 phase별4개 프레임 배열을 작성한다. 각 프레임의 bowl/pitcher/ingredient/dish는 `{x,y,width,layer:'front'|'back'}`로, x/y는128셀 내 소품 바닥중앙, width도셀단위다. 그 전에는 소품을 그리지 않는다. 재료는 해당 메뉴의 실제 재료 첫 키, 접시는 실제 menuId를 사용한다. 연이·다른 직원 역할은 바꾸지 않았다.

### 외관 원본 도착 및 로컬 적용
외관 ZIP 5,394,584B의 CRC·경로를 검사하고 D:/yeoni-qa/art/cafe-ux/generated-source-v1에 원본 ZIP/PNG 및 패키지별 INTEGRATION을 보존했다. SHA256 c3ae3e7e363c6d30dac1b03f33770d2c99f54596f54c7ad2690d6de870bd3050. 위 외관 3개만 ready 등록했다. 앞 절의 외관 미도착 상태는 이 기록으로 갱신하며 조리 아트는 여전히 대기다.
미리보기는 최대200 CSS px, 게임용 외관은256px다. 고DPR용 고해상도 완성은 아니며 원본1254px는 보존한다. 세 문턱은 같은 정규화 앵커128/240.64로 배치했다. 외관 합계42,860B를 추가하며 농장 바닥을 같은800×800 WebP q60으로 최적화(158,618→137,732B, 기존대비 PSNR33.51dB)했다. 전후 픽셀 직접 비교, 원본해시 검증 백업은 generated-source-v1/preserved-runtime/farm_ground.webp.

| actors/customer_original | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/original_walk_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_original_seated | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/original_seated_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_student | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/student_walk_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_student_seated | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/student_seated_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_office | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/office_walk_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_office_seated | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/office_seated_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_elder | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/elder_walk_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_elder_seated | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| service/elder_seated_clothes_mask | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/chair_down | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/chair_up | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/chair_left | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| objects/chair_right | 128×128 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| ui/botanical_left | 192×224 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| ui/botanical_right | 192×224 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| ui/debt_ledger | 720×328 | 완료 | codex-image(gpt-image-2) 원본 D:/yeoni-qa/art/ui-v1/debt_ledger.png · 빚 상환 창 머리 그림 |
| ui/botanical_divider | 256×68 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| ui/botanical_pot | 128×160 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/yeoni_idle_right | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| icons/americano | assets/illustrated/pantry/americano.webp | 128×128 | 완료 |
| ui/neo_cat_tired | 256×256 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look0 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look1 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look2 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look3 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look4 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look5 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look6 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated@look7 | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |
| actors/customer_seated | 512×512 | 완료 | 사용자 전달 원본 · 비율 유지/프레임 정규화 |

신규 원본 25개는 D:/yeoni-qa/art/cafe-ux/generated-source-v1에 보존한다. normalized-runtime/normalization.json에 셀별 visible bounds를 기록했다. 이전 계절 지도 사본은 현재 재성의 섬 정본 경로로 대체되어 128px 보관용으로 축소했고 이전 원본은 preserved-runtime-new-art에 해시와 함께 보존했다. 신규 손님은 4종×걷기/방향별 착석이며 추가 4종은 옷 마스크만 변색한다.

| objects/grand_table | 256×256 | 완료 | 기존 테이블 아트 비율 유지 재사용 |
| objects/grand_planter | assets/illustrated/objects/grand_planter.webp | 170×224 | 완료 | 개별 생성 |
| objects/long_cabinet | assets/illustrated/objects/long_cabinet.webp | 224×144 | 완료 | 개별 생성 |


최종 알파 검수: 신규 런타임의 떨어진 조각 제거·안전 여백 보정 후103시트/1,204프레임오류0. 원본은 수정하지 않았으며 cleaned-runtime/alpha-cleanup.json 및 seated-margin-cleanup.json, runtime-before-alpha-clean에 가공 기록과 이전 결과를 보존한다. 현재 배포assets 전체14,875,442B,단일1.5MB이하.

### 2026-10-27 사냥 보상 동료 원본 재사용
|키|파일|규격|출처|
|---|---|---|---|
|ui/kfp_player|assets/illustrated/actors/kfp_player.webp|644×112, 가변폭8프레임|사용자 Killer Flower Pig 원본, REUSE 참조|
새 타이틀 가로·세로 원본은 아직 소비 PC에 도착하지 않아 교체하지 않았다.

| ui/kfp_player | 644×112 | 완료 | 사용자 승인 원본 8프레임 · REUSE 참조 |

### 조리 소켓 실측 완료
루나 언니128px 정규화 시트의 준비0/1 재료 소켓(88,58)/(102,56), 폭11. 볼·피처는 원본에 그려져 있어 별도 중복 부착하지 않는다. 완성 단계는 빈손2/3프레임을 번갈아 사용하고 실제 메뉴 아이콘을(89,78)/(85,77),폭19로 붙인다. 음료에 원본 케이크가 보이는 문제를 피했다. 12프레임 실제 렌더 비교는 kfp-full/cooking-sockets.png. 신규 PNG는 필요하지 않다.

### 프리뷰 원본 가변 프레임 검사
KFP player 원본은128px격자로 자르지 않는다. check-sprites.py가 실제 KFP_PLAYER의8개 프레임 경계·중첩·발앵커·빈프레임·전체폭과 검수 원본SHA256을 검사한다. 기존 일반시트의 투명여백/알파조각 검사는 그대로 유지한다.

## 2026-10-27 모션 v2 로컬 통합

공식 연분홍 머리 루나 언니 조리 4×3, 루나·네오 쟁반걷기/내려놓기/닦기 각4×4, 연이 왼쪽계산4×2. 셀128, 발64,122. 등분하지 않고 제공 rect를 사용했다. 연이 왼쪽 시트는 준비됐지만 기존 계산대 재배치는 승인 보류라 현재 방향을 유지한다.

| actors/luna_place_plate | 39216 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/luna_sis_cook | 35952 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/luna_tray_walk | 38812 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/luna_wipe | 41302 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/neo_place_plate | 29140 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/neo_tray_walk | 33446 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/neo_wipe | 38470 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |
| actors/yeoni_idle_left | 24286 bytes | 원본 D:/yeoni-qa/art/cafe-ux/motion-v2 |

기존20시트는 해상도 유지·q84·알파17단계로 최적화. 원본 백업/hash는 motion-v2/before-runtime-integration, 비교자료는 budget-trial. PSNR 및 실제 배경 합성 비교 후 채택했으며 걷기 반대발 교대와 뒤쪽 닦기 자세에는 원화 한계가 남는다. 고객 전환4종도 별도 행 등록 후 게임에 연결했다.

| actors/luna_place_plate | 512×512 | 완료 | 모션 v2 정규화 |

| actors/luna_tray_walk | 512×512 | 완료 | 모션 v2 정규화 |

| actors/luna_wipe | 512×512 | 완료 | 모션 v2 정규화 |

| actors/neo_place_plate | 512×512 | 완료 | 모션 v2 정규화 |

| actors/neo_tray_walk | 512×512 | 완료 | 모션 v2 정규화 |

| actors/neo_wipe | 512×512 | 완료 | 모션 v2 정규화 |

| actors/yeoni_idle_left | 512×256 | 완료 | 모션 v2 정규화 |

## 고객 전환 모션 v2

| service/original_transition_clothes_mask | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look0 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look4 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| service/student_transition_clothes_mask | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look1 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look5 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| service/office_transition_clothes_mask | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look2 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look6 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| service/elder_transition_clothes_mask | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look3 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer_transition@look7 | 512×640 | 완료 | 정확 rect·공통 스케일·발64,122 |
| actors/customer@look8 | 512×512 | 완료 | 10-29 남자 손님 · 할아버지 시트 참조 생성·발 정규화 |
| actors/customer_seated@look8 | 512×512 | 완료 | 10-29 남자 손님 · 할아버지 시트 참조 생성·발 정규화 |
| actors/customer_transition@look8 | 512×640 | 완료 | 10-29 남자 손님 · 할아버지 시트 참조 생성·발 정규화 |
| actors/customer@look9 | 512×512 | 완료 | 10-29 남자 손님 · 할아버지 시트 참조 생성·발 정규화 |
| actors/customer_seated@look9 | 512×512 | 완료 | 10-29 남자 손님 · 할아버지 시트 참조 생성·발 정규화 |
| actors/customer_transition@look9 | 512×640 | 완료 | 10-29 남자 손님 · 할아버지 시트 참조 생성·발 정규화 |

앉기 4방향×4프레임, 일어서기는 역순, 오른쪽 결제4프레임(현재 왼쪽 결제는 좌우 반전). 옷 마스크는 기존4유형의 색 기준을 재사용한다. 기존 정지 착석과 연결되는 몸 크기/골반 접점은 실제 화면에서 별도로 검수한다. 전환 시트 끝자세의 골반은 셀 y105 부근이므로 기존 정지 시트의 y93과 같은 좌석에 맞추도록 렌더 발 위치를 보간한다.

## 모션 v2 게시 전 여백 보정
원본 크롭에서 12시트를 다시 정규화했다. 인물별 공통 스케일/발64,122를 유지하고 실제 알파 끝은121로 두어6px 이상 여백을 확보했다. 루나 홀3시트는 모두0.282051배, 네오는0.36배이며 프레임마다 몸을 확대하지 않는다. 조리 마지막 프레임의 몸에서 분리된12px 원본 잔점만 제거했다. 기존 런타임 및 정본 PNG는 D:/yeoni-qa/art/cafe-ux/motion-v2/margin-refinement에 보존한다. 손·쟁반·조리 음식 소켓도 같은 변환을 적용했다. 배포 assets 전체14,865,494B, 등록484개. 원화의 약한 뒤쪽 닦기 숙임/일부 반대발 교대는 그림을 왜곡해 만들지 않고 한계로 남긴다.


2026-10-28: 타이틀 세로·가로 및 재성 지도는 D:/yeoni-qa/art/cafe-ux/ui-handoff/yeoni-ui-codex-handoff/references 의 제공 원화에서 비율을 유지해 WebP로 변환했다. 가로 타이틀은 CSS 전용이며 지도 좌표는 원본의 정규화 좌표를 쓴다.


### 2026-10-28 새 재성의 섬 원화
사용자 승인한 신규 원화는 외부 참조 이미지 없이 생성했으며 원본은 D:/yeoni-qa/art/cafe-ux/new-island-20261028/original-worldmap.png에 보존한다. assets/ui/jaeseong-island.webp는 1152×768 경량 파생본이다. 10-29 사용자 요청으로 데스크톱(가로 1024px 이상 + 마우스·트랙패드, `(min-width: 1024px) and (hover: hover) and (pointer: fine)`)은 같은 원본을 그대로 옮긴 assets/ui/jaeseong-island-hd.webp(1536×1024, 품질 88, 506,510바이트, 표시 키 `ui/town-map-hd`)를 받는다. 모바일·태블릿 터치는 경량본만 받고, 데스크톱도 고해상도를 다 받기 전에는 경량본으로 보인다. 원본이 1536×1024라 그 이상은 다시 그려야 한다. 새 원화의 위치·길은 src/ui/world-navigation-data.js를 따른다.

데스크톱 타이틀 assets/illustrated/backgrounds/title-landscape-hd.webp(1536×1024)는 title-landscape.webp와 같은 구도를 고해상도로 다시 그린 CSS 전용 파생본이다. 1024px 이상 화면에서만 받고, 원본 PNG는 D:/CodeDestiny-Build/yeoni-hd/title-landscape-hd.png에 둔다.

카드 뒤집기 뒷면 assets/ui/island-card-back.webp는 Code Destiny의 달빛 타로 뒷면을 480×720 WebP로 축소한 CSS 전용 파생본이다. 출처는 docs/REUSE.md를 따른다.

| actors/yeoni_cook | yeoni_cook | 512×384 | 완료 |
| actors/yeoni_cook_drink | 연이 음료 만들기 | 512×384 | 완료 |
| actors/yeoni_cook_bake | 연이 빵·쿠키 굽기 | 512×384 | 완료 |
| actors/luna_sis_close | 루나 언니 마감 설거지 | 512×384 | 완료 |
| actors/luna_close | 루나 마감 비질·찻잔 닦기 | 512×384 | 완료 |
| actors/neo_stage | 네오 카페 무대 공연(노래·춤·인사) | 512×384 | 완료 |
| actors/solv_stage | 솔브 카페 무대 공연(노래·춤·인사) | 512×384 | 완료 |
| actors/bambi_stage | assets/illustrated/actors/bambi_stage_v2.webp | 512×384 | 완료 |
| effects/stage_fx | 무대 꽃잎 지폐·금화·벚꽃잎 | 512×384 | 완료 |
| actors/lune_stage | 루네 카페 무대 공연(노래·춤·인사) | 512×384 | 완료 |
| actors/raven_stage | 레이븐 카페 무대 공연(노래·춤·인사) | 512×384 | 완료 |
| actors/yeoni_cheer | 연이 무대 응원(박수·응원봉·금화 받기) | 512×384 | 완료 |
| actors/neo_close | 네오 마감 걸레질·컵 세척 | 512×384 | 완료 |
| icons/yeoni_moon_latte | assets/illustrated/pantry/yeoni_moon_latte.webp | 128×128 | 완료 |
| icons/yeoni_rose_mille | assets/illustrated/pantry/yeoni_rose_mille.webp | 128×128 | 완료 |
| icons/yeoni_garden_quiche | assets/illustrated/pantry/yeoni_garden_quiche.webp | 128×128 | 완료 |
| objects/counter_right | 입구 왼쪽 측면 계산대 · 손님 오른쪽 | 192×256 | 완료 |

2026-10-28: 장식 가구 22종은 asset-updates의 contentRect로 투명 여백을 제외하고, FURNITURE.renderSize로 입면 크기를 지정한다. 충돌 칸·구매 가격·기존 가구 위치는 보존한다.

### 장식 가구 개별 재생성
22종을 한 이미지당 한 가구로 새로 생성했다. 기존 시트 분할 이미지를 교체하고 원본 비율, 전체 윤곽, 투명 여백을 유지했다. 큰 가구는 바닥 점유 영역과 별개인 renderSize로 표시한다.

| objects/record_player | assets/illustrated/objects/record_player.webp | 224×193 | 완료 | 독립 생성 LP 플레이어 |

| actors/neo_cat_cafe | assets/illustrated/actors/neo_cat_cafe.webp | 512×512 | 완료 | 카페 전용 네발 걷기 4방향 4프레임 |

2026-10-28 호스트 업데이트: 타이틀 세로/가로 그림은 구도를 유지해 600×900 / 900×600 WebP로 정규화했다. 기존 원본은 작업 산출물에 보존했다. 최종 레지스트리에서 교체된 chair/basic_table/basic_chair 원본은 로컬 보존하고 배포에서 제외한다.

| ui/game_room | 연이와 네오의 게임방 | 640×360 | 완료 | 공식 네오 프로필을 반영한 함께 게임하는 장면 |

| ui/game_flying | 날아라 꽃돼지 게임 카드 | 480×270 | 완료 | 연이 양쪽 앞발과 영냥이 하늘 오토바이 공동 비행 |
| ui/game_killer | 꽃돼지 청토끼 슬레이어 게임 카드 | 480×270 | 완료 | 공식 프로필 기반 |

게임방 일러스트 3장 추가에 따라 전체 배포 에셋 예산은 15.2MB로 조정한다. 2026-10-28 사용자 결정으로 런타임·assets/ 전체 예산을 20MB로 올렸다(파일당 1.5MB는 그대로). 기존 원본 품질은 보존하며 카드 그림은 게임방 진입 시 로드한다.

## 2026-10-29 큰 화면 2배 배우 시트

- `<시트>_hd.webp`: 256px 셀(출고 시트의 2배). `tools/actor-hd.py <원본목록.json> [id...]`로 생성 원본에서 다시 뽑고, 2배를 1배로 줄였을 때 출고 셀과 맞는 셀만 쓴다(맞지 않는 셀은 출고 셀을 늘려 배치 유지). 원본 경로 목록은 개인 경로라 커밋하지 않는다.
- `manifest.json`의 `hd`: 2배 시트가 있는 출고 경로 목록. 런타임은 배우가 화면 픽셀로 128px 셀의 1.1배보다 크게 그려질 때만 받아 같은 자리·크기로 바꿔 그린다(휴대폰은 받지 않음).
- 대상: 2026-10-29 사용자 결정으로 모든 배우·적 시트(연이·루나 언니·루나·네오 전 상태, 조연 의상, 손님 후드·정장·노인 전 상태와 모든 손님의 앉기·전환, 무대·사냥터 적). 95장, 장당 약 150~400KB(품질 82)로 assets/ 약 40.0MB, assets/ 전체 예산은 45MB로 올렸다(런타임 등록 에셋 20MB·파일당 1.5MB는 그대로). 휴대폰은 _hd 를 받지 않아 전송량이 그대로다.
- 제외: 걷는 손님(기본·학생·직장인)과 흑월 조각은 셀 대부분이 원본과 맞지 않아(수작업·합성 셀) 2배를 만들지 않았다.
2026-10-29 게임방 비행 카드: 연이와 영냥이가 함께 나는 원화로 교체. 연이의 양쪽 앞발과 날개를 분리해 보이게 그렸다. 원본 PNG는 로컬 scratch/art-originals/game-flying-duo.png에 보존하며 배포에는 480×270 WebP만 포함한다. 카드 링크와 게임 판정은 유지한다.

## 2026-10-29 호스트·결말 전용 원화

| backgrounds/host_opening | assets/illustrated/backgrounds/host_opening.webp | 960×640 | 완료 |
| backgrounds/ending_grand | assets/illustrated/backgrounds/ending_grand.webp | 960×640 | 완료 |
| backgrounds/ending_clear | assets/illustrated/backgrounds/ending_clear.webp | 960×640 | 완료 |
| backgrounds/ending_close | assets/illustrated/backgrounds/ending_close.webp | 960×640 | 완료 |
| backgrounds/ending_extend | assets/illustrated/backgrounds/ending_extend.webp | 960×640 | 완료 |
| backgrounds/ending_bad | assets/illustrated/backgrounds/ending_bad.webp | 960×640 | 완료 |

꽃돼지 대화 시트는 두 번째 셀의 눈썹 33×30 영역만 수정했다. 외부 가시 픽셀 변경 0, 크기·알파·다른 프레임 유지.


### 2026-10-30 연이 3배 시트와 호스트 안내
- 연이 기본·꽃돼지·정면/좌우 대기·농장·음료/굽기·응원 9종에 셀 384px의 3배 시트를 추가했다. 기존 프레임 위치와 맞는 원화에서 다시 추출했으며 화면 픽셀 크기가 2배를 넘을 때만 요청하고 기존 2배 시트로 먼저 표시한다. 농장 2칸, 음료 2칸, 굽기 2칸은 일치하는 원화를 찾지 못해 기존 셀을 확대했다.
- 호스트 튜토리얼 그림은 네오와 데스티노바 다섯 멤버의 기존 초상을 참조해 생성한 새 원화에서 제작했다. 기존 키와 크기는 유지한다.

운세 수첩: `assets/illustrated/guides/fortune-yeoni-v2.webp`는 첨부된 연이 찻집 이미지를 인물·분위기 참고로 이미지 생성 도구에서 새로 제작했다. `assets/illustrated/tarot/00.webp`~`21.webp`는 Code Destiny 운명의 찻집 `DestinyCafe/caretaro` 대아르카나 원본을 모바일용으로 축소한 그림이며 번호 순서는 찻집 카드 매핑을 따른다.

## 2026-10-30 루나 언니 인연 메뉴

| 키 | 이름 | 크기 | 상태 |
| --- | --- | --- | --- |
| icons/luna_crescent_latte | assets/illustrated/pantry/luna_crescent_latte.webp | 128×128 | 완료 |
| icons/luna_berry_mille | assets/illustrated/pantry/luna_berry_mille.webp | 128×128 | 완료 |
| icons/luna_pumpkin_quiche | assets/illustrated/pantry/luna_pumpkin_quiche.webp | 128×128 | 완료 |

- 2026-10-30: 섬 산책·퀘스트·음악 안내에 장면별 생성 이미지 `guides/world`, `guides/quests`, `guides/music` (720×464 WebP)을 추가했다. 모카 배달과 상점 안내에는 기존 모카 그림을 유지한다.

| 에셋 키 | 경로 | 크기 | 상태 |
|---|---|---|---|
| guides/world | assets/illustrated/guides/world-v2.webp | 720×464 | 완료 |
| guides/quests | assets/illustrated/guides/quests-v2.webp | 720×464 | 완료 |
| guides/music | assets/illustrated/guides/music-v2.webp | 720×464 | 완료 |

| 에셋 키 | 경로 | 크기 | 상태 |
|---|---|---|---|
| guides/tutorial_restock | assets/illustrated/guides/tutorial-restock.webp | 480×310 | 완료 |
| guides/tutorial_delivery | assets/illustrated/guides/tutorial-delivery.webp | 480×310 | 완료 |
| guides/tutorial_personal | assets/illustrated/guides/tutorial-personal.webp | 480×310 | 완료 |
| guides/tutorial_batch | assets/illustrated/guides/tutorial-batch.webp | 480×310 | 완료 |
| guides/tutorial_signatures | assets/illustrated/guides/tutorial-signatures.webp | 480×310 | 완료 |
| guides/tutorial_firstday | assets/illustrated/guides/tutorial-firstday.webp | 480×310 | 완료 |
| guides/tutorial_branches | assets/illustrated/guides/tutorial-branches.webp | 480×310 | 완료 |
| guides/tutorial_growth | assets/illustrated/guides/tutorial-growth.webp | 480×310 | 완료 |
| guides/tutorial_staffing | assets/illustrated/guides/tutorial-staffing.webp | 480×310 | 완료 |
| guides/tutorial_opening | assets/illustrated/guides/tutorial-opening.webp | 480×310 | 완료 |
| guides/tutorial_recipe | assets/illustrated/guides/tutorial-recipe.webp | 480×310 | 완료 |
| guides/tutorial_exchange | assets/illustrated/guides/tutorial-exchange.webp | 480×310 | 완료 |
| guides/tutorial_kfp | assets/illustrated/guides/tutorial-kfp.webp | 480×310 | 완료 |
| guides/tutorial_finance | assets/illustrated/guides/tutorial-finance.webp | 480×310 | 완료 |
| guides/tutorial_trail | assets/illustrated/guides/tutorial-trail.webp | 480×310 | 완료 |
| guides/tutorial_cook | assets/illustrated/guides/tutorial-cook.webp | 480×310 | 완료 |
| guides/tutorial_shop | assets/illustrated/guides/tutorial-shop.webp | 480×310 | 완료 |
| guides/tutorial_expand | assets/illustrated/guides/tutorial-expand.webp | 480×310 | 완료 |
| guides/tutorial_serve | assets/illustrated/guides/tutorial-serve.webp | 480×310 | 완료 |
| guides/tutorial_shelter | assets/illustrated/guides/tutorial-shelter.webp | 480×310 | 완료 |
| guides/tutorial_host | assets/illustrated/guides/tutorial-host.webp | 480×310 | 완료 |
| guides/tutorial_catcafe | assets/illustrated/guides/tutorial-catcafe.webp | 480×310 | 완료 |
| guides/tutorial_hunt | assets/illustrated/guides/tutorial-hunt.webp | 480×310 | 완료 |
| guides/tutorial_huntmusic | assets/illustrated/guides/tutorial-huntmusic.webp | 480×310 | 완료 |
| guides/tutorial_farm | assets/illustrated/guides/tutorial-farm.webp | 480×310 | 완료 |
| guides/tutorial_worldcast | assets/illustrated/guides/tutorial-worldcast.webp | 480×310 | 완료 |
| guides/tutorial_armory | assets/illustrated/guides/tutorial-armory.webp | 480×310 | 완료 |
| guides/tutorial_decorate | assets/illustrated/guides/tutorial-decorate.webp | 480×310 | 완료 |
| guides/tutorial_outfits | assets/illustrated/guides/tutorial-outfits.webp | 480×310 | 완료 |
| guides/tutorial_bonds | assets/illustrated/guides/tutorial-bonds.webp | 480×310 | 완료 |
| guides/tutorial_fortune | assets/illustrated/guides/tutorial-fortune.webp | 480×310 | 완료 |
# 모바일 이미지 경량본

작은 터치 화면은 `assets/mobile-manifest.json`에 등록된 경량본을 사용하고, 데스크톱은 기존 원본과 HD 시트를 사용한다. 등록되지 않은 그림은 기존 파일을 공유한다. 원본과 PNG 보존본은 변경하지 않는다.

`tools/generate-mobile-assets.py`는 추적 중인 기본 WebP를 검사해 전송량이 15% 이상 줄고 알파와 화질 기준을 통과한 후보만 등록한다. 캐릭터·대화·의상 시트는 프레임을 개별 축소하고 렌더러가 실제 시트 크기로 좌표를 보정한다. 모바일에서 캐릭터를 크게 확대하면 원본을 추가로 불러온다. 경량본 로딩이 실패하면 원본을 사용한다.

검증은 `python tools/check-mobile-assets.py`를 사용한다. 작은 이미지나 기준을 통과하지 못한 이미지를 무리하게 재인코딩하지 않으며, 외부 음악 표지 등 이 저장소 밖의 이미지는 변환 대상이 아니다.

### 네오의 꿀벌 벨벳 재킷 (2026-11-13)

| 키 | 그림 | 크기 | 상태 | 용도 |
|---|---|---|---|---|
| actors/neo@honey_velvet | 네오 · 꿀벌 벨벳 재킷 | 512×512 | 완료 | 앞·좌·우·뒤 4방향, 4프레임 걷기, 발 64·122 |
| wardrobe/neo@honey_velvet | 네오 · 꿀벌 벨벳 재킷 | 1024×256 | 완료 | 원본에서 방향별 전신을 256px로 추출 |
| portraits/neo@honey_velvet | 네오 · 꿀벌 벨벳 재킷 | 384×576 | 완료 | 드레스룸 전신 초상 |

### 2026-10-31 꽃돼지 농장 스프라이트 재제작

사용자 요청으로 actors/yeoni_pig와 actors/yeoni_farm을 둥근 아기 비율로 다시 그렸다. 분홍 연꽃·보라색 목 리본은 유지하고 대기/네 방향 걷기 및 심기·물주기·돌보기·수확 동작을 교체했다. 기본 512×512(셀128), HD 1024×1024(셀256), 확대 2048×2048(셀512) WebP를 같은 두 원화에서 내보내며 발 기준64,122와 동작 매핑은 그대로 유지한다. 내장 image_gen 원본 PNG와 교체 전 파일은 D:/Development/Assets/yeoni-farm-pig-20261031에 보존한다. 균등 사각 절단 대신 실제 알파 실루엣을 분리하고 두 시트에 공통 배율을 적용했다. 가격·성장·수확량·행동력·저장 로직은 수정하지 않았다.

## 야외 공연장 (2026-11-14)
새 래스터 에셋 없이 기존 `actors/{neo,solv,bambi,lune,raven}_stage`(sing/dance/greet)와 `buildings/cafe_original`을 재사용한다. 야외 데크·조명·객석은 Canvas 도형이며 실내 가구가 공연자를 가리지 않도록 독립 화면에 그린다. 테라스 첫 안내는 기존 `backgrounds/host_opening`을 사용한다.


## 2026-11-14 농장 정면·영냥이 일손
| 키 | 경로 | 크기 | 상태 |
|---|---|---|---|
| actors/yeoni_farm_v2 | assets/illustrated/actors/yeoni_farm_v2.webp | 512×512 | 완료 |
| actors/yeoni_farm_front | assets/illustrated/actors/yeoni_farm_front.webp | 512×256 | 완료 |
| actors/neo_cat_farm | assets/illustrated/actors/neo_cat_farm.webp | 512×512 | 완료 |
| ui/farm_delegate | assets/illustrated/ui/farm_delegate.webp | 480×320 | 완료 |
| ui/dest1nova_human | assets/illustrated/ui/dest1nova_human_v2.webp | 960×960 | 완료 |
| actors/bambi_carry_formal | 밤비 기본복 양손 서빙 | 512×512 | 완료 |
| actors/bambi_carry_moon | 밤비 연미복 양손 서빙 | 512×512 | 완료 |
| actors/bambi_carry_garden | 밤비 정원복 양손 서빙 | 512×512 | 완료 |
| actors/bambi_carry_swim | 밤비 수영복 양손 서빙 | 512×512 | 완료 |

내장 image_gen으로 생성. 농장에서 기존 yeoni_pig 방향 시트 사용을 제거하고 정면 대기·이동 8프레임과 작업 16프레임으로 교체했다. 영냥이 작업은 심기/물주기/돌봄/수확 각 4프레임이다. 전체 생성 PNG는 docs/art-source/farm-20261114에 보존하고 런타임은 WebP만 읽는다. 알파 실루엣 범위를 측정하여 공통 비율로 축소하고 발 기준64,122에 패킹했다. 다른 화면이 쓰는 yeoni_pig 원본은 삭제하지 않았다.

### 2026-11-22 농장 파종 알파 검수

`yeoni_farm_v2.webp`의 행 0, 열 3은 연이가 파종을 마치고 흙을 누르는 자세다. 원화 `docs/art-source/farm-20261114/yeoni_farm_v2.png`와 런타임 프레임을 대조했다. 흙더미 양옆의 갈색 흙 알갱이 두 개는 원화의 동작 표현이다. 스프라이트 검사기는 검수한 프레임의 알파 해시와 두 조각의 위치·면적이 모두 일치할 때 이를 허용한다. 원화와 배포 시트는 보존했다.

## 2026-12-13 · 전술 RPG 전용

| 키 | 경로 | 크기 | 상태 |
| --- | --- | --- | --- |
| ui/command-jewels | assets/ui/command-jewels.webp | 224×224 | 완료 |

전장 진입 뒤에만 사용. 사냥터 시트로 만드는 전투 프레임은 src/rpg/motion.js 참고.

## 원정 지도와 전술 배우

src/rpg/atlas.js가 지형과 길을 계산하고 world.js가 기존 원화로 지점과 동료를 표시한다. 전장 지물과 영역, 회복진은 paint.js가 격자 데이터에서 그린다. 원본 이미지를 덮어쓰지 않는다.

src/rpg/motion.js가 128px 셀, 가로 8칸 세로 20칸의 전투 시트를 만든다. 공격·피격·소멸·이동·대기마다 앞·왼쪽·오른쪽·뒤 순이다. 네 동료는 기존 방향 원화, 윤달은 yun@yun_garden을 쓴다. 적 6종의 원본은 사냥터 4×3이다. 옆과 뒤는 기존 프레임과 반전·실루엣·효과를 조합한 임시 방향 표현이다. 완전한 수작업 다방향 원화는 후속 과제다. 검수본은 docs/rpg/sheets 아래 10개 WebP로 보존하고 게임에서는 추가 다운로드하지 않는다.

## 개발 원정 전용 연속 자세
| 키 | 크기 | 상태 |
|---|---|---|
| expedition/window | 828×462 | 완료 |
| expedition/duel | 828×462 | 완료 |
| expedition/victory | 828×462 | 완료 |
| expedition/campfire | 828×462 | 완료 |
| expedition/salon | 1248×702 | 완료 |
| expedition/yeoni | 640×800 | 완료 |
| expedition/neo | 640×800 | 완료 |
| expedition/luna | 640×800 | 완료 |
| expedition/yun | 640×800 | 완료 |

8열 10행, 셀 80px. manifest.expedition을 사용하는 개발 전투 진입 시에만 불러온다.

## 04 편지 초상
| 키 | 크기 | 상태 |
|---|---|---|
| expedition/yeoni_letter | 1920×576 | 완료 |

사용자가 지정한 연이 프로필1.png를 참조해 내장 이미지 도구로 새로 그린 투명 원화. tools/qa/pack-yeoni.mjs가 480×576 네 칸으로 패킹한다. 개발 타이틀과 편지, 출전 준비에서 사용한다. 일반 카페와 방향별 전투 원화는 유지한다.

## 04 카페의 창과 금선

2026-12-14 통합 방문 전용 salon은 1248×702 WebP 207,590바이트다. 상단 176행을 창과 벽으로 사용한다. 가구와 캐릭터는 이 그림에 굽지 않고 실제 좌표에서 그린다. manifest.expeditionUi의 assets/ui/porcelain.svg는 직접 그린 44×44 금테다. 16단위씩 모서리를 분리해 폭이 바뀌어도 꽃잎이 찌그러지지 않는다. 일반 카페에서는 불러오지 않는다. [음향 출처](rpg/SOUNDTRACK.md)도 참고한다.

## 2026-12-15 · art/operations
기존 assets 목록과 별도 경로다. garden.png는 꽃등 마을, regions.png는 지역 소개, riverside.png와 moonrise.png는 각각 네 곳의 지면이다. neo.png는 티타임 세 표정, neo-walk.png는 네 방향 × 네 자세다. 사용자가 지정한 D:/CodeDestiny-Build의 neo_human_shirt 및 neo_human_profile1 설정화를 참고해 새로 그렸다. 의상 수동 선택 및 그릇을 든 작업은 기존 전용 원화를 사용한다.
cast 아래 25종 × 앞·좌·우·뒤 네 방향 WebP를 tools/qa/pack-operations.mjs로 만든다. 한 장은 8열 8행, 256px 셀(세 수문장은 384px)이다. 행 우선으로 대기 6, 보행 8, 공격 10, 피격 5, 방어와 회피 6, 쓰러짐 10, 특수기 12칸을 채운다. src/rpg/reels.js가 필요한 방향만 요청한다. 정원 경비에서도 runner-0의 보행 칸을 쓴다. 원본 패키지와 검수 증거는 별개다. [실제 화면](rpg/operations15.md)

## 2026-12-15 전장 원화

별도 로컬 묶음 art/lantern은 src/render/lantern-art.js가 요청 시 읽는다. neo·yeoni·luna·hanbi는 5×5, cast와 shades는 4×4, tiles는 4×4, horde는 5×5 PNG다. 사용자가 지정한 D:/CodeDestiny-Build/서한비 캐릭터.png를 hanbi의 기준으로 삼았다. 좀비는 assets/illustrated/tactics의 rabbit1·2·3, boss-01 원본과 보충 컷을 섞는다. 새 의상으로 만든 청토끼 시안은 폐기했다. 일반 청토끼는 기존 blue_rabbit_hd를 쓴다. 배포용 assets/의 합계에 이 로컬 원화와 음원은 포함되지 않는다.

## 2026-12-15 · 동료별 행동 시트
art/lantern의 hostess는 5×5, 그 외 neoAlly·lunaAlly·yeoniAlly·hanbiAlly·yun·museong·moka·sis·solv·lune·bambi·raven은 각 6×6 투명 PNG다. 캐릭터 초상과 서한비 캐릭터.png의 흑호 모습을 참조했다. 원화 좌표는 src/render/ensemble.js의 행 경계와 발 기준으로 읽는다. 카운터에서 의상·장신구와 조리·운반 등 전용 동작은 기존 렌더러가 맡는다. 등장한 동료별로 시트를 불러오며 테스트용 전체 시트 로드는 tools/qa/ensemble-poses.mjs에서만 쓴다. 실제 프롬프트는 art-prompts.json에 있다.

## 2026-12-15 원정 보행과 적 동작
art/stride에는 동료 12명의 정면·후면 6단계 보행 4장과 적 디자인 16장의 투명 PNG가 있다. 각 그림은 6행 6열이다. 적은 위에서부터 정면·후면·측면 이동, 공격, 피격과 퇴장, 표정과 방어 순서다. 좌우는 반전한다. 일반 청토끼, 상인 청토끼, 사냥 귀환 뒤 좀비 4계열을 분리했다. 방어전 직군과 사냥 보스 일부는 같은 계열 그림을 공유한다. 제작 입력은 docs/art-prompts.json의 stride/ 항목이다.
tools/qa/stride-sheets.mjs --write가 원본을 바꾸지 않고 알파 경계와 중심·발선만 src/render/stride-frames.js에 쓴다. 변경 시 옵션 없이 재실행 후 stride-play로 실제 렌더러의 방향별 소스와 영상을 점검한다. 캐릭터의 가로 보행과 기술은 art/lantern을 유지한다.

같은 경로의 concert.png는 D:/CodeDestiny-Build/네오 인간형 프로필 와이셔츠.png와 기존 neo_stage, yeoni_cheer를 참조한 별도 36칸이다. 첫 세 행은 네오의 노래·춤·인사, 다음 세 행은 연이의 박수·응원·인사다. 채보의 8분음표를 기준으로 기본 동작과 후렴을 바꾸고 마지막 1.35초에 인사한다. 동작 줄이기에서는 첫 자세만 표시한다.

## 배달길 직군별 동작 · 2026-12-15

기존 프로젝트의 적 원화를 참조해 내장 이미지 도구로 만든 투명 시트 23장이다. 파일마다 6열 6행으로 앞·뒤·옆 이동, 공격, 피격과 퇴장, 대기와 준비를 담았다. 생성 요청은 docs/art-prompts.json에 기록했다. art/stride/mob_raid_* 5장은 전술 원정의 날쌘발·방패병·짐꾼·신호수·매복병, mob_s_* 5장과 mob_z_* 4장은 귀환 전후의 방어 직군이다. mob_rabbit_scout, mob_rabbit_brute와 사냥 보스 7장도 별개 동작으로 연결했다. 서한비와 검은 손 보스의 기존 전용 시트는 유지한다.

원본 PNG에서 tools/qa/stride-sheets.mjs --write로 프레임 좌표를 계산한다. 첫 매복병 생성본의 흰 배경을 내장 편집으로 제거한 후 전체를 다시 검사했다. 전투 중에는 이미지 픽셀을 읽지 않는다. 일반 영업에서 적을 미리 내려받지 않고, 적 시트만 최근 18장까지 보관하며 아직 받는 중인 이미지는 제외한다. tools/qa/role-sampler.mjs와 stride-play.mjs가 게임의 실제 그리기 경로를 사용한다.

## 2026-12-15 카페와 달빛 정원

art/salon의 원본 PNG 세 장을 게임에서 직접 사용한다. 배포용 assets/ 검사와 별도로 세 파일을 함께 보존한다. 도구는 내장 image_gen이며 입력 그림과 프롬프트는 docs/art-prompts.json의 salon 항목에 기록했다.

- welcome.png (1672×941)에서 연이의 얼굴과 찻잔이 있는 오른쪽을 살려 타이틀과 영업 패널에 쓴다.
- sunroom.png (1448×1086)의 윗벽 196px과 바닥을 따로 그려 주방 경계를 맞춘다. 기본 매장의 넓은 화면과 조리 장면에 사용한다. 기존 원정의 벽은 176px이다.
- garden.png (1322×1190)는 방어 의뢰 머리와 달빛 정원의 배경이다. 전장은 이미지가 준비되면 정적 배경을 다시 그린다.

## 2026-12-15 · 카페에서 이어지는 네 활동

내장 이미지 생성으로 만든 원본 PNG 여섯 장을 art/salon에 두었다. 참조 이미지 없이 생성했고 실제 프롬프트는 docs/art-prompts.json의 salon 항목에 있다. 인물, 판정선, 통행 정보, 글자는 렌더러가 그린다.

| 파일 | 사용하는 곳 |
| --- | --- |
| grove.png · bramble.png | 달빛 사냥터 초반 정원과 55단계 이후 폐허·흑월. 시작점 중심에서 가장자리를 반전해 연결한다. 35~54단계는 기존 청토끼 구역이다. |
| kitchenGarden.png | 카페 텃밭과 원정 농장의 재배 구역 배경 |
| recital.png | 달빛 무대의 야외 공연장과 악곡 화면 |
| avenue.png | 꽃등 마을 첫 전장의 꽃길과 양옆 정원 |
| observatory.png | 흑월 권역의 천문대 |

사냥터와 전장은 원화를 읽는 동안 기존 지형을 그린다. 캐릭터 충돌과 이동, 성숙도, 연주 판정은 배경 이미지와 독립적이다.

## 2026-12-16 달빛 사냥터
src/render/hunt-classic.js는 기존 actors/neo_cat, neo_cat_attack, neo_cat_cast의 4방향 시트와 enemies의 기본·HD 시트를 읽는다. 셀은 원본 기준 128×128과 192×160이다. 모바일은 기본 해상도를 사용한다. 장식은 캔버스에서 그리며 새 외부 원화와 추가 키는 없다. [표본](rpg/moon16/poses.png)

## 달빛 사냥터 방향별 동작 (2026-12-16)

내장 image_gen으로 제작한 PNG 41장은 art/moon-original에, 참조 파일과 프롬프트는 [art-prompts.json](art-prompts.json)의 moon/ 항목에 보존한다. 기존 HD 시트와 art/stride의 해당 종 시트(폭 400px 참조본), 검은 호랑이 원화와 art/lantern/hanbi.png를 참고했다. 서한비 외부 참조 원본은 배포하지 않는다.

| 대상 | 기본 셀 | 모바일 셀 | 방향당 컷 | 열 |
| --- | --- | --- | --- | --- |
| 영냥이 | 240 | 144 | 30 | 12 |
| 청토끼·정찰병·변이 청토끼 | 144 | 96 | 16 | 8 |
| 변이 청토끼 대장·거대한 검은 손 | 192 | 128 | 16 | 8 |
| 그림자 박쥐 | 144 | 96 | 15 | 12 |
| 나머지 일반·정예 | 144 | 96 | 12 | 12 |
| 나머지 보스 | 192 | 128 | 12 | 12 |

방향 순서는 앞·왼쪽·오른쪽·뒤다. 이동·공격·피격·대기·쓰러짐과 영냥이 시전을 src/render/moon-layout.js에서 찾는다. 쓰러짐은 피격 2컷에 이어 전용 3컷을 재생한다. 영냥이는 이동·공격·대기·시전 각 6컷, 적은 종별 이동 3~6컷과 공격 2~6컷을 사용한다. 짧은 이동과 공격은 대기 자세도 함께 사용한다. 두 규격의 art/moon-motion 시트는 기존 키로 지연 로드한다. 실패하면 hunt-classic.js가 기본 일러스트를 읽는다.

제작 환경에서 sharp를 NODE_PATH로 연결하고 node tools/pack-moon.mjs [키 ...]로 패킹한다. 실루엣 연결 성분과 주변 장식을 분리해 발 기준점 50%·83%에 맞춘다. 왼쪽 원화는 left_0~7, 추가 연속 동작은 extra_*, 보스 손 뒷모습은 hand_reverse다. 도형 생성 진입점은 이 패커로 교체했다. node tools/moon-art/check.mjs로 크기·경계·공백·동작 내 중복을 확인한다. [최종 표본](rpg/illustration16/poses.png)

## 홀 두 손 서빙

정면·옆면 정지와 보행. 오른쪽은 좌우 반전, 뒷모습은 기본 시트. `tools/hall-service.cjs`로 HD와 기본 크기를 함께 내보낸다.

| 키 | 크기 | 상태 | 용도 |
|---|---|---|---|
| actors/solv_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/lune_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/raven_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/yun_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/museong_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/seohanbi_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/moka_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/cheongtokki_service | 512×128 | 완료 | 쟁반 운반·전달 |
| actors/neo_cat_cafe_service | 512×128 | 완료 | 쟁반 운반·전달 |

### 원정 지도와 입구 · 2026-12-18

개발 원정 화면에서 직접 읽는 배경이다. 원본 PNG와 품질 91 WebP는 `art/routes/`에 있고 [생성 기록](art-prompts.json)은 `routes/`로 찾을 수 있다. 카페 기본 로딩 목록과 별개로 해당 장면에서 불러온다.

| 배경 | 크기 | 표시 |
| --- | --- | --- |
| routes/entrance | 1679×937 | 완료 |
| routes/region0 | 1536×1024 | 완료 |
| routes/region1 | 1536×1024 | 완료 |
| routes/region2 | 1536×1024 | 완료 |
| routes/region3 | 1536×1024 | 완료 |
