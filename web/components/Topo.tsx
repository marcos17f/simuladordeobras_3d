import Link from "next/link";

/** Barra superior das telas logadas: marca à esquerda, ações da tela à direita. */
export default function Topo({ children, publico = false }: { children?: React.ReactNode; publico?: boolean }) {
  return (
    <header className="topo">
      {publico ? <span className="topo-marca">{marca}</span> : <Link href="/" className="topo-marca">{marca}</Link>}
      <div className="topo-acoes">{children}</div>
    </header>
  );
}

const marca = (
  <>
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2 3 7v10l9 5 9-5V7l-9-5Z" /><path d="M3 7l9 5 9-5M12 12v10" />
    </svg>
    <span>Obra 3D</span>
  </>
);
