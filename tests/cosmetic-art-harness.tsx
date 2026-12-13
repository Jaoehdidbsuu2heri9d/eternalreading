import React, { useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { PerformanceProvider, usePerformance } from "../src/components/PerformanceProvider";
import { AuraEffect } from "../src/components/cosmetics/AuraEffect";
import { FrameArtwork } from "../src/components/cosmetics/FrameArtwork";
import { ProfileEffect } from "../src/components/cosmetics/ProfileEffect";
import { EFFECT_STYLES } from "../src/lib/cosmetics";
import {
  ANIME_PROFILE_STYLES,
  PROFILE_EFFECT_LABEL,
  PROFILE_EFFECT_STYLES,
} from "../src/lib/profile-effects";
import "../src/styles.css";

// Visual fixtures only: the production renderers are used without catalog or billing calls.
const params = new URLSearchParams(window.location.search);
const animation = params.get("animation") === "none" ? "none" : "drift";
const animeOnly = params.get("collection") === "anime";
const profileStyles = animeOnly ? ANIME_PROFILE_STYLES : PROFILE_EFFECT_STYLES;
const palettes: Record<string, string> = {
  fire: "linear-gradient(135deg,#a84452,#e79a60,#f9d1a3)",
  ice: "linear-gradient(135deg,#6f9ba9,#b8e2ea,#e6f7f6)",
  galaxy: "linear-gradient(135deg,#727ea7,#c2b8df,#ecd3e9)",
  dark: "linear-gradient(135deg,#44354f,#9b7db1,#d7c1de)",
  nature: "linear-gradient(135deg,#526f62,#9fc5ac,#e4dbc4)",
  electric: "linear-gradient(135deg,#6385a0,#a1d6dc,#d7ebef)",
  magic: "linear-gradient(135deg,#6d5c9f,#c4b5fd,#f1ddad)",
  royal: "linear-gradient(135deg,#866135,#d6b77a,#f4e2b8)",
};
const frames = [
  ["fire", "flame-frame"], ["ice", "frost-frame"], ["galaxy", "galaxy-sovereign"],
  ["dark", "dark-frame"], ["nature", "nature-frame"], ["electric", "circuit-frame"],
  ["magic", "runas-frame"], ["cat", "midnight-cat"], ["bunny", "bunny-dreamland"],
  ["halloween", "halloween-frame"], ["christmas", "christmas-frame"], ["easter", "easter-frame"],
  ["royal", "royal-frame"], ["dragon", "celestial-dragon"], ["phoenix", "eternal-phoenix"],
  ["kitsune", "kitsune-spirit"], ["moonlit", "moonlit-garden"], ["sakura", "sakura-spring"],
  ["phantom", "halloween-phantom"],
] as const;

function Portrait({ children, size = 96 }: { children: ReactNode; size?: number }) {
  return <div className="art-portrait" style={{ width: size, height: size }}>
    <div className="art-portrait__face" data-portrait="true"><span style={{ fontSize: size * .24 }}>LR</span></div>
    {children}
  </div>;
}

function ArtAtlas() {
  const { setPreference } = usePerformance();
  const [followed, setFollowed] = useState(0);
  useEffect(() => { setPreference(params.get("performance") === "light" ? "light" : "full"); }, [setPreference]);
  return <>
    <style>{`
      body { margin:0; background:#101019; color:#e9e5f0; }
      .art-atlas { max-width:1260px; margin:0 auto; padding:36px 24px; font-family:ui-sans-serif,system-ui,sans-serif; }
      .art-atlas h1 { font-size:clamp(24px,4vw,38px); letter-spacing:-.04em; margin:0 0 8px; }
      .art-atlas p { color:#a6a0b5; line-height:1.6; margin:0; }
      .art-atlas h2 { font-size:18px; margin:38px 0 20px; }
      .art-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:16px; }
      .art-tile { min-width:0; min-height:186px; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:20px; border:1px solid #a69ac61a; border-radius:18px; background:linear-gradient(145deg,#1b1824,#15141e); padding:26px 16px 16px; }
      .art-tile figcaption { margin-top:12px; font-size:11px; color:#b8aecb; letter-spacing:.1em; text-transform:uppercase; }
      .art-portrait { position:relative; flex:none; }
      .art-portrait__face { position:absolute; inset:0; display:grid; place-items:center; border-radius:50%; background:radial-gradient(circle at 32% 23%,#454052,#24232e 70%); box-shadow:inset 0 0 0 1px #fff1; }
      .art-portrait__face span { font-weight:500; letter-spacing:-.035em; color:#d4cfe0; }
      .art-profiles { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr)); gap:16px; }
      .art-profiles--wide { grid-template-columns:1fr; }
      .art-profile { min-height:224px; position:relative; overflow:hidden; border:1px solid #a69ac626; border-radius:20px; background:linear-gradient(140deg,#201c2d,#111421); padding:22px; }
      .art-profile__content { position:relative; z-index:1; margin-top:30px; }
      .art-profile h3 { font-size:17px; margin:12px 0 6px; }
      .art-profile p { font-size:12px; max-width:190px; }
      .art-profile button { color:#e8dff5; background:#b49ec51a; border:1px solid #b49ec538; border-radius:8px; padding:6px 12px; margin-top:12px; font-size:12px; cursor:pointer; }
      .art-sizes { display:flex; flex-wrap:wrap; align-items:center; gap:32px; padding:24px 10px; }
      .art-sizes>figure { display:flex; align-items:center; gap:20px; flex-direction:column; margin:0; }
      .art-sizes figcaption { font-size:11px; color:#a49bb4; }
      .art-offscreen { margin-top:1800px; padding:40px; display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:48px; }
      @media (max-width:480px) { .art-atlas {padding:26px 16px;} .art-grid {gap:12px; min-width:0;} .art-tile {padding-left:8px; padding-right:8px;} }
    `}</style>
    <main className="art-atlas">
      <header><h1>Detalhes de outro mundo.</h1><p>Galeria técnica dos cosméticos reais da Eternal.</p></header>
      {!animeOnly && <section aria-label="Auras"><h2>Dez assinaturas de luz</h2><div className="art-grid">
        {EFFECT_STYLES.map(style => <figure className="art-tile" data-testid={`aura-${style}`} key={style}>
          <Portrait><AuraEffect effect={{ style }} color={palettes[style] ?? palettes["magic"]!} avatarSize={96} animation={animation} /></Portrait>
          <figcaption>{style}</figcaption>
        </figure>)}
      </div></section>}
      {!animeOnly && <section aria-label="Molduras"><h2>Dezenove mundos, uma coleção</h2><div className="art-grid">
        {frames.map(([theme, slug]) => <figure className="art-tile" data-testid={`frame-${theme}`} key={theme}>
          <Portrait><FrameArtwork size={96} slug={slug} animation={animation} rarity="legendary" color={palettes[theme] ?? (theme === "phoenix" ? palettes["fire"]! : theme === "dragon" ? palettes["electric"]! : palettes["galaxy"]!)} /></Portrait>
          <figcaption>{theme}</figcaption>
        </figure>)}
      </div></section>}
      <section aria-label="Efeitos de perfil"><h2>Atmosferas para o perfil</h2><div className={`art-profiles ${params.get("layout") === "wide" ? "art-profiles--wide" : ""}`}>
        {profileStyles.map(style => <article className="art-profile" data-testid={`profile-${style}`} key={style}>
          <ProfileEffect effect={{ style }} animation={animation} compact={params.get("compact") === "true"} />
          <div className="art-profile__content"><Portrait size={44}><span /></Portrait><h3>{PROFILE_EFFECT_LABEL[style]}</h3><p>Leitor de mundos. Colecionador de histórias.</p><button onClick={() => setFollowed(value => value + 1)}>Seguir teste</button></div>
        </article>)}
      </div><output data-testid="follow-count">{followed}</output></section>
      {!animeOnly && <section aria-label="Avatares pequenos"><h2>Detalhes em cada tamanho</h2><div className="art-sizes">
        {[24, 32, 40, 48, 56, 96].map(size => <figure data-testid={`size-${size}`} key={size}><Portrait size={size}><AuraEffect effect={{ style: "ice" }} color={palettes["ice"]!} avatarSize={size} animation={animation} /></Portrait><figcaption>{size} px</figcaption></figure>)}
        {[24, 32, 40, 48].map(size => <figure data-testid={`frame-size-${size}`} key={size}><Portrait size={size}><FrameArtwork size={size} slug="galaxy-sovereign" color={palettes["galaxy"]!} animation={animation} /></Portrait><figcaption>Moldura {size} px</figcaption></figure>)}
      </div></section>}
    </main>
    <div className="art-offscreen" data-testid="offscreen">
      <Portrait><AuraEffect effect={{ style: "orbit" }} color={palettes["galaxy"]!} avatarSize={96} animation={animation} /></Portrait>
      <Portrait><FrameArtwork size={96} slug="midnight-cat" color={palettes["galaxy"]!} animation={animation} /></Portrait>
      <article className="art-profile"><ProfileEffect effect={{ style: "starfall" }} animation={animation} /></article>
    </div>
  </>;
}

createRoot(document.getElementById("root")!).render(<PerformanceProvider><ArtAtlas /></PerformanceProvider>);
