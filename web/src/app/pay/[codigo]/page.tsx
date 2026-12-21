import Image from "next/image";
import { notFound } from "next/navigation";
import { checkoutBase } from "@/lib/cobranca";
import { PagarEmbed } from "./PagarEmbed";

export const dynamic = "force-dynamic";

/**
 * Rota pública `/pay/<codigo>` (sem login): é o link que chega pelo WhatsApp.
 * Abre o mesmo checkout do botão Pagar, com a marca do Oh Fome.
 */
export default async function PagarPublico({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = await params;
  if (!/^[a-z2-9]{10}$/.test(codigo)) notFound();
  return (
    <div className="flex min-h-dvh flex-col bg-cream-50">
      <header className="flex items-center gap-3 border-b border-cream-200 bg-white px-4 py-3">
        <Image src="/marca/ohfome-icone.svg" alt="" width={32} height={32} className="h-8 w-8 object-contain" />
        <span className="text-sm font-bold text-ink-900">Oh Fome</span>
        <span className="ml-auto text-xs text-ink-400">Mensalidade do sistema</span>
      </header>
      <PagarEmbed src={`${checkoutBase()}/${codigo}?embed=1`} origem={new URL(checkoutBase()).origin} />
    </div>
  );
}
