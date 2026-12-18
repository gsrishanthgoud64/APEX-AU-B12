import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  AlertCircle,
  Film,
  Image as ImageIcon,
} from 'lucide-react';

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function FeaturedVideoPlayer({
  src = import.meta.env.VITE_FEATURED_VIDEO_URL || '/videos/imovies-featured.mp4',
  title = 'IMOVIES Featured Experience',
  subtitle = 'YOUR CINEMA. YOUR EXPERIENCE.',
  autoPlayMuted = true,
  aspectRatio = '16 / 9',
  onShowPoster = null,
}) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(autoPlayMuted);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setHasError(false);
    setIsLoading(true);
    setCurrentTime(0);
    setDuration(0);
  }, [src]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !autoPlayMuted) return;

    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          setIsPlaying(true);
          setIsLoading(false);
        })
        .catch(() => {
          setIsPlaying(false);
          setIsLoading(false);
        });
    }
  }, [src, autoPlayMuted]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video || hasError) return;
    if (video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
  }

  function handleVolumeChange(e) {
    const val = Number(e.target.value);
    setVolume(val);
    const video = videoRef.current;
    if (video) {
      video.volume = val;
      const mutedNow = val === 0;
      video.muted = mutedNow;
      setIsMuted(mutedNow);
    }
  }

  function handleSeek(e) {
    const targetTime = Number(e.target.value);
    const video = videoRef.current;
    if (video && Number.isFinite(targetTime)) {
      video.currentTime = targetTime;
      setCurrentTime(targetTime);
    }
  }

  function toggleFullscreen() {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio,
        borderRadius: isFullscreen ? 0 : 22,
        overflow: 'hidden',
        background: 'linear-gradient(145deg, #070C18, #0B1426)',
        border: isFullscreen ? 'none' : '1px solid rgba(49, 139, 255, 0.32)',
        boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65), 0 0 40px rgba(23, 107, 255, 0.16)',
      }}
    >
      <video
        ref={videoRef}
        src={src}
        playsInline
        muted={isMuted}
        loop
        preload="metadata"
        onLoadStart={() => setIsLoading(true)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setIsLoading(false);
        }}
        onCanPlay={() => setIsLoading(false)}
        onWaiting={() => setIsLoading(true)}
        onPlaying={() => {
          setIsLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        onError={() => {
          setIsLoading(false);
          setHasError(true);
        }}
        onClick={togglePlay}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: hasError ? 'none' : 'block',
          cursor: 'pointer',
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(5,7,13,0.45) 0%, transparent 32%, transparent 62%, rgba(5,7,13,0.92) 100%)',
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 16,
          left: 18,
          right: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          zIndex: 4,
        }}
      >
        <span className="badge" style={{ backdropFilter: 'blur(12px)' }}>
          <Film size={14} /> IMOVIES FEATURED • 16:9 HD
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {onShowPoster && (
            <button
              type="button"
              onClick={onShowPoster}
              className="btn btn-secondary"
              style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'rgba(5,7,13,0.82)' }}
            >
              <ImageIcon size={14} /> Show Poster
            </button>
          )}
          <span
            style={{
              fontSize: '0.78rem',
              color: '#A6B0C3',
              background: 'rgba(5, 7, 13, 0.72)',
              padding: '5px 10px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            {title}
          </span>
        </div>
      </div>

      {isLoading && !hasError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            background: 'rgba(5, 7, 13, 0.55)',
            pointerEvents: 'none',
          }}
        >
          <div className="spinner" />
          <span style={{ color: '#A6B0C3', fontSize: '0.9rem' }}>Loading featured video...</span>
        </div>
      )}

      {hasError && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            textAlign: 'center',
            background:
              'radial-gradient(circle at center, rgba(23,107,255,0.16), rgba(5,7,13,0.96))',
          }}
        >
          <AlertCircle size={40} color="#318BFF" style={{ marginBottom: 12 }} />
          <h3 style={{ margin: '0 0 8px', fontSize: '1.15rem' }}>
            Featured Video File Not Found at {src}
          </h3>
          <p style={{ margin: '0 0 12px', maxWidth: 520, color: '#A6B0C3', fontSize: '0.92rem' }}>
            Place <code style={{ color: '#FFFFFF' }}>lv_0_20261215112131.mp4</code> into{' '}
            <code style={{ color: '#318BFF' }}>frontend/public/videos/imovies-featured.mp4</code>{' '}
            or upload a video in Admin Dashboard.
          </p>
          {onShowPoster ? (
            <button type="button" onClick={onShowPoster} className="btn btn-primary">
              <ImageIcon size={16} /> View Movie Poster
            </button>
          ) : (
            <span className="badge">{subtitle}</span>
          )}
        </div>
      )}

      {!hasError && (!isPlaying || isMuted) && !isLoading && (
        <button
          type="button"
          onClick={() => {
            if (!isPlaying) togglePlay();
            else if (isMuted) toggleMute();
          }}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: !isPlaying ? '18px 26px' : '11px 18px',
            borderRadius: 999,
            border: '1px solid rgba(255, 255, 255, 0.35)',
            background: 'rgba(23, 107, 255, 0.88)',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '0.98rem',
            cursor: 'pointer',
            boxShadow: '0 14px 40px rgba(23, 107, 255, 0.55)',
            backdropFilter: 'blur(10px)',
          }}
        >
          {!isPlaying ? (
            <>
              <Play size={22} fill="#FFFFFF" /> Play Video
            </>
          ) : (
            <>
              <Volume2 size={18} /> Tap for Sound
            </>
          )}
        </button>
      )}

      {!hasError && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '12px 18px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            background: 'linear-gradient(180deg, transparent, rgba(5, 7, 13, 0.92))',
          }}
        >
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            aria-label="Video progress"
            style={{
              width: '100%',
              accentColor: '#318BFF',
              cursor: 'pointer',
              height: 5,
              background: `linear-gradient(to right, #318BFF ${progressPct}%, rgba(255,255,255,0.22) ${progressPct}%)`,
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <button type="button" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'} style={controlBtnStyle}>
                {isPlaying ? <Pause size={18} /> : <Play size={18} fill="#FFFFFF" />}
              </button>
              <button type="button" onClick={toggleMute} aria-label={isMuted ? 'Unmute' : 'Mute'} style={controlBtnStyle}>
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                style={{ width: 84, accentColor: '#318BFF', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.82rem', color: '#A6B0C3', fontVariantNumeric: 'tabular-nums' }}>
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
            <button type="button" onClick={toggleFullscreen} aria-label="Fullscreen" style={controlBtnStyle}>
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const controlBtnStyle = {
  background: 'rgba(17, 28, 50, 0.78)',
  border: '1px solid rgba(49, 139, 255, 0.32)',
  color: '#FFFFFF',
  width: 36,
  height: 36,
  borderRadius: 10,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
};
