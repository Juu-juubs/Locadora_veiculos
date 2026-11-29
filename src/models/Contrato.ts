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

// RF09: número único gerado a partir do instante da emissão
export function gerarNumeroContrato(): string {
  return `CT-${Date.now()}`;
}
