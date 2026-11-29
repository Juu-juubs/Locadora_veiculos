import type { Manutencao } from "../models/Manutencao";
import { criarCrudService, filtrar } from "./crudService";

export const manutencaoService = {
  ...criarCrudService<Manutencao>("manutencoes"),
  listarPorVeiculo: (veiculoId: string): Promise<Manutencao[]> =>
    filtrar<Manutencao>("manutencoes", { veiculoId }),
};
