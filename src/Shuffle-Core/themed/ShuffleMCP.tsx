import type React from "react";
import { withThemeRef } from "../withTheme";
import { ShuffleMCP as ShuffleMCPRaw } from "../views/ShuffleMCP";

export const ShuffleMCP = /* @__PURE__ */ withThemeRef(ShuffleMCPRaw as React.ForwardRefExoticComponent<any>, "ShuffleMCP");
