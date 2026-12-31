import { Suspense } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { carregarResumo } from "@/lib/estudo";
import { diasEntre, hojeNoFuso, paraDataDoBanco } from "@/lib/datas";
import { formatarDataBr, formatarMinutos } from "@/lib/texto";
import BotaoSair from "./botao-sair";
import Cronometro from "./cronometro";
import FormularioSessao from "./formulario-sessao";
import EditarSessao from "./editar-sessao";

function diasAtras(iso: string, n: number): string {
  const d = paraDataDoBanco(iso);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// Roda no servidor e depende do login: por isso fica dentro do Suspense.
async function ConteudoDoPainel() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/entrar");

  const fuso = session.user.fusoHorario || "America/Sao_Paulo";
  const hoje = hojeNoFuso(fuso);
  const r = await carregarResumo(session.user.id, hoje);
  const p = r.progresso;

  return (
    <>
      <header className="topo">
        <div>
          <p className="rotulo">Study Quest</p>
          <h1 className="titulo">Olá, {session.user.name}</h1>
        </div>
        <BotaoSair />
      </header>

      <section className="cartao-largo">
        <p className="nivel">
          Nível {p.nivel} · {p.titulo}
        </p>
        <div className="barra" role="progressbar" aria-valuenow={Math.round(p.fracao * 100)}
          aria-valuemin={0} aria-valuemax={100}>
          <div className="barra-preenchida" style={{ width: `${p.fracao * 100}%` }} />
        </div>
        <p className="texto-suave">
          {p.xpNoNivel} / {p.xpDoNivel} XP · faltam {p.xpFaltando} para o próximo nível
        </p>
      </section>

      <div className="grade-numeros">
        <div className="numero"><span>{formatarMinutos(r.minutosTotais)}</span>estudados</div>
        <div className="numero"><span>{r.diasEstudados}</span>dias de estudo</div>
        <div className="numero">
          <span>{r.conquistadas}/{r.totalConquistas}</span>conquistas
        </div>
        <div className="numero"><span>{formatarMinutos(r.minutosHoje)}</span>hoje</div>
      </div>

      <Cronometro ativa={r.ativa} disciplinas={r.disciplinas} />

      <FormularioSessao disciplinas={r.disciplinas} hoje={hoje} minimaData={diasAtras(hoje, 7)} />

      <section className="cartao-largo">
        <h2 className="subtitulo">Últimas sessões</h2>
        {r.historico.length === 0 ? (
          <p className="texto-suave">Nenhuma sessão ainda. Registre a primeira acima.</p>
        ) : (
          <ul className="lista">
            {r.historico.map((h) => (
              <li key={h.id}>
                <div>
                  <strong>{h.disciplina}</strong>
                  {h.assunto && <span className="texto-suave"> · {h.assunto}</span>}
                  <div className="texto-suave">
                    {h.origem === "MANUAL" && (
                      <EditarSessao sessao={h} hoje={hoje} minimaData={diasAtras(hoje, 7)} />
                      )}
                    {diasEntre(h.dataEstudo, hoje) === 0 ? "Hoje" : formatarDataBr(h.dataEstudo)}
                  </div>
                </div>
                <span>{formatarMinutos(h.minutos)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="painel">
      <Suspense fallback={<p className="texto-suave">Carregando...</p>}>
        <ConteudoDoPainel />
      </Suspense>
    </main>
  );
}
