import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Kiosk from './Kiosk';
import Intercom from './Intercom';
import { play } from '../lib/sfx';

const BASE = import.meta.env.BASE_URL;
/** 걷기 영상 재생 속도 (1 = 원래 속도). 답답하지 않게 빠르게 */
const SPEED = 1.35;
const SCENES = {
  kiosk: { video: `${BASE}renders/lobby_walk.mp4`, poster: `${BASE}renders/lobby_poster.jpg`, place: '7동 1층 · 엘리베이터 홀', title: '사이 키오스크' },
  intercom: { video: `${BASE}renders/home_walk.mp4`, poster: `${BASE}renders/home_poster.jpg`, place: '702호 · 현관 앞 거실', title: '우리 집 인터폰' },
} as const;

/**
 * 발표용: 블렌더로 렌더한 1인칭 걷기 영상(사선 원근 → 기기 앞으로 다가가 화면을 가득 채움)이 끝나면,
 * 영상 속 화면과 같은 자리·같은 크기로 실제 UI가 겹쳐 나타나요. 영상은 흐려지며 배경으로 남아요.
 */
export default function Showcase({ kind }: { kind: 'kiosk' | 'intercom' }) {
  const s = SCENES[kind];
  const [qs] = useSearchParams();
  const [ui, setUi] = useState(qs.get('skip') === '1');
  const vid = useRef<HTMLVideoElement>(null);
  const shown = useRef(ui);
  const done = () => { if (shown.current) return; shown.current = true; setUi(true); play('open'); };
  // 안전장치: 영상이 5초 안에 재생을 못 하면 넘어가고, 재생되면 영상 길이(배속 반영) + 1초 뒤엔 무조건 넘어가요
  const [limit, setLimit] = useState(5000);
  useEffect(() => { if (ui) return; const id = setTimeout(done, limit); return () => clearTimeout(id); }, [ui, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  // 인터폰 화면이 뜨면 다음 기기(키오스크) 걷기 영상을 미리 받아 둬요 → 넘어가자마자 재생
  useEffect(() => { if (ui && kind === 'intercom') prefetch(SCENES.kiosk.video); }, [ui, kind]);

  return (
    <div className="fixed inset-0 overflow-hidden bg-black" onClick={() => !ui && done()}>
      {/* 블렌더 영상 → 끝나면 흐린 배경 */}
      <motion.video ref={vid} src={s.video} poster={s.poster} autoPlay={!ui} muted playsInline onEnded={done} onError={done}
        onLoadedMetadata={(e) => { e.currentTarget.playbackRate = SPEED; }}
        onPlaying={(e) => { const d = e.currentTarget.duration; if (Number.isFinite(d) && d > 0) setLimit(((d - e.currentTarget.currentTime) / SPEED) * 1000 + 1000); }}
        className="absolute inset-0 h-full w-full object-cover will-change-transform"
        animate={{ scale: ui ? 1.06 : 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
      {/* 영상 위에 어둠 막만 올려요 (움직이는 흐림 필터는 버벅임의 주범이라 빼요) */}
      <motion.div className="pointer-events-none absolute inset-0 bg-[#06070c]" initial={{ opacity: ui ? 0.72 : 0 }} animate={{ opacity: ui ? 0.72 : 0 }} transition={{ duration: 0.5 }} />
      {/* 영화 같은 위·아래 띠 + 장소 자막 */}
      <AnimatePresence>
        {!ui && (
          <motion.div key="cine" className="pointer-events-none absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.4 } }}>
            <motion.div className="absolute inset-x-0 top-0 bg-black" initial={{ height: '14vh' }} animate={{ height: '7vh' }} transition={{ duration: 0.9, ease: 'easeOut' }} />
            <motion.div className="absolute inset-x-0 bottom-0 bg-black" initial={{ height: '14vh' }} animate={{ height: '7vh' }} transition={{ duration: 0.9, ease: 'easeOut' }} />
            <motion.div className="absolute bottom-[11vh] left-[5vw] text-white" initial={{ opacity: 0, x: -30 }} animate={{ opacity: [0, 1, 1, 0], x: 0 }}
              transition={{ duration: 2.2, times: [0, 0.15, 0.8, 1], delay: 0.1 }}>
              <p className="text-[clamp(14px,1.3vw,22px)] font-bold tracking-[0.3em] text-white/60">{s.place}</p>
              <p className="mt-2 text-[clamp(28px,3.4vw,60px)] font-bold">{s.title}</p>
            </motion.div>
            <p className="absolute bottom-[2.2vh] right-[3vw] text-[14px] text-white/40">화면을 누르면 건너뛰어요</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 실제 UI: 영상 속 화면 자리에서 커져 나오며 선명해져요 */}
      {ui && (
        <motion.div className="show-ui absolute inset-0" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
          {kind === 'kiosk' ? <Kiosk /> : <Intercom />}
        </motion.div>
      )}
    </div>
  );
}

/** 영상 파일을 브라우저 캐시에 미리 받아 둬요 (한 번만) */
export function prefetch(href: string) {
  if (document.head.querySelector(`link[data-prefetch="${href}"]`)) return;
  const l = document.createElement('link');
  l.rel = 'prefetch'; l.as = 'video'; l.href = href; l.dataset.prefetch = href;
  document.head.appendChild(l);
}
