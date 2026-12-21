"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Iframe do checkout; "Concluir" leva o cliente de volta ao sistema. */
export function PagarEmbed({ src, origem }: { src: string; origem: string }) {
  const router = useRouter();

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin === origem && (e.data as { tipo?: string } | null)?.tipo === "otimiza-pay:fechar") {
        router.push("/");
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [origem, router]);

  return <iframe title="Pagamento da mensalidade" src={src} className="w-full flex-1 border-0" style={{ minHeight: "calc(100dvh - 57px)" }} />;
}
