'use client';

import { useEffect, useRef } from 'react';
import useMusicStore from '@/store/useMusicStore';

const VERTEX_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SRC = `
precision mediump float;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uMouse;
uniform vec3 uAccent;

float bayer4(vec2 p) {
  vec2 c = floor(mod(p, 4.0));
  int x = int(c.x);
  int y = int(c.y);
  int idx = y * 4 + x;
  if (idx == 0) return 0.0/16.0;
  if (idx == 1) return 8.0/16.0;
  if (idx == 2) return 2.0/16.0;
  if (idx == 3) return 10.0/16.0;
  if (idx == 4) return 12.0/16.0;
  if (idx == 5) return 4.0/16.0;
  if (idx == 6) return 14.0/16.0;
  if (idx == 7) return 6.0/16.0;
  if (idx == 8) return 3.0/16.0;
  if (idx == 9) return 11.0/16.0;
  if (idx == 10) return 1.0/16.0;
  if (idx == 11) return 9.0/16.0;
  if (idx == 12) return 15.0/16.0;
  if (idx == 13) return 7.0/16.0;
  if (idx == 14) return 13.0/16.0;
  return 5.0/16.0;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float glyphMask(vec2 cellUv, float level) {
  vec2 p = abs(cellUv - 0.5);
  if (level < 0.2) {
    return step(max(p.x, p.y), 0.1);
  }
  if (level < 0.42) {
    return step(p.y, 0.1) * step(p.x, 0.34);
  }
  if (level < 0.68) {
    float h = step(p.y, 0.1) * step(p.x, 0.36);
    float v = step(p.x, 0.1) * step(p.y, 0.36);
    return max(h, v);
  }
  float ring = step(abs(max(p.x, p.y) - 0.3), 0.09);
  float dotCenter = step(max(p.x, p.y), 0.12);
  return max(ring, dotCenter);
}

void main() {
  float cellSize = 11.0;
  vec2 cell = floor(gl_FragCoord.xy / cellSize);
  vec2 cellUv = fract(gl_FragCoord.xy / cellSize);
  vec2 uv = (cell * cellSize) / uResolution;
  vec2 aspectUv = vec2((uv.x - 0.5) * (uResolution.x / uResolution.y), uv.y - 0.5);
  vec2 mouseUv = vec2((uMouse.x - 0.5) * (uResolution.x / uResolution.y), (1.0 - uMouse.y) - 0.5);

  float d = length(aspectUv - mouseUv);
  float ripple = sin(d * 18.0 - uTime * 2.6) * exp(-d * 2.6);

  float n1 = noise(aspectUv * 3.8 + vec2(uTime * 0.22, -uTime * 0.16));
  float n2 = noise(aspectUv * 8.2 - vec2(uTime * 0.35, uTime * 0.12));
  float signal = clamp(n1 * 0.62 + n2 * 0.38 + ripple * 0.42, 0.0, 1.0);

  float dither = bayer4(cell);
  float lit = step(dither * 0.85, signal - 0.18);
  float mask = glyphMask(cellUv, signal) * lit;

  float scanline = 0.92 + 0.08 * sin(gl_FragCoord.y * 1.6);
  vec3 bg = vec3(0.055, 0.047, 0.059);
  vec3 bone = vec3(0.918, 0.898, 0.863);
  vec3 ink = mix(bone * 0.32, uAccent, smoothstep(0.35, 0.82, signal));

  vec3 col = mix(bg, ink, mask * 0.88) * scanline;
  gl_FragColor = vec4(col, 1.0);
}
`;

export function AsciiSignalCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const locPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'uResolution');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uMouse = gl.getUniformLocation(prog, 'uMouse');
    const uAccent = gl.getUniformLocation(prog, 'uAccent');

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    let accent: [number, number, number] = [0.85, 0.46, 0.34];
    let rafId = 0;
    const startTime = performance.now();

    const syncAccent = () => {
      const raw = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim();
      const parts = raw.split(/\s+/).map(Number);
      if (parts.length >= 3 && parts.every(Number.isFinite)) {
        accent = [parts[0] / 255, parts[1] / 255, parts[2] / 255];
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      syncAccent();
      if (reduce) render(startTime);
    };

    const render = (now: number) => {
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, reduce ? 0 : (now - startTime) * 0.001);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.uniform3f(uAccent, accent[0], accent[1], accent[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (!reduce) rafId = requestAnimationFrame(render);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.tx = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      mouse.ty = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    window.addEventListener('pointermove', onMove, { passive: true });

    const unsub = useMusicStore.subscribe(() => {
      syncAccent();
      if (reduce) render(startTime);
    });

    resize();
    render(startTime);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      unsub();
      window.removeEventListener('pointermove', onMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className={`block h-full w-full ${className}`} />;
}
