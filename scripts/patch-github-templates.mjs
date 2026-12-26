/**
 * Temporary host-side patches for GitHub template packages until upstream
 * publishes the fix. Safe to re-run; no-ops when already patched.
 *
 * Template static files should be imported inside the package (bundled by Next) —
 * do not copy into host `public/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const hostRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(hostRoot, 'package.json'));

function packageDir(name) {
  const roots = require.resolve.paths(name) || [];
  for (const root of roots) {
    const abs = path.join(root, ...name.split('/'));
    if (fs.existsSync(path.join(abs, 'package.json'))) return abs;
  }
  try {
    return path.dirname(require.resolve(name));
  } catch {
    return null;
  }
}

function patchWeddingModern() {
  const dir = packageDir('@eventlab/template-wedding-modern');
  if (!dir) return;
  const file = path.join(dir, 'src', 'Envelope.tsx');
  if (!fs.existsSync(file)) return;
  const before = fs.readFileSync(file, 'utf8');
  let after = before.replace(
    /confettiRef\.current = mod\.default;/,
    'confettiRef.current = mod.default as ConfettiFn;',
  );
  if (!after.includes('audio.pause()')) {
    after = after.replace(
      `  }, [effects.confetti]);

  const startMusic = useCallback(() => {`,
      `  }, [effects.confetti]);

  useEffect(() => {
    return () => {
      const audio = audioRef.current;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    };
  }, []);

  const startMusic = useCallback(() => {`,
    );
  }
  if (after !== before) {
    fs.writeFileSync(file, after, 'utf8');
    console.log('[patch-github-templates] patched @eventlab/template-wedding-modern Envelope.tsx');
  }
}

/** Strip broken `file:../effects` left over from monorepo publishes. */
function patchEffectsPeer(packageName) {
  const dir = packageDir(packageName);
  if (!dir) return;
  const pkgPath = path.join(dir, 'package.json');
  if (!fs.existsSync(pkgPath)) return;
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  const deps = pkg.dependencies || {};
  if (!deps['@eventlab/effects']?.startsWith?.('file:')) return;
  delete deps['@eventlab/effects'];
  pkg.dependencies = deps;
  pkg.peerDependencies = {
    ...(pkg.peerDependencies || {}),
    '@eventlab/effects': '*',
  };
  fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
  console.log(`[patch-github-templates] ${packageName}: effects → peerDependency`);
}

/** Auto-patch every `@eventlab/template-*` that still ships `file:../effects`. */
function patchAllTemplateEffectsPeers() {
  const hostPkg = JSON.parse(
    fs.readFileSync(path.join(hostRoot, 'package.json'), 'utf8'),
  );
  const deps = { ...hostPkg.dependencies, ...hostPkg.devDependencies };
  for (const name of Object.keys(deps)) {
    if (name.startsWith('@eventlab/template-')) patchEffectsPeer(name);
  }
}

patchWeddingModern();
patchAllTemplateEffectsPeers();
