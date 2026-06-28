import styles from './index.module.css';

import * as React from 'react';

import ThinAppLayout from '@elements/layouts/ThinAppLayout';
import { Text } from '@elements/type';
import Page from '@patterns/chrome/Page';

const heroVertexShaderSource = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const heroFragmentShaderSource = `
precision mediump float;
varying vec2 v_uv;

void main() {
  vec3 topLeft = vec3(1.0, 1.0, 1.0);
  vec3 topRight = vec3(1.0, 0.0, 0.0);
  vec3 bottomLeft = vec3(0.0, 1.0, 0.0);
  vec3 bottomRight = vec3(0.0, 0.0, 1.0);

  vec3 top = mix(topLeft, topRight, v_uv.x);
  vec3 bottom = mix(bottomLeft, bottomRight, v_uv.x);

  gl_FragColor = vec4(mix(bottom, top, v_uv.y), 1.0);
}
`;

function createHeroShader(gl, type, source) {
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

function renderHeroShader(canvas) {
  if (!canvas) return;

  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
    stencil: false,
  });
  if (!gl) return;

  const vertexShader = createHeroShader(gl, gl.VERTEX_SHADER, heroVertexShaderSource);
  const fragmentShader = createHeroShader(gl, gl.FRAGMENT_SHADER, heroFragmentShaderSource);
  if (!vertexShader || !fragmentShader) return;

  const program = gl.createProgram();
  if (!program) return;

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }

  const positionBuffer = gl.createBuffer();
  if (!positionBuffer) return;

  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

  const positionAttribute = gl.getAttribLocation(program, 'a_position');
  if (positionAttribute < 0) return;

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(program);
  gl.enableVertexAttribArray(positionAttribute);
  gl.vertexAttribPointer(positionAttribute, 2, gl.FLOAT, false, 0, 0);
  gl.drawArrays(gl.TRIANGLES, 0, 6);
}

function HomePage() {
  return (
    <Page title="Elijah Seed-Arita" description="The personal blog of Elijah Seed Arita." url="https://www.elij.dev" isNotOpenSourceExample>
      <main className={styles.root}>
        <div className={styles.shaderPlaceholder} aria-hidden="true" />
        <ThinAppLayout style={{ width: '100%' }}>
          <section className={styles.heroGraphic} aria-label="hero graphic">
            <canvas ref={renderHeroShader} className={styles.heroGraphicImage} width={40} height={30} aria-hidden="true" />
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
