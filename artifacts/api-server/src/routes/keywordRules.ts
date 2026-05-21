import { Router } from "express";
import { db, keywordRulesTable } from "@workspace/db";
import { eq, asc, inArray } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const bodySchema = z.object({
  keyword: z.string().min(1),
  compradora: z.string().min(1),
  grupo: z.string().default(""),
  matchType: z.enum(["contains", "startsWith", "endsWith", "codePrefix"]).default("contains"),
  priority: z.number().int().default(0),
});

/**
 * Palavras-chave padrão derivadas diretamente da carteira de compradores.
 * Todas usam startsWith para evitar falsos positivos.
 * Ordem importa: mais específicas antes das genéricas.
 */
const DEFAULT_KEYWORDS: Array<{ keyword: string; compradora: string; grupo: string; matchType: "startsWith" }> = [
  // DAYANE
  { keyword: "CAMARA", compradora: "DAYANE", grupo: "CAMARAS", matchType: "startsWith" },
  { keyword: "IMPORTACAO", compradora: "DAYANE", grupo: "IMPORTACAO", matchType: "startsWith" },
  { keyword: "IMPORTAÇÃO", compradora: "DAYANE", grupo: "IMPORTAÇÃO", matchType: "startsWith" },
  { keyword: "REVENDA", compradora: "DAYANE", grupo: "REVENDA", matchType: "startsWith" },
  { keyword: "ASSISTENCIA TECNICA", compradora: "DAYANE", grupo: "ASSISTENCIA TECNICA", matchType: "startsWith" },
  { keyword: "ASSISTENCIA", compradora: "DAYANE", grupo: "ASSISTENCIA", matchType: "startsWith" },

  // JESSICA
  { keyword: "CONSIGAZ", compradora: "JESSICA", grupo: "CONSIGAZ", matchType: "startsWith" },
  { keyword: "COZILANDIA", compradora: "JESSICA", grupo: "COZILANDIA", matchType: "startsWith" },
  { keyword: "CUBA/ GN", compradora: "JESSICA", grupo: "CUBA/GN", matchType: "startsWith" },
  { keyword: "CUBA/GN", compradora: "JESSICA", grupo: "CUBA/GN", matchType: "startsWith" },
  { keyword: "CUBA GN", compradora: "JESSICA", grupo: "CUBA/GN", matchType: "startsWith" },
  { keyword: "EPI ", compradora: "JESSICA", grupo: "EPI", matchType: "startsWith" },
  { keyword: "FIXACAO", compradora: "JESSICA", grupo: "FIXACAO", matchType: "startsWith" },
  { keyword: "FIXAÇÃO", compradora: "JESSICA", grupo: "FIXAÇÃO", matchType: "startsWith" },
  { keyword: "FUNDIDO", compradora: "JESSICA", grupo: "FUNDIDO", matchType: "startsWith" },
  { keyword: "GASES (WHITE MARTINS)", compradora: "JESSICA", grupo: "GASES (WHITE MARTINS)", matchType: "startsWith" },
  { keyword: "GASES WHITE MARTINS", compradora: "JESSICA", grupo: "GASES (WHITE MARTINS)", matchType: "startsWith" },
  { keyword: "GASES", compradora: "JESSICA", grupo: "GASES", matchType: "startsWith" },
  { keyword: "GAXETA E PERFIS", compradora: "JESSICA", grupo: "GAXETA E PERFIS", matchType: "startsWith" },
  { keyword: "GAXETA", compradora: "JESSICA", grupo: "GAXETA E PERFIS", matchType: "startsWith" },
  { keyword: "GRANITO / MDF", compradora: "JESSICA", grupo: "GRANITO/MDF", matchType: "startsWith" },
  { keyword: "GRANITO/MDF", compradora: "JESSICA", grupo: "GRANITO/MDF", matchType: "startsWith" },
  { keyword: "GRANITO", compradora: "JESSICA", grupo: "GRANITO/MDF", matchType: "startsWith" },
  { keyword: "MOLA", compradora: "JESSICA", grupo: "MOLA", matchType: "startsWith" },
  { keyword: "MP - ALUMINIO", compradora: "JESSICA", grupo: "MP - ALUMINIO", matchType: "startsWith" },
  { keyword: "MP - ALUMÍNIO", compradora: "JESSICA", grupo: "MP - ALUMINIO", matchType: "startsWith" },
  { keyword: "MP-ALUMINIO", compradora: "JESSICA", grupo: "MP-ALUMINIO", matchType: "startsWith" },
  { keyword: "MP ALUMINIO", compradora: "JESSICA", grupo: "MP - ALUMINIO", matchType: "startsWith" },
  { keyword: "MP - INOX", compradora: "JESSICA", grupo: "MP - INOX", matchType: "startsWith" },
  { keyword: "MP-INOX", compradora: "JESSICA", grupo: "MP-INOX", matchType: "startsWith" },
  { keyword: "MP INOX", compradora: "JESSICA", grupo: "MP - INOX", matchType: "startsWith" },
  { keyword: "POLIOL/ ISO", compradora: "JESSICA", grupo: "POLIOL/ISO", matchType: "startsWith" },
  { keyword: "POLIOL/ISO", compradora: "JESSICA", grupo: "POLIOL/ISO", matchType: "startsWith" },
  { keyword: "POLIOL ISO", compradora: "JESSICA", grupo: "POLIOL/ISO", matchType: "startsWith" },
  { keyword: "POLIOL", compradora: "JESSICA", grupo: "POLIOL/ISO", matchType: "startsWith" },
  { keyword: "RODIZIO", compradora: "JESSICA", grupo: "RODIZIO", matchType: "startsWith" },
  { keyword: "RODÍZIO", compradora: "JESSICA", grupo: "RODIZIO", matchType: "startsWith" },
  { keyword: "USINAGEM", compradora: "JESSICA", grupo: "USINAGEM", matchType: "startsWith" },

  // EDUARDA
  { keyword: "ALTILENO", compradora: "EDUARDA", grupo: "ALTILENO", matchType: "startsWith" },
  { keyword: "ACRILICO", compradora: "EDUARDA", grupo: "ACRILICO", matchType: "startsWith" },
  { keyword: "ACRÍLICO", compradora: "EDUARDA", grupo: "ACRILICO", matchType: "startsWith" },
  { keyword: "CHANOT", compradora: "EDUARDA", grupo: "CHANOT", matchType: "startsWith" },
  { keyword: "CONEXAO", compradora: "EDUARDA", grupo: "CONEXAO", matchType: "startsWith" },
  { keyword: "CONEXÃO", compradora: "EDUARDA", grupo: "CONEXÃO", matchType: "startsWith" },
  { keyword: "CONSUMO (PAPELARIA", compradora: "EDUARDA", grupo: "CONSUMO (PAPELARIA E LIMPEZA)", matchType: "startsWith" },
  { keyword: "CONSUMO PAPELARIA", compradora: "EDUARDA", grupo: "CONSUMO (PAPELARIA E LIMPEZA)", matchType: "startsWith" },
  { keyword: "CONSUMO", compradora: "EDUARDA", grupo: "CONSUMO", matchType: "startsWith" },
  { keyword: "EMBALAGEM/ MADEIRA", compradora: "EDUARDA", grupo: "EMBALAGEM/MADEIRA", matchType: "startsWith" },
  { keyword: "EMBALAGEM/MADEIRA", compradora: "EDUARDA", grupo: "EMBALAGEM/MADEIRA", matchType: "startsWith" },
  { keyword: "EMBALAGEM MADEIRA", compradora: "EDUARDA", grupo: "EMBALAGEM/MADEIRA", matchType: "startsWith" },
  { keyword: "EMBALAGEM", compradora: "EDUARDA", grupo: "EMBALAGEM", matchType: "startsWith" },
  { keyword: "MADEIRA", compradora: "EDUARDA", grupo: "MADEIRA", matchType: "startsWith" },
  { keyword: "ETIQUETA", compradora: "EDUARDA", grupo: "ETIQUETA", matchType: "startsWith" },
  { keyword: "FERRAMENTA", compradora: "EDUARDA", grupo: "FERRAMENTA", matchType: "startsWith" },
  { keyword: "FITAS", compradora: "EDUARDA", grupo: "FITAS", matchType: "startsWith" },
  { keyword: "FITA", compradora: "EDUARDA", grupo: "FITAS", matchType: "startsWith" },
  { keyword: "GRADE", compradora: "EDUARDA", grupo: "GRADE", matchType: "startsWith" },
  { keyword: "MANUTENCAO", compradora: "EDUARDA", grupo: "MANUTENCAO", matchType: "startsWith" },
  { keyword: "MANUTENÇÃO", compradora: "EDUARDA", grupo: "MANUTENÇÃO", matchType: "startsWith" },
  { keyword: "MANUT ", compradora: "EDUARDA", grupo: "MANUTENCAO", matchType: "startsWith" },
  { keyword: "SOLDA", compradora: "EDUARDA", grupo: "SOLDA", matchType: "startsWith" },
  { keyword: "VALVULA", compradora: "EDUARDA", grupo: "VALVULA", matchType: "startsWith" },
  { keyword: "VÁLVULA", compradora: "EDUARDA", grupo: "VÁLVULA", matchType: "startsWith" },

  // YASMIM
  { keyword: "ABRASIVO", compradora: "YASMIM", grupo: "ABRASIVO", matchType: "startsWith" },
  { keyword: "ELETRICA", compradora: "YASMIM", grupo: "ELETRICA", matchType: "startsWith" },
  { keyword: "ELÉTRICA", compradora: "YASMIM", grupo: "ELÉTRICA", matchType: "startsWith" },
  { keyword: "FERRAGEM", compradora: "YASMIM", grupo: "FERRAGEM", matchType: "startsWith" },
  { keyword: "FLEXIVEIS E MANGUEIRAS", compradora: "YASMIM", grupo: "FLEXIVEIS E MANGUEIRAS", matchType: "startsWith" },
  { keyword: "FLEXÍVEIS E MANGUEIRAS", compradora: "YASMIM", grupo: "FLEXIVEIS E MANGUEIRAS", matchType: "startsWith" },
  { keyword: "FLEXIVEIS", compradora: "YASMIM", grupo: "FLEXIVEIS", matchType: "startsWith" },
  { keyword: "FLEXÍVEIS", compradora: "YASMIM", grupo: "FLEXIVEIS", matchType: "startsWith" },
  { keyword: "LA DE ROCHA", compradora: "YASMIM", grupo: "LA DE ROCHA", matchType: "startsWith" },
  { keyword: "LÃ DE ROCHA", compradora: "YASMIM", grupo: "LÃ DE ROCHA", matchType: "startsWith" },
  { keyword: "LATAO", compradora: "YASMIM", grupo: "LATAO", matchType: "startsWith" },
  { keyword: "LATÃO", compradora: "YASMIM", grupo: "LATÃO", matchType: "startsWith" },
  { keyword: "METAL-TAMPOS", compradora: "YASMIM", grupo: "METAL-TAMPOS", matchType: "startsWith" },
  { keyword: "METAL TAMPOS", compradora: "YASMIM", grupo: "METAL-TAMPOS", matchType: "startsWith" },
  { keyword: "MP - ACO CARBONO", compradora: "YASMIM", grupo: "MP - ACO CARBONO", matchType: "startsWith" },
  { keyword: "MP - AÇO CARBONO", compradora: "YASMIM", grupo: "MP - AÇO CARBONO", matchType: "startsWith" },
  { keyword: "MP-ACO CARBONO", compradora: "YASMIM", grupo: "MP-ACO CARBONO", matchType: "startsWith" },
  { keyword: "MP ACO CARBONO", compradora: "YASMIM", grupo: "MP - ACO CARBONO", matchType: "startsWith" },
  { keyword: "ACO CARBONO", compradora: "YASMIM", grupo: "ACO CARBONO", matchType: "startsWith" },
  { keyword: "AÇO CARBONO", compradora: "YASMIM", grupo: "AÇO CARBONO", matchType: "startsWith" },
  { keyword: "QUIMICO", compradora: "YASMIM", grupo: "QUIMICO", matchType: "startsWith" },
  { keyword: "QUÍMICO", compradora: "YASMIM", grupo: "QUÍMICO", matchType: "startsWith" },
  { keyword: "REFRIGERACAO", compradora: "YASMIM", grupo: "REFRIGERACAO", matchType: "startsWith" },
  { keyword: "REFRIGERAÇÃO", compradora: "YASMIM", grupo: "REFRIGERAÇÃO", matchType: "startsWith" },
  { keyword: "RESISTENCIA", compradora: "YASMIM", grupo: "RESISTENCIA", matchType: "startsWith" },
  { keyword: "RESISTÊNCIA", compradora: "YASMIM", grupo: "RESISTENCIA", matchType: "startsWith" },
  { keyword: "SILICONE", compradora: "YASMIM", grupo: "SILICONE", matchType: "startsWith" },
  { keyword: "UNIDADE/ FORCADOR", compradora: "YASMIM", grupo: "UNIDADE/FORCADOR", matchType: "startsWith" },
  { keyword: "UNIDADE/FORCADOR", compradora: "YASMIM", grupo: "UNIDADE/FORCADOR", matchType: "startsWith" },
  { keyword: "UNIDADE FORCADOR", compradora: "YASMIM", grupo: "UNIDADE/FORCADOR", matchType: "startsWith" },
  { keyword: "VIDROS", compradora: "YASMIM", grupo: "VIDROS", matchType: "startsWith" },
  { keyword: "VIDRO", compradora: "YASMIM", grupo: "VIDROS", matchType: "startsWith" },
];

router.get("/keyword-rules", async (req, res) => {
  const rules = await db
    .select()
    .from(keywordRulesTable)
    .orderBy(asc(keywordRulesTable.priority), asc(keywordRulesTable.id));
  res.json(rules);
});

router.post("/keyword-rules", async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dados inválidos", details: parsed.error.issues });
    return;
  }
  const [created] = await db.insert(keywordRulesTable).values(parsed.data).returning();
  res.status(201).json(created);
});

/**
 * Semeia as palavras-chave padrão da carteira.
 * Não duplica: ignora keywords que já existem no banco (mesmo texto).
 */
router.post("/keyword-rules/seed-defaults", async (req, res) => {
  const existing = await db.select().from(keywordRulesTable);
  const existingKeywords = new Set(existing.map((r) => r.keyword.toUpperCase().trim()));

  const toInsert = DEFAULT_KEYWORDS
    .filter((kw) => !existingKeywords.has(kw.keyword.toUpperCase().trim()))
    .map((kw, idx) => ({
      keyword: kw.keyword,
      compradora: kw.compradora,
      grupo: kw.grupo,
      matchType: kw.matchType as "startsWith",
      priority: existing.length + idx,
    }));

  if (toInsert.length === 0) {
    res.json({ inserted: 0, message: "Nenhuma regra nova para adicionar" });
    return;
  }

  const inserted = await db.insert(keywordRulesTable).values(toInsert).returning();
  res.status(201).json({ inserted: inserted.length, rules: inserted });
});

router.put("/keyword-rules/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID inválido" }); return; }
  const parsed = bodySchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dados inválidos", details: parsed.error.issues });
    return;
  }
  const [updated] = await db
    .update(keywordRulesTable)
    .set(parsed.data)
    .where(eq(keywordRulesTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Regra não encontrada" }); return; }
  res.json(updated);
});

router.delete("/keyword-rules/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID inválido" }); return; }
  await db.delete(keywordRulesTable).where(eq(keywordRulesTable.id, id));
  res.status(204).send();
});

router.put("/keyword-rules/:id/priority", async (req, res) => {
  const id = Number(req.params.id);
  const result = z.object({ priority: z.number().int() }).safeParse(req.body);
  if (!result.success) { res.status(400).json({ error: "Prioridade inválida" }); return; }
  const [updated] = await db
    .update(keywordRulesTable)
    .set({ priority: result.data.priority })
    .where(eq(keywordRulesTable.id, id))
    .returning();
  if (!updated) { res.status(404).json({ error: "Regra não encontrada" }); return; }
  res.json(updated);
});

export default router;
