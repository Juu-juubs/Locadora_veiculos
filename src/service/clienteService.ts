import type { Cliente } from "../models/Cliente";
import { criarCrudService, filtrar } from "./crudService";

export const clienteService = {
  ...criarCrudService<Cliente>("clientes"),
  // Usadas para impedir CPF e CNH repetidos (RF06)
  buscarPorCpf: async (cpf: string): Promise<Cliente | undefined> =>
    (await filtrar<Cliente>("clientes", { cpf }))[0],
  buscarPorCnh: async (cnh: string): Promise<Cliente | undefined> =>
    (await filtrar<Cliente>("clientes", { cnh }))[0],
};
