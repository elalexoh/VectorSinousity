import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import viteConfig from '../vite.config';

const rootDir = resolve(__dirname, '..');

describe('Configuración de Netlify y Build Dual', () => {
  it('define netlify.toml con build:web, publish dist-web y redirect SPA', () => {
    const netlifyPath = resolve(rootDir, 'netlify.toml');
    expect(existsSync(netlifyPath)).toBe(true);

    const content = readFileSync(netlifyPath, 'utf-8');
    expect(content).toContain('command = "npm run build:web"');
    expect(content).toContain('publish = "dist-web"');
    expect(content).toContain('from = "/*"');
    expect(content).toContain('to = "/index.html"');
    expect(content).toContain('status = 200');
  });

  it('expone scripts build, build:web y test en package.json', () => {
    const pkg = JSON.parse(readFileSync(resolve(rootDir, 'package.json'), 'utf-8'));
    expect(pkg.scripts.build).toBe('vue-tsc && vite build');
    expect(pkg.scripts['build:web']).toBe('vue-tsc && vite build --mode web');
    expect(pkg.scripts.test).toBe('vitest run');
  });

  it('configura vite.config.ts en modo web hacia dist-web sin build.lib', () => {
    expect(typeof viteConfig).toBe('function');
    const resolved = (viteConfig as (env: { mode: string; command: string }) => any)({
      mode: 'web',
      command: 'build',
    });
    expect(resolved.build?.outDir).toBe('dist-web');
    expect(resolved.build?.lib).toBeUndefined();
  });

  it('mantiene vite.config.ts en modo librería por defecto hacia dist/', () => {
    const resolved = (viteConfig as (env: { mode: string; command: string }) => any)({
      mode: 'production',
      command: 'build',
    });
    expect(resolved.build?.lib?.fileName).toBe('vector-sinuosity');
  });

  it('incluye los scripts cortos dev.cmd, build.cmd y test.cmd en la raíz', () => {
    expect(existsSync(resolve(rootDir, 'dev.cmd'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'build.cmd'))).toBe(true);
    expect(existsSync(resolve(rootDir, 'test.cmd'))).toBe(true);
  });
});
