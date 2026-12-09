export type TreeState = 'TREE' | 'NEBULA';

export type ThemeId = 'aurora' | 'sakura' | 'celestial';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  /** Bottom of tree particle color */
  treeBottom: string;
  /** Top of tree particle color */
  treeTop: string;
  /** Spiraling light ribbon color */
  ribbonColor: string;
  /** Tree topper star color */
  starColor: string;
  /** Aurora primary color */
  aurora1: string;
  /** Aurora secondary color */
  aurora2: string;
  /** Aurora tertiary highlight */
  aurora3: string;
  /** Subtle ornament accent colors */
  ornaments: string[];
  /** Ground ripple ring color */
  ringColor: string;
  /** Sky zenith background color */
  skyTop: string;
  /** Sky horizon background color */
  skyHorizon: string;
}

export type GestureType = 'NONE' | 'FIST' | 'OPEN_PALM' | 'PINCH';

export interface HandInputState {
  active: boolean;
  gesture: GestureType;
  /** Normalized hand center X in [-1, 1] */
  handX: number;
  /** Normalized hand center Y in [-1, 1] */
  handY: number;
  /** Normalized pinch position in screen space [0, 1] */
  pinchX: number;
  pinchY: number;
}
