// ═══════════════════════════════════════════════════════════════════
// 💰 Pricing — single source of truth for the per-service price tables
// Rendered on /prices AND on each service page ("كم تكلفة … في جدة؟") so the
// page that owns a query also carries the extractable table that answers it.
// Change a price here and every page + the JSON-LD follow.
// ═══════════════════════════════════════════════════════════════════

import type { ServiceKey } from "./constants";

export interface PriceRow {
  label: string;
  min: number;
  max: number;
  duration: string;
}

export interface PriceTable {
  serviceKey: ServiceKey;
  title: string;
  unit: string;
  rows: PriceRow[];
  note: string;
}

export const PRICE_TABLES: PriceTable[] = [
  {
    serviceKey: "tarmeem",
    title: "أسعار الترميم في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "ترميم بسيط (دهان + سيراميك جزئي)", min: 150, max: 300, duration: "١–٢ أسبوع" },
      { label: "ترميم متوسط (دهان + سيراميك + كهرباء)", min: 300, max: 600, duration: "٢–٤ أسابيع" },
      { label: "ترميم شامل (هيكلي + داخلي + خارجي)", min: 600, max: 1000, duration: "١–٣ أشهر" },
      { label: "ترميم فاخر (تشطيب فندقي)", min: 1000, max: 1800, duration: "٢–٤ أشهر" },
    ],
    note: "الأسعار تشمل المواد والعمالة. المباني القديمة في حي الروضة والسلامة تحتاج حقن إيبوكسي للبلاطات (+10-15% على التكلفة).",
  },
  {
    serviceKey: "binaa",
    title: "أسعار البناء في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "عظم بالمواد (هيكل إنشائي فقط)", min: 1000, max: 1400, duration: "٤–٦ أشهر" },
      { label: "بناء متوسط (تشطيب أساسي)", min: 1400, max: 2000, duration: "٦–١٠ أشهر" },
      { label: "بناء فاخر (تشطيب كامل)", min: 2000, max: 3000, duration: "٨–١٢ شهراً" },
      { label: "تسليم مفتاح VIP", min: 3000, max: 5000, duration: "١٠–١٨ شهراً" },
    ],
    note: "في شمال جدة وأبحر: +5-7% لاستخدام خرسانة مقاومة للكبريتات (نوع V) والعزل الأسمنتي المزدوج بسبب الملوحة العالية.",
  },
  {
    serviceKey: "shboak",
    title: "أسعار الشبوك والأسوار في جدة",
    unit: "ريال/م.ط",
    rows: [
      { label: "شبك مجدول عادي (ارتفاع ١–٢م)", min: 25, max: 50, duration: "يوم/١٠٠م" },
      { label: "شبك لحامي مجلفن (ارتفاع ١–٣م)", min: 50, max: 100, duration: "يوم/٧٠م" },
      { label: "شبك ألمنيوم فاخر", min: 150, max: 300, duration: "يوم/٤٠م" },
      { label: "شبك أمني مقوى (٢–٤م)", min: 200, max: 500, duration: "يومان/٥٠م" },
    ],
    note: "السعر بالمتر الطولي يشمل الأعمدة والقواعد الخرسانية. الأسوار البلوك السفلية بسعر منفصل.",
  },
  {
    serviceKey: "asphalt",
    title: "أسعار الأسفلت في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "أسفلت بارد (إصلاحات سريعة)", min: 35, max: 50, duration: "يوم" },
      { label: "أسفلت ساخن (مواقف صغيرة)", min: 50, max: 80, duration: "١–٢ يوم" },
      { label: "أسفلت ساخن (طرق ومواقف كبيرة)", min: 80, max: 120, duration: "٢–٤ أيام" },
      { label: "ساحات صناعية (شاحنات ثقيلة)", min: 120, max: 180, duration: "٣–٧ أيام" },
    ],
    note: "السعر يشمل البيس كورس والقاعدة الإسمنتية. لا يشمل الحفر العميق إن لزم.",
  },
  {
    serviceKey: "molahaq",
    title: "أسعار الملاحق في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "ملحق سطح (غرفة + حمام)", min: 800, max: 1200, duration: "٣–٥ أسابيع" },
      { label: "ملحق جانبي متوسط", min: 1200, max: 1600, duration: "٥–٧ أسابيع" },
      { label: "مجلس خارجي فاخر", min: 1600, max: 2200, duration: "٦–٨ أسابيع" },
    ],
    note: "السعر يشمل المساعدة في استخراج التصاريح من أمانة جدة عبر نظام «ابني».",
  },
  {
    serviceKey: "hanager",
    title: "أسعار الهناجر في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "هنجر صغير (حتى ٢٠٠م²)", min: 250, max: 350, duration: "٧–١٠ أيام" },
      { label: "هنجر متوسط (٢٠٠–٥٠٠م²)", min: 350, max: 450, duration: "١٠–١٥ يوم" },
      { label: "مستودع مغلق بعزل حراري", min: 450, max: 600, duration: "١٥–٢١ يوم" },
    ],
    note: "السعر بحديد مجلفن مستورد بضمان ١٠ سنوات على الهيكل. الإنارة الصناعية بسعر منفصل.",
  },
  {
    serviceKey: "tashteebat",
    title: "أسعار التشطيبات في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "تشطيب A — اقتصادي", min: 200, max: 350, duration: "٢–٣ أسابيع" },
      { label: "تشطيب B — متوسط", min: 350, max: 600, duration: "٤–٦ أسابيع" },
      { label: "تشطيب C — فاخر", min: 600, max: 1000, duration: "٦–١٠ أسابيع" },
      { label: "تشطيب فندقي (رخام + خشب طبيعي)", min: 1000, max: 1500, duration: "٨–١٦ أسبوعاً" },
    ],
    note: "أسعار التشطيبات لا تشمل الأثاث. الواجهات (بروفايل/كلادينج) تُحسب بـ م² منفصل.",
  },
  {
    serviceKey: "hadm",
    title: "أسعار الهدم في جدة",
    unit: "ريال/م²",
    rows: [
      { label: "هدم جزئي (جدار/غرفة)", min: 15, max: 25, duration: "١–٢ يوم" },
      { label: "هدم منزل دور واحد", min: 25, max: 40, duration: "٢–٤ أيام" },
      { label: "هدم فيلا متعددة الأدوار", min: 40, max: 60, duration: "٤–٧ أيام" },
    ],
    note: "السعر يشمل ترحيل المخلفات + التصاريح. لا يشمل التقرير الهندسي للأبنية الحساسة.",
  },
];

export const PRICE_TABLE_BY_SERVICE: Partial<Record<ServiceKey, PriceTable>> = Object.fromEntries(
  PRICE_TABLES.map((t) => [t.serviceKey, t])
);

/** "١٥٠ – ٣٠٠" — Arabic-Indic digits, matching the rest of the visible copy. */
export const formatPriceRange = (row: Pick<PriceRow, "min" | "max">): string =>
  `${row.min.toLocaleString("ar-SA")} – ${row.max.toLocaleString("ar-SA")}`;
