import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronsRight } from "lucide-react";
import { serial } from "@/lib/frame-style";
import { goldNames, type Gold } from "@/lib/supreme";
import type { GoldReceipt } from "@/lib/cosmetic-shop";
import "./gold-cinema.css";

const shots = ["world", "eye", "strike", "banner"];
const art = (house: Gold, part: string) => "/collections/supreme/" + house + "-" + part + ".webp";

function Screen({
  house,
  close,
  title,
  children,
}: {
  house: Gold;
  close: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="eg-curtain" />
        <Dialog.Content className="eg-screen" data-house={house} aria-describedby={undefined}>
          <Dialog.Title className="sr-only">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Sparks({ house }: { house: Gold }) {
  return (
    <div className="eg-sparks" aria-hidden>
      {Array.from({ length: 28 }, (_, i) => (
        <svg
          key={i}
          viewBox="-16 -16 32 32"
          style={{
            left: ((i * 37) % 100) + "%",
            width: (i % 4 === 0 ? 30 : 8 + (i % 9)) + "px",
            animationDuration: 2.5 + (i % 7) * 0.38 + "s",
            animationDelay: -i * 0.79 + "s",
          }}
        >
          <path
            fill="currentColor"
            d={
              house === "aureon"
                ? "M-15 11 Q-9 11 14-14 L-6 11Z"
                : i % 4 === 0
                  ? "M-14 14Q-4 6-4-4Q-3-14 15-15L9-8L12-9Q9 2 1 6L3 2Q-5 10-14 14"
                  : "M0-16 2-2 12 0 2 2 0 16-2 2-12 0-2-2Z"
            }
          />
        </svg>
      ))}
    </div>
  );
}

function Impact({ house }: { house: Gold }) {
  return (
    <svg className="eg-hit" viewBox="-500 -500 1000 1000" aria-hidden>
      <g className="eg-burst">
        {Array.from({ length: 60 }, (_, i) => (
          <path
            key={i}
            fill="currentColor"
            transform={"rotate(" + 6 * i + ")"}
            d={"M-3 -700 L0 -" + (70 + ((i * 71) % 210)) + " L4 -700Z"}
          />
        ))}
      </g>
      {house === "aureon" ? (
        <g className="eg-claw" fill="none" stroke="currentColor">
          {[-12, 0, 12].map((angle, i) => (
            <path
              key={angle}
              transform={"rotate(" + angle + ")"}
              pathLength="1"
              style={{ animationDelay: 2.48 + 0.1 * i + "s" }}
              d="M-640 -300 Q-90 -35 630 260"
            />
          ))}
        </g>
      ) : (
        <g className="eg-orbit" fill="none" stroke="currentColor">
          <circle r="195" strokeDasharray="1 4" strokeWidth="8" />
          <circle r="210" strokeWidth="2" />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              transform={"rotate(" + 30 * i + ")"}
              d="M0-265 40-160 0-112-40-160Z M0-400V-180"
            />
          ))}
        </g>
      )}
    </svg>
  );
}

export function GoldCinema({
  house,
  edition,
  close,
}: {
  house: Gold;
  edition: number | null | undefined;
  close: () => void;
}) {
  const [loaded, setLoaded] = useState(0);
  const playing = loaded >= shots.length;
  useEffect(() => {
    // Never block access to a profile on a slow or broken image request.
    const timer = window.setTimeout(close, playing ? 5400 : 3500);
    return () => window.clearTimeout(timer);
  }, [playing, close]);
  return (
    <Screen house={house} title={"Entrada de " + goldNames[house]} close={close}>
      <div className="eg-film" data-playing={playing} aria-hidden>
        {shots.map((shot) => (
          <img
            key={shot}
            className={"eg-" + shot}
            alt=""
            src={art(house, shot)}
            onLoad={() => setLoaded((n) => n + 1)}
            onError={close}
          />
        ))}
        <div className="eg-flare" />
        <Impact house={house} />
        <Sparks house={house} />
        <div className="eg-caption">
          <span>EternalGold{edition ? "  ·  " + serial(edition, 100) : ""}</span>
          <strong>{goldNames[house]}</strong>
        </div>
      </div>
      {!playing && <span className="eg-loading">EternalGold</span>}
      <Dialog.Close className="eg-skip">
        Pular <ChevronsRight size={17} aria-hidden />
      </Dialog.Close>
    </Screen>
  );
}

export function GoldReveal({ receipt, close }: { receipt: GoldReceipt; close: () => void }) {
  const { house, number } = receipt;
  const name = goldNames[house];
  const ticket = serial(number, 100);
  return (
    <Screen house={house} title={name + " • " + ticket + " adquirido"} close={close}>
      <div className="eg-prize">
        <Sparks house={house} />
        <span>EternalGold</span>
        <div className="eg-medal" aria-hidden>
          <img alt="" src={art(house, "frame")} />
        </div>
        <strong>{name}</strong>
        <p className="eg-ticket">{ticket}</p>
        <p>As 8 peças estão no seu inventário.</p>
        <Dialog.Close className="eg-done">Continuar</Dialog.Close>
      </div>
    </Screen>
  );
}
