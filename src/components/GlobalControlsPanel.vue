<template>
  <div v-show="!panelsCollapsed.global">
    <div class="button-group">
      <button @click="$emit('toggle-pause')" class="btn-mono text-btn">
        {{ state.isPaused.value ? "Reanudar" : "Pausar" }}
      </button>
      <button @click="$emit('toggle-presentation')" class="btn-mono text-btn">
        Presentación
      </button>
    </div>
    
    <div class="button-group button-group--mt-sm">
      <button @click="$emit('capture-canvas')" class="btn-mono text-btn data-btn btn-mono--span-full">
        📸 Capturar Lienzo
      </button>
    </div>

    <div class="control-item control-item--mt-md">
      <label>Máximo FPS: <span>{{ maxFps }}</span></label>
      <input
        type="range"
        min="10"
        max="144"
        step="1"
        :value="maxFps"
        @input="$emit('update:maxFps', parseInt(($event.target as HTMLInputElement).value))"
      />
    </div>

    <div class="control-item control-item--mt-md">
      <label>Modo de Dibujo:</label>
      <div class="radio-group">
        <label class="radio-group__item">
          <input type="radio" value="sinuous" v-model="state.drawingMode.value" />
          Sinuoso
        </label>
        <label class="radio-group__item">
          <input type="radio" value="topographic" v-model="state.drawingMode.value" />
          Topográfico
        </label>
        <label class="radio-group__item">
          <input type="radio" value="test-dithering" v-model="state.drawingMode.value" />
          Test Dithering
        </label>
      </div>
    </div>

    <!-- Dithering Settings Panel -->
    <details class="control-group" v-if="state.drawingMode.value === 'test-dithering'" open>
      <summary>Dithering Settings</summary>
      <div class="control-content">
        <div class="control-item" @mousedown.stop>
          <label>Threshold: <span>{{ state.testThreshold.value.toFixed(2) }}</span></label>
          <input type="range" min="0" max="1" step="0.01" v-model.number="state.testThreshold.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Resolución: <span>{{ state.testResolution.value }}px</span></label>
          <input type="range" min="100" max="800" step="10" v-model.number="state.testResolution.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Pixelado: <span>{{ state.testPixelation.value }}</span></label>
          <input type="range" min="1" max="20" step="1" v-model.number="state.testPixelation.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Escala de Ruido: <span>{{ state.testNoiseScale.value.toFixed(1) }}</span></label>
          <input type="range" min="0.1" max="10" step="0.1" v-model.number="state.testNoiseScale.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Simetría: <span>{{ state.testSymmetry.value ? 'ON' : 'OFF' }}</span></label>
          <div class="toggle-switch">
            <input type="checkbox" v-model="state.testSymmetry.value" id="test-symmetry-toggle" />
            <label for="test-symmetry-toggle" class="toggle-switch__slider"></label>
          </div>
        </div>
      </div>
    </details>

    <div
      class="button-group button-group--mt-lg"
      v-if="state.drawingMode.value === 'sinuous'"
    >
      <div class="switch-container">
        <span class="switch-container__label">Relleno</span>
        <label class="toggle-switch">
          <input type="checkbox" :checked="state.fillMode.value" @change="$emit('toggle-fill')" />
          <span class="toggle-switch__slider"></span>
        </label>
      </div>
      <button @click="$emit('add-magnet')" class="btn-mono text-btn add-btn">
        + Nuevo Vector
      </button>
    </div>
    <div class="button-group button-group--mt-lg" v-else>
      <button @click="$emit('add-magnet')" class="btn-mono text-btn add-btn w-100">
        + Nuevo Vector
      </button>
    </div>

    <hr class="separator" />

    <details class="control-group">
      <summary>Geometría y Color</summary>
      <div class="control-content">
        <div class="control-item" @mousedown.stop>
          <label>Resolución / Líneas: <span>{{ state.lines.value }}</span></label>
          <input type="range" min="10" max="150" v-model.number="state.lines.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Ruido / Caos: <span>{{ Number(state.chaos.value).toFixed(1) }}</span></label>
          <input
            type="range"
            min="0"
            max="10"
            step="0.1"
            v-model.number="state.chaos.value"
          />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Grosor Mín: <span>{{ Number(state.minThickness.value).toFixed(1) }}</span></label>
          <input
            type="range"
            min="0.1"
            max="5.0"
            step="0.1"
            v-model.number="state.minThickness.value"
          />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Grosor Máx: <span>{{ Number(state.maxThickness.value).toFixed(1) }}</span></label>
          <input
            type="range"
            min="1.0"
            max="10.0"
            step="0.1"
            v-model.number="state.maxThickness.value"
          />
        </div>
        <div
          class="control-item"
          v-if="state.drawingMode.value === 'sinuous'"
          @mousedown.stop
        >
          <div class="control-header">
             <label class="control-header__title">Grosor Dinámico</label>
             <input type="checkbox" v-model="state.variableThickness.value" />
          </div>
         
          <div v-show="state.variableThickness.value">
              <label class="control-label--sm">Adelgazamiento Central: <span>{{ Number(state.centerThinning.value).toFixed(2) }}</span></label>
              <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  v-model.number="state.centerThinning.value"
              />
               <label class="control-label--sm">Sensibilidad Nodos: <span>{{ Number(state.thicknessGradient.value).toFixed(1) }}</span></label>
              <input
                type="range"
                min="0"
                max="10.0"
                step="0.1"
                v-model.number="state.thicknessGradient.value"
              />
          </div>
           <div v-show="!state.variableThickness.value">
               <label class="control-label--sm">Gradiente cerca de nodos: <span>{{ Number(state.thicknessGradient.value).toFixed(1) }}</span></label>
              <input
                type="range"
                min="0"
                max="10.0"
                step="0.1"
                v-model.number="state.thicknessGradient.value"
              />
          </div>
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Color Hilos:</label>
          <div class="control-row">
            <input
              type="checkbox"
              v-model="state.isManualColor.value"
              title="Sobrescribir Tema"
            />
            <ColorPicker
              v-model:pureColor="state.manualColorHex.value"
              format="hex8"
              shape="square"
              :disableAlpha="false"
              :disabled="!state.isManualColor.value"
              class="color-picker-el"
            />
          </div>
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Color Fondo:</label>
          <div class="control-row">
            <input
              type="checkbox"
              v-model="state.isCustomBg.value"
              title="Sobrescribir Fondo"
            />
            <ColorPicker
              v-model:pureColor="state.customBgHex.value"
              format="hex8"
              shape="square"
              :disableAlpha="false"
              :disabled="!state.isCustomBg.value"
              class="color-picker-el"
            />
          </div>
        </div>
      </div>
    </details>

    <hr class="separator" />

    <details class="control-group">
      <summary>Efectos Virtuales</summary>
      <div class="control-content">
        <div class="control-item" @mousedown.stop>
          <label>Aberración Cromática: <span>{{ state.chromaticIntensity.value }}</span></label>
          <input type="range" min="0" max="50" v-model.number="state.chromaticIntensity.value" />
        </div>
        <div class="control-item" @mousedown.stop v-if="state.chromaticIntensity.value > 0">
          <label>Origen Aberración:</label>
          <select
            v-model="state.chromaticOrigin.value"
            class="custom-select"
          >
            <option value="center">Centro de Pantalla</option>
            <option value="mouse">Cursor Magnetizado</option>
          </select>
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Intensidad del Click: <span>{{ state.rippleIntensity.value }}</span></label>
          <input type="range" min="0" max="100" v-model.number="state.rippleIntensity.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Velocidad de Onda: <span>{{ Number(state.rippleDispersion.value).toFixed(1) }}</span></label>
          <input type="range" min="0.1" max="2.0" step="0.1" v-model.number="state.rippleDispersion.value" />
        </div>
      </div>
    </details>

    <hr class="separator" />

    <details class="control-group">
      <summary>Destello de Cristal</summary>
      <div class="control-content">
        <div class="control-item" @mousedown.stop>
          <label>Efecto Glasmorfismo:</label>
          <div class="control-row">
            <input type="checkbox" v-model="state.flashEnabled.value" /> Activar
          </div>
        </div>
        <div class="control-item" @mousedown.stop v-if="state.flashEnabled.value">
          <label>Opacidad Arcoiris: <span>{{ Number(state.flashIntensity.value).toFixed(2) }}</span></label>
          <input type="range" min="0.01" max="1.0" step="0.01" v-model.number="state.flashIntensity.value" />
        </div>
        <div class="control-item" @mousedown.stop v-if="state.flashEnabled.value">
          <label>Radio de Expansión: <span>{{ state.flashRadius.value }}px</span></label>
          <input type="range" min="50" max="1500" step="10" v-model.number="state.flashRadius.value" />
        </div>
        <div class="control-item" @mousedown.stop v-if="state.flashEnabled.value">
          <label>Fuerza Desenfoque: <span>{{ state.flashBlur.value }}px</span></label>
          <input type="range" min="2" max="30" v-model.number="state.flashBlur.value" />
        </div>
        <div class="control-item" @mousedown.stop v-if="state.flashEnabled.value">
          <label>Duración (ms): <span>{{ state.flashDuration.value }}</span></label>
          <input type="range" min="300" max="3000" step="100" v-model.number="state.flashDuration.value" />
        </div>
      </div>
    </details>

    <hr class="separator" />

    <details class="control-group">
      <summary>Imán del Mouse</summary>
      <div class="control-content">
        <div class="control-item" @mousedown.stop>
          <label>Fuerza: <span>{{ mouseState.mouseForce.value }}</span></label>
          <input type="range" min="-500" max="500" v-model.number="mouseState.mouseForce.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Radio: <span>{{ mouseState.mouseRadius.value }}</span></label>
          <input type="range" min="50" max="1000" v-model.number="mouseState.mouseRadius.value" />
        </div>
        <div class="control-item" @mousedown.stop>
          <label>Ángulo: <span>{{ mouseState.mouseAngle.value }}°</span></label>
          <input type="range" min="0" max="360" v-model.number="mouseState.mouseAngle.value" />
        </div>
      </div>
    </details>

    <!-- <hr class="separator" /> -->

    <!-- <details class="control-group">
      <summary>Fuente de Luz</summary>
      <div class="control-content">
        <div class="control-item" @mousedown.stop>
          <label>Luz Hiperespectral:</label>
          <div class="control-row">
            <input type="checkbox" v-model="state.lightEnabled.value" /> Activar
          </div>
        </div>
        <div class="control-item" @mousedown.stop v-if="state.lightEnabled.value">
          <label>Radio: <span>{{ state.lightRadius.value }}</span></label>
          <input type="range" min="100" max="1000" v-model.number="state.lightRadius.value" />
        </div>
        <div class="control-item" @mousedown.stop v-if="state.lightEnabled.value">
          <label>Intensidad: <span>{{ Number(state.lightIntensity.value).toFixed(2) }}</span></label>
          <input type="range" min="0.1" max="1.0" step="0.05" v-model.number="state.lightIntensity.value" />
        </div>
      </div>
    </details> -->

    <hr class="separator" />
    <div class="button-group">
      <button @click="$emit('export-config')" class="btn-mono text-btn data-btn">Exportar</button>
      <button @click="$emit('import-config')" class="btn-mono text-btn data-btn">Importar</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ColorPicker } from "vue3-colorpicker";
import "vue3-colorpicker/style.css";

const props = defineProps<{
  state: any;
  mouseState: any;
  panelsCollapsed: { global: boolean, editor: boolean };
  maxFps: number;
}>();

const emit = defineEmits([
  'toggle-pause',
  'toggle-presentation',
  'capture-canvas',
  'update:maxFps',
  'toggle-fill',
  'add-magnet',
  'export-config',
  'import-config'
]);


</script>

<style lang="scss">
.wrapper{
  .text-center{
    text-align: center;
    display: block;
  }
}
.button-group--mt-sm {
  margin-top: 5px;
}

.button-group--mt-lg {
  margin-top: 15px;
}

.btn-mono--span-full {
  grid-column: span 2;
}

.control-item--mt-md {
  margin-top: 10px;
}

.radio-group {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;

  &__item {
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 5px;
  }
}

.control-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;

  &__title {
    margin-bottom: 0;
  }
}

.control-label--sm {
  font-size: 11px;
  margin-top: 8px;
}

.control-row {
  display: flex;
  gap: 10px;
  align-items: center;
}

.color-picker-el {
  cursor: pointer;
  z-index: 1000;
}

.custom-select {
  width: 100%;
  padding: 4px;
  font-size: 12px;
  background: rgba(0, 0, 0, 0.5);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.1);
  outline: none;
}

.custom-file-input {
  width: 100%;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.7);
  margin-top: 5px;
}

.file-name-badge {
  font-size: 10px;
  background: rgba(0, 242, 255, 0.2);
  color: var(--brand-primary, #00f2ff);
  padding: 2px 6px;
  border-radius: 4px;
  border: 1px solid rgba(0, 242, 255, 0.3);
}

.color-danger {
  color: #ff4757 !important;
  border-color: rgba(255, 71, 87, 0.3) !important;
}

.switch-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--border-strong, #333);
  border-radius: 4px;
  background-color: transparent;
  box-sizing: border-box;
  width: 100%;

  &__label {
    font-family: monospace;
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: var(--text-primary, #fff);
  }
}

.toggle-switch {
  position: relative;
  display: inline-block;
  width: 34px;
  height: 18px;

  input {
    opacity: 0;
    width: 0;
    height: 0;

    &:checked + .toggle-switch__slider {
      background-color: var(--brand-primary, #00f2ff);
    }
    
    &:checked + .toggle-switch__slider:before {
      transform: translateX(16px);
      background-color: var(--surface-1, #000);
    }
  }

  &__slider {
    position: absolute;
    cursor: pointer;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(255, 255, 255, 0.2);
    transition: .3s;
    border-radius: 18px;

    &:before {
      position: absolute;
      content: "";
      height: 14px;
      width: 14px;
      left: 2px;
      bottom: 2px;
      background-color: #fff;
      transition: .3s;
      border-radius: 50%;
    }
  }
}
</style>
