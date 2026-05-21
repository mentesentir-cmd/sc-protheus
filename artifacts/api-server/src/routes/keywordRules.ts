import { Router } from "express";
import { db, keywordRulesTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { z } from "zod";

const router = Router();

const bodySchema = z.object({
  keyword: z.string().min(1),
  compradora: z.string().min(1),
  grupo: z.string().default(""),
  matchType: z.enum(["contains", "startsWith", "endsWith"]).default("contains"),
  priority: z.number().int().default(0),
});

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
