export interface Contrato {
  id?: string;
  numero: string;
  dataEmissao: string;
  termos: string;
  locacaoId: string;
}

export const contratoInicial: Contrato = {
  numero: "",
  dataEmissao: "",
  termos: "",
  locacaoId: "",
};

export const termosPadrao =
  "O locatário recebe o veículo nas condições registradas na vistoria de retirada e se compromete a devolvê-lo " +
  "na data prevista, com o mesmo nível de combustível. Atrasos e danos serão cobrados conforme a tabela da locadora.";

// RF09: número único gerado a partir do instante da emissão
export function gerarNumeroContrato(): string {
  return `CT-${Date.now()}`;
}
