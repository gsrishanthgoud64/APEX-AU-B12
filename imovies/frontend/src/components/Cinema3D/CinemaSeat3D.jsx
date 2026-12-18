import React, { useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

const cushionGeo = new THREE.BoxGeometry(0.68, 0.14, 0.62);
const backrestGeo = new THREE.BoxGeometry(0.66, 0.72, 0.14);
const headrestGeo = new THREE.BoxGeometry(0.46, 0.2, 0.15);
const armrestGeo = new THREE.BoxGeometry(0.09, 0.08, 0.56);
const pedestalGeo = new THREE.CylinderGeometry(0.08, 0.12, 0.32, 10);

export default function CinemaSeat3D({ seat, position, isSelected, onToggle }) {
  const [hovered, setHovered] = useState(false);
  const pointerDownPos = useRef(null);

  const isOccupied = seat.status === 'occupied';
  const isBalcony = seat.section === 'balcony' || String(seat.rowLabel).startsWith('BAL');
  const isGoldTier = seat.category === 'vip' || seat.category === 'premium' || isBalcony;

  const tierLabel = isBalcony
    ? 'BALCONY (PREMIUM)'
    : seat.category === 'vip'
    ? 'VIP GOLD'
    : seat.category === 'premium'
    ? 'PREMIUM'
    : 'STANDARD';

  const colors = useMemo(() => {
    if (isSelected) {
      return { main: '#176BFF', emissive: '#318BFF', emissiveIntensity: 0.6 };
    }
    if (isOccupied) {
      return { main: '#475569', emissive: '#000000', emissiveIntensity: 0 };
    }
    if (seat.category === 'vip') {
      return {
        main: hovered ? '#FBBF24' : '#F59E0B',
        emissive: hovered ? '#F59E0B' : '#78350F',
        emissiveIntensity: hovered ? 0.44 : 0.16,
      };
    }
    if (seat.category === 'premium' || isBalcony) {
      return {
        main: hovered ? '#FBBF24' : '#D97706',
        emissive: hovered ? '#D97706' : '#451A03',
        emissiveIntensity: hovered ? 0.38 : 0.14,
      };
    }
    return {
      main: hovered ? '#EF4444' : '#DC2626',
      emissive: hovered ? '#DC2626' : '#450A0A',
      emissiveIntensity: hovered ? 0.35 : 0.08,
    };
  }, [isSelected, isOccupied, seat.category, isBalcony, hovered]);

  const scale = hovered && !isOccupied ? 1.07 : isSelected ? 1.04 : 1;

  function handlePointerDown(e) {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerUp(e) {
    e.stopPropagation();
    if (!pointerDownPos.current) return;
    const dist = Math.hypot(
      e.clientX - pointerDownPos.current.x,
      e.clientY - pointerDownPos.current.y
    );
    pointerDownPos.current = null;
    if (dist < 6 && !isOccupied) {
      onToggle?.(seat);
    }
  }

  return (
    <group
      position={position}
      scale={[scale, scale, scale]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = isOccupied ? 'not-allowed' : 'pointer';
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    >
      <mesh geometry={pedestalGeo} position={[0, 0.16, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
      </mesh>

      <mesh geometry={cushionGeo} position={[0, 0.36, 0.04]} castShadow receiveShadow>
        <meshStandardMaterial
          color={colors.main}
          emissive={colors.emissive}
          emissiveIntensity={colors.emissiveIntensity}
          roughness={0.55}
          metalness={0.12}
        />
      </mesh>

      <mesh
        geometry={backrestGeo}
        position={[0, 0.74, 0.3]}
        rotation={[-0.14, 0, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={colors.main}
          emissive={colors.emissive}
          emissiveIntensity={colors.emissiveIntensity}
          roughness={0.5}
          metalness={0.12}
        />
      </mesh>

      <mesh geometry={headrestGeo} position={[0, 1.13, 0.34]} rotation={[-0.12, 0, 0]} castShadow>
        <meshStandardMaterial
          color={isGoldTier && !isSelected && !isOccupied ? '#FBBF24' : colors.main}
          emissive={colors.emissive}
          emissiveIntensity={colors.emissiveIntensity * 0.8}
          roughness={0.45}
        />
      </mesh>

      <mesh geometry={armrestGeo} position={[-0.37, 0.56, 0.04]} castShadow>
        <meshStandardMaterial color="#0F172A" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh geometry={armrestGeo} position={[0.37, 0.56, 0.04]} castShadow>
        <meshStandardMaterial color="#0F172A" roughness={0.4} metalness={0.3} />
      </mesh>

      {hovered && (
        <Html position={[0, 1.55, 0]} center distanceFactor={12} style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(5, 7, 13, 0.94)',
              border: '1px solid rgba(49, 139, 255, 0.5)',
              borderRadius: 10,
              padding: '6px 10px',
              color: '#FFFFFF',
              fontSize: '12px',
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontWeight: 700 }}>
              Seat {seat.seatCode} • {tierLabel}
            </div>
            <div style={{ color: isOccupied ? '#94A3B8' : '#318BFF', fontWeight: 600 }}>
              {isOccupied
                ? 'Occupied'
                : isSelected
                ? `Selected • ₹${seat.price} INR`
                : `Available • ₹${seat.price} INR`}
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}
