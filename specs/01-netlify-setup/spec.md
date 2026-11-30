# Especificación: Preparación para Netlify, Testing y Scripts Operativos

- **ID**: `01-netlify-setup`
- **Estado**: Completado
- **Fecha**: 2026-11-30

## 1. Objetivo y Resumen
Configurar el proyecto `vector-sinuosity` para desplegar la aplicación demo/playground web en **Netlify** desde `index.html`, manteniendo intacto el empaquetado de librería npm en `dist/`. Además, establecer la base de pruebas automatizadas con **Vitest + `@vue/test-utils`** y los scripts cortos en raíz (`dev.cmd`, `build.cmd`, `test.cmd`).

## 2. Reglas de Negocio / Mecánicas
- **RN-01 (Build Dual en Vite)**: `vite.config.ts` debe soportar modo librería por defecto (`dist/`) y modo aplicación web (`--mode web`, salida en `dist-web/`) sin romper las exportaciones npm de `package.json`.
- **RN-02 (Configuración Netlify)**: `netlify.toml` debe ejecutar `npm run build:web`, publicar `dist-web` y configurar redirección SPA (`/* -> /index.html`, status `200`).
- **RN-03 (Suite de Pruebas y Mocks)**: El proyecto debe contar con configuración de Vitest (`happy-dom`), mocks/stubs globales para `vue3-colorpicker` y APIs de DOM/SVG, y pruebas automatizadas que validen la configuración de Netlify y el montaje de la app demo.
- **RN-04 (Clean CLI)**: La raíz debe incluir `dev.cmd`, `build.cmd` y `test.cmd` para ejecutar desarrollo, compilación completa y pruebas en un solo comando corto.

## 3. Escenarios y Criterios de Aceptación (Gherkin / BDD)
### Escenario 1: Compilación web para Netlify
- **Dado** que `vite.config.ts` y `package.json` están configurados con el modo `web`
- **Cuando** se ejecuta `npm run build:web`
- **Entonces** se genera `dist-web/index.html` con los assets de la demo y sin errores de TypeScript (`vue-tsc`).

### Escenario 2: Preservación del build de librería
- **Dado** que `package.json` mantiene `build` apuntando al modo por defecto
- **Cuando** se ejecuta `npm run build`
- **Entonces** se generan los artefactos de librería en `dist/` (`vector-sinuosity.mjs`, `vector-sinuosity.umd.js`, `index.d.ts`, `style.css`).

### Escenario 3: Configuración válida de Netlify
- **Dado** el archivo `netlify.toml` en la raíz
- **Cuando** se inspecciona su contenido
- **Entonces** define `command = "npm run build:web"`, `publish = "dist-web"` y la regla `[[redirects]]` de `/*` a `/index.html` con estado `200`.

### Escenario 4: Ejecución de pruebas automatizadas
- **Dado** que Vitest y los mocks están configurados
- **Cuando** se ejecuta `.\test.cmd` (o `npm test`)
- **Entonces** todas las pruebas unitarias y de humo pasan sin errores.

## 4. Casos Borde y Manejo de Errores
- Si `dist-web` se genera localmente, debe estar ignorado en `.gitignore` para no contaminar el repositorio.
- En el entorno de pruebas (`happy-dom`), APIs faltantes como `ResizeObserver` o componentes externos como `vue3-colorpicker` deben estar mockeados para evitar fallos falsos.

## 5. Fuera de Alcance (Out of Scope)
- Netlify Functions (serverless) o autenticación.
- Refactorización de la lógica interna de `VectorSinuosity.vue` más allá de lo necesario para su compilación y prueba de humo.
