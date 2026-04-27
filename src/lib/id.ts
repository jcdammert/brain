export function createId(): string {
  // 12-char URL-safe id (a-z0-9), generated client- or server-side.
  // Strong enough for per-user thought volumes; not for global uniqueness.
  return Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8);
}
