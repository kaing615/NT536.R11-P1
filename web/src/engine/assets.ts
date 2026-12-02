/** Resolve files in public/ under the deployment base, including project Pages sites. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;
}
