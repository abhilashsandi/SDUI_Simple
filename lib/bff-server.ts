import { notFound } from 'next/navigation';
import { screenPath } from './bff';
import type { Screen } from './catalog';

/** Called while Next.js renders a page on the server. */
export async function fetchScreen(path: string): Promise<Screen> {
  const bff = process.env.BFF_URL ?? 'http://localhost:4100';
  const response = await fetch(`${bff}/screens/${screenPath(path)}`, { cache: 'no-store' });
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error(`The BFF answered ${response.status}`);
  return response.json();
}
