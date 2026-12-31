"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth-client";

export default function CadastroPage() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    const dados = new FormData(e.currentTarget);
    // O navegador sabe o fuso do aparelho; o servidor valida o valor.
    const fusoHorario = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const res = await signUp.email({
      name: String(dados.get("nome")),
      email: String(dados.get("email")),
      password: String(dados.get("senha")),
      fusoHorario,
    });

    setCarregando(false);
    if (res.error) {
      setErro(res.error.message ?? "Não foi possível criar a conta.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="pagina">
      <section className="cartao">
        <p className="rotulo">Study Quest</p>
        <h1 className="titulo">Crie sua conta</h1>
        <p className="texto-suave">Comece sua jornada de estudos.</p>

        <form className="formulario" onSubmit={enviar}>
          <label className="campo">
            Nome
            <input name="nome" required autoComplete="name" />
          </label>
          <label className="campo">
            E-mail
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="campo">
            Senha (mínimo 8 caracteres)
            <input
              name="senha"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>
          {erro && <p className="erro">{erro}</p>}
          <button className="botao" type="submit" disabled={carregando}>
            {carregando ? "Criando..." : "Criar conta"}
          </button>
        </form>

        <p className="rodape-cartao">
          Já tem conta? <Link href="/entrar">Entrar</Link>
        </p>
      </section>
    </main>
  );
}
