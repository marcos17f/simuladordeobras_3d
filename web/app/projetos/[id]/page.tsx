"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Editor2D from "@/components/Editor2D";
import Topo from "@/components/Topo";
import { api, prepararImagem } from "@/lib/api";
import { desfazer, novo, refazer, registrar, sobrescrever, type Hist } from "@/lib/historico";
import { daIA, exemplo, normalizarDados, vazio } from "@/lib/planta";
import { brl, gerarProposta } from "@/lib/proposta";
import type { Dados, Orcamento, Precos } from "@/lib/types";
import Envio from "@/components/Envio";
import Visualizador3D from "@/components/Visualizador3D";
import { ETAPAS } from "@/lib/etapas";

const Cena3D = dynamic(() => import("@/components/Cena3D"), { ssr: false });
const ROTULOS: Record<keyof Precos, string> = {
  demolicaoM2: "Demolição (m²)", concretoM3: "Concreto (m³)", bloco: "Bloco (un)", blocosPorM2: "Blocos por m²",
  maoAlvenariaM2: "Mão de obra alvenaria (m²)", telhadoM2: "Telhado (m²)", rebocoM2: "Reboco (m²)", pisoM2: "Piso (m²)", pinturaM2: "Pintura (m²)",
};

/** Input numérico que permite digitar livremente sem enviar 0 ou NaN para o estado. */
function CampoNumero({ valor, min, max, step, style, aoMudar }: {
  valor: number; min: number; max?: number; step: number | "any"; style?: React.CSSProperties; aoMudar: (v: number) => void;
}) {
  const [texto, setTexto] = useState(String(valor));
  const [focado, setFocado] = useState(false);
  const exibido = focado ? texto : String(valor);
  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      style={style}
      value={exibido}
      onFocus={() => { setFocado(true); setTexto(String(valor)); }}
      onBlur={() => {
        setFocado(false);
        const n = Number(texto.replace(",", "."));
        if (!Number.isFinite(n)) return;
        const limitado = max !== undefined ? Math.min(max, Math.max(min, n)) : Math.max(min, n);
        if (limitado !== valor) aoMudar(limitado);
      }}
      onChange={(e) => {
        setTexto(e.target.value);
        const n = e.target.valueAsNumber;
        if (Number.isFinite(n) && n >= min && (max === undefined || n <= max)) aoMudar(n);
      }}
    />
  );
}

export default function Projeto() {
  const { id } = useParams<{ id: string }>();
  const [nome, setNome] = useState("");
  const [hist, setHist] = useState<Hist<Dados> | null>(null);
  const histRef = useRef(hist);
  histRef.current = hist;
  const dados = hist?.presente ?? null;
  const [versao, setVersao] = useState(0); // força o editor a reenquadrar
  const [aba, setAba] = useState<"planta" | "3d" | "orcamento">("planta");
  const [orc, setOrc] = useState<Orcamento | null>(null);
  const [aviso, setAviso] = useState("");
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [sujo, setSujo] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [captura, setCaptura] = useState<number | null>(null); // etapa sendo fotografada para o PDF
  const area = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ nome: string; dados: string | null; tokenLeitura: string | null }>(`/api/projetos/${id}`)
      .then((p) => {
        setNome(p.nome);
        setToken(p.tokenLeitura);
        let parsed: unknown = {};
        try { parsed = JSON.parse(p.dados || "{}"); } catch { parsed = {}; }
        setHist(novo(normalizarDados(parsed)));
      })
      .catch((e) => setAviso(e.message));
  }, [id]);

  // recalcula o orçamento no backend, com espera e cancelamento da chamada anterior
  useEffect(() => {
    if (!dados) return;
    const ac = new AbortController();
    const t = setTimeout(() => {
      api<Orcamento>("/api/orcamento", {
        method: "POST",
        signal: ac.signal,
        body: JSON.stringify({ planta: { paredes: dados.paredes, altura: dados.altura }, precos: dados.precos }),
      }).then(setOrc).catch((e) => {
        if ((e as Error).name !== "AbortError") setAviso((e as Error).message);
      });
    }, 400);
    return () => { clearTimeout(t); ac.abort(); };
  }, [dados]);

  useEffect(() => {
    if (!sujo) return;
    const f = (e: BeforeUnloadEvent) => e.preventDefault();
    addEventListener("beforeunload", f);
    return () => removeEventListener("beforeunload", f);
  }, [sujo]);

  // Ctrl+Z desfaz, Ctrl+Shift+Z (ou Ctrl+Y) refaz; campos de texto mantêm o desfazer nativo
  useEffect(() => {
    if (captura !== null) return; // sem desfazer durante a captura do PDF
    const f = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || (e.target as Element | null)?.closest?.("input, textarea, select")) return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      e.preventDefault();
      const h = histRef.current;
      if (!h) return;
      const prox = k === "y" || e.shiftKey ? refazer(h) : desfazer(h);
      if (prox === h) return;
      setHist(prox);
      setSujo(true);
    };
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, [captura]);

  if (!dados) return <main><p className={aviso ? "erro" : "mut"}>{aviso || "Carregando..."}</p></main>;

  // passo=false continua o mesmo passo de desfazer (arrastar um canto)
  const mudar = (d: Dados, passo = true) => { setHist((h) => h && (passo ? registrar(h, d) : sobrescrever(h, d))); setSujo(true); };
  const substituir = (d: Dados) => { mudar(d); setVersao((v) => v + 1); };

  async function salvar() {
    if (salvando) return false;
    setSalvando(true);
    try {
      const atual = histRef.current?.presente ?? dados;
      await api(`/api/projetos/${id}`, { method: "PUT", body: JSON.stringify({ nome, dados: JSON.stringify(atual) }) });
      setSujo(false);
      setAviso("Projeto salvo.");
      return true;
    } catch (e) {
      setAviso((e as Error).message);
      return false;
    } finally {
      setSalvando(false);
    }
  }

  async function gerarLink() {
    if (token && !confirm("O link atual vai parar de funcionar. Gerar um novo?")) return;
    if (sujo && !(await salvar())) return; // o cliente vê a versão salva
    try { setToken((await api<{ token: string }>(`/api/projetos/${id}/link`, { method: "POST" })).token); }
    catch (e) { setAviso((e as Error).message); }
  }

  async function desativarLink() {
    try { await api(`/api/projetos/${id}/link`, { method: "DELETE" }); setToken(null); }
    catch (e) { setAviso((e as Error).message); }
  }

  /** Fotografa o 3D de cada etapa numa cena fora da tela e monta o PDF. */
  async function proposta() {
    if (!orc) return;
    const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
    const proximoQuadro = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    const imagens = [];
    const canvas = async () => { // espera a cena montar (o chunk do 3D carrega sob demanda)
      for (let t = 0; t < 50; t++) { const c = area.current?.querySelector("canvas"); if (c) return c; await espera(200); }
      throw new Error("a cena 3D não carregou");
    };
    try {
      for (let i = 0; i < ETAPAS.length; i++) {
        setAviso(`Gerando proposta: etapa ${i + 1} de ${ETAPAS.length}...`);
        setCaptura(i);
        const c = await canvas();
        await proximoQuadro();
        await espera(i === 0 ? 250 : 80); // garante o flush do WebGL após aplicar a etapa instantaneamente
        imagens.push({ titulo: ETAPAS[i][1], src: c.toDataURL("image/jpeg", 0.85), proporcao: c.height / c.width });
      }
      await gerarProposta(nome, orc, imagens);
      setAviso("Proposta gerada.");
    } catch (e) {
      setAviso(`Não foi possível gerar a proposta: ${(e as Error).message}`);
    } finally {
      setCaptura(null);
    }
  }

  async function enviarFoto(arquivo: File, lerComIA: boolean) {
    if (dados!.paredes.length && !confirm("Substituir a planta atual?")) return;
    setLendo(true);
    setAviso(lerComIA ? "Lendo a planta, pode levar um minuto..." : "");
    try {
      const img = await prepararImagem(arquivo);
      const fundo = { src: img.src, w: img.w, h: img.h, mpp: 10 / img.w };
      setHist((h) => h && registrar(h, { ...h.presente, paredes: [], ambientes: [], fundo }));
      setVersao((v) => v + 1);
      setSujo(true);
      if (lerComIA) {
        const form = new FormData();
        form.append("imagem", img.blob, "planta.jpg");
        form.append("largura", String(img.w));
        form.append("altura", String(img.h));
        const r = daIA(await api("/api/planta/analisar", { method: "POST", body: form }), img.w);
        setHist((h) => h && registrar(h, { ...h.presente, paredes: r.paredes, ambientes: [], fundo: { ...fundo, mpp: r.mpp } }));
        setVersao((v) => v + 1);
        setSujo(true);
        setAviso(`${r.paredes.length} paredes lidas. Confira sobre a foto${r.temCota ? " e valide uma medida." : " e calibre: selecione uma parede e informe a medida real."}`);
      } else setAviso("Foto no fundo. Desenhe por cima e depois calibre com uma medida real.");
    } catch (e) {
      setAviso(`${(e as Error).message}. Você ainda pode desenhar por cima da foto.`);
    } finally {
      setLendo(false);
    }
  }

  const arquivo = (rotulo: string, ia: boolean) => (
    <label className={`btn ${ia ? "on" : ""}`}>
      {rotulo}
      <input type="file" accept="image/jpeg,image/png" hidden disabled={lendo}
        onChange={(e) => { const f = e.target.files?.[0]; if (f) enviarFoto(f, ia); e.target.value = ""; }} />
    </label>
  );

  const custos = orc ? Object.fromEntries(orc.etapas.map((e) => [e.id, e.total])) : undefined;

  return (
    <>
    <Topo>
      {orc && <span className="topo-chip">Estimativa: <b>{brl(orc.total)}</b></span>}
      <button className={`topo-btn ${sujo ? "on" : ""}`} onClick={salvar} disabled={lendo || salvando}>
        {salvando ? "Salvando..." : `Salvar${sujo ? " *" : ""}`}
      </button>
    </Topo>
    <main>
      <div className="titulo">
        <Link href="/">← Projetos</Link>
        <h2>{nome}</h2>
      </div>
      <div className="abas">
        {(["planta", "3d", "orcamento"] as const).map((a) => (
          <button key={a} className={aba === a ? "on" : ""} onClick={() => { setAba(a); setAviso(""); }}>
            {{ planta: "1. Planta", "3d": "2. 3D por etapas", orcamento: "3. Orçamento" }[a]}
          </button>
        ))}
      </div>
      {aviso && <p className="mut" role="status">{aviso}</p>}

      {aba === "planta" && (
        <>
          {!dados.paredes.length && !dados.fundo && (
            <Envio ocupado={lendo} aoEscolher={enviarFoto} aoRecusar={setAviso} />
          )}
          <div className="linha">
            {arquivo("Ler foto da planta com IA", true)}
            {arquivo("Só usar foto como fundo", false)}
            <button disabled={!hist!.passado.length} onClick={() => { setHist(desfazer(hist!)); setSujo(true); }} title="Ctrl+Z">Desfazer</button>
            <button disabled={!hist!.futuro.length} onClick={() => { setHist(refazer(hist!)); setSujo(true); }} title="Ctrl+Shift+Z">Refazer</button>
            <button onClick={() => (!dados.paredes.length || confirm("Substituir a planta atual?")) && substituir({ ...exemplo(), precos: dados.precos })}>Carregar exemplo</button>
            <label className="linha mut">Pé-direito (m)
              <CampoNumero valor={dados.altura} min={2} max={6} step={0.1} style={{ width: 80 }} aoMudar={(altura) => mudar({ ...dados, altura })} />
            </label>
          </div>
          <Editor2D key={versao} dados={dados} mudar={mudar} />
        </>
      )}

      {aba === "3d" && (
        <>
          <Visualizador3D dados={dados} titulo={nome} custos={custos} altura="calc(100vh - 210px)" />
          <div className="card linha">
            <b>Link para o cliente</b>
            {token ? (
              <>
                <input readOnly value={`${location.origin}/ver/${token}`} size={44} aria-label="Link do cliente" onFocus={(e) => e.target.select()} />
                <button onClick={() => {
                  const link = `${location.origin}/ver/${token}`;
                  (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject())
                    .then(() => setAviso("Link copiado."))
                    .catch(() => setAviso("Não foi possível copiar automaticamente. Selecione o link e copie."));
                }}>Copiar</button>
                <button onClick={gerarLink}>Gerar novo</button>
                <button onClick={desativarLink}>Desativar</button>
              </>
            ) : <button onClick={gerarLink}>Gerar link somente leitura</button>}
            <span className="mut">O cliente vê só o 3D salvo, sem preços e sem editar. Salve depois de mudar a planta.</span>
          </div>
        </>
      )}

      {aba === "orcamento" && (
        <>
          <div className="card tabela">
            <table>
              <thead><tr><th>Item</th><th>Quantidade</th><th>Unitário</th><th>Total</th></tr></thead>
              <tbody>
                {orc?.etapas.flatMap((e) => e.itens.map((i) => (
                  <tr key={e.id + i.descricao}><td>{e.nome}: {i.descricao}</td><td>{i.quantidade.toLocaleString("pt-BR")} {i.unidade}</td><td>{brl(i.unitario)}</td><td>{brl(i.total)}</td></tr>
                )))}
                <tr><th colSpan={3}>Total estimado</th><th>{orc ? brl(orc.total) : "..."}</th></tr>
              </tbody>
            </table>
            <button className="on" disabled={!orc || captura !== null} onClick={proposta}>Gerar proposta em PDF</button>
            <p className="mut">Estimativa para conversa inicial. Não substitui o levantamento do responsável técnico.</p>
          </div>
          <div className="card">
            <b>Seus preços (os iniciais são exemplos)</b>
            <div className="precos">
              {(Object.keys(ROTULOS) as (keyof Precos)[]).map((k) => (
                <label key={k}>{ROTULOS[k]}
                  <CampoNumero valor={dados.precos[k]} min={0} step="any" aoMudar={(v) => mudar({ ...dados, precos: { ...dados.precos, [k]: v } })} />
                </label>
              ))}
            </div>
          </div>
        </>
      )}
      {captura !== null && (
        <div ref={area} aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: 900 }}>
          <Cena3D dados={dados} etapa={captura} capturar />
        </div>
      )}
      {captura !== null && ( // bloqueia a edição: a planta não pode mudar durante a captura
        <div role="status" style={{ position: "fixed", inset: 0, background: "#fffc", display: "grid", placeItems: "center", zIndex: 10 }}>
          <b>{aviso}</b>
        </div>
      )}
    </main>
    </>
  );
}
