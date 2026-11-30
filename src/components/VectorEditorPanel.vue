<template>
  <div v-show="!panelsCollapsed.editor">
    <div v-if="selectedMagnet" class="pos-display">
      <div class="pos-box">
        X: <span>{{ Math.round(selectedMagnet.x) }}</span>
      </div>
      <div class="pos-box">
        Y: <span>{{ Math.round(selectedMagnet.y) }}</span>
      </div>
    </div>

    <div v-if="selectedMagnet" class="control-item" @mousedown.stop>
      <label>Ángulo: <span>{{ selectedMagnet.angle }}°</span></label>
      <input type="range" min="0" max="360" v-model.number="selectedMagnet.angle" />
    </div>

    <div v-if="selectedMagnet" class="control-item" @mousedown.stop>
      <label>Fuerza: <span>{{ selectedMagnet.force }}</span></label>
      <input type="range" min="-500" max="500" v-model.number="selectedMagnet.force" />
    </div>

    <div v-if="selectedMagnet" class="control-item" @mousedown.stop>
      <label>Radio: <span>{{ selectedMagnet.radius }}</span></label>
      <input type="range" min="50" max="1000" v-model.number="selectedMagnet.radius" />
    </div>

    <div v-if="selectedMagnet" class="control-item" @mousedown.stop>
      <label>Color: </label>
      <ColorPicker
        v-model:pureColor="selectedMagnet.color"
        format="hex8"
        shape="square"
        class="color-picker-el"
      />
    </div>

    <div class="button-group">
      <button @click="$emit('delete-magnet')" class="btn-mono text-btn delete">
        Borrar
      </button>
      <button @click="$emit('close-editor')" class="btn-mono text-btn">
        Cerrar
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Magnet } from '../types';
import { ColorPicker } from "vue3-colorpicker";
import "vue3-colorpicker/style.css";

const props = defineProps<{
  selectedMagnet: Magnet | null;
  panelsCollapsed: { global: boolean, editor: boolean };
}>();

const emit = defineEmits([
  'delete-magnet',
  'close-editor'
]);
</script>

<style lang="scss">
.color-picker-el {
  cursor: pointer;
  z-index: 1000;
}
</style>
