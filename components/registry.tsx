'use client';

import { defineRegistry, useBoundProp } from '@json-render/react';
import { useId } from 'react';
import { catalog } from '../lib/catalog';

const GAP = { sm: 'gap-2', md: 'gap-4', lg: 'gap-6' };
const TONE = { default: '', muted: 'text-muted', success: 'font-semibold text-success' };

/** Which React component draws each type in the JSON. */
export const { registry } = defineRegistry(catalog, {
  components: {
    Stack: ({ props, children }) => (
      <div
        className={`flex min-w-0 ${GAP[props.gap ?? 'md']} ${props.direction === 'horizontal' ? 'flex-row flex-wrap' : 'flex-col'}`}
      >
        {children}
      </div>
    ),
    Grid: ({ children }) => <div className="card-grid">{children}</div>,
    Hero: ({ props }) => (
      <div className="hero">
        <h1 className="display">{props.title}</h1>
      </div>
    ),
    Heading: ({ props }) => (
      <header>
        <h2 className="title">{props.text}</h2>
        {props.subtitle && <p className="mt-1">{props.subtitle}</p>}
      </header>
    ),
    Text: ({ props }) => <p className={TONE[props.tone ?? 'default']}>{props.text}</p>,
    Image: ({ props }) => (
      <img src={props.url} alt={props.alt} className="max-h-80 w-full rounded-2xl object-cover" />
    ),
    Button: ({ props, emit }) => (
      <button type="button" className={`button button-${props.look ?? 'primary'}`} onClick={() => emit('press')}>
        {props.label}
      </button>
    ),
    OfferCard: ({ props, emit }) => <OfferCard {...props} press={() => emit('press')} />,
    TextField: ({ props, bindings }) => <TextField {...props} path={bindings?.value} />,
  },
  // screen-view.tsx runs the actions, because they need the router and the current screen.
  actions: { navigate: async () => {}, callBff: async () => {} },
});

interface OfferCardProps {
  title: string;
  description?: string;
  imageUrl?: string;
  badge?: string;
  button: string;
  press(): void;
}

function OfferCard({ title, description, imageUrl, badge, button, press }: OfferCardProps) {
  const titleId = useId();
  return (
    <article className="card" aria-labelledby={titleId}>
      {imageUrl && <img src={imageUrl} alt="" className="mb-3 aspect-[2.55] w-full rounded-xl object-cover" />}
      {badge && <span className={`badge ${imageUrl ? 'absolute left-8 top-8 bg-white' : 'bg-blush'}`}>{badge}</span>}
      <h3 id={titleId} className="font-display text-2xl tracking-tight sm:text-3xl">
        {title}
      </h3>
      {description && <p className="mb-3">{description}</p>}
      <button type="button" className="button button-primary mt-auto" aria-describedby={titleId} onClick={press}>
        {button}
      </button>
    </article>
  );
}

function TextField({ label, value, path }: { label: string; value: string; path?: string }) {
  const [current, setCurrent] = useBoundProp<string>(value, path);
  return (
    <label className="grid max-w-lg gap-2 font-semibold">
      {label}
      <input
        type="text"
        className="field"
        value={current ?? ''}
        readOnly={!path}
        onChange={(event) => setCurrent(event.target.value)}
      />
    </label>
  );
}
