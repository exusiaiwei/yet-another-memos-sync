import { buildSync } from 'esbuild';
import { createRequire } from 'node:module';

// Bundle actual TypeScript modules and substitute just the Obsidian host APIs.
export function load(file, stubs = {}) {
  const { outputFiles } = buildSync({
    entryPoints: [file], bundle: true, platform: 'node', format: 'cjs',
    external: Object.keys(stubs), write: false,
  });
  const module = { exports: {} };
  const require = createRequire(import.meta.url);
  new Function('module', 'exports', 'require', outputFiles[0].text)(
    module, module.exports, id => stubs[id] ?? require(id),
  );
  return module.exports;
}
