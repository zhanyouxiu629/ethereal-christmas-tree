import * as THREE from 'three';
import { createDefaultPhotoTexture } from '../core/textures';
import { TreeState } from '../types';

interface PhotoCard {
  mesh: THREE.Mesh;
  treePos: THREE.Vector3;
  nebulaPos: THREE.Vector3;
  phase: number;
}

export class PhotoGallery {
  public readonly group = new THREE.Group();
  private cards: PhotoCard[] = [];
  private focusedIndex: number | null = null;
  private morphTarget = 0;
  private currentMorph = 0;
  private raycaster = new THREE.Raycaster();

  constructor(count = 8) {
    const cardGeo = new THREE.PlaneGeometry(1.05, 1.28);

    for (let i = 0; i < count; i++) {
      const tex = createDefaultPhotoTexture(i);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
      });

      const mesh = new THREE.Mesh(cardGeo, mat);
      // Thin luminous border frame
      const borderGeo = new THREE.EdgesGeometry(cardGeo);
      const borderMat = new THREE.LineBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.35,
      });
      const border = new THREE.LineSegments(borderGeo, borderMat);
      mesh.add(border);

      const t = 0.14 + (i / count) * 0.7;
      const y = -4.0 + t * 8.45;
      const r = 3.55 * Math.pow(1 - t, 0.86) + 0.45;
      const angle = i * 2.15;

      const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      const nebulaAngle = (i / count) * Math.PI * 2;
      const nebulaPos = new THREE.Vector3(
        Math.cos(nebulaAngle) * 6.2,
        0.6 + Math.sin(i * 1.7) * 2.1,
        Math.sin(nebulaAngle) * 6.2
      );

      mesh.position.copy(treePos);
      mesh.scale.setScalar(0.001);
      mesh.visible = false;
      this.group.add(mesh);

      this.cards.push({
        mesh,
        treePos,
        nebulaPos,
        phase: i * 0.9,
      });
    }
  }

  public setState(state: TreeState): void {
    this.morphTarget = state === 'NEBULA' ? 1 : 0;
    if (state === 'TREE') {
      this.focusedIndex = null;
    }
  }

  public async replacePhotos(files: FileList): Promise<number> {
    const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) return 0;

    const loadTexture = (file: File): Promise<THREE.Texture> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const w = 360;
            const h = 440;
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d')!;

            ctx.fillStyle = 'rgba(248, 252, 255, 0.95)';
            ctx.beginPath();
            ctx.roundRect(0, 0, w, h, 18);
            ctx.fill();

            const pad = 20;
            const artW = w - pad * 2;
            const artH = 330;
            ctx.save();
            ctx.beginPath();
            ctx.roundRect(pad, pad, artW, artH, 10);
            ctx.clip();

            const scale = Math.max(artW / img.width, artH / img.height);
            const dw = img.width * scale;
            const dh = img.height * scale;
            ctx.drawImage(img, pad + (artW - dw) / 2, pad + (artH - dh) / 2, dw, dh);
            ctx.restore();

            ctx.fillStyle = '#475569';
            ctx.font = 'italic 22px "Great Vibes", serif';
            ctx.textAlign = 'center';
            ctx.fillText('Merry Christmas', w / 2, h - 34);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.needsUpdate = true;
            resolve(tex);
          };
          img.onerror = reject;
          img.src = reader.result as string;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

    for (let i = 0; i < this.cards.length; i++) {
      const file = imageFiles[i % imageFiles.length];
      const tex = await loadTexture(file);
      const mat = this.cards[i].mesh.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.map = tex;
      mat.needsUpdate = true;
    }

    return imageFiles.length;
  }

  public tryFocusAtNDC(ndcX: number, ndcY: number, camera: THREE.Camera): boolean {
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    const meshes = this.cards.map((c) => c.mesh);
    const hits = this.raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh;
      const idx = this.cards.findIndex((c) => c.mesh === hitMesh);
      this.focusedIndex = this.focusedIndex === idx ? null : idx;
      return true;
    }
    this.focusedIndex = null;
    return false;
  }

  public focusNearestToCamera(camera: THREE.Camera): void {
    if (this.focusedIndex !== null) return;
    let bestIdx = 0;
    let bestDist = Infinity;
    const worldPos = new THREE.Vector3();
    this.cards.forEach((card, idx) => {
      card.mesh.getWorldPosition(worldPos);
      const d = worldPos.distanceTo(camera.position);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    this.focusedIndex = bestIdx;
  }

  public clearFocus(): void {
    this.focusedIndex = null;
  }

  public update(time: number, delta: number, camera: THREE.Camera): void {
    this.currentMorph += (this.morphTarget - this.currentMorph) * Math.min(1, delta * 3.2);
    const m = this.currentMorph * this.currentMorph * (3 - 2 * this.currentMorph);

    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const focusWorldPos = camera.position.clone().addScaledVector(camForward, 5.2);
    const focusLocalPos = this.group.worldToLocal(focusWorldPos.clone());

    this.cards.forEach((card, idx) => {
      const isFocused = this.focusedIndex === idx;
      const basePos = new THREE.Vector3().lerpVectors(card.treePos, card.nebulaPos, m);
      basePos.y += Math.sin(time * 1.4 + card.phase) * 0.14;

      const targetPos = isFocused ? focusLocalPos : basePos;
      card.mesh.position.lerp(targetPos, Math.min(1, delta * 6.0));

      // Keep pure tree unobstructed in TREE mode; reveal photos gracefully in NEBULA mode or when focused
      const visibilityFactor = isFocused ? 1.0 : m;
      const targetScale = isFocused ? 1.9 : Math.max(0.001, 0.58 * m);
      card.mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, delta * 6.0));

      const mat = card.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity += (visibilityFactor * 0.9 - mat.opacity) * Math.min(1, delta * 6.0);
      card.mesh.visible = mat.opacity > 0.02 || isFocused;

      // Face camera smoothly
      card.mesh.lookAt(camera.position);
    });
  }
}
