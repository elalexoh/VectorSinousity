<template>
  <div class="vector-sinuosity" :class="{ 'is-transparent-bg': currentThemeBgColor[3] !== undefined && currentThemeBgColor[3] < 0.95 }" @mousedown.capture="onMouseDown">
    <!-- Renderizar paneles y FPS solo si NO estamos en modo presentación -->
    <template v-if="!presentationMode">
      <!-- FP S Monitor -->
      <div class="fps-monitor surface-grounded">
        <span class="font-3"
          >FPS: <span>{{ currentFps }}</span></span
        >
        <span v-if="memoryUsage" class="font-3 sm"
          >MEM: <span>{{ memoryUsage }} MB</span></span
        >
      </div>

      <!-- Controles Globales -->
      <div
        class="panel-control global-panel surface-grounded"
        :style="{ left: panels.global.x + 'px', top: panels.global.y + 'px' }"
        @mousedown="startDrag($event, 'global')"
      >
        <div class="panel-control__header">
          <h3 class="panel-control__title font-3">Control Global</h3>
          <button @click.stop="panelsCollapsed.global = !panelsCollapsed.global" @mousedown.stop class="btn-mono text-btn panel-control__toggle">
            {{ panelsCollapsed.global ? '+' : '-' }}
          </button>
        </div>
      <div v-show="!panelsCollapsed.global" class="panel-control__content">
        <GlobalControlsPanel
          :state="vectorState"
          :mouseState="mouseState"
          :panelsCollapsed="panelsCollapsed"
          :maxFps="maxFps"
          @update:maxFps="maxFps = $event"
          @toggle-pause="togglePause"
          @toggle-presentation="toggleLocalPresentationMode"
          @capture-canvas="captureCanvas"
          @add-magnet="addMagnet"
          @toggle-fill="toggleFillMode"
          @export-config="exportConfig"
          @import-config="showImportModal = true"
        />
      </div>
      </div>

      <!-- Modal de Importación -->
      <div
        v-show="showImportModal"
        class="panel-control modal-center surface-grounded"
        :style="{
          left: panels.import.x + 'px',
          top: panels.import.y + 'px',
          transform: 'none',
        }"
        @mousedown="startDrag($event, 'import')"
      >
        <div class="panel-control__header">
          <h3 class="panel-control__title font-3">Pegar Configuración</h3>
        </div>
        <div class="panel-control__content">
          <ImportModal
            v-model:importText="importText"
            @apply="applyImport"
            @cancel="showImportModal = false"
          />
        </div>
      </div>

      <!-- Editor de Vector -->
      <div
        v-show="selectedMagnet"
        class="panel-control magnet-edit surface-grounded"
        :style="{ left: panels.editor.x + 'px', top: panels.editor.y + 'px' }"
        @mousedown="startDrag($event, 'editor')"
      >
        <div class="panel-control__header">
          <h3 class="panel-control__title font-3">Propiedades del Vector</h3>
          <button @click.stop="panelsCollapsed.editor = !panelsCollapsed.editor" @mousedown.stop class="btn-mono text-btn panel-control__toggle">
            {{ panelsCollapsed.editor ? '+' : '-' }}
          </button>
        </div>
        <VectorEditorPanel
          :selectedMagnet="selectedMagnet"
          :panelsCollapsed="panelsCollapsed"
          @delete-magnet="deleteSelectedMagnet"
          @close-editor="selectedMagnet = null"
        />
      </div>
    </template>
    <!-- /v-if="!presentationMode" -->
    
    <div v-if="presentationMode" class="exit-presentation-btn" @click="toggleLocalPresentationMode">
      <button class="btn-mono text-btn">Salir de Presentación</button>
    </div>

    <canvas
      ref="canvasRef"
      v-show="drawingMode !== 'test-dithering'"
      class="vector-canvas"
      @mouseup="onMouseUp"
      @mouseleave="onMouseLeave"
    ></canvas>

    <div v-if="drawingMode === 'test-dithering'" class="test-dithering-view">
      <div class="test-dithering-block">
        <canvas
          ref="testCanvasRef"
          :width="testResolution"
          :height="testResolution"
          class="test-canvas"
        ></canvas>
      </div>
    </div>

    <div ref="flashContainer" class="flash-container"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, toRaw, computed, watch } from "vue";

// --- PROPIEDADES ---
const props = defineProps({
  isPresentationMode: {
    type: Boolean,
    default: false,
  },
});

// --- REFERENCIAS REACTIVAS ---
const canvasRef = ref<HTMLCanvasElement | null>(null);
const testCanvasRef = ref<HTMLCanvasElement | null>(null);
const ctx = ref<CanvasRenderingContext2D | null>(null);

import type { ModeConfig, PanelName } from "../types";
import { useVectorState } from "../composables/useVectorState";
import { useDraggablePanels } from "../composables/useDraggablePanels";
import { useMouseEvents } from "../composables/useMouseEvents";
import GlobalControlsPanel from "./GlobalControlsPanel.vue";
import VectorEditorPanel from "./VectorEditorPanel.vue";
import ImportModal from "./ImportModal.vue";

const vectorState = useVectorState();
const {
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
  testThreshold,
  testResolution,
  testPixelation,
  testNoiseScale,
  testSymmetry
} = vectorState;

const {
  panels,
  panelsCollapsed,
  startDrag: baseStartDrag,
  handlePanelDrag,
  stopDrag: baseStopDrag,
  checkPanelsBounds
} = useDraggablePanels(window.innerWidth, window.innerHeight);




// Variables de lienzo
let width = 0;
let height = 0;
let phase = 0;
let animationFrameId: number;

// Variables de FPS
const currentFps = ref(0);
const maxFps = ref(60);
const memoryUsage = ref<string | null>(null);
const flashContainer = ref<HTMLElement | null>(null);

const cachedBgImage = ref<HTMLImageElement | null>(null);
watch(() => vectorState.customImage.value, (newVal) => {
  if (newVal) {
    const img = new Image();
    img.onload = () => { cachedBgImage.value = img; };
    img.src = newVal;
  } else {
    cachedBgImage.value = null;
  }
}, { immediate: true });

const mouseState = useMouseEvents(
  canvasRef,
  flashContainer,
  magnets,
  selectedMagnet,
  draggedMagnet,
  flashEnabled
);
const {
  mouseForce,
  mouseRadius,
  mouseAngle,
  mouseX,
  mouseY,
  effectsState,
  onMouseDown,
  onMouseUp,
  onMouseLeave,
  handleGlobalMouseMoveMouseEvents,
  handleGlobalMouseUpMouseEvents,
  getLastMouseMoveTime
} = mouseState;
let lastFrameTime = performance.now();
let frameCount = 0;
let lastFpsUpdate = 0;



// Nuevas funcionalidades de presentación y captura
const localIsPresentationMode = ref(false);
const presentationMode = computed(() => props.isPresentationMode || localIsPresentationMode.value);

const toggleLocalPresentationMode = () => {
  localIsPresentationMode.value = !localIsPresentationMode.value;
};

const captureCanvas = () => {
    if (!canvasRef.value) return;

    // Temporalmente activar modo presentación para capturar sin UI extra (ej. nodos, paneles HTML no, solo lo dibujado)
    const originalPresentationMode = localIsPresentationMode.value;
    localIsPresentationMode.value = true;
    
    // Forzar redibujado síncrono para que se aplique la limpieza del UI en canvas antes de capturar
    if (ctx.value) {
       animate(performance.now()); // Fallback para actualizar frame sin nodos
    }

    setTimeout(() => {
        if (!canvasRef.value) return;
        const dataUrl = canvasRef.value.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `vectorsinuosity_capture_${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        // Restaurar
        localIsPresentationMode.value = originalPresentationMode;
    }, 50);
};

// --- INICIALIZACIÓN ---
// --- AYUDANTES DE COLOR ---


const setInitialConfig = () => {
  if (!canvasRef.value) return;
  width = canvasRef.value.width = window.innerWidth;
  height = canvasRef.value.height = window.innerHeight;

  magnets.value = [
    {
      id: "1",
      x: width * 0.299,
      y: height * 0.6736,
      force: 392,
      radius: Math.min(width, height) * 0.6954,
      angle: 311,
      color: "#ff0055"
    },
    {
      id: "2",
      x: width * 0.7033,
      y: height * 0.098,
      force: 305,
      radius: Math.min(width, height) * 0.4632,
      angle: 80,
      color: "#00eeff"
    },
  ];
};

const handleResize = () => {
  if (!canvasRef.value) return;

  const oldWidth = width || window.innerWidth;
  const oldHeight = height || window.innerHeight;

  width = canvasRef.value.width = window.innerWidth;
  height = canvasRef.value.height = window.innerHeight;

  const scaleX = width / oldWidth;
  const scaleY = height / oldHeight;
  const scaleMin = Math.min(width, height) / Math.min(oldWidth, oldHeight);

  if (oldWidth > 0 && oldHeight > 0) {
    magnets.value.forEach((m: any) => {
      m.x *= scaleX;
      m.y *= scaleY;
      m.radius *= scaleMin;
    });
  }

  // Reposicionar paneles responsivamente si se salen
  checkPanelsBounds(width);
};

// --- DRAG PANELS ---
const startDrag = (e: MouseEvent, panel: PanelName) => {
  baseStartDrag(e, panel);
  mouseX.value = -1000;
  mouseY.value = -1000;
  draggedMagnet.value = null;
};

const handleGlobalMouseMove = (e: MouseEvent) => {
  handlePanelDrag(e, window.innerWidth, window.innerHeight);
  handleGlobalMouseMoveMouseEvents(e);
};

const handleGlobalMouseUp = () => {
  baseStopDrag();
  handleGlobalMouseUpMouseEvents();
};

// --- MÉTODOS UI ---
const togglePause = () => {
  isPaused.value = !isPaused.value;
  if (!isPaused.value) animate(performance.now());
};

const toggleFillMode = () => {
  fillMode.value = !fillMode.value;
};

const addMagnet = () => {
  magnets.value.push({
    id: Date.now().toString(),
    x: width / 2,
    y: height / 2,
    force: 150,
    radius: 250,
    angle: 0,
    color: `hsl(${Math.floor(Math.random() * 360)}, 80%, 60%)`
  });
};

const deleteSelectedMagnet = () => {
  if (selectedMagnet.value) {
    magnets.value = magnets.value.filter(
      (m: any) => m.id !== selectedMagnet.value?.id,
    );
    selectedMagnet.value = null;
  }
};

const exportConfig = () => {
  const minDim = Math.min(width, height);

  // Función auxiliar para exportar solo las propiedades de un ModeConfig
  const extractModeConfig = (conf: ModeConfig) => ({
    lines: conf.lines,
    chaos: conf.chaos,
    fillMode: conf.fillMode,
    minThickness: conf.minThickness,
    maxThickness: conf.maxThickness,
    thicknessGradient: conf.thicknessGradient,
    variableThickness: conf.variableThickness,
    centerThinning: conf.centerThinning,
    isManualColor: conf.isManualColor,
    manualColorHex: conf.manualColorHex,
    isCustomBg: conf.isCustomBg,
    customBgHex: conf.customBgHex,
    rippleIntensity: conf.rippleIntensity,
    rippleDispersion: conf.rippleDispersion,
    chromaticIntensity: conf.chromaticIntensity,
    chromaticOrigin: conf.chromaticOrigin,
    flashEnabled: conf.flashEnabled,
    flashIntensity: conf.flashIntensity,
    flashDuration: conf.flashDuration,
    flashBlur: conf.flashBlur,
    flashRadius: conf.flashRadius,
    magnets: conf.magnets.map((m) => ({
      id: m.id,
      x: Number((m.x / width).toFixed(4)),
      y: Number((m.y / height).toFixed(4)),
      force: m.force,
      radius: Number((m.radius / minDim).toFixed(4)),
      angle: m.angle,
    })),
  });

  const config = {
    drawingMode: drawingMode.value,
    mouseForce: mouseForce.value,
    mouseRadius: mouseRadius.value,
    mouseAngle: mouseAngle.value,
    lightEnabled: lightEnabled.value,
    lightRadius: lightRadius.value,
    lightIntensity: lightIntensity.value,
    sinuous: extractModeConfig(sinuousConfig.value),
    topographic: extractModeConfig(topographicConfig.value),
  };

  const blob = new Blob([JSON.stringify(config, null, 2)], {
    type: "text/plain",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "config-sinuosidad-vectorial.txt";
  a.click();
};

const applyImport = () => {
  try {
    const data = JSON.parse(importText.value);
    const minDim = Math.min(width, height);

    // Variables Globales
    if (data.drawingMode) drawingMode.value = data.drawingMode;
    if (data.mouseForce !== undefined) mouseForce.value = data.mouseForce;
    if (data.mouseRadius !== undefined) mouseRadius.value = data.mouseRadius;
    if (data.mouseAngle !== undefined) mouseAngle.value = data.mouseAngle;
    if (data.lightEnabled !== undefined) lightEnabled.value = data.lightEnabled;
    if (data.lightRadius !== undefined) lightRadius.value = data.lightRadius;
    if (data.lightIntensity !== undefined)
      lightIntensity.value = data.lightIntensity;

    // Función auxiliar para inyectar datos importados en un ModeConfig destino
    const injectModeConfig = (dest: ModeConfig, source: any) => {
      if (!source) return;
      if (source.lines !== undefined) dest.lines = source.lines;
      if (source.chaos !== undefined) dest.chaos = source.chaos;
      if (source.fillMode !== undefined) dest.fillMode = source.fillMode;
      if (source.minThickness !== undefined)
        dest.minThickness = source.minThickness;
      if (source.maxThickness !== undefined)
        dest.maxThickness = source.maxThickness;
      if (source.thicknessGradient !== undefined)
        dest.thicknessGradient = source.thicknessGradient;
      if (source.variableThickness !== undefined)
        dest.variableThickness = source.variableThickness;
      if (source.centerThinning !== undefined)
        dest.centerThinning = source.centerThinning;
      if (source.isManualColor !== undefined)
        dest.isManualColor = source.isManualColor;
      if (source.manualColorHex !== undefined)
        dest.manualColorHex = source.manualColorHex;
      if (source.isCustomBg !== undefined) dest.isCustomBg = source.isCustomBg;
      if (source.customBgHex !== undefined)
        dest.customBgHex = source.customBgHex;
      if (source.rippleIntensity !== undefined)
        dest.rippleIntensity = source.rippleIntensity;
      if (source.rippleDispersion !== undefined)
        dest.rippleDispersion = source.rippleDispersion;
      if (source.chromaticIntensity !== undefined)
        dest.chromaticIntensity = source.chromaticIntensity;
      if (source.chromaticOrigin !== undefined)
        dest.chromaticOrigin = source.chromaticOrigin;
      if (source.flashEnabled !== undefined)
        dest.flashEnabled = source.flashEnabled;
      if (source.flashIntensity !== undefined)
        dest.flashIntensity = source.flashIntensity;
      if (source.flashDuration !== undefined)
        dest.flashDuration = source.flashDuration;
      if (source.flashBlur !== undefined) dest.flashBlur = source.flashBlur;
      if (source.flashRadius !== undefined)
        dest.flashRadius = source.flashRadius;

      if (source.magnets && Array.isArray(source.magnets)) {
        dest.magnets = source.magnets.map((m: any, idx: number) => ({
          ...m,
          id: m.id || `imported-${Date.now()}-${idx}`,
          x: m.x <= 1 ? m.x * width : m.x,
          y: m.y <= 1 ? m.y * height : m.y,
          radius: m.radius <= 1 ? m.radius * minDim : m.radius,
        }));
      }
    };

    // Detectar si el JSON es Dual-Mode (nuevo v2) o Single-Mode (antiguo v1)
    if (data.sinuous || data.topographic) {
      if (data.sinuous) injectModeConfig(sinuousConfig.value, data.sinuous);
      if (data.topographic)
        injectModeConfig(topographicConfig.value, data.topographic);
    } else {
      // Legacy v1 JSON: inyectamos las variables esparcidas directamente a la configuración ACTIVA
      injectModeConfig(activeConfig.value, data);
    }

    showImportModal.value = false;
    importText.value = "";
  } catch (e) {
    alert("Error: El formato JSON no es válido.");
  }
};


// --- LOOP DE RENDERIZADO ---
const animate = (timestamp: number) => {
  if (!ctx.value || !canvasRef.value) return;

  const elapsed = timestamp - lastFrameTime;
  const fpsInterval = 1000 / maxFps.value;

  if (elapsed < fpsInterval) {
    animationFrameId = requestAnimationFrame(animate);
    return;
  }

  // Ajustar lastFrameTime al múltiplo de fpx más cercano para no perder sincronía
  lastFrameTime = timestamp - (elapsed % fpsInterval);

  // Calculo de FPS
  frameCount++;
  if (timestamp - lastFpsUpdate > 1000) {
    currentFps.value = Math.round(
      (frameCount * 1000) / (timestamp - lastFpsUpdate),
    );
    lastFpsUpdate = timestamp;
    frameCount = 0;

    // Memoria en Chrome/Edge
    if (performance && (performance as any).memory) {
      memoryUsage.value = (
        (performance as any).memory.usedJSHeapSize / 1048576
      ).toFixed(1);
    }
  }

  const context = ctx.value;

  // Suavizado del cambio de tema (Interpolación lineal manual de RGB y Alpha)
  const currBg = currentThemeBgColor.value;
  const targetBg = targetThemeBgColor.value;
  
  // Snap to target if very close to prevent floating point endless easing
  const easeProp = (curr: number, target: number, speed: number) => {
    if (Math.abs(target - curr) < 0.005) return target;
    return curr + (target - curr) * speed;
  };

  currBg[0] = Math.round(easeProp(currBg[0] || 0, targetBg[0] || 0, 0.05));
  currBg[1] = Math.round(easeProp(currBg[1] || 0, targetBg[1] || 0, 0.05));
  currBg[2] = Math.round(easeProp(currBg[2] || 0, targetBg[2] || 0, 0.05));
  currBg[3] = easeProp(currBg[3] !== undefined ? currBg[3] : 1, targetBg[3] !== undefined ? targetBg[3] : 1, 0.05);

  const bgAlpha = currBg[3];
  const rBg = currBg[0];
  const gBg = currBg[1];
  const bBg = currBg[2];
  
  if (bgAlpha < 0.98) {
    if (bgAlpha <= 0.02) {
      // Background is fully transparent.
      // destination-out fading leaves anti-aliasing artifacts ("aberrations").
      // We clear the canvas entirely for crisp vector graphics suitable for PNG export.
      context.clearRect(0, 0, width, height);
    } else {
      // Semi-transparent bg. Fade trails by clearing, then draw faint color on top.
      context.globalCompositeOperation = "destination-out";
      context.fillStyle = `rgba(0, 0, 0, 0.06)`;
      context.fillRect(0, 0, width, height);
      context.globalCompositeOperation = "source-over";
      context.fillStyle = `rgba(${rBg}, ${gBg}, ${bBg}, ${bgAlpha * 0.06})`; // Tint the fade based on target alpha
      context.fillRect(0, 0, width, height);
    }
  } else {
    // Opaque background
    context.globalCompositeOperation = "source-over";
    context.fillStyle = `rgba(${rBg}, ${gBg}, ${bBg}, 1)`;
    context.fillRect(0, 0, width, height);
  }

  // --- MODO TEST DITHERING ---
  if (drawingMode.value === "test-dithering" && testCanvasRef.value) {
    const tCtx = testCanvasRef.value.getContext("2d");
    if (tCtx) {
      const res = testResolution.value;
      const pix = testPixelation.value;
      const scale = testNoiseScale.value;
      const threshold = testThreshold.value;
      const symmetry = testSymmetry.value;

      tCtx.clearRect(0, 0, res, res);

      // Usar imageSmoothingEnabled = true para que el blur de CSS funcione mejor con la interpolación de color
      tCtx.imageSmoothingEnabled = true;

      // Crear un buffer pequeño para el ruido base
      // Para el efecto gooey, no necesitamos pixelado extremo en el buffer, 
      // sino un ruido suave sobre el que actúen los filtros de CSS.
      const bufferRes = Math.max(1, Math.floor(res / pix));
      const bufferCanvas = document.createElement("canvas");
      bufferCanvas.width = bufferRes;
      bufferCanvas.height = bufferRes;
      const bCtx = bufferCanvas.getContext("2d");

      if (bCtx) {
        const imgData = bCtx.createImageData(bufferRes, bufferRes);
        const data = imgData.data;

        // Liquid Noise Implementation (Simplex-style 3D with Domain Warping)
        const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
        const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
        
        // Permutation table for more consistent noise
        const p = new Uint8Array(512);
        for(let i=0; i<256; i++) p[i] = p[i+256] = Math.floor(Math.random() * 256);

        const grad = (i: number, x: number, y: number, z: number) => {
          const h = i & 15;
          const u = h < 8 ? x : y;
          const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
          return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
        };

        const perlin3D = (x: number, y: number, z: number) => {
          const X = Math.floor(x) & 255;
          const Y = Math.floor(y) & 255;
          const Z = Math.floor(z) & 255;
          x -= Math.floor(x);
          y -= Math.floor(y);
          z -= Math.floor(z);
          const u = fade(x);
          const v = fade(y);
          const w = fade(z);

          const A = p[X]! + Y, AA = p[A]! + Z, AB = p[A + 1]! + Z;
          const B = p[X + 1]! + Y, BA = p[B]! + Z, BB = p[B + 1]! + Z;

          return lerp(
            lerp(
              lerp(grad(p[AA]!, x, y, z), grad(p[BA]!, x - 1, y, z), u),
              lerp(grad(p[AB]!, x, y - 1, z), grad(p[BB]!, x - 1, y - 1, z), u),
              v
            ),
            lerp(
              lerp(grad(p[AA + 1]!, x, y, z - 1), grad(p[BA + 1]!, x - 1, y, z - 1), u),
              lerp(grad(p[AB + 1]!, x, y - 1, z - 1), grad(p[BB + 1]!, x - 1, y - 1, z - 1), u),
              v
            ),
            w
          );
        };

        const fbm = (x: number, y: number, z: number, octaves = 3) => {
          let value = 0;
          let amplitude = 0.5;
          for (let i = 0; i < octaves; i++) {
            value += perlin3D(x, y, z) * amplitude;
            x *= 2;
            y *= 2;
            z *= 2;
            amplitude *= 0.5;
          }
          return value;
        };

        const time = timestamp * 0.0004;
        const f = scale / 15;
        
        for (let y = 0; y < bufferRes; y++) {
          for (let x = 0; x < bufferRes; x++) {
            const i = (y * bufferRes + x) * 4;
            
            let nx = x;
            if (symmetry) {
              nx = Math.abs(x - bufferRes / 2);
            }

            // Domain Warping: Displace coordinates by more noise
            // This creates the "swirling water" look
            const qx = fbm(nx * f + 0.0, y * f + 0.0, time);
            const qy = fbm(nx * f + 5.2, y * f + 1.3, time);
            
            const rx = fbm(nx * f + 4.0 * qx + 1.7, y * f + 4.0 * qy + 9.2, time * 0.5);
            const ry = fbm(nx * f + 4.0 * qx + 8.3, y * f + 4.0 * qy + 2.8, time * 0.5);

            const noise = fbm(nx * f + 4.0 * rx, y * f + 4.0 * ry, time);
            
            // Normalize result to 0-1 range for thresholding
            const finalVal = (noise + 0.5) * 255;
            const threshold8bit = threshold * 255;
            const val = finalVal > threshold8bit ? 255 : 0;
            
            data[i] = data[i+1] = data[i+2] = 255;
            data[i+3] = val;
          }
        }
        bCtx.putImageData(imgData, 0, 0);
        
        // Dibujar el buffer escalado al canvas de test
        tCtx.drawImage(bufferCanvas, 0, 0, res, res);
      }
    }
  }

  // Desempaquetar proxies de Vue aquí. Acceder a referencias profundas millones de veces
  // por segundo (en los ciclos x e i) destruye los FPS de la animación.
  const n = lines.value;
  const currentChaos = chaos.value;
  const isFillMode = fillMode.value;
  const rawMagnets = toRaw(magnets.value);

  // Limpiar ripples viejos para optimizar memoria (Duración: 2000ms = 2s)
  effectsState.activeRipples = effectsState.activeRipples.filter((r: any) => timestamp - r.startTime < 2000);

  // Limpiar Flashes viejos
  effectsState.activeFlashes = effectsState.activeFlashes.filter((f: any) => {
    if (!f || !f.el) return false;
    if (timestamp - f.startTime >= flashDuration.value) {
      if (f.el.parentNode) f.el.remove(); // Cleanup DOM object
      return false;
    }
    return true;
  });

  // --- EFECTO GLASMORMISMO (DOM Overlay) ---
  if (flashEnabled.value && effectsState.activeFlashes.length > 0) {
    for (const f of effectsState.activeFlashes) {
      if (!f || !f.el || !f.innerEl) continue;
      
      const t = timestamp - f.startTime;
      const progress = t / flashDuration.value;

      // Suavizado polinómico para la expansión desde el centro (empieza en 0)
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const currentRadius = easeOut * flashRadius.value;

      const blurPower = (1 - progress) * flashBlur.value;
      const alpha = Math.max(0, (1 - progress) ** 2) * flashIntensity.value;

      // Fijo a toda la pantalla para que el backdrop-filter no se desborde y tome el fondo blanco del body
      f.el.style.left = `0`;
      f.el.style.top = `0`;
      f.el.style.width = `100%`;
      f.el.style.height = `100%`;

      // Máscara radial enfocada en el punto de impacto
      const maskGradient = `radial-gradient(circle at ${f.x}px ${f.y}px, black ${currentRadius * 0.3}px, transparent ${currentRadius}px)`;
      f.el.style.maskImage = maskGradient;
      (f.el.style as any).webkitMaskImage = maskGradient;

      f.el.style.backdropFilter = `blur(${blurPower}px)`;
      (f.el.style as any).webkitBackdropFilter = `blur(${blurPower}px)`;

      // Screen gradient
      f.innerEl.style.background = `radial-gradient(circle at ${f.x}px ${f.y}px, rgba(255,255,255,0) 0%, hsla(0,100%,70%,${alpha * 0.3}) ${currentRadius * 0.2}px, hsla(60,100%,70%,${alpha * 0.2}) ${currentRadius * 0.4}px, hsla(120,100%,70%,${alpha * 0.15}) ${currentRadius * 0.6}px, hsla(240,100%,70%,${alpha * 0.1}) ${currentRadius * 0.8}px, rgba(0,0,0,0) ${currentRadius}px)`;
    }
  }

  // Pre-calcular datos críticos de los imanes por frame para evitar cálculos matemáticos repetitivos
  const optMagnets = rawMagnets.map((m: any) => {
    const rm = toRaw(m);
    const rad = (rm.angle * Math.PI) / 180;
    return {
      x: rm.x,
      y: rm.y,
      force: rm.force,
      angle: rm.angle,
      id: rm.id,
      color: rm.color,
      radiusSqDiv2_2: rm.radius ** 2 / 2.2,
      cosForce: Math.cos(rad) * rm.force,
      sinForce: Math.sin(rad) * rm.force,
      absForceDiv20: Math.abs(rm.force) / 20,
    };
  });

  // Ya no se restringe por fronteras bounds. El imán se comporta dinámicamente, decae si no se mueve el ratón en la ventana gracias a `lastMouseMoveTime` global.
  if (mouseForce.value !== 0) {
    // Relajar la variable del grosor si hace mucho que no se mueve el mouse
  const timeSinceLastMove = performance.now() - getLastMouseMoveTime();
    const fadeOutDelay = 1500; // 1.5s antes de empezar a apagarse
    const fadeOutDuration = 1000; // 1s para llegar a cero
    let activeForce = mouseForce.value;

    if (timeSinceLastMove > fadeOutDelay) {
      const fadeRatio =
        1 - Math.min(1, (timeSinceLastMove - fadeOutDelay) / fadeOutDuration);
      activeForce *= fadeRatio;
    }

    if (Math.abs(activeForce) > 0.1) {
      const rad = (mouseAngle.value * Math.PI) / 180;
      optMagnets.push({
        x: mouseX.value,
        y: mouseY.value,
        force: activeForce,
        angle: mouseAngle.value,
        id: "mouse-magnet",
        color: undefined,
        radiusSqDiv2_2: mouseRadius.value ** 2 / 2.2,
        cosForce: Math.cos(rad) * activeForce,
        sinForce: Math.sin(rad) * activeForce,
        absForceDiv20: Math.abs(activeForce) / 20,
      });
    }
  }

  const spacing = height / (n + 1);
  const margin = isFillMode ? Math.floor(n * 0.8) : 0;
  const start = -margin;
  const end = n + margin;

  if (drawingMode.value === "sinuous") {
    // --- MODO SINUOSO ORIGINAL ---
    for (let i = start; i <= end; i++) {
      const path = new Path2D();
      const baseY = i * spacing;

      const indPhase = phase + i * currentChaos * 0.12;
      const indFreq = 0.004 + i * 0.00004 * currentChaos;

      let maxProximity = 0;
      const points = [];

      for (let x = -50; x <= width + 50; x += 3) {
        let dx_off = 0;
        let dy_off = 0;
        let proximity = 0;

        for (const m of optMagnets) {
          const distSq = (x - m.x) ** 2 + (baseY - m.y) ** 2;
          const influence = Math.exp(-distSq / m.radiusSqDiv2_2);

          if (influence > 0.0001) {
            dx_off += m.cosForce * influence;
            dy_off += m.sinForce * influence;
            proximity += influence;
          }
        }

        // --- EFECTO RIPPLE ---
        let dy_vibration = 0;
        if (rippleIntensity.value > 0) {
          for (const r of effectsState.activeRipples) {
            const t = timestamp - r.startTime;

            const displacedX = flashEnabled.value ? x + dx_off : x;
            const displacedY = flashEnabled.value ? baseY + dy_off : baseY;
            const dist = Math.hypot(displacedX - r.x, displacedY - r.y);

            const waveSpeed = rippleDispersion.value;
            const waveFront = t * waveSpeed;
            const diff = Math.abs(dist - waveFront);
            const waveWidth = 100;

            if (diff < waveWidth) {
              const waveDecay = 1 - t / 2000;
              const widthDecay = 1 - diff / waveWidth;

              const freq = 0.06;
              const amp = rippleIntensity.value;
              const vibration =
                Math.sin(dist * freq - t * 0.015) * amp * waveDecay * widthDecay;

              dy_vibration += vibration;
              proximity += Math.abs(vibration) * 0.03 * waveDecay;
            }
          }
        }

        const y =
          baseY + Math.sin(x * indFreq + indPhase) * 15 + dy_off + dy_vibration;
        const finalX = x + dx_off;

        if (variableThickness.value) {
          points.push({ x: finalX, y, proximity });
        } else {
          if (x === -50) path.moveTo(finalX, y);
          else path.lineTo(finalX, y);
        }

        if (proximity > maxProximity) maxProximity = proximity;
      }

      if (variableThickness.value) {
        // Trazar el Polígono para Fill interactivo de grosor variable
        for (let j = 0; j < points.length; j++) {
          const pt = points[j];
          if (!pt) continue;
          const edgeRatio = Math.abs(pt.x - width / 2) / (width / 2);
          const thicknessWarp =
            centerThinning.value + (1 - centerThinning.value) * edgeRatio;

          const blendWeight = Math.min(
            1,
            pt.proximity * thicknessGradient.value,
          );
          const t =
            maxThickness.value -
            (maxThickness.value - minThickness.value) * blendWeight;
          const finalT = t * thicknessWarp;

          if (j === 0) path.moveTo(pt.x, pt.y - finalT / 2);
          else path.lineTo(pt.x, pt.y - finalT / 2);
        }
        for (let j = points.length - 1; j >= 0; j--) {
          const pt = points[j];
          if (!pt) continue;
          const edgeRatio = Math.abs(pt.x - width / 2) / (width / 2);
          const thicknessWarp =
            centerThinning.value + (1 - centerThinning.value) * edgeRatio;

          const blendWeight = Math.min(
            1,
            pt.proximity * thicknessGradient.value,
          );
          const t =
            maxThickness.value -
            (maxThickness.value - minThickness.value) * blendWeight;
          const finalT = t * thicknessWarp;

          path.lineTo(pt.x, pt.y + finalT / 2);
        }
        path.closePath();
      } else {
        // Modo clasico Uniforme
        const blendWeight = Math.min(1, maxProximity * thicknessGradient.value);
        const dynamicThickness =
          maxThickness.value -
          (maxThickness.value - minThickness.value) * blendWeight;
        context.lineWidth = Math.max(0.1, dynamicThickness);
      }

      const baseAlphaStroke = 0.6 * themeAlpha.value;
      const baseStyle = `hsla(${themeHue.value + i * 0.8}, ${themeSat.value}%, ${Math.min(70, themeLight.value + 10)}%, ${baseAlphaStroke})`;

      if (chromaticIntensity.value > 0) {
        const intensity = chromaticIntensity.value * 0.001;
        let originX = width / 2;
        let originY = height / 2;
        if (chromaticOrigin.value === "mouse" && mouseX.value >= 0) {
          originX = mouseX.value;
          originY = mouseY.value;
        }

        // Canal Rojo (Expandido)
        context.save();
        context.globalCompositeOperation = bgAlpha < 0.98 ? "lighter" : "screen";
        context.translate(originX, originY);
        context.scale(1 + intensity, 1 + intensity);
        context.translate(-originX, -originY);
        context.strokeStyle = `rgba(255, 0, 0, 0.4)`;
        context.fillStyle = `rgba(255, 0, 0, 0.4)`;
        if (variableThickness.value) context.fill(path);
        else context.stroke(path);
        context.restore();

        // Canal Cyan/Azul (Contraído)
        context.save();
        context.globalCompositeOperation = bgAlpha < 0.98 ? "lighter" : "screen";
        context.translate(originX, originY);
        context.scale(1 - intensity, 1 - intensity);
        context.translate(-originX, -originY);
        context.strokeStyle = `rgba(0, 255, 255, 0.4)`;
        context.fillStyle = `rgba(0, 255, 255, 0.4)`;
        if (variableThickness.value) context.fill(path);
        else context.stroke(path);
        context.restore();
      }

      // Trazo Original superpuesto
      context.strokeStyle = baseStyle;
      context.fillStyle = baseStyle;
      if (variableThickness.value) context.fill(path);
      else context.stroke(path);

      // Guardamos para posible efecto de glasmorfismo
      // drawnPaths.push({ path, baseStyle }); // This was commented out in the original, keeping it commented.
    }
  } else if (drawingMode.value === "topographic") {
    // --- MODO TOPOGRÁFICO (Marching Squares) ---
    // Para dibujar anillos topográficos concéntricos, generamos un campo escalar
    // basado en la sumatoria de las influencias gaussianas de los imanes.

    const cellSize = 12; // Resolución de la grilla (menor = más calidad, menor FPS)
    const cols = Math.ceil(width / cellSize) + 1;
    const rows = Math.ceil(height / cellSize) + 1;

    // Frecuencia de los anillos dictada por el valor del input 'Líneas'
    const ringFrequency = lines.value * 0.5;

    // El ruido o distorsión extraída del input 'Caos'
    const noiseFactor = chaos.value * 0.2;

    const field = new Float32Array(cols * rows);

    // 1. Evaluar campo en cada vértice
    for (let ry = 0; ry < rows; ry++) {
      const py = ry * cellSize;
      for (let cx = 0; cx < cols; cx++) {
        const px = cx * cellSize;
        let sumInfluence = 0;

        for (const m of optMagnets) {
          const distSq = (px - m.x) ** 2 + (py - m.y) ** 2;
          // Influencia gaussiana estandarizada del imán
          const influence = Math.exp(-distSq / (m.radiusSqDiv2_2 * 2));
          // Consideramos la fuerza como un multiplicador de la altura topográfica (abs para evitar agujeros negros y que sean montañas)
          sumInfluence += influence * Math.abs(m.force) * 0.01;
        }

        // Generar anillos pasando la suma gaussiana por una onda Sinusoidal dependiente del tiempo y el caos.
        // Restamos 0.5 para que las curvas de nivel sean las de nivel 0.
        field[cx + ry * cols] =
          Math.sin(
            sumInfluence * ringFrequency -
              phase * 5 +
              px * py * 0.000001 * noiseFactor,
          ) - 0.5;
      }
    }

    // 2. Marching Squares (Look-Up Table de bordes)
    const getState = (tl: number, tr: number, br: number, bl: number) => {
      let state = 0;
      if (tl > 0) state |= 8;
      if (tr > 0) state |= 4;
      if (br > 0) state |= 2;
      if (bl > 0) state |= 1;
      return state;
    };

    const path = new Path2D();
    for (let ry = 0; ry < rows - 1; ry++) {
      for (let cx = 0; cx < cols - 1; cx++) {
        const x = cx * cellSize;
        const y = ry * cellSize;

        const tl = field[cx + ry * cols] || 0;
        const tr = field[cx + 1 + ry * cols] || 0;
        const br = field[cx + 1 + (ry + 1) * cols] || 0;
        const bl = field[cx + (ry + 1) * cols] || 0;

        const state = getState(tl, tr, br, bl);

        // Aproximación linear para suavizar contornos
        const lerp = (v1: number, v2: number) => {
          if (Math.abs(v1 - v2) < 0.0001) return 0.5;
          return (0 - v1) / (v2 - v1);
        };

        const a = { x: x + cellSize * lerp(tl, tr), y: y };
        const b = { x: x + cellSize, y: y + cellSize * lerp(tr, br) };
        const c = { x: x + cellSize * lerp(bl, br), y: y + cellSize };
        const d = { x: x, y: y + cellSize * lerp(tl, bl) };

        // Casos de Marching Squares
        switch (state) {
          case 1:
          case 14:
            path.moveTo(c.x, c.y);
            path.lineTo(d.x, d.y);
            break;
          case 2:
          case 13:
            path.moveTo(b.x, b.y);
            path.lineTo(c.x, c.y);
            break;
          case 3:
          case 12:
            path.moveTo(b.x, b.y);
            path.lineTo(d.x, d.y);
            break;
          case 4:
          case 11:
            path.moveTo(a.x, a.y);
            path.lineTo(b.x, b.y);
            break;
          case 5:
            path.moveTo(a.x, a.y);
            path.lineTo(d.x, d.y);
            path.moveTo(b.x, b.y);
            path.lineTo(c.x, c.y);
            break;
          case 6:
          case 9:
            path.moveTo(a.x, a.y);
            path.lineTo(c.x, c.y);
            break;
          case 7:
          case 8:
            path.moveTo(a.x, a.y);
            path.lineTo(d.x, d.y);
            break;
          case 10:
            path.moveTo(a.x, a.y);
            path.lineTo(b.x, b.y);
            path.moveTo(c.x, c.y);
            path.lineTo(d.x, d.y);
            break;
        }
      }
    }

    // Estilización de las líneas Topográficas
    context.lineWidth = maxThickness.value * 0.5; // El modo topo no es dinámico por el momento, es uniforme.
    
    // Alpha inyectado globalmente
    const baseTopoAlpha = 0.8 * themeAlpha.value;
    const baseStrokeStyle = `hsla(${themeHue.value}, ${themeSat.value}%, ${themeLight.value}%, ${baseTopoAlpha})`;

    if (chromaticIntensity.value > 0) {
      const intensity = chromaticIntensity.value * 0.001;
      let originX = width / 2;
      let originY = height / 2;
      if (chromaticOrigin.value === "mouse" && mouseX.value >= 0) {
        originX = mouseX.value;
        originY = mouseY.value;
      }

      // Canal Rojo (Expandido)
      context.save();
      context.globalCompositeOperation = "screen";
      context.translate(originX, originY);
      context.scale(1 + intensity, 1 + intensity);
      context.translate(-originX, -originY);
      context.strokeStyle = `rgba(255, 0, 0, 0.4)`;
      context.stroke(path);
      context.restore();

      // Canal Cyan/Azul (Contraído)
      context.save();
      context.globalCompositeOperation = "screen";
      context.translate(originX, originY);
      context.scale(1 - intensity, 1 - intensity);
      context.translate(-originX, -originY);
      context.strokeStyle = `rgba(0, 255, 255, 0.4)`;
      context.stroke(path);
      context.restore();
    }

    context.strokeStyle = baseStrokeStyle;
    context.stroke(path);

    // topoPath = path; // This was commented out in the original, keeping it commented.
    // topoStyle = baseStrokeStyle; // This was commented out in the original, keeping it commented.
  }

  // Renderizar Vectores (nodos visuales) usando optMagnets solo si no estamos en presentación
  if (!presentationMode.value) {
    for (const m of optMagnets) {
      if(m.id === "mouse-magnet") continue;
      
      context.save();
      context.translate(m.x, m.y);

      context.beginPath();
      context.arc(
        0,
        0,
        selectedMagnet.value && selectedMagnet.value.id === m.id ? 10 : 7,
        0,
        Math.PI * 2,
      );
      
      const hueValue = Array.from(m.id as string).reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) % 360;
      const fillColor = m.color || `hsl(${hueValue}, 100%, 65%)`;
      context.fillStyle = fillColor;

      context.shadowBlur = 15;
      context.shadowColor = fillColor;
      context.fill();

      context.rotate((m.angle * Math.PI) / 180);
      context.beginPath();
      context.moveTo(0, 0);
      context.lineTo(25, 0);
      context.strokeStyle = "#fff";
      context.lineWidth = 2;
      context.stroke();

      context.beginPath();
      context.moveTo(25, 0);
      context.lineTo(18, -4);
      context.lineTo(18, 4);
      context.fillStyle = "#fff";
      context.fill();

      context.restore();
    }
  }

  // --- HIPERESPECTRAL LIGHT SOURCE ---
  if (lightEnabled.value && mouseX.value >= 0) {
    context.save();
    context.globalCompositeOperation = "color-dodge";

    const gradient = context.createRadialGradient(
      mouseX.value,
      mouseY.value,
      0,
      mouseX.value,
      mouseY.value,
      lightRadius.value,
    );

    const i = lightIntensity.value;
    const colorH = themeHue.value;
    const colorS = themeSat.value;

    // El núcleo de luz blanca que ilumina el área interior
    gradient.addColorStop(0, `rgba(255, 255, 255, ${i})`);
    gradient.addColorStop(0.5, `rgba(255, 255, 255, ${i * 0.8})`);
    // Borde hiperespectral líquido (cyan / rosa magenta según el tema cruzado)
    gradient.addColorStop(
      0.8,
      `hsla(${colorH + 60}, ${colorS}%, 50%, ${i * 0.6})`,
    );
    gradient.addColorStop(0.9, `hsla(${colorH - 60}, 100%, 50%, ${i * 0.3})`);
    // Fundido al negro (sin iluminación)
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);

    context.restore();
  }

  // --- RAINBOW FLASH Y BLUR LOCALIZADO (Glasmorfismo) ---
  // This part of the code was removed from the canvas rendering and moved to DOM manipulation.
  // The original code had a section here for canvas-based blur and rainbow, which is now handled by CSS.
  // Keeping this comment to reflect the change.

  if (!isPaused.value) {
    phase -= 0.02;
  }

  animationFrameId = requestAnimationFrame(animate);
};



onMounted(() => {
  if (canvasRef.value) {
    ctx.value = canvasRef.value.getContext("2d");
    updateThemeColor();
    setInitialConfig();

    // Ensure canvas dimensions are set on mount
    if (canvasRef.value) {
      canvasRef.value.width = width;
      canvasRef.value.height = height;
    }

    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleGlobalMouseMove);
    window.addEventListener("mouseup", handleGlobalMouseUp);

    animate(performance.now()); // Start the animation loop
  }
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", handleResize);
  window.removeEventListener("mousemove", handleGlobalMouseMove);
  window.removeEventListener("mouseup", handleGlobalMouseUp);
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId);
  }
});
</script>

<style lang="scss">
.vector-sinuosity {
  position: relative;
  width: 100%;
  height: 100vh;
  overflow: hidden;
  background: #020204;
  transition: background-color 0.3s ease;

  // Checkerboard for transparent backgrounds
  &.is-transparent-bg {
    background-color: #f0f0f0;
    background-image: 
      linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc),
      linear-gradient(45deg, #ccc 25%, transparent 25%, transparent 75%, #ccc 75%, #ccc);
    background-size: 20px 20px;
    background-position: 0 0, 10px 10px;
  }

  canvas {
    display: block;
    cursor: crosshair;
    touch-action: none;
    background: transparent;
    transition: filter 0.3s ease;
  }

  .flash-container {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    overflow: hidden;
    z-index: 5;
  }

  :deep(.glass-flash) {
    position: absolute;
    pointer-events: none;
    will-change: backdrop-filter, mask-image;
  }

  :deep(.glass-flash-inner) {
    width: 100%;
    height: 100%;
    mix-blend-mode: screen;
    will-change: background;
  }

  /* FPS Monitor */
  .fps-monitor {
    position: absolute;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    padding: 10px 20px;
    background: rgba(15, 15, 20, 0.6);
    backdrop-filter: blur(10px);
    border: 1px solid var(--border-soft);
    border-radius: 30px;
    z-index: 5;
    display: flex;
    gap: 15px;

    span {
      color: var(--text-tertiary);
      font-size: 0.8rem;

      span {
        color: var(--brand-primary);
        font-family: monospace;
        font-weight: bold;
      }
    }
  }

  /* Paneles de control adaptados al look and feel del proyecto */
  .panel-control {
    position: absolute;
    z-index: 10;
    width: 300px;
    box-sizing: border-box;

    /* Variables del proyecto para la interfaz surface-grounded */
    background-color: var(--surface-1, rgba(15, 15, 20, 0.85));
    border: 1px solid var(--border-soft, rgba(255, 255, 255, 0.1));
    backdrop-filter: blur(12px);
    border-radius: 8px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
    color: var(--text-primary, #ffffff);
    cursor: move;
    box-sizing: border-box;

    &__header {
      padding: 15px 20px 5px;
      cursor: move;
      border-bottom: 1px solid transparent;
      display: grid;
      grid-template-columns: 1fr auto;
      justify-content: space-between;
      align-items: center;

      .panel-control__title {
        font-size: 0.85rem;
        text-transform: uppercase;
        text-align: center;
        margin: 0;
        letter-spacing: 1px;
        color: var(--text-primary);
        pointer-events: none;
      }

      .panel-control__toggle {
        padding: 2px 8px;
        margin: 0;
        min-height: auto;
      }
    }

    &__content {
      max-height: calc(100vh - 80px); /* Responsive max height for overflow scrolling */
      overflow-y: auto;
      padding-bottom: 20px;
      
      /* Webkit Custom Scrollbar */
      &::-webkit-scrollbar {
        width: 6px;
      }
      &::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
        border-radius: 4px;
      }
      &::-webkit-scrollbar-thumb {
        background: var(--brand-primary, #00f2ff);
        border-radius: 4px;
      }
    }

    .button-group,
    .control-item,
    .pos-display,
    .separator,
    textarea {
      padding: 0 30px 0 20px;
      width: 100%;
      box-sizing: border-box;
    }

    .add-btn {
      margin: 0 auto;
      display: block;
      width: calc(100% - 40px);
      box-sizing: border-box;
    }

    textarea {
      margin-top: 15px;
    }

    .magnet-edit {
      border-color: rgba(255, 0, 255, 0.3);
    }

    .modal-center {
      display: block;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 380px;
      border-color: var(--brand-primary, #ffcc00);
    }

    .button-group {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      width: 100%;
      margin-bottom: 20px;
      margin-top: 10px;
      padding: 0 20px;
      box-sizing: border-box;
    }



    /* Botones adaptados de .btn-mono */
    .btn-mono {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 0.6rem 1rem;
      font-family: monospace;
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 1px;
      border-radius: 4px;
      cursor: pointer;
      transition: all 0.3s ease;
      box-sizing: border-box;
      width: 100%;

      border: 1px solid var(--border-strong, #333);
      color: var(--text-primary, #fff);
      background-color: transparent;

      &:hover {
        background-color: var(--brand-primary, #00f2ff);
        color: var(--surface-1, #000);
        border-color: var(--brand-primary, #00f2ff);
      }

      &.active {
        background-color: rgba(0, 242, 255, 0.15);
        border-color: var(--brand-primary, #00f2ff);
        color: var(--brand-primary, #00f2ff);
      }

      &.add-btn {
        width: 100%;
        margin-bottom: 10px;
      }

      &.delete {
        border-color: #ff4444;
        color: #ff4444;

        &:hover {
          background: #ff4444;
          color: #fff;
        }
      }

      &.secondary {
        border-color: #ff00ff;
        color: #ff00ff;

        &:hover {
          background: #ff00ff;
          color: #fff;
        }
      }

      &.data-btn {
        border-color: #ffcc00;
        color: #ffcc00;

        &:hover {
          background: #ffcc00;
          color: #000;
        }
      }
    }

    .control-item {
      margin-top: 15px;

      label {
        display: flex;
        justify-content: space-between;
        font-size: 0.75rem;
        color: var(--text-tertiary, #aaa);
        margin-bottom: 8px;
        font-family: sans-serif;

        span {
          color: var(--brand-primary, #00f2ff);
          font-family: monospace;
        }
      }

      // Estilización base para inputs type range
      input[type="range"] {
        width: 100%;
        appearance: none;
        background: rgba(255, 255, 255, 0.1);
        height: 4px;
        border-radius: 2px;
        outline: none;

        &::-webkit-slider-thumb {
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 50%;
          background: var(--brand-primary, #00f2ff);
          cursor: pointer;
        }
      }
    }

    textarea {
      width: 100%;
      height: 180px;
      background: rgba(0, 0, 0, 0.5);
      color: var(--brand-primary, #00ffcc);
      border: 1px solid var(--border-soft, #333);
      border-radius: 4px;
      font-family: monospace;
      font-size: 11px;
      padding: 10px;
      box-sizing: border-box;
      resize: none;
      margin-bottom: 15px;

      &:focus {
        outline: none;
        border-color: var(--brand-primary, #00f2ff);
      }
    }

    .separator {
      border: 0;
      border-top: 1px solid var(--border-soft, rgba(255, 255, 255, 0.1));
      margin: 20px 0;
    }

    .pos-display {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 20px;
      background: rgba(0, 0, 0, 0.3);
      padding: 12px;
      border-radius: 6px;
      border: 1px solid var(--border-soft, rgba(255, 255, 255, 0.1));

      .pos-box {
        font-size: 0.8rem;
        font-family: monospace;
        color: var(--brand-primary, #00ffcc);
        text-align: center;

        span {
          color: #fff;
        }
      }
    }

    /* Collapsible `<details>` controls */
    .control-group {
      margin-bottom: 15px;

      summary {
        margin-left: 20px;
        font-family: monospace;
        font-size: 0.75rem;
        color: var(--text-primary, #fff);
        padding: 6px 0;
        cursor: pointer;
        outline: none;
        list-style: none;
        /* remove default arrow */
        display: flex;
        align-items: center;
        user-select: none;
        transition: color 0.2s;

        &::-webkit-details-marker {
          display: none;
        }

        &:hover {
          color: var(--brand-primary, #00f2ff);
        }

        &::before {
          content: "►";
          font-size: 0.6rem;
          margin-right: 8px;
          transition: transform 0.2s;
        }
      }

      &[open] summary::before {
        transform: rotate(90deg);
      }

      .control-content {
        padding-left: 10px;
        padding-bottom: 5px;
        border-left: 1px dashed var(--border-soft, rgba(255, 255, 255, 0.1));
        margin-top: 5px;
      }
    }
  }

  .exit-presentation-btn {
    position: absolute;
    top: 20px;
    right: 20px;
    z-index: 1000;
    
    .btn-mono {
      background: rgba(15, 15, 20, 0.85);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255,255,255,0.2);
    }
  }

  /* Test Dithering Mode Layout */
  .test-dithering-view {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: none;
    z-index: 2;
  }

  .test-dithering-block {
    width: 300px;
    height: 300px;
    border: 1px dashed rgba(255, 255, 255, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    pointer-events: auto;
    position: relative;
    overflow: hidden;
  }

  .test-canvas {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: auto;
    filter: blur(8px) contrast(30); /* Efecto Gooey: junta blobs cercanos y endurece bordes */
  }
}
</style>
