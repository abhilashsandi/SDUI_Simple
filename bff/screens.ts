import type { Screen } from '../lib/catalog.ts';

export interface Offer {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  badge?: string;
}

// Stands in for real services. It is kept in memory, so a restart brings the original back.
export const offers: Offer[] = [
  { id: 'coffee', title: 'Free coffee on Fridays', description: 'Collect one at any partner cafe.', imageUrl: '/coffee.jpg', badge: 'New' },
  { id: 'books', title: '10% off books', description: 'On any order from the partner bookshop.', imageUrl: '/books.jpg' },
  { id: 'cinema', title: 'Two cinema tickets for one', description: 'Monday to Thursday.' },
  { id: 'gym', title: 'A free week at the gym', description: 'For new gym members.' },
];
export const member = { name: 'Asha', activated: new Set<string>() };

type Elements = Screen['elements'];
const go = (to: string) => ({ press: { action: 'navigate', params: { to } } });

function offerCards(list: Offer[]): Elements {
  return Object.fromEntries(
    list.map(({ id, ...offer }) => [
      id,
      { type: 'OfferCard', props: { ...offer, button: 'View offer' }, on: go(`/offers/${id}`) },
    ]),
  );
}

export function homeScreen(): Screen {
  const top = offers.slice(0, 2);
  return {
    root: 'page',
    elements: {
      page: { type: 'Stack', props: { gap: 'lg' }, children: ['hero', 'heading', 'offers', 'links'] },
      hero: { type: 'Hero', props: { title: `Welcome back, ${member.name}` } },
      heading: { type: 'Heading', props: { text: 'Offers for you' } },
      offers: { type: 'Grid', props: {}, children: top.map(({ id }) => id) },
      ...offerCards(top),
      links: { type: 'Stack', props: { direction: 'horizontal' }, children: ['all', 'profile'] },
      all: { type: 'Button', props: { label: 'See all offers' }, on: go('/offers') },
      profile: { type: 'Button', props: { label: 'Your profile', look: 'secondary' }, on: go('/profile') },
    },
  };
}

export function offersScreen({ all }: { all: boolean }): Screen {
  const shown = all ? offers : offers.slice(0, 2);
  return {
    root: 'page',
    elements: {
      page: { type: 'Stack', props: { gap: 'lg' }, children: ['heading', 'offers', all ? 'end' : 'more'] },
      heading: { type: 'Heading', props: { text: 'All offers', subtitle: `Showing ${shown.length} of ${offers.length}` } },
      offers: { type: 'Grid', props: {}, children: shown.map(({ id }) => id) },
      ...offerCards(shown),
      ...(all
        ? { end: { type: 'Text', props: { text: 'That is every offer.', tone: 'muted' } } }
        : {
            more: {
              type: 'Button',
              props: { label: 'Show more offers' },
              on: { press: { action: 'callBff', params: { name: 'offers.more' } } },
            },
          }),
    },
  };
}

export function offerScreen(offer: Offer): Screen {
  const active = member.activated.has(offer.id);
  return {
    root: 'page',
    elements: {
      page: {
        type: 'Stack',
        props: { gap: 'lg' },
        children: [...(offer.imageUrl ? ['picture'] : []), 'heading', active ? 'active' : 'activate', 'back'],
      },
      ...(offer.imageUrl && { picture: { type: 'Image', props: { url: offer.imageUrl, alt: '' } } }),
      heading: { type: 'Heading', props: { text: offer.title, subtitle: offer.description } },
      ...(active
        ? { active: { type: 'Text', props: { text: 'This offer is active.', tone: 'success' } } }
        : {
            activate: {
              type: 'Button',
              props: { label: 'Activate offer' },
              on: { press: { action: 'callBff', params: { name: 'offer.activate', body: { offerId: offer.id } } } },
            },
          }),
      back: { type: 'Button', props: { label: 'Back to offers', look: 'secondary' }, on: go('/offers') },
    },
  };
}

export function profileScreen(): Screen {
  return {
    root: 'page',
    // What the user types goes into "state", and the Save button sends it from there.
    state: { name: member.name },
    elements: {
      page: { type: 'Stack', props: {}, children: ['heading', 'name', 'save'] },
      heading: { type: 'Heading', props: { text: 'Your profile' } },
      name: { type: 'TextField', props: { label: 'Display name', value: { $bindState: '/name' } } },
      save: {
        type: 'Button',
        props: { label: 'Save' },
        on: { press: { action: 'callBff', params: { name: 'profile.save', body: { name: { $state: '/name' } } } } },
      },
    },
  };
}
