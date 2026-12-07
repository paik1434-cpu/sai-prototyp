import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, House } from 'lucide-react';
import { goBack } from '../lib/nav';
import { useGuide } from '../lib/guide';
import { GuideLayer, GUIDE_BAR_H } from './GuideLayer';

type Kind = 'panel' | 'intercom' | 'phone' | 'desktop';
const BEZEL: Record<Kind, number> = { panel: 28, intercom: 36, phone: 14, desktop: 0 };

/** 기준 크기의 화면을 가운데 두고 창 크기에 맞춰 scale. ?frame=0이면 화면만 렌더 */
export function DeviceFrame({ width, height, kind, label, children }: {
  width: number; height: number; kind: Kind; label?: string; children: ReactNode;
}) {
  const [params] = useSearchParams();
  const bare = params.get('frame') === '0';
  const navigate = useNavigate();
  const showNav = params.get('nav') !== '0';
  const bezel = bare ? 0 : BEZEL[kind];
  const outerW = width + bezel * 2;
  const outerH = height + bezel * 2 + (bare || kind !== 'desktop' ? 0 : 36);
  const pad = bare ? 0 : 48;
  const [scale, setScale] = useState(1);
  const guide = useGuide().on;
  const reserve = guide ? GUIDE_BAR_H : 0; // 시연 가이드 바 자리

  useEffect(() => {
    const fit = () => setScale(Math.min((window.innerWidth - pad) / outerW, (window.innerHeight - pad - (bare ? 0 : 28) - reserve) / outerH));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [outerW, outerH, pad, bare, reserve]);

  const frameClass: Record<Kind, string> = {
    panel: 'rounded-[40px] bg-[#17191c] border border-[#33363c] device-bezel',
    intercom: 'rounded-[44px] bg-[#e9e6e1] border border-[#cfcac2]',
    phone: 'rounded-[56px] bg-[#111214] border border-[#2d3035] device-bezel',
    desktop: 'rounded-[14px] bg-[#d9d4cc] border border-[#c4beb4]',
  };
  const screenRadius: Record<Kind, number> = { panel: 16, intercom: 18, phone: 44, desktop: 0 };

  return (
    <div className={`fixed inset-0 flex flex-col items-center justify-center overflow-hidden ${bare ? 'bg-black' : 'bg-[#0a0b0c]'}`} style={{ paddingBottom: reserve }}>
      {showNav && (
        <nav aria-label="화면 이동" className={`fixed left-4 top-4 z-50 flex gap-2 ${bare ? 'opacity-60 hover:opacity-100' : ''}`}>
          <button data-sfx="back" onClick={() => goBack(navigate)} className="glass flex items-center gap-1 rounded-full border border-white/20 py-2 pl-2 pr-4 text-[15px] font-bold text-white"><ChevronLeft size={20} />이전 화면</button>
          <button data-sfx="back" onClick={() => navigate('/')} className="glass flex items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-[15px] font-bold text-white"><House size={17} />홈</button>
        </nav>
      )}
      <div style={{ width: outerW * scale, height: outerH * scale }}>
        <div
          className={bare ? '' : frameClass[kind]}
          style={{ width: outerW, height: outerH, transform: `scale(${scale})`, transformOrigin: 'top left', padding: bezel, position: 'relative' }}
        >
          {!bare && kind === 'desktop' && (
            <div className="flex h-9 items-center gap-2 px-4">
              <span className="h-3 w-3 rounded-full bg-[#e46a5a]" />
              <span className="h-3 w-3 rounded-full bg-[#e5b74c]" />
              <span className="h-3 w-3 rounded-full bg-[#72b96a]" />
              <span className="ml-4 text-[14px] text-[#6b6660]">office.sai.local</span>
            </div>
          )}
          <div
            className="relative overflow-hidden"
            style={{ width, height, borderRadius: bare ? 0 : screenRadius[kind] }}
          >
            {children}
          </div>
          {!bare && kind === 'intercom' && (
            <div className="absolute bottom-[10px] left-1/2 h-[6px] w-[120px] -translate-x-1/2 rounded-full bg-[#cfcac2]" />
          )}
        </div>
      </div>
      {!bare && !guide && label && <p className="mt-3 text-[13px] text-[#6d7076]">{label} · 기준 {width}×{height} · <a className="underline" href={`#${location.hash.slice(1).split('?')[0]}?frame=0`}>화면만 보기</a></p>}
      <GuideLayer />
    </div>
  );
}
