/** Desfazer/refazer como função pura: fácil de testar e sem React. */
export type Hist<T> = { passado: T[]; presente: T; futuro: T[] };

const LIMITE = 100;

export const novo = <T,>(presente: T): Hist<T> => ({ passado: [], presente, futuro: [] });

/** Guarda o estado atual no passado e descarta o "refazer". */
export const registrar = <T,>(h: Hist<T>, presente: T): Hist<T> =>
  ({ passado: [...h.passado, h.presente].slice(-LIMITE), presente, futuro: [] });

/** Troca o estado sem criar passo de desfazer (continuação de um arraste). */
export const sobrescrever = <T,>(h: Hist<T>, presente: T): Hist<T> => ({ ...h, presente });

export function desfazer<T>(h: Hist<T>): Hist<T> {
  if (!h.passado.length) return h;
  return { passado: h.passado.slice(0, -1), presente: h.passado[h.passado.length - 1], futuro: [h.presente, ...h.futuro] };
}

export function refazer<T>(h: Hist<T>): Hist<T> {
  if (!h.futuro.length) return h;
  return { passado: [...h.passado, h.presente], presente: h.futuro[0], futuro: h.futuro.slice(1) };
}
