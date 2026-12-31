"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth-client";

export default function EntrarPage() {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);

    const dados = new FormData(e.currentTarget);
    const res = await signIn.email({
      email: String(dados.get("email")),
      password: String(dados.get("senha")),
    });

    setCarregando(false);
    if (res.error) {
      setErro(res.error.message ?? "Não foi possível entrar.");
      return;
    }
    router.push("/dashboard");
  }

  return (
    <main className="pagina">
      <section className="cartao">
        <p className="rotulo">Study Quest</p>
        <h1 className="titulo">Bem-vindo de volta</h1>
        <p className="texto-suave">Entre para continuar sua evolução.</p>

        <form className="formulario" onSubmit={enviar}>
          <label className="campo">
            E-mail
            <input name="email" type="email" required autoComplete="email" />
          </label>
          <label className="campo">
            Senha
            <input
              name="senha"
              type="password"
              required
              autoComplete="current-password"
            />
          </label>
          {erro && <p className="erro">{erro}</p>}
          <button className="botao" type="submit" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="rodape-cartao">
          Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
        </p>
      </section>
    </main>
  );
}
