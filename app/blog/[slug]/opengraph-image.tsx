import { ImageResponse } from "next/og";

import { DATA } from "@/data/resume";
import { getPost, getPosts } from "@/lib/blog";
import { OG, OgWindow, ogFonts, ogSize } from "@/lib/og";

export const alt = "Article du blog de Gurkan Taner";
export const size = ogSize;
export const contentType = "image/png";

export const dynamicParams = false;

export function generateStaticParams() {
  return getPosts().map((post) => ({ slug: post.slug }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);

  return new ImageResponse(
    (
      <OgWindow title={`less ${slug}.md`} cmd="gurkan-taner.fr/blog">
        <div style={{ fontSize: 34, color: OG.cyan }}>
          {post ? `${post.category}, ${post.dateLabel}, ${post.readTime} de lecture` : "Blog"}
        </div>
        <div
          style={{
            // Au-delà de 50 caractères, le titre déborderait sur la signature
            fontSize: (post?.title.length ?? 0) > 50 ? 72 : 92,
            lineHeight: 0.95,
            color: OG.yellow,
            marginTop: 18,
            maxWidth: 960,
          }}
        >
          {/* Pas de coupure de ligne juste après un « / » (CI/CD) */}
          {(post?.title ?? "Article").replace(/\//g, "/\u2060")}
        </div>
        <div style={{ fontSize: 36, color: OG.fg, marginTop: "auto" }}>
          {`${DATA.name}, software engineer freelance`}
        </div>
      </OgWindow>
    ),
    { ...size, fonts: await ogFonts() }
  );
}
