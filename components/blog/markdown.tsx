import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

import CodeBlock from "@/components/blog/code-block";
import type { BlogPost } from "@/lib/blog";

const marker = (text: string) => (
  <span className="text-fg-dim" aria-hidden="true">
    {text}{" "}
  </span>
);

function components(images: BlogPost["images"]): Components {
  const image = ({ src, alt }: { src: string; alt: string }) => {
    const size = images[src];
    return (
      <img
        src={src}
        alt={alt}
        width={size?.width}
        height={size?.height}
        className={size?.svg ? "md-svg" : undefined}
        loading="lazy"
        decoding="async"
      />
    );
  };

  return {
    // Le titre de la page est le seul h1
    h1: ({ node, children, ...props }) => (
      <h2 {...props}>
        {marker("##")}
        {children}
      </h2>
    ),
    h2: ({ node, children, ...props }) => (
      <h2 {...props}>
        {/* pas de « ## » devant le titre des notes de bas de page */}
        {props.id !== "footnote-label" && marker("##")}
        {children}
      </h2>
    ),
    h3: ({ node, children, ...props }) => (
      <h3 {...props}>
        {marker("###")}
        {children}
      </h3>
    ),
    img: ({ src, alt }) => image({ src: String(src), alt: alt ?? "" }),
    // Une image seule sur sa ligne devient une figure légendée
    p: ({ node, children }) => {
      const [child, ...rest] = node?.children ?? [];
      if (rest.length || child?.type !== "element" || child.tagName !== "img") {
        return <p>{children}</p>;
      }
      const src = String(child.properties.src);
      const alt = String(child.properties.alt ?? "");
      return (
        <figure>
          {image({ src, alt })}
          {/* Déjà lue par les lecteurs d'écran via le texte alternatif */}
          {alt && <figcaption aria-hidden="true">{alt}</figcaption>}
        </figure>
      );
    },
    pre: ({ node }) => {
      const code = node?.children[0];
      if (code?.type !== "element") return null;
      const className = String(code.properties.className ?? "");
      return (
        <CodeBlock
          code={code.children
            .map((c) => (c.type === "text" ? c.value : ""))
            .join("")
            .replace(/\n$/, "")}
          lang={className.match(/language-(\S+)/)?.[1]}
        />
      );
    },
    table: ({ node, ...props }) => (
      <div className="md-table" tabIndex={0} role="region" aria-label="Tableau">
        <table {...props} />
      </div>
    ),
  };
}

/** Rendu côté serveur uniquement. Le HTML brut du Markdown est ignoré. */
export default function Markdown({ post }: { post: BlogPost }) {
  return (
    <div className="md">
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug]}
        remarkRehypeOptions={{ footnoteLabel: "Notes", footnoteBackLabel: "Retour au texte" }}
        components={components(post.images)}
      >
        {post.body}
      </ReactMarkdown>
    </div>
  );
}
