import * as XLSX from "xlsx";
import { classify, KeywordRule } from "./classify";

export interface SCRow {
  numeroSC: string;
  itemSC: string;
  quantidade: number | string;
  um: string;
  produto: string;
  descricao: string;
  tp: string;
  grupo: string;
  dataEmissao: Date | null;
  dataEmissaoSerial: number | null;
  solicitante: string;
  comprador: string;
  classificacaoSource: "base" | "rule13" | "keyword" | "unclassified";
}

const COL_MAP: Record<string, string> = {
  "numero sc": "numeroSC",
  "item sc": "itemSC",
  "produto": "produto",
  "descricao": "descricao",
  "descrição": "descricao",
  "tp": "tp",
  "quantidade": "quantidade",
  "um": "um",
  "data de emissao": "dataEmissao",
  "data de emissão": "dataEmissao",
  "solicitante": "solicitante",
};

function excelDateToJS(serial: number): Date {
  const date = XLSX.SSF.parse_date_code(serial);
  return new Date(date.y, date.m - 1, date.d);
}

export async function processFile(
  file: File,
  keywordRules: KeywordRule[]
): Promise<{ rows: SCRow[]; errors: string[] }> {
  const errors: string[] = [];

  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: "array", cellDates: false });
  const sheet = wb.Sheets[wb.SheetNames[0]];

  const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });

  if (raw.length < 2) {
    return { rows: [], errors: ["Arquivo inválido: não possui dados suficientes."] };
  }

  const headers = (raw[1] as unknown[]).map((h) =>
    String(h ?? "")
      .toLowerCase()
      .trim()
  );

  const rows: SCRow[] = [];

  for (let i = 2; i < raw.length; i++) {
    const rawRow = raw[i] as unknown[];
    if (!rawRow || rawRow.every((c) => c === null || c === undefined || c === "")) {
      continue;
    }

    const get = (colName: string): string => {
      const idx = headers.findIndex((h) => h === colName.toLowerCase());
      if (idx === -1) return "";
      const val = rawRow[idx];
      return String(val ?? "").trim();
    };

    const getRaw = (colName: string): unknown => {
      const idx = headers.findIndex((h) => h === colName.toLowerCase());
      if (idx === -1) return null;
      return rawRow[idx];
    };

    const produto = get("produto");
    const descricao = get("descricao") || get("descrição");
    const result = classify(produto, descricao, keywordRules);

    let dataEmissao: Date | null = null;
    let dataEmissaoSerial: number | null = null;
    const rawDate = getRaw("data de emissao") || getRaw("data de emissão");
    if (rawDate !== null && rawDate !== undefined && rawDate !== "") {
      const num = Number(rawDate);
      if (!isNaN(num) && num > 0) {
        dataEmissaoSerial = num;
        dataEmissao = excelDateToJS(num);
      }
    }

    rows.push({
      numeroSC: get("numero sc"),
      itemSC: get("item sc"),
      quantidade: get("quantidade"),
      um: get("um"),
      produto,
      descricao,
      tp: get("tp"),
      grupo: result.grupo,
      dataEmissao,
      dataEmissaoSerial,
      solicitante: get("solicitante"),
      comprador: result.compradora,
      classificacaoSource: result.source,
    });
  }

  if (rows.length === 0) {
    errors.push("Nenhuma linha de dados encontrada no arquivo.");
  }

  return { rows, errors };
}

export function formatDate(date: Date | null): string {
  if (!date) return "";
  const d = date.getDate().toString().padStart(2, "0");
  const m = (date.getMonth() + 1).toString().padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}

export function isDateExpired(date: Date | null, days = 7): boolean {
  if (!date) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > days;
}

export function exportToExcel(rows: SCRow[], filename = "SC_Processada.xlsx"): void {
  const data = [
    ["Numero SC", "Item SC", "Quantidade", "UM", "Produto", "Descrição", "Tp", "Grupo", "Data de Emissão", "Solicitante", "Comprador"],
    ...rows.map((r) => [
      r.numeroSC,
      r.itemSC,
      r.quantidade,
      r.um,
      r.produto,
      r.descricao,
      r.tp,
      r.grupo,
      r.dataEmissao ? formatDate(r.dataEmissao) : "",
      r.solicitante,
      r.comprador,
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(data);

  const colWidths = [12, 8, 10, 6, 16, 45, 5, 18, 14, 22, 14];
  ws["!cols"] = colWidths.map((w) => ({ wch: w }));

  const headerRange = XLSX.utils.decode_range(ws["!ref"] || "A1");
  for (let c = headerRange.s.c; c <= headerRange.e.c; c++) {
    const cell = ws[XLSX.utils.encode_cell({ r: 0, c })];
    if (cell) {
      cell.s = { font: { bold: true }, fill: { fgColor: { rgb: "1E3A5F" } } };
    }
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "SC Processada");
  XLSX.writeFile(wb, filename);
}
