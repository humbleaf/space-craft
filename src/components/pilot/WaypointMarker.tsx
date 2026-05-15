'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { usePilotRefs } from './pilot-context';

export default function WaypointMarker() {
  const { refs } = usePilotRefs();
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const mesh = meshRef.current;
    const wp = refs.current.waypointWorld ?? refs.current.waypoint;
    if (!mesh) return;
    if (!wp) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    mesh.position.copy(wp);
    const s = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.2;
    mesh.scale.setScalar(s);
  });

  return (
    <mesh ref={meshRef} visible={false}>
      <sphereGeometry args={[2.5, 16, 16]} />
      <meshBasicMaterial color="#00e5ff" transparent opacity={0.55} wireframe />
    </mesh>
  );
}
