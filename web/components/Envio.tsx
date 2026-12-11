"use client";
import { useRef, useState } from "react";

const TIPOS = ["image/jpeg", "image/png"];
const LIMITE_MB = 20; // a foto é reduzida no navegador antes de ir para a API

/** Área para soltar ou escolher a planta (JPG/PNG), com a escolha entre ler com IA ou só usar de fundo. */
export default function Envio({ ocupado, aoEscolher, aoRecusar }: {
  ocupado: boolean;
  aoEscolher: (arquivo: File, lerComIA: boolean) => void;
  aoRecusar: (mensagem: string) => void;
}) {
  const [ia, setIa] = useState(true);
  const [sobre, setSobre] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  function receber(f?: File) {
    if (!f) return;
    if (!TIPOS.includes(f.type)) return aoRecusar("Envie uma imagem JPG ou PNG da planta. PDF ainda não é aceito: tire uma foto ou exporte como imagem.");
    if (f.size > LIMITE_MB * 1024 * 1024) return aoRecusar(`A imagem passa de ${LIMITE_MB} MB. Reduza e tente de novo.`);
    aoEscolher(f, ia);
  }

  return (
    <section className="envio card">
      <div className="envio-modo" role="radiogroup" aria-label="O que fazer com a imagem">
        <button type="button" role="radio" aria-checked={ia} className={ia ? "on" : ""} onClick={() => setIa(true)}>Ler a planta com IA</button>
        <button type="button" role="radio" aria-checked={!ia} className={!ia ? "on" : ""} onClick={() => setIa(false)}>Só usar como fundo</button>
      </div>
      <button
        type="button"
        className={`envio-area ${sobre ? "sobre" : ""}`}
        disabled={ocupado}
        onClick={() => campo.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setSobre(true); }}
        onDragLeave={() => setSobre(false)}
        onDrop={(e) => { e.preventDefault(); setSobre(false); receber(e.dataTransfer.files[0]); }}
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
        </svg>
        <b>{ocupado ? "Enviando..." : "Arraste a planta ou a foto aqui"}</b>
        <span>ou clique para escolher o arquivo · JPG ou PNG</span>
      </button>
      <p className="mut">
        {ia
          ? "A IA lê paredes, portas e janelas. Depois você confere sobre a foto e calibra com uma medida real. Precisa da chave da API no servidor."
          : "A imagem fica atrás do editor e você desenha as paredes por cima."}
      </p>
      <input ref={campo} type="file" accept="image/jpeg,image/png" hidden onChange={(e) => { receber(e.target.files?.[0]); e.target.value = ""; }} />
    </section>
  );
}
