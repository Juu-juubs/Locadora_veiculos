import type { Veiculo } from "../models/Veiculo";
import { criarCrudService, filtrar } from "./crudService";

export const veiculoService = {
  ...criarCrudService<Veiculo>("veiculos"),
  listarPorModelo: (modeloId: string): Promise<Veiculo[]> =>
    filtrar<Veiculo>("veiculos", { modeloId }),
  // Usadas para impedir placa e chassi repetidos (RF04)
  buscarPorPlaca: async (placa: string): Promise<Veiculo | undefined> =>
    (await filtrar<Veiculo>("veiculos", { placa }))[0],
  buscarPorChassi: async (chassi: string): Promise<Veiculo | undefined> =>
    (await filtrar<Veiculo>("veiculos", { chassi }))[0],
};
