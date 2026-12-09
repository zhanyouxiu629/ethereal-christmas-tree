import { THEMES } from '../core/themes';
import { ThemeId, TreeState } from '../types';

export interface OverlayCallbacks {
  onToggleState: () => void;
  onCycleTheme: () => ThemeId;
  onUploadPhotos: (files: FileList) => void;
  onToggleAudio: () => boolean;
  onToggleGesture: () => Promise<boolean>;
}

export class OverlayUI {
  public readonly videoEl: HTMLVideoElement;
  public readonly previewCanvas: HTMLCanvasElement;

  private barEl: HTMLDivElement;
  private stateBtn: HTMLButtonElement;
  private themeBtn: HTMLButtonElement;
  private audioBtn: HTMLButtonElement;
  private gestureBtn: HTMLButtonElement;
  private gestureHint: HTMLDivElement;
  private previewWrap: HTMLDivElement;
  private restoreBtn: HTMLButtonElement;

  constructor(callbacks: OverlayCallbacks) {
    // Title signature
    const title = document.createElement('div');
    title.className = 'title-signature';
    title.textContent = 'Merry Christmas';
    document.body.appendChild(title);

    // Gesture hint pill
    this.gestureHint = document.createElement('div');
    this.gestureHint.className = 'gesture-hint';
    this.gestureHint.textContent = '✊ 握拳聚树 · 🖐️ 张掌散作星河 · 👋 移动旋转 · 🤏 捏合赏图';
    document.body.appendChild(this.gestureHint);

    // Camera preview
    this.previewWrap = document.createElement('div');
    this.previewWrap.className = 'camera-preview-wrap';
    this.videoEl = document.createElement('video');
    this.videoEl.playsInline = true;
    this.previewCanvas = document.createElement('canvas');
    this.previewCanvas.width = 160;
    this.previewCanvas.height = 120;
    this.previewWrap.append(this.videoEl, this.previewCanvas);
    document.body.appendChild(this.previewWrap);

    // Control bar
    this.barEl = document.createElement('div');
    this.barEl.className = 'control-bar';

    this.stateBtn = this.makeBtn('✨ 星河散开', () => callbacks.onToggleState());
    this.themeBtn = this.makeBtn(`🎨 ${THEMES.aurora.name}`, () => {
      const nextId = callbacks.onCycleTheme();
      this.themeBtn.textContent = `🎨 ${THEMES[nextId].name}`;
    });

    // Photo upload
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.multiple = true;
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) {
        callbacks.onUploadPhotos(fileInput.files);
        fileInput.value = '';
      }
    });
    document.body.appendChild(fileInput);

    const uploadBtn = this.makeBtn('🖼️ 替换照片', () => fileInput.click());

    this.audioBtn = this.makeBtn('🎵 八音盒', () => {
      const playing = callbacks.onToggleAudio();
      this.audioBtn.classList.toggle('active', playing);
    });

    this.gestureBtn = this.makeBtn('✋ 隔空手势', async () => {
      this.gestureBtn.disabled = true;
      try {
        const active = await callbacks.onToggleGesture();
        this.setGestureActive(active);
      } finally {
        this.gestureBtn.disabled = false;
      }
    });

    this.restoreBtn = document.createElement('button');
    this.restoreBtn.className = 'restore-ui-btn';
    this.restoreBtn.title = '打开控制栏';
    this.restoreBtn.textContent = '✦';
    this.restoreBtn.addEventListener('click', () => this.setPureMode(false));
    document.body.appendChild(this.restoreBtn);

    const pureBtn = this.makeBtn('收起', () => this.setPureMode(true));

    this.barEl.append(
      this.stateBtn,
      this.themeBtn,
      uploadBtn,
      this.audioBtn,
      this.gestureBtn,
      pureBtn
    );
    document.body.appendChild(this.barEl);

    // Hide bottom control bar by default for an unobstructed, pure visual experience
    this.setPureMode(true);
  }

  private makeBtn(label: string, onClick: () => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.className = 'glass-btn';
    btn.textContent = label;
    btn.addEventListener('click', onClick);
    return btn;
  }

  public updateStateLabel(state: TreeState): void {
    this.stateBtn.textContent = state === 'TREE' ? '✨ 星河散开' : '🎄 凝聚成树';
    this.stateBtn.classList.toggle('active', state === 'NEBULA');
  }

  public setGestureActive(active: boolean): void {
    this.gestureBtn.classList.toggle('active', active);
    this.gestureHint.classList.toggle('visible', active);
    this.previewWrap.classList.toggle('visible', active);
  }

  public setPureMode(pure: boolean): void {
    this.barEl.classList.toggle('hidden', pure);
    this.restoreBtn.classList.toggle('visible', pure);
  }

  public showToast(msg: string): void {
    const prev = this.gestureHint.textContent;
    const wasVisible = this.gestureHint.classList.contains('visible');
    this.gestureHint.textContent = msg;
    this.gestureHint.classList.add('visible');
    window.setTimeout(() => {
      this.gestureHint.textContent = prev;
      if (!wasVisible) {
        this.gestureHint.classList.remove('visible');
      }
    }, 2600);
  }
}
