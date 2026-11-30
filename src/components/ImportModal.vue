<template>
  <div>
    <textarea
      :value="importText"
      @input="$emit('update:importText', ($event.target as HTMLTextAreaElement).value)"
      placeholder="Pega aquí el código JSON..."
      @mousedown.stop
    ></textarea>
    <div class="button-group">
      <button @click="$emit('apply')" class="btn-mono text-btn data-btn">
        Aplicar
      </button>
      <button
        @click="$emit('cancel')"
        class="btn-mono text-btn secondary"
      >
        Cancelar
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  importText: string;
}>();

const emit = defineEmits(['update:importText', 'apply', 'cancel']);
</script>
