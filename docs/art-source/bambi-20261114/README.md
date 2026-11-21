# 밤비 리디자인 원본과 제작 명세

2026-11-14 사용자 요청: “밤비하고 네오하고 너무 비슷한데 이미지를 다르게 다시 캐릭터 설정을 잡고 수정해줘 스프라이트 시트도 새롭게 그려줘”. Built-in `image_gen` 사용. 외부 앨범 저장소는 변경하지 않았다.

## 최종 프롬프트 세트
공통: BAMBI, gentle adult male main vocalist, panda motif; warm ash chestnut rounded fluffy hair, amber brown eyes, soft rounded face. Distinct from silver-haired Neo. Human ears, no animal ears, no silver/purple hair. Clean detailed painted Korean fantasy style, transparent background, complete silhouettes, generous gutters, no labels/gridlines/scenery. Chibi game body for actors, adult proportions for portraits.

- `bambi_stage_v2.png`: exactly4columns×3rows; black cropped velvet jacket, ivory rounded collar/shirt, sage ribbon and panda silver brooch, charcoal trousers/black boots. Row1 four singing poses holding sage microphone, free hand chest/extended. Row2 four left/center/right dance steps. Row3 upright wave/slight bow/deep bow/upright smile. No cape or gold military epaulettes.
- `bambi_formal_v2.png`: same identity/outfit as stage. Exactly4×4, rows front/left/right/back, four successive walking poses, first neutral, alternating feet, no microphone or props, hands available for cafe trays.
- `bambi_moon_v2.png`: edit formal reference, preserve poses/identity. Midnight navy moon tailcoat, silver crescent clasp/constellation embroidery, white shirt, sage tie, navy trousers/black shoes.
- `bambi_garden_v2.png`: edit formal reference, preserve poses/identity. Ivory garden coat with gold vine embroidery, sage vest, ivory shirt, charcoal trousers/brown shoes, panda brooch.
- `bambi_swim_v2.png`: edit formal reference, preserve poses/identity. Open ivory short-sleeve vacation shirt with gold leaf print, navy knee-length swim shorts with gold trim, sandals.
- `portrait-source.png`: translate same identity into adult anime proportions, head to mid thigh, formal costume, relaxed hand at chest. This first output had background haze, so it is reference/archive only and not shipped.
- `expressions-source.png`: edit portrait into five separated chest-up figures, one row: neutral/happy eyes closed/concerned/surprised/speaking. Remove background haze; transparent silhouette. Runtime uses neutral/blink/speaking/neutral in existing four-column dialogue format. Unused expressions remain in source.
- `costume-portraits.png`: three isolated adult portraits, same warm brown identity, moon/garden/swim costumes in that order, transparent background, head to mid thigh, gentle smiles.

## 묶기와 보존
기존 `tools/pack-sprites.py`의 알파 연결 성분으로 각 인물을 분리했다. 인접 그림을 포함하는 균등 크롭을 하지 않는다. 배우는128px셀·발64,122와256px HD, 의상 미리보기1024×256, 초상화384×576, 대화1280×384, 배지192×192. WebP85–88. 기계적 분리/리사이즈만 수행했고 인물의 머리·옷을 코드로 칠하거나 합성하지 않았다.

`*-bounds.json`은 원본의 각 실루엣 경계다. `legacy/index.json`의 교체 전27파일은 삭제하지 않고 이 폴더로 옮겼다. 구 모바일 목록도 보존했다. 런타임 키/의상 ID는 그대로이며 새 `_v2.webp` 경로에 연결된다. 복구하려면 레지스트리와 HD/모바일 목록을 함께 복구해야 한다.
