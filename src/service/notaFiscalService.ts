import type { NotaFiscal } from "../models/NotaFiscal";
import { criarCrudService, filtrar } from "./crudService";

export const notaFiscalService = {
  ...criarCrudService<NotaFiscal>("notasFiscais"),
  buscarPorLocacao: async (locacaoId: string): Promise<NotaFiscal | undefined> =>
    (await filtrar<NotaFiscal>("notasFiscais", { locacaoId }))[0],
};
