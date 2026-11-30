# Tareas: Preparación para Netlify, Testing y Scripts Operativos

- **Spec**: `specs/01-netlify-setup/spec.md`
- **Plan**: `specs/01-netlify-setup/plan.md`

## Leyenda de Estado
- `[ ]` Pendiente
- `[/]` En progreso
- `[x]` Completada

## Fase 1: Preparación, Contratos y Mocks
- [x] **T01**: Instalar dependencias de testing (`vitest`, `@vue/test-utils`, `happy-dom`) y configurar `vitest.config.ts` + `tests/setup.ts` con mocks de DOM/SVG y `vue3-colorpicker`.

## Fase 2: Implementación Core
- [x] **T02**: Actualizar `vite.config.ts` para soportar build dual (`lib` por defecto en `dist/`, `web` con `--mode web` en `dist-web/`) y actualizar `.gitignore`.
- [x] **T03**: Crear `netlify.toml` con build `npm run build:web`, publish `dist-web`, `NODE_VERSION = "22"` y redirección SPA `/* -> /index.html`.
- [x] **T04**: Actualizar `package.json` con scripts `build:web`, `test`, `test:watch` y crear scripts cortos en raíz (`dev.cmd`, `build.cmd`, `test.cmd`).

## Fase 3: Pruebas Unitarias y Verificación
- [x] **T05**: Crear `tests/netlify-config.spec.ts` y `tests/app-smoke.spec.ts` cubriendo RN-01, RN-02, RN-03 y RN-04.
- [x] **T06**: Ejecutar `.\test.cmd` y `.\build.cmd`, y actualizar `docs/contexto_proyecto.md` y `specs/01-netlify-setup/spec.md`.
