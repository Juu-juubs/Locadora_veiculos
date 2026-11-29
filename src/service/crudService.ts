import { api } from "./api";

export interface CrudService<T extends { id?: string }> {
  listar: () => Promise<T[]>;
  buscarPorId: (id: string) => Promise<T>;
  criar: (obj: T) => Promise<T>;
  atualizar: (id: string, obj: T) => Promise<T>;
  excluir: (id: string) => Promise<void>;
}

// Gera as 5 operações básicas (GET, POST, PUT, DELETE) para qualquer coleção do JSON Server
export function criarCrudService<T extends { id?: string }>(recurso: string): CrudService<T> {
  return {
    listar: async () => (await api.get<T[]>(`/${recurso}`)).data,
    buscarPorId: async (id) => (await api.get<T>(`/${recurso}/${id}`)).data,
    criar: async (obj) => (await api.post<T>(`/${recurso}`, obj)).data,
    atualizar: async (id, obj) => (await api.put<T>(`/${recurso}/${id}`, obj)).data,
    excluir: async (id) => {
      await api.delete(`/${recurso}/${id}`);
    },
  };
}

// Consulta com filtros, ex.: filtrar<Modelo>("modelos", { marcaId: "1" }) => GET /modelos?marcaId=1
export async function filtrar<T>(recurso: string, params: Record<string, string>): Promise<T[]> {
  return (await api.get<T[]>(`/${recurso}`, { params })).data;
}
