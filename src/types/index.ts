export interface Magnet {
  id: string;
  x: number;
  y: number;
  force: number;
  radius: number;
  angle: number;
  color?: string;
}

export interface ModeConfig {
  fillMode: boolean;
  lines: number;
  chaos: number;
  minThickness: number;
  maxThickness: number;
  thicknessGradient: number;
  variableThickness: boolean;
  centerThinning: number;
  rippleIntensity: number;
  rippleDispersion: number;
  chromaticIntensity: number;
  chromaticOrigin: "center" | "mouse";
  magnets: Magnet[];
  isManualColor: boolean;
  manualColorHex: string;
  isCustomBg: boolean;
  customBgHex: string;
  customImage?: string;
  customImageOpacity?: number;
  ditherPattern?: "bayer" | "noise" | "sierra";
  flashEnabled: boolean;
  flashIntensity: number;
  flashDuration: number;
  flashBlur: number;
  flashRadius: number;
}

export interface Ripple {
  x: number;
  y: number;
  startTime: number;
}

export interface Flash {
  el: HTMLElement;
  innerEl: HTMLElement;
  x: number;
  y: number;
  startTime: number;
}

export interface TestDitheringConfig {
  threshold: number;
  resolution: number;
  pixelation: number;
  noiseScale: number;
  testSymmetry: boolean;
}

export type DrawingMode = "sinuous" | "topographic" | "test-dithering";

export type PanelName = "global" | "editor" | "import" | "test-dithering";
