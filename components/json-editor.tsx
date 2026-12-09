'use client';

import { json, jsonLanguage, jsonParseLinter } from '@codemirror/lang-json';
import { linter } from '@codemirror/lint';
import { basicSetup, EditorView } from 'codemirror';
import { useEffect, useRef } from 'react';
import { complete, helpAt, type Help } from '../lib/hints';

interface Props {
  value: string;
  onChange(text: string): void;
  onHelp(help: Help): void;
}

/** CodeMirror with our suggestions and help. */
export function JsonEditor(props: Props) {
  const parent = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView>(undefined);
  const latest = useRef(props);
  useEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (!parent.current) return;
    const editor = new EditorView({
      parent: parent.current,
      doc: latest.current.value,
      extensions: [
        basicSetup,
        json(),
        jsonLanguage.data.of({ autocomplete: complete }),
        linter(jsonParseLinter()),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Screen JSON' }),
        EditorView.updateListener.of(({ docChanged, selectionSet, state }) => {
          if (docChanged) latest.current.onChange(state.doc.toString());
          if (docChanged || selectionSet) latest.current.onHelp(helpAt(state, state.selection.main.head));
        }),
      ],
    });
    view.current = editor;
    return () => editor.destroy();
  }, []);

  // New text from outside, such as a screen loaded from the BFF.
  useEffect(() => {
    const editor = view.current;
    if (!editor || editor.state.doc.toString() === props.value) return;
    editor.dispatch({
      changes: { from: 0, to: editor.state.doc.length, insert: props.value },
      selection: { anchor: 0 },
      scrollIntoView: true,
    });
  }, [props.value]);

  return <div ref={parent} className="json-editor" />;
}
