import { useId, type CSSProperties } from "react";
import { eventChestStyle } from "@/lib/event-chests";

const levels = ["common", "rare", "epic", "legendary", "mythic"];

/** The lid and the light only move into the reveal pose after the server replies. */
export function VaultChest({
  rarity,
  color: rarityColor,
  eventKind,
  phase = "idle",
}: {
  rarity: string;
  color: string;
  eventKind?: string | null;
  phase?: "idle" | "waiting" | "reveal";
}) {
  const id = useId();
  const { color: eventColor, Icon } = eventChestStyle(eventKind ?? "custom");
  const color = eventKind ? eventColor : rarityColor;
  const tier = Math.max(0, levels.indexOf(rarity));
  const gold = tier >= 3;
  const trim = `url(#${id}-metal)`;
  const enamel = `url(#${id}-enamel)`;
  return (
    <svg
      viewBox="0 0 220 160"
      aria-hidden="true"
      data-phase={phase}
      className={"vault-chest" + (phase === "waiting" && tier === 4 ? " loot-chest-mythic" : "")}
      style={{ "--jewel": color } as CSSProperties}
    >
      <defs>
        <linearGradient id={id + "-metal"} x2=".25" y2="1">
          <stop stopColor={gold ? "#ffefb9" : "#f8fcff"} />
          <stop offset=".25" stopColor={gold ? "#e29937" : "#8798bd"} />
          <stop offset=".48" stopColor={gold ? "#ffe08c" : "#d9e5fb"} />
          <stop offset=".78" stopColor={gold ? "#bb6322" : "#566585"} />
          <stop offset="1" stopColor={gold ? "#f4b544" : "#99add4"} />
        </linearGradient>
        <linearGradient id={id + "-enamel"} x2="0" y2="1">
          <stop stopColor={color} />
          <stop offset=".3" stopColor={color} stopOpacity=".48" />
          <stop offset="1" stopColor="#110f25" />
        </linearGradient>
        <radialGradient id={id + "-halo"}>
          <stop stopColor={color} stopOpacity=".7" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="110" cy="85" rx="108" ry="74" fill={`url(#${id}-halo)`} />
      <ellipse cx="110" cy="140" rx="74" ry="8" fill="#090614" opacity=".6" />
      {tier >= 2 &&
        [1, -1].map((side) => (
          <g key={side} transform={`translate(110 0) scale(${side} 1)`}>
            <path d="M54 95Q89 83 99 40L78 49 87 36 57 55 52 71Z" fill={trim} />
            <path d="M64 76 90 52 63 62Z" fill={color} />
          </g>
        ))}
      <g className="vault-lid">
        <path
          d="M39 81V62Q39 33 65 33H155Q181 33 181 62V81Z"
          fill="#161328"
          stroke="#100b1b"
          strokeWidth="5"
        />
        <path
          d="M39 81V62Q39 33 65 33H155Q181 33 181 62V81Z"
          fill={enamel}
          stroke={trim}
          strokeWidth="5"
        />
        <path d="M45 56H175M44 68H176" stroke="#0c0a21" opacity=".55" strokeWidth="2" />
        <path
          d="M57 78V56Q57 42 72 34H86Q72 42 72 56V78M163 78V56Q163 42 148 34H134Q148 42 148 56V78"
          fill={trim}
        />
        {tier >= 3 && (
          <path
            d="M90 47 82 19 99 32 110 13 121 32 138 19 130 47 110 57Z"
            fill={trim}
            stroke="#49233c"
            strokeWidth="2"
          />
        )}
        {tier >= 1 && (
          <path d="M110 29 121 42 110 55 99 42Z" fill={color} stroke="white" strokeWidth="1.5" />
        )}
      </g>
      <path
        className="vault-rays"
        d="M49 90 4 14 77 62 69 1 109 48 136 0 139 62 215 9 173 92Z"
        fill={enamel}
      />
      <path
        d="M39 80H181L174 132 159 140H61L46 132Z"
        fill="#120d25"
        stroke={trim}
        strokeWidth="5"
      />
      <path d="M44 86H176L171 129H49Z" fill={enamel} />
      <path d="M48 102H172M49 117H171" stroke="#100b20" strokeWidth="2" />
      <path d="M56 84H71L75 133H61ZM149 84H164L159 133H145ZM39 126H181V136H39Z" fill={trim} />
      <rect
        x="34"
        y="74"
        width="152"
        height="15"
        rx="4"
        stroke="#19102e"
        strokeWidth="2"
        fill={trim}
      />
      <path d="M40 80H180" stroke="#fff" strokeWidth="2" />
      {[64, 156].map((x) => (
        <g key={x} fill="#312744">
          <circle cx={x} cy="59" r="2.5" />
          <circle cx={x} cy="101" r="2.5" />
        </g>
      ))}
      <path d="M110 54 137 80 110 115 83 80Z" fill={trim} stroke="#221531" strokeWidth="2" />
      <path d="M110 64 127 81 110 104 93 81Z" fill={color} stroke="#170e29" strokeWidth="4" />
      {eventKind ? (
        <g>
          <circle cx="110" cy="83" r="20" fill="#151329" stroke={trim} strokeWidth="3" />
          <Icon x={97} y={70} width={26} height={26} color={color} strokeWidth={2} />
          {[1, -1].map((side) => (
            <g key={side} transform={`translate(110 0) scale(${side} 1)`}>
              <path d="M19 119Q43 120 61 93" stroke={trim} strokeWidth="2.5" fill="none" />
              <path
                d="M29 118 20 109 33 112ZM41 113 34 102 46 105ZM52 105 48 94 59 97ZM34 119 41 125 48 115ZM49 112 60 116 60 104Z"
                fill={trim}
              />
              <path d="M75 9 78 19 87 22 78 25 75 35 72 25 63 22 72 19Z" fill={color} />
            </g>
          ))}
        </g>
      ) : (
        <>
          <path d="M110 67 110 85 95 81Z" fill="white" opacity=".74" />
          <path d="M110 102V85L125 81Z" fill="#190d37" opacity=".55" />
        </>
      )}
      {tier >= 1 && (
        <path
          d="M26 40Q26 51 18 52Q26 52 26 64Q26 52 34 52Q26 51 26 40M192 90Q192 100 185 101Q192 101 192 112Q192 101 199 101Q192 100 192 90"
          fill="#fff"
        />
      )}
    </svg>
  );
}
