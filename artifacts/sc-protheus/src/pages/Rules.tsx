import { useState, useEffect } from "react";
import { KeywordRule, getDefaultRules, saveRules, getAllGroups, getAllCompradores } from "@/lib/classify";

interface RulesPageProps {
  onBack: () => void;
}

const MATCH_LABELS: Record<string, string> = {
  contains: "Contém",
  startsWith: "Começa com",
  endsWith: "Termina com",
};

export default function Rules({ onBack }: RulesPageProps) {
  const [rules, setRules] = useState<KeywordRule[]>([]);
  const [keyword, setKeyword] = useState("");
  const [compradora, setCompradora] = useState("");
  const [grupo, setGrupo] = useState("");
  const [matchType, setMatchType] = useState<KeywordRule["matchType"]>("contains");
  const [saved, setSaved] = useState(false);

  const allGroups = getAllGroups();
  const allCompradores = getAllCompradores();

  useEffect(() => {
    setRules(getDefaultRules());
  }, []);

  function handleAdd() {
    if (!keyword.trim() || !compradora.trim()) return;
    const newRule: KeywordRule = {
      id: Date.now().toString(),
      keyword: keyword.trim(),
      compradora: compradora.trim().toUpperCase(),
      grupo: grupo.trim().toUpperCase(),
      matchType,
    };
    const updated = [...rules, newRule];
    setRules(updated);
    saveRules(updated);
    setKeyword("");
    setCompradora("");
    setGrupo("");
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleDelete(id: string) {
    const updated = rules.filter((r) => r.id !== id);
    setRules(updated);
    saveRules(updated);
  }

  function handleMoveUp(idx: number) {
    if (idx === 0) return;
    const updated = [...rules];
    [updated[idx - 1], updated[idx]] = [updated[idx], updated[idx - 1]];
    setRules(updated);
    saveRules(updated);
  }

  function handleMoveDown(idx: number) {
    if (idx === rules.length - 1) return;
    const updated = [...rules];
    [updated[idx + 1], updated[idx]] = [updated[idx], updated[idx + 1]];
    setRules(updated);
    saveRules(updated);
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-slate-800 text-white px-6 py-3 flex items-center gap-4 shadow-md">
        <button
          onClick={onBack}
          className="text-slate-300 hover:text-white text-sm flex items-center gap-1 transition-colors"
        >
          ← Voltar
        </button>
        <div>
          <h1 className="text-base font-bold">Regras de Palavras-Chave</h1>
          <p className="text-xs text-slate-400">Configurar classificação automática por descrição do material</p>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-800">
          <div className="font-semibold mb-1">Como funciona a classificação automática:</div>
          <ol className="list-decimal list-inside space-y-1 text-blue-700">
            <li>
              <strong>Base de materiais</strong> — Se o código do produto existir na planilha de classificação, usa o Grupo e Comprador de lá.
            </li>
            <li>
              <strong>Regra do "13"</strong> — Se o código começa com <code className="bg-blue-100 px-1 rounded">13</code>, atribui automaticamente para <strong>DAYANE</strong> (Assistência).
            </li>
            <li>
              <strong>Palavras-chave</strong> — Regras configuradas aqui (aplicadas em ordem de prioridade).
            </li>
            <li>
              <strong>Não classificado</strong> — Material novo sem regra correspondente, marcado para revisão manual.
            </li>
          </ol>
        </div>

        <div className="bg-white border border-border rounded-lg p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-800 mb-4">Adicionar nova regra</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Palavra-chave <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Ex: PARAFUSO, LUVA, CABO..."
                className="w-full px-3 py-1.5 text-[11px] border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tipo de correspondência</label>
              <select
                value={matchType}
                onChange={(e) => setMatchType(e.target.value as KeywordRule["matchType"])}
                className="w-full px-3 py-1.5 text-[11px] border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white"
              >
                <option value="contains">Contém</option>
                <option value="startsWith">Começa com</option>
                <option value="endsWith">Termina com</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Compradora <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <select
                  value={compradora}
                  onChange={(e) => setCompradora(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-[11px] border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white"
                >
                  <option value="">Selecionar...</option>
                  {allCompradores.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">Outra (digitar)</option>
                </select>
                {compradora === "__custom__" && (
                  <input
                    type="text"
                    placeholder="Nome da compradora"
                    onChange={(e) => setCompradora(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-[11px] border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Grupo</label>
              <div className="flex gap-2">
                <select
                  value={grupo}
                  onChange={(e) => setGrupo(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-[11px] border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/40 bg-white"
                >
                  <option value="">Selecionar grupo (opcional)</option>
                  {allGroups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={handleAdd}
              disabled={!keyword.trim() || !compradora.trim() || compradora === "__custom__"}
              className="px-4 py-1.5 bg-primary text-white text-xs font-semibold rounded-md hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Adicionar Regra
            </button>
            {saved && (
              <span className="text-xs text-green-600 font-semibold">✓ Regra salva!</span>
            )}
          </div>
        </div>

        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-border bg-slate-50">
            <h2 className="text-sm font-bold text-slate-800">
              Regras configuradas ({rules.length})
            </h2>
            <p className="text-xs text-muted-foreground">
              Aplicadas em ordem. Use as setas para ajustar a prioridade.
            </p>
          </div>

          {rules.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground text-xs">
              Nenhuma regra configurada ainda. Adicione acima.
            </div>
          ) : (
            <table className="w-full text-[11px]">
              <thead>
                <tr className="bg-slate-100 border-b border-border">
                  <th className="px-3 py-2 text-left font-bold text-slate-600 w-10">#</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-600">Palavra-chave</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-600">Tipo</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-600">Compradora</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-600">Grupo</th>
                  <th className="px-3 py-2 text-left font-bold text-slate-600 w-28">Ações</th>
                </tr>
              </thead>
              <tbody>
                {rules.map((rule, idx) => (
                  <tr key={rule.id} className={`border-b border-border ${idx % 2 === 0 ? "bg-white" : "bg-slate-50"}`}>
                    <td className="px-3 py-2 text-muted-foreground">{idx + 1}</td>
                    <td className="px-3 py-2 font-semibold text-slate-800">{rule.keyword}</td>
                    <td className="px-3 py-2 text-slate-600">{MATCH_LABELS[rule.matchType]}</td>
                    <td className="px-3 py-2 font-semibold text-primary">{rule.compradora}</td>
                    <td className="px-3 py-2 text-slate-600">{rule.grupo || "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleMoveUp(idx)}
                          disabled={idx === 0}
                          className="px-1.5 py-0.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 text-xs"
                          title="Subir prioridade"
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => handleMoveDown(idx)}
                          disabled={idx === rules.length - 1}
                          className="px-1.5 py-0.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 text-xs"
                          title="Baixar prioridade"
                        >
                          ↓
                        </button>
                        <button
                          onClick={() => handleDelete(rule.id)}
                          className="px-1.5 py-0.5 text-red-500 hover:text-red-700 text-xs font-bold"
                          title="Remover regra"
                        >
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
