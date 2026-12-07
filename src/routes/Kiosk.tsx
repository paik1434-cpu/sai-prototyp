import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DeviceFrame } from '../components/DeviceFrame';
import { FacadeStage } from '../components/FacadeStage';
import { GlassUnitView, WINDOW_VIDEO } from '../components/GlassUnitView';
import { GlassDock } from '../components/GlassDock';
import { icon3d } from '../components/ReportFlow';
import { SaiMark } from '../components/SaiLogo';
import { useBackHandler } from '../lib/nav';
import { play } from '../lib/sfx';
import { CareSheet, CounselSheet, FloorSheet, PostSheet } from '../components/KioskSheets';
import { FLOOR_HOURS } from '../store/mock';
import { useSai } from '../store/useSaiStore';
import { Hand, Users } from 'lucide-react';
import { guideOn, markBubblesSeen } from '../lib/guide';

type Sheet = null | 'floor' | 'post' | 'care' | 'counsel';

/** 1F 엘리베이터 키오스크 — 블렌더 렌더 아파트 → 호수 줌인 → 그 집의 시간대별 dB · 사이포스트 */
export default function Kiosk() {
  return (
    <DeviceFrame width={1080} height={1620} kind="panel" label="1F 엘리베이터 키오스크">
      <KioskScreen />
    </DeviceFrame>
  );
}

function KioskScreen() {
  const [hourIdx, setHourIdx] = useState(3);
  const [qs] = useSearchParams();
  const [sel, setSel] = useState<string | null>(qs.get('unit'));
  const [open, setOpen] = useState<string | null>(qs.get('unit')); // 줌인이 끝나 집 화면이 열린 호수
  const [sheet, setSheet] = useState<Sheet>((qs.get('sheet') as Sheet) || null);
  // 하늘에서 날아 들어오는 첫 장면: 한 세션에 한 번 (?fly=1 이면 항상)
  const [flyOnce] = useState(() => { try { const again = qs.get('fly') === '1'; const seen = sessionStorage.getItem('sai-fly') === '1'; sessionStorage.setItem('sai-fly', '1'); return again || (!seen && !qs.get('sheet') && !qs.get('auto')); } catch { return false; } });
  const back = () => { setOpen(null); setSel(null); };
  // 시연: 주소에 ?auto=702 를 붙이면 1.5초 뒤 저절로 그 창을 눌러 줌인 → 집 안으로 들어가요
  // 창을 누르면 멈춘 사진 줌 없이 바로 블렌더 영상(집 들어가기)이 떠요
  const enter = (u: string | null) => { setSel(u); setOpen(u); };
  useEffect(() => { const u = qs.get('auto'); if (!u) return; const id = setTimeout(() => { play('zoom'); enter(u); }, 1500); return () => clearTimeout(id); }, [qs]);
  useBackHandler(!!open || !!sel, back);
  useBackHandler(!!sheet, () => setSheet(null));
  // 배려시간에 함께하면 정면 창문마다 말풍선 (층마다 하나, 열을 엇갈려서 겹치지 않게 · 우리 집 702 포함)
  const joined = useSai((s) => s.careTimes.find((c) => c.joinedBy.includes('702')));
  const bubbleUnits = joined ? Array.from({ length: 11 }, (_, i) => 12 - i).map((f, i) => (f === 7 ? '702' : `${f}0${[1, 3, 2, 4][i % 4]}`)).slice(0, Math.min(11, joined.count)) : [];
  useEffect(() => { if (joined && !sheet) { const ids = bubbleUnits.map((_, i) => setTimeout(() => play('pop'), 300 + i * 120)); if (guideOn()) ids.push(setTimeout(markBubblesSeen, 2600)); return () => ids.forEach(clearTimeout); } }, [!!joined, sheet]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="stage-dark relative h-full w-full overflow-hidden text-white">
      <FacadeStage hourIdx={hourIdx} selected={sel} onSelect={enter} onOpen={setOpen} fit={[0.15, 0.795]} zoom={12} instant floors intro={flyOnce} bubbles={joined && !sheet ? { units: bubbleUnits, label: joined.label } : undefined} />
      {/* 영상을 미리 받아 두어 누르는 즉시 재생돼요 */}
      {!open && <video src={WINDOW_VIDEO} preload="auto" muted playsInline aria-hidden className="pointer-events-none absolute h-px w-px opacity-0" />}
      {/* 상단 바 */}
      <header data-guide="k-head" className={`kiosk-chrome glass-ink absolute left-10 ${open || sel ? "pointer-events-none opacity-0 -translate-y-6" : ""} transition-all duration-500 right-10 top-10 flex items-center justify-between rounded-[32px] border border-white/15 px-8 py-5`}>
        <div className="flex items-center gap-5">
          <SaiMark size={84} />
          <div>
          <p className="text-[34px] font-bold leading-tight">{open ? `${open}호` : '7동 소리 지도'}</p>
          <p className="mt-1 flex items-center gap-4 text-[20px] text-white/65"><span className="flex items-center gap-1.5 font-bold text-[#8FC7B1]"><Users size={20} /> 공용</span>{!open && <span className="flex items-center gap-1.5"><Hand size={20} /> 창문을 누르면 그 층이 열려요</span>}</p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-[22px]">
          {[['#8FC7B1', '조용'], ['#F7B98F', '조금'], ['#FF8A3D', '크게']].map(([c, l]) => (
            <span key={l} className="flex items-center gap-2"><span className="h-4 w-4 rounded-full" style={{ background: c }} />{l}</span>
          ))}
          <span className="num text-[28px] font-bold text-sub">21:42</span>
        </div>
      </header>

      {/* 앞면 안내 + 시간 선택 */}
      <AnimatePresence>
        {!sel && (
          <motion.div key="front" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="kiosk-chrome absolute inset-x-10 bottom-[225px] flex flex-col items-center gap-5">
            <div className="glass-ink flex gap-3 rounded-full border border-white/15 p-2.5" role="radiogroup" aria-label="시간">
              {FLOOR_HOURS.map((h, i) => (
                <motion.button key={h} data-guide={`k-hour-${i}`} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)} whileTap={{ scale: 0.9 }}
                  className={`num relative rounded-full px-8 py-3 text-[28px] font-bold ${i === hourIdx ? 'text-screen' : 'text-white/60'}`}>
                  {i === hourIdx && <motion.span layoutId="k-hour" transition={{ type: 'spring', stiffness: 320, damping: 28 }} className="absolute inset-0 rounded-full bg-white" />}
                  <span className="relative">{h}시</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 집 화면 */}
      <AnimatePresence>
        {open && <GlassUnitView key={open} unit={open} hourIdx={hourIdx} setHourIdx={setHourIdx} onBack={back} />}
      </AnimatePresence>

      {/* 하단 독 */}
      <div className="kiosk-chrome absolute inset-x-0 bottom-12 z-20 flex justify-center">
        <GlassDock items={[
          { id: 'home', label: '우리 동', icon: <D n="map" />, active: !open, onClick: back },
          { id: 'floor', label: '오늘 층별', icon: <D n="status" />, onClick: () => setSheet('floor') },
          { id: 'post', label: '사이포스트', icon: <D n="post" />, onClick: () => setSheet('post') },
          { id: 'care', label: '배려시간', icon: <D n="care" />, onClick: () => setSheet('care') },
          { id: 'counsel', label: '상담 안내', icon: <D n="counsel" />, onClick: () => setSheet('counsel') },
        ]} />
      </div>


      <AnimatePresence>
        {sheet === 'floor' && <FloorSheet key="floor" onClose={() => setSheet(null)} onPost={() => setSheet('post')} />}
        {sheet === 'post' && <PostSheet key="post" onClose={() => setSheet(null)} />}
        {sheet === 'care' && <CareSheet key="care" onClose={() => setSheet(null)} />}
        {sheet === 'counsel' && <CounselSheet key="counsel" onClose={() => setSheet(null)} />}
      </AnimatePresence>
    </div>
  );
}

function D({ n }: { n: string }) {
  return <img src={icon3d(n)} alt="" draggable={false} className="pointer-events-none h-[70%] w-[70%] object-contain" />;
}
