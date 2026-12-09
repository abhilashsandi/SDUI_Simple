import { Hono } from 'hono';
import type { ActionReply } from '../lib/catalog.ts';
import { homeScreen, member, offers, offerScreen, offersScreen, profileScreen } from './screens.ts';

const findOffer = (id: unknown) => offers.find((offer) => offer.id === id);

export const app = new Hono();

// Screens: Next.js asks for these on the server while it renders a page.
app.get('/screens/home', (c) => c.json(homeScreen()));
app.get('/screens/offers', (c) => c.json(offersScreen({ all: false })));
app.get('/screens/offers/:id', (c) => {
  const offer = findOffer(c.req.param('id'));
  return offer ? c.json(offerScreen(offer)) : c.json({ message: 'No such offer' }, 404);
});
app.get('/screens/profile', (c) => c.json(profileScreen()));

// Actions: the browser calls these when a button is pressed.
app.post('/actions/offers.more', (c) => c.json<ActionReply>({ screen: offersScreen({ all: true }) }));

app.post('/actions/offer.activate', async (c) => {
  const body = await c.req.json().catch(() => null);
  const offer = findOffer(body?.offerId);
  if (!offer) return c.json<ActionReply>({ message: 'This offer does not exist.' }, 404);
  member.activated.add(offer.id);
  return c.json<ActionReply>({ screen: offerScreen(offer), message: 'Offer activated' });
});

app.post('/actions/profile.save', async (c) => {
  const body = await c.req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name || name.length > 40) {
    return c.json<ActionReply>({ message: 'Enter a name of 1 to 40 characters.' }, 400);
  }
  member.name = name;
  return c.json<ActionReply>({ screen: profileScreen(), message: 'Profile saved' });
});
