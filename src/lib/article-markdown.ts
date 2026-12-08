// ═══════════════════════════════════════════════════════════════════
// 📝 Article markdown → block model
//
// Posts (src/content/posts/*.ts) are written in a small markdown subset. This
// parser turns that text into typed blocks so the page can emit VALID, semantic
// HTML — which is what answer engines parse:
//   • `- ` items grouped into one <ul>      (were bare <li> with no parent)
//   • `1. ` / `١. ` items grouped into <ol>  (were plain paragraphs)
//   • `#### ` → <h4>, `> ` → <blockquote>    (were printed with the raw markers)
//   • every `## ` gets a stable id           (deep links + table of contents)
// Pure functions, no React — also used to build the table of contents.
// ═══════════════════════════════════════════════════════════════════

export type ArticleBlock =
  | { type: "h2"; text: string; id: string }
  | { type: "h3" | "h4"; text: string }
  /** Short colon-terminated sub-label ("العيوب:") — bold paragraph, not a heading. */
  | { type: "label"; text: string }
  | { type: "p"; text: string; lead?: boolean }
  | { type: "quote"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: { value: number; text: string }[]; arabicDigits: boolean }
  | { type: "table"; header: string[]; rows: string[][] }
  | { type: "img"; alt: string; src: string };

const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toNumber = (s: string) =>
  parseInt(s.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d))), 10);

/** Strip inline markdown so a heading can be used as plain text (TOC, ids). */
export function plainText(md: string): string {
  return md
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .trim();
}

/** Readable Arabic anchor ids: "تكلفة العظم بالمواد" → "تكلفة-العظم-بالمواد". */
function makeId(text: string, used: Set<string>): string {
  const base =
    plainText(text)
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .trim()
      .replace(/\s+/g, "-")
      .slice(0, 60) || "section";
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  used.add(id);
  return id;
}

const isLabel = (heading: string) =>
  /[:：]\s*$/.test(heading) && heading.replace(/[:：]\s*$/, "").trim().split(/\s+/).length <= 3;

export function parseArticle(md: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  const usedIds = new Set<string>();
  let tableRows: string[][] = [];
  let leadAssigned = false;

  const flushTable = () => {
    if (tableRows.length >= 2) {
      blocks.push({ type: "table", header: tableRows[0], rows: tableRows.slice(2) }); // [1] = separator
    }
    tableRows = [];
  };
  const last = () => blocks[blocks.length - 1];

  for (const raw of md.trim().split("\n")) {
    const line = raw.trim();

    if (line.startsWith("|")) {
      tableRows.push(line.split("|").filter(Boolean).map((c) => c.trim()));
      continue;
    }
    if (tableRows.length > 0) flushTable();
    if (!line) continue; // blank lines never close a list — the next non-list line does

    const img = line.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
    if (img) {
      blocks.push({ type: "img", alt: img[1], src: img[2] });
      continue;
    }

    if (line.startsWith("#### ") || line.startsWith("### ")) {
      const level = line.startsWith("#### ") ? "h4" : "h3";
      const text = line.slice(level === "h4" ? 5 : 4).trim();
      blocks.push(isLabel(text) ? { type: "label", text } : { type: level, text });
      continue;
    }
    if (line.startsWith("## ")) {
      const text = line.slice(3).trim();
      blocks.push({ type: "h2", text, id: makeId(text, usedIds) });
      continue;
    }

    if (line.startsWith("- ")) {
      const prev = last();
      if (prev?.type === "ul") prev.items.push(line.slice(2).trim());
      else blocks.push({ type: "ul", items: [line.slice(2).trim()] });
      continue;
    }

    const ordered = line.match(/^([0-9]{1,2}|[٠-٩]{1,2})[.)]\s+(.*)$/);
    if (ordered) {
      const item = { value: toNumber(ordered[1]), text: ordered[2].trim() };
      const prev = last();
      if (prev?.type === "ol") prev.items.push(item);
      else blocks.push({ type: "ol", items: [item], arabicDigits: /[٠-٩]/.test(ordered[1]) });
      continue;
    }

    if (line.startsWith("> ")) {
      const prev = last();
      if (prev?.type === "quote") prev.text += ` ${line.slice(2).trim()}`;
      else blocks.push({ type: "quote", text: line.slice(2).trim() });
      continue;
    }

    // First real paragraph = the article's lead (speakable / answer-engine target).
    blocks.push(leadAssigned ? { type: "p", text: line } : { type: "p", text: line, lead: true });
    leadAssigned = true;
  }
  if (tableRows.length > 0) flushTable();
  return blocks;
}

export interface TocEntry {
  id: string;
  text: string;
}

export function tableOfContents(blocks: ArticleBlock[]): TocEntry[] {
  return blocks.flatMap((b) => (b.type === "h2" ? [{ id: b.id, text: plainText(b.text) }] : []));
}
