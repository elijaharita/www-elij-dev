import styles from './index.module.css';

import * as React from 'react';

import * as Posts from '@common/posts';
import PostPreview from '@components/PostPreview';
import HandDrawnBluesky from '@elements/icons/social/HandDrawnBluesky';
import HandDrawnThreads from '@elements/icons/social/HandDrawnThreads';
import HandDrawnX from '@elements/icons/social/HandDrawnX';
import DoubleThinAppLayout from '@elements/layouts/DoubleThinAppLayout';
import Stack from '@elements/layouts/Stack';
import { H1, P, Text, Title } from '@elements/type';
import Page from '@patterns/chrome/Page';
import Navigation from '@root/patterns/chrome/Navigation';
import Rule from '@root/elements/marks/Rule';
import Inline from '@root/elements/layouts/Inline';
import TwoColumnLayout from '@root/elements/layouts/TwoColumnLayout';

type HeroSceneKey = 'rainier';

type HeroSceneRenderer = {
  renderFrame: (timeSeconds: number) => void;
  dispose: () => void;
};

const DEFAULT_HERO_SCENE_KEY: HeroSceneKey = 'rainier';
const HERO_CANVAS_WIDTH = 40;
const HERO_CANVAS_HEIGHT = 30;
const HERO_MOUNTAIN_FOREGROUND_SRC = '/mount-rainier-snow-cutout.webp';
const HERO_MOUNTAIN_FOREGROUND_COVER_ANCHOR_X = 0.5;
const HERO_MOUNTAIN_FOREGROUND_COVER_ANCHOR_Y_FROM_BOTTOM = 0.5;
const HERO_MOUNTAIN_FOREGROUND_COVER_ZOOM = 1.0;
const HERO_REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const HERO_SCENE_KEY_BY_TIME_ZONE: Record<string, HeroSceneKey> = {
  'America/Los_Angeles': 'rainier',
  'America/Vancouver': 'rainier',
};
const SOCIAL_LINKS = [
  {
    href: 'https://bsky.app/profile/elij.dev',
    label: 'Bluesky',
    Icon: HandDrawnBluesky,
  },
  {
    href: 'https://x.com/elijaharita',
    label: 'X',
    Icon: HandDrawnX,
  },
  {
    href: 'https://www.threads.com/@elijah.seedarita',
    label: 'Threads',
    Icon: HandDrawnThreads,
  },
];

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
uniform sampler2D u_mountainForeground;
uniform vec2 u_mountainForegroundResolution;
uniform vec2 u_mountainForegroundAnchor;
uniform float u_mountainForegroundZoom;
uniform float u_mountainForegroundReady;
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

vec3 gradeDistantForeground(vec3 foregroundColor, vec3 lightColor, vec3 hazeColor) {
  vec3 warmHazeLight = mix(hazeColor, lightColor, 0.62);
  vec3 warmTint = mix(vec3(1.0), warmHazeLight, 0.22);

  return foregroundColor * warmTint;
}

vec2 coverTextureUv(vec2 uv, vec2 canvasResolution, vec2 textureResolution, vec2 anchor, float zoom) {
  vec2 safeTextureResolution = max(textureResolution, vec2(1.0));
  float coverScale = max(canvasResolution.x / safeTextureResolution.x, canvasResolution.y / safeTextureResolution.y) * max(zoom, 1.0);
  vec2 visibleTextureUvSize = canvasResolution / (safeTextureResolution * coverScale);
  vec2 safeAnchor = clamp(anchor, vec2(0.0), vec2(1.0));
  vec2 textureUvStart = mix(vec2(0.0), vec2(1.0) - visibleTextureUvSize, safeAnchor);

  return textureUvStart + uv * visibleTextureUvSize;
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

  float horizonHaze = exp(-uv.y * 6.0) * 0.28;
  color = mix(color, hazeColor, horizonHaze);

  vec2 mountainForegroundUv = coverTextureUv(uv, u_resolution, u_mountainForegroundResolution, u_mountainForegroundAnchor, u_mountainForegroundZoom);
  vec4 mountainForeground = texture2D(u_mountainForeground, mountainForegroundUv);
  vec3 foregroundLight = vec3(1.0, 0.76, 0.44);
  vec3 distantForeground = gradeDistantForeground(mountainForeground.rgb, foregroundLight, hazeColor);
  color = mix(color, distantForeground, mountainForeground.a * u_mountainForegroundReady);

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

function loadHeroImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load hero image: ${src}`));
    image.src = src;
  });
}

function drawHeroImageCover(ctx: CanvasRenderingContext2D, image: HTMLImageElement, canvasWidth: number, canvasHeight: number) {
  const imageWidth = Math.max(image.naturalWidth, 1);
  const imageHeight = Math.max(image.naturalHeight, 1);
  const coverZoom = Math.max(HERO_MOUNTAIN_FOREGROUND_COVER_ZOOM, 1);
  const coverScale = Math.max(canvasWidth / imageWidth, canvasHeight / imageHeight) * coverZoom;
  const drawWidth = imageWidth * coverScale;
  const drawHeight = imageHeight * coverScale;
  const drawX = (canvasWidth - drawWidth) * HERO_MOUNTAIN_FOREGROUND_COVER_ANCHOR_X;
  const drawY = (canvasHeight - drawHeight) * (1 - HERO_MOUNTAIN_FOREGROUND_COVER_ANCHOR_Y_FROM_BOTTOM);

  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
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

  loadHeroImage(HERO_MOUNTAIN_FOREGROUND_SRC)
    .then((image) => {
      drawHeroImageCover(ctx, image, canvas.width, canvas.height);
    })
    .catch(() => {});
}

function createHeroSceneRenderer(canvas: HTMLCanvasElement, sceneKey: HeroSceneKey, mountainForegroundImage: HTMLImageElement | null): HeroSceneRenderer | null {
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

  const mountainForegroundTexture = gl.createTexture();
  if (!mountainForegroundTexture) {
    gl.deleteBuffer(positionBuffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.bindTexture(gl.TEXTURE_2D, mountainForegroundTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  if (mountainForegroundImage) {
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mountainForegroundImage);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  } else {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  }

  const resolutionUniform = gl.getUniformLocation(program, 'u_resolution');
  const timeUniform = gl.getUniformLocation(program, 'u_time');
  const sceneKeyUniform = gl.getUniformLocation(program, 'u_sceneKey');
  const mountainForegroundUniform = gl.getUniformLocation(program, 'u_mountainForeground');
  const mountainForegroundResolutionUniform = gl.getUniformLocation(program, 'u_mountainForegroundResolution');
  const mountainForegroundAnchorUniform = gl.getUniformLocation(program, 'u_mountainForegroundAnchor');
  const mountainForegroundZoomUniform = gl.getUniformLocation(program, 'u_mountainForegroundZoom');
  const mountainForegroundReadyUniform = gl.getUniformLocation(program, 'u_mountainForegroundReady');
  const sceneId = getHeroSceneId(sceneKey);
  const mountainForegroundReady = mountainForegroundImage ? 1 : 0;
  const mountainForegroundWidth = mountainForegroundImage?.naturalWidth ?? 1;
  const mountainForegroundHeight = mountainForegroundImage?.naturalHeight ?? 1;

  return {
    renderFrame(timeSeconds: number) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, mountainForegroundTexture);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.enableVertexAttribArray(positionAttribute);
      gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 0, 0);
      if (resolutionUniform) gl.uniform2f(resolutionUniform, canvas.width, canvas.height);
      if (timeUniform) gl.uniform1f(timeUniform, timeSeconds);
      if (sceneKeyUniform) gl.uniform1f(sceneKeyUniform, sceneId);
      if (mountainForegroundUniform) gl.uniform1i(mountainForegroundUniform, 0);
      if (mountainForegroundResolutionUniform) gl.uniform2f(mountainForegroundResolutionUniform, mountainForegroundWidth, mountainForegroundHeight);
      if (mountainForegroundAnchorUniform) gl.uniform2f(mountainForegroundAnchorUniform, HERO_MOUNTAIN_FOREGROUND_COVER_ANCHOR_X, HERO_MOUNTAIN_FOREGROUND_COVER_ANCHOR_Y_FROM_BOTTOM);
      if (mountainForegroundZoomUniform) gl.uniform1f(mountainForegroundZoomUniform, HERO_MOUNTAIN_FOREGROUND_COVER_ZOOM);
      if (mountainForegroundReadyUniform) gl.uniform1f(mountainForegroundReadyUniform, mountainForegroundReady);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    dispose() {
      gl.deleteTexture(mountainForegroundTexture);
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

    let isDisposed = false;
    let renderer: HeroSceneRenderer | null = null;
    let animationFrame = 0;

    const setupRenderer = async () => {
      const mountainForegroundImage = await loadHeroImage(HERO_MOUNTAIN_FOREGROUND_SRC).catch(() => null);
      if (isDisposed) return;

      renderer = createHeroSceneRenderer(canvas, getBrowserHeroSceneKey(), mountainForegroundImage);
      if (!renderer) {
        renderFallbackHeroScene(canvas);
        return;
      }

      const reducedMotion = window.matchMedia?.(HERO_REDUCED_MOTION_QUERY).matches ?? false;
      const startedAt = window.performance.now();

      renderer.renderFrame(0);

      if (!reducedMotion) {
        const animate = (timestamp: number) => {
          renderer?.renderFrame((timestamp - startedAt) / 1000);
          animationFrame = window.requestAnimationFrame(animate);
        };

        animationFrame = window.requestAnimationFrame(animate);
      }
    };

    setupRenderer();

    return () => {
      isDisposed = true;
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      renderer?.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className={styles.heroGraphicImage} width={HERO_CANVAS_WIDTH} height={HERO_CANVAS_HEIGHT} aria-hidden="true" />;
}

function SocialLinks() {
  return (
    <nav className={styles.socialLinks} aria-label="Social links">
      {SOCIAL_LINKS.map((socialLink) => {
        const Icon = socialLink.Icon;

        return (
          <a key={socialLink.href} href={socialLink.href} className={styles.socialLink} target="_blank" rel="noreferrer" aria-label={`${socialLink.label} profile`}>
            <Icon className={styles.socialIcon} aria-hidden="true" />
          </a>
        );
      })}
    </nav>
  );
}

function HomePage(props) {
  return (
    <Page title="elijah's website" description="The personal blog of Elijah Seed-Arita." url="https://www.elij.dev" image="https://www.elij.dev/opengraph-image.webp" isNotOpenSourceExample>
      <main className={styles.root}>
        <TwoColumnLayout
          children={
            <Stack gap={9}>
              <HeroSceneCanvas />
              {props.posts.length ? (
                <>
                  {props.posts.map((post) => (
                    <React.Fragment key={post.id}>
                      <PostPreview post={post} />
                    </React.Fragment>
                  ))}
                </>
              ) : null}
            </Stack>
          }
          sidebar={
            <Stack gap={8}>
              <Stack gap={7}>
                <SocialLinks />
                <Stack>
                  <P style={{ lineHeight: 1 }}>elijah seed-arita's</P>
                  <H1 style={{ letterSpacing: '0.1em' }}>WEBSITE</H1>
                </Stack>
              </Stack>
              <Rule full variant="double" />
              <Stack gap={5}>
                <P>resources</P>
                <Stack>
                  <P>
                    <a href="https://internet.dev" target="_blank">
                      intdev // my company!
                    </a>
                  </P>
                  <P>
                    <a href="https://github.com/internet-development/nextjs-css-agent-components">this site's template</a>
                  </P>
                  <P>
                    <a href="https://txt.dev">this site's cms</a>
                  </P>
                </Stack>
              </Stack>
            </Stack>
          }
        />
      </main>
    </Page>
  );
}

export async function getStaticProps() {
  const posts = await Posts.getBlogPostPreviews();

  return {
    props: {
      posts,
    },
  };
}

export default HomePage;
