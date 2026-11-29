import type { Pagamento } from "../models/Pagamento";
import { criarCrudService, filtrar } from "./crudService";

export const pagamentoService = {
  ...criarCrudService<Pagamento>("pagamentos"),
  listarPorLocacao: (locacaoId: string): Promise<Pagamento[]> =>
    filtrar<Pagamento>("pagamentos", { locacaoId }),
};
