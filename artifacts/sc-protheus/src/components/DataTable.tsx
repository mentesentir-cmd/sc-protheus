import { useState, useMemo } from "react";
import { SCRow, formatDate, isDateExpired } from "@/lib/processExcel";

interface DataTableProps {
  rows: SCRow[];
  filterComprador: string;
}

type SortKey = keyof SCRow | null;

const SOURCE_BADGE: Record<string, string> = {
  base: "status-base",
  rule13: "status-rule13",
  keyword: "status-keyword",
  unclassified: "status-unclassified",
};

const SOURCE_LABEL: Record<string, string> = {
  base: "Base",
  rule13: "Reg.13",
  keyword: "Palavra-chave",
  unclassified: "⚠ Não classificado",
};

export default function DataTable({ rows, filterComprador }: DataTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let r = rows;
    if (filterComprador === "__unclassified__") {
      r = r.filter((row) => row.classificacaoSource === "unclassified");
    } else if (filterComprador) {
      r = r.filter((row) => row.comprador === filterComprador);
    }
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      r = r.filter(
        (row) =>
          row.numeroSC.toLowerCase().includes(q) ||
          row.produto.toLowerCase().includes(q) ||
          row.descricao.toLowerCase().includes(q) ||
          row.solicitante.toLowerCase().includes(q) ||
          row.comprador.toLowerCase().includes(q) ||
          row.grupo.toLowerCase().includes(q)
      );
    }
    if (sortKey) {
      r = [...r].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (av === null || av === undefined) return 1;
        if (bv === null || bv === undefined) return -1;
        if (av instanceof Date && bv instanceof Date) {
          return sortDir === "asc" ? av.getTime() - bv.getTime() : bv.getTime() - av.getTime();
        }
        const as = String(av).toLowerCase();
        const bs = String(bv).toLowerCase();
        const cmp = as.localeCompare(bs, "pt-BR");
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return r;
  }, [rows, filterComprador, search, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <span className="text-slate-300 ml-1">↕</span>;
    return <span className="text-primary ml-1">{sortDir === "asc" ? "↑" : "↓"}</span>;
  }

  const th = (label: string, col: SortKey, width?: string) => (
    <th
      onClick={() => col && handleSort(col)}
      className={`px-2 py-2 text-left font-bold text-[11px] text-slate-100 select-none whitespace-nowrap ${
        col ? "cursor-pointer hover:bg-slate-600" : ""
      } ${width ?? ""}`}
    >
      {label}
      {col && <SortIcon col={col} />}
    </th>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por SC, produto, descrição, solicitante, comprador..."
          className="flex-1 px-3 py-1.5 text-[11px] border border-border rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 placeholder:text-muted-foreground"
        />
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {filtered.length} item{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      <div className="overflow-auto rounded-lg border border-border shadow-sm">
        <table className="w-full border-collapse text-[11px]" style={{ minWidth: 900 }}>
          <thead>
            <tr className="bg-slate-700">
              {th("Numero SC", "numeroSC", "w-24")}
              {th("Item SC", "itemSC", "w-14")}
              {th("Qtd", "quantidade", "w-10")}
              {th("UM", "um", "w-10")}
              {th("Produto", "produto", "w-28")}
              {th("Descrição", "descricao")}
              {th("Tp", "tp", "w-10")}
              {th("Grupo", "grupo", "w-28")}
              {th("Dt. Emissão", "dataEmissao", "w-24")}
              {th("Solicitante", "solicitante", "w-28")}
              {th("Comprador", "comprador", "w-32")}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={11} className="text-center py-10 text-muted-foreground">
                  Nenhuma linha encontrada.
                </td>
              </tr>
            ) : (
              filtered.map((row, idx) => {
                const expired = isDateExpired(row.dataEmissao, 7);
                const isEven = idx % 2 === 0;
                return (
                  <tr
                    key={idx}
                    className={`border-b border-border hover:bg-blue-50 transition-colors ${
                      isEven ? "bg-white" : "bg-slate-50"
                    }`}
                  >
                    <td className="px-2 py-1.5 font-mono font-semibold text-primary whitespace-nowrap">
                      {row.numeroSC}
                    </td>
                    <td className="px-2 py-1.5 text-center text-slate-600 whitespace-nowrap">
                      {row.itemSC}
                    </td>
                    <td className="px-2 py-1.5 text-right text-slate-700 whitespace-nowrap">
                      {row.quantidade}
                    </td>
                    <td className="px-2 py-1.5 text-slate-600 whitespace-nowrap">{row.um}</td>
                    <td className="px-2 py-1.5 font-mono text-slate-700 whitespace-nowrap">
                      {row.produto}
                    </td>
                    <td className="px-2 py-1.5 text-slate-800 max-w-xs">
                      <span title={row.descricao}>{row.descricao}</span>
                    </td>
                    <td className="px-2 py-1.5 text-center text-slate-600 whitespace-nowrap">
                      {row.tp}
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      <span className="text-slate-700">{row.grupo}</span>
                    </td>
                    <td className={`px-2 py-1.5 whitespace-nowrap font-medium ${expired ? "date-expired" : "text-slate-700"}`}>
                      {formatDate(row.dataEmissao)}
                      {expired && (
                        <span
                          className="ml-1 text-[9px] bg-red-100 text-red-600 px-1 py-0.5 rounded font-bold"
                          title="Mais de 7 dias"
                        >
                          VENCIDA
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-slate-700 whitespace-nowrap">
                      {row.solicitante}
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap">
                      {row.comprador ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-800">{row.comprador}</span>
                          <span
                            className={`inline-block text-[9px] px-1.5 py-0.5 rounded font-semibold border ${
                              SOURCE_BADGE[row.classificacaoSource]
                            }`}
                          >
                            {SOURCE_LABEL[row.classificacaoSource]}
                          </span>
                        </div>
                      ) : (
                        <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded font-semibold border ${SOURCE_BADGE.unclassified}`}>
                          ⚠ Não classificado
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
