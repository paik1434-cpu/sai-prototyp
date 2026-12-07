import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import './styles/index.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { installSfx } from './lib/sfx';
import { initLite, isLite, onLite } from './lib/lite';
import { useEffect, useState } from 'react';

// 화면마다 따로 불러와요 — 처음 여는 속도가 빨라지고, 안 쓰는 화면 코드는 받지 않아요
const Launcher = lazy(() => import('./routes/Launcher'));
const Panel = lazy(() => import('./routes/Panel'));
const Intercom = lazy(() => import('./routes/Intercom'));
const AppMobile = lazy(() => import('./routes/AppMobile'));
const Office = lazy(() => import('./routes/Office'));
const Demo = lazy(() => import('./routes/Demo'));
const Kiosk = lazy(() => import('./routes/Kiosk'));
const Showcase = lazy(() => import('./routes/Showcase'));
const Webtoon = lazy(() => import('./routes/Webtoon'));

installSfx();
initLite();

/** 가벼운 모드면 움직임(이동 · 크기 변화)을 줄이고 투명도 변화만 남겨요 */
function Motion({ children }: { children: React.ReactNode }) {
  const [lite, setLite] = useState(isLite());
  useEffect(() => onLite(setLite), []);
  return <MotionConfig reducedMotion={lite ? 'always' : 'user'}>{children}</MotionConfig>;
}

const Loading = () => <div className="fixed inset-0 bg-[#07080d]" />;

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <Motion>
      <HashRouter>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Launcher />} />
            <Route path="/kiosk" element={<Kiosk />} />
            <Route path="/panel" element={<Panel />} />
            <Route path="/intercom/:unit" element={<Intercom />} />
            <Route path="/app" element={<AppMobile />} />
            <Route path="/office" element={<Office />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="/show/kiosk" element={<Showcase key="kiosk" kind="kiosk" />} />
            <Route path="/show/intercom/:unit" element={<Showcase key="intercom" kind="intercom" />} />
            <Route path="/webtoon" element={<Webtoon />} />
            <Route path="*" element={<Launcher />} />
          </Routes>
        </Suspense>
      </HashRouter>
    </Motion>
  </ErrorBoundary>,
);
