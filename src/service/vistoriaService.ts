import type { Vistoria } from "../models/Vistoria";
import { criarCrudService, filtrar } from "./crudService";

export const vistoriaService = {
  ...criarCrudService<Vistoria>("vistorias"),
  listarPorLocacao: (locacaoId: string): Promise<Vistoria[]> =>
    filtrar<Vistoria>("vistorias", { locacaoId }),
};
