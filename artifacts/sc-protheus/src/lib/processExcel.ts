import * as XLSX from "xlsx";
import ExcelJS from "exceljs";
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
  classificacaoSource: "base" | "rule13" | "keyword" | "codePrefix" | "portfolio" | "unclassified";
}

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

export function isDateExpired(date: Date | null, days = 5): boolean {
  if (!date) return false;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffMs = now.getTime() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > days;
}

export async function exportToExcel(rows: SCRow[], filename = "SC_Processada.xlsx"): Promise<void> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "SC Protheus";
  const ws = wb.addWorksheet("SC Processada");

  const columns = [
    { header: "Numero SC",       key: "numeroSC",   width: 13 },
    { header: "Item SC",         key: "itemSC",     width: 9  },
    { header: "Quantidade",      key: "quantidade", width: 12 },
    { header: "UM",              key: "um",         width: 7  },
    { header: "Produto",         key: "produto",    width: 18 },
    { header: "Descrição",       key: "descricao",  width: 48 },
    { header: "Tp",              key: "tp",         width: 6  },
    { header: "Grupo",           key: "grupo",      width: 20 },
    { header: "Data de Emissão", key: "data",       width: 16 },
    { header: "Solicitante",     key: "solicitante",width: 24 },
    { header: "Comprador",       key: "comprador",  width: 15 },
  ];

  ws.columns = columns;

  const headerRow = ws.getRow(1);
  columns.forEach((col, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = col.header;
    cell.font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E3A5F" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: false };
    cell.border = {
      top: { style: "thin", color: { argb: "FF2D5A8E" } },
      bottom: { style: "thin", color: { argb: "FF2D5A8E" } },
      left: { style: "thin", color: { argb: "FF2D5A8E" } },
      right: { style: "thin", color: { argb: "FF2D5A8E" } },
    };
  });
  headerRow.height = 20;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  rows.forEach((row, rowIdx) => {
    const expired = isDateExpired(row.dataEmissao, 7);
    const isEven = rowIdx % 2 === 0;
    const bgColor = isEven ? "FFFFFFFF" : "FFF5F7FA";

    const values = [
      row.numeroSC,
      row.itemSC,
      row.quantidade,
      row.um,
      row.produto,
      row.descricao,
      row.tp,
      row.grupo,
      row.dataEmissao ? formatDate(row.dataEmissao) : "",
      row.solicitante,
      row.comprador,
    ];

    const excelRow = ws.addRow(values);
    excelRow.height = 16;

    excelRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      cell.font = {
        size: 11,
        color: colNumber === 9 && expired ? { argb: "FFDC2626" } : { argb: "FF1E293B" },
        bold: colNumber === 9 && expired,
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: colNumber === 9 && expired ? "FFFFF0F0" : bgColor },
      };
      cell.alignment = { vertical: "middle", wrapText: false };
      cell.border = {
        top: { style: "hair", color: { argb: "FFE2E8F0" } },
        bottom: { style: "hair", color: { argb: "FFE2E8F0" } },
        left: { style: "hair", color: { argb: "FFE2E8F0" } },
        right: { style: "hair", color: { argb: "FFE2E8F0" } },
      };
    });
  });

  ws.views = [{ state: "frozen", ySplit: 1 }];

  ws.autoFilter = { from: "A1", to: `K1` };

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
