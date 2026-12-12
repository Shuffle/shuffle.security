/**
 * Everything HighlightedFileEditor needs from CodeMirror, in one module that is
 * fetched on demand. The editor shows its text as a plain block first and
 * swaps to CodeMirror once this has loaded, so pages that only display code
 * (or never open an editor) do not pay for the editor up front.
 */
import CodeMirror from '@uiw/react-codemirror';
import { json } from '@codemirror/lang-json';
import {
  EditorView,
  Decoration,
  DecorationSet,
  ViewPlugin,
  ViewUpdate,
  MatchDecorator,
} from '@codemirror/view';
import {
  foldable,
  syntaxTree,
  foldAll,
  unfoldEffect,
  foldEffect,
  foldedRanges,
  HighlightStyle,
  syntaxHighlighting,
} from '@codemirror/language';
import { tags as t } from '@lezer/highlight';

// Decorator that highlights $variable.path patterns inside strings
const variableMark = Decoration.mark({ class: 'cm-variable-token' });
const variableMatcher = new MatchDecorator({
  regexp: /\$[a-zA-Z_][a-zA-Z0-9_]*(?:\.[a-zA-Z_][a-zA-Z0-9_]*)*/g,
  decoration: () => variableMark,
});
const variableHighlighter = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = variableMatcher.createDeco(view as any);
    }
    update(update: ViewUpdate) {
      this.decorations = variableMatcher.updateDeco(update, this.decorations);
    }
  },
  { decorations: (v) => v.decorations },
);

const jsonHighlight = HighlightStyle.define([
  { tag: t.propertyName, color: 'hsl(var(--foreground))' },
  { tag: t.string, color: 'hsl(var(--status-resolved))' },
  { tag: t.number, color: 'hsl(var(--infra-email))' },
  { tag: [t.bool, t.null], color: 'hsl(var(--destructive))', fontWeight: '500' },
  { tag: [t.brace, t.squareBracket], color: 'hsl(var(--severity-medium))', fontWeight: '600' },
  { tag: [t.punctuation, t.separator], color: 'hsl(var(--foreground-muted))' },
]);

const createEditorTheme = (minHeight: string, maxHeight: string, isDark: boolean) =>
  EditorView.theme(
    {
      '&': {
        backgroundColor: 'hsl(var(--background-elevated) / 0.98) !important',
        color: 'hsl(var(--foreground))',
        fontSize: '0.75rem',
      },
      '&.cm-focused': {
        outline: 'none',
      },
      '.cm-content': {
        fontFamily: 'JetBrains Mono, monospace',
        caretColor: 'hsl(var(--primary))',
        padding: '14px 0',
      },
      '.cm-line': {
        lineHeight: '1.6',
        padding: '0 14px',
      },
      '.cm-scroller': {
        minHeight,
        maxHeight,
        overflow: 'auto',
      },
      '.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': {
        backgroundColor: 'hsl(var(--primary) / 0.2) !important',
      },
      '.cm-cursor, .cm-dropCursor': {
        borderLeftColor: 'hsl(var(--primary))',
        borderLeftWidth: '2px',
      },
      '.cm-activeLine': {
        backgroundColor: 'hsl(var(--secondary) / 0.45)',
      },
      '.cm-gutters': {
        backgroundColor: 'hsl(var(--background) / 0.8) !important',
        color: 'hsl(var(--foreground-muted))',
        border: 'none',
        paddingRight: '4px',
      },
      '.cm-activeLineGutter': {
        backgroundColor: 'transparent',
        color: 'hsl(var(--foreground) / 0.55)',
      },
      '.cm-foldGutter': {
        color: 'hsl(var(--foreground-muted))',
      },
      '.cm-matchingBracket': {
        backgroundColor: 'hsl(var(--primary) / 0.2)',
        outline: '1px solid hsl(var(--primary) / 0.45)',
        color: 'hsl(var(--severity-medium))',
      },
      '.cm-variable-token': {
        color: 'hsl(var(--primary))',
        fontWeight: '600',
      },
    },
    { dark: isDark },
  );

export {
  CodeMirror,
  json,
  EditorView,
  foldable,
  syntaxTree,
  foldAll,
  unfoldEffect,
  foldEffect,
  foldedRanges,
  syntaxHighlighting,
  variableHighlighter,
  jsonHighlight,
  createEditorTheme,
};
