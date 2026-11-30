# Plan Técnico: Preparación para Netlify, Testing y Scripts Operativos

- **Spec Asociada**: `specs/01-netlify-setup/spec.md`
- **Fecha**: 2026-11-30

## 1. Arquitectura y Diseño de Solución
- **Build Dual en Vite**: `vite.config.ts` exportará una función `defineConfig(({ mode }) => ...)` que evalúa `mode === 'web'`:
  - En `mode === 'web'`: usa `@vitejs/plugin-vue` y configura `build.outDir = 'dist-web'` sin `build.lib` ni `vite-plugin-dts`, compilando `index.html`.
  - En modo por defecto: mantiene `build.lib`, `rollupOptions` y `vite-plugin-dts` apuntando a `src/index.ts` hacia `dist/`.
- **Netlify**: `netlify.toml` en raíz con `[build]`, `[build.environment]` (`NODE_VERSION = "22"`) y `[[redirects]]` SPA.
- **Testing**: `vitest.config.ts` separado con `environment: 'happy-dom'` y `setupFiles: ['tests/setup.ts']` para aislar la configuración de pruebas del build de librería/web.
- **Clean CLI**: Scripts `.cmd` en raíz (`dev.cmd`, `build.cmd`, `test.cmd`).

## 2. Archivos a Crear / Modificar
| Archivo | Acción | Responsabilidad |
| :--- | :--- | :--- |
| `vite.config.ts` | Modificar | Soportar `--mode web` (`dist-web/`) manteniendo modo librería (`dist/`) |
| `package.json` | Modificar | Agregar scripts `build:web`, `test`, `test:watch` y devDependencies de Vitest |
| `netlify.toml` | Crear | Configuración de build, publish (`dist-web`) y redirect SPA |
| `.gitignore` | Modificar | Ignorar `dist-web` |
| `vitest.config.ts` | Crear | Configuración de Vitest con `@vitejs/plugin-vue` y `happy-dom` |
| `tests/setup.ts` | Crear | Mocks globales de DOM/SVG (`ResizeObserver`) y stub de `vue3-colorpicker` |
| `tests/netlify-config.spec.ts` | Crear | Validación automatizada de `netlify.toml`, `package.json` y `vite.config.ts` |
| `tests/app-smoke.spec.ts` | Crear | Prueba de humo del montaje de `App.vue` con mocks |
| `dev.cmd`, `build.cmd`, `test.cmd` | Crear | Comandos cortos de desarrollo, compilación y pruebas |
| `docs/contexto_proyecto.md` | Modificar | Actualizar Matriz Canónica e Historial de Especificaciones |

## 3. Contratos, Modelos e Interfaces
- `npm run build` -> Build de librería en `dist/`.
- `npm run build:web` -> Build web SPA para Netlify en `dist-web/`.
- `npm test` -> Ejecución única de Vitest (`vitest run`).

## 4. Estrategia de Pruebas y Mocks (Obligatorio)
- **Mocks / Fakes requeridos**:
  - Stub de `vue3-colorpicker` (`ColorPicker`) en `tests/setup.ts` o en el montaje del componente para evitar dependencias CSS/DOM externas.
  - Polyfill/mock de `ResizeObserver` y métodos geométricos básicos de SVG (`getBBox`) en `tests/setup.ts`.
- **Casos de prueba unitarios**:
  - Verificación de `netlify.toml` (comando, directorio `dist-web`, redirect `/* -> /index.html` 200).
  - Verificación de `vite.config.ts` en modo `production` (librería) vs `web` (SPA).
  - Prueba de humo de `App.vue` comprobando renderizado sin errores.
- **Verificación manual / integración**:
  - Ejecutar `.\build.cmd` y confirmar generación de `dist/` y `dist-web/index.html`.
  - Ejecutar `.\test.cmd` y confirmar 100% de pruebas en verde.

## 5. Riesgos y Consideraciones Técnicas
- `vue-tsc` debe validar todo `src/` sin errores antes de generar `dist-web/`.
- Al instalar paquetes npm, usar `npm install -D vitest @vue/test-utils happy-dom` y verificar compatibilidad con Vite 7.
