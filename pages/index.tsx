import styles from './index.module.css';

import * as React from 'react';

import ThinAppLayout from '@elements/layouts/ThinAppLayout';
import { Text } from '@elements/type';
import Page from '@patterns/chrome/Page';

type HeroSceneKey = 'rainier';

type HeroSceneRenderer = {
  renderFrame: (timeSeconds: number) => void;
  dispose: () => void;
};

const DEFAULT_HERO_SCENE_KEY: HeroSceneKey = 'rainier';
const HERO_CANVAS_WIDTH = 40;
const HERO_CANVAS_HEIGHT = 30;
const HERO_REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const HERO_SCENE_KEY_BY_TIME_ZONE: Record<string, HeroSceneKey> = {
  'America/Los_Angeles': 'rainier',
  'America/Vancouver': 'rainier',
};

const heroVertexShaderSource = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const heroFragmentShaderSource = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 u_resolution;
uniform float u_time;
uniform float u_sceneKey;
varying vec2 v_uv;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float total = 0.0;
  float amplitude = 0.5;

  for (int i = 0; i < 5; i++) {
    total += valueNoise(p) * amplitude;
    p = p * 2.03 + vec2(19.17, 7.31);
    amplitude *= 0.5;
  }

  return total;
}

float ridgedFbm(vec2 p) {
  float total = 0.0;
  float amplitude = 0.55;

  for (int i = 0; i < 4; i++) {
    float ridge = 1.0 - abs(valueNoise(p) * 2.0 - 1.0);
    total += ridge * ridge * amplitude;
    p = p * 2.11 + vec2(11.73, 4.19);
    amplitude *= 0.5;
  }

  return total;
}

float gaussian(float value, float center, float width) {
  float x = (value - center) / width;
  return exp(-0.5 * x * x);
}

float temporalShimmer(vec2 uv, float timeSeconds, float sceneSeed) {
  vec2 pixelCell = floor(uv * u_resolution);
  float phase = hash12(pixelCell + sceneSeed) * 6.2831853;
  float speed = mix(0.85, 1.95, hash12(pixelCell + sceneSeed + 13.0));
  float pixelWave = sin(timeSeconds * speed + phase) * 0.5 + 0.5;
  float fieldWave = fbm(uv * vec2(18.0, 12.0) + vec2(timeSeconds * 0.070, -timeSeconds * 0.044) + sceneSeed);

  return (pixelWave * 0.55 + fieldWave * 0.45) * 2.0 - 1.0;
}

float cloudDensity(vec2 uv, float timeSeconds, float sceneSeed) {
  vec2 baseAdvection = vec2(timeSeconds * -0.038, sin(timeSeconds * 0.070 + sceneSeed) * 0.008);
  vec2 billowAdvection = vec2(timeSeconds * -0.024, cos(timeSeconds * 0.061 + sceneSeed) * 0.006);
  vec2 evolution = vec2(sin(timeSeconds * 0.090 + sceneSeed) * 0.32, cos(timeSeconds * 0.078 + sceneSeed) * 0.24);
  float densityWaver = sin(timeSeconds * 0.220 + uv.x * 5.0 + uv.y * 3.0 + sceneSeed) * 0.055;
  float lowBand = smoothstep(0.25, 0.42, uv.y) * (1.0 - smoothstep(0.72, 0.92, uv.y));
  vec2 baseUv = uv + baseAdvection;
  vec2 billowUv = uv + billowAdvection;
  float base = fbm(vec2(baseUv.x * 3.2, baseUv.y * 7.0) + evolution + sceneSeed);
  float billow = ridgedFbm(vec2(billowUv.x * 5.8, billowUv.y * 10.0) + evolution.yx * 0.6 + sceneSeed + 8.0);
  float density = smoothstep(0.46 + densityWaver, 0.82 + densityWaver * 0.4, base * 0.72 + billow * 0.48 - (1.0 - lowBand) * 0.65);

  return clamp(density * lowBand, 0.0, 1.0);
}

float volumetricSunShaft(vec2 uv, vec2 sunUv, float timeSeconds, float sceneSeed) {
  vec2 ray = sunUv - uv;
  float transmittance = 1.0;
  float scatter = 0.0;

  for (int i = 0; i < 9; i++) {
    float stepPosition = (float(i) + 0.5) / 9.0;
    vec2 sampleUv = uv + ray * stepPosition;
    float density = cloudDensity(sampleUv, timeSeconds, sceneSeed);
    transmittance *= exp(-density * 0.28);
    scatter += transmittance * (1.0 - density) * (1.0 - stepPosition * 0.55);
  }

  return scatter / 9.0;
}

float mountainHeight(float x, float sceneSeed) {
  float broadApron = gaussian(x, 0.370, 0.430);
  float westShoulder = gaussian(x, 0.185, 0.220);
  float eastShoulder = gaussian(x, 0.535, 0.280);
  float summitDome = gaussian(x, 0.345, 0.145);
  float summitTable = 1.0 - smoothstep(0.050, 0.165, abs(x - 0.350));
  float eastRidge = gaussian(x, 0.455, 0.135);
  float ridgeNoise = (fbm(vec2(x * 14.0, sceneSeed + 2.5)) - 0.5) * 0.017;
  float height = 0.030 + broadApron * 0.120 + westShoulder * 0.115 + eastShoulder * 0.105 + summitDome * 0.265 + summitTable * 0.080 + eastRidge * 0.045;

  return clamp(height + ridgeNoise, 0.0, 0.62);
}

vec3 renderMountain(vec2 uv, float mountainMask, float height, float sceneSeed, float timeSeconds) {
  float leftHeight = mountainHeight(uv.x - 0.012, sceneSeed);
  float rightHeight = mountainHeight(uv.x + 0.012, sceneSeed);
  float slope = clamp((leftHeight - rightHeight) * 8.0, -1.0, 1.0);
  float ridgeDetail = fbm(vec2(uv.x * 26.0, uv.y * 25.0) + sceneSeed);
  float light = clamp(0.54 + slope * 0.28 + ridgeDetail * 0.13, 0.0, 1.0);
  vec3 rock = mix(vec3(0.27, 0.29, 0.29), vec3(0.49, 0.48, 0.43), light);

  float relativeElevation = clamp(uv.y / max(height, 0.001), 0.0, 1.0);
  float snowNoise = fbm(vec2(uv.x * 23.0, uv.y * 17.0) + sceneSeed + 4.0);
  float summitMass = 1.0 - smoothstep(0.090, 0.315, abs(uv.x - 0.350));
  float summitSnow = smoothstep(0.700 + (snowNoise - 0.5) * 0.065, 0.820 + (snowNoise - 0.5) * 0.045, relativeElevation) * summitMass;
  float glacierElevation = smoothstep(0.440, 0.760, relativeElevation) * (1.0 - smoothstep(0.900, 1.000, relativeElevation));
  float westGlacier = gaussian(uv.x, 0.270 + (uv.y - 0.300) * 0.035, 0.018) * glacierElevation * summitMass;
  float centralGlacier = gaussian(uv.x, 0.350 + (uv.y - 0.280) * 0.025, 0.022) * glacierElevation;
  float eastGlacier = gaussian(uv.x, 0.455 - (uv.y - 0.260) * 0.040, 0.026) * glacierElevation * smoothstep(0.18, 0.44, height);
  float snowMask = mountainMask * clamp(summitSnow + westGlacier * 0.38 + centralGlacier * 0.34 + eastGlacier * 0.28, 0.0, 1.0);
  float snowLight = clamp(light + temporalShimmer(uv, timeSeconds, sceneSeed + 23.0) * 0.110, 0.0, 1.0);
  vec3 snow = mix(vec3(0.74, 0.79, 0.80), vec3(0.98, 0.96, 0.88), snowLight);

  float lowerHaze = smoothstep(0.18, 0.0, uv.y);
  vec3 mountainColor = mix(rock, snow, snowMask);
  return mix(mountainColor, vec3(0.56, 0.59, 0.57), lowerHaze * 0.18);
}

vec3 renderRainierScene(vec2 uv, vec2 pixel) {
  float sceneSeed = u_sceneKey * 17.0;
  vec2 sunPixel = u_resolution - vec2(7.0, 7.0);
  vec2 sunUv = sunPixel / u_resolution;
  float sunDistance = length(pixel - sunPixel);
  float sunDisk = smoothstep(4.45, 3.55, sunDistance);
  float sunCore = smoothstep(3.50, 2.65, sunDistance);
  float sunPulse = 1.0 + sin(u_time * 1.100 + sceneSeed) * 0.070 + temporalShimmer(uv, u_time, sceneSeed + 5.0) * smoothstep(16.0, 4.0, sunDistance) * 0.055;
  float sunGlow = exp(-sunDistance * 0.085) * sunPulse;

  vec3 hazeColor = vec3(0.72, 0.73, 0.70);
  vec3 skyLow = vec3(0.48, 0.51, 0.53);
  vec3 skyHigh = vec3(0.66, 0.67, 0.66);
  vec3 color = mix(skyLow, skyHigh, smoothstep(0.0, 1.0, uv.y));

  float cloud = cloudDensity(uv, u_time, sceneSeed);
  vec2 sunDirection = normalize(sunUv - uv + vec2(0.001));
  float selfShadow = cloudDensity(uv + sunDirection * 0.070, u_time, sceneSeed);
  float cloudLight = exp(-selfShadow * 1.45);
  vec3 cloudShadow = vec3(0.42, 0.44, 0.44);
  vec3 cloudLit = vec3(0.73, 0.72, 0.67);
  vec3 cloudColor = mix(cloudShadow, cloudLit, cloudLight);
  cloudColor *= 1.0 + temporalShimmer(uv, u_time, sceneSeed + 11.0) * cloud * cloudLight * 0.100;

  float shaft = volumetricSunShaft(uv, sunUv, u_time, sceneSeed);
  color = mix(color, cloudColor, cloud * 0.74);
  color += vec3(1.0, 0.66, 0.30) * (sunGlow * 0.34 + shaft * sunGlow * 0.58);
  color = mix(color, vec3(1.0, 0.80, 0.43), sunDisk);
  color = mix(color, vec3(1.0, 0.96, 0.78), sunCore);

  float height = mountainHeight(uv.x, sceneSeed);
  float mountainFoot = smoothstep(0.025, 0.125, height);
  float mountainMask = smoothstep(height + 0.018, height - 0.018, uv.y) * mountainFoot;
  vec3 mountainColor = renderMountain(uv, mountainMask, height, sceneSeed, u_time);
  float mountainHaze = mountainMask * (0.34 + smoothstep(0.18, 0.66, uv.y) * 0.26);
  mountainColor = mix(mountainColor, hazeColor, mountainHaze);
  color = mix(color, mountainColor, mountainMask);

  float horizonHaze = exp(-uv.y * 6.0) * 0.28;
  color = mix(color, hazeColor, horizonHaze);

  return clamp(color, 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  gl_FragColor = vec4(renderRainierScene(uv, gl_FragCoord.xy), 1.0);
}
`;

function selectHeroSceneKey(timeZone?: string): HeroSceneKey {
  if (!timeZone) return DEFAULT_HERO_SCENE_KEY;
  return HERO_SCENE_KEY_BY_TIME_ZONE[timeZone] ?? DEFAULT_HERO_SCENE_KEY;
}

function getBrowserHeroSceneKey(): HeroSceneKey {
  try {
    return selectHeroSceneKey(Intl.DateTimeFormat().resolvedOptions().timeZone);
  } catch {
    return DEFAULT_HERO_SCENE_KEY;
  }
}

function getHeroSceneId(sceneKey: HeroSceneKey): number {
  switch (sceneKey) {
    case 'rainier':
      return 0;
    default:
      return 0;
  }
}

function createHeroShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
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

function renderFallbackHeroScene(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#b0b2ae');
  sky.addColorStop(1, '#7f8789');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = 'rgba(230, 230, 224, 0.65)';
  ctx.fillRect(0, 12, canvas.width, 6);

  ctx.fillStyle = '#6f7370';
  ctx.beginPath();
  ctx.moveTo(0, canvas.height);
  ctx.lineTo(7, 19);
  ctx.lineTo(13, 10);
  ctx.lineTo(18, 17);
  ctx.lineTo(28, canvas.height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ece9df';
  ctx.beginPath();
  ctx.moveTo(10, 15);
  ctx.lineTo(13, 10);
  ctx.lineTo(16, 15);
  ctx.closePath();
  ctx.fill();
}

function createHeroSceneRenderer(canvas: HTMLCanvasElement, sceneKey: HeroSceneKey): HeroSceneRenderer | null {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
    stencil: false,
  });
  if (!gl) return null;

  const vertexShader = createHeroShader(gl, gl.VERTEX_SHADER, heroVertexShaderSource);
  const fragmentShader = createHeroShader(gl, gl.FRAGMENT_SHADER, heroFragmentShaderSource);
  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  const positionBuffer = gl.createBuffer();
  if (!positionBuffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const positionAttribute = gl.getAttribLocation(program, 'a_position');
  if (positionAttribute < 0) {
    gl.deleteBuffer(positionBuffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  const resolutionUniform = gl.getUniformLocation(program, 'u_resolution');
  const timeUniform = gl.getUniformLocation(program, 'u_time');
  const sceneKeyUniform = gl.getUniformLocation(program, 'u_sceneKey');
  const sceneId = getHeroSceneId(sceneKey);

  return {
    renderFrame(timeSeconds: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.enableVertexAttribArray(positionAttribute);
      gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 0, 0);
      if (resolutionUniform) gl.uniform2f(resolutionUniform, canvas.width, canvas.height);
      if (timeUniform) gl.uniform1f(timeUniform, timeSeconds);
      if (sceneKeyUniform) gl.uniform1f(sceneKeyUniform, sceneId);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    dispose() {
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
    },
  };
}

function HeroSceneCanvas() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = createHeroSceneRenderer(canvas, getBrowserHeroSceneKey());
    if (!renderer) {
      renderFallbackHeroScene(canvas);
      return;
    }

    const reducedMotion = window.matchMedia?.(HERO_REDUCED_MOTION_QUERY).matches ?? false;
    const startedAt = window.performance.now();
    let animationFrame = 0;

    renderer.renderFrame(0);

    if (!reducedMotion) {
      const animate = (timestamp: number) => {
        renderer.renderFrame((timestamp - startedAt) / 1000);
        animationFrame = window.requestAnimationFrame(animate);
      };

      animationFrame = window.requestAnimationFrame(animate);
    }

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.heroGraphicImage} width={HERO_CANVAS_WIDTH} height={HERO_CANVAS_HEIGHT} aria-hidden="true" />;
}

function HomePage() {
  return (
    <Page title="Elijah Seed-Arita" description="The personal blog of Elijah Seed Arita." url="https://www.elij.dev" isNotOpenSourceExample>
      <main className={styles.root}>
        <div className={styles.shaderPlaceholder} aria-hidden="true" />
        <ThinAppLayout style={{ width: '100%' }}>
          <section className={styles.heroGraphic} aria-label="hero graphic">
            <HeroSceneCanvas />
            <div className={styles.heroGraphicText}>
              <Text>you are visiting the blog of</Text>
              <Text>elijah seed-arita</Text>
              <Text>have a nice day!</Text>
            </div>
          </section>
        </ThinAppLayout>
        <div className={styles.shaderPlaceholder} aria-hidden="true" />
      </main>
    </Page>
  );
}

export async function getServerSideProps() {
  return { props: {} };
}

export default HomePage;
