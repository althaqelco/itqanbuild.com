import { ClipboardCheck, Banknote, Clock, ShieldCheck } from "lucide-react";

// ═══════════════════════════════════════════════════════════════════
// 📋 Answer boxes — the `.ai-tldr` block every key page opens with.
//
// `.ai-tldr` is one of the three SpeakableSpecification selectors
// (see SPEAKABLE in lib/schema.ts), so a page that declares it MUST render
// one of these. Answer engines lift two things from it:
//   • `answer` — one self-contained sentence that names the entity, the place
//     and the numbers, so it still makes sense quoted out of context.
//   • the <dl> — label/value facts that are trivially extractable.
// Server component, zero client JS.
// ═══════════════════════════════════════════════════════════════════

export interface AnswerFact {
  label: string;
  value: React.ReactNode;
  icon?: React.ReactNode;
}

interface AnswerBoxProps {
  /** Full heading text, e.g. "الخلاصة السريعة — ترميم منازل في جدة" */
  heading: string;
  /** One or two self-contained sentences answering the page's main question. */
  answer?: React.ReactNode;
  facts: AnswerFact[];
  ariaLabel?: string;
  className?: string;
}

export function AnswerBox({
  heading,
  answer,
  facts,
  ariaLabel = "الخلاصة السريعة",
  className = "my-8",
}: AnswerBoxProps) {
  return (
    <section
      aria-label={ariaLabel}
      className={`ai-tldr rounded-2xl p-6 md:p-8 ${className}`}
      style={{
        background: "rgba(212, 175, 55, 0.04)",
        border: "1px solid rgba(212, 175, 55, 0.15)",
        boxShadow: "0 2px 24px rgba(212, 175, 55, 0.06)",
      }}
    >
      <div className="flex items-center gap-3 mb-5">
        <span
          aria-hidden="true"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
          style={{
            background: "linear-gradient(135deg, var(--color-gold), var(--color-gold-dark))",
            color: "var(--color-navy-dark)",
          }}
        >
          📋
        </span>
        <h2 className="text-base font-bold" style={{ color: "var(--color-navy)" }}>
          {heading}
        </h2>
      </div>

      {answer && (
        <p
          className="text-sm md:text-[15px] leading-loose"
          // inline margin: the global unlayered `p { margin: 0 }` beats Tailwind's mb-*
          style={{ color: "rgba(10, 25, 47, 0.82)", marginBottom: "1.25rem" }}
        >
          {answer}
        </p>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {facts.map((f) => (
          <div
            key={f.label}
            className="flex items-start gap-3 p-3 rounded-xl"
            style={{ background: "rgba(255, 255, 255, 0.5)" }}
          >
            {f.icon && (
              <span
                aria-hidden="true"
                className="mt-0.5 shrink-0"
                style={{ color: "var(--color-gold-dark)" }}
              >
                {f.icon}
              </span>
            )}
            <div>
              <dt className="text-xs font-semibold mb-0.5" style={{ color: "var(--color-navy)" }}>
                {f.label}
              </dt>
              <dd className="text-sm" style={{ color: "rgba(10, 25, 47, 0.7)" }}>
                {f.value}
              </dd>
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface AITLDRBoxProps {
  title: string;
  scope: string;
  priceRange: string;
  duration: string;
  warranty: string;
  /** Self-contained answer sentence rendered above the four facts. */
  answer?: React.ReactNode;
  /** Label of the cost row — district pages show a price adjustment, not a range. */
  priceLabel?: string;
}

export default function AITLDRBox({
  title,
  scope,
  priceRange,
  duration,
  warranty,
  answer,
  priceLabel = "التكلفة التقريبية",
}: AITLDRBoxProps) {
  return (
    <AnswerBox
      heading={`الخلاصة السريعة — ${title}`}
      answer={answer}
      facts={[
        { icon: <ClipboardCheck className="w-4 h-4" />, label: "نطاق الخدمة", value: scope },
        { icon: <Banknote className="w-4 h-4" />, label: priceLabel, value: priceRange },
        { icon: <Clock className="w-4 h-4" />, label: "المدة", value: duration },
        { icon: <ShieldCheck className="w-4 h-4" />, label: "الضمان", value: warranty },
      ]}
    />
  );
}
