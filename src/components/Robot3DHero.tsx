import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Phase = 'pulling' | 'to-wall' | 'leaning' | 'destroying' | 'fetching';

interface Robot3DHeroProps {
  logoUrl?: string;
  alt?: string;
  onError?: () => void;
  restDurationMs?: number;
  children?: React.ReactNode;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  size: number;
  color: string;
  delay: number;
  dur: number;
}

const PARTICLE_COLORS = ['#38bdf8', '#60a5fa', '#a855f7', '#ffffff', '#818cf8', '#22d3ee'];

function Humanoid3DCanvas({
  phase,
  hovered,
  cursorOffset,
}: {
  phase: Phase;
  hovered: boolean;
  cursorOffset: { x: number; y: number };
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<Phase>(phase);
  const hoveredRef = useRef(hovered);
  const cursorRef = useRef(cursorOffset);
  const modelRef = useRef<THREE.Group | null>(null);
  const actionsRef = useRef<Record<string, THREE.AnimationAction>>({});
  const currentActionRef = useRef<THREE.AnimationAction | null>(null);

  const playAction = (name: string, fade = 0.25, timeScale = 1, loopOnce = false) => {
    const next = actionsRef.current[name];
    if (!next) return;
    const prev = currentActionRef.current;
    if (prev === next && !loopOnce) {
      next.timeScale = timeScale;
      return;
    }
    next.reset();
    next.timeScale = timeScale;
    next.setLoop(loopOnce ? THREE.LoopOnce : THREE.LoopRepeat, loopOnce ? 1 : Infinity);
    next.clampWhenFinished = loopOnce;
    next.enabled = true;
    next.fadeIn(fade).play();
    if (prev && prev !== next) {
      prev.fadeOut(fade);
    }
    currentActionRef.current = next;
  };

  useEffect(() => {
    phaseRef.current = phase;
    if (phase === 'pulling') {
      playAction('walk', 0.25, 0.85, false);
    } else if (phase === 'to-wall') {
      playAction('walk', 0.22, 1.05, false);
    } else if (phase === 'leaning') {
      playAction(hoveredRef.current ? 'agree' : 'idle', 0.35, 1, false);
    } else if (phase === 'destroying') {
      playAction('headShake', 0.15, 1.4, false);
    } else if (phase === 'fetching') {
      playAction('run', 0.2, 1.2, false);
    }
  }, [phase]);

  useEffect(() => {
    hoveredRef.current = hovered;
    if (phaseRef.current === 'leaning') {
      playAction(hovered ? 'agree' : 'idle', 0.28, 1, false);
    }
  }, [hovered]);

  useEffect(() => {
    cursorRef.current = cursorOffset;
  }, [cursorOffset]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = el.clientWidth || 260;
    const height = el.clientHeight || 290;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 4.35);
    camera.lookAt(0, 0.96, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    el.appendChild(renderer.domElement);

    // Real studio reflections for sleek white/titanium astronaut spacesuit look
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    // 5-point cosmic lighting
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e1b4b, 1.75);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 7, 6);
    scene.add(key);

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 2.2);
    rimCyan.position.set(-5, 3, -3);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 1.8);
    rimViolet.position.set(5, 2, -2);
    scene.add(rimViolet);

    const visorLight = new THREE.PointLight(0x67e8f9, 1.15, 7);
    visorLight.position.set(0, 2.1, 3.2);
    scene.add(visorLight);

    let mixer: THREE.AnimationMixer | null = null;
    let rafId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const loader = new GLTFLoader();
    loader.load(
      '/models/Xbot.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        model.scale.set(1.0, 1.0, 1.0);
        model.position.set(0, 0.02, 0);

        // Style humanoid into sleek NASA-white Astronaut suit with titanium dark joints
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const name = (mesh.name || '').toLowerCase();
            const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
            if (name.includes('surface')) {
              mat.color.set('#f1f5f9'); // crisp astronaut white armor
              mat.roughness = 0.28;
              mat.metalness = 0.22;
            } else {
              mat.color.set('#1e293b'); // sleek dark undersuit joints
              mat.roughness = 0.45;
              mat.metalness = 0.65;
            }
            mat.needsUpdate = true;
            mesh.material = mat;
          }
        });

        scene.add(model);
        modelRef.current = model;

        mixer = new THREE.AnimationMixer(model);
        const actions: Record<string, THREE.AnimationAction> = {};
        for (const clip of gltf.animations) {
          actions[clip.name] = mixer.clipAction(clip);
        }
        actionsRef.current = actions;

        const p = phaseRef.current;
        if (p === 'leaning') {
          playAction('idle', 0.1, 1, false);
        } else if (p === 'destroying') {
          playAction('headShake', 0.1, 1.4, false);
        } else if (p === 'fetching') {
          playAction('run', 0.1, 1.2, false);
        } else {
          playAction('walk', 0.1, 0.85, false);
        }
      },
      undefined,
      () => {
        // Silent fail if WebGL/GLB unavailable
      }
    );

    const handleResize = () => {
      if (!el || disposed) return;
      const w = el.clientWidth || 260;
      const h = el.clientHeight || 290;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (mixer) mixer.update(dt);

      const t = clock.elapsedTime;
      const p = phaseRef.current;
      const isHov = hoveredRef.current;
      const c = cursorRef.current;
      const m = modelRef.current;

      if (m) {
        if (p === 'pulling') {
          // Xbot faces +Z by default -> +PI/2 faces RIGHT (+X), leaning hard into pull!
          const tug = Math.sin(t * 4.4);
          m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, Math.PI * 0.5, 0.14);
          m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, -0.26 + tug * 0.06, 0.14);
          m.position.y = THREE.MathUtils.lerp(m.position.y, Math.abs(tug) * 0.03, 0.14);
        } else if (p === 'to-wall') {
          // Walking over to the left edge facing left slightly
          m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, -Math.PI * 0.42, 0.1);
          m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, 0, 0.12);
          m.position.y = THREE.MathUtils.lerp(m.position.y, 0.02, 0.12);
        } else if (p === 'leaning') {
          // Standing on LEFT edge facing logo/cursor, interactively nodding & tracking mouse!
          const targetY = Math.PI * 0.24 + c.x * 0.58;
          const targetX = c.y * 0.18 + (isHov ? -0.05 : 0);
          m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, targetY, 0.1);
          m.rotation.x = THREE.MathUtils.lerp(m.rotation.x, targetX, 0.1);
          m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, 0, 0.1);
          m.position.y = THREE.MathUtils.lerp(m.position.y, isHov ? 0.05 : 0.02, 0.1);
        } else if (p === 'destroying') {
          m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, Math.PI * 0.3, 0.18);
          m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, 0, 0.2);
          m.position.y = 0.04 + Math.abs(Math.sin(t * 9)) * 0.16;
        } else if (p === 'fetching') {
          // Running LEFT (-X) to fetch the next logo
          m.rotation.y = THREE.MathUtils.lerp(m.rotation.y, -Math.PI * 0.5, 0.15);
          m.rotation.z = THREE.MathUtils.lerp(m.rotation.z, 0.12, 0.15);
          m.position.y = THREE.MathUtils.lerp(m.position.y, 0.02, 0.12);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (mixer) mixer.stopAllAction();
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={containerRef} className="h-full w-full" />;
}

export function Robot3DHero({
  logoUrl,
  alt = 'Kansan Group',
  onError,
  restDurationMs = 30000,
  children,
}: Robot3DHeroProps) {
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const [logoHalfW, setLogoHalfW] = useState(210);
  const [hovered, setHovered] = useState(false);
  const [cursorOffset, setCursorOffset] = useState({ x: 0, y: 0 });
  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'leaning';
    }
    return 'pulling';
  });

  useEffect(() => {
    const updateWidth = () => {
      if (logoWrapRef.current) {
        setLogoHalfW(Math.max(80, logoWrapRef.current.offsetWidth / 2));
      }
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    if (logoWrapRef.current) ro.observe(logoWrapRef.current);
    window.addEventListener('resize', updateWidth);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateWidth);
    };
  }, [logoUrl]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      setCursorOffset({ x: nx, y: ny });
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  const particles = useMemo<Particle[]>(() => {
    const count = 44;
    const cols = 11;
    const rows = 4;
    return Array.from({ length: count }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const baseX = (col / (cols - 1)) * 100;
      const baseY = 12 + (row / (rows - 1)) * 76;
      const angle = ((i * 137.5) % 360) * (Math.PI / 180);
      const dist = 56 + (i % 6) * 28;
      return {
        id: i,
        x: baseX,
        y: baseY,
        tx: Math.cos(angle) * dist,
        ty: Math.sin(angle) * dist - 14,
        size: 4 + (i % 6),
        color: PARTICLE_COLORS[i % PARTICLE_COLORS.length],
        delay: (i % 8) * 0.035,
        dur: 0.78 + (i % 5) * 0.14,
      };
    });
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let timer: number | undefined;
    if (phase === 'pulling') {
      timer = window.setTimeout(() => setPhase('to-wall'), 4200);
    } else if (phase === 'to-wall') {
      timer = window.setTimeout(() => setPhase('leaning'), 1900);
    } else if (phase === 'leaning') {
      timer = window.setTimeout(() => setPhase('destroying'), restDurationMs);
    } else if (phase === 'destroying') {
      timer = window.setTimeout(() => setPhase('fetching'), 1100);
    } else if (phase === 'fetching') {
      timer = window.setTimeout(() => setPhase('pulling'), 1100);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [phase, restDurationMs]);

  const showRope = phase === 'pulling';
  const imgClass =
    phase === 'destroying'
      ? 'robot-logo-destroy'
      : phase === 'fetching'
        ? 'opacity-0 scale-90'
        : 'opacity-100 scale-100';

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* Centered Hero Logo */}
      <div className="flex h-full w-full items-center justify-center px-4 pb-24 sm:pb-28">
        <div
          ref={logoWrapRef}
          className={`pointer-events-auto relative inline-flex items-center overflow-visible ${
            phase === 'pulling' ? 'robot3d-logo-haul' : ''
          }`}
        >
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={alt}
              onError={onError}
              className={`brand-logo-cosmic h-20 w-auto max-w-[82vw] object-contain transition-opacity duration-200 sm:h-28 md:h-32 ${imgClass}`}
            />
          ) : (
            <span className={`inline-flex items-center gap-3 transition-opacity duration-200 ${imgClass}`}>
              {children}
            </span>
          )}

          {/* Glowing energy tether anchored straight to the humanoid's waist harness */}
          {showRope && (
            <svg
              aria-hidden="true"
              viewBox="0 0 180 24"
              className="pointer-events-none absolute top-1/2 left-full h-7 w-40 -translate-y-1/2 overflow-visible sm:w-48"
            >
              <path
                d="M0 12 Q84 22 174 11"
                fill="none"
                stroke="url(#kansanRope3dGrad)"
                strokeWidth="3"
                strokeLinecap="round"
                className="robot-rope-svg"
              />
              <circle cx="2" cy="12" r="3.6" className="fill-cyan-300" />
              <circle cx="174" cy="11" r="5" className="fill-cyan-300/40 animate-ping" />
              <circle cx="174" cy="11" r="3.8" className="fill-white" />
              <defs>
                <linearGradient id="kansanRope3dGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#38bdf8" />
                  <stop offset="50%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#67e8f9" />
                </linearGradient>
              </defs>
            </svg>
          )}

          {/* Particle shatter burst after 30s */}
          {phase === 'destroying' && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-visible">
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="robot-logo-particle"
                  style={
                    {
                      left: `${p.x}%`,
                      top: `${p.y}%`,
                      width: `${p.size}px`,
                      height: `${p.size}px`,
                      backgroundColor: p.color,
                      boxShadow: `0 0 12px ${p.color}`,
                      '--ptx': `${p.tx}px`,
                      '--pty': `${p.ty}px`,
                      '--pdur': `${p.dur}s`,
                      '--pdelay': `${p.delay}s`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </span>
          )}
        </div>
      </div>

      {/* Animated 3D Humanoid Astronaut (moving arms, legs, head & torso) */}
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={
          {
            '--pull-end-x': `calc(50% + ${Math.round(logoHalfW + 178)}px)`,
          } as React.CSSProperties
        }
        className={`robot3d-stage absolute z-30 h-64 w-56 cursor-pointer sm:h-80 sm:w-72 ${
          phase === 'leaning' ? 'pointer-events-auto' : 'pointer-events-none'
        } ${
          phase === 'pulling'
            ? 'robot3d-stage-pull'
            : phase === 'to-wall' || phase === 'leaning' || phase === 'destroying'
              ? 'robot3d-stage-wall'
              : 'robot3d-stage-fetch'
        }`}
        title={phase === 'leaning' ? 'Hover to interact!' : undefined}
      >
        <Humanoid3DCanvas phase={phase} hovered={hovered} cursorOffset={cursorOffset} />

        {phase === 'leaning' && hovered && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-8 rounded-full bg-cyan-400/20 blur-2xl transition-opacity duration-300"
          />
        )}

        {phase === 'pulling' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-1/2 flex -translate-x-10 gap-2"
          >
            <span className="robot-dust h-2 w-2 rounded-full bg-cyan-300/80" />
            <span className="robot-dust h-1.5 w-1.5 rounded-full bg-violet-400/80 [animation-delay:0.25s]" />
          </span>
        )}
      </div>
    </div>
  );
}
