'use client';

import { JSONUIProvider, Renderer } from '@json-render/react';
import { useEffect, useRef, useState } from 'react';
import { callAction } from '../lib/bff';
import { actions, type Screen } from '../lib/catalog';
import { registry } from './registry';

interface Props {
  screen: Screen;
  /** The BFF answered with a new screen. */
  onScreen(screen: Screen): void;
  onNavigate(to: string): void;
  onCall(log: string): void;
}

/** Draws a screen with json-render and runs what its buttons ask for. */
export function ScreenView(props: Props) {
  const [message, setMessage] = useState('');
  // json-render keeps the first handlers it gets, so they read the latest props from here.
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  const [handlers] = useState(() => ({
    navigate: (params: Record<string, unknown>) => {
      const { success, data } = actions.navigate.params.safeParse(params);
      if (success) latest.current.onNavigate(String(data.to));
    },
    callBff: async (params: Record<string, unknown>) => {
      const { success, data } = actions.callBff.params.safeParse(params);
      if (!success) return;
      setMessage('');
      const startedOn = latest.current.screen;
      const { data: reply, log } = await callAction(String(data.name), data.body);
      latest.current.onCall(log);
      setMessage(reply ? (reply.message ?? '') : 'The server did not answer. Try again.');
      // Do not replace a screen that was opened or edited in the meantime.
      if (reply?.screen && latest.current.screen === startedOn) latest.current.onScreen(reply.screen);
    },
  }));

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  return (
    <>
      <JSONUIProvider registry={registry} initialState={props.screen.state} handlers={handlers}>
        <Renderer spec={props.screen} registry={registry} />
      </JSONUIProvider>
      <div role="status" className="toast-region">
        {message && <p className="toast">{message}</p>}
      </div>
    </>
  );
}
