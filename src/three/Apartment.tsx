import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Edges, OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { Vector3, type Mesh } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { LabelLayer, Projector, useLabelRefs, type Anchor } from './Labels';
import { FLOOR_DB } from '../store/mock';
import { dbColor } from '../lib/db';

/** 7동: 1층 로비 + 2~12층, 층마다 4세대(1~4호 라인). 가로로 나란히 */
const FLOORS = 12, LINES = 4;
const UW = 1.5, UD = 2.8, UH = 0.5, GAP = 0.08, FH = UH + GAP;
const TOTAL_W = LINES * UW;
const floorY = (f: number) => (f - 1) * FH + UH / 2;
const lineX = (l: number) => (l - 2.5) * UW; // l: 1..4

export type View = { floor: number | null; line: number | null };

/** 카메라 목표 (층 · 호수에 따라 날아가듯 이동) */
function goalFor(v: View, zoomK: number): { pos: Vector3; target: Vector3 } {
  if (v.floor && v.line) {
    const t = new Vector3(lineX(v.line), floorY(v.floor), 0);
    return { target: t, pos: t.clone().add(new Vector3(1.6, 1.2, 4.2).multiplyScalar(zoomK)) };
  }
  if (v.floor) {
    const t = new Vector3(0, floorY(v.floor), 0);
    return { target: t, pos: t.clone().add(new Vector3(5, 2.4, 9).multiplyScalar(zoomK)) };
  }
  const t = new Vector3(0, 3.1, 0);
  return { target: t, pos: t.clone().add(new Vector3(12, 7, 19).multiplyScalar(zoomK)) };
}

function Rig({ view, zoomK, kick }: { view: View; zoomK: number; kick: number }) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const fly = useRef(true);
  const goal = useMemo(() => goalFor(view, zoomK), [view, zoomK]);
  // 보기 · 확대가 바뀌거나 '처음으로'를 누르면 다시 날아간다
  useEffect(() => { fly.current = true; }, [goal, kick]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || !fly.current) return;
    const k = 1 - Math.exp(-dt * 3.2);
    camera.position.lerp(goal.pos, k);
    c.target.lerp(goal.target, k);
    c.update();
    if (camera.position.distanceTo(goal.pos) < 0.04 && c.target.distanceTo(goal.target) < 0.04) fly.current = false;
  });
  return (
    <OrbitControls
      ref={controls} makeDefault enablePan={false} enableDamping dampingFactor={0.1}
      minDistance={2.5} maxDistance={40} minPolarAngle={0.4} maxPolarAngle={1.5}
      onStart={() => { fly.current = false; }}
    />
  );
}

function Unit({ floor, line, hourIdx, view, mine, onPick }: {
  floor: number; line: number; hourIdx: number; view: View; mine: boolean; onPick: (f: number, l: number) => void;
}) {
  const db = FLOOR_DB[floor]?.[hourIdx] ?? 31;
  const color = dbColor(db);
  const onFloor = view.floor === floor;
  const dim = view.floor !== null && !onFloor;
  const sel = view.floor === floor && view.line === line;
  const mesh = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (!mine || !mesh.current) return;
    (mesh.current.material as unknown as { emissiveIntensity: number }).emissiveIntensity = 0.5 + Math.sin(clock.getElapsedTime() * 3) * 0.3;
  });
  return (
    <mesh
      ref={mesh} position={[lineX(line), floorY(floor), 0]}
      onClick={(e) => { e.stopPropagation(); onPick(floor, line); }}
    >
      <boxGeometry args={[UW - GAP, UH, UD]} />
      <meshStandardMaterial
        color={mine ? '#C9B8F5' : color} transparent opacity={dim ? 0.12 : sel ? 0.95 : onFloor ? 0.8 : 0.6}
        emissive={mine ? '#C9B8F5' : color} emissiveIntensity={sel ? 0.7 : 0.2}
      />
      <Edges color={sel ? '#ffffff' : '#0E0F11'} />
      {/* 창문 띠 */}
      {!dim && (
        <mesh position={[0, 0.02, UD / 2 + 0.002]}>
          <planeGeometry args={[UW * 0.6, UH * 0.45]} />
          <meshBasicMaterial color="#0E0F11" transparent opacity={0.55} />
        </mesh>
      )}
    </mesh>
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
      <mesh position={[0, UH / 2, 0]}>
        <boxGeometry args={[TOTAL_W, UH, UD]} />
        <meshStandardMaterial color="#A9D3C1" transparent opacity={0.35} />
        <Edges color="#8FC7B1" />
      </mesh>
      <mesh ref={ring} position={[-1.8, 0.02, UD / 2 + 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.26, 40]} />
        <meshBasicMaterial color="#8FC7B1" transparent />
      </mesh>
      <mesh position={[-1.8, 0.03, UD / 2 + 0.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.13, 32]} />
        <meshBasicMaterial color="#8FC7B1" />
      </mesh>
    </group>
  );
}

/**
 * 3D 아파트 — 층 · 호수를 누르면 카메라가 그 자리로 날아가요.
 * 끌어서 돌리고, 모아 쥐거나 +/- 로 확대 · 축소해요.
 * 공용(1층 패널)에서는 세대를 가리지 않고 층 평균만 칠하고, 인터폰에서는 우리 집(mine)만 표시해요.
 */
export function Apartment({ hourIdx, view, onView, mine, onEnterUnit, showLines = false }: {
  hourIdx: number; view: View; onView: (v: View) => void;
  mine?: { floor: number; line: number }; onEnterUnit?: () => void; showLines?: boolean;
}) {
  const refs = useLabelRefs();
  const [zoomK, setZoomK] = useState(1);
  const [kick, setKick] = useState(0);
  const floors = useMemo(() => Array.from({ length: FLOORS - 1 }, (_, i) => i + 2), []);
  const pick = (f: number, l: number) => {
    if (mine && f === mine.floor && l === mine.line) {
      if (view.floor === f && view.line === l) onEnterUnit?.();
      else onView({ floor: f, line: l });
      return;
    }
    onView({ floor: f, line: showLines ? l : null });
  };

  const anchors: Anchor[] = [];
  if (view.floor) {
    const db = FLOOR_DB[view.floor]?.[hourIdx] ?? 31;
    anchors.push({
      id: 'floor', pos: [TOTAL_W / 2 + 0.7, floorY(view.floor) + 0.2, 0],
      node: (
        <div style={{ background: '#0E0F11', border: `2px solid ${dbColor(db)}`, borderRadius: 999, padding: '3px 12px', fontSize: 15, fontWeight: 700, color: '#fff' }}>
          {view.floor}F · <span style={{ color: dbColor(db) }}>{db}dB</span>
        </div>),
    });
  }
  if (mine) {
    anchors.push({
      id: 'mine', pos: [lineX(mine.line), floorY(mine.floor) + 0.55, 0],
      node: <div style={{ background: '#C9B8F5', color: '#0E0F11', borderRadius: 999, padding: '2px 12px', fontSize: 15, fontWeight: 700 }}>우리 집 {mine.floor}0{mine.line}호</div>,
    });
  }
  anchors.push({ id: 'here', pos: [-1.8, 0, UD / 2 + 1.2], node: <div style={{ fontSize: 14, color: '#8FC7B1', fontWeight: 700 }}>지금 여기 · 1F</div> });

  return (
    <div className="relative h-full w-full">
      <Canvas resize={{ offsetSize: true, scroll: false }} dpr={[1, 2]} gl={{ antialias: true }} style={{ touchAction: 'none' }}
        onPointerMissed={() => onView({ floor: null, line: null })}>
        <PerspectiveCamera makeDefault fov={32} position={[12, 10, 19]} near={0.1} far={200} />
        <ambientLight intensity={0.9} />
        <directionalLight position={[6, 14, 8]} intensity={1.2} />
        <directionalLight position={[-8, 5, -4]} intensity={0.35} color="#C9B8F5" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <circleGeometry args={[10, 64]} />
          <meshBasicMaterial color="#16181b" />
        </mesh>
        <gridHelper args={[20, 40, '#23262b', '#1b1d21']} />
        <Lobby />
        {floors.map((f) =>
          Array.from({ length: LINES }, (_, i) => (
            <Unit key={`${f}-${i}`} floor={f} line={i + 1} hourIdx={hourIdx} view={view}
              mine={!!mine && mine.floor === f && mine.line === i + 1} onPick={pick} />
          )),
        )}
        <Rig view={view} zoomK={zoomK} kick={kick} />
        <Projector anchors={anchors} refs={refs} />
      </Canvas>
      <LabelLayer anchors={anchors} refs={refs} />
      <div className="absolute bottom-3 right-3 flex flex-col gap-2">
        {[
          { icon: <Plus size={20} />, label: '확대', fn: () => setZoomK((z) => Math.max(0.35, z * 0.75)) },
          { icon: <Minus size={20} />, label: '축소', fn: () => setZoomK((z) => Math.min(2, z / 0.75)) },
          { icon: <RotateCcw size={18} />, label: '처음으로', fn: () => { setZoomK(1); setKick((k) => k + 1); onView({ floor: null, line: null }); } },
        ].map((b) => (
          <button key={b.label} aria-label={b.label} onClick={b.fn}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-card text-white">{b.icon}</button>
        ))}
      </div>
    </div>
  );
}
