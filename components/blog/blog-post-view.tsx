import Link from "next/link";

import Markdown from "@/components/blog/markdown";
import QuitKey from "@/components/blog/quit-key";
import Footer from "@/components/tui/footer";
import Window from "@/components/tui/window";
import { DATA } from "@/data/resume";
import type { BlogPost } from "@/lib/blog";

export default function BlogPostView({ post }: { post: BlogPost }) {
  return (
    <main className="mx-auto max-w-[56rem] px-4 md:px-8 pt-16 md:pt-20 flex flex-col gap-16">
      <QuitKey />
      <Window as="article" title={`less ${post.slug}.md`} titleAs="p">
        <Link
          href="/blog"
          aria-keyshortcuts="q"
          className="ui text-xl text-fg-dim hover:text-cyan inline-block mb-8"
        >
          ← Retour au blog
        </Link>

        <header className="mb-10">
          <p className="ui text-xl text-cyan mb-2">
            {post.category},{" "}
            <time dateTime={post.date}>
              {post.dateLabel}
            </time>
            , {post.readTime} de lecture, par{" "}
            <Link href="/" rel="author" className="underline underline-offset-4 hover:text-yellow">
              {DATA.name}
            </Link>
          </p>
          <h1 className="ui text-5xl md:text-6xl leading-[0.95] text-yellow text-balance">
            {post.title}
          </h1>
        </header>

        <Markdown post={post} />

        <footer className="mt-12 pt-6 border-t-2 border-fg-dim flex flex-wrap items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-x-4 ui text-xl text-fg-dim">
            {post.tags.map((tag) => (
              <li key={tag}>#{tag}</li>
            ))}
          </ul>
          <p className="ui text-xl bg-fg text-ink px-2" aria-hidden="true">
            (END) q pour revenir au blog
          </p>
        </footer>
      </Window>
      <Footer />
    </main>
  );
}
