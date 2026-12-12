import React, { useState } from "react";
import { Box, ButtonBase, Collapse, Typography } from "@mui/material";
import ShuffleMarkdown from "@/Shuffle-Core/components/Markdown";

export interface DocExpandableProps {
  title?: string;
  summary?: string;
  content?: string;
  children?: React.ReactNode;
  defaultOpen?: boolean | string;
  linkComponent?: any;
}

export const DocExpandable: React.FC<DocExpandableProps> = ({
  title,
  summary,
  content,
  children,
  defaultOpen = false,
  linkComponent,
}) => {
  const isDefaultOpen = defaultOpen === true || defaultOpen === "true";
  const [open, setOpen] = useState(isDefaultOpen);
  const displayTitle = title || summary || "Details";

  return (
    <Box
      sx={{
        my: 2.5,
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        borderRadius: 2,
        border: "1px solid hsl(var(--border))",
        backgroundColor: "hsl(var(--card))",
        overflow: "hidden",
        transition: "border-color 150ms ease",
        "&:hover": {
          borderColor: "hsl(var(--muted-foreground) / 0.4)",
        },
      }}
    >
      <ButtonBase
        onClick={() => setOpen((prev) => !prev)}
        sx={{
          width: "100%",
          py: { xs: 1.25, sm: 1.5 },
          px: { xs: 1.5, sm: 2 },
          gap: 1,
          minWidth: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          textAlign: "left",
          backgroundColor: open ? "hsl(var(--muted) / 0.35)" : "transparent",
          borderBottom: open ? "1px solid hsl(var(--border))" : "none",
          transition: "background-color 150ms ease",
          cursor: "pointer",
        }}
      >
        <Typography
          sx={{
            fontWeight: 600,
            fontSize: "0.875rem",
            color: "hsl(var(--foreground))",
            minWidth: 0,
            overflowWrap: "break-word",
            wordBreak: "break-word",
          }}
        >
          {displayTitle}
        </Typography>
        <Typography
          component="span"
          sx={{
            fontSize: "0.75rem",
            fontWeight: 600,
            color: "hsl(var(--muted-foreground))",
            ml: 1,
            flexShrink: 0,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          }}
        >
          {open ? "Hide" : "Expand"}
        </Typography>
      </ButtonBase>
      <Collapse in={open} timeout="auto" unmountOnExit>
        <Box
          sx={{
            p: { xs: 1.5, sm: 2 },
            minWidth: 0,
            maxWidth: "100%",
            overflowX: "auto",
            backgroundColor: "hsl(var(--background) / 0.4)",
            "& pre": { my: 1, maxWidth: "100%", overflowX: "auto" },
          }}
        >
          {content ? (
            <ShuffleMarkdown disableBreaks components={linkComponent}>
              {content}
            </ShuffleMarkdown>
          ) : (
            children
          )}
        </Box>
      </Collapse>
    </Box>
  );
};
