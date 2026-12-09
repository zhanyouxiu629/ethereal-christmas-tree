import './ui/style.css';
import * as THREE from 'three';
import { SceneManager } from './core/SceneManager';
import { PostProcessing } from './core/PostProcessing';
import { THEMES } from './core/themes';
import {
  createBellLanternTexture,
  createGlowTexture,
  createJewelBaubleTexture,
  createSnowflakeTexture,
  createStarflareTexture,
} from './core/textures';
import { AuroraSky } from './scene/AuroraSky';
import { EtherealTree } from './scene/EtherealTree';
import { SnowAndStardust } from './scene/SnowAndStardust';
import { PhotoGallery } from './scene/PhotoGallery';
import { MusicBoxAudio } from './audio/MusicBoxAudio';
import { HandTracker } from './interaction/HandTracker';
import { OverlayUI } from './ui/OverlayUI';
import { ThemeId, TreeState } from './types';

const THEME_ORDER: ThemeId[] = ['aurora', 'sakura', 'celestial'];

function bootstrap() {
  const app = document.getElementById('app')!;
  let currentThemeIdx = 0;
  let currentState: TreeState = 'TREE';

  const sceneMgr = new SceneManager(app);
  const post = new PostProcessing(
    sceneMgr.renderer,
    sceneMgr.scene,
    sceneMgr.camera,
    app.clientWidth || window.innerWidth,
    app.clientHeight || window.innerHeight
  );

  const glowTex = createGlowTexture();
  const starTex = createStarflareTexture();
  const snowflakeTex = createSnowflakeTexture();
  const bellTex = createBellLanternTexture();
  const baubleTex = createJewelBaubleTexture();

  const auroraSky = new AuroraSky(THEMES[THEME_ORDER[currentThemeIdx]]);
  sceneMgr.scene.add(auroraSky.group);

  const tree = new EtherealTree(
    THEMES[THEME_ORDER[currentThemeIdx]],
    glowTex,
    starTex,
    snowflakeTex,
    bellTex,
    baubleTex
  );
  sceneMgr.scene.add(tree.group);

  const snow = new SnowAndStardust(snowflakeTex);
  sceneMgr.scene.add(snow.group);

  const gallery = new PhotoGallery(8);
  tree.group.add(gallery.group);

  const audio = new MusicBoxAudio();

  const setTreeState = (next: TreeState) => {
    if (currentState === next) return;
    currentState = next;
    tree.setState(next);
    gallery.setState(next);
    ui.updateStateLabel(next);
  };

  let handTracker: HandTracker | null = null;

  const ui = new OverlayUI({
    onToggleState: () => {
      setTreeState(currentState === 'TREE' ? 'NEBULA' : 'TREE');
    },
    onCycleTheme: () => {
      currentThemeIdx = (currentThemeIdx + 1) % THEME_ORDER.length;
      const theme = THEMES[THEME_ORDER[currentThemeIdx]];
      auroraSky.setTheme(theme);
      tree.setTheme(theme);
      return theme.id;
    },
    onUploadPhotos: async (files) => {
      const count = await gallery.replacePhotos(files);
      if (count > 0) {
        ui.showToast(`已载入 ${count} 张专属记忆照片 ✨`);
      }
    },
    onToggleAudio: () => audio.toggle(),
    onToggleGesture: async () => {
      if (!handTracker) {
        handTracker = new HandTracker(ui.videoEl, ui.previewCanvas);
      }
      if (handTracker.isRunning()) {
        handTracker.stop();
        return false;
      }
      try {
        await handTracker.start();
        return true;
      } catch (err) {
        console.error(err);
        ui.showToast('无法开启摄像头，请检查浏览器权限或使用鼠标交互');
        return false;
      }
    },
  });

  // Auto-enable hand gesture tracking by default
  handTracker = new HandTracker(ui.videoEl, ui.previewCanvas);
  void handTracker
    .start()
    .then(() => {
      ui.setGestureActive(true);
    })
    .catch(() => {
      // Silently fall back to mouse/touch if webcam is unavailable or denied
      ui.setGestureActive(false);
    });

  // Mouse / touch interactions
  let pointerDownPos = { x: 0, y: 0 };
  sceneMgr.renderer.domElement.addEventListener('pointerdown', (e) => {
    pointerDownPos = { x: e.clientX, y: e.clientY };
  });

  sceneMgr.renderer.domElement.addEventListener('pointerup', (e) => {
    const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (moved > 6) return;
    const ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    const ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
    gallery.tryFocusAtNDC(ndcX, ndcY, sceneMgr.camera);
  });

  sceneMgr.renderer.domElement.addEventListener('dblclick', () => {
    setTreeState(currentState === 'TREE' ? 'NEBULA' : 'TREE');
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    sceneMgr.resize(w, h);
    post.resize(w, h);
  });

  // Animation loop
  const clock = new THREE.Clock();
  let lastPinch = false;

  const animate = () => {
    requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();

    let rotateSpeed = 0.14;

    if (handTracker && handTracker.isRunning()) {
      handTracker.update();
      const hs = handTracker.state;
      if (hs.gesture === 'FIST') {
        setTreeState('TREE');
        gallery.clearFocus();
      } else if (hs.gesture === 'OPEN_PALM') {
        setTreeState('NEBULA');
        gallery.clearFocus();
      } else if (hs.gesture === 'PINCH') {
        if (!lastPinch) {
          gallery.focusNearestToCamera(sceneMgr.camera);
        }
      }
      lastPinch = hs.gesture === 'PINCH';

      if (hs.gesture !== 'NONE') {
        rotateSpeed = hs.handX * 1.15;
      }
    }

    auroraSky.update(elapsed);
    tree.update(elapsed, delta, rotateSpeed);
    snow.update(elapsed, delta);
    gallery.update(elapsed, delta, sceneMgr.camera);

    sceneMgr.controls.update();
    post.render();
  };

  animate();
}

bootstrap();
