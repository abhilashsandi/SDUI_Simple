# Learn the code

A guided walk through the project, one idea at a time. Each part explains an idea, points to
where the project uses it, and ends with a small change to try. Read the parts in order: each one
builds on the one before.

Start the project with `npm run dev` and keep http://localhost:3100 open while you read.

## 1. Server-driven UI: the idea

In most websites, the page's layout is written in the website's code. To move a button, you change
the website and deploy it again.

In server-driven UI, the **server sends the layout as data**. The website only knows how to draw a
fixed set of building blocks (a button, a card, a heading) and draws whatever arrangement the
server asks for. To move the button, you change the server's JSON.

This matters most for mobile apps, which take days to update through the app stores, and for
showing different screens to different people.

The cost: the website can only show what its building blocks allow, and the JSON becomes a contract
that both sides must keep to.

**Try it:** open [bff/screens.ts](../bff/screens.ts) and, in `homeScreen`, swap `'all'` and
`'profile'` in the `links` children. Reload the home page. The website code did not change, but the
buttons swapped places.

## 2. The screen JSON

Open http://localhost:4100/screens/offers in the browser. This is the raw answer from the server.

```json
{
  "root": "page",
  "elements": {
    "page": { "type": "Stack", "props": { "gap": "lg" }, "children": ["heading", "offers", "more"] },
    "heading": { "type": "Heading", "props": { "text": "All offers" } },
    ...
  }
}
```

- `elements` is a **flat list**: every piece of the screen sits side by side under a name.
- `children` makes the tree, by listing names.
- `root` says where the tree starts.

Why flat, not nested? A flat list is easy to change one element at a time, to stream in pieces, and
to point at by name. json-render chose it for those reasons.

[docs/diagrams/json-structure.png](diagrams/json-structure.png) draws this tree.

**Try it:** in the playground (http://localhost:3100/playground), load Offers and delete `"more"`
from the page's `children`. The button disappears, even though its element is still in the list.

## 3. Zod: describing data

[Zod](https://zod.dev) describes what data should look like, and checks real data against it.

```ts
const Hero = z.strictObject({ title: z.string().describe('The text in the banner.') });
Hero.safeParse({ title: 'Hi' });  // { success: true, data: ... }
Hero.safeParse({ titel: 'Hi' });  // { success: false, error: ... } (unknown key, missing title)
```

- `z.object` allows extra keys; `z.strictObject` refuses them, which catches typos.
- `.optional()` makes a field optional; `z.enum([...])` allows only listed values.
- `.describe()` adds a sentence. The playground's help shows these sentences.
- `safeParse` never throws: it returns success or a list of problems.

The project's Zod schemas are in [lib/catalog.ts](../lib/catalog.ts). One description serves
three purposes: TypeScript types, checking data, and help text.

**Try it:** in the playground, change `"gap": "lg"` to `"gap": "huge"`. The problem list says which
values are allowed. Those words come from Zod.

## 4. json-render: the catalog

[json-render](https://github.com/vercel-labs/json-render) is Vercel's library for drawing JSON as
React components. It has three parts, which the next three sections cover: the **catalog**, the
**registry** and the **renderer**.

The **catalog** lists what the JSON may contain. See `defineCatalog` in
[lib/catalog.ts:18](../lib/catalog.ts#L18):

```ts
export const catalog = defineCatalog(schema, {
  components: {
    Hero: {
      description: 'The large banner at the top of a page.',
      props: z.strictObject({ title: z.string() }),
    },
    ...
  },
  actions: {
    navigate: { description: 'Goes to another page.', params: z.strictObject({ to: ... }) },
    ...
  },
});
```

- `schema` (from `@json-render/react/schema`) is the shape of the JSON for React screens.
- `slots: ['default']` marks components that may have children.
- The catalog has no React code, so the BFF can use it too. The BFF and the website share one list,
  and cannot disagree.
- json-render can also turn a catalog into instructions for an AI model with `catalog.prompt()`.
  This project does not use that.

## 5. json-render: the registry

The **registry** gives each catalog component its React code. See `defineRegistry` in
[components/registry.tsx:11](../components/registry.tsx#L11):

```tsx
export const { registry } = defineRegistry(catalog, {
  components: {
    Hero: ({ props }) => <div className="hero"><h1>{props.title}</h1></div>,
    Button: ({ props, emit }) => <button onClick={() => emit('press')}>{props.label}</button>,
    ...
  },
});
```

Each component gets:

| Argument | What it is |
| --- | --- |
| `props` | The element's `props`, with expressions such as `$state` already filled in. Typed from the catalog |
| `children` | The element's children, already drawn |
| `emit('press')` | Runs the action in the element's `on.press` |
| `bindings` | For `$bindState` props, the path in `state` to write to |

TypeScript checks that every catalog component has React code, with the right prop types.

`actions` in `defineRegistry` are empty here on purpose: the real handlers need the router, so they
live in `ScreenView` (section 7).

**Try it:** add `subtitle` to the `Hero` component. Add `subtitle: z.string().optional()` to its
props in the catalog, draw `{props.subtitle && <p>{props.subtitle}</p>}` in the registry, and add a
subtitle to the hero in `homeScreen`. If you skip the catalog step, TypeScript reports an error in
the registry.

## 6. json-render: the renderer and state

The **renderer** walks the JSON from `root` and calls the registry for each element. See
[components/screen-view.tsx:52](../components/screen-view.tsx#L52):

```tsx
<JSONUIProvider registry={registry} initialState={props.screen.state} handlers={handlers}>
  <Renderer spec={props.screen} registry={registry} />
</JSONUIProvider>
```

- `Renderer` draws the screen (json-render calls a screen a "spec").
- `JSONUIProvider` holds what the screen needs while it runs: `state`, and the action handlers.

**State** is how a screen remembers values, such as what the user typed. The profile screen starts
with `"state": { "name": "Asha" }`, and its parts use expressions:

| Expression | Meaning | Used by |
| --- | --- | --- |
| `{ "$state": "/name" }` | Read `state.name` | The Save button's body |
| `{ "$bindState": "/name" }` | Read `state.name`, and allow writing it | The text box's `value` |

In the registry, `TextField` calls `useBoundProp`
([components/registry.tsx:75](../components/registry.tsx#L75)), which returns the value and a
function that writes it back to `state`. When the user types, `state.name` changes. When Save is
pressed, json-render fills in `$state` with the typed name, then runs the action.

The paths like `/name` use JSON Pointer: `/profile/name` would mean `state.profile.name`.

**Try it:** in the playground, load Profile and add a Text element with
`"props": { "text": { "$state": "/name" } }` to the page's `children`. It shows the name as you type
it in the box. The playground's check accepts expressions in any prop.

## 7. Actions: what buttons do

Follow one click from start to end, using [docs/diagrams/button-click.png](diagrams/button-click.png):

1. The JSON says `"on": { "press": { "action": "callBff", "params": { "name": "offers.more" } } }`.
2. The button calls `emit('press')`.
3. json-render finds `on.press`, fills in any `$state` in `params`, and calls the handler named
   `callBff`.
4. The handler, in [components/screen-view.tsx:31](../components/screen-view.tsx#L31), checks
   `params` with Zod, then calls `callAction`.
5. [lib/bff.ts](../lib/bff.ts) posts to `/api/actions/offers.more`.
6. Next.js passes that on to the BFF (section 9), which answers with a new screen.
7. The handler hands the new screen to `onScreen`, and the page draws it.

Two details in `ScreenView` worth understanding:

- **The `latest` ref** ([line 21](../components/screen-view.tsx#L21)): json-render keeps the
  handlers from its first render. If the handlers used `props` directly, they would keep seeing the
  first props forever. They read `latest.current` instead, which is updated after every render.
- **`startedOn`** ([line 35](../components/screen-view.tsx#L35)): if the screen changed while the
  call was on its way, the answer is dropped, so an old reply cannot replace a newer screen.

**Try it:** open the browser's network tab, then press Show more offers. You see the `POST` and its
JSON answer. The line at the bottom of the page shows the same call.

## 8. Hono: the BFF

A BFF (backend for frontend) is a small server made for one website or app. It gathers data from
other services and shapes it for the screens. Here, it builds the screen JSON.

[Hono](https://hono.dev) is a small web framework built on web standards (`Request`, `Response`,
`fetch`), so the same code runs on Node.js, Bun, Deno or Cloudflare Workers. See
[bff/app.ts](../bff/app.ts):

```ts
export const app = new Hono();

app.get('/screens/offers/:id', (c) => {
  const offer = findOffer(c.req.param('id'));
  return offer ? c.json(offerScreen(offer)) : c.json({ message: 'No such offer' }, 404);
});

app.post('/actions/profile.save', async (c) => {
  const body = await c.req.json().catch(() => null);
  ...
});
```

- `c` is the **context**: `c.req` is the request, and `c.json(data, status)` makes a JSON answer.
- `:id` in a path is a parameter, read with `c.req.param('id')`.
- `c.req.json()` reads the body. `.catch(() => null)` turns a broken body into `null` instead of
  a crash.

The app and the server are separate files. [bff/server.ts](../bff/server.ts) starts a real server
with `serve` from `@hono/node-server`. The tests import only the app and call it in memory:

```ts
const response = await app.request('/screens/home');  // no server, no port
```

See [bff/app.test.ts](../bff/app.test.ts), run by `node --test`.

**TypeScript without a build step:** Node.js 22.18 and newer can run `.ts` files directly by
removing the types. That is why the BFF's imports end in `.ts`, and why `tsconfig.json` sets
`allowImportingTsExtensions` and `erasableSyntaxOnly` (no TypeScript features that need converting,
such as `enum`).

**Try it:** add a route `app.get('/screens/hello', ...)` that returns a screen with one Hero, then
open http://localhost:3100/hello. The website shows it without any change, because of section 9.

## 9. Next.js: server pages, client components and the rewrite

**One route for every page.** The folder name `app/[[...path]]` is a catch-all: it matches `/`,
`/offers` and `/offers/coffee`, and gives the parts as `params.path`. See
[app/[[...path]]/page.tsx](../app/[[...path]]/page.tsx). The BFF decides which pages exist: a screen
it does not have becomes a 404 through `notFound()` in
[lib/bff-server.ts](../lib/bff-server.ts).

**Server components and client components.** In the App Router, components run on the server
unless their file starts with `'use client'`.

| Runs on | Files | Can |
| --- | --- | --- |
| Server only | `app/[[...path]]/page.tsx`, `lib/bff-server.ts` | `await` data, read secrets, never sent to the browser |
| Server first, then browser | Files with `'use client'`, such as `screen-view.tsx` | Use state, effects, clicks |

The page is a server component: it `await`s the screen from the BFF and passes it to `ScreenPage`, a
client component. Next.js renders the client component to HTML on the server too, then sends both
the HTML and the screen JSON. In the browser, React attaches itself to that HTML (hydration), and
the buttons start working.

`cache: 'no-store'` on the fetch means the screen is fetched for every request, never reused.

**`key={path}`** on `ScreenPage` makes React start fresh when the address changes. Without it,
moving from one offer to another would keep the old screen in state.

**The rewrite.** [next.config.ts](../next.config.ts) passes `/api/...` on to the BFF:

```ts
rewrites: async () => [{ source: '/api/:path*', destination: 'http://localhost:4100/:path*' }]
```

The browser only ever talks to port 3100. This avoids CORS (browsers block calls to another
address unless it allows them), and keeps the BFF's address out of the browser.

**Try it:** with JavaScript turned off in the browser, open http://localhost:3100/offers. The page
still shows, because it was rendered on the server. The buttons do nothing until JavaScript runs.

## 10. The playground

[components/playground.tsx](../components/playground.tsx) puts the pieces together:

- **Text in, screen out.** Every edit runs `parseScreen` from [lib/check.ts](../lib/check.ts):
  `JSON.parse`, then the catalog check. Only a screen with no problems is drawn.
- **Keep the last good screen.** While the JSON is half typed, `shown` keeps the last screen that
  worked ([line 26](../components/playground.tsx#L26)). Setting state during render, as line 27
  does, is React's way to adjust state when an input changes, without an extra effect.
- **The same renderer.** The preview is `ScreenView`, so the buttons really call the BFF. When the
  BFF answers with a screen, the playground writes it into the editor as text.

The check in `lib/check.ts` also guards against loops: it walks from `root` and refuses an element
that is used twice. Without that, `"children": ["page"]` inside `page` would draw forever.

**The editor.** [components/json-editor.tsx](../components/json-editor.tsx) sets up CodeMirror 6.
CodeMirror is built from extensions: `basicSetup` (line numbers, undo, brackets), `json()` (colours
and a syntax tree), a linter for JSON mistakes, and our suggestions. React does not draw the editor:
CodeMirror owns its part of the page, and the component only passes text in and out.

**Help and suggestions.** [lib/hints.ts](../lib/hints.ts) reads CodeMirror's syntax tree. `locate`
starts at the cursor and climbs to the top, collecting property names
(`elements > hero > props > title`) and noting the nearest `"type"` and `"action"`. From that path,
it looks up the catalog: the component's description and props for the help box, or the allowed
values for suggestions. The parser understands half-typed JSON, which `JSON.parse` cannot.

**Try it:** type a new element by hand, using Ctrl+Space inside the quotes at each step: the
element's keys, then `type`, then its props, then a value.

## 11. Docker

The [Dockerfile](../Dockerfile) makes one image with both parts:

1. Start from `node:26-alpine`, a small Linux with Node.js.
2. Copy `package.json` and the lock file first, then `npm ci`. Docker caches each step, so the slow
   install only runs again when the dependencies change.
3. Copy the code, set `BFF_URL=http://bff:4100` and build Next.js. The rewrite's address is fixed at
   this point.
4. `npm prune --omit=dev` removes build-only tools. `USER node` runs without root rights.

[docker-compose.yml](../docker-compose.yml) runs the image twice, with different commands.
Containers in one Compose project reach each other by service name, which is why the address is
`http://bff:4100`. The BFF listens on `0.0.0.0` in Docker (`BFF_HOST`), because `localhost` inside a
container cannot be reached from other containers. `depends_on` with `service_healthy` starts the
website only after the BFF answers.

Ports are published as `127.0.0.1:3100`, so only this computer can open them.

## 12. Where to go next

Ideas that build on what you learned, from small to large:

1. Add a `Badge` component: catalog, registry, then use it in a screen.
2. Add a `toast` action that shows a message without calling the BFF.
3. Give each person their own data by reading a cookie in the BFF.
4. Let an AI model write screens: give it `catalog.prompt()` and check its answer with
   `checkScreen` before showing it.
5. Stream a screen from the BFF with json-render's streaming support, so it appears in pieces.

## Glossary

| Word | Meaning |
| --- | --- |
| BFF | Backend for frontend: a server made for one website or app |
| Catalog | The list of components and actions a screen may use |
| Registry | The React code for each component in the catalog |
| Spec | json-render's name for one screen's JSON |
| Element | One entry in `elements`, such as a button |
| State | Values a screen keeps while it is open, such as typed text |
| Hydration | React attaching itself in the browser to HTML made on the server |
| Rewrite | Next.js passing a request on to another server, unseen by the browser |
| Server component | A React component that runs only on the server |
| Client component | A React component that also runs in the browser (`'use client'`) |
