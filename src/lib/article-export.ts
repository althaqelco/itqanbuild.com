// ═══════════════════════════════════════════════════════════════════
// 📤 Article → clean markdown ("markdown twin")
//
// Each published post is also served as plain markdown at /blog/<slug>.md
// (see app/blog-md/[slug]/route.ts + the rewrite in next.config.ts). AI agents and
// answer engines get the whole article — title, author, dates, body, FAQs — with
// no navigation, scripts or layout to strip, at a fraction of the HTML's size.
// The twin is a different FORMAT of the same content, never different content.
// ═══════════════════════════════════════════════════════════════════

import { SITE, AUTHOR } from "./constants";
import type { BlogPost } from "./blog-data";

export const articleMarkdownUrl = (slug: string) => `${SITE.url}/blog/${slug}.md`;

export function buildArticleMarkdown(post: BlogPost, content: string): string {
  const pageUrl = `${SITE.url}/blog/${post.slug}`;
  // Site-relative links/images → absolute, so the file stands on its own.
  const body = content.trim().replace(/\]\(\//g, `](${SITE.url}/`);

  const faqs =
    post.faqs && post.faqs.length > 0
      ? [
          "## أسئلة شائعة",
          "",
          ...post.faqs.flatMap((f) => [`### ${f.question}`, "", f.answer, ""]),
        ]
      : [];

  return [
    `# ${post.h1}`,
    "",
    `> ${post.description}`,
    "",
    `- الرابط الأصلي: ${pageUrl}`,
    `- الكاتب: ${AUTHOR.name} — ${AUTHOR.jobTitle}، ${SITE.name}`,
    `- تاريخ النشر: ${post.date}`,
    `- آخر تحديث: ${post.dateModified ?? post.date}`,
    `- التصنيف: ${post.category}`,
    "",
    "---",
    "",
    body,
    "",
    ...faqs,
    "---",
    "",
    `المصدر: ${SITE.name} (${SITE.url}) — مقاول عام في ${SITE.address.city}. للاستفسار: ${SITE.phone}`,
    "",
  ].join("\n");
}
