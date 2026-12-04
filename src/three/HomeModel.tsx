import { Canvas, useFrame } from '@react-three/fiber';
import { Edges, OrbitControls, OrthographicCamera } from '@react-three/drei';
import { LabelLayer, Projector, useLabelRefs, type Anchor } from './Labels';
import { useRef, type ReactNode } from 'react';
import type { Group, Mesh } from 'three';
import { ROOM_LABEL, type Room } from '../store/mock';
import { dbColor } from '../lib/db';

type Rect = { x0: number; x1: number; z0: number; z1: number };
const ROOMS: Record<Room, Rect> = {
  living: { x0: -5, x1: 1, z0: -3.5, z1: 0.6 },
  kitchen: { x0: 1, x1: 5, z0: -3.5, z1: 0.6 },
  kids: { x0: -5, x1: -0.6, z0: 0.6, z1: 3.5 },
  master: { x0: -0.6, x1: 5, z0: 0.6, z1: 3.5 },
};
const center = (r: Rect): [number, number] => [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
const WALL_H = 1.1, T = 0.14;
const wallColor = '#2a2d33';

function Box({ p, s, c = wallColor, o = 1 }: { p: [number, number, number]; s: [number, number, number]; c?: string; o?: number }) {
  return (
    <mesh position={p}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} transparent={o < 1} opacity={o} />
    </mesh>
  );
}

function Walls() {
  const segs: [number, number, number, number][] = [
    // [x, z, w, d]
    [0, -3.5, 10.14, T], [0, 3.5, 10.14, T], [-5, 0, T, 7], [5, 0, T, 7],
    // 거실/주방 경계 (문 있음)
    [1, -2.6, T, 1.8], [1, 0.3, T, 0.6],
    // 가로 경계 (문 2개)
    [-3.9, 0.6, 2.2, T], [-1.2, 0.6, 1.2, T], [2.0, 0.6, 2.0, T], [4.4, 0.6, 1.2, T],
    // 아이방/안방 경계
    [-0.6, 2.2, T, 2.6],
  ];
  return <>{segs.map(([x, z, w, d], i) => <Box key={i} p={[x, WALL_H / 2, z]} s={[w, WALL_H, d]} />)}</>;
}

function Furniture() {
  const f = '#3b3f46', soft = '#4a4f57';
  return (
    <group>
      {/* 거실: 소파 · 러그 · TV */}
      <Box p={[-2.2, 0.25, -0.2]} s={[3, 0.5, 0.9]} c={soft} />
      <Box p={[-2.2, 0.55, 0.15]} s={[3, 0.5, 0.2]} c={soft} />
      <Box p={[-2.2, 0.03, -1.6]} s={[2.4, 0.04, 1.6]} c="#34373d" />
      <Box p={[-2.2, 0.5, -3.3]} s={[2.6, 0.9, 0.12]} c="#15171a" />
      {/* 주방: 아일랜드 · 식탁 */}
      <Box p={[3, 0.45, -3.05]} s={[3.6, 0.9, 0.7]} c={f} />
      <Box p={[3, 0.38, -1.1]} s={[1.8, 0.08, 1]} c={soft} />
      {[[2.3, -1.1], [3.7, -1.1]].map(([x, z]) => <Box key={x} p={[x, 0.2, z]} s={[0.4, 0.4, 0.4]} c={f} />)}
      {/* 아이방: 작은 침대 · 놀이 매트 · 블록 */}
      <Box p={[-4.1, 0.22, 2.6]} s={[1.4, 0.44, 1.6]} c={soft} />
      <Box p={[-2.2, 0.03, 1.9]} s={[1.8, 0.06, 1.4]} c="#3f5a50" />
      <Box p={[-2.4, 0.15, 1.8]} s={[0.22, 0.22, 0.22]} c="#F7B98F" />
      <Box p={[-2.0, 0.12, 2.1]} s={[0.18, 0.18, 0.18]} c="#C9B8F5" />
      {/* 안방: 침대 · 협탁 */}
      <Box p={[2.6, 0.25, 2.3]} s={[2.4, 0.5, 2.0]} c={soft} />
      <Box p={[2.6, 0.55, 3.2]} s={[2.4, 0.6, 0.15]} c={f} />
      <Box p={[4.2, 0.2, 3.0]} s={[0.5, 0.4, 0.5]} c={f} />
    </group>
  );
}

function RoomTile({ room, db, active, onPick }: { room: Room; db: number; active: boolean; onPick: (r: Room) => void }) {
  const r = ROOMS[room];
  const [cx, cz] = center(r);
  const color = dbColor(db);
  return (
    <group>
      <mesh position={[cx, 0.005, cz]} rotation={[-Math.PI / 2, 0, 0]} onClick={(e) => { e.stopPropagation(); onPick(room); }}>
        <planeGeometry args={[r.x1 - r.x0 - 0.1, r.z1 - r.z0 - 0.1]} />
        <meshBasicMaterial color={color} transparent opacity={active ? 0.55 : 0.28} />
      </mesh>
      {active && (
        <mesh position={[cx, WALL_H / 2, cz]}>
          <boxGeometry args={[r.x1 - r.x0 - 0.1, WALL_H, r.z1 - r.z0 - 0.1]} />
          <meshBasicMaterial color={color} transparent opacity={0.08} />
          <Edges color={color} />
        </mesh>
      )}
    </group>
  );
}

/** 위층에서 내려오는 소리 방향 (진동 센서 2개로 추정) */
function FromAbove({ at }: { at: Room }) {
  const g = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (g.current) g.current.position.y = 3.1 + Math.sin(clock.getElapsedTime() * 2.4) * 0.15;
  });
  const [cx, cz] = center(ROOMS[at]);
  return (
    <group position={[cx + 0.6, 0, cz - 1.2]}>
      <mesh position={[0, 3.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.8, 3.4]} />
        <meshBasicMaterial color="#F6C7A9" transparent opacity={0.12} />
        <Edges color="#F7B98F" />
      </mesh>
      <group ref={g}>
        <mesh rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.34, 0.6, 24]} />
          <meshStandardMaterial color="#FF8A3D" emissive="#FF8A3D" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 0.8, 12]} />
          <meshStandardMaterial color="#FF8A3D" emissive="#FF8A3D" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </group>
  );
}

/** 소리가 나는 곳에서 퍼지는 링 (위층 자기 소리 확인) */
function Ripple({ at, color }: { at: Room; color: string }) {
  const rings = [useRef<Mesh>(null), useRef<Mesh>(null)];
  useFrame(({ clock }) => {
    rings.forEach((r, i) => {
      if (!r.current) return;
      const t = ((clock.getElapsedTime() + i) % 2) / 2;
      r.current.scale.setScalar(0.4 + t * 2.2);
      (r.current.material as { opacity: number }).opacity = 0.9 * (1 - t);
    });
  });
  const [cx, cz] = center(ROOMS[at]);
  return (
    <group position={[cx - 0.8, 0.03, cz - 0.6]}>
      {rings.map((r, i) => (
        <mesh key={i} ref={r} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.5, 0.6, 48]} />
          <meshBasicMaterial color={color} transparent />
        </mesh>
      ))}
    </group>
  );
}

export function HomeModel({ dbs, active, onPick, mode, children }: {
  dbs: Record<Room, number>; active: Room; onPick: (r: Room) => void; mode: 'upstairs' | 'downstairs' | 'neighbor'; children?: ReactNode;
}) {
  const loudest = (Object.keys(dbs) as Room[]).reduce((a, b) => (dbs[a] >= dbs[b] ? a : b));
  const refs = useLabelRefs();
  const oy = mode === 'upstairs' ? -1.2 : -2;
  const anchors: Anchor[] = (Object.keys(ROOMS) as Room[]).map((room) => {
    const [cx, cz] = center(ROOMS[room]);
    const color = dbColor(dbs[room]);
    const on = room === active;
    return {
      id: room, pos: [cx, oy + WALL_H + 0.4, cz] as [number, number, number],
      node: (
        <div style={{ background: on ? color : '#0E0F11', color: on ? '#0E0F11' : '#fff', border: `2px solid ${color}`, borderRadius: 999, padding: '4px 14px', fontSize: 18, fontWeight: 700 }}>
          {ROOM_LABEL[room]} <span className="num">{dbs[room]}dB</span>
        </div>
      ),
    };
  });
  if (mode !== 'upstairs' && dbs[loudest] > 39) {
    const [cx, cz] = center(ROOMS[loudest]);
    anchors.push({ id: 'dir', pos: [cx + 0.6, oy + 4.5, cz - 1.2], node: (
      <div style={{ background: '#2C2B29', border: '2px solid #F7B98F', color: '#F7B98F', borderRadius: 999, padding: '4px 14px', fontSize: 18, fontWeight: 700 }}>
        {mode === 'downstairs' ? '위쪽 72%' : '위쪽 54% · 옆쪽 31%'}
      </div>
    ) });
  }
  return (
    <div className="relative h-full w-full">
    <Canvas resize={{ offsetSize: true, scroll: false }} dpr={[1, 2]} gl={{ antialias: true }} style={{ touchAction: 'none' }}>
      <OrthographicCamera makeDefault position={[11, 12, 13]} zoom={mode === 'upstairs' ? 50 : 44} near={-100} far={200} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 14, 6]} intensity={1.3} />
      <directionalLight position={[-8, 6, -4]} intensity={0.35} color="#C9B8F5" />
      <group position={[0, oy, 0]}>
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[10.6, 0.24, 7.6]} />
          <meshStandardMaterial color="#1a1c20" />
          <Edges color="#33363c" />
        </mesh>
        {(Object.keys(ROOMS) as Room[]).map((r) => <RoomTile key={r} room={r} db={dbs[r]} active={active === r} onPick={onPick} />)}
        <Walls />
        <Furniture />
        {mode === 'upstairs' && dbs[loudest] > 45 && <Ripple at={loudest} color={dbColor(dbs[loudest])} />}
        {mode !== 'upstairs' && dbs[loudest] > 39 && <FromAbove at={loudest} />}
        {children}
      </group>
      <OrbitControls enableZoom={false} enablePan={false} minPolarAngle={0.55} maxPolarAngle={1.2} minAzimuthAngle={-0.2} maxAzimuthAngle={1.6} />
      <Projector anchors={anchors} refs={refs} />
    </Canvas>
    <LabelLayer anchors={anchors} refs={refs} />
    </div>
  );
}
