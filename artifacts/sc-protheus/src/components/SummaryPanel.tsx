import { SCRow } from "@/lib/processExcel";

interface SummaryPanelProps {
  rows: SCRow[];
  filterComprador: string;
  onFilterChange: (v: string) => void;
}

const COMPRADOR_COLORS: Record<string, string> = {
  YASMIM: "bg-violet-100 text-violet-800 border-violet-300",
  VALERIA: "bg-pink-100 text-pink-800 border-pink-300",
  JESSICA: "bg-teal-100 text-teal-800 border-teal-300",
  EDUARDA: "bg-orange-100 text-orange-800 border-orange-300",
  DAY: "bg-blue-100 text-blue-800 border-blue-300",
  DAYANE: "bg-blue-100 text-blue-800 border-blue-300",
  "": "bg-yellow-100 text-yellow-800 border-yellow-300",
};

function getColor(name: string) {
  return COMPRADOR_COLORS[name.toUpperCase()] ?? "bg-slate-100 text-slate-700 border-slate-300";
}

export default function SummaryPanel({ rows, filterComprador, onFilterChange }: SummaryPanelProps) {
  const counts: Record<string, number> = {};
  let unclassified = 0;

  for (const row of rows) {
    const key = row.comprador || "NÃO CLASSIFICADO";
    counts[key] = (counts[key] || 0) + 1;
    if (row.classificacaoSource === "unclassified") unclassified++;
  }

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  const expiredCount = rows.filter((r) => {
    if (!r.dataEmissao) return false;
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return (now.getTime() - r.dataEmissao.getTime()) / 86400000 > 7;
  }).length;

  return (
    <div className="bg-white border border-border rounded-lg p-4 mb-4 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mr-2">
          Resumo:
        </div>

        <button
          onClick={() => onFilterChange("")}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
            filterComprador === ""
              ? "bg-primary text-white border-primary shadow-sm"
              : "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200"
          }`}
        >
          Todos
          <span className="bg-white/30 text-current px-1.5 py-0.5 rounded-full font-bold text-[10px]">
            {rows.length}
          </span>
        </button>

        {sorted.map(([name, count]) => (
          <button
            key={name}
            onClick={() => onFilterChange(name === "NÃO CLASSIFICADO" ? "__unclassified__" : name)}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-all ${
              filterComprador === (name === "NÃO CLASSIFICADO" ? "__unclassified__" : name)
                ? "ring-2 ring-primary ring-offset-1 " + getColor(name === "NÃO CLASSIFICADO" ? "" : name)
                : getColor(name === "NÃO CLASSIFICADO" ? "" : name) + " hover:opacity-80"
            }`}
          >
            {name}
            <span className="font-bold text-[10px] px-1.5 py-0.5 bg-white/50 rounded-full">
              {count}
            </span>
          </button>
        ))}

        {expiredCount > 0 && (
          <div className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-red-50 text-red-700 border-red-300">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            {expiredCount} vencida{expiredCount !== 1 ? "s" : ""} (&gt;7 dias)
          </div>
        )}
      </div>
    </div>
  );
}
