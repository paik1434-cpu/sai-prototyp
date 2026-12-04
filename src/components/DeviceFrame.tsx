import { useEffect, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';

type Kind = 'panel' | 'intercom' | 'phone' | 'desktop';
const BEZEL: Record<Kind, number> = { panel: 28, intercom: 36, phone: 14, desktop: 0 };

/** 기준 크기의 화면을 가운데 두고 창 크기에 맞춰 scale. ?frame=0이면 화면만 렌더 */
export function DeviceFrame({ width, height, kind, label, children }: {
  width: number; height: number; kind: Kind; label?: string; children: ReactNode;
}) {
  const [params] = useSearchParams();
  const bare = params.get('frame') === '0';
  useEffect(() => {
    document.documentElement.classList.toggle('flat', params.get('glass') === '0');
  }, [params]);
  const bezel = bare ? 0 : BEZEL[kind];
  const outerW = width + bezel * 2;
  const outerH = height + bezel * 2 + (bare || kind !== 'desktop' ? 0 : 36);
  const pad = bare ? 0 : 48;
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () => setScale(Math.min((window.innerWidth - pad) / outerW, (window.innerHeight - pad - (bare ? 0 : 28)) / outerH));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [outerW, outerH, pad, bare]);

  const frameClass: Record<Kind, string> = {
    panel: 'rounded-[40px] bg-[#17191c] border border-[#33363c] device-bezel',
    intercom: 'rounded-[44px] bg-[#e9e6e1] border border-[#cfcac2]',
    phone: 'rounded-[56px] bg-[#111214] border border-[#2d3035] device-bezel',
    desktop: 'rounded-[14px] bg-[#d9d4cc] border border-[#c4beb4]',
  };
  const screenRadius: Record<Kind, number> = { panel: 16, intercom: 18, phone: 44, desktop: 0 };

  return (
    <div className={`fixed inset-0 flex flex-col items-center justify-center overflow-hidden ${bare ? 'bg-black' : 'bg-[#0a0b0c]'}`}>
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
      {!bare && label && <p className="mt-3 text-[13px] text-[#6d7076]">{label} · 기준 {width}×{height} · <a className="underline" href={`#${location.hash.slice(1).split('?')[0]}?frame=0`}>화면만 보기</a></p>}
    </div>
  );
}
