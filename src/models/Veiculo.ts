import type { Categoria } from "./Categoria";
import { dataHoje, type Locacao } from "./Locacao";
import type { Manutencao } from "./Manutencao";
import type { Marca } from "./Marca";
import type { Modelo } from "./Modelo";

// Situação calculada na tela (RF16); não é gravada no db.json
export type StatusVeiculo = "DISPONIVEL" | "LOCADO" | "MANUTENCAO";

export const rotuloStatusVeiculo: Record<StatusVeiculo, string> = {
  DISPONIVEL: "Disponível",
  LOCADO: "Locado",
  MANUTENCAO: "Em manutenção",
};

export const corStatusVeiculo: Record<StatusVeiculo, string> = {
  DISPONIVEL: "success",
  LOCADO: "primary",
  MANUTENCAO: "warning",
};

export interface Veiculo {
  id?: string;
  chassi: string;
  placa: string;
  anoFabricacao: number;
  cor: string;
  kmRodado: number;
  modeloId: string;
}

export const veiculoInicial: Veiculo = {
  chassi: "",
  placa: "",
  anoFabricacao: new Date().getFullYear(),
  cor: "",
  kmRodado: 0,
  modeloId: "",
};

// RF16 / RN01:
// - LOCADO: existe locação ABERTA para o veículo
// - MANUTENCAO: existe manutenção com data de hoje ou futura
// - DISPONIVEL: nenhum dos casos acima
export function statusVeiculo(
  veiculoId: string | undefined,
  locacoes: Locacao[],
  manutencoes: Manutencao[]
): StatusVeiculo {
  const locado = locacoes.some((l) => l.veiculoId === veiculoId && l.status === "ABERTA");
  if (locado) {
    return "LOCADO";
  }
  const hoje = dataHoje();
  const emManutencao = manutencoes.some((m) => m.veiculoId === veiculoId && m.data >= hoje);
  return emManutencao ? "MANUTENCAO" : "DISPONIVEL";
}

// Texto usado nos selects e tabelas: "ABC1D23 - Gol (Volkswagen)"
export function descricaoVeiculo(veiculo: Veiculo, modelos: Modelo[], marcas: Marca[]): string {
  const modelo = modelos.find((m) => m.id === veiculo.modeloId);
  const marca = marcas.find((m) => m.id === modelo?.marcaId);
  return `${veiculo.placa} - ${modelo?.nome ?? "?"} (${marca?.nome ?? "?"})`;
}

// Valor da diária = valor da categoria do modelo do veículo (RF08)
export function valorDiariaDoVeiculo(
  veiculo: Veiculo,
  modelos: Modelo[],
  categorias: Categoria[]
): number {
  const modelo = modelos.find((m) => m.id === veiculo.modeloId);
  const categoria = categorias.find((c) => c.id === modelo?.categoriaId);
  return categoria?.valorLocacao ?? 0;
}
