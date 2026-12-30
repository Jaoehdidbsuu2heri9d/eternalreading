import { useReign } from "./useReign";
import { Crown } from "lucide-react";
import { Link } from "@tanstack/react-router";

export type Reign = {
  calling?: string | null;
  sovereign?: string | null;
  reign_until?: string | null;
  reign_sealed?: boolean;
  reign_days?: number;
  reign_reads?: number;
  reign_chain?: number;
};
const powers: Record<string, string> = {
  "Rei Demônio": "Trono de Cinzas · +6 enquanto sua última resposta à possessão for Permitir.",
  "Santa da Aurora": "Graça do Sol · +6 enquanto sua última resposta for Resistir.",
  "Paladino Sagrado": "Égide Viva · +9 enquanto seu reflexo pessoal estiver vivo.",
  "Mago Divino": "Tríplice Arcano · +18 em cada terceira leitura da V4.",
  "Imperador do Vazio": "Horizonte Negro · +4 normalmente ou +15 durante o eclipse.",
};
export function Sovereignty({ path: p, total }: { path: Reign; total: number }) {
  const { active: live, sealed: extended, end } = useReign(p.reign_until);
  if (p.reign_reads === undefined) return null;
  const active = live ? p.sovereign : null;
  const sealed = p.reign_sealed && extended;
  const reset = p.reign_sealed && !sealed;
  const chapters = reset ? 0 : p.reign_reads;
  const days = reset ? 0 : (p.reign_days ?? 0);
  return (
    <article
      className="ls-throne"
      data-dark={active === "Rei Demônio" || (!active && p.calling?.startsWith("Receptáculo"))}
    >
      <small>
        ✦ Soberanias ·{" "}
        {active ? "Ciclo " + ((p.reign_chain ?? 1) - (sealed ? 1 : 0)) : "Raridade mítica"}
      </small>
      <h3>
        <Crown size={23} aria-hidden />
        {active || p.calling || "O trono aguarda"}
      </h3>
      {active ? (
        <>
          <p>+12 de poder celestial. {powers[active]}</p>
          <p>
            Válido até{" "}
            {new Date(end).toLocaleString("pt-BR", {
              timeZone: "America/Sao_Paulo",
              dateStyle: "short",
              timeStyle: "short",
            })}{" "}
            · Brasília
          </p>
          {sealed ? (
            <strong>Juramento cumprido · Próximos 30 dias garantidos</strong>
          ) : (
            <>
              <p>
                {chapters}/100 capítulos · {days}/10 dias distintos
              </p>
              <div className="ls-oath">
                <progress aria-label="Capítulos do juramento" max={100} value={chapters} />
                <progress aria-label="Dias do juramento" max={10} value={days} />
              </div>
            </>
          )}
        </>
      ) : (
        <p>
          {total < 50 ? "Faltam " + (50 - total) + " capítulos para participar. " : ""}Cada capítulo
          novo validado a partir do 50º tem 0,05% de chance de conceder um título. A leitura que
          muda seu caminho apenas confirma o selo.
        </p>
      )}
      <details>
        <summary>Como conquistar e manter o título</summary>
        <p>
          O caminho é atualizado ao concluir um capítulo. Vale a última resposta que você deu à
          possessão, inclusive antes desta atualização.
        </p>
        <p>
          <b>Sombra</b> Permita a possessão e tenha pelo menos 50% de corrupção para virar
          Receptáculo do Rei Demônio. O próximo sorteio vencedor concede Rei Demônio.
        </p>
        <p>
          <b>Luz</b> Resista com até 10% de corrupção para virar Arauto da Luz. Ao ganhar, receba
          Santa da Aurora ou Paladino Sagrado, com chances iguais.
        </p>
        <p>
          <b>Entre os dois</b> Nas demais condições, o título sorteado será Mago Divino ou Imperador
          do Vazio, com chances iguais.
        </p>
        <p>
          Um título por vez. Cada um soma 12 de poder e uma habilidade. A cada ciclo de 30 dias,
          valide 100 capítulos em 10 dias diferentes para renovar automaticamente por mais 30 dias.
          Contagem pelo horário de Brasília, sem acumular ciclos antecipados.
        </p>
        {Object.entries(powers).map(([name, power]) => (
          <p key={name}>
            <strong>{name}</strong> · {power}
          </p>
        ))}
        <Link to="/rpg" hash="divindades">
          Ver corrupção nas Divindades →
        </Link>
      </details>
    </article>
  );
}
