import type { Contrato } from "../models/Contrato";
import { criarCrudService, filtrar } from "./crudService";

export const contratoService = {
  ...criarCrudService<Contrato>("contratos"),
  buscarPorLocacao: async (locacaoId: string): Promise<Contrato | undefined> =>
    (await filtrar<Contrato>("contratos", { locacaoId }))[0],
};
