import type { Modelo } from "../models/Modelo";
import { criarCrudService, filtrar } from "./crudService";

export const modeloService = {
  ...criarCrudService<Modelo>("modelos"),
  listarPorMarca: (marcaId: string): Promise<Modelo[]> =>
    filtrar<Modelo>("modelos", { marcaId }),
  listarPorCategoria: (categoriaId: string): Promise<Modelo[]> =>
    filtrar<Modelo>("modelos", { categoriaId }),
};
