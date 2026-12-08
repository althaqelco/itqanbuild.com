import { Building2, MapPin, FileText, Receipt, Phone, Clock, Map as MapIcon, Award } from "lucide-react";
import { AnswerBox } from "@/components/AITLDRBox";
import { SITE, SERVICES_LIST, SERVICE_TYPE_AR, DISTRICTS_LIST } from "@/lib/constants";

// ═══════════════════════════════════════════════════════════════════
// 🏢 Company facts box — "who is this business?" answered in one block.
//
// Every value comes from SITE / SERVICES / DISTRICTS in lib/constants.ts —
// the same source the Organization JSON-LD reads — so the visible NAP, the
// schema and llms.txt can never drift apart. Do not hardcode facts here.
// Renders as `.ai-tldr` (a declared speakable selector).
// ═══════════════════════════════════════════════════════════════════

const arNum = (n: number) => n.toLocaleString("ar-SA", { useGrouping: false });

export const COMPANY_SERVICES_AR = SERVICES_LIST.filter((s) => s.key !== "general")
  .map((s) => SERVICE_TYPE_AR[s.key])
  .join("، ");

export const COMPANY_ADDRESS_AR = `${SITE.address.street}، ${SITE.address.district}، ${SITE.address.city} ${SITE.address.postalCode}`;

/** One sentence that identifies the business — reused by the visible box and llms.txt. */
export const COMPANY_ANSWER_AR =
  `${SITE.name} مقاول عام مقرّه ${SITE.address.district} في ${SITE.address.city}، يعمل منذ عام ${arNum(SITE.foundedYear)} ` +
  `وينفّذ أعمال ${COMPANY_SERVICES_AR} في أحياء جدة، بعقد مكتوب وضمان مكتوب على الأعمال.`;

interface CompanyFactsBoxProps {
  heading?: string;
  answer?: React.ReactNode;
  className?: string;
}

export default function CompanyFactsBox({
  heading = `${SITE.name} في سطور`,
  answer = COMPANY_ANSWER_AR,
  className,
}: CompanyFactsBoxProps) {
  return (
    <AnswerBox
      heading={heading}
      ariaLabel={`بيانات ${SITE.name}`}
      answer={answer}
      className={className}
      facts={[
        {
          icon: <Building2 className="w-4 h-4" />,
          label: "النشاط",
          value: `مقاولات عامة — ${COMPANY_SERVICES_AR}`,
        },
        {
          icon: <MapPin className="w-4 h-4" />,
          label: "المقر",
          value: COMPANY_ADDRESS_AR,
        },
        {
          icon: <FileText className="w-4 h-4" />,
          label: "السجل التجاري",
          value: <span dir="ltr">{SITE.crNumber}</span>,
        },
        {
          icon: <Receipt className="w-4 h-4" />,
          label: "الرقم الضريبي",
          value: <span dir="ltr">{SITE.vatNumber}</span>,
        },
        {
          icon: <Phone className="w-4 h-4" />,
          label: "الهاتف وواتساب",
          value: (
            <a href={`tel:${SITE.phone}`} dir="ltr" className="font-semibold">
              {SITE.phoneDisplay}
            </a>
          ),
        },
        {
          icon: <Clock className="w-4 h-4" />,
          label: "ساعات العمل",
          value: SITE.openingHours.display,
        },
        {
          icon: <MapIcon className="w-4 h-4" />,
          label: "مناطق الخدمة",
          value: `${DISTRICTS_LIST.map((d) => d.name).join("، ")} وباقي أحياء جدة`,
        },
        {
          icon: <Award className="w-4 h-4" />,
          label: "الخبرة",
          value: `منذ ${arNum(SITE.foundedYear)} — أكثر من ${arNum(SITE.projectsCompleted)} مشروع منجز`,
        },
      ]}
    />
  );
}
