import { useEffect, useRef, useState } from 'react';

function supportsWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Calm 2D SVG mascot fallback used for prefers-reduced-motion or when WebGL is unavailable.
 */
function RobotSvg2D({ state = 'idle', size = 'stage' }) {
  const isHappy = state === 'happy' || state === 'wave';
  const isThinking = state === 'thinking';
  const isEmpathy = state === 'empathy';
  const isTalking = state === 'talking';
  const isPoint = state === 'point';

  const dim = size === 'launcher' ? 40 : 108;

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className="reca-robot-svg"
    >
      {/* Antenna */}
      <line x1="60" y1="14" x2="60" y2="25" stroke="#1F6B4A" strokeWidth="4" strokeLinecap="round" />
      <circle cx="60" cy="11" r="4.5" fill="#B8862B" />

      {/* Ear hubs */}
      <rect x="16" y="42" width="10" height="22" rx="5" fill="#1F6B4A" />
      <rect x="94" y="42" width="10" height="22" rx="5" fill="#1F6B4A" />

      {/* Rounded head */}
      <rect x="24" y="24" width="72" height="54" rx="22" fill="#FFFFFF" stroke="#CFE9DA" strokeWidth="2.5" />

      {/* Screen visor */}
      <rect x="33" y="34" width="54" height="34" rx="14" fill="#0F3D2E" />

      {/* Eyes */}
      {isHappy ? (
        <>
          <path d="M43 49c2-4 6-4 8 0" stroke="#E6F4EC" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M69 49c2-4 6-4 8 0" stroke="#E6F4EC" strokeWidth="3.2" strokeLinecap="round" />
        </>
      ) : isEmpathy ? (
        <>
          <line x1="42" y1="48" x2="50" y2="50" stroke="#E6F4EC" strokeWidth="3" strokeLinecap="round" />
          <line x1="78" y1="48" x2="70" y2="50" stroke="#E6F4EC" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx={isThinking ? 48 : 47} cy={isThinking ? 46 : 49} r="4.2" fill="#E6F4EC" />
          <circle cx={isThinking ? 74 : 73} cy={isThinking ? 46 : 49} r="4.2" fill="#E6F4EC" />
        </>
      )}

      {/* Mouth */}
      {isTalking ? (
        <ellipse cx="60" cy="59" rx="5.5" ry="4" fill="#3FA672" />
      ) : isEmpathy ? (
        <path d="M53 60c4-2.5 10-2.5 14 0" stroke="#CFE9DA" strokeWidth="2.6" strokeLinecap="round" />
      ) : isThinking ? (
        <circle cx="60" cy="58.5" r="2.6" fill="#CFE9DA" />
      ) : (
        <path d="M52 57.5c3.5 3.5 12.5 3.5 16 0" stroke="#E6F4EC" strokeWidth="2.8" strokeLinecap="round" />
      )}

      {size !== 'launcher' && (
        <>
          {/* Torso */}
          <rect x="36" y="82" width="48" height="28" rx="13" fill="#FFFFFF" stroke="#CFE9DA" strokeWidth="2.5" />
          <rect x="52" y="90" width="16" height="9" rx="4.5" fill="#1F6B4A" />
          <circle cx="60" cy="94.5" r="2" fill="#B8862B" />

          {/* Arms */}
          {state === 'wave' ? (
            <path d="M84 90 L99 73" stroke="#1F6B4A" strokeWidth="7" strokeLinecap="round" />
          ) : isPoint ? (
            <path d="M84 94 L102 99" stroke="#1F6B4A" strokeWidth="7" strokeLinecap="round" />
          ) : (
            <path d="M84 90 L94 102" stroke="#1F6B4A" strokeWidth="7" strokeLinecap="round" />
          )}
          <path d="M36 90 L26 102" stroke="#1F6B4A" strokeWidth="7" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Draws the animated robot visor screen texture onto an offscreen canvas.
 */
function drawVisorFace(ctx, { state, blinkAmt, lookX, lookY, mouthOpen, t }) {
  const w = 256;
  const h = 144;
  ctx.clearRect(0, 0, w, h);

  // Dark calm green screen background with subtle rounded inset
  ctx.fillStyle = '#144936';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#0F3D2E';
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(8, 8, w - 16, h - 16, 28);
  } else {
    ctx.rect(8, 8, w - 16, h - 16);
  }
  ctx.fill();

  // Subtle top bevel highlight (not neon, matte screen reflection)
  ctx.fillStyle = 'rgba(230, 244, 236, 0.08)';
  ctx.fillRect(20, 12, w - 40, 18);

  const eyeColor = '#E6F4EC';
  const mouthColor = state === 'talking' ? '#3FA672' : '#E6F4EC';

  const lx = 84 + lookX * 7;
  const rx = 172 + lookX * 7;
  let ey = 66 + lookY * 5;
  if (state === 'thinking') ey -= 8;

  ctx.strokeStyle = eyeColor;
  ctx.fillStyle = eyeColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (blinkAmt > 0.78) {
    // Closed blink lines
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lx - 14, ey);
    ctx.lineTo(lx + 14, ey);
    ctx.moveTo(rx - 14, ey);
    ctx.lineTo(rx + 14, ey);
    ctx.stroke();
  } else if (state === 'happy') {
    // Warm cheerful curved eyes
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(lx, ey + 5, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, ey + 5, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (state === 'empathy') {
    // Softer slightly angled empathetic eyes
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(lx - 13, ey - 3);
    ctx.lineTo(lx + 12, ey + 4);
    ctx.moveTo(rx + 13, ey - 3);
    ctx.lineTo(rx - 12, ey + 4);
    ctx.stroke();
  } else {
    // Rounded expressive eyes with slight squash on blink
    const scaleY = Math.max(0.18, 1 - blinkAmt);
    ctx.save();
    ctx.translate(lx, ey);
    ctx.scale(1, scaleY);
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(rx, ey);
    ctx.scale(1, scaleY);
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Mouth / thinking dots
  ctx.strokeStyle = mouthColor;
  ctx.fillStyle = mouthColor;
  if (state === 'thinking') {
    for (let i = 0; i < 3; i += 1) {
      const pulse = 0.45 + 0.55 * Math.max(0, Math.sin(t * 5 - i * 0.9));
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(106 + i * 22, 106, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (state === 'talking') {
    const ry = 4 + mouthOpen * 9;
    ctx.beginPath();
    ctx.ellipse(128, 104, 15, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (state === 'empathy') {
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(128, 114, 15, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
  } else {
    // Calm smile (wider on happy/wave)
    const width = state === 'happy' || state === 'wave' ? 22 : 17;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(128, 97, width, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  }
}

export function RobotAvatar3D({
  state = 'idle',
  active = true,
  size = 'stage',
  pointer = { x: 0, y: 0 },
  reducedMotion = false
}) {
  const hostRef = useRef(null);
  const stateRef = useRef(state);
  const pointerRef = useRef(pointer);
  const activeRef = useRef(active);
  const [fallback2D, setFallback2D] = useState(() => reducedMotion || !supportsWebGL());

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    pointerRef.current = pointer;
  }, [pointer]);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    if (reducedMotion) {
      setFallback2D(true);
      return undefined;
    }
    setFallback2D(!supportsWebGL());
    return undefined;
  }, [reducedMotion]);

  useEffect(() => {
    if (fallback2D || reducedMotion) return undefined;
    const container = hostRef.current;
    if (!container) return undefined;

    let cancelled = false;
    let rafId = null;
    let renderer = null;
    let scene = null;
    let visorTexture = null;
    let cleanupListeners = null;

    import('three')
      .then((THREE) => {
        if (cancelled || !hostRef.current) return;

        const width = container.clientWidth || (size === 'launcher' ? 56 : 320);
        const height = container.clientHeight || (size === 'launcher' ? 56 : 136);

        try {
          renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'low-power'
          });
        } catch {
          setFallback2D(true);
          return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(width, height, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 20);
        camera.position.set(0, size === 'launcher' ? 0.56 : 0.25, size === 'launcher' ? 3.1 : 4.2);

        // Soft studio lighting (no harsh glare)
        const hemi = new THREE.HemisphereLight('#ffffff', '#cfe9da', 1.35);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight('#ffffff', 1.15);
        keyLight.position.set(2.4, 3.2, 3.6);
        scene.add(keyLight);

        const fillLight = new THREE.DirectionalLight('#e6f4ec', 0.55);
        fillLight.position.set(-2.5, 0.6, 2.2);
        scene.add(fillLight);

        // Materials using design tokens
        const bodyMat = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          roughness: 0.38,
          metalness: 0.04
        });
        const accentGreenMat = new THREE.MeshStandardMaterial({
          color: '#1f6b4a',
          roughness: 0.42,
          metalness: 0.08
        });
        const softGreenMat = new THREE.MeshStandardMaterial({
          color: '#3fa672',
          roughness: 0.45,
          metalness: 0.05
        });
        const trimGreenMat = new THREE.MeshStandardMaterial({
          color: '#cfe9da',
          roughness: 0.5,
          metalness: 0.02
        });
        const brassMat = new THREE.MeshStandardMaterial({
          color: '#b8862b',
          roughness: 0.35,
          metalness: 0.35
        });

        // Visor canvas texture
        const visorCanvas = document.createElement('canvas');
        visorCanvas.width = 256;
        visorCanvas.height = 144;
        const visorCtx = visorCanvas.getContext('2d');
        visorTexture = new THREE.CanvasTexture(visorCanvas);
        visorTexture.colorSpace = THREE.SRGBColorSpace;
        const visorMat = new THREE.MeshBasicMaterial({ map: visorTexture });

        // Root robot group
        const root = new THREE.Group();
        scene.add(root);

        // Head group
        const headGroup = new THREE.Group();
        headGroup.position.set(0, 0.56, 0);
        root.add(headGroup);

        // Rounded capsule-like head shell
        const headGeo = new THREE.CapsuleGeometry(0.56, 0.44, 10, 20);
        headGeo.rotateZ(Math.PI / 2);
        headGeo.scale(1, 0.86, 0.78);
        const headMesh = new THREE.Mesh(headGeo, bodyMat);
        headGroup.add(headMesh);

        // Visor bezel frame (recessed behind visor plane)
        const bezelGeo = new THREE.CapsuleGeometry(0.28, 0.46, 6, 16);
        bezelGeo.rotateZ(Math.PI / 2);
        bezelGeo.scale(1, 1, 0.22);
        const bezelMesh = new THREE.Mesh(bezelGeo, accentGreenMat);
        bezelMesh.position.set(0, 0, 0.37);
        headGroup.add(bezelMesh);

        // Face visor plate (cleanly in front of bezel & head curve)
        const visorGeo = new THREE.PlaneGeometry(0.84, 0.48);
        const visorMesh = new THREE.Mesh(visorGeo, visorMat);
        visorMesh.position.set(0, 0, 0.46);
        headGroup.add(visorMesh);

        // Ear hubs
        const earGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.14, 16);
        earGeo.rotateZ(Math.PI / 2);
        const earL = new THREE.Mesh(earGeo, accentGreenMat);
        earL.position.set(-0.78, 0, 0);
        const earR = new THREE.Mesh(earGeo, accentGreenMat);
        earR.position.set(0.78, 0, 0);
        headGroup.add(earL, earR);

        // Antenna
        const stemGeo = new THREE.CylinderGeometry(0.032, 0.04, 0.24, 10);
        const stemMesh = new THREE.Mesh(stemGeo, accentGreenMat);
        stemMesh.position.set(0, 0.58, 0);
        const tipGeo = new THREE.SphereGeometry(0.075, 14, 14);
        const tipMesh = new THREE.Mesh(tipGeo, brassMat);
        tipMesh.position.set(0, 0.72, 0);
        headGroup.add(stemMesh, tipMesh);

        // Neck collar + Torso + Arms (full robot in stage mode)
        let leftArmPivot = null;
        let rightArmPivot = null;
        if (size !== 'launcher') {
          const neckGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 16);
          const neckMesh = new THREE.Mesh(neckGeo, softGreenMat);
          neckMesh.position.set(0, 0.04, 0);
          root.add(neckMesh);

          const torsoGeo = new THREE.CapsuleGeometry(0.42, 0.34, 10, 20);
          torsoGeo.scale(1.06, 0.92, 0.82);
          const torsoMesh = new THREE.Mesh(torsoGeo, bodyMat);
          torsoMesh.position.set(0, -0.34, 0);
          root.add(torsoMesh);

          const chestPadGeo = new THREE.CapsuleGeometry(0.11, 0.16, 6, 12);
          chestPadGeo.rotateZ(Math.PI / 2);
          chestPadGeo.scale(1, 0.8, 0.4);
          const chestPad = new THREE.Mesh(chestPadGeo, accentGreenMat);
          chestPad.position.set(0, -0.25, 0.33);
          root.add(chestPad);

          const chestDot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), brassMat);
          chestDot.position.set(0, -0.25, 0.38);
          root.add(chestDot);

          const beltMesh = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 8, 24), trimGreenMat);
          beltMesh.rotation.x = Math.PI / 2;
          beltMesh.scale.set(1.12, 0.85, 1);
          beltMesh.position.set(0, -0.54, 0);
          root.add(beltMesh);

          // Left arm (points down-right toward CTA when state === 'point')
          leftArmPivot = new THREE.Group();
          leftArmPivot.position.set(-0.53, -0.14, 0);
          const armGeo = new THREE.CapsuleGeometry(0.095, 0.3, 8, 14);
          const leftArmMesh = new THREE.Mesh(armGeo, accentGreenMat);
          leftArmMesh.position.set(0, -0.2, 0);
          const handGeo = new THREE.SphereGeometry(0.105, 12, 12);
          const leftHand = new THREE.Mesh(handGeo, trimGreenMat);
          leftHand.position.set(0, -0.4, 0);
          leftArmPivot.add(leftArmMesh, leftHand);
          root.add(leftArmPivot);

          // Right arm (waves when state === 'wave')
          rightArmPivot = new THREE.Group();
          rightArmPivot.position.set(0.53, -0.14, 0);
          const rightArmMesh = new THREE.Mesh(armGeo, accentGreenMat);
          rightArmMesh.position.set(0, -0.2, 0);
          const rightHand = new THREE.Mesh(handGeo, trimGreenMat);
          rightHand.position.set(0, -0.4, 0);
          rightArmPivot.add(rightArmMesh, rightHand);
          root.add(rightArmPivot);
        }

        // Animation state variables (lerped smoothly)
        const clockStart = performance.now();
        let nextBlinkAt = 2.6 + Math.random() * 2;
        let blinkProgress = -1;
        let lastFrameAt = clockStart;

        function renderOnce(now) {
          const dt = Math.min(0.05, (now - lastFrameAt) / 1000);
          lastFrameAt = now;
          const t = (now - clockStart) / 1000;
          const curState = stateRef.current;
          const ptr = pointerRef.current;

          // Natural eye blink every 3-5s
          if (blinkProgress < 0 && t >= nextBlinkAt) {
            blinkProgress = 0;
          }
          let blinkAmt = 0;
          if (blinkProgress >= 0) {
            blinkProgress += dt * 7.5;
            blinkAmt = Math.sin(Math.min(1, blinkProgress) * Math.PI);
            if (blinkProgress >= 1) {
              blinkProgress = -1;
              nextBlinkAt = t + 3.2 + Math.random() * 1.8;
            }
          }

          const mouthOpen = curState === 'talking' ? 0.5 + 0.5 * Math.sin(t * 16) : 0;

          drawVisorFace(visorCtx, {
            state: curState,
            blinkAmt,
            lookX: Math.max(-1, Math.min(1, ptr.x || 0)),
            lookY: Math.max(-1, Math.min(1, ptr.y || 0)),
            mouthOpen,
            t
          });
          visorTexture.needsUpdate = true;

          // Target pose per state
          let targetBodyY = Math.sin(t * 2.1) * 0.045;
          let targetHeadRotX = (ptr.y || 0) * 0.14;
          let targetHeadRotY = (ptr.x || 0) * 0.22;
          let targetHeadRotZ = 0;
          let targetLeftZ = -0.18;
          let targetLeftX = 0;
          let targetRightZ = 0.18;
          let targetRightX = 0;

          if (curState === 'wave') {
            targetBodyY = Math.sin(t * 3.4) * 0.05;
            targetHeadRotZ = -0.08;
            targetRightZ = 2.35 + Math.sin(t * 10.5) * 0.35;
            targetRightX = -0.25;
          } else if (curState === 'thinking') {
            targetHeadRotX = -0.14;
            targetHeadRotY = 0.18;
            targetHeadRotZ = 0.14;
            targetRightZ = 0.45;
            targetRightX = -0.55;
          } else if (curState === 'talking') {
            targetHeadRotX = Math.sin(t * 7) * 0.05;
            targetHeadRotY = (ptr.x || 0) * 0.18 + Math.sin(t * 3.2) * 0.06;
            targetLeftZ = -0.24 + Math.sin(t * 6) * 0.08;
            targetRightZ = 0.24 - Math.sin(t * 6) * 0.08;
          } else if (curState === 'happy') {
            targetBodyY = Math.abs(Math.sin(t * 4.5)) * 0.07;
            targetHeadRotX = Math.sin(t * 5.2) * 0.12;
            targetLeftZ = -0.35;
            targetRightZ = 0.35;
          } else if (curState === 'empathy') {
            targetHeadRotZ = 0.16;
            targetHeadRotX = 0.08;
            targetLeftZ = -0.12;
            targetRightZ = 0.12;
          } else if (curState === 'point') {
            targetHeadRotY = 0.22;
            targetHeadRotX = 0.12;
            targetRightZ = 1.05;
            targetRightX = -0.75;
          }

          const k = Math.min(1, dt * 8.5);
          root.position.y = THREE.MathUtils.lerp(root.position.y, targetBodyY, k);
          headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetHeadRotX, k);
          headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadRotY, k);
          headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, targetHeadRotZ, k);

          if (leftArmPivot && rightArmPivot) {
            leftArmPivot.rotation.z = THREE.MathUtils.lerp(leftArmPivot.rotation.z, targetLeftZ, k);
            leftArmPivot.rotation.x = THREE.MathUtils.lerp(leftArmPivot.rotation.x, targetLeftX, k);
            rightArmPivot.rotation.z = THREE.MathUtils.lerp(rightArmPivot.rotation.z, targetRightZ, k);
            rightArmPivot.rotation.x = THREE.MathUtils.lerp(rightArmPivot.rotation.x, targetRightX, k);
          }

          renderer.render(scene, camera);
        }

        function tick(now) {
          if (cancelled) return;
          if (activeRef.current && document.visibilityState === 'visible') {
            renderOnce(now);
            rafId = window.requestAnimationFrame(tick);
          } else {
            rafId = null;
          }
        }

        function startLoop() {
          if (cancelled || rafId !== null) return;
          if (activeRef.current && document.visibilityState === 'visible') {
            lastFrameAt = performance.now();
            rafId = window.requestAnimationFrame(tick);
          }
        }

        function onVisibility() {
          if (document.visibilityState === 'visible') {
            startLoop();
          } else if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
          }
        }

        function onResize() {
          if (!container || !renderer) return;
          const w = container.clientWidth || width;
          const h = container.clientHeight || height;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          renderOnce(performance.now());
        }

        function onContextLost(e) {
          e.preventDefault();
          setFallback2D(true);
        }

        document.addEventListener('visibilitychange', onVisibility);
        window.addEventListener('resize', onResize);
        renderer.domElement.addEventListener('webglcontextlost', onContextLost);

        cleanupListeners = () => {
          document.removeEventListener('visibilitychange', onVisibility);
          window.removeEventListener('resize', onResize);
          renderer?.domElement?.removeEventListener('webglcontextlost', onContextLost);
        };

        // Always render an initial crisp frame even if active toggles shortly after
        renderOnce(performance.now());
        startLoop();

        // Watch active changes without recreating scene
        container._resumeRecaLoop = startLoop;
      })
      .catch(() => {
        if (!cancelled) setFallback2D(true);
      });

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (cleanupListeners) cleanupListeners();
      if (scene) {
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
            else obj.material.dispose();
          }
        });
      }
      if (visorTexture) visorTexture.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [fallback2D, reducedMotion, size]);

  // Resume Three.js rAF loop whenever `active` flips back to true
  useEffect(() => {
    if (active && hostRef.current && typeof hostRef.current._resumeRecaLoop === 'function') {
      hostRef.current._resumeRecaLoop();
    }
  }, [active]);

  if (fallback2D) {
    return (
      <div className={`reca-avatar-host reca-avatar-host--${size}`} data-state={state}>
        <RobotSvg2D state={state} size={size} />
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      className={`reca-avatar-host reca-avatar-host--${size}`}
      data-state={state}
      aria-hidden="true"
    />
  );
}
