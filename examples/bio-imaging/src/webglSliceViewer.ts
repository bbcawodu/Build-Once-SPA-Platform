import type { ColormapLut, SliceViewerSettings } from './bioTypes.ts';
import { PHANTOM_SIZE, renderPhantomTo2dCanvas } from './sheppLogan.ts';

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D u_tex;
uniform float u_low;
uniform float u_invWidth;
uniform int u_lut;
uniform vec2 u_texel;
varying vec2 v_uv;

float sampleWin(vec2 uv) {
  vec4 c = texture2D(u_tex, clamp(uv, 0.0, 1.0));
  float raw01 = (c.r * 256.0 + c.g) / 257.0;
  return clamp((raw01 - u_low) * u_invWidth, 0.0, 1.0);
}

vec3 applyLut(float x, int mode) {
  if (mode == 0) return vec3(x);
  if (mode == 2) {
    return vec3(clamp(x * 2.1, 0.0, 1.0), clamp((x - 0.35) * 1.9, 0.0, 1.0), clamp((x - 0.72) * 3.4, 0.0, 1.0));
  }
  if (mode == 3) {
    return vec3(x * 0.29, clamp(x * 1.4, 0.0, 1.0) * 0.92, clamp(x * 1.6, 0.0, 1.0));
  }
  return vec3(
    clamp(0.267 + x * (0.004 + x * 0.72), 0.0, 1.0),
    clamp(0.005 + x * (0.87 + x * 0.04), 0.0, 1.0),
    clamp(0.329 + x * (0.45 - x * 0.65), 0.0, 1.0)
  );
}

void main() {
  float val = sampleWin(v_uv);
  if (u_lut == 3) {
    float tl = sampleWin(v_uv + vec2(-u_texel.x, -u_texel.y));
    float tc = sampleWin(v_uv + vec2(0.0, -u_texel.y));
    float tr = sampleWin(v_uv + vec2(u_texel.x, -u_texel.y));
    float ml = sampleWin(v_uv + vec2(-u_texel.x, 0.0));
    float mr = sampleWin(v_uv + vec2(u_texel.x, 0.0));
    float bl = sampleWin(v_uv + vec2(-u_texel.x, u_texel.y));
    float bc = sampleWin(v_uv + vec2(0.0, u_texel.y));
    float br = sampleWin(v_uv + vec2(u_texel.x, u_texel.y));
    float gx = -tl + tr - 2.0 * ml + 2.0 * mr - bl + br;
    float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
    val = clamp(length(vec2(gx, gy)), 0.0, 1.0);
  }
  gl_FragColor = vec4(applyLut(val, u_lut), 1.0);
}
`;

function lutToInt(lut: ColormapLut): number {
  if (lut === 'grayscale') return 0;
  if (lut === 'viridis') return 1;
  if (lut === 'thermal') return 2;
  return 3;
}

function packUint16ToRgba(phantom: Uint16Array): Uint8Array {
  const rgba = new Uint8Array(phantom.length * 4);
  for (let i = 0; i < phantom.length; i += 1) {
    const v = phantom[i] ?? 0;
    const off = i * 4;
    rgba[off] = (v >>> 8) & 0xff;
    rgba[off + 1] = v & 0xff;
    rgba[off + 2] = 0;
    rgba[off + 3] = 255;
  }
  return rgba;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/** Active controller for the WebGL 16-bit medical slice viewer with automatic Canvas 2D fallback. */
export interface SliceViewerHandle {
  readonly backend: 'webgl' | 'canvas-2d';
  update(phantom: Uint16Array, settings: SliceViewerSettings): void;
  dispose(): void;
}

/** Mounts the GLSL 16-bit Shepp-Logan shader viewer or falls back seamlessly to Canvas 2D software rendering. */
export function mountMedicalSliceViewer(
  canvas: HTMLCanvasElement | null,
  initialPhantom: Uint16Array,
  initialSettings: SliceViewerSettings,
): SliceViewerHandle {
  if (!canvas) {
    return { backend: 'canvas-2d', update: () => {}, dispose: () => {} };
  }

  canvas.width = PHANTOM_SIZE;
  canvas.height = PHANTOM_SIZE;
  const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true });

  if (!gl) {
    renderPhantomTo2dCanvas(canvas, initialPhantom, initialSettings);
    return {
      backend: 'canvas-2d',
      update: (phantom, settings) => renderPhantomTo2dCanvas(canvas, phantom, settings),
      dispose: () => {},
    };
  }

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
  const prog = vs && fs ? gl.createProgram() : null;
  if (!vs || !fs || !prog) {
    renderPhantomTo2dCanvas(canvas, initialPhantom, initialSettings);
    return {
      backend: 'canvas-2d',
      update: (phantom, settings) => renderPhantomTo2dCanvas(canvas, phantom, settings),
      dispose: () => {},
    };
  }

  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, 'a_pos');
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const uTex = gl.getUniformLocation(prog, 'u_tex');
  const uLow = gl.getUniformLocation(prog, 'u_low');
  const uInvW = gl.getUniformLocation(prog, 'u_invWidth');
  const uLut = gl.getUniformLocation(prog, 'u_lut');
  const uTexel = gl.getUniformLocation(prog, 'u_texel');

  const draw = (phantom: Uint16Array, settings: SliceViewerSettings): void => {
    const rgba = packUint16ToRgba(phantom);
    gl.useProgram(prog);
    gl.viewport(0, 0, PHANTOM_SIZE, PHANTOM_SIZE);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, PHANTOM_SIZE, PHANTOM_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    gl.uniform1i(uTex, 0);

    const lowNorm = (settings.windowLevel - settings.windowWidth / 2) / 65535;
    const invWidthNorm = 65535 / Math.max(1, settings.windowWidth);
    gl.uniform1f(uLow, lowNorm);
    gl.uniform1f(uInvW, invWidthNorm);
    gl.uniform1i(uLut, lutToInt(settings.lut));
    gl.uniform2f(uTexel, 1 / PHANTOM_SIZE, 1 / PHANTOM_SIZE);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  draw(initialPhantom, initialSettings);

  return {
    backend: 'webgl',
    update: draw,
    dispose: () => {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}
