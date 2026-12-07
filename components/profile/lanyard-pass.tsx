"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import { CheckCircleSolid, Refresh } from "iconoir-react";
import {
  createBackPassTexture,
  createFrontPassTexture,
  createStrapTexture,
  type PassTextureData,
} from "@/components/profile/lanyard-textures";

export type LanyardPassProps = PassTextureData;

// Physics constants mirroring Kern_LanyardPass (shorter lace, larger ID card)
const JOINTS = 4;
const SEG_LEN = 0.36;
const CARD_W = 1.98;
const CARD_H = 2.64;
const CARD_D = 0.06;
const ROPE_ITERS = 18;
const GRAVITY = -22;
const AIR_DAMP = 0.985;
const DT = 1 / 60;
const STRAP_SEGS = 32;
const STRAP_HALF_W = 0.125;
const CLIP_Y = 2.55;

interface RopeJoint {
  x: number;
  y: number;
  z: number;
  ox: number;
  oy: number;
  oz: number;
  pinned: boolean;
}

function createRoundedCardShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return s;
}

function buildFlatRibbonGeometry(segments: number): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i += 1) {
    const v = i / segments;
    uvs[i * 4] = 0;
    uvs[i * 4 + 1] = v;
    uvs[i * 4 + 2] = 1;
    uvs[i * 4 + 3] = v;
    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  return geom;
}

function updateRibbonGeometry(
  geom: THREE.BufferGeometry,
  curve: THREE.CatmullRomCurve3,
  segments: number,
  halfWidth: number
) {
  const posAttr = geom.getAttribute("position") as THREE.BufferAttribute;
  const pts = curve.getPoints(segments);
  const tangent = new THREE.Vector3();
  const side = new THREE.Vector3();
  const forward = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= segments; i += 1) {
    const p = pts[i];
    if (i < segments) {
      tangent.subVectors(pts[i + 1], p).normalize();
    } else {
      tangent.subVectors(p, pts[i - 1]).normalize();
    }
    side.crossVectors(tangent, forward);
    if (side.lengthSq() < 1e-4) {
      side.set(1, 0, 0);
    } else {
      side.normalize();
    }

    const idx = i * 2;
    posAttr.setXYZ(
      idx,
      p.x - side.x * halfWidth,
      p.y - side.y * halfWidth,
      p.z - side.z * halfWidth
    );
    posAttr.setXYZ(
      idx + 1,
      p.x + side.x * halfWidth,
      p.y + side.y * halfWidth,
      p.z + side.z * halfWidth
    );
  }
  posAttr.needsUpdate = true;
  geom.computeVertexNormals();
}

export function LanyardPass(props: LanyardPassProps) {
  const {
    fullName,
    email,
    avatarUrl,
    memberId,
    statusLabel,
    university,
    location,
    skills,
    applicationsCount,
    interviewsCount,
  } = props;

  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const flippedRef = useRef(false);

  useEffect(() => {
    flippedRef.current = flipped;
  }, [flipped]);

  const skillsKey = skills.join("|");

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      const frame = requestAnimationFrame(() => setWebglFailed(true));
      return () => cancelAnimationFrame(frame);
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 280);
    const height = Math.max(container.clientHeight, 440);
    renderer.setSize(width, height, false);

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.05, 6.75);
    camera.lookAt(0, -0.05, 0);

    // Studio 3-point lighting for realistic card gloss + brushed metal clasp
    const hemi = new THREE.HemisphereLight(0xffffff, 0xe8e6e1, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(3.4, 5.2, 5.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xeef4ff, 0.55);
    fillLight.position.set(-4.0, 2.0, 4.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.75);
    rimLight.position.set(-2.5, 3.5, -4.2);
    scene.add(rimLight);

    // Textures
    const passData: PassTextureData = {
      fullName,
      email,
      avatarUrl,
      memberId,
      statusLabel,
      university,
      location,
      skills: skillsKey ? skillsKey.split("|") : [],
      applicationsCount,
      interviewsCount,
    };
    const frontTex = createFrontPassTexture(passData);
    const backTex = createBackPassTexture(passData);
    const strapTex = createStrapTexture();

    // 3D Thick Rounded Card Assembly
    const cardGroup = new THREE.Group();
    scene.add(cardGroup);

    const cardShape = createRoundedCardShape(CARD_W, CARD_H, 0.14);
    const edgeGeom = new THREE.ExtrudeGeometry(cardShape, {
      depth: CARD_D,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 16,
    });
    edgeGeom.translate(0, 0, -CARD_D / 2);

    const edgeMat = new THREE.MeshStandardMaterial({
      color: 0xe6e4de,
      roughness: 0.42,
      metalness: 0.05,
    });
    const edgeMesh = new THREE.Mesh(edgeGeom, edgeMat);
    // Offset card downward so cardGroup origin sits right at the top punch hole!
    const holeOffsetY = -(CARD_H / 2 - 0.12);
    edgeMesh.position.y = holeOffsetY;
    cardGroup.add(edgeMesh);

    const faceGeom = new THREE.ShapeGeometry(cardShape, 16);
    // Remap ShapeGeometry UVs from [-w/2..w/2, -h/2..h/2] to [0..1, 0..1]
    const uvAttr = faceGeom.getAttribute("uv") as THREE.BufferAttribute;
    const posAttr = faceGeom.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i += 1) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      uvAttr.setXY(i, (px + CARD_W / 2) / CARD_W, (py + CARD_H / 2) / CARD_H);
    }
    uvAttr.needsUpdate = true;

    const frontMat = new THREE.MeshPhysicalMaterial({
      map: frontTex,
      roughness: 0.24,
      metalness: 0.02,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    });
    const frontMesh = new THREE.Mesh(faceGeom, frontMat);
    frontMesh.position.set(0, holeOffsetY, CARD_D / 2 + 0.014);
    cardGroup.add(frontMesh);

    const backMat = new THREE.MeshPhysicalMaterial({
      map: backTex,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.35,
      clearcoatRoughness: 0.28,
    });
    const backMesh = new THREE.Mesh(faceGeom, backMat);
    backMesh.rotation.y = Math.PI;
    backMesh.position.set(0, holeOffsetY, -(CARD_D / 2 + 0.014));
    cardGroup.add(backMesh);

    // 3D Brushed Metal Clasp & Wire Hook attached to cardGroup origin
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0xa3a6ad,
      metalness: 0.85,
      roughness: 0.24,
    });

    const ringGeom = new THREE.TorusGeometry(0.085, 0.02, 12, 24);
    const ringMesh = new THREE.Mesh(ringGeom, metalMat);
    ringMesh.position.set(0, 0.08, 0);
    cardGroup.add(ringMesh);

    const claspGeom = new THREE.BoxGeometry(0.24, 0.16, 0.09);
    const claspMesh = new THREE.Mesh(claspGeom, metalMat);
    claspMesh.position.set(0, 0.21, 0);
    cardGroup.add(claspMesh);

    // Dynamic 3D Ribbed Woven Ribbon Strap
    const strapGeom = buildFlatRibbonGeometry(STRAP_SEGS);
    const strapMat = new THREE.MeshStandardMaterial({
      map: strapTex,
      roughness: 0.85,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const strapMesh = new THREE.Mesh(strapGeom, strapMat);
    scene.add(strapMesh);

    // Verlet Rope Simulation (starts slightly tilted for a lively natural drop-in swing!)
    const clip: RopeJoint = {
      x: 0,
      y: CLIP_Y,
      z: 0,
      ox: 0,
      oy: CLIP_Y,
      oz: 0,
      pinned: true,
    };

    const joints: RopeJoint[] = [];
    const initialSwing = prefersReducedMotion ? 0 : 0.26;
    for (let i = 0; i < JOINTS; i += 1) {
      const dist = SEG_LEN * (i + 1);
      const x = Math.sin(initialSwing) * dist;
      const y = CLIP_Y - Math.cos(initialSwing) * dist;
      joints.push({
        x,
        y,
        z: 0,
        ox: x,
        oy: y,
        oz: 0,
        pinned: false,
      });
    }

    const chain = [clip, ...joints];
    const holeJoint = joints[JOINTS - 1];

    // Pointer drag & spin state
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const hitPoint = new THREE.Vector3();
    let dragging = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let spinY = prefersReducedMotion ? 0 : 0.14;
    let spinVel = 0;
    let lastClientX = 0;
    let simTime = 0;

    function updatePointer(event: PointerEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    }

    function onPointerDown(event: PointerEvent) {
      updatePointer(event);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects([frontMesh, backMesh, edgeMesh]);
      if (hits.length === 0) return;

      dragging = true;
      lastClientX = event.clientX;
      renderer.domElement.setPointerCapture(event.pointerId);
      renderer.domElement.style.cursor = "grabbing";

      if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        dragOffsetX = holeJoint.x - hitPoint.x;
        dragOffsetY = holeJoint.y - hitPoint.y;
      }
    }

    function onPointerMove(event: PointerEvent) {
      updatePointer(event);
      if (!dragging) {
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects([frontMesh, backMesh, edgeMesh]);
        renderer.domElement.style.cursor = hits.length > 0 ? "grab" : "default";
        return;
      }

      const dxClient = event.clientX - lastClientX;
      lastClientX = event.clientX;
      // Add natural 3D spin torque when flicking/dragging horizontally
      spinVel += dxClient * 0.0028;

      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(dragPlane, hitPoint)) {
        const targetX = Math.max(-2.1, Math.min(2.1, hitPoint.x + dragOffsetX));
        const targetY = Math.max(-1.6, Math.min(1.6, hitPoint.y + dragOffsetY));
        holeJoint.ox = holeJoint.x;
        holeJoint.oy = holeJoint.y;
        holeJoint.x = targetX;
        holeJoint.y = targetY;
      }
    }

    function onPointerUp(event: PointerEvent) {
      if (!dragging) return;
      dragging = false;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
      renderer.domElement.style.cursor = "grab";
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 240);
      const h = Math.max(entry.contentRect.height, 400);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(container);

    const curvePoints = chain.map((j) => new THREE.Vector3(j.x, j.y, j.z));
    const curve = new THREE.CatmullRomCurve3(curvePoints);

    let rafId = 0;

    function stepPhysics() {
      simTime += DT;

      if (!prefersReducedMotion) {
        holeJoint.pinned = dragging;

        for (const j of joints) {
          if (j.pinned) continue;
          const vx = (j.x - j.ox) * AIR_DAMP;
          const vy = (j.y - j.oy) * AIR_DAMP;
          const vz = (j.z - j.oz) * AIR_DAMP;
          j.ox = j.x;
          j.oy = j.y;
          j.oz = j.z;
          j.x += vx;
          j.y += vy + GRAVITY * DT * DT;
          j.z += vz;
        }

        // Subtle ambient air sway when idle
        if (!dragging) {
          holeJoint.x += Math.sin(simTime * 1.15) * 0.00055;
        }

        // Verlet distance constraint solver
        for (let iter = 0; iter < ROPE_ITERS; iter += 1) {
          for (let i = 0; i < chain.length - 1; i += 1) {
            const a = chain[i];
            const b = chain[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dz = b.z - a.z;
            const dist = Math.hypot(dx, dy, dz) || 1e-6;
            const diff = (dist - SEG_LEN) / dist;
            if (a.pinned && !b.pinned) {
              b.x -= dx * diff;
              b.y -= dy * diff;
              b.z -= dz * diff;
            } else if (!a.pinned && b.pinned) {
              a.x += dx * diff;
              a.y += dy * diff;
              a.z += dz * diff;
            } else if (!a.pinned && !b.pinned) {
              a.x += dx * diff * 0.5;
              a.y += dy * diff * 0.5;
              a.z += dz * diff * 0.5;
              b.x -= dx * diff * 0.5;
              b.y -= dy * diff * 0.5;
              b.z -= dz * diff * 0.5;
            }
          }
        }

        // Gentle spring returning Y-spin toward front (0) or back (PI) when flipped
        const baseSpin = flippedRef.current ? Math.PI : 0;
        const targetSpin = baseSpin + Math.sin(simTime * 0.6) * 0.08;
        const spinError = Math.atan2(
          Math.sin(spinY - targetSpin),
          Math.cos(spinY - targetSpin)
        );
        spinVel += -spinError * 0.055;
        spinVel *= 0.91;
        spinY += spinVel;
      } else {
        spinY = flippedRef.current ? Math.PI : 0;
      }

      // Sync card transform to rope end joint
      const prevJoint = joints[JOINTS - 2];
      const ropeAngleZ = Math.atan2(
        holeJoint.x - prevJoint.x,
        prevJoint.y - holeJoint.y
      );

      cardGroup.position.set(holeJoint.x, holeJoint.y - 0.16, holeJoint.z);
      cardGroup.rotation.z = ropeAngleZ * 0.85;
      cardGroup.rotation.y = spinY;
      cardGroup.rotation.x = Math.max(
        -0.3,
        Math.min(0.3, (holeJoint.y - holeJoint.oy) * 2.2)
      );

      // Update 3D ribbon strap along live Verlet curve
      for (let i = 0; i < chain.length; i += 1) {
        curvePoints[i].set(chain[i].x, chain[i].y, chain[i].z);
      }
      curvePoints[chain.length - 1].y += 0.08;
      updateRibbonGeometry(strapGeom, curve, STRAP_SEGS, STRAP_HALF_W);
    }

    function animate() {
      stepPhysics();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);

      edgeGeom.dispose();
      faceGeom.dispose();
      ringGeom.dispose();
      claspGeom.dispose();
      strapGeom.dispose();
      edgeMat.dispose();
      frontMat.dispose();
      backMat.dispose();
      metalMat.dispose();
      strapMat.dispose();
      frontTex.dispose();
      backTex.dispose();
      strapTex.dispose();
      renderer.dispose();
    };
  }, [
    fullName,
    email,
    avatarUrl,
    memberId,
    statusLabel,
    university,
    location,
    skillsKey,
    applicationsCount,
    interviewsCount,
    prefersReducedMotion,
  ]);

  if (webglFailed) {
    return (
      <div className="flex flex-col items-center">
        <div className="w-[252px] overflow-hidden rounded-[20px] border border-black/10 bg-[#faf9f6] p-5 text-[#0b0c0b] shadow-lg">
          <p className="text-2xl font-bold tracking-[-0.03em]">workslop</p>
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-[#8a8b8a]">
            CAREER PASS
          </p>
          <div className="mt-6 flex items-center gap-1.5">
            <p className="truncate font-bold">{fullName}</p>
            <CheckCircleSolid className="h-4 w-4 text-[#22c55e]" />
          </div>
          <p className="truncate text-xs text-[#747574]">{email}</p>
          <p className="mt-4 font-mono text-xs font-semibold">{memberId}</p>
        </div>
        <p className="mt-3 text-[11px] font-medium text-[var(--ink-muted)]">
          Your potential, all in one place.
        </p>
      </div>
    );
  }

  return (
    <div className="relative z-30 flex flex-col items-center select-none lg:-mt-[88px]">
      <div
        ref={containerRef}
        aria-label="Interactive 3D workslop Career Pass lanyard — drag to swing and spin"
        className="h-[480px] w-[320px] sm:h-[510px] sm:w-[340px]"
      />
      <div className="-mt-4 flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={() => setFlipped((prev) => !prev)}
          aria-pressed={flipped}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--surface-cream)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-stone)]"
        >
          <Refresh className="h-3.5 w-3.5" strokeWidth={2} />
          <span>{flipped ? "Show front" : "Flip pass"}</span>
        </button>
        <p className="text-[11px] font-medium text-[var(--ink-muted)]">
          Your potential, all in one place.
        </p>
      </div>
    </div>
  );
}
