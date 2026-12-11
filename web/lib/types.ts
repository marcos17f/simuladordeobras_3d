export type Status = "existente" | "nova" | "demolir";
export type Abertura = { tipo: "porta" | "janela"; pos: number; largura: number };
export type Parede = { id: string; x1: number; z1: number; x2: number; z2: number; status: Status; aberturas: Abertura[] };
export type Fundo = { src: string; w: number; h: number; mpp: number }; // mpp = metros por pixel
export type Precos = {
  demolicaoM2: number; concretoM3: number; bloco: number; blocosPorM2: number; maoAlvenariaM2: number;
  telhadoM2: number; rebocoM2: number; pisoM2: number; pinturaM2: number;
};
export type Ambiente = { id: string; nome: string; x: number; z: number };
export type Dados = { paredes: Parede[]; altura: number; precos: Precos; fundo: Fundo | null; ambientes: Ambiente[] };
export type Item = { descricao: string; quantidade: number; unidade: string; unitario: number; total: number };
export type Orcamento = { etapas: { id: string; nome: string; itens: Item[]; total: number }[]; total: number };
