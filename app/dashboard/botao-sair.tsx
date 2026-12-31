"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

export default function BotaoSair() {
  const router = useRouter();

  async function sair() {
    await signOut();
    router.push("/entrar");
  }

  return (
    <button className="botao botao-secundario" onClick={sair}>
      Sair
    </button>
  );
}
