import * as THREE from 'three';
import { ThemeConfig } from '../types';

const AURORA_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const AURORA_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uAurora1;
  uniform vec3 uAurora2;
  uniform vec3 uAurora3;
  varying vec3 vWorldDir;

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

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float y = dir.y;
    float horizonFactor = smoothstep(-0.15, 0.55, y);
    vec3 col = mix(uSkyHorizon, uSkyTop, horizonFactor);

    // Aurora curtains in the upper hemisphere
    if (y > 0.02) {
      vec2 uv = vec2(atan(dir.z, dir.x) * 1.4, y * 2.5);
      float t = uTime * 0.08;

      float wave1 = sin(uv.x * 2.1 + t * 1.8 + fbm(vec2(uv.x * 1.3, t)) * 2.4);
      float band1 = exp(-pow((y - 0.34 - wave1 * 0.09) * 7.5, 2.0));
      float rays1 = fbm(vec2(uv.x * 9.0 + t * 1.2, y * 3.0 - t * 0.5));
      float auroraMask1 = band1 * smoothstep(0.25, 0.85, rays1) * smoothstep(0.04, 0.25, y);

      float wave2 = cos(uv.x * 1.7 - t * 1.4 + fbm(vec2(uv.x * 1.8 + 4.0, t * 0.7)) * 2.2);
      float band2 = exp(-pow((y - 0.48 - wave2 * 0.11) * 6.5, 2.0));
      float rays2 = fbm(vec2(uv.x * 7.0 - t * 0.9, y * 2.5 + t * 0.4));
      float auroraMask2 = band2 * smoothstep(0.3, 0.9, rays2) * smoothstep(0.06, 0.28, y);

      col += uAurora1 * auroraMask1 * 0.58;
      col += mix(uAurora2, uAurora3, rays2) * auroraMask2 * 0.52;
    }

    // Subtle distant mountain silhouette near horizon
    float angle = atan(dir.z, dir.x);
    float mountainH = 0.02 + 0.045 * fbm(vec2(angle * 4.5, 1.2)) + 0.02 * sin(angle * 7.0);
    if (y > -0.06 && y < mountainH) {
      float mEdge = smoothstep(mountainH, mountainH - 0.008, y);
      vec3 mountainCol = mix(uSkyHorizon * 0.45, vec3(0.015, 0.025, 0.05), 0.7);
      col = mix(col, mountainCol, mEdge * 0.85);
    }

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class AuroraSky {
  public readonly group = new THREE.Group();
  private skyMat: THREE.ShaderMaterial;
  private iceMat: THREE.MeshBasicMaterial;

  constructor(theme: ThemeConfig) {
    const skyGeo = new THREE.SphereGeometry(95, 48, 32);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: AURORA_VERT,
      fragmentShader: AURORA_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uSkyTop: { value: new THREE.Color(theme.skyTop) },
        uSkyHorizon: { value: new THREE.Color(theme.skyHorizon) },
        uAurora1: { value: new THREE.Color(theme.aurora1) },
        uAurora2: { value: new THREE.Color(theme.aurora2) },
        uAurora3: { value: new THREE.Color(theme.aurora3) },
      },
    });
    const skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.group.add(skyMesh);

    // Subtle icy lake floor
    const iceGeo = new THREE.CircleGeometry(32, 64);
    iceGeo.rotateX(-Math.PI / 2);
    this.iceMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.skyHorizon).multiplyScalar(0.55),
      transparent: true,
      opacity: 0.42,
    });
    const iceMesh = new THREE.Mesh(iceGeo, this.iceMat);
    iceMesh.position.y = -4.25;
    this.group.add(iceMesh);
  }

  public setTheme(theme: ThemeConfig): void {
    this.skyMat.uniforms.uSkyTop.value.set(theme.skyTop);
    this.skyMat.uniforms.uSkyHorizon.value.set(theme.skyHorizon);
    this.skyMat.uniforms.uAurora1.value.set(theme.aurora1);
    this.skyMat.uniforms.uAurora2.value.set(theme.aurora2);
    this.skyMat.uniforms.uAurora3.value.set(theme.aurora3);
    this.iceMat.color.set(theme.skyHorizon).multiplyScalar(0.55);
  }

  public update(time: number): void {
    this.skyMat.uniforms.uTime.value = time;
  }
}
