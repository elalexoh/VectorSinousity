# Contexto del Proyecto: VectorSinuosity

## 1. Visión y Lógica de Negocio / Dominio
- **Propósito**: `vector-sinuosity` es una librería/componente de **Vue 3** orientada a la generación, edición e importación interactiva de líneas vectoriales sinuosas, acompañada de una **aplicación demo/playground web** desplegable en **Netlify**.
- **Modos de Distribución**:
  1. **Librería npm**: Expone el componente principal y tipos TypeScript desde `src/index.ts` hacia `dist/` (`vector-sinuosity.mjs`, `vector-sinuosity.umd.js`, `style.css`, `index.d.ts`).
  2. **Demo / Playground Web (Netlify)**: Construye la aplicación completa desde `index.html` (`src/main.ts` -> `src/App.vue`) hacia un directorio de salida web dedicado (`dist-web/`) sin romper el empaquetado de librería en `dist/`.

## 2. Stack Tecnológico y Dependencias
- **Lenguaje / Runtime**: TypeScript (`~5.9.3`), Node.js (LTS, v22 en Netlify).
- **Framework UI**: Vue 3 (`^3.5.25`, Composition API) + `vue3-colorpicker` (`^2.3.0`).
- **Estilos**: SCSS (`sass ^1.97.3`) y CSS (`src/style.css`), siguiendo las guías en `.agents/skills/vue3-best-practices` y `.agents/skills/scss-best-practices`.
- **Empaquetado / Build**: Vite (`^7.3.1`), `@vitejs/plugin-vue` (`^6.0.2`), `vite-plugin-dts` (`^4.5.4`), `vue-tsc` (`^3.1.5`).
- **Despliegue**: Netlify (`netlify.toml` con build de demo web y redirección SPA `/* -> /index.html`).

## 3. Arquitectura y Estructura de Carpetas
- `src/index.ts`: Punto de entrada de la librería pública.
- `src/main.ts` y `src/App.vue`: Punto de entrada y contenedor de la aplicación demo web (`index.html`).
- `src/components/`: Componentes UI de Vue 3 (lienzo vectorial, paneles de control, modales).
- `src/composables/`: Lógica reactiva reutilizable (estado vectorial, eventos de ratón, paneles arrastrables).
- `src/types/`: Definiciones de tipos TypeScript del dominio.
- `src/utils/`: Utilidades puras.
- `tests/`: Suite de pruebas unitarias y de componentes (Vitest + `@vue/test-utils`).
- `docs/`: Base de conocimiento del proyecto (`contexto_proyecto.md`).
- `specs/`: Especificaciones SDD (`specs/<NN-feature>/`).
- Raíz: Scripts cortos de ejecución (`dev.cmd`, `build.cmd`, `test.cmd`) y configuración (`vite.config.ts`, `netlify.toml`, `package.json`).

## 4. Matriz Canónica de Navegación Rápida (Grafo de Módulos O(1))
| Subsistema | Core / Lógica | Adaptador / Vista / Entrada | Tests |
| :--- | :--- | :--- | :--- |
| **Librería Pública** | `src/types/index.ts` | `src/index.ts` | `tests/` |
| **App Demo Web** | `src/App.vue` | `index.html`, `src/main.ts`, `src/style.css` | `tests/app-smoke.spec.ts` |
| **Estado Vectorial** | `src/composables/useVectorState.ts` | `src/components/VectorSinuosity.vue` | `tests/` |
| **Interacción Ratón** | `src/composables/useMouseEvents.ts` | `src/components/VectorSinuosity.vue` | `tests/` |
| **Paneles Arrastrables** | `src/composables/useDraggablePanels.ts` | `src/components/GlobalControlsPanel.vue`, `src/components/VectorEditorPanel.vue` | `tests/` |
| **Importación** | `src/types/index.ts` | `src/components/ImportModal.vue` | `tests/` |
| **Dithering / Pruebas UI** | — | `src/components/TestDitheringPanel.vue`, `src/components/HelloWorld.vue` | `tests/` |
| **Build & Deploy** | `vite.config.ts`, `netlify.toml`, `vitest.config.ts` | `package.json`, `build.cmd`, `dev.cmd`, `test.cmd` | `tests/netlify-config.spec.ts` |

## 5. Estrategia de Testing y Mocks
- **Framework de pruebas**: `Vitest` + `@vue/test-utils` + entorno `happy-dom` (o `jsdom`).
- **Convención de mocks / dobles de prueba**:
  - Stubs/mocks para librerías de terceros con dependencias visuales complejas (ej. `vue3-colorpicker`).
  - Mocks ligeros de APIs de navegador (`SVGElement`, `getBoundingClientRect`, `ResizeObserver`, `requestAnimationFrame`) cuando el entorno DOM no las implemente por completo.
  - Pruebas unitarias deterministas para configuración, utilidades y composables; pruebas de montaje superficial (`shallowMount` / `mount` con stubs) para componentes Vue.

## 6. Convenciones y Scripts Operativos
- **Scripts cortos en raíz (Clean CLI)**:
  - `.\dev.cmd`: Inicia el servidor de desarrollo local (`npm run dev`).
  - `.\build.cmd`: Ejecuta typecheck + build de librería + build web para Netlify.
  - `.\test.cmd`: Ejecuta la suite de pruebas con Vitest (`npm test`).
- **Estándares de código**: Seguir `vue3-best-practices` y `scss-best-practices` ubicadas en `.agents/skills/`.

## 7. Historial de Especificaciones (`specs/`)
- `01-netlify-setup`: Preparación de build web para Netlify (`netlify.toml`, modo dual en Vite, Vitest y scripts cortos `dev.cmd`, `build.cmd`, `test.cmd`). *(Completado)*
