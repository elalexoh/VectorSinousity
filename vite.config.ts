import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
  const isWebBuild = mode === 'web';

  if (isWebBuild) {
    return {
      plugins: [vue()],
      build: {
        outDir: 'dist-web',
        emptyOutDir: true,
      },
    };
  }

  return {
    plugins: [
      vue(),
      dts({
        insertTypesEntry: true,
      }),
    ],
    build: {
      lib: {
        entry: resolve(__dirname, 'src/index.ts'),
        name: 'VectorSinuosity',
        fileName: 'vector-sinuosity',
      },
      rollupOptions: {
        external: ['vue'],
        output: {
          globals: {
            vue: 'Vue',
          },
        },
      },
    },
  };
});
