'use client'

import { useEffect, useRef, useState } from 'react'
import { useLanguage } from '@/lib/i18n'

/**
 * Galaxy's opening: a star ignites, a spiral galaxy is born around it, its light converges into the
 * name, then everything jumps to warp and the mothership is revealed behind the streaks.
 * One GPU particle field (raw WebGL, every position computed in the vertex shader from time) plus a
 * DOM HUD driven from the same clock, so the whole sequence is deterministic and cheap on phones.
 */

// Timeline (seconds). The lock phase holds until the mothership has rendered.
const CONVERGE = 3.0, LOCK = 4.4, WARP = 5.4, REVEAL = .55, FADE = 1.1, MAX_WAIT = 12

const vertex = `
attribute vec4 a0;   // galaxy: radius, arm angle, height, seed  | star: x, y, depth, seed
attribute float tail; // 0 = head, 1 = tail of the warp streak
attribute vec4 a1;   // text target x, y, kind (0 galaxy, 1 name, 2 star), seed
uniform float t, A, px, warpT, glitch, lines;
uniform vec2 shift;
varying vec3 vc; varying float va, vl;
float ease(float x){x=clamp(x,0.,1.);return 1.-(1.-x)*(1.-x)*(1.-x);}
float hash(float n){return fract(sin(n)*43758.5453);}
void main(){
  float r=a0.x,s=a0.w,kind=a1.z,tt=min(t,warpT);
  vec2 p;vec3 c;float a,size;
  if(kind>1.5){
    // Background stars: a slow push-in, twinkling.
    p=a0.xy*(1.+tt*.025*a0.z);
    c=mix(vec3(.62,.75,1.),vec3(1.,.9,.8),step(.8,s));
    a=smoothstep(.1,.8,tt)*(.18+.22*a0.z)*(.7+.3*sin(t*(2.+s*5.)+s*60.));
    size=1.+a0.z*1.3;
  }else{
    // Galaxy: each particle is born at the core and swings out along its arm, spinning differentially.
    float g=ease((tt-.6-r*.4)/1.1);
    float ang=a0.y+tt*.16/(.25+r)+(1.-g)*3.2;
    vec3 q=vec3(cos(ang)*r*g,a0.z*(.015+.04*exp(-r*8.)),sin(ang)*r*g);
    float tilt=mix(.6,1.25,ease((tt-.6)/1.6)),ct=cos(tilt),st=sin(tilt);
    q=vec3(q.x,q.y*ct-q.z*st,q.y*st+q.z*ct);
    float D=mix(3.3,2.5,ease((tt-.5)/3.4)),k=1.9/(D-q.z);
    float roll=-.42,cr=cos(roll),sr=sin(roll);
    vec2 gal=vec2(q.x*cr-q.y*sr,q.x*sr+q.y*cr)*k*min(A*1.15,1.)*1.8;
    float core=exp(-r*7.);
    c=mix(vec3(1.,.84,.6),vec3(.42,.64,1.),smoothstep(.02,.5,r));
    if(s>.95&&r>.18)c=vec3(1.,.4,.78);
    a=g*smoothstep(0.,.25,tt-.6-r*.4-s*.25)*(.5-.3*core);size=1.2+1.2*core;
    float m=0.;
    if(kind>.5){
      // The name: particles leave their arm on a curved path and settle into the glyphs.
      m=smoothstep(CONV+s*.7,CONV+.8+s*.7,tt);
      vec2 d=a1.xy-gal,n=normalize(vec2(-d.y,d.x)+1e-4);
      p=mix(gal,a1.xy,m)+n*sin(m*3.14159)*(a1.w-.5)*.6;
      c=mix(c,mix(vec3(.5,.9,1.),vec3(.9,1.,1.),step(.93,a1.w)),m);
      a=mix(a,.55+.25*sin(t*5.+s*40.),m);size=mix(size,1.7,m);
      // Scanner sweep and the odd glitch band once it locks.
      float sweep=mix(-A,A,fract((t-LOCK)/1.4));
      a+=m*step(LOCK,t)*.9*exp(-pow((p.x-sweep)*14.,2.));
      float band=floor((p.y+1.)*32.),f=floor(t*24.);
      if(hash(band+f)>1.-glitch*.4)p.x+=(hash(band*7.+f)-.5)*.14*glitch*m;
    }else{
      // What isn't the name recedes into a dim backdrop galaxy.
      float back=smoothstep(CONV,CONV+1.2,tt);
      p=gal*mix(1.,.7,back);a*=mix(1.,.2-.12*core,back);
    }
  }
  // Warp: everything accelerates out of the centre; the tail lags, so streaks lengthen with speed.
  float w=max(0.,t-warpT-tail*.07);
  if(t>warpT){
    float f=1.+w*w*(3.+s*6.)+w*.4;
    p*=f;a*=kind>1.5?1.+min(w*6.,3.):exp(-w*2.2)*(1.-lines*.4);
  }
  p*=1.+shift.x;
  gl_Position=vec4(p.x/A,p.y,0.,1.);
  gl_PointSize=size*px;
  vl=lines;vc=c;va=a*(lines>.5?(1.-tail*.85):1.);
}`.replace(/CONV/g, CONVERGE.toFixed(2)).replace(/LOCK/g, LOCK.toFixed(2))

const fragment = `
precision mediump float;
varying vec3 vc;varying float va,vl;
void main(){
  float d=vl>.5?0.:length(gl_PointCoord-.5)*2.;
  float a=va*(1.-smoothstep(.2,1.,d));
  gl_FragColor=vec4(vc*a,a);
}`

function random(seed: number) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 } }
const gauss = (rand: () => number) => Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(6.2832 * rand())
const ease = (x: number) => { x = Math.min(1, Math.max(0, x)); return 1 - (1 - x) ** 3 }
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)))

const BOOT = ['> BOOT FLUX//GALAXY KERNEL', '> CALIBRATING STAR TRACKER', '> SEEDING 2-ARM SPIRAL', '> RESOLVING IDENTITY SIGNAL']

export default function GalaxyIntro() {
  const { language, t: copy } = useLanguage()
  const [active, setActive] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const name = useRef('XI ZHANG'), skipRef = useRef(() => {})
  name.current = language === 'zh' ? '张汐' : 'XI ZHANG'

  // Decide before the startup pane's own effect runs (child effects run first), so it waits for us.
  useEffect(() => {
    const html = document.documentElement
    let saved: string | null = null; try { saved = localStorage.getItem('portfolio-scene-motion') } catch {}
    const quiet = saved === 'reduced' || (saved !== 'full' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    if (html.dataset.presentation !== 'galaxy' || quiet || html.dataset.skyReady) return
    html.dataset.galaxyIntro = 'playing'; setActive(true)
    return () => { delete html.dataset.galaxyIntro }
  }, [])

  useEffect(() => {
    if (!active) return
    const html = document.documentElement, el = root.current!, cv = canvas.current!, pane = el.parentElement as HTMLElement
    pane.style.visibility = 'visible'
    const done = () => { html.dataset.galaxyIntro = 'done'; pane.style.opacity = '0'; pane.style.visibility = 'hidden' }
    const gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true })
    if (!gl) { done(); return }
    const compile = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
    const program = gl.createProgram()!
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment)); gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { console.warn('galaxy intro', gl.getProgramInfoLog(program)); done(); return }
    gl.useProgram(program)

    // Budget particles by screen area so a phone gets ~18k and a desktop ~45k.
    const portrait = innerWidth < innerHeight
    const N = Math.round(Math.min(45000, Math.max(16000, innerWidth * innerHeight / 30)))
    const rand = random(11), A0 = new Float32Array(N * 2 * 5), A1 = new Float32Array(N * 2 * 4)
    const kinds = new Uint8Array(N)
    for (let i = 0; i < N; i++) {
      const roll = rand(), kind = roll < .12 ? 2 : roll < .58 ? 1 : 0, s = rand()
      let a: number[]
      if (kind === 2) a = [(rand() * 2 - 1) * 2.2, rand() * 2 - 1, rand(), s]
      else {
        const r = rand() < .12 ? Math.abs(gauss(rand)) * .08 : .05 + rand() ** .85 * .95, arm = Math.floor(rand() * 2)
        // The bulge and a thin haze are round; everything else follows one of two log-spiral arms.
        const spread = r < .16 || rand() < .15 ? rand() * 6.28 : gauss(rand) * .24 * (1.15 - r * .5)
        a = [r, arm * Math.PI + r * 4.4 + spread, gauss(rand), s]
      }
      kinds[i] = kind
      for (const tail of [0, 1]) {
        A0.set([...a, tail], (i * 2 + tail) * 5)
        A1.set([0, 0, kind, rand()], (i * 2 + tail) * 4)
      }
    }
    const buf0 = gl.createBuffer(), buf1 = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf0); gl.bufferData(gl.ARRAY_BUFFER, A0, gl.STATIC_DRAW)
    gl.bindBuffer(gl.ARRAY_BUFFER, buf1); gl.bufferData(gl.ARRAY_BUFFER, A1, gl.DYNAMIC_DRAW)
    const loc = (n: string) => gl.getAttribLocation(program, n), u = (n: string) => gl.getUniformLocation(program, n)
    const L0 = loc('a0'), LT = loc('tail'), L1 = loc('a1')
    gl.enableVertexAttribArray(L0); gl.enableVertexAttribArray(LT); gl.enableVertexAttribArray(L1)
    // Points read every other vertex (heads only); the warp lines read head + tail pairs.
    const bind = (pairs: boolean) => {
      const k = pairs ? 1 : 2
      gl.bindBuffer(gl.ARRAY_BUFFER, buf0)
      gl.vertexAttribPointer(L0, 4, gl.FLOAT, false, 20 * k, 0); gl.vertexAttribPointer(LT, 1, gl.FLOAT, false, 20 * k, 16)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf1); gl.vertexAttribPointer(L1, 4, gl.FLOAT, false, 16 * k, 0)
    }
    const U = { t: u('t'), A: u('A'), px: u('px'), warpT: u('warpT'), glitch: u('glitch'), lines: u('lines'), shift: u('shift') }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)

    let aspect = 1, dpr = 1, targetsBuilt = false
    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5)
      cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr)
      aspect = cv.clientWidth / Math.max(1, cv.clientHeight); gl.viewport(0, 0, cv.width, cv.height)
    }
    // Rasterise the name and scatter the name particles over its lit pixels.
    const buildTargets = () => {
      targetsBuilt = true
      const text = name.current, mask = document.createElement('canvas'), W = 900, H = 260
      mask.width = W; mask.height = H
      const g = mask.getContext('2d', { willReadFrequently: true })!
      const family = getComputedStyle(document.body).fontFamily
      g.font = `900 200px ${family}`
      const fit = Math.min(200, 200 * (W * .96) / g.measureText(text).width)
      g.font = `900 ${fit}px ${family}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(text, W / 2, H / 2)
      const data = g.getImageData(0, 0, W, H).data, lit: number[] = []
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 128) lit.push(x, y)
      const span = Math.min(portrait ? aspect * 2 * .86 : aspect * 2 * .6, 1.9), scale = span / W, pick = random(5)
      for (let i = 0; i < N; i++) {
        if (kinds[i] !== 1) continue
        if (!lit.length) { A1[i * 8 + 2] = A1[i * 8 + 6] = 0; continue }
        const j = Math.floor(pick() * lit.length / 2) * 2
        const x = (lit[j] + pick() * 2 - W / 2) * scale, y = -(lit[j + 1] + pick() * 2 - H / 2) * scale + (portrait ? .04 : .02)
        A1[i * 8] = A1[i * 8 + 4] = x; A1[i * 8 + 1] = A1[i * 8 + 5] = y
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf1); gl.bufferData(gl.ARRAY_BUFFER, A1, gl.DYNAMIC_DRAW)
    }

    const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!
    const log = q('.gi-log'), pct = q('.gi-pct'), phase = q('.gi-phase'), coords = q('.gi-coords'), bar = q('.gi-bar i')
    let start = -1, warpT = Infinity, frame = 0, finished = false
    skipRef.current = () => { if (warpT === Infinity && start >= 0) warpT = Math.max(.6, (performance.now() - start) / 1000) }
    const set = (k: string, v: number | string) => el.style.setProperty(k, String(v))

    const render = (now: number) => {
      if (start < 0) start = now
      const t = (now - start) / 1000
      if (!targetsBuilt && t > 1.2) buildTargets()
      // Hold the lock until the mothership is ready behind us (or give up waiting).
      if (warpT === Infinity && t >= WARP && (html.dataset.skyReady || t > MAX_WAIT)) warpT = t
      const w = Math.max(0, t - warpT)
      if (!finished && w > REVEAL) { finished = true; if (!targetsBuilt) buildTargets() }

      // HUD, from the same clock.
      const out = 1 - ramp(w, 0, .25)
      set('--hud', ease(ramp(t, .1, .5)) * out)
      set('--flare', Math.max(0, Math.sin(Math.PI * ramp(t, .25, 1.25))) ** 1.5)
      set('--core', ease(ramp(t, .6, 1.6)) * (1 - .6 * ramp(t, CONVERGE, CONVERGE + 1)) * out)
      set('--reticle', ease(ramp(t, .9, 1.5)) * (1 - ramp(t, CONVERGE + .2, CONVERGE + .8)))
      set('--lock', ease(ramp(t, LOCK - .1, LOCK + .4)) * out)
      set('--spin', t.toFixed(3))
      set('--flash', Math.max(0, Math.sin(Math.PI * ramp(w, .05, .6))) * .7)
      pane.style.backgroundColor = `rgb(4 8 15 / ${1 - ease(ramp(w, .15, .8))})`
      pane.style.opacity = String(1 - ramp(w, REVEAL + .2, REVEAL + FADE))
      const chars = Math.max(0, Math.floor((t - .15) * 70))
      let left = chars; log.textContent = BOOT.map(line => { const s = line.slice(0, Math.max(0, left)); left -= line.length + 6; return s }).filter(Boolean).join('\n')
      const p = Math.min(100, Math.floor(ramp(t, 0, WARP) * 100))
      pct.textContent = String(p).padStart(3, '0'); bar.style.transform = `scaleX(${p / 100})`
      phase.textContent = w > 0 ? 'WARP' : t > LOCK ? (html.dataset.skyReady ? 'IDENTITY LOCKED' : 'HOLDING ORBIT') : t > CONVERGE ? 'SIGNAL CONVERGENCE' : t > .7 ? 'STELLAR GENESIS' : 'IGNITION'
      const f = Math.floor(t * 14), h = (n: number) => Math.abs(Math.sin(f * 12.9898 + n * 78.233) * 43758.5453) % 1
      coords.textContent = `RA ${String(Math.floor(h(1) * 24)).padStart(2, '0')}h ${String(Math.floor(h(2) * 60)).padStart(2, '0')}m\nDEC ${h(3) > .5 ? '+' : '-'}${String(Math.floor(h(4) * 90)).padStart(2, '0')}°${String(Math.floor(h(5) * 60)).padStart(2, '0')}′\nz ${(h(6) * .03).toFixed(4)}`

      // Particles.
      const glitch = t > LOCK && w === 0 ? ([LOCK + .1, LOCK + .45, LOCK + .72].some(g => Math.abs(t - g) < .07) ? 1 : 0) : 0
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(U.t, t); gl.uniform1f(U.A, aspect); gl.uniform1f(U.px, dpr * (portrait ? 1.1 : 1.25)); gl.uniform1f(U.warpT, Math.min(warpT, 1e4)); gl.uniform1f(U.glitch, glitch)
      // Chromatic split: draw each colour channel at a slightly different scale during glitches and warp.
      const split = glitch ? .012 : w > 0 ? Math.min(.03, w * .05) : 0
      const channels = split ? [[1, 0, 0, -split], [0, 1, 0, 0], [0, 0, 1, split]] : [[1, 1, 1, 0]]
      for (const [r, g, b, k] of channels) {
        gl.colorMask(!!r, !!g, !!b, true); gl.uniform2f(U.shift, k, 0)
        gl.uniform1f(U.lines, 0); bind(false); gl.drawArrays(gl.POINTS, 0, N)
        if (w > 0) { gl.uniform1f(U.lines, 1); bind(true); gl.drawArrays(gl.LINES, 0, N * 2) }
      }
      gl.colorMask(true, true, true, true)
      if (w > REVEAL + FADE) { done(); return }
      if (w > REVEAL && html.dataset.galaxyIntro === 'playing') html.dataset.galaxyIntro = 'reveal'
      frame = requestAnimationFrame(render)
    }
    resize(); addEventListener('resize', resize)
    frame = requestAnimationFrame(render)
    const key = (e: KeyboardEvent) => { if (['Escape', 'Enter', ' '].includes(e.key)) skipRef.current() }
    addEventListener('keydown', key)
    return () => { cancelAnimationFrame(frame); removeEventListener('resize', resize); removeEventListener('keydown', key); gl.getExtension('WEBGL_lose_context')?.loseContext() }
  }, [active])

  if (!active) return null
  const zh = language === 'zh'
  return (
    <div ref={root} className="galaxy-intro" onPointerDown={() => skipRef.current()}>
      <div className="gi-core" />
      <div className="gi-flare" />
      <canvas ref={canvas} />
      <svg className="gi-reticle" viewBox="-100 -100 200 200" aria-hidden="true">
        <circle r="96" className="gi-ring a" /><circle r="84" className="gi-ring b" /><circle r="60" className="gi-ring c" />
        {Array.from({ length: 72 }, (_, i) => <line key={i} x1="0" y1={-90} x2="0" y2={i % 6 ? -87 : -82} transform={`rotate(${i * 5})`} />)}
        <path d="M-100 0h14M86 0h14M0-100v14M0 86v14" />
      </svg>
      <div className="gi-hud" aria-hidden="true">
        <div className="gi-tl"><b>FLUX // GALAXY</b><pre className="gi-log" /></div>
        <pre className="gi-tr gi-coords" />
        <div className="gi-bl"><span className="gi-phase" /><span className="gi-bar"><i /></span><span><span className="gi-pct">000</span>%</span></div>
      </div>
      <div className="gi-locked" aria-hidden="true"><span>SIGNAL LOCKED</span><small>{copy.hero.eyebrow} · {zh ? '尔湾，加州' : 'IRVINE, CA'}</small></div>
      <div className="gi-flash" />
      <button type="button" className="gi-skip" onClick={e => { e.stopPropagation(); skipRef.current() }}>{zh ? '跳过' : 'Skip'} ›</button>
    </div>
  )
}
