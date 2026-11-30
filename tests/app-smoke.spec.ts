import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import App from '../src/App.vue';

describe('App Demo Web (Smoke)', () => {
  it('monta el contenedor principal de la aplicación demo sin errores', () => {
    const wrapper = mount(App, {
      global: {
        stubs: {
          VectorSinuosity: {
            template: '<div data-testid="vector-sinuosity-stub" />',
          },
        },
      },
    });

    expect(wrapper.find('.app-container').exists()).toBe(true);
    expect(wrapper.find('[data-testid="vector-sinuosity-stub"]').exists()).toBe(true);
  });
});
