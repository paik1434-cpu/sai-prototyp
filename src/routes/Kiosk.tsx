import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { DeviceFrame } from '../components/DeviceFrame';
import { FacadeStage } from '../components/FacadeStage';
import { GlassUnitView } from '../components/GlassUnitView';
import { GlassDock } from '../components/GlassDock';
import { ReportFlow, icon3d } from '../components/ReportFlow';
import { SaiMark } from '../components/SaiLogo';
import { useBackHandler } from '../lib/nav';
import { play } from '../lib/sfx';
import { PanelScreen } from './Panel';
import { FLOOR_HOURS } from '../store/mock';

type Sheet = null | 'panel';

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
  const [sheet, setSheet] = useState<Sheet>(null);
  const [report, setReport] = useState(qs.get('report') === '1');
  useBackHandler(report, () => setReport(false));
  const back = () => { setOpen(null); setSel(null); };
  // 시연: 주소에 ?auto=702 를 붙이면 1.5초 뒤 저절로 그 창을 눌러 줌인 → 집 안으로 들어가요
  useEffect(() => { const u = qs.get('auto'); if (!u) return; const id = setTimeout(() => { play('zoom'); setSel(u); }, 1500); return () => clearTimeout(id); }, [qs]);
  useBackHandler(!!open || !!sel, back);
  useBackHandler(!!sheet, () => setSheet(null));
  return (
    <div className="stage-dark relative h-full w-full overflow-hidden text-white">
      <FacadeStage hourIdx={hourIdx} selected={sel} onSelect={setSel} onOpen={setOpen} fit={[0.15, 0.795]} zoom={12} />
      {/* 상단 바 */}
      <header className={`glass-ink absolute left-10 ${open || sel ? "pointer-events-none opacity-0 -translate-y-6" : ""} transition-all duration-500 right-10 top-10 flex items-center justify-between rounded-[32px] border border-white/15 px-8 py-5`}>
        <div className="flex items-center gap-5">
          <SaiMark size={84} />
          <div>
          <p className="text-[22px] font-bold text-lavender">사이 · 7동 엘리베이터 홀</p>
          <p className="text-[30px] font-bold">{open ? `${open}호` : '우리 동 소리 지도'}</p>
          {!open && <p className="text-[20px] text-white/60">창문을 누르면 그 집으로 줌인 · 크기(dB)만 보여요</p>}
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
          <motion.div key="front" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-x-10 bottom-[225px] flex flex-col items-center gap-5">
            <div className="glass-ink flex gap-3 rounded-full border border-white/15 p-2.5" role="radiogroup" aria-label="시간">
              {FLOOR_HOURS.map((h, i) => (
                <motion.button key={h} role="radio" aria-checked={i === hourIdx} onClick={() => setHourIdx(i)} whileTap={{ scale: 0.9 }}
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
      <div className="absolute inset-x-0 bottom-12 z-20 flex justify-center">
        <GlassDock items={[
          { id: 'home', label: '우리 동', icon: <D n="map" />, active: !open, onClick: back },
          { id: 'report', label: '소음 신고', icon: <D n="report" />, onClick: () => setReport(true) },
          { id: 'post', label: '사이포스트', icon: <D n="post" />, onClick: () => setSheet('panel') },
          { id: 'care', label: '배려시간', icon: <D n="care" />, onClick: () => setSheet('panel') },
          { id: 'counsel', label: '상담 안내', icon: <D n="counsel" />, onClick: () => setSheet('panel') },
        ]} />
      </div>

      <AnimatePresence>{report && <ReportFlow onClose={() => setReport(false)} />}</AnimatePresence>

      <AnimatePresence>
        {sheet && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ scale: 0.92, y: 30 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
              className="relative overflow-hidden rounded-[44px] border border-white/20 bg-[#0E0F11]" style={{ width: 448 * 2, height: 668 * 2 }}>
              <div style={{ width: 448, height: 668, transform: 'scale(2)', transformOrigin: 'top left' }}><PanelScreen /></div>
              <button data-sfx="back" onClick={() => setSheet(null)} aria-label="닫기" className="glass absolute right-5 top-5 flex h-14 w-14 items-center justify-center rounded-full"><X size={30} /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function D({ n }: { n: string }) {
  return <img src={icon3d(n)} alt="" draggable={false} className="pointer-events-none h-[82%] w-[82%] object-contain drop-shadow-[0_10px_14px_rgba(0,0,0,0.4)]" />;
}
