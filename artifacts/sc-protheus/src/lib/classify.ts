import classificationData from "../data/classification.json";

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
  if (entry && entry.compradora && entry.compradora !== "TESTE") {
    return {
      grupo: entry.grupo,
      compradora: entry.compradora,
      source: "base",
    };
  }

  if (code.startsWith("13")) {
    return {
      grupo: "ASSISTENCIA",
      compradora: "DAYANE",
      source: "rule13",
    };
  }

  const descUpper = descricao.toUpperCase().trim();
  for (const rule of keywordRules) {
    const kw = rule.keyword.toUpperCase().trim();
    let match = false;
    if (rule.matchType === "contains") match = descUpper.includes(kw);
    else if (rule.matchType === "startsWith") match = descUpper.startsWith(kw);
    else if (rule.matchType === "endsWith") match = descUpper.endsWith(kw);
    if (match) {
      return {
        grupo: rule.grupo,
        compradora: rule.compradora,
        source: "keyword",
      };
    }
  }

  return {
    grupo: entry?.grupo || "",
    compradora: "",
    source: "unclassified",
  };
}

export function getAllGroups(): string[] {
  const groups = new Set<string>();
  (classificationData as ClassificationEntry[]).forEach((e) => {
    if (e.grupo) groups.add(e.grupo);
  });
  return Array.from(groups).sort();
}

export function getAllCompradores(): string[] {
  const compradores = new Set<string>();
  (classificationData as ClassificationEntry[]).forEach((e) => {
    if (e.compradora && e.compradora !== "TESTE") compradores.add(e.compradora);
  });
  compradores.add("DAYANE");
  return Array.from(compradores).sort();
}
