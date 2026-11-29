export interface Cliente {
  id?: string;
  nome: string;
  cpf: string;
  cnh: string;
  validadeCnh: string;
  telefone: string;
  email: string;
  endereco: string;
}

export const clienteInicial: Cliente = {
  nome: "",
  cpf: "",
  cnh: "",
  validadeCnh: "",
  telefone: "",
  email: "",
  endereco: "",
};

// RN03: a CNH vale até o fim do dia da validade
export function cnhVencida(validadeCnh: string): boolean {
  if (validadeCnh === "") {
    return true;
  }
  const validade = new Date(`${validadeCnh}T23:59:59`);
  return validade.getTime() < Date.now();
}
