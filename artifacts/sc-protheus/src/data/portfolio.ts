export interface CarteiraDivisao {
  compradora: string;
  grupos: string[];
  cor: string;
  corFundo: string;
}

export const DIVISAO_CARTEIRA: CarteiraDivisao[] = [
  {
    compradora: "DAYANE",
    cor: "text-amber-800",
    corFundo: "bg-amber-100 border-amber-300",
    grupos: [
      "CAMARAS",
      "GN",
      "IMPORTACAO",
      "IMPORTAÇÃO",
      "REVENDA",
      "ASSISTENCIA",
      "ASSISTENCIA TECNICA",
    ],
  },
  {
    compradora: "JESSICA",
    cor: "text-green-800",
    corFundo: "bg-green-100 border-green-300",
    grupos: [
      "CONSIGAZ",
      "COZILANDIA",
      "CUBA",
      "CUBA/ GN",
      "CUBA/GN",
      "EPI",
      "FIXACAO",
      "FIXAÇÃO",
      "FUNDIDO",
      "GASES",
      "GASES (WHITE MARTINS)",
      "GAXETA",
      "GAXETA E PERFIS",
      "GRANITO",
      "GRANITO / MDF",
      "GRANITO/MDF",
      "MOLA",
      "ALUMINIO",
      "MP - ALUMINIO",
      "MP-ALUMINIO",
      "INOX",
      "MP - INOX",
      "MP-INOX",
      "POLIOL",
      "POLIOL/ ISO",
      "POLIOL/ISO",
      "RODIZIO",
      "USINAGEM",
    ],
  },
  {
    compradora: "EDUARDA",
    cor: "text-rose-800",
    corFundo: "bg-rose-100 border-rose-300",
    grupos: [
      "ALTILENO",
      "ACRILICO",
      "CHANOT",
      "CONEXAO",
      "CONEXÃO",
      "CONSUMO",
      "CONSUMO (PAPELARIA E LIMPEZA)",
      "EMBALAGEM",
      "EMBALAGEM/ MADEIRA",
      "EMBALAGEM/MADEIRA",
      "MADEIRA",
      "ETIQUETA",
      "FERRAMENTA",
      "FITAS",
      "GRADE",
      "MANUTENCAO",
      "MANUTENÇÃO",
      "SOLDA",
      "VALVULA",
      "VÁLVULA",
    ],
  },
  {
    compradora: "YASMIM",
    cor: "text-yellow-800",
    corFundo: "bg-yellow-100 border-yellow-300",
    grupos: [
      "ABRASIVO",
      "ELETRICA",
      "ELÉTRICA",
      "FERRAGEM",
      "FLEXIVEIS",
      "FLEXIVEIS E MANGUEIRAS",
      "LA DE ROCHA",
      "LÃ DE ROCHA",
      "LATAO",
      "LATÃO",
      "METAL",
      "METAL-TAMPOS",
      "METAL TAMPOS",
      "ACO CARBONO",
      "AÇO CARBONO",
      "MP - ACO CARBONO",
      "MP-ACO CARBONO",
      "MP - AÇO CARBONO",
      "CARBONO",
      "QUIMICO",
      "QUÍMICO",
      "REFRIGERACAO",
      "REFRIGERAÇÃO",
      "RESISTENCIA",
      "SILICONE",
      "UNIDADE",
      "UNIDADE/ FORCADOR",
      "UNIDADE/FORCADOR",
      "FORCADOR",
      "VIDROS",
      "CESTO",
      "DIGIKEY",
      "FAMABRAS",
      "DESENVOLVIMENTO",
    ],
  },
];

const grupoParaCompradora = new Map<string, string>();
DIVISAO_CARTEIRA.forEach((c) => {
  c.grupos.forEach((g) => {
    grupoParaCompradora.set(g.toUpperCase().trim(), c.compradora);
  });
});

export function getCompradoraByGrupo(grupo: string): string | undefined {
  return grupoParaCompradora.get(grupo.toUpperCase().trim());
}
