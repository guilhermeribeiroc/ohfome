import { NextRequest, NextResponse } from "next/server";
import { autenticarRequisicao } from "@/lib/api-auth";
import { buscarAviso, checkoutBase, cobrancaConfigurada } from "@/lib/cobranca";

export const dynamic = "force-dynamic";

/** Aviso da mensalidade do estabelecimento logado. Só o administrador vê; sem cobrança, devolve aviso nulo. */
export async function GET(request: NextRequest) {
  const sessao = await autenticarRequisicao(request);
  if (!sessao || sessao.role !== "admin" || !cobrancaConfigurada()) {
    return NextResponse.json({ aviso: null }, { headers: { "Cache-Control": "no-store" } });
  }
  const aviso = await buscarAviso(sessao.estabelecimentoId);
  return NextResponse.json({ aviso, checkout: checkoutBase() }, { headers: { "Cache-Control": "no-store" } });
}
