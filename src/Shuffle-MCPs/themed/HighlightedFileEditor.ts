import type React from "react";
import { withMcpTheme } from "@/Shuffle-MCPs/withMcpTheme";
import HighlightedFileEditorRaw from "@/Shuffle-Core/components/HighlightedFileEditor";

export const HighlightedFileEditor = /* @__PURE__ */ withMcpTheme(HighlightedFileEditorRaw as React.ComponentType<any>, 'HighlightedFileEditor');
