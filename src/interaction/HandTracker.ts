import { FilesetResolver, HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { GestureType, HandInputState } from '../types';

export class HandTracker {
  private landmarker: HandLandmarker | null = null;
  private video: HTMLVideoElement;
  private previewCanvas: HTMLCanvasElement;
  private previewCtx: CanvasRenderingContext2D;
  private stream: MediaStream | null = null;
  private running = false;
  private lastVideoTime = -1;

  public state: HandInputState = {
    active: false,
    gesture: 'NONE',
    handX: 0,
    handY: 0,
    pinchX: 0.5,
    pinchY: 0.5,
  };

  constructor(video: HTMLVideoElement, previewCanvas: HTMLCanvasElement) {
    this.video = video;
    this.previewCanvas = previewCanvas;
    this.previewCtx = previewCanvas.getContext('2d')!;
  }

  public isRunning(): boolean {
    return this.running;
  }

  public async start(): Promise<void> {
    if (this.running) return;

    if (!this.landmarker) {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm'
      );
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 1,
      });
    }

    this.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 320, height: 240, facingMode: 'user' },
      audio: false,
    });
    this.video.srcObject = this.stream;
    await this.video.play();

    this.running = true;
    this.state.active = true;
  }

  public stop(): void {
    this.running = false;
    this.state.active = false;
    this.state.gesture = 'NONE';
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.video.srcObject = null;
    this.previewCtx.clearRect(0, 0, this.previewCanvas.width, this.previewCanvas.height);
  }

  public update(): void {
    if (!this.running || !this.landmarker || this.video.readyState < 2) return;

    const now = performance.now();
    if (this.video.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.video.currentTime;

    const result = this.landmarker.detectForVideo(this.video, now);
    this.drawPreview(result.landmarks[0]);

    if (!result.landmarks || result.landmarks.length === 0) {
      this.state.gesture = 'NONE';
      return;
    }

    const lm = result.landmarks[0];
    // Palm center (landmark 9) mirrored horizontally for intuitive control
    this.state.handX = (0.5 - lm[9].x) * 2.0;
    this.state.handY = (lm[9].y - 0.5) * 2.0;
    this.state.gesture = this.classifyGesture(lm);
    this.state.pinchX = 1.0 - lm[8].x;
    this.state.pinchY = lm[8].y;
  }

  private classifyGesture(lm: NormalizedLandmark[]): GestureType {
    const wrist = lm[0];
    const dist = (a: NormalizedLandmark, b: NormalizedLandmark) =>
      Math.hypot(a.x - b.x, a.y - b.y);

    const pinchDist = dist(lm[4], lm[8]);
    if (pinchDist < 0.048) {
      return 'PINCH';
    }

    // Check extended fingers (tip farther from wrist than PIP joint)
    const fingerTips = [8, 12, 16, 20];
    const fingerPips = [6, 10, 14, 18];
    let extendedCount = 0;
    for (let i = 0; i < 4; i++) {
      if (dist(lm[fingerTips[i]], wrist) > dist(lm[fingerPips[i]], wrist) * 1.08) {
        extendedCount++;
      }
    }

    if (extendedCount >= 3) return 'OPEN_PALM';
    if (extendedCount <= 1) return 'FIST';
    return 'NONE';
  }

  private drawPreview(landmarks?: NormalizedLandmark[]): void {
    const w = this.previewCanvas.width;
    const h = this.previewCanvas.height;
    this.previewCtx.save();
    this.previewCtx.clearRect(0, 0, w, h);
    // Mirror video preview
    this.previewCtx.translate(w, 0);
    this.previewCtx.scale(-1, 1);
    this.previewCtx.drawImage(this.video, 0, 0, w, h);

    if (landmarks) {
      this.previewCtx.fillStyle = '#7dd3fc';
      for (const p of landmarks) {
        this.previewCtx.beginPath();
        this.previewCtx.arc(p.x * w, p.y * h, 2.5, 0, Math.PI * 2);
        this.previewCtx.fill();
      }
    }
    this.previewCtx.restore();
  }
}
