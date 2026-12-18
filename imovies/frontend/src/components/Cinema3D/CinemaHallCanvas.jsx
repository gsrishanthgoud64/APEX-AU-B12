import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RotateCcw, ZoomIn, ZoomOut, Compass } from 'lucide-react';
import Auditorium3D from './Auditorium3D';

const CAMERA_PRESETS = {
  front: { label: 'Front View', position: [0, 7.2, 16.5], target: [0, 2.6, -1.5] },
  balcony: { label: 'Balcony View', position: [0, 7.8, 11.4], target: [0, 3.8, -9.5] },
  back: { label: 'Back View', position: [0, 7.2, -9.5], target: [0, 3.2, 4.5] },
  left: { label: 'Left View', position: [-17.5, 7.2, 2.5], target: [0, 2.8, 1.5] },
  right: { label: 'Right View', position: [17.5, 7.2, 2.5], target: [0, 2.8, 1.5] },
  top: { label: 'Overview', position: [0, 18.5, 8.5], target: [0, 2.0, 0.5] },
};

function CameraRig({ presetRequest, zoomDelta, onClearPreset }) {
  const controlsRef = useRef(null);
  const { camera } = useThree();
  const desiredPos = useRef(null);
  const desiredTarget = useRef(null);

  useEffect(() => {
    if (!presetRequest) return;
    const preset = CAMERA_PRESETS[presetRequest.key];
    if (preset) {
      desiredPos.current = new THREE.Vector3(...preset.position);
      desiredTarget.current = new THREE.Vector3(...preset.target);
    }
  }, [presetRequest]);

  useEffect(() => {
    if (!zoomDelta || !controlsRef.current) return;
    const target = controlsRef.current.target;
    const offset = camera.position.clone().sub(target);
    const nextLength = THREE.MathUtils.clamp(offset.length() + zoomDelta.delta, 6, 33);
    offset.setLength(nextLength);
    desiredPos.current = target.clone().add(offset);
    desiredTarget.current = target.clone();
  }, [zoomDelta, camera]);

  useFrame((_, delta) => {
    if (!desiredPos.current || !controlsRef.current) return;
    const alpha = Math.min(1, delta * 5.5);
    camera.position.lerp(desiredPos.current, alpha);
    if (desiredTarget.current) {
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
    }
    controlsRef.current.update();

    if (camera.position.distanceTo(desiredPos.current) < 0.08) {
      desiredPos.current = null;
      desiredTarget.current = null;
      onClearPreset?.();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 2.6, -1.0]}
      enableDamping
      dampingFactor={0.07}
      enablePan={false}
      enableZoom
      minDistance={6}
      maxDistance={35}
      minAzimuthAngle={-Infinity}
      maxAzimuthAngle={Infinity}
      minPolarAngle={0.18}
      maxPolarAngle={Math.PI * 0.48}
      touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      onStart={() => {
        desiredPos.current = null;
        desiredTarget.current = null;
      }}
    />
  );
}

export default function CinemaHallCanvas({
  seats,
  rowsLayout,
  selectedSeatCodes,
  onToggleSeat,
  movieTitle,
  screenPosterUrl,
}) {
  const [presetRequest, setPresetRequest] = useState(null);
  const [zoomDelta, setZoomDelta] = useState(null);
  const [activePreset, setActivePreset] = useState('front');

  function triggerPreset(key) {
    setActivePreset(key);
    setPresetRequest({ key, ts: Date.now() });
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: 'min(72vh, 640px)',
        minHeight: 430,
        borderRadius: 20,
        overflow: 'hidden',
        background: 'radial-gradient(circle at 50% 20%, #0E1B36, #05070D)',
        border: '1px solid rgba(49, 139, 255, 0.32)',
        boxShadow: '0 22px 60px rgba(0, 0, 0, 0.6)',
      }}
    >
      <Canvas shadows dpr={[1, 2]} camera={{ position: [0, 7.2, 16.5], fov: 52 }}>
        <color attach="background" args={['#05070D']} />
        <fog attach="fog" args={['#05070D', 26, 56]} />

        <ambientLight intensity={0.5} color="#A6C8FF" />
        <hemisphereLight intensity={0.45} color="#318BFF" groundColor="#05070D" />
        <directionalLight
          position={[8, 16, 12]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[0, 5.5, -10.5]} intensity={2.0} distance={26} color="#60A5FA" />
        <pointLight position={[0, 8.2, 7.5]} intensity={1.25} distance={22} color="#FBBF24" />

        <Auditorium3D
          seats={seats}
          rowsLayout={rowsLayout}
          selectedSeatCodes={selectedSeatCodes}
          onToggleSeat={onToggleSeat}
          movieTitle={movieTitle}
          screenPosterUrl={screenPosterUrl}
        />

        <CameraRig
          presetRequest={presetRequest}
          zoomDelta={zoomDelta}
          onClearPreset={() => setPresetRequest(null)}
        />
      </Canvas>

      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 14,
          right: 14,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          pointerEvents: 'none',
          flexWrap: 'wrap',
        }}
      >
        <div
          className="badge"
          style={{ background: 'rgba(5, 7, 13, 0.82)', backdropFilter: 'blur(10px)', pointerEvents: 'auto' }}
        >
          <Compass size={14} color="#318BFF" /> Drag 360° • Scroll / pinch zoom • Tap Lower or Balcony seats
        </div>

        <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          <button type="button" className="btn btn-secondary" style={miniBtnStyle} onClick={() => setZoomDelta({ delta: -3, ts: Date.now() })} title="Zoom In">
            <ZoomIn size={16} />
          </button>
          <button type="button" className="btn btn-secondary" style={miniBtnStyle} onClick={() => setZoomDelta({ delta: 3, ts: Date.now() })} title="Zoom Out">
            <ZoomOut size={16} />
          </button>
          <button type="button" className="btn btn-secondary" style={miniBtnStyle} onClick={() => triggerPreset('front')} title="Reset Camera">
            <RotateCcw size={16} />
          </button>
        </div>
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 14,
          left: 14,
          right: 14,
          display: 'flex',
          justifyContent: 'center',
          gap: 8,
          flexWrap: 'wrap',
          pointerEvents: 'none',
        }}
      >
        {Object.entries(CAMERA_PRESETS).map(([key, item]) => (
          <button
            key={key}
            type="button"
            onClick={() => triggerPreset(key)}
            className={`chip ${activePreset === key ? 'active' : ''}`}
            style={{ pointerEvents: 'auto', padding: '6px 13px', fontSize: '0.8rem', backdropFilter: 'blur(8px)' }}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const miniBtnStyle = {
  padding: '7px 10px',
  borderRadius: 10,
  background: 'rgba(5, 7, 13, 0.82)',
  backdropFilter: 'blur(8px)',
};
