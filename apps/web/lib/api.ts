/**
 * Where the backend lives.
 *
 * Empty means "same origin" — the Next.js route handlers in `app/api`, which
 * is the default and what production still uses today. Set
 * `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000` to talk to the Python
 * backend in `cadence-backend` instead.
 *
 * Temporary: this exists so the two backends can be swapped during the
 * migration. Once the Python backend is the only one, collapse this to a
 * single value and delete `app/api`.
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

/** True when requests leave this origin, so CORS is in play. */
export const usesRemoteApi = BASE_URL !== "";

export function apiUrl(path: string): string {
  return `${BASE_URL.replace(/\/$/, "")}${path}`;
}

/**
 * The same API, addressed from the server.
 *
 * A Server Component cannot fetch a relative URL, so when no explicit backend
 * is configured this falls back to this app's own origin.
 */
export function serverApiUrl(path: string): string {
  const base = BASE_URL || `http://localhost:${process.env.PORT ?? 3000}`;
  return `${base.replace(/\/$/, "")}${path}`;
}
