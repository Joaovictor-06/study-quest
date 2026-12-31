"use client";

import { useActionState, useEffect, useRef } from "react";
import ResultadoDaSessao from "./resultado-sessao";
import { registrarSessaoAction, type EstadoFormulario } from "./actions";

type Props = {
  disciplinas: string[];
  hoje: string; // AAAA-MM-DD
  minimaData: string; // hoje - 7 dias
};

export default function FormularioSessao({ disciplinas, hoje, minimaData }: Props) {
  const [estado, acao, pendente] = useActionState<EstadoFormulario, FormData>(
    registrarSessaoAction,
    {},
  );
  const formulario = useRef<HTMLFormElement>(null);

  // Limpa os campos depois de um registro bem-sucedido.
  useEffect(() => {
    if (estado.chave) formulario.current?.reset();
  }, [estado.chave]);

  const r = estado.resultado;

  return (
    <section className="cartao-largo">
      <h2 className="subtitulo">Registrar sessão de estudo</h2>
      <form ref={formulario} action={acao} className="formulario">
        <label className="campo">
          Disciplina
          <input name="disciplina" list="lista-disciplinas" required maxLength={60}
            placeholder="Ex.: Python" />
          <datalist id="lista-disciplinas">
            {disciplinas.map((d) => <option key={d} value={d} />)}
          </datalist>
        </label>
        <label className="campo">
          Assunto (opcional)
          <input name="assunto" maxLength={120} placeholder="Ex.: Listas e laços" />
        </label>
        <div className="linha-dupla">
          <label className="campo">
            Minutos
            <input name="minutos" type="number" min={5} max={240} step={1} required
              placeholder="30" />
          </label>
          <label className="campo">
            Data
            <input name="dataEstudo" type="date" defaultValue={hoje}
              min={minimaData} max={hoje} required />
          </label>
        </div>
        <label className="campo">
          O que aprendi (opcional)
          <textarea name="oQueAprendi" rows={3} maxLength={1000}
            placeholder="Escreva em poucas palavras o que você estudou." />
        </label>
        {estado.erro && <p className="erro">{estado.erro}</p>}
        <button className="botao" disabled={pendente}>
          {pendente ? "Salvando..." : "Registrar sessão"}
        </button>
      </form>

      {r && <ResultadoDaSessao r={r} />}
    </section>
  );
}
