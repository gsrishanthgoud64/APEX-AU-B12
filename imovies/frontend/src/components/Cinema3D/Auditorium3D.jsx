import React, { useEffect, useMemo, useState } from 'react';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import CinemaSeat3D from './CinemaSeat3D';

function buildPosterScreenTexture(movieTitle, posterUrl) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');

  const drawFallback = () => {
    const grad = ctx.createLinearGradient(0, 0, 1280, 720);
    grad.addColorStop(0, '#0C1B3A');
    grad.addColorStop(1, '#176BFF');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 88px Outfit, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText('SCREEN', 640, 260);
    ctx.font = '700 42px Outfit, sans-serif';
    ctx.fillStyle = '#93C5FD';
    ctx.fillText(movieTitle.toUpperCase(), 640, 410);
    ctx.font = '600 24px Outfit, sans-serif';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('IMOVIES • 360° AUDITORIUM & BALCONY', 640, 520);
  };

  drawFallback();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  if (posterUrl) {
    const img = new Image();
    if (/^https?:\/\//i.test(posterUrl)) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      try {
        ctx.fillStyle = '#05070D';
        ctx.fillRect(0, 0, 1280, 720);

        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.drawImage(img, 0, 0, 1280, 720);
        ctx.restore();

        const ratio = Math.min(1200 / img.width, 640 / img.height);
        const drawW = img.width * ratio;
        const drawH = img.height * ratio;
        ctx.drawImage(img, (1280 - drawW) / 2, (720 - drawH) / 2 - 14, drawW, drawH);

        const barGrad = ctx.createLinearGradient(0, 560, 0, 720);
        barGrad.addColorStop(0, 'rgba(5,7,13,0)');
        barGrad.addColorStop(1, 'rgba(5,7,13,0.94)');
        ctx.fillStyle = barGrad;
        ctx.fillRect(0, 560, 1280, 160);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 38px Outfit, sans-serif';
        ctx.fillText(movieTitle.toUpperCase(), 640, 650);
        ctx.fillStyle = '#318BFF';
        ctx.font = '700 20px Outfit, sans-serif';
        ctx.fillText('IMOVIES SCREEN • NOW BOOKING SEATS', 640, 690);
        tex.needsUpdate = true;
      } catch {
        drawFallback();
        tex.needsUpdate = true;
      }
    };
    img.src = posterUrl;
  }

  return tex;
}

export default function Auditorium3D({
  seats = [],
  rowsLayout = [],
  selectedSeatCodes = [],
  onToggleSeat,
  movieTitle = 'IMOVIES DOLBY ATMOS',
  screenPosterUrl = '',
}) {
  const selectedSet = useMemo(() => new Set(selectedSeatCodes), [selectedSeatCodes]);
  const [screenTexture, setScreenTexture] = useState(null);

  useEffect(() => {
    const tex = buildPosterScreenTexture(movieTitle, screenPosterUrl);
    setScreenTexture(tex);
    return () => tex.dispose();
  }, [movieTitle, screenPosterUrl]);

  const { lowerRows, balconyRows } = useMemo(() => {
    const map = new Map();
    seats.forEach((seat) => {
      if (!map.has(seat.rowLabel)) map.set(seat.rowLabel, []);
      map.get(seat.rowLabel).push(seat);
    });

    const lower = [];
    const balcony = [];
    Array.from(map.entries()).forEach(([rowLabel, rowSeats]) => {
      const sorted = [...rowSeats].sort((a, b) => a.seatNumber - b.seatNumber);
      const layoutInfo = rowsLayout.find((r) => r.rowLabel === rowLabel);
      const item = {
        rowLabel,
        aisleAfter: layoutInfo?.aisleAfter || [5, Math.max(5, sorted.length - 5)],
        seats: sorted,
      };
      const isBal = sorted[0]?.section === 'balcony' || String(rowLabel).startsWith('BAL');
      if (isBal) balcony.push(item);
      else lower.push(item);
    });

    return { lowerRows: lower, balconyRows: balcony };
  }, [seats, rowsLayout]);

  const lowerSpacingZ = 1.3;
  const lowerStepY = 0.36;
  const lowerStartZ = -6.5;

  const balStartZ = 6.8;
  const balSpacingZ = 1.48;
  const balBaseY = 4.95;
  const balStepY = 0.48;

  const speakerZPositions = [-4.2, 0.8, 5.8, 10.8];

  function renderRow(row, yBase, zPos, rowSpacingZ, isBalcony) {
    const unitW = 0.9;
    const gapW = 0.72;
    const gapCount = row.aisleAfter.filter((idx) => idx < row.seats.length).length;
    const totalW = (row.seats.length - 1) * unitW + gapCount * gapW;

    let accGap = 0;
    const seatCoords = row.seats.map((seat, idx) => {
      if (idx > 0 && row.aisleAfter.includes(idx)) accGap += gapW;
      return { seat, x: -totalW / 2 + idx * unitW + accGap };
    });

    const platformW = Math.max(21.2, totalW + 2.8);
    const riserHeight = isBalcony ? 0.42 : Math.max(0.08, yBase + 0.08);
    const riserY = isBalcony ? yBase - 0.18 : yBase / 2;

    return (
      <group key={row.rowLabel}>
        <mesh position={[0, riserY, zPos]} receiveShadow castShadow={isBalcony}>
          <boxGeometry args={[platformW, riserHeight, rowSpacingZ + 0.05]} />
          <meshStandardMaterial color={isBalcony ? '#131F38' : '#0D1629'} roughness={0.84} />
        </mesh>

        <mesh position={[0, yBase + 0.04, zPos - rowSpacingZ / 2 + 0.04]}>
          <boxGeometry args={[platformW - 0.8, 0.035, 0.06]} />
          <meshStandardMaterial
            color={isBalcony || row.seats[0]?.category === 'vip' ? '#F59E0B' : '#318BFF'}
            emissive={isBalcony || row.seats[0]?.category === 'vip' ? '#F59E0B' : '#176BFF'}
            emissiveIntensity={1.1}
          />
        </mesh>

        {/* Side Stairs */}
        <mesh position={[-platformW / 2 - 0.7, isBalcony ? yBase - 0.18 : yBase / 2 + 0.05, zPos]} receiveShadow>
          <boxGeometry args={[1.2, isBalcony ? 0.42 : Math.max(0.12, yBase + 0.14), rowSpacingZ]} />
          <meshStandardMaterial color="#111C32" roughness={0.8} />
        </mesh>
        <mesh position={[platformW / 2 + 0.7, isBalcony ? yBase - 0.18 : yBase / 2 + 0.05, zPos]} receiveShadow>
          <boxGeometry args={[1.2, isBalcony ? 0.42 : Math.max(0.12, yBase + 0.14), rowSpacingZ]} />
          <meshStandardMaterial color="#111C32" roughness={0.8} />
        </mesh>

        {/* Row Labels */}
        <Text position={[-platformW / 2 + 0.45, yBase + 0.48, zPos]} fontSize={0.36} color={isBalcony ? '#FCD34D' : '#318BFF'} anchorX="center" anchorY="middle">
          {row.rowLabel}
        </Text>
        <Text position={[platformW / 2 - 0.45, yBase + 0.48, zPos]} fontSize={0.36} color={isBalcony ? '#FCD34D' : '#318BFF'} anchorX="center" anchorY="middle">
          {row.rowLabel}
        </Text>

        {seatCoords.map(({ seat, x }) => (
          <CinemaSeat3D
            key={seat.seatCode}
            seat={seat}
            position={[x, yBase + 0.04, zPos]}
            isSelected={selectedSet.has(seat.seatCode)}
            onToggle={onToggleSeat}
          />
        ))}
      </group>
    );
  }

  return (
    <group>
      {/* Auditorium Floor & Front Carpet */}
      <mesh position={[0, -0.15, 2.5]} receiveShadow>
        <boxGeometry args={[28, 0.3, 36]} />
        <meshStandardMaterial color="#070B14" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.01, -9.8]} receiveShadow>
        <boxGeometry args={[24, 0.04, 6.2]} />
        <meshStandardMaterial color="#0B1426" roughness={0.8} />
      </mesh>

      {/* Left & Right Acoustic Side Walls */}
      <mesh position={[-13.8, 6.4, 2.5]} receiveShadow>
        <boxGeometry args={[0.4, 13.5, 36]} />
        <meshStandardMaterial color="#0B1220" roughness={0.78} />
      </mesh>
      <mesh position={[13.8, 6.4, 2.5]} receiveShadow>
        <boxGeometry args={[0.4, 13.5, 36]} />
        <meshStandardMaterial color="#0B1220" roughness={0.78} />
      </mesh>

      {/* Acoustic Wall Ribs & Blue Sconces */}
      {[-10, -5, 0, 5, 10, 15].map((zPos) => (
        <group key={zPos}>
          <mesh position={[-13.5, 5.8, zPos]}>
            <boxGeometry args={[0.18, 9.5, 0.3]} />
            <meshStandardMaterial color="#111C32" emissive="#176BFF" emissiveIntensity={0.45} />
          </mesh>
          <mesh position={[13.5, 5.8, zPos]}>
            <boxGeometry args={[0.18, 9.5, 0.3]} />
            <meshStandardMaterial color="#111C32" emissive="#176BFF" emissiveIntensity={0.45} />
          </mesh>
        </group>
      ))}

      {/* 2 Side EXIT Doors (Left & Right Side Walls) */}
      {[-1, 1].map((sideSign) => (
        <group
          key={`exit-${sideSign}`}
          position={[sideSign * 13.55, 0, -8.4]}
          rotation={[0, sideSign === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
        >
          <mesh position={[0, 1.5, 0]}>
            <boxGeometry args={[2.5, 3.0, 0.16]} />
            <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.4} />
          </mesh>
          {[-0.58, 0.58].map((dx) => (
            <group key={dx}>
              <mesh position={[dx, 1.42, 0.02]}>
                <boxGeometry args={[1.08, 2.78, 0.2]} />
                <meshStandardMaterial color="#0F172A" roughness={0.6} />
              </mesh>
              <mesh position={[dx, 1.25, 0.15]}>
                <boxGeometry args={[0.82, 0.09, 0.12]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.8} roughness={0.2} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 3.35, 0.08]}>
            <boxGeometry args={[1.25, 0.44, 0.18]} />
            <meshStandardMaterial color="#16A34A" emissive="#22C55E" emissiveIntensity={0.95} />
          </mesh>
          <Text position={[0, 3.35, 0.19]} fontSize={0.26} color="#FFFFFF" anchorX="center" anchorY="middle">
            EXIT
          </Text>
          <pointLight position={[0, 3.1, 0.7]} intensity={1.1} distance={7} color="#22C55E" />
        </group>
      ))}

      {/* 8 Surround Speakers Mounted on Left & Right Side Walls (4 Left + 4 Right) */}
      {[-1, 1].map((sideSign) =>
        speakerZPositions.map((zPos) => (
          <group
            key={`spk-${sideSign}-${zPos}`}
            position={[sideSign * 13.28, 6.25, zPos]}
            rotation={[0.22, sideSign === -1 ? Math.PI / 2 : -Math.PI / 2, 0]}
          >
            <mesh position={[0, 0, -0.32]}>
              <boxGeometry args={[0.18, 0.35, 0.32]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.62, 1.05, 0.48]} />
              <meshStandardMaterial color="#0F172A" roughness={0.45} metalness={0.35} />
            </mesh>
            <mesh position={[0, -0.16, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.22, 0.22, 0.06, 20]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.16, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.17, 0.08, 0.07, 20]} />
              <meshStandardMaterial color="#020617" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.24, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.06, 16]} />
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.42, 0.25]}>
              <boxGeometry args={[0.08, 0.04, 0.04]} />
              <meshStandardMaterial color="#318BFF" emissive="#318BFF" emissiveIntensity={1.8} />
            </mesh>
          </group>
        ))
      )}

      {/* Back Wall, Projection Booth & Ceiling */}
      <mesh position={[0, 6.4, 20.2]} receiveShadow>
        <boxGeometry args={[28, 13.5, 0.5]} />
        <meshStandardMaterial color="#09101E" roughness={0.82} />
      </mesh>
      <mesh position={[0, 9.8, 19.7]}>
        <boxGeometry args={[5.5, 1.6, 0.6]} />
        <meshStandardMaterial color="#05070D" emissive="#176BFF" emissiveIntensity={0.38} />
      </mesh>
      <mesh position={[0, 9.8, 19.3]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.3, 0.3, 16]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#318BFF" emissiveIntensity={2.2} />
      </mesh>
      <mesh position={[0, 13.0, 2.5]}>
        <boxGeometry args={[28, 0.4, 36]} />
        <meshStandardMaterial color="#05070D" roughness={0.9} />
      </mesh>

      {/* Cinema Screen Displaying Movie Poster */}
      <group position={[0, 5.1, -13.6]}>
        <mesh>
          <boxGeometry args={[18.8, 8.8, 0.3]} />
          <meshStandardMaterial color="#05070D" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[18.2, 8.2, 0.18]} />
          <meshStandardMaterial color="#176BFF" emissive="#318BFF" emissiveIntensity={0.65} />
        </mesh>
        {screenTexture && (
          <mesh position={[0, 0, 0.2]}>
            <planeGeometry args={[17.6, 7.6]} />
            <meshStandardMaterial
              map={screenTexture}
              emissive="#1E3A8A"
              emissiveIntensity={0.24}
              roughness={0.35}
            />
          </mesh>
        )}
      </group>

      {/* Lower Deck Rows (A-J) */}
      {lowerRows.map((row, idx) =>
        renderRow(row, idx * lowerStepY, lowerStartZ + idx * lowerSpacingZ, lowerSpacingZ, false)
      )}

      {/* Elevated Balcony Deck & Balcony Premium Seats */}
      {balconyRows.length > 0 && (
        <group>
          <mesh
            position={[0, balBaseY - 0.36, balStartZ + (balconyRows.length - 1) * 0.74]}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[24.2, 0.38, balconyRows.length * balSpacingZ + 2.8]} />
            <meshStandardMaterial color="#0B1426" roughness={0.72} metalness={0.2} />
          </mesh>

          <mesh position={[0, balBaseY + 0.18, balStartZ - 1.1]}>
            <boxGeometry args={[23.8, 0.72, 0.08]} />
            <meshStandardMaterial color="#93C5FD" transparent opacity={0.25} roughness={0.1} metalness={0.4} />
          </mesh>

          <mesh position={[0, balBaseY + 0.56, balStartZ - 1.1]}>
            <boxGeometry args={[24.0, 0.08, 0.14]} />
            <meshStandardMaterial color="#F59E0B" emissive="#D97706" emissiveIntensity={0.55} />
          </mesh>

          <Text
            position={[0, balBaseY - 0.36, balStartZ - 1.4]}
            rotation={[0, Math.PI, 0]}
            fontSize={0.36}
            color="#FCD34D"
            anchorX="center"
            anchorY="middle"
          >
            BALCONY • PREMIUM SEATS
          </Text>

          {[-11.6, 11.6].map((px) => (
            <mesh key={px} position={[px, (balBaseY - 0.2) / 2, balStartZ - 0.4]}>
              <cylinderGeometry args={[0.22, 0.26, balBaseY - 0.2, 14]} />
              <meshStandardMaterial color="#1E293B" metalness={0.5} roughness={0.4} />
            </mesh>
          ))}

          {balconyRows.map((row, bIdx) =>
            renderRow(
              row,
              balBaseY + bIdx * balStepY,
              balStartZ + bIdx * balSpacingZ,
              balSpacingZ,
              true
            )
          )}
        </group>
      )}
    </group>
  );
}
