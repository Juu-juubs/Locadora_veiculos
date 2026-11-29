export type StatusLocacao = "ABERTA" | "FINALIZADA" | "CANCELADA";

export const listaStatusLocacao: StatusLocacao[] = ["ABERTA", "FINALIZADA", "CANCELADA"];

export const rotuloStatusLocacao: Record<StatusLocacao, string> = {
  ABERTA: "Aberta",
  FINALIZADA: "Finalizada",
  CANCELADA: "Cancelada",
};

// Cor do selo (badge) do Bootstrap para cada status
export const corStatusLocacao: Record<StatusLocacao, string> = {
  ABERTA: "primary",
  FINALIZADA: "success",
  CANCELADA: "secondary",
};

export interface Locacao {
  id?: string;
  dataRetirada: string;
  dataDevolucaoPrevista: string;
  dataDevolucaoReal?: string;
  kmRetirada: number;
  kmDevolucao?: number;
  valorTotal: number;
  status: StatusLocacao;
  clienteId: string;
  veiculoId: string;
}

export const locacaoInicial: Locacao = {
  dataRetirada: "",
  dataDevolucaoPrevista: "",
  kmRetirada: 0,
  valorTotal: 0,
  status: "ABERTA",
  clienteId: "",
  veiculoId: "",
};

const MS_POR_DIA = 24 * 60 * 60 * 1000;

// Número de diárias (qualquer fração de dia conta como uma diária). Devolve 0 se as datas forem inválidas
export function calcularDiarias(dataRetirada: string, dataDevolucao: string): number {
  const inicio = new Date(dataRetirada).getTime();
  const fim = new Date(dataDevolucao).getTime();
  if (Number.isNaN(inicio) || Number.isNaN(fim) || fim <= inicio) {
    return 0;
  }
  return Math.ceil((fim - inicio) / MS_POR_DIA);
}

// RF08: nº de diárias x valor da diária
export function calcularValorLocacao(diarias: number, valorDiaria: number): number {
  return diarias * valorDiaria;
}

const doisDigitos = (n: number): string => String(n).padStart(2, "0");

// Data de hoje no formato AAAA-MM-DD (fuso local)
export function dataHoje(): string {
  const d = new Date();
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`;
}

// Data e hora de agora no formato AAAA-MM-DDTHH:mm (usado pelo campo datetime-local)
export function dataHoraAgora(): string {
  const d = new Date();
  return `${dataHoje()}T${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`;
}
