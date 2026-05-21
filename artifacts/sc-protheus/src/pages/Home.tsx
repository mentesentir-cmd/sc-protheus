import { useState, useCallback, useRef } from "react";
import { SCRow, processFile, exportToExcel } from "@/lib/processExcel";
import { getDefaultRules } from "@/lib/classify";
import DataTable from "@/components/DataTable";
import SummaryPanel from "@/components/SummaryPanel";

interface HomeProps {
  onRules: () => void;
}

export default function Home({ onRules }: HomeProps) {
  const [rows, setRows] = useState<SCRow[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [filterComprador, setFilterComprador] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      setErrors(["Por favor, selecione um arquivo Excel (.xlsx ou .xls)"]);
      return;
    }
    setLoading(true);
    setErrors([]);
    setRows([]);
    setFilterComprador("");
    setFileName(file.name);
    try {
      const rules = getDefaultRules();
      const { rows: processed, errors: errs } = await processFile(file, rules);
      setRows(processed);
      setErrors(errs);
    } catch (err) {
      setErrors([`Erro ao processar arquivo: ${String(err)}`]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleExport = async () => {
    if (!rows.length) return;
    const baseName = fileName?.replace(/\.[^.]+$/, "") ?? "SC";
    await exportToExcel(rows, `${baseName}_Processada.xlsx`);
  };

  const unclassifiedCount = rows.filter((r) => r.classificacaoSource === "unclassified").length;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="bg-slate-800 text-white px-6 py-3 flex items-center justify-between shadow-md">
        <div>
          <h1 className="text-base font-bold tracking-tight">SC Protheus</h1>
          <p className="text-xs text-slate-400">Processamento de Solicitações de Compra</p>
        </div>
        <div className="flex items-center gap-3">
          {rows.length > 0 && (
            <button
              onClick={handleExport}
              className="px-3 py-1.5 bg-green-600 hover:bg-green-500 text-white text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5"
            >
              ↓ Exportar Excel
            </button>
          )}
          <button
            onClick={onRules}
            className="px-3 py-1.5 bg-slate-600 hover:bg-slate-500 text-white text-xs font-semibold rounded-md transition-colors"
          >
            ⚙ Palavras-chave
          </button>
        </div>
      </header>

      <main className="flex-1 p-4">
        <div
          className={`border-2 border-dashed rounded-xl transition-all cursor-pointer mb-4 ${
            rows.length > 0
              ? "border-border bg-white py-3 px-4"
              : "border-primary/40 bg-primary/5 hover:bg-primary/10 hover:border-primary/60 py-10 px-6 text-center"
          }`}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleInputChange}
          />

          {rows.length > 0 ? (
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-2">
                <span className="text-green-600 font-bold text-base">✓</span>
                <div>
                  <div className="font-semibold text-slate-800">{fileName}</div>
                  <div className="text-muted-foreground">
                    {rows.length} linhas processadas — clique aqui para carregar outro arquivo
                  </div>
                </div>
              </div>
              {unclassifiedCount > 0 && (
                <div className="ml-auto bg-yellow-50 border border-yellow-300 text-yellow-800 px-3 py-1.5 rounded-lg text-xs font-medium">
                  ⚠ {unclassifiedCount} material{unclassifiedCount !== 1 ? "is" : ""} sem classificação
                </div>
              )}
            </div>
          ) : (
            <div>
              {loading ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  <p className="text-sm text-primary font-medium">Processando arquivo...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center text-3xl">
                    📊
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Arraste o relatório do Protheus aqui
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      ou clique para selecionar o arquivo (.xlsx)
                    </p>
                  </div>
                  <div className="text-[10px] text-muted-foreground bg-white/70 border border-border rounded-lg px-4 py-2 max-w-md">
                    O arquivo deve ser a planilha exportada do Protheus, com duas linhas de cabeçalho (a primeira é ignorada automaticamente).
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {errors.length > 0 && (
          <div className="mb-4 bg-red-50 border border-red-300 rounded-lg p-3 text-xs text-red-700 space-y-1">
            {errors.map((e, i) => (
              <div key={i}>⚠ {e}</div>
            ))}
          </div>
        )}

        {rows.length > 0 && (
          <>
            <SummaryPanel
              rows={rows}
              filterComprador={filterComprador}
              onFilterChange={setFilterComprador}
            />
            <DataTable rows={rows} filterComprador={filterComprador} />
          </>
        )}
      </main>

      <footer className="border-t border-border bg-white px-6 py-2 text-[10px] text-muted-foreground flex items-center justify-between">
        <span>SC Protheus — Classificação automática de materiais</span>
        <span>Datas em vermelho = mais de 7 dias da emissão</span>
      </footer>
    </div>
  );
}
