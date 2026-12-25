import { useEffect, useId, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, ArrowRight, Download } from 'lucide-react';
import { PlatformIcon } from './BrandAssets.tsx';
import khanLogoMark from '../assets/images/khan_logo_mark.png';

interface CinematicIntroProps {
  open: boolean;
  initialAudioEnabled?: boolean;
  onComplete: () => void;
}

const INTRO_DURATION_MS = 6500;
const FADE_OUT_MS = 550;

class IntroSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private nodes: AudioScheduledSourceNode[] = [];
  private active = false;

  start() {
    this.stop();
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return false;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 0.65);
      master.gain.setValueAtTime(0.22, ctx.currentTime + 5.2);
      master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 6.45);
      master.connect(ctx.destination);
      this.masterGain = master;

      const t0 = ctx.currentTime;

      // Subtle cinematic warm pad chord (Cmaj9 airy voicing)
      const padFreqs = [130.81, 196.0, 293.66, 329.63];
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(340, t0);
      padFilter.frequency.exponentialRampToValueAtTime(1450, t0 + 2.8);
      padFilter.frequency.exponentialRampToValueAtTime(900, t0 + 6.3);
      padFilter.connect(master);

      padFreqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.11, t0);
        osc.connect(gain);
        gain.connect(padFilter);
        osc.start(t0);
        osc.stop(t0 + 6.5);
        this.nodes.push(osc);
      });

      // Soft glassy whoosh chime at 3D logo reveal (0.65s)
      this.scheduleChime(t0 + 0.65, 523.25, 0.16, 0.9);
      this.scheduleChime(t0 + 0.82, 659.25, 0.11, 0.85);

      // Subtle shimmer ping for "Khan Downloaders" text reveal (1.75s)
      this.scheduleChime(t0 + 1.75, 783.99, 0.12, 1.0);
      this.scheduleChime(t0 + 1.9, 987.77, 0.08, 0.95);

      // Soft orbital ticks as social icons float inward (2.8s - 3.9s)
      this.scheduleChime(t0 + 2.85, 587.33, 0.06, 0.45);
      this.scheduleChime(t0 + 3.15, 659.25, 0.06, 0.45);
      this.scheduleChime(t0 + 3.45, 783.99, 0.07, 0.45);
      this.scheduleChime(t0 + 3.75, 880.0, 0.07, 0.45);

      // Convergence ripple impact & warm finale chord ("Download. Save. Enjoy.")
      this.scheduleBassPulse(t0 + 4.18);
      this.scheduleChime(t0 + 4.2, 523.25, 0.15, 1.8);
      this.scheduleChime(t0 + 4.35, 659.25, 0.13, 1.8);
      this.scheduleChime(t0 + 4.5, 783.99, 0.12, 1.8);
      this.scheduleChime(t0 + 4.65, 1046.5, 0.1, 1.9);

      this.active = true;
      return true;
    } catch {
      return false;
    }
  }

  private scheduleChime(startTime: number, freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(volume, startTime + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
    this.nodes.push(osc);
  }

  private scheduleBassPulse(startTime: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, startTime);
    osc.frequency.exponentialRampToValueAtTime(52, startTime + 0.55);
    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.exponentialRampToValueAtTime(0.32, startTime + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.7);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.75);
    this.nodes.push(osc);
  }

  setMuted(muted: boolean) {
    if (!this.ctx || !this.masterGain) return;
    this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.22, this.ctx.currentTime, 0.08);
  }

  isActive() {
    return this.active;
  }

  stop() {
    this.active = false;
    this.nodes.forEach((n) => {
      try {
        n.stop();
      } catch {
        // already stopped
      }
    });
    this.nodes = [];
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
  }
}

export function CinematicIntro({
  open,
  initialAudioEnabled = false,
  onComplete,
}: CinematicIntroProps) {
  const [runKey, setRunKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(initialAudioEnabled);
  const [phase, setPhase] = useState<'playing' | 'finale' | 'exiting'>('playing');
  const soundRef = useRef<IntroSoundEngine | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const waveGradId = `intro-wave-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  useEffect(() => {
    if (!open) {
      soundRef.current?.stop();
      return;
    }

    setPhase('playing');
    setSoundEnabled(initialAudioEnabled);
    const engine = new IntroSoundEngine();
    soundRef.current = engine;

    if (initialAudioEnabled) {
      engine.start();
    }

    const finaleTimer = window.setTimeout(() => {
      setPhase('finale');
    }, 4500);

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, INTRO_DURATION_MS - FADE_OUT_MS);

    const doneTimer = window.setTimeout(() => {
      engine.stop();
      onCompleteRef.current();
    }, INTRO_DURATION_MS + 120);

    return () => {
      window.clearTimeout(finaleTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
      engine.stop();
    };
  }, [open, runKey, initialAudioEnabled]);

  // Sync mute state cleanly if user toggles audio mid-playback
  useEffect(() => {
    if (!open || !soundRef.current) return;
    if (soundEnabled && !soundRef.current.isActive()) {
      soundRef.current.start();
    } else {
      soundRef.current.setMuted(!soundEnabled);
    }
  }, [soundEnabled, open]);

  if (!open) return null;

  const handleSkip = () => {
    setPhase('exiting');
    soundRef.current?.stop();
    window.setTimeout(() => {
      onComplete();
    }, 280);
  };

  const handleReplay = () => {
    setSoundEnabled(true);
    setRunKey((k) => k + 1);
  };

  return (
    <div
      role="dialog"
      aria-label="Khan Downloaders cinematic intro"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-white select-none transition-all duration-700 ease-out ${
        phase === 'exiting' ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Top control bar */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSoundEnabled((v) => !v)}
          className="h-9 px-3 sm:px-3.5 rounded-full bg-white/85 backdrop-blur-md border border-[#E4E1F5] text-xs font-semibold text-[#18213D] hover:border-[#7047E8]/50 inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {soundEnabled ? (
            <>
              <Volume2 className="w-3.5 h-3.5 text-[#7047E8] shrink-0" />
              <span>Sound On</span>
            </>
          ) : (
            <>
              <VolumeX className="w-3.5 h-3.5 text-[#777B91] shrink-0" />
              <span>Sound Off</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReplay}
          aria-label="Replay intro"
          className="h-9 px-3 rounded-full bg-white/85 backdrop-blur-md border border-[#E4E1F5] text-xs font-semibold text-[#18213D] hover:border-[#7047E8]/50 inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#7047E8] shrink-0" />
          <span className="hidden sm:inline">Replay</span>
        </button>

        <button
          type="button"
          onClick={handleSkip}
          className="h-9 px-3.5 sm:px-4 rounded-full bg-[#18213D] text-white text-xs font-semibold hover:bg-[#2A355B] inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>{phase === 'finale' ? 'Enter App' : 'Skip Intro'}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" />
        </button>
      </div>

      {/* Animated light wave & ambient bokeh stage */}
      <div key={runKey} className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Soft aurora blobs */}
        <div
          className="khan-intro-wave-a absolute -top-24 -left-24 w-[62vw] h-[62vw] max-w-[780px] max-h-[780px] rounded-full blur-[90px]"
          style={{
            background:
              'radial-gradient(circle at 40% 40%, rgba(112,71,232,0.34), rgba(220,213,255,0.48) 48%, rgba(255,255,255,0) 74%)',
          }}
        />
        <div
          className="khan-intro-wave-b absolute -bottom-28 -right-24 w-[64vw] h-[64vw] max-w-[820px] max-h-[820px] rounded-full blur-[95px]"
          style={{
            background:
              'radial-gradient(circle at 60% 60%, rgba(61,162,255,0.32), rgba(220,213,255,0.45) 45%, rgba(255,255,255,0) 72%)',
          }}
        />

        {/* Ambient floating bokeh particles */}
        {[
          { left: '14%', top: '72%', size: 12, delay: '0.2s', color: 'rgba(112,71,232,0.22)' },
          { left: '28%', top: '34%', size: 9, delay: '0.9s', color: 'rgba(61,162,255,0.28)' },
          { left: '72%', top: '68%', size: 14, delay: '0.4s', color: 'rgba(220,213,255,0.75)' },
          { left: '84%', top: '38%', size: 10, delay: '1.2s', color: 'rgba(112,71,232,0.2)' },
          { left: '46%', top: '78%', size: 11, delay: '0.7s', color: 'rgba(128,191,255,0.35)' },
          { left: '61%', top: '26%', size: 8, delay: '1.5s', color: 'rgba(112,71,232,0.24)' },
        ].map((p, idx) => (
          <span
            key={idx}
            className="khan-intro-bokeh absolute rounded-full blur-[1px]"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              background: p.color,
              animationDelay: p.delay,
            }}
          />
        ))}

        {/* Elegant silky purple & lavender ribbon waves */}
        <svg
          className="khan-intro-ribbon absolute inset-x-0 bottom-[-4%] w-[125%] -left-[12%] h-[56vh] opacity-90"
          viewBox="0 0 1440 420"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={waveGradId} x1="0" y1="210" x2="1440" y2="210" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#DCD5FF" stopOpacity="0.65" />
              <stop offset="45%" stopColor="#7047E8" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#80BFFF" stopOpacity="0.52" />
            </linearGradient>
          </defs>
          <path
            d="M0 240C240 120 460 360 720 230C980 100 1210 310 1440 180V420H0V240Z"
            fill={`url(#${waveGradId})`}
          />
          <path
            d="M0 295C290 190 540 375 820 250C1060 145 1260 280 1440 215V420H0V295Z"
            fill="#DCD5FF"
            fillOpacity="0.35"
          />
          <path
            d="M0 215C260 95 490 325 760 200C1020 80 1230 275 1440 165"
            stroke="#7047E8"
            strokeOpacity="0.28"
            strokeWidth="2.5"
          />
        </svg>
      </div>

      {/* Main Center Stage */}
      <div
        key={`stage-${runKey}`}
        className="relative z-10 flex flex-col items-center justify-center px-6 text-center max-w-2xl w-full"
      >
        {/* 3D Logo Reveal + continuous gentle float */}
        <div className="khan-intro-logo-3d relative mb-4">
          <div className="khan-intro-logo-float relative">
            {/* Breathing ambient radial glow behind mark */}
            <div
              aria-hidden="true"
              className="khan-intro-halo absolute -inset-7 rounded-full blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(112,71,232,0.36) 0%, rgba(128,191,255,0.3) 55%, rgba(255,255,255,0) 75%)',
              }}
            />

            <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-[32px] bg-white border border-[#E5E0FA] shadow-[0_24px_60px_-14px_rgba(112,71,232,0.36),0_8px_20px_-6px_rgba(24,33,61,0.08)] flex items-center justify-center p-2.5 overflow-hidden">
              <img
                src={khanLogoMark}
                alt="Khan Downloaders logo"
                draggable={false}
                className="w-full h-full object-contain"
              />

              {/* Diagonal specular sheen sweep */}
              <div
                aria-hidden="true"
                className="khan-intro-sheen absolute inset-y-0 w-14 bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Glowing "Khan Downloaders" Title with liquid shimmer gradient */}
        <h1
          className="khan-intro-title text-[36px] sm:text-[56px] font-extrabold tracking-tight leading-[1.08] font-display"
          style={{
            textShadow: '0 8px 36px rgba(112, 71, 232, 0.24)',
          }}
        >
          <span className="text-[#18213D]">Khan </span>
          <span className="khan-intro-shimmer-text">Downloaders</span>
        </h1>

        {/* Orbiting social icons + curved SVG light trails converging into central Download symbol */}
        <div className="relative h-32 sm:h-40 w-full flex items-center justify-center my-2 scale-[0.76] sm:scale-100 origin-center">
          {/* Curved silky light trails */}
          <svg
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="-240 -100 480 200"
            fill="none"
          >
            <path
              className="khan-intro-trail"
              d="M-190 -72 Q -105 -88 0 0"
              stroke="#7047E8"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              className="khan-intro-trail"
              d="M190 -68 Q 105 -86 0 0"
              stroke="#3DA2FF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              className="khan-intro-trail"
              d="M-175 68 Q -95 82 0 0"
              stroke="#DD2A7B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              className="khan-intro-trail"
              d="M175 72 Q 95 84 0 0"
              stroke="#5C6DF8"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          {/* Ripple bursts upon convergence */}
          <span
            aria-hidden="true"
            className="khan-intro-ripple absolute w-16 h-16 rounded-full border-2 border-[#7047E8]/55 pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="khan-intro-ripple-2 absolute w-16 h-16 rounded-full border-2 border-[#3DA2FF]/50 pointer-events-none"
          />

          {/* Orbiting platform badges */}
          <div className="khan-intro-orbit-yt absolute p-2 rounded-2xl bg-white shadow-lg border border-[#ECEAF8]">
            <PlatformIcon platform="youtube" size={34} />
          </div>
          <div className="khan-intro-orbit-fb absolute p-2 rounded-2xl bg-white shadow-lg border border-[#ECEAF8]">
            <PlatformIcon platform="facebook" size={34} />
          </div>
          <div className="khan-intro-orbit-ig absolute p-2 rounded-2xl bg-white shadow-lg border border-[#ECEAF8]">
            <PlatformIcon platform="instagram" size={34} />
          </div>
          <div className="khan-intro-orbit-tt absolute p-2 rounded-2xl bg-white shadow-lg border border-[#ECEAF8]">
            <PlatformIcon platform="tiktok" size={34} />
          </div>

          {/* Central Download Symbol */}
          <div
            className="khan-intro-core relative z-10 w-16 h-16 rounded-full flex items-center justify-center text-white shadow-[0_14px_38px_-6px_rgba(112,71,232,0.58)]"
            style={{
              background: 'linear-gradient(145deg, #7047E8 0%, #5670FA 55%, #2CA5FF 100%)',
            }}
          >
            <Download className="w-7 h-7 khan-intro-arrow" strokeWidth={2.5} />
          </div>
        </div>

        {/* Staggered Tagline Finale */}
        <p className="text-[19px] sm:text-[24px] font-bold tracking-wide font-display flex items-center justify-center gap-2">
          <span className="khan-intro-word-1 text-[#18213D]">Download.</span>
          <span className="khan-intro-word-2 text-[#7047E8]">Save.</span>
          <span className="khan-intro-word-3 text-[#2C8DFF]">Enjoy.</span>
        </p>
      </div>

      {/* Subtle bottom progress bar */}
      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#F0EEFA]">
        <div
          key={`bar-${runKey}`}
          className="khan-intro-progress h-full khan-progress-fill"
        />
      </div>
    </div>
  );
}
