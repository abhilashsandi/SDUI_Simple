# Technical overview

A proof of concept of server-driven UI: the server decides what each screen shows by sending JSON,
and the website draws whatever it gets.

## Stack

| Part | Technology | Version |
| --- | --- | --- |
| Website | Next.js (App Router) with React | 16.5, React 19.3 |
| JSON to components | Vercel json-render (`@json-render/core`, `@json-render/react`) | 0.23.2 |
| BFF (backend for frontend) | Hono on Node.js (`@hono/node-server`) | Hono 4.13 |
| Checking data | Zod | 4.6 |
| Playground editor | CodeMirror 6 | 6.0 |
| Styles | Tailwind CSS | 4.3 |
| Language | TypeScript, run by Node.js directly for the BFF | 5.9 |
| Running it | Docker Compose, or `npm run dev` | |

Versions are pinned in `package.json`. json-render is still at 0.x, so updates may change its API.

## Architecture

![Architecture](diagrams/architecture.png)

Two processes, from one code base:

- **web** (port 3100): the Next.js server. It renders pages and passes browser calls to `/api/...`
  on to the BFF, so the browser never talks to port 4100 and no CORS is needed.
- **bff** (port 4100): a Hono server with the routes below. Its data is made up and kept in memory.

In Docker both run from the same image (`Dockerfile`), with different commands in
`docker-compose.yml`. The BFF's address for the rewrite (`BFF_URL`) is fixed when the image is built.

### BFF routes

| Route | Called by | Answer |
| --- | --- | --- |
| `GET /screens/home` | Next.js server | Screen JSON |
| `GET /screens/offers` | Next.js server | Screen JSON, first 2 offers |
| `GET /screens/offers/:id` | Next.js server | Screen JSON, or 404 |
| `GET /screens/profile` | Next.js server | Screen JSON with `state` |
| `POST /actions/offers.more` | Browser | `{ screen }` with all offers |
| `POST /actions/offer.activate` | Browser, body `{ offerId }` | `{ screen, message }`, or 404 |
| `POST /actions/profile.save` | Browser, body `{ name }` | `{ screen, message }`, or 400 with `{ message }` |

The playground also loads screens from the browser, through `/api/screens/...`.

## The two flows

**Opening a page** is server-rendered. `app/[[...path]]/page.tsx` catches every address, asks the
BFF for the screen with the same name and renders it to HTML. The page works without JavaScript,
except for its buttons.

![Opening a page](diagrams/page-load.png)

**Pressing a button** runs an action from the JSON. `navigate` moves to another page with the
Next.js router. `callBff` posts to the BFF from the browser and replaces the screen with the
screen in the answer, without reloading the page.

![Pressing a button](diagrams/button-click.png)

The line at the bottom of each page says which of the two happened last.

## The screen JSON

The JSON is json-render's own format, so any json-render renderer could draw it.

```json
{
  "root": "page",
  "state": { "name": "Asha" },
  "elements": {
    "page": { "type": "Stack", "props": { "gap": "lg" }, "children": ["name", "save"] },
    "name": { "type": "TextField", "props": { "label": "Name", "value": { "$bindState": "/name" } } },
    "save": {
      "type": "Button",
      "props": { "label": "Save" },
      "on": { "press": { "action": "callBff", "params": { "name": "profile.save", "body": { "name": { "$state": "/name" } } } } }
    }
  }
}
```

| Field | Meaning |
| --- | --- |
| `root` | The element that holds the others |
| `elements` | Every element, under a name chosen by the server |
| `type` | A component from the catalog |
| `props` | What the component shows, checked against the catalog |
| `children` | Names of the elements inside, in order |
| `on.press` | The action a click runs, with its `params` |
| `state` | Values the screen keeps, such as typed text |
| `{ "$bindState": "/name" }` | Reads and writes `state.name` (used by text boxes) |
| `{ "$state": "/name" }` | Reads `state.name` (used here to send it) |

![JSON structure](diagrams/json-structure.png)

### Components and actions

`lib/catalog.ts` lists what the JSON may use, with a Zod schema for each:

- **Components:** Stack, Grid, Hero, Heading, Text, Image, Button, OfferCard, TextField.
- **Actions:** `navigate` (`to`, a path on this site) and `callBff` (`name`, one of the three BFF
  actions, and an optional `body`).

`components/registry.tsx` gives each component its React code, with `defineRegistry`, which also
checks at compile time that every catalog component has one.

## Code map

![Code map](diagrams/code-map.png)

| Folder | Holds |
| --- | --- |
| `app/` | Next.js routes: every page, the playground, error and not-found pages, styles |
| `components/` | React code: registry, screen view, playground, editor, header |
| `lib/` | Shared by the BFF and the website: catalog and check. Also the BFF calls and the playground help |
| `bff/` | The Hono server, its screens and its tests |
| `docs/` | This document, the learning guide and the diagrams |

## Safety checks

- `navigate` only accepts paths that start with one `/`, so a screen cannot send people to another site.
- `callBff` only accepts the three action names, so a screen cannot call any address.
- The handlers in `components/screen-view.tsx` check both with Zod before acting.
- `lib/check.ts` checks a whole screen: known components, valid props, known actions, every
  child exists, and no element is used twice (which also stops endless loops). The BFF tests run it
  on every screen, and the playground runs it on every edit.
- The website trusts the BFF and does not run that check on normal pages.
- The BFF trims and limits the name to 40 characters.

## Testing

`npm test` checks the types and runs `bff/app.test.ts` with Node's test runner. The tests call the
Hono app in memory with `app.request`, so no server is needed. They check that every screen is
valid, that actions answer with valid screens, that bad input is refused, and that `check.ts` finds
mistakes.

There are no browser tests in the project. The pages were checked by hand in Edge.

## Limits

- Data is in memory and shared by everyone. There is no login.
- No caching, retries or offline support.
- No fallback for an unknown component: the check refuses it instead.
- json-render's streaming and AI generation are not used. Its `catalog.prompt()` could give a model
  the list of components.
- The sample photos' source and rights are unknown.
