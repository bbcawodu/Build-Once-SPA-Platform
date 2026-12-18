/** Active controller for the interactive 3D B-DNA double helix renderer (WebGL + Canvas 2D fallback). */
export interface HelixViewerHandle {
  readonly backend: 'webgl' | 'canvas-2d';
  setSequence(dna: string, highlightCodonIndex: number): void;
  dispose(): void;
}

interface HelixSegment {
  readonly x1: number;
  readonly y1: number;
  readonly z1: number;
  readonly x2: number;
  readonly y2: number;
  readonly z2: number;
  readonly color: readonly [number, number, number];
  readonly glow: boolean;
}

const VERT_HELIX = `
attribute vec3 a_pos;
attribute vec3 a_col;
uniform float u_yaw;
uniform float u_pitch;
uniform float u_aspect;
varying vec3 v_col;
void main() {
  float cy = cos(u_yaw); float sy = sin(u_yaw);
  float cp = cos(u_pitch); float sp = sin(u_pitch);
  vec3 p1 = vec3(a_pos.x * cy - a_pos.z * sy, a_pos.y, a_pos.x * sy + a_pos.z * cy);
  vec3 p2 = vec3(p1.x, p1.y * cp - p1.z * sp, p1.y * sp + p1.z * cp);
  float z = p2.z + 3.4;
  gl_Position = vec4((p2.x / z) * (1.8 / u_aspect), (p2.y / z) * 1.8, (p2.z) * 0.1, 1.0);
  gl_PointSize = 6.5;
  v_col = a_col;
}
`;

const FRAG_HELIX = `
precision mediump float;
varying vec3 v_col;
void main() {
  gl_FragColor = vec4(v_col, 1.0);
}
`;

function buildHelixSegments(dna: string, highlightCodonIndex: number): HelixSegment[] {
  const segs: HelixSegment[] = [];
  const n = Math.max(12, dna.length);
  const r = 0.56;
  let prevA: readonly [number, number, number] | null = null;
  let prevB: readonly [number, number, number] | null = null;

  for (let i = 0; i < n; i += 1) {
    const ch = dna[i] ?? 'A';
    const angle = i * 0.54;
    const y = ((i / (n - 1)) - 0.5) * 2.15;

    const ax = Math.cos(angle) * r;
    const az = Math.sin(angle) * r;
    const bx = Math.cos(angle + Math.PI) * r;
    const bz = Math.sin(angle + Math.PI) * r;

    const isHighlighted = Math.floor(i / 3) === highlightCodonIndex;
    const isAT = ch === 'A' || ch === 'T';
    const rungColor: readonly [number, number, number] = isHighlighted
      ? [1.0, 0.85, 0.25]
      : isAT
        ? [0.22, 0.74, 0.97]
        : [0.06, 0.73, 0.51];

    segs.push({ x1: ax, y1: y, z1: az, x2: bx, y2: y, z2: bz, color: rungColor, glow: isHighlighted });

    if (prevA && prevB) {
      segs.push({ x1: prevA[0], y1: prevA[1], z1: prevA[2], x2: ax, y2: y, z2: az, color: [0.62, 0.72, 0.86], glow: false });
      segs.push({ x1: prevB[0], y1: prevB[1], z1: prevB[2], x2: bx, y2: y, z2: bz, color: [0.52, 0.63, 0.78], glow: false });
    }

    prevA = [ax, y, az];
    prevB = [bx, y, bz];
  }

  return segs;
}

function drawHelix2dFallback(
  canvas: HTMLCanvasElement,
  segs: readonly HelixSegment[],
  yaw: number,
  pitch: number,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, w, h);

  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);

  const project = (x: number, y: number, z: number): readonly [number, number] => {
    const x1 = x * cy - z * sy;
    const z1 = x * sy + z * cy;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp + 3.4;
    const scale = Math.min(w, h) * 0.92;
    return [w * 0.5 + (x1 / z2) * scale, h * 0.5 - (y2 / z2) * scale];
  };

  for (const s of segs) {
    const [sx1, sy1] = project(s.x1, s.y1, s.z1);
    const [sx2, sy2] = project(s.x2, s.y2, s.z2);

    ctx.strokeStyle = `rgb(${Math.round(s.color[0] * 255)}, ${Math.round(s.color[1] * 255)}, ${Math.round(s.color[2] * 255)})`;
    ctx.lineWidth = s.glow ? 3.2 : 1.9;

    ctx.beginPath();
    ctx.moveTo(sx1, sy1);
    ctx.lineTo(sx2, sy2);
    ctx.stroke();
  }
}

/** Mounts an interactive 3D B-DNA double helix (drag-to-orbit, reduced-motion aware, WebGL + 2D fallback). */
export function mountDnaHelixViewer(
  canvas: HTMLCanvasElement | null,
  initialDna: string,
  initialCodonIndex: number,
): HelixViewerHandle {
  if (!canvas) {
    return { backend: 'canvas-2d', setSequence: () => {}, dispose: () => {} };
  }

  canvas.width = 420;
  canvas.height = 300;
  let segs = buildHelixSegments(initialDna, initialCodonIndex);
  let yaw = 0.55;
  let pitch = 0.22;

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let rafId = 0;

  const reducedMotion =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const gl = canvas.getContext('webgl', { antialias: true, preserveDrawingBuffer: true });
  let program: WebGLProgram | null = null;
  let vbo: WebGLBuffer | null = null;

  if (gl) {
    const vs = gl.createShader(gl.VERTEX_SHADER);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    if (vs && fs) {
      gl.shaderSource(vs, VERT_HELIX);
      gl.compileShader(vs);
      gl.shaderSource(fs, FRAG_HELIX);
      gl.compileShader(fs);
      program = gl.createProgram();
      if (program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        vbo = gl.createBuffer();
      }
    }
  }

  const backend: 'webgl' | 'canvas-2d' = gl && program && vbo ? 'webgl' : 'canvas-2d';

  const paint = (): void => {
    if (backend === 'webgl' && gl && program && vbo) {
      const verts = new Float32Array(segs.length * 12);
      for (let i = 0; i < segs.length; i += 1) {
        const s = segs[i]!;
        const o = i * 12;

        verts.set([s.x1, s.y1, s.z1, s.color[0], s.color[1], s.color[2]], o);
        verts.set([s.x2, s.y2, s.z2, s.color[0], s.color[1], s.color[2]], o + 6);
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.027, 0.035, 0.059, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);

      const posLoc = gl.getAttribLocation(program, 'a_pos');
      const colLoc = gl.getAttribLocation(program, 'a_col');
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(colLoc);
      gl.vertexAttribPointer(colLoc, 3, gl.FLOAT, false, 24, 12);

      gl.uniform1f(gl.getUniformLocation(program, 'u_yaw'), yaw);
      gl.uniform1f(gl.getUniformLocation(program, 'u_pitch'), pitch);
      gl.uniform1f(gl.getUniformLocation(program, 'u_aspect'), canvas.width / canvas.height);
      gl.drawArrays(gl.LINES, 0, segs.length * 2);
      gl.drawArrays(gl.POINTS, 0, segs.length * 2);
    } else {
      drawHelix2dFallback(canvas, segs, yaw, pitch);
    }
  };

  const onDown = (e: PointerEvent): void => { dragging = true; lastX = e.clientX; lastY = e.clientY; };
  const onMove = (e: PointerEvent): void => {
    if (!dragging) return;
    yaw += (e.clientX - lastX) * 0.012;
    pitch = Math.max(-1.1, Math.min(1.1, pitch + (e.clientY - lastY) * 0.01));
    lastX = e.clientX;
    lastY = e.clientY;
    paint();
  };
  const onUp = (): void => { dragging = false; };

  canvas.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);

  const tick = (): void => {
    if (!dragging && !reducedMotion) {
      yaw += 0.01;
      paint();
    }
    if (!reducedMotion && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
    }
  };

  paint();
  if (!reducedMotion && typeof requestAnimationFrame === 'function') {
    rafId = requestAnimationFrame(tick);
  }

  return {
    backend,
    setSequence: (dna, highlightCodonIndex) => {
      segs = buildHelixSegments(dna, highlightCodonIndex);
      paint();
    },
    dispose: () => {
      if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (gl && vbo) gl.deleteBuffer(vbo);
      if (gl && program) gl.deleteProgram(program);
    },
  };
}
