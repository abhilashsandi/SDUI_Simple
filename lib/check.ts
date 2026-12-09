import { z } from 'zod';
import { actions, components, type Screen } from './catalog.ts';

const Binding = z.strictObject({ action: z.string(), params: z.record(z.string(), z.unknown()).optional() });
const Shape = z.strictObject({
  root: z.string(),
  state: z.record(z.string(), z.unknown()).optional(),
  elements: z.record(
    z.string(),
    z.strictObject({
      type: z.string(),
      props: z.record(z.string(), z.unknown()),
      children: z.array(z.string()).optional(),
      on: z.strictObject({ press: Binding }).optional(),
    }),
  ),
});

/** `{ "$state": "/name" }` and the like are filled in by json-render, so any property may use them. */
const isExpression = (value: unknown) =>
  typeof value === 'object' && value !== null && Object.keys(value).some((key) => key.startsWith('$'));

function problemsOf(where: string, schema: z.ZodObject, value: Record<string, unknown>): string[] {
  const issues = schema.safeParse(value).error?.issues ?? [];
  return issues
    .filter(({ path }) => path.length !== 1 || !isExpression(value[String(path[0])]))
    .map(({ path, message }) => `${[where, ...path.map(String)].join(' > ')}: ${message}`);
}

/** Lists what is wrong with a screen. An empty list means that it can be rendered. */
export function checkScreen(json: unknown): string[] {
  const parsed = Shape.safeParse(json);
  if (!parsed.success) {
    return parsed.error.issues.map(({ path, message }) => `${path.join(' > ') || 'screen'}: ${message}`);
  }
  const { root, elements } = parsed.data;
  const problems: string[] = [];

  for (const [id, { type, props, on }] of Object.entries(elements)) {
    if (!Object.hasOwn(components, type)) {
      problems.push(`${id}: there is no component "${type}". Use ${Object.keys(components).join(', ')}.`);
    } else {
      problems.push(...problemsOf(id, components[type].props, props));
    }
    if (!on) continue;
    const { action, params = {} } = on.press;
    if (!Object.hasOwn(actions, action)) {
      problems.push(`${id}: there is no action "${action}". Use ${Object.keys(actions).join(', ')}.`);
    } else {
      problems.push(...problemsOf(`${id} > press`, actions[action].params, params));
    }
  }

  // Each element may be used once, which also rules out endless loops.
  const used = new Set<string>();
  const queue = [root];
  for (const id of queue) {
    if (!Object.hasOwn(elements, id)) problems.push(`"${id}" is used but is not in "elements".`);
    else if (used.has(id)) problems.push(`"${id}" is used twice.`);
    else queue.push(...(elements[id].children ?? []));
    used.add(id);
  }
  return problems;
}

/** Reads text as a screen. `screen` is missing while there are problems. */
export function parseScreen(text: string): { screen?: Screen; problems: string[] } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { problems: [`This is not valid JSON yet. ${(error as Error).message}`] };
  }
  const problems = checkScreen(json);
  return problems.length > 0 ? { problems } : { screen: json as Screen, problems };
}
