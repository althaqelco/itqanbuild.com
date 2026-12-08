// AI Crawler / Agent Simulator — fetches the LIVE site with each bot's real
// User-Agent string and reports what that bot would actually receive.
// Critical: most AI crawlers do NOT execute JavaScript, so we assert that the
// content, JSON-LD and speakable markers exist in the RAW server HTML.

// Target: the live site by default. To audit a local build before deploying:
//   npx next build && npx next start -p 4317
//   SIM_BASE=http://localhost:4317 node scripts/ai-crawler-sim.mjs
const BASE = (process.env.SIM_BASE || "https://itqanbuild.com").replace(/\/$/, "");

// Real, current UA strings as published by each operator.
const BOTS = [
  // ── OpenAI / ChatGPT ──
  ["GPTBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot", "OpenAI · فهرسة/تدريب"],
  ["OAI-SearchBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot", "OpenAI · بحث ChatGPT"],
  ["ChatGPT-User", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot", "ChatGPT · جلب حيّ (لحظة الاستشهاد)"],
  // ── Google (AI Overviews / Gemini) ──
  ["Googlebot", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Google · الفهرسة الأساسية"],
  ["Google-Extended", "Mozilla/5.0 (compatible; Google-Extended/1.0; +http://www.google.com/bot.html)", "Google · Gemini/AI Overviews"],
  ["Google-CloudVertexBot", "Mozilla/5.0 (compatible; Google-CloudVertexBot/1.0; +http://www.google.com/bot.html)", "Google · تأريض Vertex"],
  // ── Anthropic / Claude ──
  ["ClaudeBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ClaudeBot/1.0; +claudebot@anthropic.com", "Anthropic · فهرسة"],
  ["Claude-User", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; Claude-User/1.0; +Claude-User@anthropic.com", "Claude · جلب حيّ"],
  ["Claude-SearchBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; Claude-SearchBot/1.0; +Claude-SearchBot@anthropic.com", "Claude · بحث"],
  // ── Perplexity ──
  ["PerplexityBot", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot", "Perplexity · فهرسة"],
  ["Perplexity-User", "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user", "Perplexity · جلب حيّ"],
  // ── Apple / Microsoft / Meta / Amazon ──
  ["Applebot", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)", "Apple · Siri/Spotlight"],
  ["bingbot", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)", "Microsoft · Bing/Copilot"],
  ["meta-externalagent", "meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)", "Meta AI"],
  ["Amazonbot", "Mozilla/5.0 (Linux; like Mac OS X) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/  Mobile Safari/537.36 (compatible; Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot)", "Amazon · Alexa"],
  // ── Others ──
  ["MistralAI-User", "MistralAI-User/1.0", "Mistral · جلب حيّ"],
  ["DuckAssistBot", "Mozilla/5.0 (compatible; DuckAssistBot/1.0; +https://duckduckgo.com/duckassistbot)", "DuckDuckGo AI"],
  ["CCBot", "CCBot/2.0 (https://commoncrawl.org/faq/)", "Common Crawl (مصدر تدريب واسع)"],
];

// Pages that matter most for citation
const PAGES = [
  ["/", "الرئيسية"],
  ["/jeddah/binaa", "صفحة خدمة"],
  ["/blog/villa-build-cost-jeddah", "مقالة تكلفة"],
  ["/prices", "الأسعار"],
  ["/llms.txt", "llms.txt"],
  ["/llms-full.txt", "llms-full.txt"],
];

const TIMEOUT = 20000;

async function fetchAs(url, ua) {
  const t0 = Date.now();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": ua, "Accept-Language": "ar,en;q=0.8" },
      redirect: "follow",
      signal: ctrl.signal,
    });
    const body = await res.text();
    return {
      status: res.status,
      ms: Date.now() - t0,
      type: (res.headers.get("content-type") || "").split(";")[0],
      size: body.length,
      body,
      server: res.headers.get("server") || "",
      xrobots: res.headers.get("x-robots-tag") || "",
    };
  } catch (e) {
    return { status: 0, ms: Date.now() - t0, error: e.name === "AbortError" ? "TIMEOUT" : e.message, body: "" };
  } finally {
    clearTimeout(timer);
  }
}

// Does the RAW html (no JS) already contain the substance a bot needs?
function analyze(html) {
  const ld = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  let valid = 0;
  const types = new Set();
  for (const m of ld) {
    try {
      const j = JSON.parse(m[1]);
      valid++;
      for (const n of j["@graph"] || [j]) {
        const t = n["@type"];
        (Array.isArray(t) ? t : [t]).forEach((x) => x && types.add(x));
      }
    } catch {}
  }
  const text = html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return {
    ldValid: valid,
    ldTotal: ld.length,
    types: [...types],
    h1: (html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [, ""])[1].replace(/<[^>]+>/g, "").trim().slice(0, 60),
    speakable: /SpeakableSpecification/.test(html),
    faqAnswers: (html.match(/class="[^"]*faq-answer[^"]*"/g) || []).length,
    faqPage: /"FAQPage"/.test(html),
    llmsLink: /href="\/llms\.txt"/.test(html),
    noindex: /<meta[^>]+name="robots"[^>]+noindex/i.test(html),
    words: text.split(" ").length,
  };
}

console.log("═".repeat(78));
console.log("  محاكي زحف عناكب ووكلاء الذكاء الاصطناعي — " + BASE);
console.log("═".repeat(78));

// ── PHASE 1: every bot hits the homepage ──
console.log("\n▐ المرحلة ١: وصول كل وكيل إلى الصفحة الرئيسية (HTML خام، بلا JS)\n");
console.log(
  "WKL".padEnd(23) + "HTTP".padEnd(6) + "ms".padEnd(7) + "KB".padEnd(7) + "JSON-LD".padEnd(9) + "كلمات".padEnd(8) + "H1"
);
console.log("─".repeat(78));

const results = [];
for (const [name, ua, role] of BOTS) {
  const r = await fetchAs(BASE + "/", ua);
  const a = r.body ? analyze(r.body) : null;
  results.push({ name, role, r, a });
  const ok = r.status === 200;
  console.log(
    name.padEnd(23) +
      String(r.status || r.error).padEnd(6) +
      String(r.ms).padEnd(7) +
      String(Math.round((r.size || 0) / 1024)).padEnd(7) +
      (a ? `${a.ldValid}/${a.ldTotal}` : "-").padEnd(9) +
      String(a ? a.words : "-").padEnd(8) +
      (ok && a ? a.h1 : "❌ " + (r.error || "")).slice(0, 30)
  );
}

// ── PHASE 2: one representative bot across all key pages ──
console.log("\n▐ المرحلة ٢: GPTBot عبر الصفحات المفتاحية\n");
console.log("الصفحة".padEnd(22) + "HTTP".padEnd(6) + "النوع".padEnd(13) + "KB".padEnd(6) + "JSON-LD".padEnd(9) + "speakable".padEnd(11) + "FAQ");
console.log("─".repeat(78));
const gptUA = BOTS[0][1];
const pageResults = [];
for (const [path, label] of PAGES) {
  const r = await fetchAs(BASE + path, gptUA);
  const isTxt = path.endsWith(".txt");
  const a = !isTxt && r.body ? analyze(r.body) : null;
  pageResults.push({ path, label, r, a, isTxt });
  console.log(
    label.padEnd(22) +
      String(r.status || r.error).padEnd(6) +
      (r.type || "-").padEnd(13) +
      String(Math.round((r.size || 0) / 1024)).padEnd(6) +
      (a ? `${a.ldValid}/${a.ldTotal}` : "—").padEnd(9) +
      (a ? (a.speakable ? "✅" : "❌") : "—").padEnd(11) +
      (a ? a.faqAnswers : "—")
  );
}

// ── PHASE 3: robots.txt compliance ──
console.log("\n▐ المرحلة ٣: تطابق robots.txt مع الوكلاء\n");
const robots = await fetchAs(BASE + "/robots.txt", gptUA);
const declared = [...robots.body.matchAll(/User-Agent:\s*(\S+)/gi)].map((m) => m[1]);
const missing = BOTS.map((b) => b[0]).filter(
  (n) => !declared.some((d) => d.toLowerCase() === n.toLowerCase()) && !["Googlebot", "bingbot"].includes(n)
);
console.log(`  robots.txt: HTTP ${robots.status} · وكلاء معلنون: ${declared.length}`);
console.log(`  مسموح للجميع عبر "*": ${/User-Agent:\s*\*/i.test(robots.body) && /Allow:\s*\//.test(robots.body) ? "نعم ✅" : "لا ❌"}`);
console.log(`  Sitemap معلن: ${/Sitemap:/i.test(robots.body) ? "نعم ✅" : "لا ❌"}`);
console.log(`  وكلاء مختبَرون بلا إعلان صريح: ${missing.length ? missing.join(", ") : "لا شيء ✅"}`);

// ── PHASE 4: deep answerability audit (what a NON-JS crawler can actually use) ──
// The phases above only prove a bot gets a 200 with JSON-LD in it. This phase checks
// the things that decide whether an answer engine can *extract and trust* the page:
// content really in the HTML (not zeroed counters / JS-only carousels / streamed
// hidden chunks), schema that matches the visible text, concise answer blocks,
// valid list/table structure, visible authorship and fresh dates.
const DEEP_PAGES = [
  ["/", "الرئيسية"],
  ["/jeddah", "محور جدة"],
  ["/jeddah/binaa", "خدمة"],
  ["/jeddah/rawdah", "حي"],
  ["/blog/villa-build-cost-jeddah", "مقالة حديثة"],
  ["/blog/concrete-types-jeddah", "مقالة أقدم"],
  ["/prices", "الأسعار"],
  ["/about", "من نحن"],
  ["/projects", "المشاريع"],
  ["/contact", "تواصل"],
];

const stripTags = (s) =>
  s
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
const norm = (s) => s.replace(/\s+/g, " ").trim();

function ldNodes(html) {
  const out = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      out.push(...(j["@graph"] || [j]));
    } catch {}
  }
  return out;
}
const typesOf = (n) => [].concat(n["@type"] || []);

function deepAudit(path, html) {
  const nodes = ldNodes(html);
  const byType = (t) => nodes.filter((n) => typesOf(n).includes(t));
  // Reading-order text: everything a linear HTML→text extractor sees BEFORE the
  // streamed `<div hidden id="S:n">` chunks React appends after the footer.
  const firstHidden = html.search(/<div hidden id="S:\d+">/);
  const inFlow = stripTags(firstHidden === -1 ? html : html.slice(0, firstHidden));
  const allText = stripTags(html);
  const issues = [];
  const facts = {};

  // 1) streamed/hidden chunks = content outside the reading order for non-JS bots
  facts.hiddenChunks = (html.match(/<div hidden id="S:\d+">/g) || []).length;

  // 2) animated counters that SSR as zero ("٠+ مشروع منجز")
  const zero = allText.match(/(?:^|\s)[٠0]\s*\+\s*(مشروع منجز|سنة خبرة|موظف دائم|تقييم إيجابي)/g) || [];
  if (zero.length) issues.push(`عدّادات تظهر صفراً في HTML الخام: ${zero.length}`);

  // 3) reviews declared in schema vs reviews a non-JS bot can read in order
  const org = nodes.find((n) => typesOf(n).includes("LocalBusiness"));
  const reviews = org?.review || [];
  if (path === "/" && reviews.length) {
    const visible = reviews.filter((r) => inFlow.includes(norm(r.reviewBody).slice(0, 60))).length;
    facts.reviews = `${visible}/${reviews.length}`;
    if (visible < reviews.length) issues.push(`تقييمات في Schema غير مقروءة في الصفحة: ${reviews.length - visible}/${reviews.length}`);
  }

  // 4) FAQPage answers must exist as visible text + carry the speakable class
  const faq = byType("FAQPage")[0];
  const faqCount = faq?.mainEntity?.length || 0;
  const faqDom = (html.match(/class="[^"]*\bfaq-answer\b[^"]*"/g) || []).length;
  facts.faq = `${faqDom}/${faqCount}`;
  if (faqCount) {
    const missing = faq.mainEntity.filter((q) => !allText.includes(norm(q.acceptedAnswer.text).slice(0, 50))).length;
    if (missing) issues.push(`إجابات FAQ في Schema بلا نص ظاهر: ${missing}`);
    if (faqDom < faqCount) issues.push(`إجابات بلا .faq-answer: ${faqCount - faqDom}`);
  }

  // 5) every speakable selector must resolve to a real element
  for (const n of nodes) {
    const sel = n.speakable?.cssSelector;
    if (!sel) continue;
    for (const c of [].concat(sel)) {
      const ok = c.startsWith(".")
        ? new RegExp(`class="[^"]*\\b${c.slice(1)}\\b[^"]*"`).test(html)
        : new RegExp(`<${c}[\\s>]`).test(html);
      if (!ok) issues.push(`محدِّد speakable لا يطابق أي عنصر: ${c}`);
    }
  }

  // 6) concise answer block near the top — `.ai-tldr` on pages, `.article-lead`
  //    (the first paragraph, ≥ 15 words) on articles
  facts.tldr = (html.match(/class="[^"]*\bai-tldr\b[^"]*"/g) || []).length;
  const lead = html.match(/<p class="article-lead">([\s\S]*?)<\/p>/);
  if (lead) {
    facts.tldr = 1;
    const words = stripTags(lead[1]).split(/\s+/).filter(Boolean).length;
    if (words < 15) issues.push(`فقرة الافتتاح (.article-lead) قصيرة جداً: ${words} كلمة`);
  } else if (!facts.tldr) issues.push("لا يوجد صندوق إجابة مختصرة (.ai-tldr / .article-lead)");

  // 7) list integrity inside article bodies (<li> must live in <ul>/<ol>)
  const art = html.match(/<article class="prose-article[^"]*">([\s\S]*?)<\/article>/);
  if (art) {
    const li = (art[1].match(/<li[\s>]/g) || []).length;
    const lists = (art[1].match(/<(ul|ol)[\s>]/g) || []).length;
    facts.lists = `${lists} قائمة/${li} عنصر`;
    if (li && !lists) issues.push(`عناصر <li> بلا <ul> في نص المقالة: ${li}`);
    // raw markdown markers leaking into the rendered text (unsupported syntax)
    const raw = (art[1].match(/<p[^>]*>\s*(#{2,4}\s|&gt;\s|\d{1,2}\.\s)/g) || []).length;
    if (raw) issues.push(`علامات Markdown خام ظاهرة في النص (####، >، ١.): ${raw}`);
  }

  // 8) articles: visible author + both dates + dateModified
  const post = byType("BlogPosting")[0];
  if (post) {
    const authorRef = post.author?.["@id"];
    const author = nodes.find((n) => n["@id"] === authorRef);
    const main = html.match(/<main[\s\S]*?<\/main>/)?.[0] || "";
    const lastName = author?.familyName || "";
    if (lastName && !stripTags(main).includes(lastName)) issues.push("اسم الكاتب في Schema غير ظاهر في الصفحة");
    facts.times = (main.match(/<time /g) || []).length;
    facts.headingIds = (main.match(/<h2 id="/g) || []).length;
    if (!facts.headingIds) issues.push("عناوين المقالة بلا id (لا روابط عميقة للفقرات)");
  }

  // 9) HowTo step URLs must resolve to real anchors
  const howto = byType("HowTo")[0];
  if (howto) {
    const dead = howto.step.filter((st) => st.url?.includes("#") && !html.includes(`id="${st.url.split("#")[1]}"`)).length;
    if (dead) issues.push(`روابط خطوات HowTo بلا مرساة في الصفحة: ${dead}/${howto.step.length}`);
  }

  // 10) question-shaped headings (how answer engines chunk + match queries)
  const heads = [...html.matchAll(/<(h2|h3)[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => stripTags(m[2]));
  facts.qHeads = heads.filter((h) => /؟|^(كم|ما |ماذا|هل|كيف|متى|لماذا|أين)/.test(h)).length;
  facts.tables = (html.match(/<table/g) || []).length;

  // 11) freshness: newest dateModified on the page, in days
  const dates = nodes.map((n) => n.dateModified).filter(Boolean).sort();
  if (dates.length) {
    facts.age = Math.round((Date.now() - new Date(dates[dates.length - 1]).getTime()) / 864e5);
    if (facts.age > 90) issues.push(`dateModified أقدم من ٩٠ يوماً (${facts.age} يوم)`);
  } else issues.push("لا يوجد dateModified في Schema");

  // 12) fabricated-looking publication dates (older than the site itself)
  const pub = nodes.map((n) => n.datePublished).filter(Boolean).sort()[0];
  if (pub && pub < "2025-01-01") issues.push(`datePublished غير واقعي: ${pub}`);

  return { issues, facts };
}

console.log("\n▐ المرحلة ٤: تدقيق قابلية الاستخراج والاستشهاد (HTML خام، بلا JS)\n");
console.log(
  "الصفحة".padEnd(15) + "ai-tldr".padEnd(9) + "FAQ".padEnd(8) + "أسئلة".padEnd(7) + "جداول".padEnd(7) + "مخفي".padEnd(6) + "عمر".padEnd(6) + "مشكلات"
);
console.log("─".repeat(78));
const deepResults = [];
for (const [path, label] of DEEP_PAGES) {
  const r = await fetchAs(BASE + path, gptUA);
  if (r.status !== 200) {
    deepResults.push({ path, label, issues: [`HTTP ${r.status || r.error}`], facts: {} });
    console.log(label.padEnd(15) + `❌ HTTP ${r.status || r.error}`);
    continue;
  }
  const d = deepAudit(path, r.body);
  deepResults.push({ path, label, ...d });
  const f = d.facts;
  console.log(
    label.padEnd(15) +
      String(f.tldr).padEnd(9) +
      String(f.faq).padEnd(8) +
      String(f.qHeads).padEnd(7) +
      String(f.tables).padEnd(7) +
      String(f.hiddenChunks).padEnd(6) +
      String(f.age ?? "—").padEnd(6) +
      (d.issues.length ? `⚠ ${d.issues.length}` : "✅")
  );
}
for (const d of deepResults) {
  if (!d.issues.length) continue;
  console.log(`\n  ${d.label} (${d.path})`);
  for (const i of d.issues) console.log(`    • ${i}`);
}

// Machine-readable endpoints for agents
console.log("\n  نقاط القراءة الآلية:");
const llms = await fetchAs(BASE + "/llms.txt", gptUA);
const llmsFull = await fetchAs(BASE + "/llms-full.txt", gptUA);
const mdTwin = await fetchAs(BASE + "/blog/villa-build-cost-jeddah.md", gptUA);
const mdOk = mdTwin.status === 200 && /markdown|text\/plain/.test(mdTwin.type || "") && /^#\s/m.test(mdTwin.body);
console.log(`    llms.txt: ${llms.status} · روابط: ${(llms.body.match(/\]\(/g) || []).length} · روابط Markdown: ${(llms.body.match(/\.md\)/g) || []).length}`);
console.log(`    llms-full.txt: ${llmsFull.status} · ${Math.round((llmsFull.size || 0) / 1024)} KB`);
console.log(`    نسخة Markdown للمقالة (/blog/<slug>.md): ${mdOk ? "✅ " + Math.round(mdTwin.size / 1024) + " KB" : "❌ " + (mdTwin.status || mdTwin.error)}`);
const totalIssues = deepResults.reduce((s, d) => s + d.issues.length, 0) + (mdOk ? 0 : 1);

// ── SUMMARY ──
const okCount = results.filter((x) => x.r.status === 200).length;
const blocked = results.filter((x) => x.r.status !== 200);
const home = results.find((x) => x.a)?.a;
console.log("\n" + "═".repeat(78));
console.log("  الخلاصة");
console.log("═".repeat(78));
console.log(`  وكلاء نجحوا (200): ${okCount}/${BOTS.length}`);
if (blocked.length) console.log(`  ⚠ محجوبون/فشلوا: ${blocked.map((b) => `${b.name}(${b.r.status || b.r.error})`).join(", ")}`);
console.log(`  متوسط الاستجابة: ${Math.round(results.reduce((s, x) => s + x.r.ms, 0) / results.length)} ms`);
if (home) {
  console.log(`  المحتوى في HTML الخام بلا JS: ${home.words} كلمة ✅ (العناكب لا تنفّذ JS)`);
  console.log(`  أنواع Schema على الرئيسية: ${home.types.join(", ")}`);
  console.log(`  speakable=${home.speakable ? "✅" : "❌"} · faq-answer=${home.faqAnswers} · FAQPage=${home.faqPage ? "✅" : "❌"} · llms-link=${home.llmsLink ? "✅" : "❌"} · noindex=${home.noindex ? "⚠ نعم" : "لا ✅"}`);
}
const pagesOk = pageResults.filter((p) => p.r.status === 200).length;
console.log(`  صفحات مفتاحية متاحة: ${pagesOk}/${PAGES.length}`);
console.log(`  مشكلات قابلية الاستخراج (المرحلة ٤): ${totalIssues === 0 ? "لا شيء ✅" : "⚠ " + totalIssues}`);
console.log("═".repeat(78));
