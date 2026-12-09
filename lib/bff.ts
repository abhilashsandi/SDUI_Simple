import type { ActionReply, Screen } from './catalog';

// Called by the browser. Next.js passes /api/... on to the BFF (see next.config.ts).

export interface BffCall<T> {
  data?: T;
  /** For showing on the page, such as "POST /api/actions/offers.more, status 200". */
  log: string;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<BffCall<T>> {
  try {
    const response = await fetch(path, {
      method,
      ...(body !== undefined && {
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    const log = `${method} ${path}, status ${response.status}`;
    const isJson = response.headers.get('content-type')?.includes('application/json');
    return { log, data: isJson ? await response.json() : undefined };
  } catch {
    return { log: `${method} ${path}, no answer` };
  }
}

export const callAction = (name: string, body: unknown = {}) =>
  call<ActionReply>('POST', `/api/actions/${name}`, body);

export async function loadScreen(path: string): Promise<BffCall<Screen>> {
  const result = await call<Screen>('GET', `/api/screens/${screenPath(path)}`);
  return result.data && 'root' in result.data ? result : { log: result.log };
}

/** The page "/" shows the screen "home"; every other page has the name of its screen. */
export const screenPath = (path: string) => path.replace(/^\//, '') || 'home';
