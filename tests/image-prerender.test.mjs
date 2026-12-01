import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

// Regression test for issue #4: SSR pages using astro:assets <Image> emit
// runtime /_image URLs that 522 on the Cloudflare adapter. Every page that
// uses astro:assets (directly or via an imported component) must be
// prerendered so images are compiled at build time.

const SRC = resolve('src');
const ALIASES = { '@layouts': 'src/layouts', '@components': 'src/components', '@assets': 'src/assets' };

function* walk(dir) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) yield* walk(p);
    else if (p.endsWith('.astro')) yield p;
  }
}

function frontmatter(file) {
  const t = readFileSync(file, 'utf8');
  const m = t.match(/^---\n([\s\S]*?)\n---/);
  return m ? m[1] : '';
}

function localImports(fm, fromFile) {
  const out = [];
  for (const m of fm.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
    let spec = m[1];
    if (spec in ALIASES) continue;
    for (const [alias, target] of Object.entries(ALIASES)) {
      if (spec.startsWith(alias + '/')) spec = target + spec.slice(alias.length);
    }
    if (!spec.startsWith('.') && !spec.startsWith('src/')) continue;
    const base = spec.startsWith('src/') ? resolve(spec) : resolve(dirname(fromFile), spec);
    for (const cand of [base + '.astro', join(base, 'index.astro')]) {
      if (existsSync(cand)) { out.push(cand); break; }
    }
  }
  return out;
}

function usesAstroAssets(file, depth = 0) {
  const fm = frontmatter(file);
  if (fm.includes('astro:assets')) return true;
  if (depth >= 2) return false;
  return localImports(fm, file).some((f) => usesAstroAssets(f, depth + 1));
}

test('pages using astro:assets <Image> are prerendered (issue #4)', () => {
  const offenders = [];
  for (const page of walk(join(SRC, 'pages'))) {
    if (!usesAstroAssets(page)) continue;
    const fm = frontmatter(page);
    if (!/export\s+const\s+prerender\s*=\s*true/.test(fm)) offenders.push(page);
  }
  assert.deepEqual(offenders, [], `SSR pages with runtime /_image risk: ${offenders.join(', ')}`);
});
