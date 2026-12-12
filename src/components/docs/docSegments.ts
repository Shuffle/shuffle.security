/**
 * Splits documentation markdown into text, live-component and expandable
 * segments. Kept apart from the live components so reading an article does
 * not load them unless the article embeds one.
 */
export interface ContentSegment {
  type: "markdown" | "component" | "expandable";
  content?: string;
  componentName?: string;
  props?: Record<string, string>;
  title?: string;
  defaultOpen?: boolean;
}

const COMBINED_DIRECTIVE_REGEX =
  /(?:<!--\s*component:([a-zA-Z0-9_-]+)(?:\s+([^>]*?))?\s*-->)|(?:<details(\s+open)?\s*>[\r\n\s]*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>)/gi;

/**
 * Parse key="value" or key='value' or key=value attributes from an HTML comment.
 */
export const parseAttributes = (raw?: string): Record<string, string> => {
  if (!raw) return {};
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|(\S+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(raw)) !== null) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? "true";
    attrs[key] = val;
  }
  return attrs;
};

/**
 * Split raw markdown into sequential markdown chunks, component directives, and expandable details blocks.
 */
export const parseMarkdownSegments = (
  rawMarkdown: string,
): ContentSegment[] => {
  if (!rawMarkdown) return [];

  const segments: ContentSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  // Reset regex state
  COMBINED_DIRECTIVE_REGEX.lastIndex = 0;

  while ((match = COMBINED_DIRECTIVE_REGEX.exec(rawMarkdown)) !== null) {
    const textBefore = rawMarkdown.slice(lastIndex, match.index);
    if (textBefore) {
      const cleanMarkdown = textBefore.replace(/<!--[\s\S]*?-->/g, "");
      if (cleanMarkdown.trim()) {
        segments.push({ type: "markdown", content: cleanMarkdown });
      }
    }

    if (match[1]) {
      // Component directive: <!-- component:<name> <props> -->
      const componentName = match[1].toLowerCase();
      const rawAttrs = match[2] || "";
      const props = parseAttributes(rawAttrs);

      segments.push({
        type: "component",
        componentName,
        props,
      });
    } else if (match[4] !== undefined) {
      // HTML <details><summary>Title</summary>Content</details> block
      const rawTitle = match[4].replace(/<[^>]+>/g, "").trim();
      const content = (match[5] || "").trim();
      const defaultOpen = Boolean(match[3]);

      segments.push({
        type: "expandable",
        title: rawTitle || "Details",
        content,
        defaultOpen,
      });
    }

    lastIndex = match.index + match[0].length;
  }

  const remainingText = rawMarkdown.slice(lastIndex);
  if (remainingText) {
    const cleanMarkdown = remainingText.replace(/<!--[\s\S]*?-->/g, "");
    if (cleanMarkdown.trim()) {
      segments.push({ type: "markdown", content: cleanMarkdown });
    }
  }

  return segments;
};
