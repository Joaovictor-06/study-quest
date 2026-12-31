import type { ResultadoSessao } from "@/lib/estudo";

export default function ResultadoDaSessao({ r }: { r: ResultadoSessao }) {
  return (
    <div className="resultado">
      <p><strong>+{r.xpDaSessao} XP</strong> pela sessão</p>
      {r.nivelDepois > r.nivelAntes && (
        <p className="destaque">Subiu para o nível {r.nivelDepois}!</p>
      )}
      {r.conquistasNovas.map((c) => (
        <p key={c.nome} className="destaque">
          Conquista: {c.nome} (+{c.xp} XP)
        </p>
      ))}
    </div>
  );
}
