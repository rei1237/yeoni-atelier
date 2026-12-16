# 통합판 장면 음악 · 2026-12-16

## 현재 자동 선곡

서비스 카탈로그에서 선별한 연주곡을 쓴다. 10월 초기 카페 배경음악은 Kindness였다. 이후 영업 목록 첫 곡인 Moonlight Tea는 서비스 가사집과 음원에서 노래를 확인해 자동 선곡에서 뺐다. Moonlit Tea House는 별개의 연주곡이다.

| 장면 | 재생 순서 |
| --- | --- |
| 타이틀 | Gentle Oriental Girl |
| 카페 준비·영업·피버 | Kindness → Moonlit Tea House → Gentle Oriental Girl 순환 |
| 농장·귀환 | Dream |
| 지도·사냥 준비 | Moonlit Strategy Map |
| 사냥 1~54단계·흑월 | The war |
| 사냥 55단계 이후 | White Lion |
| 사냥 보스·원정 강적 | The Moonlit War Room |
| 카페 방어전 | Moonlit War Command Chamber |
| 일반 턴제 의뢰 | 기존 로컬 서비스 음원 Moonlit Tea House |

목록 밖의 짧은 이야기·승패 등은 기존 장면 악보로 연주한다. 외부 재생이 실패하거나 5.5초 이상 멈추면 해당 장면 악보로 넘어간다. 직접 선곡·공연·리듬 게임 중에는 자동 연주를 중지한다. 카페와 사냥터의 저장된 음악 끄기, 믹서 음소거와 숨긴 창의 재생 중단을 유지한다.

서비스 공개 음원 12곡의 구간을 비교 청취했다. 각 곡의 7·23·39·55·73·88% 부근에서 발췌한 부분을 들었다. 이번 검수는 전곡 전체 청취가 아니다. [Chrome 재생 검사](moon16/playback.txt)는 장면별 음원명, 재생 위치(초), 음량과 디코딩한 바이트 수를 기록한다. 원본 스트림은 저장소에 복사하지 않았다.

## 2026-12-15 합성 악보 기록

자동 장면 악보는 17개다. 영업은 기타와 피아노로 박자를 살리고, 농장은 긴 플루트 선율과 기타로 숨을 고른다. 사냥은 124 BPM으로 달리다가 보스가 나타나면 146 BPM의 현악으로 전환한다. 방어전은 112 BPM의 낮은 금관 리듬을 쓴다.

일반 원정은 서비스의 무보컬 음원 Moonlit Tea House를 13.8초 지점부터 0.45초에 걸쳐 들려준다. 강적과 흑월은 서로 다른 전용 악보를 쓴다. 로컬 파일을 읽지 못하면 일반 전투 악보가 이어진다. 공연, 리듬 게임과 수동 선곡은 선택한 곡과 그 곡의 타이밍을 유지한다.

[영업](growth/shift.wav) · [농장](growth/farm.wav) · [추격](growth/pursuit.wav) · [사냥 보스](growth/pursuitBoss.wav) · [방어](growth/siege.wav) · [일반 의뢰](growth/garden.wav) · [강적](growth/boss.wav) · [흑월](growth/eclipse.wav) · [카페](growth/cafe.wav)

## 이전 구현 기록

첫 입력부터 일반 카페와 통합판 모두 score-notes.js의 14개 악보로 연주한다. 음표와 배음, 합성 잡음만으로 연주하고 네 가지 Ogg는 버튼 효과음이다. D–A–B–F♯ 동기를 카페 피아노와 지도 플루트로 잇고 전투는 단조 현악으로 바꾼다. 이상 현상에서 선율 끝을 비우고 귀환하면 느린 피아노로 돌아온다. 자동 외부 곡은 0개다.

아래는 **변경 전** 목록이다. 제작일과 무보컬 여부는 별개로 여섯 곡 모두 전 구간 미확인이다. 이전 .ost 0과 1, 저장 선곡과 반복 설정으로 스트림을 시작하지 않는다. 직접 선곡은 한 곡만, 공연은 해당 공연 동안만 재생한다. 음악실의 다음 곡과 셔플은 직접 조작으로 남겼다. 일반 카페의 세 음량과 음소거는 독립 키에 둔다.

| 장면 | 카탈로그 | 곡 | 생성일시 KST (2026년) | Chrome 길이 |
|---|---|---|---|---:|
| 타이틀 | yeoni-08 | 달빛 운명여행 main title | 06-13 01:44:39 | 246.52초 |
| 카페 준비 · 야영 | destinycafe-05 | Moonlit Tea House | 06-27 15:18 | 99.32초 |
| 영업 | destinycafe-06 | Moonlight Tea | 06-28 18:35 | 303.48초 |
| 농장 | yeoni-02 | Moonlight Daydream | 06-13 07:42:25 | 266.12초 |
| 지도 · 준비 | yeoni-09 | 달빛 운명여행 remix ver | 06-13 07:19:12 | 289.60초 |
| 강적 | yeoni-04 | Star ink Heartstorm | 06-13 07:22:21 | 263.16초 |

## 확인한 범위

사용자 보관 Suno Pro 청구서와 영수증에 표시된 기간은 2026-06-12~07-12다. 검증표의 제작 시각과 WAV 길이를 연이 4곡의 카탈로그와 대조했다. 찻집 2곡은 배포 준비 기록에 MP3 내부 식별자가 있고 서비스 응답 크기가 보관 파일과 같았다. 증빙 원문·계정 정보는 저장소에 복사하지 않았다.

[Suno 유료 이용 안내](https://help.suno.com/en/articles/9601665-what-rights-do-i-have-with-a-paid-subscription) 및 [소급 적용 안내](https://help.suno.com/en/articles/2425729)에 따라 생성 시점의 구독 기간을 기준으로 골랐다. [약관](https://suno.com/terms)과 실제 배포 계약, 가사·샘플·원곡 권리 확인은 별개다. 저작권 등록 여부나 만료일을 입증하지 않는다.

## 효과음과 검사

[Kenney Interface Sounds 1.0](https://kenney.nl/assets/interface-sounds) 동봉 License.txt는 CC0이며 11-02-2020으로 표기한다. 버튼, 아군, 취소, 확인 순으로 click_002, select_002, back_004, confirmation_001을 연결했다. 실패 시 각 합성음을 사용한다.

- tools/qa/ost.mjs에서 신규·0·1의 자동 미디어 요청 0건, 이후 음악실 명시 선택 여섯 곡의 재생과 디코딩, 끝·새로고침·실패 후 복귀를 확인했다.
- score.mjs 및 --field의 AudioDestination 앞 PCM과 청취 범위는 [검수 기록](continuity15.md)에 구분한다.

## 2026-12-15 전장

destinycafe-05 Moonlit Tea House를 D:/CodeDestiny-Build/music-release/2026-11-16/02_Moonlit Tea House.mp3에서 art/lantern/moonlit-tea-house.mp3로 복사했다. SHA256 d65f67385dbf31264707a0b04225bf7d7fdd26b6d136041fd36488129ca2d4cb. 제작 기록과 99.32초 청취에서 가사와 보컬이 없음을 확인했다. 원정용 battle·boss·eclipse의 공통 악보 경로에서 로컬 파일을 디코드해 반복하고, 불러오지 못하면 합성 악보를 쓴다. 음악실 수동 선곡과 공연 권한은 유지한다. [출력](lantern15/tea-house.wav)
