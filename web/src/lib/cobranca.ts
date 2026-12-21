/**
 * Cobrança da mensalidade do Oh Fome (padrão de cobrança da Otimiza Aí).
 *
 * O Gestor da Otimiza Aí sabe se a mensalidade de cada estabelecimento está em dia;
 * aqui só perguntamos (pelo servidor, com a chave do sistema) e mostramos. Sem as
 * variáveis abaixo o recurso fica desligado e o sistema se comporta como antes.
 * O aviso nunca bloqueia nenhuma tela.
 *
 *   GESTOR_URL             endereço do Gestor (ex.: https://gestao.otimizai.net.br)
 *   GESTOR_COBRANCA_CHAVE  chave do sistema Oh Fome gerada no Gestor (só lê o aviso)
 *   COBRANCA_CHECKOUT_URL  base do checkout público (padrão: https://dashboard.otimizai.net.br/pay)
 */

export type EstadoAviso = "em_dia" | "vence_em_breve" | "vence_hoje" | "atrasada";

export interface AvisoCobranca {
  estado: EstadoAviso;
  diasAtraso: number;
  vencimento: string; // AAAA-MM-DD
  valorCentavos: number;
  codigo: string;
}

export function checkoutBase(): string {
  return (process.env.COBRANCA_CHECKOUT_URL || "https://dashboard.otimizai.net.br/pay").replace(/\/$/, "");
}

export function cobrancaConfigurada(): boolean {
  return Boolean(process.env.GESTOR_URL && process.env.GESTOR_COBRANCA_CHAVE);
}

/** Aviso do estabelecimento, ou null. Qualquer falha vira null: cobrança nunca derruba o sistema. */
export async function buscarAviso(estabelecimentoId: string): Promise<AvisoCobranca | null> {
  if (!cobrancaConfigurada()) return null;
  try {
    const url = new URL(`${process.env.GESTOR_URL!.replace(/\/$/, "")}/api/publico/assinatura`);
    url.searchParams.set("ref", estabelecimentoId);
    const res = await fetch(url, {
      headers: { "x-sistema-chave": process.env.GESTOR_COBRANCA_CHAVE! },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    const dados = (await res.json()) as { aviso: AvisoCobranca | null };
    return dados.aviso ?? null;
  } catch {
    return null;
  }
}
