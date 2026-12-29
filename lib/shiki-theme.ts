import type { ThemeRegistration } from "shiki";

// Mêmes couleurs que app/globals.css : un éditeur DOS sur fond bleu nuit.
const color = {
  desk: "#0a1570",
  fg: "#f4f6ff",
  dim: "#aab4f0",
  paper: "#c9ccd6",
  cyan: "#4ff0f0",
  yellow: "#ffe44d",
};

const rule = (foreground: string, scope: string[], fontStyle?: string) => ({
  scope,
  settings: { foreground, ...(fontStyle && { fontStyle }) },
});

export const tuiTheme: ThemeRegistration = {
  name: "gurkan-os",
  type: "dark",
  colors: { "editor.background": color.desk, "editor.foreground": color.fg },
  settings: [
    { settings: { background: color.desk, foreground: color.fg } },
    rule(color.dim, ["comment", "punctuation.definition.comment"], "italic"),
    rule(color.yellow, ["keyword", "storage", "entity.name.tag", "variable.language"]),
    rule(color.fg, ["keyword.operator", "punctuation"]),
    rule(color.cyan, ["string", "punctuation.definition.string", "markup.inserted"]),
    rule(color.paper, [
      "constant",
      "entity.name.type",
      "entity.other.attribute-name",
      "support.type",
      "support.class",
    ]),
    rule(color.fg, ["entity.name.function", "support.function"], "bold"),
    rule(color.dim, ["markup.deleted"], "strikethrough"),
  ],
};
