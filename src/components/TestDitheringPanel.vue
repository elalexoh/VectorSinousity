<script setup lang="ts">
import { useVectorState } from "../composables/useVectorState";

defineProps({
  panelsCollapsed: {
    type: Object,
    required: true,
  },
});

const emit = defineEmits(["close-panel"]);

const state = useVectorState();
const {
  testThreshold,
  testResolution,
  testPixelation,
  testNoiseScale
} = state;

const closePanel = () => {
  emit("close-panel");
};
</script>

<template>
  <div v-show="!panelsCollapsed.editor" class="panel-control__content">
    <div class="control-group">
      <div class="control-header">
        <label class="font-3 sm">Threshold</label>
        <span class="font-3 sm value">{{ testThreshold.toFixed(2) }}</span>
      </div>
      <input
        type="range"
        v-model.number="testThreshold"
        min="0"
        max="1"
        step="0.01"
        class="slider"
      />
    </div>

    <div class="control-group">
      <div class="control-header">
        <label class="font-3 sm">Resolución</label>
        <span class="font-3 sm value">{{ testResolution }}px</span>
      </div>
      <input
        type="range"
        v-model.number="testResolution"
        min="100"
        max="800"
        step="10"
        class="slider"
      />
    </div>

    <div class="control-group">
      <div class="control-header">
        <label class="font-3 sm">Pixelado</label>
        <span class="font-3 sm value">{{ testPixelation }}</span>
      </div>
      <input
        type="range"
        v-model.number="testPixelation"
        min="1"
        max="20"
        step="1"
        class="slider"
      />
    </div>

    <div class="control-group">
      <div class="control-header">
        <label class="font-3 sm">Escala de Ruido</label>
        <span class="font-3 sm value">{{ testNoiseScale.toFixed(1) }}</span>
      </div>
      <input
        type="range"
        v-model.number="testNoiseScale"
        min="0.1"
        max="10"
        step="0.1"
        class="slider"
      />
    </div>

    <div class="panel-actions">
      <button @click="closePanel" class="btn-mono text-btn full-width mt-3">
        Cerrar Test
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.control-group {
  margin-bottom: 20px;
}

.control-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
}

.value {
  color: var(--brand-primary);
}

.slider {
  width: 100%;
}

.mt-3 {
  margin-top: 15px;
}

.full-width {
  width: 100%;
}
</style>
