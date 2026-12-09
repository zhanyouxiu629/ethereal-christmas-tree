import * as THREE from 'three';

export class SnowAndStardust {
  public readonly group = new THREE.Group();
  private snowGeo: THREE.BufferGeometry;
  private readonly snowCount = 900;
  private velocities: Float32Array;

  constructor(snowflakeTex: THREE.Texture) {
    const positions = new Float32Array(this.snowCount * 3);
    this.velocities = new Float32Array(this.snowCount * 2); // [fallSpeed, swayPhase]

    for (let i = 0; i < this.snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 36;
      positions[i * 3 + 1] = -4.2 + Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 36;

      this.velocities[i * 2] = 0.35 + Math.random() * 0.75;
      this.velocities[i * 2 + 1] = Math.random() * Math.PI * 2;
    }

    this.snowGeo = new THREE.BufferGeometry();
    this.snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const snowMat = new THREE.PointsMaterial({
      size: 0.24,
      map: snowflakeTex,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color('#e0f2fe'),
    });

    const points = new THREE.Points(this.snowGeo, snowMat);
    this.group.add(points);
  }

  public update(time: number, delta: number): void {
    const posAttr = this.snowGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < this.snowCount; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      const speed = this.velocities[i * 2];
      const phase = this.velocities[i * 2 + 1];

      y -= speed * delta;
      x += Math.sin(time * 0.8 + phase) * 0.22 * delta;

      if (y < -4.25) {
        y = 13.5;
        x = (Math.random() - 0.5) * 36;
      }

      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;
  }
}
