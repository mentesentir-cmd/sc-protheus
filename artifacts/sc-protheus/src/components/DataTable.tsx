import { useState, useMemo } from "react";
import { SCRow, formatDate, isDateExpired } from "@/lib/processExcel";

interface DataTableProps {
  rows: SCRow[];
  filterComprador: string;
}

type SortKey = keyof SCRow | null;

const SOURCE_BADGE: Record<string, { bg: string; text: string; label: string }> = {
  base:          { bg: "bg-emerald-100", text: "text-emerald-700", label: "Base" },
  rule13:        { bg: "bg-blue-100",    text: "text-blue-700",    label: "Reg.13" },
  keyword:       { bg: "bg-violet-100",  text: "text-violet-700",  label: "Kw" },
  portfolio:     { bg: "bg-cyan-100",    text: "text-cyan-700",    label: "Carteira" },
  unclassified:  { bg: "bg-amber-100",   text: "text-amber-700",   label: "?" },
};

const COMPRADOR_COLORS: Record<string, string> = {
  YASMIM:  "bg-violet-50 text-violet-800 border-violet-200",
  VALERIA: "bg-pink-50 text-pink-800 border-pink-200",
  JESSICA: "bg-teal-50 text-teal-800 border-teal-200",
  EDUARDA: "bg-orange-50 text-orange-800 border-orange-200",
  DAY:     "bg-sky-50 text-sky-800 border-sky-200",
  DAYANE:  "bg-sky-50 text-sky-800 border-sky-200",
};

function compradorClass(name: string) {
  return COMPRADOR_COLORS[name?.toUpperCase()] ?? "bg-slate-100 text-slate-700 border-slate-200";
}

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
        const cmp = String(av).toLowerCase().localeCompare(String(bv).toLowerCase(), "pt-BR");
        return sortDir === "asc" ? cmp : -cmp;
      });
    }
    return r;
  }, [rows, filterComprador, search, sortKey, sortDir]);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  const Th = ({ label, col, align = "left" }: { label: string; col: SortKey; align?: string }) => (
    <th
      onClick={() => col && handleSort(col)}
      className={`px-3 py-2.5 text-${align} text-[11px] font-bold text-white select-none whitespace-nowrap border-r border-slate-600 last:border-r-0 ${col ? "cursor-pointer hover:bg-slate-600 active:bg-slate-500" : ""}`}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {col && (
          <span className={`text-[10px] ${sortKey === col ? "text-blue-300" : "text-slate-500"}`}>
            {sortKey === col ? (sortDir === "asc" ? "▲" : "▼") : "⇅"}
          </span>
        )}
      </span>
    </th>
  );

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por SC, produto, descrição, solicitante, comprador..."
            className="w-full pl-8 pr-3 py-1.5 text-[11px] border border-slate-200 rounded-lg bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400/40 focus:border-blue-400 placeholder:text-slate-400 transition-all"
          />
        </div>
        <div className="text-[11px] text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm whitespace-nowrap font-medium">
          {filtered.length} <span className="text-slate-400">/{rows.length}</span>
        </div>
      </div>

      <div className="overflow-auto rounded-xl border border-slate-200 shadow-md">
        <table className="w-full border-collapse" style={{ minWidth: 980, fontSize: 11 }}>
          <thead>
            <tr className="bg-slate-800 sticky top-0 z-10">
              <Th label="Numero SC"    col="numeroSC"   />
              <Th label="Item"         col="itemSC"     align="center" />
              <Th label="Qtd"          col="quantidade" align="right" />
              <Th label="UM"           col="um"         align="center" />
              <Th label="Produto"      col="produto"    />
              <Th label="Descrição"    col="descricao"  />
              <Th label="Tp"           col="tp"         align="center" />
              <Th label="Grupo"        col="grupo"      />
              <Th label="Dt. Emissão"  col="dataEmissao"/>
              <Th label="Solicitante"  col="solicitante"/>
              <Th label="Comprador"    col="comprador"  />
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={11} className="text-center py-16 text-slate-400 bg-white text-[11px]">
                  <div className="flex flex-col items-center gap-2">
                    <span className="text-3xl">🔍</span>
                    <span>Nenhuma linha encontrada</span>
                  </div>
                </td>
              </tr>
            ) : (
              filtered.map((row, idx) => {
                const expired = isDateExpired(row.dataEmissao, 7);
                const isEven = idx % 2 === 0;
                const badge = SOURCE_BADGE[row.classificacaoSource];
                return (
                  <tr
                    key={idx}
                    className={`border-b border-slate-100 transition-colors group ${
                      expired
                        ? isEven ? "bg-red-50 hover:bg-red-100" : "bg-red-50/80 hover:bg-red-100"
                        : isEven ? "bg-white hover:bg-blue-50/60" : "bg-slate-50/70 hover:bg-blue-50/60"
                    }`}
                  >
                    <td className="px-3 py-2 whitespace-nowrap border-r border-slate-100">
                      <span className="font-bold text-blue-700 tracking-tight">{row.numeroSC}</span>
                    </td>
                    <td className="px-3 py-2 text-center text-slate-500 whitespace-nowrap border-r border-slate-100">
                      {row.itemSC}
                    </td>
                    <td className="px-3 py-2 text-right text-slate-700 font-medium whitespace-nowrap border-r border-slate-100">
                      {row.quantidade}
                    </td>
                    <td className="px-3 py-2 text-center text-slate-500 whitespace-nowrap border-r border-slate-100">
                      {row.um}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap border-r border-slate-100">
                      <span className="font-mono text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                        {row.produto}
                      </span>
                    </td>
                    <td className="px-3 py-2 border-r border-slate-100" style={{ maxWidth: 320 }}>
                      <span className="text-slate-800 leading-snug" title={row.descricao}>
                        {row.descricao}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center text-slate-500 whitespace-nowrap border-r border-slate-100">
                      {row.tp}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap border-r border-slate-100">
                      <span className="text-slate-600 text-[10px] font-medium">{row.grupo}</span>
                    </td>
                    <td className={`px-3 py-2 whitespace-nowrap border-r border-slate-100 ${expired ? "" : ""}`}>
                      {expired ? (
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-red-600">{formatDate(row.dataEmissao)}</span>
                          <span className="inline-flex items-center bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                            VENCIDA
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-700">{formatDate(row.dataEmissao)}</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-600 whitespace-nowrap border-r border-slate-100">
                      {row.solicitante}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {row.comprador ? (
                        <div className="flex items-center gap-1.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${compradorClass(row.comprador)}`}>
                            {row.comprador}
                          </span>
                          <span className={`inline-flex items-center text-[9px] font-semibold px-1 py-0.5 rounded ${badge.bg} ${badge.text}`}>
                            {badge.label}
                          </span>
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-amber-100 text-amber-700 border border-amber-200">
                          ⚠ Não classif.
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
