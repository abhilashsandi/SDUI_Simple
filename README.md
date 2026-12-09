# Server-driven UI, the simple version

The server sends each screen as JSON and the website draws it. Three parts:

- **Next.js** renders the pages on the server.
- **[json-render](https://github.com/vercel-labs/json-render)** (Vercel) turns the JSON into React components.
- **Hono** is the BFF: the small API server that builds the JSON.

## Documents

- [Technical overview](docs/technical.md): stack, architecture, routes, the JSON format and limits.
- [Learn the code](docs/learn.md): a guided walk through server-driven UI, json-render, Hono and
  Next.js, with small changes to try.
- [Diagrams](docs/diagrams/README.md): Mermaid files, which also open in Lucidchart.

## Run it

With Docker:

```
docker compose up -d --build
```

Or with Node.js 22.18 or newer:

```
npm install
npm run dev
```

Both use the same ports, so run one at a time. Open http://localhost:3100. The BFF is on
http://localhost:4100, for example http://localhost:4100/screens/home.

`npm test` checks the types and the BFF.

## How it works

1. **Opening a page:** Next.js asks the BFF for `GET /screens/offers` and renders the JSON on the server.
2. **Pressing a button:** the browser calls the BFF, for example `POST /api/actions/offers.more`. The
   answer can hold a new screen and a message. Next.js passes `/api/...` on to the BFF.

The line at the bottom of each page shows which of the two happened last.

| File | What it does |
| --- | --- |
| `lib/catalog.ts` | Lists the components and actions that the JSON may use |
| `components/registry.tsx` | The React component for each type |
| `components/screen-view.tsx` | Draws a screen and runs its actions |
| `bff/screens.ts` | Builds the JSON of each screen |
| `bff/app.ts` | The BFF's routes |
| `app/[[...path]]/page.tsx` | Every page: asks the BFF and shows the answer |
| `components/playground.tsx` | The JSON playground at `/playground` |

**Add a page:** write its screen in `bff/screens.ts` and a route in `bff/app.ts`. The website needs no change.

**Add a component:** describe it in `lib/catalog.ts` and draw it in `components/registry.tsx`.

The data is made up and kept in memory, so restarting the BFF resets it. There is no login: everyone
is the same member.
