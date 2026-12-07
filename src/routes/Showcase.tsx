import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Kiosk from './Kiosk';
import Intercom from './Intercom';
import { play } from '../lib/sfx';

const BASE = import.meta.env.BASE_URL;
/** 걷기 영상 재생 속도 (1 = 원래 속도). 답답하지 않게 빠르게 */
const SPEED = 1.8;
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
  const done = () => { if (!ui) { setUi(true); play('open'); } };
  useEffect(() => { const id = setTimeout(done, 6000); return () => clearTimeout(id); }); // 영상이 안 열려도 넘어가요

  return (
    <div className="fixed inset-0 overflow-hidden bg-black" onClick={() => !ui && done()}>
      {/* 블렌더 영상 → 끝나면 흐린 배경 */}
      <motion.video ref={vid} src={s.video} poster={s.poster} autoPlay={!ui} muted playsInline onEnded={done} onError={done}
        onLoadedMetadata={(e) => { e.currentTarget.playbackRate = SPEED; }}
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
