// /llms.txt — curated index for AI search engines (llmstxt.org convention).
// Generated from the live data so service/district/blog links can never drift.
import {
  SITE,
  SERVICES_LIST,
  DISTRICTS_LIST,
  SERVICE_PRICE_RANGE,
  LAST_CONTENT_UPDATE,
} from "@/lib/constants";
import { getPublishedPosts } from "@/lib/blog-data";
import { articleMarkdownUrl } from "@/lib/article-export";

export const dynamic = "force-static";

export function GET() {
  const u = SITE.url;
  const L: string[] = [];

  L.push(`# ${SITE.name} (${SITE.nameEn})`);
  L.push("");
  L.push(
    `> مقاول جدة المعتمد منذ ${SITE.foundedYear} — شركة مقاولات مرخّصة (سجل تجاري ${SITE.crNumber}، ` +
      `رقم ضريبي ${SITE.vatNumber}) متخصّصة في الترميم وبناء الفلل والعمارات والأسفلت والشبوك والهناجر ` +
      `والملاحق والتشطيبات في جميع أحياء جدة. ${SITE.yearsExperience}+ سنة خبرة، ` +
      `${SITE.projectsCompleted}+ مشروع منجز، ضمان مكتوب يصل إلى 10 سنوات. ` +
      `ساعات العمل: ${SITE.openingHours.display}. الهاتف/واتساب: ${SITE.phone}. الموقع: ${u}`
  );
  L.push("");

  // Key facts as a plain list — the fields an assistant needs to answer
  // "who are they / where / when open / how to reach" without opening another page.
  L.push("## حقائق أساسية (Key Facts)");
  L.push(`- الاسم: ${SITE.name} (${SITE.nameEn}) — مقاول عام`);
  L.push(`- العنوان: ${SITE.address.street}، ${SITE.address.district}، ${SITE.address.city} ${SITE.address.postalCode}، المملكة العربية السعودية`);
  L.push(`- الهاتف وواتساب: ${SITE.phone} · البريد: ${SITE.email}`);
  L.push(`- ساعات العمل: ${SITE.openingHours.display}`);
  L.push(`- السجل التجاري: ${SITE.crNumber} · الرقم الضريبي: ${SITE.vatNumber}`);
  L.push(`- منطقة الخدمة: مدينة جدة — ${DISTRICTS_LIST.map((d) => d.name).join("، ")} وباقي الأحياء`);
  L.push("");

  L.push("## الخدمات (Services in Jeddah)");
  for (const s of SERVICES_LIST) {
    const p = SERVICE_PRICE_RANGE[s.key];
    const price = p ? ` — ${p.low}–${p.high} ${s.priceUnit}` : " — حسب المشروع";
    L.push(`- [${s.h1.split("—")[0].trim()}](${u}/jeddah/${s.slug}): ${s.tldr.scope}${price}`);
  }
  L.push("");

  L.push("## مناطق الخدمة (Service Districts in Jeddah)");
  for (const d of DISTRICTS_LIST) {
    const label = d.name.includes("جدة") ? `مقاول ${d.name}` : `مقاول ${d.name} جدة`;
    L.push(`- [${label}](${u}/jeddah/${d.slug}): ${d.projectsCount}+ مشروع — ${d.soilNote}`);
  }
  L.push("");

  L.push("## الأسعار والمشاريع (Pricing & Projects)");
  L.push(`- [أسعار المقاولات في جدة ٢٠٢٦ — جدول شامل](${u}/prices)`);
  L.push(`- [معرض المشاريع المنجزة](${u}/projects)`);
  L.push("");

  // Articles link to their MARKDOWN twins (/blog/<slug>.md): the full text with no
  // layout to strip. The HTML page is the same URL without ".md".
  const posts = getPublishedPosts();
  const pillars = posts.filter((b) => b.tier === "pillar");
  const others = posts.filter((b) => b.tier !== "pillar");

  L.push("## أدلة المعرفة (Knowledge Guides — markdown)");
  for (const p of pillars) {
    L.push(`- [${p.h1}](${articleMarkdownUrl(p.slug)}): ${p.description}`);
  }
  L.push("");

  L.push("## مراجع (References)");
  L.push(`- [من نحن — الترخيص والفريق الهندسي](${u}/about)`);
  L.push(`- [تواصل / طلب عرض سعر مجاني](${u}/contact)`);
  L.push(`- [المدونة — ${posts.length} مقالة متخصّصة](${u}/blog)`);
  L.push(`- [النص الكامل للاستشهاد (llms-full)](${u}/llms-full.txt)`);
  L.push(`- [خريطة الموقع XML](${u}/sitemap.xml)`);
  L.push("");
  // llmstxt.org: "Optional" = secondary links a model may skip when context is tight.
  L.push("## Optional");
  for (const p of others) {
    L.push(`- [${p.h1}](${articleMarkdownUrl(p.slug)})`);
  }
  L.push("");
  L.push(`<!-- آخر تحديث: ${LAST_CONTENT_UPDATE} · مُولّد لمحرّكات بحث الذكاء الاصطناعي (AEO) -->`);

  return new Response(L.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
