import classificationData from "../data/classification.json";
import { getCompradoraByGrupo } from "../data/portfolio";

export interface ClassificationEntry {
  codigo: string;
  grupo: string;
  compradora: string;
}

export interface KeywordRule {
  id: string;
  keyword: string;
  compradora: string;
  grupo: string;
  matchType: "contains" | "startsWith" | "endsWith";
}

export interface ClassificationResult {
  grupo: string;
  compradora: string;
  source: "base" | "rule13" | "keyword" | "unclassified";
}

const classificationMap = new Map<string, ClassificationEntry>();
(classificationData as ClassificationEntry[]).forEach((entry) => {
  classificationMap.set(entry.codigo.toLowerCase().trim(), entry);
});

function resolveCompradora(raw: string, grupo: string): string {
  const up = raw.toUpperCase().trim();
  if (up === "VALERIA" || up === "VALERIA" || up === "TESTE" || up === "") {
    return getCompradoraByGrupo(grupo) ?? "";
  }
  if (up === "DAY") return "DAYANE";
  return up;
}

export function getDefaultRules(): KeywordRule[] {
  const stored = localStorage.getItem("sc_keyword_rules");
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return [];
    }
  }
  return [];
}

export function saveRules(rules: KeywordRule[]): void {
  localStorage.setItem("sc_keyword_rules", JSON.stringify(rules));
}

export function classify(
  produto: string,
  descricao: string,
  keywordRules: KeywordRule[]
): ClassificationResult {
  const code = produto.toLowerCase().trim();

  const entry = classificationMap.get(code);
  if (entry) {
    const compradora = resolveCompradora(entry.compradora, entry.grupo);
    if (compradora) {
      return { grupo: entry.grupo, compradora, source: "base" };
    }
  }

  if (code.startsWith("13")) {
    return { grupo: "ASSISTENCIA", compradora: "DAYANE", source: "rule13" };
  }

  const descUpper = descricao.toUpperCase().trim();
  for (const rule of keywordRules) {
    const kw = rule.keyword.toUpperCase().trim();
    let match = false;
    if (rule.matchType === "contains") match = descUpper.includes(kw);
    else if (rule.matchType === "startsWith") match = descUpper.startsWith(kw);
    else if (rule.matchType === "endsWith") match = descUpper.endsWith(kw);
    if (match) {
      return { grupo: rule.grupo, compradora: rule.compradora, source: "keyword" };
    }
  }

  if (entry?.grupo) {
    const compradora = getCompradoraByGrupo(entry.grupo);
    if (compradora) {
      return { grupo: entry.grupo, compradora, source: "base" };
    }
  }

  return { grupo: entry?.grupo || "", compradora: "", source: "unclassified" };
}

export function getAllGroups(): string[] {
  const groups = new Set<string>();
  (classificationData as ClassificationEntry[]).forEach((e) => {
    if (e.grupo) groups.add(e.grupo);
  });
  return Array.from(groups).sort();
}

export function getAllCompradores(): string[] {
  return ["DAYANE", "JESSICA", "EDUARDA", "YASMIM"];
}
