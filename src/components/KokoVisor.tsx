import React, {useEffect, useRef, useState} from 'react';
import {RobotState} from '../types';

interface KokoVisorProps {
  state: RobotState;
  amplitude: number; // 0..1 live audio level (user mic or Koko speech)
  interimTranscript?: string;
  onTap?: () => void;
  ariaLabel?: string;
}

export const KokoVisor: React.FC<KokoVisorProps> = ({
  state,
  amplitude,
  interimTranscript,
  onTap,
  ariaLabel = 'Tap Koko face to speak or stop',
}) => {
  const containerRef = useRef<HTMLButtonElement>(null);
  const [gaze, setGaze] = useState({x: 0, y: 0});
  const [isBlinking, setIsBlinking] = useState(false);
  const [phase, setPhase] = useState(0);

  // Subtle organic blink timer
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 3400;
      timeoutId = setTimeout(() => {
        setIsBlinking(true);
        setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 150);
      }, delay);
    };
    scheduleBlink();
    return () => clearTimeout(timeoutId);
  }, []);

  // Smooth wave phase animation for active states only
  useEffect(() => {
    if (state === 'idle') return;
    let rafId: number;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const speed =
        state === 'speaking' ? 7.5 : state === 'searching' ? 5.2 : state === 'recording' ? 6.5 : 2.1;
      setPhase((p) => (p + dt * speed) % (Math.PI * 200));
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [state]);

  // Gentle pointer gaze tracking on desktop
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 360));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
      setGaze({x: dx * 10, y: dy * 6});
    };
    window.addEventListener('pointermove', onMove, {passive: true});
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const eyeColor =
    state === 'error'
      ? '#F26B5B'
      : state === 'awake' || state === 'speaking'
        ? '#FFC14D'
        : state === 'recording'
          ? '#FFD073'
          : state === 'searching'
            ? '#F5A623'
            : '#EFA32B';

  const glowOpacity =
    state === 'speaking'
      ? 0.35 + amplitude * 0.45
      : state === 'awake'
        ? 0.55
        : state === 'recording'
          ? 0.3 + amplitude * 0.4
          : state === 'wake_listening'
            ? 0.22
            : state === 'searching'
              ? 0.32
              : 0.14;

  // Compute wave path for mouth / acoustic indicator
  const buildWavePath = () => {
    const points: string[] = [];
    const width = 140;
    const startX = 110;
    const baseY = 178;
    const steps = 28;
    const waveAmp =
      state === 'speaking'
        ? 4 + amplitude * 22
        : state === 'recording'
          ? 3 + amplitude * 18
          : state === 'awake'
            ? 6 + Math.sin(phase) * 2
            : state === 'searching'
              ? 5
              : state === 'wake_listening'
                ? 3.5
                : 2.2;

    const freq = state === 'searching' ? 0.42 : state === 'speaking' ? 0.34 : 0.25;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = startX + t * width;
      const envelope = Math.sin(t * Math.PI); // taper ends gracefully
      const y = baseY + Math.sin(i * freq + phase) * waveAmp * envelope;
      points.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return points.join(' ');
  };

  // Eye rendering per state
  const renderEyes = () => {
    const tx = state === 'searching' ? Math.sin(phase * 0.65) * 14 : gaze.x;
    const ty = state === 'awake' ? -5 : state === 'searching' ? -4 : gaze.y;

    if (state === 'speaking' || state === 'awake') {
      // Warm happy arched eyes (matching heykoko icon)
      const lift = state === 'speaking' ? amplitude * 6 : 4;
      return (
        <g transform={`translate(${tx}, ${ty - lift * 0.4})`}>
          <path
            d={`M 98 ${126 - lift * 0.3} C 102 ${94 - lift * 0.8}, 148 ${94 - lift * 0.8}, 152 ${126 - lift * 0.3}`}
            stroke={eyeColor}
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M 208 ${126 - lift * 0.3} C 212 ${94 - lift * 0.8}, 258 ${94 - lift * 0.8}, 262 ${126 - lift * 0.3}`}
            stroke={eyeColor}
            strokeWidth="15"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    }

    if (state === 'error') {
      return (
        <g transform={`translate(${tx * 0.4}, ${ty * 0.4})`}>
          <line x1="104" y1="100" x2="146" y2="128" stroke={eyeColor} strokeWidth="13" strokeLinecap="round" />
          <line x1="146" y1="100" x2="104" y2="128" stroke={eyeColor} strokeWidth="13" strokeLinecap="round" />
          <line x1="214" y1="100" x2="256" y2="128" stroke={eyeColor} strokeWidth="13" strokeLinecap="round" />
          <line x1="256" y1="100" x2="214" y2="128" stroke={eyeColor} strokeWidth="13" strokeLinecap="round" />
        </g>
      );
    }

    // Oval OLED eyes with blinking & subtle pulse
    const baseHeight = isBlinking ? 6 : state === 'recording' ? 56 + amplitude * 8 : state === 'searching' ? 38 : 48;
    const width = state === 'recording' ? 48 : 46;
    const rx = isBlinking ? 3 : width / 2;

    return (
      <g transform={`translate(${tx}, ${ty})`}>
        <rect
          x={125 - width / 2}
          y={114 - baseHeight / 2}
          width={width}
          height={baseHeight}
          rx={rx}
          fill={eyeColor}
          style={{transition: 'height 110ms ease-out, y 110ms ease-out, rx 110ms ease-out'}}
        />
        <rect
          x={235 - width / 2}
          y={114 - baseHeight / 2}
          width={width}
          height={baseHeight}
          rx={rx}
          fill={eyeColor}
          style={{transition: 'height 110ms ease-out, y 110ms ease-out, rx 110ms ease-out'}}
        />
        {!isBlinking && state === 'searching' && (
          <>
            <circle cx="125" cy="114" r="29" stroke={eyeColor} strokeWidth="2.5" strokeOpacity="0.35" strokeDasharray="18 14" fill="none" transform={`rotate(${phase * 30} 125 114)`} />
            <circle cx="235" cy="114" r="29" stroke={eyeColor} strokeWidth="2.5" strokeOpacity="0.35" strokeDasharray="18 14" fill="none" transform={`rotate(${-phase * 30} 235 114)`} />
          </>
        )}
      </g>
    );
  };

  return (
    <button
      ref={containerRef}
      type="button"
      onClick={onTap}
      aria-label={ariaLabel}
      className="group relative w-full max-w-[440px] aspect-[4/3] rounded-[36px] sm:rounded-[44px] hardware-bezel p-4 sm:p-5 transition-transform duration-150 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5A623]/70 cursor-pointer"
    >
      {/* Inner recessed dark OLED visor */}
      <div className="relative w-full h-full rounded-[26px] sm:rounded-[32px] oled-visor overflow-hidden flex items-center justify-center">
        {/* Soft ambient radial eye bloom */}
        <div
          className="absolute inset-0 transition-opacity duration-300 pointer-events-none"
          style={{
            opacity: glowOpacity,
            background: `radial-gradient(circle at 50% 46%, ${eyeColor}55 0%, transparent 62%)`,
          }}
        />

        {/* Animated Robot Face SVG */}
        <svg viewBox="0 0 360 230" className="relative z-10 w-full h-full select-none" aria-hidden="true">
          <defs>
            <filter id="koko-eye-glow" x="-35%" y="-35%" width="170%" height="170%">
              <feGaussianBlur stdDeviation="7" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle LED pixel matrix hint */}
          <g filter="url(#koko-eye-glow)">{renderEyes()}</g>

          {/* Acoustic mouth waveform */}
          <path
            d={buildWavePath()}
            fill="none"
            stroke={state === 'speaking' || state === 'recording' || state === 'awake' ? eyeColor : '#6B7280'}
            strokeWidth={state === 'speaking' || state === 'recording' ? '6' : '4.5'}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={state === 'idle' ? 0.55 : 0.92}
          />
        </svg>

        {/* Subtle optical glass sheen */}
        <div className="absolute inset-0 oled-glass-sheen pointer-events-none" />

        {/* Live interim caption inside bottom of visor while hearing user */}
        {interimTranscript && (
          <div className="absolute bottom-3 left-4 right-4 z-20 px-3 py-1.5 rounded-xl bg-black/65 backdrop-blur-sm text-xs text-[#F2F0EC] text-center truncate">
            {interimTranscript}
          </div>
        )}
      </div>
    </button>
  );
};
