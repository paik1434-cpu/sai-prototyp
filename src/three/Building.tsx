import { Canvas, useFrame } from '@react-three/fiber';
import { Edges, OrbitControls, OrthographicCamera } from '@react-three/drei';
import { LabelLayer, Projector, useLabelRefs, type Anchor } from './Labels';
import { useRef } from 'react';
import type { Mesh } from 'three';
import { FLOOR_DB } from '../store/mock';
import { dbColor } from '../lib/db';

const W = 6, D = 2.6, H = 0.46, GAP = 0.1;
const floors = Object.keys(FLOOR_DB).map(Number).sort((a, b) => a - b);

function Floor({ floor, hourIdx, selected, onSelect }: { floor: number; hourIdx: number; selected: boolean; onSelect: (f: number) => void }) {
  const db = FLOOR_DB[floor][hourIdx];
  const y = (floor - 1) * (H + GAP) + H / 2 + 0.5;
  const color = dbColor(db);
  return (
    <group position={[selected ? 0.35 : 0, y, 0]}>
      <mesh onClick={(e) => { e.stopPropagation(); onSelect(floor); }}>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={color} transparent opacity={selected ? 0.95 : 0.55} emissive={color} emissiveIntensity={selected ? 0.55 : 0.18} />
        <Edges color={selected ? '#ffffff' : '#0E0F11'} />
      </mesh>
      {/* 세대 구분선 — 세대 값은 공개하지 않고 층 평균만 칠함 */}
      {[-1.5, 0, 1.5].map((x) => (
        <mesh key={x} position={[x, 0, D / 2 + 0.001]}>
          <planeGeometry args={[0.04, H * 0.9]} />
          <meshBasicMaterial color="#0E0F11" />
        </mesh>
      ))}
    </group>
  );
}

function Lobby() {
  const ring = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = (clock.getElapsedTime() % 2) / 2;
    ring.current.scale.setScalar(0.6 + t * 1.4);
    (ring.current.material as { opacity: number }).opacity = 0.8 * (1 - t);
  });
  return (
    <group>
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[W, 0.5, D]} />
        <meshStandardMaterial color="#A9D3C1" transparent opacity={0.35} />
        <Edges color="#8FC7B1" />
      </mesh>
      <mesh ref={ring} position={[-1.8, 0.02, D / 2 + 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.26, 40]} />
        <meshBasicMaterial color="#8FC7B1" transparent />
      </mesh>
      <mesh position={[-1.8, 0.03, D / 2 + 0.6]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.13, 32]} />
        <meshBasicMaterial color="#8FC7B1" />
      </mesh>
    </group>
  );
}

/** 1F 패널: 7동 층별 평균 dB를 입체로 보는 '우리 동 소리 지도' */
export function Building({ hourIdx, selected, onSelect, zoom = 34 }: { hourIdx: number; selected: number; onSelect: (f: number) => void; zoom?: number }) {
  const refs = useLabelRefs();
  const db = FLOOR_DB[selected][hourIdx];
  const color = dbColor(db);
  const OFFSET = -3.4;
  const anchors: Anchor[] = [
    { id: 'floor', pos: [W / 2 + 1.6, OFFSET + (selected - 1) * (H + GAP) + H / 2 + 0.5, 0], node: (
      <div style={{ background: '#0E0F11', border: `2px solid ${color}`, borderRadius: 999, padding: '3px 12px', fontSize: 15, fontWeight: 700, color: '#fff' }}>
        {selected}F · <span style={{ color }}>{db}dB</span>
      </div>) },
    { id: 'here', pos: [-1.8, OFFSET - 0.2, D / 2 + 1.1], node: <div style={{ fontSize: 14, color: '#8FC7B1', fontWeight: 700 }}>지금 여기 · 1F</div> },
  ];
  return (
    <div className="relative h-full w-full">
    <Canvas resize={{ offsetSize: true, scroll: false }} dpr={[1, 2]} gl={{ antialias: true }} style={{ touchAction: 'none' }}>
      <OrthographicCamera makeDefault position={[12, 9, 12]} zoom={zoom} near={-100} far={200} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 12, 4]} intensity={1.2} />
      <group position={[0, -3.4, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[6.2, 64]} />
          <meshBasicMaterial color="#16181b" />
        </mesh>
        <gridHelper args={[12, 24, '#23262b', '#1b1d21']} />
        <Lobby />
        {floors.map((f) => <Floor key={f} floor={f} hourIdx={hourIdx} selected={selected === f} onSelect={onSelect} />)}
      </group>
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.7} maxPolarAngle={1.25} autoRotate autoRotateSpeed={0.5} target={[0, 0, 0]} />
      <Projector anchors={anchors} refs={refs} />
    </Canvas>
    <LabelLayer anchors={anchors} refs={refs} />
    </div>
  );
}
