"use client";

import { useState } from "react";
import { DoorClosed, DoorOpen, Loader2 } from "lucide-react";
import { usePolling } from "@/lib/use-polling";

type Horarios = { pausado: boolean; forcarAberto: boolean; mensagemPausa: string; turnos: Record<string, { inicio: string; fim: string }[]> };

// Atalho na Central de pedidos para fechar o cardápio digital quando a cozinha
// não dá conta (promoção, pico) e reabrir depois. Usa o mesmo estado de
// Cardápio Digital > Abertura do cardápio.
export function AberturaRapidaCardapio({ slug }: { slug: string }) {
  const { dados: horarios, setDados: setHorarios } = usePolling<Horarios>("/api/estabelecimento/horarios", 30000);
  const { dados: status, recarregar } = usePolling<{ disponibilidade?: { aberto: boolean } }>(`/api/publico/${slug}/status`, 20000);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");

  async function salvar(proximo: Horarios) {
    setSalvando(true); setErro("");
    try {
      const resposta = await fetch("/api/estabelecimento/horarios", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(proximo) });
      const corpo = await resposta.json().catch(() => null);
      if (!resposta.ok) throw new Error(corpo?.erro ?? "Não foi possível salvar.");
      setHorarios(corpo);
      await recarregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setSalvando(false);
      setConfirmando(false);
    }
  }

  const aberto = status?.disponibilidade?.aberto;
  if (!horarios || aberto === undefined) return null;

  const temHorario = Object.values(horarios.turnos).some((turnos) => turnos.length > 0);
  // Reabrir volta ao horário semanal quando ele existe; sem horário cadastrado, abre direto.
  const fechar = () => void salvar({ ...horarios, pausado: true, forcarAberto: false });
  const reabrir = () => void salvar({ ...horarios, pausado: false, forcarAberto: !temHorario });

  return <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
    <span role="status" className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-xs font-semibold ${aberto ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-danger-100 bg-danger-050 text-danger-600"}`}>
      {aberto ? <DoorOpen size={15} /> : <DoorClosed size={15} />}
      {aberto ? "Cardápio recebendo pedidos" : "Cardápio fechado"}
    </span>
    {confirmando ? <>
      <button type="button" onClick={fechar} disabled={salvando} className="of-btn-primary min-h-11 flex-1 sm:flex-none">{salvando ? <Loader2 size={16} className="animate-spin" /> : null} Fechar agora</button>
      <button type="button" onClick={() => setConfirmando(false)} disabled={salvando} className="of-btn-secondary min-h-11 flex-1 sm:flex-none">Cancelar</button>
    </> : aberto
      ? <button type="button" onClick={() => setConfirmando(true)} disabled={salvando} className="of-btn-secondary min-h-11 flex-1 sm:flex-none"><DoorClosed size={16} /> Fechar cardápio</button>
      : <button type="button" onClick={reabrir} disabled={salvando} className="of-btn-secondary min-h-11 flex-1 sm:flex-none">{salvando ? <Loader2 size={16} className="animate-spin" /> : <DoorOpen size={16} />} Reabrir cardápio</button>}
    {confirmando && <p className="basis-full text-xs text-ink-500">Os clientes deixam de conseguir fazer pedidos pelo cardápio digital até você reabrir.</p>}
    {erro && <p role="alert" className="basis-full text-xs text-coral-600">{erro}</p>}
  </div>;
}
