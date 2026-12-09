'use client';

import { useMemo, useState } from 'react';
import { loadScreen } from '../lib/bff';
import type { Screen } from '../lib/catalog';
import { parseScreen } from '../lib/check';
import type { Help } from '../lib/hints';
import { JsonEditor } from './json-editor';
import { ScreenView } from './screen-view';

const SCREENS = [
  { label: 'Overview', path: '/' },
  { label: 'Offers', path: '/offers' },
  { label: 'One offer', path: '/offers/coffee' },
  { label: 'Profile', path: '/profile' },
];
const START: Help = { path: [], text: 'Click anywhere in the JSON to see what that part does.', props: [] };
const format = (screen: Screen) => JSON.stringify(screen, null, 2);

export function Playground({ initial }: { initial: Screen }) {
  const [text, setText] = useState(() => format(initial));
  const [help, setHelp] = useState(START);
  const [log, setLog] = useState('');
  const { screen, problems } = useMemo(() => parseScreen(text), [text]);
  // While the JSON has a mistake, the last screen that worked stays on display.
  const [shown, setShown] = useState(initial);
  if (screen && screen !== shown) setShown(screen);

  const load = async (path: string) => {
    const { data, log: line } = await loadScreen(path);
    setLog(line);
    if (data) setText(format(data));
  };

  return (
    <main className="playground">
      <h1 className="title">Playground</h1>
      <p className="mt-3 max-w-2xl leading-relaxed">
        Edit the JSON and the preview changes as you type. The buttons in the preview really call the
        BFF, and the JSON it answers with appears in the editor.
      </p>

      <div className="playground-bar" role="group" aria-label="Load from the BFF">
        <span className="mr-1 font-semibold">Load from the BFF</span>
        {SCREENS.map(({ label, path }) => (
          <button key={path} type="button" className="button button-secondary" onClick={() => load(path)}>
            {label}
          </button>
        ))}
      </div>

      <div className="playground-panes">
        <section aria-labelledby="json">
          <h2 id="json">JSON</h2>
          <JsonEditor value={text} onChange={setText} onHelp={setHelp} />
          <div className="mt-3 text-sm leading-relaxed">
            <p role="status" className={problems.length === 0 ? 'text-success' : 'font-semibold'}>
              {problems.length === 0 ? 'Valid' : 'The preview shows the last version that worked.'}
            </p>
            <ul className="mt-1 grid gap-1">
              {problems.slice(0, 5).map((problem, index) => (
                <li key={index}>{problem}</li>
              ))}
            </ul>
          </div>
          <HelpBox help={help} />
        </section>

        <section aria-labelledby="preview">
          <h2 id="preview">Preview</h2>
          <div className="preview" data-testid="preview" data-stale={!screen}>
            <ScreenView
              screen={shown}
              onScreen={(next) => setText(format(next))}
              onNavigate={load}
              onCall={setLog}
            />
          </div>
          <p className="call-log">
            {log ? `Last call from the browser: ${log}` : 'No calls from the browser yet. Press a button.'}
          </p>
        </section>
      </div>

      <Guide />
    </main>
  );
}

function HelpBox({ help: { path, text, props } }: { help: Help }) {
  return (
    <section className="help" aria-labelledby="help">
      <h2 id="help">Help at the cursor</h2>
      {path.length > 0 && (
        <p>
          <code>{path.join(' > ')}</code>
        </p>
      )}
      <p>{text}</p>
      {props.length > 0 && (
        <dl>
          {props.map(({ name, required, description, values }) => (
            <div key={name}>
              <dt className="inline">
                <code className="font-semibold">{name}</code>
                {required ? ' (required) ' : ' '}
              </dt>
              <dd className="inline">
                {description} {values && `Use ${values.join(', ')}.`}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

function Guide() {
  return (
    <div className="guide">
      <section>
        <h2>How the JSON works</h2>
        <ul>
          <li>
            <code>elements</code> lists every piece of the screen by name. <code>root</code> names the
            one that holds the rest.
          </li>
          <li>
            <code>type</code> picks the component and <code>props</code> sets what it shows.
          </li>
          <li>
            <code>children</code> names the elements inside, in order.
          </li>
          <li>
            <code>on</code> says what a click does: <code>navigate</code> to a page, or{' '}
            <code>callBff</code>.
          </li>
          <li>
            <code>state</code> holds what the user types. <code>$bindState</code> connects a text box to
            it, and <code>$state</code> reads it.
          </li>
        </ul>
      </section>
      <section>
        <h2>Try this</h2>
        <ol>
          <li>Change the title of the banner.</li>
          <li>
            Swap two names in <code>children</code> to change the order.
          </li>
          <li>
            Click inside a value such as <code>&quot;lg&quot;</code> and press Ctrl+Space to see the
            other choices.
          </li>
          <li>Load Offers, then press Show more offers. The BFF sends a longer screen.</li>
          <li>Load Profile, change the name and save it. Then load Overview.</li>
        </ol>
      </section>
    </div>
  );
}
