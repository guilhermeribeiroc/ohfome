"use client";

import { useEffect, useState } from "react";
import type { AvisoCobranca as Aviso } from "@/lib/cobranca";
import { usePolling } from "@/lib/use-polling";

const MIN_30 = 30 * 60 * 1000;

const brl = (centavos: number) => (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function dataBr(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

function texto(a: Aviso) {
  switch (a.estado) {
    case "vence_em_breve":
      return `A mensalidade do sistema vence em ${dataBr(a.vencimento)} (${brl(a.valorCentavos)}).`;
    case "vence_hoje":
      return `A mensalidade do sistema vence hoje (${brl(a.valorCentavos)}).`;
    case "atrasada":
      return `A mensalidade do sistema está atrasada há ${a.diasAtraso} ${a.diasAtraso === 1 ? "dia" : "dias"} (${brl(a.valorCentavos)}). O sistema continua funcionando normalmente.`;
    default:
      return "";
  }
}

const TOM = {
  vence_em_breve: "border-cream-200 bg-coral-050 text-ink-600",
  vence_hoje: "border-amber-300 bg-amber-50 text-amber-900",
  atrasada: "border-danger-400 bg-danger-050 text-danger-600",
} as const;

/**
 * Faixa de aviso da mensalidade (só o administrador recebe o aviso do servidor).
 * Fechável: volta no próximo carregamento. Vermelha a partir do dia seguinte ao vencimento.
 * Nunca bloqueia nenhuma tela. O botão Pagar abre o checkout num modal, sem sair do sistema.
 */
export function AvisoCobranca() {
  const { dados, recarregar } = usePolling<{ aviso: Aviso | null; checkout?: string }>("/api/cobranca/aviso", MIN_30);
  const aviso = dados?.aviso ?? null;
  const checkout = dados?.checkout ?? "";
  const [dispensado, setDispensado] = useState(false);
  const [aberto, setAberto] = useState(false);
  const [pago, setPago] = useState(false);
  // Guarda o código para o modal seguir aberto ("Pagamento confirmado") depois que o aviso some.
  const [codigoAberto, setCodigoAberto] = useState<string | null>(null);

  // O checkout avisa por postMessage quando o pagamento é confirmado ou quando o cliente conclui.
  useEffect(() => {
    if (!aberto || !checkout) return;
    let origem = "";
    try {
      origem = new URL(checkout).origin;
    } catch {
      return;
    }
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== origem) return;
      const tipo = (e.data as { tipo?: string } | null)?.tipo;
      if (tipo === "otimiza-pay:pago") {
        setPago(true);
        void recarregar();
      }
      if (tipo === "otimiza-pay:fechar") setAberto(false);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [aberto, checkout, recarregar]);

  const mostrarFaixa = aviso && aviso.estado !== "em_dia" && !dispensado && !pago;
  const codigo = codigoAberto ?? aviso?.codigo ?? null;

  return (
    <>
      {mostrarFaixa && (
        <div role="status" className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5 text-[13px] max-sm:pr-44 lg:px-7 ${TOM[aviso.estado as keyof typeof TOM]}`}>
          <p className="min-w-0 leading-snug">{texto(aviso)}</p>
          <button
            type="button"
            onClick={() => {
              setCodigoAberto(aviso.codigo);
              setAberto(true);
            }}
            className="shrink-0 rounded-lg bg-coral-500 px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-coral-600"
          >
            Pagar
          </button>
          <button
            type="button"
            onClick={() => setDispensado(true)}
            aria-label="Dispensar aviso"
            className="shrink-0 px-1 text-[20px] leading-none opacity-60 transition hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}
      {aberto && codigo && checkout && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-ink-900/50 p-0 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Mensalidade do sistema"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAberto(false);
          }}
        >
          <div className="flex w-full max-w-md flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-cream-200 px-4 py-3">
              <h2 className="text-sm font-bold text-ink-900">Mensalidade do sistema</h2>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar" className="px-1 text-[22px] leading-none text-ink-400 transition hover:text-ink-900">
                ×
              </button>
            </div>
            <iframe
              title="Pagamento da mensalidade"
              src={`${checkout}/${codigo}?embed=1`}
              className="block w-full border-0"
              style={{ height: "min(640px, 72vh)" }}
            />
          </div>
        </div>
      )}
    </>
  );
}
