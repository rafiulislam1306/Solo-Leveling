/**
 * Normalizes a Vite base path (e.g. from GitHub Actions `configure-pages`
 * `base_path` output or local env vars) so both root deployments (`/`) and
 * GitHub Pages project subpath deployments (`/<repo>/`) resolve assets,
 * service workers, and PWA manifest URLs cleanly.
 */
export function resolveBasePath(envBase?: string): string {
  const trimmed = envBase?.trim();
  if (!trimmed || trimmed === '/') {
    return '/';
  }
  if (trimmed === '.' || trimmed === './') {
    return './';
  }
  const withoutOuterSlashes = trimmed.replace(/^\/+|\/+$/g, '');
  if (!withoutOuterSlashes) {
    return '/';
  }
  return `/${withoutOuterSlashes}/`;
}
