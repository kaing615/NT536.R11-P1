/** Resolve files in public/ under the deployment base, including project Pages sites. */
export function assetUrl(path: string): string {
  const base = typeof import.meta.env !== "undefined" ? import.meta.env.BASE_URL : "/";
  return `${base}${path.replace(/^\/+/, "")}`;
}
