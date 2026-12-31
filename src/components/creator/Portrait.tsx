import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Seraph } from "./Seraph";

export default function Portrait({ wing, motion }: { wing: boolean; motion: boolean }) {
  const played = useRef(false);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (wing || !motion || played.current) return;
    let timer: number;
    function start() {
      if (
        document.hidden ||
        document.querySelector(".profile-ceremony[data-screening],[role=dialog]")
      ) {
        timer = window.setTimeout(start, 500);
        return;
      }
      played.current = true;
      setShow(true);
    }
    timer = window.setTimeout(start, 450);
    return () => window.clearTimeout(timer);
  }, [wing, motion]);
  useEffect(() => {
    if (!show) return;
    const timer = window.setTimeout(() => setShow(false), 3400);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShow(false);
    };
    window.addEventListener("keydown", key);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", key);
    };
  }, [show]);
  return (
    <>
      <span className="cr-portrait" data-wing={wing} data-moving={motion}>
        <Seraph portrait wing={wing} />
      </span>
      {show &&
        motion &&
        createPortal(
          <button
            type="button"
            className="cr-arrival"
            onClick={() => setShow(false)}
            aria-label="Pular entrada do Criador"
          >
            <span className="cr-firmament" />
            <span className="cr-line">[ PRESENÇA DE CLASSE EX ]</span>
            <Seraph />
            <strong>
              Aquele que Escreveu
              <br />a Eternidade
            </strong>
            <span className="cr-line">O CRIADOR RETORNOU</span>
            <small>Toque para pular</small>
          </button>,
          document.body,
        )}
    </>
  );
}
