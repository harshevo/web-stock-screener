"use client";

import { useEffect, useRef } from "react";
import { cssRgb, useTheme } from "@/lib/color";

const VERT = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

/*
 * A live chart drawn per pixel on a transparent canvas, over the page's
 * radial wash: a faint grid that scrolls with time; one price line with a
 * soft glow and a light running along it, its area fading beneath, and two
 * quieter lines behind; at "now" a dot that pulses, with a dashed rule to the
 * edge. Everything fades out toward the bottom and sides, so the layer has
 * no visible edge. The lines are value-noise random walks scrolled left, so
 * the price keeps ticking at the dot.
 */
const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec3 uBg;
uniform vec3 uDeep;
uniform vec3 uLine;

const float SPEED = 16.0; // css px a second

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float noise(float x) {
  float i = floor(x), f = fract(x);
  return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)) * 2.0 - 1.0;
}
float fbm(float x) {
  float v = 0.0, a = 0.55;
  for (int i = 0; i < 5; i++) { v += a * noise(x); x = x * 2.1 + 13.7; a *= 0.5; }
  return v;
}

// a path's height in css px at css-px x; it drifts up left to right
float path(float x, float seed, float base, float amp, vec2 size) {
  float w = (x + uTime * SPEED) / 170.0;
  return size.y * (base + amp * fbm(w + seed) + 0.1 * (x / size.x - 0.5));
}

// distance in css px from p to a path, across the slope
float dist(vec2 p, float seed, float base, float amp, vec2 size) {
  float y = path(p.x, seed, base, amp, size);
  float slope = (path(p.x + 1.0, seed, base, amp, size) - path(p.x - 1.0, seed, base, amp, size)) * 0.5;
  return abs(p.y - y) / sqrt(1.0 + slope * slope);
}

float stroke(vec2 p, float seed, float base, float amp, vec2 size, float halfWidth) {
  return 1.0 - smoothstep(halfWidth - 0.6, halfWidth + 0.6, dist(p, seed, base, amp, size));
}

float gridLine(float v, float step) {
  float f = fract(v / step);
  return 1.0 - smoothstep(0.0, 1.0, min(f, 1.0 - f) * step);
}

// paint c over what is there, covering k of the pixel (premultiplied)
vec4 over(vec4 under, vec3 c, float k) { return vec4(c * k, k) + under * (1.0 - k); }

void main() {
  vec2 size = uRes / uDpr;
  vec2 p = gl_FragCoord.xy / uDpr;
  vec4 o = vec4(0.0);

  float grid = max(gridLine(p.x + uTime * SPEED, 72.0), gridLine(p.y, 72.0));
  o = over(o, uLine, grid * 0.07 * smoothstep(0.55, 0.05, p.y / size.y));

  float now = size.x * (size.x > 700.0 ? 0.8 : 0.88);
  float yNow = path(now, 3.1, 0.14, 0.08, size);
  float live = step(p.x, now);
  float enter = smoothstep(0.0, size.x * 0.3, p.x);

  float y = path(p.x, 3.1, 0.14, 0.08, size);
  float under = step(p.y, y) * smoothstep(y - size.y * 0.16, y, p.y);
  o = over(o, uLine, under * 0.13 * enter * (1.0 - smoothstep(now - 48.0, now, p.x)));
  o = over(o, uDeep, stroke(p, 11.7, 0.21, 0.05, size, 0.7) * 0.8 * live * enter);
  o = over(o, uLine, stroke(p, 27.3, 0.08, 0.04, size, 0.6) * 0.25 * live * enter);
  // the price line: a soft glow, the line, and a light that runs along it to "now"
  float d = dist(p, 3.1, 0.14, 0.08, size);
  float run = fract(uTime * 0.16) * (now + 240.0) - 120.0;
  float light = exp(-pow((p.x - run) / 70.0, 2.0));
  o = over(o, uLine, exp(-d * d / 40.0) * (0.08 + 0.2 * light) * live * enter);
  o = over(o, uLine, (1.0 - smoothstep(0.4, 1.6, d)) * live * mix(0.15, 1.0, enter));
  o = over(o, mix(uLine, vec3(1.0), 0.55), (1.0 - smoothstep(0.0, 1.4, d)) * light * 0.8 * live * enter);

  float dash = step(0.5, fract((p.x - now) / 9.0)) * (1.0 - live);
  o = over(o, uLine, dash * 0.5 * (1.0 - smoothstep(0.0, 1.0, abs(p.y - yNow))));
  float r = length(p - vec2(now, yNow));
  float beat = fract(uTime * 0.5);
  o = over(o, uLine, (1.0 - smoothstep(0.0, 1.5, abs(r - (5.0 + 24.0 * beat)))) * (1.0 - beat) * 0.5);
  o = over(o, uLine, 1.0 - smoothstep(3.5, 4.5, r));
  o = over(o, uBg, 1.0 - smoothstep(1.2, 2.0, r));

  // melt into the page: nothing ends on a hard edge at the bottom or sides
  float edge = smoothstep(0.0, 80.0, p.y) * smoothstep(0.0, 24.0, p.x) * smoothstep(0.0, 24.0, size.x - p.x);
  gl_FragColor = o * edge;
}`;

const VARS = ["--background", "--hero-deep", "--primary"];
const UNIFORMS = ["uBg", "uDeep", "uLine"];

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
  return s;
}

/** The hero's live-chart field. Still (one frame) when motion is reduced. */
export default function MarketField({ still, paused = false, className }: { still: boolean; paused?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const hold = useRef(paused);
  const theme = useTheme();
  const colour = useRef<number[]>([]);
  const wake = useRef<() => void>(() => {});

  useEffect(() => {
    colour.current = VARS.flatMap((v) => cssRgb(v).map((c) => c / 255));
    wake.current();
  }, [theme]);

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "a");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const at = (n: string) => gl.getUniformLocation(prog, n);
    const [uRes, uDpr, uTime] = [at("uRes"), at("uDpr"), at("uTime")];
    const colours = UNIFORMS.map(at);

    let dpr = 1;
    const fit = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      el.width = Math.round(el.clientWidth * dpr);
      el.height = Math.round(el.clientHeight * dpr);
      gl.viewport(0, 0, el.width, el.height);
    };
    fit();

    // the chart's clock runs only while it is drawn, so a pause holds the frame and play goes on from it
    let clock = 0;
    let last = 0;
    const draw = (now: number) => {
      clock += last ? Math.min(now - last, 100) : 0;
      last = now;
      const c = colour.current;
      gl.uniform2f(uRes, el.width, el.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform1f(uTime, still ? 42 : 42 + clock / 1000);
      colours.forEach((u, i) => gl.uniform3f(u, c[i * 3], c[i * 3 + 1], c[i * 3 + 2]));
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let raf = 0;
    let seen = true;
    const loop = (now: number) => {
      draw(now);
      raf = seen && !still && !hold.current ? requestAnimationFrame(loop) : 0;
      if (!raf) last = 0;
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    wake.current = start;
    start();

    const resize = new ResizeObserver(() => {
      fit();
      start();
    });
    resize.observe(el);
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen) start();
    });
    view.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      view.disconnect();
      wake.current = () => {};
    };
  }, [still]);

  useEffect(() => {
    hold.current = paused;
    if (!paused) wake.current();
  }, [paused]);

  return <canvas ref={canvas} aria-hidden className={className ?? "size-full"} />;
}
