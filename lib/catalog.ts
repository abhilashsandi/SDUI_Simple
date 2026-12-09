import { defineCatalog, type Spec } from '@json-render/core';
import { schema } from '@json-render/react/schema';
import { z } from 'zod';

/** The JSON of one screen, in json-render's own format. */
export type Screen = Spec;

/** What every BFF action answers: a new screen, a message, or both. */
export interface ActionReply {
  screen?: Screen;
  message?: string;
}

/**
 * Everything a screen's JSON may contain. The BFF, the components and the playground's help
 * all use this one list.
 */
export const catalog = defineCatalog(schema, {
  components: {
    Stack: {
      description: 'Puts its children below or beside each other.',
      slots: ['default'],
      props: z.strictObject({
        direction: z.enum(['vertical', 'horizontal']).optional().describe('Default: vertical.'),
        gap: z.enum(['sm', 'md', 'lg']).optional().describe('Space between the children.'),
      }),
    },
    Grid: {
      description: 'Puts its children in two columns, or one on a phone.',
      slots: ['default'],
      props: z.strictObject({}),
    },
    Hero: {
      description: 'The large banner at the top of a page.',
      props: z.strictObject({ title: z.string().describe('The text in the banner.') }),
    },
    Heading: {
      description: 'A title, with an optional line below it.',
      props: z.strictObject({
        text: z.string().describe('The title.'),
        subtitle: z.string().optional().describe('A smaller line below the title.'),
      }),
    },
    Text: {
      description: 'A paragraph.',
      props: z.strictObject({
        text: z.string().describe('The words to show.'),
        tone: z.enum(['default', 'muted', 'success']).optional().describe('The text colour.'),
      }),
    },
    Image: {
      description: 'A wide picture.',
      props: z.strictObject({
        url: z.string().describe('Try /coffee.jpg or /books.jpg.'),
        alt: z.string().describe('What the picture shows, for people who cannot see it.'),
      }),
    },
    Button: {
      description: 'A button. Set what it does in "on", under "press".',
      props: z.strictObject({
        label: z.string().describe('The words on the button.'),
        look: z.enum(['primary', 'secondary']).optional().describe('Red or white. Default: primary.'),
      }),
    },
    OfferCard: {
      description: 'An offer with its own button. Set what the button does in "on", under "press".',
      props: z.strictObject({
        title: z.string().describe('The name of the offer.'),
        description: z.string().optional().describe('One line about the offer.'),
        imageUrl: z.string().optional().describe('Try /coffee.jpg or /books.jpg.'),
        badge: z.string().optional().describe('A short label, such as New.'),
        button: z.string().describe('The words on the button.'),
      }),
    },
    TextField: {
      description: 'A text box. Connect it to "state" with { "$bindState": "/name" }.',
      props: z.strictObject({
        label: z.string().describe('The words above the box.'),
        value: z.string().describe('Use { "$bindState": "/name" } to keep what the user types.'),
      }),
    },
  },
  actions: {
    navigate: {
      description: 'Goes to another page.',
      // One leading slash only: a screen cannot send people to another site.
      params: z.strictObject({ to: z.string().regex(/^\/(?![/\\])/, 'Start with one /, such as /offers.') }),
    },
    callBff: {
      description: 'Calls the BFF from the browser. The answer can replace the screen.',
      params: z.strictObject({
        name: z.enum(['offers.more', 'offer.activate', 'profile.save']),
        body: z.record(z.string(), z.unknown()).optional(),
      }),
    },
  },
});

export const components: Record<string, { description: string; props: z.ZodObject; slots?: string[] }> =
  catalog.data.components;
export const actions: Record<string, { description: string; params: z.ZodObject }> = catalog.data.actions;
