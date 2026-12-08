import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArrowRight, Clock, Calendar } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import { SITE, AUTHOR, SERVICES, WHATSAPP_URL, toOgImage } from "@/lib/constants";
import { getPublishedPosts, BLOG_POST_SERVICE, type BlogPost } from "@/lib/blog-data";
import { POSTS_CONTENT } from "@/content/posts";
import { parseArticle, tableOfContents, type ArticleBlock } from "@/lib/article-markdown";

export const revalidate = 3600;

export function generateStaticParams() {
  // Scheduled (future-dated) posts are not prebuilt. Once their date arrives the
  // page is generated on first request and the ISR window refreshes the listing.
  return getPublishedPosts().map((p) => ({ slug: p.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPosts().find((p) => p.slug === slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: {
      canonical: `${SITE.url}/blog/${slug}`,
      // Clean markdown twin for AI agents / answer engines (see app/blog-md/[slug]/route.ts)
      types: { "text/markdown": `${SITE.url}/blog/${slug}.md` },
    },
    authors: [{ name: AUTHOR.name, url: `${SITE.url}${AUTHOR.profilePath}` }],
    openGraph: {
      type: "article",
      title: post.h1,
      description: post.description,
      images: [
        {
          url: toOgImage(post.image),
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: post.imageAlt,
        },
      ],
      publishedTime: post.date,
      modifiedTime: post.dateModified ?? post.date,
      authors: [AUTHOR.name],
      tags: [post.category, "مقاول جدة", "مقاولات السعودية"],
    },
    twitter: {
      card: "summary_large_image",
      title: post.h1,
      description: post.description,
      images: [toOgImage(post.image)],
    },
  };
}

// Parse inline markdown: [label](url) links (internal → next/link) + **bold**
function processInline(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const tokenRe = /\[([^\]]+)\]\(([^)]+)\)|\*\*(.+?)\*\*/g;
  let last = 0;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] !== undefined) {
      const label = m[1];
      const href = m[2];
      out.push(
        href.startsWith("/") ? (
          <Link key={i} href={href} className="article-link">
            {label}
          </Link>
        ) : (
          <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="article-link">
            {label}
          </a>
        )
      );
    } else {
      out.push(<strong key={i}>{m[3]}</strong>);
    }
    last = m.index + m[0].length;
    i++;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

// Blocks → semantic HTML. Lists are real <ul>/<ol>, every h2 carries an id, the first
// paragraph is the `.article-lead` (speakable target), and the table of contents is
// placed right before the first h2 — all server-rendered, zero client JS.
function renderBlocks(blocks: ArticleBlock[]) {
  const toc = tableOfContents(blocks);
  const firstH2 = blocks.findIndex((b) => b.type === "h2");
  const out: React.ReactNode[] = [];

  blocks.forEach((b, i) => {
    if (i === firstH2 && toc.length >= 3) {
      out.push(
        <nav key="toc" aria-label="محتويات المقال" className="article-toc">
          <p className="article-toc-title">في هذا المقال</p>
          <ol>
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`}>{t.text}</a>
              </li>
            ))}
          </ol>
        </nav>
      );
    }
    switch (b.type) {
      case "h2":
        out.push(<h2 key={i} id={b.id}>{processInline(b.text)}</h2>);
        break;
      case "h3":
        out.push(<h3 key={i}>{processInline(b.text)}</h3>);
        break;
      case "h4":
        out.push(<h4 key={i}>{processInline(b.text)}</h4>);
        break;
      case "label":
        out.push(<p key={i} className="font-bold mt-3 mb-1">{processInline(b.text)}</p>);
        break;
      case "p":
        out.push(
          <p key={i} className={b.lead ? "article-lead" : undefined}>
            {processInline(b.text)}
          </p>
        );
        break;
      case "quote":
        out.push(<blockquote key={i}>{processInline(b.text)}</blockquote>);
        break;
      case "ul":
        out.push(
          <ul key={i}>
            {b.items.map((item, j) => <li key={j}>{processInline(item)}</li>)}
          </ul>
        );
        break;
      case "ol":
        out.push(
          <ol key={i} style={b.arabicDigits ? undefined : { listStyleType: "decimal" }}>
            {b.items.map((item, j) => (
              <li key={j} value={item.value}>{processInline(item.text)}</li>
            ))}
          </ol>
        );
        break;
      case "table":
        out.push(
          <div key={i} className="overflow-x-auto my-4">
            <table>
              <thead>
                <tr>{b.header.map((h, j) => <th key={j} scope="col">{processInline(h)}</th>)}</tr>
              </thead>
              <tbody>
                {b.rows.map((row, ri) => (
                  <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{processInline(cell)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        break;
      case "img":
        out.push(
          <div key={i} className="my-6 overflow-hidden rounded-xl shadow-lg border border-[rgba(248,246,240,0.08)] relative aspect-[16/9]">
            <Image src={b.src} alt={b.alt} fill className="object-cover" sizes="(max-width: 768px) 100vw, 720px" />
          </div>
        );
        break;
    }
  });
  return out;
}

// "٥ أغسطس ٢٠٢٦" — readable Arabic date; the ISO value stays in <time dateTime>.
const formatDateAr = (iso: string) =>
  new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-arab", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));

export default async function BlogArticlePage({ params }: Props) {
  const { slug } = await params;
  // Guarding on the PUBLISHED set is what makes scheduling real: a future-dated
  // post 404s even if someone guesses its URL, instead of leaking early.
  const published = getPublishedPosts();
  const post = published.find((p) => p.slug === slug);
  const content = POSTS_CONTENT[slug];
  if (!post || !content) notFound();

  // Category/tier-aware related posts (spreads link equity beyond the first 3 pillars)
  const related = [...published.filter((p) => p.slug !== slug)]
    .sort((a, b) => {
      const score = (p: BlogPost) =>
        (p.category === post.category ? 2 : 0) + (p.tier === post.tier ? 1 : 0);
      return score(b) - score(a);
    })
    .slice(0, 3);

  // The commercial (money) page this article supports — for in-content internal linking
  const relatedService = SERVICES[BLOG_POST_SERVICE[slug]];

  const blocks = parseArticle(content);
  const hasFaqs = Boolean(post.faqs && post.faqs.length > 0);
  const modified = post.dateModified ?? post.date;
  const wasUpdated = modified !== post.date;

  const pageUrl = `${SITE.url}/blog/${slug}`;
  const articleSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": `${pageUrl}/#webpage`,
        url: pageUrl,
        name: post.title,
        description: post.description,
        isPartOf: { "@id": `${SITE.url}/#website` },
        breadcrumb: { "@id": `${pageUrl}/#breadcrumb` },
        primaryImageOfPage: { "@type": "ImageObject", url: `${SITE.url}${toOgImage(post.image)}` },
        datePublished: post.date,
        dateModified: modified,
        inLanguage: "ar",
      },
      {
        "@type": "BlogPosting",
        "@id": `${pageUrl}/#article`,
        headline: post.h1,
        description: post.description,
        image: [
          `${SITE.url}${toOgImage(post.image)}`,
          `${SITE.url}/images/blog/${post.slug}-body.avif`
        ],
        datePublished: post.date,
        dateModified: modified,
        inLanguage: "ar",
        articleSection: post.category,
        keywords: [post.category, "مقاول جدة", "مقاولات السعودية", post.h1.split("—")[0].trim()],
        wordCount: content.trim().split(/\s+/).length,
        author: { "@id": `${SITE.url}/#engineer` },
        publisher: { "@id": `${SITE.url}/#organization` },
        isPartOf: { "@id": `${pageUrl}/#webpage` },
        mainEntityOfPage: { "@id": `${pageUrl}/#webpage` },
        ...(relatedService
          ? { about: { "@id": `${SITE.url}/jeddah/${relatedService.slug}/#service` } }
          : {}),
        // Speakable = the parts worth reading aloud / quoting: the headline, the lead
        // paragraph and the FAQ answers — not the whole article body.
        speakable: {
          "@type": "SpeakableSpecification",
          cssSelector: ["h1", ".article-lead", ...(hasFaqs ? [".faq-answer"] : [])],
        },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}/#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "الرئيسية", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "المدونة", item: `${SITE.url}/blog` },
          { "@type": "ListItem", position: 3, name: post.h1, item: pageUrl },
        ],
      },
      ...(post.faqs && post.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}/#faq`,
              isPartOf: { "@id": `${pageUrl}/#webpage` },
              inLanguage: "ar",
              mainEntity: post.faqs.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <>
      <Header />
      <main id="main">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />

        {/* Hero */}
        <section className="relative overflow-hidden bg-[var(--color-navy-dark)]" style={{ paddingTop: "7.5rem", paddingBottom: "3.5rem" }}>
          {/* Subtle background glow/mesh instead of stretching the main image as a dark background */}
          <div className="absolute inset-0 opacity-15" style={{ background: "radial-gradient(circle at 80% 20%, var(--color-gold) 0%, transparent 50%)" }} />
          <div className="relative z-10 container-wide px-4 md:px-6">
            <Link href="/blog" className="inline-flex items-center gap-1 text-xs mb-6 hover:opacity-100 transition-opacity" style={{ color: "rgba(248,246,240,0.55)" }}>
              <ArrowRight className="w-3 h-3" /> العودة للمدونة
            </Link>
            
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-7">
                <span className="gold-accent" />
                <h1 className="text-2xl md:text-3.5xl font-extrabold mb-4 leading-snug" style={{ color: "var(--color-pearl)", fontSize: "clamp(1.5rem, 4vw, 2.25rem)" }}>
                  {post.h1}
                </h1>
                {/* Visible byline — must match BlogPosting.author (#engineer) in the JSON-LD */}
                <div className="flex items-center gap-3 mb-4">
                  <Image
                    src={AUTHOR.image}
                    alt={AUTHOR.name}
                    width={40}
                    height={40}
                    className="rounded-full shrink-0"
                  />
                  <p className="text-xs leading-relaxed" style={{ color: "rgba(248,246,240,0.75)" }}>
                    بقلم{" "}
                    <Link href={AUTHOR.profilePath} rel="author" className="font-bold underline underline-offset-2" style={{ color: "var(--color-pearl)" }}>
                      {AUTHOR.shortName}
                    </Link>
                    <span className="block" style={{ color: "rgba(248,246,240,0.55)" }}>
                      {AUTHOR.jobTitle} — {SITE.name}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs flex-wrap" style={{ color: "rgba(248,246,240,0.6)" }}>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    نُشر: <time dateTime={post.date}>{formatDateAr(post.date)}</time>
                  </span>
                  {wasUpdated && (
                    <span>
                      آخر تحديث: <time dateTime={modified}>{formatDateAr(modified)}</time>
                    </span>
                  )}
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{post.readTime}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold" style={{ background: "rgba(212,175,55,0.15)", color: "var(--color-gold)" }}>
                    {post.category}
                  </span>
                </div>
              </div>
              <div className="md:col-span-5 w-full">
                <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden shadow-2xl border-2 border-[rgba(212,175,55,0.25)] bg-[rgba(10,25,47,0.5)]">
                  <Image
                    src={post.image}
                    alt={post.imageAlt}
                    fill
                    priority
                    fetchPriority="high"
                    quality={75}
                    className="object-cover hover:scale-102 transition-transform duration-700"
                    sizes="(max-width: 768px) 100vw, 450px"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Content */}
        <section className="section-padding">
          <div className="container-wide" style={{ maxWidth: "720px" }}>
            <article className="prose-article">{renderBlocks(blocks)}</article>

            {/* On-page FAQ — visible + emitted as FAQPage JSON-LD (AEO / rich results) */}
            {post.faqs && post.faqs.length > 0 && (
              <div className="mt-12">
                <h2 id="faq" className="text-xl font-extrabold mb-5 scroll-mt-24">أسئلة شائعة</h2>
                <div className="space-y-3">
                  {post.faqs.map((f, i) => (
                    <details key={i} className="glass-card p-4 group" {...(i === 0 ? { open: true } : {})}>
                      <summary className="font-bold cursor-pointer list-none flex items-start justify-between gap-3">
                        <span>{f.question}</span>
                        <span className="text-[var(--color-gold-dark)] shrink-0 transition-transform group-open:rotate-45">+</span>
                      </summary>
                      <p className="faq-answer mt-3 text-sm leading-relaxed" style={{ color: "rgba(10,25,47,0.72)" }}>
                        {f.answer}
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {/* Related Service — contextual internal link to the money page */}
            {relatedService && (
              <Link
                href={`/jeddah/${relatedService.slug}`}
                className="mt-10 glass-card p-5 flex items-start gap-4 group hover:-translate-y-0.5 transition-all"
              >
                <div className="relative w-20 h-20 rounded-xl overflow-hidden shrink-0">
                  <Image src={relatedService.image} alt={relatedService.imageAlt} fill className="object-cover" sizes="80px" />
                </div>
                <div>
                  <span className="text-[11px]" style={{ color: "rgba(10,25,47,0.62)" }}>خدمة ذات صلة في جدة</span>
                  <h3 className="text-base font-bold mb-1 group-hover:text-[var(--color-gold-dark)] transition-colors">
                    {relatedService.h1.split("—")[0].trim()} ←
                  </h3>
                  <p className="text-xs leading-relaxed" style={{ color: "rgba(10,25,47,0.6)" }}>
                    {relatedService.tldr.scope} · {relatedService.tldr.priceRange}
                  </p>
                </div>
              </Link>
            )}

            {/* CTA */}
            <div className="mt-6 p-5 rounded-xl text-center" style={{ background: "var(--color-navy)" }}>
              <p className="text-base font-bold mb-3" style={{ color: "var(--color-pearl)" }}>هل تحتاج استشارة مجانية؟</p>
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-gold">تواصل عبر واتساب</a>
            </div>
          </div>
        </section>

        {/* Related */}
        <section className="section-padding bg-section-alt">
          <div className="container-wide">
            <h2 className="text-xl font-extrabold mb-6 text-center">مقالات ذات صلة</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {related.map((r) => (
                <Link key={r.slug} href={`/blog/${r.slug}`} className="glass-card overflow-hidden group hover:-translate-y-1 transition-all duration-300">
                  <div className="relative h-36 overflow-hidden">
                    <Image src={r.image} alt={r.imageAlt} fill className="object-cover group-hover:scale-105 transition-transform duration-500" sizes="33vw" />
                  </div>
                  <div className="p-3.5">
                    <h3 className="text-[0.85rem] font-bold leading-relaxed">{r.h1}</h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
      <FloatingWhatsApp />
    </>
  );
}
