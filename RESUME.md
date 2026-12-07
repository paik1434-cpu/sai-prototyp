# 사이(SAI) 프로토타입 · 이어가기 (다른 계정용 시작 문서)

> **이 파일을 Claude Code 에서 열고 아래 "복붙 프롬프트"만 보내면, 바로 '다음 순서 1번'부터 이어서 작업해요.**
> 마지막 갱신: 2026-12-04 · 이전 계정은 힉스필드 크레딧을 모두 사용해서 이 계정으로 넘어와요.

## ▶ 복붙 프롬프트 (새 계정 Claude Code 에 그대로 붙여넣기)
```
C:\Users\paik1\OneDrive\바탕 화면\SAI_이어하기.md 파일을 처음부터 끝까지 읽고,
거기 "다음 순서"의 1번부터 차례로 이어서 진행해줘. 항상 한국어로 설명해줘.
힉스필드를 쓰기 전에는 반드시 크레딧 비용을 먼저 알려주고 내 승인을 받아줘.
```
(바탕화면 파일이 없으면 저장소의 `RESUME.md` 를 읽으라고 하면 돼요.)

## 0. 준비 (한 번만)
1. 저장소 받기: `git clone https://github.com/paik1434-cpu/sai-prototyp.git` (이미 `C:\Users\paik1\Documents\sai-prototyp` 에 있으면 `git pull`)
2. `npm i` → `npm run dev` → `http://localhost:5173` (Node 가 이 PC에 설치돼 있음. 새 셸에서 `node` 가 안 잡히면 PowerShell 에서 `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`)
3. 블렌더 작업이 필요하면 Blender 5.2 를 열고 MCP 애드온을 켜서 연결 (**이 PC의 열린 블렌더 씬은 .blend 로 저장 안 됨 → 닫았다면 3장 "씬 재구성" 참고**)
4. 새 계정의 연결 도구(Higgsfield·Figma·Chrome 등)는 계정마다 따로 연결해야 해요. 연결이 안 되면 그 단계만 건너뛰고 말해줘요.

- 공개 주소: https://paik1434-cpu.github.io/sai-prototyp/ (main 에 push 하면 자동 배포, `gh run list --limit 1` 로 확인)
- 저장소: https://github.com/paik1434-cpu/sai-prototyp
- 피그마 파일 키: `nND9wTnpFBNzSWGDYAe9BJ` (솔루션 · 매인 솔루션 페이지)
- 원본 명세: 바탕화면 `SAI_App_Spec.md`, 구조 상세: 저장소 `HANDOFF.md`

## 1. 사용자 요청과 규칙 (꼭 지킬 것)
- **한국어로만 설명.** 사용자는 영어를 읽지 못해요.
- 만들 것은 **두 가지만**: ① 1F 엘리베이터 키오스크(`#/kiosk`, 공용) ② 우리 집 인터폰(`#/intercom/702|802|703`, 개인). 메인(`#/`)도 이 둘만 보여요.
- 디자인 레퍼런스: **리퀴드 글래스 스마트홈 UI**(흐린 배경 위 큰 반투명 유리 패널, 상단 알약 내비 `거실·주방·아이방·안방`, 왼쪽 아이콘 레일, 원형 그라데이션 게이지, 분홍-보라 그라데이션 타일) + **어두운 남색 조감도**(지붕을 걷어낸 집, 따뜻한 실내 조명). 21st.dev 느낌의 손맛(확대 독, 누르면 살짝 눌림, 스프링 모션, 아이콘).
- 블렌더 + **블렌더킷을 꼭 활용**. 움직이는 애니메이션과 **카메라 무빙** 넣기.
- **힉스필드는 쓰기 전에 크레딧 비용을 알려주고 승인받기.** 용도는 렌더 이미지 업스케일(꼭 필요한 곳만).
- 인터폰 = 키오스크의 모든 기능 + 더 사적인 정보(우리 집 구역별 dB, 받은 항의 메시지, 민원 진행, 배려 답장)가 한 화면에 통합된 UI.
- 명세 원칙: UI에 "홈캠·카메라·녹음" 단어 금지(소리는 저장하지 않고 크기 dB만), 문장은 "~해요"체, 비난 표현 금지, 글자는 기준 캔버스에서 14px 이상, 받는 쪽 화면에 보낸 세대 호수 표시 금지.
- 키오스크에서 호수별 dB 를 보이는 것은 **사용자 요청**(명세의 익명 원칙과 다름). 실제 도입 전 공개 범위 검토가 필요하다고 이미 안내함.

## 2. 지금까지 한 것 (깃허브에 모두 반영, 배포 성공)
| 파일 | 역할 |
|---|---|
| `src/routes/Kiosk.tsx` | 키오스크 1080×1620: 정면 렌더 → 창문 누르면 줌인 → 집 화면, 하단 확대 독(신고·사이포스트·배려시간·상담은 기존 패널을 2배로 띄움) |
| `src/components/FacadeStage.tsx` | 정면 렌더 + 호수 버튼 + 줌인(framer-motion) + 층별 dB 알약. 이미지는 `facade_4k.png` 사용 |
| `src/components/GlassUnitView.tsx` | **리퀴드 글래스 집 화면**(알약 내비·레일·큰 패널·게이지·막대·분홍-보라 사이포스트 타일·스프링 모션) |
| `src/components/UnitStage.tsx` | 블렌더 조감도 + 구역별 dB 핀(큰 소리 구역은 파동) |
| `src/components/GlassDock.tsx` | 21st.dev 'Mac-Style Floating Dock' 패턴의 확대 독 |
| `src/routes/Intercom.tsx` | 인터폰: 홈에 `우리 동/우리 집` 전환, 민원·사이포스트·기록 탭 (**아직 구식 레이아웃**) |
| `src/lib/unitData.ts` | 호수별 구역 dB (702·802·703 원본 목업, 나머지는 층 평균 파생 시연값) |
| `src/data/facade.json`, `unit.json` | **블렌더 카메라로 투영한 좌표**. 렌더 구도를 바꾸면 반드시 같이 갱신 |
| `public/renders/` | `facade.png`(1400×2200)·`facade_4k.png`(2608×4096, 힉스필드 업스케일, **사용 중**), `unit.png`(2000×1250 투명, **사용 중**), `unit_4k.png`(4096×2560 불투명 검은 배경 → **미사용**) |
| `blender/bk.py` | 블렌더 안에서 실행하는 블렌더킷 무료 에셋 다운로드 헬퍼 |
| `?unit=702` / `?frame=0` | 키오스크 주소에 붙이면 줌인이 끝난 집 화면으로 바로 열기 / 기기 테두리 없이 화면만 |

- 힉스필드 업스케일은 **끝났음**(정면 2크레딧 + 조감도 2크레딧 = 4크레딧 사용). 조감도 4K 는 투명이 사라져 쓰지 않음. 이전 계정 크레딧은 소진 → 새 계정에서 추가 업스케일이 필요하면 비용을 먼저 알리고 승인받기.
- 옛 `three.js` 파일(`src/three/*`)과 `#/panel #/app #/office #/demo` 는 남아 있고 동작해요.

## 3. 블렌더 씬 (재구성이 필요할 수 있음)
이전 계정 PC의 블렌더 5.2.2 에 열려 있던 씬이고 `.blend` 로 저장하지 않았어요. 살아 있으면 `get_scene_info` 로 확인하고 이어서, 없으면 아래 값으로 다시 만들어요.
- **씬 `Scene` = 집 단면**: 바닥 슬랩 + 방 4개(거실 x-5..1,y0.6..3.5 / 주방 x1..5,y0.6..3.5 / 아이방 x-5..-0.6,y-3.5..0.6 / 안방 x-0.6..5,y-3.5..0.6), 벽 높이 0.9m + 청록 발광 캡(0.03m). 방 사이 문 틈: 아이방·거실 사이 x-3.3..-2.4, 안방·주방 사이 x2.3..3.2, 거실·주방 y1.8..2.8.
- 가구 배치(블렌더킷 무료): 3 seater sofa(-2.3,1.7, 180°, 0.8배), Modern Walnut TV Stand(-2.3,3.3), 러그(-2.3,2.5), Arc Floor Lamp(-4.4,1.3), Potted Plant(0.4,3.1, 1.4배), Kitchen Island(3,3,0.95배), Dining Table & Chair(3.4,1.5, 90°, 0.7배), Kid's bed(-3.6,-2.2), Double Bed(2.4,-2.0), Nightstand 2개(0.9,-3.2)(4.4,-3.2), Bar Stool 3개(2.2·3.0·3.8, 2.1), Wall Book Shelf(-4.75,2.6, 90°), TV 패널(발광 파랑). (Gothic Coffee Table·Tense Pendant 는 어울리지 않아 숨김)
- 조명(밤): 월드 (0.03,0.05,0.12) 강도 0.06, 점광 거실150W·주방150W·아이방110W·안방90W(높이 2.3m, 2700K 계열), 스탠드 40W, TV 25W(파랑), 푸른 림 면광 260W, 노출 +0.3, AgX. 카메라: 퍼스펙티브 38mm, 위치 (8.2,-10.2,11.8) → 목표 (0,0,0.2). Cycles, 투명 배경, 48샘플, 2000×1250 ≈ 45초.
- **씬 `Facade` = 아파트 정면**: 12층×4세대(세대폭 3.8m, 층고 2.9m, 1층 로비 4.2m, 깊이 11m), 콘크리트 몸체 + 발코니(1.5m 돌출, 유리 난간) + 창문(2.7×1.8m, 발광색 4종 무작위, 702·802·703·801 항상 켬) + 목재 핀, 하늘 평면(세로 그라데이션 주황→보라→남색), 나무 6그루, 퍼스펙티브 85mm 위치 (0,-69,19.8) 수평, 1400×2200, 96샘플 ≈ 85초. 창문 월드 좌표는 `blender/units_world.json`.
- 앵커 좌표 갱신 방법: `bpy_extras.object_utils.world_to_camera_view(scene, camera, 월드좌표)` → `[x, 1-y]` 를 JSON 으로 저장 (`unit.json`: living/kitchen/kids/master, `facade.json`: 호수별).
- 블렌더킷 헬퍼: `exec(open(r'<저장소>/blender/bk.py').read())` → `bk_search('sofa',3)` → `bk_get(asset, '컬렉션이름')` (애드온이 블렌더킷에 로그인돼 있어야 함. 다운로드 서명 URL 은 User-Agent 헤더 필수).
- 블렌더 MCP 애드온이 구버전(프로토콜 15 < 18)이라 `generate_image/video` 는 없어요. 코드 실행·`look` 은 정상. 긴 렌더는 백그라운드로 넘어가 알림으로 결과가 와요.

## 4. 환경 함정
- Python 은 스토어 스텁뿐 → 스크립트는 node(`.cjs`)로. bash 에서는 node PATH 가 안 잡힘 → PowerShell 사용.
- 크롬 확장이 연결 안 돼서 **Edge 헤드리스 캡처**로 확인함 (PowerShell):
  `& 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' --headless=new --disable-gpu --hide-scrollbars --window-size=1080,1700 --virtual-time-budget=12000 --screenshot=out.png "http://localhost:5173/#/kiosk?frame=0&unit=702"`
  (창 높이를 캔버스보다 크게 줘야 검은 여백만 생기고 내용은 정상. 1620 이면 내용이 밀려 보임)
- git 작성자는 저장소 로컬 설정으로 GitHub noreply 주소 사용(개인 이메일 사용 안 함). 커밋 메시지 끝에 `Co-Authored-By: Claude ... <noreply@anthropic.com>` 줄을 붙임.
- `tsc -b` 가 미사용 import 도 오류로 막아요(`noUnusedLocals`).

## 5. 다음 순서 (위에서부터 차례로)
1. ✅ **(완료 2026-12-04, `src/components/GlassIntercomHome.tsx`, 주소에 `?tab=complaint|post|log` 로 탭 바로 열기)** **인터폰 홈 리퀴드 글래스 개편** — `GlassUnitView` 와 같은 문법: 흐린 조감도 배경 + 큰 유리 패널 + 상단 알약 내비(방별) + 왼쪽 아이콘 레일(홈·민원·사이포스트·기록) + 분홍-보라 그라데이션 타일. 키오스크와 같은 기능을 모두 갖되, 인터폰만의 사적 영역(받은 항의 메시지, 민원 진행 4단계, 배려 답장·배려 신호, 우리 집 구역별 dB 와 소리 방향 "위쪽 72%")을 타일로 통합. 702 아랫집 / 802 위층 / 703 옆집 3가지 모두 확인.
2. ✅ **(완료 2026-12-04: `FacadeStage` 의 `fit` 으로 지붕~로비 전체가 보이게, 양옆 흐린 렌더 시차)** **키오스크 정면 화면 상단바·안내 정리** — 지금은 상단바가 12층 일부를 가림. 좌우 여백, 호수 호버 라벨 확인. 줌인 → 집 화면 전환(1.05초)이 자연스러운지 눌러서 확인(헤드리스에서는 못 눌러 봄).
3. ✅ **(완료 2026-12-04: 카메라 궤도 하강 + 벽 솟음 + 가구 낙하 + 조명 켜짐 72프레임 → `public/renders/unit_enter.webm`(VP9 알파, 1.4MB). `UnitStage intro` 로 1회 재생 후 `unit.png`. 프레임 원본은 `blender/frames/`(git 제외). 블렌더 씬에 키프레임이 남아 있음 — 72프레임이 최종 구도. 사파리는 알파 webm 미지원이라 바로 정지 이미지로 넘어감)** **블렌더 카메라 무빙 영상**: 집 화면이 열릴 때 카메라가 높고 먼 위치(방위 +25°)에서 최종 구도로 내려오는 72프레임(Cycles 낮은 샘플+디노이즈, 1200×750) → PNG 시퀀스 → 블렌더 시퀀서로 mp4 → `public/renders/unit_enter.mp4`. `UnitStage` 가 열릴 때 1회 재생 후 `unit.png` 와 겹침(끝 프레임이 같은 구도). 정면에서도 느린 카메라 드리프트(시차) 영상이나 CSS 시차를 추가.
4. ✅ **(완료 2026-12-04: `public/renders/living.jpg` 1600×1000, 카메라 `CamLiving`, 실내 전용 소품 컬렉션 `INT_*`·`TMP_ceiling` 은 숨김. 인터폰 홈에서 거실 선택 시 게이지 타일 배경)** **거실 실내 렌더** 1장(블렌더, 따뜻한 조명) → 인터폰 홈의 "거실 · 지금 소리" 타일 배경으로 사용 (UI 문구에 "카메라" 단어 쓰지 말 것).
5. ✅ **(완료 2026-12-04: 블렌더킷 나무 6그루·가로등 4개(`FAC_inst` 컬렉션 인스턴스), 창 커튼·실루엣(`FAC_win`), 하늘 별(SkyM 의 `STAR_*` 노드), 로비 빛(`LobbySpill`). 2608×4096 직접 렌더 → `public/renders/facade_night.jpg`, 카메라 그대로라 `facade.json` 변경 없음. 힉스필드 사용 안 함)** **정면 렌더 업그레이드**: 로우폴리 나무 → 블렌더킷 나무/가로등, 창마다 커튼·실루엣 변화, 하늘에 별, 로비 빛 번짐. 렌더 후 `facade.json` 갱신, 필요하면 힉스필드 업스케일(비용 먼저 알리고 승인).
6. ✅ **(완료 2026-12-04: 인터폰 레일 호버 확대·선택 아이콘 튕김, 키오스크 시간 알약 미끄러짐, 창 누를 때 물결, 효과음)** **21st.dev 손맛 보강**: 독 아이콘·인터폰 하단 내비에 같은 확대/눌림 모션, 버튼 햅틱 느낌(`active:scale`), 스프링 전환. 사이트에서 소스를 직접 받지 못해 패턴을 직접 구현해 왔음 — 사용자가 특정 컴포넌트 코드를 주면 `src/components/` 에 넣기.
7. 마무리: `npx tsc -b` → 커밋 → push → `gh run list --limit 1` 로 배포 성공 확인 → **사용자에게 공개 주소 전달** → 이 파일(`RESUME.md`)과 바탕화면 `SAI_이어하기.md` 갱신, `HANDOFF.md` 에 변경점 추가.

## 5-1. 2026-12-04 추가 반영
- 폰트 Pretendard Variable(CDN) + 숫자 Inter, 큰 글자 자간 좁힘
- 효과음 `src/lib/sfx.ts`(WebAudio 합성, 버튼 `data-sfx="open|back|send|zoom|select|none"`, 주소 `?sound=0` 으로 끔)
- 손맛 CSS: 누름 스프링(`scale` 속성), `.spot`(포인터 따라 빛), `.shine`(돌아가는 테두리), 게이지 숫자 티커
- 키오스크 집 화면(`GlassUnitView`)은 세로·공용 레이아웃(레일 없음), 인터폰은 가로·개인(레일 있음)으로 분리
- 로고: 피그마 `브랜드 · 로고` 페이지(두 막대=위·아래 집, 물결=소리). 코드 `src/components/SaiLogo.tsx`, `public/favicon.svg`
- 21st.dev 는 소스 코드를 직접 받지 못해(라이선스 표기도 unknown) 패턴(Spotlight Card, Number Ticker, Shine Border, Mac Dock)을 직접 구현

- 이전 화면 · 홈 버튼: `DeviceFrame` 왼쪽 위(주소 `?nav=0` 으로 숨김). 뒤로 순서는 `src/lib/nav.ts` 의 `useBackHandler`(시트 → 집 화면 → 탭 → 브라우저 기록 → 메인)

## 6. 완료 기준 (사용자 기준)
- 키오스크: 아파트 정면이 먼저 보이고, 호수를 누르면 카메라가 줌인되어 그 집의 조감도가 나오며, 그 집의 시간대별 dB 와 사이포스트가 보인다.
- 인터폰: 같은 기능 + 더 사적인 구역별 dB 와 항의 메시지가 한 화면 통합 UI 로 보인다.
- 전체가 리퀴드 글래스 느낌이고, 카메라 무빙 등 움직임이 있다.
- 깃허브 페이지로 다른 사람도 볼 수 있다.

## 5-2. 창→집 안 연속 장면 · 첫 화면 리디자인 (2026-12-04)
- 키오스크: 창 누름 → 물결 → 12배 깊은 줌 + 흐림·밝아짐 → 따뜻한 창문 빛 → 블렌더 진입 영상 전체화면("702호로 들어가요") → 영상이 지도 타일 자리로 스프링 이동 → 유리 패널 등장. 영상 누르면 건너뜀. `#/kiosk?auto=702` 로 자동 시연.
- 첫 화면(`#/`): 로고 오프닝 → 거실 렌더로 카메라가 다가감 → 제목 흐림 해제 → 유리 패널 타일(키오스크·702·게이지·802·703·시연 순서) 순차 등장, 마우스 따라 기울기, 빛 스윕 1회.
- 실시간 프레임 확인 도구: 임시폴더 sai_tools/cap.cjs (Edge CDP 캡처) + sheet.ps1.

## 5-3. 발표 모드 · 3D 아이콘 · 신고 화면 (2026-12-04)
- 발표 모드: `#/show/kiosk?frame=0`, `#/show/intercom/702?frame=0` — 블렌더 1인칭 걷기 영상(5.5초) → 영상 속 기기 화면 자리에 실제 UI가 겹쳐 나타나고 영상은 흐린 배경으로 남아요. 화면을 누르면 건너뜀, `&skip=1` 로 바로 UI.
  - 블렌더: 사용자의 `ux관련/elevator_panel.blend`(키오스크 EV_* + 인터폰 Intercom)를 불러와 LOBBY(엘리베이터 홀) · HOME(현관 앞 거실) 씬 구성, 블렌더킷 화분·벤치·램프·그림·소파. 화면 텍스처는 실제 UI 캡처(blender/tex). 마지막 프레임에서 화면이 영상 세로를 정확히 채우도록 카메라 거리 계산(LCam 0.2627m, HCam 0.3319m, 렌즈 28mm).
  - 다시 렌더: `blender -b blender/scenes.blend -S LOBBY -a`, `blender -b blender/scenes_home.blend -S HOME -a` → blender/out/*.mp4 → public/renders/ 로 복사.
- 3D 아이콘 17종: `blender/icons.py`(ICONS 씬) → `public/icons3d/*.png`. 컴포넌트 `Icon3D`(src/components/ReportFlow.tsx).
- 키오스크 신고: `ReportFlow` — 한 화면 한 질문, 큰 3D 카드 → 고르면 자동으로 다음(언제 → 어떤 소리 → 어느 쪽 → 확인 → 완료). `#/kiosk?report=1`. 독 아이콘도 3D.
- 인터폰 민원: 단계 트래커를 3D 아이콘 길(접수·확인·전달·답변)로, 보낸 내용은 아이콘 3개로, 802 답장 버튼에 아이콘.
- 정면 창 줌인: 1.8초, 사선으로 돌아 들어가다 정면으로 통과(rotateX/Y 키프레임 + perspective).
- 힉스필드: 사용 안 함. 실사 재렌더 견적 Minimax Hailuo 1080p 6초 = 10크레딧/개(키오스크·인터폰 2개면 20) — 승인 시 진행.

## 5-4. 공용/개인 분리 · 2D 아이콘 · 화면 키보드 · 실사 렌더 (2026-12-05)
- **키오스크 = 공용 소리 커뮤니티**: 소음 신고 없음. 독 = 우리 동 · 오늘 층별(층×시간 dB 열지도) · 사이포스트 · 배려시간 · 상담 안내 (`components/KioskSheets.tsx`, `?sheet=floor|post|care|counsel`).
- 키오스크 집 화면(`GlassUnitView`)은 **방 구분 없이 집 전체 평균**만 + 층/동 평균 비교. 방별 소리는 인터폰에서만.
- 집으로 들어가는 장면 = 블렌더 1인칭 영상 `public/renders/window_enter.mp4`(WINDOW 씬: 밤 아파트 창 → 미닫이 열림 → 거실, 세로 2:3) + 레터박스·자막.
- **인터폰 민원**: 보낸 민원 / 받은 민원 전환(`?tab=complaint&view=got`), `신고하기`(키오스크 신고 화면을 0.66배로 줄여 재사용, `?report=1`), 받은 민원 답장 = 죄송해요 · 조심할게요 · 그 시간엔 없었어요 · 직접 쓰기. 702도 602에서 온 민원(A-1202-03) 시연 데이터 있음.
- **화면 한글 키보드** `components/TextComposer.tsx` + `lib/hangul.ts`(두벌식 조합 `assemble`, 부드러운 말 다듬기 `soften`). 위에 추천 문장 칩. 신고 확인 단계·답장·배려시간 제안(`proposeCareTime`)에 연결.
- 인터폰 홈 ‘우리 동’ = 건물 전체 + 위층/우리 층/아래층 층 평균 비교(`?scene=building`).
- **2D 아이콘**: 피그마 파일 페이지 ‘아이콘 2D’(id 1076:2)에서 그린 17종 → `public/icons2d/*.svg`. `icon3d()` 이름은 그대로지만 2D SVG를 가리켜요. 3D PNG는 삭제.
- **렉 최적화**: 큰 레이어의 움직이는 `filter: blur/brightness`를 전부 제거 → 고정 흐림 + 투명도 막(오버레이)으로 교체(FacadeStage, Showcase, Launcher, ReportFlow).
- **실사 렌더**: `blender/scenes_cy.blend`(Cycles, BlenderKit PBR 재질). `bash blender/render_all.sh` = WINDOW→LOBBY→HOME 이미지 시퀀스(크래시 나도 이어서), `blender -b --python blender/encode.py -- <폴더> <mp4> 30` 으로 영상화. GPU 메모리 6GB라 OptiX 디노이즈 대신 OIDN, 텍스처 1024 제한.
- **기기는 2개만**: 키오스크 · 우리 집(702) 인터폰. 802·703 제거(인터폰 주소는 무엇이든 702로 열림). 위층 역할은 인터폰 ‘보낸 민원’의 시연 버튼(관리사무소 전달 · 위층 답장 받기)으로 대신해요.
- **다른 컴퓨터 오류 대책**: 저장 키 `sai-shared-state-v3` + 형식 검사(`store/sync.ts`), 오류 화면 `components/ErrorBoundary.tsx`(처음 상태로 다시 열기), 구형 사파리용 정규식 수정.
- **가벼운 모드** `lib/lite.ts`: 저사양 자동 감지(코어·메모리·실측 프레임) → `html.flat` + 움직임 줄임. `?lite=1` / `?lite=0`.
- 로딩: 화면별 코드 분리(lazy), 상담 목록 `lib/counsel.ts` 분리로 키오스크·인터폰이 three.js 안 받음, 이미지 webp.

## 5-5. 2026-12-05 오후 반영
- **첫 화면(`#/`) = 서비스 소개 홈**: "4조 · 프로토타입 · 기기 해상도 · 새 탭으로 열기 · 주소 팁" 문구 삭제. 구성 = 로고 + 두 기기 바로가기 → 제목 → 기기 카드 2장(모두가 함께 보는 화면 / 우리 집만 보는 화면, 누르면 발표 모드 영상) + 우리 집 거실 게이지 + "이렇게 이어져요"(보기·전하기·이어 주기·답하기, 오른쪽 작은 ↺ = 처음 상태로) + 지키는 약속 3개. 1366×768 ~ 1920×1080 한 화면에 들어가게(낮은 화면은 설명 숨김).
- **가볍게**: 첫 화면의 마우스 따라 기울기·배경 시차·배경 흐림·큰 유리 backdrop-filter·제목 반짝임 제거. 움직임은 투명도와 짧은 위치 이동만.
- **키오스크 창 누르기**: 사진 줌(1.8초)·빛 막·정지 포스터 없이 바로 영상(`FacadeStage instant`, 영상 미리 받기).
- **창 영상 다시 렌더**: 유리가 바깥벽 위로 미끄러지던 것 수정 → 왼쪽 유리 고정, 오른쪽 유리가 그 뒤로 겹쳐 열림, 카메라는 열린 쪽 가운데로 통과(scenes_cy.blend WINDOW, WCam 95프레임 x=-0.2). 옛 프레임은 `blender/out/seq_window_old`.
- **발표 모드 영상** `lobby_walk.mp4`·`home_walk.mp4` 를 Cycles 실사 렌더로 교체(포스터 = 첫 프레임).
- 창 영상 2차 수정: 유리 판의 검은 창살(W_paneL_mull·W_paneR_mull) 렌더에서 숨김, 유리 두께 3cm→약 1mm(가장자리 검은 선 제거). 직전 프레임은 blender/out/seq_window_v2.

## 5-6. 홍보 영상 흐름 · 아이콘화 · 공용/개인 구분 · 저사양 최적화 (2026-12-07)
- **영상 흐름 그대로**: ① 702 인터폰 홈 분홍 타일 = 큰 종 버튼 하나(`SignalTile`, 쉿 신호·익명) → ② `#/intercom/802` = **윗집 월패드**(`components/UpstairsPad.tsx`, 🔔 아이콘 + 퍼지는 링 + 띠링 `sfx 'bell'`, 다른 탭 신호도 실시간) → ③ 키오스크 배려시간(`CareSheet`) 4번 탭: 독 → 시간 카드 → 함께하기 → 확인 → ④ 정면 창문마다 🌙 시간 말풍선(`FacadeStage bubbles`, 층마다 하나·열 엇갈림·702 포함, `sfx 'pop'`).
- **아이콘화**: 설명 문장을 아이콘 칩으로(익명=EyeOff, dB만=Lock, 공용=Users, 개인=Lock). 키오스크 시트 부제도 칩. 새 배려시간 제안은 + 아이콘 버튼(툴팁) 뒤로 접음.
- **공용 vs 개인**: 첫 화면 기기 카드에 `공용 · 모두가 봐요` / `개인 · 우리 집만` 태그와 기능 아이콘 칩, 가운데 비교 타일(층 평균↔방별, 함께 묻기↔민원, 배려시간↔신호). 키오스크 상단 `공용`, 인터폰 상단 `우리 집만` 칩. "이렇게 이어져요"는 영상 순서(신호·윗집 알림·배려시간·창문 말풍선).
- **저사양**: 내장 그래픽(Intel HD/UHD)·소프트웨어 렌더러면 처음부터 가벼운 모드(`lite.ts weakGpu`), 프레임 판정 기준 35%→20%. 정면 흐린 배경의 무한 이동, 인터폰 흐린 배경의 확대 애니메이션 제거. 발표 PC에서 확실히 하려면 주소에 `?lite=1`.

### 5-7. 발표 시연 가이드 (2026-12-07 저녁)
- 홈 = '시연 시작' 버튼 하나 + 4단계 이야기 카드(개인: 인터폰 1·2 / 공용: 키오스크 3·4). 카드를 누르면 그 단계부터(lib/guide.ts prepareStep).
- 기기 화면 위 GuideLayer: 누를 곳 링+번호 말풍선+주변 어둡게, 아래 진행 바, 다음 기기로 1.8초 뒤 자동 이동, 기기 바뀔 때 STEP 장 카드. 대상은 data-guide 속성(bell, ack, dock-care, care-card, join, done-ok).
- sessionStorage 'sai-guide'로 켜짐. 효과는 g-pulse/g-bob/g-pop/g-tap/g-ring(가벼운 모드에서도 transform·opacity만).
- 배려시간: 이유를 PC 키보드로 직접 입력(TextComposer가 실제 textarea, Enter=완료), 카드마다 이유 표시.

### 5-8. 층 열기 연출 (2026-12-07 밤, 인스타 3D 부동산 릴스 레퍼런스)
- 키오스크 건물: 창에 손을 올리면 그 층 전체가 빛나고 '8층 52dB' 표시. 창을 누르면 위층은 들려 올라가고 아래층은 내려가며 그 층 모형(4채)이 펼쳐짐 → 위층/아래층 dB 표시 → 집을 누르면 기존 창문 진입 영상.
- 모형 렌더: blender/floor_slab.py (scenes_home.blend 'Scene'의 집 한 채를 4채로 복제, 직교 카메라, CPU Cycles 40spp 2400x900) → public/renders/floor_slab.webp, 좌표 src/data/floor_slab.json.
- 주의: Scene 카메라에 애니메이션이 있어서 지워야 함, GPU는 메모리 부족 → CPU 렌더.

### 5-9. 전체 기능 투어 + 하늘에서 날아 들어오기 (2026-12-07 밤)
- 시연 가이드를 3장 18단계로 확장(lib/guide.ts STEPS): ①아랫집 인터폰 8(방·시간·우리 동·우리 집·신호·민원·사이포스트·기록) ②윗집 월패드 1 ③키오스크 9(시간·층 열기·집 진입·돌아오기·오늘 층별·사이포스트·상담·배려시간·말풍선).
- 단계 완료: doneIf(공유 상태) 또는 그 버튼 클릭(GuideLayer가 document click 캡처 → markClicked). 홈 카드 4장은 HIGHLIGHTS(신호·윗집·배려시간·말풍선).
- 키오스크 첫 진입(세션 1회, ?fly=1 강제, 시연 시작 시 초기화): public/renders/fly_in.mp4 를 건물 사진과 같은 자리에 재생 → 끝나면 사진으로 이어짐. 재생 중 html[data-intro] 로 키오스크 UI 숨김, 장 카드는 영상 뒤에.
- 영상 렌더: blender/fly_in.py (scenes_cy.blend Facade 씬, 땅·하늘 확장 + 이웃 건물 실루엣, 카메라 72프레임, GPU OptiX 24spp 64%) → encode.py 24fps.

- (수정) 가이드를 '기능 설명 카드'로 변경: 단계마다 기능 이름·무엇이고 왜 있는지(desc)·해 볼 일. 설명만 하는 기능(gauge, kmap)은 '다음' 버튼. 바에 '건너뛰기'(skipStep이 결과를 대신 만들어 줌). 20단계. 시연 시작 → /show/intercom/702, /show/kiosk 로 가서 걷기 영상부터 나와요(키오스크는 걷기 → 하늘 영상 → 장 카드 → 안내).

- (다시 수정) 기기별 튜토리얼 → 자유롭게 둘러보기 → 아래 [다음 · 기기]로 다음 기기. 설명 중엔 화면 잠금, 카드 [다음]/[이전], 진행 점. 속도: 카드 사라짐 → 테두리 0.75초 이동 → 쉼 → 카드 내용 순차 등장(약 1.1초). guide.ts: chapter(sessionStorage sai-guide-ch), markSeen/unsee/skipChapter/replayChapter/enterChapter. 테스트 scratchpad tour2.cjs.
- (다시 수정) 월패드 장 삭제 → 2장(인터폰 /show/intercom/702 → 키오스크 /kiosk). 키오스크는 엘리베이터 홀 걷기 영상 없이 하늘 비행 영상만(UI가 두 번 뜨던 문제). 홈 카드 3장(신호·배려시간·말풍선).
- 홈에 '설명 없이 보기' 버튼(guide.ts startFree): 같은 순서(인터폰 → 키오스크)로 설명 없이 바로 자유롭게, 아래 [다음 · 키오스크].
- 기기 들어갈 때 장 카드에서 [설명 보며 보기]/[자유롭게 보기] 선택, 설명 카드마다 '설명 그만 보고 자유롭게 보기', 자유 모드엔 오른쪽 위에도 [다음 · 키오스크] (아래 바는 그대로).
- 장 카드(CHAPTER n)와 설명/자유 선택 화면 삭제: 들어가면 바로 설명(시연 시작) 또는 바로 자유(설명 없이 보기). 설명 카드의 '설명 그만 보고 자유롭게 보기'와 오른쪽 위 [다음]은 유지.
