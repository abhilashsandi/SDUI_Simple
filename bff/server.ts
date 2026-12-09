import { serve } from '@hono/node-server';
import { app } from './app.ts';

const port = Number(process.env.BFF_PORT ?? 4100);
const hostname = process.env.BFF_HOST ?? 'localhost';
serve({ fetch: app.fetch, port, hostname }, () => console.log(`BFF on http://localhost:${port}`));

// Without this, Docker waits 10 seconds before it stops the container.
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => process.exit(0));
