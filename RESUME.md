# 사이(SAI) 프로토타입 · 다른 계정에서 이어가기

> 이 파일 하나만 읽으면 지금까지 한 일과 다음 할 일을 이어받을 수 있어요.
> 바탕화면 사본: `SAI_이어하기.md` (내용 같음). 앱 구조 상세는 `HANDOFF.md`, 원본 명세는 `SAI_App_Spec.md`.
> 마지막 갱신: 2026-12-04

## 0. 새 계정에서 시작하는 법 (3줄)
1. `git clone https://github.com/paik1434-cpu/sai-prototyp.git` → 폴더에서 `npm i` → `npm run dev` (주소 `http://localhost:5173`)
2. Claude Code를 그 폴더에서 열고 이렇게 말하기: **"RESUME.md 읽고 '6. 다음 할 일'부터 이어서 해줘"**
3. 블렌더 작업이 필요하면 Blender 5.x 에 MCP 애드온을 켜고 연결 (아래 3장)

- 공개 주소(깃허브 페이지): https://paik1434-cpu.github.io/sai-prototyp/
- 저장소: https://github.com/paik1434-cpu/sai-prototyp (main에 push하면 자동 배포)
- 피그마: 파일 `nND9wTnpFBNzSWGDYAe9BJ` (솔루션 · 매인 솔루션 페이지)

## 1. 사용자 요청과 규칙 (꼭 지킬 것)
- **한국어로만 설명** (사용자가 영어를 못 읽어요).
- 만들 것은 **두 가지만**: ① 1F 엘리베이터 키오스크(`#/kiosk`, 공용) ② 우리 집 인터폰(`#/intercom/702|802|703`, 개인). 메인(`#/`)도 이 둘만 보이게 했어요.
- 디자인 레퍼런스: 리퀴드 글래스 스마트홈 UI(반투명 젖빛 유리 패널, 상단 알약 내비, 왼쪽 아이콘 레일, 원형 게이지, 분홍-보라 그라데이션 타일) + 어두운 남색 **조감도**(지붕을 걷어낸 집, 따뜻한 실내 조명). 21st.dev 의 손맛(독 확대, 스프링 모션, 아이콘) 참고.
- 블렌더 + 블렌더킷을 **꼭 활용**. 움직이는 애니메이션과 카메라 무빙 넣기.
- **힉스필드: 쓰기 전에 크레딧 비용을 먼저 알려주고 승인받기.** 용도는 렌더 이미지 업스케일(꼭 필요한 곳만).
- 명세 원칙: UI에 "홈캠·카메라·녹음" 단어 금지(소리는 저장하지 않고 크기 dB만), 문장은 "~해요"체, 비난 표현 금지, 글자는 기준 캔버스에서 14px 이상.
- 키오스크에서 호수별 dB를 보이는 것은 **사용자 요청**(명세의 익명 원칙과 다름). 도입 전 공개 범위 검토 필요하다고 안내해 둠.

## 2. 지금 상태
### 코드 (깃허브 반영 완료, 빌드 성공)
| 파일 | 역할 |
|---|---|
| `src/routes/Kiosk.tsx` | 키오스크: 정면 렌더 → 호수 줌인 → 집 화면(구역별 dB · 시간대 막대 · 게이지 · 사이포스트), 하단 확대 독 |
| `src/components/FacadeStage.tsx` | 블렌더 정면 렌더 + 호수 버튼 + 줌인(framer-motion) + 층별 dB 알약 |
| `src/components/UnitStage.tsx` | 블렌더 집 단면 렌더 + 구역별 dB 핀 |
| `src/components/GlassDock.tsx` | 21st.dev 'Mac-Style Floating Dock' 패턴의 확대 독 |
| `src/routes/Intercom.tsx` | 인터폰: 홈에 `우리 동/우리 집` 전환, 민원·사이포스트·기록 탭 |
| `src/lib/unitData.ts` | 호수별 구역 dB (702·802·703만 원본 목업, 나머지는 층 평균에서 파생한 시연값) |
| `src/data/facade.json`, `unit.json` | **블렌더 카메라로 투영한 좌표** — 렌더를 바꾸면 반드시 같이 갱신 |
| `public/renders/facade.png`, `unit.png` | 현재 렌더 (아파트 정면 1400×2200, 집 단면 1600×1000 투명 PNG) |
| `?unit=702` | 키오스크 주소 뒤에 붙이면 줌인이 끝난 집 화면으로 바로 열림 |
| `?frame=0` | 기기 테두리 없이 화면만 (캡처용) |

기술: Vite · React · TypeScript · Tailwind v4 · framer-motion · zustand · lucide-react. 옛 three.js 파일(`src/three/*`)과 `#/panel #/app #/office #/demo` 는 남아 있고 동작해요.

### 블렌더 (이 PC의 블렌더 5.2.2 열린 파일, 아직 .blend 로 저장 안 함 → 저장 필요)
- 씬 `Scene` = **집 단면**: 바닥 슬랩 + 방 4개(거실 x-5..1,y0.6..3.5 / 주방 x1..5,y0.6..3.5 / 아이방 x-5..-0.6,y-3.5..0.6 / 안방 x-0.6..5,y-3.5..0.6), 벽 높이 0.9m 에 청록 발광 캡.
- 씬 `Facade` = **아파트 정면**: 12층×4세대(세대폭 3.8m, 층고 2.9m, 1층 로비 4.2m), 발코니·창문 발광(702·802·703·801 은 항상 켬), 저녁 하늘 평면, 퍼스펙티브 85mm, 1400×2200.
- 블렌더킷 사용법: `blender/bk.py` (블렌더 안에서 `exec(open(...).read())`). 블렌더킷 애드온에 로그인돼 있으면 REST 검색 + 서명 URL 다운로드(User-Agent 헤더 필수, 없으면 403)로 무료 `.blend` 에셋을 받아 씬에 붙여요. 사용한 에셋: 3 seater sofa, Modern Walnut TV Stand, Double Bed, Kid's bed, Dining Table & Chair, Kitchen Island, Natural Woven Rattan Rug, Potted Plant, Arc Floor Lamp, Nightstand, Bar Stool, Wall Book Shelf, Gothic Coffee Table, Tense Pendant Lamp.
- 조감도 조명(진행 중): 월드 어두운 남색, 방마다 따뜻한 점광(`RL_living/kitchen/kids/master`), 스탠드·TV 광원, 푸른 림라이트(`RL_rim`), 퍼스펙티브 38mm 카메라 위치 (8.2,-10.2,11.8) → 목표 (0,0,0.2).
- 렌더 설정: Cycles, GPU(OptiX), 투명 배경, AgX. 집 단면 64샘플 1600×1000 ≈ 45초, 정면 96샘플 1400×2200 ≈ 85초.
- 렌더 후 앵커 좌표 갱신 코드는 `bpy_extras.object_utils.world_to_camera_view` 로 방 중심(z=1.3)과 창문 중심을 투영해 JSON 저장 (`blender/units_world.json` 에 창문 월드 좌표 있음).

### 힉스필드 (사용자 승인 완료: 2장 4K 업스케일, 합계 4크레딧)
- 잔액 763.25 → 실행 후 약 759.25. 렌더 2장 업로드 완료(media_id: 집 조감도 `ef853c25-238d-4241-9c0d-3bb72b548a01`, 아파트 정면 `42f72a38-8e01-49a8-82e2-618e6c39a32e`).
- 업스케일 작업 번호: 조감도 `092062f5-93d5-477c-a003-59aff7ae2123`, 정면 `6e37de80-b445-47b6-b8ba-4b6d1be593a2` (bytedance_image_upscale 4k). 2026-12-04 22:40 기준 처리 중.
- 이어서 할 일: `jobs_wait` 또는 `show_generation_by_ids` 로 완료 확인 → 결과 이미지를 `public/renders/facade_4k.png`, `unit_4k.png` 로 저장. **조감도는 투명 PNG라 업스케일 결과가 불투명(검은 배경)일 수 있음** → 알파가 없으면 원본 `unit.png` 를 계속 쓰거나, 블렌더에서 4000×2500 으로 직접 재렌더. 정면은 바로 교체 가능(좌표 json 은 비율이 같아 그대로).

## 3. 환경 메모 (함정)
- 이 PC에 Node.js 가 없어서 `winget install OpenJS.NodeJS.LTS` 로 설치함. 새 셸에서 PATH 에 안 잡히면 PowerShell 에서 `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`.
- Python 은 스토어 스텁뿐이라 사용 불가 → 스크립트는 node(`.cjs`)로.
- 크롬 확장이 연결되지 않아 화면 확인은 **Edge 헤드리스 캡처**로 함:
  `msedge --headless=new --disable-gpu --hide-scrollbars --window-size=1080,1620 --virtual-time-budget=8000 --screenshot=out.png "http://localhost:5173/#/kiosk?frame=0&unit=702"`
- git 커밋 작성자가 없어서 저장소 로컬 설정으로 GitHub noreply 주소를 씀(개인 이메일 사용 안 함).
- 블렌더 MCP 애드온이 구버전(프로토콜 15 < 18)이라 `generate_image/video` 같은 일부 기능은 없음. 코드 실행·look 은 정상.
- 블렌더 `look`/긴 코드는 백그라운드로 넘어가 알림으로 결과가 와요. 긴 렌더는 나눠서 실행.

## 4. 산출물이 있는 위치
- 코드·렌더: `C:\Users\paik1\Documents\sai-prototyp` (= 깃허브 저장소)
- 이 문서·명세: 바탕화면 `SAI_이어하기.md`, `SAI_App_Spec.md`
- 블렌더 임시 파일: 시스템 temp 의 `bk_*.blend` (블렌더킷 다운로드 캐시)
- 블렌더 씬은 **저장 전이면 사라져요** → `파일 > 다른 이름으로 저장` 으로 `Documents\sai-prototyp\blender\sai_scenes.blend` 에 저장 권장(용량이 크면 깃에는 올리지 말고 드라이브에 보관).

## 5. 사용자가 최근 요청한 큰 방향 (이번 개편의 목표)
"전반적으로 갈아엎기":
1. 블렌더로 **조감도 퀄리티 높이기** (어두운 남색, 따뜻한 실내 조명, 가구 풍부하게) — 진행 중
2. **움직이는 애니메이션 + 카메라 무빙**: 집 화면이 열릴 때 카메라가 위에서 내려와 조감 구도에 안착하는 짧은 영상(블렌더 렌더 프레임 → mp4/webm), UI 쪽은 스프링 모션·소리 파동·깜빡이는 창문
3. **리퀴드 글래스 UI 고도화**: 블러 40px 이상 + 채도, 위쪽 반사광 테두리, 큰 둥근 패널, 상단 알약 내비(거실·주방·아이방·안방), 왼쪽 아이콘 레일, 분홍-보라 그라데이션 타일, 원형 게이지(그라데이션 링), 인터폰 홈에서 배경에 거실 렌더를 흐리게 깔기 (※ "카메라" 단어는 UI 에 쓰지 말고 "거실 · 지금 소리" 같은 표현)
4. **힉스필드 업스케일**(비용 승인 후): 조감도·정면 렌더
5. 21st.dev 느낌: 독 확대, 탭 시 살짝 눌림, 스프링, 아이콘(lucide) — 소스를 직접 받지는 못해 패턴을 직접 구현함. 쓰고 싶은 컴포넌트가 있으면 코드를 받아 `src/components/` 에 추가.

## 6. 다음 할 일 (이 순서로)
1. (완료) 조감도 밤 조명 재렌더 2000×1250 → `unit.png`, `unit.json` 갱신. 남은 개선: 가구 겹침(코너 책장·소파), 커튼·바닥 질감, 창밖 야경
2. 카메라 진입 영상: 시작 카메라(더 높고 멀고 방위 +25°)에서 최종 카메라까지 72프레임(Cycles 낮은 샘플+디노이즈, 1200×750) → PNG 시퀀스 → 블렌더 시퀀서로 mp4 → `public/renders/unit_enter.mp4`, `UnitStage` 가 열릴 때 1회 재생 후 정지 프레임(`unit.png`)과 겹치기
3. 거실 실내 렌더(배경용) 1장 → 인터폰 홈 배경으로 흐리게
4. 정면 렌더 업그레이드: 로우폴리 나무 → 블렌더킷 나무/가로등, 창에 커튼·실루엣 변화, 하늘에 별, 바닥에 빛 번짐 → `facade.png`/`facade.json` 갱신
5. 힉스필드: 렌더 2장 업로드 → 업스케일 비용 사용자에게 알림 → 승인되면 실행 → 결과를 `public/renders/` 에 교체
6. UI 리퀴드 글래스: (완료) 키오스크 집 화면 `src/components/GlassUnitView.tsx` (알약 내비·레일·타일·스프링). **남은 것: 인터폰 홈을 같은 문법으로 개편**(흐린 배경 + 큰 유리 패널 + 알약 내비 + 분홍-보라 타일), 키오스크 정면 화면 상단바, 카메라 진입 영상
7. `npx tsc -b` → 커밋 → push → `gh run list --limit 1` 로 배포 성공 확인 → 사용자에게 주소 전달
8. `HANDOFF.md` 와 이 `RESUME.md`, 바탕화면 사본 갱신

## 7. 완료 기준 (사용자 기준)
- 키오스크: 아파트 정면이 먼저 보이고, 호수를 누르면 카메라가 줌인되어 그 집의 조감도가 나오고, 그 집의 시간대별 dB 와 사이포스트가 보인다.
- 인터폰: 같은 기능 + 더 사적인 구역별 dB 와 민원(항의) 메시지가 한 화면 통합 UI 로 보인다.
- 전체가 리퀴드 글래스 느낌이고, 움직임(카메라 무빙, 모션)이 있다.
- 깃허브 페이지로 다른 사람도 볼 수 있다.
