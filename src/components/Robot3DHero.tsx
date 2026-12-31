import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

type Phase = 'pulling' | 'untying' | 'to-wall' | 'leaning' | 'destroying' | 'fetching';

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

function createSuitBumpTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle quilted fabric weave & creases
  for (let y = 0; y < 256; y += 8) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 8);
    grad.addColorStop(0, '#6a6a6a');
    grad.addColorStop(0.5, '#9d9d9d');
    grad.addColorStop(1, '#686868');
    ctx.fillStyle = grad;
    ctx.fillRect(0, y, 256, 8);
  }
  ctx.strokeStyle = 'rgba(40,40,40,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    ctx.beginPath();
    const sy = Math.random() * 256;
    ctx.moveTo(0, sy);
    ctx.bezierCurveTo(85, sy + (Math.random() - 0.5) * 18, 170, sy + (Math.random() - 0.5) * 18, 256, sy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createSuitColorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#eceff3';
  ctx.fillRect(0, 0, 256, 256);

  // Soft fold shading & realistic subtle lunar dust variation
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 18 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(182,175,162,0.18)');
    g.addColorStop(1, 'rgba(236,239,243,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Faint seam lines
  ctx.strokeStyle = 'rgba(120,130,145,0.22)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createHumanFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm realistic skin gradient
  const skin = ctx.createRadialGradient(128, 120, 20, 128, 128, 120);
  skin.addColorStop(0, '#f8cfb4');
  skin.addColorStop(0.55, '#eab38f');
  skin.addColorStop(1, '#c98862');
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle cheek warmth
  for (const cx of [92, 164]) {
    const blush = ctx.createRadialGradient(cx, 146, 2, cx, 146, 26);
    blush.addColorStop(0, 'rgba(218, 110, 96, 0.36)');
    blush.addColorStop(1, 'rgba(218, 110, 96, 0)');
    ctx.fillStyle = blush;
    ctx.beginPath();
    ctx.arc(cx, 146, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyebrows
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(80, 100);
  ctx.quadraticCurveTo(98, 92, 114, 98);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(142, 98);
  ctx.quadraticCurveTo(158, 92, 176, 100);
  ctx.stroke();

  // Eyes (sclera + hazel/dark iris + glossy catchlight)
  for (const ex of [98, 158]) {
    ctx.fillStyle = '#fefefe';
    ctx.beginPath();
    ctx.ellipse(ex, 116, 14, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3f2a1d';
    ctx.beginPath();
    ctx.arc(ex, 116, 6.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(ex, 116, 3.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 2.2, 113.5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#2c1a10';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(ex, 116, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  // Nose bridge & soft tip shadow
  ctx.strokeStyle = 'rgba(165, 102, 72, 0.45)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(128, 114);
  ctx.lineTo(125, 144);
  ctx.quadraticCurveTo(128, 150, 134, 145);
  ctx.stroke();

  // Natural smiling mouth with soft teeth glint
  ctx.fillStyle = '#9f3b38';
  ctx.beginPath();
  ctx.moveTo(100, 166);
  ctx.quadraticCurveTo(128, 194, 156, 166);
  ctx.quadraticCurveTo(128, 174, 100, 166);
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(108, 169);
  ctx.quadraticCurveTo(128, 181, 148, 169);
  ctx.quadraticCurveTo(128, 172, 108, 169);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBadgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(18, 92);
  ctx.quadraticCurveTo(64, 30, 110, 42);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('KANSAN', 64, 74);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFlagPatchTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ff9933';
  ctx.fillRect(0, 0, 128, 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 28, 128, 28);
  ctx.fillStyle = '#138808';
  ctx.fillRect(0, 56, 128, 28);
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 42, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 80);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface AstronautRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  thrusterL: THREE.Mesh;
  thrusterR: THREE.Mesh;
  dispose: () => void;
}

function buildHumanAstronaut(): AstronautRig {
  const suitBump = createSuitBumpTexture();
  const suitColor = createSuitColorTexture();
  const faceTex = createHumanFaceTexture();
  const badgeTex = createBadgeTexture();
  const flagTex = createFlagPatchTexture();

  const root = new THREE.Group();
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 1.5, 0);
  root.add(torsoGroup);

  // Sculpted PBR materials
  const suitMat = new THREE.MeshStandardMaterial({
    map: suitColor,
    bumpMap: suitBump,
    bumpScale: 0.032,
    color: 0xf4f6f9,
    roughness: 0.44,
    metalness: 0.06,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    bumpMap: suitBump,
    bumpScale: 0.02,
    color: 0xc8d0da,
    roughness: 0.56,
    metalness: 0.16,
  });
  const dustBootMat = new THREE.MeshStandardMaterial({
    bumpMap: suitBump,
    bumpScale: 0.04,
    color: 0xaab1b9,
    roughness: 0.72,
    metalness: 0.12,
  });
  const backpackMat = new THREE.MeshStandardMaterial({
    bumpMap: suitBump,
    bumpScale: 0.022,
    color: 0xe6e0cf,
    roughness: 0.5,
    metalness: 0.08,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x3b4048,
    roughness: 0.65,
    metalness: 0.16,
  });
  const redValveMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.28, metalness: 0.62 });
  const blueValveMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.28, metalness: 0.62 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xeab38f, roughness: 0.55, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x352216, roughness: 0.86 });
  const visorMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfdbfe,
    roughness: 0.04,
    metalness: 0.06,
    transmission: 0.86,
    transparent: true,
    opacity: 0.28,
    ior: 1.5,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
  });

  // --- SCULPTED HUMAN TORSO ---
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.52, 16, 28), suitMat);
  chest.scale.set(1.08, 1.0, 0.72);
  chest.position.set(0, 0.08, 0);
  torsoGroup.add(chest);

  // Soft shoulder pads / yoke
  for (const side of [-1, 1]) {
    const yoke = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), suitMat);
    yoke.scale.set(1.1, 0.82, 0.95);
    yoke.position.set(side * 0.44, 0.34, 0);
    torsoGroup.add(yoke);
  }

  // Chest DCM Control Module (rounded edges)
  const chestPack = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.22, 10, 16), suitMat);
  chestPack.rotation.z = Math.PI / 2;
  chestPack.scale.set(0.95, 1.0, 0.65);
  chestPack.position.set(0, 0.16, 0.32);
  torsoGroup.add(chestPack);

  // Mission badge patch
  const badge = new THREE.Mesh(
    new THREE.CircleGeometry(0.085, 24),
    new THREE.MeshStandardMaterial({ map: badgeTex, roughness: 0.4 })
  );
  badge.position.set(-0.24, 0.34, 0.31);
  badge.rotation.y = -0.35;
  torsoGroup.add(badge);

  // 4 chest life-support valves (2 blue, 2 red)
  const valves: Array<[number, number, THREE.Material]> = [
    [-0.14, -0.04, blueValveMat],
    [0.14, -0.04, blueValveMat],
    [-0.14, -0.21, redValveMat],
    [0.14, -0.21, redValveMat],
  ];
  for (const [vx, vy, mat] of valves) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.11, 18), mat);
    base.rotation.x = Math.PI / 2;
    base.position.set(vx, vy, 0.33);
    torsoGroup.add(base);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 10, 20), darkMetalMat);
    cuff.position.set(vx, vy, 0.38);
    torsoGroup.add(cuff);
  }

  // Ribbed curved oxygen hoses
  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.2, -0.06, 0.32),
      new THREE.Vector3(side * 0.48, -0.1, 0.14),
      new THREE.Vector3(side * 0.42, 0.06, -0.34),
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.032, 12, false), seamMat);
    torsoGroup.add(hose);
  }

  // Waist belt ring & pelvis
  const waist = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.065, 12, 26), seamMat);
  waist.rotation.x = Math.PI / 2;
  waist.scale.set(1.12, 0.8, 1.0);
  waist.position.set(0, -0.36, 0);
  torsoGroup.add(waist);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(0.39, 22, 16), suitMat);
  pelvis.scale.set(1.06, 0.65, 0.78);
  pelvis.position.set(0, -0.46, 0);
  torsoGroup.add(pelvis);

  // --- SCULPTED PLSS BACKPACK ---
  const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.56, 12, 20), backpackMat);
  pack.scale.set(1.08, 1.0, 0.56);
  pack.position.set(0, 0.12, -0.42);
  torsoGroup.add(pack);

  const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0 });
  const thrusterL = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.58, 14), thrusterMat);
  thrusterL.position.set(-0.2, -0.58, -0.45);
  thrusterL.rotation.x = Math.PI;
  torsoGroup.add(thrusterL);

  const thrusterR = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.58, 14), thrusterMat.clone());
  thrusterR.position.set(0.2, -0.58, -0.45);
  thrusterR.rotation.x = Math.PI;
  torsoGroup.add(thrusterR);

  // --- HEAD & HELMET WITH PAINTED HUMAN FACE ---
  const head = new THREE.Group();
  head.position.set(0, 0.62, 0.02);
  torsoGroup.add(head);

  const neckCollar = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.048, 12, 28), darkMetalMat);
  neckCollar.rotation.x = Math.PI / 2;
  neckCollar.position.set(0, -0.04, 0);
  head.add(neckCollar);

  const helmetShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.72),
    suitMat
  );
  helmetShell.rotation.x = -Math.PI * 0.36;
  helmetShell.position.set(0, 0.18, -0.02);
  head.add(helmetShell);

  const helmetRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.028, 12, 32), seamMat);
  helmetRim.position.set(0, 0.17, 0.22);
  head.add(helmetRim);

  // Sculpted human head with painted CanvasTexture face
  const faceGeo = new THREE.SphereGeometry(0.225, 28, 22);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.52,
    metalness: 0.02,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.scale.set(0.9, 1.06, 0.96);
  faceMesh.rotation.y = -Math.PI / 2;
  faceMesh.position.set(0, 0.16, 0.05);
  head.add(faceMesh);

  // Hair cap
  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.236, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hair.position.set(0, 0.2, 0.02);
  hair.rotation.x = -0.22;
  head.add(hair);

  // Soft interior warm LED illuminating the smiling human face
  const faceLight = new THREE.PointLight(0xffedd5, 1.15, 1.8);
  faceLight.position.set(0.08, 0.28, 0.36);
  head.add(faceLight);

  // Subtle nose/cheek skin neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16), skinMat);
  neck.position.set(0, 0.01, 0.04);
  head.add(neck);

  // Clear curved bubble visor
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.335, 32, 24), visorMat);
  visor.scale.set(1.0, 0.96, 0.84);
  visor.position.set(0, 0.17, 0.14);
  head.add(visor);

  // --- HELPER: ARTICULATED ARM WITH FINGERS & BELLOWS ---
  function createArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.52, 0.32, 0);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.38, 12, 18), suitMat);
    upper.position.set(side * 0.02, -0.25, 0);
    shoulder.add(upper);

    // Painted flag patch on shoulder
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.105),
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.45, side: THREE.DoubleSide })
    );
    patch.position.set(side * 0.16, -0.14, 0.01);
    patch.rotation.y = side * Math.PI * 0.5;
    shoulder.add(patch);

    const elbow = new THREE.Group();
    elbow.position.set(side * 0.02, -0.52, 0);
    shoulder.add(elbow);

    // Ribbed bellows elbow joint
    const elbowRing = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.026, 10, 20), seamMat);
    elbowRing.rotation.x = Math.PI / 2;
    elbow.add(elbowRing);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.36, 12, 18), suitMat);
    forearm.position.set(0, -0.25, 0);
    elbow.add(forearm);

    const wristCuff = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 10, 20), darkMetalMat);
    wristCuff.rotation.x = Math.PI / 2;
    wristCuff.position.set(0, -0.45, 0);
    elbow.add(wristCuff);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.098, 14, 12), gloveMat);
    palm.scale.set(0.88, 1.15, 0.68);
    palm.position.set(0, -0.54, 0.01);
    elbow.add(palm);

    // Articulated finger tips
    for (let f = -1.5; f <= 1.5; f += 1) {
      const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.075, 6, 8), gloveMat);
      finger.position.set(f * 0.032, -0.63, 0.02);
      finger.rotation.x = 0.16;
      elbow.add(finger);
    }
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.072, 6, 8), gloveMat);
    thumb.position.set(-side * 0.09, -0.53, 0.05);
    thumb.rotation.z = side * 0.65;
    elbow.add(thumb);

    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // --- HELPER: ARTICULATED LEG WITH KNEE BELLOWS & ROUNDED BOOT ---
  function createLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.21, 0.94, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.44, 14, 20), suitMat);
    thigh.position.set(0, -0.3, 0);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.62, 0);
    hip.add(knee);

    // Ribbed knee bellows + rounded pad
    for (const ky of [-0.04, 0.04]) {
      const kRing = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.025, 10, 22), seamMat);
      kRing.rotation.x = Math.PI / 2;
      kRing.position.set(0, ky, 0);
      knee.add(kRing);
    }

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.152, 0.42, 14, 20), suitMat);
    shin.position.set(0, -0.28, 0);
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.22, 12, 18), dustBootMat);
    boot.rotation.x = Math.PI / 2;
    boot.scale.set(1.0, 1.0, 0.78);
    boot.position.set(0, -0.56, 0.1);
    knee.add(boot);

    root.add(hip);
    return { hip, knee };
  }

  const leftLeg = createLeg(-1);
  const rightLeg = createLeg(1);

  root.scale.setScalar(0.74);
  root.position.set(0, -0.04, 0);

  return {
    root,
    torsoGroup,
    head,
    armL: leftArm.shoulder,
    forearmL: leftArm.elbow,
    armR: rightArm.shoulder,
    forearmR: rightArm.elbow,
    legL: leftLeg.hip,
    shinL: leftLeg.knee,
    legR: rightLeg.hip,
    shinR: rightLeg.knee,
    thrusterL,
    thrusterR,
    dispose: () => {
      suitBump.dispose();
      suitColor.dispose();
      faceTex.dispose();
      badgeTex.dispose();
      flagTex.dispose();
    },
  };
}

function HumanAstronautCanvas({
  phase,
  hovered,
  cursorOffset,
  handWorldRef,
}: {
  phase: Phase;
  hovered: boolean;
  cursorOffset: { x: number; y: number };
  handWorldRef: React.MutableRefObject<{ x: number; y: number; ok: boolean }>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaseRef = useRef<Phase>(phase);
  const hoveredRef = useRef(hovered);
  const cursorRef = useRef(cursorOffset);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  useEffect(() => {
    cursorRef.current = cursorOffset;
  }, [cursorOffset]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = el.clientWidth || 280;
    const height = el.clientHeight || 320;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 1.32, 7.65);
    camera.lookAt(0, 1.15, 0);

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
    renderer.toneMappingExposure = 1.2;
    el.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e1b4b, 1.55);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 2.45);
    key.position.set(4, 7, 6);
    scene.add(key);

    const rimCyan = new THREE.DirectionalLight(0x38bdf8, 2.15);
    rimCyan.position.set(-5, 3, -3);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight(0xa855f7, 1.8);
    rimViolet.position.set(5, 2, -2);
    scene.add(rimViolet);

    const rig = buildHumanAstronaut();
    scene.add(rig.root);

    let rafId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    const handleResize = () => {
      if (!el || disposed) return;
      const w = el.clientWidth || 280;
      const h = el.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Frame-rate independent exponential damping for silky human motion
    const damp = (curr: number, target: number, speed: number, dt: number) =>
      THREE.MathUtils.lerp(curr, target, 1 - Math.exp(-speed * dt));

    const tmpHandPos = new THREE.Vector3();

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const p = phaseRef.current;
      const isHov = hoveredRef.current;
      const c = cursorRef.current;

      const tMatL = rig.thrusterL.material as THREE.MeshBasicMaterial;
      const tMatR = rig.thrusterR.material as THREE.MeshBasicMaterial;

      // Subtle organic breathing expanding torso
      const breath = Math.sin(t * 1.4);
      rig.torsoGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.01, 1 + breath * 0.016);

      if (p === 'pulling') {
        // Ultra-slow serene zero-G swimming haul
        const swim = t * 0.85;
        const tug = Math.sin(swim);
        const lag = Math.sin(swim - 0.7);

        rig.root.rotation.y = damp(rig.root.rotation.y, Math.PI * 0.44, 3.2, dt);
        rig.root.rotation.z = damp(rig.root.rotation.z, -0.86 + tug * 0.07, 3.5, dt);
        rig.root.rotation.x = damp(rig.root.rotation.x, 0.14 + Math.cos(swim) * 0.05, 3.2, dt);
        rig.root.position.y = damp(rig.root.position.y, 0.06 + Math.sin(swim * 0.85) * 0.1, 3.5, dt);

        // Arms reach BACK holding the glowing rope directly in the left glove!
        rig.armL.rotation.x = damp(rig.armL.rotation.x, 0.92 + tug * 0.12, 4.5, dt);
        rig.armL.rotation.z = damp(rig.armL.rotation.z, -0.18 + lag * 0.06, 4.5, dt);
        rig.forearmL.rotation.x = damp(rig.forearmL.rotation.x, -0.35 + lag * 0.12, 5, dt);

        rig.armR.rotation.x = damp(rig.armR.rotation.x, 0.72 - tug * 0.12, 4.5, dt);
        rig.armR.rotation.z = damp(rig.armR.rotation.z, 0.22 - lag * 0.06, 4.5, dt);
        rig.forearmR.rotation.x = damp(rig.forearmR.rotation.x, -0.36 - lag * 0.1, 5, dt);

        rig.legL.rotation.x = damp(rig.legL.rotation.x, tug * 0.3, 4.5, dt);
        rig.shinL.rotation.x = damp(rig.shinL.rotation.x, 0.34 + Math.max(0, -lag) * 0.32, 5, dt);
        rig.legR.rotation.x = damp(rig.legR.rotation.x, -tug * 0.3, 4.5, dt);
        rig.shinR.rotation.x = damp(rig.shinR.rotation.x, 0.34 + Math.max(0, lag) * 0.32, 5, dt);

        rig.head.rotation.x = damp(rig.head.rotation.x, -0.22, 3.5, dt);
        rig.head.rotation.y = damp(rig.head.rotation.y, 0.16, 3.5, dt);
        rig.head.rotation.z = damp(rig.head.rotation.z, tug * 0.04, 3.5, dt);

        tMatL.opacity = damp(tMatL.opacity, 0.75 + Math.sin(t * 16) * 0.12, 10, dt);
        tMatR.opacity = damp(tMatR.opacity, 0.75 + Math.cos(t * 16) * 0.12, 10, dt);
      } else if (p === 'untying') {
        // Turns gently back toward logo & unties the glowing knot with left hand
        rig.root.rotation.y = damp(rig.root.rotation.y, -Math.PI * 0.16, 3.2, dt);
        rig.root.rotation.z = damp(rig.root.rotation.z, -0.38, 3.2, dt);
        rig.root.rotation.x = damp(rig.root.rotation.x, 0.06, 3.2, dt);
        rig.root.position.y = damp(rig.root.position.y, 0.04, 3.2, dt);

        rig.armL.rotation.x = damp(rig.armL.rotation.x, 1.05 + Math.sin(t * 3.5) * 0.12, 5, dt);
        rig.armL.rotation.z = damp(rig.armL.rotation.z, -0.25, 5, dt);
        rig.forearmL.rotation.x = damp(rig.forearmL.rotation.x, -0.4 + Math.cos(t * 3.5) * 0.18, 5, dt);

        rig.armR.rotation.x = damp(rig.armR.rotation.x, 0.18, 4, dt);
        rig.armR.rotation.z = damp(rig.armR.rotation.z, 0.85, 4, dt);
        rig.forearmR.rotation.x = damp(rig.forearmR.rotation.x, -0.24, 4, dt);

        rig.head.rotation.y = damp(rig.head.rotation.y, -0.22, 4, dt);
        tMatL.opacity = damp(tMatL.opacity, 0.2, 6, dt);
        tMatR.opacity = damp(tMatR.opacity, 0.2, 6, dt);
      } else if (p === 'to-wall') {
        rig.root.rotation.y = damp(rig.root.rotation.y, -Math.PI * 0.22, 4, dt);
        rig.root.rotation.z = damp(rig.root.rotation.z, 0.22 + Math.sin(t * 1.8) * 0.08, 4, dt);
        rig.root.rotation.x = damp(rig.root.rotation.x, 0.08, 4, dt);
        rig.root.position.y = damp(rig.root.position.y, 0.06 + Math.sin(t * 1.8) * 0.12, 4.5, dt);

        rig.armL.rotation.x = damp(rig.armL.rotation.x, 0.15, 4.5, dt);
        rig.armL.rotation.z = damp(rig.armL.rotation.z, -0.95, 4.5, dt);
        rig.forearmL.rotation.x = damp(rig.forearmL.rotation.x, -0.25, 5, dt);
        rig.forearmL.rotation.z = damp(rig.forearmL.rotation.z, 0, 5, dt);

        rig.armR.rotation.x = damp(rig.armR.rotation.x, 0.12, 4.5, dt);
        rig.armR.rotation.z = damp(rig.armR.rotation.z, 1.05, 4.5, dt);
        rig.forearmR.rotation.x = damp(rig.forearmR.rotation.x, -0.25, 5, dt);
        rig.forearmR.rotation.z = damp(rig.forearmR.rotation.z, 0, 5, dt);

        rig.legL.rotation.x = damp(rig.legL.rotation.x, Math.sin(t * 1.9) * 0.22, 5, dt);
        rig.shinL.rotation.x = damp(rig.shinL.rotation.x, 0.34, 5, dt);
        rig.legR.rotation.x = damp(rig.legR.rotation.x, -Math.sin(t * 1.9) * 0.22, 5, dt);
        rig.shinR.rotation.x = damp(rig.shinR.rotation.x, 0.26, 5, dt);

        tMatL.opacity = damp(tMatL.opacity, 0.42, 7, dt);
        tMatR.opacity = damp(tMatR.opacity, 0.42, 7, dt);
      } else if (p === 'leaning') {
        // Ultra-slow dreamy tilted zero-G spacewalk posture
        const float = Math.sin(t * 0.28);
        const targetY = Math.PI * 0.16 + Math.sin(t * 0.1) * 0.5 + c.x * 0.36;
        const targetX = 0.18 + c.y * 0.12 + Math.cos(t * 0.12) * 0.08;
        const baseTilt = -0.62;

        rig.root.rotation.y = damp(rig.root.rotation.y, targetY, 1.4, dt);
        rig.root.rotation.x = damp(rig.root.rotation.x, targetX, 1.4, dt);
        rig.root.rotation.z = damp(rig.root.rotation.z, baseTilt + Math.sin(t * 0.14) * 0.2 + float * 0.05, 1.3, dt);
        rig.root.position.y = damp(rig.root.position.y, float * 0.08, 1.5, dt);

        if (isHov) {
          const wave = Math.sin(t * 2.8);
          rig.armR.rotation.x = damp(rig.armR.rotation.x, -0.22, 7, dt);
          rig.armR.rotation.z = damp(rig.armR.rotation.z, 2.25 + wave * 0.22, 8, dt);
          rig.forearmR.rotation.x = damp(rig.forearmR.rotation.x, -0.18, 8, dt);
          rig.forearmR.rotation.z = damp(rig.forearmR.rotation.z, wave * 0.36, 9, dt);

          rig.head.rotation.x = damp(rig.head.rotation.x, -0.06, 6, dt);
          rig.head.rotation.y = damp(rig.head.rotation.y, c.x * 0.24, 6, dt);
          rig.head.rotation.z = damp(rig.head.rotation.z, Math.sin(t * 2.8) * 0.08, 6, dt);
        } else {
          rig.armR.rotation.x = damp(rig.armR.rotation.x, -0.26 + Math.sin(t * 1.1) * 0.14, 4, dt);
          rig.armR.rotation.z = damp(rig.armR.rotation.z, 1.55 + Math.sin(t * 1.3) * 0.22, 4, dt);
          rig.forearmR.rotation.x = damp(rig.forearmR.rotation.x, -0.18, 4, dt);
          rig.forearmR.rotation.z = damp(rig.forearmR.rotation.z, 0.24 + Math.sin(t * 1.5) * 0.08, 4, dt);

          rig.head.rotation.x = damp(rig.head.rotation.x, c.y * 0.12, 4.5, dt);
          rig.head.rotation.y = damp(rig.head.rotation.y, c.x * 0.25, 4.5, dt);
          rig.head.rotation.z = damp(rig.head.rotation.z, 0.04, 4.5, dt);
        }

        rig.armL.rotation.x = damp(rig.armL.rotation.x, 0.08 + Math.cos(t * 1.2) * 0.12, 4, dt);
        rig.armL.rotation.z = damp(rig.armL.rotation.z, -0.92 + Math.sin(t * 1.15) * 0.18, 4, dt);
        rig.forearmL.rotation.x = damp(rig.forearmL.rotation.x, -0.22, 4, dt);
        rig.forearmL.rotation.z = damp(rig.forearmL.rotation.z, 0, 4, dt);

        // Relaxed bent zero-G legs gently drifting in space
        rig.legL.rotation.x = damp(rig.legL.rotation.x, 0.16 + Math.sin(t * 1.25) * 0.2, 4, dt);
        rig.shinL.rotation.x = damp(rig.shinL.rotation.x, 0.4 + Math.sin(t * 1.25 - 0.5) * 0.12, 4, dt);
        rig.legR.rotation.x = damp(rig.legR.rotation.x, -0.06 - Math.sin(t * 1.25) * 0.2, 4, dt);
        rig.shinR.rotation.x = damp(rig.shinR.rotation.x, 0.26 - Math.sin(t * 1.25 - 0.5) * 0.12, 4, dt);

        tMatL.opacity = damp(tMatL.opacity, isHov ? 0.5 : 0.18, 6, dt);
        tMatR.opacity = damp(tMatR.opacity, isHov ? 0.5 : 0.18, 6, dt);
      } else if (p === 'destroying') {
        rig.armL.rotation.z = damp(rig.armL.rotation.z, -2.05, 11, dt);
        rig.armR.rotation.z = damp(rig.armR.rotation.z, 2.05, 11, dt);
        rig.root.position.y = damp(rig.root.position.y, 0.1 + Math.abs(Math.sin(t * 8)) * 0.16, 12, dt);
        tMatL.opacity = damp(tMatL.opacity, 0.85, 12, dt);
        tMatR.opacity = damp(tMatR.opacity, 0.85, 12, dt);
      } else if (p === 'fetching') {
        rig.root.rotation.y = damp(rig.root.rotation.y, -Math.PI * 0.5, 9, dt);
        rig.root.rotation.z = damp(rig.root.rotation.z, 0.36, 9, dt);
        rig.legL.rotation.x = damp(rig.legL.rotation.x, Math.sin(t * 8.5) * 0.56, 12, dt);
        rig.shinL.rotation.x = damp(rig.shinL.rotation.x, Math.max(0.1, -Math.sin(t * 8.5 - 0.5) * 0.55), 12, dt);
        rig.legR.rotation.x = damp(rig.legR.rotation.x, -Math.sin(t * 8.5) * 0.56, 12, dt);
        rig.shinR.rotation.x = damp(rig.shinR.rotation.x, Math.max(0.1, Math.sin(t * 8.5 - 0.5) * 0.55), 12, dt);
        tMatL.opacity = damp(tMatL.opacity, 0.9, 12, dt);
        tMatR.opacity = damp(tMatR.opacity, 0.9, 12, dt);
      }

      // Project actual 3D glove world position -> screen coordinates so rope stays IN the Astronaut's hand!
      rig.root.updateMatrixWorld(true);
      tmpHandPos.set(0, -0.58, 0.02);
      rig.forearmL.localToWorld(tmpHandPos);
      tmpHandPos.project(camera);
      const rect = renderer.domElement.getBoundingClientRect();
      handWorldRef.current = {
        x: rect.left + (tmpHandPos.x * 0.5 + 0.5) * rect.width,
        y: rect.top + (-tmpHandPos.y * 0.5 + 0.5) * rect.height,
        ok: true,
      };

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      rig.dispose();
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
  const stageRef = useRef<HTMLDivElement>(null);
  const heroWrapRef = useRef<HTMLDivElement>(null);
  const ropePathRef = useRef<SVGPathElement>(null);
  const ropeStartRef = useRef<SVGCircleElement>(null);
  const ropeEndRef = useRef<SVGCircleElement>(null);
  const ropePingRef = useRef<SVGCircleElement>(null);
  const ropeSvgRef = useRef<SVGSVGElement>(null);
  const handWorldRef = useRef<{ x: number; y: number; ok: boolean }>({ x: 0, y: 0, ok: false });
  const logoHalfWRef = useRef(210);
  const phaseStateRef = useRef<Phase>('pulling');
  const [hovered, setHovered] = useState(false);
  const [cursorOffset, setCursorOffset] = useState({ x: 0, y: 0 });
  const [phase, setPhase] = useState<Phase>(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return 'leaning';
    }
    return 'pulling';
  });

  useEffect(() => {
    phaseStateRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const updateWidth = () => {
      if (logoWrapRef.current) {
        logoHalfWRef.current = Math.max(80, logoWrapRef.current.offsetWidth / 2);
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

  // Unified JS animation loop:
  // - Drives BOTH logo haul X and Astronaut (x, y) in sync (zero rope detachment!)
  // - Draws dynamic SVG tether directly from logo right edge -> Astronaut waist/hand every frame
  // - Uses unique random zero-G waypoints so every float cycle is different (never robotic loop!)
  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let posX = 0;
    let posY = 0;
    let targetX = 0;
    let targetY = 0;
    let initialized = false;
    let pullStart = performance.now();
    let prevPhase: Phase = phaseStateRef.current;

    const damp = (curr: number, target: number, speed: number, dt: number) =>
      curr + (target - curr) * (1 - Math.exp(-speed * dt));

    const pickRandomWaypoint = (w: number, h: number, currentX: number, currentY: number) => {
      const marginX = Math.min(130, w * 0.14);
      const marginY = Math.min(120, h * 0.16);
      const logoClearX = logoHalfWRef.current + 95;
      const logoClearY = 125;

      for (let attempt = 0; attempt < 18; attempt++) {
        const nx = marginX + Math.random() * Math.max(80, w - marginX * 2);
        const ny = marginY + Math.random() * Math.max(80, h - marginY * 2);
        const tooCloseToLogo = Math.abs(nx - w * 0.5) < logoClearX && Math.abs(ny - h * 0.45) < logoClearY;
        const tooCloseToSelf = Math.hypot(nx - currentX, ny - currentY) < 160;
        if (!tooCloseToLogo && !tooCloseToSelf) {
          return { x: nx, y: ny };
        }
      }
      // Safe fallback corners
      const leftSide = currentX > w * 0.5;
      return {
        x: leftSide ? marginX + 20 : w - marginX - 20,
        y: h * (0.28 + Math.random() * 0.48),
      };
    };

    const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const wrap = heroWrapRef.current;
      const stage = stageRef.current;
      const logoEl = logoWrapRef.current;
      if (!wrap || !stage) return;

      const w = wrap.clientWidth || window.innerWidth;
      const h = wrap.clientHeight || window.innerHeight;
      const p = phaseStateRef.current;

      if (p !== prevPhase) {
        if (p === 'pulling') pullStart = now;
        if (p === 'untying') pullStart = now;
        if (p === 'to-wall' || p === 'leaning') {
          const wp = pickRandomWaypoint(w, h, posX, posY);
          targetX = wp.x;
          targetY = wp.y;
        }
        prevPhase = p;
      }

      const ropeGap = 112; // tight realistic tether length right at gloved hand reach!
      const logoCenterOffset = 0;
      const offscreenLeftShift = -(w * 0.72 + logoHalfWRef.current + 180);

      if (!initialized) {
        posX = w * 0.5 + logoHalfWRef.current + ropeGap + offscreenLeftShift;
        posY = h * 0.5;
        targetX = w * 0.16;
        targetY = h * 0.58;
        initialized = true;
      }

      if (p === 'pulling') {
        const raw = Math.min(1, (now - pullStart) / 10500);
        const eased = easeInOutSine(raw);
        const shift = offscreenLeftShift * (1 - eased);
        if (logoEl) {
          logoEl.style.transform = `translateX(${shift.toFixed(1)}px)`;
        }
        posX = w * 0.5 + logoHalfWRef.current + ropeGap + shift;
        posY = h * 0.5 + Math.sin(now * 0.001) * 9;
      } else {
        if (logoEl) {
          logoEl.style.transform = `translateX(${logoCenterOffset}px)`;
        }
        if (p === 'untying') {
          // Stay close to logo knot while untying gently
          posX = damp(posX, w * 0.5 + logoHalfWRef.current + 96, 2.2, dt);
          posY = damp(posY, h * 0.5 + 4, 2.2, dt);
        } else if (p === 'to-wall' || p === 'leaning') {
          const dist = Math.hypot(targetX - posX, targetY - posY);
          if (dist < 42) {
            const wp = pickRandomWaypoint(w, h, posX, posY);
            targetX = wp.x;
            targetY = wp.y;
          }
          // Ultra-slow serene zero-G floating drift
          posX = damp(posX, targetX, p === 'to-wall' ? 0.3 : 0.11, dt);
          posY = damp(posY, targetY, p === 'to-wall' ? 0.3 : 0.11, dt);
        } else if (p === 'destroying') {
          // Hold exact position while reacting to shatter
        } else if (p === 'fetching') {
          posX = damp(posX, -220, 0.55, dt);
          posY = damp(posY, h * 0.5, 0.55, dt);
        }
      }

      // 3D depth perspective scaling: smaller higher (far), larger lower (close)
      const depthNorm = Math.max(0, Math.min(1, (posY - h * 0.18) / Math.max(h * 0.64, 1)));
      const targetScale = p === 'pulling' ? 0.96 : 0.62 + depthNorm * 0.58;
      const targetOpacity = p === 'pulling' ? 1 : 0.85 + depthNorm * 0.15;
      const currScale = Number(stage.dataset.scale || '1');
      const nextScale = damp(currScale, targetScale, 3.5, dt);
      stage.dataset.scale = String(nextScale);

      stage.style.left = `${posX}px`;
      stage.style.top = `${posY}px`;
      stage.style.transform = `translate(-50%, -50%) scale(${nextScale.toFixed(3)})`;
      stage.style.opacity = String(targetOpacity.toFixed(3));

      // Dynamically lock the glowing rope from the TIED knot inside logo edge -> Astronaut's REAL 3D glove!
      if ((p === 'pulling' || p === 'untying') && logoEl && ropePathRef.current && ropeStartRef.current && ropeEndRef.current && ropePingRef.current) {
        const wrapRect = wrap.getBoundingClientRect();
        const logoRect = logoEl.getBoundingClientRect();
        const stageRect = stage.getBoundingClientRect();
        const untieT = p === 'untying' ? Math.min(1, (now - pullStart) / 1900) : 0;

        // Knot tied directly onto the right edge of the logo's last letter ('N')
        const knotX = logoRect.right - wrapRect.left - 14;
        const knotY = logoRect.top + logoRect.height * 0.5 - wrapRect.top;

        // Hand position projected live from Three.js 3D glove!
        const hx = handWorldRef.current.ok
          ? handWorldRef.current.x - wrapRect.left
          : stageRect.left + stageRect.width * 0.42 - wrapRect.left;
        const hy = handWorldRef.current.ok
          ? handWorldRef.current.y - wrapRect.top
          : stageRect.top + stageRect.height * 0.48 - wrapRect.top;

        // During untying, rope detaches from knot, curls slack downward, and pulls back to hand!
        const x1 = knotX + (hx - knotX) * Math.pow(untieT, 1.4);
        const y1 = knotY + (hy - knotY) * Math.pow(untieT, 1.4) + Math.sin(untieT * Math.PI) * 34;
        const sag = p === 'untying' ? 12 + Math.sin(untieT * Math.PI) * 58 : 8 + Math.sin(now * 0.002) * 4;
        const mx = (x1 + hx) / 2;
        const my = (y1 + hy) / 2 + sag;

        if (ropeSvgRef.current) {
          ropeSvgRef.current.style.opacity = String((1 - Math.pow(untieT, 2)).toFixed(2));
        }

        ropePathRef.current.setAttribute('d', `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}`);
        ropeStartRef.current.setAttribute('cx', x1.toFixed(1));
        ropeStartRef.current.setAttribute('cy', y1.toFixed(1));
        ropeEndRef.current.setAttribute('cx', hx.toFixed(1));
        ropeEndRef.current.setAttribute('cy', hy.toFixed(1));
        ropePingRef.current.setAttribute('cx', hx.toFixed(1));
        ropePingRef.current.setAttribute('cy', hy.toFixed(1));
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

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
      timer = window.setTimeout(() => setPhase('untying'), 10500);
    } else if (phase === 'untying') {
      timer = window.setTimeout(() => setPhase('to-wall'), 1900);
    } else if (phase === 'to-wall') {
      timer = window.setTimeout(() => setPhase('leaning'), 1900);
    } else if (phase === 'leaning') {
      timer = window.setTimeout(() => setPhase('destroying'), restDurationMs);
    } else if (phase === 'destroying') {
      timer = window.setTimeout(() => setPhase('fetching'), 1100);
    } else if (phase === 'fetching') {
      timer = window.setTimeout(() => setPhase('pulling'), 2000);
    }

    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, [phase, restDurationMs]);

  const showRope = phase === 'pulling' || phase === 'untying';
  const imgClass =
    phase === 'destroying'
      ? 'robot-logo-destroy'
      : phase === 'fetching'
        ? 'opacity-0 scale-90'
        : 'opacity-100 scale-100';

  return (
    <div ref={heroWrapRef} className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {/* Full-hero live-synced glowing tether SVG (logo knot <-> Astronaut's REAL 3D glove + untying release!) */}
      {showRope && (
        <svg
          ref={ropeSvgRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[25] h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient id="kansanRope3dGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#c084fc" />
              <stop offset="100%" stopColor="#67e8f9" />
            </linearGradient>
            <filter id="kansanRopeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            ref={ropePathRef}
            d=""
            fill="none"
            stroke="url(#kansanRope3dGrad)"
            strokeWidth="4.2"
            strokeLinecap="round"
            filter="url(#kansanRopeGlow)"
          />
          <circle ref={ropeStartRef} cx="0" cy="0" r="4" className="fill-cyan-300" />
          <circle ref={ropePingRef} cx="0" cy="0" r="8" className="fill-cyan-300/35 animate-pulse" />
          <circle ref={ropeEndRef} cx="0" cy="0" r="4.8" className="fill-white" />
        </svg>
      )}

      {/* Centered Hero Logo — exact (50%, 50%) center of the spiral galaxy */}
      <div className="flex h-full w-full items-center justify-center px-4">
        <div
          ref={logoWrapRef}
          className="pointer-events-auto relative inline-flex items-center overflow-visible"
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

      {/* Sculpted PBR 3D Human Astronaut with generous square canvas (zero limb clipping!) */}
      <div
        ref={stageRef}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ transform: 'translate(-50%, -50%)' }}
        className={`absolute z-30 h-72 w-72 cursor-pointer sm:h-96 sm:w-96 ${
          phase === 'leaning' ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        title={phase === 'leaning' ? 'Hover to wave!' : undefined}
      >
        <HumanAstronautCanvas phase={phase} hovered={hovered} cursorOffset={cursorOffset} handWorldRef={handWorldRef} />

        {phase === 'leaning' && hovered && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-8 rounded-full bg-cyan-400/20 blur-2xl transition-opacity duration-300"
          />
        )}
      </div>
    </div>
  );
}
