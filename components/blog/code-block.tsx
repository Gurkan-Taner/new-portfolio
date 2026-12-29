import { bundledLanguages, codeToHtml } from "shiki";

import { tuiTheme } from "@/lib/shiki-theme";

/** Coloré au build : ni Shiki ni le code source n'arrivent dans le bundle. */
export default async function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const html = await codeToHtml(code, {
    lang: lang && lang in bundledLanguages ? lang : "text",
    theme: tuiTheme,
    transformers: [
      {
        // <pre> défile horizontalement : il doit être atteignable au clavier
        pre(node) {
          node.properties.tabindex = "0";
          node.properties.role = "region";
          node.properties["aria-label"] = lang ? `Code ${lang}` : "Code";
        },
      },
    ],
  });

  return (
    <div className="md-code">
      {lang && (
        <p className="md-code-lang" aria-hidden="true">
          {lang}
        </p>
      )}
      <div dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}
