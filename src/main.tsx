
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import './styles/index.css';
import Launcher from './routes/Launcher';
import Panel from './routes/Panel';
import Intercom from './routes/Intercom';
import AppMobile from './routes/AppMobile';
import Office from './routes/Office';
import Demo from './routes/Demo';
import Kiosk from './routes/Kiosk';
import Showcase from './routes/Showcase';
import { installSfx } from './lib/sfx';

installSfx();

createRoot(document.getElementById('root')!).render(
  <>
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <Routes>
          <Route path="/" element={<Launcher />} />
          <Route path="/kiosk" element={<Kiosk />} />
          <Route path="/panel" element={<Panel />} />
          <Route path="/intercom/:unit" element={<Intercom />} />
          <Route path="/app" element={<AppMobile />} />
          <Route path="/office" element={<Office />} />
          <Route path="/demo" element={<Demo />} />
          <Route path="/show/kiosk" element={<Showcase kind="kiosk" />} />
          <Route path="/show/intercom/:unit" element={<Showcase kind="intercom" />} />
        </Routes>
      </HashRouter>
    </MotionConfig>
  </>,
);
