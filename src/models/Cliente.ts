import { somenteDigitos } from "./formatadores";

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

// 12345678901 -> 123.456.789-01
export function formatarCpf(cpf: string): string {
  const d = somenteDigitos(cpf);
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9, 11)}`;
}

// Valida o CPF pelos dois dígitos verificadores
export function cpfValido(cpf: string): boolean {
  const d = somenteDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) {
    return false;
  }
  const calcularDigito = (tamanho: number): number => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) {
      soma += Number(d[i]) * (tamanho + 1 - i);
    }
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return calcularDigito(9) === Number(d[9]) && calcularDigito(10) === Number(d[10]);
}

export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
