import type { CompletionContext, CompletionResult } from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';
import type { EditorState } from '@codemirror/state';
import { z } from 'zod';
import { actions, components } from './catalog';

type Node = ReturnType<ReturnType<typeof syntaxTree>['resolveInner']>;

export interface PropHelp {
  name: string;
  required: boolean;
  description?: string;
  values?: string[];
}

export interface Help {
  /** Where the cursor is, such as elements > hero > props. */
  path: string[];
  text: string;
  props: PropHelp[];
}

const PLACES: Record<string, string> = {
  root: 'The name of the element that holds all the others.',
  state: 'Values the screen remembers, such as what is typed in a text box.',
  elements: 'Every piece of the screen, each under a name of your choice.',
  type: `Which component to show: ${Object.keys(components).join(', ')}.`,
  props: 'What the component shows.',
  children: 'The names of the elements inside this one, in order.',
  on: 'What happens when the user does something. Buttons and offer cards have "press".',
  press: 'What a click does.',
  action: `What a click does: ${Object.keys(actions).join(' or ')}.`,
};

const get = <T>(list: Record<string, T>, name = '') => (Object.hasOwn(list, name) ? list[name] : undefined);

function propsOf(schema: z.ZodObject): PropHelp[] {
  const { properties = {}, required = [] } = z.toJSONSchema(schema);
  return Object.entries(properties).map(([name, prop]) => {
    const { description, enum: values } = prop as { description?: string; enum?: string[] };
    return { name, required: required.includes(name), description, values };
  });
}

const read = (state: EditorState, node: Node | null) =>
  node ? state.sliceDoc(node.from, node.to).replace(/^"|"$/g, '') : '';

/** Finds the names around a position, and the "type" and "action" that apply there. */
function locate(state: EditorState, pos: number) {
  const inner = syntaxTree(state).resolveInner(pos, -1);
  const path: string[] = [];
  const near: { type?: string; action?: string } = {};
  for (let node: Node | null = inner; node; node = node.parent) {
    if (node.name === 'Property') path.unshift(read(state, node.getChild('PropertyName')));
    if (node.name !== 'Object') continue;
    for (const property of node.getChildren('Property')) {
      const name = read(state, property.getChild('PropertyName'));
      const value = property.getChild('String');
      if ((name === 'type' || name === 'action') && value) near[name] ??= read(state, value);
    }
  }
  return { inner, path, ...near };
}

/** Explains the place of the cursor in the JSON. */
export function helpAt(state: EditorState, pos: number): Help {
  const { path, type, action } = locate(state, pos);
  const [top, , place, field] = path;
  if (top !== 'elements' || path.length === 1) {
    return { path, text: get(PLACES, top) ?? 'A screen has "root", "elements" and, for forms, "state".', props: [] };
  }
  if (place === 'type' || place === 'children') return { path, text: PLACES[place], props: [] };
  if (place === 'on') {
    const found = path.includes('params') ? get(actions, action) : undefined;
    const text = found?.description ?? get(PLACES, path.at(-1)) ?? PLACES.press;
    return { path, text, props: found ? propsOf(found.params) : [] };
  }
  const component = get(components, type);
  if (!component) return { path, text: PLACES.type, props: [] };
  const props = propsOf(component.props);
  const one = place === 'props' ? props.filter(({ name }) => name === field) : [];
  return { path, text: `${type}: ${component.description}`, props: one.length > 0 ? one : props };
}

/** What can be written at the cursor. */
function choices(state: EditorState, pos: number): { label: string; info?: string }[] {
  const { inner, path, type, action } = locate(state, pos);
  const describe = (list: Record<string, { description: string }>) =>
    Object.entries(list).map(([label, { description }]) => ({ label, info: description }));
  const [top, , place] = path;
  const name = path.at(-1);

  if (path.join() === 'root') return elementNames(state);
  if (top !== 'elements' || path.length < 3) return [];
  // Properties of a component are at depth 4, parameters of an action at depth 6.
  const schema =
    place === 'props' && path.length === 4
      ? get(components, type)?.props
      : path[4] === 'params' && path.length === 6
        ? get(actions, action)?.params
        : undefined;
  if (inner.name === 'PropertyName') {
    if (schema) return propsOf(schema).map((prop) => ({ label: prop.name, info: prop.description }));
    return path.length === 3 ? ['type', 'props', 'children', 'on'].map((label) => ({ label, info: PLACES[label] })) : [];
  }
  if (schema) return propsOf(schema).find((prop) => prop.name === name)?.values?.map((label) => ({ label })) ?? [];
  if (place === 'type') return describe(components);
  if (place === 'on' && name === 'action') return describe(actions);
  return place === 'children' ? elementNames(state) : [];
}

/** Suggests names and values between quotes. */
export function complete({ state, pos }: CompletionContext): CompletionResult | null {
  const { inner } = locate(state, pos);
  if (inner.name !== 'String' && inner.name !== 'PropertyName') return null;
  const options = choices(state, pos);
  if (options.length === 0) return null;
  const from = inner.from + 1;
  const closed = inner.to > from && state.sliceDoc(inner.to - 1, inner.to) === '"';
  const to = closed ? inner.to - 1 : inner.to;
  if (pos < from || pos > to) return null;
  // On a finished value, show the alternatives instead of only that value.
  return { from, to, options, filter: !options.some(({ label }) => label === state.sliceDoc(from, to)) };
}

function elementNames(state: EditorState) {
  const elements = syntaxTree(state)
    .topNode.getChild('Object')
    ?.getChildren('Property')
    .find((property) => read(state, property.getChild('PropertyName')) === 'elements');
  const list = elements?.getChild('Object')?.getChildren('Property') ?? [];
  return list.map((property) => ({ label: read(state, property.getChild('PropertyName')) }));
}
