import "server-only";

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cache } from "react";
import { imageSize } from "image-size";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { parse as parseYaml } from "yaml";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  /** AAAA-MM-JJ */
  date: string;
  /** « 12 mars 2026 » */
  dateLabel: string;
  category: string;
  tags: string[];
  draft: boolean;
  /** Corps Markdown, sans l'en-tête */
  body: string;
  words: number;
  readTime: string;
  /** Dimensions des images locales, par URL */
  images: Record<string, { width: number; height: number; svg: boolean }>;
};

type Node = {
  type: string;
  value?: string;
  url?: string;
  identifier?: string;
  children?: Node[];
  position?: { start: { offset?: number }; end: { offset?: number } };
};

const BLOG_DIR = join(process.cwd(), "content/blog");
const FIELDS = ["title", "excerpt", "date", "category", "tags", "draft"];
const dateFormat = new Intl.DateTimeFormat("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function parseMarkdown(body: string) {
  const nodes: Node[] = [];
  const walk = (node: Node) => {
    nodes.push(node);
    node.children?.forEach(walk);
  };
  walk(unified().use(remarkParse).use(remarkGfm).parse(body) as Node);
  return nodes;
}

function parsePost(file: string): BlogPost {
  const fail = (message: string): never => {
    throw new Error(`content/blog/${file} : ${message}`);
  };

  const slug = file.slice(0, -3);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    fail("nom de fichier invalide (minuscules sans accent, mots séparés par des tirets)");
  }

  const source = readFileSync(join(BLOG_DIR, file), "utf8").replace(/^\uFEFF/, "");
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/);
  if (!match) fail("en-tête YAML absent (le fichier doit commencer par ---)");
  const [, header, body] = match!;

  let data: Record<string, unknown> = {};
  try {
    data = parseYaml(header) ?? {};
  } catch (error) {
    fail(`en-tête YAML illisible : ${(error as Error).message}`);
  }

  // Un champ mal orthographié (« drafts ») publierait un brouillon.
  const unknown = Object.keys(data).filter((key) => !FIELDS.includes(key));
  if (unknown.length) fail(`champ inconnu : ${unknown.join(", ")}`);

  const text = (key: string, max = Infinity) => {
    const value = data[key];
    if (typeof value !== "string" || !value.trim()) fail(`champ « ${key} » manquant ou non textuel`);
    if ((value as string).length > max) fail(`champ « ${key} » : ${max} caractères au plus`);
    return (value as string).trim();
  };

  const date = text("date");
  const time = Date.parse(date);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(time) ||
    !new Date(time).toISOString().startsWith(date)
  ) {
    fail(`date invalide « ${date} » (format AAAA-MM-JJ)`);
  }

  const tags = data.tags;
  if (
    !Array.isArray(tags) ||
    tags.length < 1 ||
    tags.length > 5 ||
    !tags.every((tag) => typeof tag === "string" && tag.trim())
  ) {
    fail("champ « tags » : liste de 1 à 5 textes");
  }

  if (data.draft !== undefined && typeof data.draft !== "boolean") {
    fail("champ « draft » : true ou false");
  }

  const words = parseMarkdown(body)
    .map((node) => node.value ?? "")
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;

  return {
    slug,
    title: text("title", 90),
    excerpt: text("excerpt", 200),
    date,
    dateLabel: dateFormat.format(time),
    category: text("category"),
    tags: tags as string[],
    draft: data.draft === true,
    body,
    words,
    readTime: `${Math.max(1, Math.ceil(words / 200))} min`,
    images: {},
  };
}

/** Vérifie que les images locales existent et relève leurs dimensions. */
function readImages(post: BlogPost): BlogPost["images"] {
  const nodes = parseMarkdown(post.body);
  const referenced = new Set(
    nodes.filter((n) => n.type === "imageReference").map((n) => n.identifier)
  );
  const urls = nodes
    .filter((n) => n.type === "image" || (n.type === "definition" && referenced.has(n.identifier)))
    .map((n) => n.url!)
    .filter((url) => !/^(https?:)?\/\//.test(url));

  return Object.fromEntries(
    urls.map((url) => {
      const fail = (message: string): never => {
        throw new Error(`content/blog/${post.slug}.md : image « ${url} » ${message}`);
      };
      if (!url.startsWith("/")) fail(": chemin absolu attendu (/blog-media/…)");
      const path = join(
        /* turbopackIgnore: true */ process.cwd(),
        "public",
        decodeURIComponent(url.split(/[?#]/)[0])
      );
      if (!existsSync(path)) fail("introuvable dans public/");
      const { width, height, type } = imageSize(readFileSync(path));
      return [url, { width, height, svg: type === "svg" }];
    })
  );
}

/** Articles publiés, du plus récent au plus ancien. Brouillons : en dev seulement. */
export const getPosts = cache((): BlogPost[] =>
  readdirSync(BLOG_DIR)
    .filter((file) => file.endsWith(".md"))
    .map(parsePost)
    .filter((post) => !post.draft || process.env.NODE_ENV !== "production")
    .map((post) => ({ ...post, images: readImages(post) }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
);

export const getPost = (slug: string) => getPosts().find((post) => post.slug === slug);

/** Corps Markdown dont les liens et images internes deviennent des URL absolues. */
export function withAbsoluteUrls(body: string, origin: string) {
  return parseMarkdown(body)
    .filter((n) => ["image", "link", "definition"].includes(n.type) && /^\/(?!\/)/.test(n.url ?? ""))
    .reverse() // de la fin vers le début : les positions restent justes
    .reduce((result, node) => {
      const start = node.position!.start.offset!;
      const end = node.position!.end.offset!;
      const raw = result.slice(start, end);
      const at = raw.lastIndexOf(node.url!);
      if (at < 0) return result;
      return result.slice(0, start + at) + origin + result.slice(start + at);
    }, body);
}
