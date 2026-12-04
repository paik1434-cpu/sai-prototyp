import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode, type RefObject } from 'react';
import { Vector3 } from 'three';

export type Anchor = { id: string; pos: [number, number, number]; node: ReactNode };
type Refs = RefObject<Map<string, HTMLDivElement>>;

export function useLabelRefs() {
  return useRef(new Map<string, HTMLDivElement>());
}

/** Canvas 안: 3D 좌표를 화면 좌표로 바꿔 라벨 DOM을 옮긴다 */
export function Projector({ anchors, refs }: { anchors: Anchor[]; refs: Refs }) {
  const v = useRef(new Vector3()).current;
  useFrame(({ camera, size }) => {
    for (const a of anchors) {
      const el = refs.current?.get(a.id);
      if (!el) continue;
      v.set(...a.pos).project(camera);
      el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px) translate(-50%, -50%)`;
      el.style.opacity = '1';
    }
  });
  return null;
}

/** Canvas 밖: 라벨 DOM 층 */
export function LabelLayer({ anchors, refs }: { anchors: Anchor[]; refs: Refs }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {anchors.map((a) => (
        <div
          key={a.id}
          ref={(el) => { if (el) refs.current?.set(a.id, el); else refs.current?.delete(a.id); }}
          style={{ position: 'absolute', left: 0, top: 0, opacity: 0, whiteSpace: 'nowrap' }}
        >
          {a.node}
        </div>
      ))}
    </div>
  );
}
