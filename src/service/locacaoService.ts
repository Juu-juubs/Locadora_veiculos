import type { Locacao, StatusLocacao } from "../models/Locacao";
import { criarCrudService, filtrar } from "./crudService";

export const locacaoService = {
  ...criarCrudService<Locacao>("locacoes"),
  listarPorCliente: (clienteId: string): Promise<Locacao[]> =>
    filtrar<Locacao>("locacoes", { clienteId }),
  listarPorVeiculo: (veiculoId: string): Promise<Locacao[]> =>
    filtrar<Locacao>("locacoes", { veiculoId }),
  listarPorStatus: (status: StatusLocacao): Promise<Locacao[]> =>
    filtrar<Locacao>("locacoes", { status }),
};
