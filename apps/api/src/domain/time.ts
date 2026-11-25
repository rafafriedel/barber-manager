/** Minutos desde 00:00 → "HH:mm". */
export function minutosParaHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** "HH:mm" → minutos desde 00:00. */
export function horaParaMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Dia da semana (0 = domingo) de uma data "YYYY-MM-DD", independente de fuso. */
export function diaDaSemana(data: string): number {
  return new Date(`${data}T00:00:00Z`).getUTCDay();
}

/** Todas as datas YYYY-MM-DD entre `de` e `ate`, inclusive. */
export function listarDatas(de: string, ate: string): string[] {
  const datas: string[] = [];
  for (let t = Date.parse(`${de}T00:00:00Z`); t <= Date.parse(`${ate}T00:00:00Z`); t += 86_400_000) {
    datas.push(new Date(t).toISOString().slice(0, 10));
  }
  return datas;
}
