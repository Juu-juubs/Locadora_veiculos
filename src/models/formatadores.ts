// Funções auxiliares de formatação usadas pelas telas

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// "2026-11-30" -> "30/11/2026"
export function formatarData(iso: string): string {
  if (iso === "") {
    return "-";
  }
  const [data] = iso.split("T");
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}

// "2026-11-30T10:00" -> "30/11/2026 10:00"
export function formatarDataHora(iso: string): string {
  if (iso === "") {
    return "-";
  }
  const [data, hora] = iso.split("T");
  const dataFormatada = formatarData(data);
  return hora ? `${dataFormatada} ${hora.slice(0, 5)}` : dataFormatada;
}

export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}
