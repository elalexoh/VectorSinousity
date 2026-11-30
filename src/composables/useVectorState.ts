import { ref, watch, computed, onBeforeUnmount } from "vue";
import type {
  DrawingMode,
  ModeConfig,
  Magnet,
  TestDitheringConfig
} from "../types";

// Helper Colors
export const hexToHsl = (hex: string): [number, number, number, number] => {
  let hexString = hex.replace(/^#/, "");
  if (hexString.length === 3)
    hexString = hexString
      .split("")
      .map((x) => x + x)
      .join("");

  let a = 1;

  if (hexString.length >= 8) {
    a = parseInt(hexString.substring(6, 8), 16) / 255;
    hexString = hexString.substring(0, 6);
  }

  if (!/^[0-9A-Fa-f]{6}$/.test(hexString)) return [190, 80, 50, 1];

  const r = parseInt(hexString.substring(0, 2), 16) / 255;
  const g = parseInt(hexString.substring(2, 4), 16) / 255;
  const b = parseInt(hexString.substring(4, 6), 16) / 255;

  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let h = 0,
    s = 0,
    l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100), a];
};

export const extractRgb = (colorString: string): [number, number, number, number?] | null => {
  let r, g, b, a;
  if (colorString.startsWith("#")) {
    const hex = colorString.slice(1);
    r = parseInt(hex.substring(0, 2), 16);
    g = parseInt(hex.substring(2, 4), 16);
    b = parseInt(hex.substring(4, 6), 16);
    if (hex.length === 8) {
      a = parseInt(hex.substring(6, 8), 16) / 255;
    }
  } else if (colorString.startsWith("rgb")) {
    const match = colorString.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
    if (match && match[1] && match[2] && match[3]) {
      r = parseInt(match[1], 10);
      g = parseInt(match[2], 10);
      b = parseInt(match[3], 10);
      if (match[4]) a = parseFloat(match[4]);
    }
  }
  return (r !== undefined && g !== undefined && b !== undefined && !isNaN(r) && !isNaN(g) && !isNaN(b))
    ? [r, g, b, a]
    : null;
};

// Global Store Hook
export function useVectorState() {
  const drawingMode = ref<DrawingMode>("sinuous");
  const isPaused = ref(false);
  const showImportModal = ref(false);
  const importText = ref("");

  const sinuousConfig = ref<ModeConfig>({
    fillMode: true,
    lines: 16,
    chaos: 3.2,
    minThickness: 0.2,
    maxThickness: 4.0,
    thicknessGradient: 5.0,
    variableThickness: false,
    centerThinning: 1.0,
    rippleIntensity: 35,
    rippleDispersion: 0.6,
    chromaticIntensity: 0,
    chromaticOrigin: "center",
    magnets: [],
    isManualColor: false,
    manualColorHex: "#00f2ffff",
    isCustomBg: false,
    customBgHex: "#0b0c10ff",
    customImage: undefined,
    customImageOpacity: 0.5,
    ditherPattern: "bayer",
    flashEnabled: false,
    flashIntensity: 0.8,
    flashDuration: 1000,
    flashBlur: 5,
    flashRadius: 200,
  });

  const topographicConfig = ref<ModeConfig>({
    fillMode: false,
    lines: 24,
    chaos: 4.5,
    minThickness: 0.8,
    maxThickness: 1.5,
    thicknessGradient: 0,
    variableThickness: false,
    centerThinning: 1.0,
    rippleIntensity: 50,
    rippleDispersion: 0.4,
    chromaticIntensity: 30,
    chromaticOrigin: "center",
    magnets: [],
    isManualColor: true,
    manualColorHex: "#00ffccff",
    isCustomBg: false,
    customBgHex: "#0b0c10ff",
    customImage: undefined,
    customImageOpacity: 0.5,
    ditherPattern: "bayer",
    flashEnabled: false,
    flashIntensity: 0.8,
    flashDuration: 1000,
    flashBlur: 5,
    flashRadius: 200,
  });

  const testDitheringConfig = ref<TestDitheringConfig>({
    threshold: 0.5,
    resolution: 300,
    pixelation: 4,
    noiseScale: 2.5,
    testSymmetry: true
  });

  const activeConfig = computed(() => {
    switch (drawingMode.value) {
      case "test-dithering": return testDitheringConfig.value as any;
      case "topographic": return topographicConfig.value;
      case "sinuous":
      default: return sinuousConfig.value;
    }
  });

  const fillMode = computed({
    get: () => activeConfig.value.fillMode ?? true,
    set: (val) => (activeConfig.value.fillMode = val),
  });
  const lines = computed({
    get: () => activeConfig.value.lines ?? 16,
    set: (val) => (activeConfig.value.lines = val),
  });
  const chaos = computed({
    get: () => activeConfig.value.chaos ?? 3.2,
    set: (val) => (activeConfig.value.chaos = val),
  });
  const minThickness = computed({
    get: () => activeConfig.value.minThickness ?? 0.2,
    set: (val) => (activeConfig.value.minThickness = val),
  });
  const maxThickness = computed({
    get: () => activeConfig.value.maxThickness ?? 4.0,
    set: (val) => (activeConfig.value.maxThickness = val),
  });
  const thicknessGradient = computed({
    get: () => activeConfig.value.thicknessGradient ?? 5.0,
    set: (val) => (activeConfig.value.thicknessGradient = val),
  });
  const variableThickness = computed({
    get: () => activeConfig.value.variableThickness ?? false,
    set: (val) => (activeConfig.value.variableThickness = val),
  });
  const centerThinning = computed({
    get: () => activeConfig.value.centerThinning ?? 1.0,
    set: (val) => (activeConfig.value.centerThinning = val),
  });
  const rippleIntensity = computed({
    get: () => activeConfig.value.rippleIntensity ?? 35,
    set: (val) => (activeConfig.value.rippleIntensity = val),
  });
  const rippleDispersion = computed({
    get: () => activeConfig.value.rippleDispersion ?? 0.6,
    set: (val) => (activeConfig.value.rippleDispersion = val),
  });
  const chromaticIntensity = computed({
    get: () => activeConfig.value.chromaticIntensity ?? 0,
    set: (val) => (activeConfig.value.chromaticIntensity = val),
  });
  const chromaticOrigin = computed({
    get: () => activeConfig.value.chromaticOrigin ?? "center",
    set: (val) => (activeConfig.value.chromaticOrigin = val),
  });
  const magnets = computed({
    get: () => activeConfig.value.magnets ?? [],
    set: (val) => (activeConfig.value.magnets = val),
  });
  const isManualColor = computed({
    get: () => activeConfig.value.isManualColor ?? false,
    set: (val) => (activeConfig.value.isManualColor = val),
  });
  const manualColorHex = computed({
    get: () => activeConfig.value.manualColorHex ?? "#00f2ffff",
    set: (val) => (activeConfig.value.manualColorHex = val),
  });
  const isCustomBg = computed({
    get: () => activeConfig.value.isCustomBg ?? false,
    set: (val) => (activeConfig.value.isCustomBg = val),
  });
  const customBgHex = computed({
    get: () => activeConfig.value.customBgHex ?? "#0b0c10ff",
    set: (val) => (activeConfig.value.customBgHex = val),
  });
  const customImage = computed({
    get: () => activeConfig.value.customImage,
    set: (val) => (activeConfig.value.customImage = val),
  });
  const customImageOpacity = computed({
    get: () => activeConfig.value.customImageOpacity ?? 0.5,
    set: (val) => (activeConfig.value.customImageOpacity = val),
  });
  const ditherPattern = computed({
    get: () => activeConfig.value.ditherPattern ?? "bayer",
    set: (val) => (activeConfig.value.ditherPattern = val),
  });

  const testThreshold = computed({
    get: () => testDitheringConfig.value.threshold,
    set: (val) => (testDitheringConfig.value.threshold = val),
  });
  const testResolution = computed({
    get: () => testDitheringConfig.value.resolution,
    set: (val) => (testDitheringConfig.value.resolution = val),
  });
  const testPixelation = computed({
    get: () => testDitheringConfig.value.pixelation,
    set: (val) => (testDitheringConfig.value.pixelation = val),
  });
  const testNoiseScale = computed({
    get: () => testDitheringConfig.value.noiseScale,
    set: (val) => (testDitheringConfig.value.noiseScale = val),
  });
  const testSymmetry = computed({
    get: () => testDitheringConfig.value.testSymmetry,
    set: (val) => (testDitheringConfig.value.testSymmetry = val),
  });

  // Dithering V2 variables removed

  const flashEnabled = computed({
    get: () => activeConfig.value.flashEnabled,
    set: (val) => (activeConfig.value.flashEnabled = val),
  });
  const flashIntensity = computed({
    get: () => activeConfig.value.flashIntensity,
    set: (val) => (activeConfig.value.flashIntensity = val),
  });
  const flashDuration = computed({
    get: () => activeConfig.value.flashDuration,
    set: (val) => (activeConfig.value.flashDuration = val),
  });
  const flashBlur = computed({
    get: () => activeConfig.value.flashBlur,
    set: (val) => (activeConfig.value.flashBlur = val),
  });
  const flashRadius = computed({
    get: () => activeConfig.value.flashRadius,
    set: (val) => (activeConfig.value.flashRadius = val),
  });

  const lightEnabled = ref(false);
  const lightRadius = ref(400);
  const lightIntensity = ref(0.5);

  const draggedMagnet = ref<Magnet | null>(null);
  const selectedMagnet = ref<Magnet | null>(null);

  // Variables de Tema (Colores dinámicos globales)
  const themeHue = ref(190);
  const themeSat = ref(80);
  const themeLight = ref(50);
  const themeAlpha = ref(1);
  const targetThemeBgColor = ref([15, 17, 21, 1]); // RGB array for interpolation
  const currentThemeBgColor = ref([15, 17, 21, 1]);

  const updateThemeColor = () => {
    const root = document.documentElement;
    const bodyStyles = getComputedStyle(document.body);
    const rootStyles = getComputedStyle(root);

    const brandPrimary = (
      rootStyles.getPropertyValue("--brand-primary") ||
      bodyStyles.getPropertyValue("--brand-primary")
    ).trim();

    const surfaceColor = (
      bodyStyles.getPropertyValue("--surface-1") ||
      rootStyles.getPropertyValue("--surface-1") ||
      "#0b0c10"
    ).trim();

    if (isCustomBg.value) {
      const bgRgb = extractRgb(customBgHex.value);
      console.log("Custom BG Hex from Picker:", customBgHex.value, "Extracted:", bgRgb);
      if (bgRgb) {
        targetThemeBgColor.value = [bgRgb[0], bgRgb[1], bgRgb[2], bgRgb[3] !== undefined ? bgRgb[3] : 1];
      } else {
        const hexClear = customBgHex.value.replace(/^#/, "");
        if (hexClear.length >= 6) {
          const r = parseInt(hexClear.substring(0, 2), 16);
          const g = parseInt(hexClear.substring(2, 4), 16);
          const b = parseInt(hexClear.substring(4, 6), 16);
          let a = 1;
          if (hexClear.length === 8) a = parseInt(hexClear.substring(6, 8), 16) / 255;
          targetThemeBgColor.value = [r, g, b, a];
        }
      }
    } else if (surfaceColor) {
      const bgRgb = extractRgb(surfaceColor);
      if (bgRgb) {
        targetThemeBgColor.value = [bgRgb[0], bgRgb[1], bgRgb[2], bgRgb[3] !== undefined ? bgRgb[3] : 1];
      } else {
        const hexClear = surfaceColor.replace(/^#/, "");
        if (hexClear.length >= 6) {
          const r = parseInt(hexClear.substring(0, 2), 16);
          const g = parseInt(hexClear.substring(2, 4), 16);
          const b = parseInt(hexClear.substring(4, 6), 16);
          let a = 1;
          if (hexClear.length === 8) a = parseInt(hexClear.substring(6, 8), 16) / 255;
          targetThemeBgColor.value = [r, g, b, a];
        }
      }
    }

    if (brandPrimary && !isManualColor.value) {
      const brandRgb = extractRgb(brandPrimary);
      if (brandRgb) {
        const r = brandRgb[0] / 255;
        const g = brandRgb[1] / 255;
        const b = brandRgb[2] / 255;

        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        let h = 0,
          s,
          l = (max + min) / 2;

        if (max === min) {
          h = s = 0; // achromatic
        } else {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) {
            case r:
              h = (g - b) / d + (g < b ? 6 : 0);
              break;
            case g:
              h = (b - r) / d + 2;
              break;
            case b:
              h = (r - g) / d + 4;
              break;
          }
          h /= 6;
        }

        themeHue.value = h * 360;
        themeSat.value = s * 100;
        themeLight.value = l * 100;
        themeAlpha.value = 1;
      } else {
        const [h, s, l, a] = hexToHsl(brandPrimary);
        themeHue.value = h;
        themeSat.value = s;
        themeLight.value = l;
        themeAlpha.value = a !== undefined ? a : 1;
      }
    } else if (isManualColor.value) {
      const [h, s, l, a] = hexToHsl(manualColorHex.value);
      themeHue.value = h;
      themeSat.value = s;
      themeLight.value = l;
      themeAlpha.value = a !== undefined ? a : 1;
    }
  };

  watch([manualColorHex, isManualColor], () => {
    if (isManualColor.value) {
      const [h, s, l, a] = hexToHsl(manualColorHex.value);
      themeHue.value = h;
      themeSat.value = s;
      themeLight.value = l;
      themeAlpha.value = a !== undefined ? a : 1;
    } else {
      updateThemeColor();
    }
  });

  watch([customBgHex, isCustomBg], () => {
    updateThemeColor();
  });

  const themeIntervalId = window.setInterval(() => {
    if (!isManualColor.value) updateThemeColor();
  }, 2000);

  onBeforeUnmount(() => {
    clearInterval(themeIntervalId);
  });

  return {
    drawingMode,
    isPaused,
    showImportModal,
    importText,
    sinuousConfig,
    topographicConfig,
    activeConfig,
    fillMode,
    lines,
    chaos,
    minThickness,
    maxThickness,
    thicknessGradient,
    variableThickness,
    centerThinning,
    rippleIntensity,
    rippleDispersion,
    chromaticIntensity,
    chromaticOrigin,
    magnets,
    isManualColor,
    manualColorHex,
    isCustomBg,
    customBgHex,
    customImage,
    customImageOpacity,
    ditherPattern,
    flashEnabled,
    flashIntensity,
    flashDuration,
    flashBlur,
    flashRadius,
    lightEnabled,
    lightRadius,
    lightIntensity,
    draggedMagnet,
    selectedMagnet,
    themeHue,
    themeSat,
    themeLight,
    themeAlpha,
    targetThemeBgColor,
    currentThemeBgColor,
    updateThemeColor,
    testDitheringConfig,
    testThreshold,
    testResolution,
    testPixelation,
    testNoiseScale,
    testSymmetry
  };
}
