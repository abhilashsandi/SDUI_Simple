'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { Screen } from '../lib/catalog';
import { ScreenView } from './screen-view';

/** A page of the app: rendered on the server first, then updated by button clicks. */
export function ScreenPage({ initial, source }: { initial: Screen; source: string }) {
  const router = useRouter();
  const [screen, setScreen] = useState(initial);
  const [log, setLog] = useState('');
  return (
    <main>
      <ScreenView screen={screen} onScreen={setScreen} onNavigate={(to) => router.push(to)} onCall={setLog} />
      <p className="call-log">
        {log ? `Last call from the browser: ${log}` : `Rendered on the server from ${source}`}
      </p>
    </main>
  );
}
