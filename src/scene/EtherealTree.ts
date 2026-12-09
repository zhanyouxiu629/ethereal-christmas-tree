import * as THREE from 'three';
import { ThemeConfig, TreeState } from '../types';

const PARTICLE_VERT = /* glsl */ `
  attribute vec3 aNebulaPos;
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uMorph;
  uniform float uReveal;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;

    // Smooth cubic ease for morphing
    float m = uMorph * uMorph * (3.0 - 2.0 * uMorph);
    vec3 pos = mix(position, aNebulaPos, m);

    // Bottom-to-top reveal wave on initial page load
    float hNorm = clamp((position.y + 4.25) / 9.0, 0.0, 1.0);
    float reveal = smoothstep(hNorm - 0.14, hNorm + 0.02, uReveal * 1.16);
    pos.y -= (1.0 - reveal) * 0.45 * (1.0 - m);

    // Subtle organic breathing & floating
    float breathe = sin(uTime * 1.4 + aPhase) * 0.045;
    pos.x += cos(uTime * 0.7 + aPhase) * 0.03 * (1.0 + m * 2.5);
    pos.y += breathe * (1.0 + m * 2.0);
    pos.z += sin(uTime * 0.7 + aPhase) * 0.03 * (1.0 + m * 2.5);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.72 + 0.28 * sin(uTime * 2.4 + aPhase * 3.1);
    vAlpha = twinkle * reveal;

    gl_PointSize = aSize * uPixelRatio * (240.0 / max(1.0, -mvPosition.z)) * (0.85 + 0.3 * twinkle) * (0.15 + 0.85 * reveal);
  }
`;

const PARTICLE_FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec4 tex = texture2D(uTexture, gl_PointCoord);
    if (tex.a < 0.02) discard;
    gl_FragColor = vec4(vColor, tex.a * vAlpha);
  }
`;

export class EtherealTree {
  public readonly group = new THREE.Group();

  private treeMat: THREE.ShaderMaterial;
  private ribbonMat: THREE.ShaderMaterial;
  private ornamentMat: THREE.ShaderMaterial;
  private bellMat: THREE.ShaderMaterial;
  private baubleMat: THREE.ShaderMaterial;
  private ringMat: THREE.ShaderMaterial;

  private treeGeo: THREE.BufferGeometry;
  private ribbonGeo: THREE.BufferGeometry;
  private ornamentGeo: THREE.BufferGeometry;
  private bellGeo: THREE.BufferGeometry;
  private baubleGeo: THREE.BufferGeometry;
  private ringGeo: THREE.BufferGeometry;

  private topperGroup = new THREE.Group();
  private topperSprite: THREE.Sprite;
  private topperCore: THREE.Mesh;

  private morphTarget = 0;
  private currentMorph = 0;
  private revealProgress = 0;

  private readonly treeCount = 16000;
  private readonly ribbonCount = 3600;
  private readonly ornamentCount = 95;
  private readonly bellCount = 28;
  private readonly baubleCount = 56;
  private readonly ringCount = 2400;

  constructor(
    theme: ThemeConfig,
    glowTex: THREE.Texture,
    starTex: THREE.Texture,
    snowflakeTex: THREE.Texture,
    bellTex: THREE.Texture,
    baubleTex: THREE.Texture
  ) {
    // 1. Main Tree Foliage Stardust
    this.treeGeo = this.buildTreeGeometry(theme);
    this.treeMat = this.createShaderMaterial(glowTex);
    const treePoints = new THREE.Points(this.treeGeo, this.treeMat);
    this.group.add(treePoints);

    // 2. Spiraling Light Ribbon
    this.ribbonGeo = this.buildRibbonGeometry(theme);
    this.ribbonMat = this.createShaderMaterial(glowTex);
    const ribbonPoints = new THREE.Points(this.ribbonGeo, this.ribbonMat);
    this.group.add(ribbonPoints);

    // 3. Crystal Snowflakes on Tree Boughs
    this.ornamentGeo = this.buildOrnamentGeometry(
      this.ornamentCount,
      ['#ffffff', '#e0f2fe', '#bae6fd'],
      0.34,
      0.55
    );
    this.ornamentMat = this.createShaderMaterial(snowflakeTex);
    const ornamentPoints = new THREE.Points(this.ornamentGeo, this.ornamentMat);
    this.group.add(ornamentPoints);

    // 4. Warm Golden Bell / Lantern Ornaments
    this.bellGeo = this.buildOrnamentGeometry(
      this.bellCount,
      ['#fde68a', '#fcd34d', '#fef3c7'],
      0.46,
      0.62
    );
    this.bellMat = this.createShaderMaterial(bellTex);
    const bellPoints = new THREE.Points(this.bellGeo, this.bellMat);
    this.group.add(bellPoints);

    // 5. Tiny Jewel Baubles (ruby red, amber gold, emerald, ice blue)
    this.baubleGeo = this.buildOrnamentGeometry(
      this.baubleCount,
      ['#fb7185', '#fbbf24', '#34d399', '#7dd3fc'],
      0.24,
      0.36
    );
    this.baubleMat = this.createShaderMaterial(baubleTex);
    const baublePoints = new THREE.Points(this.baubleGeo, this.baubleMat);
    this.group.add(baublePoints);

    // 6. Ground Concentric Rippling Rings
    this.ringGeo = this.buildRingGeometry(theme);
    this.ringMat = this.createShaderMaterial(glowTex);
    const ringPoints = new THREE.Points(this.ringGeo, this.ringMat);
    this.group.add(ringPoints);

    // 5. Tree Topper Star
    const spriteMat = new THREE.SpriteMaterial({
      map: starTex,
      color: new THREE.Color(theme.starColor).lerp(new THREE.Color('#93c5fd'), 0.25),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.topperSprite = new THREE.Sprite(spriteMat);
    this.topperSprite.scale.set(1.6, 1.6, 1);
    this.topperGroup.add(this.topperSprite);

    const coreGeo = new THREE.OctahedronGeometry(0.11, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(theme.starColor),
      transparent: true,
      opacity: 0.65,
    });
    this.topperCore = new THREE.Mesh(coreGeo, coreMat);
    this.topperGroup.add(this.topperCore);
    this.topperGroup.position.set(0, 4.72, 0);
    this.group.add(this.topperGroup);
  }

  private createShaderMaterial(texture: THREE.Texture): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERT,
      fragmentShader: PARTICLE_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uMorph: { value: 0 },
        uReveal: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
        uTexture: { value: texture },
      },
    });
  }

  private randomNebulaPoint(minR: number, maxR: number): [number, number, number] {
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = minR + Math.pow(Math.random(), 0.7) * (maxR - minR);
    return [
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi) * 0.65 + 0.6,
      r * Math.sin(phi) * Math.sin(theta),
    ];
  }

  private buildTreeGeometry(theme: ThemeConfig): THREE.BufferGeometry {
    const positions = new Float32Array(this.treeCount * 3);
    const nebulaPos = new Float32Array(this.treeCount * 3);
    const colors = new Float32Array(this.treeCount * 3);
    const sizes = new Float32Array(this.treeCount);
    const phases = new Float32Array(this.treeCount);

    const cBottom = new THREE.Color(theme.treeBottom);
    const cTop = new THREE.Color(theme.treeTop);
    const cTemp = new THREE.Color();

    for (let i = 0; i < this.treeCount; i++) {
      const t = Math.pow(Math.random(), 0.92); // 0 = bottom, 1 = top
      const y = -4.0 + t * 8.45;
      const baseRadius = 3.55 * Math.pow(1 - t, 0.86);
      // Subtle tiered pine bough silhouette
      const branchWave = 1.0 + 0.16 * Math.sin(t * 26.0);
      const radialFill = Math.pow(Math.random(), 0.42);
      const r = baseRadius * branchWave * radialFill;
      const angle = Math.random() * Math.PI * 2;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = y + (Math.random() - 0.5) * 0.18;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const [nx, ny, nz] = this.randomNebulaPoint(3.2, 11.5);
      nebulaPos[i * 3] = nx;
      nebulaPos[i * 3 + 1] = ny;
      nebulaPos[i * 3 + 2] = nz;

      cTemp.copy(cBottom).lerp(cTop, t * 0.85 + Math.random() * 0.15);
      colors[i * 3] = cTemp.r;
      colors[i * 3 + 1] = cTemp.g;
      colors[i * 3 + 2] = cTemp.b;

      sizes[i] = 0.08 + Math.random() * 0.16 * (1 - t * 0.35);
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }

  private buildRibbonGeometry(theme: ThemeConfig): THREE.BufferGeometry {
    const positions = new Float32Array(this.ribbonCount * 3);
    const nebulaPos = new Float32Array(this.ribbonCount * 3);
    const colors = new Float32Array(this.ribbonCount * 3);
    const sizes = new Float32Array(this.ribbonCount);
    const phases = new Float32Array(this.ribbonCount);

    const ribbonCol = new THREE.Color(theme.ribbonColor);
    const turns = 6.5;

    for (let i = 0; i < this.ribbonCount; i++) {
      const t = i / this.ribbonCount;
      const y = -3.95 + t * 8.45;
      const r = 3.75 * Math.pow(1 - t, 0.84) + 0.14;
      const angle = t * turns * Math.PI * 2;

      // Soft ribbon thickness
      const spread = (Math.random() - 0.5) * 0.14;
      positions[i * 3] = Math.cos(angle) * (r + spread);
      positions[i * 3 + 1] = y + (Math.random() - 0.5) * 0.1;
      positions[i * 3 + 2] = Math.sin(angle) * (r + spread);

      // In Nebula mode, ribbon unfolds into a sweeping cosmic ring
      const ringAngle = t * Math.PI * 2 * 2.0;
      const ringR = 6.5 + Math.sin(t * Math.PI * 6) * 1.4;
      nebulaPos[i * 3] = Math.cos(ringAngle) * ringR;
      nebulaPos[i * 3 + 1] = Math.sin(t * Math.PI * 4) * 1.6 + 0.6;
      nebulaPos[i * 3 + 2] = Math.sin(ringAngle) * ringR;

      colors[i * 3] = ribbonCol.r;
      colors[i * 3 + 1] = ribbonCol.g;
      colors[i * 3 + 2] = ribbonCol.b;

      sizes[i] = 0.16 + Math.random() * 0.16;
      phases[i] = t * 12.0;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }

  private buildOrnamentGeometry(
    count: number,
    hexPalette: string[],
    minSize: number,
    maxSize: number
  ): THREE.BufferGeometry {
    const positions = new Float32Array(count * 3);
    const nebulaPos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    const palette = hexPalette.map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
      const t = 0.08 + Math.random() * 0.82;
      const y = -4.0 + t * 8.45;
      const r = 3.55 * Math.pow(1 - t, 0.86) * (0.78 + Math.random() * 0.28);
      const angle = Math.random() * Math.PI * 2;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const [nx, ny, nz] = this.randomNebulaPoint(4.0, 10.5);
      nebulaPos[i * 3] = nx;
      nebulaPos[i * 3 + 1] = ny;
      nebulaPos[i * 3 + 2] = nz;

      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;

      sizes[i] = minSize + Math.random() * (maxSize - minSize);
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }

  private buildRingGeometry(theme: ThemeConfig): THREE.BufferGeometry {
    const positions = new Float32Array(this.ringCount * 3);
    const nebulaPos = new Float32Array(this.ringCount * 3);
    const colors = new Float32Array(this.ringCount * 3);
    const sizes = new Float32Array(this.ringCount);
    const phases = new Float32Array(this.ringCount);

    const ringCol = new THREE.Color(theme.ringColor);
    const radii = [4.4, 5.8, 7.3];

    for (let i = 0; i < this.ringCount; i++) {
      const ringIdx = i % radii.length;
      const baseR = radii[ringIdx];
      const angle = (i / this.ringCount) * Math.PI * 2 * 9.0 + Math.random() * 0.15;
      const r = baseR + (Math.random() - 0.5) * 0.25;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = -4.18 + (Math.random() - 0.5) * 0.04;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      const [nx, ny, nz] = this.randomNebulaPoint(7.5, 13.5);
      nebulaPos[i * 3] = nx;
      nebulaPos[i * 3 + 1] = ny - 1.5;
      nebulaPos[i * 3 + 2] = nz;

      colors[i * 3] = ringCol.r;
      colors[i * 3 + 1] = ringCol.g;
      colors[i * 3 + 2] = ringCol.b;

      sizes[i] = 0.09 + Math.random() * 0.12;
      phases[i] = angle;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aNebulaPos', new THREE.BufferAttribute(nebulaPos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }

  public setState(state: TreeState): void {
    this.morphTarget = state === 'NEBULA' ? 1 : 0;
  }

  public setTheme(theme: ThemeConfig): void {
    const cBottom = new THREE.Color(theme.treeBottom);
    const cTop = new THREE.Color(theme.treeTop);
    const cTemp = new THREE.Color();

    const treePos = this.treeGeo.attributes.position as THREE.BufferAttribute;
    const treeColors = this.treeGeo.attributes.aColor as THREE.BufferAttribute;
    for (let i = 0; i < this.treeCount; i++) {
      const t = Math.max(0, Math.min(1, (treePos.getY(i) + 4.0) / 8.45));
      cTemp.copy(cBottom).lerp(cTop, t * 0.85 + 0.08);
      treeColors.setXYZ(i, cTemp.r, cTemp.g, cTemp.b);
    }
    treeColors.needsUpdate = true;

    const ribbonCol = new THREE.Color(theme.ribbonColor);
    const ribbonColors = this.ribbonGeo.attributes.aColor as THREE.BufferAttribute;
    for (let i = 0; i < this.ribbonCount; i++) {
      ribbonColors.setXYZ(i, ribbonCol.r, ribbonCol.g, ribbonCol.b);
    }
    ribbonColors.needsUpdate = true;

    const palette = theme.ornaments.map((hex) => new THREE.Color(hex));
    const ornColors = this.ornamentGeo.attributes.aColor as THREE.BufferAttribute;
    for (let i = 0; i < this.ornamentCount; i++) {
      const col = palette[i % palette.length];
      ornColors.setXYZ(i, col.r, col.g, col.b);
    }
    ornColors.needsUpdate = true;

    const ringCol = new THREE.Color(theme.ringColor);
    const ringColors = this.ringGeo.attributes.aColor as THREE.BufferAttribute;
    for (let i = 0; i < this.ringCount; i++) {
      ringColors.setXYZ(i, ringCol.r, ringCol.g, ringCol.b);
    }
    ringColors.needsUpdate = true;

    this.topperSprite.material.color.set(theme.starColor);
    (this.topperCore.material as THREE.MeshBasicMaterial).color.set(theme.starColor);
  }

  public update(time: number, delta: number, autoRotateSpeed = 0.16): void {
    // Smooth bottom-to-top reveal over ~3.2 seconds on load
    if (this.revealProgress < 1) {
      this.revealProgress = Math.min(1, this.revealProgress + delta / 3.2);
    }
    const easedReveal = 1 - Math.pow(1 - this.revealProgress, 2.4);

    // Smooth morph transition
    this.currentMorph += (this.morphTarget - this.currentMorph) * Math.min(1, delta * 3.2);

    this.treeMat.uniforms.uTime.value = time;
    this.treeMat.uniforms.uMorph.value = this.currentMorph;
    this.treeMat.uniforms.uReveal.value = easedReveal;

    this.ribbonMat.uniforms.uTime.value = time;
    this.ribbonMat.uniforms.uMorph.value = this.currentMorph;
    this.ribbonMat.uniforms.uReveal.value = easedReveal;

    this.ornamentMat.uniforms.uTime.value = time;
    this.ornamentMat.uniforms.uMorph.value = this.currentMorph;
    this.ornamentMat.uniforms.uReveal.value = easedReveal;

    this.bellMat.uniforms.uTime.value = time;
    this.bellMat.uniforms.uMorph.value = this.currentMorph;
    this.bellMat.uniforms.uReveal.value = easedReveal;

    this.baubleMat.uniforms.uTime.value = time;
    this.baubleMat.uniforms.uMorph.value = this.currentMorph;
    this.baubleMat.uniforms.uReveal.value = easedReveal;

    this.ringMat.uniforms.uTime.value = time;
    this.ringMat.uniforms.uMorph.value = this.currentMorph;
    this.ringMat.uniforms.uReveal.value = easedReveal;

    // Gentle tree rotation
    this.group.rotation.y += delta * autoRotateSpeed;

    // Topper star blooms as the reveal wave reaches the summit
    const starReveal = Math.max(0, Math.min(1, (easedReveal - 0.8) / 0.2));
    const starScale =
      (1.55 + 0.18 * Math.sin(time * 2.2)) * (1.0 - this.currentMorph * 0.45) * starReveal;
    this.topperSprite.scale.set(starScale, starScale, 1);
    this.topperSprite.material.opacity = 0.72 * starReveal;
    this.topperCore.rotation.y = time * 0.9;
    this.topperCore.scale.setScalar((1.0 - this.currentMorph * 0.5) * starReveal);
  }
}
