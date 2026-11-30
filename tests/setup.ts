import { config } from '@vue/test-utils';
import { vi } from 'vitest';

// Mock global ResizeObserver para happy-dom
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  };
}

// Mock básico de getBBox para elementos SVG en entorno de pruebas
if (typeof SVGElement !== 'undefined' && !('getBBox' in SVGElement.prototype)) {
  Object.defineProperty(SVGElement.prototype, 'getBBox', {
    writable: true,
    value: () => ({ x: 0, y: 0, width: 100, height: 100 }),
  });
}

// Stub global para vue3-colorpicker en pruebas de componentes
config.global.stubs = {
  ...config.global.stubs,
  ColorPicker: {
    name: 'ColorPicker',
    template: '<div class="mock-color-picker" />',
    props: ['pureColor', 'gradientColor', 'format', 'shape', 'theme'],
  },
};
