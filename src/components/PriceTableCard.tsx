import { formatPriceRange, type PriceTable } from "@/lib/pricing";

// ═══════════════════════════════════════════════════════════════════
// 💰 Price table card — one service's price tiers as a real <table>.
// Shared by /prices and every service page so the page that owns the query
// ("كم تكلفة الترميم في جدة؟") carries the table that answers it.
// Semantic markup on purpose: <caption>, <th scope> — tables are the format
// answer engines extract most reliably. Server component, zero JS.
// ═══════════════════════════════════════════════════════════════════

interface PriceTableCardProps {
  table: PriceTable;
  /** Rendered in the card header, start side (e.g. an <h3>). */
  header?: React.ReactNode;
  /** Rendered in the card header, end side (e.g. a link). */
  headerAction?: React.ReactNode;
}

export default function PriceTableCard({ table, header, headerAction }: PriceTableCardProps) {
  return (
    <div className="glass-card overflow-hidden">
      {(header || headerAction) && (
        <div
          className="px-6 py-5 flex items-center justify-between gap-4"
          style={{
            background: "rgba(10,25,47,0.03)",
            borderBottom: "1px solid rgba(212,175,55,0.12)",
          }}
        >
          {header}
          {headerAction}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">
            {table.title} — السعر بوحدة {table.unit} ومدة التنفيذ لكل مستوى
          </caption>
          <thead>
            <tr style={{ background: "rgba(10,25,47,0.02)" }}>
              <th scope="col" className="text-start p-4 font-bold">النوع</th>
              <th scope="col" className="text-center p-4 font-bold whitespace-nowrap">السعر ({table.unit})</th>
              <th scope="col" className="text-center p-4 font-bold whitespace-nowrap">المدة</th>
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.label} style={{ borderTop: "1px solid rgba(10,25,47,0.04)" }}>
                <th scope="row" className="p-4 text-start font-normal">{row.label}</th>
                <td className="text-center p-4 font-bold whitespace-nowrap" style={{ color: "var(--color-gold-dark)" }}>
                  {formatPriceRange(row)}
                </td>
                <td className="text-center p-4 text-xs whitespace-nowrap" style={{ color: "rgba(10,25,47,0.55)" }}>
                  {row.duration}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="px-6 py-4 text-xs" style={{ background: "rgba(212,175,55,0.04)", color: "rgba(10,25,47,0.65)" }}>
        <strong style={{ color: "var(--color-gold-dark)" }}>ملاحظة هندسية:</strong> {table.note}
      </div>
    </div>
  );
}
