"use client";

import { useActionState, useEffect, useState } from "react";
import type { SessaoAtiva } from "@/lib/estudo";
import { cronometroAction, type EstadoCronometro } from "./actions";
import ResultadoDaSessao from "./resultado-sessao";

function formatarRelogio(total: number): string {
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

// Só visual: o tempo oficial é calculado no servidor ao finalizar.
function useSegundos(ativa: SessaoAtiva | null) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => {
    setAgora(Date.now());
    if (!ativa || ativa.status === "PAUSADA") return;
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, [ativa]);
  if (!ativa || agora === null) return null;
  const fim = ativa.pausadoEm ? Date.parse(ativa.pausadoEm) : agora;
  const bruto = (fim - Date.parse(ativa.inicioEm)) / 1000 - ativa.tempoPausadoSegundos;
  return Math.min(Math.max(0, Math.floor(bruto)), 4 * 3600);
}

export default function Cronometro({
  ativa,
  disciplinas,
}: {
  ativa: SessaoAtiva | null;
  disciplinas: string[];
}) {
  const [estado, acao, pendente] = useActionState<EstadoCronometro, FormData>(
    cronometroAction,
    {},
  );
  const segundos = useSegundos(ativa);
  const f = estado.finalizacao;

  return (
    <section className="cartao-largo">
      <h2 className="subtitulo">Cronômetro</h2>

      {!ativa ? (
        <form action={acao} className="formulario">
          <input type="hidden" name="acao" value="iniciar" />
          <label className="campo">
            Disciplina
            <input name="disciplina" list="lista-disciplinas-cron" required maxLength={60}
              placeholder="Ex.: Python" />
            <datalist id="lista-disciplinas-cron">
              {disciplinas.map((d) => <option key={d} value={d} />)}
            </datalist>
          </label>
          <label className="campo">
            Assunto (opcional)
            <input name="assunto" maxLength={120} placeholder="Ex.: Funções" />
          </label>
          <button className="botao" disabled={pendente}>Começar a estudar</button>
        </form>
      ) : (
        <form action={acao} className="formulario">
          <p className="texto-suave">
            {ativa.disciplina}{ativa.assunto ? ` · ${ativa.assunto}` : ""}
            {ativa.status === "PAUSADA" ? " · pausado" : ""}
          </p>
          <p className="relogio">{segundos === null ? "--:--:--" : formatarRelogio(segundos)}</p>
          <label className="campo">
            O que aprendi (opcional)
            <textarea name="oQueAprendi" rows={2} maxLength={1000}
              placeholder="Preencha antes de finalizar." />
          </label>
          <div className="linha-dupla">
            {ativa.status === "EM_ANDAMENTO" ? (
              <button className="botao botao-sec" name="acao" value="pausar" disabled={pendente}>
                Pausar
              </button>
            ) : (
              <button className="botao botao-sec" name="acao" value="retomar" disabled={pendente}>
                Retomar
              </button>
            )}
            <button className="botao" name="acao" value="finalizar" disabled={pendente}>
              Finalizar
            </button>
          </div>
        </form>
      )}

      {estado.erro && <p className="erro">{estado.erro}</p>}
      {f?.tipo === "curta" && (
        <p className="texto-suave">Sessão com menos de 5 minutos: não foi contabilizada.</p>
      )}
      {f?.tipo === "erro" && <p className="erro">{f.mensagem}</p>}
      {f?.tipo === "ok" && (
        <>
          {f.cortada && (
            <p className="texto-suave">
              A sessão passou de 4 horas e foi contabilizada com o limite de 4 h.
            </p>
          )}
          <ResultadoDaSessao r={f.ganhos} />
        </>
      )}
    </section>
  );
}
