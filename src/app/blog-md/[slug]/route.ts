import { SITE } from "@/lib/constants";
import { getPublishedPosts } from "@/lib/blog-data";
import { POSTS_CONTENT } from "@/content/posts";
import { buildArticleMarkdown } from "@/lib/article-export";

// ═══════════════════════════════════════════════════════════════════
// Markdown twin of a blog post — public URL is /blog/<slug>.md
// (next.config.ts rewrites /blog/:slug.md → /blog-md/:slug).
// Prerendered like the HTML page; scheduled (future-dated) posts 404 here too.
// ═══════════════════════════════════════════════════════════════════

export const dynamic = "force-static";
export const revalidate = 3600;

export function generateStaticParams() {
  return getPublishedPosts().map((p) => ({ slug: p.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPublishedPosts().find((p) => p.slug === slug);
  const content = POSTS_CONTENT[slug];
  if (!post || !content) {
    return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  return new Response(buildArticleMarkdown(post, content), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // Same content as the HTML page → tell search engines which URL is canonical.
      Link: `<${SITE.url}/blog/${slug}>; rel="canonical"`,
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
